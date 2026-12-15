export type TrackSource =
  | "studio"
  | "audius"
  | "jamendo"
  | "local"
  | "youtube"
  | "itunes";

export type MoodFilter =
  | "All"
  | "90s Gold"
  | "Energize"
  | "Chill"
  | "Focus"
  | "Workout"
  | "Late Night";

export type AuraLoaderVariant = "waveform" | "orbital" | "prism";
export type AuraThemePreset = "aurora" | "ultraviolet" | "emerald";

export type RepeatMode = "off" | "all" | "one";
export type NeonSubMode = "calm" | "kinetic";
export type AppView = "home" | "search" | "library" | "downloads" | "history" | "artist" | "album";
export type LibraryFilter = "all" | "playlists" | "downloaded" | "artists";
export type NowPlayingTab = "up-next" | "lyrics" | "related";

export interface PaletteColors {
  primary: string; // hex e.g. #38BDF8
  secondary: string; // hex e.g. #818CF8
  primaryRgb: string; // "56, 189, 248"
  secondaryRgb: string; // "129, 140, 248"
}

export interface LyricWord {
  time: number; // seconds
  endTime: number; // seconds
  text: string;
}

export interface LyricLine {
  id: string;
  time: number; // seconds
  endTime: number; // seconds
  text: string;
  words: LyricWord[];
}

export interface LyricsData {
  trackId: string;
  source: "lrclib" | "embedded" | "user-lrc" | "fallback";
  synced: boolean;
  autoSynced?: boolean;
  lines: LyricLine[];
  plainLyrics?: string;
  rawLrc?: string;
}

export interface AuthUser {
  username: string;
  displayName: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  collectionId?: number;
  trackNumber?: number;
  duration: number; // seconds
  artwork: string;
  source: TrackSource;
  streamUrl: string;
  fallbackStreamUrl?: string;
  youtubeId?: string;
  youtubeCandidates?: string[];
  canDownload: boolean;
  moods: MoodFilter[];
  genre?: string;
  bpm?: number;
  qualityLabel?: string; // "320 kbps" | "FLAC" | "WAV" | "HQ Stream"
  hasSyncedLyrics?: boolean;
  isDownloaded?: boolean;
  downloadedAt?: number;
  artistBio?: string;
  artistAvatar?: string;
  palette?: PaletteColors;
  seedNotes?: number[]; // used by local studio synth fallback
  seedTempo?: number;
  lrcText?: string;
}

export interface HistoryEntry {
  track: Track;
  playedAt: number;
}

export interface AlbumDetail {
  id: string;
  collectionId?: number;
  title: string;
  artist: string;
  artwork: string;
  tracks: Track[];
}

export interface ArtistProfile {
  id: string;
  name: string;
  avatar: string;
  banner: string;
  verified: boolean;
  genre: string;
  monthlyListeners: string;
  bio: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  cover: string;
  trackIds: string[];
  kind: "playlist" | "artist";
  pinned?: boolean;
  isCustom?: boolean;
}

export interface AudioMetrics {
  bass: number; // 0..1
  mid: number; // 0..1
  treble: number; // 0..1
  energy: number; // 0..1
  beatPulse: number; // 0..1 decaying peak
  bands: number[]; // 16 normalized frequency bands
}
