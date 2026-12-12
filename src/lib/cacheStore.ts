import fs from "node:fs";
import os from "node:os";
import path from "node:path";

interface LocalEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, LocalEntry<unknown>>();
const inflightMap = new Map<string, Promise<unknown>>();
const DISK_CACHE_PATH = path.join(os.tmpdir(), "aura-music-cache-v1.json");
let diskLoaded = false;

function hasUpstash(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

function loadDiskCacheOnce() {
  if (diskLoaded) return;
  diskLoaded = true;
  try {
    if (!fs.existsSync(DISK_CACHE_PATH)) return;
    const raw = fs.readFileSync(DISK_CACHE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Record<string, LocalEntry<unknown>>;
    const now = Date.now();
    for (const [k, entry] of Object.entries(parsed)) {
      if (entry && entry.expiresAt > now) {
        memoryCache.set(k, entry);
      }
    }
  } catch {
    // Ignore corrupt or unavailable tmp cache
  }
}

let flushTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleDiskFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    try {
      const now = Date.now();
      const obj: Record<string, LocalEntry<unknown>> = {};
      let count = 0;
      for (const [k, v] of memoryCache.entries()) {
        if (v.expiresAt > now && count < 1000) {
          obj[k] = v;
          count++;
        }
      }
      fs.writeFileSync(DISK_CACHE_PATH, JSON.stringify(obj), "utf8");
    } catch {
      // Read-only serverless filesystem fallback: keep in-memory only
    }
  }, 1000);
}

async function upstashFetch<T = unknown>(commandPath: string): Promise<T | null> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!baseUrl || !token) return null;

  try {
    const res = await fetch(`${baseUrl}${commandPath}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: T };
    return json.result ?? null;
  } catch {
    return null;
  }
}

async function upstashPipeline(commands: Array<Array<string | number>>): Promise<unknown[] | null> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!baseUrl || !token) return null;

  try {
    const res = await fetch(`${baseUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Array<{ result?: unknown }>;
    return json.map((item) => item.result);
  } catch {
    return null;
  }
}

export function getCacheBackendName(): "upstash-redis" | "local-persistent" {
  return hasUpstash() ? "upstash-redis" : "local-persistent";
}

export async function getCachedJson<T>(key: string): Promise<T | null> {
  loadDiskCacheOnce();
  const mem = memoryCache.get(key) as LocalEntry<T> | undefined;
  if (mem && mem.expiresAt > Date.now()) {
    return mem.value;
  }

  if (hasUpstash()) {
    const raw = await upstashFetch<string>(`/get/${encodeURIComponent(key)}`);
    if (typeof raw === "string" && raw.length > 0) {
      try {
        const parsed = JSON.parse(raw) as T;
        // Short L1 hot memory mirror (5 min)
        memoryCache.set(key, { value: parsed, expiresAt: Date.now() + 5 * 60 * 1000 });
        return parsed;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function setCachedJson<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<void> {
  loadDiskCacheOnce();
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
  scheduleDiskFlush();

  if (hasUpstash()) {
    const baseUrl = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
    const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!baseUrl || !token) return;
    try {
      await fetch(`${baseUrl}/set/${encodeURIComponent(key)}?EX=${Math.max(60, Math.round(ttlSeconds))}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "text/plain",
        },
        body: JSON.stringify(value),
        signal: AbortSignal.timeout(2500),
      });
    } catch {
      // Non-fatal: memory/disk cache still serves requests
    }
  }
}

/**
 * Deduplicates simultaneous identical upstream fetches into a single call
 * so viral spikes don't burn YouTube API quota on parallel identical requests.
 */
export async function coalesceRequest<T>(
  key: string,
  factory: () => Promise<T>
): Promise<T> {
  const existing = inflightMap.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = factory().finally(() => {
    inflightMap.delete(key);
  });
  inflightMap.set(key, promise);
  return promise;
}

export async function checkDistributedRateLimit(
  identifier: string,
  maxRequests = 40,
  windowSec = 60
): Promise<{ allowed: boolean; remaining: number; retryAfterSec: number }> {
  if (hasUpstash()) {
    const bucketKey = `rl:${identifier}:${Math.floor(Date.now() / (windowSec * 1000))}`;
    const res = await upstashPipeline([
      ["INCR", bucketKey],
      ["EXPIRE", bucketKey, windowSec + 5],
    ]);
    const count = typeof res?.[0] === "number" ? res[0] : null;
    if (count !== null) {
      return {
        allowed: count <= maxRequests,
        remaining: Math.max(0, maxRequests - count),
        retryAfterSec: count > maxRequests ? windowSec : 0,
      };
    }
  }

  // Fallback to local memory rate limit
  const now = Date.now();
  const memKey = `rl-local:${identifier}`;
  const entry = memoryCache.get(memKey) as LocalEntry<number> | undefined;
  if (!entry || now > entry.expiresAt) {
    memoryCache.set(memKey, { value: 1, expiresAt: now + windowSec * 1000 });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }
  const nextCount = entry.value + 1;
  entry.value = nextCount;
  return {
    allowed: nextCount <= maxRequests,
    remaining: Math.max(0, maxRequests - nextCount),
    retryAfterSec: nextCount > maxRequests ? Math.max(1, Math.ceil((entry.expiresAt - now) / 1000)) : 0,
  };
}
