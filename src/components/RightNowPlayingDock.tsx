"use client";

import { Check, Download, Heart, ListMusic, ListPlus, Play, Share2, Sparkles } from "lucide-react";
import { EqualizerBars } from "@/components/EqualizerBars";
import { toggleTrackOfflineDownload } from "@/lib/downloadAction";
import { cn, formatTime } from "@/lib/format";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

interface RightNowPlayingDockProps {
  onToast?: (msg: string) => void;
}

export function RightNowPlayingDock({ onToast }: RightNowPlayingDockProps) {
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const downloadedIds = usePlayerStore((s) => s.downloadedIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setNeonMode = usePlayerStore((s) => s.setNeonMode);
  const openAlbumView = usePlayerStore((s) => s.openAlbumView);
  const setShareModalOpen = usePlayerStore((s) => s.setShareModalOpen);
  const setPlaylistPickerTrackId = usePlayerStore((s) => s.setPlaylistPickerTrackId);
  const setNowPlayingOpen = usePlayerStore((s) => s.setNowPlayingOpen);
  const setNowPlayingTab = usePlayerStore((s) => s.setNowPlayingTab);

  if (!currentTrack) return null;

  const isLiked = likedIds.includes(currentTrack.id);
  const isDownloaded =
    downloadedIds.includes(currentTrack.id) || currentTrack.source === "local";

  const currentIdx = queue.findIndex((t) => t.id === currentTrack.id);
  const orderedQueue =
    currentIdx >= 0
      ? [...queue.slice(currentIdx + 1), ...queue.slice(0, currentIdx)]
      : queue;

  return (
    <aside className="hidden h-full w-[258px] shrink-0 flex-col gap-2 lg:flex xl:w-[290px]">
      {/* Compact Now Playing Card so Queue gets generous vertical space */}
      <div className="spotify-panel shrink-0 rounded-lg p-3.5">
        <div className="flex items-center justify-between pb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3]">
            Now Playing
          </span>
          <button
            type="button"
            onClick={() => setNeonMode(true)}
            className="inline-flex items-center gap-1 rounded-full bg-[#232323] px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-[#2F2F2F]"
          >
            <Sparkles className="h-3 w-3 text-[#FF2E54]" />
            Lyrics
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#181818] shadow-lg">
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-display truncate text-sm font-extrabold text-white">
              {currentTrack.title}
            </h3>
            <p className="mt-0.5 truncate text-xs text-[#B3B3B3]">{currentTrack.artist}</p>
            {currentTrack.album && (
              <button
                type="button"
                onClick={() =>
                  openAlbumView({
                    title: currentTrack.album,
                    artist: currentTrack.artist,
                    artwork: currentTrack.artwork,
                    collectionId: currentTrack.collectionId,
                    tracks: [currentTrack],
                  })
                }
                className="mt-1 block max-w-full truncate text-left text-[11px] font-semibold text-[#FF2E54] hover:underline"
              >
                {currentTrack.album}
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
          <p className="line-clamp-1 flex-1 pr-2 text-[11px] text-[#94A3B8]">
            {currentTrack.artistBio || currentTrack.genre || "Synced with LRCLIB"}
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              aria-label="Share Lyrics Card"
              title="Share Story Card"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:text-[#FF2E54]"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPlaylistPickerTrackId(currentTrack.id)}
              aria-label="Add to playlist"
              title="Add to playlist"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:text-[#FF2E54]"
            >
              <ListPlus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleLike(currentTrack.id)}
              aria-label="Toggle favorite"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                isLiked ? "text-[#FF2E54]" : "text-[#B3B3B3] hover:text-white"
              )}
            >
              <Heart className={cn("h-3.5 w-3.5", isLiked && "fill-current")} />
            </button>
            {currentTrack.canDownload && currentTrack.source !== "youtube" && (
              <button
                type="button"
                onClick={async () => {
                  const res = await toggleTrackOfflineDownload(currentTrack);
                  onToast?.(res.message);
                }}
                aria-label="Toggle offline download"
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                  isDownloaded ? "text-[#FF2E54]" : "text-[#B3B3B3] hover:text-white"
                )}
              >
                {isDownloaded ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Scrollable Next in Queue Card */}
      <div className="spotify-panel flex min-h-0 flex-1 flex-col rounded-lg p-3.5">
        <div className="flex items-center justify-between pb-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <ListMusic className="h-4 w-4 text-[#FF2E54]" />
            <span>Next in queue</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setNowPlayingTab("up-next");
              setNowPlayingOpen(true);
            }}
            className="text-[11px] font-semibold text-[#FF2E54] hover:underline tabular-nums"
          >
            {queue.length} {queue.length === 1 ? "song" : "songs"}
          </button>
        </div>

        <div className="thin-scrollbar flex-1 space-y-1 overflow-y-auto pr-0.5">
          {/* Active Track Row at Top of Queue */}
          <div className="mb-1.5 flex items-center gap-2.5 rounded-md bg-white/[0.08] p-1.5">
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="h-9 w-9 shrink-0 rounded object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-[#FF2E54]">
                {currentTrack.title}
              </p>
              <p className="truncate text-[11px] text-[#B3B3B3]">{currentTrack.artist}</p>
            </div>
            <EqualizerBars playing={isPlaying} color="#FF2E54" />
          </div>

          {orderedQueue.map((tr, idx) => (
            <button
              key={`${tr.id}-${idx}`}
              type="button"
              onClick={() => void playTrack(tr, queue)}
              className="group flex w-full items-center gap-2.5 rounded-md p-1.5 text-left transition-colors hover:bg-white/[0.07]"
            >
              <span className="w-4 shrink-0 text-center text-[11px] font-medium text-[#B3B3B3] tabular-nums group-hover:hidden">
                {idx + 1}
              </span>
              <Play className="hidden h-3.5 w-3.5 w-4 shrink-0 fill-[#FF2E54] text-[#FF2E54] group-hover:block" />
              <img
                src={tr.artwork}
                alt={tr.title}
                className="h-9 w-9 shrink-0 rounded object-cover"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{tr.title}</p>
                <p className="truncate text-[11px] text-[#B3B3B3]">{tr.artist}</p>
              </div>
              <span className="text-[11px] text-[#B3B3B3] tabular-nums">
                {formatTime(tr.duration)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
