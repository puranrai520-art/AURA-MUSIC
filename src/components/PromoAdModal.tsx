"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Pause, Play, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { AuraLogo } from "@/components/AuraLogo";
import { usePlayerStore } from "@/store/usePlayerStore";

const AD_DURATION_SEC = 15;
const SKIP_AFTER_SEC = 5;

export function PromoAdModal() {
  const open = usePlayerStore((s) => s.promoAdModalOpen);
  const setOpen = usePlayerStore((s) => s.setPromoAdModalOpen);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const oscTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  // Stop synthesized commercial jingle cleanly
  const stopJingle = () => {
    if (oscTimerRef.current) {
      window.clearInterval(oscTimerRef.current);
      oscTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopJingle();
      return;
    }

    const startTimer = window.setTimeout(() => {
      setElapsed(0);
      setPlaying(true);
    }, 0);

    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (!playing) return prev;
        if (prev + 0.1 >= AD_DURATION_SEC) {
          return AD_DURATION_SEC;
        }
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);

    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(timer);
      stopJingle();
    };
  }, [open, playing]);

  // Animated Spotify-style dark neon kinetic video stage
  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const render = (now: number) => {
      const w = (canvas.width = canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      const h = (canvas.height = canvas.clientHeight * Math.min(2, window.devicePixelRatio || 1));
      const t = now / 1000;

      ctx.fillStyle = "#04050A";
      ctx.fillRect(0, 0, w, h);

      // Moving neon crimson + cyan spotlights
      const gx = w * (0.5 + 0.25 * Math.sin(t * 1.4));
      const gy = h * (0.45 + 0.18 * Math.cos(t * 1.1));
      const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, w * 0.65);
      grad.addColorStop(0, "rgba(255, 46, 84, 0.45)");
      grad.addColorStop(0.45, "rgba(56, 189, 248, 0.18)");
      grad.addColorStop(1, "rgba(4, 5, 10, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Kinetic waveform bars like a Spotify audio/video spot
      const barCount = 28;
      const barW = Math.max(4, (w * 0.7) / (barCount * 1.6));
      const startX = (w - barCount * barW * 1.6) / 2;
      for (let i = 0; i < barCount; i++) {
        const amp = playing
          ? 0.2 + 0.75 * Math.abs(Math.sin(t * 4.2 + i * 0.45) * Math.cos(t * 2.1 + i * 0.2))
          : 0.15;
        const barH = Math.max(8, h * 0.34 * amp);
        const x = startX + i * barW * 1.6;
        const y = h * 0.66 - barH / 2;
        ctx.fillStyle = i % 3 === 0 ? "#FB7185" : i % 5 === 0 ? "#22D3EE" : "#FF2E54";
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, barW / 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [open, playing]);

  const startAdAudioDemo = () => {
    if (muted || audioCtxRef.current) return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 440.0];
      let step = 0;
      const triggerNote = () => {
        if (!audioCtxRef.current || muted || !playing) return;
        const osc = audioCtxRef.current.createOscillator();
        const gain = audioCtxRef.current.createGain();
        osc.type = "triangle";
        osc.frequency.value = notes[step % notes.length];
        gain.gain.setValueAtTime(0.06, audioCtxRef.current.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtxRef.current.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(audioCtxRef.current.destination);
        osc.start();
        osc.stop(audioCtxRef.current.currentTime + 0.36);
        step++;
      };
      triggerNote();
      oscTimerRef.current = window.setInterval(triggerNote, 360);
    } catch {
      // ignore audio lock
    }
  };

  const canSkip = elapsed >= SKIP_AFTER_SEC;
  const pct = Math.min(100, (elapsed / AD_DURATION_SEC) * 100);
  const sceneText =
    elapsed < 5
      ? "Feel Every Beat. Zero Static."
      : elapsed < 10
        ? "Synced Neon Lyrics on Every Song."
        : "Stream Hindi 90s, Punjabi & Global Free.";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-lg"
          onClick={() => {
            if (canSkip) {
              stopJingle();
              setOpen(false);
            }
          }}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.94, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-[#0A0C12] shadow-[0_0_60px_rgba(255,46,84,0.28)]"
          >
            {/* Video Commercial Stage */}
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

              <div className="relative z-10 flex h-full flex-col justify-between p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FDA4AF] backdrop-blur-md">
                    <Sparkles className="h-3 w-3 text-[#FF2E54]" />
                    Sponsored Ad · {Math.max(0, Math.ceil(AD_DURATION_SEC - elapsed))}s
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMuted((m) => !m);
                        if (muted) startAdAudioDemo();
                        else stopJingle();
                      }}
                      aria-label={muted ? "Unmute ad" : "Mute ad"}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                    >
                      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    {canSkip ? (
                      <button
                        type="button"
                        onClick={() => {
                          stopJingle();
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-black hover:bg-slate-200"
                      >
                        Skip Ad
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white/80">
                        Skip in {Math.ceil(SKIP_AFTER_SEC - elapsed)}s
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-center">
                  <div className="mb-2 flex justify-center">
                    <AuraLogo size={42} pulse={playing} showWordmark />
                  </div>
                  <motion.h3
                    key={sceneText}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-display text-xl font-extrabold text-white drop-shadow sm:text-2xl"
                  >
                    {sceneText}
                  </motion.h3>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying((p) => {
                        const next = !p;
                        if (next) startAdAudioDemo();
                        else stopJingle();
                        return next;
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#FF2E54] px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playing ? "Pause Ad" : "Play Ad Beat"}
                  </button>

                  <button
                    type="button"
                    onClick={startAdAudioDemo}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/25"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Tap to Hear Ad Synth
                  </button>
                </div>
              </div>

              {/* Ad Progress Bar */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                <div
                  className="h-full bg-gradient-to-r from-[#FF2E54] via-[#FB7185] to-[#22D3EE] transition-all duration-100"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between px-5 py-3.5 text-xs text-[#94A3B8]">
              <span>Spotify-style Sponsored Video/Audio Break Demo</span>
              <button
                type="button"
                onClick={() => {
                  stopJingle();
                  setOpen(false);
                }}
                className="font-bold text-[#FF2E54] hover:underline"
              >
                Close Preview
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
