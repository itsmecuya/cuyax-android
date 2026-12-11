import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";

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
assert.ok(
  distReadme.includes("assets/cuyax-mark.svg") &&
    distReadme.includes("https://github.com/itsmecuya/cuyax-android") &&
    distReadme.includes("https://github.com/itsmecuya/CUYAX") &&
    distReadme.includes("https://github.com/itsmecuya/cuyax") &&
    distReadme.includes("https://itsme-cuya-hub.vercel.app") &&
    distReadme.includes(OFFICIAL_CERT_SHA256),
  "distribution/README.md must include official mark, canonical 4-repo URLs, Developer Hub URL, and cert pin",
);

const rootReadme = read("README.md");
assert.ok(
  !rootReadme.includes("# CUYAX#") &&
    rootReadme.includes("https://github.com/itsmecuya/cuyax-android") &&
    rootReadme.includes("https://github.com/itsmecuya/CUYAX/releases") &&
    rootReadme.includes("https://github.com/itsmecuya/cuyax"),
  "Root README.md must keep clean header and canonical repository links",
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
assert.equal(hubProductJson.screenshotManifest.captured, false);
assert.equal(hubProductJson.screenshots.length, 0);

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

// 6. Validate Developer Hub notify workflow
const notifyWorkflow = read("distribution/developer-hub/notify-developer-hub.yml");
assert.ok(
  notifyWorkflow.includes('PRODUCT_NAME: "CUYAX"') &&
    notifyWorkflow.includes('TARGET_HUB_REPOSITORY: "itsmecuya/itsme-cuya-developer-hub"') &&
    notifyWorkflow.includes('DISPATCH_EVENT_TYPE: "product-release-published"') &&
    !notifyWorkflow.includes('PRODUCT_NAME: "REPLACE_WITH_PRODUCT_NAME"'),
  "notify-developer-hub.yml must be pre-configured for CUYAX without placeholder PRODUCT_NAME",
);

console.log("All CUYAX public distribution & Developer Hub integration tests passed!");
