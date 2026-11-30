# CUYAX

**DOWNLOAD ANYTHING.**  
Independent Multi-Platform Downloader and Media Utility — rewritten as a **React + TypeScript + Tailwind CSS + Express** web application.

## Features

- **Home (Universal Media Intake)**: HTTP/HTTPS URL validation, 16-platform detection with honest roadmap readiness status (`EXPERIMENTAL` / `NOT_IMPLEMENTED`), direct media HTTP metadata probing (`HEAD` / `Range`), and experimental public TikTok metadata + stream variant extraction via Express backend routes.
- **Downloads (Queue, Priority & History)**: Prioritized transfer queue with move up/down controls, High-Priority toggle (bypasses Battery Saver pause constraints), live streaming progress and cancellation, Battery Saver warning banner, search and status filters, batch selection actions, and JSON backup export/import (`DownloadHistoryJsonCodec`).
- **Tools**: 10 planned local media and discovery utilities organized by category with offline vs. network specifications.
- **Gallery & Player**: Built-in HTML5 video/audio preview player (play/pause, seek scrub bar, mute, playback speed `1x`–`2x`, fullscreen), local file picker, search/sort controls, IndexedDB caching of completed media downloads, and an offline synthesized WAV preview tone.
- **Settings**: Light/Dark/System theme modes, English (`en`) and Bahasa Indonesia (`id`) localization, download folder & filename template preview (`FilenameTemplate`), Wi-Fi preference, Battery Saver policy controls, concurrency limit (`1`–`3`), and Project Blueprint inspection.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Vite 6
- **Backend**: Express (`server.ts`) with SSRF-guarded `/api/probe`, `/api/extract/tiktok`, `/api/proxy-download`, and `/api/proxy-thumbnail` routes

## Scripts

```bash
npm install
npm run dev     # Starts Express + Vite middleware on http://0.0.0.0:3000
npm run lint    # Runs TypeScript check and ESLint
npm run build   # Builds production client bundle into dist/
npm start       # Serves production bundle on port 3000
```
