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
- **Blocked in Container (`BLOCKED`)**:
  - Real Chromium / Android device screenshot capture for `distribution/screenshots/` (`01`–`05` per `docs/SCREENSHOT_MANIFEST.md`).
  - Android Gradle release APK/AAB compilation and APK signing (prohibited without explicit user approval & keystore secrets).
  - Direct pushes/commits to `itsmecuya/cuyax-android`, `itsmecuya/CUYAX`, `itsmecuya/cuyax`, or `itsmecuya/itsme-cuya-developer-hub` (no `.git` credentials in container; Developer Hub edits require explicit approval).

---

## 3. Official Repository Mapping & Sync Actions

1. **`itsmecuya/cuyax-android`** (Source Code)
   - Sync updated workspace files via `git diff` against `main` (do not overwrite CI secrets/keystores or drop `package-lock.json`).
   - Verify `npm ci && npm test && npm run lint && npm run check:scrapers`.
2. **`itsmecuya/CUYAX`** (Public Product & Releases — `distribution/`)
   - Sync the complete `/distribution/` contents (`README.md`, `assets/`, `docs/`, `screenshots/`, `PRIVACY.md`, `TERMS.md`, `CHANGELOG.md`, `RELEASE_TEMPLATE.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`) to `itsmecuya/CUYAX` `main` (this replaces the old merged `# CUYAX# CUYAX Public Distribution Packet` README).
   - Capture the 5 real screenshots listed in `distribution/screenshots/README.md` on a physical Android device, emulator, or Chromium, then embed them in `itsmecuya/CUYAX/README.md`.
   - Build & sign release APK in authorized Android CI (`SHA-256` cert pin `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`), generate the exact-commit corresponding source archive via `.github/workflows/cuyax-source-archive.yml`, and publish the GitHub Release + `SHA256SUMS.txt`.
3. **`itsmecuya/cuyax`** (Official Update Feed)
   - Update `latest.json` from `distribution/latest.json.template` with the published HTTPS `apkUrl`, lowercase 64-hex `sha256`, `versionCode`, `versionName`, and `publishedAt` ISO-8601 timestamp.
4. **`itsmecuya/itsme-cuya-developer-hub`** (`https://itsme-cuya-hub.vercel.app`)
   - With explicit user approval, integrate `distribution/developer-hub/cuyax.product.snippet.ts` (`CUYAX_PRODUCT_PRE_RELEASE` while pre-release, or `buildReleasedCuyaxProduct(...)` once signed APK is published), `CUYAX_CHANGELOG_BASELINE`, `CUYAX_DOCUMENTATION`, `cuyax.product.json`, and `notify-developer-hub.yml` per `distribution/developer-hub/INTEGRATION_NOTES.md`.

---

## 4. Pre-Release Device QA Checklist

- Open preview in real desktop/mobile Chromium and Android WebView:
  - Verify Splash -> Community Welcome modal (`cuyax_hide_community_welcome`) -> User Guide -> Startup Update Check -> Clipboard prompt order.
  - Open all **11 Settings sub-pages** and test Back buttons + custom selects with 0 console errors.
  - Capture screenshots `01-splash-and-theme.png` through `05-about-developer-and-qris.png` into `distribution/screenshots/`.
  - On a physical Android device/emulator, verify `com.cuyax.app` installs cleanly, unknown-sources prompt flow works for official updates, and SHA-256 + signing certificate pinning checks pass.
