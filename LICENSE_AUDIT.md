

## Mori v4.8.0 Sync & Dependency Hardening Reconciliation — 2026-12-06

- Removed `axios` and `form-data` from root `package.json`; `/server.js` now uses Node.js built-in `http` and `https` with custom per-socket DNS-pinning (`createSafeLookup`) and full IANA IPv4/IPv6 special-purpose CIDR enforcement.
- Removed stale `/bun.lock`, generated clean npm `package-lock.json`, and updated build-tooling `tar` override to `8.1.3`, reducing `npm audit --json` to `0` critical, `0` high, `0` low, and `1` moderate advisory (`GHSA-vx5f-vmr6-32wf` on `@capgo/capacitor-native-biometric@7.6.0`, which remains intentionally pinned for Capacitor 7 compatibility and mitigated via the CryptoObject backport in `patches/capgo-native-biometric/AuthActivity.java`).
- Added `express@5.3.0` (`MIT`) to root `package.json` for local/web preview hosting.
- Restored `scripts/apply-native-biometric-hardening.mjs` (`postinstall`) to enforce the CryptoObject patch on `node_modules/@capgo/capacitor-native-biometric`.
- Restored upstream `src-scrapers/` (all 21 editable scraper modules), `scripts/compile-scrapers.mjs`, `public/js/scrapers/bundle.js.sig`, and `cli/bundle-signing-key.pub.pem` from upstream `coflyn/Mori` (commits `d99fff812b5cbfdd3cd06a39758002bfd4123f61` / `1b98fa4364ae8f169c07e6f4f95f1398e45259e1`), and removed `src-scrapers/` and `scripts/` from `.gitignore`.
- Verified `node scripts/compile-scrapers.mjs --check` (`npm run check:scrapers`) produces a byte-for-byte identical match (`SHA-256: 649f217d8a0bdb4458adbf893a42269cd4a83d11c78bf419b4107eb95ce50600`) and passes Ed25519 signature verification against `public/js/scrapers/bundle.js` (`scrapers-version.json` v9).
- Generated CycloneDX 1.5 inventory in `sbom.cdx.json` (241 components) covering resolved `package-lock.json` npm entries, declared Android Maven coordinates, and vendored browser libraries (`pdf-lib`, `pdfjs-dist`).
- **Remaining release gates**:
  1. Android Gradle verification (`./gradlew :app:testDebugUnitTest :app:lintDebug :app:assembleDebug :app:assembleRelease`) and resolved Gradle dependency reports must pass on a JDK 21 + Android SDK runner (CI workflow `.github/workflows/android-ci.yml` / `android-release-apk.yml`).
  2. Approved binary launcher/splash artwork files must be verified against the exact release APK/AAB artifact before public publication.

## Dependency, Notice & Packaging Audit Reconciliation — 2026-12-06

- **Consolidated Third-Party Notices**: Created `/THIRD_PARTY_NOTICES.md` consolidating upstream Mori (`coflyn/Mori`, `@coflyn/mori@1.2.2`, `GPL-3.0-or-later`), MPL-2.0 `@capgo/capacitor-native-biometric` Android `CryptoObject` backport (`patches/capgo-native-biometric/NOTICE.md` + `LICENSE`), vendored browser scripts (`pdf-lib@1.17.1` MIT, `pdf.js`/`pdfjs-dist` Mozilla Foundation Apache-2.0 + core-js `3.32.2` MIT), npm runtime dependencies, and Android Gradle runtime dependencies documented in `internal-audit/CUYAX_ANDROID_RESOLVED_DEPENDENCY_AUDIT_2026-12-03.md`.
- **Isolated npm Vulnerability Audit Verified**: Running `npm audit --json` in an isolated workspace with root `package.json` + `cli/package.json` audited 236 packages (209 prod, 27 dev) with `0` critical, `0` high, `0` low, and `1` moderate advisory (`GHSA-vx5f-vmr6-32wf` on pinned `@capgo/capacitor-native-biometric@7.6.0`, mitigated on Android via `patches/capgo-native-biometric/AuthActivity.java`; semver-major upgrade `>=8.3.6` requires Capacitor 8+).
- **SBOM Summary (`sbom.cdx.json`)**: 241 total components, 0 undeclared licenses (`181 MIT`, `18 ISC`, `17 BSD-2-Clause`, `10 BlueOak-1.0.0`, `9 Apache-2.0`, `1 MPL-2.0`, `1 GPL-3.0-or-later`, `1 BSD-3-Clause`, `1 0BSD`, `1 Unlicense`, `1 EPL-1.0` test-only JUnit). Note `sbom.cdx.json` records `pdfjs-dist@3.32.2` from its embedded core-js string while `gallery.js` references `pdfjs-dist@3.11.174` cMaps.
- **Release Gate Honesty**: Note that Android Gradle builds, APK/AAB signing verification, Play Protect dialog triage, and public GitHub Release publication remain environment-gated outside this web/Node container (no JDK, Android SDK, ADB, keystore, or `.git` metadata is present locally).

