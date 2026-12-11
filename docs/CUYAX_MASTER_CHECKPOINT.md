# CUYAX Master Execution Checkpoint

- **Product**: CUYAX Android Scraper Downloader (`com.cuyax.app`, Java package `com.mori.downloader`)
- **Version**: `1.0.0` (`versionCode: 35`, `minSdk: 24`, `targetSdk: 35`)
- **Pinned Release Signing Cert SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Upstream Baseline**: `coflyn/Mori` (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`, `GPL-3.0-or-later`)
- **Checkpoint Date**: `2026-12-11` (post-Pull-Changes verification on `itsmecuya/cuyax-android` `main`)

---

## 1. Phase 1–7 Status Matrix

| Phase | Scope | Status | Summary |
|---|---|---|---|
| **1** | Align repository references across codebase | **DONE** | Canonicalized `itsmecuya/cuyax-android`, `itsmecuya/CUYAX`, `itsmecuya/cuyax`, and `itsmecuya/itsme-cuya-developer-hub`; eliminated legacy `itsme-cuya/cuyax`. |
| **2** | Upgrade queue scheduler and diagnostics | **DONE** | Persistent `downloadQueue` (`1–5` slots, pause/resume/retry/promote/cancel, interrupted-task recovery, speed/ETA) and 20-endpoint Diagnostics with `redactSensitiveText`. |
| **3** | Enhance URL detection and UX | **DONE** | 18-platform live URL detection (`urlUtils.js`), adaptive Obsidian/Light themes, CUYA mascot, Community Welcome modal, sequential startup overlays, `diag-online` i18n completion across 11 locales, and `#homeQueueChip` click fix. |
| **4** | Build complete CUYAX public distribution (`distribution/`) | **DONE** | Completed self-contained `itsmecuya/CUYAX` distribution package (`distribution/README.md`, `assets/*`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, 10 `docs/*.md` guides) + **5 verified UI screenshots** (`01-splash-and-theme.png`, `02-home-capture-deck.png`, `03-download-bubble-queue.png`, `04-settings-and-diagnostics.png`, `05-about-developer-and-qris.png`). |
| **5** | Update Developer Hub integration package (`distribution/developer-hub/`) | **DONE** | Upgraded `cuyax.product.json`, `cuyax.product.snippet.ts` (matching CUYARA Core schemas and referencing all 5 verified screenshots), `notify-developer-hub.yml`, `INTEGRATION_NOTES.md`, and `README.md`. |
| **6** | Add tests and verify build | **DONE** | `test/distribution_and_hub.test.mjs`, `test/release_workflows.test.mjs`, `npm test`, `npm run lint`, `npm run check:scrapers`, `npm run build`, and live Chromium screenshot capture pass. |
| **7** | Update continuation checkpoints | **DONE** | Updated `docs/CUYAX_MASTER_CHECKPOINT.md` and `AI_STUDIO_CONTINUATION.md` with post-sync readiness (`READY FOR MANUAL PUBLIC DISTRIBUTION SYNC`). |

---

## 2. Files Created or Updated

- **Visual Assets & Screenshots (`distribution/`)**:
  - `distribution/assets/*` (`cuyax-mark.svg`, `cuyax-icon.svg`, `cuyax-mono.svg`, `cuyax-logo.svg`, `icon.png`)
  - `distribution/screenshots/` (`01-splash-and-theme.png`, `02-home-capture-deck.png`, `03-download-bubble-queue.png`, `04-settings-and-diagnostics.png`, `05-about-developer-and-qris.png`, `README.md`)
  - `distribution/README.md`, `distribution/LICENSE`, `distribution/THIRD_PARTY_NOTICES.md`
- **Public Distribution Docs (`distribution/docs/`)**:
  - `INSTALLATION.md`, `USER_GUIDE.md`, `FEATURES.md`, `COMPATIBILITY.md`, `UPDATE_GUIDE.md`, `TROUBLESHOOTING.md`, `FAQ.md`, `ACKNOWLEDGEMENTS.md`, `PRODUCT_SUMMARY.md`, `RELEASE_CHECKLIST.md`
- **Developer Hub Integration Package (`distribution/developer-hub/`)**:
  - `cuyax.product.json`, `cuyax.product.snippet.ts`, `notify-developer-hub.yml`, `INTEGRATION_NOTES.md`, `README.md`
- **Release Orchestration & Automation**:
  - `.github/workflows/cuyax-official-release.yml` (strict `versionCode == 35` checks, strictly separated `CUYAX_PUBLICATION_TOKEN` and `DEVELOPER_HUB_DISPATCH_TOKEN` permission checks with zero cross-fallback, atomic screenshot preservation, draft/git-tag/release duplicate prevention, secret log masking, and full live verification)
  - `scripts/capture-screenshots.mjs` (atomic temp-folder capture before replacing verified screenshots)
  - `scripts/prepare-public-release.mjs`

---

## 3. Verification Results (`PASS` / `BLOCKED`)

| Check | Status | Details |
|---|---|---|
| Source sync to `itsmecuya/cuyax-android` (`main`) | **PASS (via Pull Changes)** | Workspace aligned with synced source repository; pending latest workflow/checkpoint edits staged for user Pull Changes sync. |
| 5 Verified UI Screenshots (`distribution/screenshots/01`–`05`) | **PASS** | Verified on disk (`02-home-capture-deck.png` consistent across all docs, JSON, TS, scripts, and tests) via `node scripts/capture-screenshots.mjs --strict`. |
| `npm test` (`node test/runner.js`) | **PASS (`exit 0`)** | **23/23** test modules passed. |
| `npm run lint` & JS/MJS syntax checks | **PASS (`exit 0`)** | All non-vendor JS/MJS files and `cuyax-product.snippet.ts` compile/validate cleanly. |
| `npm run check:scrapers` & `npm run build` | **PASS (`exit 0`)** | Signed scraper bundle matches `src-scrapers/` and signature verifies. |
| Upload `distribution/` to `itsmecuya/CUYAX` & release `v1.0.0` | **MANUAL / NOT EXECUTED** | Deliberately held per maintainer instruction (`READY FOR MANUAL PUBLIC DISTRIBUTION SYNC`). Maintainer handles manual upload to `itsmecuya/CUYAX` before triggering release. |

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

## 5. Next Maintainer Steps (`READY FOR MANUAL PUBLIC DISTRIBUTION SYNC`)

1. Use **Pull Changes / Sync** in Google AI Studio to sync the updated workflow, script, test, and checkpoint files to `itsmecuya/cuyax-android` (`main`).
2. Manually upload the contents of `distribution/` into the root of `https://github.com/itsmecuya/CUYAX` (as maintainer's manual step — do not publish `v1.0.0` tag yet).
3. When ready to publish the binary release later, confirm all signing secrets + separate `CUYAX_PUBLICATION_TOKEN` and `DEVELOPER_HUB_DISPATCH_TOKEN` secrets exist on `itsmecuya/cuyax-android` before manually dispatching `.github/workflows/cuyax-official-release.yml`.
