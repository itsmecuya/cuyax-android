# CUYAX Internal Release Gate Audit

Audit date: 2026-12-02
Scope: `feature/mori-fork-baseline` and pinned upstream MORI commit `fa31ce070be8889f175b5b423eaaa54803c87a03`.

This is an internal engineering checklist, not a legal opinion and not a public release statement.

## Current disposition

**NO PUBLIC APK OR SOURCE RELEASE YET.** The debug build is not a production release. Keep the development repository private and PR #2 in Draft until the blockers below are resolved and explicitly approved.

## Confirmed evidence

1. The three Android native libraries are present in the fork and have exactly the same Git blob SHA and byte size as the corresponding files in the pinned upstream MORI commit:
   - `android/app/src/main/jniLibs/arm64-v8a/libmorisec.so` — blob `e7c94037a8ddb3502551de33bc246a9e338d146a`, 6,864 bytes.
   - `android/app/src/main/jniLibs/armeabi-v7a/libmorisec.so` — blob `70739c40cd4dd78d264730c78b27e5c3a0b557d2`, 6,184 bytes.
   - `android/app/src/main/jniLibs/x86_64/libmorisec.so` — blob `b82ae605a9a5d39d296212157fe2115c5feb0e49`, 6,512 bytes.
2. Upstream introduced these libraries in commit `5ca7c10d3a1f46043dc2ac58633979f637311bfb` (2026-09-06), titled “feat: secure scraper core with native engine & okhttp bridge”.
3. That upstream commit added the binary `.so` files without corresponding C/C++ source files in the commit diff. It also added these ignore entries to `.gitignore`: `src-scrapers/`, `scripts/`, and `android/app/src/main/cpp/`.
4. Upstream Java loads `morisec` and declares `getEngineSecurityKeyNative(Context, String)` in `MainActivity.java`. The ShareActivity bridge calls the Java native method.
5. The active JavaScript bundle does not contain a direct `getEngineSecurityKey` or `getScrapersBinaryBase64` call in the inspected source search. This is source-level evidence only; it is not proof that the native library is unused at runtime.
6. Upstream CHANGELOG describes a native security architecture using precompiled native binaries for desktop/iOS targets, but the Android JNI library's complete source and reproducible build process have not been located.
7. The public `itsme-cuya/CUYAX` repository currently has no corresponding source distribution or APK release. Do not publish the APK until the complete corresponding source and required notices are prepared.

## Logo / splash blocker

- The current `assets/icon.png` is byte-identical to upstream MORI's icon (Git blob `edffc76d2d57ebc964a83638519a8daad21d13b0`); visual inspection shows the MORI mark, not the user's requested old CUYAX logo.
- The current `public/assets/cuyax-icon.svg` is an orange circular download-arrow mark. Prior user context says the current logo is disliked, and the exact approved old CUYAX logo file/image has not been located.
- Android launcher icon resources (`android/app/src/main/res/mipmap-*/ic_launcher*.png`) and splash assets are still upstream MORI assets in the pinned fork baseline.
- Do not replace these with an invented logo. The exact old CUYAX logo asset is required before safely regenerating launcher icons and splash screens.

## Release blockers

- Locate or obtain the exact source and build instructions for all three Android `libmorisec.so` binaries, including any generated/intermediate source and build scripts required by the applicable license.
- Locate the excluded scraper source/build tooling (`src-scrapers/`, relevant `scripts/`) and establish which generated outputs are shipped in `public/js/scrapers/bundle.js`, `public/js/scrapers.bin`, and the APK.
- Verify the license and source-distribution obligations for all bundled dependencies, native libraries, generated bundles, and the patched `@capgo/capacitor-native-biometric@7.6.0` package.
- Prepare an exact corresponding-source archive/repository for the exact APK commit, preserving GPL-3.0 texts, upstream notices, modification notices, and third-party notices.
- Confirm reproducible build inputs and verify that the source distribution corresponds to the APK hash.
- Complete physical device testing for the changed build and real download tests for each claimed platform. CI emulator launch does not prove scraper endpoint success.

## UI / branding regression gate

- Preserve the existing CUYAX logo asset; do not redraw or replace it.
- Keep black surfaces and pink `#ff4fa3` brand accent across home, gallery, history, modals, and settings.
- Favorite states in gallery/history/modals must use CUYAX pink, not the old MORI red.
- Preserve the exact user-provided settings links and About/legal text; the Original Source License UI row remains absent while license files/notices remain in the distribution.

## Safety / release controls

- Do not edit `main`, merge PR #2, change repository visibility, publish a release, or install/clear app data on the user's phone without explicit approval.
- Keep all credentials, signing keys, and private handoff/audit material out of the public source distribution.


## Follow-up findings and native theme update (2026-12-02)

- The pinned upstream .gitignore explicitly excludes src-scrapers/, scripts/, and android/app/src/main/cpp/. Fetching scripts/compile-scrapers.mjs, scraper source examples, and android/app/src/main/cpp/CMakeLists.txt at the pinned upstream commit returns Not Found. This confirms that the source/build inputs are not present in the pinned upstream Git tree; it does not establish whether the upstream author can provide them separately.
- The upstream README and CONTRIBUTING guide describe scraper source under src-scrapers/ and a build script at scripts/compile-scrapers.mjs, but those paths are absent at the pinned commit. This is an additional corresponding-source reproducibility blocker.
- Upstream Android build.gradle conditionally enables CMake only if android/app/src/main/cpp/CMakeLists.txt exists, while still packaging prebuilt libmorisec.so binaries. The pinned tree has no CMake file. No native source/build recipe has been established.
- The upstream changelog describes scrapers.bin as a precompiled scraper bridge; ShareActivity exposes it through getScrapersBinaryBase64(). The fork's active web loader search did not find a call site, but the bridge and asset remain in the source audit until runtime use and exact artifact correspondence are conclusively tested.
- Native Android styles were updated on feature/mori-fork-baseline in commit 4c42c9b11b1c6c57ef6fd662f9fbff1368a9b294: AppCompat default theme now uses DayNight NoActionBar, and native status/navigation bars use CUYAX dark surfaces with pink accent #ff4fa3. The MORI splash drawable and launcher assets were intentionally left untouched pending the exact original CUYAX logo.
- The two previously checked CI runs remained at the API 33 emulator launch step when last queried; all earlier JS tests, lint, and debug APK assembly steps had passed. No verification/checksum/upload artifact was produced at that time. The theme update requires a fresh CI result before its build status can be claimed.


## CI lint correction (2026-12-02)

- Workflow run #151 for commit 8d983744833d28d283a94adf3878df2f0f68760a failed at Android Lint because android:windowLightNavigationBar is API 27 while minSdk is 24. This was introduced in the native theme alignment.
- Removed the API-27-only attribute from the base values/styles.xml (the default remains dark navigation-bar icons on the dark bar), retained the dark system bar colors and pink accent, and added a JavaScript regression assertion for native palette plus absence of the unsupported base attribute.
- Fix commit: 72c2739da058c906990fb31e715bff6e1cd6be91. Test commit: 1c6bad1f54a89006d6df70112fb92734d3554ffd.
- The test commit currently has no reported combined status. Do not claim the corrected lint or build passed until a new CI result is visible.


## Emulator smoke-test path correction (2026-12-02)

- CI run #154 passed JavaScript tests, Capacitor sync, Android Lint, and :app:assembleDebug. The emulator booted successfully, but its smoke script failed before installation because it could not locate the APK using a relative path.
- Root cause: the emulator action does not reliably share the Gradle run-step working directory. The script used a path relative to an assumed working directory.
- Corrected the emulator script to resolve the APK from the absolute `$GITHUB_WORKSPACE/android/app/build/outputs/apk/debug` directory. Fix commit: 9e5326671888bfff28057df53faaf17d4c5755f4.
- The GitHub connector commit did not produce a visible new pull_request workflow run at the time of this audit check. Re-verify CI on the updated PR head before claiming emulator/install/artifact success.


## Targeted UI palette and launcher-resource audit (2026-12-02)

- Scanned the branch's primary web CSS files (base, components, gallery, history, home, modals, settings, tools, RTL, and aggregate style). No legacy MORI favorite accent values `#ff3b5c` or `255, 59, 92` were found in these files. The main brand token remains CUYAX pink `#ff4fa3`.
- Red, green, blue, and amber values still exist in modal/home/gallery/settings styles for destructive actions, errors, success states, and other semantic feedback. Do not globally replace these status colors with pink; doing so would reduce status clarity and is not a remaining brand-accent regression by itself.
- The adaptive launcher background vector still contains upstream colors `#101828` and `#F97316`; its foreground vector is a white outline/download-arrow mark. The fallback launcher background color resource is white. These remain legacy launcher resources and are not the approved old CUYAX logo.
- No launcher or splash image was altered. Keep this blocker open until the exact original CUYAX logo is supplied; do not invent a replacement or claim launcher/splash branding is complete.
- CI run #156 was observed after the emulator-path fix: JavaScript tests and Capacitor sync passed; Android Lint was still running at the time of this audit update. Run #155 was cancelled as superseded. No new emulator install, APK verification, checksum, or artifact upload success is claimed here.


## CI run #157: emulator APK handoff failure and correction (2026-12-02)

- Run #157 (46839334607) passed JavaScript tests, Android Lint, and :app:assembleDebug; the emulator booted. The emulator smoke script then exited before installation because its APK lookup returned an empty path. The later package verification, checksum, and artifact upload steps were skipped; no artifact was produced.
- Job log confirms the failure occurred at the APK non-empty/file-exists test, immediately after the emulator action started. This is an artifact-path handoff failure, not evidence of an application crash or an APK installation failure.
- Corrected the workflow to explicitly stage the built APK to $RUNNER_TEMP/cuyax/cuyax-debug.apk in a normal runner step before emulator startup, verify the staged file exists, and use that exact path in the emulator script. Workflow fix commit: d56d59317792aef52757a022039cd053f0f9f60b.
- Await a new CI run to verify that the staged file is visible inside the emulator action and that install/launch, package checks, checksum, and artifact upload complete. Do not claim success until that run finishes.


## Latest upstream default-branch source availability check (2026-12-02)

- Rechecked the current public upstream repository (Coflyn/Mori default branch, including the currently indexed commit `1f64053032f12350b78f80c93f876053b1fb7c46`) rather than relying only on the pinned v4.7.0 baseline.
- The README still documents `src-scrapers/` and `scripts/compile-scrapers.mjs`, but direct GitHub contents lookups for `scripts/compile-scrapers.mjs`, `src-scrapers/index.js`, `src-scrapers/tiktok.js`, `src-scrapers/README.md`, and `android/app/src/main/cpp/CMakeLists.txt` all return Not Found on the current default branch.
- Current upstream `MainActivity.java` and `ShareActivity.java` still call `System.loadLibrary("morisec")`; `MainActivity` declares `getEngineSecurityKeyNative(...)`, and the ShareActivity bridge calls it. This confirms the native library is loaded and the bridge is live in Java, even though the inspected active JavaScript source has no call site for the bridge method.
- Current upstream `android/app/build.gradle` still packages ABI-specific prebuilt `libmorisec.so` files and conditionally enables CMake only when the missing CMakeLists file exists. No corresponding native source or reproducible native build recipe was found in either the pinned baseline or the current upstream default branch.
- This strengthens the source-correspondence blocker: do not remove the `.so` libraries or publish an APK until the upstream author/source provider supplies the complete applicable native source and build inputs, or the native component is replaced with an independently authored, tested implementation under a compliant licensing plan.

## CI run #158 status

- The run associated with the workflow-fix commit was created as run #158 (`46842305133`) but was cancelled before the build steps began. No new emulator validation or APK artifact resulted from that attempt.
- The staged-APK workflow fix remains unverified. Check the next PR-triggered run before claiming the path handoff issue is resolved.


## CI run #158 root cause and final shell-context correction (2026-12-02)

- Retrieved the complete log for rerun job 143326422027 from run #158. The emulator booted, but the action invoked each line in its `script` input as a separate `/usr/bin/sh -c` process.
- Evidence in the log: `APK="$RUNNER_TEMP/cuyax/cuyax-debug.apk"` was executed in one process, while the following `echo "Using staged APK: $APK"` ran in another and printed an empty value. The subsequent `test -s "$APK"` therefore failed before `adb install`. This also means the previous multi-line smoke script's `PID` variable and loop state could not safely persist between lines.
- The emulator action's script shell did not expose `RUNNER_TEMP`; therefore relying on that environment variable inside the action was invalid even though the ordinary GitHub Actions staging step had populated the file successfully.
- Corrected the smoke test in commit `fc29b24c0f022d43638fac8fcedf3b5cf12984b0`: the entire smoke test now runs inside one `bash -c` invocation, and the staging path is interpolated by GitHub Actions using `${{ runner.temp }}` rather than read from an unavailable action-shell environment variable.
- This is a targeted workflow correction based on the observed failure, not a confirmed successful emulator test. Verify the resulting single CI run before claiming install/launch or artifact success. Do not manually rerun or start additional workflows if the PR-triggered run is already queued or in progress.

## CI run #163: emulator ADB offline polling and quota optimization (2026-12-02)

- Run #163 (46847842886, job 143344630150) passed JavaScript tests, Capacitor sync, Gradle setup, Android Lint, debug APK assembly, and staging the APK.
- The emulator action remained at its boot stage. The user's observed log repeatedly shows `adb -s emulator-5554 shell getprop sys.boot_completed` failing with `adb: device offline`. The action's upstream implementation polls every 2 seconds and logs each failed ADB command as a warning until the boot timeout; this is the source of the repeated log spam. It is an emulator/ADB boot-readiness problem, not evidence of a CUYAX application crash or failed APK installation (installation had not yet started).
- The action's documented default `emulator-boot-timeout` is 600 seconds. A 120-second timeout is now configured for any deliberate emulator run.
- CI workflow update commit: `6dc6781476c6b46b733b0307274a7dc71638e637`.
  - Normal pull-request CI now runs JS tests, Capacitor sync, Android Lint, APK build, package/runtime-asset verification, checksum, and uploads the debug artifact without starting the emulator.
  - Emulator smoke testing is opt-in via manual `workflow_dispatch` input `run_emulator=true`; no more automatic 10-minute ADB polling on every PR update.
  - Emulator boot timeout reduced to 120 seconds for manual runs.
  - Artifact retention reduced from 7 days to 3 days.
  - `internal-audit/**` is excluded from push and pull-request workflow path filters, so internal audit-only updates do not consume Android CI runs.
- Do not claim run #163 produced an artifact; its emulator stage was still running when the workflow was changed, and artifact upload had not yet been reached.
- The new workflow configuration has been committed but still requires its single PR-triggered CI run to validate the non-emulator build-and-artifact path. Do not manually rerun unless that run fails and the logs identify a fixable cause.

## CUYAX 1.0.0 version alignment (2026-12-02)

- User selected independent product version `1.0.0`; this replaces the earlier proposed `4.7.0-cuyax.1`.
- Confirmed in the private repository: Android `versionName "1.0.0"`, `versionCode 35`, `applicationId "com.cuyax.app"`, npm package version `1.0.0`, package-lock root version `1.0.0`, and frontend `APP_VERSION = "1.0.0"`.
- The MORI fork-import workflow's scripted Android version replacement now targets `1.0.0`; do not run that workflow because it replaces the working tree with upstream source and assigns its run number as versionCode.
- Added a CUYAX 1.0.0 changelog entry and clarified the changelog title while retaining upstream historical entries.
- CI run #206 (`46881683950`) was pending/queued when checked; it had no jobs yet. Wait for this run's result rather than dispatching another workflow.
- Public repository `itsme-cuya/CUYAX` remains unchanged (README, LICENSE, and .gitignore only). No tag, APK, AAB, or public GitHub Release has been created.
- Release remains blocked by missing corresponding source/build inputs for the three `libmorisec.so` binaries and missing scraper source/build tooling. The exact original CUYAX logo is also still needed for launcher/splash completion.


## Final repository tree verification (2026-12-02, 19:xx WIB)

- Current private branch `main` tree contains `assets/cuyax-icon.svg` and screenshot assets `assets/1.webp` through `assets/4.webp`. The SVG is a CUYAX-styled black/pink mark, but it is **not confirmed as the user's original legacy logo**. The user explicitly requires the old logo to be preserved exactly and forbids recreation, replacement, or modification. Therefore the README logo display has been removed from all four language variants until the original approved logo file is supplied; the existing SVG is retained untouched and must not be treated as the approved launcher identity.
- Android launcher icon and splash resources remain inherited MORI assets. They must not be replaced by the unapproved SVG or any newly generated substitute. This remains a release blocker.
- The current tree contains JavaScript scraper runtime files `public/js/scrapers/index.js`, `httpHelper.js`, and the generated `bundle.js`; it does **not** contain `src-scrapers/`, `scripts/compile-scrapers.mjs`, or a scraper source map. The bundle exists, but its original editable source/build inputs are still missing.
- The three ABI-specific `libmorisec.so` files remain present. Java still declares and calls the JNI security bridge, so deleting or bypassing these libraries without a replacement implementation would risk breaking app behavior. No native source or reproducible build instructions have been found; do not strip these binaries as a cosmetic cleanup.
- `public/scrapers-version.json` currently declares `minAppVersion: "4.3.0"` while the CUYAX app is independently versioned as `1.0.0`. Repository search found no active consumer of `minAppVersion`; record this as legacy metadata requiring a deliberate compatibility decision before enabling OTA scraper updates, not as proof of a runtime defect.
- The README variants no longer display the unapproved interim SVG as the official logo. Screenshots remain linked and available. No app code, native binaries, signing configuration, public repository, tag, or release was changed by this documentation/audit update.

## Remaining release gate

The remaining blockers are external or require the user's exact original logo: (1) obtain/locate original CUYAX logo asset, (2) obtain corresponding native JNI source/build inputs or a legally and technically sound replacement, (3) obtain scraper source/build inputs for the shipped generated bundle, (4) complete third-party license/source audit, (5) verify release artifact corresponds to the complete source, and (6) perform physical-device and real-platform download testing. Until then, do not publish APK/AAB/source or claim CUYAX 1.0.0 is production-ready.


## Branding approval update (2026-12-02)

- The user explicitly approved the existing CUYAX black/pink SVG mark for the current release; it may be used as the current official logo and launcher identity. The user may choose to change it later. This supersedes the previous hold pending the legacy logo.
- Restored the current approved SVG mark to the four README language variants and aligned the Android adaptive launcher vector/background with the same black/pink C-and-download-arrow concept.
- The original legacy logo is no longer a release blocker. The launcher PNG fallbacks, all splash-density variants, iOS icon and splash assets still need a visual/technical branding consistency check before a cross-platform release; Android adaptive vector assets were updated only.


## CI regression follow-up (2026-12-02)

- The documentation-only rewrite removed the official WhatsApp channel URL from `GUIDE.md`, while the existing integration test explicitly requires it. CI runs `46885538515`, `46886524930`, and `46887037224` all stopped at `Run upstream JavaScript tests` with this same assertion; Android lint/build were not reached.
- Restored the official `ITSME.CUYA` channel link to the English, Indonesian, Spanish, and Chinese user guides. This is a compatibility/documentation correction, not a change to runtime channel behavior.
- The approved black/pink CUYAX mark is now restored to the four README variants and Android adaptive icon vector/background. Current logo approval supersedes the earlier legacy-logo hold. Legacy raster fallback icons, splash assets and iOS branding still need separate verification.

## Verification continuation (2026-12-02, after CI run #218)

- CI run #218 (46887204238) on commit 17797a5f38427f4dbb1f5aabd271e9c36aafb6b4 completed with conclusion success. JavaScript tests, Android Lint, debug APK assembly, package/runtime-asset verification, checksum generation, and artifact upload all passed. Emulator smoke was explicitly skipped; this is not a physical-device or emulator runtime pass.
- The run uploaded artifact CUYAX-debug-APK (artifact ID 15608736831, 7,978,921 bytes; archive digest sha256:f59428b99c763bcee6144dbe444608044c6d85d8988dae0732c2d8a67494521c). It expires 2026-12-05 13:05:05 UTC. This is a DEBUG APK artifact, not a signed production release APK/AAB.
- Visual inspection of the current binary assets confirms that assets/icon.png, Android legacy raster launcher icons (including mdpi), Android splash PNG, and iOS AppIcon still show the inherited monochrome MORI mark. This is not consistent with the user's approved black/pink CUYAX SVG. Android adaptive launcher vector/background are already CUYAX black/pink, but pre-26 Android raster fallback and splash/iOS assets remain unaligned. Do not claim complete branding alignment.
- The user-approved source mark remains assets/cuyax-icon.svg (and its public copy); no raster replacement was committed in this verification. A binary-safe, reproducible SVG-to-PNG asset generation/update path is still needed for all required density/scale variants.
- iOS project settings remain legacy: PRODUCT_BUNDLE_IDENTIFIER = com.mori.downloader and MARKETING_VERSION = 4.7.0 in both build configurations, while Capacitor config and Android application ID are com.cuyax.app and Android version is 1.0.0. iOS identity/version alignment and an iOS build/test are outstanding; do not advertise iOS availability.
- Additional inherited project material remains outside the already-cleaned top-level README/GUIDE set: landing/index.html still identifies the product as Mori and links to the upstream Mori repository/domain; SECURITY.md and CONTRIBUTING.md still contain upstream Mori names, contacts, and links; the separate cli/ subtree also retains upstream Mori package branding. These are repository/documentation cleanup items, not proof of visible Android app UI branding. Audit and scope them deliberately; preserve attribution and required GPL notices rather than deleting provenance.
- GitHub code search still surfaces internal Android Java package/namespace com.mori.downloader, native bridge names, and localStorage keys. These are implementation identifiers and should not be bulk-renamed without migration/compatibility analysis. The user-facing Android application ID remains com.cuyax.app.
- No release/tag/publication action was taken. The public destination repository remains untouched. Outstanding release gates still include corresponding source/build inputs for the native JNI libraries and scraper bundle, GPL/third-party source compliance, release artifact verification, iOS scope decision, and real-device/platform download testing.


## Follow-up from user-provided artwork (2026-12-03)

- The user has now supplied two distinct approved 1024×1024 WebP files in the ChatGPT conversation:
  - Launcher artwork: `cuyax_launcher_icon_original.webp`, 7,094 bytes, SHA-256 `cb1745271fdeebca0e6311a913d95de5b5ce331cf22736347d5978e82b8d05c8`.
  - Splash artwork: `cuyax_launcher_full.webp`, 17,866 bytes, SHA-256 `540ea5a3eaefd4589a6b5e28275bfe9ef827f2c335f2973534813d24a36e9af5`.
- These are now available as conversation attachments, so the earlier "logo not supplied" blocker is resolved. They have NOT yet been committed into the repository or integrated into Android resources; binary transfer and build verification remain outstanding.
- Preserve the two files as separate resources: the launcher icon uses the icon artwork, while the splash/loading screen uses the full artwork. Do not crop, redraw, recolor, or merge them. Use Android-compatible WebP resources and verify rounded launcher masking and splash background blending on device.
- The three `libmorisec.so` binaries are confirmed identical to the pinned upstream MORI commit, but that is provenance only, not a license grant or corresponding-source compliance. The upstream commit introduced them without native source/build inputs, and the required native source/build recipe remains unavailable in the inspected upstream tree. Keep public source/APK release blocked until rights and corresponding source are resolved.


## Recheck of upstream MORI current default branch (2026-12-03)

- GitHub API reports `coflyn/Mori` default branch `main` at commit `cf1612ba0aa81bbc5570e602e67d65586d7f0eba` (repository last pushed 2026-12-02).
- A complete recursive tree listing at that exact commit contains 373 entries. It still contains the same three ABI-specific `libmorisec.so` files with the same blob SHAs and byte sizes recorded above.
- The tree contains no `.c`, `.cpp`, `morisec.h`, `CMakeLists.txt`, or scraper source/build script matching the previously missing source paths. This is a current-tree recheck, not proof that no private or separately distributed source exists.
- The public upstream repository metadata declares GPL-3.0. This does not by itself establish that the native binary has no additional third-party components or that the corresponding source/build inputs are available. The CUYAX distribution should retain GPL and notices and remain blocked until the source provider confirms the native component's complete source and redistribution conditions.

## Additional JNI reachability verification (2026-12-03)

A follow-up source review makes the JNI exposure more concrete than the earlier wording:

- `MainActivity` calls `System.loadLibrary("morisec")` in a static initializer and declares `getEngineSecurityKeyNative(Context, String)`.
- Its `MoriMainBridge.getEngineSecurityKey(String)` method is annotated with `@JavascriptInterface` and invokes the native method, returning `UNAUTHORIZED_CLONE` if an exception occurs.
- `MainActivity.onCreate` registers that bridge on the app WebView as `MoriMainBridge`.
- `ShareActivity` also loads `morisec`; its `MoriShareBridge.getEngineSecurityKey(String)` delegates to the same native method, and the ShareActivity WebView registers that bridge under both `MoriShareBridge` and `MoriMainBridge`.
- The JavaScript search did not find a direct call to `getEngineSecurityKey` in the searched source tree. This narrows the claim to: the native entry point is loaded and exposed to JavaScript, but a live JS invocation path has not been demonstrated from the checked source. Do not label the native library unused.
- Checked-in JNI files are present for three ABIs: arm64-v8a (6,864 bytes; blob `e7c94037a8ddb3502551de33bc246a9e338d146a`), armeabi-v7a (6,184 bytes; blob `70739c40cd4dd78d264730c78b27e5c3a0b557d2`), and x86_64 (6,512 bytes; blob `b82ae605a9a5d39d296212157fe2115c5feb0e49`).

**Security/release implication:** these libraries are part of an exposed native security bridge, not an optional image/media codec. Removing or replacing them without source, owner authorization, and behavior tests could change clone-detection/security behavior. Keep all three binaries intact pending a rights/source decision.

## Additional WebView security review queue (2026-12-03)

Source inspection of `MainActivity.onCreate` and the app manifest identified settings that require a focused security decision before public release:

- The app WebView registers `MoriMainBridge` with `addJavascriptInterface`.
- The same WebView explicitly enables `setAllowFileAccess(true)`, `setAllowContentAccess(true)`, `setAllowFileAccessFromFileURLs(true)`, and `setAllowUniversalAccessFromFileURLs(true)`.
- The manifest sets `android:usesCleartextTraffic="true"`.
- The custom `BridgeWebViewClient` only special-cases WhatsApp URL patterns in the inspected override; all other navigation is delegated to the Capacitor superclass. This review has not yet established the complete set of allowed origins, remote-navigation behavior, or the superclass's enforcement for the exact Capacitor version.
- The separate in-app Sniffer WebView is created without registering the native JavaScript bridge in the inspected code; do not conflate it with the primary Capacitor WebView.

These settings may be needed for existing app functionality, so they were **not changed** in this audit-only branch. Before release, verify: (1) the primary WebView cannot navigate to untrusted remote content while retaining the privileged bridge, (2) file-origin access flags are actually required and can be narrowed, (3) cleartext HTTP use is inventoried and restricted to explicit exceptions, and (4) all required local asset/download/share flows still work after any hardening. Treat this as a high-priority security review item, not a confirmed exploit.

### ShareActivity-specific WebView exposure

Further inspection of `ShareActivity.setupWebView()` confirms a second privileged WebView surface:

- Loads the local asset `file:///android_asset/public/share.html`.
- Enables JavaScript and DOM storage; enables file/content access, file-origin access, and universal access from file URLs.
- Sets `MIXED_CONTENT_ALWAYS_ALLOW`.
- Registers the same native bridge object under both `MoriShareBridge` and `MoriMainBridge`, including the `getEngineSecurityKey` JNI wrapper and other native file/share methods.
- Its inspected `shouldOverrideUrlLoading(WebView, WebResourceRequest)` returns `false` unconditionally, delegating navigation to WebView rather than explicitly restricting the privileged page to the local asset origin.
- The manifest declares `ShareActivity` exported for `ACTION_SEND` / `text/plain`.

This combination deserves priority review: verify whether any user-controlled share content or link can cause the privileged WebView to navigate to remote/untrusted content while the JavaScript interfaces remain registered. No exploit was demonstrated and no runtime test was performed. Before release, establish an explicit local-origin/navigation policy and test the share flow, while retaining existing native functionality. Do not treat the current local initial URL alone as proof of safe navigation.


## CI and follow-up security verification (2026-12-03)

### Pull-request CI run #244

- Workflow run: `47031675666`, commit `e8e33219fe33ee8f0c9f61b47abb4ca4c6c2f3cf`.
- JavaScript tests, Capacitor sync, Android Lint, Debug APK assembly, package/MORI runtime asset checks, checksum generation, and artifact upload all completed successfully.
- The produced APK metadata is `com.cuyax.app`, versionName `1.0.0`, versionCode `35`.
- The APK contains `assets/public/js/scrapers/bundle.js` and all three `libmorisec.so` ABI entries (arm64-v8a, armeabi-v7a, x86_64).
- Artifact: `CUYAX-debug-APK`, artifact id `15682539957`, uploaded ZIP size 7,982,736 bytes, archive SHA-256 `ab9a43cd98da72a7a7b2826f6b0f95fc0579b76dd4cadcfc72a04292cd84750c`. Retention is three days; this digest is for the artifact ZIP, not the APK itself.
- Important test-scope correction: the emulator smoke-test step was **skipped by workflow condition**, not executed. The current workflow only runs it for an explicit `workflow_dispatch` with `run_emulator=true`. Therefore CI #244 proves build/package checks, not Android runtime launch.
- Gradle emitted a non-fatal notice that `libmorisec.so` could not be stripped and was packaged as-is. Preserve the binaries; investigate reproducible native packaging/source later.
- GitHub Actions emitted maintenance warnings for `actions/setup-java@v4` and Node 20 runtime compatibility. These did not fail the run and should be handled as separate maintenance work, not mixed into security fixes.

### npm audit signal requires package-level attribution

- During `npm ci`, npm reported three vulnerabilities: one moderate and two high.
- The CI log available for this run reports the aggregate count only; it does not identify advisory IDs, affected package paths, fixed versions, or whether each issue is reachable in the shipped Android runtime.
- Do not run `npm audit fix` blindly and do not infer the vulnerable packages from the aggregate count. Next safe step is a read-only `npm audit --json` (or equivalent audit report) against the exact lockfile, followed by dependency-path and runtime reachability review. Only then propose minimal pinned updates and run existing tests.
- This remains an open release gate until the exact advisories are identified and dispositioned.

### ShareActivity source recheck

The current branch source was re-opened after the previous queue entry and confirms:

- `ShareActivity` is exported and accepts `ACTION_SEND` with `text/plain`.
- It reads `Intent.EXTRA_TEXT`, extracts the first `https?://\\S+` match (or uses trimmed text), then loads the local `file:///android_asset/public/share.html`.
- Its WebView enables JavaScript, DOM storage, file/content access, file-origin access, universal file-origin access, and `MIXED_CONTENT_ALWAYS_ALLOW`.
- It registers the native bridge object as both `MoriShareBridge` and `MoriMainBridge`.
- The inspected `shouldOverrideUrlLoading(WebView, WebResourceRequest)` returns `false` unconditionally.
- The inspected config injection escapes backslashes, single quotes, LF and CR before assigning the shared URL. This is useful input handling, but does not solve the separate privileged-WebView navigation/origin problem.

No exploit was demonstrated. No runtime security test was performed and no WebView settings were changed. Treat the combination as a high-priority hardening requirement: define and enforce a local-origin-only policy for the privileged share page, ensure external links are opened outside the bridge-bearing WebView, review all bridge methods for authorization and input validation, and test legitimate share/download behavior before modifying the code.

### Current release gate

- CI #244: build/package checks passed; emulator runtime smoke test not run.
- Dependency audit workflow #8: passed dependency graph resolution and corrected unresolved-dependency guard; it is not an npm advisory scan or Android license/SBOM audit.
- npm vulnerability aggregate: 3 reported (1 moderate, 2 high), exact advisories unknown.
- ShareActivity and primary WebView privilege boundaries remain unverified.
- Native MORI source/build provenance, redistribution rights, and corresponding-source obligations remain unresolved.
- Branding assets are not yet integrated and must remain separate launcher/splash inputs. Re-check actual attachment availability before attempting binary integration.
- PR #4 remains draft. No merge, release, signing-key change, destructive device action, or manual workflow dispatch was performed.


### Native JavaScript bridge capability inventory (2026-12-03)

A source-level inventory of the `@JavascriptInterface` methods in `MoriMainBridge` and `MoriShareBridge` shows that the bridge is privileged beyond a simple UI callback API. Examples confirmed in the current branch:

- Main bridge `httpRequest(optionsJson)` accepts a caller-provided URL, HTTP method, headers, and body and executes it through the app's OkHttp client. No host allowlist or scheme restriction was found in the inspected method before `Request.Builder().url(url)`.
- Main bridge `getCookiesForUrl(urlStr)` queries Android WebView cookies for the supplied URL, then falls back to the in-memory OkHttp cookie jar.
- Main bridge `saveBase64File(base64Data, folder, fileName)` decodes caller-supplied bytes and writes a file to external storage paths.
- Main bridge `installApk(rawPath)` resolves a caller-supplied path and initiates the Android APK installation flow through a FileProvider URI.
- Both bridges expose native HTTP request methods; Share bridge additionally exposes `downloadFile(url, filename, folder, headersJson, title)`, which performs an HTTP download and writes the resulting file.
- Both bridges expose methods for pending share-history persistence and retrieval; the main bridge also exposes settings and download-service controls.

These are capabilities intentionally used by the app's trusted local JavaScript and are not by themselves proof of a vulnerability. However, when combined with a bridge-bearing WebView whose navigation policy is not explicitly local-origin-only, they materially increase the impact if untrusted content can execute in that WebView. Potential impact classes include access to app-held WebView cookies, arbitrary app-originated HTTP requests, writing files, and invoking the APK installation UI. No exploit chain was demonstrated and no runtime test was performed.

**Required release work:** (1) enforce strict local-origin navigation for every bridge-bearing WebView and open external links outside it; (2) review each bridge method and add narrow host/path/scheme allowlists where appropriate; (3) avoid exposing cookie retrieval to generic JavaScript; (4) constrain file writes to canonical app-owned output directories and sanitize path components; (5) ensure APK installation can only be initiated from a deliberate trusted UI flow; and (6) regression-test all existing scraper, download, history, and share workflows after hardening. Do not remove bridge methods wholesale or change behavior without functional tests.


## Primary WebView navigation-policy verification (2026-12-03)

A version-pinned review of the exact Capacitor Android source used by the project (@capacitor/android 7.6.8, upstream tag 7.6.8) resolves part of the earlier uncertainty:

- MainActivity installs a BridgeWebViewClient and overrides both shouldOverrideUrlLoading overloads only to handle WhatsApp links; all other requests delegate to super.
- In Capacitor 7.6.8, BridgeWebViewClient.shouldOverrideUrlLoading delegates to Bridge.launchIntent(Uri).
- Bridge.launchIntent allows the app's own origin and explicitly configured server.allowNavigation hosts; other navigation is handed to an external ACTION_VIEW intent and cancelled in the WebView. The checked-in capacitor.config.json contains no server.allowNavigation entry.
- Therefore, the primary Capacitor WebView has a restrictive default top-level navigation policy in the inspected configuration. This narrows the earlier concern: do not describe MainActivity as confirmed to allow arbitrary remote top-level navigation. Re-check if remote server configuration, live-update/deploy configuration, plugins, or a future allowNavigation entry changes.
- This policy does not remove the separate risks from the bridge methods themselves if untrusted JavaScript can execute within the trusted app origin (for example through an XSS or compromised asset/dependency). The bridge capability review remains relevant.
- The policy does not protect ShareActivity: its standalone WebViewClient.shouldOverrideUrlLoading still returns false unconditionally, and its MoriShareBridge/MoriMainBridge interfaces remain registered. Treat ShareActivity as the confirmed higher-priority navigation boundary to harden.

No code was changed and no runtime security test was performed. Any ShareActivity fix must preserve the legitimate share flow while ensuring external destinations leave the bridge-bearing WebView; verify redirect, iframe, subframe, and non-HTTP scheme behavior as well as normal share/download regression cases.

## npm advisory attribution status (2026-12-03)

- The exact committed lockfile was re-read (lockfileVersion 3). Selected direct/runtime package versions include axios 1.21.1, cheerio 1.2.0, form-data 4.0.6; the lockfile also pins overrides for tar 7.5.21, brace-expansion 5.1.2, undici 7.30.2, glob 14.0.6, and minimatch 11.0.10.
- The available GitHub Actions log evidence still exposes only npm's aggregate result (3 advisories: 1 moderate, 2 high), not the full npm audit JSON or dependency paths. The connected read-only GitHub fetch surface does not expose the Dependabot alerts endpoint, and no npm audit POST was run.
- Consequently, advisory IDs, vulnerable transitive paths, patched versions, and Android runtime reachability remain unattributed. Do not infer the vulnerable packages from the selected versions above and do not run npm audit fix blindly. A read-only npm audit --json against this exact lockfile in a local environment is still required before proposing dependency changes.


### ShareActivity input-flow nuance (2026-12-03)

A focused follow-up of ShareActivity.onCreate and public/js/share.js narrows the immediate exploitability claim:

- The exported ACTION_SEND entry point extracts the first HTTP(S) URL from EXTRA_TEXT (or uses trimmed text if no match) and passes it into the local share page as window.__MORI_SHARE_URL.
- The inspected share.js uses that value to set targetUrl, show a URL preview, detect the platform, and configure the share/download UI. No automatic top-level navigation to the shared URL was found in the inspected initialization path.
- Nevertheless, ShareActivity's WebViewClient returns false for navigation requests, so if the local share page or a user action causes navigation to an external page, that page remains in the same WebView with both native JavaScript interfaces installed. This is a dangerous capability boundary, but the audit has not demonstrated that merely sharing an arbitrary URL automatically loads that URL or triggers a bridge call.

Keep the issue high priority but describe it accurately as an unrestricted navigation policy on a privileged WebView, not as a proven remote-URL auto-load exploit. Runtime testing and a safe external-navigation policy are still required.


## ShareActivity native bridge input and filesystem audit (2026-12-03)

Static review of `ShareActivity.java` and `AndroidManifest.xml` found the following concrete input-validation gaps. These are code-review findings, not demonstrated exploits; severity depends on whether untrusted JavaScript can reach the bridge and the app's Android storage grants.

### High-priority findings

1. **Unrestricted native HTTP request destinations.** `MoriShareBridge.httpRequest` accepts a caller-provided `url`, appends caller-provided query parameters, headers, method and body, then passes the URL directly to `Request.Builder().url(url)`. No explicit scheme, hostname, private-network, loopback, or redirect policy is enforced in this bridge method. OkHttp's own URL parser limits supported schemes, but that is not an application-level destination allowlist. If invoked by untrusted page script, this becomes an app-originated request primitive and may reach internal HTTP services. `sharedClient` follows redirects by default, so any future destination guard must also consider redirect destinations.

2. **Download destination folder is caller-controlled.** `downloadFile` accepts `folder`; when `Environment.isExternalStorageManager()` is true, an absolute folder is used directly, otherwise the supplied relative path is joined to the external-storage root. There is no canonical-path containment check against an approved download root. Filename sanitization removes common filename separators, but does not constrain the folder. The exact write scope depends on storage access granted on the device. A safe fix must canonicalize the final directory and enforce containment in approved roots, and reject traversal/absolute paths outside those roots.

3. **Download request destination and redirect policy are not constrained.** `downloadFile` passes the supplied URL directly to OkHttp and uses a client configured with redirect following. If the bridge is reached by untrusted script, it can cause native network fetches to arbitrary reachable HTTP(S) destinations and write their response bodies to the chosen destination. Add URL scheme/host policy and redirect validation without breaking legitimate scraper CDN/media hosts.

### Additional exposure / design notes

- `ShareActivity` is exported for `ACTION_SEND` with `text/plain`, so other apps can invoke its share UI. This is expected product behavior and is not itself a vulnerability. The shared text is parsed for the first HTTP(S) URL and injected into the local page as data; source review did not find automatic navigation to that URL on initialization.
- Both `MoriShareBridge` and `MoriMainBridge` names point to the same bridge object in this Activity. The exposed methods include engine-key retrieval, scraper binary retrieval, HTTP requests/cancellation, cookie lookup from the bridge's in-memory OkHttp cookie jar, file download, pending-history read/write/clear, dismiss and toast. This is a broad privileged interface for a WebView that currently permits arbitrary top-level navigation.
- `getCookiesForUrl` reads the app's in-memory OkHttp cookie jar for a caller-selected URL. The inspected jar is host-keyed and uses OkHttp cookie matching; this is distinct from Android WebView's CookieManager and should not be described as exposing all browser cookies.
- `savePendingHistory` writes caller-provided JSON into app SharedPreferences; `getPendingHistoryList` and `clearPendingHistoryList` read/delete that pending list. This is app-local state integrity/availability exposure if untrusted script reaches the bridge.
- Manifest currently sets `android:usesCleartextTraffic="true"` application-wide. This increases the impact of broad native HTTP request capability for cleartext endpoints; determine actual HTTP usage before narrowing it and regression-test scrapers.
- `ShareActivity` being exported is needed for the Android share target; do not remove the intent filter or disable the feature as a blanket mitigation.

### Required remediation / verification before release

- Replace unrestricted ShareActivity navigation with a strict local-page policy. External HTTP(S) destinations must leave the bridge-bearing WebView; reject non-HTTP(S) schemes except narrowly required, explicitly handled intents. Consider redirect and subframe behavior; do not rely only on the initial shared URL parser.
- Keep the native bridge reachable only from the trusted local share page. Consider removing the duplicate `MoriMainBridge` alias from ShareActivity if no compatibility requirement exists; verify all `share.js` call sites first.
- Validate every bridge URL as HTTP(S), reject credentials and malformed hosts, and define a conservative destination policy appropriate for scraper/CDN behavior. Validate redirect destinations too; avoid a simplistic fixed-host list that silently breaks supported platforms.
- Canonicalize download directories and require the resolved path to remain under approved download roots. Reject absolute external paths and `..` traversal unless an explicit user-selected SAF destination is used.
- Bound download response size/time and ensure response bodies are closed on every error path. Preserve existing async download completion/history behavior.
- Add regression tests for ordinary share targets, scraper requests, cancellation, redirects, filenames, folder traversal, absolute paths, MANAGE_EXTERNAL_STORAGE granted/denied, pending history, and external navigation.

No application code was changed. No runtime test, emulator test, or device test was performed. The correct next engineering step is a narrowly scoped patch with regression coverage, not a blanket bridge removal or disabling the share target.


### Cookie-jar filtering defect (2026-12-03)

Further review of `ShareActivity`'s in-memory OkHttp `CookieJar` found a distinct correctness/security issue:

- `saveFromResponse` stores cookies grouped only by `url.host()` and cookie name.
- `loadForRequest(url)` returns the entire list for that host without calling `Cookie.matches(url)` and without removing expired cookies.
- `MoriShareBridge.getCookiesForUrl(urlStr)` calls that method and serializes every returned cookie as `name=value`.
- Therefore the bridge can return cookies for the same host even when their path does not match the requested URL, and can return expired cookies still present in the map. This is not evidence of cross-host cookie disclosure; the map is keyed by host. It also concerns this custom OkHttp jar, not all Android WebView CookieManager cookies.
- Since the bridge is JavaScript-callable and the method returns cookie values directly, untrusted script reaching it could read app HTTP-session cookie material for that host. Mark as a concrete cookie-scope filtering defect; do not claim that it exposes every HttpOnly/WebView cookie without additional evidence.

Remediation should use the normal OkHttp `CookieJar` contract: retain cookies with their domain/path/secure/expiry metadata and return only cookies for which `cookie.matches(url)` is true, discarding expired entries. Review whether JavaScript needs arbitrary cookie access at all; if retained, limit it to the current scraper request flow and avoid exposing raw cookie values to arbitrary page script. Add tests for host isolation, path matching, secure-only cookies, expiry, and same-name cookies on different paths.

### Download folder preference source (2026-12-03)

`public/js/share.js#getFolderForPlatform` constructs the download folder from `localStorage.mori_download_path` (default `CUYAX`) and an app-selected platform subfolder. The default UI flow is therefore a user preference, not an attacker-controlled folder derived directly from the shared URL. Nevertheless, native `downloadFile` trusts the supplied folder parameter, and the app also supports a custom download path; native-side canonical containment validation remains required because the bridge boundary must not trust renderer-provided values.


## MainActivity bridge and JavaScript call-site audit (2026-12-03)

A focused review of `MainActivity.java`, `public/js/scrapers/httpHelper.js`, `public/js/share.js`, and `public/js/ui/nativeDownload.js` confirms that the same privileged bridge patterns exist in the primary app flow. The findings below are static source observations; no exploit or runtime behavior was demonstrated.

### Confirmed MainActivity findings

1. **The primary app uses the same host-only cookie jar defect.** Its static `memoryCookieJar` stores cookies by host and cookie name, then returns all cookies for that host without calling `Cookie.matches(url)` or pruning expired cookies. `MoriMainBridge.getCookiesForUrl` first asks Android WebView's CookieManager and, if no value is returned, falls back to this custom jar. The defect therefore applies to the fallback OkHttp cookie store in MainActivity as well as ShareActivity. Do not conflate this custom jar with all WebView cookies.

2. **The primary app's native HTTP bridge is a broad request primitive.** `MoriMainBridge.httpRequest` accepts JavaScript-provided URL, method, headers, parameters, body and response type, then passes the URL directly to OkHttp. The shared client follows HTTP and SSL redirects. No app-level destination allowlist or redirect destination check appears in this method. The same bridge is used by `public/js/scrapers/httpHelper.js` for normal scraper requests, so a fixed small host allowlist risks breaking supported scraper providers and CDN redirects. A safer design must derive and test the actual provider/CDN inventory, validate HTTP(S) and reject credentials/malformed destinations, and enforce policy on every redirect hop without silently dropping legitimate providers.

3. **The primary app's native file-write bridge also trusts renderer paths.** `MoriMainBridge.saveBase64File(base64Data, folder, fileName)` constructs the output directory from the JavaScript-supplied folder. With All Files Access it joins that value to external storage; fallback logic also derives subdirectories from it. The reviewed method does not canonicalize the final path or enforce containment in approved output roots. A path policy must preserve the app's custom download-folder feature and the Scoped Storage fallback while rejecting traversal and absolute paths outside approved roots.

4. **Native APK installation is exposed as a JavaScript bridge method.** `installApk(rawPath)` resolves a caller-provided path and launches Android's package installer UI for the resulting file. This is not silent installation, but the call should remain reachable only from an intentional trusted update/user-confirmation flow and should validate that the selected file is an expected APK within an approved location.

5. **Additional file/navigation bridge methods need a shared path policy.** The same bridge exposes file opening, folder opening, thumbnail generation, media scanning, and folder selection. These methods are legitimate app functionality; path handling and user-granted URI permissions should be reviewed consistently rather than hardening only `saveBase64File`.

### Confirmed JavaScript dependencies and compatibility constraints

- `public/js/scrapers/httpHelper.js` prefers `MoriMainBridge` or `MoriShareBridge` and calls `httpRequestAsync` for scraper requests, with synchronous `httpRequest` as a fallback. It relies on arbitrary provider-specific headers, response types and URLs. The bridge returns response status, headers, body and final response URL. A safe network policy must be validated against the actual scraper/provider/CDN set and redirect chains.
- `public/js/share.js` makes synchronous native HTTP calls to multiple resolver services (including Aplmate, Spotidown/Spotimate, YTMP3-related endpoints and Convert1s), polls resolver-provided status/download URLs, then calls native `downloadFile` with the final resolved URL and platform-specific headers. These dynamically returned URLs explain why a naive static host allowlist could break existing share/download flows.
- `public/js/share.js#getFolderForPlatform` builds ShareActivity download folders from the saved `mori_download_path` preference (default `CUYAX`) plus a platform subfolder. `public/js/ui/nativeDownload.js` separately reads `mori_download_path` and `mori_music_path`, normalizes them, applies platform categorization, and uses Capacitor Filesystem. These user-facing custom-folder preferences must be preserved while native code independently validates final filesystem destinations.
- The repository currently has only three Android test source files in the inspected tree: a generic unit test, a generic instrumented test, and `OkHttpCancellationRuntimeTest`. No dedicated cookie-matching, bridge-origin, URL redirect-policy, or filesystem-containment tests were found in those test paths.

### Consolidated remediation order

1. Harden ShareActivity's navigation boundary first: external destinations must leave the privileged WebView; keep the local share page and its required bridge calls working.
2. Introduce a shared, testable native URL/redirect policy for both Activity bridges and download requests. Inventory supported scraper/resolver/CDN destinations before choosing policy; do not block arbitrary legitimate provider responses by guessing a short allowlist.
3. Replace both host-only cookie jars with correct OkHttp cookie matching and expiry behavior. Add host, path, Secure, expiry, and same-name/different-path tests.
4. Introduce a shared canonical output-path validator for ShareActivity downloads and MainActivity base64 writes. Preserve configured CUYAX folders and platform subfolders; reject traversal and paths outside approved roots.
5. Gate `installApk` behind a trusted explicit update confirmation and verify the target file/location before launching the system installer.
6. Add instrumentation/regression coverage for external navigation, redirect chains, representative scraper providers, share resolvers, download destinations, custom folders, history persistence, and cancellation before changing runtime behavior.

No application source, WebView setting, scraper, cookie, download, or installer behavior was changed. No runtime, emulator, or physical-device security test was performed. Existing test coverage is insufficient to justify a broad bridge or URL-policy change without first adding targeted regression tests.


### Download output path hardening (2026-12-03)
- Added native canonical-path containment for ShareActivity downloads. User-configured absolute or relative folders are resolved against shared storage; traversal and symlink-resolved destinations outside the shared-storage root are rejected.
- The final output file and temporary file are each required to resolve as direct children of the validated destination directory.
- Extracted the policy into `DownloadPathPolicy` and added JVM tests for valid nested folders, traversal rejection, sibling-prefix rejection, direct-child acceptance, and nested-output rejection.
- This does not validate arbitrary HTTP(S) download URLs or redirects; those remain a separate bridge/network authorization issue.
- CI on commit `6d4393a6e20390c44ce1c19eafed7f4b8bbb9048` passed, including unit tests/lint/debug APK. The extracted helper and its new tests were subsequently added on the current branch; CI for that final refactor is pending and must pass before treating the test coverage as verified.


## CUYAX branch follow-up: removal of unused MORI Android native binary (2026-12-03)

- Source search on `fix/launcher-splash-license-audit` found no JavaScript call site for `getEngineSecurityKey` or `getScrapersBinaryBase64`; references were confined to obsolete Java bridge methods.
- The checked-in tree does not contain `public/js/scrapers.bin`; both Activities attempted to read it and returned an empty string on failure.
- The active scraper implementation is `public/js/scrapers/bundle.js`. Its downloader network path uses the retained `httpRequestAsync` bridge / Capacitor HTTP fallback.
- The `libmorisec.so` load was wrapped in a catch-all and the JNI method had no call site in the checked application JavaScript. The inspected active downloader path does not require these libraries.
- Branch change removes the dead MORI native loader/JNI methods and three ABI-specific `.so` files, removes the obsolete Gradle packaging rule, and changes CI to assert the active scraper bundle is packaged and `libmorisec.so` is absent.
- This resolves the specific Android `.so` redistribution question for the proposed build if CI confirms they are absent. It does not clear other upstream MORI/GPL source-correspondence or third-party notice obligations.
- Regression tests and a fresh Android build must pass before treating the change as validated.


## Verification delta — 2026-12-04

### Main-branch policy and CI result

- Commit `d0e3e74472964158e60311bf2f907dd320a5c7f1` corrected `SECURITY.md`: supported version now reflects CUYAX `1.0.x`, the empty email destination was removed, private GitHub Security Advisory reporting is documented, and no fixed acknowledgement SLA is promised.
- CI run #289 (`47297224020`) for this exact main commit completed successfully:
  - `npm ci` and JavaScript tests passed.
  - Android Unit Tests passed.
  - Android Lint passed.
  - Debug APK assembly and package/runtime-asset verification passed.
  - Checksum generation and artifact upload passed.
  - Emulator smoke test was skipped; this run does not prove runtime launch or physical-device behavior.
- Private CI artifact `CUYAX-debug-APK`: 7,980,359 bytes; artifact digest `sha256:0179837260b94f2d6efac2ec59b45885ba816d696e7c64db1fc9501fb709fc0c`; created 2026-12-04 08:28 UTC; expires 2026-12-07 08:28 UTC. This is a debug artifact, not a signed public release.

### Rechecked native security controls

- `MemoryCookieJar.java` is now path/domain/host-only/Secure aware, keys cookies by name + domain + path + host-only scope, and prunes expired cookies. Its six JVM tests cover path matching, same-name path preservation, host-only/domain scope, Secure transport, expiration, and host isolation. An older audit note describing host-only cookie leakage is stale and should be considered resolved by the current implementation and tests.
- Main and Share OkHttp clients use `PublicInternetDns`; redirects are enabled, and each redirect host resolution is still subject to the DNS policy. The policy rejects loopback, private, link-local, CGNAT, multicast, reserved, and selected special-use IPv4/IPv6 ranges. This is a public-address restriction, not a strict provider hostname allowlist; scraper providers/CDNs remain dynamic.
- Main and Share native HTTP bridge responses are bounded by `LimitedResponseReader` (16 MiB). Native media downloads intentionally stream to disk without that response cap; this remains a separate disk-usage/rate/size control question.
- Main WebView navigation policy keeps the bridge-bearing main WebView on the trusted `https://localhost` app origin; direct user-gesture external HTTP(S) navigation is handed to the system browser, while redirects and subframes are blocked.
- Share WebView policy allows only its packaged local share page and `about:blank`; external direct user-gesture links leave the WebView, while subframes and redirects are blocked.
- Main `saveBase64File` applies canonical output-directory containment and direct-child filename validation. Share native download canonicalizes its target directory under shared storage and validates both temporary and final output paths as direct children. Existing-file operations use `SharedStoragePathPolicy` to reject paths outside shared storage and non-regular files.
- The app still intentionally supports broad user-selected storage destinations and uses `MANAGE_EXTERNAL_STORAGE` where granted. Do not remove this permission or narrow FileProvider paths without a feature-by-feature migration and device tests.

### Remaining release gates (not cleared by CI #289)

- No emulator launch or physical-device test was performed in run #289.
- No signed release build was produced by this run.
- Complete provenance, corresponding source, and reproducible build inputs for the three packaged `libmorisec.so` ABI binaries remain unresolved.
- The scraper source/build inputs documented upstream (`src-scrapers/` and `scripts/compile-scrapers.mjs`) remain absent from the inspected repository tree; corresponding-source completeness remains unresolved.
- Resolved Gradle/Maven runtime dependency license closure, exact third-party notices, APK SBOM, and binary/source correspondence remain unverified.
- Do not publish an APK/AAB or create a public release until these blockers and device validation are completed.


### Correction — current main tree supersedes older native-library blocker (2026-12-04)

- A fresh recursive tree read at current main `2ea872a65407c0aa36b23967993c4669b5251417` returns no paths matching `libmorisec`, `scrapers.bin`, `src-scrapers`, or `compile-scrapers`.
- Fresh reads of current `MainActivity.java` and `ShareActivity.java` confirm that neither loads `morisec` nor declares/calls `getEngineSecurityKeyNative`.
- Therefore the three `libmorisec.so` binary redistribution/provenance blocker is **resolved for the current main build by removing the unused native component**, not by obtaining its source. CI #289's package/runtime-asset verification passed on the same commit and is consistent with this tree inspection.
- This correction supersedes the preceding paragraph in the 2026-12-04 verification delta that described the three native binaries as still packaged. Do not repeat that old blocker.
- Scraper source/build tooling remains a separate open source-correspondence question; the active JavaScript scraper bundle and available source files must be evaluated independently.
