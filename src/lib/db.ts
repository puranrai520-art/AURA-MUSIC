import Dexie, { Table } from "dexie";
import { LyricsData, Track } from "@/types/music";

export interface OfflineTrackRecord {
  id: string;
  track: Track;
  audioBlob?: Blob;
  artworkBlob?: Blob;
  nativeUri?: string;
  savedAt: number;
  sizeBytes: number;
}

export interface CachedLyricsRecord {
  trackId: string;
  lyrics: LyricsData;
  updatedAt: number;
}

class ObsidianPulseDB extends Dexie {
  offlineTracks!: Table<OfflineTrackRecord, string>;
  lyricsCache!: Table<CachedLyricsRecord, string>;

  constructor() {
    super("ObsidianPulseDB");
    this.version(1).stores({
      offlineTracks: "id, savedAt",
      lyricsCache: "trackId, updatedAt",
    });
  }
}

export const db = typeof window !== "undefined" ? new ObsidianPulseDB() : null;

