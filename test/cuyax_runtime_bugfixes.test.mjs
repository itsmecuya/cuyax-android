import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("Running CUYAX runtime bugfix, landing decoupling & notice regression tests...");

const rootDir = process.cwd();
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), "utf8");

// 1. gallery.js: cleanPath defined before audio.onerror + video thumb finish callback
const galleryJs = read("public/js/modules/gallery.js");
assert.match(
  galleryJs,
  /function renderAudioInViewer\b[\s\S]*?let cleanPath\s*=[\s\S]*?audio\.onerror\s*=\s*async/,
  "gallery.js renderAudioInViewer must define cleanPath before audio.onerror references it",
);
assert.match(
  galleryJs,
  /extractCanvasThumb\(mediaUrl,\s*\(dataUrl\)\s*=>\s*\{[\s\S]*?finishThumb\(\);/,
  "gallery.js loadVideoThumbnailAsync must call finishThumb inside extractCanvasThumb callback",
);

// 2. download.js: chunked PDF base64 conversion (no byte-by-byte reduce concatenation)
const downloadJs = read("public/js/modules/download.js");
assert.ok(
  !downloadJs.includes("pdfBuffer.reduce(") &&
    downloadJs.includes("bytes.subarray(offset, offset + chunkSize)"),
  "download.js must encode PDF buffers in chunks rather than quadratic reduce string concatenation",
);

// 3. nativeDownload.js: web fallback preserves generated filename in <a download>
const nativeDownloadJs = read("public/js/ui/nativeDownload.js");
assert.ok(
  !nativeDownloadJs.includes('a.download = "";') &&
    nativeDownloadJs.includes('a.download = fileName || "CUYAX_Media";'),
  "nativeDownload.js web fallback anchor must retain generated fileName",
);

// 4. share.js: default download folder uses Download/CUYAX
const shareJs = read("public/js/share.js");
assert.ok(
  !shareJs.includes('localStorage.getItem("mori_download_path") || "CUYAX"') &&
    shareJs.includes('base = "Download/CUYAX";'),
  "share.js getFolderForPlatform must default empty or legacy paths to Download/CUYAX",
);

// 5. player.js: conditional loading spinner on local media & consolidated loadedmetadata handler
const playerJs = read("public/js/components/player.js");
assert.match(
  playerJs,
  /if\s*\(!isLocal\s*\|\|\s*!video\.src\)\s*\{\s*playerContainer\.classList\.add\("mori-loading"\);\s*\}/,
  "player.js must not re-add mori-loading when local video.src is already assigned",
);
const loadedMetadataMatches = playerJs.match(/video\.onloadedmetadata\s*=/g) || [];
assert.equal(
  loadedMetadataMatches.length,
  1,
  "player.js must define video.onloadedmetadata once without overwriting removeLoading",
);
assert.match(
  playerJs,
  /video\.onloadedmetadata\s*=\s*\(\)\s*=>\s*\{\s*removeLoading\(\);\s*updateProgress\(\);/,
  "player.js video.onloadedmetadata must invoke removeLoading() and updateProgress()",
);

// 6. result.js: originalUrl fallback and blob URL cleanup on web PDF export
const resultJs = read("public/js/ui/result.js");
assert.match(
  resultJs,
  /const sourceLink\s*=\s*originalUrl\s*\|\|\s*urlInput\?\.value\s*\|\|\s*"";/,
  "result.js renderResult must prefer originalUrl over urlInput?.value",
);
assert.match(
  resultJs,
  /setTimeout\(\(\)\s*=>\s*URL\.revokeObjectURL\(blobUrl\),\s*10000\)/,
  "result.js web PDF export fallback must revoke temporary blob URLs",
);

// 7. storageHelper.js: media-scanner native calls isolated in try/catch after writeFile succeeds
const storageHelperJs = read("public/js/modules/tools/storageHelper.js");
assert.match(
  storageHelperJs,
  /if\s*\(shouldSaveToPhotos\)\s*\{\s*try\s*\{[\s\S]*?saveToCameraRoll[\s\S]*?scanMediaFile[\s\S]*?\}\s*catch\s*\(_\)\s*\{\s*\}\s*\}/,
  "storageHelper.js must isolate saveToCameraRoll/scanMediaFile in try/catch",
);

// 8. tools/index.js: PDF-to-Image records normalized IMAGE history type
const toolsIndexJs = read("public/js/modules/tools/index.js");
assert.ok(
  !toolsIndexJs.includes('type: "Image"'),
  "tools/index.js must use normalized uppercase type IMAGE",
);

// 9. landing/: decoupled from coflyn/Mori, no Vercel Analytics tracker, valid asset URLs & theme-color
const landingHtml = read("landing/index.html");
assert.ok(
  landingHtml.includes('<meta name="theme-color" content="#0b090d" />') &&
    !landingHtml.includes("CUYAXassets/") &&
    !landingHtml.includes("/_vercel/insights/script.js") &&
    !landingHtml.includes("AltStore or TrollStore"),
  "landing/index.html must use CUYAX theme-color, valid asset paths, zero analytics, and honest distribution copy",
);

const landingJs = read("landing/js/main.js");
assert.ok(
  !landingJs.includes("coflyn/Mori") &&
    !landingJs.includes("@coflyn/") &&
    !landingJs.includes("Mori v") &&
    !landingJs.includes("Download Mori") &&
    !landingJs.includes("Run Mori CLI") &&
    landingJs.includes("itsme-cuya/CUYAX"),
  "landing/js/main.js must target itsme-cuya/CUYAX with CUYAX branding",
);

const robotsTxt = read("landing/robots.txt");
const sitemapXml = read("landing/sitemap.xml");
assert.ok(
  !robotsTxt.includes("getmori.vercel.app") &&
    !sitemapXml.includes("getmori.vercel.app"),
  "landing SEO metadata must not reference upstream getmori.vercel.app",
);

// 10. Third-party notices and license audit completeness
const noticesMd = read("THIRD_PARTY_NOTICES.md");
assert.ok(
  noticesMd.includes("GPL-3.0-or-later") &&
    noticesMd.includes("MPL-2.0") &&
    noticesMd.includes("pdf-lib") &&
    noticesMd.includes("pdfjs-dist") &&
    noticesMd.includes("coflyn/Mori"),
  "THIRD_PARTY_NOTICES.md must document upstream GPL-3.0 lineage, MPL-2.0 backport, and vendored libraries",
);

const licenseAuditMd = read("LICENSE_AUDIT.md");
assert.ok(
  licenseAuditMd.includes("THIRD_PARTY_NOTICES.md") &&
    licenseAuditMd.includes("GHSA-vx5f-vmr6-32wf"),
  "LICENSE_AUDIT.md must record consolidated notices and isolated audit results",
);

console.log("All CUYAX runtime bugfix, landing decoupling & notice regression tests passed!");
