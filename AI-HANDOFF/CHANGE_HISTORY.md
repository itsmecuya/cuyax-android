# Change History

## 2026-11-30 — TASK-001 (Phase 0 & Phase 1 UI/Storage Foundation)
- Established CUYAX identity (`com.cuyax.app`, tagline `DOWNLOAD ANYTHING.`).
- Created native Android Kotlin + Jetpack Compose + Material 3 foundation (`app/`), Gradle version catalog (`gradle/libs.versions.toml`), bilingual string resources (`en`, `in`), and `UrlDetectorTest.kt`.
- Created modular `PlatformScraper` contract, `UrlDetector`, and `ScraperRegistry`.
- Connected `SettingsViewModel` to Jetpack `DataStore`, added adaptive `NavigationRail`, implemented `BatteryPowerMonitor` (Battery Saver + charging override), and implemented manual queue reordering + High Priority Battery Saver bypass (`CuyaxDatabase` v2).
- Added `docs/`, `config/`, `.github/workflows/android-ci.yml`, and `AI-HANDOFF/` governance files.

## 2026-11-30 — TASK-002 (Direct URL Downloader)
- Implemented real HTTP/HTTPS direct downloader engine in `app/src/main/java/com/cuyax/app/core/download/` (`DirectUrlMetadata`, `DirectDownloadClient`, `DownloadStoragePublisher`, `DownloadNotifications`, `DirectDownloadWorker`, `DirectDownloadScheduler`, `DownloadCancelReceiver`), upgraded Room `CuyaxDatabase` to v3, integrated into `HomeScreen`/`DownloadsScreen`, and verified with 11 real TCP localhost HTTP download tests.

## 2026-11-30 — TASK-003 (Scraper Framework Foundation)
- Expanded `app/src/main/java/com/cuyax/app/scraper/contract/PlatformScraper.kt` with `PlatformStatus` (`AVAILABLE`, `PARTIAL`, `UNAVAILABLE`, `EXPERIMENTAL`, `NOT_IMPLEMENTED`), `ExtractionProcessStatus`, `ScraperCapabilities`, `ScraperDescriptor`, typed `ExtractionError` cases (`Timeout`, `EmptyResult`, `NoMatchingScraper`, `RestrictedContent`, `NetworkFailure`, `InvalidUrl`, `NotYetImplemented`, `UnsupportedPlatform`), and dynamic `ScraperRegistry`.
- Added `app/src/main/java/com/cuyax/app/scraper/http/ScraperHttpClient.kt` for shared OkHttp public GET requests, header profiles, timeout mapping, and HTTP `401`/`403`/`451` restriction detection.
- Added `app/src/main/java/com/cuyax/app/scraper/platform/TargetPlatformAdapters.kt` registering modular `RoadmapPlatformStubAdapter` definitions for all 16 roadmap platforms (`TikTok`, `Instagram`, `YouTube`, `Facebook`, `X/Twitter`, `Spotify`, `Apple Music`, `Pinterest`, `Threads`, `Reddit`, `Bilibili`, `Pixiv`, `Douyin`, `RedNote/Xiaohongshu`, `Bandcamp`, `TeraBox`) with honest `NOT_IMPLEMENTED` status.
- Added `app/src/main/java/com/cuyax/app/scraper/engine/ExtractionEngine.kt` with `DirectDownloadEnqueueBridge` / `RoomDirectDownloadBridge` integrating extracted `MediaVariant`s directly into the Room + WorkManager Direct URL Downloader queue.
- Integrated `ExtractionEngine`, `HomePlatformExtractionPanel`, shared `HomeDownloadLaunchFeedback`, and 5-state `PlatformStatusBadge` into `CuyaxApplication`, `HomeViewModel`, and `HomeScreen`.
- Added `ScraperFrameworkTest.kt` (7 tests) and verified full APK compilation (`compile_applet`) plus 32/32 passing JVM unit tests (`gradle :app:testDebugUnitTest --info`).

## 2026-11-30 — TASK-004 (TikTok Scraper Integration — EXPERIMENTAL)
- Added modular TikTok scraper package `app/src/main/java/com/cuyax/app/scraper/platform/tiktok/` (`TikTokUrlParser`, `TikTokJsonReader`, `TikTokRedirectResolver`, `TikTokMetadataParser`, `TikTokScraper`) with strict official-domain validation, hop-bounded redirect host verification, pure-Kotlin RFC-8259 hydration/oEmbed JSON parsing, CAPTCHA challenge detection, and zero fabricated media URLs.
- Registered `TikTokScraper` (`PlatformStatus.EXPERIMENTAL`) in `TargetPlatformCatalog` while keeping all other 15 roadmap platforms untouched at `PlatformStatus.NOT_IMPLEMENTED`.
- Extended `DirectDownloadClient` and `DirectDownloadWorker` with safe `requestHeaders` support (`TikTokScraper.cdnRequestHeadersForUrl` supplying `Referer: https://www.tiktok.com/` only for verified TikTok CDN hosts).
- Updated `HomeExtractionPanel` and `HomeScreen` with thumbnail previews, audio metadata, variant quality/resolution/bitrate cards, High Priority toggle, and `POST_NOTIFICATIONS` permission checks prior to variant queueing.
- Added `TikTokScraperTest.kt` (5 tests) and updated `ScraperFrameworkTest.kt`; verified `compile_applet` APK compilation and 37/37 passing JVM unit tests (`gradle :app:testDebugUnitTest --info`).

## 2026-11-30 — TASK-004A (TikTok Android Device Verification — APK Preparation)
- Built real debug APK via `gradle :app:assembleDebug` (`app/build/outputs/apk/debug/app-debug.apk` and `.build-outputs/app-debug.apk`, size `19,722,169` bytes, SHA-256 `8d2574c86d51d7f9c89310f0482eb6cb151ff0fe6596ec2850f31ecbb6bc4352`).
- Re-executed full unit test suite (`gradle :app:testDebugUnitTest --rerun-tasks`) with 37/37 passing tests, verified debug signing (`gradle :app:signingReport`), verified `com.aistudio.cuyax.kzmprt.debug` (`com.cuyax.app` namespace, `versionCode = 1`, `versionName = "0.1.0-alpha"`), and confirmed zero embedded secrets in `app/src`.

## 2026-11-30 — TASK-004A-B (GitHub Actions Android APK Artifact)
- Added `.github/workflows/android-debug-apk.yml` triggered manually via `workflow_dispatch` to run `:app:testDebugUnitTest` (gating upload on test success), build `:app:assembleDebug`, verify `app/build/outputs/apk/debug/app-debug.apk`, compute size/SHA-256/package ID/version metadata (`build-metadata.json`, `build-metadata.txt`, `$GITHUB_STEP_SUMMARY`), and upload artifact `CUYAX-debug-APK` via `actions/upload-artifact@v4`.
- Updated `AI-HANDOFF` documentation with GitHub Actions execution and artifact download instructions.

## 2026-11-30 — TASK-005 (CUYAX vs MORI Foundation Adoption Audit — READ-ONLY)
- Conducted strict read-only technical, architectural, and GPL-3.0-or-later legal audit comparing CUYAX (`v0.1.0-alpha`, native Kotlin/Compose/Room/WorkManager/OkHttp) against `coflyn/Mori` (`v4.7.0`, CapacitorJS WebView + Node.js CLI, `GPL-3.0-or-later`).
- No source code, Gradle configuration, dependencies, signing configs, or feature implementation statuses were modified.
- Concluded **Strategy A (`KEEP CUYAX`)**: preserve native Kotlin/Jetpack Compose foundation, avoid GPL-3.0 copyleft contagion (`AI_RULES.md` #2 & #8) and third-party web-wrapper fragility (`TikTokIO`, `SnapSave`, `ytmp3.gl`), and continue CUYAX roadmap execution cleanly.

