import { notifyNativePaused, requestNativePlay } from "@/lib/nativeAudioBridge";
import { AudioMetrics, Track } from "@/types/music";

type TimeCallback = (time: number, duration: number) => void;
type VoidCallback = () => void;

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

class AudioEngine {
  private audio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;
  private connectedAudioEl: HTMLAudioElement | null = null;
  private corsBlocked = false;

  private ytPlayer: YTPlayerInstance | null = null;
  private activeSource: Track["source"] | null = null;
  private activeTrackMeta: { title: string; artist: string } = {
    title: "AURA Music",
    artist: "Streaming",
  };
  private currentBpm = 108;
  private beatPulse = 0;
  private prevBass = 0;

  private onTimeUpdate?: TimeCallback;
  private onEnded?: VoidCallback;
  private onPlayStateChange?: (playing: boolean) => void;
  private ytPoller: number | null = null;
  private lastPositionSyncAt = 0;

  public initAudioElement(
    onTimeUpdate: TimeCallback,
    onEnded: VoidCallback,
    onPlayStateChange: (playing: boolean) => void
  ) {
    this.onTimeUpdate = onTimeUpdate;
    this.onEnded = onEnded;
    this.onPlayStateChange = onPlayStateChange;

    if (typeof window === "undefined" || this.audio) return;

    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "auto";
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");

    document.addEventListener("visibilitychange", () => {
      if (this.ctx && this.ctx.state === "suspended" && this.audio && !this.audio.paused) {
        void this.ctx.resume().catch(() => {});
      }
    });

    audio.addEventListener("timeupdate", () => {
      if (this.activeSource !== "youtube") {
        this.onTimeUpdate?.(audio.currentTime || 0, Number.isFinite(audio.duration) ? audio.duration : 0);
      }
    });

    audio.addEventListener("loadedmetadata", () => {
      if (this.activeSource !== "youtube") {
        this.onTimeUpdate?.(audio.currentTime || 0, Number.isFinite(audio.duration) ? audio.duration : 0);
      }
    });

    audio.addEventListener("ended", () => {
      if (this.activeSource !== "youtube") {
        this.onEnded?.();
      }
    });

    audio.addEventListener("play", () => {
      if (this.activeSource !== "youtube") {
        this.onPlayStateChange?.(true);
      }
    });

    audio.addEventListener("pause", () => {
      if (this.activeSource !== "youtube") {
        this.onPlayStateChange?.(false);
      }
    });

    this.audio = audio;
  }

  public unlockPlaybackGesture() {
    if (typeof window === "undefined") return;
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
  }

  private ensureWebAudioConnected() {
    if (!this.audio || typeof window === "undefined") return;
    // Keep HTML5 <audio> direct on mobile browsers/WebViews so OS AudioContext suspension never mutes background playback
    if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }

    if (this.connectedAudioEl !== this.audio && this.analyser) {
      try {
        this.sourceNode = this.ctx.createMediaElementSource(this.audio);
        this.sourceNode.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);
        this.connectedAudioEl = this.audio;
        this.corsBlocked = false;
      } catch {
        this.corsBlocked = true;
      }
    }
  }

  public setYouTubePlayer(player: YTPlayerInstance | null) {
    this.ytPlayer = player;
    if (this.ytPoller) {
      window.clearInterval(this.ytPoller);
      this.ytPoller = null;
    }
    if (player && typeof window !== "undefined") {
      this.ytPoller = window.setInterval(() => {
        if (this.activeSource === "youtube" && this.ytPlayer) {
          try {
            const t = this.ytPlayer.getCurrentTime() || 0;
            const d = this.ytPlayer.getDuration() || 0;
            this.onTimeUpdate?.(t, d);
          } catch {
            // ignore unready iframe
          }
        }
      }, 80);
    }
  }

  public async loadAndPlay(track: Track, streamUrl: string, autoplay = true) {
    this.activeSource = track.source;
    this.activeTrackMeta = { title: track.title, artist: track.artist };
    this.currentBpm = track.bpm || 108;

    if (autoplay) {
      void requestNativePlay(track.title, track.artist);
    }

    if (track.source === "youtube") {
      if (this.audio) {
        this.audio.pause();
      }
      this.updateMediaSession(track);
      return;
    }

    if (!this.audio) return;

    // Reset crossOrigin cleanly for local blob vs remote HTTP
    if (streamUrl.startsWith("blob:") || streamUrl.startsWith("data:")) {
      this.audio.removeAttribute("crossorigin");
      this.corsBlocked = false;
    } else {
      this.audio.crossOrigin = "anonymous";
    }

    if (this.audio.src !== streamUrl) {
      this.audio.src = streamUrl;
      this.audio.load();
    }

    this.updateMediaSession(track);

    if (autoplay) {
      this.ensureWebAudioConnected();
      try {
        await this.audio.play();
      } catch {
        // Browser autoplay guard or CORS audio node error -> fallback cleanly
        this.onPlayStateChange?.(false);
      }
    }
  }

  public async play() {
    void requestNativePlay(this.activeTrackMeta.title, this.activeTrackMeta.artist);
    if (this.activeSource === "youtube") {
      this.ytPlayer?.playVideo();
      this.onPlayStateChange?.(true);
      this.setMediaSessionPlaybackState("playing");
      return;
    }
    if (!this.audio) return;
    this.ensureWebAudioConnected();
    try {
      await this.audio.play();
      this.setMediaSessionPlaybackState("playing");
    } catch {
      this.onPlayStateChange?.(false);
    }
  }

  public pause() {
    void notifyNativePaused(this.activeTrackMeta.title, this.activeTrackMeta.artist);
    if (this.activeSource === "youtube") {
      this.ytPlayer?.pauseVideo();
      this.onPlayStateChange?.(false);
      this.setMediaSessionPlaybackState("paused");
      return;
    }
    if (!this.audio) return;
    this.audio.pause();
    this.setMediaSessionPlaybackState("paused");
  }

  public seek(seconds: number) {
    const target = Math.max(0, seconds);
    if (this.activeSource === "youtube") {
      this.ytPlayer?.seekTo(target, true);
      return;
    }
    if (!this.audio) return;
    this.audio.currentTime = target;
  }

  public setVolume(volume: number, muted: boolean) {
    const v = muted ? 0 : Math.max(0, Math.min(1, volume));
    if (this.audio) {
      this.audio.volume = v;
      this.audio.muted = muted;
    }
    if (this.ytPlayer) {
      try {
        this.ytPlayer.setVolume(Math.round(v * 100));
        if (muted) this.ytPlayer.mute();
        else this.ytPlayer.unMute();
      } catch {
        // ignore
      }
    }
  }

  public getCurrentTime(): number {
    if (this.activeSource === "youtube" && this.ytPlayer) {
      try {
        return this.ytPlayer.getCurrentTime() || 0;
      } catch {
        return 0;
      }
    }
    return this.audio?.currentTime || 0;
  }

  /**
   * Computes real-time frequency energy and beat pulse.
   * Falls back to smooth BPM-locked procedural envelope if the external stream
   * lacks CORS headers or YouTube IFrame is active.
   */
  public getMetrics(isPlaying: boolean, currentTime: number): AudioMetrics {
    const bands = new Array(16).fill(0);

    if (!isPlaying) {
      this.beatPulse *= 0.85;
      return { bass: 0.04, mid: 0.04, treble: 0.03, energy: 0.04, beatPulse: this.beatPulse, bands };
    }

    let hasLiveFft = false;
    if (this.analyser && this.freqBuffer && !this.corsBlocked && this.activeSource !== "youtube") {
      this.analyser.getByteFrequencyData(this.freqBuffer);
      let sum = 0;
      for (let i = 0; i < this.freqBuffer.length; i++) sum += this.freqBuffer[i];
      hasLiveFft = sum > 16;
    }

    if (hasLiveFft && this.freqBuffer) {
      const len = this.freqBuffer.length;
      const bassEnd = Math.max(4, Math.floor(len * 0.14));
      const midEnd = Math.floor(len * 0.52);

      let bassSum = 0;
      for (let i = 0; i < bassEnd; i++) bassSum += this.freqBuffer[i];
      let midSum = 0;
      for (let i = bassEnd; i < midEnd; i++) midSum += this.freqBuffer[i];
      let trebleSum = 0;
      for (let i = midEnd; i < len; i++) trebleSum += this.freqBuffer[i];

      const bass = Math.min(1, bassSum / (bassEnd * 255));
      const mid = Math.min(1, midSum / ((midEnd - bassEnd) * 255));
      const treble = Math.min(1, trebleSum / ((len - midEnd) * 255));
      const energy = Math.min(1, bass * 0.5 + mid * 0.32 + treble * 0.18);

      if (bass - this.prevBass > 0.08 && bass > 0.35) {
        this.beatPulse = Math.min(1, bass * 1.25);
      } else {
        this.beatPulse *= 0.88;
      }
      this.prevBass = bass;

      const step = Math.max(1, Math.floor(len / 16));
      for (let b = 0; b < 16; b++) {
        let bSum = 0;
        for (let k = 0; k < step; k++) {
          bSum += this.freqBuffer[Math.min(len - 1, b * step + k)];
        }
        bands[b] = Math.min(1, bSum / (step * 255));
      }

      return { bass, mid, treble, energy, beatPulse: this.beatPulse, bands };
    }

    // Smooth BPM-locked beat-onset fallback (e.g. YouTube IFrame or non-CORS remote stream)
    const beatSec = 60 / this.currentBpm;
    const phase = (currentTime % beatSec) / beatSec;
    const kickEnv = Math.exp(-phase * 5.5);
    const wave = 0.5 + 0.5 * Math.sin(currentTime * 3.1);
    const bass = 0.25 + kickEnv * 0.65;
    const mid = 0.22 + wave * 0.38 + kickEnv * 0.2;
    const treble = 0.18 + (0.5 + 0.5 * Math.cos(currentTime * 6.4)) * 0.35;
    const energy = Math.min(1, bass * 0.45 + mid * 0.35 + treble * 0.2);
    this.beatPulse = Math.max(this.beatPulse * 0.88, kickEnv);

    for (let b = 0; b < 16; b++) {
      const f = 0.2 + 0.65 * Math.abs(Math.sin(currentTime * (2.5 + b * 0.35) + b));
      bands[b] = Math.min(1, f * (0.55 + kickEnv * 0.45));
    }

    return { bass, mid, treble, energy, beatPulse: this.beatPulse, bands };
  }

  public updateMediaSession(track: Track) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album || "AURA",
        artwork: track.artwork
          ? [
              { src: track.artwork, sizes: "192x192", type: "image/png" },
              { src: track.artwork, sizes: "512x512", type: "image/png" },
            ]
          : [],
      });
    } catch {
      // Some browsers restrict non-http data URIs in MediaMetadata artwork
    }
  }

  public setMediaSessionPlaybackState(state: "playing" | "paused" | "none") {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // ignore
    }
  }

  public updateMediaSessionPosition(position: number, duration: number) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const now = Date.now();
    if (now - this.lastPositionSyncAt < 950) return;
    this.lastPositionSyncAt = now;
    try {
      if (
        typeof navigator.mediaSession.setPositionState === "function" &&
        Number.isFinite(duration) &&
        duration > 0
      ) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: 1,
          position: Math.max(0, Math.min(duration, position)),
        });
      }
    } catch {
      // ignore unsupported setPositionState payloads
    }
  }

  public registerMediaSessionHandlers(handlers: {
    onPlay: () => void;
    onPause: () => void;
    onPrev: () => void;
    onNext: () => void;
    onSeekTo: (time: number) => void;
  }) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const safeSet = (action: MediaSessionAction, fn: MediaSessionActionHandler) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // unsupported action in browser
      }
    };

    safeSet("play", handlers.onPlay);
    safeSet("pause", handlers.onPause);
    safeSet("previoustrack", handlers.onPrev);
    safeSet("nexttrack", handlers.onNext);
    safeSet("seekto", (details) => {
      if (typeof details.seekTime === "number") {
        handlers.onSeekTo(details.seekTime);
      }
    });
    safeSet("seekbackward", (details) => {
      const offset = details.seekOffset || 10;
      handlers.onSeekTo(Math.max(0, this.getCurrentTime() - offset));
    });
    safeSet("seekforward", (details) => {
      const offset = details.seekOffset || 10;
      handlers.onSeekTo(this.getCurrentTime() + offset);
    });
  }
}

export const audioEngine = new AudioEngine();

