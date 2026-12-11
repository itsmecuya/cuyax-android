import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

export const OFFICIAL_CERT_SHA256 =
  "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856";

const SCREENSHOT_CAPTIONS = [
  {
    file: "01-splash-and-theme.png",
    id: "cuyax-splash-theme",
    title: "Splash & Adaptive Theme",
    alt: "CUYAX splash screen and adaptive Obsidian-Black & Electric Pink theme",
    caption: "Splash & Adaptive Theme — Obsidian-Black & Electric Pink identity with system theme support.",
  },
  {
    file: "02-home-capture-deck.png",
    id: "cuyax-home-capture",
    title: "Home & URL Detection",
    alt: "CUYAX home direct capture deck with live 18-platform URL detection",
    caption: "Direct Capture — Live 18-platform URL detection, Paste/Analyze controls, and Batch mode.",
  },
  {
    file: "03-download-bubble-queue.png",
    id: "cuyax-download-queue",
    title: "Download Bubble & Queue",
    alt: "CUYAX floating download bubble showing concurrent queue and ETA telemetry",
    caption: "Download Queue — Persistent concurrent slots, priority promotion, pause/resume, and speed/ETA telemetry.",
  },
  {
    file: "04-settings-and-diagnostics.png",
    id: "cuyax-settings-diagnostics",
    title: "Settings & Diagnostics",
    alt: "CUYAX System Diagnostics view inside Settings",
    caption: "System Diagnostics — 20-endpoint connectivity check with automatic token and credential redaction.",
  },
  {
    file: "05-about-developer-and-qris.png",
    id: "cuyax-about-developer",
    title: "About Developer & QRIS",
    alt: "CUYAX About Developer profile for Surya Alfarizky and QRIS donation card",
    caption: "About Developer — Surya Alfarizky (@ITSME.CUYA) official channels and QRIS support card.",
  },
];

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex").toLowerCase();
}

function formatSizeMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function replaceMarkerBlock(content, startMarker, endMarker, replacement) {
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Missing or malformed marker block ${startMarker}..${endMarker}`);
  }
  return (
    content.slice(0, startIdx + startMarker.length) +
    "\n" +
    replacement.trim() +
    "\n" +
    content.slice(endIdx)
  );
}

export function preparePublicRelease({
  metadataPath,
  sourceCommit,
  apkPathOverride,
  aabPathOverride,
  sourceZipPath,
  sourceManifestPath,
  distSourceDir = path.join(rootDir, "distribution"),
  distOutputDir,
  releaseStageDir,
  latestJsonPath,
  releaseNotesPath,
  publishedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
}) {
  if (!metadataPath || !fs.existsSync(metadataPath)) {
    throw new Error(`Missing release build metadata JSON: ${metadataPath}`);
  }
  const meta = JSON.parse(fs.readFileSync(metadataPath, "utf8"));

  const commit = String(sourceCommit || meta.gitSha || "").trim().toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`sourceCommit must be a 40-char hex SHA; got '${commit}'`);
  }

  const packageId = meta.packageId;
  if (packageId !== "com.cuyax.app") {
    throw new Error(`Expected packageId 'com.cuyax.app', got '${packageId}'`);
  }

  const cert = String(meta.signingCertSha256 || "")
    .replace(/[:\s]/g, "")
    .toUpperCase();
  if (cert !== OFFICIAL_CERT_SHA256) {
    throw new Error(`Signing certificate mismatch: expected ${OFFICIAL_CERT_SHA256}, got ${cert}`);
  }

  const versionName = String(meta.versionName || "").trim();
  const versionCode = Number(meta.versionCode);
  if (!versionName || !Number.isInteger(versionCode) || versionCode < 1) {
    throw new Error(`Invalid version metadata: ${versionName} (${meta.versionCode})`);
  }

  const apkSrc = apkPathOverride || meta.apkPath;
  if (!apkSrc || !fs.existsSync(apkSrc)) {
    throw new Error(`Signed release APK not found at '${apkSrc}'`);
  }
  const aabSrc = aabPathOverride || meta.aabPath;

  if (!sourceZipPath || !fs.existsSync(sourceZipPath)) {
    throw new Error(`Corresponding source archive not found at '${sourceZipPath}'`);
  }
  if (!sourceManifestPath || !fs.existsSync(sourceManifestPath)) {
    throw new Error(`Source manifest not found at '${sourceManifestPath}'`);
  }

  const tag = `v${versionName}`;
  const releaseApkFileName = `CUYAX-${tag}.apk`;
  const releaseAabFileName = `CUYAX-${tag}.aab`;
  const sourceZipName = `CUYAX-corresponding-source-${commit}.zip`;
  const sourceManifestName = `CUYAX-source-manifest-${commit}.txt`;

  const apkSha256 = sha256File(apkSrc);
  const apkSizeBytes = fs.statSync(apkSrc).size;
  const apkSizeHuman = formatSizeMb(apkSizeBytes);
  const aabSha256 = aabSrc && fs.existsSync(aabSrc) ? sha256File(aabSrc) : null;
  const sourceZipSha256 = sha256File(sourceZipPath);
  const releaseDate = publishedAt.slice(0, 10);

  const apkUrl = `https://github.com/itsmecuya/CUYAX/releases/download/${tag}/${releaseApkFileName}`;
  const githubReleaseUrl = `https://github.com/itsmecuya/CUYAX/releases/tag/${tag}`;
  const checksumUrl = `https://github.com/itsmecuya/CUYAX/releases/download/${tag}/SHA256SUMS.txt`;
  const sourceArchiveUrl = `https://github.com/itsmecuya/CUYAX/releases/download/${tag}/${sourceZipName}`;

  // 1. Stage public release assets & unified SHA256SUMS.txt
  fs.mkdirSync(releaseStageDir, { recursive: true });
  const stagedFiles = [];

  const stageFile = (src, destName) => {
    const dest = path.join(releaseStageDir, destName);
    fs.copyFileSync(src, dest);
    stagedFiles.push(destName);
  };

  stageFile(apkSrc, releaseApkFileName);
  stageFile(sourceZipPath, sourceZipName);
  stageFile(sourceManifestPath, sourceManifestName);
  stageFile(path.join(distSourceDir, "LICENSE"), "LICENSE");
  stageFile(path.join(distSourceDir, "THIRD_PARTY_NOTICES.md"), "THIRD_PARTY_NOTICES.md");
  if (aabSrc && fs.existsSync(aabSrc)) {
    stageFile(aabSrc, releaseAabFileName);
  }

  const checksumLines = stagedFiles.map(
    (name) => `${sha256File(path.join(releaseStageDir, name))}  ${name}`,
  );
  fs.writeFileSync(path.join(releaseStageDir, "SHA256SUMS.txt"), `${checksumLines.join("\n")}\n`, "utf8");

  // 2. Generate latest.json for itsmecuya/CUYAX (single distribution & update feed repository)
  const releaseNotesList = [
    `Official signed Android release ${tag} (Build ${versionCode}) for com.cuyax.app`,
    "Direct Capture across 18 platforms with live URL detection, Batch mode, and Share Sheet Quick Save",
    "Persistent concurrent download queue (1-5 slots) with pause/resume/retry/priority and foreground Cancel",
    "Privacy Lock (PIN + CryptoObject BiometricPrompt), 20-endpoint redacted Diagnostics, and SHA-256 + cert-pinned updates",
  ];
  const latestPayload = {
    appId: "com.cuyax.app",
    versionName,
    versionCode,
    tag,
    apkUrl,
    sha256: apkSha256,
    signingCertSha256: OFFICIAL_CERT_SHA256,
    minSdk: 24,
    minimumSupportedVersionCode: versionCode,
    publishedAt,
    releaseUrl: "https://github.com/itsmecuya/CUYAX/releases/latest",
    releaseNotes: releaseNotesList,
  };
  fs.mkdirSync(path.dirname(latestJsonPath), { recursive: true });
  fs.writeFileSync(latestJsonPath, `${JSON.stringify(latestPayload, null, 2)}\n`, "utf8");

  // 3. Generate GitHub Release body markdown (zero placeholders)
  const releaseNotesMd = `## CUYAX ${tag} (Build ${versionCode})

Rilis resmi **CUYAX Android Scraper Downloader** (\`com.cuyax.app\`) untuk Android 7.0+ (\`minSdk 24\`, \`targetSdk 35\`) dengan identitas visual **Obsidian-Black & Electric Pink**.

### Sorotan Fitur
- **Direct Capture & Share Sheet**: Deteksi otomatis 18 platform, mode **Batch** multi-URL, serta *Quick Save* dari menu Share Android (\`ShareActivity\`).
- **Scheduler Antrean & Download Bubble**: Antrean persisten (\`cuyax_dl_queue_v1\`) dengan \`1–5\` slot konkuren, prioritas \`↑\`, jeda/lanjut/ulangi/batal, pemulihan tugas terputus, dan notifikasi *foreground* dengan aksi **Cancel**.
- **History, Gallery & Pemutar**: Riwayat lokal dengan filter & multi-pilih, pemindai folder \`Download/CUYAX\`, pemutar media internal, serta penampil/kompresor/ekspor PDF offline.
- **Keamanan & Privasi**: Validasi TLS penuh, \`PublicInternetDns\` anti-SSRF, \`allowBackup="false"\`, *Privacy Lock* (PIN + \`BiometricPrompt\` \`CryptoObject\`), dan *Diagnostics* 20 endpoint dengan redaksi token otomatis.
- **11 Bahasa + RTL**: Mendukung \`en\`, \`id\`, \`zh\`, \`ja\`, \`ko\`, \`ar\` (RTL), \`ckb\` (RTL), \`ru\`, \`tl\`, \`hi\`, dan \`es\`.

### Keterbatasan yang Diketahui
- **YouTube**: Terdampak HTTP 403 / rotasi kunci endpoint pihak ketiga; dijadwalkan pada pembaruan scraper bertanda tangan berikutnya.
- **SoundCloud**: Resolusi metadata track publik berjalan, sementara banyak track modern hanya menyediakan stream HLS (\`.m3u8\`) tanpa MP3 progresif langsung.
- **Utilitas Tools Eksperimental**: *Image to PDF*, *TikTok User Finder*, dan *Username Checker* berstatus tahap awal.

### Identitas Paket & Verifikasi Keamanan
- **Application ID**: \`com.cuyax.app\`
- **Native Namespace**: \`com.mori.downloader\`
- **Version**: \`${versionName}\` (\`versionCode ${versionCode}\`)
- **APK File**: \`${releaseApkFileName}\` (${apkSizeHuman})
- **APK SHA-256**: \`${apkSha256}\`
${aabSha256 ? `- **AAB SHA-256**: \`${aabSha256}\`\n` : ""}- **Signing Certificate SHA-256**: \`${OFFICIAL_CERT_SHA256}\`
- **Exact Source Commit**: \`${commit}\`
- **Corresponding Source Archive**: [\`${sourceZipName}\`](${sourceArchiveUrl}) (SHA-256: \`${sourceZipSha256}\`)

### Cara Instalasi & Verifikasi Checksum
\`\`\`bash
sha256sum -c SHA256SUMS.txt
apksigner verify --print-certs ${releaseApkFileName}
\`\`\`

### Lisensi & Kepatuhan GPL-3.0
CUYAX didistribusikan di bawah **GNU General Public License v3.0 or later (\`GPL-3.0-or-later\`)**, mempertahankan atribusi upstream [\`coflyn/Mori\`](https://github.com/coflyn/Mori). Berkas \`LICENSE\`, \`THIRD_PARTY_NOTICES.md\`, dan arsip *corresponding source* pada commit persis yang sama terlampir pada rilis ini.
`;
  fs.mkdirSync(path.dirname(releaseNotesPath), { recursive: true });
  fs.writeFileSync(releaseNotesPath, releaseNotesMd, "utf8");

  // 4. Prepare public distribution root directory (for itsmecuya/CUYAX)
  copyDirRecursive(distSourceDir, distOutputDir);

  // Detect captured screenshots in distOutputDir/screenshots
  const screenshotsDir = path.join(distOutputDir, "screenshots");
  const availableScreenshots = SCREENSHOT_CAPTIONS.filter((item) => {
    const p = path.join(screenshotsDir, item.file);
    return fs.existsSync(p) && fs.statSync(p).size > 4096;
  });

  // Update distribution README.md to live released state
  let readme = fs.readFileSync(path.join(distOutputDir, "README.md"), "utf8");
  const releasedStatusBlock = `> **Rilis Publik Aktif — CUYAX ${tag} (Build ${versionCode})** · Dirilis **${releaseDate}**  
> [**Unduh ${releaseApkFileName} (${apkSizeHuman})**](${apkUrl}) · [**Catatan Rilis & Aset**](${githubReleaseUrl}) · [**Verifikasi SHA256SUMS.txt**](${checksumUrl})  
> APK SHA-256: \`${apkSha256}\` · Cert Pin: \`${OFFICIAL_CERT_SHA256}\``;
  readme = replaceMarkerBlock(
    readme,
    "<!-- CUYAX:RELEASE_STATUS_START -->",
    "<!-- CUYAX:RELEASE_STATUS_END -->",
    releasedStatusBlock,
  );

  if (availableScreenshots.length > 0) {
    const row1 = availableScreenshots.slice(0, 3);
    const row2 = availableScreenshots.slice(3);
    const formatTableRow = (items, formatter) =>
      `| ${items.map(formatter).join(" | ")} |`;
    const formatDividerRow = (items) =>
      `| ${items.map(() => "---").join(" | ")} |`;

    let galleryMd =
      formatTableRow(row1, (s) => `<img src="screenshots/${s.file}" width="220" alt="${s.alt}">`) +
      "\n" +
      formatDividerRow(row1) +
      "\n" +
      formatTableRow(row1, (s) => `**${s.title}**`);

    if (row2.length > 0) {
      galleryMd +=
        "\n\n" +
        formatTableRow(row2, (s) => `<img src="screenshots/${s.file}" width="220" alt="${s.alt}">`) +
        "\n" +
        formatDividerRow(row2) +
        "\n" +
        formatTableRow(row2, (s) => `**${s.title}**`);
    }

    readme = replaceMarkerBlock(
      readme,
      "<!-- CUYAX:SCREENSHOTS_START -->",
      "<!-- CUYAX:SCREENSHOTS_END -->",
      galleryMd,
    );
  }
  fs.writeFileSync(path.join(distOutputDir, "README.md"), readme, "utf8");

  // Update distribution CHANGELOG.md from Pre-Release to Released
  const changelogPath = path.join(distOutputDir, "CHANGELOG.md");
  let changelog = fs.readFileSync(changelogPath, "utf8");
  changelog = changelog
    .replace(
      `## [${versionName}] (Build ${versionCode}) — Target Rilis Publik Awal *(Pre-Release)*`,
      `## [${versionName}] (Build ${versionCode}) — ${releaseDate}`,
    )
    .replace(
      "- **Status Rilis Biner**: APK rilis publik belum dipublikasikan ke `itsmecuya/CUYAX/releases` sampai seluruh gerbang CI, penandatanganan rilis, dan uji perangkat fisik selesai.",
      `- **Rilis Biner Resmi**: Dipublikasikan di [\`itsmecuya/CUYAX/releases/tag/${tag}\`](${githubReleaseUrl}) (Commit \`${commit}\`, APK SHA-256: \`${apkSha256}\`).`,
    );
  fs.writeFileSync(changelogPath, changelog, "utf8");

  // Update developer-hub/cuyax.product.json to live released metadata
  const hubJsonPath = path.join(distOutputDir, "developer-hub", "cuyax.product.json");
  const hubJson = JSON.parse(fs.readFileSync(hubJsonPath, "utf8"));
  const liveScreenshots = availableScreenshots.map((s) => ({
    id: s.id,
    src: `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/screenshots/${s.file}`,
    alt: s.alt,
    caption: s.caption,
    aspectRatio: "9:16",
  }));
  hubJson.status = "released";
  hubJson.lifecycleStage = "stable";
  hubJson.releaseStatus = "released";
  hubJson.featured = true;
  hubJson.recentlyUpdated = true;
  hubJson.githubRepo = "itsmecuya/CUYAX";
  hubJson.apkSize = apkSizeHuman;
  hubJson.sha256Checksum = apkSha256;
  hubJson.checksumUrl = checksumUrl;
  hubJson.downloadUrl = apkUrl;
  hubJson.githubReleaseUrl = githubReleaseUrl;
  hubJson.repositoryUrl = "https://github.com/itsmecuya/CUYAX";
  hubJson.releaseDate = releaseDate;
  hubJson.updatedAt = releaseDate;
  hubJson.supportStatus = "active";
  hubJson.screenshots = liveScreenshots;
  hubJson.screenshotManifest = {
    captured: availableScreenshots.length > 0,
    count: availableScreenshots.length,
    targets: SCREENSHOT_CAPTIONS.map((s) => `screenshots/${s.file}`),
  };
  hubJson.releaseCandidate = {
    githubRepo: "itsmecuya/CUYAX",
    downloadUrl: apkUrl,
    githubReleaseUrl,
    checksumUrl,
    sha256Checksum: apkSha256,
    apkSize: apkSizeHuman,
    releaseDate,
    sourceCommit: commit,
  };
  hubJson.links.releases = githubReleaseUrl;
  fs.writeFileSync(hubJsonPath, `${JSON.stringify(hubJson, null, 2)}\n`, "utf8");

  // Update developer-hub/cuyax.product.snippet.ts export to live released instance
  const hubSnippetPath = path.join(distOutputDir, "developer-hub", "cuyax.product.snippet.ts");
  let hubSnippet = fs.readFileSync(hubSnippetPath, "utf8");
  const releasedExport = `export const CUYAX_PRODUCT = buildReleasedCuyaxProduct({
  version: ${JSON.stringify(versionName)},
  versionCode: ${versionCode},
  apkSize: ${JSON.stringify(apkSizeHuman)},
  sha256Checksum: ${JSON.stringify(apkSha256)},
  releaseDate: ${JSON.stringify(releaseDate)},
  apkAssetFileName: ${JSON.stringify(releaseApkFileName)},
  screenshots: ${JSON.stringify(liveScreenshots, null, 2)},
});`;
  hubSnippet = hubSnippet.replace("export const CUYAX_PRODUCT = CUYAX_PRODUCT_PRE_RELEASE;", releasedExport);
  fs.writeFileSync(hubSnippetPath, hubSnippet, "utf8");

  return {
    tag,
    versionName,
    versionCode,
    commit,
    apkUrl,
    apkSha256,
    apkSizeHuman,
    aabSha256,
    sourceZipName,
    sourceZipSha256,
    releaseApkFileName,
    githubReleaseUrl,
    checksumUrl,
    availableScreenshotsCount: availableScreenshots.length,
  };
}

const isMainEntry = (() => {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMainEntry) {
  const args = process.argv.slice(2);
  const getArg = (flag, fallback) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
  };
  const result = preparePublicRelease({
    metadataPath: path.resolve(rootDir, getArg("--metadata", "android/app/build/outputs/apk/release/release-build-metadata.json")),
    sourceCommit: getArg("--source-commit", ""),
    apkPathOverride: getArg("--apk", ""),
    aabPathOverride: getArg("--aab", ""),
    sourceZipPath: path.resolve(rootDir, getArg("--source-zip", "")),
    sourceManifestPath: path.resolve(rootDir, getArg("--source-manifest", "")),
    distSourceDir: path.resolve(rootDir, getArg("--dist-src", "distribution")),
    distOutputDir: path.resolve(rootDir, getArg("--dist-dir", "dist-public")),
    releaseStageDir: path.resolve(rootDir, getArg("--release-stage", "dist-release-assets")),
    latestJsonPath: path.resolve(rootDir, getArg("--latest-json", "dist-latest.json")),
    releaseNotesPath: path.resolve(rootDir, getArg("--release-notes", "dist-release-notes.md")),
    publishedAt: getArg("--published-at", new Date().toISOString().replace(/\.\d{3}Z$/, "Z")),
  });
  console.log(JSON.stringify(result, null, 2));
}
