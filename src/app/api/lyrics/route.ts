import { NextRequest, NextResponse } from "next/server";
import {
  checkDistributedRateLimit,
  coalesceRequest,
  getCachedJson,
  setCachedJson,
} from "@/lib/cacheStore";
import { getClientIp, sanitizeSearchQuery } from "@/lib/security";

interface LrcLibItem {
  id?: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
}

const LABEL_CHANNEL_REGEX =
  /\b(t-series|tseries|sony\s*music|zee\s*music|yrf|yash\s*raj|saregama|tips\s*official|speed\s*records|desi\s*music|white\s*hill|geet\s*mp3|jass\s*records|7clouds|vevo|records|entertainment|films|studios|youtube\s*music|official\s*channel|lyrics?)\b/i;

const ENGLISH_TRANSLATION_REGEX =
  /\b(english\s*(translation|version|ver\.?)|translated|eng\s*trans)\b/i;

const HINGLISH_WORDS_REGEX =
  /\b(tera|mera|meri|tere|mere|dil|yaar|yaara|pyar|pyaar|ishq|mohabbat|naal|tenu|mainu|tainu|vich|kuch|nahi|nahin|hai|hain|hum|tum|tu|aankhein|zindagi|raat|khwab|safar|jaan|jatt|sohneya|maahi|kesariya|rabb|channa|ve|ni|de|da|di|ka|ke|ki|ko|se|mein|ho|bhi|ab|woh|ye|yeh)\b/gi;

const INDIC_SCRIPT_REGEX = /[\u0900-\u097F\u0A00-\u0A7F]/;

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\b(?:feat|ft|featuring|from|official|audio|video|lyrical|lyrics|full|song|hd|4k|remix|version)\b/gi, " ")
    .replace(/[^a-z0-9\u0900-\u097F\u0A00-\u0A7F\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function phoneticFold(text: string): string {
  return text
    .replace(/aa+/g, "a")
    .replace(/ee+/g, "i")
    .replace(/oo+/g, "u")
    .replace(/([a-z])\1+/g, "$1");
}

function cleanParts(rawTitle: string, rawArtist: string) {
  const isLabel = LABEL_CHANNEL_REGEX.test(rawArtist);
  const stripped = rawTitle
    .replace(/\((?:from|feat|ft|with|official|lyric|lyrical|audio|video|full\s*song|4k|hd)[^)]*\)/gi, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\b(?:full\s*song|official\s*(?:music\s*)?(?:video|audio)|lyric(?:al|s)?\s*(?:video)?|with\s*lyrics|4k|hd)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const primary = stripped.split(/\s*\|\s*/)[0] || stripped;
  const dashParts = primary.split(/\s+[-–—]\s+/).filter(Boolean);

  let song = primary;
  let artist = rawArtist.replace(/\s*-\s*Topic$/i, "").split(/[,&]|feat\.|ft\./i)[0].trim();

  if (dashParts.length >= 2) {
    const left = dashParts[0].trim();
    const right = dashParts[1].trim();
    const rightNoise = /\b(?:official|lyric|lyrical|audio|video|full\s*song|4k|hd)\b/i.test(right);
    if (isLabel) {
      song = left;
      artist = rightNoise ? "" : right;
    } else if (artist && left.toLowerCase().includes(artist.toLowerCase())) {
      song = rightNoise ? left : right;
    } else {
      song = left;
    }
  }

  if (isLabel && dashParts.length < 2) artist = "";

  return {
    song: song.trim() || stripped,
    artist,
    isLabel,
    fullContext: `${rawTitle} ${rawArtist}`.toLowerCase(),
  };
}

function scoreCand(
  cand: LrcLibItem,
  song: string,
  artist: string,
  fullContext: string,
  isLabel: boolean,
  targetDuration: number
): number {
  const cTitle = normalizeText(cand.trackName || "");
  const qTitle = normalizeText(song);
  if (!cTitle || !qTitle) return -100;

  const cFold = phoneticFold(cTitle);
  const qFold = phoneticFold(qTitle);
  let score = 0;

  if (cTitle === qTitle) score += 68;
  else if (cFold === qFold) score += 60;
  else if (cTitle.includes(qTitle) || qTitle.includes(cTitle) || cFold.includes(qFold)) score += 42;
  else {
    const qTokens = qFold.split(" ").filter((t) => t.length > 1);
    const hits = qTokens.filter((t) => cFold.includes(t)).length;
    if (qTokens.length === 0 || hits / qTokens.length < 0.6) return -100;
    score += Math.round((hits / qTokens.length) * 32);
  }

  const cArtist = normalizeText(cand.artistName || "");
  const qArtist = normalizeText(artist);
  if (qArtist) {
    if (cArtist === qArtist) score += 42;
    else if (cArtist.includes(qArtist) || qArtist.includes(cArtist)) score += 30;
    else {
      const aTokens = qArtist.split(" ").filter((t) => t.length > 2);
      if (aTokens.some((t) => cArtist.includes(t))) score += 20;
      else if (!isLabel) score -= 18;
    }
  } else if (cArtist) {
    const aTokens = cArtist.split(" ").filter((t) => t.length > 2);
    if (aTokens.some((t) => fullContext.includes(t))) score += 24;
  }

  if (cand.duration && targetDuration > 40) {
    const diff = Math.abs(cand.duration - targetDuration);
    if (diff <= 5) score += 25;
    else if (diff <= 15) score += 12;
    else if (diff > 50) score -= 12;
  }

  if (cand.syncedLyrics) score += 32;
  else if (cand.plainLyrics) score += 6;

  const sample = (cand.syncedLyrics || cand.plainLyrics || "").slice(0, 600);
  const meta = `${cand.trackName || ""} ${cand.albumName || ""}`;
  if (ENGLISH_TRANSLATION_REGEX.test(meta) || ENGLISH_TRANSLATION_REGEX.test(sample)) {
    score -= 48;
  } else if (INDIC_SCRIPT_REGEX.test(sample)) {
    score += 38;
  } else {
    const hMatches = sample.match(HINGLISH_WORDS_REGEX);
    if (hMatches && hMatches.length >= 2) score += 36;
  }

  return score;
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = await checkDistributedRateLimit(`lrc:${ip}`, 80, 60);
  if (!limit.allowed) {
    return NextResponse.json({ syncedLyrics: null, plainLyrics: null }, { status: 429 });
  }

  const rawTitle = sanitizeSearchQuery(req.nextUrl.searchParams.get("title"), 100);
  const rawArtist = sanitizeSearchQuery(req.nextUrl.searchParams.get("artist"), 80);
  const duration = parseInt(req.nextUrl.searchParams.get("duration") || "0", 10) || 0;

  if (!rawTitle) {
    return NextResponse.json({ syncedLyrics: null, plainLyrics: null });
  }

  const { song, artist, isLabel, fullContext } = cleanParts(rawTitle, rawArtist);
  const cacheKey = `lrc:v1:${song.toLowerCase()}:${artist.toLowerCase()}`;
  const cached = await getCachedJson<{ syncedLyrics: string | null; plainLyrics: string | null }>(
    cacheKey
  );
  if (cached) {
    return NextResponse.json({ ...cached, cached: true });
  }

  const result = await coalesceRequest(cacheKey, async () => {
    const queries: URLSearchParams[] = [];
    if (artist) {
      queries.push(new URLSearchParams({ track_name: song, artist_name: artist }));
    }
    queries.push(new URLSearchParams({ track_name: song }));
    queries.push(new URLSearchParams({ q: artist ? `${song} ${artist}` : song }));

    const candidates: LrcLibItem[] = [];
    for (const params of queries) {
      try {
        const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
          signal: AbortSignal.timeout(4500),
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const list = (await res.json()) as LrcLibItem[];
          candidates.push(...list);
          if (
            list.some(
              (c) =>
                Boolean(c.syncedLyrics) &&
                scoreCand(c, song, artist, fullContext, isLabel, duration) >= 60
            )
          ) {
            break;
          }
        }
      } catch {
        // continue to next query
      }
    }

    let best: LrcLibItem | null = null;
    let bestScore = 30;
    for (const c of candidates) {
      if (!c.syncedLyrics && !c.plainLyrics) continue;
      const s = scoreCand(c, song, artist, fullContext, isLabel, duration);
      if (s > bestScore) {
        bestScore = s;
        best = c;
      }
    }

    const payload = {
      syncedLyrics: best?.syncedLyrics || null,
      plainLyrics: best?.plainLyrics || null,
    };

    if (payload.syncedLyrics || payload.plainLyrics) {
      await setCachedJson(cacheKey, payload, 7 * 24 * 3600);
    }
    return payload;
  });

  return NextResponse.json({ ...result, cached: false });
}
