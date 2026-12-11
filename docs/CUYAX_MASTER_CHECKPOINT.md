# CUYAX Master Execution Checkpoint

- **Product**: CUYAX Android Scraper Downloader (`com.cuyax.app`, Java package `com.mori.downloader`)
- **Version**: `1.0.0` (`versionCode: 35`, `minSdk: 24`, `targetSdk: 35`)
- **Pinned Release Signing Cert SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Upstream Baseline**: `coflyn/Mori` (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`, `GPL-3.0-or-later`)
- **Last Verified Source Repository Commit**: `itsmecuya/cuyax-android` (`branch: main`, commit `369551fb8dcc069b5f7104f2e5081488f14abafe`)
- **Single-Repository Alignment Status**: Workspace updated for unified `itsmecuya/CUYAX` distribution & update feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`); ready for maintainer Pull Changes & Sync to GitHub
- **Checkpoint Date**: `2026-12-11`

---

## 1. Current Ecosystem & Release Status Matrix

> **Canonical Single-Repository Rule**: `itsmecuya/CUYAX` and `itsmecuya/cuyax` refer to the **same** GitHub repository (not two separate publication targets). Canonical name: **`itsmecuya/CUYAX`**. Official update feed URL: **`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`**.

| Target / Artifact | Status | Details |
|---|---|---|
| Source Repository (`itsmecuya/cuyax-android`, `main`) | **BASE COMMIT VERIFIED + WORKSPACE ALIGNED** | Verified upstream baseline commit `369551fb8dcc069b5f7104f2e5081488f14abafe`; single-repository alignment (`itsmecuya/CUYAX`) applied locally and awaiting Pull Changes & Sync by maintainer. |
| Official UI Screenshots (`distribution/screenshots/`) | **AVAILABLE IN SOURCE REPOSITORY (`DONE`)** | All 5 verified PNGs (`01-splash-and-theme.png`, `02-home-capture-deck.png`, `03-download-bubble-queue.png`, `04-settings-and-diagnostics.png`, `05-about-developer-and-qris.png`) exist in source and distribution. |
| Public Distribution (`itsmecuya/CUYAX`) | **MANUAL UPLOAD PENDING** | Maintainer will upload the **contents** of `distribution/` into the root of `itsmecuya/CUYAX` after syncing source changes. |
| Update Feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`) | **NOT YET PUBLISHED** | Hosted at root of `itsmecuya/CUYAX` (`latest.json`), remains unpublished until a real signed APK release is completed. |
| GitHub Release `v1.0.0` | **NOT RELEASED** | No tag `v1.0.0` created, no APK/AAB signed or published, and Developer Hub (`itsmecuya/itsme-cuya-developer-hub`) has not been updated yet. |

---

## 2. Phase 1–7 Status Matrix + Single-Repository Alignment

| Phase | Scope | Status | Summary |
|---|---|---|---|
| **1** | Align repository references across codebase | **DONE** | Unified `itsmecuya/cuyax-android` (source), `itsmecuya/CUYAX` (public distribution + GitHub Releases + `latest.json`), and `itsmecuya/itsme-cuya-developer-hub`; eliminated legacy wrong-owner and split-feed references. |
| **2** | Upgrade queue scheduler and diagnostics | **DONE** | Persistent `downloadQueue` (`1–5` slots, pause/resume/retry/promote/cancel, interrupted-task recovery, speed/ETA) and 20-endpoint Diagnostics with `redactSensitiveText`. |
| **3** | Enhance URL detection and UX | **DONE** | 18-platform live URL detection (`urlUtils.js`), adaptive Obsidian/Light themes, CUYA mascot, Community Welcome modal, sequential startup overlays, `diag-online` i18n completion across 11 locales, and `#homeQueueChip` click fix. |
| **4** | Build complete CUYAX public distribution (`distribution/`) | **DONE** | Self-contained `distribution/` package (`README.md`, `assets/*`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, 10 `docs/*.md` guides) + 5 verified screenshots (`01`–`05`), aligned to `itsmecuya/CUYAX` and `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`. |
| **5** | Update Developer Hub integration package (`distribution/developer-hub/`) | **DONE** | Pre-release `cuyax.product.json`, `cuyax.product.snippet.ts`, `notify-developer-hub.yml`, `INTEGRATION_NOTES.md`, and `README.md` prepared honestly (`status: in_development`, `downloadUrl: null`, `updateFeed: https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`). |
| **6** | Tests and build verification | **DONE** | Single-repository assertions enforced in `test/update_system.test.mjs`, `test/settings_and_guide.test.mjs`, `test/release_workflows.test.mjs`, and `test/distribution_and_hub.test.mjs`; `npm test` (`23/23`), `npm run lint`, `npm run check:scrapers`, and `npm run build` verified. |
| **7** | Final single-repository alignment & checkpoint | **DONE** | Eliminated duplicate repo check & split `$FEED_CLONE` from `.github/workflows/cuyax-official-release.yml`; aligned runtime (`core.js`, `update.js`, `diagnostics.js`, `index.html`), docs, and tests to single repo `itsmecuya/CUYAX`. |

---

## 3. Release Security, Signing & Workflow Audit Baseline

Hardening in `.github/workflows/cuyax-official-release.yml`:
- **Strict Version Enforcement**: Both Preflight and signed APK `output-metadata.json` verification require `applicationId == "com.cuyax.app"`, `namespace == "com.mori.downloader"`, `versionName == "1.0.0"`, and `versionCode == 35`.
- **Signing Fingerprint Pinning**: Signed release APK certificate SHA-256 must strictly match `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`. Debug builds or mismatched certificates abort immediately.
- **Required GitHub Actions Secrets & Separate Token Validation (No Fallback)**:
  - `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`
  - `CUYAX_PUBLICATION_TOKEN` — validated with push (`contents:write`) permission on **`itsmecuya/CUYAX`** only (handles distribution root sync, GitHub Release asset upload, and `latest.json` publication).
  - `DEVELOPER_HUB_DISPATCH_TOKEN` — validated independently with write/dispatch permission (`push` / `repo` scope) on `itsmecuya/itsme-cuya-developer-hub`. Cross-token fallback is strictly prohibited.
- **Single-Repo Publication Ordering & File Safety**:
  1. `rsync -a --delete --exclude='.git/' --exclude='.github/' --exclude='latest.json'` syncs `distribution/` to `itsmecuya/CUYAX` `main` without deleting `.git/`, `.github/`, or any existing `latest.json`.
  2. Creates official GitHub Release `v1.0.0` on `itsmecuya/CUYAX` and uploads signed APK + `SHA256SUMS.txt` + GPL-3.0 corresponding source.
  3. Only after APK release assets succeed, copies `cuyax-latest.json` into `itsmecuya/CUYAX` root (`latest.json`) and pushes to `main`.
  4. Final verification reads `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` and confirms `apkUrl`, `sha256`, and `versionCode == 35`.
- **Screenshot Preservation**: Automated capture writes to a temporary directory first (`scripts/capture-screenshots.mjs`) and never deletes or overwrites verified checked-in screenshots on failure.
- **Duplicate Release Protection & Log Hygiene**: Checks `/releases/tags/${TAG}`, `/git/ref/tags/${TAG}`, and draft/existing releases (`/releases?per_page=100`); masks tracing (`set +x`) around secrets/tokens.

---

## 4. Canonical Ecosystem Map (3 Repositories)

| Repository | Canonical Purpose | Current State |
|---|---|---|
| `itsmecuya/cuyax-android` | Source code (Android + Capacitor Web + Scraper + Tests + Workflows) | Baseline `369551fb` verified; single-repo alignment pending Pull Changes & Sync |
| `itsmecuya/CUYAX` | Single public distribution root (`README.md`, `docs/`, `assets/`, `screenshots/`, GitHub Releases) **AND** official update feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`; note: `itsmecuya/cuyax` is the same repository) | Distribution: **MANUAL UPLOAD PENDING** · Feed: **NOT YET PUBLISHED** · Release `v1.0.0`: **NOT RELEASED** |
| `itsmecuya/itsme-cuya-developer-hub` | Developer Hub catalog (`https://itsme-cuya-hub.vercel.app`) | **NOT YET UPDATED** |

---

## 5. Next Execution Sequence (Strict Order)

A. **Maintainer performs `Pull Changes` & `Sync to GitHub`** on `itsmecuya/cuyax-android` (`main`) to push these single-repository alignment updates.  
B. **Maintainer uploads the CONTENTS of `distribution/` into the root of `itsmecuya/CUYAX`** (`README.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `PRIVACY.md`, `TERMS.md`, `CHANGELOG.md`, `RELEASE_TEMPLATE.md`, `latest.json.template`, `assets/`, `docs/`, `screenshots/`, `developer-hub/`).  
C. **Verify the live `itsmecuya/CUYAX` public distribution repository** (links, assets, screenshots, docs, and single-repo alignment).  
D. **Readiness check of signing configuration and GitHub Actions secrets** (`CUYAX_RELEASE_*`, `CUYAX_PUBLICATION_TOKEN` on `itsmecuya/CUYAX`, `DEVELOPER_HUB_DISPATCH_TOKEN` on `itsmecuya/itsme-cuya-developer-hub`).  
E. **Release workflow (`v1.0.0`) runs ONLY after explicit maintainer instruction.**
