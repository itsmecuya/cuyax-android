import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (rel) => readFile(new URL(rel, import.meta.url), "utf8");

const [
  dnsJava,
  dnsTestJava,
  manifest,
  backupRules,
  dataRules,
  fgService,
  mainActivity,
  shareActivity,
  scraperIndex,
  scraperVersion,
  cliEngine,
  indexHtml,
  varsCss,
  diagnosticsJs,
  packageJson,
] = await Promise.all([
  read("../android/app/src/main/java/com/mori/downloader/PublicInternetDns.java"),
  read("../android/app/src/test/java/com/mori/downloader/PublicInternetDnsTest.java"),
  read("../android/app/src/main/AndroidManifest.xml"),
  read("../android/app/src/main/res/xml/backup_rules.xml"),
  read("../android/app/src/main/res/xml/data_extraction_rules.xml"),
  read("../android/app/src/main/java/com/mori/downloader/DownloadForegroundService.java"),
  read("../android/app/src/main/java/com/mori/downloader/MainActivity.java"),
  read("../android/app/src/main/java/com/mori/downloader/ShareActivity.java"),
  read("../public/js/scrapers/index.js"),
  read("../public/scrapers-version.json"),
  read("../cli/engine.js"),
  read("../public/index.html"),
  read("../public/css/variables.css"),
  read("../public/js/modules/settings/diagnostics.js"),
  read("../package.json"),
]);

// 1. PublicInternetDns exact CIDR prefix checks (including fixed 3fff::/20)
assert.match(dnsJava, /matchesPrefix\(bytes,\s*new int\[\]\{0x3f,\s*0xff,\s*0x00\},\s*20\)/,
  "PublicInternetDns must match 3fff::/20 with 20-bit prefix mask");
assert.doesNotMatch(dnsJava, /\(bytes\[1\]\s*&\s*0xf0\)\s*==\s*0xf0/,
  "Legacy overbroad 3ff0::/12 mask bug must not remain in PublicInternetDns");
assert.match(dnsTestJava, /0x3f,\s*0xf0/, "PublicInternetDnsTest must verify 3ff0::1 boundary");
assert.match(dnsTestJava, /0x3f,\s*0xff,\s*0x10/, "PublicInternetDnsTest must verify 3fff:1000::1 outside /20");

// 2. AndroidManifest backup hardening
assert.match(manifest, /android:allowBackup="false"/, "AndroidManifest must disable app backup");
assert.match(manifest, /android:fullBackupContent="@xml\/backup_rules"/, "AndroidManifest must reference backup_rules");
assert.match(manifest, /android:dataExtractionRules="@xml\/data_extraction_rules"/, "AndroidManifest must reference data_extraction_rules");
assert.match(backupRules, /CapacitorStorage\.xml/, "backup_rules.xml must exclude CapacitorStorage.xml");
assert.match(dataRules, /CapacitorStorage\.xml/, "data_extraction_rules.xml must exclude CapacitorStorage.xml");

// 3. Foreground download progress + cancel wiring (Mori v4.8.0)
assert.match(fgService, /ACTION_CANCEL\s*=\s*"com\.mori\.downloader\.ACTION_CANCEL_DOWNLOAD"/);
assert.match(fgService, /MainActivity\.triggerCancelFromNotification\(\)/);
assert.match(mainActivity, /public void updateDownloadProgress\(String title,\s*int progress,\s*String detail\)/);
assert.match(mainActivity, /window\._moriCancelDownload/);

// 4. ShareActivity hardening & defaults
assert.match(shareActivity, /private static String buildHttpErrorJson\(/);
assert.doesNotMatch(shareActivity, /return\s+"\{\\"status\\":0,\\"data\\":\\"\\",\\"error\\":\\""\s*\+/,
  "ShareActivity must not build error JSON via raw string concatenation");
assert.match(shareActivity, /"CUYAX_Media"/);
assert.match(shareActivity, /"ckb"/);

// 5. Mori v4.8.0 scrapers, UI redesign, Diagnostics & CUYAX Obsidian-Black & Pink theme
assert.match(scraperIndex, /scrapeSoundCloud/);
assert.match(scraperIndex, /scrapeWeibo/);
assert.equal(JSON.parse(scraperVersion).scraperVersion, 9);
assert.match(cliEngine, /soundcloud/i);
assert.match(cliEngine, /weibo/i);
assert.ok(indexHtml.includes("<span>SoundCloud</span>"), "index.html must include SoundCloud chip");
assert.ok(indexHtml.includes("<span>Weibo</span>"), "index.html must include Weibo chip");
assert.ok(indexHtml.includes('id="navDropupBtn"'), "index.html must include navigation dropup button");
assert.match(varsCss, /#ff4fa3/i);
assert.doesNotMatch(varsCss, /#ff3b5c/i);
assert.match(diagnosticsJs, /"CUYAX"/);

// 6. Clean dependency posture (no axios/form-data)
const pkg = JSON.parse(packageJson);
assert.equal(pkg.dependencies.axios, undefined, "package.json must not list axios");
assert.equal(pkg.dependencies["form-data"], undefined, "package.json must not list form-data");

console.log("Native hardening and Mori v4.8.0 sync regression checks passed.");
