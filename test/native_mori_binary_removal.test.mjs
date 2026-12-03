import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [main, share, gradle, workflow, bundle] = await Promise.all([
  read("../android/app/src/main/java/com/mori/downloader/MainActivity.java"),
  read("../android/app/src/main/java/com/mori/downloader/ShareActivity.java"),
  read("../android/app/build.gradle"),
  read("../.github/workflows/android-ci.yml"),
  read("../public/js/scrapers/bundle.js"),
]);

for (const [name, source] of [["MainActivity", main], ["ShareActivity", share]]) {
  assert.doesNotMatch(source, /System\.loadLibrary\s*\(\s*["\x27]morisec["\x27]\s*\)/,
    name + " must not load the retired MORI native library");
  assert.doesNotMatch(source, /getEngineSecurityKeyNative|getEngineSecurityKey|getScrapersBinaryBase64|scrapers\.bin/,
    name + " must not expose obsolete native engine or missing scraper-binary bridges");
  assert.match(source, /httpRequestAsync/,
    name + " must retain the native HTTP bridge used by scraper downloads");
}

assert.doesNotMatch(gradle, /libmorisec\.so/,
  "Gradle must not package or prioritize the retired MORI native library");
assert.match(workflow, /assets\/public\/js\/scrapers\/bundle\.js/,
  "CI must verify the active packaged JavaScript scraper bundle");
assert.match(workflow, /Unexpected retired MORI native library found in APK/,
  "CI must fail if a retired MORI native library reappears in the APK");
assert.match(bundle, /__MoriCoreScrapers/,
  "The active JavaScript scraper bundle must remain present and executable");

for (const abi of ["arm64-v8a", "armeabi-v7a", "x86_64"]) {
  const path = "../android/app/src/main/jniLibs/" + abi + "/libmorisec.so";
  await assert.rejects(access(new URL(path, import.meta.url)),
    "Retired native binary must be removed: " + abi);
}

console.log("Retired MORI native binary removal and downloader bridge regression checks passed.");
