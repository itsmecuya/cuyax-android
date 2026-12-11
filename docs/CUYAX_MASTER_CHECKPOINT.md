# CUYAX Master Execution Checkpoint

- **Product**: CUYAX Android Scraper Downloader (`com.cuyax.app`, Java package `com.mori.downloader`)
- **Version**: `1.0.0` (`versionCode: 35`, `minSdk: 24`)
- **Pinned Release Signing Cert SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Upstream Baseline**: `coflyn/Mori` (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`, `GPL-3.0-or-later`)
- **Checkpoint Date**: `2026-12-10`

---

## 1. Completed Scope in AI Studio Workspace

1. **Settings DOM Integrity & Baseline Preservation**
   - Preserved `docs/backups/public-index.html.pre-settings-fix.bak`.
   - Verified all 11 `.settings-sub-page` panels are direct children of `#settingsPage`, with `#settingsNetwork` cleanly closed before `#settingsDiagnostics`.
   - Regression test `test/settings_dom_hierarchy.test.mjs` passes.

2. **Branding, Adaptive System Theme & Visual Polish**
   - Configured `"system"` theme mode as default alongside `"light"` and `"dark"` via `#themeModeSelect`.
   - Enforced WCAG AA accent contrast (`#e02c84` in light mode, `#ff4fa3` in dark mode) on `#0B090D` Obsidian surfaces, preserving `public/assets/cuyax-mark.svg` and the `CUYA` mascot (`public/js/modules/companion.js`).

3. **Smart Queue, Intents, 18-Platform Detection & Redacted Diagnostics**
   - Added `SUPPORTED_PLATFORM_RULES` and `detectSupportedPlatform` covering all 18 verified platforms (`public/js/utils/urlUtils.js`).
   - Built persistent `downloadQueue` (`public/js/downloader/queueManager.js`) supporting duplicate checks, pause/resume/retry/cancel, interrupted-task recovery as `paused`, and live speed/ETA telemetry.
   - Updated silent clipboard handling (`public/js/modules/intents.js`) with explicit blocking checks including `#cuyaxSplash`, `#qrisZoomOverlay`, `#communityWelcomeOverlay`, and `#updateModalOverlay`.
   - Added `redactSensitiveText` and 20 non-opaque connectivity/endpoint probes in `public/js/modules/settings/diagnostics.js`.

4. **Verified Official Auto-Update System (Manifest, Web UI & Android Native Bridge)**
   - Created `/latest.json` and `/distribution/latest.json.template` pinned to `com.cuyax.app` and `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`.
   - Hardened `public/js/modules/core.js` and `public/js/modules/update.js` with strict HTTPS allowlists (`raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json`, `api.github.com/repos/itsmecuya/CUYAX/releases/latest`, `github.com/itsmecuya/CUYAX/releases/*`, GitHub release CDN hosts), draft/prerelease exclusion, 12-hour auto-check cooldown, per-`versionCode` snooze, and safe DOM release-note rendering.
   - Added `android.permission.REQUEST_INSTALL_PACKAGES` in `android/app/src/main/AndroidManifest.xml` and `canRequestPackageInstalls()`, `openUnknownSourcesSettings()`, and `installVerifiedApkUpdate(...)` in `android/app/src/main/java/com/mori/downloader/MainActivity.java` enforcing HTTPS redirect host checks, 200 MB size cap, SHA-256 digest verification, package ID check, downgrade rejection, signing certificate pinning, and `FileProvider` `Intent.ACTION_VIEW` handoff (zero Play Protect bypass text).

5. **Community Welcome Modal, Startup Sequencing, Docs & Distribution Packet**
   - Added `#communityWelcomeOverlay` and `#updateModalOverlay` outside `#settingsPage` without inline JS handlers.
   - Created `public/js/modules/communityWelcome.js` (`cuyax_hide_community_welcome` persistence, WhatsApp Channel and Community Group links, SVG `<defs>` ID isolation).
   - Coordinated sequential startup in `public/js/app.js`: Splash -> Community Welcome -> User Guide -> Startup Update Check -> Clipboard Paste.
   - Created `docs/ARCHITECTURE.md`, `docs/PRIVACY.md`, `docs/UPDATE_SYSTEM.md`, `docs/REPOSITORY_URL_AUDIT.md`, `docs/SCREENSHOT_MANIFEST.md`, and `/distribution/` release & Developer Hub artifacts.

---

## 2. Canonical Repository Separation

| Repository | Canonical Purpose |
|---|---|
| `Adminpapsky/cuyax-android` | Private source repository and primary development |
| `itsmecuya/cuyax` | Official update feed (`latest.json`) and version metadata |
| `itsmecuya/CUYAX` | Public distribution, docs, GitHub Releases, and signed APK assets |
| `itsmecuya/itsme-cuya-developer-hub` | Developer Hub source (`https://itsme-cuya-hub.vercel.app`) |

Legacy/forbidden slug `itsme-cuya/cuyax` is absent from all active code, manifests, workflows, and public documentation (verified via `grep`; remaining mentions are strictly negative unit-test assertions and audit warnings).

---

## 3. Verified Checks in Container

| Check | Result | Notes |
|---|---|---|
| `npm test` (`node test/runner.js`) | **PASS (`exit 0`)** | All **22/22** test modules passed, including `settings_dom_hierarchy.test.mjs`, `update_system.test.mjs`, and `queue_and_diagnostics.test.mjs`. |
| `npm run lint` | **PASS (`exit 0`)** | Core `server.js` and primary JS entry modules pass `node --check`. |
| Non-vendor `public/js/**/*.js` syntax check | **PASS (`exit 0`)** | `ALL_JS_OK`. |
| `npm run check:scrapers` | **PASS (`exit 0`)** | `bundle.js matches src-scrapers/` and `bundle.js.sig is valid`. |
| Scraper provenance | **UNMODIFIED** | `src-scrapers/*` and `public/js/scrapers/bundle.js` untouched. |

---

## 4. Blocked Items & Manual Release Gate

- **Live Headless Browser Runtime / Console / Real Screenshots**: **`BLOCKED`** — Container lacks Chromium/Playwright binaries. Interactive visual testing and screenshot capture for `distribution/screenshots/` must be run locally or on a device/emulator (`docs/SCREENSHOT_MANIFEST.md`).
- **Android APK/AAB Build & Signing**: **`BLOCKED`** — Prohibited by Release Safety in this workspace; must run inside CI / maintainer environment with release keystore secrets.
- **GitHub Sync & Release Publication**: **`BLOCKED`** — No `.git` directory or GitHub credentials in `/app/applet`; workspace has **not** been pushed to GitHub.
