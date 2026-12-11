// update.js — Official CUYAX verified auto-update engine, release cross-check & support links
import { translations, t } from "../i18n/index.js";
import { CapacitorHttp, Share, showToast } from "../utils/index.js";
import { showConfirm, showInfoModal } from "./modals.js";
import {
  APP_ID,
  APP_VERSION,
  APP_VERSION_CODE,
  UPDATE_MANIFEST_URL,
  UPDATE_CHECK_URL,
  REPO_URL,
  RELEASES_LATEST_URL,
  OFFICIAL_SIGNING_CERT_SHA256,
  checkUpdateBtn,
  currentLang,
  openExternalUrl,
  howToUseBtn,
  aboutAppBtn,
  shareAppBtn,
} from "./core.js";

export const UPDATE_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const LAST_CHECK_KEY = "cuyax_last_update_check_ts";
const SNOOZE_PREFIX = "cuyax_skip_update_code_";
export const SUPPORT_WHATSAPP_URL = "https://wa.me/628172300004";

const TRUSTED_ASSET_CDN_HOSTS = new Set([
  "objects.githubusercontent.com",
  "release-assets.githubusercontent.com",
  "github-releases.githubusercontent.com",
]);

function normalizeCertSha256(val) {
  return String(val || "")
    .trim()
    .replace(/:/g, "")
    .toUpperCase();
}

export function isTrustedReleaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname || "";

    if (host === "github.com") {
      return (
        path === "/itsmecuya/CUYAX" ||
        path.startsWith("/itsmecuya/CUYAX/")
      );
    }
    if (host === "api.github.com") {
      return path.startsWith("/repos/itsmecuya/CUYAX/");
    }
    if (host === "raw.githubusercontent.com") {
      return path.startsWith("/itsmecuya/cuyax/");
    }
    return TRUSTED_ASSET_CDN_HOSTS.has(host);
  } catch (_) {
    return false;
  }
}

export function isTrustedApkAssetUrl(rawUrl) {
  if (!isTrustedReleaseUrl(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (host === "github.com") {
      return parsed.pathname.startsWith("/itsmecuya/CUYAX/releases/download/");
    }
    return TRUSTED_ASSET_CDN_HOSTS.has(host);
  } catch (_) {
    return false;
  }
}

function getSafeReleaseUrl(rawUrl, fallback = RELEASES_LATEST_URL) {
  return isTrustedReleaseUrl(rawUrl) ? rawUrl.trim() : fallback;
}

export function isNewerVersion(latest, current) {
  if (!latest || !current) return false;
  const clean = (v) =>
    String(v)
      .trim()
      .replace(/^v/i, "")
      .split("-")[0]
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
  const l = clean(latest);
  const c = clean(current);
  for (let i = 0; i < Math.max(l.length, c.length); i++) {
    const numL = l[i] || 0;
    const numC = c[i] || 0;
    if (numL > numC) return true;
    if (numL < numC) return false;
  }
  return false;
}

export function validateUpdateManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    return { valid: false, reason: "invalid_object" };
  }
  if (manifest.appId !== APP_ID) {
    return { valid: false, reason: "app_id_mismatch" };
  }
  const versionCode = Number(manifest.versionCode);
  if (!Number.isInteger(versionCode) || versionCode <= 0) {
    return { valid: false, reason: "invalid_version_code" };
  }
  const versionName = String(manifest.versionName || "").trim().replace(/^v/i, "");
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(versionName)) {
    return { valid: false, reason: "invalid_version_name" };
  }
  const minSupported = manifest.minimumSupportedVersionCode !== undefined
    ? Number(manifest.minimumSupportedVersionCode)
    : 1;
  if (!Number.isInteger(minSupported) || minSupported < 1) {
    return { valid: false, reason: "invalid_min_supported_code" };
  }

  const certPin = normalizeCertSha256(manifest.signingCertSha256);
  if (certPin && certPin !== OFFICIAL_SIGNING_CERT_SHA256) {
    return { valid: false, reason: "signing_cert_mismatch" };
  }

  const rawApkUrl = typeof manifest.apkUrl === "string" ? manifest.apkUrl.trim() : "";
  const rawSha256 = typeof manifest.sha256 === "string" ? manifest.sha256.trim().toLowerCase() : "";
  let hasVerifiedBinary = false;

  if (rawApkUrl) {
    if (!isTrustedApkAssetUrl(rawApkUrl)) {
      return { valid: false, reason: "untrusted_apk_url" };
    }
    if (!/^[0-9a-f]{64}$/.test(rawSha256)) {
      return { valid: false, reason: "missing_apk_sha256" };
    }
    hasVerifiedBinary = true;
  }

  const notes = Array.isArray(manifest.releaseNotes)
    ? manifest.releaseNotes.map((line) => String(line || "").trim()).filter(Boolean)
    : typeof manifest.releaseNotes === "string"
      ? manifest.releaseNotes
          .split(/\r?\n/)
          .map((line) => line.replace(/^[-*+]\s+/, "").trim())
          .filter(Boolean)
      : [];

  return {
    valid: true,
    hasVerifiedBinary,
    manifest: {
      appId: APP_ID,
      versionName,
      versionCode,
      tag: String(manifest.tag || `v${versionName}`).trim(),
      apkUrl: hasVerifiedBinary ? rawApkUrl : "",
      sha256: hasVerifiedBinary ? rawSha256 : "",
      signingCertSha256: OFFICIAL_SIGNING_CERT_SHA256,
      minSdk: Number(manifest.minSdk) || 24,
      minimumSupportedVersionCode: minSupported,
      publishedAt: manifest.publishedAt ? String(manifest.publishedAt) : "",
      releaseUrl: getSafeReleaseUrl(manifest.releaseUrl, RELEASES_LATEST_URL),
      releaseNotes: notes,
    },
  };
}

export function compareUpdateAvailable(
  manifest,
  currentVersion = APP_VERSION,
  currentCode = APP_VERSION_CODE,
) {
  if (!manifest) return false;
  if (Number(manifest.versionCode) > Number(currentCode)) return true;
  if (Number(manifest.versionCode) < Number(currentCode)) return false;
  return isNewerVersion(manifest.versionName, currentVersion);
}

export function isUpdateSnoozed(versionCode, versionName = "") {
  try {
    if (localStorage.getItem(`${SNOOZE_PREFIX}${versionCode}`) === "true") {
      return true;
    }
    if (versionName && localStorage.getItem(`mori_skip_auto_update_v${versionName}`)) {
      return true;
    }
  } catch (_) {}
  return false;
}

export function markUpdateSnoozed(versionCode, versionName = "") {
  try {
    if (versionCode) {
      localStorage.setItem(`${SNOOZE_PREFIX}${versionCode}`, "true");
    }
    if (versionName) {
      localStorage.setItem(`mori_skip_auto_update_v${versionName}`, "true");
    }
  } catch (_) {}
}

export function shouldRunAutoCheck(now = Date.now()) {
  try {
    if (localStorage.getItem("mori_auto_update") === "false") return false;
    const raw = Number(localStorage.getItem(LAST_CHECK_KEY) || "0");
    if (raw > 0 && now - raw < UPDATE_COOLDOWN_MS) return false;
    return true;
  } catch (_) {
    return true;
  }
}

export function recordAutoCheckTimestamp(now = Date.now()) {
  try {
    localStorage.setItem(LAST_CHECK_KEY, String(now));
  } catch (_) {}
}

export async function parseReleaseResponse(res) {
  if (!res) throw new Error("Empty response");
  const status = typeof res.status === "number" ? res.status : 0;
  if (status === 404) {
    return { unavailable: true, status: 404 };
  }
  if ((typeof res.ok === "boolean" && !res.ok) || status >= 400) {
    throw new Error(`Update check failed (HTTP ${status || "error"})`);
  }
  if (typeof res.json === "function") {
    return await res.json();
  }
  return typeof res.data === "string" ? JSON.parse(res.data) : res.data;
}

async function fetchJsonSafely(url, acceptHeader = "application/json") {
  if (!isTrustedReleaseUrl(url)) {
    throw new Error("Untrusted update endpoint");
  }
  if (CapacitorHttp) {
    const res = await CapacitorHttp.get({
      url,
      headers: {
        Accept: acceptHeader,
        "User-Agent": "CUYAX-App",
      },
    });
    return parseReleaseResponse(res);
  }
  const res = await fetch(url, {
    headers: { Accept: acceptHeader },
  });
  return parseReleaseResponse(res);
}

function extractNotesFromMarkdown(raw) {
  const lines = String(raw || "").replace(/\r\n/g, "\n").split("\n");
  const items = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^#{1,6}\s+/.test(line) || /^[-*_]{3,}$/.test(line)) continue;
    const cleaned = line
      .replace(/^[-*+]\s+/, "")
      .replace(/^\d+\.\s+/, "")
      .replace(/[*_`#]/g, "")
      .trim();
    if (cleaned) items.push(cleaned);
  }
  return items.slice(0, 12);
}

async function fetchOfficialUpdateState() {
  const [manifestRes, releaseRes] = await Promise.allSettled([
    fetchJsonSafely(UPDATE_MANIFEST_URL, "application/json"),
    fetchJsonSafely(UPDATE_CHECK_URL, "application/vnd.github+json"),
  ]);

  let manifest = null;
  if (manifestRes.status === "fulfilled" && manifestRes.value && !manifestRes.value.unavailable) {
    const check = validateUpdateManifest(manifestRes.value);
    if (check.valid) {
      manifest = {
        ...check.manifest,
        hasVerifiedBinary: check.hasVerifiedBinary,
      };
    }
  }

  let releaseData = null;
  if (
    releaseRes.status === "fulfilled" &&
    releaseRes.value &&
    !releaseRes.value.unavailable &&
    !releaseRes.value.draft &&
    !releaseRes.value.prerelease
  ) {
    releaseData = releaseRes.value;
  }

  if (manifest) {
    if (releaseData) {
      manifest.releaseUrl = getSafeReleaseUrl(releaseData.html_url, manifest.releaseUrl);
      if (manifest.releaseNotes.length === 0 && releaseData.body) {
        manifest.releaseNotes = extractNotesFromMarkdown(releaseData.body);
      }
      if (!manifest.publishedAt && releaseData.published_at) {
        manifest.publishedAt = releaseData.published_at;
      }
    }
    return { unavailable: false, info: manifest };
  }

  if (releaseData) {
    const tag = String(releaseData.tag_name || "").trim();
    const versionName = tag.replace(/^v/i, "");
    if (/^\d+\.\d+\.\d+/.test(versionName)) {
      return {
        unavailable: false,
        info: {
          appId: APP_ID,
          versionName,
          versionCode: isNewerVersion(versionName, APP_VERSION)
            ? APP_VERSION_CODE + 1
            : APP_VERSION_CODE,
          tag: tag || `v${versionName}`,
          apkUrl: "",
          sha256: "",
          hasVerifiedBinary: false,
          signingCertSha256: OFFICIAL_SIGNING_CERT_SHA256,
          minSdk: 24,
          minimumSupportedVersionCode: APP_VERSION_CODE,
          publishedAt: releaseData.published_at || "",
          releaseUrl: getSafeReleaseUrl(releaseData.html_url, RELEASES_LATEST_URL),
          releaseNotes: extractNotesFromMarkdown(releaseData.body),
        },
      };
    }
  }

  const manifestUnavailable =
    manifestRes.status === "fulfilled" && manifestRes.value?.unavailable;
  const releaseUnavailable =
    releaseRes.status === "fulfilled" && releaseRes.value?.unavailable;
  if (manifestUnavailable || releaseUnavailable) {
    return { unavailable: true, status: 404 };
  }

  throw new Error("Unable to fetch update metadata");
}

function isBlockingOverlayVisible() {
  const ids = [
    "cuyaxSplash",
    "communityWelcomeOverlay",
    "guideOverlay",
    "confirmOverlay",
    "infoOverlay",
    "modalOverlay",
    "qrisZoomOverlay",
  ];
  return ids.some((id) => {
    const el = document.getElementById(id);
    return el && !el.classList.contains("hidden");
  });
}

let activeUpdateInfo = null;
let updateListenersBound = false;

function setUpdateModalProgress(stage, progress = 0, detail = "") {
  const wrap = document.getElementById("updateProgressWrap");
  const bar = document.getElementById("updateProgressBar");
  const statusEl = document.getElementById("updateProgressStatus");
  const primaryBtn = document.getElementById("updateNowBtn");
  const laterBtn = document.getElementById("updateLaterBtn");

  if (!wrap || !bar || !statusEl) return;

  if (stage === "idle") {
    wrap.classList.add("hidden");
    bar.style.width = "0%";
    statusEl.textContent = "";
    if (primaryBtn) primaryBtn.disabled = false;
    if (laterBtn) laterBtn.disabled = false;
    return;
  }

  wrap.classList.remove("hidden");
  const pct = Math.max(0, Math.min(100, Number(progress) || 0));
  bar.style.width = `${pct}%`;

  if (stage === "downloading") {
    statusEl.textContent = t("update-downloading", { pct }) || `Downloading verified APK (${pct}%)...`;
    if (primaryBtn) primaryBtn.disabled = true;
    if (laterBtn) laterBtn.disabled = true;
  } else if (stage === "verifying") {
    statusEl.textContent = t("update-verifying") || "Verifying SHA-256 & signing certificate...";
    if (primaryBtn) primaryBtn.disabled = true;
    if (laterBtn) laterBtn.disabled = true;
  } else if (stage === "ready") {
    statusEl.textContent = t("update-ready") || "Verified. Opening Android package installer...";
    if (primaryBtn) primaryBtn.disabled = false;
    if (laterBtn) laterBtn.disabled = false;
  } else if (stage === "permission_required") {
    wrap.classList.add("hidden");
    if (primaryBtn) primaryBtn.disabled = false;
    if (laterBtn) laterBtn.disabled = false;
    promptUnknownSourcesPermission();
  } else if (stage === "error") {
    statusEl.textContent =
      (t("update-verify-failed") || "Verification failed") +
      (detail ? ` (${detail})` : "");
    if (primaryBtn) primaryBtn.disabled = false;
    if (laterBtn) laterBtn.disabled = false;
  }
}

function promptUnknownSourcesPermission() {
  showConfirm(
    t("update-perm-title") || "Install Permission Required",
    t("update-perm-body") ||
      "Allow CUYAX to install verified updates in Android Settings -> Install unknown apps, then tap Update Now again.",
    () => {
      try {
        window.MoriMainBridge?.openUnknownSourcesSettings?.();
      } catch (_) {}
    },
    () => {},
  );
}

function closeUpdateModal(snooze = false) {
  const overlay = document.getElementById("updateModalOverlay");
  if (!overlay) return;
  if (snooze && activeUpdateInfo) {
    markUpdateSnoozed(activeUpdateInfo.versionCode, activeUpdateInfo.versionName);
  }
  overlay.classList.add("hidden");
  setUpdateModalProgress("idle");
}

function bindUpdateModalListeners() {
  if (updateListenersBound) return;
  updateListenersBound = true;

  document.getElementById("closeUpdateModalBtn")?.addEventListener("click", () => {
    closeUpdateModal(false);
  });

  document.getElementById("updateLaterBtn")?.addEventListener("click", () => {
    closeUpdateModal(true);
  });

  document.getElementById("updateModalOverlay")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) {
      closeUpdateModal(false);
    }
  });

  document.getElementById("updateOpenReleasesBtn")?.addEventListener("click", () => {
    const releasePageUrl = getSafeReleaseUrl(
      activeUpdateInfo?.releaseUrl,
      RELEASES_LATEST_URL,
    );
    openExternalUrl(releasePageUrl);
  });

  document.getElementById("updateNowBtn")?.addEventListener("click", () => {
    if (!activeUpdateInfo) return;
    const isAndroidNative =
      window.Capacitor?.isNativePlatform?.() &&
      window.Capacitor?.getPlatform?.() === "android";

    if (
      isAndroidNative &&
      activeUpdateInfo.hasVerifiedBinary &&
      activeUpdateInfo.apkUrl &&
      activeUpdateInfo.sha256 &&
      window.MoriMainBridge?.installVerifiedApkUpdate
    ) {
      if (
        typeof window.MoriMainBridge.canRequestPackageInstalls === "function" &&
        !window.MoriMainBridge.canRequestPackageInstalls()
      ) {
        promptUnknownSourcesPermission();
        return;
      }
      setUpdateModalProgress("downloading", 0, "");
      window.MoriMainBridge.installVerifiedApkUpdate(
        activeUpdateInfo.apkUrl,
        activeUpdateInfo.sha256,
        OFFICIAL_SIGNING_CERT_SHA256,
      );
      return;
    }

    const releasePageUrl = getSafeReleaseUrl(
      activeUpdateInfo.releaseUrl,
      RELEASES_LATEST_URL,
    );
    openExternalUrl(releasePageUrl);
  });

  window.addEventListener("cuyax_update_progress", (e) => {
    const detail = e?.detail || {};
    setUpdateModalProgress(detail.stage || "error", detail.progress || 0, detail.detail || "");
  });
}

function showUpdateModal(info) {
  bindUpdateModalListeners();
  activeUpdateInfo = info;

  const overlay = document.getElementById("updateModalOverlay");
  const versionBadge = document.getElementById("updateVersionBadge");
  const dateEl = document.getElementById("updatePublishedDate");
  const notesList = document.getElementById("updateNotesList");
  const verifyMeta = document.getElementById("updateVerifyMeta");
  const nowBtn = document.getElementById("updateNowBtn");

  if (!overlay) {
    const fallbackUrl = getSafeReleaseUrl(info?.releaseUrl, RELEASES_LATEST_URL);
    showInfoModal(
      t("label-update-available") || "Update Available",
      `v${info.versionName} (${info.versionCode})`,
    );
    setTimeout(() => openExternalUrl(fallbackUrl), 300);
    return;
  }

  if (versionBadge) {
    versionBadge.textContent = `v${info.versionName} (Build ${info.versionCode})`;
  }
  if (dateEl) {
    const parsedDate = info.publishedAt ? new Date(info.publishedAt) : null;
    dateEl.textContent =
      parsedDate && !isNaN(parsedDate.getTime())
        ? parsedDate.toLocaleDateString(currentLang || "en", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "";
  }
  if (notesList) {
    notesList.innerHTML = "";
    const notes = info.releaseNotes?.length
      ? info.releaseNotes
      : [t("label-update-available") || "New official CUYAX update available"];
    notes.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      notesList.appendChild(li);
    });
  }

  const isAndroidNative =
    window.Capacitor?.isNativePlatform?.() &&
    window.Capacitor?.getPlatform?.() === "android";

  if (verifyMeta) {
    if (isAndroidNative && info.hasVerifiedBinary) {
      verifyMeta.textContent =
        t("update-verified-hint") ||
        "Verified via official itsmecuya/cuyax manifest, SHA-256 checksum & Release certificate pin.";
    } else {
      verifyMeta.textContent =
        t("update-releases-hint") ||
        "Official release channel: itsmecuya/CUYAX";
    }
  }

  if (nowBtn) {
    nowBtn.textContent =
      isAndroidNative && info.hasVerifiedBinary
        ? t("update-btn-now") || "UPDATE NOW"
        : t("label-open-github") || "Open CUYAX Releases";
  }

  setUpdateModalProgress("idle");
  overlay.classList.remove("hidden");
}

export async function checkUpdate() {
  const actionLabel = checkUpdateBtn?.querySelector(".action-label");
  const origText = actionLabel?.textContent;
  if (actionLabel) {
    actionLabel.textContent = translations[currentLang]?.["btn-processing"] || "...";
  }

  try {
    const res = await fetchOfficialUpdateState();
    recordAutoCheckTimestamp();
    if (res?.unavailable || !res?.info) {
      if (actionLabel) actionLabel.textContent = origText;
      showInfoModal(
        t("label-update") || "Update",
        t("label-up-to-date") || "You are on the latest version.",
      );
      return;
    }

    const info = res.info;
    if (compareUpdateAvailable(info, APP_VERSION, APP_VERSION_CODE)) {
      if (actionLabel) actionLabel.textContent = t("btn-update") || "Update";
      showUpdateModal(info);
    } else {
      if (actionLabel) actionLabel.textContent = origText;
      showInfoModal(
        t("label-update") || "Update",
        t("label-up-to-date") || "App is up to date.",
      );
    }
  } catch (e) {
    console.error("Update check failed:", e);
    if (actionLabel) actionLabel.textContent = origText;
    showInfoModal(
      t("label-check-failed") || "Check Failed",
      t("label-check-failed-msg") ||
        "Unable to reach official CUYAX update feed. Check your connection and try again.",
    );
  }
}

export async function autoCheckUpdate() {
  if (!shouldRunAutoCheck()) return;

  try {
    const res = await fetchOfficialUpdateState();
    recordAutoCheckTimestamp();
    if (res?.unavailable || !res?.info) return;

    const info = res.info;
    if (!compareUpdateAvailable(info, APP_VERSION, APP_VERSION_CODE)) return;
    if (isUpdateSnoozed(info.versionCode, info.versionName)) return;

    if (!isBlockingOverlayVisible()) {
      showUpdateModal(info);
    }
  } catch (e) {
    console.warn("Auto update check failed:", e);
  }
}

export function triggerStartupUpdateCheck() {
  setTimeout(() => {
    autoCheckUpdate();
  }, 400);
}

checkUpdateBtn?.addEventListener("click", checkUpdate);

howToUseBtn?.addEventListener("click", () => {
  const lang = translations[currentLang] || translations.en;
  const steps = (lang["howtouse-steps"] || [])
    .map((s, i) => `${i + 1}. ${s}`)
    .join("<br><br>");
  showInfoModal(lang["label-howtouse"], steps);
});

aboutAppBtn?.addEventListener("click", () => {
  const lang = translations[currentLang] || translations.en;
  showInfoModal(lang["label-about"], lang["about-text"]);
});

shareAppBtn?.addEventListener("click", async () => {
  const lang = translations[currentLang] || translations.en;
  if (window.Capacitor?.isNativePlatform?.() && Share) {
    await Share.share({
      title: "CUYAX App",
      text: lang["share-msg"],
      url: REPO_URL,
      dialogTitle: "Share CUYAX",
    });
  } else if (navigator.share) {
    navigator.share({
      title: "CUYAX App",
      text: lang["share-msg"],
      url: REPO_URL,
    });
  } else {
    showToast(t("toast-share-not-supported"));
  }
});
