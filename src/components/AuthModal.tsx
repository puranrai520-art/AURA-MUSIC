"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cloud, LogIn, LogOut, UserCheck, UserPlus, X } from "lucide-react";
import { AuraLoader } from "@/components/AuraLoader";
import { AuraLogo } from "@/components/AuraLogo";
import { cn } from "@/lib/format";
import { usePlayerStore } from "@/store/usePlayerStore";
import { HistoryEntry, Playlist, Track } from "@/types/music";

interface AuthModalProps {
  onToast?: (msg: string) => void;
}

export function AuthModal({ onToast }: AuthModalProps) {
  const open = usePlayerStore((s) => s.authModalOpen);
  const authUser = usePlayerStore((s) => s.authUser);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const followedArtistIds = usePlayerStore((s) => s.followedArtistIds);
  const playlists = usePlayerStore((s) => s.playlists);
  const history = usePlayerStore((s) => s.history);
  const savedTracksMap = usePlayerStore((s) => s.savedTracksMap);

  const setAuthModalOpen = usePlayerStore((s) => s.setAuthModalOpen);
  const setAuthUser = usePlayerStore((s) => s.setAuthUser);
  const logoutUser = usePlayerStore((s) => s.logoutUser);
  const applyCloudSnapshot = usePlayerStore((s) => s.applyCloudSnapshot);
  const addTracksToCatalog = usePlayerStore((s) => s.addTracksToCatalog);

  const [tab, setTab] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: tab,
          username: username.trim(),
          displayName: displayName.trim(),
          password,
          data: {
            likedIds,
            followedArtistIds,
            playlists,
            history,
            savedTracks: Object.values(savedTracksMap),
          },
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: { username: string; displayName: string };
        data?: {
          likedIds?: string[];
          followedArtistIds?: string[];
          playlists?: Playlist[];
          history?: HistoryEntry[];
          savedTracks?: Track[];
        };
      };
      if (!res.ok || !json.ok || !json.user) {
        setErrorMsg(json.error || "Authentication failed.");
        return;
      }

      if (json.data?.savedTracks?.length) {
        addTracksToCatalog(json.data.savedTracks, "append");
      }
      if (tab === "login" && json.data) {
        applyCloudSnapshot({
          likedIds: json.data.likedIds || [],
          followedArtistIds: json.data.followedArtistIds || [],
          playlists: json.data.playlists || [],
          history: json.data.history || [],
        });
      }

      setAuthUser(json.user);
      setPassword("");
      setAuthModalOpen(false);
      onToast?.(
        tab === "signup"
          ? `Welcome to AURA, ${json.user.displayName}!`
          : `Signed in as @${json.user.username}`
      );
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (!authUser) return;
    setBusy(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sync",
          username: authUser.username,
          data: {
            likedIds,
            followedArtistIds,
            playlists,
            history,
            savedTracks: Object.values(savedTracksMap),
          },
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Sync failed.");
        return;
      }
      onToast?.(`Synced @${authUser.username} library to cloud.`);
    } catch {
      setErrorMsg("Could not reach sync server.");
    } finally {
      setBusy(false);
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
          onClick={() => setAuthModalOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#11131A] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <AuraLogo size={30} showWordmark />
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close account modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {authUser ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5 rounded-xl border border-accent/30 bg-accent/10 p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-extrabold text-accent-ink shadow-lg">
                    {authUser.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-base font-bold text-white">
                      {authUser.displayName}
                      <UserCheck className="h-4 w-4 text-accent-sec" />
                    </p>
                    <p className="truncate text-xs text-accent-soft">@{authUser.username}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/[0.04] p-3 text-center">
                  <div>
                    <p className="text-base font-extrabold text-white tabular-nums">
                      {likedIds.length}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">Liked</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-white tabular-nums">
                      {playlists.filter((p) => p.isCustom).length}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">Playlists</p>
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-white tabular-nums">
                      {history.length}
                    </p>
                    <p className="text-[11px] text-[#94A3B8]">Played</p>
                  </div>
                </div>

                {errorMsg && <p className="text-xs font-medium text-rose-400">{errorMsg}</p>}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSyncNow}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-xs font-bold text-accent-ink transition-transform hover:scale-[1.02] disabled:opacity-50"
                  >
                    {busy ? (
                      <AuraLoader variant="orbital" compact />
                    ) : (
                      <>
                        <Cloud className="h-4 w-4" />
                        Sync Library Now
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logoutUser();
                      onToast?.("Logged out cleanly.");
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-full bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log out
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-black/40 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTab("login");
                      setErrorMsg("");
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors",
                      tab === "login"
                        ? "bg-accent text-accent-ink"
                        : "text-[#94A3B8] hover:text-white"
                    )}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("signup");
                      setErrorMsg("");
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors",
                      tab === "signup"
                        ? "bg-accent text-accent-ink"
                        : "text-[#94A3B8] hover:text-white"
                    )}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Sign Up
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  {tab === "signup" && (
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#94A3B8]">
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Puran Rai"
                        className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#94A3B8]">
                      Username
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. puran_vibes"
                      required
                      minLength={3}
                      maxLength={24}
                      className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#94A3B8]">
                      Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      required
                      minLength={6}
                      className="w-full rounded-xl border border-white/10 bg-[#07090E] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-accent focus:outline-none"
                    />
                  </div>

                  {errorMsg && (
                    <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-xs font-extrabold text-accent-ink shadow-[0_0_24px_rgba(var(--accent-rgb),0.4)] transition-transform hover:scale-[1.01] disabled:opacity-50"
                  >
                    {busy ? (
                      <AuraLoader variant="orbital" compact />
                    ) : tab === "signup" ? (
                      "Create Free AURA Account"
                    ) : (
                      "Log In to AURA"
                    )}
                  </button>
                </form>

                <p className="mt-3 text-center text-[11px] text-[#94A3B8]">
                  Saves your Liked Songs, custom playlists & history securely on Upstash Cloud.
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
