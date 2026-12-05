# CUYAX dependency and Android resource follow-up

Audit date: 2026-12-05
Base: `45e5aa5adf6345adf1a2c1b7751432ec2d76432a`
Scope: source-level verification only. No dependency install, Gradle resolution, build, APK inspection, or device test was performed in this pass.

## 1. npm direct dependency usage review

The current root `package.json` declares `axios@^1.16.0` and `form-data@^4.0.6` as direct dependencies.

A repository code-search review found no direct import/require of either package in application or CLI source. The code paths found in `cli/engine.js`, `public/js/share.js`, and `public/js/downloader/resolver.js` construct multipart request bodies and content-type boundaries manually; these matches are not imports of the `form-data` package. The `axios` search results were limited to metadata, lockfile, changelog, and audit documents.

This is a strong candidate for removing both direct dependencies, but this audit does not remove them. Before removal, confirm that no dynamically loaded code, build script, optional runtime, or transitive consumer expects either package; then regenerate the lockfile with the repository's pinned Node/npm toolchain, run `npm ci`, tests, Capacitor sync, and CI. Do not use `npm audit fix --force`.

The previously recorded advisory status remains unchanged: the current lock has `axios@1.21.1` and `form-data@4.0.6`; a third-party report published 2026-12-05 concerning form-data 4.0.6 remains unresolved pending maintainer confirmation and usage review. No live `npm audit --json` result was produced here.

## 2. Android dependency scope

Source declarations currently show:
- App runtime direct Maven declarations: AndroidX AppCompat, CoordinatorLayout, Core SplashScreen, Capacitor Android project, generated Capacitor Cordova plugin project, and OkHttp 4.12.0.
- Generated Capacitor module projects: Community Media, App, Clipboard, Filesystem, Haptics, Network, Share, and Capgo Native Biometric.
- Test-only declarations: JUnit, AndroidX Test JUnit, and Espresso.
- Build plugins: Android Gradle Plugin 8.13.0 and Google Services 4.4.4.
- Gradle wrapper distribution: Gradle 8.14.3.

These are declarations, not the resolved release runtime graph. The existing dependency-audit workflow only saves debug/release dependency tree text; it does not yet create an SBOM, collect license metadata, or package third-party notices. No claim is made that the resolved graph or notices have been verified.

## 3. Native biometric MPL backport

The postinstall script pins `@capgo/capacitor-native-biometric` to 7.6.0 and copies the repository's `patches/capgo-native-biometric/AuthActivity.java` into the installed package. The local NOTICE identifies the copied source as the upstream 8.3.6 AuthActivity.java and identifies MPL-2.0. The repository retains a local MPL-2.0 license text and NOTICE. Preserve the source patch, license, and notice together; verify the installed package contents and exact diff against the stated upstream tag in the release build.

## 4. Android launcher resource discrepancy

The current `AndroidManifest.xml` points both `android:icon` and `android:roundIcon` to `@drawable/cuyax_brand_icon`. This is a vector drawable. Adaptive launcher resources also exist under `mipmap-anydpi-v26/ic_launcher.xml` and `ic_launcher_round.xml`, but the manifest does not currently reference them.

The splash theme separately points to `@drawable/ic_launcher_legacy`. Therefore prior statements in this audit file claiming that the manifest points to `@mipmap/ic_launcher` and `@mipmap/ic_launcher_round` do not describe the current main source and must not be treated as current-state verification. No icon or splash resource was changed in this pass. Confirm intended launcher mask/background behavior on Android 8+ and legacy launcher behavior before changing manifest references.

## 5. FileProvider scope reminder

Current `res/xml/file_paths.xml` grants configured roots for the shared external-storage root, app cache, app external-files directory, and app internal files directory. The provider remains non-exported with URI grants, and the inspected call sites had path-policy checks, but the configured `external-path path="."` remains broad. Narrowing it without a complete inventory of every URI issuance and download/share path could break supported flows. Treat it as a test-backed hardening task, not a cosmetic manifest edit.

## Remaining evidence required

1. Reproducible `npm ci` and `npm audit --json` output with Node/npm versions and exact advisory paths.
2. Safe dependency-removal experiment for unused direct npm dependencies, followed by full tests/build.
3. Resolved `releaseRuntimeClasspath` and debug graph from the actual workflow run.
4. SPDX or CycloneDX SBOM, exact dependency license texts/notices, and packaged-notice verification against the exact release APK.
5. Verified source/notice correspondence for the MPL backport.
6. Launcher and FileProvider behavior tests on supported Android versions.
7. Corresponding-source/provenance resolution for scraper distribution remains a separate release gate.

No application code, dependency declaration, manifest, permission, network policy, or release artifact was modified by this audit.
