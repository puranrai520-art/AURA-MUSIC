"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileText,
  Pause,
  Play,
  Share2,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { audioEngine } from "@/lib/audioEngine";
import { cn, formatTime } from "@/lib/format";
import { findActiveLineIndex, parseLrcText } from "@/lib/lyrics";
import { saveOfflineLyrics } from "@/lib/offlineStorage";
import { toHinglish } from "@/lib/transliterate";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hueMix: number;
}

interface NeonFullscreenOverlayProps {
  onToast?: (msg: string) => void;
}

export function NeonFullscreenOverlay({ onToast }: NeonFullscreenOverlayProps) {
  const neonMode = usePlayerStore((s) => s.neonMode);
  const neonSubMode = usePlayerStore((s) => s.neonSubMode);
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const palette = usePlayerStore((s) => s.palette);
  const lyricsMap = usePlayerStore((s) => s.lyricsMap);
  const lyricsLoading = usePlayerStore((s) => s.lyricsLoading);
  const hinglishLyrics = usePlayerStore((s) => s.hinglishLyrics);
  const lyricOffsetSec = usePlayerStore((s) => s.lyricOffsetSec);

  const setNeonMode = usePlayerStore((s) => s.setNeonMode);
  const setNeonSubMode = usePlayerStore((s) => s.setNeonSubMode);
  const setShareModalOpen = usePlayerStore((s) => s.setShareModalOpen);
  const toggleHinglishLyrics = usePlayerStore((s) => s.toggleHinglishLyrics);
  const adjustLyricOffset = usePlayerStore((s) => s.adjustLyricOffset);
  const resetLyricOffset = usePlayerStore((s) => s.resetLyricOffset);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const setLyricsForTrack = usePlayerStore((s) => s.setLyricsForTrack);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lrcInputRef = useRef<HTMLInputElement | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  const [controlsDimmed, setControlsDimmed] = useState(false);
  const [beatScale, setBeatScale] = useState(1);
  const [smoothKineticTime, setSmoothKineticTime] = useState(0);
  const lastSyncRef = useRef<{ t: number; at: number }>({ t: 0, at: 0 });

  useEffect(() => {
    lastSyncRef.current = { t: currentTime, at: performance.now() };
  }, [currentTime]);

  useEffect(() => {
    if (!neonMode || !isPlaying || neonSubMode !== "kinetic") return;
    let raf = 0;
    const tick = () => {
      const elapsed = Math.min(0.25, (performance.now() - lastSyncRef.current.at) / 1000);
      setSmoothKineticTime(lastSyncRef.current.t + Math.max(0, elapsed));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [neonMode, isPlaying, neonSubMode]);

  const lyrics = currentTrack ? lyricsMap[currentTrack.id] : undefined;
  const lines = lyrics?.lines || [];
  const effectiveClock =
    isPlaying && neonSubMode === "kinetic" && smoothKineticTime >= currentTime
      ? smoothKineticTime
      : currentTime;
  const syncedTime = Math.max(0, effectiveClock + lyricOffsetSec);
  const activeIdx = findActiveLineIndex(lines, syncedTime);

  useEffect(() => {
    if (!neonMode) return;

    const wake = () => {
      setControlsDimmed(false);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (usePlayerStore.getState().isPlaying) {
        idleTimerRef.current = window.setTimeout(() => {
          setControlsDimmed(true);
        }, 3400);
      }
    };

    wake();
    window.addEventListener("mousemove", wake);
    window.addEventListener("touchstart", wake);
    window.addEventListener("keydown", wake);

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [neonMode, isPlaying]);

  useEffect(() => {
    if (!neonMode || neonSubMode !== "calm" || activeIdx < 0) return;
    const el = lineRefs.current[activeIdx];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [neonMode, neonSubMode, activeIdx]);

  // Song-Adaptive Neon Backdrop Canvas (deep album-tinted neon wash + smooth particles)
  useEffect(() => {
    if (!neonMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const rings: Array<{ radius: number; alpha: number }> = [];
    let lastRingAt = 0;
    const particles: StarParticle[] = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.0002 - Math.random() * 0.0004,
      size: 1 + Math.random() * 1.8,
      alpha: 0.2 + Math.random() * 0.45,
      hueMix: Math.random(),
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let frameCounter = 0;

    const render = () => {
      const state = usePlayerStore.getState();
      const metrics = audioEngine.getMetrics(state.isPlaying, state.currentTime);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const tNow = performance.now() * 0.001;

      frameCounter++;
      if (frameCounter % 3 === 0) {
        setBeatScale(1 + metrics.beatPulse * 0.045);
      }

      ctx.clearRect(0, 0, w, h);

      // Deep Abyssal Obsidian canvas + crisp electric Neon Aura
      ctx.fillStyle = "#020307";
      ctx.fillRect(0, 0, w, h);

      const bgWash = ctx.createLinearGradient(0, 0, 0, h);
      bgWash.addColorStop(0, `rgba(${state.palette.primaryRgb}, ${0.2 + metrics.bass * 0.1})`);
      bgWash.addColorStop(0.45, `rgba(255, 46, 84, ${0.08 + metrics.mid * 0.06})`);
      bgWash.addColorStop(1, "#020307");
      ctx.fillStyle = bgWash;
      ctx.fillRect(0, 0, w, h);

      // Dual-tone Crimson + Adaptive Neon Spotlight Orbs synced to beat
      const cx = w * (0.5 + Math.sin(tNow * 0.28) * 0.14);
      const cy = h * (0.38 + Math.cos(tNow * 0.22) * 0.1);
      const orb = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.52);
      orb.addColorStop(0, `rgba(${state.palette.primaryRgb}, ${0.24 + metrics.beatPulse * 0.2})`);
      orb.addColorStop(0.5, `rgba(255, 46, 84, ${0.12 + metrics.beatPulse * 0.08})`);
      orb.addColorStop(1, "rgba(0,0,0,0)");
      orb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, w, h);

      // Bass Shockwave Pulse Rings (pops cleanly on Punjabi / Hip-Hop / EDM drops)
      const nowMs = performance.now();
      if (state.isPlaying && metrics.beatPulse > 0.62 && nowMs - lastRingAt > 360) {
        rings.push({ radius: 40, alpha: 0.38 });
        lastRingAt = nowMs;
      }
      for (let rIdx = rings.length - 1; rIdx >= 0; rIdx--) {
        const ring = rings[rIdx];
        ring.radius += 5.2 + metrics.bass * 4;
        ring.alpha *= 0.955;
        if (ring.alpha < 0.015 || ring.radius > Math.max(w, h)) {
          rings.splice(rIdx, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.48, ring.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${state.palette.primaryRgb}, ${ring.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Soft drifting starlight
      const speedBoost = 1 + metrics.energy * 1.8;
      for (const p of particles) {
        p.x += p.vx * speedBoost;
        p.y += p.vy * speedBoost;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;

        const px = p.x * w;
        const py = p.y * h;
        const rgb =
          p.hueMix > 0.45 ? state.palette.primaryRgb : state.palette.secondaryRgb;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${p.alpha * (0.6 + metrics.beatPulse * 0.5)})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [neonMode]);

  if (!currentTrack) return null;

  const effectiveDuration = Math.max(duration || currentTrack.duration || 1, 1);
  const progressPct = Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100));

  const handleImportLrc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseLrcText(text, currentTrack.id, "user-lrc", effectiveDuration);
    setLyricsForTrack(currentTrack.id, parsed);
    await saveOfflineLyrics(currentTrack.id, parsed);
    onToast?.("Loaded custom .lrc lyrics.");
    e.target.value = "";
  };

  const activeLine = activeIdx >= 0 ? lines[activeIdx] : lines[0];
  const prevLine = activeIdx > 0 ? lines[activeIdx - 1] : null;
  const nextLine =
    activeIdx >= 0 && activeIdx + 1 < lines.length ? lines[activeIdx + 1] : lines[1] || null;

  return (
    <AnimatePresence>
      {neonMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#020306] select-none"
          data-testid="neon-fullscreen-overlay"
        >
          {/* Song-Adaptive Neon Gradient Canvas */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Clean Spotify-style Top Song Header */}
          <header
            className={cn(
              "relative z-20 mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-5 transition-opacity duration-500 sm:px-8",
              controlsDimmed ? "opacity-30 hover:opacity-100" : "opacity-100"
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="h-11 w-11 shrink-0 rounded-md object-cover shadow-lg"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">
                  {currentTrack.title}
                </p>
                <p className="truncate text-xs text-white/75">
                  {currentTrack.artist}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleHinglishLyrics}
                title="Convert Hindi/Punjabi script to Hinglish"
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-bold transition-colors",
                  hinglishLyrics
                    ? "bg-white text-black"
                    : "bg-black/40 text-white/75 hover:text-white"
                )}
              >
                Hinglish
              </button>

              {lyrics?.synced && (
                <div className="hidden items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-white/80 backdrop-blur-md sm:flex">
                  <button
                    type="button"
                    onClick={() => adjustLyricOffset(-0.5)}
                    title="Lyrics earlier (-0.5s)"
                    className="rounded-full px-1.5 py-0.5 hover:bg-white/15"
                  >
                    -0.5s
                  </button>
                  <button
                    type="button"
                    onClick={resetLyricOffset}
                    title="Reset lyric sync offset"
                    className="px-1 text-[10px] text-white/60 tabular-nums hover:text-white"
                  >
                    {lyricOffsetSec === 0
                      ? "Sync"
                      : `${lyricOffsetSec > 0 ? "+" : ""}${lyricOffsetSec.toFixed(1)}s`}
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustLyricOffset(0.5)}
                    title="Lyrics later (+0.5s)"
                    className="rounded-full px-1.5 py-0.5 hover:bg-white/15"
                  >
                    +0.5s
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                title="Share Lyrics Card"
                aria-label="Share Lyrics Card"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/60 hover:text-[#FF2E54]"
              >
                <Share2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setNeonMode(false)}
                aria-label="Exit lyrics"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Main Lyrics Stage (Spotify-inspired readability + Song Neon Glow) */}
          <main className="relative z-10 flex flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-2 pb-28 sm:px-12">
            {lyricsLoading && lines.length === 0 ? (
              <p className="font-display text-xl font-bold text-white/80 animate-pulse">
                Loading synced lyrics...
              </p>
            ) : neonSubMode === "calm" ? (
              <div className="no-scrollbar h-full w-full max-w-4xl overflow-y-auto py-[24vh]">
                <div className="space-y-5 sm:space-y-7">
                  {lines.map((line, i) => {
                    const isActive = i === activeIdx;
                    const isPast = activeIdx >= 0 && i < activeIdx;
                    return (
                      <button
                        key={line.id}
                        ref={(el) => {
                          lineRefs.current[i] = el;
                        }}
                        type="button"
                        onClick={() => seekTo(line.time)}
                        className={cn(
                          "block w-full origin-left text-left font-display text-2xl font-extrabold leading-snug tracking-tight transition-all duration-300 sm:text-4xl md:text-5xl",
                          isActive
                            ? "scale-[1.03] pl-3 border-l-4 border-[#FF2E54] text-white"
                            : isPast
                              ? "text-white/45 hover:text-white/80"
                              : "text-white/30 hover:text-white/75"
                        )}
                        style={
                          isActive
                            ? {
                                color: "#FFFFFF",
                                borderColor: palette.primary,
                                textShadow: `0 0 18px rgba(255,255,255,0.65), 0 0 36px rgba(${palette.primaryRgb}, 0.92), 0 0 64px rgba(${palette.secondaryRgb}, 0.55)`,
                              }
                            : undefined
                        }
                      >
                        {hinglishLyrics ? toHinglish(line.text) : line.text}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* BEAT KINETIC MODE (Song-Matched Word-by-Word Neon Highlight) */
              <div
                className="flex h-full w-full max-w-4xl flex-col items-center justify-center text-center"
                style={{ perspective: "900px" }}
              >
                <button
                  type="button"
                  disabled={!prevLine}
                  onClick={() => prevLine && seekTo(prevLine.time)}
                  className="mb-6 max-w-3xl font-display text-lg font-bold text-white/35 transition-colors hover:text-white/70 sm:text-2xl disabled:opacity-0"
                >
                  {prevLine ? (hinglishLyrics ? toHinglish(prevLine.text) : prevLine.text) : " "}
                </button>

                {activeLine && (
                  <motion.div
                    key={activeLine.id}
                    initial={{ opacity: 0, y: 14, scale: 0.96 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: beatScale,
                    }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="flex max-w-4xl flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-4"
                  >
                    {activeLine.words.map((word, wIdx) => {
                      const isSung = syncedTime + 0.05 >= word.time;
                      const isCurrentWord =
                        syncedTime + 0.05 >= word.time && syncedTime <= word.endTime + 0.08;
                      return (
                        <button
                          key={`${activeLine.id}-w-${wIdx}`}
                          type="button"
                          onClick={() => seekTo(word.time)}
                          className={cn(
                            "font-display text-3xl font-extrabold tracking-tight transition-all duration-150 sm:text-5xl md:text-6xl",
                            isCurrentWord
                              ? "scale-110 text-white"
                              : isSung
                                ? "text-white/90"
                                : "text-white/35 hover:text-white/65"
                          )}
                          style={
                            isCurrentWord
                              ? {
                                  color: "#FFFFFF",
                                  textShadow: `0 0 16px #FFFFFF, 0 0 34px rgba(${palette.primaryRgb}, 0.98), 0 0 60px rgba(${palette.secondaryRgb}, 0.7)`,
                                  textDecoration: "underline",
                                  textDecorationColor: palette.primary,
                                  textUnderlineOffset: "8px",
                                }
                              : isSung
                                ? {
                                    color: palette.secondary,
                                    textShadow: `0 0 20px rgba(${palette.secondaryRgb}, 0.6)`,
                                  }
                                : undefined
                          }
                        >
                          {hinglishLyrics ? toHinglish(word.text) : word.text}
                        </button>
                      );
                    })}
                  </motion.div>
                )}

                <button
                  type="button"
                  disabled={!nextLine}
                  onClick={() => nextLine && seekTo(nextLine.time)}
                  className="mt-7 max-w-3xl font-display text-lg font-bold text-white/35 transition-colors hover:text-white/70 sm:text-2xl disabled:opacity-0"
                >
                  {nextLine ? (hinglishLyrics ? toHinglish(nextLine.text) : nextLine.text) : " "}
                </button>
              </div>
            )}
          </main>

          {/* Clean Bottom Controls Bar */}
          <div
            className={cn(
              "fixed bottom-4 left-1/2 z-20 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 transition-opacity duration-500 sm:bottom-6",
              controlsDimmed ? "opacity-25 hover:opacity-100" : "opacity-100"
            )}
          >
            <div className="rounded-2xl bg-black/55 px-4 py-3 backdrop-blur-xl sm:rounded-full sm:px-6">
              <div className="mb-2 flex items-center gap-2.5">
                <span className="w-9 text-right text-[11px] font-medium text-white/75 tabular-nums">
                  {formatTime(currentTime)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration}
                  step={0.1}
                  value={Math.min(currentTime, effectiveDuration)}
                  onChange={(e) => seekTo(parseFloat(e.target.value))}
                  aria-label="Seek in Neon Mode"
                  className="obsidian-slider flex-1"
                  style={{
                    background: `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%, rgba(255,255,255,0.22) 100%)`,
                    borderRadius: "9999px",
                    height: "3px",
                  }}
                />
                <span className="w-9 text-[11px] font-medium text-white/75 tabular-nums">
                  {formatTime(effectiveDuration)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void prevTrack()}
                    aria-label="Previous track"
                    className="text-white/85 hover:text-white"
                  >
                    <SkipBack className="h-4 w-4 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void togglePlay()}
                    aria-label={isPlaying ? "Pause" : "Play"}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void nextTrack(false)}
                    aria-label="Next track"
                    className="text-white/85 hover:text-white"
                  >
                    <SkipForward className="h-4 w-4 fill-current" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-full bg-white/10 p-0.5">
                    <button
                      type="button"
                      onClick={() => setNeonSubMode("calm")}
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-bold transition-colors",
                        neonSubMode === "calm"
                          ? "bg-white text-black"
                          : "text-white/75 hover:text-white"
                      )}
                    >
                      Calm Scroll
                    </button>
                    <button
                      type="button"
                      onClick={() => setNeonSubMode("kinetic")}
                      className={cn(
                        "rounded-full px-3 py-1 text-[11px] font-bold transition-colors",
                        neonSubMode === "kinetic"
                          ? "text-black"
                          : "text-white/75 hover:text-white"
                      )}
                      style={
                        neonSubMode === "kinetic"
                          ? { backgroundColor: palette.primary }
                          : undefined
                      }
                    >
                      Beat Kinetic
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => lrcInputRef.current?.click()}
                    title="Import .lrc file"
                    aria-label="Import .lrc file"
                    className="hidden h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/75 hover:text-white sm:flex"
                  >
                    <FileText className="h-3.5 w-3.5" />
                  </button>
                  <input
                    ref={lrcInputRef}
                    type="file"
                    accept=".lrc,.txt"
                    className="hidden"
                    onChange={handleImportLrc}
                  />

                  <button
                    type="button"
                    onClick={() => setNeonMode(false)}
                    className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/25"
                  >
                    Exit Neon
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
