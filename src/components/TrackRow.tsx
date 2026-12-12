"use client";

import { Check, Download, Heart, ListPlus, Loader2, Pause, Play } from "lucide-react";
import { EqualizerBars } from "@/components/EqualizerBars";
import { toggleTrackOfflineDownload } from "@/lib/downloadAction";
import { cn, formatTime } from "@/lib/format";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";
import { Track } from "@/types/music";

interface TrackRowProps {
  track: Track;
  queueContext?: Track[];
  index?: number;
  showBadges?: boolean;
  onToast?: (msg: string) => void;
}

export function TrackRow({
  track,
  queueContext,
  index,
  onToast,
}: TrackRowProps) {
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const downloadedIds = usePlayerStore((s) => s.downloadedIds);
  const downloadingIds = usePlayerStore((s) => s.downloadingIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setPlaylistPickerTrackId = usePlayerStore((s) => s.setPlaylistPickerTrackId);

  const isActive = currentTrack?.id === track.id;
  const isLiked = likedIds.includes(track.id);
  const isDownloaded = downloadedIds.includes(track.id) || track.source === "local";
  const isDownloading = downloadingIds.includes(track.id);

  const handleRowPlay = () => {
    if (isActive) {
      void togglePlay();
    } else {
      void playTrack(track, queueContext);
    }
  };

  const handleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await toggleTrackOfflineDownload(track);
    onToast?.(res.message);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleRowPlay}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleRowPlay();
        }
      }}
      className={cn(
        "group flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer",
        isActive ? "bg-white/10" : "hover:bg-white/[0.07]"
      )}
    >
      {typeof index === "number" && (
        <span className="hidden w-5 shrink-0 text-center text-sm font-medium text-[#B3B3B3] tabular-nums sm:inline-flex sm:justify-center">
          {isActive ? (
            <EqualizerBars playing={isPlaying} color="#38BDF8" />
          ) : (
            <span className="group-hover:hidden">{index + 1}</span>
          )}
          {!isActive && (
            <Play className="hidden h-3.5 w-3.5 fill-white text-white group-hover:block" />
          )}
        </span>
      )}

      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded bg-[#282828]">
        <img
          src={track.artwork}
          alt={track.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center bg-black/50 transition-opacity sm:hidden",
            isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          )}
        >
          {isActive && isPlaying ? (
            <Pause className="h-4 w-4 fill-white text-white" />
          ) : (
            <Play className="h-4 w-4 fill-white text-white translate-x-[1px]" />
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-semibold leading-tight",
            isActive ? "text-[#38BDF8]" : "text-white"
          )}
        >
          {track.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-[#B3B3B3]">{track.artist}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPlaylistPickerTrackId(track.id);
          }}
          aria-label="Add to playlist"
          title="Add to playlist"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#B3B3B3] opacity-80 transition-colors hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ListPlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleLike(track.id);
          }}
          aria-label={isLiked ? "Unlike track" : "Like track"}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
            isLiked
              ? "text-[#38BDF8]"
              : "text-[#B3B3B3] opacity-80 hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
          )}
        >
          <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
        </button>

        {track.canDownload && track.source !== "youtube" && (
          <button
            type="button"
            onClick={handleDownloadClick}
            aria-label={isDownloaded ? "Remove offline download" : "Download for offline"}
            title={isDownloaded ? "Downloaded offline" : "Download for offline"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
              isDownloaded
                ? "text-[#38BDF8]"
                : "text-[#B3B3B3] opacity-80 hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
            )}
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
            ) : isDownloaded ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
          </button>
        )}

        <span className="w-10 text-right text-xs font-medium text-[#B3B3B3] tabular-nums">
          {formatTime(track.duration)}
        </span>
      </div>
    </div>
  );
}
