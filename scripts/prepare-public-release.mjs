import { execFileSync } from "node:child_process";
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
  assetsManifestPath,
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
  if (meta.namespace && meta.namespace !== "com.mori.downloader") {
    throw new Error(`Expected namespace 'com.mori.downloader', got '${meta.namespace}'`);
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
  if (!apkSrc || !fs.existsSync(apkSrc) || fs.statSync(apkSrc).size === 0) {
    throw new Error(`Signed release APK missing or empty at '${apkSrc}'`);
  }

  const aabDeclared = Boolean(aabPathOverride || meta.aabPath);
  const aabSrc = aabPathOverride || meta.aabPath;
  if (aabDeclared && (!fs.existsSync(aabSrc) || fs.statSync(aabSrc).size === 0)) {
    throw new Error(`Declared release AAB missing or empty at '${aabSrc}'`);
  }

  if (!sourceZipPath || !fs.existsSync(sourceZipPath) || fs.statSync(sourceZipPath).size === 0) {
    throw new Error(`Corresponding source archive missing or empty at '${sourceZipPath}'`);
  }
  if (!sourceManifestPath || !fs.existsSync(sourceManifestPath) || fs.statSync(sourceManifestPath).size === 0) {
    throw new Error(`Source manifest missing or empty at '${sourceManifestPath}'`);
  }

  const licenseSrc = path.join(distSourceDir, "LICENSE");
  const noticesSrc = path.join(distSourceDir, "THIRD_PARTY_NOTICES.md");
  if (!fs.existsSync(licenseSrc) || fs.statSync(licenseSrc).size === 0) {
    throw new Error(`Required LICENSE missing or empty at '${licenseSrc}'`);
  }
  if (!fs.existsSync(noticesSrc) || fs.statSync(noticesSrc).size === 0) {
    throw new Error(`Required THIRD_PARTY_NOTICES.md missing or empty at '${noticesSrc}'`);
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
  fs.rmSync(releaseStageDir, { recursive: true, force: true });
  fs.mkdirSync(releaseStageDir, { recursive: true });
  const stagedFiles = [];

  const stageFile = (src, destName) => {
    const stat = fs.statSync(src);
    if (!stat.isFile() || stat.size === 0) {
      throw new Error(`Cannot stage empty or non-file asset: ${src}`);
    }
    const dest = path.join(releaseStageDir, destName);
    fs.copyFileSync(src, dest);
    stagedFiles.push(destName);
  };

  stageFile(apkSrc, releaseApkFileName);
  stageFile(sourceZipPath, sourceZipName);
  stageFile(sourceManifestPath, sourceManifestName);
  stageFile(licenseSrc, "LICENSE");
  stageFile(noticesSrc, "THIRD_PARTY_NOTICES.md");
  if (aabSrc && fs.existsSync(aabSrc)) {
    stageFile(aabSrc, releaseAabFileName);
  }

  const expectedAssets = stagedFiles.map((name) => {
    const fullPath = path.join(releaseStageDir, name);
    return {
      name,
      sha256: sha256File(fullPath),
      sizeBytes: fs.statSync(fullPath).size,
      isChecksumFile: false,
    };
  });

  const checksumLines = expectedAssets.map(
    (item) => `${item.sha256}  ${item.name}`,
  );
  const checksumPath = path.join(releaseStageDir, "SHA256SUMS.txt");
  fs.writeFileSync(checksumPath, `${checksumLines.join("\n")}\n`, "utf8");
  expectedAssets.push({
    name: "SHA256SUMS.txt",
    sha256: sha256File(checksumPath),
    sizeBytes: fs.statSync(checksumPath).size,
    isChecksumFile: true,
  });

  if (assetsManifestPath) {
    fs.mkdirSync(path.dirname(assetsManifestPath), { recursive: true });
    fs.writeFileSync(
      assetsManifestPath,
      `${JSON.stringify(
        {
          tag,
          versionName,
          versionCode,
          sourceCommit: commit,
          packageId: "com.cuyax.app",
          signingCertSha256: OFFICIAL_CERT_SHA256,
          apkFileName: releaseApkFileName,
          aabFileName: aabSha256 ? releaseAabFileName : null,
          expectedAssets,
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
  }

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
  if (!/^[0-9a-f]{64}$/.test(latestPayload.sha256)) {
    throw new Error(`Invalid APK SHA-256 for latest.json: ${latestPayload.sha256}`);
  }
  if (!latestPayload.apkUrl.startsWith("https://github.com/itsmecuya/CUYAX/releases/download/")) {
    throw new Error(`Invalid untrusted apkUrl for latest.json: ${latestPayload.apkUrl}`);
  }
  if (latestPayload.signingCertSha256 !== OFFICIAL_CERT_SHA256) {
    throw new Error(`Invalid signingCertSha256 in latest.json: ${latestPayload.signingCertSha256}`);
  }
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
    aabFileName: aabSha256 ? releaseAabFileName : null,
    githubReleaseUrl,
    checksumUrl,
    availableScreenshotsCount: availableScreenshots.length,
    expectedAssets,
  };
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function ghHeaders(token, extra = {}) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "User-Agent": "cuyax-official-release-orchestrator",
    ...extra,
  };
}

function isRetryableStatus(status) {
  return status === 408 || status === 429 || status >= 500;
}

function parseSha256Sums(content) {
  const map = new Map();
  for (const rawLine of String(content || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const m = /^([0-9a-fA-F]{64})\s+\*?(.+)$/.exec(line);
    if (!m) {
      throw new Error(`Malformed line in SHA256SUMS.txt: '${line}'`);
    }
    map.set(m[2].trim(), m[1].toLowerCase());
  }
  return map;
}

export function verifyApkCertificateWithTool(
  apkPath,
  expectedCertSha256 = OFFICIAL_CERT_SHA256,
) {
  if (!apkPath || !fs.existsSync(apkPath)) {
    throw new Error(`Cannot verify APK certificate: file not found at ${apkPath}`);
  }
  const sdkRoot = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || "";
  let apksignerBin = null;
  if (sdkRoot && fs.existsSync(path.join(sdkRoot, "build-tools"))) {
    const versions = fs
      .readdirSync(path.join(sdkRoot, "build-tools"))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    for (let i = versions.length - 1; i >= 0; i--) {
      const candidate = path.join(sdkRoot, "build-tools", versions[i], "apksigner");
      if (fs.existsSync(candidate)) {
        apksignerBin = candidate;
        break;
      }
    }
  }

  let rawOutput = "";
  if (apksignerBin) {
    rawOutput = execFileSync(apksignerBin, ["verify", "--print-certs", apkPath], {
      encoding: "utf8",
    });
  } else {
    rawOutput = execFileSync("keytool", ["-printcert", "-jarfile", apkPath], {
      encoding: "utf8",
    });
  }

  const m =
    /SHA-?256(?:\s+digest)?:\s*(([0-9a-fA-F]{2}:){31}[0-9a-fA-F]{2}|[0-9a-fA-F]{64})/i.exec(
      rawOutput,
    );
  const actualCert = m ? m[1].replace(/[:\s]/g, "").toUpperCase() : "";
  if (actualCert !== expectedCertSha256) {
    throw new Error(
      `Downloaded APK signing certificate mismatch: expected ${expectedCertSha256}, got ${actualCert || "none"}`,
    );
  }
  return actualCert;
}

export async function verifyReleasePreconditions({
  ownerRepo = "itsmecuya/CUYAX",
  tag,
  token,
  allowDraftRecovery = false,
  fetchImpl = globalThis.fetch,
}) {
  if (!tag) throw new Error("Missing release tag");
  if (!token) throw new Error("Missing publication token");

  const tagReleaseResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/releases/tags/${encodeURIComponent(tag)}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (tagReleaseResp.status === 200) {
    throw new Error(
      `Published release tag ${tag} already exists on ${ownerRepo}. Refusing to overwrite or corrupt existing release.`,
    );
  }
  if (tagReleaseResp.status !== 404) {
    throw new Error(
      `Failed checking release tag ${tag} on ${ownerRepo} (HTTP ${tagReleaseResp.status}).`,
    );
  }

  const gitRefResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/git/ref/tags/${encodeURIComponent(tag)}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (gitRefResp.status === 200) {
    throw new Error(
      `Git tag refs/tags/${tag} already exists on ${ownerRepo}. Refusing to overwrite existing valid tag.`,
    );
  }
  if (gitRefResp.status !== 404) {
    throw new Error(
      `Failed checking git ref refs/tags/${tag} on ${ownerRepo} (HTTP ${gitRefResp.status}).`,
    );
  }

  const matchingDrafts = [];
  for (let page = 1; page <= 20; page++) {
    const listResp = await fetchImpl(
      `https://api.github.com/repos/${ownerRepo}/releases?per_page=100&page=${page}`,
      { method: "GET", headers: ghHeaders(token) },
    );
    if (!listResp.ok) {
      throw new Error(
        `Failed listing releases on ${ownerRepo} page ${page} (HTTP ${listResp.status}).`,
      );
    }
    const items = await listResp.json();
    if (!Array.isArray(items)) {
      throw new Error(`Unexpected releases payload from ${ownerRepo}`);
    }
    for (const rel of items) {
      if (rel?.tag_name === tag) {
        if (rel.draft === false) {
          throw new Error(
            `Published release ${tag} (id=${rel.id}) already exists on ${ownerRepo}. Refusing duplicate release.`,
          );
        }
        matchingDrafts.push(rel);
      }
    }
    if (items.length < 100) break;
  }

  const cleanedDraftIds = [];
  if (matchingDrafts.length > 0) {
    if (!allowDraftRecovery) {
      throw new Error(
        `Draft release(s) with tag_name ${tag} already exist on ${ownerRepo} (ids=${matchingDrafts.map((d) => d.id).join(",")}). Refusing duplicate release without explicit draft recovery.`,
      );
    }
    for (const draftRel of matchingDrafts) {
      if (draftRel.draft !== true) {
        throw new Error(`Refusing to delete non-draft release id=${draftRel.id}`);
      }
      const delResp = await fetchImpl(
        `https://api.github.com/repos/${ownerRepo}/releases/${draftRel.id}`,
        { method: "DELETE", headers: ghHeaders(token) },
      );
      if (!delResp.ok && delResp.status !== 404) {
        throw new Error(
          `Failed deleting stale draft release id=${draftRel.id} (HTTP ${delResp.status}).`,
        );
      }
      cleanedDraftIds.push(draftRel.id);
    }
  }

  return { ok: true, cleanedDraftIds };
}

export async function createDraftRelease({
  ownerRepo = "itsmecuya/CUYAX",
  tag,
  name,
  body,
  targetCommitish = "main",
  token,
  fetchImpl = globalThis.fetch,
}) {
  const resp = await fetchImpl(`https://api.github.com/repos/${ownerRepo}/releases`, {
    method: "POST",
    headers: ghHeaders(token, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      tag_name: tag,
      target_commitish: targetCommitish,
      name,
      body,
      draft: true,
      prerelease: false,
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(
      `Failed creating draft GitHub Release ${tag} on ${ownerRepo} (HTTP ${resp.status}: ${errText.slice(0, 200)}).`,
    );
  }
  const data = await resp.json();
  if (!data?.id || !data?.upload_url || data.draft !== true) {
    throw new Error(
      `GitHub Release API did not return a valid draft release for ${tag}.`,
    );
  }
  return {
    id: data.id,
    uploadUrl: String(data.upload_url).split("{")[0],
    htmlUrl: data.html_url || "",
    draft: true,
  };
}

export async function cleanupDraftRelease({
  ownerRepo = "itsmecuya/CUYAX",
  releaseId,
  tag,
  token,
  fetchImpl = globalThis.fetch,
}) {
  if (!releaseId) return { deleted: false, reason: "no_release_id" };
  const relResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/releases/${releaseId}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (relResp.status === 404) {
    return { deleted: false, reason: "already_absent" };
  }
  if (!relResp.ok) {
    throw new Error(
      `Cannot inspect release ${releaseId} before cleanup (HTTP ${relResp.status}).`,
    );
  }
  const rel = await relResp.json();
  if (rel.draft !== true) {
    throw new Error(
      `Refusing cleanup of release ${releaseId}: release is already published (draft=${rel.draft}).`,
    );
  }

  const tagRefResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/git/ref/tags/${encodeURIComponent(tag)}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (tagRefResp.status === 200) {
    throw new Error(
      `Refusing cleanup of release ${releaseId}: git tag refs/tags/${tag} already exists.`,
    );
  }

  const delResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/releases/${releaseId}`,
    { method: "DELETE", headers: ghHeaders(token) },
  );
  if (!delResp.ok && delResp.status !== 404) {
    throw new Error(
      `Failed deleting incomplete draft release ${releaseId} (HTTP ${delResp.status}).`,
    );
  }
  return { deleted: true, releaseId };
}

async function listReleaseAssets(ownerRepo, releaseId, token, fetchImpl) {
  const assets = [];
  for (let page = 1; page <= 10; page++) {
    const resp = await fetchImpl(
      `https://api.github.com/repos/${ownerRepo}/releases/${releaseId}/assets?per_page=100&page=${page}`,
      { method: "GET", headers: ghHeaders(token) },
    );
    if (!resp.ok) {
      throw new Error(
        `Failed listing assets for release ${releaseId} (HTTP ${resp.status}).`,
      );
    }
    const items = await resp.json();
    if (!Array.isArray(items)) break;
    assets.push(...items);
    if (items.length < 100) break;
  }
  return assets;
}

export async function uploadAssetsWithRetry({
  ownerRepo = "itsmecuya/CUYAX",
  releaseId,
  uploadUrl,
  assetsDir,
  expectedAssets,
  token,
  maxAttempts = 3,
  baseDelayMs = 1500,
  fetchImpl = globalThis.fetch,
  sleepImpl = defaultSleep,
}) {
  const uploadedResults = [];
  for (const expected of expectedAssets) {
    const filePath = path.join(assetsDir, expected.name);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing staged release asset on disk: ${filePath}`);
    }
    const payload = fs.readFileSync(filePath);
    if (payload.length !== expected.sizeBytes) {
      throw new Error(
        `Staged asset size mismatch for ${expected.name}: expected ${expected.sizeBytes}, got ${payload.length}`,
      );
    }

    let lastErr = null;
    let uploaded = false;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const existingAssets = await listReleaseAssets(ownerRepo, releaseId, token, fetchImpl);
        for (const existing of existingAssets) {
          if (existing.name === expected.name) {
            const delResp = await fetchImpl(
              `https://api.github.com/repos/${ownerRepo}/releases/assets/${existing.id}`,
              { method: "DELETE", headers: ghHeaders(token) },
            );
            if (!delResp.ok && delResp.status !== 404) {
              throw new Error(
                `Failed removing partial asset ${expected.name} (id=${existing.id}, HTTP ${delResp.status}).`,
              );
            }
          }
        }

        const upResp = await fetchImpl(
          `${uploadUrl}?name=${encodeURIComponent(expected.name)}`,
          {
            method: "POST",
            headers: ghHeaders(token, {
              "Content-Type": "application/octet-stream",
              "Content-Length": String(payload.length),
            }),
            body: payload,
          },
        );
        if (upResp.ok) {
          const assetMeta = await upResp.json();
          if (assetMeta?.size !== expected.sizeBytes || assetMeta?.state === "starter") {
            throw new Error(
              `Uploaded asset ${expected.name} reported incomplete state/size (state=${assetMeta?.state}, size=${assetMeta?.size}).`,
            );
          }
          uploadedResults.push({ name: expected.name, id: assetMeta.id, size: assetMeta.size });
          uploaded = true;
          break;
        }
        const errBody = await upResp.text().catch(() => "");
        const uploadErr = new Error(
          `Asset upload failed for ${expected.name} (HTTP ${upResp.status}: ${errBody.slice(0, 160)}).`,
        );
        if (!isRetryableStatus(upResp.status) && upResp.status !== 422) {
          uploadErr.nonRetryable = true;
          throw uploadErr;
        }
        lastErr = uploadErr;
      } catch (err) {
        lastErr = err;
        if (
          err?.nonRetryable ||
          /Missing staged|size mismatch|Failed removing partial/i.test(String(err?.message))
        ) {
          throw err;
        }
      }

      if (attempt < maxAttempts) {
        await sleepImpl(baseDelayMs * attempt);
      }
    }

    if (!uploaded) {
      throw lastErr || new Error(`Failed uploading asset ${expected.name}`);
    }
  }
  return uploadedResults;
}

export async function verifyDraftReleaseAssetsAndChecksums({
  ownerRepo = "itsmecuya/CUYAX",
  releaseId,
  expectedAssets,
  expectedCertSha256 = OFFICIAL_CERT_SHA256,
  apkFileName,
  verifyDir,
  token,
  fetchImpl = globalThis.fetch,
  verifyApkSignatureFn = verifyApkCertificateWithTool,
}) {
  const relResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/releases/${releaseId}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (!relResp.ok) {
    throw new Error(
      `Failed fetching draft release ${releaseId} for verification (HTTP ${relResp.status}).`,
    );
  }
  const rel = await relResp.json();
  if (rel.draft !== true || rel.prerelease !== false) {
    throw new Error(
      `Expected unpublished non-prerelease draft before asset check (draft=${rel.draft}, prerelease=${rel.prerelease}).`,
    );
  }

  const remoteAssets = await listReleaseAssets(ownerRepo, releaseId, token, fetchImpl);
  const byName = new Map();
  for (const a of remoteAssets) {
    if (byName.has(a.name)) {
      throw new Error(`Duplicate asset found in draft release: ${a.name}`);
    }
    byName.set(a.name, a);
  }

  fs.mkdirSync(verifyDir, { recursive: true });
  const downloadedHashes = new Map();
  let downloadedApkPath = null;

  for (const expected of expectedAssets) {
    const remote = byName.get(expected.name);
    if (!remote) {
      throw new Error(`Missing uploaded asset in draft release: ${expected.name}`);
    }
    if (remote.state && remote.state !== "uploaded") {
      throw new Error(`Asset ${expected.name} has invalid state '${remote.state}'.`);
    }
    if (remote.size !== expected.sizeBytes) {
      throw new Error(
        `Asset size mismatch on GitHub for ${expected.name}: expected ${expected.sizeBytes}, got ${remote.size}`,
      );
    }

    const dlResp = await fetchImpl(remote.url, {
      method: "GET",
      headers: {
        Accept: "application/octet-stream",
        Authorization: `Bearer ${token}`,
        "User-Agent": "cuyax-official-release-orchestrator",
      },
    });
    if (!dlResp.ok) {
      throw new Error(
        `Failed downloading draft asset ${expected.name} for parity check (HTTP ${dlResp.status}).`,
      );
    }
    const buf = Buffer.from(await dlResp.arrayBuffer());
    if (buf.length !== expected.sizeBytes) {
      throw new Error(
        `Downloaded asset byte count mismatch for ${expected.name}: expected ${expected.sizeBytes}, got ${buf.length}`,
      );
    }
    const localVerifyPath = path.join(verifyDir, expected.name);
    fs.writeFileSync(localVerifyPath, buf);

    const actualSha256 = crypto.createHash("sha256").update(buf).digest("hex").toLowerCase();
    if (actualSha256 !== expected.sha256) {
      throw new Error(
        `Downloaded asset SHA-256 mismatch for ${expected.name}: expected ${expected.sha256}, got ${actualSha256}`,
      );
    }
    downloadedHashes.set(expected.name, actualSha256);
    if (expected.name === apkFileName) {
      downloadedApkPath = localVerifyPath;
    }
  }

  const sumsPath = path.join(verifyDir, "SHA256SUMS.txt");
  if (!fs.existsSync(sumsPath)) {
    throw new Error("SHA256SUMS.txt missing from verified draft assets");
  }
  const sumsMap = parseSha256Sums(fs.readFileSync(sumsPath, "utf8"));
  for (const expected of expectedAssets) {
    if (expected.isChecksumFile) continue;
    if (sumsMap.get(expected.name) !== downloadedHashes.get(expected.name)) {
      throw new Error(
        `SHA256SUMS.txt mismatch for ${expected.name}: file has ${sumsMap.get(expected.name)}, actual uploaded asset is ${downloadedHashes.get(expected.name)}`,
      );
    }
  }

  if (!downloadedApkPath) {
    throw new Error(`Expected APK ${apkFileName} was not downloaded for signature verification`);
  }
  verifyApkSignatureFn(downloadedApkPath, expectedCertSha256);

  return {
    ok: true,
    verifiedCount: expectedAssets.length,
    apkSha256: downloadedHashes.get(apkFileName),
  };
}

export async function publishDraftRelease({
  ownerRepo = "itsmecuya/CUYAX",
  releaseId,
  tag,
  token,
  fetchImpl = globalThis.fetch,
}) {
  const pubResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/releases/tags/${encodeURIComponent(tag)}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (pubResp.status === 200) {
    throw new Error(
      `Concurrent published release ${tag} appeared on ${ownerRepo}; refusing to overwrite.`,
    );
  }
  const tagRefResp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/git/ref/tags/${encodeURIComponent(tag)}`,
    { method: "GET", headers: ghHeaders(token) },
  );
  if (tagRefResp.status === 200) {
    throw new Error(
      `Concurrent git tag refs/tags/${tag} appeared on ${ownerRepo}; refusing to overwrite.`,
    );
  }

  const resp = await fetchImpl(
    `https://api.github.com/repos/${ownerRepo}/releases/${releaseId}`,
    {
      method: "PATCH",
      headers: ghHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify({ draft: false, prerelease: false }),
    },
  );
  if (!resp.ok) {
    const errText = await resp.text().catch(() => "");
    throw new Error(
      `Failed publishing draft release ${releaseId} on ${ownerRepo} (HTTP ${resp.status}: ${errText.slice(0, 200)}).`,
    );
  }
  const published = await resp.json();
  if (published.draft !== false || published.prerelease !== false || published.tag_name !== tag) {
    throw new Error(
      `Release ${releaseId} did not transition cleanly to public ${tag} (draft=${published.draft}).`,
    );
  }
  return {
    id: published.id,
    tag: published.tag_name,
    htmlUrl: published.html_url || `https://github.com/${ownerRepo}/releases/tag/${tag}`,
    draft: false,
  };
}

export async function dispatchDeveloperHubNotification({
  hubRepo = "itsmecuya/itsme-cuya-developer-hub",
  hubToken,
  tag,
  versionCode,
  apkSha256,
  apkUrl,
  releaseUrl,
  releasePublished,
  feedVerified,
  maxAttempts = 3,
  baseDelayMs = 1500,
  fetchImpl = globalThis.fetch,
  sleepImpl = defaultSleep,
}) {
  if (releasePublished !== true) {
    throw new Error("Refusing Developer Hub dispatch: public GitHub release is not published.");
  }
  if (feedVerified !== true) {
    throw new Error("Refusing Developer Hub dispatch: live latest.json feed is not published/verified.");
  }
  if (!hubToken) {
    throw new Error("Missing DEVELOPER_HUB_DISPATCH_TOKEN.");
  }

  const payload = {
    event_type: "product-release-published",
    client_payload: {
      product: "CUYAX",
      repository: "itsmecuya/CUYAX",
      tag,
      version_code: Number(versionCode),
      apk_url: apkUrl,
      apk_sha256: apkSha256,
      release_url: releaseUrl,
    },
  };

  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await fetchImpl(
        `https://api.github.com/repos/${hubRepo}/dispatches`,
        {
          method: "POST",
          headers: ghHeaders(hubToken, { "Content-Type": "application/json" }),
          body: JSON.stringify(payload),
        },
      );
      if (resp.ok) {
        return { ok: true, status: resp.status };
      }
      const hubErr = new Error(`Developer Hub dispatch failed (HTTP ${resp.status}).`);
      if (!isRetryableStatus(resp.status)) {
        hubErr.nonRetryable = true;
        throw hubErr;
      }
      lastErr = hubErr;
    } catch (err) {
      lastErr = err;
      if (err?.nonRetryable) {
        throw err;
      }
    }
    if (attempt < maxAttempts) {
      await sleepImpl(baseDelayMs * attempt);
    }
  }
  throw lastErr || new Error("Developer Hub dispatch failed.");
}

export async function publishReleaseLifecycle({
  ownerRepo = "itsmecuya/CUYAX",
  hubRepo = "itsmecuya/itsme-cuya-developer-hub",
  tag,
  releaseName,
  releaseNotesBody,
  assetsDir,
  expectedAssets,
  expectedCertSha256 = OFFICIAL_CERT_SHA256,
  apkFileName,
  apkUrl,
  apkSha256,
  versionCode,
  verifyDir,
  pubToken,
  hubToken,
  allowDraftRecovery = false,
  publishFeedAndDistFn,
  fetchImpl = globalThis.fetch,
  sleepImpl = defaultSleep,
  verifyApkSignatureFn = verifyApkCertificateWithTool,
}) {
  if (typeof publishFeedAndDistFn !== "function") {
    throw new Error("publishFeedAndDistFn callback is required.");
  }

  await verifyReleasePreconditions({
    ownerRepo,
    tag,
    token: pubToken,
    allowDraftRecovery,
    fetchImpl,
  });

  const draft = await createDraftRelease({
    ownerRepo,
    tag,
    name: releaseName,
    body: releaseNotesBody,
    token: pubToken,
    fetchImpl,
  });

  let releasePublished = false;
  try {
    await uploadAssetsWithRetry({
      ownerRepo,
      releaseId: draft.id,
      uploadUrl: draft.uploadUrl,
      assetsDir,
      expectedAssets,
      token: pubToken,
      fetchImpl,
      sleepImpl,
    });

    await verifyDraftReleaseAssetsAndChecksums({
      ownerRepo,
      releaseId: draft.id,
      expectedAssets,
      expectedCertSha256,
      apkFileName,
      verifyDir,
      token: pubToken,
      fetchImpl,
      verifyApkSignatureFn,
    });

    await publishDraftRelease({
      ownerRepo,
      releaseId: draft.id,
      tag,
      token: pubToken,
      fetchImpl,
    });
    releasePublished = true;
  } catch (err) {
    if (!releasePublished) {
      try {
        await cleanupDraftRelease({
          ownerRepo,
          releaseId: draft.id,
          tag,
          token: pubToken,
          fetchImpl,
        });
      } catch (cleanupErr) {
        console.error(`[CUYAX] Draft cleanup warning: ${cleanupErr.message}`);
      }
    }
    throw err;
  }

  const feedResult = await publishFeedAndDistFn({
    releaseId: draft.id,
    tag,
    releaseUrl: `https://github.com/${ownerRepo}/releases/tag/${tag}`,
  });
  if (!feedResult || feedResult.feedVerified !== true) {
    throw new Error("Feed publication/verification did not complete cleanly; aborting Developer Hub dispatch.");
  }

  const hubResult = await dispatchDeveloperHubNotification({
    hubRepo,
    hubToken,
    tag,
    versionCode,
    apkSha256,
    apkUrl,
    releaseUrl: `https://github.com/${ownerRepo}/releases/tag/${tag}`,
    releasePublished: true,
    feedVerified: true,
    fetchImpl,
    sleepImpl,
  });

  return {
    draftId: draft.id,
    releasePublished: true,
    feedVerified: true,
    hubDispatched: hubResult.ok,
  };
}

const isMainEntry = (() => {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

async function runCli() {
  const args = process.argv.slice(2);
  const subcommand = args[0] && !args[0].startsWith("--") ? args[0] : "stage";
  const getArg = (flag, fallback = "") => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] !== undefined ? args[idx + 1] : fallback;
  };

  if (subcommand === "preflight-check") {
    const tag = getArg("--tag");
    const ownerRepo = getArg("--repo", "itsmecuya/CUYAX");
    const allowDraftRecovery = getArg("--recover-draft", "false") === "true";
    const pubToken = process.env.CUYAX_PUBLICATION_TOKEN || "";
    const res = await verifyReleasePreconditions({
      ownerRepo,
      tag,
      token: pubToken,
      allowDraftRecovery,
    });
    console.log(JSON.stringify(res));
    return;
  }

  if (subcommand === "publish-draft-release") {
    const ownerRepo = getArg("--repo", "itsmecuya/CUYAX");
    const assetsManifestPath = path.resolve(rootDir, getArg("--assets-manifest"));
    const assetsDir = path.resolve(rootDir, getArg("--release-stage"));
    const notesPath = path.resolve(rootDir, getArg("--release-notes"));
    const verifyDir = path.resolve(rootDir, getArg("--verify-dir"));
    const allowDraftRecovery = getArg("--recover-draft", "false") === "true";
    const pubToken = process.env.CUYAX_PUBLICATION_TOKEN || "";

    const manifest = JSON.parse(fs.readFileSync(assetsManifestPath, "utf8"));
    const notesBody = fs.readFileSync(notesPath, "utf8");

    await verifyReleasePreconditions({
      ownerRepo,
      tag: manifest.tag,
      token: pubToken,
      allowDraftRecovery,
    });

    const draft = await createDraftRelease({
      ownerRepo,
      tag: manifest.tag,
      name: `CUYAX ${manifest.tag} (Build ${manifest.versionCode})`,
      body: notesBody,
      token: pubToken,
    });

    let releasePublished = false;
    try {
      await uploadAssetsWithRetry({
        ownerRepo,
        releaseId: draft.id,
        uploadUrl: draft.uploadUrl,
        assetsDir,
        expectedAssets: manifest.expectedAssets,
        token: pubToken,
      });

      const verified = await verifyDraftReleaseAssetsAndChecksums({
        ownerRepo,
        releaseId: draft.id,
        expectedAssets: manifest.expectedAssets,
        expectedCertSha256: manifest.signingCertSha256,
        apkFileName: manifest.apkFileName,
        verifyDir,
        token: pubToken,
      });

      const published = await publishDraftRelease({
        ownerRepo,
        releaseId: draft.id,
        tag: manifest.tag,
        token: pubToken,
      });
      releasePublished = true;
      console.log(JSON.stringify({ ...published, verified }));
    } catch (err) {
      if (!releasePublished) {
        try {
          await cleanupDraftRelease({
            ownerRepo,
            releaseId: draft.id,
            tag: manifest.tag,
            token: pubToken,
          });
        } catch (cleanupErr) {
          console.error(`::warning::Draft cleanup failed for ${draft.id}: ${cleanupErr.message}`);
        }
      }
      throw err;
    }
    return;
  }

  if (subcommand === "dispatch-hub") {
    const hubToken = process.env.DEVELOPER_HUB_DISPATCH_TOKEN || "";
    const res = await dispatchDeveloperHubNotification({
      hubRepo: getArg("--hub-repo", "itsmecuya/itsme-cuya-developer-hub"),
      hubToken,
      tag: getArg("--tag"),
      versionCode: Number(getArg("--version-code")),
      apkSha256: getArg("--apk-sha256"),
      apkUrl: getArg("--apk-url"),
      releaseUrl: getArg("--release-url"),
      releasePublished: getArg("--release-published") === "true",
      feedVerified: getArg("--feed-verified") === "true",
    });
    console.log(JSON.stringify(res));
    return;
  }

  const assetsManifestArg = getArg("--assets-manifest", "");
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
    assetsManifestPath: assetsManifestArg ? path.resolve(rootDir, assetsManifestArg) : undefined,
    publishedAt: getArg("--published-at", new Date().toISOString().replace(/\.\d{3}Z$/, "Z")),
  });
  console.log(JSON.stringify(result, null, 2));
}

if (isMainEntry) {
  runCli().catch((err) => {
    console.error(`::error::${err.message}`);
    process.exit(1);
  });
}
