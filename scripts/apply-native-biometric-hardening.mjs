import { copyFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagePath = path.join(
  root,
  "node_modules/@capgo/capacitor-native-biometric/package.json",
);
const destination = path.join(
  root,
  "node_modules/@capgo/capacitor-native-biometric/android/src/main/java/ee/forgr/biometric/AuthActivity.java",
);
const patch = path.join(
  root,
  "patches/capgo-native-biometric/AuthActivity.java",
);

const plugin = JSON.parse(await readFile(packagePath, "utf8"));
if (plugin.version !== "7.6.0") {
  throw new Error(
    `Refusing biometric backport: expected plugin 7.6.0, found ${plugin.version}. Re-audit before changing the pinned version.`,
  );
}

const hardenedSource = await readFile(patch, "utf8");
for (const marker of ["createCryptoObject()", "validateCryptoObject(", "BiometricPrompt.CryptoObject"]) {
  if (!hardenedSource.includes(marker)) {
    throw new Error(`Biometric hardening patch is missing marker: ${marker}`);
  }
}

await copyFile(patch, destination);
const installed = await readFile(destination, "utf8");
if (!installed.includes("validateCryptoObject(result)") || !installed.includes("biometricPrompt.authenticate(promptInfo, cryptoObject)")) {
  throw new Error("Biometric hardening patch verification failed after copy");
}

console.log("Applied and verified Android biometric CryptoObject hardening (7.6.0 backport from upstream 8.3.6).");
