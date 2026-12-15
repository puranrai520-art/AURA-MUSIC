"use client";

import { cn } from "@/lib/format";

interface AuraLogoProps {
  size?: number;
  pulse?: boolean;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Redesigned AURA emblem: Midnight Obsidian Sonic-Eclipse monogram
 * with adaptive Gen-Z Neon resonance arc (Midnight Aurora Cyan / Ultraviolet / Emerald).
 */
export function AuraLogo({
  size = 34,
  pulse = false,
  showWordmark = false,
  className,
}: AuraLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className="relative flex shrink-0 items-center justify-center"
        style={{ width: size, height: size }}
      >
        {pulse && (
          <span
            className="absolute -inset-1 rounded-2xl blur-md animate-pulse"
            style={{
              background:
                "linear-gradient(135deg, rgba(var(--accent-rgb), 0.45), rgba(var(--accent-sec-rgb), 0.4))",
            }}
          />
        )}
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative"
        >
          <defs>
            <linearGradient id="auraNeonArc" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" style={{ stopColor: "var(--accent-soft)" }} />
              <stop offset="48%" style={{ stopColor: "var(--accent-primary)" }} />
              <stop offset="100%" style={{ stopColor: "var(--accent-secondary)" }} />
            </linearGradient>
            <radialGradient id="auraNeonCore" cx="50%" cy="34%" r="62%">
              <stop offset="0%" style={{ stopColor: "var(--accent-primary)", stopOpacity: 0.42 }} />
              <stop offset="65%" stopColor="#0B1328" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#030612" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="2" y="2" width="60" height="60" rx="18" fill="#040814" />
          <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#auraNeonCore)" />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="17.25"
            stroke="url(#auraNeonArc)"
            strokeOpacity="0.82"
            strokeWidth="1.6"
          />
          {/* Outer vinyl eclipse ring */}
          <circle
            cx="32"
            cy="32"
            r="19.5"
            stroke="url(#auraNeonArc)"
            strokeOpacity="0.28"
            strokeWidth="1.8"
            strokeDasharray="6 4"
          />
          <circle
            cx="32"
            cy="32"
            r="14.5"
            stroke="#FFFFFF"
            strokeOpacity="0.12"
            strokeWidth="1.2"
          />
          {/* Razor-sharp A monogram */}
          <path
            d="M20.5 45L30.6 18.5C31.2 17 32.8 17 33.4 18.5L43.5 45"
            stroke="#FFFFFF"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Sonic pulse bridge */}
          <path
            d="M22.5 36.2C26.2 36.2 28.4 31.4 32 31.4C35.6 31.4 37.8 36.2 41.5 36.2"
            stroke="url(#auraNeonArc)"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Resonance apex node */}
          <circle cx="32" cy="12.5" r="2.4" style={{ fill: "var(--accent-primary)" }} />
        </svg>
      </div>

      {showWordmark && (
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-display text-base font-extrabold tracking-[0.18em] text-white">
            AU<span style={{ color: "var(--accent-primary)" }}>RA</span>
          </span>
        </div>
      )}
    </div>
  );
}
