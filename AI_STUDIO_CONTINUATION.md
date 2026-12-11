# AI Studio Continuation & Release Handoff Guide — CUYAX

This document records the verified continuation state for **CUYAX Android Scraper Downloader** (`com.cuyax.app`, `1.0.0`, `versionCode 35`) after **Single-Repository Alignment (`itsmecuya/CUYAX`)** and **Release Workflow Hardening**. Do not restart completed **Phases 1–7**.

---

## 1. Verified Source & Ecosystem Status

- **Canonical Public Distribution & Update Feed Rule**: `itsmecuya/CUYAX` and `itsmecuya/cuyax` are the **same** GitHub repository (not two separate targets). All runtime URLs, workflows, docs, and Developer Hub metadata are aligned to **`itsmecuya/CUYAX`** and **`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`**.
- **Source Repository (`itsmecuya/cuyax-android`, branch `main`)**:
  - Latest Commit: `eda8a4498fab8c4fb226999b148965dfaa5d2b7e`
  - **Source Sync**: **VERIFIED** (Single-Repository Alignment dan **Release Workflow Hardening** sudah tersinkron ke GitHub)
  - **Workflow Hardening**: **DONE**
- **5 UI Screenshots (`distribution/screenshots/`)**: **AVAILABLE IN SOURCE & PUBLIC DISTRIBUTION (`DONE`)**
  - `01-splash-and-theme.png`
  - `02-home-capture-deck.png`
  - `03-download-bubble-queue.png`
  - `04-settings-and-diagnostics.png`
  - `05-about-developer-and-qris.png`
- **Public Distribution (`itsmecuya/CUYAX`)**:
  - Latest Commit: `e5778a4ad967f310b062fbda6dbe5d48fdd81126`
  - **Public Distribution**: **VERIFIED** (seluruh isi folder `distribution/` sudah diunggah dan diverifikasi pada repository `itsmecuya/CUYAX`)
- **Update Feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`)**: **BELUM DIPUBLIKASIKAN** (`latest.json` hanya akan diterbitkan ke root `itsmecuya/CUYAX` setelah rilis APK bertanda tangan resmi berhasil)
- **GitHub Release `v1.0.0`**: **BELUM DITERBITKAN** (belum ada tag `v1.0.0`)
- **APK Publik**: **BELUM TERSEDIA** (belum ada rilis APK/AAB publik yang dibangun atau diunggah)
- **Developer Hub Dispatch (`itsmecuya/itsme-cuya-developer-hub`)**: **MENUNGGU RILIS** (katalog Developer Hub baru akan diperbarui otomatis setelah rilis publik `v1.0.0` dan verifikasi `latest.json` berhasil)

---

## 2. Single-Repository Alignment & Release Workflow Hardening Applied

- **Runtime & UI**:
  - `public/js/modules/core.js`: `UPDATE_MANIFEST_REPO = "itsmecuya/CUYAX"` (`UPDATE_MANIFEST_URL = "https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json"`).
  - `public/js/modules/update.js`: `isTrustedReleaseUrl` enforces `/itsmecuya/CUYAX/` on `raw.githubusercontent.com` and updates manifest hint string.
  - `public/js/modules/settings/diagnostics.js` & `public/index.html`: Diagnostics endpoint label and About link aligned to `itsmecuya/CUYAX` / `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`.
- **Hardened Release Orchestrator (`.github/workflows/cuyax-official-release.yml`) & `scripts/prepare-public-release.mjs`**:
  - **Concurrency & Duplicate Protection**: Added `concurrency: { group: cuyax-official-release, cancel-in-progress: false }`, paginated existing-release checks, git-tag collision checks, and explicit `recover_incomplete_draft` input (`default: false`) so published releases and git tags can never be damaged on retry.
  - **Draft-First Asset Upload & Verification**: Creates release as `draft: true`, uploads all mandatory assets (APK, AAB if produced, `CUYAX-corresponding-source-<commit>.zip`, `CUYAX-source-manifest-<commit>.txt`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `SHA256SUMS.txt`) with bounded transient retry & partial-asset cleanup, downloads draft assets back to verify byte sizes, `SHA256SUMS.txt` parity, and APK cert SHA-256 **before** publishing (`draft: false`).
  - **Safe Draft Rollback & Strict Ordering**: Aborted uploads/verifications delete only the newly created untagged draft release (`cleanupDraftRelease`). Distribution `rsync` + `push_with_retry` (`pull --rebase --autostash`), live `latest.json` publication, and CDN verification execute only after `release_published == 'true'`. Developer Hub dispatch runs only after `release_published == 'true' && feed_verified == 'true'`.
- **Docs, Distribution & Tests**:
  - Aligned `README.md`, `latest.json`, `RELEASE_RUNBOOK.md`, `distribution/`, `docs/`, and `test/` (`test/release_workflows.test.mjs` includes behavioral tests for draft-first lifecycle, 503/422 retry, failed upload rollback, corrupt asset rollback, retry protection on valid releases, draft recovery gating, and Developer Hub gating).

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

A. **Check readiness of signing configuration and GitHub Actions secrets** (`CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`, `CUYAX_PUBLICATION_TOKEN` on `itsmecuya/CUYAX`, and `DEVELOPER_HUB_DISPATCH_TOKEN` on `itsmecuya/itsme-cuya-developer-hub`) on `itsmecuya/cuyax-android`.  
B. **Execute the official `v1.0.0` release workflow (`.github/workflows/cuyax-official-release.yml`) ONLY after explicit maintainer instruction** (yang akan mempublikasikan GitHub Release `v1.0.0`, APK bertanda tangan, `latest.json`, dan Developer Hub dispatch secara berurutan).
