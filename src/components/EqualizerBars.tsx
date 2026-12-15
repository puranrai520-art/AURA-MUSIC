"use client";

export function EqualizerBars({
  playing = true,
  color = "var(--accent-primary)",
}: {
  playing?: boolean;
  color?: string;
}) {
  return (
    <span
      className="inline-flex h-3.5 items-end gap-[2px]"
      aria-hidden="true"
    >
      <span
        className={`w-[2.5px] rounded-full ${playing ? "eq-bar-1" : "h-1.5"}`}
        style={{ height: playing ? "100%" : "40%", backgroundColor: color }}
      />
      <span
        className={`w-[2.5px] rounded-full ${playing ? "eq-bar-2" : "h-2.5"}`}
        style={{ height: playing ? "100%" : "70%", backgroundColor: color }}
      />
      <span
        className={`w-[2.5px] rounded-full ${playing ? "eq-bar-3" : "h-1"}`}
        style={{ height: playing ? "100%" : "35%", backgroundColor: color }}
      />
    </span>
  );
}

