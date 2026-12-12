"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, BadgeCheck, Loader2, Play, Shuffle, UserCheck, UserPlus } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { cn } from "@/lib/format";
import { fetchArtistTracks } from "@/lib/providers";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Track } from "@/types/music";

interface ArtistProfileViewProps {
  onToast?: (msg: string) => void;
}

export function ArtistProfileView({ onToast }: ArtistProfileViewProps) {
  const activeArtistId = usePlayerStore((s) => s.activeArtistId);
  const artists = usePlayerStore((s) => s.artists);
  const catalog = usePlayerStore((s) => s.catalog);
  const followedArtistIds = usePlayerStore((s) => s.followedArtistIds);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const toggleFollowArtist = usePlayerStore((s) => s.toggleFollowArtist);
  const addTracksToCatalog = usePlayerStore((s) => s.addTracksToCatalog);
  const openAlbumView = usePlayerStore((s) => s.openAlbumView);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const artist = artists.find((a) => a.id === activeArtistId) || artists[0];
  const [fetchedForArtist, setFetchedForArtist] = useState<string | null>(null);

  const localArtistTracks = catalog.filter(
    (t) =>
      artist &&
      t.artist.toLowerCase().includes(artist.name.toLowerCase())
  );

  const loading = Boolean(artist) && fetchedForArtist !== artist.name && localArtistTracks.length < 3;

  useEffect(() => {
    if (!artist) return;
    let cancelled = false;
    void fetchArtistTracks(artist.name).then((tracks) => {
      if (!cancelled) {
        if (tracks.length > 0) {
          addTracksToCatalog(tracks, "append");
        }
        setFetchedForArtist(artist.name);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [artist, addTracksToCatalog]);

  if (!artist) return null;

  const isFollowed = followedArtistIds.includes(artist.id);
  const topTracks: Track[] = localArtistTracks.slice(0, 10);

  // Group distinct albums for the bottom Albums & Singles shelf
  const albumMap = new Map<
    string,
    { album: string; artwork: string; collectionId?: number; tracks: Track[] }
  >();
  for (const tr of topTracks) {
    const existing = albumMap.get(tr.album);
    if (existing) {
      existing.tracks.push(tr);
    } else {
      albumMap.set(tr.album, {
        album: tr.album,
        artwork: tr.artwork,
        collectionId: tr.collectionId,
        tracks: [tr],
      });
    }
  }
  const albums = Array.from(albumMap.values()).slice(0, 6);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <button
        type="button"
        onClick={() => setActiveView("home")}
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </button>

      {/* Hero Artist Banner (Image 5 inspired) */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.1] bg-[#11141D]">
        <img
          src={artist.banner || artist.avatar}
          alt={artist.name}
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-md"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/70 to-transparent" />

        <div className="relative z-10 flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:p-7">
          <img
            src={artist.avatar}
            alt={artist.name}
            className="h-28 w-28 shrink-0 rounded-full border-2 border-[#38BDF8]/60 object-cover shadow-[0_0_32px_rgba(56,189,248,0.3)] sm:h-36 sm:w-36"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA]">
              {artist.verified && <BadgeCheck className="h-4 w-4 fill-[#38BDF8]/20 text-[#38BDF8]" />}
              <span>Verified Artist · {artist.genre}</span>
            </div>
            <h1 className="font-display mt-1 truncate text-3xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-5xl">
              {artist.name}
            </h1>
            <p className="mt-1.5 text-xs font-medium text-slate-300">
              {artist.monthlyListeners}
            </p>
            <p className="mt-2 max-w-2xl line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
              {artist.bio}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={topTracks.length === 0}
                onClick={() => topTracks[0] && void playTrack(topTracks[0], topTracks)}
                className="accent-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-[#07090E] shadow-[0_0_24px_rgba(56,189,248,0.35)] transition-transform hover:scale-[1.03] disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play Top Songs
              </button>

              <button
                type="button"
                disabled={topTracks.length === 0}
                onClick={() => {
                  if (topTracks.length === 0) return;
                  const shuffled = [...topTracks].sort(() => Math.random() - 0.5);
                  void playTrack(shuffled[0], shuffled);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-40"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleFollowArtist(artist.id);
                  onToast?.(isFollowed ? `Unfollowed ${artist.name}` : `Following ${artist.name}`);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-bold transition-all",
                  isFollowed
                    ? "border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/15 bg-black/40 text-white hover:border-white/35"
                )}
              >
                {isFollowed ? (
                  <>
                    <UserCheck className="h-3.5 w-3.5" />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    Follow
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Songs List */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Songs</h2>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#38BDF8]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading discography...
            </span>
          )}
        </div>

        <div className="glass-surface rounded-2xl p-2 sm:p-3">
          {topTracks.length > 0 ? (
            <div className="space-y-1">
              {topTracks.map((tr, i) => (
                <TrackRow
                  key={tr.id}
                  track={tr}
                  index={i}
                  queueContext={topTracks}
                  showBadges
                  onToast={onToast}
                />
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-[#94A3B8]">
              Fetching tracks for {artist.name}...
            </p>
          )}
        </div>
      </section>

      {/* Albums & Releases Shelf */}
      {albums.length > 0 && (
        <section>
          <h2 className="font-display mb-3 text-lg font-bold text-[#F8FAFC]">
            Albums & Singles
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {albums.map((item) => (
              <motion.button
                key={item.album}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() =>
                  openAlbumView({
                    title: item.album,
                    artist: artist.name,
                    artwork: item.artwork,
                    collectionId: item.collectionId,
                    tracks: item.tracks,
                  })
                }
                className="glass-surface group flex flex-col overflow-hidden rounded-2xl p-2.5 text-left transition-colors hover:bg-white/[0.06]"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-white/10">
                  <img
                    src={item.artwork}
                    alt={item.album}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="accent-gradient absolute bottom-2 right-2 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full text-[#07090E] opacity-0 shadow-xl transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                    <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                  </span>
                </div>
                <p className="mt-2.5 truncate text-xs font-bold text-[#F8FAFC]">
                  {item.album}
                </p>
                <p className="truncate text-[11px] text-[#94A3B8]">{artist.name}</p>
              </motion.button>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
