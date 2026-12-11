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
  - `npm test` — **23/23** test modules pass (`exit 0`), including `test/distribution_and_hub.test.mjs` and `test/release_workflows.test.mjs`.
  - `npm run lint` — **PASS** (`exit 0`).
  - `npm run check:scrapers` — **PASS** (`bundle.js` matches `src-scrapers/` & `bundle.js.sig` is valid).
  - Non-vendor `public/js/**/*.js` & `scripts/*.mjs` `node --check` — **PASS**.
  - `npm run build` & local Express preview (`http://0.0.0.0:3000/`) — **PASS**.
  - **5 Verified Screenshots in Repo (`distribution/screenshots/`)** — **PASS**: `01-splash-and-theme.png`, `02-home-capture-deck.png`, `03-download-bubble-queue.png`, `04-settings-and-diagnostics.png`, and `05-about-developer-and-qris.png` are present on disk, PNG-validated, and embedded cleanly across `distribution/README.md` and `distribution/developer-hub/`.
- **Manual / Pending Steps**:
  - Sync updated files in this workspace to `itsmecuya/cuyax-android` (`main`) via Google AI Studio **Pull Changes**.
  - **Manual Upload (`itsmecuya/CUYAX`)**: Uploading `distribution/` contents to the root of `https://github.com/itsmecuya/CUYAX` is handled manually by the maintainer (do not run from AI Studio).
  - **Release Orchestration**: Do not create `v1.0.0` tag until manual public distribution upload is complete and maintainer explicitly dispatches `.github/workflows/cuyax-official-release.yml`.

---

## 3. Official Repository Mapping & Sync Actions

1. **`itsmecuya/cuyax-android`** (Source Code — synced from AI Studio Pull Changes)
   - Required GitHub Actions secrets before later release dispatch:
     - `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`
     - `CUYAX_PUBLICATION_TOKEN` (`contents:write` on `itsmecuya/CUYAX` and `itsmecuya/cuyax`)
     - `DEVELOPER_HUB_DISPATCH_TOKEN` (`contents:write` / `repository_dispatch` on `itsmecuya/itsme-cuya-developer-hub`, validated separately without cross-token fallback)
2. **`itsmecuya/CUYAX`** (Public Distribution — **manual upload by maintainer**)
   - Upload `/distribution/` contents cleanly to root of `itsmecuya/CUYAX`.
3. **`itsmecuya/cuyax`** & **`itsmecuya/itsme-cuya-developer-hub`**
   - Updated during official release execution once maintainer triggers `.github/workflows/cuyax-official-release.yml`.

---

## 4. Pre-Release Verification Checklist

- [x] Verified 5 live UI screenshots captured (`01-splash-and-theme.png` through `05-about-developer-and-qris.png`) inside `distribution/screenshots/` and embedded in `distribution/README.md`.
- [x] Validated `.github/workflows/cuyax-official-release.yml` enforces `versionCode == 35`, strictly separates `CUYAX_PUBLICATION_TOKEN` and `DEVELOPER_HUB_DISPATCH_TOKEN`, prevents duplicate/overwrite releases, preserves verified screenshots, and masks secrets.
- [ ] Sync updated workspace changes to `itsmecuya/cuyax-android` (`main`) via Pull Changes.
- [ ] Manually upload `distribution/` contents to root of `itsmecuya/CUYAX`.
- [ ] On a physical Android device/emulator, verify `com.cuyax.app` installs cleanly, unknown-sources update flow works, and SHA-256 + signing certificate pinning checks pass before public `v1.0.0` release dispatch.
