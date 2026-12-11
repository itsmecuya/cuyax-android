# AI Studio Continuation & Release Handoff Guide — CUYAX

This document records the verified continuation state for **CUYAX Android Scraper Downloader** (`com.cuyax.app`, `1.0.0`, `versionCode 35`) after source synchronization on GitHub. Do not restart completed **Phases 1–7**.

---

## 1. Verified Source & Ecosystem Status

- **Source Repository**: `https://github.com/itsmecuya/cuyax-android` (`branch: main`)
- **Verified Latest Commit**: `369551fb8dcc069b5f7104f2e5081488f14abafe` (**SYNCED & VERIFIED**)
- **5 UI Screenshots (`distribution/screenshots/`)**: **AVAILABLE IN SOURCE REPOSITORY (`DONE`)**
  - `01-splash-and-theme.png`
  - `02-home-capture-deck.png`
  - `03-download-bubble-queue.png`
  - `04-settings-and-diagnostics.png`
  - `05-about-developer-and-qris.png`
- **Public Distribution (`itsmecuya/CUYAX`)**: **MANUAL UPLOAD PENDING**
- **Update Feed (`itsmecuya/cuyax`)**: **NOT YET PUBLISHED** (`latest.json` is not live yet)
- **GitHub Release `v1.0.0`**: **NOT RELEASED** (no APK released, no `v1.0.0` tag created, Developer Hub catalog not yet updated)

---

## 2. Phase 1–7 Summary (Completed — Do Not Repeat)

| Phase | Description | Status |
|---|---|---|
| Phase 1 | Align canonical repository references across codebase | **DONE** |
| Phase 2 | Upgrade queue scheduler and diagnostics | **DONE** |
| Phase 3 | Enhance 18-platform URL detection, UX, and i18n (`diag-online`) | **DONE** |
| Phase 4 | Build public distribution package (`distribution/`) & verify 5 screenshots | **DONE** |
| Phase 5 | Prepare Developer Hub integration package (`distribution/developer-hub/`) | **DONE** |
| Phase 6 | Add automated tests (`test/distribution_and_hub.test.mjs`, `test/release_workflows.test.mjs`) and verify build | **DONE** |
| Phase 7 | Final checkpoint correction aligned with commit `369551f` | **DONE** |

---

## 3. Security, Signing & Release Workflow Requirements (Preserved Audit)

Verified in `.github/workflows/cuyax-official-release.yml` (synced in commit `369551fb8dcc069b5f7104f2e5081488f14abafe`):
- **Identity & Version Lock**: `applicationId == "com.cuyax.app"`, `namespace == "com.mori.downloader"`, `versionName == "1.0.0"`, `versionCode == 35`.
- **Pinned Signing Certificate SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`.
- **Required GitHub Actions Secrets (Strictly Separated — Zero Cross-Fallback)**:
  - Signing keystore secrets: `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`
  - Publication token: `CUYAX_PUBLICATION_TOKEN` (`contents:write` on `itsmecuya/CUYAX` and `itsmecuya/cuyax`)
  - Developer Hub token: `DEVELOPER_HUB_DISPATCH_TOKEN` (`contents:write` / `repository_dispatch` on `itsmecuya/itsme-cuya-developer-hub`)
- **Safety Guarantees**: Verified checked-in screenshots are never deleted or replaced by failed captures; duplicate tags/drafts/releases abort safely; `set +x` and secret hygiene enforced; all build, signing, asset upload, feed, and dispatch stages fail fast on error.

---

## 4. Next Steps (Strict Sequential Order)

A. **Maintainer uploads the CONTENTS of folder `distribution/` to the root of repository `itsmecuya/CUYAX`.**  
B. **ChatGPT verifies the `itsmecuya/CUYAX` public distribution repository directly.**  
C. **Check readiness of signing configuration and GitHub Actions secrets (`CUYAX_RELEASE_*`, `CUYAX_PUBLICATION_TOKEN`, `DEVELOPER_HUB_DISPATCH_TOKEN`) on `itsmecuya/cuyax-android`.**  
D. **Execute the `v1.0.0` release ONLY after explicit maintainer instruction.**
