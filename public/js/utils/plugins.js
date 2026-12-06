// Capacitor Native Plugins Registry & Auto-Sync

const win = typeof window !== "undefined" ? window : globalThis;

function createWebCapacitorHttp() {
  const request = async (method, config = {}) => {
    const res = await fetch("/api/http", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: config.url,
        method,
        headers: config.headers || {},
        data: config.data,
        params: config.params,
        connectTimeout: config.connectTimeout,
        readTimeout: config.readTimeout,
        disableSSLValidation: config.disableSSLValidation,
        ipv4Only: config.ipv4Only,
        responseType: config.responseType,
        redirect: config.redirect,
      }),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `HTTP proxy error (${res.status})`);
    }
    const payload = await res.json();
    let data = payload.data;
    if (payload.isBase64 && typeof data === "string") {
      const bin = atob(data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      data = config.responseType === "arraybuffer" ? bytes.buffer : new Blob([bytes]);
    }
    return {
      status: payload.status,
      headers: payload.headers || {},
      data,
      url: payload.url || config.url,
    };
  };

  return {
    get: (cfg) => request("GET", cfg),
    post: (cfg) => request("POST", cfg),
    put: (cfg) => request("PUT", cfg),
    delete: (cfg) => request("DELETE", cfg),
  };
}

const isWebHttpOrigin =
  typeof window !== "undefined" &&
  typeof location !== "undefined" &&
  /^https?:$/i.test(location.protocol) &&
  !win.Capacitor?.isNativePlatform?.();

export let CapacitorHttp =
  win.Capacitor?.Plugins?.CapacitorHttp ||
  (isWebHttpOrigin ? createWebCapacitorHttp() : undefined);
export let Filesystem = win.Capacitor?.Plugins?.Filesystem;
export let Toast = win.Capacitor?.Plugins?.Toast;
export let Clipboard = win.Capacitor?.Plugins?.Clipboard;
export let App = win.Capacitor?.Plugins?.App;
export let Share = win.Capacitor?.Plugins?.Share;
export let NativeBiometric = win.Capacitor?.Plugins?.NativeBiometric;
export let Media = win.Capacitor?.Plugins?.Media;
export let Haptics = win.Capacitor?.Plugins?.Haptics;
export let Network = win.Capacitor?.Plugins?.Network;

export function syncCapacitorPlugins() {
  const plugins = window.Capacitor?.Plugins;
  if (!plugins) return;
  if (plugins.CapacitorHttp) CapacitorHttp = plugins.CapacitorHttp;
  if (plugins.Filesystem) Filesystem = plugins.Filesystem;
  if (plugins.Toast) Toast = plugins.Toast;
  if (plugins.Clipboard) Clipboard = plugins.Clipboard;
  if (plugins.App) App = plugins.App;
  if (plugins.Share) Share = plugins.Share;
  if (plugins.NativeBiometric) NativeBiometric = plugins.NativeBiometric;
  if (plugins.Media) Media = plugins.Media;
  if (plugins.Haptics) Haptics = plugins.Haptics;
  if (plugins.Network) Network = plugins.Network;
}

if (typeof window !== "undefined") {
  syncCapacitorPlugins();
  window.addEventListener("DOMContentLoaded", syncCapacitorPlugins);
  document.addEventListener("deviceready", syncCapacitorPlugins);
  setTimeout(syncCapacitorPlugins, 50);
  setTimeout(syncCapacitorPlugins, 200);
  setTimeout(syncCapacitorPlugins, 1000);
}
