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
  variant = "prism",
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
              className="absolute -inset-1 rounded-full bg-accent/20 blur-md"
            />
          )}
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.15, ease: "linear" }}
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(var(--accent-rgb),0) 0%, var(--accent-primary) 60%, var(--accent-soft) 88%, rgba(var(--accent-rgb),0) 100%)",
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
              "relative flex items-center justify-center rounded-full bg-[#090B11] shadow-[0_0_14px_rgba(var(--accent-rgb),0.4)]",
              compact ? "h-3.5 w-3.5" : "h-9 w-9 border border-white/10"
            )}
          >
            {!compact && (
              <span className="absolute inset-1.5 rounded-full border border-white/[0.08]" />
            )}
            <span
              className={cn(
                "rounded-full bg-accent shadow-[0_0_10px_var(--accent-primary)]",
                compact ? "h-1.5 w-1.5" : "h-2.5 w-2.5"
              )}
            />
          </span>
        </div>
        {label && (
          <span className="text-xs font-semibold tracking-wide text-accent-soft">{label}</span>
        )}
      </div>
    );
  }

  if (variant === "prism") {
    const box = compact ? "h-5 w-5" : "h-14 w-14";
    return (
      <div className={cn("inline-flex items-center gap-2.5", className)}>
        <div className={cn("relative flex items-center justify-center", box)}>
          {!compact && (
            <motion.span
              animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.35, 0.75, 0.35] }}
              transition={{ repeat: Infinity, duration: 1.7, ease: "easeInOut" }}
              className="absolute -inset-1 rounded-full bg-accent/25 blur-md"
            />
          )}
          {/* Outer Crimson Neon Halo Ring */}
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2.0, ease: "linear" }}
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(var(--accent-rgb),0.12) 0%, var(--accent-primary) 45%, var(--accent-soft) 75%, rgba(var(--accent-rgb),0.12) 100%)",
              padding: compact ? "1.5px" : "2px",
              WebkitMask:
                "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
            }}
          />
          {/* Tilted Inner Cyber Orbit */}
          <motion.span
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
            className={cn(
              "absolute rounded-full border border-accent-sec/55",
              compact ? "inset-0.5" : "inset-1.5 rotate-12 scale-y-75"
            )}
          />
          {/* Geometric AURA Prism Core */}
          <motion.svg
            animate={{ scale: [0.92, 1.06, 0.92], opacity: [0.85, 1, 0.85] }}
            transition={{ repeat: Infinity, duration: 1.25, ease: "easeInOut" }}
            viewBox="0 0 24 24"
            fill="none"
            className={cn("relative", compact ? "h-2.5 w-2.5" : "h-6 w-6")}
          >
            <path
              d="M5 19L11.2 4.5C11.5 3.8 12.5 3.8 12.8 4.5L19 19"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M7.5 14.5L12 11.5L16.5 14.5"
              stroke="var(--accent-primary)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </motion.svg>
        </div>
        {label && (
          <span className="text-xs font-semibold tracking-wide text-accent-soft">{label}</span>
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
              "origin-center rounded-full bg-gradient-to-t from-accent via-accent-sec to-accent-soft shadow-[0_0_8px_rgba(var(--accent-rgb),0.45)]",
              compact ? "h-4 w-[2.5px]" : "h-7 w-1"
            )}
          />
        ))}
      </div>
      {label && (
        <span className="text-xs font-semibold tracking-wide text-accent-soft">{label}</span>
      )}
    </div>
  );
}
