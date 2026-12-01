# CUYAX Handoff Summary

## Current State (`RECOVERY-004` — RECOVERY-003 Synced; CI Failure Under Diagnosis)

- **Repository & Active Branch:** `https://github.com/itsme-cuya/cuyax-android`, branch `main` (restored Android source commit `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342`, incorporating `PlatformScraper.kt` fix `71a219f42d272798afa650d181131fe4f196dae5`). Archived web branches: `main-web-archive-2026-12-01` and `main-web-attempt-2026-12-01`. Preserved recovery branch: `android-recovery`.
- **Namespace / Package ID (`app/build.gradle.kts`):** `namespace = "com.cuyax.app"`, `defaultConfig.applicationId = "com.cuyax.app"`, `minSdk = 26`, `targetSdk = 35`, `versionCode = 1`, `versionName = "0.1.0-alpha"`, Java `17`.
  - Release builds use `com.cuyax.app` (signed only when `CUYAX_RELEASE_KEYSTORE_PATH`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, and `CUYAX_RELEASE_KEY_PASSWORD` are all provided).
  - Debug builds append `.debug` (`com.cuyax.app.debug`) for engineering diagnostics only.
  - *Historical note:* Pre-recovery `TASK-004A` documentation referenced an earlier AI Studio ID `com.aistudio.cuyax.kzmprt(.debug)`; `app/build.gradle.kts` on `main` uses `com.cuyax.app` exclusively.
- **Current Build / Test / Lint Verification Status (`NOT VERIFIED / NOT RUN` on current HEAD + local edits):**
  - This AI Studio workspace container currently runs Node/Bun only (no JDK, no Gradle binary, no Android SDK, no ADB, and no `.git` metadata).
  - Gradle configuration, `:app:testDebugUnitTest`, `:app:lintDebug`, `:app:assembleDebug`, `:app:assembleRelease`, and physical-device tests are **NOT RUN** on commit `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342` or local `RECOVERY-003` edits. Do not cite pre-recovery `37/37` test runs or historical APKs as proof for current `main`.
  - The reported `RECOVERY-003` changes are now synchronized to GitHub `main` at commit `29c0c3029da0b58a45074b48ba65a784fbedb809`.
- **Gradle & Wrapper Status:**
  - `gradle/libs.versions.toml`: AGP `8.7.3`, Kotlin `2.0.21`, KSP `2.0.21-1.0.27`, Compose BOM `2024.12.01`, OkHttp `4.12.0`, Jsoup `1.18.3`, WorkManager `2.10.0`, Room `2.6.1`, DataStore `1.1.1`.
  - Confirmed absent: `./gradlew`, `gradlew.bat`, and `gradle/wrapper/gradle-wrapper.properties`. Do not invoke `./gradlew` unless generated locally via `gradle wrapper --gradle-version 9.3.1` and committed cleanly.
- **GitHub Actions Workflows:**
  - `.github/workflows/android-ci.yml` (`CUYAX CI`): Repaired in `RECOVERY-003` by removing the broken Node `web-companion-verify` job and configuring `android-test` with Temurin JDK 17 + `gradle/actions/setup-gradle@v4` (`9.3.1`) running `:app:testDebugUnitTest`, `:app:lintDebug`, and `:app:assembleDebug` (push-triggered run `46539089912` completed with failure; root cause not confirmed).
  - `.github/workflows/android-debug-apk.yml` (`CUYAX Android Debug APK`): Manual `workflow_dispatch` workflow uploading `CUYAX-debug-APK` (pending execution on current `main`).
  - `.github/workflows/android-release-apk.yml` (`CUYAX Android Signed Release Build`): Manual `workflow_dispatch` workflow requiring GitHub Secrets `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD` (never falls back to debug signing).
- **Historical Baseline Completed (`TASK-001`..`TASK-005` Audit — Pre-Recovery Baseline):**
  - `TASK-001`: Phase 0 + Phase 1 UI/DataStore Settings/Adaptive `NavigationRail`/Battery Saver monitor & Queue Ordering (`CuyaxDatabase` v2).
  - `TASK-002`: Direct HTTP/HTTPS Downloader (`OkHttp` streaming to `.part` files, `HEAD` + `Range: bytes=0-0` probe, HTTP `206` resume, `WorkManager` foreground notifications, `MediaStore.Downloads` publishing, `CuyaxDatabase` v3).
  - `TASK-003`: Modular `ScraperRegistry`, `PlatformStatus` (5 states), `ScraperHttpClient`, `ExtractionEngine`, `DirectDownloadEnqueueBridge`, 15 roadmap `NOT_IMPLEMENTED` adapters.
  - `TASK-004`: TikTok public scraper (`TikTokUrlParser`, `TikTokRedirectResolver`, `TikTokJsonReader`, `TikTokMetadataParser`, `TikTokSessionCookies`, `TikTokDiagnostics`, `TikTokScraper` — **`EXPERIMENTAL`**).
    - *Honest Status Note:* Prior live-device testing accepted a TikTok URL but failed with `No downloadable public TikTok media metadata was found on this page`. Local TCP fixture tests do not prove live extraction; keep `EXPERIMENTAL` until real end-to-end device verification passes.
  - `TASK-004A` / `TASK-004A-B`: Historical pre-recovery debug APK (`19,722,169` bytes, SHA-256 `8d2574c86d51d7f9c89310f0482eb6cb151ff0fe6596ec2850f31ecbb6bc4352`) and manual debug APK workflow. Historical artifact only — requires fresh CI/Gradle build on current `main`.
  - `TASK-005-AUDIT` (Read-Only): Evaluated `coflyn/Mori` (`GPL-3.0-or-later`) vs CUYAX -> **`KEEP CUYAX`**.
- **Static Lint Fix Applied in `RECOVERY-003` (`DownloadNotifications.kt`):**
  - Inlined `Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED` directly inside `postCompletionNotification` and `updateProgressNotificationIfAllowed` to resolve the Android Lint `[MissingPermission]` checks on `NotificationManagerCompat.notify(...)`. Requires `:app:lintDebug` confirmation.

## Next Recommended Action (`RECOVERY-005` / CI Diagnosis & Toolchain Validation)

1. Diagnose failed GitHub Actions run `https://github.com/itsme-cuya/cuyax-android/actions/runs/46539089912`. The connected GitHub interface did not provide job logs (404); do not guess the failure cause.
2. Validate toolchain compatibility before rerunning CI: project uses AGP `8.7.3`; official Android docs list Gradle `8.9` as the minimum for AGP `8.7`, while current workflow selects Gradle `9.3.1`. Confirm Kotlin/KSP compatibility and use job logs to identify the actual failure.
3. After the failure cause and toolchain are resolved, rerun CI and verify unit tests, lint, and debug assembly. Do not treat a failed run as a passing build. Optional (if a wrapper is later generated): jalankan `gradle wrapper --gradle-version 9.3.1` di environment yang memiliki Gradle 9.3.1 terpasang dan commit file wrapper ke `main`.
4. Setelah build & lint hijau, lanjutkan `TASK-004B` (uji tautan TikTok publik pada perangkat fisik Redmi Note 8 Pro Android 13) dan tugas roadmap berikutnya (`TASK-005` WorkManager/Room multi-slot, `TASK-006` local-first tools).

## Active Public Scraper Expansion (2026-12-01)

- Work is isolated on `feature/reddit-public-scraper`; draft PR: https://github.com/itsme-cuya/cuyax-android/pull/1. `main` has not been changed by this feature branch.
- Experimental adapters now exist for TikTok, Reddit, Instagram, Facebook, X, Pinterest, Threads, Pixiv (public preview images only), Bandcamp (publicly exposed MP3 stream URLs only), Apple Music (official iTunes preview clips only), and Bilibili (anonymous public single-file MP4 only).
- Instagram/Facebook/X/Pinterest/Threads/Pixiv use conservative Open Graph/Twitter metadata and accept only direct HTTPS media URLs with recognized file extensions. Reddit uses public post JSON. Bandcamp uses public `data-tralbum` MP3 stream metadata.
- Five platforms remain `NOT_IMPLEMENTED`: YouTube, Spotify, Douyin, RedNote/Xiaohongshu, and TeraBox.
- Latest known CI before the Bandcamp/Open Graph test additions found one stale expected remaining-platform count; that assertion was corrected. CI run #46704573440 passed unit tests, Android lint, and debug APK assembly on commit `5f4e8783`. Adapter capability flags were subsequently tightened in `af23f149`; the new head requires a fresh CI run. Apple Music previews use Apple's public iTunes Lookup API; Bilibili is limited to anonymous low-resolution single-file MP4 and does not merge DASH streams.
- Do not merge or publish until CI passes. Do not mark any new adapter production-ready before live public URL and physical-device end-to-end verification.
- Safety boundary: public content only. No DRM, purchase/paywall, login-wall, private-content, CAPTCHA, or anti-bot bypass.


## Latest verification checkpoint

- CI run #46704573440 passed `:app:testDebugUnitTest`, `:app:lintDebug`, and `:app:assembleDebug` for commit `5f4e8783`.
- Artifact `CUYAX-debug-APK` (ID `15518285899`) is available until 2026-12-08; it predates the capability-flag correction commit `af23f149`, so wait for the new head's CI artifact before device-testing the corrected build.
- Latest source commit: `af23f14978421f0529026c2dc7ce7af1ade13a15`. All 11 experimental adapters remain unverified against live endpoints and on-device; five roadmap platforms remain `NOT_IMPLEMENTED`.


## Current authoritative checkpoint — 2026-12-02

- Active implementation branch: `feature/reddit-public-scraper`; latest PR head: `4e7871f7d62dd21da4f894454e34037105b805f0`. `main` remains unchanged at `26fcf46acb3c93ee99d5d70a760dd32445992660`.
- Latest CI run #46707180469 **PASSED** unit tests, Android lint, debug APK assembly, checksum generation, and artifact upload. Artifact ID `15520530962`, `CUYAX-debug-APK`, 18,991,618 bytes, SHA-256 `546a65b7a8e0cb2a020561b25b4b71bb7a7371cb901522c3b6a22065dd282c4b`. [Download artifact](https://github.com/itsme-cuya/cuyax-android/actions/runs/46707180469/artifacts/15520530962).
- Toolchain actually used: AGP `8.7.2`, Kotlin `2.1.20`, KSP `2.1.20-1.0.32`, JDK `17`, Gradle `8.12.1`; no Gradle wrapper is committed, CI uses provisioned Gradle.
- Current source verification is CI-only. No live platform URL endpoint verification or physical-device test has been performed for the new adapters. Keep all 11 adapters `EXPERIMENTAL`; YouTube, Spotify, Douyin, RedNote/Xiaohongshu and TeraBox remain `NOT_IMPLEMENTED`.
- Do not merge PR #1, publish a release, or claim platform success before live URL → metadata → direct media download → saved/playable file is verified on device. Keep the no-bypass safety boundaries.
