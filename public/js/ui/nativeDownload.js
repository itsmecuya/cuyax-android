import { translations, t } from "../i18n/index.js";
import {
  showToast,
  Filesystem,
  requestWakeLock,
  releaseWakeLock,
  checkWifiOnlyGuard,
  normalizePathInput,
} from "../utils/index.js";
import { currentLang } from "../modules/core.js";
import {
  resolveExtension,
  sanitizeTitle,
  generateFileName,
  detectPlatformFolder,
  resolveUniqueFileName,
} from "../downloader/filename.js";
import { cleanDownloadUrl, buildDownloadHeaders } from "../downloader/headers.js";
import { needsAsyncResolving, resolveDownloadUrl } from "../downloader/resolver.js";
import { saveToStorage } from "../downloader/storage.js";
import { handlePostDownload } from "../downloader/postProcess.js";
import {
  downloadQueue,
  computeEtaSeconds,
  formatEta,
  formatBytesCompact,
} from "../downloader/queueManager.js";
import { downloadBubble } from "./downloadBubble.js";
import { recordDiagError } from "../modules/settings/diagnostics.js";

export function formatFriendlyDownloadError(err) {
  const raw = String(err?.message || err || "");
  if (/HTTP (401|403|410)/i.test(raw) || /expired|rejected/i.test(raw)) {
    return t("dl-error-expired");
  }
  if (/HTTP 429/i.test(raw) || /rate.?limit/i.test(raw)) {
    return t("dl-error-ratelimit");
  }
  if (/text\/html|HTML error page/i.test(raw)) {
    return t("dl-error-html");
  }
  if (/network|timeout|connection|failed to fetch|abort/i.test(raw)) {
    return t("toast-connection-lost");
  }
  return raw || t("toast-download-failed");
}

export function cancelCurrentDownload() {
  window._moriDownloadCancelled = true;
  downloadQueue.cancelAll();
  // Dispatch event so history spinner can be cleared
  window.dispatchEvent(new CustomEvent("mori_download_cancelled"));
}

// Expose globally so cancellation can be called from anywhere
window._moriCancelDownload = cancelCurrentDownload;

// Register default executor for resumed / retried persisted queue tasks
downloadBubble.setDefaultExecutor(async (task) => {
  if (!task?.url) return;
  await startNativeDownload(
    task.url,
    task.type || "MP4",
    task.title || "CUYAX Media",
    null,
    task.sourceUrl || task.url,
    true,
    { ...(task.meta || {}), existingQueueId: task.id },
  );
});

function handleCancelCleanup(btn, originalContent, progressContainer) {
  if (btn) {
    btn.disabled = false;
    btn.innerHTML = originalContent;
  }
  if (progressContainer) progressContainer.classList.add("hidden");
}

function formatBytes(bytes) {
  return formatBytesCompact(bytes);
}

function detectPlatformLabel(sourceUrl, url) {
  const src = (sourceUrl || url || "").toLowerCase();
  if (src.includes("tiktok")) return "TikTok";
  if (src.includes("instagram")) return "Instagram";
  if (src.includes("youtube")) return "YouTube";
  if (src.includes("twitter") || /(?:^|[/.])x\.com(?:[/?#:]|$)/i.test(src))
    return "Twitter";
  if (src.includes("facebook")) return "Facebook";
  if (src.includes("pinterest")) return "Pinterest";
  if (src.includes("douyin")) return "Douyin";
  if (src.includes("bilibili") || src.includes("b23.tv")) return "Bilibili";
  if (src.includes("spotify")) return "Spotify";
  if (src.includes("bandcamp")) return "Bandcamp";
  if (src.includes("pixiv") || src.includes("pximg")) return "Pixiv";
  if (src.includes("xiaohongshu") || src.includes("rednote"))
    return "RedNote";
  if (src.includes("threads")) return "Threads";
  if (src.includes("reddit") || src.includes("redd.it")) return "Reddit";
  if (src.includes("soundcloud")) return "SoundCloud";
  if (src.includes("weibo")) return "Weibo";
  if (
    src.includes("terabox") ||
    src.includes("1024tera") ||
    src.includes("nephobox") ||
    src.includes("4funbox") ||
    src.includes("mirrobox") ||
    src.includes("momerybox") ||
    src.includes("tibibox")
  )
    return "TeraBox";
  if (src.includes("apple")) return "Apple Music";
  return "Media";
}

function formatProgressTelemetry(bytes, contentLength, speedBps) {
  const eta = computeEtaSeconds(bytes, contentLength, speedBps);
  const etaSuffix = eta && eta > 0 ? ` · ${formatEta(eta)}` : "";
  if (contentLength > 0) {
    const pct = Math.min(99, Math.floor((bytes / contentLength) * 100));
    return {
      pct,
      statusText: `${formatBytes(bytes)} / ${formatBytes(contentLength)} (${formatBytes(speedBps)}/s${etaSuffix})`,
      badgeText: `${pct}%`,
    };
  }
  if (bytes > 0) {
    return {
      pct: null,
      statusText: `${formatBytes(bytes)} (${formatBytes(speedBps)}/s)`,
      badgeText: formatBytes(bytes),
    };
  }
  return {
    pct: 0,
    statusText: t("status-downloading"),
    badgeText: null,
  };
}

async function fetchStreamToBlobWithProgress({
  fetchUrl,
  fileName,
  signal,
  onByteProgress,
}) {
  const resp = await fetch(fetchUrl, { signal });
  if (resp.status === 401 || resp.status === 403 || resp.status === 410) {
    throw new Error(`Download link expired or rejected (HTTP ${resp.status})`);
  }
  if (!resp.ok) {
    throw new Error(`Download failed (HTTP ${resp.status})`);
  }
  const cType = (resp.headers.get("content-type") || "").toLowerCase();
  if (cType.includes("text/html")) {
    throw new Error("Upstream returned an HTML error page instead of media");
  }
  const contentLength = Number(resp.headers.get("content-length") || 0);
  if (!resp.body || typeof resp.body.getReader !== "function") {
    const blob = await resp.blob();
    return { blob, fileName };
  }

  const reader = resp.body.getReader();
  const chunks = [];
  let bytesLoaded = 0;
  const startMs = Date.now();
  let lastEmitMs = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      bytesLoaded += value.byteLength;
      const now = Date.now();
      if (now - lastEmitMs >= 180) {
        lastEmitMs = now;
        const elapsedSec = Math.max(0.05, (now - startMs) / 1000);
        const speedBps = bytesLoaded / elapsedSec;
        onByteProgress?.(bytesLoaded, contentLength, speedBps);
      }
    }
  }
  const elapsedSec = Math.max(0.05, (Date.now() - startMs) / 1000);
  onByteProgress?.(bytesLoaded, contentLength || bytesLoaded, bytesLoaded / elapsedSec);
  return {
    blob: new Blob(chunks, { type: cType || "application/octet-stream" }),
    fileName,
  };
}

export async function startNativeDownload(
  url,
  type,
  title,
  btn,
  sourceUrl,
  resetCancelFlag = true,
  meta = {},
) {
  if (!url || typeof url !== "string" || !url.trim()) {
    showToast(
      (translations[currentLang]?.["label-error"] || "Error") +
        ": Invalid download link",
    );
    return { success: false, error: "Invalid download link" };
  }

  if (!(await checkWifiOnlyGuard())) {
    return { success: false, error: "Wifi only guard" };
  }

  if (
    url.startsWith("file://") ||
    url.includes("_capacitor_file_") ||
    url.startsWith("content://")
  ) {
    showToast(t("toast-already-local"));
    return { success: true, skipped: true };
  }

  if (!meta?.existingQueueId && downloadQueue.hasActiveDuplicate(url, type)) {
    showToast(t("toast-duplicate-skipped"));
    return { success: true, skipped: true };
  }

  if (localStorage.getItem("mori_skip_duplicate") === "true") {
    try {
      const targetCheck = (sourceUrl || url).trim().replace(/\/+$/, "");
      const hist = JSON.parse(localStorage.getItem("mori_history") || "[]");
      const dup = Array.isArray(hist)
        ? hist.find(
            (h) =>
              typeof h?.url === "string" &&
              h.url.trim().replace(/\/+$/, "") === targetCheck,
          )
        : null;
      if (dup) {
        let existsOnDisk = !Filesystem;
        const candidatePath =
          dup.localPath ||
          (Array.isArray(dup.localFiles) && dup.localFiles[0]?.path) ||
          "";
        if (Filesystem && candidatePath) {
          const dirs = ["EXTERNAL_STORAGE", "DOCUMENTS", "EXTERNAL"];
          for (const d of dirs) {
            const st = await Filesystem.stat({
              path: candidatePath,
              directory: d,
            }).catch(() => null);
            if (st) {
              existsOnDisk = true;
              break;
            }
          }
        }
        if (existsOnDisk) {
          showToast(t("toast-duplicate-skipped"));
          return { success: true, skipped: true };
        }
      }
    } catch (_) {}
  }

  if (resetCancelFlag) {
    window._moriDownloadCancelled = false;
  }
  if (window._moriDownloadCancelled) {
    return { success: false, error: "Cancelled" };
  }

  const platformLabel = detectPlatformLabel(sourceUrl, url);
  let effectiveTitle = title || "CUYAX Media";
  const dlId =
    meta?.existingQueueId ||
    `dl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const initialStatus =
    downloadQueue.getRunningCount() >= downloadQueue._getMaxConcurrent()
      ? "queued"
      : "downloading";

  const { signal: taskSignal } = downloadQueue.registerTask({
    id: dlId,
    url,
    sourceUrl: sourceUrl || url,
    type,
    title: effectiveTitle,
    platform: platformLabel,
    meta,
    initialStatus,
    runner: async () =>
      startNativeDownload(url, type, effectiveTitle, btn, sourceUrl, true, {
        ...meta,
        existingQueueId: dlId,
      }),
  });

  // Web Preview / Browser download path (!Filesystem) with real progress + pause/cancel
  if (!Filesystem) {
    let itemPaused = false;
    let itemCancelled = false;
    let countedActive = false;
    const originalContent = btn ? btn.innerHTML : "";
    const progressBar = document.getElementById("progressBar");
    const progressContainer = document.getElementById("progressContainer");

    downloadBubble.addDownload({
      id: dlId,
      title: effectiveTitle,
      platform: platformLabel,
      type,
      state: initialStatus,
      onPause: () => {
        itemPaused = true;
        downloadQueue.pauseTask(dlId);
      },
      onResume: () => {
        downloadQueue.resumeTask(dlId);
      },
      onPromote: () => {
        downloadQueue.promoteTask(dlId);
      },
      onCancel: () => {
        itemCancelled = true;
        downloadQueue.cancelTask(dlId);
      },
    });

    try {
      if (initialStatus === "queued") {
        downloadBubble.setQueued(dlId);
      }
      await downloadQueue.acquireSlot(dlId, taskSignal);
      if (itemPaused || itemCancelled || taskSignal.aborted) {
        if (itemPaused) {
          downloadBubble.pauseDownload(dlId);
          return { success: false, paused: true, error: "Paused" };
        }
        downloadBubble.cancelDownload(dlId);
        downloadQueue.cancelTask(dlId);
        return { success: false, error: "Cancelled" };
      }
      downloadBubble.resumeDownload(dlId);

      window._moriActiveDownloadsCount =
        (window._moriActiveDownloadsCount || 0) + 1;
      countedActive = true;
      window.dispatchEvent(
        new CustomEvent("mori_download_started", {
          detail: { url: sourceUrl || url },
        }),
      );
      let actualDownloadUrl = url;
      if (needsAsyncResolving(url)) {
        const resolved = await resolveDownloadUrl({
          url,
          btn,
          updateProgress: (p, txt) => {
            downloadBubble.updateProgress(dlId, p || 0, txt);
            downloadQueue.updateTaskProgress(dlId, {
              progress: p || 0,
              statusText: txt,
            });
          },
          checkCancelled: () =>
            Boolean(
              window._moriDownloadCancelled ||
                itemCancelled ||
                itemPaused ||
                taskSignal.aborted,
            ),
        });
        if (resolved?.cancelled || itemCancelled || itemPaused) {
          if (!itemPaused) {
            downloadBubble.cancelDownload(dlId);
            downloadQueue.cancelTask(dlId);
          }
          return { success: false, error: itemPaused ? "Paused" : "Cancelled" };
        }
        if (resolved?.url) actualDownloadUrl = resolved.url;
      }

      actualDownloadUrl = cleanDownloadUrl(actualDownloadUrl);
      const ext = resolveExtension(type, actualDownloadUrl);
      const sanitizedTitle = sanitizeTitle(title, type);
      const fileName = generateFileName(
        sanitizedTitle,
        ext,
        sourceUrl,
        actualDownloadUrl,
        type,
      );

      if (
        !actualDownloadUrl.startsWith("blob:") &&
        !actualDownloadUrl.startsWith("data:")
      ) {
        const onByteProgress = (bytes, contentLength, speedBps) => {
          const telemetry = formatProgressTelemetry(bytes, contentLength, speedBps);
          const pct =
            telemetry.pct !== null
              ? telemetry.pct
              : Math.min(94, Math.round(10 + bytes / (1024 * 1024)));
          if (progressBar) progressBar.style.width = `${pct}%`;
          downloadBubble.updateProgress(
            dlId,
            pct,
            telemetry.statusText,
            telemetry.badgeText,
          );
          downloadQueue.updateTaskProgress(dlId, {
            progress: pct,
            bytesLoaded: bytes,
            contentLength,
            speedBps,
            statusText: telemetry.statusText,
          });
        };

        let resultObj = null;
        try {
          resultObj = await fetchStreamToBlobWithProgress({
            fetchUrl: actualDownloadUrl,
            fileName,
            signal: taskSignal,
            onByteProgress,
          });
        } catch (directErr) {
          if (taskSignal.aborted || itemPaused || itemCancelled) {
            throw directErr;
          }
          const proxyUrl = `/api/download?url=${encodeURIComponent(actualDownloadUrl)}&filename=${encodeURIComponent(fileName)}${sourceUrl && /^https?:\/\//i.test(sourceUrl) ? `&referer=${encodeURIComponent(sourceUrl)}` : ""}`;
          resultObj = await fetchStreamToBlobWithProgress({
            fetchUrl: proxyUrl,
            fileName,
            signal: taskSignal,
            onByteProgress,
          });
        }

        const blobUrl = URL.createObjectURL(resultObj.blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = resultObj.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        downloadBubble.completeDownload(dlId, t("status-saved"));
        downloadQueue.markCompleted(dlId);
        handleCancelCleanup(btn, originalContent, progressContainer);
        return { success: true };
      }

      const a = document.createElement("a");
      a.href = actualDownloadUrl;
      a.download = fileName || "CUYAX_Media";
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      downloadBubble.completeDownload(dlId, t("status-saved"));
      downloadQueue.markCompleted(dlId);
      return { success: true };
    } catch (webErr) {
      if (itemPaused || taskSignal.reason === "paused") {
        downloadBubble.pauseDownload(dlId);
        return { success: false, paused: true, error: "Paused" };
      }
      if (itemCancelled || window._moriDownloadCancelled || taskSignal.aborted) {
        downloadBubble.cancelDownload(dlId);
        downloadQueue.cancelTask(dlId);
        return { success: false, error: "Cancelled" };
      }
      const msg = formatFriendlyDownloadError(webErr);
      recordDiagError(platformLabel || "download", webErr);
      downloadQueue.markFailed(dlId, msg);
      downloadBubble.failDownload(dlId, msg, true);
      showToast(msg);
      return { success: false, error: msg };
    } finally {
      downloadQueue.releaseSlot(dlId);
      if (countedActive) {
        window._moriActiveDownloadsCount = Math.max(
          0,
          (window._moriActiveDownloadsCount || 1) - 1,
        );
      }
      window.dispatchEvent(new CustomEvent("mori_download_ended"));
    }
  }

  let countedActive = false;

  const progressBar = document.getElementById("progressBar");
  const progressContainer = document.getElementById("progressContainer");
  const originalContent = btn ? btn.innerHTML : "";

  if (window.Capacitor?.getPlatform?.() === "android") {
    try {
      const status = await Filesystem.checkPermissions();
      if (status.publicStorage !== "granted") {
        await Filesystem.requestPermissions().catch(() => {});
      }
    } catch (e) {
      console.warn("Permission check failed", e);
    }
  }

  if (window._moriActiveSimInterval) {
    clearInterval(window._moriActiveSimInterval);
    window._moriActiveSimInterval = null;
  }

  const hideProgress = localStorage.getItem("mori_hide_progress") === "true";

  let itemCancelled = false;
  let itemPaused = false;
  let progressListener = null;
  let progressUrl = url;

  const onGlobalCancel = () => {
    itemCancelled = true;
    downloadQueue.cancelTask(dlId);
    handleCancelCleanup(btn, originalContent, progressContainer);
  };
  window.addEventListener("mori_download_cancelled", onGlobalCancel, {
    once: true,
  });

  downloadBubble.addDownload({
    id: dlId,
    title: effectiveTitle,
    platform: platformLabel,
    type: type,
    state: initialStatus,
    onPause: () => {
      itemPaused = true;
      downloadQueue.pauseTask(dlId);
      handleCancelCleanup(btn, originalContent, progressContainer);
    },
    onResume: () => {
      downloadQueue.resumeTask(dlId);
    },
    onPromote: () => {
      downloadQueue.promoteTask(dlId);
    },
    onCancel: () => {
      itemCancelled = true;
      downloadQueue.cancelTask(dlId);
    },
  });

  let currentProgressVal = 0;
  let lastNotifUpdate = 0;
  const updateProgress = (pct, statusText, badgeText = null) => {
    if (typeof pct === "number" && !isNaN(pct)) {
      const maxCap = pct >= 100 ? 100 : 99;
      const targetPct = Math.min(
        maxCap,
        Math.max(currentProgressVal, Math.round(pct)),
      );
      currentProgressVal = targetPct;
    }

    if (
      window.MoriMainBridge?.updateDownloadProgress &&
      !window._moriDownloadCancelled &&
      !itemCancelled &&
      !itemPaused
    ) {
      const now = Date.now();
      if (currentProgressVal >= 100 || now - lastNotifUpdate >= 600) {
        lastNotifUpdate = now;
        try {
          const activeCount = window._moriActiveDownloadsCount || 1;
          const notifTitle =
            activeCount > 1
              ? `${effectiveTitle} (${activeCount})`
              : effectiveTitle;
          window.MoriMainBridge.updateDownloadProgress(
            notifTitle,
            currentProgressVal > 0 ? currentProgressVal : -1,
            statusText || `${currentProgressVal}%`,
          );
        } catch (_) {}
      }
    }

    if (hideProgress) return;
    if (progressBar) progressBar.style.width = `${currentProgressVal}%`;
    downloadBubble.updateProgress(
      dlId,
      currentProgressVal,
      statusText,
      badgeText,
    );
    if (btn) {
      const b = btn.querySelector(".dl-badge");
      if (b) {
        if (currentProgressVal >= 100) {
          b.textContent = t("status-saved");
        } else if (badgeText) {
          b.textContent = badgeText;
        } else {
          b.textContent = `${currentProgressVal}%`;
        }
      }
    }
  };

  try {
    if (initialStatus === "queued") {
      downloadBubble.setQueued(dlId);
    }
    await downloadQueue.acquireSlot(dlId, taskSignal);
    if (itemPaused || itemCancelled || taskSignal.aborted) {
      if (itemPaused) {
        downloadBubble.pauseDownload(dlId);
        return { success: false, paused: true, error: "Paused" };
      }
      downloadBubble.cancelDownload(dlId);
      downloadQueue.cancelTask(dlId);
      handleCancelCleanup(btn, originalContent, progressContainer);
      return { success: false, error: "Cancelled" };
    }
    downloadBubble.resumeDownload(dlId);

    window._moriActiveDownloadUrl = sourceUrl || url;
    window._moriActiveDownloadsCount =
      (window._moriActiveDownloadsCount || 0) + 1;
    countedActive = true;
    window.dispatchEvent(
      new CustomEvent("mori_download_started", {
        detail: { url: sourceUrl || url },
      }),
    );

    if (btn) btn.disabled = true;
    if (progressContainer) progressContainer.classList.remove("hidden");
    updateProgress(0, t("status-downloading"));

    // Acquire Wake Lock & Start Native Foreground Service
    requestWakeLock();
    if (window.MoriMainBridge?.startDownloadService) {
      try {
        window.MoriMainBridge.startDownloadService(
          `Downloading ${platformLabel} ${type || ""}`,
        );
      } catch (e) {
        console.warn("Foreground service start error", e);
      }
    }

    const initialBadge = btn ? btn.querySelector(".dl-badge") : null;
    if (btn) {
      if (initialBadge) {
        initialBadge.textContent = "...";
      } else {
        btn.innerHTML =
          translations[currentLang]?.["btn-processing"] || "Processing...";
      }
    }

    let downloadStartTime = Date.now();
    let lastBytes = 0;
    let lastTime = downloadStartTime;
    let currentSpeedBps = 0;
    let lastDataTime = Date.now();

    const onRealProgress = (progress) => {
      if (!progress) return;
      if (window._moriDownloadCancelled || itemCancelled || itemPaused) return;
      if (progress.url && progress.url !== progressUrl) return;
      const bytes = Number(progress.bytes ?? progress.bytesWritten ?? 0);
      const contentLength = Number(progress.contentLength ?? 0);

      const now = Date.now();
      const timeDiff = (now - lastTime) / 1000;
      if (timeDiff >= 0.25) {
        if (bytes > lastBytes) {
          currentSpeedBps = (bytes - lastBytes) / timeDiff;
          lastBytes = bytes;
          lastDataTime = now;
        }
        lastTime = now;
      }

      const elapsedSec = (now - downloadStartTime) / 1000 || 0.001;
      const speed = currentSpeedBps > 0 ? currentSpeedBps : bytes / elapsedSec;

      const telemetry = formatProgressTelemetry(bytes, contentLength, speed);
      let pct = telemetry.pct ?? 0;
      let statusText = telemetry.statusText;
      const badgeText = telemetry.badgeText;

      if (contentLength <= 0 && bytes > 0) {
        const mb = bytes / (1024 * 1024);
        pct = Math.min(94, Math.round(15 + 79 * (mb / (mb + 80))));
      }

      if (bytes > 0 && now - lastDataTime > 12000) {
        statusText = `${formatBytes(bytes)} (Stalled...)`;
      }

      downloadQueue.updateTaskProgress(dlId, {
        progress: pct,
        bytesLoaded: bytes,
        contentLength,
        speedBps: speed,
        statusText,
      });
      updateProgress(pct, statusText, badgeText);
    };

    // Listen for real progress if Filesystem exists
    if (Filesystem?.addListener) {
      try {
        progressListener = await Filesystem.addListener(
          "progress",
          onRealProgress,
        );
      } catch (e) {
        console.warn("Could not attach Filesystem progress listener:", e);
      }
    }

    const ext = resolveExtension(type, url);
    const cleanTypeLabel = (type || "")
      .replace(/\s*\[(MP3|MP4|JPG|PNG|WEBP)\]/gi, "")
      .trim();
    const isTrackType = /^\d+\.\s+/.test(cleanTypeLabel);
    if (isTrackType) {
      effectiveTitle =
        cleanTypeLabel.replace(/^\d+\.\s+/, "").trim() || cleanTypeLabel;
    }

    const sanitizedTitle = sanitizeTitle(title, type);
    let fileName = generateFileName(
      sanitizedTitle,
      ext,
      sourceUrl,
      url,
      type,
    );

    const isAudio = /mp3|audio|128k|48k|m4a|wav|flac/i.test(type);
    const rawVideoFolder = (localStorage.getItem("mori_download_path") || "").trim();
    const rawMusicFolder = (localStorage.getItem("mori_music_path") || "").trim();

    const isAndroid = window.Capacitor?.getPlatform?.() === "android";
    const hasAllFiles = isAndroid && window.MoriMainBridge?.hasAllFilesPermission
      ? window.MoriMainBridge.hasAllFilesPermission()
      : true;

    const defaultVideoFolder = "Download/CUYAX";
    const defaultMusicFolder = isAndroid ? "Download/CUYAX/Music" : "Music/CUYAX";

    let targetFolder = isAudio
      ? (rawMusicFolder || defaultMusicFolder)
      : (rawVideoFolder || defaultVideoFolder);

    if (targetFolder === "CUYAX") {
      targetFolder = defaultVideoFolder;
    } else if (targetFolder === "CUYAX/Music") {
      targetFolder = defaultMusicFolder;
    }

    targetFolder =
      normalizePathInput(targetFolder) ||
      (isAudio ? defaultMusicFolder : defaultVideoFolder);

    if (isAndroid && !hasAllFiles) {
      if (!targetFolder.toLowerCase().startsWith("download")) {
        targetFolder = isAudio ? "Download/CUYAX/Music" : "Download/CUYAX";
      }
    }

    let fullPath = targetFolder;

    if (localStorage.getItem("mori_auto_folder") !== "false") {
      const platformFolder = detectPlatformFolder(sourceUrl, url);
      fullPath = `${fullPath}/${platformFolder}`;
    }

    const directoriesToTry = ["EXTERNAL_STORAGE", "DOCUMENTS", "EXTERNAL"];

    if (Filesystem) {
      for (const dir of directoriesToTry) {
        await Filesystem.mkdir({
          path: fullPath,
          directory: dir,
          recursive: true,
        }).catch((e) => {
          console.warn(`Mkdir on ${dir} failed or exists:`, e);
        });
      }

      const uniqueRes = await resolveUniqueFileName(
        fullPath,
        fileName,
        ext,
        directoriesToTry,
        Filesystem,
        btn,
      );
      if (uniqueRes.skipped) {
        downloadBubble.completeDownload(dlId, t("status-saved"));
        downloadQueue.markCompleted(dlId);
        return {
          success: true,
          skipped: true,
          path: uniqueRes.path,
        };
      }
      fileName = uniqueRes.fileName;
    }

    const checkCancelled = () =>
      Boolean(
        window._moriDownloadCancelled ||
          itemCancelled ||
          itemPaused ||
          taskSignal.aborted,
      );

    if (checkCancelled()) {
      if (itemPaused) {
        downloadBubble.pauseDownload(dlId);
        return { success: false, paused: true, error: "Paused" };
      }
      downloadBubble.cancelDownload(dlId);
      downloadQueue.cancelTask(dlId);
      handleCancelCleanup(btn, originalContent, progressContainer);
      return { success: false, error: "Cancelled" };
    }

    let actualDownloadUrl = url;
    if (needsAsyncResolving(url)) {
      const resolveRes = await resolveDownloadUrl({
        url,
        btn,
        updateProgress,
        checkCancelled,
      });
      if (resolveRes.cancelled || checkCancelled()) {
        if (itemPaused) {
          downloadBubble.pauseDownload(dlId);
          return { success: false, paused: true, error: "Paused" };
        }
        downloadBubble.cancelDownload(dlId);
        downloadQueue.cancelTask(dlId);
        handleCancelCleanup(btn, originalContent, progressContainer);
        return { success: false, error: "Cancelled" };
      }
      actualDownloadUrl = resolveRes.url;
    }

    actualDownloadUrl = cleanDownloadUrl(actualDownloadUrl);
    progressUrl = actualDownloadUrl;
    const downloadHeaders = buildDownloadHeaders(
      actualDownloadUrl,
      sourceUrl,
      url,
      meta?.headers,
    );

    const { savedFile, successfulDir, cancelled } = await saveToStorage({
      actualDownloadUrl,
      fileName,
      fullPath,
      targetFolder,
      downloadHeaders,
      directoriesToTry,
      checkCancelled,
      abortSignal: taskSignal,
      onProgress: (pct) => updateProgress(pct),
      onSaving: () => {
        const savingText =
          translations[currentLang]?.["label-saving"] || "Saving...";
        updateProgress(99, savingText, savingText);
      },
    });

    if (cancelled || checkCancelled()) {
      if (itemPaused) {
        downloadBubble.pauseDownload(dlId);
        return { success: false, paused: true, error: "Paused" };
      }
      downloadBubble.cancelDownload(dlId);
      downloadQueue.cancelTask(dlId);
      handleCancelCleanup(btn, originalContent, progressContainer);
      return { success: false, error: "Cancelled" };
    }

    if (window._moriActiveSimInterval) {
      clearInterval(window._moriActiveSimInterval);
      window._moriActiveSimInterval = null;
    }

    updateProgress(100, t("status-saved"));
    downloadBubble.completeDownload(dlId, t("status-saved"));
    downloadQueue.markCompleted(dlId);

    if (btn) {
      const b = btn.querySelector(".dl-badge");
      if (b) {
        b.textContent = t("status-saved");
        b.style.backgroundColor = "";
        b.style.color = "";
      } else {
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style="margin-right:8px"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg> ${t("status-saved")}`;
      }
    }

    const postRes = await handlePostDownload({
      savedFile,
      successfulDir,
      sourceUrl,
      url,
      effectiveTitle,
      fileName,
      targetFolder,
      btn,
      originalContent,
      progressContainer,
      meta,
    });
    return postRes;
  } catch (err) {
    if (itemPaused || taskSignal.reason === "paused") {
      downloadBubble.pauseDownload(dlId);
      return { success: false, paused: true, error: "Paused" };
    }
    if (itemCancelled || window._moriDownloadCancelled || taskSignal.aborted) {
      downloadBubble.cancelDownload(dlId);
      downloadQueue.cancelTask(dlId);
      handleCancelCleanup(btn, originalContent, progressContainer);
      return { success: false, error: "Cancelled" };
    }

    console.error("Download failed", err);
    recordDiagError(platformLabel || "download", err);
    if (window._moriActiveSimInterval) {
      clearInterval(window._moriActiveSimInterval);
      window._moriActiveSimInterval = null;
    }

    const errorMsg = formatFriendlyDownloadError(err);

    downloadQueue.markFailed(dlId, errorMsg);
    downloadBubble.failDownload(dlId, errorMsg, true);

    if (
      !window._moriPlaylistDownloading &&
      localStorage.getItem("mori_notifications") !== "false" &&
      window.MoriMainBridge?.showFailedNotification
    ) {
      try {
        window.MoriMainBridge.showFailedNotification(
          effectiveTitle || "Media",
          errorMsg,
        );
      } catch (_) {}
    }

    if (btn) {
      btn.disabled = false;
      const b = btn.querySelector(".dl-badge");
      if (b) {
        if (window._moriPlaylistDownloading) {
          b.textContent = t("status-failed");
          b.style.backgroundColor = "var(--color-danger, #ef4444)";
          b.style.color = "#ffffff";
        } else {
          b.textContent =
            translations[currentLang]?.["label-download"] || "Download";
        }
      } else {
        btn.innerHTML = originalContent;
      }
    }
    if (!window._moriPlaylistDownloading && progressContainer) {
      progressContainer.classList.add("hidden");
    }

    return {
      success: false,
      error: errorMsg,
    };
  } finally {
    downloadQueue.releaseSlot(dlId);
    if (countedActive) {
      window._moriActiveDownloadsCount = Math.max(
        0,
        (window._moriActiveDownloadsCount || 1) - 1,
      );
    }
    window._moriActiveDownloadUrl = null;
    window.dispatchEvent(new CustomEvent("mori_download_ended"));
    if (!window._moriPlaylistDownloading && window._moriActiveDownloadsCount === 0) {
      releaseWakeLock();
      if (window.MoriMainBridge?.stopDownloadService) {
        try {
          window.MoriMainBridge.stopDownloadService();
        } catch (_) {}
      }
    }
    if (window._moriActiveSimInterval) {
      clearInterval(window._moriActiveSimInterval);
      window._moriActiveSimInterval = null;
    }
    if (progressListener) {
      try {
        await progressListener.remove?.();
      } catch (_) {}
    }
    window.removeEventListener("mori_download_cancelled", onGlobalCancel);
  }
}
