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

// 6. Official release orchestrator must enforce concurrency lock, draft-first asset verification, retry, rollback, single-repo publication + feed, strict token separation, versionCode 35, and screenshot preservation
const officialReleaseYml = read(".github/workflows/cuyax-official-release.yml");
for (const token of [
  "concurrency:",
  "group: cuyax-official-release",
  "cancel-in-progress: false",
  "recover_incomplete_draft:",
  "CUYAX_PUBLICATION_TOKEN",
  "DEVELOPER_HUB_DISPATCH_TOKEN",
  "CUYAX_RELEASE_KEYSTORE_BASE64",
  "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856",
  "scripts/prepare-public-release.mjs",
  "scripts/prepare-public-release.mjs publish-draft-release",
  "scripts/prepare-public-release.mjs dispatch-hub",
  "scripts/capture-screenshots.mjs",
  "scripts/verify-source-archive.mjs",
  "itsmecuya/CUYAX",
  "itsmecuya/itsme-cuya-developer-hub",
  "https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json",
  'cp "$RUNNER_TEMP/cuyax-latest.json" "$PUBLIC_CLONE/latest.json"',
  "--exclude='.git/' --exclude='.github/' --exclude='latest.json'",
  "--assets-manifest",
  "sha256sum -c SHA256SUMS.txt",
  'if [ "$VERSION_CODE" != "35" ]',
  "if version_code != 35",
  'check_repo_permission "itsmecuya/CUYAX" "$PUB_TOKEN"',
  'check_repo_permission "itsmecuya/itsme-cuya-developer-hub" "$HUB_TOKEN"',
  "git/ref/tags/${TAG}",
  "releases?per_page=100",
  "if: steps.release.outputs.release_published == 'true'",
  "if: steps.release.outputs.release_published == 'true' && steps.feed.outputs.feed_verified == 'true'",
  "CUYAX-source-manifest-${SOURCE_COMMIT}.txt",
  'f"CUYAX-source-manifest-{src_commit}.txt"',
  "${AAB_FILE}",
  'validate_screenshots_dir "$STAGE_DIST/screenshots"',
  "set +x",
]) {
  assert.ok(
    officialReleaseYml.includes(token),
    `cuyax-official-release.yml must include ${token}`,
  );
}

// Strict workflow stage ordering: Stage -> Step F Draft/Publish -> Step G Dist/Feed -> Step H Developer Hub -> Step I Final Verification
const idxF = officialReleaseYml.indexOf("- name: F. Draft Release");
const idxG = officialReleaseYml.indexOf("- name: G. Sync public distribution");
const idxH = officialReleaseYml.indexOf("- name: H. Developer Hub");
const idxI = officialReleaseYml.indexOf("- name: I. Final Verification");
assert.ok(
  idxF !== -1 && idxG > idxF && idxH > idxG && idxI > idxH,
  "Workflow must strictly order Draft/Verify/Publish (F) -> Dist/Feed (G) -> Developer Hub Dispatch (H) -> Final Verification (I)",
);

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

// 7. Behavioral tests: draft-first release, failed upload rollback, retry with partial cleanup, valid release protection, feed ordering, & Hub dispatch gating
const crypto = await import("node:crypto");
const os = await import("node:os");
const {
  OFFICIAL_CERT_SHA256,
  preparePublicRelease,
  verifyReleasePreconditions,
  cleanupDraftRelease,
  publishReleaseLifecycle,
  dispatchDeveloperHubNotification,
} = await import("../scripts/prepare-public-release.mjs");

function makeResponse(status, bodyObj = null) {
  const isBuf = Buffer.isBuffer(bodyObj);
  return {
    status,
    ok: status >= 200 && status < 300,
    async json() {
      return isBuf ? JSON.parse(bodyObj.toString("utf8")) : bodyObj;
    },
    async text() {
      if (bodyObj === null || bodyObj === undefined) return "";
      return isBuf ? bodyObj.toString("utf8") : typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj);
    },
    async arrayBuffer() {
      if (isBuf) return bodyObj.buffer.slice(bodyObj.byteOffset, bodyObj.byteOffset + bodyObj.byteLength);
      const b = Buffer.from(typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj ?? ""));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    },
  };
}

function createMockGitHubHarness({
  initialReleases = [],
  initialTags = [],
  uploadFailures = new Map(),
  corruptDownloadName = null,
  hubFailuresBeforeSuccess = 0,
} = {}) {
  let nextReleaseId = 100;
  let nextAssetId = 500;
  const releases = initialReleases.map((r) => ({ ...r, assets: (r.assets || []).map((a) => ({ ...a })) }));
  const tags = new Set(initialTags);
  const events = [];
  const uploadAttempts = new Map();
  let hubAttempts = 0;

  const fetchImpl = async (url, opts = {}) => {
    const method = (opts.method || "GET").toUpperCase();
    const u = new URL(url);

    // Releases endpoints
    if (u.hostname === "api.github.com" && u.pathname.startsWith("/repos/itsmecuya/CUYAX/releases/tags/")) {
      const tag = decodeURIComponent(u.pathname.split("/").pop());
      const found = releases.find((r) => r.tag_name === tag && r.draft === false);
      return found ? makeResponse(200, found) : makeResponse(404, { message: "Not Found" });
    }
    if (u.hostname === "api.github.com" && u.pathname.startsWith("/repos/itsmecuya/CUYAX/git/ref/tags/")) {
      const tag = decodeURIComponent(u.pathname.split("/").pop());
      return tags.has(tag) ? makeResponse(200, { ref: `refs/tags/${tag}` }) : makeResponse(404, { message: "Not Found" });
    }
    if (u.hostname === "api.github.com" && u.pathname === "/repos/itsmecuya/CUYAX/releases" && method === "GET") {
      const page = Number(u.searchParams.get("page") || "1");
      return page === 1 ? makeResponse(200, releases) : makeResponse(200, []);
    }
    if (u.hostname === "api.github.com" && u.pathname === "/repos/itsmecuya/CUYAX/releases" && method === "POST") {
      const payload = JSON.parse(opts.body);
      const id = nextReleaseId++;
      const created = {
        id,
        tag_name: payload.tag_name,
        draft: Boolean(payload.draft),
        prerelease: Boolean(payload.prerelease),
        upload_url: `https://uploads.github.com/repos/itsmecuya/CUYAX/releases/${id}/assets{?name,label}`,
        html_url: `https://github.com/itsmecuya/CUYAX/releases/tag/${payload.tag_name}`,
        assets: [],
      };
      releases.push(created);
      events.push(payload.draft ? "create_draft" : "create_public_direct");
      return makeResponse(201, created);
    }

    const relAssetsMatch = /^\/repos\/itsmecuya\/CUYAX\/releases\/(\d+)\/assets$/.exec(u.pathname);
    if (relAssetsMatch && method === "GET") {
      const rel = releases.find((r) => r.id === Number(relAssetsMatch[1]));
      return rel ? makeResponse(200, rel.assets) : makeResponse(404, { message: "Not Found" });
    }

    const assetByIdMatch = /^\/repos\/itsmecuya\/CUYAX\/releases\/assets\/(\d+)$/.exec(u.pathname);
    if (assetByIdMatch) {
      const assetId = Number(assetByIdMatch[1]);
      for (const rel of releases) {
        const idx = rel.assets.findIndex((a) => a.id === assetId);
        if (idx !== -1) {
          const asset = rel.assets[idx];
          if (method === "DELETE") {
            rel.assets.splice(idx, 1);
            events.push(`delete_asset:${asset.name}`);
            return makeResponse(204);
          }
          if (method === "GET") {
            events.push(`download_asset:${asset.name}`);
            const outBuf =
              corruptDownloadName === asset.name
                ? Buffer.from("X".repeat(asset.data.length))
                : asset.data;
            return makeResponse(200, outBuf);
          }
        }
      }
      return makeResponse(404, { message: "Asset Not Found" });
    }

    const relIdMatch = /^\/repos\/itsmecuya\/CUYAX\/releases\/(\d+)$/.exec(u.pathname);
    if (relIdMatch) {
      const relId = Number(relIdMatch[1]);
      const idx = releases.findIndex((r) => r.id === relId);
      if (idx === -1) return makeResponse(404, { message: "Not Found" });
      const rel = releases[idx];
      if (method === "GET") return makeResponse(200, rel);
      if (method === "DELETE") {
        releases.splice(idx, 1);
        events.push(`delete_release:${relId}`);
        return makeResponse(204);
      }
      if (method === "PATCH") {
        const patch = JSON.parse(opts.body);
        rel.draft = patch.draft;
        rel.prerelease = patch.prerelease;
        if (rel.draft === false) {
          tags.add(rel.tag_name);
          events.push("publish_draft");
        }
        return makeResponse(200, rel);
      }
    }

    const upMatch = /^\/repos\/itsmecuya\/CUYAX\/releases\/(\d+)\/assets$/.exec(u.pathname);
    if (u.hostname === "uploads.github.com" && upMatch && method === "POST") {
      const relId = Number(upMatch[1]);
      const rel = releases.find((r) => r.id === relId);
      if (!rel) return makeResponse(404, { message: "Release missing" });
      const assetName = u.searchParams.get("name");
      const count = (uploadAttempts.get(assetName) || 0) + 1;
      uploadAttempts.set(assetName, count);

      const failSeq = uploadFailures.get(assetName);
      if (failSeq && failSeq.length > 0) {
        const nextFail = failSeq.shift();
        if (nextFail === 422) {
          // Simulate leftover partial/broken asset before returning 422
          rel.assets.push({
            id: nextAssetId++,
            name: assetName,
            state: "starter",
            size: 1,
            url: `https://api.github.com/repos/itsmecuya/CUYAX/releases/assets/${nextAssetId - 1}`,
            data: Buffer.from("x"),
          });
        }
        events.push(`upload_fail:${assetName}:${nextFail}`);
        return makeResponse(nextFail, { message: `Simulated failure ${nextFail}` });
      }

      const buf = Buffer.from(opts.body);
      const assetId = nextAssetId++;
      const assetObj = {
        id: assetId,
        name: assetName,
        state: "uploaded",
        size: buf.length,
        url: `https://api.github.com/repos/itsmecuya/CUYAX/releases/assets/${assetId}`,
        data: buf,
      };
      rel.assets.push(assetObj);
      events.push(`upload_ok:${assetName}`);
      return makeResponse(201, assetObj);
    }

    if (u.hostname === "api.github.com" && u.pathname === "/repos/itsmecuya/itsme-cuya-developer-hub/dispatches" && method === "POST") {
      hubAttempts++;
      if (hubAttempts <= hubFailuresBeforeSuccess) {
        events.push("dispatch_hub_fail");
        return makeResponse(503, { message: "Hub temporary unavailable" });
      }
      events.push("dispatch_hub");
      return makeResponse(204);
    }

    throw new Error(`Unexpected mock fetch call: ${method} ${url}`);
  };

  return { fetchImpl, releases, tags, events };
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cuyax-workflow-hardening-"));
try {
  const commitSha = "b1c2d3e4f5a6b1c2d3e4f5a6b1c2d3e4f5a6b1c2";
  const apkPath = path.join(tmpDir, "app-release.apk");
  const aabPath = path.join(tmpDir, "app-release.aab");
  const zipPath = path.join(tmpDir, `CUYAX-corresponding-source-${commitSha}.zip`);
  const manifestTxtPath = path.join(tmpDir, `CUYAX-source-manifest-${commitSha}.txt`);
  fs.writeFileSync(apkPath, "SIGNED_APK_BYTES_FOR_HARDENING_TEST");
  fs.writeFileSync(aabPath, "SIGNED_AAB_BYTES_FOR_HARDENING_TEST");
  fs.writeFileSync(zipPath, "PK\x05\x06" + "\0".repeat(18));
  fs.writeFileSync(manifestTxtPath, `Exact source commit: ${commitSha}\n`);

  const metaPath = path.join(tmpDir, "release-build-metadata.json");
  fs.writeFileSync(
    metaPath,
    JSON.stringify({
      packageId: "com.cuyax.app",
      namespace: "com.mori.downloader",
      versionName: "1.0.0",
      versionCode: 35,
      signingCertSha256: OFFICIAL_CERT_SHA256,
      apkPath,
      aabPath,
      gitSha: commitSha,
    }),
  );

  const stageDir = path.join(tmpDir, "stage-assets");
  const distDir = path.join(tmpDir, "stage-dist");
  const latestPath = path.join(tmpDir, "latest.json");
  const notesPath = path.join(tmpDir, "notes.md");
  const assetsManifestPath = path.join(tmpDir, "assets-manifest.json");

  const stagedSummary = preparePublicRelease({
    metadataPath: metaPath,
    sourceCommit: commitSha,
    sourceZipPath: zipPath,
    sourceManifestPath: manifestTxtPath,
    distOutputDir: distDir,
    releaseStageDir: stageDir,
    latestJsonPath: latestPath,
    releaseNotesPath: notesPath,
    assetsManifestPath,
    publishedAt: "2026-12-11T00:00:00Z",
  });

  // Verify staged manifest covers all 7 mandatory assets (APK, source ZIP, source manifest, LICENSE, THIRD_PARTY_NOTICES.md, AAB, SHA256SUMS.txt)
  const manifestObj = JSON.parse(fs.readFileSync(assetsManifestPath, "utf8"));
  const expectedNames = manifestObj.expectedAssets.map((a) => a.name);
  for (const mustHave of [
    "CUYAX-v1.0.0.apk",
    "CUYAX-v1.0.0.aab",
    `CUYAX-corresponding-source-${commitSha}.zip`,
    `CUYAX-source-manifest-${commitSha}.txt`,
    "LICENSE",
    "THIRD_PARTY_NOTICES.md",
    "SHA256SUMS.txt",
  ]) {
    assert.ok(expectedNames.includes(mustHave), `Expected staged release manifest to include ${mustHave}`);
  }

  // Test: missing declared AAB fails fast
  const badMetaPath = path.join(tmpDir, "bad-meta.json");
  fs.writeFileSync(badMetaPath, JSON.stringify({ ...JSON.parse(fs.readFileSync(metaPath, "utf8")), aabPath: path.join(tmpDir, "missing.aab") }));
  assert.throws(
    () =>
      preparePublicRelease({
        metadataPath: badMetaPath,
        sourceCommit: commitSha,
        sourceZipPath: zipPath,
        sourceManifestPath: manifestTxtPath,
        distOutputDir: path.join(tmpDir, "bad-dist"),
        releaseStageDir: path.join(tmpDir, "bad-stage"),
        latestJsonPath: path.join(tmpDir, "bad-latest.json"),
        releaseNotesPath: path.join(tmpDir, "bad-notes.md"),
      }),
    /Declared release AAB missing/,
  );

  const noSleep = async () => {};
  const noopCertCheck = (p, expectedCert) => {
    assert.ok(fs.existsSync(p));
    assert.equal(expectedCert, OFFICIAL_CERT_SHA256);
    return expectedCert;
  };

  // Scenario A & D: Draft-first + transient upload retry (503 + 422 partial asset cleanup) + ordered feed -> hub dispatch
  {
    const mock = createMockGitHubHarness({
      uploadFailures: new Map([
        ["CUYAX-v1.0.0.apk", [503, 422]],
        ["SHA256SUMS.txt", [500]],
      ]),
      hubFailuresBeforeSuccess: 1,
    });
    const res = await publishReleaseLifecycle({
      tag: "v1.0.0",
      releaseName: "CUYAX v1.0.0 (Build 35)",
      releaseNotesBody: fs.readFileSync(notesPath, "utf8"),
      assetsDir: stageDir,
      expectedAssets: manifestObj.expectedAssets,
      apkFileName: manifestObj.apkFileName,
      apkUrl: stagedSummary.apkUrl,
      apkSha256: stagedSummary.apkSha256,
      versionCode: 35,
      verifyDir: path.join(tmpDir, "verify-a"),
      pubToken: "pub-token",
      hubToken: "hub-token",
      fetchImpl: mock.fetchImpl,
      sleepImpl: noSleep,
      verifyApkSignatureFn: (p, c) => {
        mock.events.push("verify_apk_sig");
        return noopCertCheck(p, c);
      },
      publishFeedAndDistFn: async () => {
        mock.events.push("publish_feed_and_dist");
        return { feedVerified: true };
      },
    });

    assert.equal(res.releasePublished, true);
    assert.equal(res.feedVerified, true);
    assert.equal(res.hubDispatched, true);
    assert.equal(mock.releases.length, 1);
    assert.equal(mock.releases[0].draft, false);
    assert.ok(mock.tags.has("v1.0.0"));
    assert.ok(mock.events.includes("delete_asset:CUYAX-v1.0.0.apk"), "Retry after 422 must clean partial broken asset");
    const createIdx = mock.events.indexOf("create_draft");
    const sigIdx = mock.events.indexOf("verify_apk_sig");
    const pubIdx = mock.events.indexOf("publish_draft");
    const feedIdx = mock.events.indexOf("publish_feed_and_dist");
    const hubIdx = mock.events.indexOf("dispatch_hub");
    assert.ok(
      createIdx === 0 && sigIdx > createIdx && pubIdx > sigIdx && feedIdx > pubIdx && hubIdx > feedIdx,
      `Invalid release event ordering: ${mock.events.join(" -> ")}`,
    );
  }

  // Scenario B: Non-retryable upload failure cleans up draft automatically and blocks release/feed/hub
  {
    const mock = createMockGitHubHarness({
      uploadFailures: new Map([["THIRD_PARTY_NOTICES.md", [403]]]),
    });
    let feedCalled = false;
    await assert.rejects(
      () =>
        publishReleaseLifecycle({
          tag: "v1.0.0",
          releaseName: "CUYAX v1.0.0 (Build 35)",
          releaseNotesBody: "notes",
          assetsDir: stageDir,
          expectedAssets: manifestObj.expectedAssets,
          apkFileName: manifestObj.apkFileName,
          apkUrl: stagedSummary.apkUrl,
          apkSha256: stagedSummary.apkSha256,
          versionCode: 35,
          verifyDir: path.join(tmpDir, "verify-b"),
          pubToken: "pub-token",
          hubToken: "hub-token",
          fetchImpl: mock.fetchImpl,
          sleepImpl: noSleep,
          verifyApkSignatureFn: noopCertCheck,
          publishFeedAndDistFn: async () => {
            feedCalled = true;
            return { feedVerified: true };
          },
        }),
      /Asset upload failed for THIRD_PARTY_NOTICES\.md \(HTTP 403/,
    );
    assert.equal(mock.releases.length, 0, "Failed upload must delete unpublished draft release cleanly");
    assert.equal(mock.tags.size, 0, "Failed upload must leave zero git tags");
    assert.equal(feedCalled, false, "Failed upload must NEVER publish latest.json or dist");
    assert.ok(!mock.events.includes("dispatch_hub"), "Failed upload must NEVER dispatch Developer Hub");
  }

  // Scenario C: Checksum / signature verification failure cleans up draft and blocks publish
  {
    const mock = createMockGitHubHarness({ corruptDownloadName: "CUYAX-v1.0.0.apk" });
    await assert.rejects(
      () =>
        publishReleaseLifecycle({
          tag: "v1.0.0",
          releaseName: "CUYAX v1.0.0 (Build 35)",
          releaseNotesBody: "notes",
          assetsDir: stageDir,
          expectedAssets: manifestObj.expectedAssets,
          apkFileName: manifestObj.apkFileName,
          apkUrl: stagedSummary.apkUrl,
          apkSha256: stagedSummary.apkSha256,
          versionCode: 35,
          verifyDir: path.join(tmpDir, "verify-c"),
          pubToken: "pub-token",
          hubToken: "hub-token",
          fetchImpl: mock.fetchImpl,
          sleepImpl: noSleep,
          verifyApkSignatureFn: noopCertCheck,
          publishFeedAndDistFn: async () => ({ feedVerified: true }),
        }),
      /Downloaded asset SHA-256 mismatch for CUYAX-v1\.0\.0\.apk/,
    );
    assert.equal(mock.releases.length, 0, "Corrupt draft asset must trigger draft cleanup");
    assert.ok(!mock.events.includes("publish_draft"), "Corrupt draft must NEVER be published");
  }

  // Scenario E: Retry against already valid published release or tag MUST NOT destroy/modify it
  {
    const validHash = crypto.createHash("sha256").update("existing").digest("hex");
    const mock = createMockGitHubHarness({
      initialReleases: [
        {
          id: 777,
          tag_name: "v1.0.0",
          draft: false,
          prerelease: false,
          assets: [{ id: 1, name: "CUYAX-v1.0.0.apk", sha256: validHash, size: 8, state: "uploaded" }],
        },
      ],
      initialTags: ["v1.0.0"],
    });
    await assert.rejects(
      () =>
        verifyReleasePreconditions({
          tag: "v1.0.0",
          token: "pub-token",
          allowDraftRecovery: true,
          fetchImpl: mock.fetchImpl,
        }),
      /already exists/,
    );
    await assert.rejects(
      () =>
        cleanupDraftRelease({
          releaseId: 777,
          tag: "v1.0.0",
          token: "pub-token",
          fetchImpl: mock.fetchImpl,
        }),
      /already published/,
    );
    assert.equal(mock.releases.length, 1, "Valid published release must remain intact");
    assert.equal(mock.releases[0].id, 777);
    assert.ok(mock.tags.has("v1.0.0"), "Valid git tag must remain intact");
  }

  // Scenario F: Stale untagged draft recovery works ONLY with allowDraftRecovery and never affects other releases
  {
    const mock = createMockGitHubHarness({
      initialReleases: [
        { id: 55, tag_name: "v1.0.0", draft: true, prerelease: false, assets: [] },
        { id: 10, tag_name: "v0.9.0", draft: false, prerelease: false, assets: [] },
      ],
      initialTags: ["v0.9.0"],
    });
    await assert.rejects(
      () => verifyReleasePreconditions({ tag: "v1.0.0", token: "pub-token", allowDraftRecovery: false, fetchImpl: mock.fetchImpl }),
      /Draft release/,
    );
    const recovered = await verifyReleasePreconditions({
      tag: "v1.0.0",
      token: "pub-token",
      allowDraftRecovery: true,
      fetchImpl: mock.fetchImpl,
    });
    assert.deepEqual(recovered.cleanedDraftIds, [55]);
    assert.equal(mock.releases.length, 1);
    assert.equal(mock.releases[0].tag_name, "v0.9.0");
  }

  // Scenario G: Developer Hub dispatch MUST reject if release or feed verification is incomplete, leaving published release intact
  {
    await assert.rejects(
      () =>
        dispatchDeveloperHubNotification({
          hubToken: "hub-token",
          tag: "v1.0.0",
          versionCode: 35,
          apkSha256: stagedSummary.apkSha256,
          apkUrl: stagedSummary.apkUrl,
          releaseUrl: "https://github.com/itsmecuya/CUYAX/releases/tag/v1.0.0",
          releasePublished: true,
          feedVerified: false,
        }),
      /latest\.json feed is not published\/verified/,
    );

    const mock = createMockGitHubHarness();
    await assert.rejects(
      () =>
        publishReleaseLifecycle({
          tag: "v1.0.0",
          releaseName: "CUYAX v1.0.0 (Build 35)",
          releaseNotesBody: fs.readFileSync(notesPath, "utf8"),
          assetsDir: stageDir,
          expectedAssets: manifestObj.expectedAssets,
          apkFileName: manifestObj.apkFileName,
          apkUrl: stagedSummary.apkUrl,
          apkSha256: stagedSummary.apkSha256,
          versionCode: 35,
          verifyDir: path.join(tmpDir, "verify-g"),
          pubToken: "pub-token",
          hubToken: "hub-token",
          fetchImpl: mock.fetchImpl,
          sleepImpl: noSleep,
          verifyApkSignatureFn: noopCertCheck,
          publishFeedAndDistFn: async () => ({ feedVerified: false }),
        }),
      /Feed publication\/verification did not complete/,
    );
    assert.equal(mock.releases[0].draft, false, "Already-published valid release must NOT be deleted when feed check fails");
    assert.ok(!mock.events.includes("dispatch_hub"), "Developer Hub must NOT be dispatched if feed verification fails");

    let nonRetryableHubCalls = 0;
    await assert.rejects(
      () =>
        dispatchDeveloperHubNotification({
          hubToken: "hub-token",
          tag: "v1.0.0",
          versionCode: 35,
          apkSha256: stagedSummary.apkSha256,
          apkUrl: stagedSummary.apkUrl,
          releaseUrl: "https://github.com/itsmecuya/CUYAX/releases/tag/v1.0.0",
          releasePublished: true,
          feedVerified: true,
          sleepImpl: noSleep,
          fetchImpl: async () => {
            nonRetryableHubCalls++;
            return makeResponse(403, { message: "Forbidden" });
          },
        }),
      /Developer Hub dispatch failed \(HTTP 403\)/,
    );
    assert.equal(nonRetryableHubCalls, 1, "Non-retryable HTTP 403 on Developer Hub dispatch must abort without retrying");
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log("CUYAX release engineering workflow and documentation checks passed!");
