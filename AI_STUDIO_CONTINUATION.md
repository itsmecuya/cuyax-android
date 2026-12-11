# AI Studio Continuation & Release Handoff Guide — CUYAX

This document records the verified continuation state for **CUYAX Android Scraper Downloader** (`com.cuyax.app`, `1.0.0`, `versionCode 35`) after **Single-Repository Alignment (`itsmecuya/CUYAX`)**. Do not restart completed **Phases 1–7**.

---

## 1. Verified Source & Ecosystem Status

- **Canonical Public Distribution & Update Feed Rule**: `itsmecuya/CUYAX` and `itsmecuya/cuyax` are the **same** GitHub repository (not two separate targets). All runtime URLs, workflows, docs, and Developer Hub metadata are aligned to **`itsmecuya/CUYAX`** and **`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`**.
- **Source Repository**: `https://github.com/itsmecuya/cuyax-android` (`branch: main`)
- **Last Verified GitHub Commit**: `369551fb8dcc069b5f7104f2e5081488f14abafe` (single-repository alignment edits ready in workspace for **Pull Changes & Sync to GitHub**)
- **5 UI Screenshots (`distribution/screenshots/`)**: **AVAILABLE IN SOURCE REPOSITORY (`DONE`)**
  - `01-splash-and-theme.png`
  - `02-home-capture-deck.png`
  - `03-download-bubble-queue.png`
  - `04-settings-and-diagnostics.png`
  - `05-about-developer-and-qris.png`
- **Public Distribution (`itsmecuya/CUYAX`)**: **MANUAL UPLOAD PENDING**
- **Update Feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`)**: **NOT YET PUBLISHED** (`latest.json` will be published to `itsmecuya/CUYAX` root only after the official signed APK release succeeds)
- **GitHub Release `v1.0.0`**: **NOT RELEASED** (no APK released, no `v1.0.0` tag created, Developer Hub catalog not yet updated)

---

## 2. Single-Repository Alignment Changes Applied

- **Runtime & UI**:
  - `public/js/modules/core.js`: `UPDATE_MANIFEST_REPO = "itsmecuya/CUYAX"` (`UPDATE_MANIFEST_URL = "https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json"`).
  - `public/js/modules/update.js`: `isTrustedReleaseUrl` enforces `/itsmecuya/CUYAX/` on `raw.githubusercontent.com` and updates manifest hint string.
  - `public/js/modules/settings/diagnostics.js` & `public/index.html`: Diagnostics endpoint label and About link aligned to `itsmecuya/CUYAX` / `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`.
- **Release Orchestrator (`.github/workflows/cuyax-official-release.yml`) & `scripts/prepare-public-release.mjs`**:
  - Removed duplicate `check_repo_permission "itsmecuya/cuyax"` and `$FEED_CLONE`.
  - `CUYAX_PUBLICATION_TOKEN` only requires `contents:write` on `itsmecuya/CUYAX`.
  - Syncs `distribution/` with `--exclude='.git/' --exclude='.github/' --exclude='latest.json'`, publishes GitHub Release + assets first, then commits & pushes `latest.json` directly to `$PUBLIC_CLONE` (`itsmecuya/CUYAX` `main`), and verifies live `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`.
- **Docs, Distribution & Tests**:
  - Aligned `README.md`, `latest.json`, `RELEASE_RUNBOOK.md`, `distribution/` docs & Developer Hub metadata, `docs/` (`ARCHITECTURE.md`, `REPOSITORY_URL_AUDIT.md`, `UPDATE_SYSTEM.md`, `CUYAX_STATUS_RECONCILIATION.md`, `CUYAX_MASTER_CHECKPOINT.md`), and `test/` (`update_system.test.mjs`, `settings_and_guide.test.mjs`, `release_workflows.test.mjs`, `distribution_and_hub.test.mjs`).

---

## 3. Security, Signing & Release Workflow Requirements (Preserved Audit)

- **Identity & Version Lock**: `applicationId == "com.cuyax.app"`, `namespace == "com.mori.downloader"`, `versionName == "1.0.0"`, `versionCode == 35`.
- **Pinned Signing Certificate SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`.
- **Required GitHub Actions Secrets (Strictly Separated — Zero Cross-Fallback)**:
  - Signing keystore secrets: `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`
  - Publication token: `CUYAX_PUBLICATION_TOKEN` (`contents:write` on `itsmecuya/CUYAX`)
  - Developer Hub token: `DEVELOPER_HUB_DISPATCH_TOKEN` (`contents:write` / `repository_dispatch` on `itsmecuya/itsme-cuya-developer-hub`)
- **Safety Guarantees**: Verified checked-in screenshots are never deleted or replaced by failed captures; duplicate tags/drafts/releases abort safely; `set +x` and secret hygiene enforced; all build, signing, asset upload, feed, and dispatch stages fail fast on error.

---

## 4. Next Steps (Strict Sequential Order)

A. **Maintainer runs `Pull Changes` & `Sync to GitHub`** on `itsmecuya/cuyax-android` (`main`) for these single-repository alignment updates.  
B. **Maintainer uploads the CONTENTS of folder `distribution/` to the root of `itsmecuya/CUYAX`.**  
C. **Verify the live `itsmecuya/CUYAX` public distribution repository directly.**  
D. **Check readiness of signing configuration and GitHub Actions secrets (`CUYAX_RELEASE_*`, `CUYAX_PUBLICATION_TOKEN`, `DEVELOPER_HUB_DISPATCH_TOKEN`) on `itsmecuya/cuyax-android`.**  
E. **Execute the `v1.0.0` release ONLY after explicit maintainer instruction.**
