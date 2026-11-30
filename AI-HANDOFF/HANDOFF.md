# CUYAX Handoff Summary

## Current State

- **Completed:** `TASK-001` (Phase 0 + Phase 1 UI/Settings/Battery Saver/Queue), `TASK-002` (Direct URL Downloader), `TASK-003` (Scraper Framework Foundation), `TASK-004` (TikTok Scraper Integration — `EXPERIMENTAL`), `TASK-004A` (Debug APK Verification Build Ready), `TASK-004A-B` (GitHub Actions Manual Debug APK Workflow), and `TASK-005` Read-Only Foundation Audit (`KEEP CUYAX` vs `coflyn/Mori`).
- **Namespace / Package ID:** `com.cuyax.app` (base `applicationId = "com.aistudio.cuyax.kzmprt"`, debug APK `applicationId = "com.aistudio.cuyax.kzmprt.debug"`, `versionCode = 1`, `versionName = "0.1.0-alpha"`)
- **Debug APK Artifact (`TASK-004A`):**
  - Paths: `app/build/outputs/apk/debug/app-debug.apk` (also mirrored at `.build-outputs/app-debug.apk`)
  - Size: `19,722,169` bytes
  - SHA-256: `8d2574c86d51d7f9c89310f0482eb6cb151ff0fe6596ec2850f31ecbb6bc4352`
  - Signing: Standard debug keystore (`/root/.android/debug.keystore`, alias `AndroidDebugKey`, cert SHA-256 `D1:07:2B:45:D1:30:3E:DB:5F:FE:FB:F1:30:AB:5A:28:0D:F6:0C:74:8F:50:89:68:8A:9E:A8:43:CF:55:39:A9`); zero embedded API keys/secrets verified.
- **GitHub Actions Manual Debug APK Workflow (`TASK-004A-B`):**
  - File: `.github/workflows/android-debug-apk.yml` (`CUYAX Android Debug APK`, `workflow_dispatch` manual trigger only).
  - Pipeline: Checks out repository -> sets up Temurin JDK 17 + Gradle 9.3.1 -> uses `./gradlew` if present or falls back to `gradle` -> runs `:app:testDebugUnitTest --no-daemon` first (stops and skips upload if tests fail) -> runs `:app:assembleDebug --no-daemon` -> verifies `app/build/outputs/apk/debug/app-debug.apk` exists -> computes size, SHA-256, package ID, and version into `build-metadata.json` / `build-metadata.txt` + GitHub Step Summary -> uploads artifact `CUYAX-debug-APK` via `actions/upload-artifact@v4`.
  - **Cara Menjalankan & Mengunduh APK di GitHub Actions:**
    1. Buka repository `cuyax-android` di GitHub setelah perubahan disinkronkan/di-push oleh pemilik repo.
    2. Masuk ke tab **Actions** -> pilih workflow **CUYAX Android Debug APK** di panel kiri.
    3. Klik **Run workflow**, pilih branch utama (mis. `main`), isi catatan opsional (`run_reason`), lalu klik **Run workflow**.
    4. Setelah status run hijau (seluruh unit test lulus dan APK selesai dibangun), buka halaman run tersebut, gulir ke bagian **Artifacts**, lalu klik **`CUYAX-debug-APK`** untuk mengunduh arsip ZIP berisi `app-debug.apk`, `output-metadata.json`, `build-metadata.json`, dan `build-metadata.txt`.
    5. Ekstrak file ZIP dan pasang `app-debug.apk` di perangkat Android (atau verifikasi integritas dengan mencocokkan SHA-256 pada `build-metadata.txt`).
- **Scraper Framework Foundation (`TASK-003`):**
  - **Modular Registry (`ScraperRegistry`):** Dynamic `register` / `registerAll` / `unregister` / `findScraper` / `descriptors` / `healthReport` per platform without monolithic branching.
  - **Common Contract (`PlatformScraper` + `PlatformExtractionAdapter`):** Supports `canHandle(url)`, `extract(url)`, URL validation, `ExtractionProcessStatus`, `ScraperCapabilities`, `PlatformStatus` (`AVAILABLE`, `PARTIAL`, `UNAVAILABLE`, `EXPERIMENTAL`, `NOT_IMPLEMENTED`), `ExtractionResult`, `MediaVariant`, and typed `ExtractionError` (`InvalidUrl`, `UnsupportedPlatform`, `NoMatchingScraper`, `NotYetImplemented`, `NetworkFailure`, `Timeout`, `EmptyResult`, `RestrictedContent`).
  - **Shared HTTP Abstraction (`ScraperHttpClient`):** OkHttp-based public GET client with header profiles, timeout mapping (`SocketTimeoutException` -> `Timeout`), and `401`/`403`/`451` restriction mapping (`RestrictedContent`). Zero secrets, zero DRM bypass.
  - **Extraction Engine (`ExtractionEngine`):** Routes direct HTTP/HTTPS URLs to Direct URL Downloader, executes implemented scrapers with coroutine timeout + error guards, converts empty variant lists into `EmptyResult`, and bridges valid extracted `MediaVariant`s to Room + `WorkManager` via `DirectDownloadEnqueueBridge` (`RoomDirectDownloadBridge`).
  - **Remaining 15 Roadmap Platform Adapters (`TargetPlatformCatalog`):** Instagram, YouTube, Facebook, X/Twitter, Spotify, Apple Music, Pinterest, Threads, Reddit, Bilibili, Pixiv, Douyin, RedNote/Xiaohongshu, Bandcamp, and TeraBox remain registered cleanly as `RoadmapPlatformStubAdapter` with `PlatformStatus.NOT_IMPLEMENTED` (zero fake media results).
- **TikTok Scraper Integration (`TASK-004` — Status: `EXPERIMENTAL`):**
  - **URL Detection (`TikTokUrlParser`):** Validates official `tiktok.com`, `www.tiktok.com`, `m.tiktok.com`, `vt.tiktok.com`, `vm.tiktok.com` video (`/video/<id>`), photo (`/photo/<id>`), `/v/<id>`, `/embed/v2/<id>`, and shortlink (`/t/<code>` or `vt`/`vm`) paths while rejecting spoofed domains (`tiktok.com.evil.com`, `tikwm.com`) and non-media pages (`/`, `/login`, `/@user`).
  - **Safe Redirect Resolution (`TikTokRedirectResolver`):** Hop-bounded (`maxHops = 5`) manual redirect follower (`followRedirects(false)`) checking every `Location` hop against `isAllowedTikTokHost` so untrusted external redirects are blocked as `RestrictedContent`.
  - **Public Metadata & Stream Parsing (`TikTokJsonReader`, `TikTokMetadataParser`, `TikTokScraper`):** Zero-dependency RFC-8259 JSON reader + Jsoup parser reading `__UNIVERSAL_DATA_FOR_REHYDRATION__`, `SIGI_STATE`, OpenGraph tags, and official TikTok `oEmbed` metadata supplement; explicitly returns `RestrictedContent` on CAPTCHA/anti-bot pages and informative `EmptyResult` on metadata-only pages without fabricating media URLs.
  - **Downloader & UI Integration:** `DirectDownloadClient`/`DirectDownloadWorker` attach safe `Referer: https://www.tiktok.com/` headers only for trusted TikTok CDN hosts (`TikTokScraper.cdnRequestHeadersForUrl`); `HomeExtractionPanel`/`HomeScreen` render thumbnail previews, creator, audio metadata, variant quality/resolution/bitrate cards, High Priority toggle, `POST_NOTIFICATIONS` permission check, and error states.
  - **Honest Status Note:** Marked `PlatformStatus.EXPERIMENTAL` because physical Android device & live external `tiktok.com` testing will be performed by the user after installing the debug APK.
- **Foundation Adoption Audit (`TASK-005` — Read-Only):**
  - Audited `coflyn/Mori` (`v4.7.0`, `GPL-3.0-or-later`, CapacitorJS WebView + Node.js) vs CUYAX (`v0.1.0-alpha`, native Kotlin/Compose/Room/WorkManager/OkHttp `206`).
  - Decision: **`KEEP CUYAX`** — retain CUYAX's native foundation, avoid copying GPL-3.0 code (`AI_RULES.md` #2) or inheriting third-party web-wrapper fragility (`TikTokIO`, `SnapSave`, `ytmp3.gl`), and continue the native roadmap (`TASK-004B` device verification -> Phase 4/5/6/8).

## Next Recommended Action

1. Sinkronkan/push perubahan ke repository GitHub utama atas persetujuan pemilik, lalu jalankan workflow manual **CUYAX Android Debug APK** dari tab **Actions** dan unduh artifact **`CUYAX-debug-APK`**.
2. Pasang `app-debug.apk` di perangkat Android fisik untuk menguji tautan TikTok publik, `POST_NOTIFICATIONS`, notifikasi `WorkManager`, dan hasil `MediaStore.Downloads`, lalu laporkan hasilnya untuk menentukan pembaruan status `TikTok` (`TASK-004B`) sebelum melanjutkan implementasi scraper publik & queue/tools native CUYAX berikutnya.
