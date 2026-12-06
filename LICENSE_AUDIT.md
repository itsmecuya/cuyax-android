

## Mori v4.8.0 Sync & Dependency Hardening Reconciliation — 2026-12-06

- Removed `axios` and `form-data` from root `package.json`; `/server.js` now uses Node.js built-in `http` and `https` with custom per-socket DNS-pinning (`createSafeLookup`) and full IANA IPv4/IPv6 special-purpose CIDR enforcement.
- Removed stale `/bun.lock`, generated clean npm `package-lock.json`, and updated build-tooling `tar` override to `8.1.3`, reducing `npm audit --json` to `0` critical, `0` high, `0` low, and `1` moderate advisory (`GHSA-vx5f-vmr6-32wf` on `@capgo/capacitor-native-biometric@7.6.0`, which remains intentionally pinned for Capacitor 7 compatibility and mitigated via the CryptoObject backport in `patches/capgo-native-biometric/AuthActivity.java`).
- Added `express@5.3.0` (`MIT`) to root `package.json` for local/web preview hosting.
- Updated `public/js/scrapers/bundle.js` (`scrapers-version.json` v9) and `cli/engine.js` from upstream Mori v4.8.0 (`coflyn/Mori`).
- Generated CycloneDX 1.5 inventory in `sbom.cdx.json` covering resolved `package-lock.json` npm entries, declared Android Maven coordinates, and vendored browser libraries (`pdf-lib`, `pdfjs-dist`).
- **Open release blockers unchanged**:
  1. Unbundled corresponding source inputs (`src-scrapers/` and `scripts/compile-scrapers.mjs`) for `public/js/scrapers/bundle.js` are still absent in this repository and remain required prior to any GPL-3.0 public binary release.
  2. Approved binary launcher/splash artwork files and resolved Gradle dependency reports from CI must still be verified against the exact release APK/AAB artifact.
  3. Android Gradle build, unit tests (`PublicInternetDnsTest`), lint, and physical-device/emulator execution require an Android SDK + JDK runner and were not run inside the web/Node container.
