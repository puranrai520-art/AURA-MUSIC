"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/format";

export type AuraLoaderVariant = "orbital" | "waveform" | "prism";

interface AuraLoaderProps {
  variant?: AuraLoaderVariant;
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Gen-Z Obsidian + Crimson Neon loader set:
 * 1) orbital  - Spinning vinyl disc + glowing neon orbit ring
 * 2) waveform - Spring-animated crimson-rose frequency bars
 * 3) prism    - Rotating neon eclipse halo around AURA pulse core
 */
export function AuraLoader({
  variant = "orbital",
  label,
  compact = false,
  className,
}: AuraLoaderProps) {
  if (variant === "orbital") {
    const size = compact ? "h-5 w-5" : "h-12 w-12";
    return (
      <div className={cn("inline-flex items-center gap-2.5", className)}>
        <div className={cn("relative flex items-center justify-center", size)}>
          {!compact && (
            <motion.span
              animate={{ scale: [0.92, 1.18, 0.92], opacity: [0.35, 0.75, 0.35] }}
              transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
              className="absolute -inset-1 rounded-full bg-[#FF2E54]/20 blur-md"
            />
          )}
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.15, ease: "linear" }}
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(255,46,84,0) 0%, #FF2E54 60%, #FDA4AF 88%, rgba(255,46,84,0) 100%)",
              padding: compact ? "2px" : "2.5px",
              WebkitMask:
                "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
            }}
          />
          {/* Obsidian Vinyl Disc & Grooves */}
          <span
            className={cn(
              "relative flex items-center justify-center rounded-full bg-[#090B11] shadow-[0_0_14px_rgba(255,46,84,0.4)]",
              compact ? "h-3.5 w-3.5" : "h-9 w-9 border border-white/10"
            )}
          >
            {!compact && (
              <span className="absolute inset-1.5 rounded-full border border-white/[0.08]" />
            )}
            <span
              className={cn(
                "rounded-full bg-[#FF2E54] shadow-[0_0_10px_#FF2E54]",
                compact ? "h-1.5 w-1.5" : "h-2.5 w-2.5"
              )}
            />
          </span>
        </div>
        {label && (
          <span className="text-xs font-semibold tracking-wide text-[#FDA4AF]">{label}</span>
        )}
      </div>
    );
  }

  if (variant === "prism") {
    const box = compact ? "h-5 w-5" : "h-12 w-12";
    return (
      <div className={cn("inline-flex items-center gap-2.5", className)}>
        <div className={cn("relative flex items-center justify-center", box)}>
          <motion.span
            animate={{ rotate: 360, scale: [1, 1.08, 1] }}
            transition={{ repeat: Infinity, duration: 2.2, ease: "linear" }}
            className="absolute inset-0 rounded-xl border border-[#FF2E54]/60 shadow-[0_0_16px_rgba(255,46,84,0.35)]"
          />
          <motion.span
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}
            className="absolute inset-1 rounded-lg border border-[#FB7185]/45"
          />
          <motion.span
            animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.7, 1, 0.7] }}
            transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
            className={cn(
              "rounded-full bg-gradient-to-tr from-[#FF2E54] to-[#FDA4AF]",
              compact ? "h-1.5 w-1.5" : "h-2.5 w-2.5"
            )}
          />
        </div>
        {label && (
          <span className="text-xs font-semibold tracking-wide text-[#FDA4AF]">{label}</span>
        )}
      </div>
    );
  }

  // Default: "waveform" (Liquid Crimson EQ)
  const bars = compact ? [0.45, 0.9, 0.6, 0.95] : [0.4, 0.85, 0.55, 1, 0.7, 0.9, 0.5];
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "flex items-center justify-center",
          compact ? "h-4 gap-[2.5px]" : "h-8 gap-1"
        )}
        aria-label={label || "Loading"}
      >
        {bars.map((peak, i) => (
          <motion.span
            key={i}
            animate={{
              scaleY: [0.28, peak, 0.35],
              opacity: [0.65, 1, 0.7],
            }}
            transition={{
              repeat: Infinity,
              duration: 0.78,
              delay: i * 0.09,
              ease: "easeInOut",
            }}
            className={cn(
              "origin-center rounded-full bg-gradient-to-t from-[#FF2E54] via-[#FB7185] to-[#FDA4AF] shadow-[0_0_8px_rgba(255,46,84,0.45)]",
              compact ? "h-4 w-[2.5px]" : "h-7 w-1"
            )}
          />
        ))}
      </div>
      {label && (
        <span className="text-xs font-semibold tracking-wide text-[#FDA4AF]">{label}</span>
      )}
    </div>
  );
}
