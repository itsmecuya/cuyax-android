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
- **Release Orchestration & Automation (Added)**:
  - `.github/workflows/cuyax-official-release.yml` (A–I pipeline: Preflight + cross-repo token permission gate `CUYAX_PUBLICATION_TOKEN`/`DEVELOPER_HUB_DISPATCH_TOKEN`, CI, signed APK/AAB + cert verification, exact-commit corresponding source archive, Chromium screenshot capture, root sync to `itsmecuya/CUYAX`, public GitHub Release upload + `SHA256SUMS.txt`, live `itsmecuya/cuyax/latest.json` publication, `product-release-published` dispatch to `itsmecuya/itsme-cuya-developer-hub`, and post-publish verification).
  - `scripts/capture-screenshots.mjs` and `scripts/prepare-public-release.mjs`.
  - Updated `distribution/README.md` with dynamic GitHub release badges, `releases/latest` CTA, and release/screenshot automation markers.
- **Tests & Checkpoints**:
  - Added `test/distribution_and_hub.test.mjs` (including `preparePublicRelease` end-to-end temp simulation) and registered in `test/runner.js`
  - Updated `test/release_workflows.test.mjs`, `RELEASE_RUNBOOK.md`, `docs/CUYAX_MASTER_CHECKPOINT.md`, and `AI_STUDIO_CONTINUATION.md`
  - Normalized runtime environment (`PORT=3000` in `.env.example`, removed `bun.lock` in favor of npm)

---

## 3. Verification Results (PASS / FAIL / BLOCKED)

| Check | Status | Details |
|---|---|---|
| `npm test` (`node test/runner.js`) | **PASS (`exit 0`)** | **23/23** test modules passed, including `distribution_and_hub.test.mjs` and `release_workflows.test.mjs`. |
| `npm run lint` | **PASS (`exit 0`)** | Core `server.js` and primary web modules pass `node --check`. |
| Non-vendor `public/js/**/*.js` & `scripts/*.mjs` syntax check | **PASS (`exit 0`)** | `ALL_NON_VENDOR_JS_OK`. |
| `npm run check:scrapers` | **PASS (`exit 0`)** | `bundle.js matches src-scrapers/` and `bundle.js.sig is valid`. |
| `npm run build` | **PASS (`exit 0`)** | Static web assets ready in `public/`. |
| Web preview server (`server.js` on port `3000`) | **PASS** | HTTP `200 OK` on `/` and `/js/app.js` (also preview-validated by user). |
| Live headless Chromium screenshots (`scripts/capture-screenshots.mjs --strict`) | **PASS (`exit 0`)** | Captured & visually verified 5 clean 390x844 (`@2x`) PNGs (`01-splash-and-theme.png` to `05-about-developer-and-qris.png`); fixed `#homeQueueChip` outside-click close race and missing `diag-online` i18n key across all 11 locales. |
| Android APK/AAB Gradle build & signing | **BLOCKED (Container)** | Container lacks JDK/Android SDK/signing secrets; automated in `.github/workflows/cuyax-official-release.yml`. |
| GitHub push / Release / `latest.json` / Developer Hub live dispatch | **BLOCKED (Container)** | Container lacks `.git`, `gh` CLI, and GitHub tokens; trigger `cuyax-official-release.yml` on `itsmecuya/cuyax-android` with `CUYAX_PUBLICATION_TOKEN` + `DEVELOPER_HUB_DISPATCH_TOKEN`. |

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

## 5. Instructions for Resuming Work (Maintainer / GitHub Actions Execution)

Do **not** restart Phases 1–7. All code, tests, docs, verified screenshots, and orchestration workflows are complete in this workspace:
1. Sync `/app/applet` changes into `itsmecuya/cuyax-android` (`main`), including `.github/workflows/cuyax-official-release.yml`, `scripts/`, `distribution/`, `public/`, and tests.
2. Verify signing secrets + `CUYAX_PUBLICATION_TOKEN` (`contents:write` on `itsmecuya/CUYAX` and `itsmecuya/cuyax`) + `DEVELOPER_HUB_DISPATCH_TOKEN` (`repository_dispatch` on `itsmecuya/itsme-cuya-developer-hub`) are configured in `itsmecuya/cuyax-android` repository secrets.
3. Dispatch **CUYAX Official Public Release Orchestrator** (`.github/workflows/cuyax-official-release.yml`) on `itsmecuya/cuyax-android` to build/sign `CUYAX-v1.0.0.apk`, verify signing cert SHA-256, create the exact-commit GPL-3.0 source archive, sync `distribution/` into `itsmecuya/CUYAX`, publish GitHub Release + `SHA256SUMS.txt`, update `itsmecuya/cuyax/latest.json`, dispatch Developer Hub, and validate live HTTP endpoints.
