# CUYAX dependency and license audit

Audit date: 2026-12-03  
Scope: source metadata inspected from the repository branch and its lockfile. This is a source-metadata audit, not a legal opinion and not yet a complete binary/SBOM audit. No Gradle build or device test was run by this audit.

## Executive result

- The project declares `GPL-3.0` in `package.json`, repeats that declaration in `package-lock.json`, and includes the GNU GPL version 3 text in `LICENSE`.
- The README currently states that distributed binaries must be accompanied by corresponding source and applicable notices. Do not delete or replace the GPL text merely to make the repository look simpler: the actual licensing of the code and upstream components must be established first.
- The lockfile contains 201 installed npm package entries. Their package metadata reports: MIT 150, ISC 17, BSD-2-Clause 17, BlueOak-1.0.0 11, Apache-2.0 2, MPL-2.0 1, Unlicense 1, 0BSD 1. One entry has no license field.
- The one lockfile entry without a `license` field is the local workspace link `node_modules/@coflyn/mori`; its source workspace package is `cli/package.json`, which explicitly declares `GPL-3.0-or-later`. Treat this as missing lockfile metadata, not as evidence that the workspace package has no declared license.
- This lockfile-only count does not establish that all license texts/notices are already shipped in the APK, nor does it cover the resolved Gradle/Maven dependency graph, native libraries, assets, fonts, or code copied from upstream repositories.

## Direct npm dependencies

| Package | Locked version | Declared license |
|---|---:|---|
| `@capacitor-community/media` | 8.0.1 | MIT |
| `@capacitor/android` | 7.6.11 | MIT |
| `@capacitor/app` | 7.1.2 | MIT |
| `@capacitor/cli` | 7.6.11 | MIT |
| `@capacitor/clipboard` | 7.0.4 | MIT |
| `@capacitor/core` | 7.6.11 | MIT |
| `@capacitor/filesystem` | 7.1.9 | MIT |
| `@capacitor/haptics` | 7.0.5 | MIT |
| `@capacitor/ios` | 7.6.11 | MIT |
| `@capacitor/network` | 7.0.4 | MIT |
| `@capacitor/share` | 7.0.4 | MIT |
| `@capgo/capacitor-native-biometric` | 7.6.0 | MPL-2.0 |
| `axios` | 1.21.1 | MIT |
| `cheerio` | 1.2.0 | MIT |
| `fflate` | 0.8.3 | MIT |
| `form-data` | 4.0.6 | MIT |

## Findings requiring follow-up

1. **Workspace lockfile metadata:** `node_modules/@coflyn/mori` is the local `cli` workspace package and has no `license` field in the generated lockfile entry, while `cli/package.json` declares `GPL-3.0-or-later`. Keep the workspace package declaration and its bundled `cli/LICENSE` consistent; verify the exact upstream copyright notices before publishing.
2. **MPL component:** `@capgo/capacitor-native-biometric` is declared MPL-2.0. Determine whether any modifications were made to MPL-covered files and include the MPL notice/source obligations applicable to distributed modifications.
3. **Android dependency closure:** the app module directly declares AndroidX AppCompat, CoordinatorLayout, Core SplashScreen, the Capacitor Android project, the generated Cordova plugin project, and OkHttp 4.12.0. The generated Capacitor Gradle file additionally includes Capacitor Media, App, Clipboard, Filesystem, Haptics, Network, Share, and Capgo Native Biometric projects. The resolved Gradle/Maven runtime graph and each AAR/JAR/native library still need inspection; source declarations alone do not enumerate transitive artifacts or their licenses.
4. **Bundled source/assets:** audit copied upstream source, SVG/JPG/PNG artwork, fonts, and other assets for their own authorship, license, and attribution. A package's SPDX field is not a substitute for its actual license text.
5. **Binary correspondence:** generate an SBOM and a third-party notices bundle from the exact release build; compare it to the exact APK contents and provide the corresponding source for that binary when distributing it under GPLv3.
6. **GPL compatibility/ownership:** confirm the project's own source is legitimately offered under GPL-3.0 and that all included upstream code permits the combined distribution. Do not infer ownership or relicensing authority from the repository's current `LICENSE` file alone.

## Recommended completion criteria

- Run a reproducible license scanner against `package-lock.json` and the resolved Android runtime graph.
- Resolve the one missing npm license metadata entry.
- Collect exact license texts and copyright notices for all distributed dependencies.
- Generate an SPDX or CycloneDX SBOM for the release artifact.
- Verify that the public release contains the correct source archive/source offer and notices for that exact binary.
- Keep the root `LICENSE` only if the project's rights holders have confirmed GPLv3 is the intended project license. Otherwise obtain a documented licensing decision before changing it.

## Launcher and splash separation (related native audit)

The Android manifest previously pointed both launcher icon attributes to `@drawable/ic_launcher_legacy`, bypassing the adaptive launcher resources already present in `mipmap-anydpi-v26`. The proposed fix points the launcher and round launcher attributes to `@mipmap/ic_launcher` and `@mipmap/ic_launcher_round`.

The splash remains intentionally independent from the adaptive launcher icon. Current `AppTheme.NoActionBarLaunch` uses `@drawable/ic_launcher_legacy` over `#0b090d`; the drawable is a vector approximation, while `android/app/src/main/res/drawable/splash.png` is a separate existing raster asset. The user has now supplied two approved 1024×1024 WebP assets (full splash artwork and launcher icon artwork) in the conversation, but binary upload into this repository branch has not yet been completed. Do not claim that the supplied artwork is integrated until both binary files are committed and verified.


## Android resource verification

- `AndroidManifest.xml` now points `android:icon` and `android:roundIcon` to the adaptive resources `@mipmap/ic_launcher` and `@mipmap/ic_launcher_round`.
- Adaptive icon XMLs are present under `mipmap-anydpi-v26` and reference `@drawable/ic_launcher_background` plus `@drawable/ic_launcher_foreground` (the foreground vector is under `drawable-v24`).
- Splash theme is separate and currently references the legacy vector. The user-provided WebP splash/icon assets are not yet present in Git history; this remains an integration blocker, not a completed change.


## Duplicate license-file assessment

The repository has both a root `LICENSE` and `cli/LICENSE`. Their Git blob SHA is identical, so the text is duplicated byte-for-byte. They serve different distribution scopes: the root project declares GPL-3.0, while the `cli` workspace package declares GPL-3.0-or-later and includes its own license file in its npm package `files` list. Do not delete either copy as "useless" without restructuring the package distribution and confirming the applicable license obligations. The duplication itself does not create a new license or change the license terms.

## What is not yet verified

- No resolved Gradle dependency report was available through the repository source inspection, so transitive Android runtime licenses remain unknown.
- No exact release APK was available to inspect in this audit session; no APK SBOM, merged manifest inspection, or packaged notice verification is claimed.
- The user-provided 1024×1024 WebP launcher and splash artwork is present as conversation attachments, but not committed into this branch. The current source still contains the existing adaptive vector launcher art and legacy/vector splash resources.
- No build, emulator run, or physical-device test was executed from this repository branch during this audit.


## Root and CLI license declaration distinction

- Root `package.json` declares `GPL-3.0` for the CUYAX repository/package.
- The nested npm workspace `cli/package.json` identifies itself as `@coflyn/mori`, names `coflyn` as author, points to `coflyn/Mori`, and declares `GPL-3.0-or-later`. Its npm `files` allowlist explicitly includes `LICENSE`.
- Both root `LICENSE` and `cli/LICENSE` currently have the same Git blob SHA (identical text). The CLI package still needs its own license file in its package contents; the identical text should not be interpreted as proof that the two package declarations are identical.
- Do not change either declaration or remove either license file as a cosmetic cleanup. Confirm upstream provenance, copyright ownership, and whether the Android app incorporates or distributes CLI source before attempting any relicensing or redistribution conclusion.

## Existing CI coverage (workflow inspection only)

The repository's `.github/workflows/android-ci.yml` is configured for pull requests and pushes to `main`. It runs `npm ci`, `npm test`, `npx cap sync android`, Android lint, and a debug APK assembly. The API 33 emulator smoke test is explicitly opt-in through `workflow_dispatch`; it is not part of the normal PR job. This audit did not dispatch a workflow or claim a test result. Draft PR creation may cause the configured pull-request CI to run automatically; no manual workflow dispatch was made.


## Android source dependency inventory (declared, not resolved)

Inspected `android/app/build.gradle`, `android/variables.gradle`, `android/build.gradle`, and generated `android/app/capacitor.build.gradle`.

Direct app declarations include:
- AndroidX AppCompat `1.7.1`, CoordinatorLayout `1.3.0`, Core SplashScreen `1.2.0`.
- Capacitor Android project and generated Cordova plugin project.
- OkHttp `4.12.0`.
- Test-only JUnit `4.13.2`, AndroidX Test JUnit `1.3.0`, and Espresso `3.7.0`.
- Build plugins declared in the root Gradle build include Android Gradle Plugin `8.13.0` and Google Services plugin `4.4.4`.

Generated Capacitor app dependencies include Capacitor Community Media, App, Clipboard, Filesystem, Haptics, Network, Share, and Capgo Native Biometric. The npm package versions are declared in root `package.json`; the actual Gradle-resolved Android artifacts and their transitive licenses still require a Gradle dependency report.

The app packages three native binaries named `libmorisec.so` under arm64-v8a, armeabi-v7a, and x86_64. Their provenance, source availability, copyright/license terms, and whether they are generated or third-party binaries have not been established by repository metadata inspected here. This is a release-blocking provenance/notice question until documented by the maintainer.

The repository also has `patches/capgo-native-biometric/LICENSE` and `NOTICE.md`; preserve both while the patched plugin is included. The native biometric patch and all transitive Android artifacts should be included in the eventual binary notice inventory.

## Next evidence required for a complete Android audit

1. Run `./gradlew :app:dependencies --configuration releaseRuntimeClasspath` and retain the exact output.
2. Inspect resolved AAR/JAR metadata and embedded `META-INF/LICENSE*`, `NOTICE*`, and POM license declarations.
3. Establish the source/provenance and redistribution terms for each `libmorisec.so` ABI binary.
4. Generate a release APK SBOM and verify required license/notice files are actually included or otherwise made available as required.
5. Review the upstream origin and license notices for copied Java/Kotlin/JavaScript sources and bundled web assets.

No dependency resolution, binary extraction, SBOM generation, or APK notice test was run in this source-only audit.


## User-supplied approved branding assets — 2026-12-03

The user supplied the two previously missing original CUYAX artwork files as conversation attachments:
- Launcher icon: `cuyax_launcher_icon_original.webp`, 1024×1024, 7,094 bytes, SHA-256 `cb1745271fdeebca0e6311a913d95de5b5ce331cf22736347d5978e82b8d05c8`.
- Splash/loading artwork: `cuyax_launcher_full.webp`, 1024×1024, 17,866 bytes, SHA-256 `540ea5a3eaefd4589a6b5e28275bfe9ef827f2c335f2973534813d24a36e9af5`.

This resolves the missing-artwork input requirement. It does not mean the assets have been committed or integrated: the GitHub write path available in this session has not yet transferred these binary attachments into Git objects. Keep launcher and splash as separate assets; do not redraw, crop, recolor, or combine them. After transfer, validate Android resource packaging and physical rounded-mask/background appearance.


## Current main reconciliation — 2026-12-04

This section supersedes earlier statements in this file that the three `libmorisec.so` binaries remain packaged or are a current release blocker.

- Current main at `9aa59161cf7b9e784826d3e4359bc3d7328433b4` was checked through a fresh recursive Git tree. No paths match `libmorisec`, `scrapers.bin`, `src-scrapers`, or `compile-scrapers`.
- The current `MainActivity.java` and `ShareActivity.java` no longer load MORI native libraries or declare/call `getEngineSecurityKeyNative`. The unused native component was removed; its binary provenance is therefore no longer a blocker for the current main tree.
- CI #289 (run `47297224020`) passed on code commit `d0e3e74472964158e60311bf2f907dd320a5c7f1`; subsequent commits `2ea872a` and `9aa5916` are internal-audit/security-documentation updates only. CI #289 verified unit tests, lint, debug APK assembly, package/runtime-asset checks, checksum, and artifact upload. Emulator/device launch was skipped.
- A signed Release APK/AAB was built successfully in workflow run #8 (`47075442735`), but from old feature-branch commit `374e48b8f3ba6b80b3ced2b7fe5767147ad08dd2`, not current main. Its metadata: package `com.cuyax.app`, versionCode 35, versionName 1.0.0, APK SHA-256 `8c89dba2197e5348b7fde3b14285320919ad2aebcd17afb87c4da15d2add0624`, signing certificate SHA-256 `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`. Do not distribute this artifact as the current-main release.
- The active runtime tree still contains `public/js/scrapers/index.js`, `httpHelper.js`, and generated `bundle.js`; the editable `src-scrapers/` and `scripts/compile-scrapers.mjs` inputs are absent. The corresponding-source/reproducible-build question for the scraper bundle remains open and must be reconciled before a GPL-compliant binary/source distribution.
- PR #1 (`feature/reddit-public-scraper`) remains a draft and open. Its head CI passed on `c97d979`, but the PR is reported non-mergeable/dirty and its adapters are explicitly EXPERIMENTAL pending live endpoint and physical-device verification. Do not treat its green CI as proof of provider availability or merge it into the stable release without conflict resolution and live validation.
- Remaining release gates: exact approved launcher/splash artwork must be committed and verified; resolved Gradle/Maven license closure, third-party notices, and an APK SBOM must be generated from the exact current-main signed build; corresponding-source completeness for scraper runtime must be resolved; current-main signed release build and physical-device smoke/download tests must pass; only then prepare the public source offer and release assets.
- No public release or upload to `itsme-cuya/CUYAX` is claimed by this audit update.
