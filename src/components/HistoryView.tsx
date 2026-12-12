"use client";

import { Clock, Play, Trash2 } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { usePlayerStore } from "@/store/usePlayerStore";

function formatPlayedAgo(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

interface HistoryViewProps {
  onToast?: (msg: string) => void;
}

export function HistoryView({ onToast }: HistoryViewProps) {
  const history = usePlayerStore((s) => s.history);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const clearHistory = usePlayerStore((s) => s.clearHistory);

  const tracks = history.map((h) => h.track);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl bg-gradient-to-b from-white/[0.08] to-transparent p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#38BDF8]">
            <Clock className="h-3.5 w-3.5" />
            <span className="tabular-nums">{history.length} Recently Played</span>
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
            Listening History
          </h1>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Every track you played, saved locally in chronological order
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={() => tracks[0] && void playTrack(tracks[0], tracks)}
            className="inline-flex items-center gap-2 rounded-full bg-[#38BDF8] px-5 py-2.5 text-xs font-bold text-black transition-transform hover:scale-[1.03] disabled:opacity-40"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Play Recent
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearHistory();
                onToast?.("Cleared listening history.");
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#232323] px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500/20 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          )}
        </div>
      </div>

      {history.length > 0 ? (
        <div className="space-y-1">
          {history.map((entry, idx) => (
            <div key={`${entry.track.id}-${entry.playedAt}`} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <TrackRow
                  track={entry.track}
                  index={idx}
                  queueContext={tracks}
                  onToast={onToast}
                />
              </div>
              <span className="hidden w-16 shrink-0 text-right text-[11px] font-medium text-[#B3B3B3] tabular-nums sm:block">
                {formatPlayedAgo(entry.playedAt)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg bg-[#181818] p-8 text-center">
          <Clock className="mx-auto mb-2 h-7 w-7 text-[#B3B3B3]" />
          <p className="text-sm font-bold text-white">No listening history yet</p>
          <p className="mt-1 text-xs text-[#B3B3B3]">
            Play any song and your history will automatically appear here.
          </p>
        </div>
      )}
    </div>
  );
}
