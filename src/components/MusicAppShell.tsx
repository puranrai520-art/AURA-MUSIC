"use client";

import { useEffect, useState } from "react";
import { AuthModal } from "@/components/AuthModal";
import { AlbumDetailView } from "@/components/AlbumDetailView";
import { ArtistProfileView } from "@/components/ArtistProfileView";
import { BottomPlayerBar } from "@/components/BottomPlayerBar";
import { HistoryView } from "@/components/HistoryView";
import { HomeFeed } from "@/components/HomeFeed";
import { LaunchSplash } from "@/components/LaunchSplash";
import { LeftLibraryDock } from "@/components/LeftLibraryDock";
import { LibraryDownloadsView } from "@/components/LibraryDownloadsView";
import { NeonFullscreenOverlay } from "@/components/NeonFullscreenOverlay";
import { NowPlayingSheet } from "@/components/NowPlayingSheet";
import { PlaylistModals } from "@/components/PlaylistModals";
import { RightNowPlayingDock } from "@/components/RightNowPlayingDock";
import { SearchVibeView } from "@/components/SearchVibeView";
import { ShareCardModal } from "@/components/ShareCardModal";
import { TopSearchBar } from "@/components/TopSearchBar";
import { UtilityModals } from "@/components/UtilityModals";
import { YouTubeCompanionHost } from "@/components/YouTubeCompanionHost";
import { audioEngine } from "@/lib/audioEngine";
import { loadAllOfflineTracks } from "@/lib/offlineStorage";
import { fetchLiveDiscoveryTracks } from "@/lib/providers";
import { usePlayerStore } from "@/store/usePlayerStore";

export function MusicAppShell() {
  const [toast, setToast] = useState<string | null>(null);

  const activeView = usePlayerStore((s) => s.activeView);
  const palette = usePlayerStore((s) => s.palette);
  const uiTheme = usePlayerStore((s) => s.uiTheme);
  const initEngine = usePlayerStore((s) => s.initEngine);
  const addTracksToCatalog = usePlayerStore((s) => s.addTracksToCatalog);
  const mergeArtists = usePlayerStore((s) => s.mergeArtists);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = uiTheme || "aurora";
    }
  }, [uiTheme]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  useEffect(() => {
    initEngine();

    // Preload YouTube IFrame API early so first full-length track plays without script delay
    if (
      typeof document !== "undefined" &&
      !document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
    ) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.body.appendChild(tag);
    }

    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    void loadAllOfflineTracks().then((offline) => {
      if (offline.length > 0) {
        addTracksToCatalog(offline);
        for (const tr of offline) {
          usePlayerStore.getState().markDownloaded(tr.id, tr.qualityLabel);
        }
      }
    });

    void fetchLiveDiscoveryTracks().then(({ tracks, artists }) => {
      if (tracks.length > 0) {
        addTracksToCatalog(tracks, "append");
      }
      if (artists.length > 0) {
        mergeArtists(artists);
      }
    });
  }, [initEngine, addTracksToCatalog, mergeArtists]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const store = usePlayerStore.getState();

      if (e.code === "Space") {
        e.preventDefault();
        void store.togglePlay();
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        store.setNeonMode(!store.neonMode);
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        store.toggleMute();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        store.seekTo(Math.max(0, store.currentTime - 5));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        store.seekTo(Math.min(store.duration || 180, store.currentTime + 5));
      } else if (e.key === "Escape") {
        if (store.neonMode) store.setNeonMode(false);
        else if (store.nowPlayingOpen) store.setNowPlayingOpen(false);
        else if (store.createPlaylistModalOpen) store.setCreatePlaylistModalOpen(false);
        else if (store.playlistPickerTrackId) store.setPlaylistPickerTrackId(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sleep Timer watcher
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const msLeft = sleepTimerEndsAt - Date.now();
    const triggerPause = () => {
      audioEngine.pause();
      usePlayerStore.setState({
        isPlaying: false,
        sleepTimerEndsAt: null,
        sleepTimerLabel: null,
      });
      setToast("Sleep timer ended — playback paused.");
      window.setTimeout(() => setToast(null), 3500);
    };

    if (msLeft <= 0) {
      triggerPause();
      return;
    }
    const timer = window.setTimeout(triggerPause, msLeft);
    return () => window.clearTimeout(timer);
  }, [sleepTimerEndsAt]);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg-obsidian)] text-white">
      {/* Spotify-style Global Top Search Header */}
      <div className="relative z-20 shrink-0 px-3 pt-2.5 pb-2 lg:px-4">
        <TopSearchBar />
      </div>

      {/* Spotify Desktop 3-Panel Shell / Mobile Single Canvas */}
      <div className="relative z-10 flex min-h-0 flex-1 gap-2 px-2 pb-[132px] lg:px-3 lg:pb-[88px]">
        <LeftLibraryDock />

        <main className="spotify-panel relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg">
          {/* Soft Song-Adaptive Top Gradient Wash inside Center Panel */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-72 transition-all duration-700"
            style={{
              background: `linear-gradient(180deg, rgba(${palette.primaryRgb}, 0.22) 0%, rgba(18, 18, 18, 0) 100%)`,
            }}
          />

          <div className="thin-scrollbar relative z-10 flex-1 overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5">
            {activeView === "home" && <HomeFeed onToast={showToast} />}
            {activeView === "search" && <SearchVibeView onToast={showToast} />}
            {activeView === "artist" && <ArtistProfileView onToast={showToast} />}
            {activeView === "album" && <AlbumDetailView onToast={showToast} />}
            {activeView === "history" && <HistoryView onToast={showToast} />}
            {(activeView === "library" || activeView === "downloads") && (
              <LibraryDownloadsView mode={activeView} onToast={showToast} />
            )}
          </div>
        </main>

        <RightNowPlayingDock onToast={showToast} />
      </div>

      <BottomPlayerBar />
      <NowPlayingSheet onToast={showToast} />
      <NeonFullscreenOverlay onToast={showToast} />
      <PlaylistModals onToast={showToast} />
      <ShareCardModal onToast={showToast} />
      <UtilityModals onToast={showToast} />
      <AuthModal onToast={showToast} />
      <LaunchSplash />
      <YouTubeCompanionHost />

      {toast && (
        <div className="pointer-events-none fixed bottom-36 left-1/2 z-50 -translate-x-1/2 lg:bottom-24">
          <div className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-black shadow-2xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
