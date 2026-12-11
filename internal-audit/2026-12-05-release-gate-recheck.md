# CUYAX release-gate recheck

Audit date: 2026-12-05  
Repository: `Adminpapsky/cuyax-android`  
Branch: `main`  
Audited commit: `accb475c8076b3b288902a981c0ead8564eebb4f`

This is a source-tree and workflow-configuration recheck. It is not a legal opinion, vulnerability scan, resolved dependency report, APK inspection, build, or device test.

## Verified current tree

- Main HEAD: `accb475c8076b3b288902a981c0ead8564eebb4f` (tree `accb475c8076b3b288902a981c0ead8564eebb4f`).
- The repository contains the scraper runtime at `public/js/scrapers/index.js`, `httpHelper.js`, and `bundle.js`; the bundle is 86,376 bytes.
- No editable `src-scrapers/` directory or `scripts/compile-scrapers.mjs` build input exists in the recursive main tree.
- The scraper loader and runtime still identify the engine as Mori; `index.js` carries a GPLv3 / 2026 coflyn copyright header. The exact upstream source revision and reproducible bundle build are not established by this tree.
- No `libmorisec.so`, `scrapers.bin`, or other `.so`, `.aar`, or application `.jar` payload is present in the current source tree (Gradle wrapper JAR is present).
- `patches/capgo-native-biometric/LICENSE` and `NOTICE.md` are present and must be preserved while that plugin remains included.
- `LICENSE_AUDIT.md` contains historical sections that describe older tree states (including prior MORI native libraries and earlier icon references). Do not use those historical statements as current facts without checking their dated reconciliation notes.

## Workflow configuration

- `.github/workflows/android-ci.yml` runs on push to `main` and pull requests, with `internal-audit/**` excluded through `paths-ignore`. Its normal job runs npm tests, Capacitor sync, Android unit tests, lint, and debug APK assembly.
- Emulator smoke testing is conditional on an explicit `workflow_dispatch` with `run_emulator=true`; it is not part of normal CI.
- `.github/workflows/android-dependency-audit.yml` supports pull requests touching Android/dependency files and `workflow_dispatch`. It runs `npm ci`, Capacitor sync, then captures both `debugRuntimeClasspath` and `releaseRuntimeClasspath` Gradle dependency reports and fails on FAILED/UNRESOLVED entries. It does not itself produce an SBOM or license notices.
- `.github/workflows/android-release-apk.yml` is manual-dispatch only. It requires the four CUYAX release signing secrets, checks the signing certificate against the pinned SHA-256 fingerprint, then builds signed APK and AAB. The GitHub connector used for this audit does not expose a workflow-dispatch action, so no release workflow was started.

## Current Android manifest risk review

The current `AndroidManifest.xml` declares:

- `android:usesCleartextTraffic="true"`
- `android:allowBackup="true"`
- `MANAGE_EXTERNAL_STORAGE`
- `REQUEST_INSTALL_PACKAGES`
- legacy storage permissions plus Android 13 media read permissions
- foreground data-sync service and notification permissions

These permissions/settings may have valid product reasons, but the source review has not established that each is required or that cleartext traffic / backup behavior is safe for the app's actual data. Do not remove them blindly: trace runtime use, target SDK behavior, user-facing disclosure, and storage/download flows first. Treat this as a privacy/security review gate before public release.

The launcher currently references `@drawable/cuyax_brand_icon` for both `android:icon` and `android:roundIcon`. The approved original WebP artwork mentioned in the prior audit is not represented by these manifest references. Do not claim the original approved artwork is integrated until its actual Android resource files are committed and verified in an APK.

## Release blockers / evidence still missing

1. **Scraper corresponding source:** identify the exact upstream source commit/license/copyright and provide the complete corresponding source plus reproducible build inputs for the bundled runtime. Do not remove attribution or distribute a binary while treating the source question as resolved.
2. **npm vulnerabilities:** the previous install summary reported 3 vulnerabilities (1 moderate, 2 high), but exact advisories and dependency paths have not been recorded in this audit. Do not use `npm audit fix --force`; obtain the full audit JSON/report first.
3. **Android dependency/license closure:** run the existing dependency-audit workflow and retain its Gradle reports; inspect resolved artifacts and their POM/license/NOTICE metadata. The workflow is configured but no run/artifact is verified here.
4. **SBOM and notices:** generate an SPDX or CycloneDX SBOM and third-party notices from the exact release build, then verify the packaged/source-offer contents.
5. **Permission/privacy review:** trace the manifest permissions and cleartext/backup settings to code paths and documented behavior.
6. **Branding resources:** integrate the approved launcher and splash assets as separate resources and verify adaptive/round masks and splash rendering in the built APK.
7. **Current-main signed release:** no signed APK/AAB built from this audited main commit is verified.
8. **Runtime validation:** no current-main emulator launch, real downloader flow, share-intent flow, or physical-device test is verified by this audit.
9. **Public release:** no public release upload is claimed.

## Workflow efficiency

The normal CI excludes changes under `internal-audit/**`, so this evidence note is intentionally isolated from app source and does not trigger a redundant build. Do not trigger another full CI run unless application/build inputs change or a specific validation is required.
