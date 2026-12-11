import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (process.env.CUYAX_ISOLATED_TEST !== "1") {
  execFileSync(process.execPath, [fileURLToPath(import.meta.url)], {
    env: { ...process.env, CUYAX_ISOLATED_TEST: "1" },
    stdio: "inherit",
  });
} else {
  async function main() {
    console.log("Running CUYAX smart queue, 18-platform URL detection, welcome modal & diagnostics redaction tests...");

    const rootDir = process.cwd();
    const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");

    const memStore = new Map();
    globalThis.localStorage = {
      getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
      setItem: (k, v) => memStore.set(k, String(v)),
      removeItem: (k) => memStore.delete(k),
      clear: () => memStore.clear(),
    };
    globalThis.window = {
      matchMedia: () => ({ matches: false }),
      Capacitor: null,
      addEventListener: () => {},
      dispatchEvent: () => {},
    };
    globalThis.document = {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      documentElement: { setAttribute: () => {} },
    };
    if (!globalThis.navigator) {
      globalThis.navigator = { language: "en-US", userAgent: "node-test" };
    }

    const urlMod = await import("../public/js/utils/urlUtils.js");
    const queueMod = await import("../public/js/downloader/queueManager.js");
    const diagMod = await import("../public/js/modules/settings/diagnostics.js");

    // 1. All 18 platforms are recognized accurately
    assert.equal(urlMod.SUPPORTED_PLATFORM_RULES.length, 18);
    const sampleUrls = [
      ["https://www.tiktok.com/@user/video/12345", "TikTok"],
      ["https://www.instagram.com/reel/abc/", "Instagram"],
      ["https://youtu.be/dQw4w9WgXcQ", "YouTube"],
      ["https://x.com/user/status/123", "Twitter / X"],
      ["https://open.spotify.com/track/456", "Spotify"],
      ["https://www.bilibili.com/video/BV1xx411c7mD", "Bilibili"],
      ["https://v.douyin.com/xyz/", "Douyin"],
      ["https://www.xiaohongshu.com/explore/123", "RedNote"],
      ["https://www.threads.net/@user/post/123", "Threads"],
      ["https://pin.it/abc123", "Pinterest"],
      ["https://music.apple.com/us/album/xyz/123", "Apple Music"],
      ["https://fb.watch/abc/", "Facebook"],
      ["https://artist.bandcamp.com/track/song", "Bandcamp"],
      ["https://www.pixiv.net/artworks/12345", "Pixiv"],
      ["https://www.reddit.com/r/videos/comments/abc/test/", "Reddit"],
      ["https://1024terabox.com/s/12345", "TeraBox"],
      ["https://soundcloud.com/artist/track", "SoundCloud"],
      ["https://weibo.com/123/abc", "Weibo"],
    ];
    for (const [sampleUrl, expectedName] of sampleUrls) {
      const detected = urlMod.detectSupportedPlatform(sampleUrl);
      assert.ok(detected, `Expected ${sampleUrl} to be detected`);
      assert.equal(detected.name, expectedName);
    }
    assert.equal(urlMod.detectSupportedPlatform("https://example.com/not-supported"), null);
    assert.equal(urlMod.detectSupportedPlatform("not a url"), null);

    // 2. Queue manager registers, prevents active duplicate, recovers interrupted tasks as paused, computes ETA
    const q = queueMod.downloadQueue;
    const { task: t1, signal } = q.registerTask({
      id: "dl_test_1",
      title: "Sample Video",
      sourceUrl: "https://www.tiktok.com/@a/video/1",
      url: "https://cdn.example.com/1.mp4",
      type: "VIDEO",
      initialStatus: "downloading",
    });
    assert.equal(t1.status, "downloading");
    assert.ok(signal instanceof AbortSignal);
    assert.ok(q.hasActiveDuplicate("https://cdn.example.com/1.mp4", "VIDEO"));

    // Simulate fresh load recovery
    q._loaded = false;
    q.tasks.clear();
    q.loadFromStorage();
    const recovered = q.tasks.get("dl_test_1");
    assert.equal(recovered?.status, "paused", "Interrupted downloading tasks must recover as paused");
    assert.equal(q.recoveredCount >= 1, true);

    assert.equal(queueMod.computeEtaSeconds(500, 1000, 250), 2);
    assert.equal(queueMod.formatEta(65), "1m 5s");
    assert.equal(queueMod.formatBytesCompact(1536), "1.5 KB");

    // 3. Diagnostics redaction strips secrets, query tokens, GitHub PATs, and OS usernames
    const syntheticGhPat = ["gh", "p", "_", "abcdefghij", "klmnopqrst", "uvwxyz123456"].join("");
    const rawSecret =
      `Authorization: Bearer abc.def.ghi token=supersecret123 https://api.example.com?sig=xyz999&expires=999 ${syntheticGhPat} /Users/surya/project/app.js`;
    const redacted = diagMod.redactSensitiveText(rawSecret);
    assert.ok(!redacted.includes("abc.def.ghi"));
    assert.ok(!redacted.includes("supersecret123"));
    assert.ok(!redacted.includes("xyz999"));
    assert.ok(!redacted.includes(syntheticGhPat));
    assert.ok(!redacted.includes("/Users/surya/"));
    assert.ok(redacted.includes("[REDACTED]"));

    const redactedPat = diagMod.redactSensitiveText(`GitHub token: ${syntheticGhPat}`);
    assert.ok(!redactedPat.includes(syntheticGhPat) && redactedPat.includes("[REDACTED_TOKEN]"));

    const redactedBearer = diagMod.redactSensitiveText("Header Bearer abc.def.ghi");
    assert.ok(!redactedBearer.includes("abc.def.ghi") && redactedBearer.includes("Bearer [REDACTED]"));

    const redactedQuery = diagMod.redactSensitiveText(
      "https://api.example.com/dl?token=supersecret123&sig=xyz999&expires=999",
    );
    assert.ok(
      !redactedQuery.includes("supersecret123") &&
        !redactedQuery.includes("xyz999") &&
        redactedQuery.includes("?token=[REDACTED]&sig=[REDACTED]&expires=[REDACTED]"),
    );

    const redactedOsPath = diagMod.redactSensitiveText(
      "Path /Users/surya/project/app.js and /home/cuya/.ssh/config",
    );
    assert.ok(
      !redactedOsPath.includes("surya") &&
        !redactedOsPath.includes("/home/cuya/") &&
        redactedOsPath.includes("/Users/[REDACTED]/") &&
        redactedOsPath.includes("/home/[REDACTED]/"),
    );

    // 4. Diagnostics checks include official endpoints + all 18 platforms
    assert.equal(diagMod.DIAGNOSTIC_ENDPOINTS.length, 20);

    // 5. Community Welcome & Update modals exist outside #settingsPage and without inline JS handlers
    const indexHtml = read("public/index.html");
    assert.ok(
      indexHtml.includes('id="communityWelcomeOverlay"') &&
        indexHtml.includes('id="updateModalOverlay"') &&
        indexHtml.includes("WELCOME TO CUYAX COMMUNITY"),
      "Community Welcome and Official Update modals must exist in public/index.html",
    );
    assert.ok(
      !/onclick=/i.test(indexHtml),
      "public/index.html must remain free of inline onclick handlers under strict CSP",
    );

    console.log("CUYAX smart queue, 18-platform URL detection, welcome modal & diagnostics redaction tests passed!");
  }

  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
