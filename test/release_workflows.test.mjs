import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running CUYAX release engineering workflow and documentation checks...");

const rootDir = process.cwd();
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");

// 1. Source archive workflow must require explicit 40-char SHA and use dynamic artifact naming
const sourceArchiveYml = read(".github/workflows/cuyax-source-archive.yml");
assert.ok(
  !sourceArchiveYml.includes('default: "47d5f847886dfae9b280f0a4721a34fdcf472197"') &&
    !sourceArchiveYml.includes("name: CUYAX-corresponding-source-47d5f847"),
  "cuyax-source-archive.yml must not hardcode legacy commit default or artifact name",
);
assert.ok(
  sourceArchiveYml.includes("required: true") &&
    sourceArchiveYml.includes("^[0-9a-fA-F]{40}$") &&
    sourceArchiveYml.includes('git cat-file -e "${SOURCE_COMMIT}^{commit}"') &&
    sourceArchiveYml.includes('git archive --format=zip --prefix="CUYAX-source-${SOURCE_COMMIT}/" "$SOURCE_COMMIT"') &&
    sourceArchiveYml.includes("CUYAX-corresponding-source-${{ steps.source.outputs.short_commit }}") &&
    sourceArchiveYml.includes("sha256sum -c SHA256SUMS.txt") &&
    sourceArchiveYml.includes("Created at (UTC):") &&
    sourceArchiveYml.includes("^(cli/bundle-signing-key\\.pub\\.pem|\\.env\\.example)$") &&
    sourceArchiveYml.includes("grep -iE") &&
    sourceArchiveYml.includes("-----BEGIN PUBLIC KEY-----") &&
    sourceArchiveYml.includes("scripts/verify-source-archive.mjs"),
  "cuyax-source-archive.yml must validate explicit commit SHA, enforce anchored exclusions & content checks, verify checksums, and upload dynamic commit artifact",
);

// 2. Android CI workflow must retain all required verification gates and bounded emulator polling
const androidCiYml = read(".github/workflows/android-ci.yml");
for (const gate of [
  "java-version: '21'",
  "npm ci",
  "npm run lint",
  "npm run check:scrapers",
  "npm audit --audit-level=high",
  "npm test",
  "npx cap sync android",
  ":app:testDebugUnitTest",
  ":app:lintDebug",
  ":app:assembleDebug",
  "emulator-boot-timeout: 120",
  "seq 1 30",
]) {
  assert.ok(
    androidCiYml.includes(gate),
    `android-ci.yml must retain required CI gate: ${gate}`,
  );
}

// 3. Signed release workflow must enforce official cert SHA-256 and never fall back to debug signing
const releaseApkYml = read(".github/workflows/android-release-apk.yml");
for (const secretName of [
  "CUYAX_RELEASE_KEYSTORE_BASE64",
  "CUYAX_RELEASE_STORE_PASSWORD",
  "CUYAX_RELEASE_KEY_ALIAS",
  "CUYAX_RELEASE_KEY_PASSWORD",
  "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856",
  "com.cuyax.app",
  ":app:assembleRelease :app:bundleRelease",
]) {
  assert.ok(
    releaseApkYml.includes(secretName),
    `android-release-apk.yml must enforce ${secretName}`,
  );
}

// 4. Android Gradle identity must remain intact (versionCode 35, versionName 1.0.0, com.cuyax.app)
const buildGradle = read("android/app/build.gradle");
assert.ok(
  buildGradle.includes('namespace = "com.mori.downloader"') &&
    buildGradle.includes('applicationId "com.cuyax.app"') &&
    /\bversionCode\s+35\b/.test(buildGradle) &&
    buildGradle.includes('versionName "1.0.0"'),
  "android/app/build.gradle must preserve CUYAX release identity and version 1.0.0 (35)",
);

// 5. Release runbook and public release prep documents must exist with honest status & required artifacts
const runbook = read("RELEASE_RUNBOOK.md");
assert.ok(
  runbook.includes("BELUM SIAP RILIS PUBLIK") &&
    runbook.includes("3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856") &&
    runbook.includes("cuyax-source-archive.yml") &&
    runbook.includes("android-release-apk.yml"),
  "RELEASE_RUNBOOK.md must document the 14-step release sequence and official release gates",
);

const releaseNotes = read("RELEASE_NOTES_v1.0.0.md");
assert.ok(
  releaseNotes.includes("CUYAX v1.0.0 (Build 35)") &&
    releaseNotes.includes("THIRD_PARTY_NOTICES.md") &&
    releaseNotes.includes("SHA256SUMS.txt") &&
    releaseNotes.includes("YouTube") &&
    releaseNotes.includes("SoundCloud"),
  "RELEASE_NOTES_v1.0.0.md must contain release title, required notice files, and honest platform notes",
);

// 6. Official release orchestrator must handle single-repo itsmecuya/CUYAX publication + feed, strict token separation, versionCode 35, duplicate release prevention, and screenshot preservation
const officialReleaseYml = read(".github/workflows/cuyax-official-release.yml");
for (const token of [
  "CUYAX_PUBLICATION_TOKEN",
  "DEVELOPER_HUB_DISPATCH_TOKEN",
  "CUYAX_RELEASE_KEYSTORE_BASE64",
  "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856",
  "scripts/prepare-public-release.mjs",
  "scripts/capture-screenshots.mjs",
  "scripts/verify-source-archive.mjs",
  "itsmecuya/CUYAX",
  "itsmecuya/itsme-cuya-developer-hub",
  "https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json",
  'cp "$RUNNER_TEMP/cuyax-latest.json" "$PUBLIC_CLONE/latest.json"',
  "--exclude='.git/' --exclude='.github/' --exclude='latest.json'",
  "sha256sum -c SHA256SUMS.txt",
  'if [ "$VERSION_CODE" != "35" ]',
  "if version_code != 35",
  'check_repo_permission "itsmecuya/CUYAX" "$PUB_TOKEN"',
  'check_repo_permission "itsmecuya/itsme-cuya-developer-hub" "$HUB_TOKEN"',
  "git/ref/tags/${TAG}",
  "releases?per_page=100",
  'validate_screenshots_dir "$STAGE_DIST/screenshots"',
  "set +x",
]) {
  assert.ok(
    officialReleaseYml.includes(token),
    `cuyax-official-release.yml must include ${token}`,
  );
}

for (const splitRepoLeak of [
  "itsmecuya/cuyax.git",
  'check_repo_permission "itsmecuya/cuyax"',
  "https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json",
  "FEED_CLONE",
]) {
  assert.ok(
    !officialReleaseYml.includes(splitRepoLeak),
    `cuyax-official-release.yml must NOT reference split update feed repository (${splitRepoLeak})`,
  );
}

for (const forbiddenFallback of [
  "PUB_TOKEN:-$HUB_TOKEN",
  "HUB_TOKEN:-$PUB_TOKEN",
  "secrets.CUYAX_PUBLICATION_TOKEN || secrets.DEVELOPER_HUB_DISPATCH_TOKEN",
  "secrets.DEVELOPER_HUB_DISPATCH_TOKEN || secrets.CUYAX_PUBLICATION_TOKEN",
]) {
  assert.ok(
    !officialReleaseYml.includes(forbiddenFallback),
    `cuyax-official-release.yml must NOT reuse or fallback tokens across scopes: ${forbiddenFallback}`,
  );
}

console.log("CUYAX release engineering workflow and documentation checks passed!");
