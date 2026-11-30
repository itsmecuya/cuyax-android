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
