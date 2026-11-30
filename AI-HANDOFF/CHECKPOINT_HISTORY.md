# CUYAX Checkpoint History

## 2026-12-01 — RECOVERY-BRANCH-001
- Status: BRANCH_SWITCH_COMPLETE_BUILD_NOT_VERIFIED
- Archived former web main head `428c10c180c0882338a63682a8e14a037d9c7975` as `main-web-archive-2026-12-01`.
- Redirected `main` to recovered Android source at `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342` so Google AI Studio can use its main-only import behavior.
- Preserved `android-recovery` unchanged.
- Updated `AI-HANDOFF/RECOVERY_AND_UNIVERSAL_RESUME.md` for main-only import; update commit: `c3d61ee6236e82436938f77c8152d6f24244243f`.
- Verified main contains native Android source and package ID `com.cuyax.app`.
- Build, unit tests, lint, release signing, and physical device test remain NOT RUN / NOT VERIFIED.
- No public release, visibility change, signing-key change, or app-data wipe.
