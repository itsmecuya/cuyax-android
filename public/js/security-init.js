// security-init.js — Pre-paint security cleanup & adaptive system Light/Dark theme bootstrap
try {
  localStorage.removeItem("mori_bypass_ssl");
} catch (_) {
  // Storage can be unavailable in restricted WebView contexts; requests still default to TLS validation.
}

(function initPrePaintTheme() {
  try {
    const root = document.documentElement;
    if (!root) return;
    const rawMode = localStorage.getItem("mori_theme");
    const mode =
      rawMode === "light" || rawMode === "dark" || rawMode === "system"
        ? rawMode
        : "system";
    let resolved = mode;
    if (mode === "system") {
      const prefersDark =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      resolved = prefersDark ? "dark" : "light";
    }
    root.setAttribute("data-theme", resolved);
    root.setAttribute("data-theme-mode", mode);

    const accent = localStorage.getItem("mori_accent") || "default";
    if (accent === "default") {
      root.removeAttribute("data-accent");
      root.style.setProperty(
        "--primary",
        resolved === "light" ? "#e02c84" : "#ff4fa3",
      );
    } else {
      root.setAttribute("data-accent", accent);
      root.style.removeProperty("--primary");
    }
  } catch (_) {
    // Fallback cleanly if storage or matchMedia is unavailable
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }
})();
