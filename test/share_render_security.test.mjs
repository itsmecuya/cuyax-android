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

const shareActivitySource = await readFile(
  new URL("../android/app/src/main/java/com/mori/downloader/ShareActivity.java", import.meta.url),
  "utf8"
);
assert.match(shareActivitySource, /setAllowFileAccessFromFileURLs\(false\)/,
  "Share WebView must not let file-origin scripts read other file URLs");
assert.match(shareActivitySource, /setAllowUniversalAccessFromFileURLs\(false\)/,
  "Share WebView must not let file-origin scripts access arbitrary origins");
assert.match(shareActivitySource, /setMixedContentMode\(WebSettings\.MIXED_CONTENT_NEVER_ALLOW\)/,
  "Share WebView must reject mixed HTTP content");
assert.doesNotMatch(shareActivitySource, /setAllowFileAccessFromFileURLs\(true\)|setAllowUniversalAccessFromFileURLs\(true\)|MIXED_CONTENT_ALWAYS_ALLOW/,
  "Share WebView must not re-enable risky file-origin or mixed-content settings");

console.log("Share WebView native settings security checks passed.");

const shareHtml = await readFile(new URL("../public/share.html", import.meta.url), "utf8");
const shareCspTag = shareHtml.match(/<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>/i);
assert.ok(shareCspTag, "Privileged share overlay must declare its own Content Security Policy");
const sharePolicy = shareCspTag[0].match(/content="([^"]+)"/i)?.[1] ?? "";
const shareDirectives = new Map(sharePolicy.split(";").map((part) => {
  const [name, ...values] = part.trim().split(/\s+/);
  return [name, values];
}));
assert.deepEqual(shareDirectives.get("script-src"), ["'self'"],
  "Share overlay scripts must be loaded only from packaged local assets");
assert.deepEqual(shareDirectives.get("frame-src"), ["'none'"],
  "Share overlay must not load frames that could access its native bridge");
assert.deepEqual(shareDirectives.get("object-src"), ["'none'"],
  "Share overlay must disable plugin/object content");
assert.ok(shareDirectives.get("connect-src")?.includes("http:") &&
          shareDirectives.get("connect-src")?.includes("https:"),
  "Share scraper workflows must retain HTTP/HTTPS connections");
const shareScriptSources = [...shareHtml.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
  .map((match) => match[1]);
assert.ok(shareScriptSources.length > 0 &&
          shareScriptSources.every((src) => !/^https?:\/\//i.test(src)),
  "Share overlay must not load remote executable scripts");


const mainActivitySource = await readFile(
  new URL("../android/app/src/main/java/com/mori/downloader/MainActivity.java", import.meta.url),
  "utf8"
);
assert.match(mainActivitySource, /setAllowFileAccessFromFileURLs\(false\)/,
  "Main WebView must not let file-origin scripts read other file URLs");
assert.match(mainActivitySource, /setAllowUniversalAccessFromFileURLs\(false\)/,
  "Main WebView must not let file-origin scripts access arbitrary origins");
assert.match(mainActivitySource, /setMixedContentMode\(WebSettings\.MIXED_CONTENT_NEVER_ALLOW\)/,
  "Main WebView must reject mixed HTTP content");
assert.doesNotMatch(mainActivitySource, /setAllowFileAccessFromFileURLs\(true\)|setAllowUniversalAccessFromFileURLs\(true\)|MIXED_CONTENT_ALWAYS_ALLOW/,
  "Main WebView must not re-enable risky file-origin or mixed-content settings");

console.log("Main WebView native settings security checks passed.");

assert.match(shareActivitySource, /ShareUrlPolicy\.extractFirstHttpUrl\(text\)/,
  "ShareActivity must extract and validate an explicit HTTP(S) URL before loading the privileged page");
assert.doesNotMatch(shareActivitySource, /m\.find\(\)\s*\?\s*m\.group\(\)\s*:\s*text\.trim\(\)/,
  "ShareActivity must never pass arbitrary shared text as a URL");

assert.doesNotMatch(shareHtml, /\bon\w+\s*=/i,
  "Share overlay HTML must not use inline event handlers blocked by script-src 'self'");
assert.match(source, /getElementById\(["']backdrop["']\)\?\.addEventListener\(["']click["']/,
  "Share overlay script must attach CSP-safe click listener for backdrop");
assert.match(source, /getElementById\(["']cancelBtn["']\)\?\.addEventListener\(["']click["']/,
  "Share overlay script must attach CSP-safe click listener for cancelBtn");
assert.match(source, /getElementById\(["']analyzeBtn["']\)\?\.addEventListener\(["']click["']/,
  "Share overlay script must attach CSP-safe click listener for analyzeBtn");
