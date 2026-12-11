import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

console.log("Running settings & WhatsApp channel integration tests...");

const rootDir = process.cwd();

// 1. Verify appearance.js defaults
const appearanceContent = fs.readFileSync(
  path.join(rootDir, "public/js/modules/settings/appearance.js"),
  "utf8"
);
assert.match(
  appearanceContent,
  /localStorage\.getItem\("mori_text_size"\)\s*\|\|\s*"small"/,
  "mori_text_size default in appearance.js must be 'small'"
);
assert.match(
  appearanceContent,
  /localStorage\.getItem\("mori_ui_corner"\)\s*\|\|\s*"sharp"/,
  "mori_ui_corner default in appearance.js must be 'sharp'"
);

// CUYAX must retain its black-pink identity with AA contrast in light and dark modes.
assert.match(
  appearanceContent,
  /black:\s*\{\s*light:\s*"#e02c84",\s*dark:\s*"#ff4fa3"\s*\}/,
  "CUYAX pink accent must enforce AA contrast in light (#e02c84) and dark (#ff4fa3) appearance modes"
);

// CUYAX black-pink branding must be applied to the main visual states too.
const galleryCss = fs.readFileSync(path.join(rootDir, "public/css/gallery.css"), "utf8");
const historyCss = fs.readFileSync(path.join(rootDir, "public/css/history.css"), "utf8");
const modalCss = fs.readFileSync(path.join(rootDir, "public/css/modals.css"), "utf8");
const homeCss = fs.readFileSync(path.join(rootDir, "public/css/home.css"), "utf8");
const settingsCss = fs.readFileSync(path.join(rootDir, "public/css/settings.css"), "utf8");
assert.ok(
  galleryCss.includes("rgba(255, 79, 163, 0.45)") &&
    historyCss.includes("#ff4fa3") &&
    modalCss.includes("#ff4fa3"),
  "Gallery, history, and modal favorite states must use CUYAX pink"
);
assert.ok(
  homeCss.includes("var(--primary-rgb, 255, 79, 163)") &&
    settingsCss.includes("var(--primary-rgb, 255, 79, 163)"),
  "Home and settings fallbacks must use CUYAX pink instead of MORI grey"
);
assert.ok(
  !galleryCss.includes("255, 59, 92") &&
    !historyCss.includes("#ff3b5c") &&
    !modalCss.includes("#ff3b5c"),
  "Legacy MORI red accent must not remain in favorite UI"
);
assert.ok(
  !galleryCss.includes('content: "MORI"') &&
    !homeCss.includes('content: "MORI"') &&
    !modalCss.includes('content: "MORI"'),
  "CSS thumbnail/audio placeholders must display CUYAX instead of MORI"
);

// 2. Verify language.js defaults
const languageContent = fs.readFileSync(
  path.join(rootDir, "public/js/modules/settings/language.js"),
  "utf8"
);
assert.ok(
  languageContent.includes('whatsapp://send?phone=628172300004') &&
    languageContent.includes('https://wa.me/628172300004') &&
    !languageContent.includes('6285194858996'),
  "Settings bug-report action must use CUYAX support number in native and web WhatsApp links"
);
assert.match(
  languageContent,
  /storageKey === "mori_text_size"\s*\?\s*"small"/,
  "setupCustomSelect mori_text_size default must be 'small'"
);
assert.match(
  languageContent,
  /storageKey === "mori_ui_corner"\s*\?\s*"sharp"/,
  "setupCustomSelect mori_ui_corner default must be 'sharp'"
);
assert.match(
  languageContent,
  /localStorage\.getItem\("mori_text_size"\)\s*\|\|\s*"small"/,
  "updateLanguageUI mori_text_size default must be 'small'"
);
assert.match(
  languageContent,
  /localStorage\.getItem\("mori_ui_corner"\)\s*\|\|\s*"sharp"/,
  "updateLanguageUI mori_ui_corner default must be 'sharp'"
);

// 3. Verify public/index.html elements
const htmlContent = fs.readFileSync(
  path.join(rootDir, "public/index.html"),
  "utf8"
).replace(/\r\n?/g, "\n");
const waUrl = "https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d";

// Check default dropdown display in HTML
assert.ok(
  htmlContent.includes('id="textSizeText" data-i18n="text-small">Small</div>'),
  "HTML must default textSizeText to Small with data-i18n='text-small'"
);
assert.ok(
  htmlContent.includes('id="cornerText"\n                    data-i18n="corner-sharp"\n                  >\n                    Sharp (4px)'),
  "HTML must default cornerText to Sharp (4px) with data-i18n='corner-sharp'"
);

// Check About & Help WhatsApp Channel link
assert.ok(
  htmlContent.includes('id="waChannelAboutBtn"'),
  "HTML must have #waChannelAboutBtn"
);
assert.ok(
  htmlContent.includes(waUrl),
  `HTML must contain WhatsApp channel url ${waUrl}`
);

// Check User Guide WhatsApp Channel item
assert.ok(
  htmlContent.includes('id="guideWaChannelBtn"'),
  "HTML must have #guideWaChannelBtn"
);

// Check Tools Auto-Clean Toggle in Storage settings
assert.ok(
  htmlContent.includes('id="toolsAutoCleanToggle"'),
  "HTML must contain #toolsAutoCleanToggle"
);
assert.ok(
  htmlContent.includes('data-i18n="label-tools-autoclean"'),
  "HTML must contain data-i18n='label-tools-autoclean'"
);

// 4. Verify storage.js tools auto-clean handling
const storageContent = fs.readFileSync(
  path.join(rootDir, "public/js/modules/settings/storage.js"),
  "utf8"
);
assert.match(
  storageContent,
  /localStorage\.getItem\("mori_tools_auto_clean"\)\s*!==\s*"false"/,
  "storage.js must check mori_tools_auto_clean default true"
);
assert.ok(
  storageContent.includes("clearToolsTempCache"),
  "storage.js must import and call clearToolsTempCache"
);

// 5. Verify tools index.js exports clearToolsTempCache
const toolsContent = fs.readFileSync(
  path.join(rootDir, "public/js/modules/tools/index.js"),
  "utf8"
);
assert.ok(
  toolsContent.includes("export async function clearToolsTempCache"),
  "tools/index.js must export clearToolsTempCache"
);

// 6. Verify i18n locales
const locales = ["ar", "en", "hi", "id", "ja", "ko", "ru", "tl", "zh"];
const requiredKeys = [
  "btn-join",
  "guide-wa-action",
  "guide-wa-channel",
  "label-community",
  "label-whatsapp-channel",
  "label-tools-autoclean",
  "toast-tools-autoclean-on",
  "toast-tools-autoclean-off",
];

for (const loc of locales) {
  const locFile = fs.readFileSync(
    path.join(rootDir, `public/js/i18n/locales/${loc}.js`),
    "utf8"
  );
  for (const k of requiredKeys) {
    assert.ok(
      locFile.includes(`"${k}":`),
      `Locale ${loc}.js must contain key "${k}"`
    );
  }
}

// 5. Verify documentation
const guideMd = fs.readFileSync(path.join(rootDir, "GUIDE.md"), "utf8");
assert.ok(
  guideMd.includes(waUrl),
  `GUIDE.md must contain WhatsApp channel url ${waUrl}`
);

const readmeMd = fs.readFileSync(path.join(rootDir, "README.md"), "utf8");
assert.ok(
  readmeMd.includes(waUrl),
  `README.md must contain WhatsApp channel url ${waUrl}`
);


const coreContent = fs.readFileSync(
  path.join(rootDir, "public/js/modules/core.js"),
  "utf8"
);
assert.ok(
  coreContent.includes('export const GITHUB_REPO = "itsmecuya/CUYAX";') &&
    coreContent.includes('export const UPDATE_MANIFEST_REPO = "itsmecuya/cuyax";'),
  "Update checks must use the official itsmecuya/CUYAX release repo and itsmecuya/cuyax manifest repo"
);
assert.ok(
  !coreContent.includes("itsme-cuya/") && !coreContent.includes("cuyax-android"),
  "The private development repository or forbidden itsme-cuya/* slug must not be used as the public update endpoint"
);

for (const loc of ["id", "en"]) {
  const aboutLocale = fs.readFileSync(
    path.join(rootDir, `public/js/i18n/locales/${loc}.js`),
    "utf8"
  );
  const aboutText = aboutLocale.match(/"about-text": "([^"]*)"/)?.[1] ?? "";
  assert.ok(
    aboutText.includes("CUYAX") &&
      !/GPL-3\.0|MORI|Coflyn|without warranty|tanpa garansi/i.test(aboutText),
    `Locale ${loc}.js About copy must stay focused on the CUYAX product, not legal boilerplate or upstream branding`
  );
  assert.ok(
    aboutLocale.includes("https://github.com/itsmecuya/CUYAX") &&
      !aboutLocale.includes("itsme-cuya/") &&
      !aboutLocale.includes("cuyax-android"),
    `Locale ${loc}.js share text must point to the public itsmecuya/CUYAX repository`
  );
}


assert.ok(
  !htmlContent.includes("Original Source License"),
  "The old Original Source License settings row must remain removed"
);
assert.ok(
  htmlContent.includes('href="https://github.com/itsmecuya/CUYAX"') &&
    htmlContent.includes('href="https://www.instagram.com/itsme.cuya/"'),
  "About page must link to the CUYAX repository and developer Instagram"
);

const updateModule = fs.readFileSync(
  path.join(rootDir, "public/js/modules/update.js"),
  "utf8"
);
assert.ok(
  updateModule.includes("REPO_URL") &&
    updateModule.includes("RELEASES_LATEST_URL") &&
    !updateModule.includes("itsme-cuya/") &&
    !updateModule.includes("cuyax-android") &&
    updateModule.includes("https://wa.me/628172300004"),
  "Update, share, and bug-report actions must use the official itsmecuya/CUYAX and WhatsApp links"
);

assert.ok(
  updateModule.includes("installVerifiedApkUpdate") &&
    updateModule.includes("OFFICIAL_SIGNING_CERT_SHA256") &&
    updateModule.includes("openExternalUrl(releasePageUrl)"),
  "Update prompts must support SHA-256 + cert-pinned Android updates and fallback to official CUYAX Releases"
);
const androidManifest = fs.readFileSync(
  path.join(rootDir, "android/app/src/main/AndroidManifest.xml"),
  "utf8"
);
assert.ok(
  androidManifest.includes("android.permission.REQUEST_INSTALL_PACKAGES"),
  "CUYAX must declare REQUEST_INSTALL_PACKAGES for user-confirmed verified update installation"
);

assert.ok(
  !androidManifest.includes("android.permission.READ_MEDIA_IMAGES") &&
    !androidManifest.includes("android.permission.READ_MEDIA_VIDEO") &&
    !androidManifest.includes("android.permission.READ_MEDIA_AUDIO"),
  "CUYAX must not declare unused broad Android 13 media read permissions"
);
assert.ok(
  !androidManifest.includes('android:requestLegacyExternalStorage="true"'),
  "CUYAX must not request obsolete legacy external storage behavior"
);
assert.ok(
  androidManifest.includes('android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="29"') &&
    androidManifest.includes('android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29"'),
  "Legacy storage permissions must be limited to Android 10 and below"
);
const mainHtml = fs.readFileSync(path.join(rootDir, "public/index.html"), "utf8");
const behaviorSettings = fs.readFileSync(path.join(rootDir, "public/js/modules/settings/behavior.js"), "utf8");
const scraperHttp = fs.readFileSync(path.join(rootDir, "public/js/scrapers/httpHelper.js"), "utf8");
const downloaderStorage = fs.readFileSync(path.join(rootDir, "public/js/downloader/storage.js"), "utf8");
const pluginRegistry = fs.readFileSync(path.join(rootDir, "public/js/utils/plugins.js"), "utf8");
const serverSource = fs.readFileSync(path.join(rootDir, "server.js"), "utf8");
assert.ok(!mainHtml.includes("bypassSslToggle") && !mainHtml.includes("label-bypass-ssl"), "Android settings must not expose SSL bypass");
assert.ok(behaviorSettings.includes('localStorage.removeItem("mori_bypass_ssl")') && !behaviorSettings.includes("bypassSslToggle"), "Old installs must clear the retired SSL bypass preference");
const earlySecurityInit = fs.readFileSync(path.join(rootDir, "public/js/security-init.js"), "utf8");
assert.ok(mainHtml.indexOf('<script src="js/security-init.js"></script>') < mainHtml.indexOf('<script type="module" src="js/app.js"></script>'), "Security initialization must run before app modules");
assert.ok(earlySecurityInit.includes('localStorage.removeItem("mori_bypass_ssl")'), "Legacy SSL bypass must be cleared before scraper bundles load");
assert.ok(!scraperHttp.includes("disableSSLValidation") && !scraperHttp.includes("mori_bypass_ssl") && !downloaderStorage.includes("disableSSLValidation") && !downloaderStorage.includes("mori_bypass_ssl"), "Scraper and download requests must enforce TLS validation");
assert.ok(!pluginRegistry.includes("disableSSLValidation") && !serverSource.includes("options.disableSSLValidation") && serverSource.includes("rejectUnauthorized: true"), "Web preview HTTP proxy must enforce TLS validation");



console.log("All CUYAX settings, release endpoint, GPL notice, and contact integration tests passed successfully!");


// 7. Verify native Android shell keeps the CUYAX black-pink palette and minSdk compatibility
const nativeStyles = fs.readFileSync(
  path.join(rootDir, "android/app/src/main/res/values/styles.xml"),
  "utf8"
);
assert.ok(
  nativeStyles.includes("#0b090d") && nativeStyles.includes("#17121a") && nativeStyles.includes("#ff4fa3"),
  "Native Android themes must use CUYAX dark surfaces and pink accent"
);
assert.ok(
  !nativeStyles.includes("windowLightNavigationBar"),
  "Base values/styles.xml must not use API 27-only windowLightNavigationBar with minSdk 24"
);


// 8. Verify Android launch splash uses CUYAX branding rather than inherited MORI raster artwork.
assert.ok(
  nativeStyles.includes('windowSplashScreenBackground">#0b090d') &&
    nativeStyles.includes('windowSplashScreenAnimatedIcon">@drawable/ic_launcher_legacy') &&
    nativeStyles.includes('postSplashScreenTheme">@style/AppTheme.NoActionBar') &&
    !nativeStyles.includes('@drawable/splash'),
  "Android launch splash must use the CUYAX black background and approved black-pink vector mark"
);
