import { parseBlob } from "music-metadata";
import { db } from "@/lib/db";
import { createCoverDataUri } from "@/lib/demoAudio";
import { fetchLyricsFromLrclib } from "@/lib/lyrics";
import { Track } from "@/types/music";

const AUDIO_EXTENSIONS = /\.(mp3|m4a|wav|flac|ogg|aac)$/i;

function inferQualityLabel(fileName: string, bitrate?: number): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".flac")) return "FLAC";
  if (lower.endsWith(".wav")) return "WAV";
  if (bitrate && bitrate >= 280000) return "320 kbps";
  if (bitrate && bitrate >= 192000) return "256 kbps";
  return "Local HQ";
}

function uint8ToDataUrl(data: Uint8Array, mime: string): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < data.length; i += chunkSize) {
    const slice = data.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

async function readAudioDurationFallback(blobUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 180);
    };
    audio.onerror = () => resolve(180);
    audio.src = blobUrl;
  });
}

export async function importLocalAudioFiles(fileList: FileList | File[]): Promise<Track[]> {
  const files = Array.from(fileList).filter(
    (f) => f.type.startsWith("audio/") || AUDIO_EXTENSIONS.test(f.name)
  );

  const importedTracks: Track[] = [];

  for (const file of files) {
    const id = `local-${file.name}-${file.size}-${file.lastModified}`.replace(/[^a-zA-Z0-9_-]/g, "_");
    const blobUrl = URL.createObjectURL(file);

    let title = file.name.replace(AUDIO_EXTENSIONS, "").replace(/[_-]+/g, " ").trim();
    let artist = "Local Library";
    let album = "Imported Audio";
    let duration = 0;
    let bitrate: number | undefined;
    let artwork = createCoverDataUri(title || "Local Track", "#10F5A8", "#22D3EE", "#07090E", 2);

    try {
      const metadata = await parseBlob(file);
      if (metadata.common.title) title = metadata.common.title;
      if (metadata.common.artist) artist = metadata.common.artist;
      if (metadata.common.album) album = metadata.common.album;
      if (metadata.format.duration) duration = Math.round(metadata.format.duration);
      if (metadata.format.bitrate) bitrate = metadata.format.bitrate;

      const pic = metadata.common.picture?.[0];
      if (pic && pic.data?.length) {
        artwork = uint8ToDataUrl(pic.data, pic.format || "image/jpeg");
      }
    } catch {
      // Metadata parse fallback uses filename cleanly
    }

    if (!duration) {
      duration = await readAudioDurationFallback(blobUrl);
    }

    const track: Track = {
      id,
      title: title || "Untitled Track",
      artist,
      album,
      duration,
      artwork,
      source: "local",
      streamUrl: blobUrl,
      canDownload: true,
      isDownloaded: true,
      downloadedAt: Date.now(),
      moods: ["Chill", "Focus"],
      genre: "Local Import",
      qualityLabel: inferQualityLabel(file.name, bitrate),
    };

    const lyrics = await fetchLyricsFromLrclib(track);
    track.hasSyncedLyrics = lyrics.synced;

    if (db) {
      await db.lyricsCache.put({
        trackId: track.id,
        lyrics,
        updatedAt: Date.now(),
      });
      await db.offlineTracks.put({
        id: track.id,
        track,
        audioBlob: file,
        savedAt: Date.now(),
        sizeBytes: file.size,
      });
    }

    importedTracks.push(track);
  }

  return importedTracks;
}

