import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  checkDistributedRateLimit,
  getCachedJson,
  setCachedJson,
} from "@/lib/cacheStore";
import { getClientIp } from "@/lib/security";
import { HistoryEntry, Playlist } from "@/types/music";

const SYNC_TTL_SEC = 90 * 24 * 60 * 60; // 90 days

interface StoredSyncPayload {
  pinHash: string;
  likedIds: string[];
  followedArtistIds: string[];
  playlists: Playlist[];
  history: HistoryEntry[];
  updatedAt: number;
}

function normalizeHandle(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);
}

function hashPin(handle: string, pin: string): string {
  const salt = process.env.UPSTASH_REDIS_REST_TOKEN || "aura-local-sync-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${handle}:${pin}`)
    .digest("hex");
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = await checkDistributedRateLimit(`sync:${ip}`, 25, 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many sync attempts. Try again in a minute." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const action = body.action === "load" ? "load" : "save";
  const handle = normalizeHandle(body.handle);
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";

  if (handle.length < 3) {
    return NextResponse.json(
      { ok: false, error: "Handle must be at least 3 letters/numbers." },
      { status: 400 }
    );
  }
  if (pin.length < 4 || pin.length > 24) {
    return NextResponse.json(
      { ok: false, error: "PIN must be 4–24 characters." },
      { status: 400 }
    );
  }

  const key = `sync:v1:${handle}`;
  const pinHash = hashPin(handle, pin);
  const existing = await getCachedJson<StoredSyncPayload>(key);

  if (action === "load") {
    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "No cloud backup found for this handle." },
        { status: 404 }
      );
    }
    if (existing.pinHash !== pinHash) {
      return NextResponse.json(
        { ok: false, error: "Incorrect PIN for this handle." },
        { status: 403 }
      );
    }
    return NextResponse.json({
      ok: true,
      handle,
      data: {
        likedIds: existing.likedIds || [],
        followedArtistIds: existing.followedArtistIds || [],
        playlists: existing.playlists || [],
        history: existing.history || [],
        updatedAt: existing.updatedAt,
      },
    });
  }

  // Save action
  if (existing && existing.pinHash !== pinHash) {
    return NextResponse.json(
      { ok: false, error: "Handle already claimed with a different PIN." },
      { status: 403 }
    );
  }

  const data = (body.data || {}) as Record<string, unknown>;
  const payload: StoredSyncPayload = {
    pinHash,
    likedIds: Array.isArray(data.likedIds) ? (data.likedIds as string[]).slice(0, 500) : [],
    followedArtistIds: Array.isArray(data.followedArtistIds)
      ? (data.followedArtistIds as string[]).slice(0, 200)
      : [],
    playlists: Array.isArray(data.playlists) ? (data.playlists as Playlist[]).slice(0, 60) : [],
    history: Array.isArray(data.history) ? (data.history as HistoryEntry[]).slice(0, 50) : [],
    updatedAt: Date.now(),
  };

  await setCachedJson(key, payload, SYNC_TTL_SEC);

  return NextResponse.json({
    ok: true,
    handle,
    updatedAt: payload.updatedAt,
  });
}
