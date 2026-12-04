# CUYAX Android Resolved Dependency Audit

Date: 2026-12-03
Branch: `fix/launcher-splash-license-audit`
Audited commit: `edd50155b7f4610c3a059f9a5f72e0625a5f954f`
Workflow: `CUYAX Android Dependency Audit`, run #2 (success)
Artifact: `cuyax-android-resolved-dependencies`
Artifact SHA-256: `0952ce6f55bab185491ab640f88eb6ab650dda74c6501748ad0e84320a2dd4b6`

## Result

Gradle successfully resolved both `debugRuntimeClasspath` and `releaseRuntimeClasspath`. Parsing the reports yields 86 distinct resolved module coordinates in each configuration. The two configurations resolve to the same module/version set in this run. Neither report contains `FAILED` or `UNRESOLVED`.

The reports are preserved in the GitHub Actions artifact (14-day retention), not committed as generated build output.

## Notable resolved runtime modules

- AndroidX AppCompat 1.7.1, Core 1.17.0, Core SplashScreen 1.2.0, CoordinatorLayout 1.3.0
- AndroidX Biometric 1.1.0
- Material Components 1.9.0
- OkHttp 4.12.0 and Okio 3.6.0
- Capacitor/Cordova-related runtime modules include `org.apache.cordova:framework:14.0.1` and `io.ionic.libs:ionfilesystem-android:1.1.1`
- Kotlin stdlib 2.0.21 and kotlinx-coroutines 1.9.0

## Warnings / limitations

Gradle emitted the warning that `flatDir` repositories should be avoided because they do not support metadata formats. This is a repository configuration warning, not a dependency-resolution failure. It should be reviewed because metadata-poor local AAR/JAR resolution can make provenance and transitive dependency analysis less complete.

This is a dependency graph resolution check only. It is **not** a license conclusion, SBOM, vulnerability scan, or confirmation that every packaged binary has a corresponding source/license notice. In particular:
- Android transitive artifact license metadata has not yet been independently classified.
- Packaged APK notices/SBOM have not yet been inspected.
- MORI `libmorisec.so` corresponding-source and distribution-rights issues remain unresolved.
- The supplied original CUYAX WebP assets are not yet integrated into Android resources.

## Release gate

Do not treat this audit as release clearance. Keep PR #4 draft until artwork integration, native source/rights, license/notice review, and required build/device validation are complete.

## Follow-up configuration review

Reviewed `android/app/build.gradle` and the checked-in Android directory tree:

- The app module declares a `flatDir` repository for `android/capacitor-cordova-android-plugins/src/main/libs` and `android/app/libs`.
- `android/app/libs` is not present in the checked-in branch tree. The generated `android/capacitor-cordova-android-plugins` project is also not checked in; the audit workflow creates/synchronizes it with `npx cap sync android`. Therefore, the checked-in tree alone cannot establish whether the generated Cordova libs directory contains local AAR/JAR files during CI.
- No `flatDir` repository was removed. Doing so without inspecting the post-sync generated directory could break plugin resolution.

A correctness issue was found in the original workflow guard: `grep ... && exit 1 || true` masks the deliberate failure and therefore cannot reliably fail a run when a matching unresolved marker is found. Fixed in commit `7fab31116adde8784938feb7120d7a218d6fd8fd` by capturing grep's exit status, failing on matches, and separately treating grep errors as failures. This correction is committed but has **not yet been validated by a subsequent GitHub Actions run**; do not attribute the earlier successful run to the corrected guard.
