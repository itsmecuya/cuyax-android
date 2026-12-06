import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const packageJson = JSON.parse(
  await readFile(new URL("node_modules/@capgo/capacitor-native-biometric/package.json", root), "utf8"),
);
assert.equal(packageJson.version, "7.6.0");

const patched = await readFile(
  new URL("node_modules/@capgo/capacitor-native-biometric/android/src/main/java/ee/forgr/biometric/AuthActivity.java", root),
  "utf8",
);
const patchSource = await readFile(
  new URL("patches/capgo-native-biometric/AuthActivity.java", root),
  "utf8",
);

assert.equal(patched, patchSource, "Installed Android plugin must contain the reviewed backport");
assert.match(patched, /biometricPrompt\.authenticate\(promptInfo, cryptoObject\)/);
assert.match(patched, /validateCryptoObject\(result\)/);
assert.match(patched, /cryptoObject\.getCipher\(\)\.doFinal/);
assert.match(patched, /setUserAuthenticationValidityDurationSeconds\(-1\)/);

console.log("Android biometric hardening backport verification passed!");
