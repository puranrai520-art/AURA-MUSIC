"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ListPlus, Plus, X } from "lucide-react";
import { cn } from "@/lib/format";
import { usePlayerStore } from "@/store/usePlayerStore";

const ACCENT_SWATCHES = [
  "#10F5A8",
  "#22D3EE",
  "#A855F7",
  "#F43F5E",
  "#F59E0B",
  "#38BDF8",
];

interface PlaylistModalsProps {
  onToast?: (msg: string) => void;
}

export function PlaylistModals({ onToast }: PlaylistModalsProps) {
  const createOpen = usePlayerStore((s) => s.createPlaylistModalOpen);
  const pickerTrackId = usePlayerStore((s) => s.playlistPickerTrackId);
  const playlists = usePlayerStore((s) => s.playlists);
  const catalog = usePlayerStore((s) => s.catalog);

  const setCreateOpen = usePlayerStore((s) => s.setCreatePlaylistModalOpen);
  const setPickerTrackId = usePlayerStore((s) => s.setPlaylistPickerTrackId);
  const createPlaylist = usePlayerStore((s) => s.createPlaylist);
  const addTrackToPlaylist = usePlayerStore((s) => s.addTrackToPlaylist);
  const removeTrackFromPlaylist = usePlayerStore((s) => s.removeTrackFromPlaylist);
  const setActivePlaylistId = usePlayerStore((s) => s.setActivePlaylistId);
  const setActiveView = usePlayerStore((s) => s.setActiveView);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [accent, setAccent] = useState(ACCENT_SWATCHES[0]);
  const [quickName, setQuickName] = useState("");

  const pickerTrack = pickerTrackId
    ? catalog.find((t) => t.id === pickerTrackId) || null
    : null;

  const editablePlaylists = playlists.filter(
    (pl) => pl.kind === "playlist" && pl.id !== "pl-liked"
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = createPlaylist(name, description, accent);
    setName("");
    setDescription("");
    setCreateOpen(false);
    setActiveView("home");
    setActivePlaylistId(created.id);
    onToast?.(`Created playlist "${created.name}".`);
  };

  return (
    <>
      {/* Create Playlist Modal */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setCreateOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: "spring", damping: 24, stiffness: 320 }}
              onSubmit={handleCreateSubmit}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="accent-gradient flex h-9 w-9 items-center justify-center rounded-xl text-[#07090E]">
                    <ListPlus className="h-4 w-4 stroke-[2.5]" />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-[#F8FAFC]">
                      Create Playlist
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Build your own AURA vibe collection
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  aria-label="Close modal"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#94A3B8] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Playlist Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. 2AM Neon Drive"
                    className="w-full rounded-xl border border-white/10 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#10F5A8]/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Vibe Description (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={90}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Late-night synth, lo-fi & deep bass"
                    className="w-full rounded-xl border border-white/10 bg-[#07090E]/80 px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#10F5A8]/60 focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-2 block text-xs font-semibold text-slate-300">
                    Neon Cover Accent
                  </span>
                  <div className="flex items-center gap-2.5">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setAccent(hex)}
                        aria-label={`Select accent ${hex}`}
                        className={cn(
                          "h-7 w-7 rounded-full border-2 transition-transform",
                          accent === hex
                            ? "scale-110 border-white"
                            : "border-transparent opacity-70 hover:opacity-100"
                        )}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="accent-gradient rounded-full px-5 py-2 text-xs font-bold text-[#07090E] shadow-[0_0_24px_rgba(16,245,168,0.35)]"
                >
                  Create Playlist
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add To Playlist Picker Modal */}
      <AnimatePresence>
        {pickerTrack && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
            onClick={() => setPickerTrackId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: "spring", damping: 24, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel w-full max-w-sm rounded-3xl p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-extrabold text-[#F8FAFC]">
                    Add to Playlist
                  </h3>
                  <p className="truncate text-xs text-[#94A3B8]">
                    {pickerTrack.title} · {pickerTrack.artist}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerTrackId(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#94A3B8] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Inline Create */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickName.trim()) return;
                  const created = createPlaylist(quickName);
                  addTrackToPlaylist(created.id, pickerTrack.id);
                  setQuickName("");
                  onToast?.(`Added to "${created.name}".`);
                }}
                className="mb-3 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder="New playlist name..."
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#07090E]/80 px-3 py-2 text-xs text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#10F5A8]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  className="accent-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#07090E]"
                  aria-label="Create and add"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                </button>
              </form>

              <div className="thin-scrollbar max-h-60 space-y-1.5 overflow-y-auto">
                {editablePlaylists.map((pl) => {
                  const hasTrack = pl.trackIds.includes(pickerTrack.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        if (hasTrack) {
                          removeTrackFromPlaylist(pl.id, pickerTrack.id);
                          onToast?.(`Removed from "${pl.name}".`);
                        } else {
                          addTrackToPlaylist(pl.id, pickerTrack.id);
                          onToast?.(`Added to "${pl.name}".`);
                        }
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border p-2 text-left transition-colors",
                        hasTrack
                          ? "border-[#10F5A8]/40 bg-[#10F5A8]/10"
                          : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.07]"
                      )}
                    >
                      <img
                        src={pl.cover}
                        alt={pl.name}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover border border-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#F8FAFC]">{pl.name}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {pl.trackIds.length} songs
                        </p>
                      </div>
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full border",
                          hasTrack
                            ? "border-[#10F5A8] bg-[#10F5A8] text-[#07090E]"
                            : "border-white/20 text-transparent"
                        )}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
