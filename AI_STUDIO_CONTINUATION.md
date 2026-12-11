# AI Studio Continuation & Release Handoff Guide — CUYAX

This file summarizes the verified state of the `/app/applet` workspace and exact manual steps required after exporting or syncing changes to the official CUYAX GitHub repositories.

---

## 1. Current Workspace Readiness

- **App Identity**: `CUYAX Android Scraper Downloader` (`com.cuyax.app`, Java namespace `com.mori.downloader`, `versionName: "1.0.0"`, `versionCode: 35`)
- **Automated Verification (`PASS`)**:
  - `npm test` — 22/22 test modules pass (`exit 0`)
  - `npm run lint` — pass (`exit 0`)
  - `npm run check:scrapers` — pass (`bundle.js` & `bundle.js.sig` intact)
  - Non-vendor `public/js/**/*.js` `node --check` — pass (`ALL_JS_OK`)
- **Not Executed / Blocked in Container**:
  - Real Chromium browser DOM interaction, DevTools console capture, and real device/emulator screenshots (`distribution/screenshots/`).
  - Android Gradle release APK/AAB compilation and APK signing.
  - Git commit/push and GitHub Release publishing (no `.git` or GitHub credentials inside AI Studio container).

---

## 2. Official Repository Mapping

1. **`Adminpapsky/cuyax-android`** (Private Source)
   - Sync updated workspace files carefully via `git diff` against `origin/main` (do not overwrite CI secrets/keystores or drop `package-lock.json` if managed on `main`).
   - Run `npm ci && npm test && npm run lint && npm run check:scrapers`.
2. **`itsmecuya/CUYAX`** (Public Distribution & GitHub Releases)
   - Sync public documentation, `distribution/docs/*`, and captured `distribution/screenshots/*`.
   - Build & sign release APK in authorized Android build environment (verifying certificate SHA-256 matches `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`).
   - Publish GitHub Release tag (e.g., `v1.0.0` or next release `v1.0.1`) with signed APK asset and record its lowercase SHA-256 digest.
3. **`itsmecuya/cuyax`** (Official Update Feed)
   - Update `latest.json` from `distribution/latest.json.template` (and root `latest.json` on release commits) with the exact published HTTPS `apkUrl` on `github.com/itsmecuya/CUYAX/releases/download/...`, lowercase 64-hex `sha256`, `versionCode`, `versionName`, and `publishedAt` ISO-8601 timestamp.
4. **`itsmecuya/itsme-cuya-developer-hub`** (`https://itsme-cuya-hub.vercel.app`)
   - Integrate `distribution/developer-hub/cuyax.product.json` / `cuyax.product.snippet.ts` per `distribution/developer-hub/INTEGRATION_NOTES.md`.

---

## 3. Pre-Release Browser & Device Checklist

- Open preview in real desktop/mobile Chromium and Android WebView:
  - Verify Splash -> Community Welcome modal (`cuyax_hide_community_welcome`) -> User Guide -> Startup Update Check -> Clipboard prompt order.
  - Open all **11 Settings sub-pages** (including `settingsNetwork`, `settingsDiagnostics`, `settingsAdvanced`, `settingsAbout`, `settingsDeveloper`) and test Back buttons + custom selects with 0 console errors.
  - Capture screenshots listed in `docs/SCREENSHOT_MANIFEST.md` into `distribution/screenshots/`.
  - On a physical Android device/emulator, verify `com.cuyax.app` installs cleanly, tests unknown-sources prompt flow when installing an official update, and passes SHA-256 + signing certificate pinning checks.
