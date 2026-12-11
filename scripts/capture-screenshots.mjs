import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { app } from "../server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const strictMode = args.includes("--strict");
const outDirIdx = args.indexOf("--out");
const outDir =
  outDirIdx !== -1 && args[outDirIdx + 1]
    ? path.resolve(rootDir, args[outDirIdx + 1])
    : path.join(rootDir, "distribution", "screenshots");

function findSystemChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }

  for (const cmd of ["google-chrome", "chromium", "chromium-browser"]) {
    try {
      const resolved = execFileSync("which", [cmd], { encoding: "utf8" }).trim();
      if (resolved && fs.existsSync(resolved)) return resolved;
    } catch {
      // Continue searching
    }
  }
  return null;
}

async function loadPlaywright() {
  const moduleCandidates = [
    "playwright",
    "playwright-core",
    "/usr/local/share/bun-global/node_modules/playwright/index.mjs",
    "/usr/local/share/bun-global/node_modules/playwright-core/index.mjs",
  ];
  for (const modPath of moduleCandidates) {
    try {
      const mod = await import(modPath);
      if (mod?.chromium) return mod;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function assertValidPng(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing screenshot file: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  if (buf.length < 4096) {
    throw new Error(`Screenshot ${filePath} looks too small (${buf.length} bytes)`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!buf.subarray(0, 8).equals(pngMagic)) {
    throw new Error(`Screenshot ${filePath} is not a valid PNG file`);
  }
}

async function main() {
  const pw = await loadPlaywright();
  const chromeExec = findSystemChrome();

  if (!pw) {
    const msg = "[CUYAX Screenshots] Playwright package not found; skipping live capture.";
    if (strictMode) throw new Error(msg);
    console.warn(msg);
    process.exit(0);
  }

  let server;
  let browser;
  let stageDir = null;
  try {
    server = await new Promise((resolve) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
    });
    const addr = server.address();
    const baseUrl = `http://127.0.0.1:${addr.port}/`;

    const launchOpts = {
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    };
    if (chromeExec) {
      launchOpts.executablePath = chromeExec;
    }

    try {
      browser = await pw.chromium.launch(launchOpts);
    } catch (err) {
      const msg = `[CUYAX Screenshots] Chromium binary unavailable (${err.message.split("\n")[0]}); live capture skipped.`;
      if (strictMode) throw new Error(msg);
      console.warn(msg);
      process.exit(0);
    }

    stageDir = fs.mkdtempSync(path.join(os.tmpdir(), "cuyax-shots-"));
    const consoleErrors = [];

    // 1. Splash screen capture (clean first load)
    const splashCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const splashPage = await splashCtx.newPage();
    splashPage.on("pageerror", (e) => consoleErrors.push(e.message));
    await splashPage.addInitScript(() => {
      localStorage.setItem("mori_theme", "dark");
    });
    await splashPage.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await splashPage.waitForSelector("#cuyaxSplash", { state: "visible", timeout: 5000 });
    await splashPage.waitForTimeout(350);
    const shot1 = path.join(stageDir, "01-splash-and-theme.png");
    await splashPage.screenshot({ path: shot1 });
    assertValidPng(shot1);
    await splashCtx.close();

    // Main app context with welcome/guide pre-acknowledged for clean app screens
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => consoleErrors.push(e.message));

    await page.addInitScript(() => {
      localStorage.setItem("mori_theme", "dark");
      localStorage.setItem("mori_hide_guide", "true");
      localStorage.setItem("cuyax_hide_community_welcome", "true");
      localStorage.setItem("mori_auto_paste", "false");
      localStorage.setItem(
        "cuyax_dl_queue_v1",
        JSON.stringify([
          {
            id: "demo-q-1",
            title: "TikTok Showcase Clip (1080p HD)",
            platform: "tiktok",
            url: "https://www.tiktok.com/@itsme.cuya/video/7400000000000000001",
            status: "downloading",
            progress: 64,
            speedBps: 2450000,
            etaSeconds: 4,
            createdAt: Date.now() - 12000,
          },
          {
            id: "demo-q-2",
            title: "Instagram Reels Capture",
            platform: "instagram",
            url: "https://www.instagram.com/reel/C8example123/",
            status: "queued",
            progress: 0,
            createdAt: Date.now() - 6000,
          },
        ]),
      );
    });

    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);

    // Dismiss splash if still animating
    await page.evaluate(() => {
      document.getElementById("cuyaxSplash")?.click();
      document.getElementById("cuyaxSplash")?.classList.add("hidden");
      document.getElementById("communityWelcomeOverlay")?.classList.add("hidden");
      document.getElementById("guideOverlay")?.classList.add("hidden");
    });

    // Wait for any startup queue-recovery toast to clear before capturing clean Home UI
    await page.waitForTimeout(3400);
    await page.evaluate(() => {
      document.getElementById("toast")?.classList.remove("show");
    });

    // 2. Home Capture Deck + live 18-platform URL detection
    await page.fill("#urlInput", "https://www.tiktok.com/@itsme.cuya/video/7400000000000000001");
    await page.dispatchEvent("#urlInput", "input");
    await page.waitForTimeout(300);
    const shot2 = path.join(stageDir, "02-home-capture-deck.png");
    await page.screenshot({ path: shot2 });
    assertValidPng(shot2);

    // 3. Floating Download Bubble Queue (must be genuinely open)
    await page.click("#homeQueueChip").catch(async () => {
      await page.click("#downloadBubbleBtn");
    });
    await page.waitForSelector("#downloadBubbleDropup.open", { state: "visible", timeout: 4000 });
    await page.waitForTimeout(350);
    const shot3 = path.join(stageDir, "03-download-bubble-queue.png");
    await page.screenshot({ path: shot3 });
    assertValidPng(shot3);

    // Close bubble cleanly before opening Settings
    await page.click("#dbdCloseBtn").catch(async () => {
      await page.evaluate(() => {
        document.getElementById("downloadBubbleDropup")?.classList.remove("open");
      });
    });

    // 4. Settings & Diagnostics
    await page.click('[data-jump-page="settings"]');
    await page.waitForTimeout(250);
    await page.click('[data-target="settingsDiagnostics"]');
    await page.waitForTimeout(300);
    const shot4 = path.join(stageDir, "04-settings-and-diagnostics.png");
    await page.screenshot({ path: shot4 });
    assertValidPng(shot4);

    // 5. About Developer & QRIS
    await page.click('#settingsDiagnostics .back-btn-settings');
    await page.waitForTimeout(200);
    await page.click('[data-target="settingsDeveloper"]');
    await page.waitForTimeout(300);
    const shot5 = path.join(stageDir, "05-about-developer-and-qris.png");
    await page.screenshot({ path: shot5 });
    assertValidPng(shot5);

    await context.close();

    if (consoleErrors.length > 0) {
      throw new Error(`Console/page errors detected during capture: ${consoleErrors.join(" | ")}`);
    }

    const expectedFiles = [
      "01-splash-and-theme.png",
      "02-home-capture-deck.png",
      "03-download-bubble-queue.png",
      "04-settings-and-diagnostics.png",
      "05-about-developer-and-qris.png",
    ];
    for (const fileName of expectedFiles) {
      assertValidPng(path.join(stageDir, fileName));
    }

    fs.mkdirSync(outDir, { recursive: true });
    for (const fileName of expectedFiles) {
      fs.copyFileSync(path.join(stageDir, fileName), path.join(outDir, fileName));
    }

    console.log(`[CUYAX Screenshots] Captured 5 verified screenshots in ${outDir}`);
  } finally {
    if (stageDir) {
      fs.rmSync(stageDir, { recursive: true, force: true });
    }
    await browser?.close().catch(() => {});
    await new Promise((resolve) => (server ? server.close(resolve) : resolve()));
  }
}

main().catch((err) => {
  console.error("[CUYAX Screenshots] Failed:", err.message);
  process.exit(1);
});
