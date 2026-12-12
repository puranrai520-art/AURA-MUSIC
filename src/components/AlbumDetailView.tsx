"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Disc3, ListPlus, Loader2, Play, Shuffle } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { formatTime } from "@/lib/format";
import { fetchAlbumTracks } from "@/lib/providers";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Track } from "@/types/music";

interface AlbumDetailViewProps {
  onToast?: (msg: string) => void;
}

export function AlbumDetailView({ onToast }: AlbumDetailViewProps) {
  const activeAlbum = usePlayerStore((s) => s.activeAlbum);
  const activeArtistId = usePlayerStore((s) => s.activeArtistId);
  const catalog = usePlayerStore((s) => s.catalog);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const addTracksToCatalog = usePlayerStore((s) => s.addTracksToCatalog);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const queue = usePlayerStore((s) => s.queue);

  const [fetchedTracks, setFetchedTracks] = useState<{
    albumId: string;
    tracks: Track[];
  } | null>(null);

  useEffect(() => {
    if (!activeAlbum) return;
    let cancelled = false;
    void fetchAlbumTracks(
      activeAlbum.title,
      activeAlbum.artist,
      activeAlbum.collectionId
    ).then((tracks) => {
      if (!cancelled) {
        if (tracks.length > 0) {
          addTracksToCatalog(tracks, "append");
        }
        setFetchedTracks({ albumId: activeAlbum.id, tracks });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeAlbum, addTracksToCatalog]);

  if (!activeAlbum) return null;

  const loading = fetchedTracks?.albumId !== activeAlbum.id;

  const catalogMatches = catalog.filter(
    (t) =>
      t.album.toLowerCase() === activeAlbum.title.toLowerCase() ||
      (activeAlbum.collectionId && t.collectionId === activeAlbum.collectionId)
  );

  // Merge initial album seed tracks, fetched full album tracks, and catalog matches uniquely
  const seen = new Set<string>();
  const albumTracks: Track[] = [];
  for (const tr of [
    ...(fetchedTracks?.albumId === activeAlbum.id ? fetchedTracks.tracks : []),
    ...activeAlbum.tracks,
    ...catalogMatches,
  ]) {
    if (!seen.has(tr.id)) {
      seen.add(tr.id);
      albumTracks.push(tr);
    }
  }
  albumTracks.sort((a, b) => (a.trackNumber || 999) - (b.trackNumber || 999));

  const totalSec = albumTracks.reduce((sum, t) => sum + (t.duration || 0), 0);

  const handleLoadAlbumToQueue = () => {
    if (albumTracks.length === 0) return;
    const existingIds = new Set(queue.map((q) => q.id));
    const novel = albumTracks.filter((t) => !existingIds.has(t.id));
    reorderQueue([...queue, ...novel]);
    onToast?.(`Added ${albumTracks.length} album songs to your queue.`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <button
        type="button"
        onClick={() => setActiveView(activeArtistId ? "artist" : "home")}
        className="inline-flex items-center gap-2 rounded-full bg-[#232323] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2E2E2E]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {activeArtistId ? "Back to Artist" : "Back to Home"}
      </button>

      {/* Spotify-style Album Header */}
      <div className="flex flex-col gap-5 rounded-xl bg-gradient-to-b from-white/[0.09] to-transparent p-5 sm:flex-row sm:items-end">
        <img
          src={activeAlbum.artwork}
          alt={activeAlbum.title}
          className="h-36 w-36 shrink-0 rounded-md object-cover shadow-2xl sm:h-44 sm:w-44"
        />

        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
            <Disc3 className="h-3.5 w-3.5" />
            Album
          </span>
          <h1 className="font-display mt-1 truncate text-2xl font-extrabold text-white sm:text-4xl">
            {activeAlbum.title}
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-white">
            {activeAlbum.artist}
            <span className="font-normal text-[#B3B3B3]">
              {" "}
              · {albumTracks.length} {albumTracks.length === 1 ? "song" : "songs"} ·{" "}
              {formatTime(totalSec)}
            </span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={albumTracks.length === 0}
              onClick={() => albumTracks[0] && void playTrack(albumTracks[0], albumTracks)}
              aria-label="Play Album"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#38BDF8] text-black shadow-lg transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-5 w-5 fill-current translate-x-[1px]" />
            </button>

            <button
              type="button"
              disabled={albumTracks.length === 0}
              onClick={() => {
                if (albumTracks.length === 0) return;
                const shuffled = [...albumTracks].sort(() => Math.random() - 0.5);
                void playTrack(shuffled[0], shuffled);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#232323] px-4 py-2 text-xs font-bold text-white hover:bg-[#2E2E2E] disabled:opacity-40"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>

            <button
              type="button"
              disabled={albumTracks.length === 0}
              onClick={handleLoadAlbumToQueue}
              className="inline-flex items-center gap-2 rounded-full bg-[#232323] px-4 py-2 text-xs font-bold text-white hover:bg-[#2E2E2E] disabled:opacity-40"
            >
              <ListPlus className="h-3.5 w-3.5" />
              Add Album to Queue ({albumTracks.length})
            </button>
          </div>
        </div>
      </div>

      {/* Full Album Tracklist */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            Album Queue · {albumTracks.length}{" "}
            {albumTracks.length === 1 ? "Track" : "Tracks"}
          </h2>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading full album...
            </span>
          )}
        </div>

        <div className="space-y-0.5">
          {albumTracks.map((tr, i) => (
            <TrackRow
              key={tr.id}
              track={tr}
              index={i}
              queueContext={albumTracks}
              onToast={onToast}
            />
          ))}
        </div>
      </section>
    </motion.div>
  );
}
