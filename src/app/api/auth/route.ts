import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  checkDistributedRateLimit,
  getCacheBackendName,
  getCachedJson,
  setCachedJson,
} from "@/lib/cacheStore";
import { getClientIp, sanitizeSearchQuery } from "@/lib/security";

interface StoredAccount {
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
  data: {
    likedIds: string[];
    followedArtistIds: string[];
    playlists: unknown[];
    history: unknown[];
    savedTracks?: unknown[];
  };
}

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;
const ACCOUNT_TTL_SEC = 365 * 24 * 3600;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 32);
    const expected = Buffer.from(hashHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = await checkDistributedRateLimit(`auth:${ip}`, 25, 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many auth attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: {
    mode?: "signup" | "login" | "sync";
    username?: string;
    displayName?: string;
    password?: string;
    data?: StoredAccount["data"];
  } = {};

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload" }, { status: 400 });
  }

  const mode = body.mode || "login";
  const rawUsername = (body.username || "").trim().replace(/^@/, "");
  const usernameLower = rawUsername.toLowerCase();

  if (!USERNAME_RE.test(rawUsername)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Username must be 3–24 characters (letters, numbers, underscore).",
      },
      { status: 400 }
    );
  }

  const key = `aura:user:${usernameLower}`;
  const existing = await getCachedJson<StoredAccount>(key);

  if (mode === "signup") {
    const password = String(body.password || "");
    if (password.length < 6 || password.length > 72) {
      return NextResponse.json(
        { ok: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "Username already exists. Switch to Log In instead." },
        { status: 409 }
      );
    }

    const displayName =
      sanitizeSearchQuery(body.displayName || rawUsername, 32) || rawUsername;
    const now = Date.now();
    const safeData: StoredAccount["data"] = {
      likedIds: Array.isArray(body.data?.likedIds) ? body.data!.likedIds.slice(0, 400) : [],
      followedArtistIds: Array.isArray(body.data?.followedArtistIds)
        ? body.data!.followedArtistIds.slice(0, 200)
        : [],
      playlists: Array.isArray(body.data?.playlists) ? body.data!.playlists.slice(0, 60) : [],
      history: Array.isArray(body.data?.history) ? body.data!.history.slice(0, 80) : [],
      savedTracks: Array.isArray(body.data?.savedTracks)
        ? body.data!.savedTracks.slice(0, 400)
        : [],
    };

    const account: StoredAccount = {
      username: usernameLower,
      displayName,
      passwordHash: hashPassword(password),
      createdAt: now,
      updatedAt: now,
      data: safeData,
    };

    await setCachedJson(key, account, ACCOUNT_TTL_SEC);
    return NextResponse.json({
      ok: true,
      backend: getCacheBackendName(),
      user: {
        username: account.username,
        displayName: account.displayName,
      },
      data: account.data,
    });
  }

  if (mode === "sync") {
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Account not found" }, { status: 404 });
    }
    const updated: StoredAccount = {
      ...existing,
      updatedAt: Date.now(),
      data: {
        likedIds: Array.isArray(body.data?.likedIds)
          ? body.data!.likedIds.slice(0, 400)
          : existing.data.likedIds,
        followedArtistIds: Array.isArray(body.data?.followedArtistIds)
          ? body.data!.followedArtistIds.slice(0, 200)
          : existing.data.followedArtistIds,
        playlists: Array.isArray(body.data?.playlists)
          ? body.data!.playlists.slice(0, 60)
          : existing.data.playlists,
        history: Array.isArray(body.data?.history)
          ? body.data!.history.slice(0, 80)
          : existing.data.history,
        savedTracks: Array.isArray(body.data?.savedTracks)
          ? body.data!.savedTracks.slice(0, 400)
          : existing.data.savedTracks || [],
      },
    };
    await setCachedJson(key, updated, ACCOUNT_TTL_SEC);
    return NextResponse.json({
      ok: true,
      backend: getCacheBackendName(),
      user: { username: updated.username, displayName: updated.displayName },
    });
  }

  // login
  const password = String(body.password || "");
  if (!existing || !verifyPassword(password, existing.passwordHash)) {
    return NextResponse.json(
      { ok: false, error: "Invalid username or password." },
      { status: 401 }
    );
  }

  return NextResponse.json({
    ok: true,
    backend: getCacheBackendName(),
    user: {
      username: existing.username,
      displayName: existing.displayName,
    },
    data: existing.data,
  });
}
