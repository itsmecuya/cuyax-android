# Change History

## 2026-11-30 — TASK-001 (Phase 0 & Phase 1 UI/Storage Foundation)
- Established CUYAX identity (`com.cuyax.app`, tagline `DOWNLOAD ANYTHING.`).
- Created native Android Kotlin + Jetpack Compose + Material 3 foundation (`app/`), Gradle version catalog (`gradle/libs.versions.toml`), bilingual string resources (`en`, `in`), and `UrlDetectorTest.kt`.
- Created modular `PlatformScraper` contract, `UrlDetector`, and `ScraperRegistry`.
- Connected `SettingsViewModel` to Jetpack `DataStore`, added adaptive `NavigationRail`, implemented `BatteryPowerMonitor` (Battery Saver + charging override), and implemented manual queue reordering + High Priority Battery Saver bypass (`CuyaxDatabase` v2).
- Added `docs/`, `config/`, `.github/workflows/android-ci.yml`, and `AI-HANDOFF/` governance files.

## 2026-11-30 — TASK-002 (Direct URL Downloader)
- Implemented real HTTP/HTTPS direct downloader engine in `app/src/main/java/com/cuyax/app/core/download/`:
  - `DirectUrlMetadata.kt`: Probe metadata models, sealed `ProbeOutcome`/`TransferResult`, RFC 5987 `Content-Disposition` & `Content-Range` parser, filename sanitization, and MIME fallback extensions.
  - `DirectDownloadClient.kt`: `OkHttpClient` `HEAD` probe with `GET Range: bytes=0-0` fallback and `8 KiB` chunked disk streaming with throttled progress callbacks, `206` HTTP Range + `If-Range` resume, `416` handling, non-Range reset, truncated connection detection, and cooperative cancellation.
  - `DownloadStoragePublisher.kt`: Staging `.part` directory, `MediaStore.Downloads` (`IS_PENDING`) publishing on API 29+, legacy `Downloads/CUYAX` + `MediaScannerConnection` + `FileProvider` URI generation on API 26–28, and `ACTION_VIEW` file launcher.
  - `DownloadNotifications.kt`, `DirectDownloadWorker.kt`, `DirectDownloadScheduler.kt`, `DownloadCancelReceiver.kt`: `WorkManager` foreground transfer service (`FOREGROUND_SERVICE_TYPE_DATA_SYNC`), cancel broadcast receiver, duplicate detection helpers, and bilingual notifications gated by `POST_NOTIFICATIONS`.
- Upgraded Room `CuyaxDatabase` to v3 (`MIGRATION_2_3`) with `DOWNLOADING` and `CANCELLED` statuses, byte progress, `supportsRange`, `eTag`, `mimeType`, `partFileName`, `localUriString`, and `workRequestId`.
- Integrated direct URL probing, priority chip, active duplicate banner, and completed re-download confirmation dialog into `HomeScreen` / `HomeViewModel` / `HomeDirectDownloadPanel`, and live progress/cancel/retry/open-file controls into `DownloadsScreen` / `DownloadsViewModel` / `DownloadHistoryRow`.
- Verified compilation (`compile_applet`) and 25 passing JVM unit tests (`gradle :app:testDebugUnitTest --info`), including 11 real TCP localhost HTTP transfer/probe/resume/error/cancel tests in `DirectDownloadClientTest.kt`.
