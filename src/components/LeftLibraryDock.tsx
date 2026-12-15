"use client";

import { useState } from "react";
import { Clock, Disc3, Heart, Library, ListMusic, Play, Plus } from "lucide-react";
import { EqualizerBars } from "@/components/EqualizerBars";
import { cn, formatTime } from "@/lib/format";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

type DockFilter = "all" | "playlists" | "artists" | "queue" | "downloaded";

export function LeftLibraryDock() {
  const [filter, setFilter] = useState<DockFilter>("all");

  const playlists = usePlayerStore((s) => s.playlists);
  const artists = usePlayerStore((s) => s.artists);
  const catalog = usePlayerStore((s) => s.catalog);
  const queue = usePlayerStore((s) => s.queue);
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const downloadedIds = usePlayerStore((s) => s.downloadedIds);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const activePlaylistId = usePlayerStore((s) => s.activePlaylistId);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const setActivePlaylistId = usePlayerStore((s) => s.setActivePlaylistId);
  const setCreatePlaylistModalOpen = usePlayerStore((s) => s.setCreatePlaylistModalOpen);
  const openArtistProfile = usePlayerStore((s) => s.openArtistProfile);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const downloadedTracks = catalog.filter(
    (t) => downloadedIds.includes(t.id) || t.source === "local"
  );

  const customPlaylistsCount = playlists.filter((p) => p.isCustom).length;
  const visiblePlaylists = playlists.filter((pl) => pl.kind === "playlist");

  return (
    <aside className="hidden h-full w-[256px] shrink-0 flex-col lg:flex xl:w-[264px]">
      <div className="spotify-panel flex min-h-0 flex-1 flex-col rounded-lg p-3">
        {/* Library Header */}
        <div className="flex items-center justify-between px-1.5 pb-2.5">
          <button
            type="button"
            onClick={() => setActiveView("library")}
            className="flex items-center gap-2 text-sm font-bold text-[#B3B3B3] transition-colors hover:text-white"
          >
            <Library className="h-5 w-5" />
            <span>Your Library</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveView("history")}
              title="Listening History"
              aria-label="Listening History"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:bg-[#1F1F1F] hover:text-white"
            >
              <Clock className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setCreatePlaylistModalOpen(true)}
              title="Create playlist"
              aria-label="Create playlist"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:bg-[#1F1F1F] hover:text-accent"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Laptop Queue Count Quick Bar */}
        <button
          type="button"
          onClick={() => setFilter(filter === "queue" ? "all" : "queue")}
          className={cn(
            "mb-2.5 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors",
            filter === "queue"
              ? "bg-accent/15 text-accent ring-1 ring-accent/40"
              : "bg-[#1A1D26] text-slate-200 hover:bg-[#232734]"
          )}
        >
          <span className="flex items-center gap-2 text-xs font-bold">
            <ListMusic className="h-4 w-4 text-accent" />
            <span>Active Queue</span>
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-extrabold text-accent-ink tabular-nums">
            {queue.length} {queue.length === 1 ? "song" : "songs"}
          </span>
        </button>

        {/* Filter Pills */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-3">
          {(
            [
              { id: "all", label: "All" },
              { id: "queue", label: `Queue (${queue.length})` },
              { id: "playlists", label: "Playlists" },
              { id: "artists", label: "Artists" },
              { id: "downloaded", label: "Offline" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                filter === item.id
                  ? "bg-accent text-accent-ink"
                  : "bg-[#232323] text-white hover:bg-[#2A2A2A]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Library / Queue Content */}
        <div className="thin-scrollbar flex-1 space-y-1 overflow-y-auto pr-0.5">
          {filter === "queue" ? (
            queue.map((tr, idx) => {
              const active = currentTrack?.id === tr.id;
              return (
                <button
                  key={`lq-${tr.id}-${idx}`}
                  type="button"
                  onClick={() => void playTrack(tr, queue)}
                  className={cn(
                    "group flex w-full items-center gap-2.5 rounded-md p-2 text-left transition-colors",
                    active ? "bg-white/10" : "hover:bg-[#1F1F1F]"
                  )}
                >
                  <span className="w-4 shrink-0 text-center text-[11px] text-[#B3B3B3] tabular-nums group-hover:hidden">
                    {idx + 1}
                  </span>
                  <Play className="hidden h-3.5 w-3.5 w-4 shrink-0 fill-accent text-accent group-hover:block" />
                  <img
                    src={tr.artwork}
                    alt={tr.title}
                    className="h-9 w-9 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-xs font-semibold",
                        active ? "text-accent" : "text-white"
                      )}
                    >
                      {tr.title}
                    </p>
                    <p className="truncate text-[11px] text-[#B3B3B3]">{tr.artist}</p>
                  </div>
                  {active ? (
                    <EqualizerBars playing={isPlaying} color="var(--accent-primary)" />
                  ) : (
                    <span className="text-[11px] text-[#B3B3B3] tabular-nums">
                      {formatTime(tr.duration)}
                    </span>
                  )}
                </button>
              );
            })
          ) : filter === "downloaded" ? (
            downloadedTracks.length > 0 ? (
              downloadedTracks.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => void playTrack(tr, downloadedTracks)}
                  className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-[#1F1F1F]"
                >
                  <img
                    src={tr.artwork}
                    alt={tr.title}
                    className="h-11 w-11 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{tr.title}</p>
                    <p className="truncate text-xs text-[#B3B3B3]">{tr.artist}</p>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-lg bg-[#1F1F1F] p-4 text-center">
                <Disc3 className="mx-auto mb-2 h-5 w-5 text-[#B3B3B3]" />
                <p className="text-xs text-[#B3B3B3]">
                  Downloaded tracks appear here for offline playback.
                </p>
              </div>
            )
          ) : filter === "artists" ? (
            artists.map((ar) => (
              <button
                key={ar.id}
                type="button"
                onClick={() => openArtistProfile(ar)}
                className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-[#1F1F1F]"
              >
                <img
                  src={ar.avatar}
                  alt={ar.name}
                  className="h-11 w-11 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{ar.name}</p>
                  <p className="truncate text-xs text-[#B3B3B3]">Artist</p>
                </div>
              </button>
            ))
          ) : (
            <>
              {customPlaylistsCount === 0 && filter === "all" && (
                <div className="mb-3 rounded-lg bg-[#1F1F1F] p-3.5">
                  <p className="text-sm font-bold text-white">
                    Create your first playlist
                  </p>
                  <p className="mt-1 text-xs text-[#B3B3B3]">
                    Mix your favorite tracks into a custom vibe
                  </p>
                  <button
                    type="button"
                    onClick={() => setCreatePlaylistModalOpen(true)}
                    className="mt-3 rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-accent-ink transition-transform hover:scale-[1.04] hover:bg-accent-sec"
                  >
                    Create playlist
                  </button>
                </div>
              )}

              {visiblePlaylists.map((pl) => {
                const isSelected = activePlaylistId === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      setActiveView("home");
                      setActivePlaylistId(isSelected ? null : pl.id);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors",
                      isSelected ? "bg-[#242424]" : "hover:bg-[#1F1F1F]"
                    )}
                  >
                    {pl.id === "pl-liked" ? (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-gradient-to-br from-accent via-accent to-accent-sec text-accent-ink shadow-[0_0_16px_rgba(var(--accent-rgb),0.35)]">
                        <Heart className="h-5 w-5 fill-current" />
                      </div>
                    ) : (
                      <img
                        src={pl.cover}
                        alt={pl.name}
                        className="h-11 w-11 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{pl.name}</p>
                      <p className="truncate text-xs text-[#B3B3B3]">
                        Playlist · {pl.id === "pl-liked" ? likedIds.length : pl.trackIds.length} songs
                      </p>
                    </div>
                  </button>
                );
              })}

              {filter === "all" &&
                artists.slice(0, 5).map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() => openArtistProfile(ar)}
                    className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-[#1F1F1F]"
                  >
                    <img
                      src={ar.avatar}
                      alt={ar.name}
                      className="h-11 w-11 shrink-0 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{ar.name}</p>
                      <p className="truncate text-xs text-[#B3B3B3]">Artist</p>
                    </div>
                  </button>
                ))}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
