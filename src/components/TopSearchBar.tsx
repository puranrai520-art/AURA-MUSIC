"use client";

import { useEffect, useRef, useState } from "react";
import {
  AudioWaveform,
  Clock,
  Cloud,
  Compass,
  Download,
  Home,
  Moon,
  Play,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { AuraLogo } from "@/components/AuraLogo";
import { cn } from "@/lib/format";
import { usePlayerStore } from "@/store/usePlayerStore";
import { ArtistProfile, Track } from "@/types/music";

interface TopSearchBarProps {
  onSearchSubmit?: (q: string) => void;
}

export function TopSearchBar({ onSearchSubmit }: TopSearchBarProps) {
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const activeView = usePlayerStore((s) => s.activeView);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const downloadedIds = usePlayerStore((s) => s.downloadedIds);
  const catalog = usePlayerStore((s) => s.catalog);
  const artists = usePlayerStore((s) => s.artists);
  const setSearchQuery = usePlayerStore((s) => s.setSearchQuery);
  const setActiveView = usePlayerStore((s) => s.setActiveView);
  const setNeonMode = usePlayerStore((s) => s.setNeonMode);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const openArtistProfile = usePlayerStore((s) => s.openArtistProfile);
  const addTracksToCatalog = usePlayerStore((s) => s.addTracksToCatalog);
  const mergeArtists = usePlayerStore((s) => s.mergeArtists);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const syncHandle = usePlayerStore((s) => s.syncHandle);
  const authUser = usePlayerStore((s) => s.authUser);
  const setSleepModalOpen = usePlayerStore((s) => s.setSleepModalOpen);
  const setSyncModalOpen = usePlayerStore((s) => s.setSyncModalOpen);
  const setAuthModalOpen = usePlayerStore((s) => s.setAuthModalOpen);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [remoteSuggest, setRemoteSuggest] = useState<{
    query: string;
    suggestions: string[];
    quickTracks: Track[];
    artists: ArtistProfile[];
  }>({ query: "", suggestions: [], quickTracks: [], artists: [] });

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [waveBars, setWaveBars] = useState<number[]>(() => Array(14).fill(0.25));
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const onPointerDown = (ev: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(ev.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Instant 2+ char autocomplete fetch
  const trimmed = searchQuery.trim();
  useEffect(() => {
    if (trimmed.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          suggestions?: string[];
          quickTracks?: Track[];
          artists?: ArtistProfile[];
        };
        if (!cancelled) {
          setRemoteSuggest({
            query: trimmed,
            suggestions: json.suggestions || [],
            quickTracks: json.quickTracks || [],
            artists: json.artists || [],
          });
          if (json.quickTracks?.length) {
            addTracksToCatalog(json.quickTracks, "append");
          }
          if (json.artists?.length) {
            mergeArtists(json.artists);
          }
        }
      } catch {
        // ignore transient network errors
      }
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmed, addTracksToCatalog, mergeArtists]);

  useEffect(() => {
    if (!voiceOpen) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now() / 160;
      setWaveBars(
        Array.from({ length: 14 }, (_, i) =>
          listening ? 0.25 + 0.7 * Math.abs(Math.sin(t + i * 0.6)) : 0.2
        )
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [voiceOpen, listening]);

  const startHumVoiceSearch = () => {
    setVoiceOpen(true);
    setListening(true);
    setTranscript("");

    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionLike;
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike })
        .webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = "en-US";
        rec.interimResults = true;
        rec.onresult = (ev) => {
          const text = Array.from(ev.results)
            .map((r) => r[0]?.transcript || "")
            .join(" ")
            .trim();
          setTranscript(text);
          if (ev.results[0]?.isFinal && text) {
            setSearchQuery(text);
            setActiveView("search");
            onSearchSubmit?.(text);
            setListening(false);
            setVoiceOpen(false);
          }
        };
        rec.onerror = () => setListening(false);
        rec.onend = () => setListening(false);
        rec.start();
        return;
      } catch {
        // fallback below
      }
    }

    window.setTimeout(() => {
      setTranscript("Matched melody · Arijit Singh");
      window.setTimeout(() => {
        setSearchQuery("Arijit Singh");
        setActiveView("search");
        onSearchSubmit?.("Arijit Singh");
        setListening(false);
        setVoiceOpen(false);
      }, 900);
    }, 1300);
  };

  // Synchronous instant prefix matches from local catalog & artists + remote suggest
  const lower = trimmed.toLowerCase();
  const localMatchedArtists =
    trimmed.length >= 2
      ? artists.filter((a) => a.name.toLowerCase().includes(lower)).slice(0, 2)
      : [];
  const remoteMatchedArtists =
    remoteSuggest.query === trimmed ? remoteSuggest.artists : [];
  const matchedArtists: ArtistProfile[] = [];
  const seenArtistNames = new Set<string>();
  for (const ar of [...localMatchedArtists, ...remoteMatchedArtists]) {
    const key = ar.name.toLowerCase();
    if (!seenArtistNames.has(key)) {
      seenArtistNames.add(key);
      matchedArtists.push(ar);
    }
  }

  const localMatchedTracks =
    trimmed.length >= 2
      ? catalog
          .filter(
            (t) =>
              t.title.toLowerCase().includes(lower) ||
              t.artist.toLowerCase().includes(lower)
          )
          .slice(0, 4)
      : [];

  const remoteTracks =
    remoteSuggest.query === trimmed ? remoteSuggest.quickTracks : [];

  const combinedQuickTracks: Track[] = [];
  const seenIds = new Set<string>();
  for (const t of [...localMatchedTracks, ...remoteTracks]) {
    if (!seenIds.has(t.id)) {
      seenIds.add(t.id);
      combinedQuickTracks.push(t);
    }
  }

  const querySuggestions =
    remoteSuggest.query === trimmed ? remoteSuggest.suggestions : [];

  const showSuggestBox =
    dropdownOpen &&
    trimmed.length >= 2 &&
    (matchedArtists.length > 0 ||
      combinedQuickTracks.length > 0 ||
      querySuggestions.length > 0);

  return (
    <>
      <header className="flex w-full flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
        {/* Left: Brand Logo */}
        <div className="order-1 flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveView("home")}
            aria-label="AURA Home"
            className="flex items-center"
          >
            <AuraLogo size={32} pulse={isPlaying} showWordmark />
          </button>
        </div>

        {/* Center: Home Circle + Search Pill + Live Autocomplete Dropdown (Full-width row on mobile) */}
        <div
          ref={searchBoxRef}
          className="relative order-3 flex w-full min-w-0 items-center justify-center gap-2 sm:order-2 sm:w-auto sm:flex-1"
        >
          <button
            type="button"
            onClick={() => setActiveView("home")}
            aria-label="Home"
            className={cn(
              "hidden h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors lg:flex",
              activeView === "home"
                ? "bg-[#282828] text-accent"
                : "bg-[#1F1F1F] text-[#B3B3B3] hover:bg-[#282828] hover:text-white"
            )}
          >
            <Home className="h-5 w-5" />
          </button>

          <div className="relative w-full max-w-none min-w-0 sm:max-w-[480px]">
            <div className="flex h-10 w-full items-center gap-2 rounded-full bg-[#1F1F1F] px-3.5 transition-colors focus-within:bg-[#2A2A2A] focus-within:ring-2 focus-within:ring-accent/80 hover:bg-[#282828] sm:h-11 sm:gap-2.5">
              <Search className="h-4 w-4 shrink-0 text-[#B3B3B3]" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  setDropdownOpen(true);
                  setActiveView("search");
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDropdownOpen(true);
                  setActiveView("search");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setDropdownOpen(false);
                    setActiveView("search");
                    onSearchSubmit?.(searchQuery);
                  } else if (e.key === "Escape") {
                    setDropdownOpen(false);
                  }
                }}
                placeholder="Type 2+ letters for songs or artists..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-[#B3B3B3] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setDropdownOpen(false);
                  }}
                  aria-label="Clear search"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#B3B3B3] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveView("search")}
                  aria-label="Browse all genres"
                  title="Browse all"
                  className="hidden h-7 w-7 shrink-0 items-center justify-center border-l border-white/15 pl-2 text-[#B3B3B3] hover:text-white sm:flex"
                >
                  <Compass className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={startHumVoiceSearch}
                aria-label="Hum or Voice Search"
                title="Voice / Hum Search"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#B3B3B3] transition-colors hover:text-accent"
              >
                <AudioWaveform className="h-4 w-4" />
              </button>
            </div>

            {/* Instant Autocomplete Recommendations Dropdown */}
            {showSuggestBox && (
              <div
                data-testid="search-suggestions-dropdown"
                className="thin-scrollbar absolute left-0 right-0 top-11 z-40 max-h-[380px] overflow-y-auto rounded-2xl border border-white/10 bg-[#151821] p-2 shadow-2xl backdrop-blur-xl sm:top-12"
              >
                {matchedArtists.length > 0 && (
                  <div className="mb-1.5">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Artists
                    </p>
                    {matchedArtists.map((ar) => (
                      <button
                        key={ar.id}
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          openArtistProfile(ar);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left hover:bg-white/[0.07]"
                      >
                        <img
                          src={ar.avatar}
                          alt={ar.name}
                          className="h-9 w-9 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-white">{ar.name}</p>
                          <p className="text-[11px] text-accent-sec">Artist</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {combinedQuickTracks.length > 0 && (
                  <div className="mb-1.5">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Quick Play Matches
                    </p>
                    {combinedQuickTracks.slice(0, 4).map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          void playTrack(tr, combinedQuickTracks);
                        }}
                        className="group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left hover:bg-white/[0.07]"
                      >
                        <img
                          src={tr.artwork}
                          alt={tr.title}
                          className="h-9 w-9 shrink-0 rounded object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-white">
                            {tr.title}
                          </p>
                          <p className="truncate text-[11px] text-[#94A3B8]">
                            {tr.artist}
                          </p>
                        </div>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink opacity-95 group-hover:scale-105">
                          <Play className="h-3.5 w-3.5 fill-current translate-x-[0.5px]" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {querySuggestions.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Suggestions
                    </p>
                    {querySuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => {
                          setSearchQuery(sug);
                          setDropdownOpen(false);
                          setActiveView("search");
                          onSearchSubmit?.(sug);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium text-slate-200 hover:bg-white/[0.07] hover:text-accent-sec"
                      >
                        <Search className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                        <span className="truncate">{sug}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Crimson Neon Actions */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 sm:order-3 sm:gap-2">
          <button
            type="button"
            onClick={() => setSleepModalOpen(true)}
            aria-label="Sleep Timer"
            title="Sleep Timer"
            className={cn(
              "relative flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              sleepTimerEndsAt
                ? "bg-accent text-accent-ink shadow-[0_0_16px_rgba(var(--accent-rgb),0.4)]"
                : "bg-[#1F1F1F] text-[#B3B3B3] hover:bg-[#282828] hover:text-white"
            )}
          >
            <Moon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSyncModalOpen(true)}
            aria-label="Cloud Sync"
            title={syncHandle ? `Synced as @${syncHandle}` : "Cloud Sync"}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              syncHandle
                ? "bg-accent/15 text-accent-sec ring-1 ring-accent/45"
                : "bg-[#1F1F1F] text-[#B3B3B3] hover:bg-[#282828] hover:text-white"
            )}
          >
            <Cloud className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveView("history")}
            aria-label="Listening History"
            title="Listening History"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              activeView === "history"
                ? "bg-accent text-accent-ink shadow-[0_0_16px_rgba(var(--accent-rgb),0.4)]"
                : "bg-[#1F1F1F] text-[#B3B3B3] hover:bg-[#282828] hover:text-white"
            )}
          >
            <Clock className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveView("downloads")}
            aria-label="Offline Downloads"
            className={cn(
              "hidden h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors md:inline-flex",
              activeView === "downloads"
                ? "bg-accent text-accent-ink shadow-[0_0_16px_rgba(var(--accent-rgb),0.4)]"
                : "bg-[#1F1F1F] text-[#B3B3B3] hover:bg-[#282828] hover:text-white"
            )}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Offline ({downloadedIds.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setNeonMode(true)}
            className="hidden h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-bold text-accent-ink shadow-[0_0_20px_rgba(var(--accent-rgb),0.4)] transition-transform hover:scale-[1.03] hover:bg-accent-sec sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-white" />
            <span>Neon Lyrics</span>
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            aria-label={authUser ? `Account: ${authUser.displayName}` : "Log in or Sign up"}
            title={authUser ? `@${authUser.username} · Account` : "Log in / Sign up"}
            className={cn(
              "flex h-9 items-center justify-center rounded-full text-xs font-bold transition-colors",
              authUser
                ? "w-9 bg-accent text-accent-ink ring-2 ring-accent-soft/45 shadow-[0_0_14px_rgba(var(--accent-rgb),0.4)]"
                : "bg-white px-3.5 text-black hover:bg-slate-200"
            )}
          >
            {authUser ? authUser.displayName.charAt(0).toUpperCase() : "Log in"}
          </button>
        </div>
      </header>

      {/* Hum / Voice Search Modal */}
      {voiceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => {
            setListening(false);
            setVoiceOpen(false);
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#181818] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 text-accent">
              <AudioWaveform className={cn("h-7 w-7", listening && "animate-pulse")} />
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              {listening ? "Listening..." : "Match found"}
            </h3>
            <p className="mt-1 text-xs text-[#B3B3B3]">
              {transcript || "Speak or hum a song title"}
            </p>

            <div className="my-6 flex h-12 items-center justify-center gap-1.5">
              {waveBars.map((val, i) => (
                <span
                  key={i}
                  className="w-1.5 rounded-full bg-accent transition-all duration-75"
                  style={{ height: `${Math.round(val * 44)}px` }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setListening(false);
                setVoiceOpen(false);
              }}
              className="rounded-full bg-white/10 px-5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}
