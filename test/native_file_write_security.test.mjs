import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const main = await readFile(new URL("android/app/src/main/java/com/mori/downloader/MainActivity.java", root), "utf8");
const policy = await readFile(new URL("android/app/src/main/java/com/mori/downloader/DownloadPathPolicy.java", root), "utf8");

function extractMethod(source, signature) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, "saveBase64File must exist");
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) return source.slice(open + 1, i);
  }
  assert.fail("saveBase64File must have balanced braces");
}

const method = extractMethod(main, "public boolean saveBase64File(");
assert.match(method, /DownloadPathPolicy\.resolveDirectory\(allowedRoot, requested\)/,
  "custom output folder must be canonicalized and confined to its allowed root");
assert.match(method, /DownloadPathPolicy\.resolveDirectory\(allowedRoot, new File\(allowedRoot, sub\)\)/,
  "fallback output folder must also be confined to Downloads");
assert.match(method, /dir = DownloadPathPolicy\.resolveDirectory\(allowedRoot, dir\)/,
  "created output folder must be canonicalized again before writing");
assert.match(method, /DownloadPathPolicy\.requireDirectChild\(dir, new File\(dir, fileName\)\)/,
  "output filename must be constrained to a direct child of the validated folder");
assert.ok(method.indexOf("DownloadPathPolicy.requireDirectChild") < method.indexOf("new FileOutputStream(targetFile)"),
  "file path validation must happen before opening the output stream");
assert.match(policy, /getCanonicalFile\(\)/,
  "path policy must resolve canonical paths to detect traversal and symlink escapes");
assert.match(policy, /directory\.getPath\(\)\.startsWith\(rootPath \+ File\.separator\)/,
  "directory policy must enforce a separator-aware root boundary");
assert.match(policy, /directory\.equals\(canonicalCandidate\.getParentFile\(\)\)/,
  "output policy must reject nested and traversal filenames");

console.log("Native base64 file-write path confinement checks passed.");
