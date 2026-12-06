# CUYAX Release Gate Recheck — 2026-12-06 (updated after physical-device test)

## Verified source and automated build state

- Private source of truth: `itsme-cuya/cuyax-android`, branch `main`.
- Release source commit: `47d5f847886dfae9b280f0a4721a34fdcf472197`.
- CI run `47659888160` passed JavaScript lint/dependency audit (including deterministic scraper verification), upstream JavaScript tests, Android Unit Tests, Android Lint, Debug APK assembly, package/scraper asset verification, checksum, and artifact upload.
- Signed Release run `47661088241` completed with conclusion `success` for the release source commit above.
- The signed Release job passed its required four-secret presence check, JavaScript lint/audit, upstream JavaScript tests, Android Unit Tests, Android Lint, signed APK/AAB build, APK identity/signature/metadata verification, temporary keystore cleanup, and APK/AAB artifact uploads.
- The workflow's signing-certificate gate requires SHA-256 fingerprint `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`. Because the certificate-verification step and entire job succeeded, the required fingerprint gate passed. Secret values and keystore bytes were not inspected or exposed.
- The workflow artifact ZIP digests are not the hashes of the APK/AAB files inside those ZIPs. Build metadata sidecars inside the artifacts contain the direct APK/AAB hashes.

## Physical-device validation reported by developer

After downloading the signed Release APK artifact, the developer reported:
- The APK installed successfully after uninstalling the previously installed `com.cuyax.app` build.
- The Release app opens normally.
- App menus/functions tested so far operate normally.
- A real media download completed successfully and was reported as working smoothly.

This is positive physical-device smoke-test evidence for the current signed Release build, but it is not exhaustive coverage of every provider, share target, custom folder, APK self-update, or backup/data flow.

### Install-over-existing conflict

- The old and new builds both use application ID `com.cuyax.app`.
- Android rejected installation over the existing app; installation succeeded after the old app was uninstalled.
- A signing-certificate mismatch between the installed build and the Release build is the leading explanation, but the old installed APK certificate has not yet been extracted and compared. Do not describe the cause as conclusively proven.
- Preserve the official Release signing key for all future updates. Do not rotate it. A future update must be signed by the same certificate as the currently installed Release build to install over it without uninstalling.

### Google Play Protect warning

The developer reports that Play Protect displayed a warning describing the app as potentially harmful, while offering a user-controlled “install anyway” path. The app was installed and the tested download worked.
- This warning is not proof that the app contains malware, but neither does successful CI/signature verification establish that the warning is a false positive.
- No claim of Google Play Protect approval or malware-free certification is made.
- Keep this as an open security/reputation investigation. Do not advise users to disable Play Protect globally or present bypassing the warning as a fix.
- Review the exact warning classification, package reputation, permissions, network behavior, and binary scan results before broad public promotion.

## Build metadata observations

From `android/app/build.gradle`:
- `applicationId` is `com.cuyax.app`.
- `namespace` remains `com.mori.downloader`.
- `versionCode` is 35 and `versionName` is `1.0.0`.

Do not rename the legacy Java namespace as cosmetic cleanup. Android package/class references, persisted preference keys, notification channels, and installed-app data may depend on it. Any migration requires a compatibility plan and regression tests.

## Android permission and storage observations

Manifest declares:
- `MANAGE_EXTERNAL_STORAGE`
- `REQUEST_INSTALL_PACKAGES`
- legacy storage permissions and Android 13 media read permissions
- `usesCleartextTraffic="true"`
- `requestLegacyExternalStorage="true"`

Prior source audit establishes that `MANAGE_EXTERNAL_STORAGE` is used for custom/broad download-folder support and `REQUEST_INSTALL_PACKAGES` supports the in-app APK install/update flow. Do not remove these blindly; they require feature-preserving redesign and device tests if reduced.

The FileProvider paths XML includes a broad `<external-path path="."/>` root. Narrowing it may break share/export/install paths; first inventory all FileProvider call sites and test every affected flow.

Cleartext HTTP is enabled application-wide. Scraper endpoints include HTTP and HTTPS support; do not disable globally until endpoint inventory and regression tests prove HTTPS-only compatibility. A narrowly scoped network security configuration is preferable if supported.

## Licensing and public distribution

- The private README states CUYAX derives in part from Mori and preserves applicable upstream notices.
- The editable scraper source modules and deterministic compiler have been restored; CI runs `npm run check:scrapers` to verify the committed bundle and signature reproducibly.
- The public repository README promises a complete corresponding-source archive and required notices for each public binary release.
- No public GitHub Release has been published yet.
- Before publishing APK/AAB, prepare an exact source archive corresponding to release source commit `47d5f847886dfae9b280f0a4721a34fdcf472197`, include build scripts and applicable upstream/third-party notices, and verify GPL-3.0 corresponding-source obligations. Documentation-only commits after that source commit must not be confused with the source used to build the tested APK/AAB.

## Remaining release gates

1. Compare the old installed APK certificate with the official Release certificate if the exact old APK is still available; otherwise retain the cause as probable, not confirmed.
2. Continue device regression tests for share targets, multiple supported providers, custom folder selection, in-app APK update/install, and data/backup behavior.
3. Investigate the Play Protect warning without asking users to disable protection; distinguish reputation/sideload warning from a malware detection.
4. Generate and verify the exact corresponding-source archive for release commit `47d5f847886dfae9b280f0a4721a34fdcf472197`, including GPL-3.0 and upstream/third-party notices.
5. Prepare release notes and direct APK/AAB/source-archive checksums.
6. Publish APK, AAB if desired, exact source archive, checksums, and release notes to the public `itsme-cuya/CUYAX` Releases page only after the source-compliance gate is satisfied.

## Conclusion

The scraper-source reproducibility gap is closed. CI and signed Release workflows passed, the Release signing-certificate gate passed, and the developer reports successful physical-device launch and download testing. CUYAX is **not yet publicly released**: corresponding-source packaging, final device regression coverage, Play Protect investigation, and public release publication remain outstanding.


## Corresponding-source archive workflow added — 2026-12-06

- Added `.github/workflows/cuyax-source-archive.yml` on `main` (workflow commit `20778902339a1dfcd9f5d732fa01a90dcdf0e396`).
- The workflow is manually dispatched and defaults to the exact signed Release source commit `47d5f847886dfae9b280f0a4721a34fdcf472197`.
- It checks out and verifies the exact 40-character commit, creates a ZIP from the tracked Git tree (without private keys, secrets, generated build outputs, or installed dependencies), validates ZIP integrity, writes a source manifest, calculates SHA-256 checksums, and uploads a temporary workflow artifact for 30 days.
- This workflow has been committed but **has not been run yet**. Its output is not a public download until the artifact is downloaded and attached to the corresponding public GitHub Release.
- The workflow does not rebuild the APK/AAB and does not consume the Android build pipeline.
- The public `itsme-cuya/CUYAX` repository still has no GitHub Releases at the time of this check.
- License review remains open: the archive contains the tracked source tree, GPL-3.0 project license, MPL-2.0 backport notice/license, and CycloneDX SBOM; the SBOM and source snapshot still need a final third-party notice/license completeness review before binary publication.


## SBOM workspace-license metadata reconciliation — 2026-12-06

- The CycloneDX SBOM originally had one component without a declared license: `@coflyn/mori`.
- Cross-checking the exact workspace package metadata at release source commit `47d5f847886dfae9b280f0a4721a34fdcf472197` confirmed `cli/package.json` declares version `1.2.2`, license `GPL-3.0-or-later`, and repository `https://github.com/coflyn/Mori.git`; `package-lock.json` resolves the workspace as `cli`.
- Corrected the SBOM component on current `main` to version `1.2.2`, purl `pkg:npm/%40coflyn/mori@1.2.2`, and license `GPL-3.0-or-later` in commit `1d05be58e5ce3adbccec3095ae616e1fd5b2e925`.
- This is a documentation/inventory correction after the tested Release source commit. It does not alter the already-built APK/AAB or the exact source snapshot used to build them.
- The release-source snapshot itself already contains the authoritative `cli/package.json` license declaration. The SBOM in that historical snapshot retains the original incomplete component metadata; the corrected current-main SBOM is supplementary and must not be substituted while claiming it is byte-for-byte part of the tested build commit.
- Remaining third-party license-text/notice completeness review is still required. A CycloneDX inventory alone is not proof that all binary-distribution notice obligations are satisfied.


## Play Protect warning triage — 2026-12-06

- The developer reports the install-time Indonesian warning: "aplikasi ini mungkin berbahaya" / installing may harm the device, with a user-visible "Tetap install" option. This wording alone is insufficient to identify Google's exact classification; do not label it a confirmed false positive or confirmed malware detection.
- Google’s official [Developer Guidance for Google Play Protect Warnings](https://developers.google.com/android/play-protect/warning-dev-guidance) distinguishes several cases, including "Harmful app blocked", "App scan recommended", sensitive-permission blocks, and warnings for apps unknown to Play Protect. These have different meanings and remediation paths. Google says developers may appeal a warning classification after reviewing the app against its policies.
- The release source manifest declares INTERNET, foreground-service/data-sync, notifications, legacy/media storage, MANAGE_EXTERNAL_STORAGE, VIBRATE, WAKE_LOCK, and REQUEST_INSTALL_PACKAGES. It does **not** declare RECEIVE_SMS, READ_SMS, SEND_SMS, BIND_ACCESSIBILITY_SERVICE, or BIND_NOTIFICATION_LISTENER_SERVICE in the inspected manifest. This rules out those particular manifest declarations in this snapshot, not all possible runtime or SDK behavior.
- The broad storage and package-install permissions are feature-related in the existing source audit and still need least-privilege/product-policy review; do not remove them blindly.
- Required next evidence: exact screenshot of the Play Protect dialog (including title, body, buttons, and any "Details" / app name text), and ideally the result after choosing Google's scan option if offered. Keep Play Protect enabled. Do not instruct users to bypass or disable protection.
- Official references: [Play Protect warning guidance](https://developers.google.com/android/play-protect/warning-dev-guidance), [on-device protections](https://developers.google.com/android/play-protect/client-protections), and [Potentially Harmful Applications](https://developers.google.com/android/play-protect/potentially-harmful-applications).


## WebView Runtime, Landing Decoupling, Dependency & Notice Audit — 2026-12-06

- **Consolidated Third-Party Notices**: Added `/THIRD_PARTY_NOTICES.md` and updated `/LICENSE_AUDIT.md` covering upstream Mori (`coflyn/Mori`, `@coflyn/mori@1.2.2`, `GPL-3.0-or-later`), MPL-2.0 Android `CryptoObject` backport (`patches/capgo-native-biometric/`), vendored `pdf-lib`/`pdfjs-dist`, 241 CycloneDX components (`sbom.cdx.json`), and 86 resolved Android Gradle runtime dependencies.
- **Verified Runtime & UI Bug Fixes**:
  - `public/js/modules/gallery.js`: Defined `cleanPath` before `audio.onerror` in `renderAudioInViewer` (eliminating `ReferenceError`), and tied `loadVideoThumbnailAsync` queue completion to `extractCanvasThumb` callback with a safety fallback timeout.
  - `public/js/modules/download.js`: Replaced byte-by-byte `.reduce()` PDF base64 conversion with chunked `Uint8Array` encoding.
  - `public/js/ui/nativeDownload.js`: Preserved generated filenames on the web fallback `<a download>` anchor.
  - `public/js/share.js`: Aligned `getFolderForPlatform` default folder to `Download/CUYAX`.
  - `public/js/components/player.js`: Prevented stale `mori-loading` class on already-initialized local sources and consolidated duplicate `video.onloadedmetadata` handlers.
  - `public/js/ui/result.js`: Used `originalUrl || urlInput?.value || ""` for preview mode classification and revoked temporary PDF `blob:` URLs after web download.
  - `public/js/modules/tools/storageHelper.js` & `public/js/modules/tools/index.js`: Guarded post-write media-scanner calls in `try/catch` and normalized PDF-to-Image history type to `"IMAGE"`.
  - `landing/`: Removed Vercel Web Analytics script, fixed broken `CUYAXassets/icon.png` meta URLs, updated `theme-color` to `#0b090d`, updated GitHub API/release/changelog endpoints in `landing/js/main.js` from `coflyn/Mori` to `itsme-cuya/CUYAX`, removed stale `getmori.vercel.app` references in `robots.txt`/`sitemap.xml`, and aligned FAQ copy with unreleased iOS/CLI status.
- **Live Server & Upstream Verification Snapshot (2026-12-06)**:
  - Local proxy (`/server.js`) passed live SSRF blocking tests (`127.0.0.1`, `169.254.169.254`, `10.0.0.1` -> HTTP `400`) and public proxy/download tests.
  - Tools verified live: `animeSearch` (`api.trace.moe`), `tiktokFinder` (`tikuserfinder.com`), `usernameChecker` (29 checks, 0 errors), and `linkResolver` (`move2link` bypass).
  - Scrapers verified live from container egress: Pixiv, Pinterest, Bilibili, TikTok (`tiktokio`), Spotify (`spotidown`), Bandcamp, and Apple Music metadata extraction (`applemusic_resolve:` token); YouTube (`gg`/`mobi`), Twitter (`tvd`/`savetwt`), Instagram (`indown`/`savevid`), Facebook, Reddit, and SoundCloud encountered upstream rate-limits, CF/403 blocks, timeouts, or upstream markup rejections from the server IP.
- **Unchanged Android & Release Gates**: Native Gradle builds (`./gradlew`), APK/AAB signing verification, ADB/physical-device re-tests, Play Protect dialog capture, and public GitHub Release publication require a JDK 21 + Android SDK + official keystore environment outside this web/Node workspace.

