import { NextRequest, NextResponse } from "next/server";
import {
  checkDistributedRateLimit,
  coalesceRequest,
  getCacheBackendName,
  getCachedJson,
  setCachedJson,
} from "@/lib/cacheStore";
import { getClientIp, isValidYouTubeId, sanitizeSearchQuery } from "@/lib/security";
import { Track } from "@/types/music";

const YT_CACHE_TTL_SEC = 30 * 24 * 60 * 60; // 30 days persistent cache

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
    };
  };
}

interface YouTubeVideoDetail {
  id?: string;
  contentDetails?: {
    duration?: string;
  };
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseIsoDuration(iso?: string): number {
  if (!iso) return 210;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 210;
  const h = parseInt(match[1] || "0", 10);
  const m = parseInt(match[2] || "0", 10);
  const s = parseInt(match[3] || "0", 10);
  const total = h * 3600 + m * 60 + s;
  return total > 0 ? total : 210;
}

function scoreYouTubeCandidate(
  rawTitle: string,
  channelTitle: string,
  durationSec: number,
  userQuery: string
): number {
  const titleLower = rawTitle.toLowerCase();
  const chanLower = channelTitle.toLowerCase();
  const qLower = userQuery.toLowerCase();
  let score = 0;

  // Prefer official Topic / Official Audio tracks whose timing matches studio LRCLIB timestamps
  if (chanLower.endsWith("- topic")) score += 45;
  if (/\bofficial\s*audio\b|\baudio\b|\blyric(al|s)?\b/.test(titleLower)) score += 25;
  if (/\bofficial\s*(music\s*)?video\b/.test(titleLower)) score += 8;

  // Penalize slowed/reverb/8D/live/covers unless explicitly requested
  const noiseTerms = ["slowed", "reverb", "8d", "nightcore", "mashup", "cover", "live", "reaction", "karaoke", "instrumental"];
  for (const term of noiseTerms) {
    if (titleLower.includes(term) && !qLower.includes(term)) {
      score -= 60;
    }
  }

  // Reasonable song duration (60s - 540s)
  if (durationSec >= 60 && durationSec <= 540) score += 15;
  else if (durationSec < 45 || durationSec > 720) score -= 35;

  return score;
}

function cleanVideoTitle(raw: string): string {
  return raw
    .split(/\s*\|\s*/)[0]
    .replace(/\((?:official\s*(?:music\s*)?(?:video|audio|lyric(?:s)?\s*video)|lyric(?:s)?|audio|hd|4k)[^)]*\)/gi, "")
    .replace(/\[(?:official|lyric|audio|4k|hd)[^\]]*\]/gi, "")
    .replace(/\s*[-–—]\s*(?:official|lyric(?:al|s)?|audio|video|full\s*song|4k|hd).*$/i, "")
    .replace(/\b(?:full\s*song|official\s*(?:music\s*)?(?:video|audio)|lyric(?:al|s)?\s*(?:video)?|with\s*lyrics)\b/gi, "")
    .replace(/\s*[-–—]\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = await checkDistributedRateLimit(`yt:${ip}`, 35, 60);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded", configured: true, tracks: [] },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const rawQuery = req.nextUrl.searchParams.get("q");
  const query = sanitizeSearchQuery(rawQuery, 80);
  if (!query) {
    return NextResponse.json({
      configured: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
      cacheBackend: getCacheBackendName(),
      tracks: [],
    });
  }

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({
      configured: false,
      cacheBackend: getCacheBackendName(),
      tracks: [],
    });
  }

  const cacheKey = `yt:v1:${query.toLowerCase()}`;
  const cached = await getCachedJson<Track[]>(cacheKey);
  if (cached && cached.length > 0) {
    return NextResponse.json({
      configured: true,
      cached: true,
      cacheBackend: getCacheBackendName(),
      tracks: cached,
    });
  }

  const tracks = await coalesceRequest<Track[]>(cacheKey, async () => {
    try {
      const params = new URLSearchParams({
        part: "snippet",
        type: "video",
        videoCategoryId: "10",
        maxResults: "8",
        q: `${query} official audio`,
        key: apiKey,
      });

      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
        { signal: AbortSignal.timeout(5500) }
      );

      if (!res.ok) return [];

      const data = (await res.json()) as { items?: YouTubeSearchItem[] };
      const validItems = (data.items || []).filter(
        (item) => item.id?.videoId && isValidYouTubeId(item.id.videoId)
      );

      const videoIds = validItems.map((i) => i.id!.videoId!).join(",");
      const durationMap = new Map<string, number>();

      if (videoIds) {
        try {
          const vidRes = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${encodeURIComponent(
              videoIds
            )}&key=${apiKey}`,
            { signal: AbortSignal.timeout(4000) }
          );
          if (vidRes.ok) {
            const vidJson = (await vidRes.json()) as { items?: YouTubeVideoDetail[] };
            for (const v of vidJson.items || []) {
              if (v.id) {
                durationMap.set(v.id, parseIsoDuration(v.contentDetails?.duration));
              }
            }
          }
        } catch {
          // fallback to default duration if videos call fails
        }
      }

      const mapped: Track[] = validItems
        .map((item) => {
          const videoId = item.id!.videoId!;
          const rawTitle = decodeHtmlEntities(item.snippet?.title || "YouTube Track");
          const rawChannel = decodeHtmlEntities(item.snippet?.channelTitle || "YouTube Music");
          const title = cleanVideoTitle(rawTitle) || rawTitle;
          const channel = rawChannel.replace(/ - Topic$/i, "");
          const dur = durationMap.get(videoId) || 210;
          const artwork =
            item.snippet?.thumbnails?.high?.url ||
            item.snippet?.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

          return {
            track: {
              id: `yt-${videoId}`,
              title,
              artist: channel,
              album: "Single",
              duration: dur,
              artwork,
              source: "youtube" as const,
              streamUrl: "",
              youtubeId: videoId,
              canDownload: false,
              moods: ["Energize", "Late Night"] as Track["moods"],
              genre: "Music",
              qualityLabel: "Full Audio",
              bpm: 108,
            },
            score: scoreYouTubeCandidate(rawTitle, rawChannel, dur, query),
          };
        })
        .sort((a, b) => b.score - a.score)
        .map((x) => x.track);

      if (mapped.length > 0) {
        await setCachedJson(cacheKey, mapped, YT_CACHE_TTL_SEC);
      }

      return mapped;
    } catch {
      return [];
    }
  });

  return NextResponse.json({
    configured: true,
    cached: false,
    cacheBackend: getCacheBackendName(),
    tracks,
  });
}
