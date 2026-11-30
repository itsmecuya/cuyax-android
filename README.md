# CUYAX

**DOWNLOAD ANYTHING.**

Independent, local-first Android Multi-Platform Downloader and Media Utility (`com.cuyax.app`).

## Project Identity & Independence

- **Application Name:** CUYAX
- **Package ID:** `com.cuyax.app`
- **Target SDK / Min SDK:** Compile & Target 35 / Min 26
- **Source Independence:** Written independently from scratch using Clean Architecture and modular Kotlin/Jetpack Compose patterns. No code, assets, or scrapers are copied from GPL-3.0 reference repositories.
- **Zero-Cost Policy:** Built strictly with free open-source libraries, local builds, GitHub Free (`cuyax-android` private repository), and zero paid APIs or cloud billing.

## Repository Layout

- `app/` — Native Android Kotlin + Jetpack Compose + Material 3 application (`com.cuyax.app`)
- `src/` — Interactive web preview & shared TypeScript URL detection/verification suite for AI Studio
- `docs/` — Architecture, roadmap, independence policy, and platform research template
- `config/` — Remote configuration JSON schema and example (GitHub-hosted, cache-first, non-blocking)
- `AI-HANDOFF/` — Development governance, state tracking, task queue, and evidence logs
- `.github/workflows/` — Free GitHub Actions CI for Android unit tests and web checks

## Current Milestone

- **Phase 0 / TASK-001:** Project foundation, CUYAX visual identity, 5-screen Material 3 navigation (Home, Downloads, Tools, Gallery, Settings), Light/Dark themes with pink accents, EN/ID localization, `PlatformScraper` contract, documentation, and `AI-HANDOFF` governance.
