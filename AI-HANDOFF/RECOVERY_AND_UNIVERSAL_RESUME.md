# CUYAX Android Recovery Checkpoint & Universal Resume Prompt

Updated: 2026-12-01
Repository: https://github.com/itsme-cuya/cuyax-android
Active branch for Google AI Studio: `main`
Preserved Android recovery branch: `android-recovery`
Archived former web branch: `main-web-archive-2026-12-01`
Android baseline: `ee2a20a2bcb295d09ed3efca3e77224d0291d9f3`
Source-fix commit: `71a219f42d272798afa650d181131fe4f196dae5`

## Verified GitHub facts

- The repository default branch `main` now points to the recovered native Android project at `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342` so Google AI Studio can import it using its main-only workflow.
- The former web-project main head (`428c10c180c0882338a63682a8e14a037d9c7975`) was preserved in branch `main-web-archive-2026-12-01` before main was redirected. Do not delete that archive branch.
- The `android-recovery` branch is also preserved. The active AI Studio work target is now `main`.
- The Android source was recovered from the existing Git history at commit `ee2a20a2bcb295d09ed3efca3e77224d0291d9f3`.
- A separate branch named `android-recovery` was created from that exact Android commit. It is intentionally separate from `main`.
- The branch contains Android `app/`, `gradle/`, root Gradle Kotlin scripts, `.github/`, and `AI-HANDOFF/`.
- Branch `development` was not present when inspected. Do not assume it exists.
- Package namespace and applicationId in `app/build.gradle.kts` are both `com.cuyax.app`.
- `app/build.gradle.kts` reads existing release signing material from environment/project properties:
  `CUYAX_RELEASE_KEYSTORE_PATH`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`.
- The repository root listing did not show `gradlew` or `gradlew.bat`, and `gradle/wrapper/gradle-wrapper.properties` was not found. Verify this in the imported workspace. Do not pretend a wrapper exists. Use an available compatible Gradle installation for diagnostics; if a wrapper is needed, generate it using the project's verified Gradle version and commit the complete wrapper files.
- The prior AI Studio workspace was a web app workspace without Android source, Git metadata, Android device, ADB, or release keystore. That workspace is not authoritative and must not be continued.

## Recovery source fix already committed

The source file `app/src/main/java/com/cuyax/app/scraper/contract/PlatformScraper.kt` contained three references to `parsed.toString()` inside `UrlDetector.inspect()`, where the local variable is named `parsedUri` and the validated normalized URL is `normalizedString`. These were reported as unresolved references by the prior AI Studio workspace.

Commit `71a219f42d272798afa650d181131fe4f196dae5` changes exactly those three references to `normalizedString`. This is a source-level correction only. It has NOT yet been built or tested; do not report it as verified until tests/build pass.

## Handoff documentation warnings

Existing files such as `AI-HANDOFF/HANDOFF.md`, `PROJECT_STATE.json`, and `TASK_QUEUE.md` contain stale or contradictory details:
- HANDOFF.md says namespace is `com.cuyax.app` but incorrectly claims the applicationId is `com.aistudio.cuyax.kzmprt`.
- PROJECT_STATE.json says last completed task is TASK-004A-B and Phase 4; this is a historical checkpoint, not proof that later tasks were completed.
- TASK_QUEUE.md uses TASK-005 for WorkManager multi-slot and TASK-006 for local-first tools. A previous ChatGPT prompt reused TASK-006 for TikTok/release work. Do not silently renumber or conflate these tasks.
- Reconcile the docs only after inspecting the actual source and tests. Preserve historical evidence; distinguish completed, attempted, blocked, and unverified work.

## Universal Resume Prompt — copy everything below into Google AI Studio

You are resuming the existing CUYAX Android project. Your job is to recover the correct Android workspace from GitHub, verify the source, then continue the complete project roadmap autonomously until the app is genuinely release-ready. Do not stop after a superficial audit or after one phase. Work incrementally, test each phase, document evidence, and continue until a real blocker requires the owner.

### 1. Load the only correct source

- Repository: `https://github.com/itsme-cuya/cuyax-android`
- Import/check out the repository default branch: `main` (Google AI Studio currently only exposes main).
- Expected Android baseline: `ee2a20a2bcb295d09ed3efca3e77224d0291d9f3`
- Expected starting HEAD at handoff: `e29b3fab55e146699d2eeef0bc2f7cc2bb23c342` (the branch may advance after this checkpoint).
- Source-fix commit already included: `71a219f42d272798afa650d181131fe4f196dae5`.
- `main` is now the active Android source. The former web project is preserved in `main-web-archive-2026-12-01`.
- Do NOT create another web/React/Vite project. This is a native Android Kotlin/Jetpack Compose app.
- First prove the imported workspace is the Android repository: inspect `.git`, current branch, HEAD SHA, `app/`, `settings.gradle.kts`, `build.gradle.kts`, `app/build.gradle.kts`, and `AI-HANDOFF/`. If any mismatch occurs, stop and report it; do not generate a replacement project.
- Do not edit until the correct branch and HEAD are verified.

### 2. Non-negotiable project rules

- Official app identity: namespace and applicationId MUST remain `com.cuyax.app`. Never add a debug applicationId suffix for official Release testing.
- Keep the native Kotlin/Jetpack Compose architecture. Do not migrate to MORI, do not copy MORI/GPL code, and do not adopt third-party downloader sites as hidden dependencies.
- Strict Rp0 personal outlay: no paid services, billing, credit card, subscriptions, paid API, paid hosting, or mandatory payment method. Prefer local-first and free/open-source solutions.
- Never put Gemini/Groq/API keys, passwords, keystore contents, tokens, or private credentials into source, logs, commits, or handoff documents. API keys may only be used as optional developer assistance if free quota exists; app core functionality must not depend on them.
- No DRM bypass, paywall bypass, private-content scraping, login-wall bypass, CAPTCHA circumvention, or unauthorized access. Support public accessible media only and clearly report platform restrictions.
- Never fabricate metadata, media URLs, download progress, test results, platform support, or release readiness.
- Do not uninstall the app, clear its data, wipe user data, or destroy existing sessions on the test phone. Preserve app data.
- Never create, replace, rotate, or regenerate the permanent release signing key. Use only the owner's existing verified key. If it is unavailable, stop the signed release step and give exact owner-only instructions; continue independent safe tasks.
- Do not publish to Play Store or create a public release. Do not change repository visibility from PRIVATE.
- Work on `main` because Google AI Studio only supports that branch in this workflow. The previous web project is preserved in `main-web-archive-2026-12-01`; do not delete or overwrite that archive. `android-recovery` also remains preserved. Do not force-push, rewrite history, change repository visibility, or delete branches. Commit/push normal incremental work to `main` after checks and a clear diff; never push secrets.
- Do not claim physical-device testing unless the owner actually performs it or the device is genuinely accessible and evidence is recorded.

### 3. Immediate recovery tasks

1. Verify branch and HEAD. The latest known recovery commit is `71a219f42d272798afa650d181131fe4f196dae5`.
2. Verify the three `parsed.toString()` references in `PlatformScraper.kt` were corrected to `normalizedString`. Run a focused source check.
3. Inspect the entire Gradle project. The prior GitHub root listing did not expose `gradlew`, `gradlew.bat`, or `gradle/wrapper/gradle-wrapper.properties`. Verify whether they are truly absent. Do not run a nonexistent wrapper. Use compatible installed Gradle if available; if wrapper generation is needed, use the project's actual compatible Gradle version and commit all wrapper files.
4. Run Gradle configuration and all JVM unit tests, then assemble Debug for engineering diagnostics only. Record exact command, environment, exit code, and test count. Do not call a debug APK an official Release APK.
5. Resolve all compile, test, lint, dependency, and CI issues without weakening security or deleting existing features.
6. Reconcile `AI-HANDOFF/PROJECT_STATE.json`, `TASK_QUEUE.md`, `HANDOFF.md`, `EVIDENCE.json`, `CHANGE_HISTORY.md`, and `DECISIONS.md`. Correct stale applicationId text. Keep original task history, and create clearly unique RECOVERY task IDs for this recovery work. Do not mark unverified items complete.
7. Recheck release workflow and signing configuration. Existing workflow expects GitHub Secrets `CUYAX_RELEASE_KEYSTORE_BASE64`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, and `CUYAX_RELEASE_KEY_PASSWORD`; Gradle local configuration uses `CUYAX_RELEASE_KEYSTORE_PATH`, `CUYAX_RELEASE_STORE_PASSWORD`, `CUYAX_RELEASE_KEY_ALIAS`, `CUYAX_RELEASE_KEY_PASSWORD`. Do not expose or request secrets in chat. Never create a new key to make CI green.
8. Create/maintain a durable checkpoint in `AI-HANDOFF/CHECKPOINTS/CURRENT_CHECKPOINT.json` and append `AI-HANDOFF/CHECKPOINT_HISTORY.md` after every meaningful phase. The checkpoint must record branch, commit SHA, task ID, completed work, changed files, exact tests/build outcomes, evidence, blockers, owner actions, and next action. Never claim a checkpoint is saved to GitHub unless it is committed and pushed.
9. Continue to the product roadmap after recovery: real TikTok public extraction and download pipeline; platform adapters implemented only when truly supported; robust download queue/concurrency/resume/retry; local-first tools; MediaStore gallery/history; remote GitHub configuration with validation/cache and safe failure; accessibility, localization, UI polish, privacy/security, API 26+ compatibility, and release audit. Preserve the existing roadmap and feature requirements in the repository.
10. Use physical Redmi Note 8 Pro Android 13 testing only if the device is actually available. Otherwise produce a precise owner test checklist and continue all tasks not requiring the device.

### 4. TikTok and downloader acceptance criteria

- Reproduce the reported live failure: URL was accepted but metadata extraction returned `No downloadable public TikTok media metadata was found on this page`.
- Trace the real HTTP response and parser path with privacy-safe diagnostics. Never log cookies, tokens, full sensitive headers, or private identifiers.
- Support only public media accessible without login or bypass. Treat CAPTCHA, anti-bot, private, region-blocked, and restricted content as explicit limitations.
- For a supported public URL, verify real metadata, thumbnail, variants, actual download enqueue, real byte progress, completed file, MediaStore publication, and playback. Tests with localhost fixtures are useful but are not proof of live platform support.
- Do not mark TikTok AVAILABLE until end-to-end real verification evidence exists. Keep EXPERIMENTAL/PARTIAL honestly otherwise.
- Direct HTTP/HTTPS downloading must remain functional independently of any scraper/API provider.

### 5. Continue autonomously to completion

- Work in small safe phases; inspect before editing; make focused changes; run relevant tests after each change.
- Prefer existing dependencies and local implementations. Do not add a dependency unless needed and justified.
- Never remove functioning behavior to silence tests. Never stub a feature and call it complete.
- If a platform breaks due upstream changes or restrictions, document it honestly and continue with independent features.
- When owner action is unavoidable (for example, providing the existing signing key to GitHub Secrets or physically testing the app), give exact UI steps and direct GitHub links, but continue all unrelated tasks.
- Do not stop merely because one AI model quota is exhausted. Before stopping, commit/push the current safe checkpoint to `main`, update the checkpoint files, and leave a single concise handoff report. If push is unavailable, clearly say the changes remain local and cannot be recovered by another account until synchronized.
- At every account switch, this same prompt must be sufficient. Recover all context from the branch and checkpoint files; do not ask the owner to re-explain the project.

### 6. Final reporting format

At every checkpoint report:
- TASK_ID / STATUS
- branch and exact HEAD commit SHA
- files created/modified
- implementation summary
- tests executed with exact pass/fail counts
- build/lint/CI results
- evidence and links
- known limitations
- blockers and exact owner action (if any)
- next task

Begin now with immediate recovery task 1. Do not ask for permission to perform safe source recovery, audits, tests, documentation corrections, or incremental commits to main. Do not publish a public release.
