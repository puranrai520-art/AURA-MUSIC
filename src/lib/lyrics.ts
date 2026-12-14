import { LyricLine, LyricWord, LyricsData, Track } from "@/types/music";

const LINE_TIME_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const WORD_TIME_REGEX = /<(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?>([^<]*)/g;

const LABEL_CHANNEL_REGEX =
  /\b(t-series|tseries|sony\s*music|zee\s*music|yrf|yash\s*raj|saregama|tips\s*official|speed\s*records|desi\s*music|white\s*hill|geet\s*mp3|jass\s*records|7clouds|vevo|records|entertainment|films|studios|youtube\s*music|official\s*channel|lyrics?)\b/i;

const ENGLISH_TRANSLATION_REGEX =
  /\b(english\s*(translation|version|ver\.?)|translated|eng\s*trans)\b/i;

const HINGLISH_WORDS_REGEX =
  /\b(tera|mera|meri|tere|mere|dil|yaar|yaara|pyar|pyaar|ishq|mohabbat|naal|tenu|mainu|tainu|vich|kuch|nahi|nahin|hai|hain|hum|tum|tu|aankhein|zindagi|raat|khwab|safar|jaan|jatt|sohneya|maahi|kesariya|rabb|channa|ve|ni|de|da|di|ka|ke|ki|ko|se|mein|ho|bhi|ab|woh|ye|yeh)\b/gi;

const INDIC_SCRIPT_REGEX = /[\u0900-\u097F\u0A00-\u0A7F]/;

function toSeconds(minStr: string, secStr: string, fracStr?: string): number {
  const mins = parseInt(minStr, 10) || 0;
  const secs = parseInt(secStr, 10) || 0;
  let frac = 0;
  if (fracStr) {
    if (fracStr.length === 1) frac = parseInt(fracStr, 10) / 10;
    else if (fracStr.length === 2) frac = parseInt(fracStr, 10) / 100;
    else frac = parseInt(fracStr.slice(0, 3), 10) / 1000;
  }
  return mins * 60 + secs + frac;
}

function interpolateWords(text: string, start: number, end: number): LyricWord[] {
  const rawWords = text
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (rawWords.length === 0) return [];

  const totalChars = rawWords.reduce((acc, w) => acc + Math.max(2, w.length), 0);
  const span = Math.max(0.45, (end - start) * 0.92);
  let cursor = start;

  return rawWords.map((word, idx) => {
    const share = (Math.max(2, word.length) / totalChars) * span;
    const wordStart = cursor;
    const wordEnd = idx === rawWords.length - 1 ? Math.max(wordStart + 0.15, end) : wordStart + share;
    cursor = wordEnd;
    return {
      time: wordStart,
      endTime: wordEnd,
      text: word,
    };
  });
}

function parseWordTags(rawText: string, lineStart: number, lineEnd: number): LyricWord[] {
  const matches = Array.from(rawText.matchAll(WORD_TIME_REGEX));
  if (matches.length === 0) {
    return interpolateWords(rawText, lineStart, lineEnd);
  }

  const parsed: LyricWord[] = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const t = toSeconds(m[1], m[2], m[3]);
    const text = m[4].trim();
    if (!text) continue;
    const nextMatch = matches[i + 1];
    const nextTime = nextMatch ? toSeconds(nextMatch[1], nextMatch[2], nextMatch[3]) : lineEnd;
    parsed.push({
      time: t,
      endTime: Math.max(t + 0.12, nextTime),
      text,
    });
  }
  return parsed.length > 0 ? parsed : interpolateWords(rawText.replace(/<[^>]+>/g, ""), lineStart, lineEnd);
}

export function parseLrcText(
  lrc: string,
  trackId: string,
  source: LyricsData["source"] = "lrclib",
  trackDuration = 180
): LyricsData {
  const rawLines = lrc.split(/\r?\n/);
  const entries: Array<{ time: number; rawText: string }> = [];

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^\[[a-zA-Z]+:.*\]$/.test(trimmed)) continue;

    const tags = Array.from(trimmed.matchAll(LINE_TIME_REGEX));
    if (tags.length === 0) continue;

    const cleanContent = trimmed.replace(LINE_TIME_REGEX, "").trim();
    for (const tag of tags) {
      const time = toSeconds(tag[1], tag[2], tag[3]);
      entries.push({
        time,
        rawText: cleanContent || "···",
      });
    }
  }

  entries.sort((a, b) => a.time - b.time);

  const lines: LyricLine[] = entries.map((entry, idx) => {
    const next = entries[idx + 1];
    const endTime = next
      ? Math.max(entry.time + 0.4, next.time)
      : Math.max(entry.time + 4.5, trackDuration);
    const plainText = entry.rawText.replace(/<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/g, "").trim();
    const words = parseWordTags(entry.rawText, entry.time, endTime);

    return {
      id: `${trackId}-l-${idx}-${Math.round(entry.time * 100)}`,
      time: entry.time,
      endTime,
      text: plainText || "···",
      words,
    };
  });

  return {
    trackId,
    source,
    synced: lines.length > 0,
    lines,
    rawLrc: lrc,
  };
}

export function buildPlainFallbackLyrics(
  plainText: string,
  trackId: string,
  trackDuration = 180,
  source: LyricsData["source"] = "fallback"
): LyricsData {
  const raw = plainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const effectiveDuration = Math.max(45, trackDuration);
  const startOffset = Math.min(10, Math.max(2, effectiveDuration * 0.06));
  const usable = Math.max(20, effectiveDuration * 0.9 - startOffset);
  const step = raw.length > 0 ? usable / raw.length : 4;

  const lines: LyricLine[] = raw.map((text, idx) => {
    const start = startOffset + idx * step;
    const end = start + step;
    return {
      id: `${trackId}-p-${idx}`,
      time: start,
      endTime: end,
      text,
      words: interpolateWords(text, start, end),
    };
  });

  return {
    trackId,
    source,
    synced: raw.length >= 4,
    autoSynced: raw.length >= 4,
    lines,
    plainLyrics: plainText,
  };
}

interface LrcLibResponse {
  id?: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\b(?:feat|ft|featuring|from|official|audio|video|lyrical|lyrics|full|song|hd|4k|remix|version)\b/gi, " ")
    .replace(/[^a-z0-9\u0900-\u097F\u0A00-\u0A7F\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanTrackParts(rawTitle: string, rawArtist: string): {
  song: string;
  artist: string;
  isLabelChannel: boolean;
  fullContext: string;
} {
  const isLabelChannel = LABEL_CHANNEL_REGEX.test(rawArtist);
  const stripped = rawTitle
    .replace(/\((?:from|feat|ft|with|official|lyric|lyrical|audio|video|full\s*song|4k|hd)[^)]*\)/gi, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\b(?:full\s*song|official\s*(?:music\s*)?(?:video|audio)|lyric(?:al|s)?\s*(?:video)?|with\s*lyrics|4k|hd)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  // Handle "Song - Artist | Movie" or "Artist - Song"
  const pipeParts = stripped.split(/\s*\|\s*/).filter(Boolean);
  const primarySegment = pipeParts[0] || stripped;
  const dashParts = primarySegment.split(/\s+[-–—]\s+/).filter(Boolean);

  let song = primarySegment;
  let artist = rawArtist.replace(/\s*-\s*Topic$/i, "").split(/[,&]|feat\.|ft\./i)[0].trim();

  if (dashParts.length >= 2) {
    const left = dashParts[0].trim();
    const right = dashParts[1].trim();
    const rightIsNoise = /\b(?:official|lyric|lyrical|audio|video|full\s*song|4k|hd)\b/i.test(right);
    if (isLabelChannel) {
      song = left;
      artist = rightIsNoise ? "" : right;
    } else if (artist && left.toLowerCase().includes(artist.toLowerCase())) {
      song = rightIsNoise ? left : right;
    } else {
      song = left;
    }
  }

  if (isLabelChannel && dashParts.length < 2) {
    artist = "";
  }

  return {
    song: song.trim() || stripped,
    artist,
    isLabelChannel,
    fullContext: `${rawTitle} ${rawArtist}`.toLowerCase(),
  };
}

function scoreCandidate(
  cand: LrcLibResponse,
  songQuery: string,
  artistQuery: string,
  fullContext: string,
  isLabelChannel: boolean,
  targetDuration: number
): number {
  const cTitle = normalizeForMatch(cand.trackName || "");
  const cArtist = normalizeForMatch(cand.artistName || "");
  const qTitle = normalizeForMatch(songQuery);
  const qArtist = normalizeForMatch(artistQuery);

  if (!cTitle || !qTitle) return -100;

  let score = 0;

  if (cTitle === qTitle) score += 65;
  else if (cTitle.includes(qTitle) || qTitle.includes(cTitle)) score += 42;
  else {
    const qTokens = qTitle.split(" ").filter((t) => t.length > 1);
    const hits = qTokens.filter((t) => cTitle.includes(t)).length;
    if (qTokens.length === 0 || hits / qTokens.length < 0.6) {
      return -100;
    }
    score += Math.round((hits / qTokens.length) * 32);
  }

  if (qArtist) {
    if (cArtist === qArtist) score += 40;
    else if (cArtist.includes(qArtist) || qArtist.includes(cArtist)) score += 28;
    else {
      const aTokens = qArtist.split(" ").filter((t) => t.length > 2);
      const artistHit = aTokens.some((t) => cArtist.includes(t));
      if (artistHit) score += 18;
      else if (!isLabelChannel) score -= 18;
    }
  } else if (cArtist) {
    // Label channel fallback: reward if LRCLIB artist name appears anywhere in YouTube title
    const aTokens = cArtist.split(" ").filter((t) => t.length > 2);
    if (aTokens.some((t) => fullContext.includes(t))) {
      score += 24;
    }
  }

  if (cand.duration && targetDuration > 40) {
    const diff = Math.abs(cand.duration - targetDuration);
    if (diff <= 5) score += 25;
    else if (diff <= 15) score += 12;
    else if (diff > 50) score -= 12;
  }

  if (cand.syncedLyrics) score += 30;
  else if (cand.plainLyrics) score += 5;

  // Prefer authentic Hindi/Punjabi/Hinglish lyrics over English translations
  const lyricsSample = (cand.syncedLyrics || cand.plainLyrics || "").slice(0, 600);
  const metaSample = `${cand.trackName || ""} ${cand.albumName || ""}`;
  if (ENGLISH_TRANSLATION_REGEX.test(metaSample) || ENGLISH_TRANSLATION_REGEX.test(lyricsSample)) {
    score -= 45;
  } else if (INDIC_SCRIPT_REGEX.test(lyricsSample)) {
    score += 38;
  } else {
    const hinglishMatches = lyricsSample.match(HINGLISH_WORDS_REGEX);
    if (hinglishMatches && hinglishMatches.length >= 2) {
      score += 36;
    }
  }

  return score;
}

export async function fetchLyricsFromLrclib(track: Track): Promise<LyricsData> {
  if (track.lrcText) {
    return parseLrcText(track.lrcText, track.id, "embedded", track.duration);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  const { song, artist, isLabelChannel, fullContext } = cleanTrackParts(
    track.title,
    track.artist
  );

  // Fast Redis-cached server lyrics lookup (<20ms on cache hit)
  if (typeof window !== "undefined") {
    try {
      const apiRes = await fetch(
        `/api/lyrics?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(
          track.artist
        )}&duration=${Math.round(track.duration || 0)}`,
        { signal: controller.signal }
      );
      if (apiRes.ok) {
        const apiData = (await apiRes.json()) as {
          syncedLyrics?: string | null;
          plainLyrics?: string | null;
          autoSynced?: boolean;
        };
        if (apiData.syncedLyrics) {
          clearTimeout(timeout);
          const parsed = parseLrcText(apiData.syncedLyrics, track.id, "lrclib", track.duration);
          if (apiData.autoSynced) parsed.autoSynced = true;
          return parsed;
        }
        if (apiData.plainLyrics) {
          clearTimeout(timeout);
          return buildPlainFallbackLyrics(apiData.plainLyrics, track.id, track.duration, "lrclib");
        }
      }
    } catch {
      // Fallback to direct LRCLIB lookup below (e.g. Capacitor offline/static build)
    }
  }

  try {
    const searchParamsList: URLSearchParams[] = [];

    if (artist) {
      searchParamsList.push(
        new URLSearchParams({ track_name: song, artist_name: artist })
      );
    }
    searchParamsList.push(new URLSearchParams({ track_name: song }));
    searchParamsList.push(
      new URLSearchParams({ q: artist ? `${song} ${artist}` : song })
    );

    const candidates: LrcLibResponse[] = [];
    for (const params of searchParamsList) {
      const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const list = (await res.json()) as LrcLibResponse[];
        candidates.push(...list);
        const goodMatch = list.some(
          (c) =>
            Boolean(c.syncedLyrics) &&
            scoreCandidate(c, song, artist, fullContext, isLabelChannel, track.duration) >= 55
        );
        if (goodMatch) break;
      }
    }

    let best: LrcLibResponse | null = null;
    let bestScore = 30;
    for (const cand of candidates) {
      if (!cand.syncedLyrics && !cand.plainLyrics) continue;
      const s = scoreCandidate(
        cand,
        song,
        artist,
        fullContext,
        isLabelChannel,
        track.duration
      );
      if (s > bestScore) {
        bestScore = s;
        best = cand;
      }
    }

    if (best?.syncedLyrics) {
      return parseLrcText(best.syncedLyrics, track.id, "lrclib", track.duration);
    }
    if (best?.plainLyrics) {
      return buildPlainFallbackLyrics(best.plainLyrics, track.id, track.duration, "lrclib");
    }
  } catch {
    // Offline or network timeout -> graceful fallback
  } finally {
    clearTimeout(timeout);
  }

  return buildPlainFallbackLyrics(
    `${song}\n${artist || track.artist}\nSynced lyrics unavailable for this version — tap the .lrc icon below to attach your own`,
    track.id,
    track.duration,
    "fallback"
  );
}

export function findActiveLineIndex(lines: LyricLine[], currentTime: number): number {
  if (lines.length === 0) return -1;
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (currentTime + 0.12 >= lines[i].time) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}
