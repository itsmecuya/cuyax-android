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
const serverHtmlAssignments = [...serverRenderer.matchAll(/\.innerHTML\s*=\s*([^;]+)/g)]
  .map((match) => match[1].trim());
assert.ok(serverHtmlAssignments.every((value) => value === '""' || value === "''"),
  "Server renderer may only clear the container; dynamic HTML assignment is forbidden");
assert.match(serverRenderer, /nameEl\.textContent\s*=\s*serverName/,
  "Server name must be rendered as text");
assert.match(serverRenderer, /subEl\.textContent\s*=\s*srv\.sub/,
  "Server description must be rendered as text");

const downloadRenderer = extractFunction("renderDownloadList");
const downloadHtmlAssignments = [...downloadRenderer.matchAll(/\.innerHTML\s*=\s*([^;]+)/g)]
  .map((match) => match[1].trim());
assert.ok(downloadHtmlAssignments.every((value) => value === '""' || value === "''"),
  "Download renderer may only clear the container; dynamic HTML assignment is forbidden");
assert.match(downloadRenderer, /type\.textContent\s*=\s*label/,
  "Scraper-controlled type/quality labels must be rendered as text");
assert.match(downloadRenderer, /option\.textContent\s*=/,
  "Download option labels must be rendered as text");
assert.match(downloadRenderer, /badge\.textContent\s*=\s*downloadBadgeText/,
  "Download badge text must be rendered as text");

console.log("Share UI untrusted-label rendering security checks passed.");
