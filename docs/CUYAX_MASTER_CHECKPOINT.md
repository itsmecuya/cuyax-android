# CUYAX Master Execution Checkpoint

- **Product**: CUYAX Android Scraper Downloader (`com.cuyax.app`, Java package `com.mori.downloader`)
- **Version**: `1.0.0` (`versionCode: 35`, `minSdk: 24`, `targetSdk: 35`)
- **Pinned Release Signing Cert SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Upstream Baseline**: `coflyn/Mori` (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`, `GPL-3.0-or-later`)
- **Checkpoint Date**: `2026-12-10`

---

## 1. Phase 1–7 Status Matrix

| Phase | Scope | Status | Summary |
|---|---|---|---|
| **1** | Align repository references across codebase | **DONE** | Canonicalized `itsmecuya/cuyax-android`, `itsmecuya/CUYAX`, `itsmecuya/cuyax`, and `itsmecuya/itsme-cuya-developer-hub`; eliminated legacy `itsme-cuya/cuyax`. |
| **2** | Upgrade queue scheduler and diagnostics | **DONE** | Persistent `downloadQueue` (`1–5` slots, pause/resume/retry/promote/cancel, interrupted-task recovery, speed/ETA) and 20-endpoint Diagnostics with `redactSensitiveText`. |
| **3** | Enhance URL detection and UX | **DONE** | 18-platform live URL detection (`urlUtils.js`), adaptive Obsidian/Light themes, CUYA mascot, Community Welcome modal, sequential startup overlays, and SHA-256 + cert-pinned updater. |
| **4** | Build complete CUYAX public distribution (`distribution/`) | **DONE** | Completed self-contained `itsmecuya/CUYAX` distribution package: fixed README landing page (eliminating merged `# CUYAX#` header on remote sync), copied visual assets (`distribution/assets/*`), `LICENSE`, `THIRD_PARTY_NOTICES.md`, and created all 10 `distribution/docs/*.md` guides + `screenshots/README.md` manifest. |
| **5** | Update Developer Hub integration package (`distribution/developer-hub/`) | **DONE** | Upgraded `cuyax.product.json`, `cuyax.product.snippet.ts` (matching CUYARA Core `Product`, `ChangelogEntry`, and 8-section `ProductDocumentation` schemas), `notify-developer-hub.yml`, `INTEGRATION_NOTES.md`, and `README.md` without modifying `itsmecuya/itsme-cuya-developer-hub` directly. |
| **6** | Add tests and verify build | **DONE** | Added `test/distribution_and_hub.test.mjs` (registered in `test/runner.js`); verified `23/23` test modules, `npm run lint`, `npm run check:scrapers`, `npm run build`, and non-vendor JS syntax checks. |
| **7** | Update continuation checkpoints | **DONE** | Updated `docs/CUYAX_MASTER_CHECKPOINT.md` and `AI_STUDIO_CONTINUATION.md` with complete handoff state, blockers, and next actions. |

---

## 2. Files Created or Updated (Phases 4–7)

- **Visual Assets & Legal (`distribution/`)**:
  - `distribution/assets/cuyax-mark.svg`, `distribution/assets/cuyax-icon.svg`, `distribution/assets/cuyax-mono.svg`, `distribution/assets/cuyax-logo.svg`, `distribution/assets/icon.png`
  - `distribution/LICENSE`, `distribution/THIRD_PARTY_NOTICES.md`
  - Updated `distribution/README.md` documentation table
- **Public Distribution Docs (`distribution/docs/`)**:
  - `distribution/docs/INSTALLATION.md`
  - `distribution/docs/USER_GUIDE.md`
  - `distribution/docs/FEATURES.md`
  - `distribution/docs/COMPATIBILITY.md`
  - `distribution/docs/UPDATE_GUIDE.md`
  - `distribution/docs/TROUBLESHOOTING.md`
  - `distribution/docs/FAQ.md`
  - `distribution/docs/ACKNOWLEDGEMENTS.md`
  - Updated `distribution/docs/PRODUCT_SUMMARY.md` & `distribution/docs/RELEASE_CHECKLIST.md`
- **Developer Hub Integration Package (`distribution/developer-hub/`)**:
  - Updated `distribution/developer-hub/cuyax.product.json`
  - Updated `distribution/developer-hub/cuyax.product.snippet.ts`
  - Added `distribution/developer-hub/notify-developer-hub.yml`
  - Updated `distribution/developer-hub/INTEGRATION_NOTES.md` & `distribution/developer-hub/README.md`
- **Tests & Checkpoints**:
  - Added `test/distribution_and_hub.test.mjs` and registered in `test/runner.js`
  - Updated `docs/CUYAX_MASTER_CHECKPOINT.md` and `AI_STUDIO_CONTINUATION.md`
  - Normalized runtime environment (`PORT=3000` in `.env.example`, removed `bun.lock` in favor of npm)

---

## 3. Verification Results (PASS / FAIL / BLOCKED)

| Check | Status | Details |
|---|---|---|
| `npm test` (`node test/runner.js`) | **PASS (`exit 0`)** | **23/23** test modules passed, including `distribution_and_hub.test.mjs` (relative link resolution, metadata consistency, pre-release honesty, TypeScript snippet compilation via `esbuild`, workflow validation). |
| `npm run lint` | **PASS (`exit 0`)** | Core `server.js` and primary web modules pass `node --check`. |
| Non-vendor `public/js/**/*.js` syntax check | **PASS (`exit 0`)** | `ALL_NON_VENDOR_JS_OK`. |
| `npm run check:scrapers` | **PASS (`exit 0`)** | `bundle.js matches src-scrapers/` and `bundle.js.sig is valid`. |
| `npm run build` | **PASS (`exit 0`)** | Static web assets ready in `public/`. |
| Web preview server (`server.js` on port `3000`) | **PASS** | HTTP `200 OK` on `/` and `/js/app.js`. |
| Live headless browser DOM / real screenshots | **BLOCKED** | Container lacks Chromium/Playwright binaries; real screenshots must be captured on physical Android device, emulator, or desktop Chromium per `distribution/screenshots/README.md`. |
| Android APK/AAB Gradle build & signing | **BLOCKED** | Prohibited without explicit user approval and release keystore secrets; run in authorized Android build/CI environment. |
| GitHub push / Release publishing / Developer Hub deploy | **BLOCKED** | Workspace has no `.git` credentials or explicit push/release approval; sync manually using `public/handoff/HANDOFF_INSTRUCTIONS.md`. |

---

## 4. Canonical Repository Separation

| Repository | Canonical Purpose |
|---|---|
| `itsmecuya/cuyax-android` | Source code repository (Android + Capacitor Web + Scraper + Test Suite) |
| `itsmecuya/cuyax` | Official update feed (`latest.json`) and version metadata |
| `itsmecuya/CUYAX` | Public distribution, docs, GitHub Releases, and signed APK assets |
| `itsmecuya/itsme-cuya-developer-hub` | Developer Hub source (`https://itsme-cuya-hub.vercel.app`) |

Legacy/forbidden slug `itsme-cuya/cuyax` remains absent from all active code, manifests, workflows, and public documentation.

---

## 5. Instructions for Resuming Work (New AI Studio Session or Maintainer)

Do **not** restart Phases 1–7. Resume directly from post-checkpoint release execution:
1. Sync `/distribution/` contents into `itsmecuya/CUYAX` (replacing the old merged `# CUYAX# CUYAX Public Distribution Packet` README).
2. Capture the 5 real screenshots listed in `distribution/screenshots/README.md` (`01`–`05`) on device/emulator/Chromium and embed them in `itsmecuya/CUYAX/README.md`.
3. Run Android CI, build & sign `CUYAX v1.0.0.apk` with the pinned signing certificate, generate the exact-commit GPL-3.0 corresponding-source archive via `.github/workflows/cuyax-source-archive.yml`, and publish the GitHub Release on `itsmecuya/CUYAX`.
4. Populate `itsmecuya/cuyax/main/latest.json` from `distribution/latest.json.template` with the real `apkUrl` and 64-hex `sha256`.
5. Apply `distribution/developer-hub/` (`cuyax.product.snippet.ts` + `notify-developer-hub.yml` + assets) into `itsmecuya/itsme-cuya-developer-hub` and `itsmecuya/CUYAX` once approved.
