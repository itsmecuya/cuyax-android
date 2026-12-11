import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (process.env.CUYAX_ISOLATED_TEST !== "1") {
  execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    env: { ...process.env, CUYAX_ISOLATED_TEST: "1" },
    stdio: "inherit",
  });
} else {
  async function main() {
    console.log("Running CUYAX official update system & manifest verification tests...");

    const rootDir = process.cwd();
    const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");

    const memStore = new Map();
    globalThis.localStorage = {
      getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
      setItem: (k, v) => memStore.set(k, String(v)),
      removeItem: (k) => memStore.delete(k),
      clear: () => memStore.clear(),
    };
    globalThis.window = {
      matchMedia: () => ({ matches: false }),
      Capacitor: null,
      addEventListener: () => {},
      dispatchEvent: () => {},
    };
    globalThis.document = {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      documentElement: { setAttribute: () => {} },
    };
    if (!globalThis.navigator) {
      globalThis.navigator = { language: "en-US", userAgent: "node-test" };
    }

    const updateMod = await import("../public/js/modules/update.js");
    const coreMod = await import("../public/js/modules/core.js");

    const OFFICIAL_CERT = "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856";

    // 1. Canonical endpoints & constants
    assert.equal(coreMod.APP_ID, "com.cuyax.app");
    assert.equal(coreMod.APP_VERSION, "1.0.0");
    assert.equal(coreMod.APP_VERSION_CODE, 35);
    assert.equal(coreMod.GITHUB_REPO, "itsmecuya/CUYAX");
    assert.equal(coreMod.UPDATE_MANIFEST_REPO, "itsmecuya/CUYAX");
    assert.equal(
      coreMod.UPDATE_MANIFEST_URL,
      "https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json",
    );
    assert.equal(
      coreMod.UPDATE_CHECK_URL,
      "https://api.github.com/repos/itsmecuya/CUYAX/releases/latest",
    );
    assert.equal(coreMod.OFFICIAL_SIGNING_CERT_SHA256, OFFICIAL_CERT);

    // 2. Manifest files exist and parse cleanly
    const latestJson = JSON.parse(read("latest.json"));
    const templateJson = JSON.parse(read("distribution/latest.json.template"));
    assert.equal(latestJson.appId, "com.cuyax.app");
    assert.equal(latestJson.versionCode, 35);
    assert.equal(latestJson.versionName, "1.0.0");
    assert.equal(latestJson.signingCertSha256, OFFICIAL_CERT);
    assert.equal(latestJson.apkUrl, "");
    assert.equal(latestJson.sha256, "");
    assert.equal(templateJson.signingCertSha256, OFFICIAL_CERT);

    const latestCheck = updateMod.validateUpdateManifest(latestJson);
    assert.equal(latestCheck.valid, true);
    assert.equal(latestCheck.hasVerifiedBinary, false);

    // 3. Strict HTTPS allowlist blocks forbidden slugs & untrusted hosts
    assert.equal(
      updateMod.isTrustedReleaseUrl("https://github.com/itsmecuya/CUYAX/releases/latest"),
      true,
    );
    assert.equal(
      updateMod.isTrustedReleaseUrl("https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json"),
      true,
    );
    assert.equal(
      updateMod.isTrustedReleaseUrl("https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json"),
      false,
    );
    assert.equal(
      updateMod.isTrustedApkAssetUrl(
        "https://github.com/itsmecuya/CUYAX/releases/download/v1.0.1/CUYAX%20v1.0.1.apk",
      ),
      true,
    );
    assert.equal(
      updateMod.isTrustedReleaseUrl("https://github.com/itsme-cuya/CUYAX/releases/latest"),
      false,
    );
    assert.equal(
      updateMod.isTrustedReleaseUrl("https://raw.githubusercontent.com/attacker/evil/main/latest.json"),
      false,
    );
    assert.equal(
      updateMod.isTrustedReleaseUrl("http://github.com/itsmecuya/CUYAX/releases/latest"),
      false,
    );
    assert.equal(
      updateMod.isTrustedApkAssetUrl("https://evil.example.com/CUYAX.apk"),
      false,
    );

    // 4. Manifest validation rejects bad appId, missing sha256 when apkUrl set, wrong cert pin
    assert.equal(
      updateMod.validateUpdateManifest({ ...latestJson, appId: "com.evil.clone" }).valid,
      false,
    );
    assert.equal(
      updateMod.validateUpdateManifest({
        ...latestJson,
        apkUrl: "https://github.com/itsmecuya/CUYAX/releases/download/v1.0.1/CUYAX.apk",
        sha256: "",
      }).valid,
      false,
    );
    assert.equal(
      updateMod.validateUpdateManifest({
        ...latestJson,
        signingCertSha256: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      }).valid,
      false,
    );

    const validUpgrade = updateMod.validateUpdateManifest({
      ...latestJson,
      versionName: "1.0.1",
      versionCode: 36,
      apkUrl: "https://github.com/itsmecuya/CUYAX/releases/download/v1.0.1/CUYAX.apk",
      sha256: "a".repeat(64),
    });
    assert.equal(validUpgrade.valid, true);
    assert.equal(validUpgrade.hasVerifiedBinary, true);
    assert.equal(updateMod.compareUpdateAvailable(validUpgrade.manifest, "1.0.0", 35), true);
    assert.equal(updateMod.compareUpdateAvailable(latestCheck.manifest, "1.0.0", 35), false);

    // 5. 12h cooldown & per-versionCode snooze
    assert.equal(updateMod.shouldRunAutoCheck(1_000_000), true);
    updateMod.recordAutoCheckTimestamp(1_000_000);
    assert.equal(updateMod.shouldRunAutoCheck(1_000_000 + 60 * 60 * 1000), false);
    assert.equal(
      updateMod.shouldRunAutoCheck(1_000_000 + updateMod.UPDATE_COOLDOWN_MS + 1),
      true,
    );

    assert.equal(updateMod.isUpdateSnoozed(36, "1.0.1"), false);
    updateMod.markUpdateSnoozed(36, "1.0.1");
    assert.equal(updateMod.isUpdateSnoozed(36, "1.0.1"), true);

    // 6. Native Android MainActivity.java bridge & safety assertions
    const mainActivity = read("android/app/src/main/java/com/mori/downloader/MainActivity.java");
    assert.ok(
      mainActivity.includes(OFFICIAL_CERT) &&
        mainActivity.includes("canRequestPackageInstalls") &&
        mainActivity.includes("openUnknownSourcesSettings") &&
        mainActivity.includes("installVerifiedApkUpdate") &&
        mainActivity.includes("GET_SIGNING_CERTIFICATES") &&
        mainActivity.includes("isTrustedUpdateApkUrl") &&
        mainActivity.includes('"/itsmecuya/CUYAX/"'),
      "MainActivity.java must enforce strict HTTPS allowlist, SHA-256, downgrade check, and signing cert pinning",
    );
    assert.ok(
      !/play\s*protect/i.test(mainActivity) && !/play\s*protect/i.test(read("public/js/modules/update.js")),
      "Updater must never advise disabling or bypassing Play Protect",
    );

    console.log("CUYAX official update system & manifest verification tests passed!");
  }

  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
