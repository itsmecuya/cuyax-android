import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// Smoke-test the exact upstream bundle that the Android WebView loader evaluates.
const bundle = await readFile(
  new URL("../public/js/scrapers/bundle.js", import.meta.url),
  "utf8",
);
const previousWindow = globalThis.window;
const previousLocalStorage = globalThis.localStorage;
const storage = new Map();
globalThis.localStorage = {
  getItem(key) {
    return storage.has(key) ? storage.get(key) : null;
  },
  setItem(key, value) {
    storage.set(key, String(value));
  },
  removeItem(key) {
    storage.delete(key);
  },
};
globalThis.window = {
  __moriDeps: {
    utils: { getUserAgent: () => "CUYAX-Test-UA" },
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
    "scrapeSoundCloud",
    "scrapeWeibo",
  ];

  for (const method of expected) {
    assert.equal(
      typeof scrapers[method],
      "function",
      `Expected scraper export ${method}`,
    );
  }

  // Deterministic helper contracts: no external services or platform bypasses.
  assert.deepEqual(scrapers.createScraperResult(true, { title: "fixture" }), {
    status: true,
    result: { title: "fixture" },
  });
  assert.deepEqual(
    scrapers.createScraperResult(false, "fixture failure", 429),
    { status: false, message: "fixture failure", statusCode: 429 },
  );
  assert.deepEqual(
    scrapers.createScraperResult(false, new Error("network fixture")),
    { status: false, message: "network fixture" },
  );

  assert.deepEqual(
    scrapers.parseJsonResponse('{"ok":true,"items":[1,2]}', "Fixture"),
    { ok: true, items: [1, 2] },
  );
  const objectResponse = { ok: true };
  assert.equal(
    scrapers.parseJsonResponse(objectResponse, "Fixture"),
    objectResponse,
  );
  assert.throws(
    () => scrapers.parseJsonResponse("<html>blocked</html>", "Fixture"),
    /HTML error page/,
  );
  assert.throws(
    () => scrapers.parseJsonResponse("not-json", "Fixture"),
    /invalid response format/,
  );
  assert.throws(
    () => scrapers.parseJsonResponse(null, "Fixture"),
    /empty response/,
  );

  assert.equal(scrapers.getRequestTimeout(), 30_000);
  storage.set("mori_request_timeout", "45");
  assert.equal(scrapers.getRequestTimeout(), 45_000);
  storage.set("mori_request_timeout", "5");
  assert.equal(scrapers.getRequestTimeout(), 5_000);
  storage.set("mori_request_timeout", "180");
  assert.equal(scrapers.getRequestTimeout(), 180_000);
  for (const invalid of ["4", "181", "0", "abc", ""]) {
    storage.set("mori_request_timeout", invalid);
    assert.equal(
      scrapers.getRequestTimeout(),
      30_000,
      `Invalid timeout ${JSON.stringify(invalid)} must use default`,
    );
  }

  // Exercise the native Android HTTP bridge with a deterministic fixture.
  // This validates request serialization and callback handling without network access.
  storage.clear();
  storage.set("mori_header_spoofing", "false");
  let bridgeRequest;
  globalThis.window.MoriMainBridge = {
    httpRequestAsync(optionsJson, reqId) {
      bridgeRequest = JSON.parse(optionsJson);
      const callback = globalThis.window.__moriNativeCallbacks[reqId];
      callback(
        JSON.stringify({
          status: 200,
          headers: { "content-type": "application/json" },
          data: '{"downloadUrl":"https://cdn.example.invalid/video.mp4"}',
          url: "https://fixture.invalid/resolve",
        }),
      );
      delete globalThis.window.__moriNativeCallbacks[reqId];
    },
  };
  const bridgeResult = await scrapers.scraperFetch(
    {
      url: "https://fixture.invalid/resolve",
      method: "POST",
      data: { url: "https://source.example.invalid/watch/123" },
      params: { token: "fixture token" },
    },
    "Fixture",
  );
  assert.deepEqual(bridgeResult, {
    downloadUrl: "https://cdn.example.invalid/video.mp4",
  });
  assert.equal(bridgeRequest.method, "POST");
  assert.equal(
    bridgeRequest.url,
    "https://fixture.invalid/resolve?token=fixture+token",
  );
  assert.equal(
    bridgeRequest.data,
    JSON.stringify({ url: "https://source.example.invalid/watch/123" }),
  );
  assert.equal(bridgeRequest.headers["User-Agent"], "CUYAX-Test-UA");
  assert.equal(Object.keys(globalThis.window.__moriNativeCallbacks).length, 0);

  globalThis.window.MoriMainBridge.httpRequestAsync = (optionsJson, reqId) => {
    const callback = globalThis.window.__moriNativeCallbacks[reqId];
    callback(
      JSON.stringify({ status: 0, error: "fixture transport failure" }),
    );
    delete globalThis.window.__moriNativeCallbacks[reqId];
  };
  await assert.rejects(
    scrapers.scraperFetch(
      { url: "https://fixture.invalid/fail", method: "GET" },
      "Fixture",
    ),
    /Fixture request failed: fixture transport failure/,
  );
} finally {
  if (previousWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = previousWindow;
  }
  if (previousLocalStorage === undefined) {
    delete globalThis.localStorage;
  } else {
    globalThis.localStorage = previousLocalStorage;
  }
}

const [gitignoreText, compileScript, sigText] = await Promise.all([
  readFile(new URL("../.gitignore", import.meta.url), "utf8"),
  readFile(new URL("../scripts/compile-scrapers.mjs", import.meta.url), "utf8"),
  readFile(new URL("../public/js/scrapers/bundle.js.sig", import.meta.url), "utf8"),
]);
assert.doesNotMatch(gitignoreText, /^src-scrapers\/$/m, ".gitignore must not exclude src-scrapers/ corresponding source");
assert.doesNotMatch(gitignoreText, /^scripts\/$/m, ".gitignore must not exclude scripts/ build and hardening scripts");
assert.ok(compileScript.includes("src-scrapers/index.js"), "compile-scrapers.mjs must build from src-scrapers/index.js");
assert.ok(sigText.trim().length > 0, "bundle.js.sig must be present for signature verification");

console.log("MORI scraper bundle initialization, exports, and helper contracts passed!");
