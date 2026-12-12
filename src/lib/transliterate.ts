/**
 * Lightweight zero-dependency Devanagari (Hindi) and Gurmukhi (Punjabi)
 * to readable Hinglish (Romanized) transliterator for synced lyrics.
 */

const INDIC_SCRIPT_REGEX = /[\u0900-\u097F\u0A00-\u0A7F]/;

const DEVA_VOWELS: Record<string, string> = {
  अ: "a", आ: "aa", इ: "i", ई: "ee", उ: "u", ऊ: "oo", ऋ: "ri",
  ए: "e", ऐ: "ai", ओ: "o", औ: "au",
};

const DEVA_MATRAS: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo",
  "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
};

const DEVA_CONS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ng",
  च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "ny",
  ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m",
  य: "y", र: "r", ल: "l", व: "v", श: "sh",
  ष: "sh", स: "s", ह: "h",
  क़: "q", ख़: "kh", ग़: "gh", ज़: "z", ड़: "d", ढ़: "dh", फ़: "f",
};

const GUR_VOWELS: Record<string, string> = {
  ਅ: "a", ਆ: "aa", ਇ: "i", ਈ: "ee", ਉ: "u", ਊ: "oo",
  ਏ: "e", ਐ: "ai", ਓ: "o", ਔ: "au",
};

const GUR_MATRAS: Record<string, string> = {
  "ਾ": "aa", "ਿ": "i", "ੀ": "ee", "ੁ": "u", "ੂ": "oo",
  "ੇ": "e", "ੈ": "ai", "ੋ": "o", "ੌ": "au",
};

const GUR_CONS: Record<string, string> = {
  ਕ: "k", ਖ: "kh", ਗ: "g", ਘ: "gh", ਙ: "ng",
  ਚ: "ch", ਛ: "chh", ਜ: "j", ਝ: "jh", ਞ: "ny",
  ਟ: "t", ਠ: "th", ਡ: "d", ਢ: "dh", ਣ: "n",
  ਤ: "t", ਥ: "th", ਦ: "d", ਧ: "dh", ਨ: "n",
  ਪ: "p", ਫ: "ph", ਬ: "b", ਭ: "bh", ਮ: "m",
  ਯ: "y", ਰ: "r", ਲ: "l", ਵ: "v", ੜ: "r",
  ਸ਼: "sh", ਖ਼: "kh", ਗ਼: "gh", ਜ਼: "z", ਫ਼: "f", ਲ਼: "l",
  ਸ: "s", ਹ: "h",
};

export function hasIndicScript(text: string): boolean {
  return INDIC_SCRIPT_REGEX.test(text);
}

function transliterateWord(word: string): string {
  if (!INDIC_SCRIPT_REGEX.test(word)) return word;

  const chars = Array.from(word);
  let out = "";
  let doubleNext = false;

  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    const next = chars[i + 1];

    // Combine nukta / pair-bindi if present
    if (next === "\u093C" || next === "\u0A3C") {
      ch = ch + next;
      i++;
    }

    const after = chars[i + 1];

    // Gurmukhi Addak (doubles next consonant)
    if (ch === "\u0A71") {
      doubleNext = true;
      continue;
    }

    // Nasalization (Anusvara / Chandrabindu / Tippi / Bindi)
    if (ch === "\u0902" || ch === "\u0901" || ch === "\u0A70" || ch === "\u0A02") {
      out += "n";
      continue;
    }

    if (DEVA_VOWELS[ch]) {
      out += DEVA_VOWELS[ch];
      continue;
    }
    if (GUR_VOWELS[ch]) {
      out += GUR_VOWELS[ch];
      continue;
    }

    if (DEVA_MATRAS[ch]) {
      out += DEVA_MATRAS[ch];
      continue;
    }
    if (GUR_MATRAS[ch]) {
      out += GUR_MATRAS[ch];
      continue;
    }

    // Virama / Halant
    if (ch === "\u094D" || ch === "\u0A4D") {
      continue;
    }

    const cons = DEVA_CONS[ch] || GUR_CONS[ch];
    if (cons) {
      if (doubleNext) {
        out += cons[0];
        doubleNext = false;
      }
      out += cons;

      // Determine inherent 'a' schwa
      const hasExplicitVowelOrHalant =
        Boolean(after && (DEVA_MATRAS[after] || GUR_MATRAS[after] || after === "\u094D" || after === "\u0A4D"));
      const isLastChar = i === chars.length - 1;
      const beforeEndNasal =
        i === chars.length - 2 &&
        (after === "\u0902" || after === "\u0901" || after === "\u0A70" || after === "\u0A02");

      if (!hasExplicitVowelOrHalant && !isLastChar && !beforeEndNasal) {
        out += "a";
      }
      continue;
    }

    // Preserve Gurmukhi Danda / Devanagari Danda / punctuation
    if (ch === "।" || ch === "॥") {
      out += " ";
      continue;
    }
    out += ch;
  }

  return out;
}

export function toHinglish(text: string): string {
  if (!INDIC_SCRIPT_REGEX.test(text)) return text;
  return text
    .split(/(\s+)/)
    .map((part) => (/\s+/.test(part) ? part : transliterateWord(part)))
    .join("");
}
