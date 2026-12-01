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

## 2026-12-01 — RECOVERY-002 (Restore Native Android `main` on GitHub)
- Archived older web `main` to `main-web-archive-2026-12-01` and unexpected web scaffold to `main-web-attempt-2026-12-01`.
- Restored `main` to native Android recovery commit `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342` (incorporating `PlatformScraper.kt` `normalizedString` fix `71a219f42d272798afa650d181131fe4f196dae5`).
- Added `AI-HANDOFF/MAIN_ONLY_RESUME.md` and `AI-HANDOFF/CHECKPOINTS/CURRENT_CHECKPOINT.json`.

## 2026-12-01 — RECOVERY-003 (Static Audit, CI/Lint Fixes & Handoff Reconciliation — Local Unsynced)
- Verified workspace layout, `app/build.gradle.kts` (`namespace = "com.cuyax.app"`, `applicationId = "com.cuyax.app"`), `PlatformScraper.kt` (`normalizedString` at lines 273/290/303), zero secrets in `app/src`, and absence of Gradle wrapper (`gradlew`, `gradlew.bat`, `gradle/wrapper/gradle-wrapper.properties`).
- Fixed Android Lint `[MissingPermission]` pattern in `app/src/main/java/com/cuyax/app/core/download/DownloadNotifications.kt` by inlining `Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED` directly in `postCompletionNotification` and `updateProgressNotificationIfAllowed`.
- Repaired `.github/workflows/android-ci.yml`: removed dead `web-companion-verify` Node job and configured `android-test` with JDK 17 + `gradle/actions/setup-gradle@v4` (`9.3.1`) running `:app:testDebugUnitTest`, `:app:lintDebug`, and `:app:assembleDebug` (validated YAML + Python AST across all 3 workflows).
- Updated `.gitignore` for native Android/Gradle ignores and reconciled `AI-HANDOFF/` (`HANDOFF.md`, `PROJECT_STATE.json`, `TASK_QUEUE.md`, `EVIDENCE.json`, `CHANGE_HISTORY.md`, `CURRENT_CHECKPOINT.json`, `CHECKPOINT_HISTORY.md`).
- Note: Container runs Node/Bun only (no JDK/Gradle/Android SDK and no `.git`), so Gradle builds/tests/lint remain `NOT_RUN` and these edits remain local to this workspace until synced to GitHub `main`.



## 2026-12-01 — RECOVERY-004 (RECOVERY-003 Synchronization & CI Result)
- Confirmed Google AI Studio pushed the 15-path change set to private GitHub `main` at commit `29c0c3029da0b58a45074b48ba65a784fbedb809`.
- Independently fetched all eight modified project/config/handoff files from GitHub. Seven deleted paths were Gradle cache artifacts under `.gradle/`.
- Verified Android 13+ notification permission guards in `DownloadNotifications.kt`, removal of the Node/web job from `android-ci.yml`, and Android build-output exclusions in `.gitignore`.
- Push-triggered GitHub Actions run `46539089912` failed. Job log retrieval was unavailable through the connected GitHub interface, so the failure cause is not asserted.
- Project uses AGP `8.7.3`; official Android docs list Gradle `8.9` as the minimum required version for AGP 8.7. Workflow currently provisions Gradle `9.3.1`; compatibility needs validation.
- No Android Gradle tests/lint/build, release build, or physical device test has been verified on this commit.

## 2026-12-01 — SCRAPER-EXPANSION-001 (Experimental Public Media Adapters)
- Added Reddit public post JSON extraction for public video, image, and gallery media; no private or removed content access.
- Added a conservative Open Graph/Twitter metadata adapter for Instagram, Facebook, X, Pinterest, Threads, and Pixiv public preview images. It accepts only direct HTTPS media URLs with recognized file extensions and rejects challenge pages.
- Added Bandcamp public `data-tralbum` MP3 stream extraction. Only publicly exposed stream URLs are used; purchase-gated tracks are not unlocked.
- Added unit tests for Reddit parsing, Open Graph direct-media validation/challenge handling, Bandcamp public MP3 parsing, and registry status honesty.
- All new adapters remain `EXPERIMENTAL`; live endpoint and physical-device end-to-end verification is pending. Seven platforms remain `NOT_IMPLEMENTED`.
- Work is isolated on `feature/reddit-public-scraper` in draft PR #1; no merge to `main` and no public release.

## 2026-12-01 — SCRAPER-EXPANSION-001 (Apple Music Preview & Bilibili Public MP4)
- Added Apple Music official iTunes Lookup integration for public preview clips only. Full subscription/DRM tracks are never retrieved.
- Added Bilibili anonymous public metadata and single-file MP4 extraction using public metadata/playurl endpoints. Login-gated qualities and DASH stream merging remain unsupported.
- Added unit tests for official preview URL validation, Bilibili page-part metadata, direct MP4/CDN validation, and restricted/unavailable stream handling.
- Both adapters remain `EXPERIMENTAL`; live endpoint and physical-device verification is pending.


## 2026-12-01 — SCRAPER-EXPANSION-001 CI checkpoint and capability audit
- GitHub Actions run `46704573440` passed unit tests, Android lint, and debug APK assembly on PR merge SHA `28a5496d` (head `5f4e8783`). Artifact `CUYAX-debug-APK` ID `15518285899` uploaded successfully.
- Static audit found several capability flags overstated what the adapters actually return. Updated the catalog: Open Graph adapters no longer claim collection or quality selection; Reddit no longer claims audio or quality selection; Bilibili no longer claims audio or quality selection; Pixiv no longer claims collection. Facebook image support is now accurately represented.
- Latest code commit `af23f149` requires a fresh CI run. All adapters remain EXPERIMENTAL pending live endpoint and physical-device end-to-end validation; YouTube, Spotify, Douyin, RedNote, and TeraBox remain NOT_IMPLEMENTED.
