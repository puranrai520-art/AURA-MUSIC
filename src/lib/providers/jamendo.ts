import { AudioProvider } from "./types";
import { createCoverDataUri } from "@/lib/demoAudio";
import { MoodFilter, Track } from "@/types/music";

const JAMENDO_CLIENT_ID = process.env.NEXT_PUBLIC_JAMENDO_CLIENT_ID || "56d30c95";

interface JamendoRawTrack {
  id: string;
  name: string;
  duration: number;
  artist_name: string;
  album_name?: string;
  album_image?: string;
  image?: string;
  audio: string;
  audiodownload?: string;
  audiodownload_allowed?: boolean;
}

function inferMoods(text: string): MoodFilter[] {
  const lower = text.toLowerCase();
  if (/focus|ambient|study|piano/.test(lower)) return ["Focus", "Chill"];
  if (/rock|workout|gym|energy|electro/.test(lower)) return ["Workout", "Energize"];
  return ["Chill", "Late Night"];
}

function normalizeJamendoTrack(raw: JamendoRawTrack): Track {
  const artwork =
    raw.album_image ||
    raw.image ||
    createCoverDataUri(raw.name || "Jamendo", "#A855F7", "#22D3EE", "#07090E", 1);

  return {
    id: `jamendo-${raw.id}`,
    title: raw.name || "Untitled",
    artist: raw.artist_name || "Jamendo Artist",
    album: raw.album_name || "Jamendo Creative Commons",
    duration: Math.max(15, Math.round(raw.duration || 180)),
    artwork,
    source: "jamendo",
    streamUrl: raw.audiodownload_allowed && raw.audiodownload ? raw.audiodownload : raw.audio,
    canDownload: Boolean(raw.audiodownload_allowed ?? true),
    moods: inferMoods(`${raw.name} ${raw.album_name || ""}`),
    genre: "Creative Commons",
    qualityLabel: "320 kbps",
  };
}

export const jamendoProvider: AudioProvider = {
  name: "Jamendo",
  canDownload: true,

  async getTrending(limit = 8): Promise<Track[]> {
    try {
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${JAMENDO_CLIENT_ID}&format=json&limit=${limit}&order=popularity_total&audioformat=mp32`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const json = (await res.json()) as { results?: JamendoRawTrack[] };
      return (json.results || []).filter((t) => Boolean(t.audio)).map(normalizeJamendoTrack);
    } catch {
      return [];
    }
  },

  async search(query: string, limit = 10): Promise<Track[]> {
    if (!query.trim()) return [];
    try {
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${JAMENDO_CLIENT_ID}&format=json&limit=${limit}&search=${encodeURIComponent(
        query
      )}&audioformat=mp32`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const json = (await res.json()) as { results?: JamendoRawTrack[] };
      return (json.results || []).filter((t) => Boolean(t.audio)).map(normalizeJamendoTrack);
    } catch {
      return [];
    }
  },
};

