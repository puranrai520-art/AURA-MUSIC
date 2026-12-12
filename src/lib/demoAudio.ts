/**
 * Generates real playable stereo/mono WAV Blobs for built-in curated tracks
 * so playback, time progression, AnalyserNode FFT, and Offline Downloads work
 * 100% reliably even offline or without CORS-enabled external audio streams.
 */

const generatedUrlCache = new Map<string, string>();
const generatedBlobCache = new Map<string, Blob>();

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function synthesizeTrackWavBlob(
  trackId: string,
  notes: number[] = [220, 261.63, 329.63, 392.0],
  tempoBpm = 104,
  durationSec = 48
): Blob {
  const cached = generatedBlobCache.get(trackId);
  if (cached) return cached;

  const sampleRate = 16000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, numSamples * 2, true);

  const beatDuration = 60 / tempoBpm;
  const barDuration = beatDuration * 4;

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barDuration) % notes.length;
    const nextBarIndex = (barIndex + 1) % notes.length;
    const rootFreq = notes[barIndex];
    const fifthFreq = rootFreq * 1.498;
    const octaveFreq = rootFreq * 2;
    const arpFreq = notes[(Math.floor(t / (beatDuration / 2)) + barIndex) % notes.length] * 2;

    const beatPhase = (t % beatDuration) / beatDuration;
    const halfBeatPhase = (t % (beatDuration / 2)) / (beatDuration / 2);

    // Warm kick drum pulse on beats 0 & 2
    const beatInBar = Math.floor(t / beatDuration) % 4;
    let kick = 0;
    if (beatInBar === 0 || beatInBar === 2) {
      const kickEnv = Math.exp(-beatPhase * 11);
      const kickFreq = 46 + 95 * Math.exp(-beatPhase * 22);
      kick = Math.sin(2 * Math.PI * kickFreq * (t % beatDuration)) * kickEnv * 0.42;
    }

    // Soft hi-hat shimmer on off-beats
    const hatEnv = Math.exp(-halfBeatPhase * 26);
    const pseudoNoise = Math.sin(i * 12.9898) * 43758.5453;
    const hat = ((pseudoNoise - Math.floor(pseudoNoise)) * 2 - 1) * hatEnv * (beatInBar % 2 === 1 ? 0.08 : 0.035);

    // Lush warm synth pad + gentle shimmer arpeggio
    const padEnv = 0.5 + 0.5 * Math.sin(2 * Math.PI * (t / barDuration) - Math.PI / 2);
    const pad =
      (Math.sin(2 * Math.PI * rootFreq * t) * 0.22 +
        Math.sin(2 * Math.PI * fifthFreq * t) * 0.13 +
        Math.sin(2 * Math.PI * octaveFreq * t + 0.4) * 0.08) *
      (0.7 + 0.3 * padEnv);

    // Pluck arpeggio
    const pluckEnv = Math.exp(-halfBeatPhase * 5.2);
    const pluck =
      Math.sin(2 * Math.PI * arpFreq * t) * pluckEnv * 0.14 +
      Math.sin(2 * Math.PI * notes[nextBarIndex] * 0.5 * t) * 0.11;

    // Fade in/out
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (durationSec - t) / 1.5);
    const sample = Math.max(-0.95, Math.min(0.95, (kick + hat + pad + pluck) * fadeIn * fadeOut));

    view.setInt16(offset, Math.round(sample * 32767), true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: "audio/wav" });
  generatedBlobCache.set(trackId, blob);
  return blob;
}

export function getStudioTrackStreamUrl(
  trackId: string,
  notes?: number[],
  tempoBpm?: number,
  durationSec = 48
): string {
  const existing = generatedUrlCache.get(trackId);
  if (existing) return existing;
  if (typeof window === "undefined") return "";
  const blob = synthesizeTrackWavBlob(trackId, notes, tempoBpm, durationSec);
  const url = URL.createObjectURL(blob);
  generatedUrlCache.set(trackId, url);
  return url;
}

export function createCoverDataUri(
  title: string,
  c1: string,
  c2: string,
  c3 = "#07090E",
  variant = 0
): string {
  const shapes = [
    `<circle cx="280" cy="140" r="165" fill="${c1}" opacity="0.55" /><circle cx="130" cy="290" r="140" fill="${c2}" opacity="0.5" /><path d="M40 340 Q 200 110 360 220" stroke="${c1}" stroke-width="10" fill="none" opacity="0.7" />`,
    `<rect x="65" y="65" width="270" height="270" rx="48" fill="none" stroke="${c1}" stroke-width="14" opacity="0.7" transform="rotate(14 200 200)" /><circle cx="200" cy="200" r="95" fill="${c2}" opacity="0.65" />`,
    `<polygon points="200,45 350,310 50,310" fill="${c1}" opacity="0.45" /><circle cx="200" cy="215" r="85" fill="${c2}" opacity="0.75" />`,
    `<ellipse cx="200" cy="200" rx="160" ry="70" fill="none" stroke="${c1}" stroke-width="12" transform="rotate(-25 200 200)" opacity="0.8" /><ellipse cx="200" cy="200" rx="160" ry="70" fill="none" stroke="${c2}" stroke-width="10" transform="rotate(35 200 200)" opacity="0.7" /><circle cx="200" cy="200" r="46" fill="#F8FAFC" opacity="0.9" />`,
  ];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c3}" />
        <stop offset="55%" stop-color="${c1}" stop-opacity="0.42" />
        <stop offset="100%" stop-color="${c2}" stop-opacity="0.55" />
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="45%" r="60%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.75" />
        <stop offset="100%" stop-color="${c3}" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="400" height="400" fill="${c3}" />
    <rect width="400" height="400" fill="url(#bg)" />
    <rect width="400" height="400" fill="url(#glow)" />
    ${shapes[variant % shapes.length]}
    <rect x="0" y="0" width="400" height="400" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="4" />
    <text x="28" y="362" fill="rgba(248,250,252,0.86)" font-family="system-ui, sans-serif" font-weight="700" font-size="22" letter-spacing="1.5">${title.slice(0, 18).toUpperCase().replace(/&/g, "&amp;")}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
