# CUYAX Android Scraper Downloader — Architecture

## 1. Identity & Provenance
- **Product**: CUYAX Android Scraper Downloader
- **Application ID**: `com.cuyax.app`
- **Java Namespace**: `com.mori.downloader`
- **Version**: `1.0.0` (`versionCode: 35`, `minSdk: 24`)
- **Developer**: SURYA ALFARIZKY (`@ITSME.CUYA`, Bandar Lampung, Indonesia)
- **Upstream Scraper Baseline**: `coflyn/Mori` (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`), `GPL-3.0-or-later`
- **Official Repositories**:
  - Public source & development: `itsmecuya/cuyax-android`
  - Public distribution, releases, docs & update feed (`latest.json`): `itsmecuya/CUYAX` (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` — `itsmecuya/CUYAX` and `itsmecuya/cuyax` refer to the same repository)
  - Developer Hub: `itsmecuya/itsme-cuya-developer-hub` (`https://itsme-cuya-hub.vercel.app`)

## 2. Layered Runtime Architecture
1. **Android Shell (`android/app/src/main/java/com/mori/downloader/`)**
   - `MainActivity.java` (`MoriMainBridge`): Exposes scoped WebView bridges for TLS-validated HTTP (`OkHttpClient` with `PublicInternetDns`), persistent cookie jar (`MemoryCookieJar`), path-validated storage (`DownloadPathPolicy`, `SharedStoragePathPolicy`), foreground sync notifications (`DownloadForegroundService`), and SHA-256 + signing-certificate-pinned APK updates (`installVerifiedApkUpdate`).
   - `ShareActivity.java`: Quick-share overlay (`ACTION_SEND` `text/plain`) constrained by `ShareUrlPolicy` and `ShareWebViewNavigationPolicy`.
2. **Scraper Engine (`src-scrapers/` -> `public/js/scrapers/bundle.js`)**
   - Preserves upstream `coflyn/Mori` scraper modules cleanly across **18 supported platforms**: TikTok, Instagram, YouTube, Twitter / X, Spotify, Bilibili, Douyin, RedNote, Threads, Pinterest, Apple Music, Facebook, Bandcamp, Pixiv, Reddit, TeraBox, SoundCloud, Weibo.
3. **Web / Capacitor Application (`public/`)**
   - **Boot & Startup Flow (`app.js`, `splash.js`, `communityWelcome.js`, `update.js`)**:
     `cuyaxSplash` -> `communityWelcomeOverlay` -> `guideOverlay` -> `cuyax_startup_overlays_done` -> 12h-cooldown `autoCheckUpdate()` & guarded cold-start clipboard detection (`intents.js`).
   - **Theme & Branding (`security-init.js`, `appearance.js`, `variables.css`)**:
     Adaptive `"system"` default tracking `prefers-color-scheme` alongside explicit `"dark"` (Obsidian `#0B090D` + Neon Pink `#FF4FA3`) and `"light"` (`#FDF9FC` + AA Magenta `#E02C84`). Official emblem: `public/assets/cuyax-mark.svg`; companion mascot: CUYA (`companion.js`).
   - **Persistent Download Queue (`queueManager.js`, `downloadBubble.js`, `nativeDownload.js`, `storage.js`)**:
     Stores active tasks in `localStorage` (`cuyax_dl_queue_v1`), recovers interrupted downloads as `paused` on relaunch, supports pause/resume/retry/cancel via `AbortController`, and computes real-time byte/speed/ETA telemetry.
   - **Settings Hierarchy (`public/index.html`, `settings/language.js`)**:
     All 11 `.settings-sub-page` panels are direct children of `#settingsPage`, with nested back-target support and strict CSP (zero inline JS or `onclick=` handlers).
   - **Web Preview Proxy (`server.js`)**:
     Runs Express on port `3000` with SSRF filtering and strict TLS validation (`rejectUnauthorized: true`).
