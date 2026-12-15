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
    if (!neonMode || !isPlaying) return;
    let raf = 0;
    const tick = () => {
      const elapsed = Math.min(0.25, (performance.now() - lastSyncRef.current.at) / 1000);
      setSmoothKineticTime(lastSyncRef.current.t + Math.max(0, elapsed));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [neonMode, isPlaying]);

  const lyrics = currentTrack ? lyricsMap[currentTrack.id] : undefined;
  const lines = lyrics?.lines || [];
  const effectiveClock =
    isPlaying && Math.abs(smoothKineticTime - currentTime) < 0.35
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
    const particles: StarParticle[] = Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00028,
      vy: -0.00014 - Math.random() * 0.00032,
      size: 0.7 + Math.random() * 1.9,
      alpha: 0.18 + Math.random() * 0.58,
      hueMix: Math.random(),
    }));
    const constellationNodes = Array.from({ length: 56 }, (_, idx) => ({
      angle: (idx / 56) * Math.PI * 2,
      radiusJitter: 0.86 + Math.random() * 0.34,
      speed: 0.14 + Math.random() * 0.18,
      size: 0.9 + Math.random() * 1.6,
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

      const themeColors =
        state.uiTheme === "ultraviolet"
          ? { p: "168, 85, 247", s: "236, 72, 153", bg: "#050310" }
          : state.uiTheme === "emerald"
            ? { p: "16, 245, 168", s: "34, 211, 238", bg: "#04090c" }
            : { p: "56, 189, 248", s: "129, 140, 248", bg: "#030612" };

      ctx.clearRect(0, 0, w, h);

      // Midnight Cosmic Abyssal backdrop harmonized with active UI Theme + Song Album Palette
      ctx.fillStyle = themeColors.bg;
      ctx.fillRect(0, 0, w, h);

      const bgWash = ctx.createLinearGradient(0, 0, 0, h);
      bgWash.addColorStop(0, `rgba(${state.palette.primaryRgb}, ${0.2 + metrics.bass * 0.1})`);
      bgWash.addColorStop(0.42, `rgba(${themeColors.p}, ${0.14 + metrics.mid * 0.08})`);
      bgWash.addColorStop(0.76, `rgba(${themeColors.s}, ${0.09 + metrics.treble * 0.06})`);
      bgWash.addColorStop(1, themeColors.bg);
      ctx.fillStyle = bgWash;
      ctx.fillRect(0, 0, w, h);

      // Soft nocturnal spotlight & celestial halo behind lyrics
      const cx = w * (0.5 + Math.sin(tNow * 0.24) * 0.1);
      const cy = h * (0.4 + Math.cos(tNow * 0.18) * 0.08);
      const orb = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.56);
      orb.addColorStop(0, `rgba(${themeColors.p}, ${0.22 + metrics.beatPulse * 0.16})`);
      orb.addColorStop(0.45, `rgba(${state.palette.primaryRgb}, ${0.14 + metrics.beatPulse * 0.1})`);
      orb.addColorStop(1, "rgba(2, 4, 11, 0)");
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, w, h);

      // Subtle Crescent Aura & Particle Orbit Halo (inspired by cosmic lyric reel)
      const haloX = w * 0.5;
      const haloY = h * 0.46;
      const baseR = Math.min(w, h) * (0.24 + metrics.beatPulse * 0.025);
      for (const node of constellationNodes) {
        const a = node.angle + tNow * node.speed;
        const r = baseR * node.radiusJitter + Math.sin(tNow * 1.4 + node.angle * 3) * 8;
        const nx = haloX + Math.cos(a) * r;
        const ny = haloY + Math.sin(a) * r * 0.68;
        ctx.beginPath();
        ctx.arc(nx, ny, node.size * (0.85 + metrics.energy * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(226, 232, 240, ${0.12 + metrics.beatPulse * 0.16})`;
        ctx.fill();
      }

      // Bass Shockwave Pulse Rings
      const nowMs = performance.now();
      if (state.isPlaying && metrics.beatPulse > 0.62 && nowMs - lastRingAt > 360) {
        rings.push({ radius: 42, alpha: 0.34 });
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
        ctx.strokeStyle = `rgba(${themeColors.p}, ${ring.alpha})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Drifting Starlight Stardust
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
        const twinkle = 0.65 + 0.35 * Math.sin(tNow * 2.6 + p.hueMix * 12);
        const rgb =
          p.hueMix > 0.78
            ? "252, 211, 77"
            : p.hueMix > 0.48
              ? themeColors.p
              : p.hueMix > 0.24
                ? state.palette.primaryRgb
                : themeColors.s;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${p.alpha * twinkle * (0.65 + metrics.beatPulse * 0.45)})`;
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
                <div className="flex items-center gap-0.5 rounded-full bg-black/45 px-2 py-1 text-[10px] font-semibold text-white/85 backdrop-blur-md sm:gap-1 sm:px-2.5 sm:text-[11px]">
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
                    className="px-1 text-[10px] text-accent-soft tabular-nums hover:text-white"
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
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/60 hover:text-accent"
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

          {/* Main Lyrics Stage (Cosmic Midnight Starlight + Word-by-Word Kinetic Glow) */}
          <main className="relative z-10 flex flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-2 pb-28 sm:px-12">
            {lyricsLoading && lines.length === 0 ? (
              <p className="font-display text-xl font-bold text-white/80 animate-pulse">
                Loading synced lyrics...
              </p>
            ) : neonSubMode === "calm" ? (
              <div className="no-scrollbar h-full w-full max-w-4xl overflow-y-auto py-[24vh]">
                <div className="space-y-6 sm:space-y-8">
                  {lines.map((line, i) => {
                    const isActive = activeIdx >= 0 ? i === activeIdx : i === 0;
                    const isPast = activeIdx >= 0 && i < activeIdx;
                    const isPreIntro = activeIdx < 0;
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
                            ? "scale-[1.03] border-l-4 border-accent pl-3.5 text-white"
                            : isPast
                              ? "text-white/30 blur-[0.35px] hover:text-white/75 hover:blur-none"
                              : "text-white/22 blur-[0.4px] hover:text-white/75 hover:blur-none"
                        )}
                      >
                        {isActive && line.words.length > 0 ? (
                          <span className="flex flex-wrap gap-x-2.5 gap-y-1">
                            {line.words.map((word, wIdx) => {
                              const isSung = !isPreIntro && syncedTime + 0.05 >= word.time;
                              const isCurrentWord =
                                !isPreIntro &&
                                syncedTime + 0.05 >= word.time &&
                                syncedTime <= word.endTime + 0.1;
                              const isAccentWord =
                                line.words.length > 2 && wIdx === line.words.length - 1;
                              return (
                                <span
                                  key={`${line.id}-calm-w-${wIdx}`}
                                  className={cn(
                                    "transition-all duration-150",
                                    isAccentWord && "font-editorial font-normal tracking-normal",
                                    isCurrentWord
                                      ? "scale-[1.04]"
                                      : isSung
                                        ? "text-white"
                                        : isPreIntro
                                          ? "text-white/80"
                                          : "text-white/35"
                                  )}
                                  style={
                                    isCurrentWord
                                      ? {
                                          color: "#FEF08A",
                                          textShadow: `0 0 18px rgba(254, 240, 138, 0.8), 0 0 36px rgba(var(--accent-rgb), 0.92), 0 0 64px rgba(${palette.primaryRgb}, 0.55)`,
                                        }
                                      : isSung || isPreIntro
                                        ? {
                                            color: "#F8FAFC",
                                            textShadow: `0 0 16px rgba(var(--accent-rgb), 0.52)`,
                                          }
                                        : undefined
                                  }
                                >
                                  {hinglishLyrics ? toHinglish(word.text) : word.text}
                                </span>
                              );
                            })}
                          </span>
                        ) : (
                          <span>{hinglishLyrics ? toHinglish(line.text) : line.text}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* BEAT KINETIC MODE (Cosmic Reel Editorial Word-by-Word Kinetic Stage) */
              <div
                className="flex h-full w-full max-w-4xl flex-col items-center justify-center text-center"
                style={{ perspective: "900px" }}
              >
                <button
                  type="button"
                  disabled={!prevLine}
                  onClick={() => prevLine && seekTo(prevLine.time)}
                  className="mb-7 max-w-3xl font-display text-lg font-bold text-white/25 blur-[0.55px] transition-all hover:text-white/70 hover:blur-none sm:text-2xl disabled:opacity-0"
                >
                  {prevLine ? (hinglishLyrics ? toHinglish(prevLine.text) : prevLine.text) : " "}
                </button>

                {activeLine && (
                  <motion.div
                    key={activeLine.id}
                    initial={{ opacity: 0, y: 16, scale: 0.95 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: beatScale,
                    }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    className="flex max-w-4xl flex-wrap items-baseline justify-center gap-x-3.5 gap-y-2.5 sm:gap-x-4"
                  >
                    {activeLine.words.map((word, wIdx) => {
                      const isPreIntro = activeIdx < 0 || syncedTime < activeLine.time;
                      const isSung = !isPreIntro && syncedTime + 0.05 >= word.time;
                      const isCurrentWord =
                        !isPreIntro &&
                        syncedTime + 0.05 >= word.time &&
                        syncedTime <= word.endTime + 0.1;
                      const isEditorial =
                        activeLine.words.length >= 3 &&
                        (wIdx === activeLine.words.length - 1 || wIdx % 4 === 2);
                      return (
                        <button
                          key={`${activeLine.id}-w-${wIdx}`}
                          type="button"
                          onClick={() => seekTo(word.time)}
                          className={cn(
                            "text-3xl tracking-tight transition-all duration-150 sm:text-5xl md:text-6xl",
                            isEditorial
                              ? "font-editorial font-normal sm:text-[3.3rem] md:text-[4.1rem]"
                              : "font-display font-extrabold",
                            isCurrentWord
                              ? "scale-110 text-white"
                              : isSung
                                ? "text-white/95"
                                : isPreIntro
                                  ? "text-white/80 hover:text-white"
                                  : "text-white/25 hover:text-white/65"
                          )}
                          style={
                            isCurrentWord
                              ? {
                                  color: "#FEF08A",
                                  textShadow: `0 0 18px rgba(254, 240, 138, 0.9), 0 0 38px rgba(${palette.primaryRgb}, 0.98), 0 0 70px rgba(${palette.secondaryRgb}, 0.72)`,
                                }
                              : isSung || isPreIntro
                                ? {
                                    color: "#F8FAFC",
                                    textShadow: `0 0 22px rgba(${palette.primaryRgb}, 0.62)`,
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
                  className="mt-8 max-w-3xl font-display text-lg font-bold text-white/25 blur-[0.55px] transition-all hover:text-white/70 hover:blur-none sm:text-2xl disabled:opacity-0"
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
                          ? "bg-accent text-accent-ink shadow-[0_0_16px_rgba(var(--accent-rgb),0.45)]"
                          : "text-white/75 hover:text-white"
                      )}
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
