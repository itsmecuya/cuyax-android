import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { strToU8, zipSync } from "fflate";
import {
  EXACT_ALLOWLIST,
  inspectArchiveEntryPath,
  verifySourceArchive,
} from "../scripts/verify-source-archive.mjs";

console.log("Running CUYAX source archive security & exclusion tests...");

const rootDir = process.cwd();
const COMMIT_SHA = "01a5b8933275fb3903b05abce009f12f51e4fd16";
const PREFIX = `CUYAX-source-${COMMIT_SHA}/`;

const buildDynamicPemPrivateKey = () =>
  ["-----BEGIN ", "PRIVATE ", "KEY-----", "\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcw\n", "-----END ", "PRIVATE ", "KEY-----\n"].join("");

const buildDynamicGitHubToken = () =>
  ["gh", "p", "_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6"].join("");

const buildDynamicFineGrainedToken = () =>
  ["github", "_pat_", "11ABCDEFG_0123456789abcdefABCDEF"].join("");

const buildDynamicReleaseSecretLine = () =>
  ["CUYAX_RELEASE_STORE_PASSWORD", "=", "SuperSecretReleasePass123"].join("");

const validPubKey = fs.readFileSync(path.join(rootDir, "cli/bundle-signing-key.pub.pem"), "utf8");
const validEnvExample = fs.readFileSync(path.join(rootDir, ".env.example"), "utf8");

function makeManifest(sha = COMMIT_SHA, extraLine = "") {
  return [
    "Product: CUYAX",
    `Exact source commit: ${sha}`,
    "Created at (UTC): 2026-12-06T00:00:00Z",
    "Application ID: com.cuyax.app",
    "Version: 1.0.0 (versionCode 35)",
    extraLine,
  ]
    .filter(Boolean)
    .join("\n");
}

function writeTempArchive(tmpDir, name, filesMap, manifestContent = makeManifest()) {
  const entries = {};
  for (const [entryKey, content] of Object.entries(filesMap)) {
    entries[entryKey] = typeof content === "string" ? strToU8(content) : content;
  }
  const zipPath = path.join(tmpDir, `${name}.zip`);
  const manifestPath = path.join(tmpDir, `${name}.manifest.txt`);
  fs.writeFileSync(zipPath, zipSync(entries, { level: 1 }));
  fs.writeFileSync(manifestPath, manifestContent, "utf8");
  return { zipPath, manifestPath };
}

function collectCleanRepoSnapshot() {
  const relFiles = [
    "package.json",
    "package-lock.json",
    "cli/package.json",
    "cli/bundle-signing-key.pub.pem",
    ".env.example",
    "LICENSE",
    "LICENSE_AUDIT.md",
    "THIRD_PARTY_NOTICES.md",
    "SECURITY.md",
    "sbom.cdx.json",
    "android/app/build.gradle",
    "public/js/scrapers/bundle.js",
    "public/js/scrapers/bundle.js.sig",
    "scripts/verify-source-archive.mjs",
    "scripts/compile-scrapers.mjs",
    "scripts/apply-native-biometric-hardening.mjs",
    ".github/workflows/cuyax-source-archive.yml",
    "test/queue_and_diagnostics.test.mjs",
    "test/release_workflows.test.mjs",
    "test/source_archive_security.test.mjs",
  ];
  const map = {};
  for (const rel of relFiles) {
    const fullPath = path.join(rootDir, rel);
    if (rel === "package-lock.json" && !fs.existsSync(fullPath)) {
      continue;
    }
    map[`${PREFIX}${rel}`] = fs.readFileSync(fullPath);
  }
  return map;
}

const tmpDir = fs.mkdtempSync(path.join(fs.realpathSync("/tmp"), "cuyax-src-sec-test-"));

try {
  // 1. Clean repository files (including root allowlist + verifier + tests) must PASS via API and CLI
  const baseFiles = collectCleanRepoSnapshot();
  const cleanPkg = writeTempArchive(tmpDir, "clean-repo", baseFiles);
  const res = verifySourceArchive({
    archivePath: cleanPkg.zipPath,
    manifestPath: cleanPkg.manifestPath,
    commitSha40: COMMIT_SHA,
  });
  assert.equal(res.ok, true);
  assert.deepEqual(res.allowlistedPresent.sort(), Array.from(EXACT_ALLOWLIST).sort());

  const cliOut = execFileSync(
    "node",
    [
      path.join(rootDir, "scripts/verify-source-archive.mjs"),
      cleanPkg.zipPath,
      cleanPkg.manifestPath,
      COMMIT_SHA,
    ],
    { encoding: "utf8" },
  );
  assert.match(cliOut, /Verified source archive/);

  // 2. Every synthetic sensitive / forbidden file must FAIL when added to an otherwise clean archive
  const forbiddenSyntheticFiles = [
    ["keys/private.key", "dummy"],
    ["keys/SIGNING.KEY", "dummy"],
    ["bundle-ed25519.pem", "dummy"],
    ["keys/cert.PEM", "dummy"],
    ["ios/AuthKey_1234.p8", "dummy"],
    ["android/release.p12", "dummy"],
    ["android/release.pfx", "dummy"],
    ["android/app/cuyax-release.jks", "dummy"],
    ["android/app/upload.keystore", "dummy"],
    ["android/app/UPPER.KEYSTORE", "dummy"],
    ["certs/dev.cer", "dummy"],
    ["certs/dev.crt", "dummy"],
    ["certs/dev.der", "dummy"],
    ["certs/req.csr", "dummy"],
    ["ios/profile.mobileprovision", "dummy"],
    ["secrets/vault.kdbx", "dummy"],
    ["secrets/vpn.ovpn", "dummy"],
    ["secrets/key.ppk", "dummy"],
    ["secrets/backup.gpg", "dummy"],
    ["secrets/sig.asc", "dummy"],
    [".env", "PORT=3000"],
    [".env.local", "SECRET=1"],
    [".env.production", "TOKEN=abc"],
    [".ENV.SECRET", "TOKEN=abc"],
    ["cli/.env", "TOKEN=abc"],
    ["cli/.env.example", "spoofed nested env example"],
    ["nested/cli/bundle-signing-key.pub.pem", validPubKey],
    ["CLI/bundle-signing-key.pub.pem", validPubKey],
    ["cli/bundle-signing-key.pub.pem.bak", validPubKey],
    [".npmrc", "//registry.npmjs.org/:_authToken=secret"],
    [".netrc", "machine github.com login foo password bar"],
    [".git-credentials", "https://user:pass@github.com"],
    ["android/local.properties", "sdk.dir=/tmp"],
    ["android/key.properties", "storePassword=test"],
    ["android/signing.properties", "keyAlias=cuyax"],
    ["android/release.properties", "storeFile=release.jks"],
    ["android/app/google-services.json", "{}"],
    ["ios/App/App/GoogleService-Info.plist", "<plist/>"],
    [".ssh/id_ed25519", "key"],
    [".ssh/id_rsa", "key"],
    ["keys/id_ecdsa", "key"],
    ["secrets.json", "{}"],
    ["credentials.json", "{}"],
    ["service-account-prod.json", "{}"],
    ["my-private-key.txt", "key"],
    ["my-signing-key.txt", "key"],
    ["release-keystore-notes.txt", "notes"],
    ["app.secret.json", "{}"],
    ["app-release.apk", "binary"],
    ["app-release.aab", "binary"],
    ["CUYAX.ipa", "binary"],
    ["bundle.apks", "binary"],
    ["node_modules/pkg/index.js", "module.exports = 1;"],
    ["cli/node_modules/picocolors/index.js", "module.exports = 1;"],
    ["android/app/build/outputs/apk/release/app.txt", "build"],
    ["android/.gradle/lock", "lock"],
    ["android/captures/log.txt", "cap"],
    ["android/app/src/main/assets/public/index.html", "generated"],
    ["android/app/src/main/cpp/secret.c", "c"],
    ["ios/App/Pods/pod.h", "h"],
    ["ios/App/build/out.txt", "out"],
    [".git/config", "[core]"],
    ["dist/bundle.js", "dist"],
    ["dist-source/old.zip", "zip"],
    ["public/handoff/pkg.zip", "zip"],
  ];

  for (const [relPath, content] of forbiddenSyntheticFiles) {
    const check = inspectArchiveEntryPath(`${PREFIX}${relPath}`, COMMIT_SHA);
    assert.equal(check.ok, false, `inspectArchiveEntryPath must reject: ${relPath}`);

    const tampered = { ...baseFiles, [`${PREFIX}${relPath}`]: content };
    const pkg = writeTempArchive(
      tmpDir,
      `bad-${relPath.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
      tampered,
    );
    assert.throws(
      () =>
        verifySourceArchive({
          archivePath: pkg.zipPath,
          manifestPath: pkg.manifestPath,
          commitSha40: COMMIT_SHA,
        }),
      /Source archive security validation failed/,
      `verifySourceArchive must reject synthetic forbidden file: ${relPath}`,
    );
  }

  // 3. Content tampering checks: spoofed allowlisted public key, leaked PEM/token in text file, leaked token in manifest
  {
    const spoofedPub = {
      ...baseFiles,
      [`${PREFIX}cli/bundle-signing-key.pub.pem`]: buildDynamicPemPrivateKey(),
    };
    const pkg = writeTempArchive(tmpDir, "spoofed-pubkey", spoofedPub);
    assert.throws(
      () => verifySourceArchive({ archivePath: pkg.zipPath, manifestPath: pkg.manifestPath, commitSha40: COMMIT_SHA }),
      /private key material|PUBLIC KEY block/i,
      "Must reject private key disguised as cli/bundle-signing-key.pub.pem",
    );
  }

  {
    const envWithToken = {
      ...baseFiles,
      [`${PREFIX}.env.example`]: `${validEnvExample}\nGITHUB_TOKEN=${buildDynamicGitHubToken()}\n`,
    };
    const pkg = writeTempArchive(tmpDir, "env-example-token", envWithToken);
    assert.throws(
      () => verifySourceArchive({ archivePath: pkg.zipPath, manifestPath: pkg.manifestPath, commitSha40: COMMIT_SHA }),
      /secret token/i,
      "Must reject secret token placed inside .env.example",
    );
  }

  for (const [label, leakedContent] of [
    ["pem-private-in-doc", buildDynamicPemPrivateKey()],
    ["ghp-token-in-doc", `token=${buildDynamicGitHubToken()}`],
    ["github-pat-in-doc", `token=${buildDynamicFineGrainedToken()}`],
    ["release-password-in-doc", buildDynamicReleaseSecretLine()],
  ]) {
    const leakedFiles = {
      ...baseFiles,
      [`${PREFIX}docs/${label}.txt`]: leakedContent,
    };
    const pkg = writeTempArchive(tmpDir, label, leakedFiles);
    assert.throws(
      () => verifySourceArchive({ archivePath: pkg.zipPath, manifestPath: pkg.manifestPath, commitSha40: COMMIT_SHA }),
      /Source archive security validation failed/,
      `Must reject leaked content (${label}) inside normal text file`,
    );
  }

  {
    const badManifest = makeManifest(COMMIT_SHA, `Leaked: ${buildDynamicGitHubToken()}`);
    const pkg = writeTempArchive(tmpDir, "bad-manifest", baseFiles, badManifest);
    assert.throws(
      () => verifySourceArchive({ archivePath: pkg.zipPath, manifestPath: pkg.manifestPath, commitSha40: COMMIT_SHA }),
      /secret token/i,
      "Must reject secret token leaked into manifest",
    );
  }

  // 4. Prefix & path traversal enforcement
  {
    const outsidePrefix = {
      ...baseFiles,
      "wrong-prefix/evil.txt": "nope",
    };
    const pkg = writeTempArchive(tmpDir, "wrong-prefix", outsidePrefix);
    assert.throws(
      () => verifySourceArchive({ archivePath: pkg.zipPath, manifestPath: pkg.manifestPath, commitSha40: COMMIT_SHA }),
      /outside expected commit prefix/,
    );
  }

  {
    const traversal = inspectArchiveEntryPath(`${PREFIX}../escape.txt`, COMMIT_SHA);
    assert.equal(traversal.ok, false);
    assert.match(traversal.reason, /Unsafe path traversal/);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log("CUYAX source archive security & exclusion tests passed!");
