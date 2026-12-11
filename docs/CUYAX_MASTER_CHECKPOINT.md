# CUYAX Master Execution Checkpoint

- **Product**: CUYAX Android Scraper Downloader (`com.cuyax.app`, Java package `com.mori.downloader`)
- **Version**: `1.0.0` (`versionCode: 35`, `minSdk: 24`, `targetSdk: 35`)
- **Pinned Release Signing Cert SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Upstream Baseline**: `coflyn/Mori` (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`, `GPL-3.0-or-later`)
- **Last Verified Source Repository GitHub Commit (Before Local Fix)**: `itsmecuya/cuyax-android` (`branch: main`, commit `28d613d114aa47600554ba55a2b47b2f38d0872a`)
- **Last Verified Public Distribution Commit**: `itsmecuya/CUYAX` (`branch: main`, commit `e5778a4ad967f310b062fbda6dbe5d48fdd81126`)
- **Single-Repository & Workflow Hardening Status**: **Workflow hardening DONE** · **Local fix applied & verified** (menunggu **Pull Changes & Sync to GitHub** ke `itsmecuya/cuyax-android` `main`) · **Public distribution VERIFIED** (`e5778a4ad967f310b062fbda6dbe5d48fdd81126`)
- **Latest Release Attempt (`48749497022`)**: **FAILED AT STEP D (Corresponding Source)** — false positive secret scanner pada literal test fixture sintetis di `test/queue_and_diagnostics.test.mjs` (Step A, B, C & signed APK/AAB build lulus; zero tag/release/feed dibuat)
- **Checkpoint Date**: `2026-12-11`

---

## 1. Current Ecosystem & Release Status Matrix

> **Canonical Single-Repository Rule**: `itsmecuya/CUYAX` and `itsmecuya/cuyax` refer to the **same** GitHub repository (not two separate publication targets). Canonical name: **`itsmecuya/CUYAX`**. Official update feed URL: **`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`**.

| Target / Artifact | Status | Details |
|---|---|---|
| Source Repository (`itsmecuya/cuyax-android`, `main`) | **LOCAL FIX READY — PULL CHANGES & SYNC PENDING** | Release baseline commit GitHub: `28d613d114aa47600554ba55a2b47b2f38d0872a`. Run `48749497022` gagal di Step D akibat false positive token fixture sintetis (`prefix ghp_`) di `test/queue_and_diagnostics.test.mjs`. Perbaikan runtime fixture sudah selesai & lolos uji lokal; belum ter-push karena kontainer tidak memiliki `.git`. |
| Official UI Screenshots (`distribution/screenshots/`) | **DONE / VERIFIED** | All 5 verified PNGs (`01-splash-and-theme.png`, `02-home-capture-deck.png`, `03-download-bubble-queue.png`, `04-settings-and-diagnostics.png`, `05-about-developer-and-qris.png`) tersedia dan terverifikasi pada repository sumber serta distribusi publik. |
| Public Distribution (`itsmecuya/CUYAX`) | **VERIFIED** | Latest commit `e5778a4ad967f310b062fbda6dbe5d48fdd81126`; seluruh isi folder `distribution/` sudah diunggah ke root `itsmecuya/CUYAX` dan diverifikasi. |
| Update Feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`) | **BELUM DIPUBLIKASIKAN** | Ditempatkan di root `itsmecuya/CUYAX` (`latest.json`), tetap belum dipublikasikan sampai rilis APK bertanda tangan resmi selesai. |
| GitHub Release `v1.0.0` | **BELUM DITERBITKAN** | Belum ada tag `v1.0.0` yang dibuat maupun draft/rilis resmi yang diterbitkan. |
| APK Publik (`CUYAX-v1.0.0.apk`) | **BELUM TERSEDIA** | Belum ada APK/AAB rilis publik bertanda tangan yang dipublikasikan untuk diunduh pengguna. |
| Developer Hub Dispatch (`itsmecuya/itsme-cuya-developer-hub`) | **MENUNGGU RILIS** | Notifikasi dan pembaruan katalog Developer Hub menunggu publikasi resmi GitHub Release `v1.0.0` serta verifikasi `latest.json`. |

---

## 2. Phase 1–7 Status Matrix + Post-Alignment Hardening

| Phase | Scope | Status | Summary |
|---|---|---|---|
| **1** | Align repository references across codebase | **DONE** | Unified `itsmecuya/cuyax-android` (source), `itsmecuya/CUYAX` (public distribution + GitHub Releases + `latest.json`), and `itsmecuya/itsme-cuya-developer-hub`; eliminated legacy wrong-owner and split-feed references. |
| **2** | Upgrade queue scheduler and diagnostics | **DONE** | Persistent `downloadQueue` (`1–5` slots, pause/resume/retry/promote/cancel, interrupted-task recovery, speed/ETA) and 20-endpoint Diagnostics with `redactSensitiveText`. |
| **3** | Enhance URL detection and UX | **DONE** | 18-platform live URL detection (`urlUtils.js`), adaptive Obsidian/Light themes, CUYA mascot, Community Welcome modal, sequential startup overlays, `diag-online` i18n completion across 11 locales, and `#homeQueueChip` click fix. |
| **4** | Build complete CUYAX public distribution (`distribution/`) | **DONE** | Self-contained `distribution/` package (`README.md`, `assets/*`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, 10 `docs/*.md` guides) + 5 verified screenshots (`01`–`05`), aligned to `itsmecuya/CUYAX` and `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`. |
| **5** | Update Developer Hub integration package (`distribution/developer-hub/`) | **DONE** | Pre-release `cuyax.product.json`, `cuyax.product.snippet.ts`, `notify-developer-hub.yml`, `INTEGRATION_NOTES.md`, and `README.md` prepared honestly (`status: in_development`, `downloadUrl: null`, `updateFeed: https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`). |
| **6** | Tests and build verification | **DONE** | Single-repository assertions plus draft-release/rollback/retry/parity behavioral tests verified in `test/release_workflows.test.mjs`, `test/distribution_and_hub.test.mjs`, `test/update_system.test.mjs`, and `test/settings_and_guide.test.mjs`; `npm test` (`23/23` test modules), `npm run lint`, `npm run check:scrapers`, and `npm run build` verified. |
| **7** | Final single-repository alignment, release workflow hardening & checkpoint | **DONE** | Unified `itsmecuya/CUYAX` target and hardened `.github/workflows/cuyax-official-release.yml` + `scripts/prepare-public-release.mjs` with concurrency lock, draft-first asset verification, rollback, retry, and strict stage ordering. |

---

## 3. Release Security, Signing & Workflow Audit Baseline

Hardening in `.github/workflows/cuyax-official-release.yml` and `scripts/prepare-public-release.mjs`:
- **Workflow Concurrency Lock**: Top-level `concurrency` (`group: cuyax-official-release`, `cancel-in-progress: false`) serializes official release runs and prevents parallel runs from colliding on draft or tag state.
- **Strict Version Enforcement**: Both Preflight and signed APK `output-metadata.json` verification require `applicationId == "com.cuyax.app"`, `namespace == "com.mori.downloader"`, `versionName == "1.0.0"`, and `versionCode == 35`.
- **Signing Fingerprint Pinning**: Signed release APK certificate SHA-256 must strictly match `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`. Debug builds or mismatched certificates abort immediately.
- **Required GitHub Actions Secrets & Separate Token Validation (No Fallback)**:
  - `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`
  - `CUYAX_PUBLICATION_TOKEN` — validated with push (`contents:write`) permission on **`itsmecuya/CUYAX`** only (handles GitHub Release draft/publish, distribution root sync, and `latest.json` publication).
  - `DEVELOPER_HUB_DISPATCH_TOKEN` — validated independently with write/dispatch permission (`push` / `repo` scope) on `itsmecuya/itsme-cuya-developer-hub`. Cross-token fallback is strictly prohibited.
- **Hardened Release Lifecycle & Strict Ordering (Draft -> Verify -> Publish -> Dist/Feed -> Developer Hub)**:
  1. **Duplicate-Release & Recovery Guard**: Preflight inspects `/releases/tags/${TAG}`, `/git/ref/tags/${TAG}`, and paginated `/releases?per_page=100`. Published releases or existing git tags ALWAYS abort and are never modified or deleted during retry/recovery. Stale untagged drafts fail safely unless `recover_incomplete_draft=true` is explicitly set.
  2. **Asset Completeness Gate (`prepare-public-release.mjs --assets-manifest`)**: Stages and verifies non-empty APK (`CUYAX-v1.0.0.apk`), corresponding source archive (`CUYAX-corresponding-source-<commit>.zip`), source manifest (`CUYAX-source-manifest-<commit>.txt`), `LICENSE`, `THIRD_PARTY_NOTICES.md`, `SHA256SUMS.txt`, and `CUYAX-v1.0.0.aab` (when declared/built).
  3. **Draft Creation, Transient Retry & Pre-Publish Verification (`publish-draft-release`)**: Creates a GitHub Release with `draft: true, prerelease: false`; uploads assets with bounded retry (cleaning partial/broken `starter` assets on HTTP 422 and retrying transient HTTP `408`/`429`/`5xx` while aborting immediately on non-retryable HTTP `4xx`); downloads all uploaded draft assets back to confirm exact byte size parity, `SHA256SUMS.txt` match, and pinned APK signing certificate SHA-256 **before** publishing (`PATCH draft: false`).
  4. **Automatic Safe Draft Rollback**: Any upload or verification failure while `draft: true` automatically deletes only that newly created untagged draft (`cleanupDraftRelease`), never touching published releases or existing git tags and never leaving incomplete public releases.
  5. **Post-Release Distribution & `latest.json` Publication (`Step G`)**: Runs ONLY when `steps.release.outputs.release_published == 'true'`. Verifies the live public non-draft release exists first, syncs `distribution/` with `rsync -a --delete --exclude='.git/' --exclude='.github/' --exclude='latest.json'` + `push_with_retry` (`pull --rebase --autostash`), pushes `latest.json`, and confirms live `README.md` and `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` (`sha256`, `apkUrl`, `signingCertSha256`, `versionCode == 35`).
  6. **Post-Feed Developer Hub Dispatch & Final Audit (`Steps H & I`)**: `dispatch-hub` (with transient `5xx` retry and fast-fail on non-retryable `4xx`) executes ONLY when `release_published == 'true' && feed_verified == 'true'`, followed by Step I verifying live asset download URLs (including optional AAB when generated), exact byte sizes, `README.md`, and `latest.json`.
- **Screenshot Preservation & Log Hygiene**: Automated capture writes to a temporary directory first (`scripts/capture-screenshots.mjs`) and preserves verified checked-in screenshots on failure; `set +x` wraps all token/signing steps.

---

## 4. Canonical Ecosystem Map (3 Repositories)

| Repository | Canonical Purpose | Current State |
|---|---|---|
| `itsmecuya/cuyax-android` | Source code (Android + Capacitor Web + Scraper + Tests + Workflows) | **Local fix verified (`Pull Changes & Sync` pending)** dari commit GitHub `28d613d114aa47600554ba55a2b47b2f38d0872a` · **Workflow hardening DONE** · **Run `48749497022` gagal di Step D (false positive redaction fixture, sekarang diperbaiki)** |
| `itsmecuya/CUYAX` | Single public distribution root (`README.md`, `docs/`, `assets/`, `screenshots/`, GitHub Releases) **AND** official update feed (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`; note: `itsmecuya/cuyax` is the same repository) | **Public distribution VERIFIED** (`main` @ `e5778a4ad967f310b062fbda6dbe5d48fdd81126`) · `latest.json`: **BELUM DIPUBLIKASIKAN** · GitHub Release `v1.0.0`: **BELUM DITERBITKAN** · APK publik: **BELUM TERSEDIA** |
| `itsmecuya/itsme-cuya-developer-hub` | Developer Hub catalog (`https://itsme-cuya-hub.vercel.app`) | **Developer Hub dispatch: MENUNGGU RILIS** |

---

## 5. Next Execution Sequence (Strict Order)

A. **Maintainer melakukan `Pull Changes` & `Sync to GitHub`** di AI Studio untuk menyinkronkan perbaikan false positive source archive validator ke `itsmecuya/cuyax-android` (`main`) (pesan commit yang disarankan: `fix(release): avoid secret scanner false positive in redaction fixture`).  
B. **Jalankan ulang release workflow (`v1.0.0` via `.github/workflows/cuyax-official-release.yml`) setelah sync selesai** (akan memverifikasi ulang Step A–D, menerbitkan GitHub Release `v1.0.0`, APK publik, `latest.json`, dan Developer Hub dispatch).
