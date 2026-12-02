# CUYAX dependency and license audit

Audit date: 2026-12-03  
Scope: repository metadata currently available on the `main` branch. This is a source-metadata audit, not a legal opinion and not yet a complete binary/SBOM audit.

## Executive result

- The project declares `GPL-3.0` in `package.json`, repeats that declaration in `package-lock.json`, and includes the GNU GPL version 3 text in `LICENSE`.
- The README currently states that distributed binaries must be accompanied by corresponding source and applicable notices. Do not delete or replace the GPL text merely to make the repository look simpler: the actual licensing of the code and upstream components must be established first.
- The lockfile contains 201 installed npm package entries. Their package metadata reports: MIT 150, ISC 17, BSD-2-Clause 17, BlueOak-1.0.0 11, Apache-2.0 2, MPL-2.0 1, Unlicense 1, 0BSD 1. One entry has no license field.
- This lockfile-only count does not establish that all license texts/notices are already shipped in the APK, nor does it cover Gradle/Maven dependencies, native libraries, assets, fonts, or code copied from upstream repositories.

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

1. **Workspace package metadata gap:** the lockfile has one package entry, `node_modules/@coflyn/mori`, without a `license` field. The workspace package `cli` declares `GPL-3.0-or-later`. Confirm the actual published/source package metadata and preserve its license/copyright notices.
2. **MPL component:** `@capgo/capacitor-native-biometric` is declared MPL-2.0. Determine whether any modifications were made to MPL-covered files and include the MPL notice/source obligations applicable to distributed modifications.
3. **Android dependency closure:** inspect the resolved Gradle/Maven runtime dependency graph and each AAR/JAR/native library. The npm lockfile does not include this graph.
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

The splash remains intentionally independent: `AppTheme.NoActionBarLaunch` continues to use the dedicated vector drawable `@drawable/ic_launcher_legacy` on the dark `#0b090d` splash background. This preserves the square CUYAX splash treatment instead of reusing the adaptive launcher asset. The original approved debug JPG is not present in the current repository branch, so this branch does not fabricate or replace that artwork.
