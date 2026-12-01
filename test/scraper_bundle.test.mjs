import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Smoke-test the exact upstream bundle that the Android WebView loader evaluates.
const bundle = await readFile(
  new URL("../public/js/scrapers/bundle.js", import.meta.url),
  "utf8",
);
const previousWindow = globalThis.window;
globalThis.window = {
  __moriDeps: {
    utils: {},
    urlUtils: {},
    core: {},
  },
};

try {
  const factory = new Function(
    bundle +
      "\nreturn typeof __MoriCoreScrapers !== 'undefined' ? __MoriCoreScrapers : null;",
  );
  const scrapers = factory();

  assert.ok(scrapers, "MORI scraper bundle must initialize");
  const expected = [
    "scrapeTikTok",
    "scrapeYouTube",
    "scrapeInstagram",
    "scrapeTwitter",
    "scrapeSpotify",
    "scrapeBilibili",
    "scrapePixiv",
    "scrapeRedNote",
    "scrapeDouyin",
    "scrapeThreads",
    "scrapePinterest",
    "scrapeAppleMusic",
    "scrapeFacebook",
    "scrapeBandcamp",
    "scrapeReddit",
    "scrapeTeraBox",
  ];

  for (const method of expected) {
    assert.equal(
      typeof scrapers[method],
      "function",
      `Expected scraper export ${method}`,
    );
  }
} finally {
  if (previousWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = previousWindow;
  }
}

console.log("MORI scraper bundle initialization and exports passed!");
