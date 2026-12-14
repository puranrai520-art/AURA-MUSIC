"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Heart, Pause, Play, Shuffle, Trash2 } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { cn } from "@/lib/format";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";
import { MoodFilter } from "@/types/music";

const MOODS: MoodFilter[] = [
  "All",
  "90s Gold",
  "Energize",
  "Chill",
  "Focus",
  "Workout",
  "Late Night",
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

interface HomeFeedProps {
  onToast?: (msg: string) => void;
}

export function HomeFeed({ onToast }: HomeFeedProps) {
  const catalog = usePlayerStore((s) => s.catalog);
  const artists = usePlayerStore((s) => s.artists);
  const playlists = usePlayerStore((s) => s.playlists);
  const history = usePlayerStore((s) => s.history);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const savedTracksMap = usePlayerStore((s) => s.savedTracksMap);
  const activeMood = usePlayerStore((s) => s.activeMood);
  const activePlaylistId = usePlayerStore((s) => s.activePlaylistId);
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const setActiveMood = usePlayerStore((s) => s.setActiveMood);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const setActivePlaylistId = usePlayerStore((s) => s.setActivePlaylistId);
  const openArtistProfile = usePlayerStore((s) => s.openArtistProfile);
  const deletePlaylist = usePlayerStore((s) => s.deletePlaylist);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const selectedPlaylist = activePlaylistId
    ? playlists.find((p) => p.id === activePlaylistId) || null
    : null;

  if (selectedPlaylist) {
    const trackLookup = new Map<string, (typeof catalog)[number]>();
    for (const t of [...catalog, ...Object.values(savedTracksMap), ...history.map((h) => h.track)]) {
      if (!trackLookup.has(t.id)) trackLookup.set(t.id, t);
    }
    const targetIds =
      selectedPlaylist.id === "pl-liked" ? likedIds : selectedPlaylist.trackIds;
    const playlistTracks = targetIds
      .map((id) => trackLookup.get(id))
      .filter((t): t is (typeof catalog)[number] => Boolean(t));
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActivePlaylistId(null)}
            className="inline-flex items-center gap-2 rounded-full bg-[#232323] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2E2E2E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </button>

          {selectedPlaylist.isCustom && (
            <button
              type="button"
              onClick={() => {
                deletePlaylist(selectedPlaylist.id);
                onToast?.(`Deleted "${selectedPlaylist.name}".`);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Playlist
            </button>
          )}
        </div>

        <div className="flex flex-col gap-5 rounded-xl bg-gradient-to-b from-white/[0.08] to-transparent p-5 sm:flex-row sm:items-end">
          <img
            src={selectedPlaylist.cover}
            alt={selectedPlaylist.name}
            className="h-36 w-36 shrink-0 rounded-md object-cover shadow-2xl"
          />
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold text-white">Playlist</span>
            <h1 className="font-display mt-1 truncate text-3xl font-extrabold text-white sm:text-5xl">
              {selectedPlaylist.name}
            </h1>
            <p className="mt-2 text-sm text-[#B3B3B3]">{selectedPlaylist.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={playlistTracks.length === 0}
                onClick={() =>
                  playlistTracks[0] && void playTrack(playlistTracks[0], playlistTracks)
                }
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FF2E54] text-white shadow-lg transition-transform hover:scale-105 disabled:opacity-40"
                aria-label="Play All"
              >
                <Play className="h-5 w-5 fill-current translate-x-[1px]" />
              </button>
              <button
                type="button"
                disabled={playlistTracks.length === 0}
                onClick={() => {
                  if (playlistTracks.length === 0) return;
                  const shuffled = [...playlistTracks].sort(() => Math.random() - 0.5);
                  void playTrack(shuffled[0], shuffled);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#232323] px-4 py-2 text-xs font-bold text-white hover:bg-[#2F2F2F] disabled:opacity-40"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle
              </button>
            </div>
          </div>
        </div>

        {playlistTracks.length > 0 ? (
          <div className="space-y-1">
            {playlistTracks.map((tr, i) => (
              <TrackRow
                key={tr.id}
                track={tr}
                index={i}
                queueContext={playlistTracks}
                onToast={onToast}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg bg-[#181818] p-8 text-center">
            <p className="text-sm font-bold text-white">This playlist is empty</p>
            <p className="mt-1 text-xs text-[#B3B3B3]">
              Tap the + playlist icon on any song to add it here.
            </p>
          </div>
        )}
      </motion.div>
    );
  }

  const moodFilteredTracks =
    activeMood === "All"
      ? catalog
      : catalog.filter((t) => t.moods.includes(activeMood));

  const jumpBackInItems = moodFilteredTracks.slice(0, 8);
  const trendingCards = moodFilteredTracks.slice(0, 12);
  const quickPicksItems = moodFilteredTracks.slice(0, 10);
  const recentTracks = history.map((h) => h.track).slice(0, 10);

  return (
    <div className="space-y-8">
      {/* Spotify Top Filter Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {MOODS.map((mood) => {
          const active = activeMood === mood;
          return (
            <button
              key={mood}
              type="button"
              onClick={() => setActiveMood(mood)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-[#FF2E54] text-white"
                  : "bg-[#232323] text-white hover:bg-[#2A2A2A]"
              )}
            >
              {mood}
            </button>
          );
        })}
      </div>

      {/* Greeting + Quick Liked Songs Shortcut + Spotify 2x4 Compact Jump Back In Tiles */}
      <section>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
            {getGreeting()}
          </h1>
          <button
            type="button"
            onClick={() => setActivePlaylistId("pl-liked")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FF2E54]/35 bg-[#FF2E54]/12 px-3 py-1.5 text-xs font-bold text-[#FDA4AF] transition-colors hover:bg-[#FF2E54] hover:text-white"
          >
            <Heart className="h-3.5 w-3.5 fill-current text-[#FF2E54] group-hover:text-white" />
            <span>Liked ({likedIds.length})</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-2.5">
          {jumpBackInItems.map((track) => {
            const active = currentTrack?.id === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  if (active) {
                    void togglePlay();
                  } else {
                    void playTrack(track, moodFilteredTracks);
                  }
                }}
                className={cn(
                  "group relative flex h-14 items-center gap-3 overflow-hidden rounded bg-[#2A2A2A]/60 pr-2.5 text-left transition-colors hover:bg-[#3E3E3E]/75 sm:h-16",
                  active && "bg-[#3E3E3E]/85"
                )}
              >
                <img
                  src={track.artwork}
                  alt={track.title}
                  className="h-14 w-14 shrink-0 object-cover sm:h-16 sm:w-16"
                />
                <span
                  className={cn(
                    "line-clamp-2 flex-1 text-xs font-bold sm:text-sm",
                    active ? "text-[#FF2E54]" : "text-white"
                  )}
                >
                  {track.title}
                </span>
                <span
                  className={cn(
                    "hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF2E54] text-white shadow-xl transition-all sm:flex",
                    active
                      ? "opacity-100 scale-100"
                      : "opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100"
                  )}
                >
                  {active && isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently Played History Shelf (when user has played songs) */}
      {recentTracks.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
              Recently Played
            </h2>
            <button
              type="button"
              onClick={() => setActiveView("history")}
              className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline"
            >
              Show all
            </button>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {recentTracks.map((track) => {
              const active = currentTrack?.id === track.id;
              return (
                <button
                  key={`recent-${track.id}`}
                  type="button"
                  onClick={() =>
                    active ? void togglePlay() : void playTrack(track, recentTracks)
                  }
                  className="spotify-card group w-[148px] shrink-0 rounded-lg p-2.5 text-left"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-md shadow-lg">
                    <img
                      src={track.artwork}
                      alt={track.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <p
                    className={cn(
                      "mt-2.5 truncate text-xs font-bold",
                      active ? "text-[#FF2E54]" : "text-white"
                    )}
                  >
                    {track.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#B3B3B3]">
                    {track.artist}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Spotify Trending Songs Card Shelf */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
            Trending Songs
          </h2>
          <button
            type="button"
            onClick={() =>
              trendingCards[0] && void playTrack(trendingCards[0], trendingCards)
            }
            className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline"
          >
            Play all
          </button>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
          {trendingCards.map((track) => {
            const active = currentTrack?.id === track.id;
            return (
              <motion.div
                key={`trend-${track.id}`}
                whileTap={{ scale: 0.98 }}
                onClick={() =>
                  active ? void togglePlay() : void playTrack(track, trendingCards)
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (active) void togglePlay();
                    else void playTrack(track, trendingCards);
                  }
                }}
                className="spotify-card group w-[154px] shrink-0 cursor-pointer rounded-lg p-3 sm:w-[172px]"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-md shadow-lg">
                  <img
                    src={track.artwork}
                    alt={track.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span
                    className={cn(
                      "absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#FF2E54] text-white shadow-[0_8px_20px_rgba(0,0,0,0.6)] transition-all duration-200",
                      active
                        ? "translate-y-0 opacity-100"
                        : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
                    )}
                  >
                    {active && isPlaying ? (
                      <Pause className="h-5 w-5 fill-current" />
                    ) : (
                      <Play className="h-5 w-5 fill-current translate-x-[1px]" />
                    )}
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-3 truncate text-sm font-bold",
                    active ? "text-[#FF2E54]" : "text-white"
                  )}
                >
                  {track.title}
                </p>
                <p className="mt-1 truncate text-xs text-[#B3B3B3]">{track.artist}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Spotify Popular Artists Circular Shelf */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
            Popular Artists
          </h2>
        </div>

        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
          {artists.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => openArtistProfile(artist)}
              className="spotify-card group flex w-[144px] shrink-0 flex-col rounded-lg p-3 text-left sm:w-[160px]"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-full shadow-lg">
                <img
                  src={artist.avatar}
                  alt={artist.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <span className="absolute bottom-1 right-1 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-[#FF2E54] text-white opacity-0 shadow-xl transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                  <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                </span>
              </div>
              <p className="mt-3 truncate text-sm font-bold text-white">
                {artist.name}
              </p>
              <span className="mt-0.5 text-xs text-[#B3B3B3]">Artist</span>
            </button>
          ))}
        </div>
      </section>

      {/* Clean Quick Picks Track List */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
            Quick Picks
          </h2>
          <button
            type="button"
            onClick={() => {
              if (quickPicksItems.length > 0) {
                void playTrack(quickPicksItems[0], quickPicksItems);
              }
            }}
            className="text-xs font-bold text-[#B3B3B3] hover:text-white hover:underline"
          >
            Play all
          </button>
        </div>

        <div className="space-y-0.5">
          {quickPicksItems.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              queueContext={moodFilteredTracks}
              onToast={onToast}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
