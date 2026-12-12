import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { db } from "@/lib/db";
import { synthesizeTrackWavBlob } from "@/lib/demoAudio";
import { fetchLyricsFromLrclib } from "@/lib/lyrics";
import { LyricsData, Track } from "@/types/music";

const offlineObjectUrlCache = new Map<string, string>();

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read audio blob"));
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

export async function downloadTrackForOffline(track: Track): Promise<{
  ok: boolean;
  qualityLabel: string;
  lyrics?: LyricsData;
  error?: string;
}> {
  if (!track.canDownload || track.source === "youtube") {
    return {
      ok: false,
      qualityLabel: track.qualityLabel || "Stream Only",
      error: "Embedded YouTube streams cannot be downloaded offline.",
    };
  }

  try {
    let audioBlob: Blob;

    if (track.source === "studio") {
      audioBlob = synthesizeTrackWavBlob(
        track.id,
        track.seedNotes,
        track.seedTempo,
        track.duration
      );
    } else if (track.streamUrl) {
      const res = await fetch(track.streamUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      audioBlob = await res.blob();
    } else {
      throw new Error("No downloadable stream URL available");
    }

    let nativeUri: string | undefined;
    if (Capacitor.isNativePlatform()) {
      const base64 = await blobToBase64(audioBlob);
      const fileName = `aether_${track.id.replace(/[^a-zA-Z0-9_-]/g, "_")}.audio`;
      const written = await Filesystem.writeFile({
        path: fileName,
        data: base64,
        directory: Directory.Data,
      });
      nativeUri = written.uri;
    }

    const lyrics = await fetchLyricsFromLrclib(track);
    if (db) {
      await db.lyricsCache.put({
        trackId: track.id,
        lyrics,
        updatedAt: Date.now(),
      });
      await db.offlineTracks.put({
        id: track.id,
        track: {
          ...track,
          isDownloaded: true,
          downloadedAt: Date.now(),
          hasSyncedLyrics: lyrics.synced,
        },
        audioBlob: nativeUri ? undefined : audioBlob,
        nativeUri,
        savedAt: Date.now(),
        sizeBytes: audioBlob.size,
      });
    }

    const url = URL.createObjectURL(audioBlob);
    offlineObjectUrlCache.set(track.id, url);

    return {
      ok: true,
      qualityLabel: track.qualityLabel || (track.source === "studio" ? "FLAC" : "320 kbps"),
      lyrics,
    };
  } catch (err) {
    return {
      ok: false,
      qualityLabel: track.qualityLabel || "320 kbps",
      error: err instanceof Error ? err.message : "Offline download failed",
    };
  }
}

export async function getOfflineAudioUrl(trackId: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const cachedUrl = offlineObjectUrlCache.get(trackId);
  if (cachedUrl) return cachedUrl;
  if (!db) return null;

  try {
    const record = await db.offlineTracks.get(trackId);
    if (!record) return null;
    if (record.nativeUri) {
      return Capacitor.convertFileSrc(record.nativeUri);
    }
    if (record.audioBlob) {
      const url = URL.createObjectURL(record.audioBlob);
      offlineObjectUrlCache.set(trackId, url);
      return url;
    }
  } catch {
    return null;
  }
  return null;
}

export async function saveOfflineLyrics(trackId: string, lyrics: LyricsData): Promise<void> {
  if (!db) return;
  try {
    await db.lyricsCache.put({
      trackId,
      lyrics,
      updatedAt: Date.now(),
    });
  } catch {
    // ignore storage quota errors
  }
}

export async function getOfflineLyrics(trackId: string): Promise<LyricsData | null> {
  if (!db) return null;
  try {
    const rec = await db.lyricsCache.get(trackId);
    if (!rec?.lyrics || rec.lyrics.source === "fallback") return null;
    return rec.lyrics;
  } catch {
    return null;
  }
}

export async function loadAllOfflineTracks(): Promise<Track[]> {
  if (!db) return [];
  try {
    const rows = await db.offlineTracks.orderBy("savedAt").reverse().toArray();
    return rows.map((r) => ({ ...r.track, isDownloaded: true }));
  } catch {
    return [];
  }
}

export async function deleteOfflineTrack(trackId: string): Promise<void> {
  const cachedUrl = offlineObjectUrlCache.get(trackId);
  if (cachedUrl) {
    URL.revokeObjectURL(cachedUrl);
    offlineObjectUrlCache.delete(trackId);
  }
  if (!db) return;
  try {
    const existing = await db.offlineTracks.get(trackId);
    if (existing?.nativeUri && Capacitor.isNativePlatform()) {
      const path = existing.nativeUri.split("/").pop();
      if (path) {
        await Filesystem.deleteFile({ path, directory: Directory.Data }).catch(() => {});
      }
    }
    await db.offlineTracks.delete(trackId);
  } catch {
    // ignore
  }
}

