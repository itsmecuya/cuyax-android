import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running CUYAX Settings redesign, About Developer, official links & QRIS tests...");

const rootDir = process.cwd();
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");

const indexHtml = read("public/index.html");
const languageJs = read("public/js/modules/settings/language.js");
const appJs = read("public/js/app.js");
const settingsCss = read("public/css/settings.css");

// 1. Ensure no duplicate HTML element IDs exist in index.html
const allIds = [...indexHtml.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const idCounts = new Map();
for (const id of allIds) {
  idCounts.set(id, (idCounts.get(id) || 0) + 1);
}
const duplicateIds = [...idCounts.entries()].filter(([, count]) => count > 1);
assert.deepEqual(
  duplicateIds,
  [],
  `public/index.html must not contain duplicate IDs: ${JSON.stringify(duplicateIds)}`,
);

// 2. Five Settings groups & brand header exist; dead mori_auto_backup is removed
for (const groupKey of [
  "group-application",
  "group-downloads",
  "group-privacy",
  "group-support",
  "group-about",
]) {
  assert.ok(
    indexHtml.includes(`data-i18n="${groupKey}"`),
    `Settings main menu must include group "${groupKey}"`,
  );
}
assert.ok(
  indexHtml.includes('class="cuyax-settings-brand-bar"') &&
    indexHtml.includes('src="assets/cuyax-icon.svg"'),
  "Settings main menu must include CUYAX C-X brand header",
);
assert.ok(
  !languageJs.includes("mori_auto_backup") && !indexHtml.includes("mori_auto_backup"),
  "Dead mori_auto_backup setting must remain removed",
);

// 3. Dedicated Privacy & Security and About Developer subpages exist cleanly
assert.ok(
  indexHtml.includes('id="settingsPrivacy"') &&
    indexHtml.includes('id="privacyPermissionsItem"') &&
    indexHtml.includes('id="privacyInfoBtn"') &&
    indexHtml.includes('id="securityPolicyBtn"') &&
    indexHtml.includes('id="openSourceLicensesBtn"'),
  "Privacy & Security subpage and Open-Source Licenses action must exist",
);
assert.ok(
  indexHtml.includes('id="settingsDeveloper"') &&
    indexHtml.includes("SURYA ALFARIZKY") &&
    indexHtml.includes("@ITSME.CUYA") &&
    indexHtml.includes("Bandar Lampung, Indonesia") &&
    indexHtml.includes("ITSME.CUYA"),
  "About Developer subpage must present complete official developer identity",
);

// 4. All official URLs & WhatsApp developer contact are integrated accurately
const requiredLinks = [
  "https://www.instagram.com/itsme.cuya/",
  "https://www.tiktok.com/@itsme.cuya",
  "https://www.youtube.com/@ITSME-CUYA",
  "https://github.com/itsme-cuya/CUYAX",
  "https://chat.whatsapp.com/JPFnTYtMgWk3ZTT5zk7q7d?s=cl&p=a&iam=2",
  "https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d",
  "https://trakteer.id/itsme.cuya",
  "https://saweria.co/halocuya",
  "628172300004",
];
for (const link of requiredLinks) {
  assert.ok(
    indexHtml.includes(link) && languageJs.includes(link),
    `Both index.html and language.js must wire official target: ${link}`,
  );
}
assert.ok(
  languageJs.includes("whatsapp://send?phone=628172300004") &&
    languageJs.includes("https://wa.me/628172300004"),
  "WhatsApp Developer contact must handle native Android intent and web fallback",
);

// 5. Real QRIS image asset & tap-to-enlarge zoom modal without inline CSP handlers
const qrisAssetRel = "public/assets/aistudio/qris_5b19eafb.jpg";
assert.ok(
  fs.existsSync(path.join(rootDir, qrisAssetRel)),
  "Real QRIS image asset must exist in public/assets/aistudio/qris_5b19eafb.jpg",
);
assert.ok(
  indexHtml.includes('src="assets/aistudio/qris_5b19eafb.jpg"') &&
    indexHtml.includes('id="devQrisImg"') &&
    indexHtml.includes('id="devQrisFallback"') &&
    indexHtml.includes('id="qrisZoomOverlay"') &&
    indexHtml.includes('id="openQrisZoomBtn"') &&
    indexHtml.includes('id="closeQrisZoomBtn"'),
  "QRIS display card, fallback container, and zoom modal markup must be wired",
);
assert.ok(
  !/<img[^>]*id="devQrisImg"[^>]*onerror=/i.test(indexHtml),
  "QRIS img must attach error handling in JS rather than inline onerror under CSP",
);
assert.ok(
  settingsCss.includes("object-fit: contain") &&
    settingsCss.includes(".dev-qris-frame") &&
    settingsCss.includes(".qris-zoom-modal"),
  "QRIS styles must preserve crisp white quiet-zone framing and uncropped scaling",
);

// 6. JS navigation & policy handlers wired in language.js and app.js
assert.ok(
  languageJs.includes("openSettingsSubPage") &&
    languageJs.includes("showInfoModal") &&
    languageJs.includes("qrisZoomOverlay") &&
    appJs.includes('querySelector(".back-btn-settings")'),
  "Sub-page nested back navigation, policy modals, and QRIS zoom modal must be wired",
);

// 7. All 11 locale files parse and include every newly added key cleanly
const requiredNewKeys = [
  "settings-brand-sub",
  "group-application",
  "group-downloads",
  "group-privacy",
  "group-support",
  "group-about",
  "menu-privacy-title",
  "menu-developer-title",
  "label-whatsapp-community",
  "label-permissions-overview",
  "label-privacy-info",
  "label-security-policy",
  "label-licenses",
  "dev-bio",
  "dev-wa-contact",
  "dev-qris-title",
  "dev-qris-zoom",
  "permissions-body",
  "privacy-info-body",
  "security-policy-body",
  "licenses-body",
];

const localeFiles = fs
  .readdirSync(path.join(rootDir, "public/js/i18n/locales"))
  .filter((f) => f.endsWith(".js"));
assert.equal(localeFiles.length, 11, "All 11 locale modules must be checked");

for (const file of localeFiles) {
  const mod = await import(`../public/js/i18n/locales/${file}`);
  const dict = mod.default;
  for (const key of requiredNewKeys) {
    assert.ok(
      typeof dict[key] === "string" && dict[key].trim().length > 0,
      `Locale ${file} must define non-empty string for key "${key}"`,
    );
  }
}

console.log("CUYAX Settings redesign, About Developer, official links & QRIS tests passed!");
