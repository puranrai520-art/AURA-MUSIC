import { AudioProvider } from "./types";
import { createCoverDataUri } from "@/lib/demoAudio";
import { MoodFilter, Track } from "@/types/music";

const APP_NAME = "AETHER_OBSIDIAN_PLAYER";
let cachedHost: string | null = null;

async function getAudiusHost(): Promise<string> {
  if (cachedHost) return cachedHost;
  try {
    const res = await fetch("https://api.audius.co", {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: string[] };
      if (json.data && json.data.length > 0) {
        cachedHost = json.data[0];
        return cachedHost;
      }
    }
  } catch {
    // fallback host below
  }
  return "https://discoveryprovider.audius.co";
}

interface AudiusRawTrack {
  id: string;
  title: string;
  duration: number;
  genre?: string;
  mood?: string;
  user?: {
    name?: string;
    handle?: string;
    profile_picture?: { "150x150"?: string; "480x480"?: string };
  };
  artwork?: { "150x150"?: string; "480x480"?: string; "1000x1000"?: string };
}

function mapAudiusMoods(genre = "", mood = ""): MoodFilter[] {
  const combined = `${genre} ${mood}`.toLowerCase();
  const moods: MoodFilter[] = [];
  if (/electronic|house|techno|edm|dance|synth/.test(combined)) moods.push("Energize", "Workout");
  if (/lo-fi|lofi|chill|ambient|jazz|acoustic/.test(combined)) moods.push("Chill", "Focus");
  if (/hip|rap|trap/.test(combined)) moods.push("Workout", "Late Night");
  if (/night|deep|soul/.test(combined)) moods.push("Late Night");
  return moods.length > 0 ? moods : ["Energize", "Late Night"];
}

function normalizeAudiusTrack(raw: AudiusRawTrack, host: string): Track {
  const artwork =
    raw.artwork?.["480x480"] ||
    raw.artwork?.["1000x1000"] ||
    raw.artwork?.["150x150"] ||
    createCoverDataUri(raw.title || "Audius", "#FF2E54", "#FB7185", "#07090E", 0);

  return {
    id: `audius-${raw.id}`,
    title: raw.title || "Untitled",
    artist: raw.user?.name || raw.user?.handle || "Audius Artist",
    album: raw.genre ? `${raw.genre} · Audius` : "Audius Open Catalog",
    duration: Math.max(15, Math.round(raw.duration || 180)),
    artwork,
    source: "audius",
    streamUrl: `${host}/v1/tracks/${raw.id}/stream?app_name=${APP_NAME}`,
    canDownload: true,
    moods: mapAudiusMoods(raw.genre, raw.mood),
    genre: raw.genre || "Electronic",
    qualityLabel: "320 kbps",
    artistAvatar: raw.user?.profile_picture?.["150x150"],
  };
}

export const audiusProvider: AudioProvider = {
  name: "Audius",
  canDownload: true,

  async getTrending(limit = 10): Promise<Track[]> {
    try {
      const host = await getAudiusHost();
      const res = await fetch(
        `${host}/v1/tracks/trending?app_name=${APP_NAME}&limit=${limit}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return [];
      const json = (await res.json()) as { data?: AudiusRawTrack[] };
      return (json.data || []).map((t) => normalizeAudiusTrack(t, host));
    } catch {
      return [];
    }
  },

  async search(query: string, limit = 12): Promise<Track[]> {
    if (!query.trim()) return [];
    try {
      const host = await getAudiusHost();
      const res = await fetch(
        `${host}/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=${APP_NAME}&limit=${limit}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (!res.ok) return [];
      const json = (await res.json()) as { data?: AudiusRawTrack[] };
      return (json.data || []).map((t) => normalizeAudiusTrack(t, host));
    } catch {
      return [];
    }
  },
};

