# Third-Party Notices & Attributions

CUYAX is licensed under the **GNU General Public License v3.0 or later (`GPL-3.0-or-later`)**. See [LICENSE](LICENSE) for the full license text.

This distribution incorporates upstream open-source work, patched Capacitor plugins, npm/CLI workspace packages, Android libraries, and vendored browser libraries. Where GPL-3.0, MPL-2.0, Apache-2.0, MIT, BSD, or ISC notices apply, those notices and attributions are consolidated below.

---

## 1. Upstream Project Origin & Lineage

- **Mori** (`coflyn/Mori` / `@coflyn/mori@1.2.2`)
  - Upstream repository: `https://github.com/coflyn/Mori`
  - Baseline commit: `1b98fa4364ae8f169c07e6f4f95f1398e45259e1`
  - License: **GPL-3.0-or-later**
  - Scope in CUYAX: Core downloader engine lineage, multi-language UI architecture, scraper source modules (`src-scrapers/`), deterministic scraper compiler (`scripts/compile-scrapers.mjs`), Ed25519 scraper bundle verification key (`cli/bundle-signing-key.pub.pem`), and workspace CLI (`cli/`).
  - Heritage note: Upstream Mori also preserves attribution to **Scrapr** heritage in upstream project documentation.
  - Legacy Java package namespace: `com.mori.downloader` is preserved intentionally under `android/app/src/main/java/com/mori/downloader/` for Android class/preference/notification compatibility, while the Android application ID is `com.cuyax.app`.

---

## 2. Local Security Backport (MPL-2.0)

- **`@capgo/capacitor-native-biometric` Android `AuthActivity.java` Backport**
  - Upstream package: `@capgo/capacitor-native-biometric` (`7.6.0` pinned for Capacitor 7; backported file from `8.3.6`)
  - Upstream source: `https://github.com/Cap-go/capacitor-native-biometric/blob/8.3.6/android/src/main/java/ee/forgr/biometric/AuthActivity.java`
  - License: **Mozilla Public License 2.0 (MPL-2.0)**
  - Location in source repository (`itsmecuya/cuyax-android`): `patches/capgo-native-biometric/AuthActivity.java`, `patches/capgo-native-biometric/NOTICE.md`, `patches/capgo-native-biometric/LICENSE`
  - Applied automatically by `postinstall` (`scripts/apply-native-biometric-hardening.mjs`) to backport Android `BiometricPrompt.CryptoObject` biometric hardening (`GHSA-vx5f-vmr6-32wf` mitigation for Android; does not claim remediation for iOS).

---

## 3. Vendored Browser Libraries (`public/js/vendor/`)

- **`pdf-lib` (`public/js/vendor/pdf-lib.min.js`)**
  - Version: `1.17.1` (as cataloged in `sbom.cdx.json`)
  - License: **MIT** (includes Microsoft `tslib` helper header under Apache-2.0 inside bundle preamble)
- **`pdf.js` / `pdfjs-dist` (`public/js/vendor/pdf.min.js`, `public/js/vendor/pdf.worker.min.js`)**
  - Copyright 2023 Mozilla Foundation
  - License: **Apache-2.0** (bundles core-js `3.32.2` helper polyfills under MIT; cMap CDN target configured in `gallery.js` as `pdfjs-dist@3.11.174`)

---

## 4. Direct & Notable npm Runtime / Workspace Dependencies

Complete machine-readable inventory in source repository: `sbom.cdx.json` (CycloneDX 1.5, 241 components across npm, declared Android Maven coordinates, and vendored JS libraries).

Key runtime & tooling dependencies:
- **`@capacitor/core` (`7.6.11`), `@capacitor/android` (`7.6.11`), `@capacitor/ios` (`7.6.11`), `@capacitor/cli` (`7.6.11`)** — MIT
- **`@capacitor/app` (`7.1.2`), `@capacitor/clipboard` (`7.0.4`), `@capacitor/filesystem` (`7.1.9`), `@capacitor/haptics` (`7.0.5`), `@capacitor/network` (`7.0.4`), `@capacitor/share` (`7.0.4`)** — MIT
- **`@capacitor-community/media` (`8.0.1`)** — MIT
- **`@capgo/capacitor-native-biometric` (`7.6.0`)** — MPL-2.0
- **`cheerio` (`1.2.0`)** — MIT (with `cheerio-select@2.1.0` BSD-2-Clause)
- **`express` (`5.3.0`)** — MIT
- **`fflate` (`0.8.3`)** — MIT
- **Workspace CLI (`cli/`): `@clack/prompts` (`^1.9.0`), `linkedom` (`^0.18.15`), `picocolors` (`^1.1.1`)** — MIT / ISC
- **Dev tooling: `esbuild` (`0.28.2`)** — MIT

---

## 5. Android & Native Runtime Libraries

Declared in `android/app/build.gradle`:
- **AndroidX (`appcompat`, `core`, `core-splashscreen`, `coordinatorlayout`, `biometric`)** — Apache-2.0
- **Material Components (`com.google.android.material:material`)** — Apache-2.0
- **OkHttp (`com.squareup.okhttp3:okhttp:4.12.0`) & Okio** — Apache-2.0
- **Apache Cordova Framework (`org.apache.cordova:framework`)** — Apache-2.0
- **Ionic / Capacitor Android Runtime (`:capacitor-android`)** — MIT / Apache-2.0
- **Test-only (`testImplementation` / `androidTestImplementation`)**: `junit:junit` (EPL-1.0), `androidx.test.ext:junit`, `androidx.test.espresso:espresso-core` (Apache-2.0)

---

## 6. Corresponding-Source & Distribution Notes

- Public binary releases published from `https://github.com/itsmecuya/CUYAX` must ship with the exact corresponding source archive matching the tested release commit in `https://github.com/itsmecuya/cuyax-android`, together with `LICENSE` and `THIRD_PARTY_NOTICES.md`.
