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
    name: "Kumar Sanu",
    genre: "90s Bollywood · Melody",
    listeners: "22.8M monthly listeners",
    bio: "King of 90s Bollywood melody known for evergreen hits across DDLJ, Aashiqui, and Saajan.",
  },
  {
    name: "Udit Narayan",
    genre: "90s Bollywood · Classics",
    listeners: "21.5M monthly listeners",
    bio: "Legendary playback voice behind 90s & 2000s Hindi cinema classics.",
  },
  {
    name: "Lata Mangeshkar",
    genre: "Evergreen Hindi · 90s",
    listeners: "19.6M monthly listeners",
    bio: "The Nightingale of India whose timeless voice defined generations of Hindi cinema.",
  },
  {
    name: "Kishore Kumar",
    genre: "Retro Bollywood · Evergreen",
    listeners: "18.4M monthly listeners",
    bio: "Unmatched Bollywood legend behind soulful melodies and timeless retro grooves.",
  },
  {
    name: "Sonu Nigam",
    genre: "Bollywood · Soul",
    listeners: "23.1M monthly listeners",
    bio: "Versatile Indian playback icon celebrated for Kal Ho Naa Ho and timeless romantic ballads.",
  },
  {
    name: "Shreya Ghoshal",
    genre: "Bollywood · Classical",
    listeners: "31.2M monthly listeners",
    bio: "India's celebrated vocalist crafting timeless romantic & classical cinema hits.",
  },
  {
    name: "Sidhu Moose Wala",
    genre: "Punjabi · Hip-Hop",
    listeners: "27.4M monthly listeners",
    bio: "Iconic Punjabi lyricist and powerhouse behind timeless anthems like 295 and The Last Ride.",
  },
  {
    name: "Atif Aslam",
    genre: "Hindi Rock · Soul",
    listeners: "25.9M monthly listeners",
    bio: "Powerhouse vocalist renowned for Tera Hone Laga Hoon and soulful acoustic anthems.",
  },
  {
    name: "Shubh",
    genre: "Punjabi · Trap",
    listeners: "20.4M monthly listeners",
    bio: "Bass-heavy Punjabi chart-topper behind Cheques, Still Rollin, and No Love.",
  },
  {
    name: "Dua Lipa",
    genre: "English Pop · Dance",
    listeners: "74.2M monthly listeners",
    bio: "Grammy-winning global pop icon blending disco basslines with stadium hooks.",
  },
  {
    name: "Ed Sheeran",
    genre: "English Pop · Acoustic",
    listeners: "82.6M monthly listeners",
    bio: "Chart-topping singer-songwriter known for Shape of You, Perfect, and Sapphire.",
  },
  {
    name: "Coldplay",
    genre: "Alternative · Stadium Rock",
    listeners: "89.1M monthly listeners",
    bio: "Atmospheric stadium icons behind Viva La Vida, Yellow, and A Sky Full of Stars.",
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

function mapGenreToMoods(genre = "", artist = ""): MoodFilter[] {
  const g = genre.toLowerCase();
  const a = artist.toLowerCase();
  if (/kumar sanu|udit narayan|alka yagnik|lata mangeshkar|kishore kumar|sonu nigam/.test(a)) {
    return ["90s Gold", "Chill"];
  }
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
    const url = item?.picture_xl || item?.picture_big || item?.picture_medium || null;
    if (!url || url.includes("/artist//")) return null;
    return url;
  } catch {
    return null;
  }
}

async function searchDynamicArtists(query: string): Promise<ArtistProfile[]> {
  try {
    const res = await fetch(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(query)}&limit=5`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{
        id?: number;
        name?: string;
        picture_xl?: string;
        picture_big?: string;
        nb_fan?: number;
      }>;
    };
    const out: ArtistProfile[] = [];
    for (const item of json.data || []) {
      if (!item.name) continue;
      const custom = CUSTOM_ARTIST_PHOTOS[item.name];
      const pic = custom || item.picture_xl || item.picture_big || "";
      if (!pic || pic.includes("/artist//")) continue;
      const fans = item.nb_fan || 0;
      const listeners =
        fans >= 1_000_000
          ? `${(fans / 1_000_000).toFixed(1)}M fans`
          : fans >= 1_000
            ? `${Math.round(fans / 1_000)}K fans`
            : "Verified Artist";
      out.push({
        id: `artist-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: item.name,
        avatar: pic,
        banner: pic,
        verified: true,
        genre: "Artist · AURA Catalog",
        monthlyListeners: listeners,
        bio: `Top songs, albums & synced Neon lyrics for ${item.name}.`,
      });
    }
    return out;
  } catch {
    return [];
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
        moods: mapGenreToMoods(r.primaryGenreName, r.artistName),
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
            moods: mapGenreToMoods(r.primaryGenreName, r.artistName || artistName),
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
  const findArtistParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("findArtist"), 60);
  const artistParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("artist"), 60);
  const queryParam = sanitizeSearchQuery(req.nextUrl.searchParams.get("q"), 80);

  if (findArtistParam) {
    const cacheKey = `cat:v1:findArtist:${findArtistParam.toLowerCase()}`;
    const cached = await getCachedJson<ArtistProfile[]>(cacheKey);
    if (cached) return NextResponse.json({ artists: cached, cached: true });

    const artists = await coalesceRequest(cacheKey, async () => {
      const list = await searchDynamicArtists(findArtistParam);
      if (list.length > 0) await setCachedJson(cacheKey, list, 12 * 3600);
      return list;
    });
    return NextResponse.json({ artists });
  }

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

  const homeKey = "cat:v4:home";
  const cachedHome = await getCachedJson<{ tracks: Track[]; artists: ArtistProfile[] }>(homeKey);
  if (cachedHome) {
    return NextResponse.json({ ...cachedHome, cached: true });
  }

  const payload = await coalesceRequest(homeKey, async () => {
    const [batches, artistPhotos] = await Promise.all([
      Promise.all(FEATURED_ARTISTS.map((a) => fetchItunesTracks(a.name, 2))),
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
    for (let row = 0; row < 2; row++) {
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
