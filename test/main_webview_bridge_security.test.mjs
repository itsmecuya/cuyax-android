import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const cspTag = html.match(/<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>/i);
assert.ok(cspTag, "Main app document must declare a Content Security Policy");
const policy = cspTag[0].match(/content="([^"]+)"/i)?.[1] ?? "";
const directives = new Map(policy.split(";").map((part) => {
  const [name, ...values] = part.trim().split(/\s+/);
  return [name, values];
}));
assert.deepEqual(directives.get("script-src"), ["'self'"],
  "Executable scripts must be loaded only from the packaged app origin");
assert.deepEqual(directives.get("frame-src"), ["'none'"],
  "The privileged main WebView must not load third-party frames");
assert.deepEqual(directives.get("object-src"), ["'none'"],
  "Plugin/object content must be disabled");
assert.ok(directives.get("connect-src")?.includes("http:") &&
          directives.get("connect-src")?.includes("https:"),
  "HTTP/HTTPS connections must remain available for scraper workflows");
assert.ok(directives.get("style-src")?.includes("https://fonts.googleapis.com"),
  "The existing Google Fonts stylesheet must remain available");
assert.ok(directives.get("font-src")?.includes("https://fonts.gstatic.com"),
  "The existing Google Fonts assets must remain available");

const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
  .map((match) => match[1]);
assert.ok(scriptSources.length > 0, "The app must retain its local module entry point");
assert.ok(scriptSources.every((src) => !/^https?:\/\//i.test(src)),
  "The app must not declare remote executable script sources");

const scraperLoader = await readFile(
  new URL("../public/js/scrapers/index.js", import.meta.url),
  "utf8"
);
assert.doesNotMatch(scraperLoader, /new\s+Function\s*\(/,
  "The main WebView CSP must not be bypassed with dynamic code evaluation");
assert.match(scraperLoader, /document\.createElement\(["']script["']\)/,
  "The scraper bundle must load as a local script allowed by script-src 'self'");
assert.match(scraperLoader, /script\.src\s*=\s*["']js\/scrapers\/bundle\.js["']/,
  "Only the packaged local scraper bundle should be dynamically loaded");
assert.match(scraperLoader, /script\.onload\s*=/,
  "Scraper initialization must wait for the local bundle to load");
assert.match(scraperLoader, /window\.__MoriCoreScrapers/,
  "The loader must retrieve the bundle's exported global after script execution");

const mainActivity = await readFile(
  new URL("../android/app/src/main/java/com/mori/downloader/MainActivity.java", import.meta.url),
  "utf8"
);
assert.match(mainActivity, /MainWebViewNavigationPolicy\.decide\(/,
  "The privileged WebView must continue enforcing its navigation policy");
assert.match(mainActivity, /request\.isForMainFrame\(\)/,
  "Navigation decisions must distinguish top-level pages from subframes");
assert.doesNotMatch(mainActivity, /sniffWebView\.addJavascriptInterface|addJavascriptInterface\([^)]*sniff/i,
  "The untrusted sniffer browser must not receive the privileged native bridge");

const uiJs = await readFile(new URL("../public/js/ui.js", import.meta.url), "utf8");
assert.doesNotMatch(uiJs, /\bonerror\s*=/i,
  "History card thumbnails must not use inline onerror handlers blocked by script-src 'self'");

console.log("Main WebView CSP, scraper loader, and native bridge boundary checks passed.");
