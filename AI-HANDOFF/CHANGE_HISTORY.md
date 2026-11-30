# Change History

## 2026-11-30 — TASK-001 (Phase 0)
- Established CUYAX identity (`com.cuyax.app`, tagline `DOWNLOAD ANYTHING.`).
- Created native Android Kotlin + Jetpack Compose + Material 3 foundation (`app/`), Gradle version catalog (`gradle/libs.versions.toml`), bilingual string resources (`en`, `in`), and `UrlDetectorTest.kt`.
- Created modular `PlatformScraper` contract, `UrlDetector`, and `ScraperRegistry`.
- Created interactive CUYAX web companion (`src/`) for AI Studio preview with Light/Dark theme switching, EN/ID localization, URL validation/detection, 5-screen navigation, and unit tests.
- Added `docs/`, `config/`, `.github/workflows/android-ci.yml`, and `AI-HANDOFF/` governance files.
