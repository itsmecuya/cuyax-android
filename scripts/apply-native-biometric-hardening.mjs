import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const patchSourcePath = path.join(
  rootDir,
  "patches",
  "capgo-native-biometric",
  "AuthActivity.java",
);
const targetPkgJsonPath = path.join(
  rootDir,
  "node_modules",
  "@capgo",
  "capacitor-native-biometric",
  "package.json",
);
const targetAuthActivityPath = path.join(
  rootDir,
  "node_modules",
  "@capgo",
  "capacitor-native-biometric",
  "android",
  "src",
  "main",
  "java",
  "ee",
  "forgr",
  "biometric",
  "AuthActivity.java",
);

if (!fs.existsSync(targetPkgJsonPath)) {
  console.log(
    "[CUYAX] @capgo/capacitor-native-biometric not installed yet; skipping Android biometric hardening backport.",
  );
  process.exit(0);
}

const pkg = JSON.parse(fs.readFileSync(targetPkgJsonPath, "utf8"));
if (pkg.version !== "7.6.0") {
  throw new Error(
    `Expected @capgo/capacitor-native-biometric@7.6.0, found ${pkg.version}`,
  );
}

if (!fs.existsSync(patchSourcePath)) {
  throw new Error(`Missing biometric hardening patch: ${patchSourcePath}`);
}

const patchSource = fs.readFileSync(patchSourcePath, "utf8");
if (
  !patchSource.includes("biometricPrompt.authenticate(promptInfo, cryptoObject)") ||
  !patchSource.includes("validateCryptoObject(result)")
) {
  throw new Error("Biometric hardening patch is missing CryptoObject enforcement");
}

fs.mkdirSync(path.dirname(targetAuthActivityPath), { recursive: true });
fs.writeFileSync(targetAuthActivityPath, patchSource, "utf8");
console.log(
  "[CUYAX] Applied Android biometric CryptoObject hardening backport to @capgo/capacitor-native-biometric@7.6.0.",
);
