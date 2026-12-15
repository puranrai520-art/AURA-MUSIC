import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AlbumDetail,
  AppView,
  ArtistProfile,
  AuraLoaderVariant,
  AuraThemePreset,
  AuthUser,
  HistoryEntry,
  LyricsData,
  MoodFilter,
  NeonSubMode,
  NowPlayingTab,
  PaletteColors,
  Playlist,
  RepeatMode,
  Track,
} from "@/types/music";
import { SEED_ARTISTS, SEED_PLAYLISTS, SEED_TRACKS } from "@/lib/catalogSeed";
import { audioEngine } from "@/lib/audioEngine";
import { createCoverDataUri, getStudioTrackStreamUrl } from "@/lib/demoAudio";
import { extractPaletteFromImage } from "@/lib/colorExtractor";
import { fetchLyricsFromLrclib } from "@/lib/lyrics";
import { initNativeAudioListeners } from "@/lib/nativeAudioBridge";
import { getOfflineAudioUrl, getOfflineLyrics } from "@/lib/offlineStorage";
import { tryResolveYouTubeFullTrack } from "@/lib/providers";

const failedFallbackTracks = new Set<string>();
const failedYoutubeIds = new Set<string>();

const DEFAULT_PALETTE: PaletteColors = {
  primary: "#38BDF8",
  secondary: "#818CF8",
  primaryRgb: "56, 189, 248",
  secondaryRgb: "129, 140, 248",
};

interface PlayerState {
  catalog: Track[];
  artists: ArtistProfile[];
  playlists: Playlist[];
  queue: Track[];
  history: HistoryEntry[];
  currentTrackId: string | null;
  isPlaying: boolean;
  trackLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  autoplaySimilar: boolean;
  likedIds: string[];
  followedArtistIds: string[];
  downloadedIds: string[];
  downloadingIds: string[];
  neonMode: boolean;
  neonSubMode: NeonSubMode;
  hinglishLyrics: boolean;
  lyricOffsetSec: number;
  sleepTimerEndsAt: number | null;
  sleepTimerLabel: string | null;
  syncHandle: string | null;
  authUser: AuthUser | null;
  savedTracksMap: Record<string, Track>;
  shareModalOpen: boolean;
  sleepModalOpen: boolean;
  syncModalOpen: boolean;
  authModalOpen: boolean;
  nowPlayingOpen: boolean;
  nowPlayingTab: NowPlayingTab;
  activeView: AppView;
  activeMood: MoodFilter;
  activePlaylistId: string | null;
  activeArtistId: string | null;
  activeAlbum: AlbumDetail | null;
  playlistPickerTrackId: string | null;
  createPlaylistModalOpen: boolean;
  searchQuery: string;
  palette: PaletteColors;
  lyricsMap: Record<string, LyricsData>;
  lyricsLoading: boolean;
  engineInitialized: boolean;
  loaderStyle: AuraLoaderVariant;
  uiTheme: AuraThemePreset;
  backgroundPlayback: boolean;

  initEngine: () => void;
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  togglePlay: () => Promise<void>;
  nextTrack: (fromEnded?: boolean) => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleAutoplaySimilar: () => void;
  toggleLike: (trackId: string) => void;
  toggleFollowArtist: (artistId: string) => void;
  setNeonMode: (open: boolean) => void;
  setNeonSubMode: (mode: NeonSubMode) => void;
  toggleHinglishLyrics: () => void;
  adjustLyricOffset: (deltaSec: number) => void;
  resetLyricOffset: () => void;
  setSleepTimer: (minutes: number | null, label?: string | null) => void;
  setSyncHandle: (handle: string | null) => void;
  setAuthUser: (user: AuthUser | null) => void;
  logoutUser: () => void;
  setShareModalOpen: (open: boolean) => void;
  setSleepModalOpen: (open: boolean) => void;
  setSyncModalOpen: (open: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  applyCloudSnapshot: (snap: {
    likedIds: string[];
    followedArtistIds: string[];
    playlists: Playlist[];
    history: HistoryEntry[];
  }) => void;
  setNowPlayingOpen: (open: boolean) => void;
  setNowPlayingTab: (tab: NowPlayingTab) => void;
  setActiveView: (view: AppView) => void;
  setActiveMood: (mood: MoodFilter) => void;
  setActivePlaylistId: (playlistId: string | null) => void;
  openArtistProfile: (artist: ArtistProfile) => void;
  openAlbumView: (album: Omit<AlbumDetail, "id">) => void;
  setPlaylistPickerTrackId: (trackId: string | null) => void;
  setCreatePlaylistModalOpen: (open: boolean) => void;
  createPlaylist: (name: string, description?: string, accentHex?: string) => Playlist;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  setSearchQuery: (q: string) => void;
  reorderQueue: (newQueue: Track[]) => void;
  addToQueue: (track: Track) => void;
  clearHistory: () => void;
  addTracksToCatalog: (tracks: Track[], position?: "prepend" | "append") => void;
  mergeArtists: (artists: ArtistProfile[]) => void;
  setDownloading: (trackId: string, active: boolean) => void;
  markDownloaded: (trackId: string, qualityLabel?: string) => void;
  removeDownloaded: (trackId: string) => void;
  setLyricsForTrack: (trackId: string, lyrics: LyricsData) => void;
  loadTrackLyrics: (track: Track) => Promise<void>;
  recoverFromPlaybackError: (trackId: string, errorCode?: number) => Promise<void>;
  setLoaderStyle: (style: AuraLoaderVariant) => void;
  setUiTheme: (theme: AuraThemePreset) => void;
  setBackgroundPlayback: (enabled: boolean) => void;
}

function getCurrentTrack(state: PlayerState): Track | null {
  if (!state.currentTrackId) return state.catalog[0] || null;
  return (
    state.queue.find((t) => t.id === state.currentTrackId) ||
    state.catalog.find((t) => t.id === state.currentTrackId) ||
    null
  );
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      catalog: SEED_TRACKS,
      artists: SEED_ARTISTS,
      playlists: SEED_PLAYLISTS,
      queue: SEED_TRACKS,
      history: [],
      currentTrackId: SEED_TRACKS[0].id,
      isPlaying: false,
      trackLoading: false,
      currentTime: 0,
      duration: SEED_TRACKS[0].duration,
      volume: 0.85,
      muted: false,
      shuffle: false,
      repeat: "off",
      autoplaySimilar: true,
      likedIds: ["itunes-1635013819", "itunes-1714131542", "itunes-6840976618"],
      followedArtistIds: [],
      downloadedIds: [],
      downloadingIds: [],
      neonMode: false,
      neonSubMode: "calm",
      hinglishLyrics: true,
      lyricOffsetSec: 0,
      sleepTimerEndsAt: null,
      sleepTimerLabel: null,
      syncHandle: null,
      authUser: null,
      savedTracksMap: {},
      shareModalOpen: false,
      sleepModalOpen: false,
      syncModalOpen: false,
      authModalOpen: false,
      nowPlayingOpen: false,
      nowPlayingTab: "up-next",
      activeView: "home",
      activeMood: "All",
      activePlaylistId: null,
      activeArtistId: null,
      activeAlbum: null,
      playlistPickerTrackId: null,
      createPlaylistModalOpen: false,
      searchQuery: "",
      palette: DEFAULT_PALETTE,
      lyricsMap: {},
      lyricsLoading: false,
      engineInitialized: false,
      loaderStyle: "prism",
      uiTheme: "aurora",
      backgroundPlayback: true,

      initEngine: () => {
        if (get().engineInitialized) return;
        audioEngine.initAudioElement(
          (time, dur) => {
            const track = getCurrentTrack(get());
            const finalDur = dur > 0 ? dur : track?.duration || 0;
            audioEngine.updateMediaSessionPosition(time, finalDur);
            set({
              currentTime: time,
              duration: finalDur,
            });
          },
          () => {
            void get().nextTrack(true);
          },
          (playing) => {
            set({ isPlaying: playing });
          }
        );

        audioEngine.registerMediaSessionHandlers({
          onPlay: () => {
            if (!get().isPlaying) {
              void get().togglePlay();
            }
          },
          onPause: () => {
            if (get().isPlaying) {
              audioEngine.pause();
              set({ isPlaying: false });
            }
          },
          onPrev: () => void get().prevTrack(),
          onNext: () => void get().nextTrack(false),
          onSeekTo: (t) => get().seekTo(t),
        });

        initNativeAudioListeners({
          onFocusPause: () => {
            set({ isPlaying: false });
            audioEngine.pause();
          },
          onFocusDuck: () => {
            audioEngine.setVolume(Math.min(get().volume, 0.22), get().muted);
          },
          onFocusResume: () => {
            audioEngine.setVolume(get().volume, get().muted);
          },
          onRemotePlay: () => {
            if (!get().isPlaying) {
              void get().togglePlay();
            }
          },
          onRemotePause: () => {
            if (get().isPlaying) {
              set({ isPlaying: false });
              audioEngine.pause();
            }
          },
          onRemoteToggle: () => void get().togglePlay(),
          onRemoteNext: () => void get().nextTrack(false),
          onRemotePrev: () => void get().prevTrack(),
        });

        audioEngine.setVolume(get().volume, get().muted);
        set({ engineInitialized: true });

        const active = getCurrentTrack(get());
        if (active) {
          void extractPaletteFromImage(active.artwork, active.title).then((palette) =>
            set({ palette })
          );
          void get().loadTrackLyrics(active);
        }
      },

      playTrack: async (track, newQueue) => {
        const state = get();
        if (!state.engineInitialized) {
          state.initEngine();
        }
        audioEngine.unlockPlaybackGesture();

        const initialQueue =
          newQueue && newQueue.length > 0
            ? newQueue
            : state.queue.some((t) => t.id === track.id)
              ? state.queue
              : [track, ...state.queue];

        // Immediate optimistic UI + history update (0ms latency)
        set((s) => ({
          catalog: s.catalog.some((t) => t.id === track.id)
            ? s.catalog
            : [track, ...s.catalog],
          queue: initialQueue,
          history: [
            { track, playedAt: Date.now() },
            ...s.history.filter((h) => h.track.id !== track.id),
          ].slice(0, 50),
          currentTrackId: track.id,
          currentTime: 0,
          duration: track.duration,
          lyricOffsetSec: 0,
          isPlaying: true,
          trackLoading: true,
        }));

        let playableTrack = track;
        if (track.source === "itunes") {
          const ytUpgraded = await tryResolveYouTubeFullTrack(track);
          if (ytUpgraded) {
            playableTrack = ytUpgraded;
            set((s) => ({
              catalog: s.catalog.map((t) => (t.id === playableTrack.id ? playableTrack : t)),
              queue: s.queue.map((t) => (t.id === playableTrack.id ? playableTrack : t)),
              history: s.history.map((h) =>
                h.track.id === playableTrack.id ? { ...h, track: playableTrack } : h
              ),
              duration: playableTrack.duration,
            }));
          }
        }

        void extractPaletteFromImage(
          playableTrack.artwork,
          `${playableTrack.title}-${playableTrack.artist}`
        ).then((palette) => set({ palette }));

        void get().loadTrackLyrics(playableTrack);

        let resolvedUrl = playableTrack.streamUrl;
        const offlineUrl = await getOfflineAudioUrl(playableTrack.id);
        if (offlineUrl) {
          resolvedUrl = offlineUrl;
        } else if (playableTrack.source === "studio") {
          resolvedUrl = getStudioTrackStreamUrl(
            playableTrack.id,
            playableTrack.seedNotes,
            playableTrack.seedTempo,
            playableTrack.duration
          );
        }

        await audioEngine.loadAndPlay(playableTrack, resolvedUrl, true);
        set({ trackLoading: false });

        // Prefetch lyrics for the next track in queue so Next feels instantaneous
        const curQueue = get().queue;
        const curIdx = curQueue.findIndex((t) => t.id === playableTrack.id);
        const upcomingTrack =
          curIdx >= 0 && curIdx + 1 < curQueue.length ? curQueue[curIdx + 1] : null;
        if (upcomingTrack && !get().lyricsMap[upcomingTrack.id]) {
          void get().loadTrackLyrics(upcomingTrack);
        }
      },

      togglePlay: async () => {
        const state = get();
        if (!state.engineInitialized) state.initEngine();
        audioEngine.unlockPlaybackGesture();

        const track = getCurrentTrack(get());
        if (!track) return;

        if (state.isPlaying) {
          audioEngine.pause();
          set({ isPlaying: false });
          return;
        }

        // Record in listening history when resuming/starting the first track
        set((s) => ({
          history:
            s.history[0]?.track.id === track.id
              ? s.history
              : [
                  { track, playedAt: Date.now() },
                  ...s.history.filter((h) => h.track.id !== track.id),
                ].slice(0, 50),
        }));

        let resolvedUrl = track.streamUrl;
        const offlineUrl = await getOfflineAudioUrl(track.id);
        if (offlineUrl) {
          resolvedUrl = offlineUrl;
        } else if (track.source === "studio") {
          resolvedUrl = getStudioTrackStreamUrl(
            track.id,
            track.seedNotes,
            track.seedTempo,
            track.duration
          );
        }

        if (track.source === "itunes") {
          const ytUpgraded = await tryResolveYouTubeFullTrack(track);
          if (ytUpgraded) {
            set((s) => ({
              catalog: s.catalog.map((t) => (t.id === ytUpgraded.id ? ytUpgraded : t)),
              queue: s.queue.map((t) => (t.id === ytUpgraded.id ? ytUpgraded : t)),
              duration: ytUpgraded.duration,
            }));
            await audioEngine.loadAndPlay(ytUpgraded, resolvedUrl, true);
            await audioEngine.play();
            set({ isPlaying: true });
            return;
          }
        }

        await audioEngine.loadAndPlay(track, resolvedUrl, true);
        if (track.source === "youtube") {
          await audioEngine.play();
        } else if (state.currentTime > 0 && audioEngine.getCurrentTime() < 0.5) {
          audioEngine.seek(state.currentTime);
        }
        set({ isPlaying: true });
      },

      nextTrack: async (fromEnded = false) => {
        const state = get();
        const active = getCurrentTrack(state);
        if (!active) return;

        if (fromEnded && state.repeat === "one") {
          audioEngine.seek(0);
          await audioEngine.play();
          set({ currentTime: 0, isPlaying: true });
          return;
        }

        const q = state.queue.length > 0 ? state.queue : state.catalog;
        if (q.length === 0) return;

        const idx = q.findIndex((t) => t.id === active.id);

        if (state.shuffle && q.length > 1) {
          let randomIdx = Math.floor(Math.random() * q.length);
          if (randomIdx === idx) randomIdx = (idx + 1) % q.length;
          await get().playTrack(q[randomIdx], q);
          return;
        }

        const nextIdx = idx + 1;
        if (nextIdx < q.length) {
          await get().playTrack(q[nextIdx], q);
          return;
        }

        if (state.repeat === "all" || state.autoplaySimilar) {
          await get().playTrack(q[0], q);
          return;
        }

        audioEngine.pause();
        set({ isPlaying: false, currentTime: 0 });
      },

      prevTrack: async () => {
        const state = get();
        if (state.currentTime > 3) {
          get().seekTo(0);
          return;
        }
        const q = state.queue.length > 0 ? state.queue : state.catalog;
        const active = getCurrentTrack(state);
        if (!active || q.length === 0) return;
        const idx = q.findIndex((t) => t.id === active.id);
        const prevIdx = idx <= 0 ? q.length - 1 : idx - 1;
        await get().playTrack(q[prevIdx], q);
      },

      seekTo: (seconds) => {
        audioEngine.seek(seconds);
        set({ currentTime: Math.max(0, seconds) });
      },

      setVolume: (vol) => {
        const clamped = Math.max(0, Math.min(1, vol));
        audioEngine.setVolume(clamped, false);
        set({ volume: clamped, muted: clamped === 0 });
      },

      toggleMute: () => {
        const nextMuted = !get().muted;
        audioEngine.setVolume(get().volume, nextMuted);
        set({ muted: nextMuted });
      },

      toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

      cycleRepeat: () =>
        set((s) => ({
          repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off",
        })),

      toggleAutoplaySimilar: () =>
        set((s) => ({ autoplaySimilar: !s.autoplaySimilar })),

      toggleLike: (trackId) =>
        set((s) => {
          const exists = s.likedIds.includes(trackId);
          const likedIds = exists
            ? s.likedIds.filter((id) => id !== trackId)
            : [trackId, ...s.likedIds];
          const playlists = s.playlists.map((pl) =>
            pl.id === "pl-liked" ? { ...pl, trackIds: likedIds } : pl
          );
          const found =
            s.catalog.find((t) => t.id === trackId) ||
            s.queue.find((t) => t.id === trackId) ||
            s.history.find((h) => h.track.id === trackId)?.track ||
            s.savedTracksMap[trackId];
          const savedTracksMap =
            !exists && found
              ? { ...s.savedTracksMap, [trackId]: found }
              : s.savedTracksMap;
          return { likedIds, playlists, savedTracksMap };
        }),

      toggleFollowArtist: (artistId) =>
        set((s) => {
          const exists = s.followedArtistIds.includes(artistId);
          return {
            followedArtistIds: exists
              ? s.followedArtistIds.filter((id) => id !== artistId)
              : [artistId, ...s.followedArtistIds],
          };
        }),

      setNeonMode: (open) => set({ neonMode: open }),
      setNeonSubMode: (mode) => set({ neonSubMode: mode }),
      toggleHinglishLyrics: () =>
        set((s) => ({ hinglishLyrics: !s.hinglishLyrics })),
      adjustLyricOffset: (deltaSec) =>
        set((s) => ({
          lyricOffsetSec: Math.max(-10, Math.min(10, Number((s.lyricOffsetSec + deltaSec).toFixed(2)))),
        })),
      resetLyricOffset: () => set({ lyricOffsetSec: 0 }),
      setSleepTimer: (minutes, label = null) =>
        set({
          sleepTimerEndsAt: minutes && minutes > 0 ? Date.now() + minutes * 60_000 : null,
          sleepTimerLabel: minutes && minutes > 0 ? label || `${minutes}m` : null,
        }),
      setSyncHandle: (handle) => set({ syncHandle: handle }),
      setAuthUser: (user) =>
        set({ authUser: user, syncHandle: user ? user.username : null }),
      logoutUser: () => set({ authUser: null, syncHandle: null }),
      setShareModalOpen: (open) => set({ shareModalOpen: open }),
      setSleepModalOpen: (open) => set({ sleepModalOpen: open }),
      setSyncModalOpen: (open) => set({ syncModalOpen: open }),
      setAuthModalOpen: (open) => set({ authModalOpen: open }),
      applyCloudSnapshot: (snap) =>
        set((s) => ({
          likedIds: snap.likedIds.length ? snap.likedIds : s.likedIds,
          followedArtistIds: snap.followedArtistIds.length
            ? snap.followedArtistIds
            : s.followedArtistIds,
          playlists: snap.playlists.length ? snap.playlists : s.playlists,
          history: snap.history.length ? snap.history : s.history,
        })),
      setNowPlayingOpen: (open) => set({ nowPlayingOpen: open }),
      setNowPlayingTab: (tab) => set({ nowPlayingTab: tab }),
      setActiveView: (view) =>
        set({
          activeView: view,
          activePlaylistId: null,
          activeArtistId: null,
          activeAlbum: null,
        }),
      setActiveMood: (mood) => set({ activeMood: mood }),
      setActivePlaylistId: (playlistId) =>
        set({ activePlaylistId: playlistId, activeArtistId: null, activeAlbum: null }),
      openArtistProfile: (artist) =>
        set((s) => {
          const exists = s.artists.some((a) => a.id === artist.id);
          return {
            artists: exists ? s.artists : [artist, ...s.artists],
            activeArtistId: artist.id,
            activePlaylistId: null,
            activeAlbum: null,
            activeView: "artist",
          };
        }),
      openAlbumView: (album) =>
        set({
          activeAlbum: {
            ...album,
            id: `album-${album.collectionId || album.title}-${album.artist}`,
          },
          activePlaylistId: null,
          activeView: "album",
        }),
      setPlaylistPickerTrackId: (trackId) => set({ playlistPickerTrackId: trackId }),
      setCreatePlaylistModalOpen: (open) => set({ createPlaylistModalOpen: open }),

      createPlaylist: (name, description = "Custom AURA Mix", accentHex = "#38BDF8") => {
        const cleanName = name.trim() || "Untitled Mix";
        const newPl: Playlist = {
          id: `pl-custom-${Date.now()}`,
          name: cleanName,
          description: description.trim() || "Custom AURA Mix",
          cover: createCoverDataUri(cleanName, accentHex, "#818CF8", "#030612", 0),
          trackIds: [],
          kind: "playlist",
          isCustom: true,
        };
        set((s) => ({
          playlists: [newPl, ...s.playlists],
        }));
        return newPl;
      },

      deletePlaylist: (playlistId) =>
        set((s) => ({
          playlists: s.playlists.filter((pl) => pl.id !== playlistId || !pl.isCustom),
          activePlaylistId: s.activePlaylistId === playlistId ? null : s.activePlaylistId,
        })),

      addTrackToPlaylist: (playlistId, trackId) =>
        set((s) => {
          const found =
            s.catalog.find((t) => t.id === trackId) ||
            s.queue.find((t) => t.id === trackId) ||
            s.history.find((h) => h.track.id === trackId)?.track ||
            s.savedTracksMap[trackId];
          const savedTracksMap = found
            ? { ...s.savedTracksMap, [trackId]: found }
            : s.savedTracksMap;
          return {
            savedTracksMap,
            playlists: s.playlists.map((pl) =>
              pl.id === playlistId && !pl.trackIds.includes(trackId)
                ? { ...pl, trackIds: [...pl.trackIds, trackId] }
                : pl
            ),
          };
        }),

      removeTrackFromPlaylist: (playlistId, trackId) =>
        set((s) => ({
          playlists: s.playlists.map((pl) =>
            pl.id === playlistId
              ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
              : pl
          ),
        })),

      setSearchQuery: (q) => set({ searchQuery: q }),

      reorderQueue: (newQueue) => set({ queue: newQueue }),

      addToQueue: (track) =>
        set((s) => {
          if (s.queue.some((t) => t.id === track.id)) return s;
          return { queue: [...s.queue, track] };
        }),

      clearHistory: () => set({ history: [] }),

      addTracksToCatalog: (tracks, position = "prepend") =>
        set((s) => {
          const existingIds = new Set(s.catalog.map((t) => t.id));
          const novel = tracks.filter((t) => !existingIds.has(t.id));
          if (novel.length === 0) return s;
          return {
            catalog:
              position === "append"
                ? [...s.catalog, ...novel]
                : [...novel, ...s.catalog],
          };
        }),

      mergeArtists: (artists) =>
        set((s) => {
          if (artists.length === 0) return s;
          const byId = new Map<string, ArtistProfile>();
          for (const a of artists) byId.set(a.id, a);
          for (const a of s.artists) {
            if (!byId.has(a.id)) byId.set(a.id, a);
          }
          return { artists: Array.from(byId.values()) };
        }),

      setDownloading: (trackId, active) =>
        set((s) => ({
          downloadingIds: active
            ? Array.from(new Set([...s.downloadingIds, trackId]))
            : s.downloadingIds.filter((id) => id !== trackId),
        })),

      markDownloaded: (trackId, qualityLabel) =>
        set((s) => ({
          downloadedIds: Array.from(new Set([trackId, ...s.downloadedIds])),
          downloadingIds: s.downloadingIds.filter((id) => id !== trackId),
          catalog: s.catalog.map((t) =>
            t.id === trackId
              ? {
                  ...t,
                  isDownloaded: true,
                  downloadedAt: Date.now(),
                  qualityLabel: qualityLabel || t.qualityLabel || "320 kbps",
                }
              : t
          ),
        })),

      removeDownloaded: (trackId) =>
        set((s) => ({
          downloadedIds: s.downloadedIds.filter((id) => id !== trackId),
          catalog: s.catalog.map((t) =>
            t.id === trackId ? { ...t, isDownloaded: false, downloadedAt: undefined } : t
          ),
        })),

      setLyricsForTrack: (trackId, lyrics) =>
        set((s) => ({
          lyricsMap: { ...s.lyricsMap, [trackId]: lyrics },
          catalog: s.catalog.map((t) =>
            t.id === trackId ? { ...t, hasSyncedLyrics: lyrics.synced } : t
          ),
        })),

      loadTrackLyrics: async (track) => {
        const existing = get().lyricsMap[track.id];
        if (existing) return;

        const cachedOffline = await getOfflineLyrics(track.id);
        if (cachedOffline) {
          get().setLyricsForTrack(track.id, cachedOffline);
          return;
        }

        set({ lyricsLoading: true });
        try {
          const fetched = await fetchLyricsFromLrclib(track);
          get().setLyricsForTrack(track.id, fetched);
        } finally {
          set({ lyricsLoading: false });
        }
      },

      recoverFromPlaybackError: async (trackId) => {
        const state = get();
        const failingTrack =
          state.queue.find((t) => t.id === trackId) ||
          state.catalog.find((t) => t.id === trackId);
        if (!failingTrack) return;

        if (failingTrack.youtubeId) {
          failedYoutubeIds.add(failingTrack.youtubeId);
        }

        // 1. Try next pre-verified embeddable candidate attached to this track immediately
        const nextLocalCand = (failingTrack.youtubeCandidates || []).find(
          (id) => id && !failedYoutubeIds.has(id)
        );
        if (nextLocalCand) {
          const swapped: Track = {
            ...failingTrack,
            source: "youtube",
            youtubeId: nextLocalCand,
          };
          set((s) => ({
            catalog: s.catalog.map((t) => (t.id === swapped.id ? swapped : t)),
            queue: s.queue.map((t) => (t.id === swapped.id ? swapped : t)),
          }));
          await audioEngine.loadAndPlay(swapped, swapped.streamUrl, true);
          return;
        }

        if (failedFallbackTracks.has(trackId)) {
          await get().nextTrack(true);
          return;
        }
        failedFallbackTracks.add(trackId);

        // 2. Fetch fresh oEmbed-verified YouTube candidates
        if (failingTrack.source === "youtube") {
          try {
            const res = await fetch(
              `/api/youtube-search?q=${encodeURIComponent(`${failingTrack.title} ${failingTrack.artist}`)}`,
              { signal: AbortSignal.timeout(7000) }
            );
            if (res.ok) {
              const json = (await res.json()) as { tracks?: Track[] };
              const freshList = (json.tracks || []).filter(
                (cand) => cand.youtubeId && !failedYoutubeIds.has(cand.youtubeId)
              );
              const alt = freshList[0];
              if (alt?.youtubeId) {
                const swapped: Track = {
                  ...failingTrack,
                  youtubeId: alt.youtubeId,
                  youtubeCandidates: freshList
                    .map((c) => c.youtubeId)
                    .filter((id): id is string => Boolean(id))
                    .slice(0, 5),
                  duration: alt.duration || failingTrack.duration,
                };
                set((s) => ({
                  catalog: s.catalog.map((t) => (t.id === swapped.id ? swapped : t)),
                  queue: s.queue.map((t) => (t.id === swapped.id ? swapped : t)),
                  duration: swapped.duration,
                }));
                await audioEngine.loadAndPlay(swapped, swapped.streamUrl, true);
                return;
              }
            }
          } catch {
            // Fall through to direct stream fallback
          }
        }

        // 3. Only if all YouTube candidates fail, use direct audio fallbackStreamUrl
        const backupDirect = failingTrack.fallbackStreamUrl || failingTrack.streamUrl;
        if (backupDirect && backupDirect.startsWith("http")) {
          const directTrack: Track = {
            ...failingTrack,
            source: "itunes",
            streamUrl: backupDirect,
            youtubeId: undefined,
            qualityLabel: "Fallback Preview",
          };
          set((s) => ({
            catalog: s.catalog.map((t) => (t.id === directTrack.id ? directTrack : t)),
            queue: s.queue.map((t) => (t.id === directTrack.id ? directTrack : t)),
          }));
          await audioEngine.loadAndPlay(directTrack, directTrack.streamUrl, true);
          return;
        }

        await get().nextTrack(true);
      },

      setLoaderStyle: (style) => set({ loaderStyle: style }),
      setUiTheme: (theme) => {
        if (typeof document !== "undefined") {
          document.documentElement.dataset.theme = theme;
        }
        set({ uiTheme: theme });
      },
      setBackgroundPlayback: (enabled) => set({ backgroundPlayback: enabled }),
    }),
    {
      name: "aura-player-storage-v8",
      partialize: (state) => ({
        likedIds: state.likedIds,
        followedArtistIds: state.followedArtistIds,
        downloadedIds: state.downloadedIds,
        playlists: state.playlists,
        savedTracksMap: state.savedTracksMap,
        history: state.history,
        volume: state.volume,
        muted: state.muted,
        shuffle: state.shuffle,
        repeat: state.repeat,
        autoplaySimilar: state.autoplaySimilar,
        neonSubMode: state.neonSubMode,
        hinglishLyrics: state.hinglishLyrics,
        syncHandle: state.syncHandle,
        authUser: state.authUser,
        loaderStyle: state.loaderStyle,
        uiTheme: state.uiTheme,
        backgroundPlayback: state.backgroundPlayback,
      }),
    }
  )
);

export const selectCurrentTrack = (state: PlayerState): Track | null =>
  getCurrentTrack(state);
