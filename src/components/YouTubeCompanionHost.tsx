"use client";

import { useEffect, useRef } from "react";
import { audioEngine, YTPlayerInstance } from "@/lib/audioEngine";
import { isNativeAndroid } from "@/lib/nativeAudioBridge";
import { selectCurrentTrack, usePlayerStore } from "@/store/usePlayerStore";

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height?: string;
          width?: string;
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (ev: { target: YTPlayerInstance }) => void;
            onStateChange?: (ev: { data: number }) => void;
            onError?: (ev: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function YouTubeCompanionHost() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const bgRetryCountRef = useRef(0);
  const currentTrack = usePlayerStore(selectCurrentTrack);
  const isYouTube = currentTrack?.source === "youtube" && Boolean(currentTrack.youtubeId);
  const videoId = currentTrack?.youtubeId;

  useEffect(() => {
    const handleVisibility = () => {
      if (!isYouTube || !playerRef.current) return;
      const state = usePlayerStore.getState();
      if (!state.isPlaying) return;

      if (!document.hidden || isNativeAndroid()) {
        try {
          playerRef.current.playVideo();
        } catch {
          // ignore
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [isYouTube]);

  useEffect(() => {
    if (!isYouTube || !videoId) return;
    bgRetryCountRef.current = 0;

    const mountPlayer = () => {
      if (!containerRef.current || !window.YT?.Player) return;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }

      const mountEl = document.createElement("div");
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(mountEl);

      const shouldAutoplay = usePlayerStore.getState().isPlaying;
      playerRef.current = new window.YT.Player(mountEl, {
        height: "100%",
        width: "100%",
        videoId,
        playerVars: {
          autoplay: shouldAutoplay ? 1 : 0,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (ev) => {
            audioEngine.setYouTubePlayer(ev.target);
            const state = usePlayerStore.getState();
            audioEngine.setVolume(state.volume, state.muted);
            if (state.isPlaying) {
              ev.target.playVideo();
            } else {
              ev.target.pauseVideo();
            }
          },
          onStateChange: (ev) => {
            // 0 = ended, 1 = playing, 2 = paused
            if (ev.data === 0) {
              bgRetryCountRef.current = 0;
              void usePlayerStore.getState().nextTrack(true);
            } else if (ev.data === 1) {
              bgRetryCountRef.current = 0;
              if (!usePlayerStore.getState().isPlaying) {
                playerRef.current?.pauseVideo();
                return;
              }
              usePlayerStore.setState({ isPlaying: true });
            } else if (ev.data === 2) {
              const st = usePlayerStore.getState();
              // In Android APK (or background visibility switch while user still wants playback), resist accidental background pauses
              if (
                st.isPlaying &&
                st.backgroundPlayback &&
                document.hidden &&
                isNativeAndroid() &&
                bgRetryCountRef.current < 3
              ) {
                bgRetryCountRef.current += 1;
                window.setTimeout(() => {
                  if (usePlayerStore.getState().isPlaying) {
                    try {
                      playerRef.current?.playVideo();
                    } catch {
                      // ignore
                    }
                  }
                }, 80);
                return;
              }
              usePlayerStore.setState({ isPlaying: false });
            }
          },
          onError: (ev) => {
            const curr = usePlayerStore.getState().currentTrackId;
            if (curr) {
              void usePlayerStore.getState().recoverFromPlaybackError(curr, ev.data);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      window.onYouTubeIframeAPIReady = mountPlayer;
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
    }

    return () => {
      audioEngine.setYouTubePlayer(null);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [isYouTube, videoId]);

  if (!isYouTube) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed -bottom-[220px] right-0 z-0 h-[200px] w-[200px] opacity-[0.001]"
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
