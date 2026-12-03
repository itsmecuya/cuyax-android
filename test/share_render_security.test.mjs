import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../public/js/share.js", import.meta.url), "utf8");

function extractFunction(name) {
  const signature = `function ${name}(`;
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, `${name} must exist`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) return source.slice(open + 1, i);
  }
  assert.fail(`${name} must have balanced braces`);
}

const serverRenderer = extractFunction("renderServerPills");
assert.doesNotMatch(serverRenderer, /\.innerHTML\s*=/,
  "Server labels must not be parsed as HTML");
assert.match(serverRenderer, /nameEl\.textContent\s*=\s*serverName/,
  "Server name must be rendered as text");
assert.match(serverRenderer, /subEl\.textContent\s*=\s*srv\.sub/,
  "Server description must be rendered as text");

const downloadRenderer = extractFunction("renderDownloadList");
assert.doesNotMatch(downloadRenderer, /\.innerHTML\s*=/,
  "Scraper-controlled download labels must not be parsed as HTML");
assert.match(downloadRenderer, /type\.textContent\s*=\s*label/,
  "Scraper-controlled type/quality labels must be rendered as text");
assert.match(downloadRenderer, /option\.textContent\s*=/,
  "Download option labels must be rendered as text");
assert.match(downloadRenderer, /badge\.textContent\s*=\s*downloadBadgeText/,
  "Download badge text must be rendered as text");

console.log("Share UI untrusted-label rendering security checks passed.");
