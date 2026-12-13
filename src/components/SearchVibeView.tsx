"use client";

import { useEffect, useState } from "react";
import { Loader2, PlayCircle, Search } from "lucide-react";
import { TrackRow } from "@/components/TrackRow";
import { TRENDING_SEARCHES } from "@/lib/catalogSeed";
import { cn } from "@/lib/format";
import {
  createYouTubeCompanionTrack,
  extractYouTubeVideoId,
  searchAllProviders,
} from "@/lib/providers";
import { usePlayerStore } from "@/store/usePlayerStore";
import { Track } from "@/types/music";

const BROWSE_GENRES = [
  {
    id: "gen-punjabi",
    title: "Punjabi Hits",
    query: "Diljit Dosanjh",
    bg: "#D97706",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/94/80/be/9480bec1-6ca2-5bae-a7da-d0e7c45633ce/859779847831_cover.jpg/600x600bb.jpg",
  },
  {
    id: "gen-bollywood",
    title: "Bollywood Hits",
    query: "Arijit Singh",
    bg: "#14833B",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9f/13/ca/9f13ca3b-e533-03e0-f19a-f0aaa774581d/196589311191.jpg/600x600bb.jpg",
  },
  {
    id: "gen-hindi-lofi",
    title: "Hindi Lo-Fi",
    query: "Arijit Singh lofi",
    bg: "#7D4B32",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/47/47/ac/4747ac85-1658-64ae-bc82-220a4d6213d5/859747478890_cover.jpg/600x600bb.jpg",
  },
  {
    id: "gen-synthwave",
    title: "Synthwave",
    query: "The Weeknd",
    bg: "#1E3264",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/92/bb/b592bb72-52e3-e756-9b26-9f56d08f47ab/16UMGIM67864.rgb.jpg/600x600bb.jpg",
  },
  {
    id: "gen-hiphop",
    title: "Hip-Hop & Rap",
    query: "King",
    bg: "#BA2636",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/f1/3b/99/f13b99e6-84f7-a5d8-1be7-e82ebcc6354f/3616408758275.jpg/600x600bb.jpg",
  },
  {
    id: "gen-punjabi-hiphop",
    title: "Punjabi Trap",
    query: "Shubh",
    bg: "#8D67AB",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dc/46/a9/dc46a9c9-794e-2d7a-1afb-97eb4ae0fff6/197188915704.jpg/600x600bb.jpg",
  },
  {
    id: "gen-sufi",
    title: "Sufi & Soul",
    query: "A.R. Rahman",
    bg: "#0D73EC",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/56/ac/41/56ac41f7-99f3-3eae-3b07-443167292c4e/8902894697408_cover.jpg/600x600bb.jpg",
  },
  {
    id: "gen-punjabi-pop",
    title: "Making Memories",
    query: "Karan Aujla",
    bg: "#503750",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/18/d2/f5/18d2f5df-7587-d690-8b55-10951cd45b8d/5054197755538_cover.jpg/600x600bb.jpg",
  },
];

interface SearchVibeViewProps {
  onToast?: (msg: string) => void;
}

export function SearchVibeView({ onToast }: SearchVibeViewProps) {
  const catalog = usePlayerStore((s) => s.catalog);
  const searchQuery = usePlayerStore((s) => s.searchQuery);
  const setSearchQuery = usePlayerStore((s) => s.setSearchQuery);
  const addTracksToCatalog = usePlayerStore((s) => s.addTracksToCatalog);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [searchState, setSearchState] = useState<{
    query: string;
    tracks: Track[];
    youtubeConfigured: boolean;
  }>({ query: "", tracks: [], youtubeConfigured: false });

  const trimmedQuery = searchQuery.trim();
  const loading = Boolean(trimmedQuery) && searchState.query !== trimmedQuery;
  const results = trimmedQuery ? searchState.tracks : [];

  useEffect(() => {
    if (!trimmedQuery) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const found = await searchAllProviders(trimmedQuery, catalog);
      if (!cancelled) {
        setSearchState({
          query: trimmedQuery,
          tracks: found.tracks,
          youtubeConfigured: found.youtubeConfigured,
        });
        if (found.tracks.length > 0) {
          addTracksToCatalog(found.tracks, "append");
        }
      }
    }, 160);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery, catalog, addTracksToCatalog]);

  const handleYouTubeQuickAdd = async () => {
    const id = extractYouTubeVideoId(searchQuery);
    if (!id) return;
    const ytTrack = createYouTubeCompanionTrack(id);
    addTracksToCatalog([ytTrack]);
    await playTrack(ytTrack, [ytTrack, ...catalog]);
    onToast?.("Playing full YouTube stream.");
  };

  const isYtUrl = Boolean(extractYouTubeVideoId(searchQuery));

  return (
    <div className="space-y-7">
      {trimmedQuery ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold text-white">
              Top Results
            </h2>
            {loading && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF2E54]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Searching...
              </span>
            )}
          </div>

          {isYtUrl && (
            <button
              type="button"
              onClick={handleYouTubeQuickAdd}
              className="flex w-full items-center justify-between rounded-lg bg-[#1F1F1F] p-4 text-left hover:bg-[#282828]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FF2E54]/15 text-[#FF2E54]">
                  <PlayCircle className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Play YouTube Track</p>
                  <p className="text-xs text-[#B3B3B3]">
                    Stream with synced Neon Lyrics
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#FF2E54] px-4 py-1.5 text-xs font-bold text-white">
                Play
              </span>
            </button>
          )}

          {results.length > 0 ? (
            <div className="space-y-1">
              {results.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  queueContext={results}
                  onToast={onToast}
                />
              ))}
            </div>
          ) : !loading ? (
            <div className="rounded-lg bg-[#181818] p-8 text-center">
              <Search className="mx-auto mb-2 h-6 w-6 text-[#B3B3B3]" />
              <p className="text-sm font-bold text-white">
                No results found for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#B3B3B3]">
                Check the spelling or try searching another artist or song.
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Trending Searches */}
      <section>
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#B3B3B3]">
          Trending Searches
        </h3>
        <div className="flex flex-wrap gap-2">
          {TRENDING_SEARCHES.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSearchQuery(tag)}
              className="rounded-full bg-[#232323] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2E2E2E]"
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      {/* Spotify Exact Browse All Cards (Solid vibrant colors + tilted bottom-right covers) */}
      <section>
        <h2 className="font-display mb-3.5 text-xl font-extrabold tracking-tight text-white">
          Browse all
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {BROWSE_GENRES.map((genre) => (
            <button
              key={genre.id}
              type="button"
              onClick={() => setSearchQuery(genre.query)}
              className={cn(
                "group relative h-28 overflow-hidden rounded-lg p-3.5 text-left transition-transform hover:scale-[1.02] sm:h-32"
              )}
              style={{ backgroundColor: genre.bg }}
            >
              <span className="font-display relative z-10 block max-w-[75%] text-base font-extrabold leading-tight text-white sm:text-lg">
                {genre.title}
              </span>
              <img
                src={genre.cover}
                alt={genre.title}
                className="pointer-events-none absolute -bottom-2 -right-3 h-20 w-20 rotate-[25deg] rounded shadow-2xl transition-transform duration-200 group-hover:rotate-[18deg] sm:h-24 sm:w-24"
              />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
