// settings/diagnostics.js — environment summary, non-opaque 18-platform health checks, redacted error log & report
import { t } from "../../i18n/index.js";
import { CapacitorHttp, copyToClipboard, showToast } from "../../utils/index.js";
import { APP_VERSION, GITHUB_REPO, UPDATE_MANIFEST_URL } from "../core.js";

const MAX_ERRORS = 10;
const DIAG_LAST_CHECK_KEY = "cuyax_last_diag_check";
const recentErrors = [];
let lastCheckResults = {};
let lastCheckedAt = null;

export function getLastCheckedAt() {
  if (lastCheckedAt) return lastCheckedAt;
  try {
    if (typeof localStorage !== "undefined") {
      lastCheckedAt = localStorage.getItem(DIAG_LAST_CHECK_KEY) || null;
    }
  } catch (_) {}
  return lastCheckedAt;
}

export function classifyProbeStatus(status, ms = null) {
  const code = Number(status || 0);
  if (code >= 200 && code < 400) return "healthy";
  if (code === 401 || code === 403 || code === 429) return "auth_or_rate_limited";
  if (code >= 500) return "server_error";
  if (code > 0) return "client_error";
  if (ms === null || code === 0) return "network_or_timeout";
  return "network_or_timeout";
}

export const DIAGNOSTIC_ENDPOINTS = [
  {
    key: "github_releases",
    label: "GitHub Releases (itsmecuya/CUYAX)",
    url: `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`,
  },
  {
    key: "update_feed",
    label: "Update Feed (itsmecuya/cuyax)",
    url: UPDATE_MANIFEST_URL,
  },
  { key: "tiktok", label: "TikTok (tiktokio)", url: "https://tiktokio.com/" },
  { key: "instagram", label: "Instagram (indown)", url: "https://indown.net/" },
  { key: "youtube", label: "YouTube (ytmp3.gg)", url: "https://media.ytmp3.gg/" },
  { key: "twitter", label: "Twitter/X (tvd)", url: "https://twittervideodownloader.com/" },
  { key: "spotify", label: "Spotify (spotidown)", url: "https://spotidown.app/" },
  { key: "bilibili", label: "Bilibili", url: "https://www.bilibili.tv/" },
  { key: "douyin", label: "Douyin", url: "https://www.iesdouyin.com/" },
  { key: "rednote", label: "RedNote", url: "https://www.xiaohongshu.com/" },
  { key: "threads", label: "Threads (threadster)", url: "https://threadster.app/" },
  { key: "pinterest", label: "Pinterest (pindown)", url: "https://pindown.io/" },
  { key: "applemusic", label: "Apple Music (aplmate)", url: "https://aplmate.com/" },
  { key: "facebook", label: "Facebook (snapsave)", url: "https://snapsave.app/" },
  { key: "bandcamp", label: "Bandcamp", url: "https://bandcampdownloader.app/" },
  { key: "pixiv", label: "Pixiv", url: "https://www.pixiv.net/" },
  { key: "reddit", label: "Reddit (rapidsave)", url: "https://rapidsave.com/" },
  { key: "terabox", label: "TeraBox (sechno)", url: "https://sechno.com/" },
  { key: "soundcloud", label: "SoundCloud", url: "https://soundcloud.com/" },
  { key: "weibo", label: "Weibo", url: "https://m.weibo.cn/" },
];

/**
 * Redacts Bearer tokens, cookies, API keys, signatures, auth headers, and local OS user paths.
 * Never exports raw credentials or personal system paths.
 */
export function redactSensitiveText(raw) {
  if (raw === null || raw === undefined) return "";
  let text = String(raw);
  text = text.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]");
  text = text.replace(
    /\b(authorization|cookie|set-cookie|x-api-key|proxy-authorization)\s*[:=]\s*[^\r\n;,]+/gi,
    "$1: [REDACTED]",
  );
  text = text.replace(
    /([?&](?:token|access_token|auth|key|api_key|apikey|sig|signature|x-amz-signature|x-amz-credential|expires|password|pwd|secret|session|cookie)=)([^&#\s]+)/gi,
    "$1[REDACTED]",
  );
  text = text.replace(/\b(gh[pousr]_[A-Za-z0-9_]{12,}|github_pat_[A-Za-z0-9_]{16,})\b/g, "[REDACTED_TOKEN]");
  text = text.replace(/(\/Users\/|\/home\/|C:\\Users\\)([^/\\\s:]+)/gi, "$1[REDACTED]");
  return text;
}

export function recordDiagError(source, err) {
  const raw = err?.message || String(err || "Unknown error");
  const safeMsg = redactSensitiveText(raw).slice(0, 180);
  recentErrors.unshift({
    time: new Date().toLocaleTimeString([], { hour12: false }),
    source: redactSensitiveText(source).slice(0, 40),
    message: safeMsg,
  });
  if (recentErrors.length > MAX_ERRORS) recentErrors.length = MAX_ERRORS;
  renderDiagErrors();
}

function getPlatformName() {
  try {
    if (window.Capacitor?.getPlatform) return window.Capacitor.getPlatform();
  } catch (_) {}
  return "web";
}

function getBridgeSummary() {
  const cap = window.Capacitor;
  const plugins = cap?.Plugins ? Object.keys(cap.Plugins).length : 0;
  const hasMoriBridge = !!window.MoriMainBridge;
  if (!cap && !hasMoriBridge) return "Web";
  return `${getPlatformName()} · ${plugins} plugins${hasMoriBridge ? " + bridge" : ""}`;
}

function getStorageStats() {
  let historyCount = 0;
  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      const v = localStorage.getItem(k) || "";
      totalBytes += (k.length + v.length) * 2;
    }
    const raw = localStorage.getItem("mori_history");
    historyCount = raw ? JSON.parse(raw).length : 0;
  } catch (_) {}
  return { historyCount, kb: Math.round(totalBytes / 1024) };
}

function renderEndpointsList() {
  const container = document.getElementById("diagEndpointsList");
  if (!container || container.childElementCount > 0) return;
  container.innerHTML = DIAGNOSTIC_ENDPOINTS.map(
    (ep) =>
      `<div class="settings-item info-only">` +
      `<div class="item-label"><span>${ep.label}</span></div>` +
      `<span class="info-val" id="diagCheck_${ep.key}">—</span>` +
      `</div>`,
  ).join("");
}

function renderDiagErrors() {
  const countEl = document.getElementById("diagErrorCountVal");
  const listEl = document.getElementById("diagErrorList");
  const clearBtn = document.getElementById("clearDiagErrorsBtn");
  if (countEl) countEl.textContent = `${recentErrors.length}`;
  if (clearBtn) clearBtn.classList.toggle("hidden", recentErrors.length === 0);
  if (!listEl) return;
  if (recentErrors.length === 0) {
    listEl.classList.add("hidden");
    listEl.textContent = "";
    return;
  }
  listEl.classList.remove("hidden");
  listEl.innerHTML = recentErrors
    .map(
      (e) =>
        `<div>[${e.time}] ${e.source}: ${redactSensitiveText(e.message).replace(/</g, "&lt;")}</div>`,
    )
    .join("");
}

export function refreshDiagnostics() {
  renderEndpointsList();
  const platEl = document.getElementById("diagPlatformVal");
  const netEl = document.getElementById("diagNetworkVal");
  const histEl = document.getElementById("diagHistoryVal");
  const cfgEl = document.getElementById("diagNetConfigVal");
  const bridgeEl = document.getElementById("diagBridgeVal");

  if (platEl) {
    const vp = `${window.innerWidth}×${window.innerHeight}`;
    platEl.textContent = `${getPlatformName()} · v${APP_VERSION} (${vp})`;
  }
  if (netEl) {
    const conn = navigator.connection?.effectiveType;
    const base = navigator.onLine ? t("diag-online") : t("label-offline");
    netEl.textContent = conn && navigator.onLine ? `${base} (${conn})` : base;
  }
  if (histEl) {
    const { historyCount, kb } = getStorageStats();
    histEl.textContent = `${historyCount} · ${kb} KB`;
  }
  if (cfgEl) {
    const srv = localStorage.getItem("mori_prefer_server") || "auto";
    const doh = localStorage.getItem("mori_doh") || "off";
    const timeout = localStorage.getItem("mori_request_timeout") || "30";
    cfgEl.textContent = `${srv} · DoH ${doh} · ${timeout}s`;
  }
  if (bridgeEl) {
    bridgeEl.textContent = getBridgeSummary();
  }
  const lastCheckEl = document.getElementById("diagLastCheckedVal");
  if (lastCheckEl) {
    const iso = getLastCheckedAt();
    if (iso) {
      const parsed = new Date(iso);
      lastCheckEl.textContent = Number.isNaN(parsed.getTime())
        ? iso
        : parsed.toLocaleTimeString([], { hour12: false });
    } else {
      lastCheckEl.textContent = "—";
    }
  }
  renderDiagErrors();
}

export async function probeEndpoint({ url }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4500);
  const start = performance.now();
  try {
    let status = 0;
    if (window.Capacitor?.isNativePlatform?.() && CapacitorHttp?.get) {
      const res = await CapacitorHttp.get({
        url,
        connectTimeout: 4500,
        readTimeout: 4500,
      });
      status = Number(res?.status || 0);
    } else {
      // Non-opaque real HTTP status check via local /api/http proxy
      let resp = await fetch("/api/http", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          method: "HEAD",
          connectTimeout: 4500,
          readTimeout: 4500,
        }),
        signal: ctrl.signal,
      });
      if (resp.ok) {
        const json = await resp.json();
        status = Number(json?.status || 0);
        if (status === 405 || status === 400) {
          resp = await fetch("/api/http", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              url,
              method: "GET",
              connectTimeout: 4500,
              readTimeout: 4500,
            }),
            signal: ctrl.signal,
          });
          if (resp.ok) {
            const getJson = await resp.json();
            status = Number(getJson?.status || status);
          }
        }
      }
    }

    const ms = Math.round(performance.now() - start);
    const reachable = status > 0 && status < 500;
    const healthy = status >= 200 && status < 400;
    return {
      ok: healthy,
      reachable,
      status,
      ms,
      category: classifyProbeStatus(status, ms),
    };
  } catch (_) {
    return {
      ok: false,
      reachable: false,
      status: 0,
      ms: null,
      category: "network_or_timeout",
    };
  } finally {
    clearTimeout(timer);
  }
}

export function buildRedactedDiagReport({
  historyCount,
  kb,
  endpoints = lastCheckResults,
  errors = recentErrors,
} = {}) {
  const sanitizedErrors = (errors || []).map((e) => ({
    time: e.time,
    source: redactSensitiveText(e.source),
    message: redactSensitiveText(e.message),
  }));
  const endpointEntries = Object.values(endpoints || {});
  const probeSummary = {
    total: endpointEntries.length,
    ok: endpointEntries.filter((r) => r?.ok).length,
    unreachable: endpointEntries.filter((r) => r && !r.ok).length,
  };
  return {
    app: "CUYAX",
    version: APP_VERSION,
    platform: getPlatformName(),
    bridge: getBridgeSummary(),
    viewport:
      typeof window !== "undefined"
        ? `${window.innerWidth}x${window.innerHeight}`
        : "node",
    online: typeof navigator !== "undefined" ? navigator.onLine : true,
    connection:
      typeof navigator !== "undefined"
        ? navigator.connection?.effectiveType || null
        : null,
    language:
      typeof localStorage !== "undefined"
        ? localStorage.getItem("mori_lang") || "en"
        : "en",
    themeMode:
      typeof localStorage !== "undefined"
        ? localStorage.getItem("mori_theme") || "system"
        : "system",
    preferServer:
      typeof localStorage !== "undefined"
        ? localStorage.getItem("mori_prefer_server") || "auto"
        : "auto",
    doh:
      typeof localStorage !== "undefined"
        ? localStorage.getItem("mori_doh") || "off"
        : "off",
    timeout:
      typeof localStorage !== "undefined"
        ? localStorage.getItem("mori_request_timeout") || "30"
        : "30",
    historyCount: historyCount ?? 0,
    localStorageKB: kb ?? 0,
    lastCheckedAt: getLastCheckedAt(),
    probeSummary,
    endpoints,
    recentErrors: sanitizedErrors,
    timestamp: new Date().toISOString(),
  };
}

export function initDiagnostics() {
  refreshDiagnostics();
  window.addEventListener("online", refreshDiagnostics);
  window.addEventListener("offline", refreshDiagnostics);
  window.addEventListener("mori_language_changed", refreshDiagnostics);
  window.addEventListener("error", (e) =>
    recordDiagError("runtime", e.error || e.message),
  );
  window.addEventListener("unhandledrejection", (e) =>
    recordDiagError("promise", e.reason),
  );

  document
    .querySelector('.settings-menu-item[data-target="settingsDiagnostics"]')
    ?.addEventListener("click", refreshDiagnostics);

  document.getElementById("clearDiagErrorsBtn")?.addEventListener("click", () => {
    recentErrors.length = 0;
    renderDiagErrors();
  });

  const checkBtn = document.getElementById("runDiagCheckBtn");
  const statusEl = document.getElementById("diagHealthStatus");
  if (checkBtn && statusEl) {
    let running = false;
    checkBtn.addEventListener("click", async () => {
      if (running) return;
      running = true;
      renderEndpointsList();
      statusEl.textContent = t("diag-probe-running");
      DIAGNOSTIC_ENDPOINTS.forEach((ep) => {
        const el = document.getElementById(`diagCheck_${ep.key}`);
        if (el) el.textContent = "…";
      });

      const entries = [];
      for (let i = 0; i < DIAGNOSTIC_ENDPOINTS.length; i += 5) {
        const chunk = DIAGNOSTIC_ENDPOINTS.slice(i, i + 5);
        const resChunk = await Promise.all(
          chunk.map(async (ep) => {
            const res = await probeEndpoint(ep);
            const el = document.getElementById(`diagCheck_${ep.key}`);
            if (el) {
              if (res.ok) {
                el.textContent = `OK ${res.status} · ${res.ms} ms`;
              } else if (res.status > 0) {
                el.textContent = `HTTP ${res.status} · ${res.ms} ms`;
              } else {
                el.textContent = t("status-failed");
              }
            }
            return [ep.key, res];
          }),
        );
        entries.push(...resChunk);
      }

      lastCheckResults = Object.fromEntries(entries);
      lastCheckedAt = new Date().toISOString();
      try {
        localStorage.setItem(DIAG_LAST_CHECK_KEY, lastCheckedAt);
      } catch (_) {}
      const okCount = entries.filter(([, r]) => r.ok).length;
      statusEl.textContent = `${okCount}/${DIAGNOSTIC_ENDPOINTS.length} OK`;
      running = false;
      refreshDiagnostics();
    });
  }

  document.getElementById("copyDiagReportBtn")?.addEventListener("click", async () => {
    const { historyCount, kb } = getStorageStats();
    const report = buildRedactedDiagReport({
      historyCount,
      kb,
      endpoints: lastCheckResults,
      errors: recentErrors,
    });
    await copyToClipboard(JSON.stringify(report, null, 2));
    showToast(t("toast-diag-copied"));
  });
}
