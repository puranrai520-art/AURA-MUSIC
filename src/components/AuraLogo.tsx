"use client";

import { cn } from "@/lib/format";

interface AuraLogoProps {
  size?: number;
  pulse?: boolean;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Redesigned AURA emblem: Dark Obsidian Sonic-Eclipse monogram
 * with Crimson Neon (#FDA4AF -> #FF2E54 -> #FB7185) resonance arc.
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
          <span className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-[#FF2E54]/45 via-[#FB7185]/35 to-[#F43F5E]/40 blur-md animate-pulse" />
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
            <linearGradient id="auraCrimsonArc" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="48%" stopColor="#FF2E54" />
              <stop offset="100%" stopColor="#FB7185" />
            </linearGradient>
            <radialGradient id="auraCrimsonCore" cx="50%" cy="34%" r="62%">
              <stop offset="0%" stopColor="#FF2E54" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#190811" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#06070B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="2" y="2" width="60" height="60" rx="18" fill="#07080D" />
          <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#auraCrimsonCore)" />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="17.25"
            stroke="url(#auraCrimsonArc)"
            strokeOpacity="0.82"
            strokeWidth="1.6"
          />
          {/* Outer vinyl eclipse ring */}
          <circle
            cx="32"
            cy="32"
            r="19.5"
            stroke="url(#auraCrimsonArc)"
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
            stroke="url(#auraCrimsonArc)"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Resonance apex node */}
          <circle cx="32" cy="12.5" r="2.4" fill="#FF2E54" />
        </svg>
      </div>

      {showWordmark && (
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-display text-base font-extrabold tracking-[0.18em] text-white">
            AU<span className="text-[#FF2E54]">RA</span>
          </span>
        </div>
      )}
    </div>
  );
}
