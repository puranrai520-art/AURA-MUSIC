import { NextRequest, NextResponse } from "next/server";
import {
  checkDistributedRateLimit,
  coalesceRequest,
  getCachedJson,
  setCachedJson,
} from "@/lib/cacheStore";
import { getClientIp, sanitizeSearchQuery } from "@/lib/security";
import { ArtistProfile, Track } from "@/types/music";

interface ItunesQuickRaw {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  collectionId?: number;
  trackNumber?: number;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
}

async function fetchYouTubeAutocomplete(q: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(q)}`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as [string, string[]];
    return Array.isArray(data?.[1]) ? data[1].slice(0, 6) : [];
  } catch {
    return [];
  }
}

async function fetchDeezerQuickArtists(q: string): Promise<ArtistProfile[]> {
  try {
    const res = await fetch(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(q)}&limit=3`,
      { signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{ name?: string; picture_xl?: string; picture_big?: string; nb_fan?: number }>;
    };
    const out: ArtistProfile[] = [];
    for (const item of json.data || []) {
      if (!item.name) continue;
      const pic = item.picture_xl || item.picture_big || "";
      if (!pic || pic.includes("/artist//")) continue;
      const finalPic =
        item.name === "Arijit Singh" ? "/images/artists/arijit-singh.jpg" : pic;
      const fans = item.nb_fan || 0;
      out.push({
        id: `artist-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: item.name,
        avatar: finalPic,
        banner: finalPic,
        verified: true,
        genre: "Artist · AURA",
        monthlyListeners:
          fans >= 1_000_000 ? `${(fans / 1_000_000).toFixed(1)}M fans` : "Verified Artist",
        bio: `Top songs, albums & synced Neon lyrics for ${item.name}.`,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchItunesQuickSongs(q: string): Promise<Track[]> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=5`,
      { signal: AbortSignal.timeout(2800) }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: ItunesQuickRaw[] };
    return (json.results || [])
      .filter((r) => Boolean(r.trackId && r.trackName && r.previewUrl && r.artworkUrl100))
      .map((r) => ({
        id: `itunes-${r.trackId}`,
        title: r.trackName!,
        artist: r.artistName || "Artist",
        album: r.collectionName || "Single",
        collectionId: r.collectionId,
        trackNumber: r.trackNumber,
        duration: Math.max(30, Math.round((r.trackTimeMillis || 180000) / 1000)),
        artwork: r.artworkUrl100!.replace(/100x100bb\.(jpg|png)/i, "600x600bb.$1"),
        source: "itunes",
        streamUrl: r.previewUrl!,
        canDownload: false,
        moods: ["Energize", "Chill"],
        genre: r.primaryGenreName || "Music",
        qualityLabel: "AAC Preview",
      }));
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = await checkDistributedRateLimit(`sug:${ip}`, 100, 60);
  if (!limit.allowed) {
    return NextResponse.json({ suggestions: [], quickTracks: [] }, { status: 429 });
  }

  const q = sanitizeSearchQuery(req.nextUrl.searchParams.get("q"), 60);
  if (q.length < 2) {
    return NextResponse.json({ suggestions: [], quickTracks: [] });
  }

  const cacheKey = `sug:v2:${q.toLowerCase()}`;
  const cached = await getCachedJson<{
    suggestions: string[];
    quickTracks: Track[];
    artists: ArtistProfile[];
  }>(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, cached: true });
  }

  const payload = await coalesceRequest(cacheKey, async () => {
    const [suggestions, quickTracks, artists] = await Promise.all([
      fetchYouTubeAutocomplete(q),
      fetchItunesQuickSongs(q),
      fetchDeezerQuickArtists(q),
    ]);
    const res = { suggestions, quickTracks, artists };
    if (suggestions.length > 0 || quickTracks.length > 0 || artists.length > 0) {
      await setCachedJson(cacheKey, res, 3600);
    }
    return res;
  });

  return NextResponse.json({ ...payload, cached: false });
}
