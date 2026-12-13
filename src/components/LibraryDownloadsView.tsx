"use client";

import { Clock, Download, Heart, Music2, Plus, Shuffle } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { usePlayerStore } from "@/store/usePlayerStore";

interface LibraryDownloadsViewProps {
  mode: "library" | "downloads";
  onToast?: (msg: string) => void;
}

export function LibraryDownloadsView({
  mode,
  onToast,
}: LibraryDownloadsViewProps) {
  const catalog = usePlayerStore((s) => s.catalog);
  const playlists = usePlayerStore((s) => s.playlists);
  const downloadedIds = usePlayerStore((s) => s.downloadedIds);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const setActivePlaylistId = usePlayerStore((s) => s.setActivePlaylistId);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const setCreatePlaylistModalOpen = usePlayerStore((s) => s.setCreatePlaylistModalOpen);

  const downloadedTracks = catalog.filter(
    (t) => downloadedIds.includes(t.id) || t.source === "local"
  );
  const likedTracks = catalog.filter((t) => likedIds.includes(t.id));

  const handleShuffleDownloaded = () => {
    const pool = downloadedTracks.length > 0 ? downloadedTracks : catalog;
    if (pool.length === 0) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    void playTrack(shuffled[0], shuffled);
    if (downloadedTracks.length === 0) {
      onToast?.("No offline tracks yet — shuffling home catalog.");
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-xl bg-gradient-to-b from-white/[0.08] to-transparent p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF2E54]">
            <Download className="h-3.5 w-3.5" />
            <span className="tabular-nums">{downloadedTracks.length} Offline-Ready</span>
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            {mode === "downloads" ? "Offline Downloads" : "Your Library"}
          </h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Playlists, liked songs, and saved offline tracks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleShuffleDownloaded}
            className="inline-flex items-center gap-2 rounded-full bg-[#FF2E54] px-5 py-2.5 text-xs font-bold text-white transition-transform hover:scale-[1.03]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle Downloaded
          </button>

          <button
            type="button"
            onClick={() => setActiveView("history")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#232323] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#2E2E2E]"
          >
            <Clock className="h-3.5 w-3.5" />
            History
          </button>

          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#232323] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#2E2E2E]"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Playlist
          </button>
        </div>
      </div>

      {/* Playlists Grid */}
      {mode === "library" && (
        <section>
          <h2 className="font-display mb-3 text-lg font-bold text-white">
            Playlists
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {playlists
              .filter((p) => p.kind === "playlist")
              .map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    setActiveView("home");
                    setActivePlaylistId(pl.id);
                  }}
                  className="spotify-card flex items-center gap-3 rounded-lg p-2.5 text-left"
                >
                  {pl.id === "pl-liked" ? (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gradient-to-br from-indigo-600 via-purple-500 to-emerald-400 text-white">
                      <Heart className="h-5 w-5 fill-current" />
                    </div>
                  ) : (
                    <img
                      src={pl.cover}
                      alt={pl.name}
                      className="h-12 w-12 shrink-0 rounded object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{pl.name}</p>
                    <p className="truncate text-xs text-[#B3B3B3]">
                      {pl.trackIds.length} songs
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </section>
      )}

      {/* Downloaded Tracks List */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            Downloaded Tracks
          </h2>
          <span className="text-xs text-[#B3B3B3] tabular-nums">
            {downloadedTracks.length} saved
          </span>
        </div>

        {downloadedTracks.length > 0 ? (
          <div className="space-y-1">
            {downloadedTracks.map((tr, i) => (
              <TrackRow
                key={tr.id}
                track={tr}
                index={i}
                queueContext={downloadedTracks}
                onToast={onToast}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg bg-[#181818] p-7 text-center">
            <Music2 className="mx-auto mb-2 h-7 w-7 text-[#B3B3B3]" />
            <p className="text-sm font-bold text-white">No offline downloads yet</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#B3B3B3]">
              Tap the download icon on any eligible track to listen offline anytime.
            </p>
          </div>
        )}
      </section>

      {/* Liked Songs */}
      {likedTracks.length > 0 && (
        <section>
          <h2 className="font-display mb-3 text-lg font-bold text-white">
            Liked Songs ({likedTracks.length})
          </h2>
          <div className="space-y-1">
            {likedTracks.map((tr, i) => (
              <TrackRow
                key={tr.id}
                track={tr}
                index={i}
                queueContext={likedTracks}
                onToast={onToast}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
