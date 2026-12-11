# CUYAX Release Publishing Checklist

1. Build and sign the Release APK from the canonical source repository [`itsmecuya/cuyax-android`](https://github.com/itsmecuya/cuyax-android) using the official signing certificate (`SHA-256: 3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`) after all CI checks (`npm test`, `npm run lint`, `npm run check:scrapers`, Gradle unit tests & lint) pass.
2. Verify APK signature with `apksigner verify --print-certs`.
3. Compute lowercase SHA-256 checksum of `CUYAX v<versionName>.apk` and write `SHA256SUMS.txt`.
4. Generate the exact-commit corresponding source archive (`CUYAX-corresponding-source-<COMMIT_SHA>.zip` + `CUYAX-source-manifest-<COMMIT_SHA>.txt`) via `.github/workflows/cuyax-source-archive.yml` for GPL-3.0-or-later compliance.
5. Verify the 5 official UI screenshots in `distribution/screenshots/` (`01-splash-and-theme.png`, `02-home-capture-deck.png`, `03-download-bubble-queue.png`, `04-settings-and-diagnostics.png`, `05-about-developer-and-qris.png`) and confirm `distribution/README.md` renders all five cleanly.
6. Upload the signed APK, `SHA256SUMS.txt`, corresponding source archive + manifest, `LICENSE`, and `THIRD_PARTY_NOTICES.md` to GitHub Releases on `itsmecuya/CUYAX` (non-draft, non-prerelease tag).
7. Publish `latest.json` to the root of the same `itsmecuya/CUYAX` repository (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` — `itsmecuya/CUYAX` and `itsmecuya/cuyax` are the same single repository, never a separate target) using `distribution/latest.json.template` with the exact `apkUrl`, lowercase 64-hex `sha256`, `versionCode`, `versionName`, and `publishedAt`, only after the official APK release succeeds.
8. Update `itsmecuya/itsme-cuya-developer-hub` catalog metadata using the integration package in `distribution/developer-hub/` (`cuyax.product.json`, `cuyax.product.snippet.ts`, `notify-developer-hub.yml`).
