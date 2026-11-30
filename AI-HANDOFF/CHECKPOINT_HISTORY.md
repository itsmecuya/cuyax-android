# CUYAX Checkpoint History

## 2026-12-01 — RECOVERY-002: Restore Android main and preserve web work

- Restored `main` to Android recovery source commit `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342` after discovering that main had moved to web scaffold commit `582a1c06ba423490fcaac982393dc5d7ed869213`.
- Preserved the unexpected web scaffold as branch `main-web-attempt-2026-12-01`.
- Preserved the earlier web project as branch `main-web-archive-2026-12-01`.
- Verified on main: native Android README, `app/build.gradle.kts`, namespace/applicationId `com.cuyax.app`.
- Added `AI-HANDOFF/CHECKPOINTS/CURRENT_CHECKPOINT.json` and `AI-HANDOFF/MAIN_ONLY_RESUME.md`.
- Confirmed on Android recovery source that no `gradlew`, `gradlew.bat`, or `gradle/wrapper/gradle-wrapper.properties` was found.
- Build, tests, lint, APK creation, signing identity, and physical-device testing remain NOT VERIFIED / NOT RUN.
- No application source code, release key, app data, or public release was modified.
- Next: reconcile stale handoff documentation, then arrange a real Android Gradle build and test run. Do not mark historical APK/test reports as proof for current HEAD.


## RECOVERY-003 — 2026-12-01

- Status: `LOCAL_AUDIT_FIXES_AND_DOC_RECONCILIATION_UNSYNCED_BUILD_NOT_RUN`.
- AI Studio reported local source/config/handoff edits, but its workspace had no `.git`; no commit or push occurred.
- GitHub main was independently checked: notification file and CI workflow are still at their pre-RECOVERY-003 contents; CI still contains the web companion job; handoff still contains stale package ID claims; current checkpoint still described RECOVERY-002.
- Unit tests, Gradle configuration, lint, APK builds, GitHub Actions, and physical device tests remain NOT RUN.
- Next: preserve/export the unsynced workspace before it is lost, then selectively synchronize and verify the listed files on main.
- Detailed executor report: `AI-HANDOFF/RECOVERY-003_UNSYNCED_REPORT.md`.


## RECOVERY-004 — 2026-12-01 — RECOVERY-003 synchronized; CI failed

- Google AI Studio Pull completed after resolving both conflicts by keeping GitHub versions for `CURRENT_CHECKPOINT.json` and `CHECKPOINT_HISTORY.md`.
- Push to private repository `itsme-cuya/cuyax-android`, branch `main`, was independently confirmed at commit `29c0c3029da0b58a45074b48ba65a784fbedb809` (parent `3d941ddd80968a79cb5d19c01fd82b538d8df80b`).
- Commit reports 15 changed paths: eight modified project/config/handoff files and seven deleted `.gradle/` cache artifacts. All eight modified files were fetched and checked on GitHub after push.
- Confirmed `DownloadNotifications.kt` includes Android 13+ `POST_NOTIFICATIONS` permission checks before notification calls. Confirmed `android-ci.yml` now contains only the Android test/lint/debug-assemble job; the previous Node/web job is absent. `.gitignore` excludes Gradle/Android outputs and signing material.
- GitHub Actions run [46539089912](https://github.com/itsme-cuya/cuyax-android/actions/runs/46539089912) was triggered by the push and completed with conclusion `failure`. The connected GitHub interface returned no job steps and the log download returned 404, so the exact failure cause is **not confirmed**.
- Toolchain compatibility item to investigate: project catalog uses AGP `8.7.3`, while the workflow provisions Gradle `9.3.1`. Official Android documentation lists Gradle `8.9` as the minimum required version for AGP `8.7`; the current Gradle 9.3.1 pairing has not been validated here. Do not assume this is the exact cause of the failed run without logs.
- Gradle configuration, unit tests, lint, debug APK build, release build, and physical-device tests remain **NOT VERIFIED / NOT RUN** on this commit. No public release, signing-key change, app-data wipe, or visibility change occurred.
- Next: RECOVERY-005 — diagnose the failed CI run and validate the Gradle/AGP/Kotlin toolchain before modifying workflow versions.

- Follow-up handoff maintenance commits after the RECOVERY-004 code/config sync: `21fa8d425384b6c15f06a64a2948def3b7f39f4e` (checkpoint), `e92d2ffecd204adffacbf58b18a13b8e7bd8ade3` (checkpoint history), `0969723b1da0bbe48df356ac54741c16c1271a91` (task queue), `5dab25283ec65da5b66c07c321f37b6e979fc639` (handoff), `c7db541ebe995f9d8b9747570caaf39348dd4816` (change history), and `fe151c68572b82b02080b5ecc3aa746731bd0459` (evidence).


## RECOVERY-005 — 2026-12-01 — Toolchain compatibility alignment; CI runner still opaque

- Inspected current GitHub Actions run metadata and jobs directly. Runs `46539089912`, `46539392406`, and `46539405253` all report job conclusion `failure`, but the GitHub API returns `steps: null`, `logs_url: null`; downloading job logs fails. These records do not establish that Gradle configuration or compilation actually began.
- Official compatibility references: Android AGP 8.7 requires Gradle 8.9 or newer; Kotlin Gradle Plugin 2.1.20 fully supports Gradle up to 8.12.1 and AGP up to 8.7.2; KSP `2.1.20-1.0.32` is published and matches Kotlin 2.1.20.
- Updated `gradle/libs.versions.toml`: AGP `8.7.2`, Kotlin `2.1.20`, KSP `2.1.20-1.0.32` (commit `d24834ea41dc2bb35a188c151f0fb267ce051315`). Updated `.github/workflows/android-ci.yml` Gradle setup to `8.12.1` (commit `e2e76c91e18a92556838a3928cf80548bd1bce6e`).
- This is a documented compatibility alignment, not a verified build fix. No Gradle configuration, unit tests, lint, or APK assembly has been run successfully yet. The Actions API list did not yet show a run for the latest toolchain commit at inspection time.
- Next: RECOVERY-006 — confirm Actions runner execution for the new commit and obtain real logs; only then fix concrete failures.
