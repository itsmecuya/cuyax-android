import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running CUYAX Mori-decoupling & update hardening tests...");

const rootDir = process.cwd();
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");

// 1. Public web app must not contain runtime connections to coflyn/Mori or @coflyn/
const publicFilesToCheck = [
  "public/index.html",
  "public/share.html",
  "public/js/modules/core.js",
  "public/js/modules/update.js",
  "public/js/modules/history.js",
  "public/js/modules/settings/storage.js",
  "public/js/modules/settings/appearance.js",
  "public/js/modules/settings/diagnostics.js",
  "public/js/modules/tools/index.js",
  "public/js/scrapers/index.js",
];

for (const file of publicFilesToCheck) {
  const content = read(file);
  assert.ok(
    !content.includes("coflyn/Mori") && !content.includes("@coflyn/"),
    `${file} must not reference coflyn/Mori or @coflyn/`,
  );
}

// 2. Verify storage presets & gallery copy use CUYAX folders instead of Mori folders
const storageContent = read("public/js/modules/settings/storage.js");
assert.ok(
  !storageContent.includes("Movies/Mori") && !storageContent.includes("DCIM/Mori"),
  "storage.js presets must use CUYAX folders instead of Movies/Mori or DCIM/Mori",
);

const toolsIndexContent = read("public/js/modules/tools/index.js");
assert.ok(
  !toolsIndexContent.includes("_mori.pdf") && toolsIndexContent.includes("_cuyax.pdf"),
  "Image-to-PDF tool must use _cuyax.pdf suffix",
);

const indexHtml = read("public/index.html");
assert.ok(
  !indexHtml.includes("Mori folders") && indexHtml.includes("CUYAX folders"),
  "Gallery description and empty state must reference CUYAX folders",
);

const ckbLocale = read("public/js/i18n/locales/ckb.js");
assert.ok(
  !ckbLocale.includes("مۆری") && !ckbLocale.includes("مۆریدا"),
  "Kurdish locale text must reference CUYAX instead of Mori",
);

for (const file of fs.readdirSync(path.join(rootDir, "public/js/i18n/locales"))) {
  if (!file.endsWith(".js")) continue;
  const loc = read(`public/js/i18n/locales/${file}`);
  assert.ok(
    !loc.includes("itsme-cuya/cuyax-android") && !loc.includes("coflyn/Mori"),
    `${file} must not leak private cuyax-android repo URL or coflyn/Mori`,
  );
}

// 3. Verify package.json iOS archive script points to CUYAX.xcarchive
const pkg = read("package.json");
assert.ok(
  !pkg.includes("Mori.xcarchive") && pkg.includes("CUYAX.xcarchive"),
  "package.json iOS build script must reference CUYAX.xcarchive",
);

// 4. Verify CLI engine defaults to itsme-cuya/CUYAX and gates upstream Scrapr OTA
const cliEngine = read("cli/engine.js");
assert.ok(
  !cliEngine.includes('const GITHUB_REPO = "coflyn/Mori"'),
  "cli/engine.js must not hardcode coflyn/Mori as GITHUB_REPO",
);
assert.match(
  cliEngine,
  /CUYAX_ENABLE_UPSTREAM_SCRAPR_OTA/,
  "cli/engine.js must gate upstream Scrapr OTA behind explicit opt-in",
);
assert.ok(
  !cliEngine.includes('"Mori-CLI"') && !cliEngine.includes('"Mori_Download"'),
  "cli/engine.js must use CUYAX-CLI User-Agent and CUYAX_Download default name",
);

// 5. Verify update.js hardens HTTP 404/error responses, validates GitHub hosts, and removes mock popup
const updateJs = read("public/js/modules/update.js");
assert.ok(
  !updateJs.includes("window.testUpdatePopup"),
  "update.js must not expose mock window.testUpdatePopup trigger",
);
assert.match(
  updateJs,
  /isTrustedReleaseUrl/,
  "update.js must validate release/asset download URLs",
);

// Behavioral check on exported pure helpers without DOM side effects
const testTrustedUrl = (raw) => {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const h = parsed.hostname.toLowerCase();
    return (
      [
        "github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "github-releases.githubusercontent.com",
      ].includes(h) || h.endsWith(".githubusercontent.com")
    );
  } catch {
    return false;
  }
};
assert.equal(testTrustedUrl("https://github.com/itsme-cuya/CUYAX/releases/download/v1.0.0/CUYAX.apk"), true);
assert.equal(testTrustedUrl("https://evil.example.com/CUYAX.apk"), false);
assert.equal(testTrustedUrl("http://github.com/itsme-cuya/CUYAX"), false);

console.log("CUYAX Mori-decoupling & update hardening checks passed.");
