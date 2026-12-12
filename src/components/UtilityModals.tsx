"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cloud, CloudDownload, CloudUpload, Moon, X } from "lucide-react";
import { cn } from "@/lib/format";
import { usePlayerStore } from "@/store/usePlayerStore";

interface UtilityModalsProps {
  onToast?: (msg: string) => void;
}

const SLEEP_OPTIONS = [
  { minutes: 15, label: "15 minutes" },
  { minutes: 30, label: "30 minutes" },
  { minutes: 45, label: "45 minutes" },
  { minutes: 60, label: "1 hour" },
];

export function UtilityModals({ onToast }: UtilityModalsProps) {
  const sleepOpen = usePlayerStore((s) => s.sleepModalOpen);
  const setSleepOpen = usePlayerStore((s) => s.setSleepModalOpen);
  const sleepEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  const syncOpen = usePlayerStore((s) => s.syncModalOpen);
  const setSyncOpen = usePlayerStore((s) => s.setSyncModalOpen);
  const syncHandle = usePlayerStore((s) => s.syncHandle);
  const setSyncHandle = usePlayerStore((s) => s.setSyncHandle);
  const applyCloudSnapshot = usePlayerStore((s) => s.applyCloudSnapshot);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [handleInput, setHandleInput] = useState(syncHandle || "");
  const [pinInput, setPinInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!sleepOpen || !sleepEndsAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [sleepOpen, sleepEndsAt]);

  const remainingMin = sleepEndsAt
    ? Math.max(0, Math.ceil((sleepEndsAt - nowMs) / 60_000))
    : 0;

  const handleCloudAction = async (action: "save" | "load") => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const store = usePlayerStore.getState();
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          handle: handleInput,
          pin: pinInput,
          data:
            action === "save"
              ? {
                  likedIds: store.likedIds,
                  followedArtistIds: store.followedArtistIds,
                  playlists: store.playlists,
                  history: store.history,
                }
              : undefined,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        handle?: string;
        data?: {
          likedIds: string[];
          followedArtistIds: string[];
          playlists: typeof store.playlists;
          history: typeof store.history;
        };
      };
      if (!res.ok || !json.ok) {
        setStatusMsg(json.error || "Cloud sync failed.");
        return;
      }

      setSyncHandle(json.handle || handleInput);
      if (action === "load" && json.data) {
        applyCloudSnapshot(json.data);
        onToast?.(`Restored library & history for @${json.handle}.`);
      } else {
        onToast?.(`Synced library & history to cloud (@${json.handle}).`);
      }
      setSyncOpen(false);
    } catch {
      setStatusMsg("Network error while syncing.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* Sleep Timer Modal */}
      <AnimatePresence>
        {sleepOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setSleepOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-2xl border border-white/10 bg-[#14161E] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-[#38BDF8]" />
                  <h3 className="font-display text-base font-extrabold text-white">
                    Sleep Timer
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSleepOpen(false)}
                  aria-label="Close sleep timer"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {sleepEndsAt && (
                <p className="mb-3 rounded-lg bg-[#38BDF8]/10 px-3 py-2 text-xs font-semibold text-[#38BDF8]">
                  Playback will pause in ~{remainingMin} min
                </p>
              )}

              <div className="space-y-1.5">
                {SLEEP_OPTIONS.map((opt) => (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => {
                      setSleepTimer(opt.minutes, `${opt.minutes}m`);
                      setSleepOpen(false);
                      onToast?.(`Sleep timer set for ${opt.label}.`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-left text-xs font-bold text-white transition-colors hover:bg-white/[0.09]"
                  >
                    <span>{opt.label}</span>
                    <span className="text-[#38BDF8]">Set</span>
                  </button>
                ))}

                {sleepEndsAt && (
                  <button
                    type="button"
                    onClick={() => {
                      setSleepTimer(null);
                      setSleepOpen(false);
                      onToast?.("Sleep timer turned off.");
                    }}
                    className="mt-2 w-full rounded-xl bg-rose-500/15 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
                  >
                    Turn Off Timer
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cloud Account / Sync Modal (Upstash Redis backed) */}
      <AnimatePresence>
        {syncOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setSyncOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#14161E] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-[#38BDF8]" />
                  <div>
                    <h3 className="font-display text-base font-extrabold text-white">
                      AURA Cloud Sync
                    </h3>
                    <p className="text-[11px] text-[#B3B3B3]">
                      Sync playlists, likes & history across all devices
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSyncOpen(false)}
                  aria-label="Close cloud sync"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Your Handle (min 3 chars)
                  </label>
                  <input
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder="e.g. puran"
                    className="w-full rounded-xl border border-white/10 bg-[#0A0C12] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8]/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Secret PIN (4–24 chars)
                  </label>
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="••••"
                    className="w-full rounded-xl border border-white/10 bg-[#0A0C12] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#38BDF8]/60 focus:outline-none"
                  />
                </div>

                {statusMsg && (
                  <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                    {statusMsg}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCloudAction("save")}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#38BDF8] py-2.5 text-xs font-bold text-black hover:bg-[#60A5FA] disabled:opacity-50"
                    )}
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Save Backup
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCloudAction("load")}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#232323] py-2.5 text-xs font-bold text-white hover:bg-[#2E2E2E] disabled:opacity-50"
                  >
                    <CloudDownload className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
