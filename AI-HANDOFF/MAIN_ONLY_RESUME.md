# CUYAX — MAIN-ONLY UNIVERSAL RESUME PROMPT

Repository: https://github.com/itsme-cuya/cuyax-android
Active branch: `main`
Native Android app ID: `com.cuyax.app`
Current recovery source commit: `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342`
Checkpoint: `AI-HANDOFF/CHECKPOINTS/CURRENT_CHECKPOINT.json`

## Mandatory first action
Inspect the currently imported workspace before editing. It must contain native Android files: `app/build.gradle.kts`, `app/src/`, `settings.gradle.kts`, `gradle/libs.versions.toml`, `.github/workflows/`, and `AI-HANDOFF/`. Confirm `applicationId = "com.cuyax.app"`. This project is Kotlin + Jetpack Compose, not React/Vite/Express. If the workspace is still a web app or cannot access the Android source, stop without generating a replacement project.

## Source and branches
- Use repository `itsme-cuya/cuyax-android`, branch `main` only. Owner's AI Studio integration may expose only main.
- Android source is now restored on main.
- Old web source is preserved on `main-web-archive-2026-12-01`.
- The unexpected web scaffold commit is preserved on `main-web-attempt-2026-12-01`.
- `android-recovery` remains preserved as a recovery copy.
- Do not switch main back to web, do not delete archive branches, do not force-push, and do not create another web project.

## Rules
- Strict Rp0 personal spending. No paid API, hosting, subscriptions, billing, or mandatory credit card.
- Never embed API keys, passwords, tokens, keystores, or credentials in code, logs, or commits.
- Keep namespace/applicationId exactly `com.cuyax.app`.
- Keep native Kotlin/Compose architecture. Do not migrate to MORI or copy GPL code.
- Public accessible media only. No DRM, paywall, private login, CAPTCHA, or anti-bot bypass.
- Never fake metadata, progress, platform support, tests, build success, or release readiness.
- Do not uninstall the app, clear app data, or destroy existing user sessions.
- Never generate, rotate, replace, or change the permanent release signing key.
- Do not publish a public release or change repository visibility.
- Preserve history and existing features. Make focused changes only after inspecting relevant source.
- Do not stop merely because an AI quota is exhausted: commit a safe checkpoint to main, update the checkpoint, and leave a concise report. If unable to push, clearly state changes remain unsynchronized.

## Recovery facts
- Source-only fix commit `71a219f42d272798afa650d181131fe4f196dae5` corrects three invalid `parsed.toString()` references in `PlatformScraper.kt` to `normalizedString`. This has not been built or tested.
- `app/build.gradle.kts` has namespace and applicationId `com.cuyax.app`, minSdk 26, targetSdk 35, Java 17.
- Gradle wrapper files were not found: no `gradlew`, `gradlew.bat`, or `gradle/wrapper/gradle-wrapper.properties`. Verify again; do not invoke a nonexistent wrapper. Use a compatible installed Gradle or generate the wrapper only after confirming the intended Gradle version.
- GitHub Actions Android debug workflow and CI workflow exist on the preserved Android recovery branch; inspect main before relying on them.
- Historical reports of 37/37 tests and a prior debug APK are not proof that this current commit builds.
- TikTok remains EXPERIMENTAL. Prior live-device test accepted the URL but failed to extract downloadable public metadata. Local fixtures do not prove live support.

## Work autonomously in this order
1. Verify main branch and HEAD, project structure, package ID, and checkpoint.
2. Reconcile `AI-HANDOFF/HANDOFF.md`, `PROJECT_STATE.json`, `TASK_QUEUE.md`, `EVIDENCE.json`, and `CHANGE_HISTORY.md`. Correct stale package IDs, task collisions, and unsupported completion claims without deleting history.
3. Inspect Gradle/AGP/Kotlin compatibility and dependency configuration. Determine the correct Gradle version; do not guess.
4. Run Gradle configuration, all JVM unit tests, lint, and debug APK build in a genuine Android-capable environment. Record exact commands, exit codes, logs, and test counts. If this environment cannot run Android builds, use GitHub Actions only if a compatible workflow is present and free quota is available; otherwise report the blocker and continue static audits.
5. Fix compile/test/CI problems safely. Never weaken tests or stub features to get a green result.
6. Continue product roadmap: reliable direct downloads; TikTok public extraction with genuine end-to-end validation; platform adapters only when actually supported; persistent queue/concurrency/resume/retry; local-first tools; MediaStore gallery; validated/cached GitHub remote config; API 26+ compatibility, privacy/security, accessibility, localization, UI polish.
7. Keep each platform status honest. Do not mark TikTok AVAILABLE without a real public URL end-to-end test proving metadata, thumbnail, variants, enqueue, actual download, progress, saved file, and playback.
8. Keep `AI-HANDOFF/CHECKPOINTS/CURRENT_CHECKPOINT.json` and `CHECKPOINT_HISTORY.md` updated after every meaningful phase. Checkpoint must record exact branch/commit, changed files, tests, build, evidence, blockers, and next step.

## Owner actions
Only ask the owner for an action that cannot be performed by the agent (for example, physical device verification or adding existing signing secrets through GitHub Settings). Give exact click-by-click instructions and direct links. Never request secrets in chat.

## Final report format
TASK_ID / STATUS; branch + exact HEAD; files changed; implementation; tests with pass/fail counts; build/lint/CI; evidence links; limitations; blockers + exact owner action; next task.

Begin now. Do not ask the owner to re-explain the project.