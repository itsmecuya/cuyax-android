# AI Studio Continuation & Release Handoff Guide — CUYAX

This file summarizes the verified state of the `/app/applet` workspace after completing **Phases 4–7** and provides exact next steps for syncing to GitHub and executing the official release.

---

## 1. Phase Status Summary (Do Not Restart Completed Phases)

| Phase | Description | Status |
|---|---|---|
| Phase 1 | Align repository references across codebase | **DONE** |
| Phase 2 | Upgrade queue scheduler and diagnostics | **DONE** |
| Phase 3 | Enhance URL detection and UX | **DONE** |
| Phase 4 | Build complete CUYAX public distribution (`distribution/`) | **DONE** |
| Phase 5 | Update Developer Hub integration package (`distribution/developer-hub/`) | **DONE** |
| Phase 6 | Add tests (`test/distribution_and_hub.test.mjs`) and verify build | **DONE** |
| Phase 7 | Update continuation checkpoints (`CUYAX_MASTER_CHECKPOINT.md`, `AI_STUDIO_CONTINUATION.md`) | **DONE** |

---

## 2. Current Workspace Verification (`PASS` vs `BLOCKED`)

- **App Identity**: `CUYAX Android Scraper Downloader` (`com.cuyax.app`, Java namespace `com.mori.downloader`, `versionName: "1.0.0"`, `versionCode: 35`)
- **Automated Verification (`PASS`)**:
  - `npm test` — **23/23** test modules pass (`exit 0`), including `test/distribution_and_hub.test.mjs`.
  - `npm run lint` — **PASS** (`exit 0`).
  - `npm run check:scrapers` — **PASS** (`bundle.js` matches `src-scrapers/` & `bundle.js.sig` is valid).
  - Non-vendor `public/js/**/*.js` `node --check` — **PASS** (`ALL_NON_VENDOR_JS_OK`).
  - `npm run build` & local Express preview (`http://0.0.0.0:3000/`) — **PASS**.
  - `node scripts/capture-screenshots.mjs --strict` — **PASS** (captured & visually verified 5 clean `390×844 @2x` PNGs in `distribution/screenshots/`).
- **Blocked in Container (`BLOCKED`)**:
  - Direct Android Gradle release APK/AAB compilation and APK signing inside `/app/applet` (no JDK/Android SDK or keystore secrets in container).
  - Direct pushes/commits to GitHub from `/app/applet` (no `.git` directory or GitHub tokens in container).

---

## 3. Official Repository Mapping & Sync Actions

1. **`itsmecuya/cuyax-android`** (Source Code)
   - Sync updated workspace files (`distribution/`, `scripts/capture-screenshots.mjs`, `scripts/prepare-public-release.mjs`, `.github/workflows/cuyax-official-release.yml`, tests, and docs) to `main`.
   - Ensure GitHub Actions secrets are configured:
     - `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`
     - `CUYAX_PUBLICATION_TOKEN` (`contents:write` on `itsmecuya/CUYAX` and `itsmecuya/cuyax`)
     - `DEVELOPER_HUB_DISPATCH_TOKEN` (`contents:write` / `repository_dispatch` on `itsmecuya/itsme-cuya-developer-hub`)
   - Run **CUYAX Official Public Release Orchestrator** (`.github/workflows/cuyax-official-release.yml`) to execute CI, signed build, cert verification, GPL corresponding-source packaging, screenshot capture, `itsmecuya/CUYAX` root sync + public GitHub Release, `itsmecuya/cuyax/latest.json` update, Developer Hub dispatch, and live URL verification.
2. **`itsmecuya/CUYAX`**, **`itsmecuya/cuyax`**, and **`itsmecuya/itsme-cuya-developer-hub`**
   - Automatically updated and verified by `.github/workflows/cuyax-official-release.yml` (and `distribution/developer-hub/` holds the ready-to-sync product catalog + documentation snippets).

---

## 4. Pre-Release Device QA Checklist

- Open preview in real desktop/mobile Chromium and Android WebView:
  - Verify Splash -> Community Welcome modal (`cuyax_hide_community_welcome`) -> User Guide -> Startup Update Check -> Clipboard prompt order.
  - Open all **11 Settings sub-pages** and test Back buttons + custom selects with 0 console errors.
  - Capture screenshots `01-splash-and-theme.png` through `05-about-developer-and-qris.png` into `distribution/screenshots/`.
  - On a physical Android device/emulator, verify `com.cuyax.app` installs cleanly, unknown-sources prompt flow works for official updates, and SHA-256 + signing certificate pinning checks pass.
