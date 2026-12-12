# AURA — Obsidian Dark Music & Neon Kinetic Lyrics

A responsive, cross-platform Gen-Z music streaming, custom playlist, offline vault, and song-adaptive neon kinetic lyrics application combining the best UX patterns of **Spotify** and **YouTube Music**.

---

## Core Architecture

- **Obsidian Design System:** Deep Obsidian (`#07090E`), Elevated Surfaces (`#11141D`), Abyssal Neon Canvas (`#04050A`), `1px` hairline glass borders, `Plus Jakarta Sans` + `Inter` typography with `tabular-nums`, and offscreen Canvas album-cover color extraction driving adaptive ambient radial washes.
- **Spotify + YouTube Music Fused UX:**
  - **Desktop 3-Panel Shell:** `Your Library` dock (filter pills, playlists, artist avatars, local audio importer), Center Feed (Search + Hum/Voice Search waveform modal, Mood Pills, 2×4 `Jump Back In` grid, `Quick Picks` list), `Now Playing` right dock (`Next in Queue`), and frosted bottom player bar with `Neon Lyrics` switch.
  - **Mobile & Tablet Shell:** Minimal header, Mood Pills, `Jump Back In`, `Quick Picks`, floating frosted Mini-Player above a 3-tab bottom bar (`Home`, `Search`, `Library`), plus a full **Now Playing** view with `Audio | Neon Lyrics` toggle and draggable `UP NEXT | LYRICS | RELATED` bottom sheet (drag-to-reorder queue + `Autoplay Similar Tracks`).
- **Neon Fullscreen Switch Mode + LRCLIB Engine:**
  - Fetches time-synced `.lrc` lyrics via **LRCLIB** (`/api/get` & `/api/search`) with plain-text fallback and local `.lrc` file import.
  - Real-time **Web Audio API `AnalyserNode`** (with smooth BPM-locked beat-onset fallback for non-CORS streams or YouTube Companion playback) driving reactive radial light beams and drifting starlight particles.
  - Switchable **`Calm Scroll`** (auto-centering + tap-to-seek on any line) and **`Beat Kinetic`** (3D perspective word-by-word beat-synced highlights).
- **Legal Open-Catalog & Offline Storage:**
  - **Audius API** + **Jamendo API** streaming & offline caching (`Blob` in **IndexedDB** via Dexie on Web/PWA, or **Capacitor Filesystem** on mobile).
  - **Local Audio Importer:** Import `.mp3`, `.m4a`, `.wav`, `.flac` files with automatic ID3 & embedded artwork extraction (`music-metadata`) + LRCLIB matching.
  - **YouTube Companion Mode:** Official YouTube IFrame Player API streaming with Neon Lyrics overlay (download strictly disabled).

---

## Getting Started (Web & PWA)

```bash
npm install
# Add your free Google Cloud YouTube Data API v3 key in .env.local (for full commercial search):
# YOUTUBE_API_KEY=your_key_here
# Optional: Add free Upstash Redis REST credentials in .env.local for 30-day global shared caching:
# UPSTASH_REDIS_REST_URL=https://...
# UPSTASH_REDIS_REST_TOKEN=...
npm run dev
```

Check `GET /api/health` to confirm `youtubeConfigured` and `cacheBackend` (`upstash-redis` or `local-persistent`).

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npx tsc --noEmit
npm run lint
npm run build
```

### Keyboard Shortcuts (Desktop & Tauri)

- `Space` — Play / Pause
- `L` — Toggle **Neon Lyrics** Fullscreen Mode
- `M` — Mute / Unmute
- `Left / Right Arrow` — Seek `-5s` / `+5s`
- `Esc` — Exit Neon Mode or collapse Now Playing

---

## Cross-Platform Packaging

### 1. Progressive Web App (PWA)
Configured via `public/manifest.webmanifest` and `public/sw.js`. Visit the deployed HTTPS app in Chrome, Edge, or Safari and select **Install App** / **Add to Home Screen**.

### 2. Android & iOS (`Capacitor`)
```bash
npm run build:static
npx cap add android
npx cap add ios
npx cap sync
npx cap open android   # or: npx cap open ios
```
Offline downloads automatically route through `@capacitor/filesystem` (`Directory.Data`) when running inside a native Capacitor shell.

### 3. Desktop (`Tauri v2`)
Ensure Rust (`rustup`) and Tauri CLI (`npm i -D @tauri-apps/cli`) are installed, then run:
```bash
npx tauri dev
npx tauri build
```
Configuration lives in `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`.
