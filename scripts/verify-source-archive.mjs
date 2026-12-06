import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const EXACT_ALLOWLIST = new Set([
  ".env.example",
  "cli/bundle-signing-key.pub.pem",
]);

const FORBIDDEN_EXTENSION_RE =
  /\.(key|pem|p8|p12|pfx|jks|keystore|bks|pkcs12|cer|crt|der|csr|spc|p7b|p7c|mobileprovision|asc|gpg|pgp|kdbx|kdb|ovpn|ppk|snk|apk|aab|ipa|apks|xapk|dmg|exe|msi|xcarchive|tar|tgz|gz|zip|rar|7z|hprof|class|dex|so|o|a)$/i;

const FORBIDDEN_BASENAME_PATTERNS = [
  /^\.env($|\.)/i,
  /^\.?(npmrc|yarnrc(\.ya?ml)?|pypirc|netrc|git-credentials|dockercfg|kubeconfig)$/i,
  /^(local\.properties|key\.properties|signing\.properties|release\.properties|keystore\.properties|secrets?\.properties|credentials?\.properties|upload-keystore\.properties)$/i,
  /^(google-services\.json|googleservice-info\.plist)$/i,
  /^id_(rsa|dsa|ecdsa|ed25519|xmss)(\..*)?$/i,
  /^service[-_.]?account.*\.(json|txt|pem|key|p12)$/i,
  /^(secrets?|credentials?|tokens?|private[-_.]?key|signing[-_.]?key|keystore|release[-_.]?key|bundle[-_.]?ed25519|authorized_keys|known_hosts)(\.[^/]+)?$/i,
  /(private[-_.]?key|signing[-_.]?key|secret[-_.]?key|keystore|bundle[-_.]?ed25519)/i,
  /\.secret(\.[^/]+)?$/i,
];

const FORBIDDEN_PATH_PATTERNS = [
  /(^|\/)(\.git|\.gradle|node_modules|dist|dist-source|build|downloads|handoff|captures)(\/|$)/i,
  /^android\/app\/src\/main\/(assets\/public|cpp)(\/|$)/i,
  /^ios\/App\/(Pods|build|build-output|\.build)(\/|$)/i,
];

const PRIVATE_KEY_HEADER_RE = new RegExp(
  [
    "-----BEGIN",
    "\\s+",
    "(?:[A-Z0-9 ]+\\s+)?",
    "PRIVATE",
    "\\s+KEY-----",
  ].join(""),
  "i",
);

const PGP_PRIVATE_RE = new RegExp(
  ["-----BEGIN", "\\s+PGP\\s+PRIVATE", "\\s+KEY\\s+BLOCK-----"].join(""),
  "i",
);

const PUTTY_KEY_RE = new RegExp(["PuTTY-User-", "Key-File-"].join(""), "i");

const PUBLIC_KEY_HEADER_RE = new RegExp(
  ["-----BEGIN", "\\s+PUBLIC\\s+KEY-----"].join(""),
);
const PUBLIC_KEY_FOOTER_RE = new RegExp(
  ["-----END", "\\s+PUBLIC\\s+KEY-----"].join(""),
);

const SECRET_TOKEN_RE = new RegExp(
  [
    "(?:",
    "\\bgh" + "[pousr]_[A-Za-z0-9]{20,}\\b",
    "|",
    "\\bgithub_" + "pat_[A-Za-z0-9_]{20,}\\b",
    "|",
    "\\bAKIA" + "[0-9A-Z]{16}\\b",
    "|",
    "\\bAIza" + "[0-9A-Za-z_-]{35}\\b",
    "|",
    "\\bxox" + "[baprs]-[A-Za-z0-9-]{10,}\\b",
    "|",
    "CUYAX_RELEASE_(?:KEYSTORE_BASE64|STORE_PASSWORD|KEY_ALIAS|KEY_PASSWORD)\\s*[:=]\\s*['\"]?[A-Za-z0-9+/=_-]{8,}",
    ")",
  ].join(""),
);

const SKIP_BINARY_SCAN_EXT_RE =
  /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|otf|mp3|mp4|wav|webm)$/i;

export function inspectArchiveEntryPath(entryPath, commitSha40) {
  const expectedPrefix = `CUYAX-source-${commitSha40}/`;
  if (!entryPath || typeof entryPath !== "string") {
    return { ok: false, reason: "Empty ZIP entry path" };
  }
  if (entryPath.startsWith("/") || entryPath.includes("\\") || /(^|\/)\.\.(\/|$)/.test(entryPath)) {
    return { ok: false, reason: `Unsafe path traversal or absolute path in archive: ${entryPath}` };
  }
  if (!entryPath.startsWith(expectedPrefix)) {
    return { ok: false, reason: `Archive entry outside expected commit prefix (${expectedPrefix}): ${entryPath}` };
  }

  const relPath = entryPath.slice(expectedPrefix.length);
  if (!relPath || relPath.endsWith("/")) {
    return { ok: true, relPath, isDirectory: true, allowlisted: false };
  }

  for (const dirPattern of FORBIDDEN_PATH_PATTERNS) {
    if (dirPattern.test(relPath)) {
      return { ok: false, relPath, reason: `Forbidden dependency or build directory in archive: ${relPath}` };
    }
  }

  // Strictly root-anchored, exact-case allowlist check
  if (EXACT_ALLOWLIST.has(relPath)) {
    return { ok: true, relPath, isDirectory: false, allowlisted: true };
  }

  const baseName = relPath.split("/").pop() || "";

  if (FORBIDDEN_EXTENSION_RE.test(baseName)) {
    return { ok: false, relPath, reason: `Forbidden key, certificate, secret, or build artifact extension: ${relPath}` };
  }

  for (const namePattern of FORBIDDEN_BASENAME_PATTERNS) {
    if (namePattern.test(baseName)) {
      return { ok: false, relPath, reason: `Forbidden sensitive or credential filename: ${relPath}` };
    }
  }

  return { ok: true, relPath, isDirectory: false, allowlisted: false };
}

export function inspectTextContent(relPath, content) {
  const findings = [];
  if (PRIVATE_KEY_HEADER_RE.test(content)) {
    findings.push(`PEM/SSH private key material detected in ${relPath}`);
  }
  if (PGP_PRIVATE_RE.test(content)) {
    findings.push(`PGP private key block detected in ${relPath}`);
  }
  if (PUTTY_KEY_RE.test(content)) {
    findings.push(`PuTTY private key material detected in ${relPath}`);
  }
  if (SECRET_TOKEN_RE.test(content)) {
    findings.push(`Potential secret token or hardcoded release credential detected in ${relPath}`);
  }

  if (relPath === "cli/bundle-signing-key.pub.pem") {
    if (!PUBLIC_KEY_HEADER_RE.test(content) || !PUBLIC_KEY_FOOTER_RE.test(content)) {
      findings.push("Allowlisted cli/bundle-signing-key.pub.pem must contain a valid SPKI PUBLIC KEY block");
    }
  }
  return findings;
}

export function verifySourceArchive({
  archivePath,
  manifestPath = null,
  commitSha40,
  requireCoreFiles = true,
}) {
  if (!/^[0-9a-f]{40}$/.test(String(commitSha40 || ""))) {
    throw new Error(`Invalid commit SHA-40: ${commitSha40}`);
  }
  if (!archivePath || !fs.existsSync(archivePath) || fs.statSync(archivePath).size === 0) {
    throw new Error(`Source archive missing or empty: ${archivePath}`);
  }

  // 1. Validate ZIP structure
  execFileSync("unzip", ["-tqq", archivePath], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });

  // 2. Reject symlinks inside ZIP (git mode 120000 appears as l... in unzip -Z)
  const zipMeta = execFileSync("unzip", ["-Z", archivePath], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  for (const line of zipMeta.split(/\r?\n/)) {
    if (/^l[rwx-]{9}\s/.test(line.trim())) {
      throw new Error(`Symlink entry not permitted in source archive: ${line.trim()}`);
    }
  }

  // 3. Inspect all paths
  const rawEntries = execFileSync("unzip", ["-Z1", archivePath], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  })
    .split(/\r?\n/)
    .filter(Boolean);

  if (rawEntries.length === 0) {
    throw new Error("Source archive contains no entries");
  }

  const violations = [];
  const fileEntries = [];
  const seenRelPaths = new Set();

  for (const entryPath of rawEntries) {
    const check = inspectArchiveEntryPath(entryPath, commitSha40);
    if (!check.ok) {
      violations.push(check.reason);
      continue;
    }
    if (!check.isDirectory) {
      seenRelPaths.add(check.relPath);
      fileEntries.push({ entryPath, relPath: check.relPath, allowlisted: check.allowlisted });
    }
  }

  if (requireCoreFiles) {
    for (const reqFile of [
      "package.json",
      "LICENSE",
      "cli/bundle-signing-key.pub.pem",
      "public/js/scrapers/bundle.js",
      "public/js/scrapers/bundle.js.sig",
    ]) {
      if (!seenRelPaths.has(reqFile)) {
        violations.push(`Missing required repository file in archive: ${reqFile}`);
      }
    }
  }

  // 4. Inspect file contents in an isolated temporary directory (after traversal/symlink checks pass)
  const tmpExtractDir = fs.mkdtempSync(path.join(fs.realpathSync("/tmp"), "cuyax-archive-check-"));
  try {
    execFileSync("unzip", ["-qq", "-o", archivePath, "-d", tmpExtractDir], {
      maxBuffer: 16 * 1024 * 1024,
    });

    for (const { entryPath, relPath, allowlisted } of fileEntries) {
      if (!allowlisted && SKIP_BINARY_SCAN_EXT_RE.test(relPath)) {
        continue;
      }
      const diskPath = path.join(tmpExtractDir, entryPath);
      const st = fs.lstatSync(diskPath);
      if (st.isSymbolicLink() || !st.isFile()) {
        violations.push(`Non-regular or symlink file extracted for ${relPath}`);
        continue;
      }
      if (st.size > 4 * 1024 * 1024 && !allowlisted) {
        continue;
      }
      const buf = fs.readFileSync(diskPath);
      if (!allowlisted && buf.includes(0)) {
        continue;
      }
      const text = buf.toString("utf8");
      violations.push(...inspectTextContent(relPath, text));
    }
  } finally {
    fs.rmSync(tmpExtractDir, { recursive: true, force: true });
  }

  // 5. Inspect manifest if provided
  if (manifestPath) {
    if (!fs.existsSync(manifestPath) || fs.statSync(manifestPath).size === 0) {
      violations.push(`Manifest missing or empty: ${manifestPath}`);
    } else {
      const manifestText = fs.readFileSync(manifestPath, "utf8");
      if (!manifestText.includes(commitSha40)) {
        violations.push(`Manifest does not record exact source commit ${commitSha40}`);
      }
      violations.push(...inspectTextContent(path.basename(manifestPath), manifestText));
    }
  }

  if (violations.length > 0) {
    throw new Error(`Source archive security validation failed:\n- ${violations.join("\n- ")}`);
  }

  return {
    ok: true,
    entriesChecked: fileEntries.length,
    allowlistedPresent: Array.from(EXACT_ALLOWLIST).filter((p) => seenRelPaths.has(p)),
  };
}

const isCli =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCli) {
  const [archivePath, manifestPath, commitSha40] = process.argv.slice(2);
  if (!archivePath || !manifestPath || !commitSha40) {
    console.error(
      "Usage: node scripts/verify-source-archive.mjs <archive.zip> <manifest.txt> <commitSha40>",
    );
    process.exit(2);
  }
  try {
    const result = verifySourceArchive({ archivePath, manifestPath, commitSha40 });
    console.log(
      `[CUYAX] Verified source archive (${result.entriesChecked} files, allowlisted: ${result.allowlistedPresent.join(", ") || "none"})`,
    );
  } catch (err) {
    console.error(`::error::${err.message}`);
    process.exit(1);
  }
}
