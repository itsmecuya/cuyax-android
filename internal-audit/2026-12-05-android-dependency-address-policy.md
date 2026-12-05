# Android dependency and address-policy audit — 2026-12-05

## Scope and method

Read-only source audit of the current `main` tree at commit `be9a763858d11210543f093902357904218f5622`. This records declarations and static policy behavior only. No Gradle build, dependency resolution, APK inspection, DNS integration test, or device test was executed in this audit.

Primary files inspected:

- `android/app/build.gradle`
- `android/build.gradle`
- `android/app/capacitor.build.gradle`
- `android/capacitor.settings.gradle`
- `android/variables.gradle`
- `.github/workflows/android-dependency-audit.yml`
- `android/app/src/main/java/com/mori/downloader/PublicInternetDns.java`
- `android/app/src/test/java/com/mori/downloader/PublicInternetDnsTest.java`
- `package.json`

## Android dependency declaration map

### App module declarations

The app module directly declares:

- AndroidX AppCompat, version from `android/variables.gradle` (1.7.1)
- AndroidX CoordinatorLayout (1.3.0)
- AndroidX Core SplashScreen (1.2.0)
- project `:capacitor-android`
- project `:capacitor-cordova-android-plugins`
- OkHttp 4.12.0
- JUnit 4.13.2 as test-only
- AndroidX Test JUnit 1.3.0 as instrumentation-test-only
- Espresso Core 3.7.0 as instrumentation-test-only
- local JAR files under `android/app/libs`, if present

### Capacitor project modules

The generated `android/app/capacitor.build.gradle` adds these project modules to the app implementation configuration:

- `:capacitor-community-media`
- `:capacitor-app`
- `:capacitor-clipboard`
- `:capacitor-filesystem`
- `:capacitor-haptics`
- `:capacitor-network`
- `:capacitor-share`
- `:capgo-capacitor-native-biometric`

`android/capacitor.settings.gradle` maps these project names to generated source directories under `node_modules`. The Capacitor Android project is mapped to `node_modules/@capacitor/android/capacitor`.

These are direct project dependencies, not a resolved list of Maven artifacts. Their transitive runtime dependencies and exact packaged versions remain unverified until the existing dependency-audit workflow runs and its artifact is inspected.

### Build-time and test scope

The root Android buildscript declares:

- Android Gradle Plugin 8.13.0
- Google Services Gradle plugin 4.4.4

These are build classpath dependencies, not app runtime dependencies merely because they appear in the root buildscript. Google Services is conditionally applied by the app module when `google-services.json` exists.

The workflow sets Node.js 22, JDK 21, and Gradle 8.14.3. It runs `npm ci`, `npx cap sync android`, and records `debugRuntimeClasspath` and `releaseRuntimeClasspath`. It fails on visible `FAILED` or `UNRESOLVED` matches and uploads the two text reports.

**Gap:** the workflow does not currently emit an SPDX/CycloneDX SBOM, dependency license inventory, license texts/notices, or a mapping of packaged components to their license obligations. The workflow definition alone is not evidence that either runtime graph has been successfully resolved on the current HEAD.

## PublicInternetDns static policy review

The current implementation rejects Java's any-local, loopback, link-local, site-local and multicast addresses, blocks common IPv4 private/reserved ranges, and limits IPv6 to `2000::/3`. It separately handles IPv4-mapped IPv6 addresses.

Comparison against the IANA IPv4 and IPv6 Special-Purpose Address Registries (last updated 2025-10-09) found the following items requiring explicit policy decisions and regression tests:

1. **IPv6 special-purpose ranges inside 2000::/3 are not comprehensively excluded.** The current implementation can allow, among others, `100::/64` (discard-only), `64:ff9b:1::/48` (IPv4/IPv6 translation with Globally Reachable=false), `2001:2::/48` (benchmarking, Globally Reachable=false), and `5f00::/16` (SRv6 SIDs, Globally Reachable=false). A blanket global-unicast prefix check is not equivalent to the IANA special-purpose registry.
2. **The 3fff documentation check is broader than its registered prefix.** The code's second-byte high-nibble condition matches `3ff0::/12`, while the registered documentation block is `3fff::/20`. The broader range currently overlaps unallocated/reserved IPv6 space in the IANA global-unicast assignment registry, so this is an accuracy/maintainability issue rather than evidence that a currently allocated public prefix is blocked. Use a proper prefix comparison and tests.
3. **The 2001::/23 blanket block is conservative.** It also rejects individually registered anycast/protocol addresses inside that aggregate that IANA marks globally reachable, such as `2001:1::1/128`, `2001:1::2/128`, and `2001:1::3/128`. This may be acceptable for an SSRF boundary, but should be documented as deliberate conservative blocking rather than an exact implementation of the registry's Globally Reachable column.
4. **The 192.0.0.0/24 blanket block is also conservative.** It rejects `192.0.0.9/32` and `192.0.0.10/32`, which IANA lists as globally reachable anycast addresses. Again, this can be a deliberate deny policy, but it is not an exact registry-derived filter.
5. The current unit tests cover common private, documentation, multicast, IPv4-mapped-private, and a few IPv6 cases, but do not cover the special-purpose IPv6 examples above, IPv4 special-purpose exceptions, IPv4-mapped public addresses, DNS answers containing a mixture of public and prohibited addresses, or redirect chains that change address class.

**Recommendation:** do not patch this with a few guessed CIDRs. Define the policy explicitly (for an SSRF boundary, rejecting every special-purpose destination is a reasonable conservative default), implement reusable byte-prefix matching from a reviewed registry snapshot or maintained library, and add boundary tests for each selected prefix and its immediately adjacent allowed range. Keep DNS rebinding and redirect behavior in scope: every redirect hostname must be resolved and checked immediately before connection. The existing source comment says redirects are checked, but no integration test proving that property was run here.

## Release implications

- The Android dependency declarations are sufficiently mapped for the next resolved-graph review, but not yet a verified SBOM.
- The address filter has concrete static coverage gaps and conservative overblocking cases; do not describe it as a complete IANA registry implementation.
- No production code, manifest permission, network policy, or dependency version was changed by this audit.
- Do not remove `axios` or `form-data` based only on a static direct-import search. First establish dynamic/runtime and workspace usage, regenerate the lockfile under the pinned Node/npm toolchain, then run tests and Android CI.
- The previously identified scraper corresponding-source/provenance blocker, packaged license-notice gap, and absence of a verified signed release/device smoke test remain open.

## Authoritative registry references

- IANA IPv4 Special-Purpose Address Space: https://www.iana.org/assignments/iana-ipv4-special-registry
- IANA IPv6 Special-Purpose Address Space: https://www.iana.org/assignments/iana-ipv6-special-registry
- IANA IPv6 Global Unicast Address Space: https://www.iana.org/assignments/ipv6-unicast-address-assignments
- RFC 9637 (IPv6 documentation prefix 3fff::/20): https://www.rfc-editor.org/rfc/rfc9637

