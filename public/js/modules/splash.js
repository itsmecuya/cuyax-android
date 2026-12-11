// splash.js — Adaptive CUYAX animated splash controller

const MIN_SPLASH_MS = 650;
const MAX_SPLASH_MS = 1800;

function isReducedMotionPreferred() {
  return (
    localStorage.getItem("mori_reduced_motion") === "true" ||
    localStorage.getItem("mori_anim_speed") === "off" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  );
}

export function initSplashScreen() {
  const splashEl = document.getElementById("cuyaxSplash");
  if (!splashEl) return;

  const rawTheme = localStorage.getItem("mori_theme");
  const mode =
    rawTheme === "light" || rawTheme === "dark" || rawTheme === "system"
      ? rawTheme
      : "system";
  const savedTheme =
    mode === "system"
      ? window.matchMedia?.("(prefers-color-scheme: dark)")?.matches
        ? "dark"
        : "light"
      : mode;
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.documentElement.setAttribute("data-theme-mode", mode);

  const statusEl = document.getElementById("cuyaxSplashStatus");
  const startTime = performance.now();
  let dismissed = false;

  const dismiss = (immediate = false) => {
    if (dismissed) return;
    dismissed = true;
    splashEl.setAttribute("aria-hidden", "true");
    if (statusEl) statusEl.textContent = "Ready";

    if (immediate || isReducedMotionPreferred()) {
      splashEl.classList.add("hidden");
      document.body?.classList.add("cuyax-app-ready");
      window.dispatchEvent(new CustomEvent("cuyax_splash_done"));
      return;
    }

    splashEl.classList.add("is-leaving");
    document.body?.classList.add("cuyax-app-ready");
    setTimeout(() => {
      splashEl.classList.add("hidden");
      window.dispatchEvent(new CustomEvent("cuyax_splash_done"));
    }, 420);
  };

  splashEl.addEventListener("click", () => dismiss(false), { passive: true });

  const scheduleReadyDismiss = () => {
    if (isReducedMotionPreferred()) {
      dismiss(true);
      return;
    }
    const elapsed = performance.now() - startTime;
    const waitMs = Math.max(0, MIN_SPLASH_MS - elapsed);
    setTimeout(() => dismiss(false), waitMs);
  };

  if (document.readyState === "complete") {
    scheduleReadyDismiss();
  } else {
    window.addEventListener("load", scheduleReadyDismiss, { once: true });
    // Also fallback once DOM + module scripts finish so slow external fonts never block splash
    requestAnimationFrame(() => {
      requestAnimationFrame(scheduleReadyDismiss);
    });
  }

  setTimeout(() => dismiss(false), MAX_SPLASH_MS);
}
