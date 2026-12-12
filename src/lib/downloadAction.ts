import { downloadTrackForOffline, deleteOfflineTrack } from "@/lib/offlineStorage";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Track } from "@/types/music";

export async function toggleTrackOfflineDownload(track: Track): Promise<{
  ok: boolean;
  message: string;
}> {
  const store = usePlayerStore.getState();
  if (!track.canDownload || track.source === "youtube") {
    return {
      ok: false,
      message: "YouTube companion streams are streaming-only.",
    };
  }

  const isDownloaded = store.downloadedIds.includes(track.id);
  if (isDownloaded) {
    await deleteOfflineTrack(track.id);
    store.removeDownloaded(track.id);
    return { ok: true, message: `Removed "${track.title}" from offline storage.` };
  }

  store.setDownloading(track.id, true);
  const res = await downloadTrackForOffline(track);
  if (res.ok) {
    store.markDownloaded(track.id, res.qualityLabel);
    if (res.lyrics) {
      store.setLyricsForTrack(track.id, res.lyrics);
    }
    return { ok: true, message: `Saved "${track.title}" for offline playback.` };
  }

  store.setDownloading(track.id, false);
  return { ok: false, message: res.error || "Download failed." };
}

