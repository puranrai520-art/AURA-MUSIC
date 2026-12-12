import { Track } from "@/types/music";

/**
 * Official YouTube Companion Mode (Streaming Only).
 * Strictly sets `canDownload: false` to stay compliant.
 */

export const YOUTUBE_COMPANION_PRESETS: Track[] = [
  {
    id: "yt-jfKfPfyJRdk",
    title: "lofi hip hop radio · chill beats",
    artist: "Lofi Girl (YouTube Companion)",
    album: "YouTube Official Stream",
    duration: 240,
    artwork: "https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg",
    source: "youtube",
    streamUrl: "",
    youtubeId: "jfKfPfyJRdk",
    canDownload: false,
    moods: ["Chill", "Focus", "Late Night"],
    genre: "Lo-Fi Stream",
    qualityLabel: "Stream Only",
    bpm: 84,
  },
  {
    id: "yt-4xDzrJKXOOY",
    title: "synthwave radio · chill synth beats",
    artist: "Lofi Girl Synthwave",
    album: "YouTube Official Stream",
    duration: 240,
    artwork: "https://i.ytimg.com/vi/4xDzrJKXOOY/hqdefault.jpg",
    source: "youtube",
    streamUrl: "",
    youtubeId: "4xDzrJKXOOY",
    canDownload: false,
    moods: ["Late Night", "Focus"],
    genre: "Synthwave Stream",
    qualityLabel: "Stream Only",
    bpm: 106,
  },
];

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace("/", "").slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (url.hostname.includes("youtube.com")) {
      const v = url.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split("/");
      const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (embedIdx >= 0 && parts[embedIdx + 1]) {
        return parts[embedIdx + 1].slice(0, 11);
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function createYouTubeCompanionTrack(
  videoId: string,
  title = `YouTube Companion · ${videoId}`,
  artist = "YouTube Official Stream"
): Track {
  return {
    id: `yt-${videoId}`,
    title,
    artist,
    album: "YouTube Official Stream",
    duration: 240,
    artwork: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    source: "youtube",
    streamUrl: "",
    youtubeId: videoId,
    canDownload: false,
    moods: ["Late Night", "Chill"],
    genre: "YouTube Companion",
    qualityLabel: "Stream Only",
    bpm: 105,
  };
}

