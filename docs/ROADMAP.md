# CUYAX Development Roadmap

- **PHASE 0 — Project foundation (TASK-001):** Android Kotlin/Compose scaffold, CUYAX identity, themes, EN/ID localization, 5-screen navigation, scraper contract, docs, and `AI-HANDOFF`.
- **PHASE 1 — UI and navigation polish:** Responsive tablet/foldable rails, DataStore persistence wiring, clipboard observer prompt, and Share sheet handoff UX.
- **PHASE 2 — Core direct URL downloader:** OkHttp streaming client, HTTP `HEAD` inspection, content-disposition filename resolution, MediaStore saving, and SAF custom folders.
- **PHASE 3 — Scraper framework:** HTTP abstraction, user-agent/header policy, normalized error mapping, provider fallback chains, and health diagnostics.
- **PHASE 4 — Initial platform integrations:** Modular scrapers for initial public-endpoint platforms verified with real fixtures and unit tests.
- **PHASE 5 — Download manager:** Room persistence, WorkManager foreground downloads, concurrent queue limits, pause/resume via `Range` headers, retry, and notifications.
- **PHASE 6 — Media tools:** Local-first utilities (Video Compressor, Video-to-Audio, FPS Converter, Image Converter/Scaler, PDF Compressor, Shortlink Resolver, etc.).
- **PHASE 7 — Additional platform integrations:** Remaining roadmap platforms after legal/technical feasibility audits.
- **PHASE 8 — Gallery and advanced settings:** MediaStore-backed Video/Images/Audio/Documents gallery, search/sort, rename/delete/share, thumbnail caching, and filename templates.
- **PHASE 9 — Remote configuration and update system:** GitHub-hosted JSON config with schema validation, cached fallback, and signature verification for sensitive flags.
- **PHASE 10 — Security, performance, compatibility and release audit:** R8 shrinking, API 26–35 compatibility matrix, privacy/security audit, and signed release checklist.
