# CUYAX — DOWNLOAD ANYTHING.

**CUYAX** (`com.cuyax.app`) is an independent, bilingual (**English / Bahasa Indonesia**) multi-platform downloader and media utility rewritten as a full-stack **React + TypeScript + Vite + Tailwind CSS v4 + Express** web application.

## Core Features

- **Home (Universal Media Intake)**:
  - URL validation (`EMPTY`, `UNSUPPORTED_SCHEME`, `INVALID_FORMAT`) and clipboard paste detection.
  - Live server-proxied **Direct HTTP/HTTPS URL** header probe (`HEAD` with 1-byte `Range` fallback) showing suggested filename, MIME type, size, HTTP status, and range-resume support.
  - Live **TikTok public extraction** (`__UNIVERSAL_DATA_FOR_REHYDRATION__`, `SIGI_STATE`, `__NEXT_DATA__`, OpenGraph, `oEmbed`, and safe shortlink redirect resolution) with thumbnail preview and selectable video/audio/image variants.
  - Duplicate active/completed download detection and High Priority queuing.
  - **16-Platform Target Coverage** catalog (`TikTok`, `Instagram`, `YouTube`, `Facebook`, `X / Twitter`, `Spotify`, `Apple Music`, `Pinterest`, `Threads`, `Reddit`, `Bilibili`, `Pixiv`, `Douyin`, `RedNote`, `Bandcamp`, `TeraBox`) enforcing public-access-only rules without DRM or private login bypasses.
- **Downloads & Queue**:
  - Live HTTP streaming proxy (`/api/download`) with concurrency limit (`1`–`3`), cancellation (`AbortController`), progress tracking, and automatic registration of completed media into the local Gallery.
  - **Battery Saver** download restriction policy (`navigator.getBattery()`) with High Priority bypass and deterministic priority queue reordering (`Queue`, `Active`, `Completed`, `Failed`, `Cancelled` tabs).
  - Persistent `localStorage` attempt history with search, status filters, multi-select batch actions, Undo removal bar, and **JSON Backup Export/Import** (`DownloadHistoryJsonCodec` v1).
- **Tools**:
  - 10 categorized media conversion and discovery utilities (`Video & Audio`, `Images & Docs`, `Discovery & Links`) with offline/network capability badges and engine specification inspection.
- **Gallery**:
  - Local media browser (`Video`, `Images`, `Audio`, `Documents`) with local file picker, search, sort (`Newest`, `Name`, `Size`), built-in offline **440Hz WAV preview tone**, and an interactive HTML5 `MediaPreviewPlayer` (seek, mute, `1x`–`2x` speed, fullscreen video).
- **Settings**:
  - Persistent preferences for Theme (`System`, `Light`, `Dark`), Language (`English`, `Bahasa Indonesia`), Target Folder, Filename Template with live rendered example, Wi-Fi only preference, Battery Saver policy, Clipboard link detection, Concurrency limit, and Project Architecture Blueprint dialog.

## Tech Stack & Running Locally

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Backend**: Express 4 (`server.ts`) on `0.0.0.0:3000` with SSRF protection for `/api/probe`, `/api/extract/tiktok`, `/api/download`, and `/api/proxy-thumbnail`

```bash
npm install
npm run dev      # Starts Express + Vite middleware on http://0.0.0.0:3000
npm run lint     # Runs tsc --noEmit
npm run build    # Builds Vite production bundle to dist/
npm start        # Runs Express serving dist/ in production
```
