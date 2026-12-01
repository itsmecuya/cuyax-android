# CUYAX Task Queue

## Recovery & Verification Queue (`main`-Only Restoration)

- [x] **RECOVERY-001 (Source Fix on `android-recovery`):** Fixed three invalid `parsed.toString()` references in `PlatformScraper.kt` to `normalizedString` (commit `71a219f42d272798afa650d181131fe4f196dae5`; source-level fix pending build/test verification).
- [x] **RECOVERY-002 (Restore Native Android `main`):** Preserved web history on `main-web-archive-2026-12-01` and `main-web-attempt-2026-12-01`, restored native Android source to `main` (`e29b3fab55e146699d2eeef0bc2f7cc2bb23c342`), and created `MAIN_ONLY_RESUME.md` + `CURRENT_CHECKPOINT.json`.
- [x] **RECOVERY-003 (Static Audit, CI/Lint Fixes & Handoff Reconciliation — Synced in `29c0c3029da0b58a45074b48ba65a784fbedb809`):** Verified `com.cuyax.app`, confirmed absent Gradle wrapper (`./gradlew`, `gradlew.bat`, `gradle-wrapper.properties`), fixed `[MissingPermission]` lint pattern in `DownloadNotifications.kt`, removed broken Node job & pinned Gradle `9.3.1` in `.github/workflows/android-ci.yml`, updated `.gitignore` for Android, ran secret scan & workflow Python AST validation, and reconciled `AI-HANDOFF/` docs. **Gradle tests/lint/APK builds remain `NOT_RUN`; GitHub Actions push run failed and requires diagnosis.**
- [x] **RECOVERY-004 (Sync & Verify):** Completed sync to `main` at `29c0c3029da0b58a45074b48ba65a784fbedb809`; CI run `46539089912` failed. No local Gradle tests/lint/build have run. **RECOVERY-005** now owns CI failure diagnosis and compatible toolchain validation.

## Product Roadmap Queue (Preserved IDs — Do Not Renumber)

- [x] **TASK-001 (Phase 0):** Initialize CUYAX project identity (`com.cuyax.app`), Kotlin/Compose foundation, 5-screen navigation, Light/Dark pink themes, EN/ID support, `PlatformScraper` contract, docs, `AI-HANDOFF`, and initial web preview. *(Historical pre-recovery baseline; requires `RECOVERY-004` Gradle re-verification on current `main`.)*
- [x] **Phase 1 Enhancements:** Connect Android `SettingsViewModel` to `DataStore` preferences, implement adaptive `NavigationRail` for wide screens, add system Battery Saver monitoring (`BatteryManager`/`PowerManager`), and implement manual queue reordering + High Priority Battery Saver bypass.
- [x] **TASK-002 (Direct URL Downloader):** Implement real HTTP/HTTPS direct URL downloader (`OkHttp` streaming to `.part` files, `HEAD` + `Range: bytes=0-0` metadata probe, `206 Partial Content` HTTP Range resume, `WorkManager` foreground service + notifications, duplicate detection, cancellation/retry, and `MediaStore.Downloads` / legacy storage publishing + `ACTION_VIEW` open).
- [x] **TASK-003 (Scraper Framework Foundation):** Implement modular `ScraperRegistry`, `PlatformStatus` (`AVAILABLE`, `PARTIAL`, `UNAVAILABLE`, `EXPERIMENTAL`, `NOT_IMPLEMENTED`), `ScraperHttpClient`, `ExtractionEngine`, `DirectDownloadEnqueueBridge`, honest `NOT_IMPLEMENTED` adapters/descriptors for all 16 roadmap platforms, UI integration, and unit tests.
- [x] **TASK-004 (Phase 4 — TikTok Scraper Integration):** Implement `TikTokUrlParser`, `TikTokRedirectResolver`, pure-Kotlin `TikTokJsonReader`, `TikTokMetadataParser`, `TikTokSessionCookies`, `TikTokDiagnostics`, and `TikTokScraper` (`PlatformStatus.EXPERIMENTAL`) integrated with `ExtractionEngine`, `DirectDownloadWorker` CDN `Referer` headers, and `HomeExtractionPanel` thumbnail/variant UI, verified against localhost TCP HTTP fixtures (remaining Phase 4 platforms: Instagram, YouTube, Facebook, X/Twitter, Reddit).
- [x] **TASK-004A (Historical Pre-Recovery Debug APK Preparation):** Historical pre-recovery build archived for reference only (`app-debug.apk` SHA-256 `8d2574c86d51d7f9c89310f0482eb6cb151ff0fe6596ec2850f31ecbb6bc4352`, 37/37 pre-recovery tests). **Not proof for current `main`; re-verification required via `RECOVERY-004`.**
- [x] **TASK-004A-B (GitHub Actions Android APK Artifact):** Created manual `workflow_dispatch` workflow `.github/workflows/android-debug-apk.yml` (and later `.github/workflows/android-release-apk.yml`) running JDK 17, `./gradlew` (with `gradle` 9.3.1 fallback), `:app:testDebugUnitTest`, `:app:assembleDebug`, SHA-256/metadata generation, and artifact upload (`CUYAX-debug-APK`). Pending execution on GitHub Actions on current `main`.
- [ ] **TASK-004B / Phase 4 Continuation:** Reproduce/diagnose reported live TikTok failure (`No downloadable public TikTok media metadata was found on this page`) on physical Redmi Note 8 Pro Android 13 device using fresh `RECOVERY-004` build, update TikTok status honestly (`EXPERIMENTAL` -> `AVAILABLE`/`PARTIAL` only with full E2E proof), and implement next public-endpoint platform adapter without bypassing DRM/login walls.
- [ ] **TASK-005 (Phase 5):** Expand `WorkManager` + `Room` multi-slot queue scheduling, concurrent download limits, and SAF folder export options.
- [ ] **TASK-006 (Phase 6):** Build local-first media tools progressively (starting with Shortlink Resolver and Image Converter/Scaler).
- [ ] **TASK-007 (Phase 7):** Evaluate and integrate additional roadmap platforms within legal/technical boundaries.
- [ ] **TASK-008 (Phase 8):** Connect `Gallery` screen directly to `MediaStore` media collections and filename template engine.
- [ ] **TASK-009 (Phase 9):** Implement GitHub-hosted cached remote config fetcher with schema validation.
- [ ] **TASK-010 (Phase 10):** Security, R8 compatibility, API 26–35 device testing, and release audit.



- [x] **RECOVERY-005 (Toolchain Compatibility Alignment):** Updated AGP 8.7.2, Kotlin 2.1.20, KSP 2.1.20-1.0.32, and CI Gradle 8.12.1 based on published compatibility ranges. This is configuration alignment only; no successful Android build is claimed.
- [ ] **RECOVERY-006 (CI Runner & Build Diagnosis):** Obtain job steps/logs for latest toolchain commit. Confirm Actions runner execution. Then run Gradle configuration, unit tests, lint, and debug APK assembly; fix only evidence-backed failures.
## Public Scraper Expansion (SCRAPER-EXPANSION-001 — Active on PR Branch)

- [ ] **SCRAPER-EXPANSION-001:** Implement conservative public extraction adapters for Reddit, Instagram, Facebook, X, Pinterest, Threads, Pixiv preview images, Bandcamp public MP3 streams, Apple Music official preview clips, and Bilibili anonymous public MP4. Branch: `feature/reddit-public-scraper`; PR: https://github.com/itsme-cuya/cuyax-android/pull/1.
- [x] Baseline CI passed on commit `5f4e8783`: `:app:testDebugUnitTest`, `:app:lintDebug`, and `:app:assembleDebug` (run #46704573440). Adapter capability flags were tightened in `af23f149`; rerun CI on that newer head before distributing its APK.
- [ ] Live public endpoint tests and physical-device tests are still pending. Use the new-head CI APK after it passes; do not test or distribute a stale artifact as current. Keep every new adapter `EXPERIMENTAL` until real public URLs produce verified metadata, direct media variants, downloads, and playable/saved files.
- [ ] Remaining honest `NOT_IMPLEMENTED` platforms: YouTube, Spotify, Douyin, RedNote/Xiaohongshu, TeraBox. Do not fake media variants or bypass DRM, login walls, paywalls, CAPTCHA, anti-bot challenges, or private content.
- [ ] Do not merge to `main` or publish an APK until CI passes and review is complete.
