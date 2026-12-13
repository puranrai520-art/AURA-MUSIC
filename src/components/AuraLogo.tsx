"use client";

import { cn } from "@/lib/format";

interface AuraLogoProps {
  size?: number;
  pulse?: boolean;
  showWordmark?: boolean;
  className?: string;
}

/**
 * Original AURA emblem: luminous obsidian sonic-eclipse monogram
 * with Crimson Neon (#FF2E54 -> #FB7185 -> #FDA4AF) aurora horizon.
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
          <span className="absolute -inset-0.5 rounded-xl bg-gradient-to-tr from-[#FF2E54]/45 via-[#FB7185]/35 to-[#F43F5E]/40 blur-md animate-pulse" />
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
            <linearGradient id="auraBluePrism" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="50%" stopColor="#FF2E54" />
              <stop offset="100%" stopColor="#FB7185" />
            </linearGradient>
            <radialGradient id="auraBlueCoreGlow" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#FF2E54" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#090B12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="2" y="2" width="60" height="60" rx="18" fill="#090B12" />
          <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#auraBlueCoreGlow)" />
          <rect
            x="2.75"
            y="2.75"
            width="58.5"
            height="58.5"
            rx="17.25"
            stroke="url(#auraBluePrism)"
            strokeOpacity="0.75"
            strokeWidth="1.5"
          />
          <circle
            cx="32"
            cy="32"
            r="17"
            stroke="url(#auraBluePrism)"
            strokeOpacity="0.32"
            strokeWidth="2.2"
          />
          <path
            d="M21 44L30.5 19.5C31.1 18 32.9 18 33.5 19.5L43 44"
            stroke="#FFFFFF"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 35.5C27.5 35.5 29 31.5 32 31.5C35 31.5 36.5 35.5 40 35.5"
            stroke="url(#auraBluePrism)"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="14" r="2.3" fill="#FF2E54" />
        </svg>
      </div>

      {showWordmark && (
        <div className="leading-none">
          <span className="font-display text-base font-extrabold tracking-[0.16em] text-white">
            AURA
          </span>
        </div>
      )}
    </div>
  );
}
