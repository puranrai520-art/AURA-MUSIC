"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, Reorder } from "framer-motion";
import {
  Ban,
  Check,
  ChevronDown,
  Download,
  FileText,
  GripVertical,
  Heart,
  ListPlus,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { AuraLoader } from "@/components/AuraLoader";
import { EqualizerBars } from "@/components/EqualizerBars";
import { toggleTrackOfflineDownload } from "@/lib/downloadAction";
import { cn, formatTime } from "@/lib/format";
import { findActiveLineIndex, parseLrcText } from "@/lib/lyrics";
import { saveOfflineLyrics } from "@/lib/offlineStorage";
import { toHinglish } from "@/lib/transliterate";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

interface NowPlayingSheetProps {
  onToast?: (msg: string) => void;
}

export function NowPlayingSheet({ onToast }: NowPlayingSheetProps) {
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const lrcInputRef = useRef<HTMLInputElement | null>(null);
  const sheetLyricRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const open = usePlayerStore((s) => s.nowPlayingOpen);
  const tab = usePlayerStore((s) => s.nowPlayingTab);
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const catalog = usePlayerStore((s) => s.catalog);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const trackLoading = usePlayerStore((s) => s.trackLoading);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const autoplaySimilar = usePlayerStore((s) => s.autoplaySimilar);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const downloadedIds = usePlayerStore((s) => s.downloadedIds);
  const downloadingIds = usePlayerStore((s) => s.downloadingIds);
  const palette = usePlayerStore((s) => s.palette);
  const lyricsMap = usePlayerStore((s) => s.lyricsMap);
  const hinglishLyrics = usePlayerStore((s) => s.hinglishLyrics);
  const lyricOffsetSec = usePlayerStore((s) => s.lyricOffsetSec);
  const adjustLyricOffset = usePlayerStore((s) => s.adjustLyricOffset);
  const resetLyricOffset = usePlayerStore((s) => s.resetLyricOffset);
  const loaderStyle = usePlayerStore((s) => s.loaderStyle);

  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setNowPlayingTab = usePlayerStore((s) => s.setNowPlayingTab);
  const setNeonMode = usePlayerStore((s) => s.setNeonMode);
  const setShareModalOpen = usePlayerStore((s) => s.setShareModalOpen);
  const setPlaylistPickerTrackId = usePlayerStore((s) => s.setPlaylistPickerTrackId);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleAutoplaySimilar = usePlayerStore((s) => s.toggleAutoplaySimilar);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const openAlbumView = usePlayerStore((s) => s.openAlbumView);
  const setLyricsForTrack = usePlayerStore((s) => s.setLyricsForTrack);

  const lyrics = currentTrack ? lyricsMap[currentTrack.id] : undefined;
  const activeLineIdx = lyrics
    ? findActiveLineIndex(lyrics.lines, Math.max(0, currentTime + lyricOffsetSec))
    : -1;

  useEffect(() => {
    if (!open || tab !== "lyrics" || activeLineIdx < 0) return;
    const el = sheetLyricRefs.current[activeLineIdx];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [open, tab, activeLineIdx]);

  if (!currentTrack) return null;

  const effectiveDuration = Math.max(duration || currentTrack.duration || 1, 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));
  const isLiked = likedIds.includes(currentTrack.id);
  const isDownloaded =
    downloadedIds.includes(currentTrack.id) || currentTrack.source === "local";
  const isDownloading = downloadingIds.includes(currentTrack.id);
  const rawPreviewLine =
    (lyrics && activeLineIdx >= 0 ? lyrics.lines[activeLineIdx]?.text : lyrics?.lines[0]?.text) ||
    "Tap for Neon Lyrics Mode";
  const previewLine = hinglishLyrics ? toHinglish(rawPreviewLine) : rawPreviewLine;

  const relatedTracks = catalog.filter(
    (t) =>
      t.id !== currentTrack.id &&
      (t.moods.some((m) => currentTrack.moods.includes(m)) ||
        t.genre === currentTrack.genre)
  );

  const handleImportLrc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseLrcText(text, currentTrack.id, "user-lrc", effectiveDuration);
    setLyricsForTrack(currentTrack.id, parsed);
    await saveOfflineLyrics(currentTrack.id, parsed);
    onToast?.("Custom .lrc lyrics synced & cached offline.");
    e.target.value = "";
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 32, stiffness: 320 }}
          className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#07090E]"
        >
          {/* Adaptive Cover Ambient Radial Wash */}
          <div
            className="pointer-events-none absolute inset-0 transition-all duration-700"
            style={{
              background: `radial-gradient(circle at 50% 18%, rgba(${palette.primaryRgb}, 0.32), transparent 55%), radial-gradient(circle at 80% 60%, rgba(${palette.secondaryRgb}, 0.16), transparent 55%)`,
            }}
          />

          {/* Top Header */}
          <div className="relative z-10 flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
            <button
              type="button"
              onClick={() => setNowPlayingOpen(false)}
              aria-label="Collapse now playing"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-200 hover:bg-white/10"
            >
              <ChevronDown className="h-5 w-5" />
            </button>

            {/* YT Music-style Audio | Neon Lyrics Capsule Toggle */}
            <div className="glass-pill flex items-center rounded-full p-1">
              <button
                type="button"
                className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold text-[#F8FAFC]"
              >
                Audio
              </button>
              <button
                type="button"
                onClick={() => {
                  setNowPlayingOpen(false);
                  setNeonMode(true);
                }}
                className="flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold text-[#94A3B8] transition-colors hover:text-accent"
              >
                <Sparkles className="h-3 w-3 text-accent" />
                Neon Lyrics
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                title="Share Lyrics Card"
                aria-label="Share Lyrics Card"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-200 hover:text-accent"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => lrcInputRef.current?.click()}
              title="Import .lrc lyrics file"
              aria-label="Import .lrc lyrics"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-200 hover:text-accent"
            >
              <FileText className="h-4 w-4" />
            </button>
            <input
              ref={lrcInputRef}
              type="file"
              accept=".lrc,.txt"
              className="hidden"
              onChange={handleImportLrc}
            />
            </div>
          </div>

          {/* Center Artwork & Controls */}
          <div
            className={cn(
              "relative z-10 mx-auto flex w-full max-w-md flex-col items-center px-6 transition-all duration-300",
              sheetExpanded ? "hidden sm:flex sm:py-2" : "flex-1 justify-center py-2"
            )}
          >
            <div
              className="relative aspect-square w-full max-w-[270px] overflow-hidden rounded-2xl border border-white/15 shadow-2xl sm:max-w-[300px]"
              style={{
                boxShadow: `0 24px 60px -12px rgba(${palette.primaryRgb}, 0.5)`,
              }}
            >
              <img
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Track Title + Heart + Offline Download */}
            <div className="mt-5 flex w-full items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-display truncate text-xl font-extrabold text-[#F8FAFC]">
                  {currentTrack.title}
                </h2>
                <p className="truncate text-sm text-[#94A3B8]">{currentTrack.artist}</p>
                {currentTrack.album && (
                  <button
                    type="button"
                    onClick={() => {
                      setNowPlayingOpen(false);
                      openAlbumView({
                        title: currentTrack.album,
                        artist: currentTrack.artist,
                        artwork: currentTrack.artwork,
                        collectionId: currentTrack.collectionId,
                        tracks: [currentTrack],
                      });
                    }}
                    className="mt-0.5 block max-w-full truncate text-left text-xs font-semibold text-accent hover:underline"
                  >
                    Album: {currentTrack.album}
                  </button>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaylistPickerTrackId(currentTrack.id)}
                  aria-label="Add to playlist"
                  title="Add to playlist"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-300 hover:border-accent/40 hover:text-accent"
                >
                  <ListPlus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleLike(currentTrack.id)}
                  aria-label="Like track"
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05]",
                    isLiked ? "text-accent" : "text-slate-300"
                  )}
                >
                  <Heart className={cn("h-5 w-5", isLiked && "fill-current")} />
                </button>
                {currentTrack.canDownload && currentTrack.source !== "youtube" ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await toggleTrackOfflineDownload(currentTrack);
                      onToast?.(res.message);
                    }}
                    aria-label="Download offline"
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05]",
                      isDownloaded ? "text-accent-sec" : "text-slate-300"
                    )}
                  >
                    {isDownloading ? (
                      <AuraLoader variant={loaderStyle} compact />
                    ) : isDownloaded ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Download className="h-5 w-5" />
                    )}
                  </button>
                ) : (
                  <span
                    title="YouTube stream only"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-slate-600"
                  >
                    <Ban className="h-4 w-4" />
                  </span>
                )}
              </div>
            </div>

            {/* Scrubber */}
            <div className="mt-4 w-full">
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.1}
                value={Math.min(currentTime, effectiveDuration)}
                onChange={(e) => seekTo(parseFloat(e.target.value))}
                aria-label="Seek track"
                className="obsidian-slider w-full"
                style={{
                  background: `linear-gradient(to right, ${palette.primary} 0%, ${palette.secondary} ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%, rgba(255,255,255,0.16) 100%)`,
                  borderRadius: "9999px",
                  height: "5px",
                }}
              />
              <div className="mt-1.5 flex justify-between text-xs font-medium text-[#94A3B8] tabular-nums">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(effectiveDuration)}</span>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="mt-3 flex w-full items-center justify-between px-2">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label="Shuffle"
                className={cn(shuffle ? "text-accent" : "text-[#94A3B8]")}
              >
                <Shuffle className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => void prevTrack()}
                aria-label="Previous"
                className="text-white"
              >
                <SkipBack className="h-6 w-6 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => void togglePlay()}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_0_28px_rgba(var(--accent-rgb),0.45)]"
              >
                {trackLoading ? (
                  <AuraLoader variant={loaderStyle} compact />
                ) : isPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="h-6 w-6 fill-current translate-x-[1px]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void nextTrack(false)}
                aria-label="Next"
                className="text-white"
              >
                <SkipForward className="h-6 w-6 fill-current" />
              </button>
              <button
                type="button"
                onClick={cycleRepeat}
                aria-label="Repeat"
                className={cn(repeat !== "off" ? "text-accent-sec" : "text-[#94A3B8]")}
              >
                {repeat === "one" ? (
                  <Repeat1 className="h-5 w-5" />
                ) : (
                  <Repeat className="h-5 w-5" />
                )}
              </button>
            </div>

            {/* Mini Lyrics Preview Bar */}
            <button
              type="button"
              onClick={() => {
                setNowPlayingOpen(false);
                setNeonMode(true);
              }}
              className="mt-4 flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-left transition-colors hover:border-accent/40"
            >
              <p className="truncate text-xs font-medium text-slate-200">{previewLine}</p>
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-accent">
                Neon
              </span>
            </button>
          </div>

          {/* Draggable Interactive Bottom Sheet: UP NEXT | LYRICS | RELATED */}
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.y < -45) setSheetExpanded(true);
              else if (info.offset.y > 45) setSheetExpanded(false);
            }}
            className={cn(
              "glass-panel relative z-20 mx-auto flex w-full max-w-2xl flex-col rounded-t-3xl border-t border-white/15 transition-all duration-300",
              sheetExpanded ? "flex-1 mt-2" : "h-[245px] sm:h-[260px]"
            )}
          >
            {/* Drag Handle */}
            <button
              type="button"
              onClick={() => setSheetExpanded((v) => !v)}
              aria-label="Toggle queue sheet height"
              className="mx-auto mt-2.5 mb-1 flex w-16 justify-center py-1"
            >
              <span className="h-1 w-10 rounded-full bg-white/25" />
            </button>

            {/* Tabs */}
            <div className="grid grid-cols-3 border-b border-white/[0.08] px-4">
              {(
                [
                  { id: "up-next", label: `UP NEXT (${queue.length})` },
                  { id: "lyrics", label: "LYRICS" },
                  { id: "related", label: "RELATED" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setNowPlayingTab(t.id);
                    setSheetExpanded(true);
                  }}
                  className={cn(
                    "relative py-2.5 text-xs font-bold tracking-wider transition-colors",
                    tab === t.id ? "text-[#F8FAFC]" : "text-[#94A3B8] hover:text-white"
                  )}
                >
                  {t.label}
                  {tab === t.id && (
                    <span
                      className="absolute bottom-0 left-1/4 right-1/4 h-[2px] rounded-full"
                      style={{
                        background: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary})`,
                      }}
                    />
                  )}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="thin-scrollbar flex-1 overflow-y-auto px-4 py-3">
              {tab === "up-next" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2">
                    <div>
                      <p className="text-xs font-semibold text-[#F8FAFC]">
                        Autoplay Similar Tracks
                      </p>
                      <p className="text-[11px] text-[#94A3B8]">
                        Keep the obsidian vibe flowing continuously
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoplaySimilar}
                      onClick={toggleAutoplaySimilar}
                      className={cn(
                        "relative h-6 w-11 rounded-full transition-colors",
                        autoplaySimilar ? "bg-accent" : "bg-white/15"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 h-5 w-5 rounded-full bg-[#07090E] transition-transform",
                          autoplaySimilar ? "left-[22px]" : "left-0.5"
                        )}
                      />
                    </button>
                  </div>

                  <Reorder.Group
                    axis="y"
                    values={queue}
                    onReorder={reorderQueue}
                    className="space-y-1.5"
                  >
                    {queue.map((tr) => {
                      const active = tr.id === currentTrack.id;
                      return (
                        <Reorder.Item
                          key={tr.id}
                          value={tr}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl border p-2 transition-colors",
                            active
                              ? "border-accent/35 bg-white/[0.08]"
                              : "border-transparent bg-white/[0.02] hover:bg-white/[0.05]"
                          )}
                        >
                          <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-[#94A3B8]" />
                          <button
                            type="button"
                            onClick={() => void playTrack(tr, queue)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            <img
                              src={tr.artwork}
                              alt={tr.title}
                              className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/10"
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className="truncate text-xs font-bold"
                                style={active ? { color: palette.primary } : undefined}
                              >
                                {tr.title}
                              </p>
                              <p className="truncate text-[11px] text-[#94A3B8]">
                                {tr.artist}
                              </p>
                            </div>
                          </button>
                          {active ? (
                            <EqualizerBars playing={isPlaying} color={palette.primary} />
                          ) : (
                            <span className="text-[11px] text-[#94A3B8] tabular-nums">
                              {formatTime(tr.duration)}
                            </span>
                          )}
                        </Reorder.Item>
                      );
                    })}
                  </Reorder.Group>
                </div>
              )}

              {tab === "lyrics" && (
                <div className="space-y-3 py-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      {lyrics?.synced ? "LRCLIB Time-Synced" : "Lyrics Preview"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {lyrics?.synced && (
                        <div className="flex items-center gap-0.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/85">
                          <button
                            type="button"
                            onClick={() => adjustLyricOffset(-0.5)}
                            className="rounded-full px-1 hover:bg-white/15"
                          >
                            -0.5s
                          </button>
                          <button
                            type="button"
                            onClick={resetLyricOffset}
                            className="px-1 text-accent-soft tabular-nums"
                          >
                            {lyricOffsetSec === 0
                              ? "Sync"
                              : `${lyricOffsetSec > 0 ? "+" : ""}${lyricOffsetSec.toFixed(1)}s`}
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustLyricOffset(0.5)}
                            className="rounded-full px-1 hover:bg-white/15"
                          >
                            +0.5s
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setNowPlayingOpen(false);
                          setNeonMode(true);
                        }}
                        className="rounded-full bg-accent/15 px-3 py-1 text-[11px] font-bold text-accent"
                      >
                        Open Neon Fullscreen
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {(lyrics?.lines || []).map((line, i) => {
                      const active = i === activeLineIdx;
                      return (
                        <button
                          key={line.id}
                          ref={(el) => {
                            sheetLyricRefs.current[i] = el;
                          }}
                          type="button"
                          onClick={() => seekTo(line.time)}
                          className={cn(
                            "block w-full text-left font-display text-base font-bold transition-all",
                            active
                              ? "border-l-2 border-accent pl-2.5 text-white scale-[1.01]"
                              : "text-white/35 hover:text-white/70"
                          )}
                          style={
                            active
                              ? { textShadow: "0 0 18px rgba(var(--accent-rgb), 0.7)" }
                              : undefined
                          }
                        >
                          {hinglishLyrics ? toHinglish(line.text) : line.text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === "related" && (
                <div className="space-y-2">
                  {relatedTracks.length > 0 ? (
                    relatedTracks.map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => void playTrack(tr, [tr, ...relatedTracks])}
                        className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/[0.05]"
                      >
                        <img
                          src={tr.artwork}
                          alt={tr.title}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#F8FAFC]">
                            {tr.title}
                          </p>
                          <p className="truncate text-[11px] text-[#94A3B8]">
                            {tr.artist} · {tr.genre || "Similar Vibe"}
                          </p>
                        </div>
                        <span className="text-[11px] text-[#94A3B8] tabular-nums">
                          {formatTime(tr.duration)}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="py-6 text-center text-xs text-[#94A3B8]">
                      Search Audius or Jamendo to discover more similar tracks.
                    </p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

