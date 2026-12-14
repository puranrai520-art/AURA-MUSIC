import { ArtistProfile, Track } from "@/types/music";
import { audiusProvider } from "./audius";
import { jamendoProvider } from "./jamendo";
import {
  createYouTubeCompanionTrack,
  extractYouTubeVideoId,
  YOUTUBE_COMPANION_PRESETS,
} from "./youtube";

export async function fetchLiveDiscoveryTracks(): Promise<{
  tracks: Track[];
  artists: ArtistProfile[];
  youtubeConfigured?: boolean;
}> {
  const [catalogRes, audius, jamendo] = await Promise.all([
    fetch("/api/catalog", { signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? (r.json() as Promise<{ tracks?: Track[]; artists?: ArtistProfile[] }>) : null))
      .catch(() => null),
    audiusProvider.getTrending(8),
    jamendoProvider.getTrending(6),
  ]);

  const seen = new Set<string>();
  const tracks: Track[] = [];
  for (const t of [...(catalogRes?.tracks || []), ...audius, ...jamendo]) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      tracks.push(t);
    }
  }

  return {
    tracks,
    artists: catalogRes?.artists || [],
  };
}

export async function fetchArtistTracks(artistName: string): Promise<Track[]> {
  try {
    const res = await fetch(`/api/catalog?artist=${encodeURIComponent(artistName)}`, {
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { tracks?: Track[] };
    return data.tracks || [];
  } catch {
    return [];
  }
}

export async function fetchAlbumTracks(
  albumName: string,
  artistName: string,
  collectionId?: number
): Promise<Track[]> {
  try {
    const params = new URLSearchParams({
      album: albumName,
      artist: artistName,
    });
    if (collectionId) {
      params.set("collectionId", String(collectionId));
    }
    const res = await fetch(`/api/catalog?${params.toString()}`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { tracks?: Track[] };
    return data.tracks || [];
  } catch {
    return [];
  }
}

export async function searchAllProviders(
  query: string,
  localCatalog: Track[]
): Promise<{ tracks: Track[]; artists: ArtistProfile[]; youtubeConfigured: boolean }> {
  const trimmed = query.trim();
  if (!trimmed) return { tracks: localCatalog, artists: [], youtubeConfigured: false };

  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return { tracks: [createYouTubeCompanionTrack(ytId)], artists: [], youtubeConfigured: true };
  }

  const lower = trimmed.toLowerCase();
  const localMatches = localCatalog.filter(
    (t) =>
      t.title.toLowerCase().includes(lower) ||
      t.artist.toLowerCase().includes(lower) ||
      t.album.toLowerCase().includes(lower) ||
      (t.genre || "").toLowerCase().includes(lower)
  );

  const ytPresets = YOUTUBE_COMPANION_PRESETS.filter(
    (t) =>
      t.title.toLowerCase().includes(lower) ||
      t.artist.toLowerCase().includes(lower) ||
      lower.includes("youtube")
  );

  const [ytSearch, itunesSearch, artistSearch, audius, jamendo] = await Promise.all([
    fetch(`/api/youtube-search?q=${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(7000),
    })
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{ configured?: boolean; tracks?: Track[] }>)
          : { configured: false, tracks: [] }
      )
      .catch(() => ({ configured: false, tracks: [] })),
    fetch(`/api/catalog?q=${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(5000),
    })
      .then((r) => (r.ok ? (r.json() as Promise<{ tracks?: Track[] }>) : { tracks: [] }))
      .catch(() => ({ tracks: [] })),
    fetch(`/api/catalog?findArtist=${encodeURIComponent(trimmed)}`, {
      signal: AbortSignal.timeout(4500),
    })
      .then((r) => (r.ok ? (r.json() as Promise<{ artists?: ArtistProfile[] }>) : { artists: [] }))
      .catch(() => ({ artists: [] })),
    audiusProvider.search(trimmed, 8),
    jamendoProvider.search(trimmed, 6),
  ]);

  const seen = new Set<string>();
  const combined: Track[] = [];
  for (const t of [
    ...(ytSearch.tracks || []),
    ...(itunesSearch.tracks || []),
    ...localMatches,
    ...audius,
    ...jamendo,
    ...ytPresets,
  ]) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      combined.push(t);
    }
  }

  return {
    tracks: combined,
    artists: artistSearch.artists || [],
    youtubeConfigured: Boolean(ytSearch.configured),
  };
}

/**
 * When playing an iTunes discovery track and YOUTUBE_API_KEY is configured,
 * resolves the full official YouTube audio stream cleanly while keeping metadata & LRCLIB lyrics.
 */
export async function tryResolveYouTubeFullTrack(track: Track): Promise<Track | null> {
  if (track.source !== "itunes") return null;
  try {
    const res = await fetch(
      `/api/youtube-search?q=${encodeURIComponent(`${track.title} ${track.artist}`)}`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { configured?: boolean; tracks?: Track[] };
    const list = json.tracks || [];
    const first = list[0];
    if (!first?.youtubeId) return null;
    const candidates = list
      .map((t) => t.youtubeId)
      .filter((id): id is string => Boolean(id))
      .slice(0, 5);
    return {
      ...track,
      source: "youtube",
      streamUrl: "",
      fallbackStreamUrl: track.fallbackStreamUrl || track.streamUrl,
      youtubeId: first.youtubeId,
      youtubeCandidates: candidates,
      duration: track.duration > 35 ? track.duration : first.duration,
      canDownload: false,
      qualityLabel: "Full Audio",
    };
  } catch {
    return null;
  }
}

export { YOUTUBE_COMPANION_PRESETS, createYouTubeCompanionTrack, extractYouTubeVideoId };
