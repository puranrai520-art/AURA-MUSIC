"use client";

import {
  Heart,
  Home,
  Library,
  ListMusic,
  ListPlus,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AuraLoader } from "@/components/AuraLoader";
import { cn, formatTime } from "@/lib/format";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

export function BottomPlayerBar() {
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const trackLoading = usePlayerStore((s) => s.trackLoading);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const loaderStyle = usePlayerStore((s) => s.loaderStyle);
  const muted = usePlayerStore((s) => s.muted);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const palette = usePlayerStore((s) => s.palette);
  const activeView = usePlayerStore((s) => s.activeView);
  const neonMode = usePlayerStore((s) => s.neonMode);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setNeonMode = usePlayerStore((s) => s.setNeonMode);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setNowPlayingTab = usePlayerStore((s) => s.setNowPlayingTab);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const setPlaylistPickerTrackId = usePlayerStore((s) => s.setPlaylistPickerTrackId);

  if (!currentTrack) return null;

  const effectiveDuration = Math.max(duration || currentTrack.duration || 1, 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));
  const isLiked = likedIds.includes(currentTrack.id);

  return (
    <>
      {/* Elevated Obsidian-Spotify Desktop Player Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-30 hidden h-[82px] items-center justify-between gap-4 border-t border-white/[0.06] bg-[#050609]/95 px-4 backdrop-blur-xl lg:flex">
        {/* Left: 56x56 Album Art + Title + Artist + Heart */}
        <div className="flex w-[28%] min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={() => setNowPlayingOpen(true)}
            className="h-14 w-14 shrink-0 overflow-hidden rounded bg-[#181818]"
          >
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="h-full w-full object-cover"
            />
          </button>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setNowPlayingOpen(true)}
              className="block max-w-full truncate text-left text-sm font-semibold text-white hover:underline"
            >
              {currentTrack.title}
            </button>
            <p className="truncate text-xs text-[#B3B3B3]">{currentTrack.artist}</p>
          </div>
          <button
            type="button"
            onClick={() => toggleLike(currentTrack.id)}
            aria-label="Toggle favorite"
            title={isLiked ? "Remove from Liked Songs" : "Save to Liked Songs"}
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/10",
              isLiked ? "text-[#FF2E54]" : "text-[#B3B3B3] hover:text-white"
            )}
          >
            <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
          </button>
          <button
            type="button"
            onClick={() => setPlaylistPickerTrackId(currentTrack.id)}
            aria-label="Add current track to playlist"
            title="Add to playlist"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:bg-white/10 hover:text-[#FF2E54]"
          >
            <ListPlus className="h-4 w-4" />
          </button>
        </div>

        {/* Center: Controls + Scrubber */}
        <div className="flex max-w-xl flex-1 flex-col items-center gap-1.5">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={cn(
                "transition-colors",
                shuffle ? "text-[#FF2E54]" : "text-[#B3B3B3] hover:text-white"
              )}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void prevTrack()}
              aria-label="Previous track"
              className="text-[#B3B3B3] transition-colors hover:text-white"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FF2E54] text-white transition-transform hover:scale-105"
            >
              {trackLoading ? (
                <AuraLoader variant={loaderStyle} compact />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current translate-x-[1px]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void nextTrack(false)}
              aria-label="Next track"
              className="text-[#B3B3B3] transition-colors hover:text-white"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label="Cycle repeat mode"
              className={cn(
                "transition-colors",
                repeat !== "off" ? "text-[#FF2E54]" : "text-[#B3B3B3] hover:text-white"
              )}
            >
              {repeat === "one" ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="flex w-full items-center gap-2">
            <span className="w-10 text-right text-[11px] font-medium text-[#B3B3B3] tabular-nums">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex flex-1 items-center">
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.1}
                value={Math.min(currentTime, effectiveDuration)}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                aria-label="Seek audio position"
                className="obsidian-slider w-full"
                style={{
                  background: `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${progressPct}%, #4D4D4D ${progressPct}%, #4D4D4D 100%)`,
                  borderRadius: "9999px",
                  height: "4px",
                }}
              />
            </div>
            <span className="w-10 text-[11px] font-medium text-[#B3B3B3] tabular-nums">
              {formatTime(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: Lyrics + Queue + Volume */}
        <div className="flex w-[28%] items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setNeonMode(!neonMode)}
            aria-label="Neon Lyrics"
            title="Neon Lyrics Mode (L)"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
              neonMode
                ? "bg-[#FF2E54] text-white"
                : "text-[#B3B3B3] hover:bg-[#1F1F1F] hover:text-white"
            )}
          >
            <Mic2 className="h-4 w-4" />
            <span>Neon Lyrics</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNowPlayingTab("up-next");
              setNowPlayingOpen(true);
            }}
            aria-label="Open queue and now playing"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:text-white"
          >
            <ListMusic className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute" : "Mute"}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] hover:text-white"
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="obsidian-slider w-24"
              style={{
                background: `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${
                  (muted ? 0 : volume) * 100
                }%, #4D4D4D ${(muted ? 0 : volume) * 100}%, #4D4D4D 100%)`,
                borderRadius: "9999px",
                height: "4px",
              }}
            />
          </div>
        </div>
      </footer>

      {/* Mobile & Tablet: Authentic Spotify Mini-Player + 3-Tab Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-black via-black/95 to-transparent lg:hidden">
        <div className="mx-2 mb-1.5">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setNowPlayingOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setNowPlayingOpen(true);
              }
            }}
            className="relative flex items-center gap-3 overflow-hidden rounded-lg px-2.5 py-2 shadow-2xl cursor-pointer"
            style={{
              backgroundColor: "#242424",
              backgroundImage: `linear-gradient(90deg, rgba(${palette.primaryRgb}, 0.24), rgba(36,36,36,0.92))`,
            }}
          >
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="h-10 w-10 shrink-0 rounded object-cover"
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {currentTrack.title}
              </p>
              <p className="truncate text-[11px] text-[#B3B3B3]">
                {currentTrack.artist}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setNeonMode(true);
              }}
              aria-label="Open Neon Lyrics Mode"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/80 hover:text-[#FF2E54]"
            >
              <Mic2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void togglePlay();
              }}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF2E54] text-white"
            >
              {trackLoading ? (
                <AuraLoader variant={loaderStyle} compact />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current translate-x-[1px]" />
              )}
            </button>

            <div className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="grid grid-cols-3 bg-black/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5"
        >
          <button
            type="button"
            onClick={() => setActiveView("home")}
            className={cn(
              "flex flex-col items-center gap-1 py-1 text-[11px] font-semibold transition-colors",
              activeView === "home" ? "text-white" : "text-[#B3B3B3]"
            )}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("search")}
            className={cn(
              "flex flex-col items-center gap-1 py-1 text-[11px] font-semibold transition-colors",
              activeView === "search" ? "text-white" : "text-[#B3B3B3]"
            )}
          >
            <Search className="h-5 w-5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("library")}
            className={cn(
              "flex flex-col items-center gap-1 py-1 text-[11px] font-semibold transition-colors",
              activeView === "library" || activeView === "downloads"
                ? "text-white"
                : "text-[#B3B3B3]"
            )}
          >
            <Library className="h-5 w-5" />
            <span>Your Library</span>
          </button>
        </nav>
      </div>
    </>
  );
}
