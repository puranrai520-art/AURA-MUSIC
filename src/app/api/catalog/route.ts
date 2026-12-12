import { NextRequest, NextResponse } from "next/server";
import {
  checkDistributedRateLimit,
  coalesceRequest,
  getCachedJson,
  setCachedJson,
} from "@/lib/cacheStore";
import { getClientIp, sanitizeSearchQuery } from "@/lib/security";
import { ArtistProfile, MoodFilter, Track } from "@/types/music";

interface ItunesTrackRaw {
  wrapperType?: string;
  trackId?: number;
  collectionId?: number;
  trackNumber?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
}

const FEATURED_ARTISTS: Array<{
  name: string;
  genre: string;
  listeners: string;
  bio: string;
}> = [
  {
    name: "Diljit Dosanjh",
    genre: "Punjabi · Pop",
    listeners: "24.6M monthly listeners",
    bio: "Global Punjabi superstar blending bhangra, trap basslines, and stadium pop anthems.",
  },
  {
    name: "Karan Aujla",
    genre: "Punjabi · Hip-Hop",
    listeners: "21.2M monthly listeners",
    bio: "Punjabi lyricist and hitmaker known for razor-sharp hooks and hard-hitting 808 beats.",
  },
  {
    name: "AP Dhillon",
    genre: "Punjabi · Synthwave",
    listeners: "18.9M monthly listeners",
    bio: "Indo-Canadian artist merging moody nocturnal synthwave with Punjabi vocals.",
  },
  {
    name: "Arijit Singh",
    genre: "Bollywood · Soul",
    listeners: "44.8M monthly listeners",
    bio: "Iconic contemporary Indian playback singer celebrated for soaring acoustic and nocturnal ballads.",
  },
  {
    name: "Pritam",
    genre: "Bollywood · Indie Fusion",
    listeners: "38.2M monthly listeners",
    bio: "Hitmaker composer blending modern pop textures, lush strings, and infectious hooks.",
  },
  {
    name: "A.R. Rahman",
    genre: "Soundtrack · Electronic",
    listeners: "32.5M monthly listeners",
    bio: "Academy Award-winning composer merging orchestral depth with boundary-pushing electronic sound.",
  },
  {
    name: "King",
    genre: "Desi Hip-Hop · Pop",
    listeners: "19.4M monthly listeners",
    bio: "Genre-bending Indian rapper and melodic storyteller crafting chart-topping late-night anthems.",
  },
  {
    name: "The Weeknd",
    genre: "Synth-Pop · R&B",
    listeners: "112M monthly listeners",
    bio: "Obsidian neon synthwave visionary known for nocturnal 80s-inspired stadium anthems.",
  },
  {
    name: "Tame Impala",
    genre: "Psychedelic · Indie",
    listeners: "29.1M monthly listeners",
    bio: "Hypnotic analog synth and phased-guitar project led by Kevin Parker.",
  },
];

function mapGenreToMoods(genre = ""): MoodFilter[] {
  const g = genre.toLowerCase();
  if (/hip|rap|dance|electronic|pop|punjabi/.test(g)) return ["Energize", "Workout"];
  if (/acoustic|soundtrack|classical|ambient/.test(g)) return ["Chill", "Focus"];
  return ["Late Night", "Chill"];
}

const CUSTOM_ARTIST_PHOTOS: Record<string, string> = {
  "Arijit Singh": "/images/artists/arijit-singh.jpg",
};

function upscaleArtwork(url?: string, fallbackArtist = ""): string {
  if (!url) {
    if (/arijit\s*singh/i.test(fallbackArtist)) {
      return CUSTOM_ARTIST_PHOTOS["Arijit Singh"];
    }
    return "";
  }
  return url.replace(/100x100bb\.(jpg|png)/i, "600x600bb.$1");
}

async function fetchDeezerArtistPhoto(name: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=1`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{ picture_xl?: string; picture_big?: string; picture_medium?: string }>;
    };
    const item = json.data?.[0];
    return item?.picture_xl || item?.picture_big || item?.picture_medium || null;
  } catch {
    return null;
  }
}

async function fetchItunesTracks(term: string, limit = 8): Promise<Track[]> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: ItunesTrackRaw[] };
    return (json.results || [])
      .filter((r) => Boolean(r.trackId && r.trackName && r.previewUrl && r.artworkUrl100))
      .map((r) => ({
        id: `itunes-${r.trackId}`,
        title: r.trackName!,
        artist: r.artistName || "Unknown Artist",
        album: r.collectionName || "Single",
        collectionId: r.collectionId,
        trackNumber: r.trackNumber,
        duration: Math.max(30, Math.round((r.trackTimeMillis || 180000) / 1000)),
        artwork: upscaleArtwork(r.artworkUrl100, r.artistName),
        source: "itunes",
        streamUrl: r.previewUrl!,
        canDownload: false,
        moods: mapGenreToMoods(r.primaryGenreName),
        genre: r.primaryGenreName || "Pop",
        qualityLabel: "AAC Preview",
      }));
  } catch {
    return [];
  }
}

async function fetchItunesAlbumTracks(
  albumName: string,
  artistName: string,
  collectionId?: string
): Promise<Track[]> {
  try {
    if (collectionId && /^\d+$/.test(collectionId)) {
      const lookupRes = await fetch(
        `https://itunes.apple.com/lookup?id=${collectionId}&entity=song&limit=50`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (lookupRes.ok) {
        const json = (await lookupRes.json()) as { results?: ItunesTrackRaw[] };
        const songs = (json.results || [])
          .filter((r) => Boolean(r.trackId && r.trackName && r.previewUrl))
          .sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999))
          .map((r) => ({
            id: `itunes-${r.trackId}`,
            title: r.trackName!,
            artist: r.artistName || artistName || "Artist",
            album: r.collectionName || albumName,
            collectionId: r.collectionId,
            trackNumber: r.trackNumber,
            duration: Math.max(30, Math.round((r.trackTimeMillis || 180000) / 1000)),
            artwork: upscaleArtwork(r.artworkUrl100, r.artistName || artistName),
            source: "itunes" as const,
            streamUrl: r.previewUrl!,
            canDownload: false,
            moods: mapGenreToMoods(r.primaryGenreName),
            genre: r.primaryGenreName || "Pop",
            qualityLabel: "AAC Preview",
          }));
        if (songs.length > 0) return songs;
      }
    }

    const searchSongs = await fetchItunesTracks(
      `${albumName} ${artistName}`.trim(),
      25
    );
    const normAlbum = albumName.toLowerCase().trim();
    const matched = searchSongs.filter(
      (s) => s.album.toLowerCase().includes(normAlbum) || normAlbum.includes(s.album.toLowerCase())
    );
    const finalTracks = matched.length > 0 ? matched : searchSongs;
    return finalTracks.sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999));
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = await checkDistributedRateLimit(`cat:${ip}`, 60, 60);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const albumParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("album"), 80);
  const collectionIdParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("collectionId"), 24);
  const artistParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("artist"), 60);
  const queryParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("q"), 80);

  if (albumParam) {
    const cacheKey = `cat:v1:album:${collectionIdParam || albumParam.toLowerCase()}:${artistParam.toLowerCase()}`;
    const cached = await getCachedJson<Track[]>(cacheKey);
    if (cached) return NextResponse.json({ tracks: cached, cached: true });

    const tracks = await coalesceRequest(cacheKey, async () => {
      const list = await fetchItunesAlbumTracks(albumParam, artistParam, collectionIdParam);
      if (list.length > 0) await setCachedJson(cacheKey, list, 12 * 3600);
      return list;
    });
    return NextResponse.json({ tracks });
  }

  if (artistParam) {
    const cacheKey = `cat:v1:artist:${artistParam.toLowerCase()}`;
    const cached = await getCachedJson<Track[]>(cacheKey);
    if (cached) return NextResponse.json({ tracks: cached, cached: true });

    const tracks = await coalesceRequest(cacheKey, async () => {
      const list = await fetchItunesTracks(artistParam, 12);
      if (list.length > 0) await setCachedJson(cacheKey, list, 12 * 3600);
      return list;
    });
    return NextResponse.json({ tracks });
  }

  if (queryParam) {
    const cacheKey = `cat:v1:q:${queryParam.toLowerCase()}`;
    const cached = await getCachedJson<Track[]>(cacheKey);
    if (cached) return NextResponse.json({ tracks: cached, cached: true });

    const tracks = await coalesceRequest(cacheKey, async () => {
      const list = await fetchItunesTracks(queryParam, 10);
      if (list.length > 0) await setCachedJson(cacheKey, list, 6 * 3600);
      return list;
    });
    return NextResponse.json({ tracks });
  }

  const homeKey = "cat:v3:home";
  const cachedHome = await getCachedJson<{ tracks: Track[]; artists: ArtistProfile[] }>(homeKey);
  if (cachedHome) {
    return NextResponse.json({ ...cachedHome, cached: true });
  }

  const payload = await coalesceRequest(homeKey, async () => {
    const [batches, artistPhotos] = await Promise.all([
      Promise.all(FEATURED_ARTISTS.map((a) => fetchItunesTracks(a.name, 4))),
      Promise.all(
        FEATURED_ARTISTS.map((a) =>
          CUSTOM_ARTIST_PHOTOS[a.name]
            ? Promise.resolve(CUSTOM_ARTIST_PHOTOS[a.name])
            : fetchDeezerArtistPhoto(a.name)
        )
      ),
    ]);

    const artists: ArtistProfile[] = FEATURED_ARTISTS.map((meta, idx) => {
      const sampleTrack = batches[idx]?.[0];
      const art = CUSTOM_ARTIST_PHOTOS[meta.name] || artistPhotos[idx] || sampleTrack?.artwork || "";
      return {
        id: `artist-${meta.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: meta.name,
        avatar: art,
        banner: art,
        verified: true,
        genre: meta.genre,
        monthlyListeners: meta.listeners,
        bio: meta.bio,
      };
    }).filter((a) => Boolean(a.avatar));

    const tracks: Track[] = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < batches.length; col++) {
        const tr = batches[col]?.[row];
        if (tr) tracks.push(tr);
      }
    }

    const result = { tracks, artists };
    if (tracks.length > 0) {
      await setCachedJson(homeKey, result, 6 * 3600);
    }
    return result;
  });

  return NextResponse.json(payload);
}
