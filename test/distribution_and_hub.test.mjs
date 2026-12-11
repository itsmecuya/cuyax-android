import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { transformSync } from "esbuild";
import { preparePublicRelease } from "../scripts/prepare-public-release.mjs";

console.log("Running CUYAX public distribution & Developer Hub integration tests...");

const rootDir = process.cwd();
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(rootDir, rel));

const OFFICIAL_CERT_SHA256 = "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856";
const FORBIDDEN_SLUGS = ["itsme-cuya/cuyax", "itsme-cuya/CUYAX"];

// 1. Validate distribution/README.md structure, header fix, and canonical URLs
const distReadme = read("distribution/README.md");
assert.ok(
  !distReadme.includes("# CUYAX#") && !distReadme.includes("Public Distribution Packet"),
  "distribution/README.md must not contain the merged header '# CUYAX# CUYAX Public Distribution Packet'",
);
const SPLIT_FEED_GITHUB_RE = /https:\/\/github\.com\/itsmecuya\/cuyax(?![a-zA-Z0-9_-])/;

assert.ok(
  distReadme.includes("assets/cuyax-mark.svg") &&
    distReadme.includes("https://github.com/itsmecuya/cuyax-android") &&
    distReadme.includes("https://github.com/itsmecuya/CUYAX") &&
    distReadme.includes("https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json") &&
    distReadme.includes("https://itsme-cuya-hub.vercel.app") &&
    distReadme.includes(OFFICIAL_CERT_SHA256) &&
    !distReadme.includes("Ekosistem 4 Repositori") &&
    !SPLIT_FEED_GITHUB_RE.test(distReadme) &&
    !distReadme.includes("https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json"),
  "distribution/README.md must include official mark, single-repo itsmecuya/CUYAX distribution + feed URL, Developer Hub URL, and cert pin",
);

const rootReadme = read("README.md");
assert.ok(
  !rootReadme.includes("# CUYAX#") &&
    rootReadme.includes("https://github.com/itsmecuya/cuyax-android") &&
    rootReadme.includes("https://github.com/itsmecuya/CUYAX/releases") &&
    rootReadme.includes("https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json") &&
    !SPLIT_FEED_GITHUB_RE.test(rootReadme),
  "Root README.md must keep clean header and single-repo itsmecuya/CUYAX release + feed links",
);

// 2. Validate every relative Markdown/HTML link & image inside distribution/ resolves to a real file
const markdownFiles = [
  "distribution/README.md",
  "distribution/PRIVACY.md",
  "distribution/TERMS.md",
  "distribution/CHANGELOG.md",
  "distribution/RELEASE_TEMPLATE.md",
  "distribution/THIRD_PARTY_NOTICES.md",
  "distribution/screenshots/README.md",
  "distribution/docs/PRODUCT_SUMMARY.md",
  "distribution/docs/RELEASE_CHECKLIST.md",
  "distribution/docs/INSTALLATION.md",
  "distribution/docs/USER_GUIDE.md",
  "distribution/docs/FEATURES.md",
  "distribution/docs/COMPATIBILITY.md",
  "distribution/docs/UPDATE_GUIDE.md",
  "distribution/docs/TROUBLESHOOTING.md",
  "distribution/docs/FAQ.md",
  "distribution/docs/ACKNOWLEDGEMENTS.md",
  "distribution/developer-hub/README.md",
  "distribution/developer-hub/INTEGRATION_NOTES.md",
];

for (const relFile of markdownFiles) {
  assert.ok(exists(relFile), `Expected distribution file to exist: ${relFile}`);
  const content = read(relFile);

  for (const forbidden of FORBIDDEN_SLUGS) {
    assert.ok(!content.includes(forbidden), `${relFile} must not reference forbidden slug ${forbidden}`);
  }
  for (const splitUrl of [
    "https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json",
    "itsmecuya/cuyax/main/latest.json",
  ]) {
    assert.ok(
      !content.includes(splitUrl),
      `${relFile} must use canonical itsmecuya/CUYAX single-repo URL instead of split ${splitUrl}`,
    );
  }
  assert.ok(
    !SPLIT_FEED_GITHUB_RE.test(content),
    `${relFile} must not reference standalone split repo https://github.com/itsmecuya/cuyax`,
  );

  const baseDir = path.dirname(path.join(rootDir, relFile));
  const linkTargets = [];
  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    linkTargets.push(match[1]);
  }
  for (const match of content.matchAll(/<(?:img|a)\b[^>]*\b(?:src|href)="([^"]+)"/g)) {
    linkTargets.push(match[1]);
  }

  for (const rawTarget of linkTargets) {
    const target = rawTarget.split("#")[0].trim();
    if (!target || /^(https?:|mailto:|whatsapp:|data:)/i.test(target)) continue;
    const resolved = path.resolve(baseDir, target);
    assert.ok(
      fs.existsSync(resolved),
      `Broken relative link '${rawTarget}' in ${relFile} (resolved to ${path.relative(rootDir, resolved)})`,
    );
  }
}

// 3. Validate visual assets and license copies match workspace sources
const requiredAssets = [
  "distribution/assets/cuyax-mark.svg",
  "distribution/assets/cuyax-icon.svg",
  "distribution/assets/cuyax-mono.svg",
  "distribution/assets/cuyax-logo.svg",
  "distribution/assets/icon.png",
  "distribution/LICENSE",
];
for (const asset of requiredAssets) {
  assert.ok(exists(asset) && fs.statSync(path.join(rootDir, asset)).size > 0, `Missing or empty asset: ${asset}`);
}
assert.equal(read("distribution/assets/cuyax-mark.svg"), read("public/assets/cuyax-mark.svg"));
assert.equal(read("distribution/LICENSE"), read("LICENSE"));

// 4. Validate version, identity, and pre-release honesty across package.json, latest.json, and Developer Hub package
const pkg = JSON.parse(read("package.json"));
const latest = JSON.parse(read("latest.json"));
const latestTemplate = JSON.parse(read("distribution/latest.json.template"));
const hubProductJson = JSON.parse(read("distribution/developer-hub/cuyax.product.json"));

assert.equal(pkg.version, "1.0.0");
assert.equal(latest.versionName, "1.0.0");
assert.equal(latest.versionCode, 35);
assert.equal(latestTemplate.versionName, "1.0.0");
assert.equal(latestTemplate.versionCode, 35);

assert.equal(hubProductJson.id, "cuyax");
assert.equal(hubProductJson.appId, "com.cuyax.app");
assert.equal(hubProductJson.packageName, "com.cuyax.app");
assert.equal(hubProductJson.version, "1.0.0");
assert.equal(hubProductJson.versionCode, 35);
assert.equal(hubProductJson.signingCertSha256, OFFICIAL_CERT_SHA256);
assert.equal(hubProductJson.platformsCount, 18);
assert.equal(hubProductJson.platforms.length, 18);
assert.equal(hubProductJson.status, "in_development");
assert.equal(hubProductJson.releaseStatus, "pre_release");
assert.equal(hubProductJson.releaseCandidate.downloadUrl, null);
assert.equal(hubProductJson.releaseCandidate.sha256Checksum, null);
assert.equal(hubProductJson.screenshotManifest.captured, true);
assert.equal(hubProductJson.screenshots.length, 5);

const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
for (const shotRel of hubProductJson.screenshotManifest.targets) {
  assert.ok(exists(shotRel), `Expected captured screenshot on disk: ${shotRel}`);
  const buf = fs.readFileSync(path.join(rootDir, shotRel));
  assert.ok(buf.length > 4096, `Screenshot ${shotRel} must be larger than 4KB`);
  assert.ok(buf.subarray(0, 8).equals(pngMagic), `Screenshot ${shotRel} must have valid PNG magic bytes`);
}

// 5. Validate Developer Hub TypeScript snippet compiles cleanly and defines all 8 documentation sections
const snippetTs = read("distribution/developer-hub/cuyax.product.snippet.ts");
const compiled = transformSync(snippetTs, { loader: "ts", format: "esm" });
assert.ok(compiled.code.includes("CUYAX_PRODUCT_PRE_RELEASE"), "Snippet must compile cleanly and export CUYAX_PRODUCT_PRE_RELEASE");
assert.ok(compiled.code.includes("buildReleasedCuyaxProduct"), "Snippet must export buildReleasedCuyaxProduct helper");
assert.ok(compiled.code.includes("CUYAX_CHANGELOG_BASELINE"), "Snippet must export CUYAX_CHANGELOG_BASELINE");
assert.ok(compiled.code.includes("CUYAX_DOCUMENTATION"), "Snippet must export CUYAX_DOCUMENTATION");

for (const sectionKey of [
  "getting-started",
  "installation",
  "setup-guide",
  "user-guide",
  "features",
  "faq",
  "troubleshooting",
  "release-notes",
]) {
  assert.ok(
    snippetTs.includes(`key: '${sectionKey}'`),
    `CUYAX_DOCUMENTATION must include section '${sectionKey}'`,
  );
}

// 6. Validate Developer Hub JSON, snippet & notify workflow use single-repo itsmecuya/CUYAX feed URL
const snippetAndJsonRaw = `${JSON.stringify(hubProductJson)}\n${snippetTs}`;
for (const splitRef of [
  "https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json",
  "itsmecuya/cuyax/main/latest.json",
]) {
  assert.ok(
    !snippetAndJsonRaw.includes(splitRef),
    `Developer Hub metadata must NOT reference split update feed URL (${splitRef})`,
  );
}
assert.ok(
  !SPLIT_FEED_GITHUB_RE.test(snippetAndJsonRaw),
  "Developer Hub metadata must NOT reference standalone split repo https://github.com/itsmecuya/cuyax",
);
assert.equal(hubProductJson.links.updateFeed, "https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json");
assert.ok(snippetTs.includes("https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json"));

const notifyWorkflow = read("distribution/developer-hub/notify-developer-hub.yml");
assert.ok(
  notifyWorkflow.includes('PRODUCT_NAME: "CUYAX"') &&
    notifyWorkflow.includes('TARGET_HUB_REPOSITORY: "itsmecuya/itsme-cuya-developer-hub"') &&
    notifyWorkflow.includes('DISPATCH_EVENT_TYPE: "product-release-published"') &&
    !notifyWorkflow.includes('PRODUCT_NAME: "REPLACE_WITH_PRODUCT_NAME"'),
  "notify-developer-hub.yml must be pre-configured for CUYAX without placeholder PRODUCT_NAME",
);

// 7. Validate dynamic release badges and marker blocks in distribution/README.md
assert.ok(
  distReadme.includes("https://img.shields.io/github/v/release/itsmecuya/CUYAX") &&
    distReadme.includes("https://img.shields.io/github/release-date/itsmecuya/CUYAX") &&
    distReadme.includes("https://img.shields.io/github/downloads/itsmecuya/CUYAX/total") &&
    distReadme.includes("https://github.com/itsmecuya/CUYAX/releases/latest") &&
    distReadme.includes("<!-- CUYAX:RELEASE_STATUS_START -->") &&
    distReadme.includes("<!-- CUYAX:SCREENSHOTS_START -->"),
  "distribution/README.md must include dynamic GitHub release badges, latest release CTA, and automation markers",
);

// 8. End-to-end simulation of preparePublicRelease in isolated temp directory

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cuyax-release-prep-"));
try {
  const fakeSha = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";
  const fakeApk = path.join(tmpRoot, "CUYAX v1.0.0.apk");
  const fakeAab = path.join(tmpRoot, "app-release.aab");
  const fakeZip = path.join(tmpRoot, `CUYAX-corresponding-source-${fakeSha}.zip`);
  const fakeManifest = path.join(tmpRoot, `CUYAX-source-manifest-${fakeSha}.txt`);
  fs.writeFileSync(fakeApk, "FAKE_SIGNED_APK_PAYLOAD_FOR_TEST");
  fs.writeFileSync(fakeAab, "FAKE_SIGNED_AAB_PAYLOAD_FOR_TEST");
  fs.writeFileSync(fakeZip, "PK\x05\x06" + "\0".repeat(18));
  fs.writeFileSync(fakeManifest, `Exact source commit: ${fakeSha}\n`);

  const metaPath = path.join(tmpRoot, "release-build-metadata.json");
  fs.writeFileSync(
    metaPath,
    JSON.stringify({
      packageId: "com.cuyax.app",
      namespace: "com.mori.downloader",
      versionName: "1.0.0",
      versionCode: 35,
      signingCertSha256: OFFICIAL_CERT_SHA256,
      apkPath: fakeApk,
      aabPath: fakeAab,
      gitSha: fakeSha,
    }),
  );

  // Copy distribution with a synthetic valid PNG screenshot to test embedding
  const tmpDistSrc = path.join(tmpRoot, "dist-src");
  fs.cpSync(path.join(rootDir, "distribution"), tmpDistSrc, { recursive: true });
  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  fs.writeFileSync(
    path.join(tmpDistSrc, "screenshots", "02-home-capture-deck.png"),
    Buffer.concat([pngHeader, Buffer.alloc(5000, 1)]),
  );

  const outDistDir = path.join(tmpRoot, "dist-public");
  const outStageDir = path.join(tmpRoot, "release-stage");
  const outLatest = path.join(tmpRoot, "latest.json");
  const outNotes = path.join(tmpRoot, "release-notes.md");

  const summary = preparePublicRelease({
    metadataPath: metaPath,
    sourceCommit: fakeSha,
    sourceZipPath: fakeZip,
    sourceManifestPath: fakeManifest,
    distSourceDir: tmpDistSrc,
    distOutputDir: outDistDir,
    releaseStageDir: outStageDir,
    latestJsonPath: outLatest,
    releaseNotesPath: outNotes,
    publishedAt: "2026-12-11T00:00:00Z",
  });

  const expectedApkHash = crypto.createHash("sha256").update(fs.readFileSync(fakeApk)).digest("hex");
  assert.equal(summary.apkSha256, expectedApkHash);
  assert.equal(summary.availableScreenshotsCount, 5);

  const genLatest = JSON.parse(fs.readFileSync(outLatest, "utf8"));
  assert.equal(genLatest.sha256, expectedApkHash);
  assert.equal(genLatest.apkUrl, "https://github.com/itsmecuya/CUYAX/releases/download/v1.0.0/CUYAX-v1.0.0.apk");
  assert.equal(genLatest.signingCertSha256, OFFICIAL_CERT_SHA256);

  const genSums = fs.readFileSync(path.join(outStageDir, "SHA256SUMS.txt"), "utf8");
  assert.ok(genSums.includes(`${expectedApkHash}  CUYAX-v1.0.0.apk`));
  assert.ok(genSums.includes(`CUYAX-corresponding-source-${fakeSha}.zip`));

  const genNotes = fs.readFileSync(outNotes, "utf8");
  assert.ok(!genNotes.includes("<VERIFIED_40_CHAR_COMMIT_SHA>") && genNotes.includes(fakeSha) && genNotes.includes(expectedApkHash));

  const genReadme = fs.readFileSync(path.join(outDistDir, "README.md"), "utf8");
  assert.ok(genReadme.includes("Rilis Publik Aktif — CUYAX v1.0.0 (Build 35)") && genReadme.includes("screenshots/02-home-capture-deck.png"));
  assert.ok(!genReadme.includes("| |"), "Screenshot gallery Markdown table must not contain double pipes '| |'");

  const genHubJson = JSON.parse(fs.readFileSync(path.join(outDistDir, "developer-hub/cuyax.product.json"), "utf8"));
  assert.equal(genHubJson.status, "released");
  assert.equal(genHubJson.lifecycleStage, "stable");
  assert.equal(genHubJson.sha256Checksum, expectedApkHash);
  assert.equal(genHubJson.screenshots.length, 5);

  const genHubSnippet = fs.readFileSync(path.join(outDistDir, "developer-hub/cuyax.product.snippet.ts"), "utf8");
  const compiledLive = transformSync(genHubSnippet, { loader: "ts", format: "esm" });
  assert.ok(compiledLive.code.includes("CUYAX-v1.0.0.apk"));
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

console.log("All CUYAX public distribution & Developer Hub integration tests passed!");
