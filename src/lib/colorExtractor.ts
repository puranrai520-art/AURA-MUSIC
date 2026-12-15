import { PaletteColors } from "@/types/music";

const DEFAULT_PALETTE: PaletteColors = {
  primary: "#38BDF8",
  secondary: "#818CF8",
  primaryRgb: "56, 189, 248",
  secondaryRgb: "129, 140, 248",
};

const paletteCache = new Map<string, PaletteColors>();

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
  );
}

function rgbSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function deterministicPalette(seedText: string): PaletteColors {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const h1 = ((hash % 360) + 360) % 360;
  const h2 = (h1 + 42) % 360;
  const [r1, g1, b1] = hslToRgb(h1 / 360, 0.85, 0.56);
  const [r2, g2, b2] = hslToRgb(h2 / 360, 0.82, 0.54);
  return {
    primary: rgbToHex(r1, g1, b1),
    secondary: rgbToHex(r2, g2, b2),
    primaryRgb: `${r1}, ${g1}, ${b1}`,
    secondaryRgb: `${r2}, ${g2}, ${b2}`,
  };
}

/**
 * Samples an artwork image via an offscreen 36x36 Canvas and extracts
 * two vibrant dominant colors, falling back gracefully if CORS blocks pixel reads.
 */
export async function extractPaletteFromImage(
  imageUrl: string,
  fallbackSeed = "aether"
): Promise<PaletteColors> {
  if (typeof window === "undefined" || !imageUrl) {
    return DEFAULT_PALETTE;
  }

  const cached = paletteCache.get(imageUrl);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;

    const finish = (palette: PaletteColors) => {
      if (settled) return;
      settled = true;
      paletteCache.set(imageUrl, palette);
      resolve(palette);
    };

    const timer = window.setTimeout(() => {
      finish(deterministicPalette(fallbackSeed || imageUrl));
    }, 2400);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const size = 36;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          finish(deterministicPalette(fallbackSeed));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map<
          string,
          { r: number; g: number; b: number; weight: number }
        >();

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 120) continue;

          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          if (lum < 0.1 || lum > 0.92) continue;

          const sat = rgbSaturation(r, g, b);
          if (sat < 0.18) continue;

          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;

          const weight = 1 + sat * 4.5 + (1 - Math.abs(lum - 0.55)) * 1.5;
          const existing = buckets.get(key);
          if (existing) {
            existing.r = (existing.r * existing.weight + r * weight) / (existing.weight + weight);
            existing.g = (existing.g * existing.weight + g * weight) / (existing.weight + weight);
            existing.b = (existing.b * existing.weight + b * weight) / (existing.weight + weight);
            existing.weight += weight;
          } else {
            buckets.set(key, { r, g, b, weight });
          }
        }

        const sorted = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
        if (sorted.length === 0) {
          finish(deterministicPalette(fallbackSeed));
          return;
        }

        const primary = sorted[0];
        let secondary = sorted.find((c) => {
          const dist = Math.hypot(c.r - primary.r, c.g - primary.g, c.b - primary.b);
          return dist > 75;
        });

        if (!secondary) {
          secondary = {
            r: Math.min(255, primary.r * 0.7 + 40),
            g: Math.min(255, primary.g * 0.9 + 55),
            b: Math.min(255, primary.b * 1.15 + 70),
            weight: 1,
          };
        }

        const pR = Math.round(primary.r);
        const pG = Math.round(primary.g);
        const pB = Math.round(primary.b);
        const sR = Math.round(secondary.r);
        const sG = Math.round(secondary.g);
        const sB = Math.round(secondary.b);

        finish({
          primary: rgbToHex(pR, pG, pB),
          secondary: rgbToHex(sR, sG, sB),
          primaryRgb: `${pR}, ${pG}, ${pB}`,
          secondaryRgb: `${sR}, ${sG}, ${sB}`,
        });
      } catch {
        // SecurityError when external host lacks Access-Control-Allow-Origin
        finish(deterministicPalette(fallbackSeed || imageUrl));
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      finish(deterministicPalette(fallbackSeed || imageUrl));
    };

    img.src = imageUrl;
  });
}

