"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, Share2, X } from "lucide-react";
import { cn } from "@/lib/format";
import { findActiveLineIndex } from "@/lib/lyrics";
import { toHinglish } from "@/lib/transliterate";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

interface ShareCardModalProps {
  onToast?: (msg: string) => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(null), 2500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export function ShareCardModal({ onToast }: ShareCardModalProps) {
  const open = usePlayerStore((s) => s.shareModalOpen);
  const setOpen = usePlayerStore((s) => s.setShareModalOpen);
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const palette = usePlayerStore((s) => s.palette);
  const lyricsMap = usePlayerStore((s) => s.lyricsMap);
  const hinglishLyrics = usePlayerStore((s) => s.hinglishLyrics);

  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [rendering, setRendering] = useState(false);

  if (!currentTrack) return null;

  const lyrics = lyricsMap[currentTrack.id];
  const lines = lyrics?.lines || [];
  const activeIdx = Math.max(0, findActiveLineIndex(lines, currentTime));

  const effectiveSelected =
    selectedIndices.length > 0
      ? selectedIndices.filter((i) => i >= 0 && i < lines.length)
      : lines.length > 0
        ? [activeIdx, activeIdx + 1].filter((i) => i >= 0 && i < lines.length)
        : [];

  const quoteLines = effectiveSelected.map((i) => {
    const raw = lines[i]?.text || "";
    return hinglishLyrics ? toHinglish(raw) : raw;
  });

  const toggleLine = (idx: number) => {
    setSelectedIndices((prev) => {
      const base = prev.length > 0 ? prev : effectiveSelected;
      if (base.includes(idx)) {
        const next = base.filter((i) => i !== idx);
        return next.length > 0 ? next : [idx];
      }
      if (base.length >= 3) {
        return [...base.slice(1), idx].sort((a, b) => a - b);
      }
      return [...base, idx].sort((a, b) => a - b);
    });
  };

  const renderStoryBlob = async (): Promise<Blob | null> => {
    const w = 1080;
    const h = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Obsidian base + adaptive neon wash
    ctx.fillStyle = "#06080E";
    ctx.fillRect(0, 0, w, h);

    const g1 = ctx.createRadialGradient(w * 0.3, h * 0.24, 40, w * 0.3, h * 0.24, 920);
    g1.addColorStop(0, `rgba(${palette.primaryRgb}, 0.45)`);
    g1.addColorStop(1, "rgba(6, 8, 14, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.78, h * 0.76, 40, w * 0.78, h * 0.76, 820);
    g2.addColorStop(0, `rgba(${palette.secondaryRgb}, 0.28)`);
    g2.addColorStop(1, "rgba(6, 8, 14, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    // Main Card Container
    const cardX = 96;
    const cardY = 260;
    const cardW = w - 192;
    const cardH = 1360;
    ctx.fillStyle = "rgba(18, 20, 29, 0.92)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 48);
    ctx.fill();
    ctx.stroke();

    // Artwork
    const artSize = 220;
    const artX = cardX + 64;
    const artY = cardY + 68;
    const img = await loadImageSafe(currentTrack.artwork);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(artX, artY, artSize, artSize, 26);
    ctx.clip();
    if (img) {
      ctx.drawImage(img, artX, artY, artSize, artSize);
    } else {
      ctx.fillStyle = palette.primary;
      ctx.fillRect(artX, artY, artSize, artSize);
    }
    ctx.restore();

    // Title & Artist
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 44px system-ui, sans-serif";
    const titleLines = wrapCanvasText(ctx, currentTrack.title, cardW - 380).slice(0, 2);
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, artX + artSize + 36, artY + 78 + idx * 54);
    });

    ctx.fillStyle = "#B3B3B3";
    ctx.font = "600 32px system-ui, sans-serif";
    ctx.fillText(currentTrack.artist.slice(0, 32), artX + artSize + 36, artY + 190);

    // Selected Lyrics Quotes
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 54px system-ui, sans-serif";
    let lyY = artY + artSize + 130;
    const quoteText =
      quoteLines.length > 0 ? quoteLines : [currentTrack.title, currentTrack.artist];
    for (const q of quoteText) {
      const wrapped = wrapCanvasText(ctx, q, cardW - 128);
      for (const wl of wrapped) {
        if (lyY > cardY + cardH - 180) break;
        ctx.fillText(wl, cardX + 64, lyY);
        lyY += 74;
      }
      lyY += 26;
    }

    // Footer AURA Watermark
    const accentHex =
      typeof document !== "undefined"
        ? getComputedStyle(document.documentElement).getPropertyValue("--accent-primary").trim() ||
          "#38BDF8"
        : "#38BDF8";
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(cardX + 82, cardY + cardH - 80, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 34px system-ui, sans-serif";
    ctx.fillText("AURA", cardX + 114, cardY + cardH - 68);

    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 24px system-ui, sans-serif";
    ctx.fillText("Obsidian Sound · Neon Lyrics", cardX + 236, cardY + cardH - 70);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  };

  const handleDownload = async () => {
    setRendering(true);
    try {
      const blob = await renderStoryBlob();
      if (!blob) {
        onToast?.("Could not generate story card.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${currentTrack.title.replace(/[^a-z0-9]+/gi, "_")}_AURA_Story.png`;
      a.click();
      URL.revokeObjectURL(url);
      onToast?.("Story card PNG downloaded.");
    } finally {
      setRendering(false);
    }
  };

  const handleNativeShare = async () => {
    setRendering(true);
    try {
      const blob = await renderStoryBlob();
      if (blob && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], "aura-story.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `${currentTrack.title} · AURA`,
            text: quoteLines.join(" / "),
            files: [file],
          });
          return;
        }
      }
      await handleDownload();
    } catch {
      // User cancelled native share sheet
    } finally {
      setRendering(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14161E] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-white">
                  Share Lyrics Card
                </h3>
                <p className="text-xs text-[#B3B3B3]">
                  Tap up to 3 lines for Instagram / WhatsApp Story
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close share modal"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Story Card Preview */}
            <div
              className="relative overflow-hidden rounded-2xl border border-white/15 p-5"
              style={{
                background: `linear-gradient(145deg, rgba(${palette.primaryRgb}, 0.35), #10121A 65%)`,
              }}
            >
              <div className="flex items-center gap-3">
                <img
                  src={currentTrack.artwork}
                  alt={currentTrack.title}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover shadow-lg"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-white">
                    {currentTrack.title}
                  </p>
                  <p className="truncate text-xs text-white/75">{currentTrack.artist}</p>
                </div>
              </div>

              <div className="my-4 space-y-1.5">
                {(quoteLines.length > 0 ? quoteLines : [currentTrack.title]).map((line, i) => (
                  <p
                    key={i}
                    className="font-display text-lg font-extrabold leading-snug text-white"
                  >
                    {line}
                  </p>
                ))}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold text-accent">
                <span className="h-2 w-2 rounded-full bg-accent" />
                <span>AURA</span>
              </div>
            </div>

            {/* Selectable Lyric Lines */}
            {lines.length > 0 && (
              <div className="thin-scrollbar mt-3 max-h-36 space-y-1 overflow-y-auto pr-1">
                {lines.map((line, idx) => {
                  const selected = effectiveSelected.includes(idx);
                  const display = hinglishLyrics ? toHinglish(line.text) : line.text;
                  return (
                    <button
                      key={line.id}
                      type="button"
                      onClick={() => toggleLine(idx)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                        selected
                          ? "bg-accent/15 font-bold text-accent"
                          : "text-[#B3B3B3] hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <span className="truncate">{display}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                disabled={rendering}
                onClick={handleDownload}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#232323] py-2.5 text-xs font-bold text-white hover:bg-[#2E2E2E] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Save Story PNG
              </button>
              <button
                type="button"
                disabled={rendering}
                onClick={handleNativeShare}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-xs font-bold text-accent-ink hover:bg-accent-sec disabled:opacity-50"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Card
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
