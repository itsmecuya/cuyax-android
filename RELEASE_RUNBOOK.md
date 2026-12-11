# CUYAX — Final Release Engineering Runbook

## Release Identity (Verified Baseline)

- **Product**: CUYAX
- **Source repository**: `itsmecuya/cuyax-android` (branch `main`, public)
- **Public distribution repository**: `itsmecuya/CUYAX`
- **Android applicationId**: `com.cuyax.app`
- **Native Java namespace**: `com.mori.downloader`
- **Version**: `1.0.0` (`versionCode 35`)
- **Expected release certificate SHA-256**:
  `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Status before running CI & device gates**: `BELUM SIAP RILIS PUBLIK`

> Never publish any binary to `itsmecuya/CUYAX` until every gate below completes on the exact release commit SHA. Never store keystores, passwords, private Ed25519 keys, or GitHub tokens inside the repository or release artifacts.

---

## 14-Step Final Release Execution Order

### 1. Ensure `main` contains all verified changes
Confirm all UI, localization, workflow, test, and notice updates are committed on `itsmecuya/cuyax-android` branch `main` with clean working tree (`git status --short` empty).

### 2. Capture the exact 40-character commit SHA
```bash
git fetch origin main
RELEASE_COMMIT="$(git rev-parse origin/main)"
echo "RELEASE_COMMIT=${RELEASE_COMMIT}"
```
Record `${RELEASE_COMMIT}` and reuse this exact value across Steps 3–14. Do not generate a source archive from a newer documentation-only commit unless the APK/AAB is rebuilt and re-tested on that commit.

### 3. Trigger Android CI (`.github/workflows/android-ci.yml`)
```bash
gh workflow run android-ci.yml --repo itsmecuya/cuyax-android --ref main
```
Optional emulator launch smoke test (API 33):
```bash
gh workflow run android-ci.yml --repo itsmecuya/cuyax-android --ref main -f run_emulator=true
```

### 4. Verify every mandatory CI gate passes
Confirm the run matches `${RELEASE_COMMIT}` and passes:
- JDK 21 (`temurin`) & Android SDK setup
- `npm ci` (using committed `package-lock.json`)
- `npm run lint`
- `npm run check:scrapers` (byte-identical `src-scrapers/` -> `public/js/scrapers/bundle.js` + Ed25519 signature check)
- `npm audit --audit-level=high`
- `npm test`
- `npx cap sync android`
- `./gradlew :app:testDebugUnitTest --no-daemon`
- `./gradlew :app:lintDebug --no-daemon`
- `./gradlew :app:assembleDebug --no-daemon` and debug APK verification

### 5. Trigger Signed Release Build (`.github/workflows/android-release-apk.yml`)
```bash
gh workflow run android-release-apk.yml \
  --repo itsmecuya/cuyax-android \
  --ref main \
  -f run_reason="CUYAX v1.0.0 (35) release candidate for ${RELEASE_COMMIT}"
```
Required GitHub Secrets (configured only in repository/environment secrets, never echoed):
- `CUYAX_RELEASE_KEYSTORE_BASE64`
- `CUYAX_RELEASE_STORE_PASSWORD`
- `CUYAX_RELEASE_KEY_ALIAS`
- `CUYAX_RELEASE_KEY_PASSWORD`

### 6. Verify Release APK, AAB, Identity, and Signing Certificate
Download `CUYAX-release-APK` and `CUYAX-release-AAB` artifacts from the completed workflow run and inspect `release-build-metadata.json`:
- `packageId` == `com.cuyax.app`
- `namespace` == `com.mori.downloader`
- `versionName` == `"1.0.0"`, `versionCode` == `35`
- `signingCertSha256` == `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- `gitSha` == `${RELEASE_COMMIT}`
- Re-verify locally if Android build-tools are present:
  ```bash
  apksigner verify --print-certs "CUYAX v1.0.0.apk"
  sha256sum "CUYAX v1.0.0.apk" "app-release.aab"
  ```

### 7. Stage the signed Release APK for device QA
Extract `"CUYAX v1.0.0.apk"` from `CUYAX-release-APK` and transfer via USB/ADB (`adb install -r "CUYAX v1.0.0.apk"`).

### 8. Install and smoke-test on a physical Android device
Record device model, Android OS version, install behavior (clean install and/or upgrade over matching-cert build), cold launch, and crash-free navigation.

### 9. Physical-device functional checklist
Verify every updated surface on device:
- **Settings**: 5-group layout (Application, Download Preferences, Privacy & Security, Support & Community, About), theme/language switch across locales (`id`, `en`, `ar`/`ckb` RTL).
- **About Developer**: Identity card (`SURYA ALFARIZKY`, `@ITSME.CUYA`, `Bandar Lampung, Indonesia`, `ITSME.CUYA`), all official links (Instagram, TikTok, YouTube, GitHub, WhatsApp `628172300004`, WhatsApp Community, WhatsApp Channel, Trakteer, Saweria).
- **QRIS**: Crisp white quiet zone without cropping, tap-to-enlarge `#qrisZoomOverlay`, scannable by e-wallet/banking camera preview, close button & outside-tap dismissal.
- **Core downloader & Android integration**: Download completion, custom storage directory selection, foreground progress notification & Cancel action, Android Share Sheet (`ShareActivity`), and nested Back navigation.

### 10. Play Protect Warning Investigation Protocol
If Google Play Protect displays a warning during sideload install:
- Capture screenshots of the full dialog title, body text, buttons, and **Details / Selengkapnya** screen.
- Distinguish Google's official classification (unknown developer/app scan recommended vs. sensitive permission vs. harmful app classification).
- Submit Google Play Protect review/appeal if warranted after policy verification.
- **NEVER** instruct end users to disable Google Play Protect globally.

### 11. Lock the Verified Release Commit SHA
Confirm `${RELEASE_COMMIT}` matches both the passing `android-release-apk.yml` artifact metadata (`gitSha`) and the exact APK tested on physical device.

### 12. Generate Exact Corresponding Source Archive (`.github/workflows/cuyax-source-archive.yml`)
```bash
gh workflow run cuyax-source-archive.yml \
  --repo itsmecuya/cuyax-android \
  --ref main \
  -f source_commit="${RELEASE_COMMIT}"
```
This workflow requires an explicit 40-char commit SHA (no legacy default), verifies the commit exists in `itsmecuya/cuyax-android`, archives that exact commit tree via `git archive`, scans for accidental secret/keystore/build files, writes `CUYAX-source-manifest-${RELEASE_COMMIT}.txt` (with commit SHA, UTC timestamp, repository, versionName/versionCode), verifies `unzip -t` + `sha256sum -c SHA256SUMS.txt`, and uploads artifact `CUYAX-corresponding-source-${RELEASE_COMMIT:0:8}`.

### 13. Prepare & Verify Public Release Bundle
Combine into a clean staging folder and generate unified `SHA256SUMS.txt`:
- `CUYAX-v1.0.0.apk` (renamed or exact `CUYAX v1.0.0.apk` matching metadata)
- `app-release.aab` (optional)
- `CUYAX-corresponding-source-${RELEASE_COMMIT}.zip`
- `CUYAX-source-manifest-${RELEASE_COMMIT}.txt`
- `LICENSE`
- `THIRD_PARTY_NOTICES.md`
- `SHA256SUMS.txt` (generated across every uploaded release file and verified via `sha256sum -c SHA256SUMS.txt`)

### 14. Publish to `itsmecuya/CUYAX` & Developer Hub
Only after Steps 1–13 pass without blockers, publish via either:
- **Automated End-to-End Orchestrator**: Run `.github/workflows/cuyax-official-release.yml` (`gh workflow run cuyax-official-release.yml --repo itsmecuya/cuyax-android --ref main`) using `CUYAX_PUBLICATION_TOKEN` (`contents:write` on `itsmecuya/CUYAX`) and `DEVELOPER_HUB_DISPATCH_TOKEN` (`itsmecuya/itsme-cuya-developer-hub`).
- **Manual Publication**: Create the public GitHub Release on `https://github.com/itsmecuya/CUYAX/releases` using `RELEASE_NOTES_v1.0.0.md` (with verified checksums filled in), publish `latest.json` to the root of `itsmecuya/CUYAX` (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` — `itsmecuya/CUYAX` and `itsmecuya/cuyax` are the same single repository), and apply `distribution/developer-hub/` to `itsmecuya/itsme-cuya-developer-hub`. Never expose `itsmecuya/cuyax-android` CI signing variables, keystores, or workflow secrets.

---

## Next Signed Scraper Maintenance Cycle (YouTube & SoundCloud Spec)

Because `public/js/scrapers/bundle.js.sig` is verified in CI against `cli/bundle-signing-key.pub.pem` (`npm run check:scrapers`), any changes under `src-scrapers/` **must** be re-compiled and signed by the authorized holder of the Ed25519 private key (`MORI_SIGNING_KEY` or `~/.mori-signing/bundle-ed25519.pem`):

```bash
MORI_SIGNING_KEY=/secure/path/bundle-ed25519.pem npm run compile:scrapers
npm run check:scrapers
npm test
```

Technical targets for the next authorized cycle (without bypassing DRM, paywalls, or private/login-only content):
1. **YouTube (`src-scrapers/youtube.js`)**:
   - Observed failures: Server 1 (`hub.convert1s.com/api/download`) returns HTTP 403 Cloudflare; Server 2 (`fancy-sea-5d3d.holy-breeze-fec5.workers.dev`) returns HTTP 403 `{"error":10}` due to expired hardcoded `DEFAULT_API_KEY`.
   - Fix plan: Fetch and decode the live runtime key/auth flow from `https://ytmp3.gl/` (`gamma.gammacloud.net/api/v1/auth` -> `/init`) or verified public extractor endpoints, and propagate HTTP status codes to `currentStatus` across fallback branches.
2. **SoundCloud (`src-scrapers/soundcloud.js`)**:
   - Observed behavior: `client_id` extraction and `api-v2.soundcloud.com/resolve` succeed (`HTTP 200`) on public tracks, but modern tracks increasingly omit `progressive` MP3 streams and return only HLS (`.m3u8`, `audio/mp4` or `audio/mpeg`).
   - Fix plan: Fall back across all `sndcdn.com` script bundles if `.slice(-5)` misses `client_id`, capture `currentStatus` on HTTP failures, and prefer `progressive` -> `hls` `audio/mpeg` -> `hls` `audio/mp4` while reporting accurate stream format labels (`M4A`/`AAC` vs `MP3`).
