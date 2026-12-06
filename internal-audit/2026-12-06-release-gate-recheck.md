# CUYAX Release Gate Recheck — 2026-12-06

## Scope and verified state

- Private source of truth: `itsme-cuya/cuyax-android`, branch `main`.
- Current branch head at review time: `4f257c0aef6b4c3d0f7a55d310a27c9857e839bf`. This is a documentation-only audit commit whose parent is the CI-tested source commit `3e564289b9f2512025310bed05a91a8607f99cb9`.
- CI run `47659888160` for the source commit completed successfully: JavaScript lint/dependency audit (including `npm run check:scrapers`), upstream JS tests, Android Unit Tests, Android Lint, Debug APK assembly, package/scraper asset verification, checksum, and artifact upload all passed.
- Android emulator launch smoke test was skipped. The produced APK is a Debug APK, not the signed production Release APK.
- Public distribution repository `itsme-cuya/CUYAX` is public and currently has no GitHub Releases (API returned an empty release list).

## Release workflow findings

File: `.github/workflows/android-release-apk.yml`.

- Workflow is manual-only (`workflow_dispatch`).
- It requires all four secrets: `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, and `CUYAX_RELEASE_KEY_PASSWORD`; it deliberately refuses debug-signing fallback.
- It verifies the signing certificate SHA-256 against `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`. The actual secret values and keystore cannot be inspected through this review, so the match is unverified until the workflow runs.
- It builds APK and AAB, checks package ID `com.cuyax.app`, and uploads both only as private workflow artifacts (30-day retention). It does not create a GitHub Release or publish assets to `itsme-cuya/CUYAX`.
- Release workflow runs JS lint, scraper reproducibility/signature check, npm audit, JS tests, and Android lint, but does not currently run Android Unit Tests. Add parity with CI before treating it as a release gate.
- No supported workflow-dispatch or release-publication action was available in the connected GitHub tool set during this review; no new Actions run was triggered.

## Build metadata observations

From `android/app/build.gradle`:
- `applicationId` is `com.cuyax.app`.
- `namespace` remains `com.mori.downloader`.
- `versionCode` is 35 while `versionName` is `1.0.0`.

The legacy Java namespace and internal identifiers are not necessarily user-visible branding. Do not rename them as a cosmetic cleanup: Android package/class references, persisted preference keys, notification channels, and installed-app data may depend on them. Any migration requires a compatibility plan and regression tests. Confirm whether versionCode/versionName are intentional before the first official release.

## Android permission and storage observations

Manifest declares:
- `MANAGE_EXTERNAL_STORAGE`
- `REQUEST_INSTALL_PACKAGES`
- legacy storage permissions and Android 13 media read permissions
- `usesCleartextTraffic="true"`
- `requestLegacyExternalStorage="true"`

Prior source audit establishes that `MANAGE_EXTERNAL_STORAGE` is used for custom/broad download-folder support and `REQUEST_INSTALL_PACKAGES` supports the in-app APK install/update flow. Do not remove these blindly; they require feature-preserving redesign and device tests if reduced.

The FileProvider paths XML currently includes `<external-path path="."/>`, a broad external-storage root. Narrowing it may break share/export/install paths; first inventory all FileProvider call sites and test every affected flow.

Cleartext HTTP is enabled application-wide. Scraper endpoints include HTTP and HTTPS support; do not disable globally until endpoint inventory and regression tests prove HTTPS-only compatibility. A narrowly scoped network security configuration is preferable if supported.

## Licensing and public distribution

- Public README correctly states that CUYAX is derived in part from Mori and that applicable upstream copyright/license notices must remain. This legal provenance should not be removed as cosmetic branding.
- The README promises that each public binary release will include the complete corresponding source archive and required notices. No public release currently exists.
- Before publishing any APK, prepare an exact source archive for the same source commit, include build scripts and upstream/third-party notices, and verify GPL-3.0 corresponding-source obligations. Do not publish the APK alone.

## Release blockers

1. Verify the four release secrets exist and the resulting signing certificate matches the expected fingerprint.
2. Run the signed release workflow and inspect APK/AAB signatures, package ID, version metadata, hashes, and install/update behavior on a physical device.
3. Add Android Unit Tests to the release workflow gate.
4. Complete the exact corresponding-source archive and notice package.
5. Publish APK, AAB if desired, source archive, checksums, and release notes to the public `itsme-cuya/CUYAX` Releases page.
6. Complete runtime tests for emulator/device launch, share target, downloader providers, custom folder selection, APK update/install, backup/data behavior, and network/SSL settings.

## Conclusion

The scraper-source reproducibility gap is closed and the current CI-tested source passes the available automated debug gates. CUYAX is **not yet release-ready**: signed release output, certificate match, physical-device release smoke test, corresponding-source package, and public release publication remain unverified or incomplete.
