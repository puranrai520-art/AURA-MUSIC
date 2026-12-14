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
let ytQuotaCooldownUntil = 0;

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
  const noiseTerms = ["slowed", "reverb", "8d", "nightcore", "mashup", "cover", "live", "reaction", "karaoke", "instrumental", "shorts", "teaser", "status", "ringtone"];
  for (const term of noiseTerms) {
    if (titleLower.includes(term) && !qLower.includes(term)) {
      score -= 60;
    }
  }

  // Reasonable full-song duration (75s - 600s); reject <65s Shorts/previews heavily
  if (durationSec >= 75 && durationSec <= 600) score += 30;
  else if (durationSec < 65) score -= 220;
  else if (durationSec > 900) score -= 45;

  return score;
}

function parseTextDuration(text?: string): number {
  if (!text) return 210;
  const parts = text.trim().split(":").map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return 210;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 210;
}

function extractVideoRenderersFromTree(json: unknown, query: string): Track[] {
  const candidates: Array<{ track: Track; score: number }> = [];
  const seen = new Set<string>();

  const walk = (node: unknown) => {
    if (!node || typeof node !== "object" || candidates.length >= 16) return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    const vr = obj.videoRenderer as Record<string, unknown> | undefined;
    if (vr && typeof vr.videoId === "string" && isValidYouTubeId(vr.videoId)) {
      const videoId = vr.videoId;
      if (!seen.has(videoId)) {
        seen.add(videoId);
        const titleRuns = (vr.title as { runs?: Array<{ text?: string }> } | undefined)?.runs;
        const rawTitle = titleRuns?.map((r) => r.text || "").join("") || "YouTube Track";
        const ownerRuns = (vr.ownerText as { runs?: Array<{ text?: string }> } | undefined)?.runs;
        const rawChannel = ownerRuns?.[0]?.text || "YouTube Music";
        const durText = (vr.lengthText as { simpleText?: string } | undefined)?.simpleText;
        const dur = parseTextDuration(durText);
        if (dur >= 65 && dur <= 900) {
          candidates.push({
            track: {
              id: `yt-${videoId}`,
              title: cleanVideoTitle(rawTitle) || rawTitle,
              artist: rawChannel.replace(/ - Topic$/i, ""),
              album: "Single",
              duration: dur,
              artwork: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              source: "youtube",
              streamUrl: "",
              youtubeId: videoId,
              canDownload: false,
              moods: ["Energize", "Late Night"],
              genre: "Music",
              qualityLabel: "Full Audio",
              bpm: 108,
            },
            score: scoreYouTubeCandidate(rawTitle, rawChannel, dur, query),
          });
        }
      }
    }
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") walk(val);
    }
  };

  walk(json);
  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((c) => c.track);
}

async function filterEmbeddableTracks(tracks: Track[]): Promise<Track[]> {
  if (tracks.length === 0) return [];
  const checks = await Promise.all(
    tracks.slice(0, 8).map(async (tr) => {
      if (!tr.youtubeId) return null;
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(
            `https://www.youtube.com/watch?v=${tr.youtubeId}`
          )}&format=json`,
          { signal: AbortSignal.timeout(2200) }
        );
        return res.ok ? tr : null;
      } catch {
        return null;
      }
    })
  );
  const embeddable = checks.filter((t): t is Track => Boolean(t));
  const finalPool = embeddable.length > 0 ? embeddable : tracks.slice(0, 5);
  const candIds = finalPool
    .map((t) => t.youtubeId)
    .filter((id): id is string => Boolean(id))
    .slice(0, 5);
  return finalPool.map((t) => ({ ...t, youtubeCandidates: candIds }));
}

async function fetchYouTubeInnertubeFallback(query: string): Promise<Track[]> {
  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "WEB",
            clientVersion: "2.20241201.00.00",
            hl: "en",
            gl: "IN",
          },
        },
        query: `${query} song`,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as unknown;
    const rawTracks = extractVideoRenderersFromTree(json, query);
    return await filterEmbeddableTracks(rawTracks);
  } catch {
    return [];
  }
}

async function fetchYouTubePublicFallback(query: string): Promise<Track[]> {
  const innertube = await fetchYouTubeInnertubeFallback(query);
  if (innertube.length > 0) return innertube;

  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} song`)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const marker = "var ytInitialData = ";
    const idx = html.indexOf(marker);
    if (idx === -1) return [];
    const start = idx + marker.length;
    const end = html.indexOf(";</script>", start);
    if (end === -1) return [];
    const json = JSON.parse(html.slice(start, end)) as unknown;
    const rawTracks = extractVideoRenderersFromTree(json, query);
    return await filterEmbeddableTracks(rawTracks);
  } catch {
    return [];
  }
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

  const cacheKey = `yt:v3:${query.toLowerCase()}`;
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
      if (Date.now() < ytQuotaCooldownUntil) {
        const fastRescue = await fetchYouTubePublicFallback(query);
        if (fastRescue.length > 0) await setCachedJson(cacheKey, fastRescue, YT_CACHE_TTL_SEC);
        return fastRescue;
      }

      const params = new URLSearchParams({
        part: "snippet",
        type: "video",
        videoCategoryId: "10",
        videoEmbeddable: "true",
        videoSyndicated: "true",
        maxResults: "10",
        q: query,
        key: apiKey,
      });

      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
        { signal: AbortSignal.timeout(5500), cache: "no-store" }
      );

      if (!res.ok) {
        if (res.status === 429 || res.status === 403) {
          ytQuotaCooldownUntil = Date.now() + 10 * 60 * 1000;
        }
        const rescue = await fetchYouTubePublicFallback(query);
        if (rescue.length > 0) await setCachedJson(cacheKey, rescue, YT_CACHE_TTL_SEC);
        return rescue;
      }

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

      const scored = validItems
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
        .filter((x) => x.track.duration >= 65)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.track);

      const mapped =
        scored.length > 0
          ? await filterEmbeddableTracks(scored)
          : await fetchYouTubePublicFallback(query);

      if (mapped.length > 0) {
        await setCachedJson(cacheKey, mapped, YT_CACHE_TTL_SEC);
      }

      return mapped;
    } catch {
      const rescue = await fetchYouTubePublicFallback(query);
      if (rescue.length > 0) await setCachedJson(cacheKey, rescue, YT_CACHE_TTL_SEC);
      return rescue;
    }
  });

  return NextResponse.json({
    configured: true,
    cached: false,
    cacheBackend: getCacheBackendName(),
    tracks,
  });
}
