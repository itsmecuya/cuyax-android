// appearance.js — theme, colors, typography, and visual presets
import { translations } from "../../i18n/index.js";
import { showToast } from "../../utils/index.js";
import { currentLang, darkModeToggle } from "../core.js";
import { syncSettingToNative } from "./nativeSync.js";
import { cuyaxCompanion } from "../companion.js";

// CUYAX brand accent: keep the signature pink with AA contrast in both Light & Dark modes.
const accentColors = {
  black: { light: "#e02c84", dark: "#ff4fa3" },
};

export function getThemeMode() {
  try {
    const raw = localStorage.getItem("mori_theme");
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch (_) {}
  return "system";
}

export function resolveTheme(mode = getThemeMode()) {
  if (mode === "light" || mode === "dark") return mode;
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return "light";
}

function switchInstant(fn) {
  const root = document.documentElement;
  root.classList.add("theme-switching");
  fn();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
  });
}

export function applyColorAccent() {
  const accent = localStorage.getItem("mori_accent") || "default";
  const theme = resolveTheme(getThemeMode());
  if (accent === "default") {
    document.documentElement.removeAttribute("data-accent");
    const color = accentColors.black[theme] || "#ff4fa3";
    document.documentElement.style.setProperty("--primary", color);
  } else {
    document.documentElement.setAttribute("data-accent", accent);
    document.documentElement.style.removeProperty("--primary");
  }
  document.querySelectorAll(".palette-card[data-accent]").forEach((card) => {
    card.classList.toggle("active", card.dataset.accent === accent);
  });
}

export function applyThemeMode(modeInput = getThemeMode(), { persist = true } = {}) {
  const mode =
    modeInput === "light" || modeInput === "dark" || modeInput === "system"
      ? modeInput
      : "system";
  const resolved = resolveTheme(mode);

  switchInstant(() => {
    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute("data-theme-mode", mode);
    if (persist) {
      localStorage.setItem("mori_theme", mode);
      syncSettingToNative("mori_theme", mode);
    }
    if (darkModeToggle) {
      darkModeToggle.checked = resolved === "dark";
    }
    const themeModeText = document.getElementById("themeModeText");
    if (themeModeText) {
      const lang = translations[currentLang] || translations.en;
      themeModeText.textContent =
        lang[`theme-${mode}`] ||
        (mode === "system"
          ? "Follow System"
          : mode === "light"
            ? "Light"
            : "Dark");
    }
    applyColorAccent();
  });

  return resolved;
}

export function applyFont() {
  if (!document.body) return;
  const font = localStorage.getItem("mori_font") || "display";
  document.body.className = (document.body.className || "").replace(
    /\bfont-\S+/g,
    "",
  );
  document.body.classList.add(`font-${font}`);
}

export function applyAnimSpeed() {
  if (!document.body) return;
  const speed = localStorage.getItem("mori_anim_speed") || "normal";
  document.body.classList.remove(
    "anim-off",
    "anim-slow",
    "anim-normal",
    "anim-fast",
  );
  document.body.classList.add(`anim-${speed}`);
}

export function applyTextSize() {
  const size = localStorage.getItem("mori_text_size") || "small";
  const fontSizeMap = { small: "14px", medium: "16px", large: "18px" };
  document.documentElement.style.fontSize = fontSizeMap[size] || "14px";
  document.body.classList.remove("text-small", "text-medium", "text-large");
  document.body.classList.add(`text-${size}`);
}

export function applyGlassmorphism() {
  if (!document.body) return;
  const mode = localStorage.getItem("mori_glassmorphism") || "subtle";
  document.body.classList.remove("glass-off", "glass-subtle", "glass-deep");
  document.body.classList.add(`glass-${mode}`);
}

export function applyUiCorner() {
  if (!document.body) return;
  const corner = localStorage.getItem("mori_ui_corner") || "sharp";
  document.body.classList.remove(
    "corner-sharp",
    "corner-modern",
    "corner-round",
  );
  document.body.classList.add(`corner-${corner}`);
}

/**
 * Initializes theme, typography, presets, and toggle listeners
 */
export function initAppearance() {
  // 1. Theme initialization (defaults to Follow System -> Light/Dark)
  const initialMode = getThemeMode();
  applyThemeMode(initialMode, { persist: false });

  // Listen to OS system theme changes while in "system" mode
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (getThemeMode() === "system") {
        applyThemeMode("system", { persist: false });
      }
    };
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onSystemChange);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(onSystemChange);
    }
  }

  darkModeToggle?.addEventListener("change", (e) => {
    const theme = e.target.checked ? "dark" : "light";
    applyThemeMode(theme, { persist: true });
    const lang = translations[currentLang] || translations.en;
    showToast(
      e.target.checked
        ? lang["toast-darkmode-on"] || "Dark mode enabled"
        : lang["toast-darkmode-off"] || "Light mode enabled",
    );
  });

  // 1b. Color palette cards initialization
  document.querySelectorAll(".palette-card[data-accent]").forEach((card) => {
    card.addEventListener("click", () => {
      const accent = card.dataset.accent || "default";
      localStorage.setItem("mori_accent", accent);
      syncSettingToNative("mori_accent", accent);
      switchInstant(() => applyColorAccent());
    });
  });

  // 2. Compact mode initialization
  const compactModeToggle = document.getElementById("compactModeToggle");
  if (compactModeToggle) {
    compactModeToggle.checked =
      localStorage.getItem("mori_compact_mode") === "true";
    if (compactModeToggle.checked) document.body.classList.add("compact-mode");
    compactModeToggle.addEventListener("change", (e) => {
      localStorage.setItem("mori_compact_mode", e.target.checked);
      if (e.target.checked) {
        document.body.classList.add("compact-mode");
      } else {
        document.body.classList.remove("compact-mode");
      }
      const lang = translations[currentLang] || translations.en;
      showToast(
        e.target.checked
          ? lang["toast-compact-on"] || "Compact mode enabled"
          : lang["toast-compact-off"] || "Compact mode disabled",
      );
    });
  }

  // 2b. CUYAX Companion & Reduced Motion settings
  const petVisibleToggle = document.getElementById("petVisibleToggle");
  if (petVisibleToggle) {
    petVisibleToggle.checked =
      localStorage.getItem("cuyax_pet_visible") !== "false";
    petVisibleToggle.addEventListener("change", (e) => {
      cuyaxCompanion.setVisible(e.target.checked);
      const lang = translations[currentLang] || translations.en;
      showToast(
        e.target.checked
          ? lang["toast-pet-shown"] || "CUYA companion enabled"
          : lang["toast-pet-hidden"] || "CUYA companion hidden",
      );
    });
  }

  const petAnimToggle = document.getElementById("petAnimToggle");
  if (petAnimToggle) {
    petAnimToggle.checked = localStorage.getItem("cuyax_pet_anim") !== "false";
    petAnimToggle.addEventListener("change", (e) => {
      cuyaxCompanion.setAnimated(e.target.checked);
      const lang = translations[currentLang] || translations.en;
      showToast(
        e.target.checked
          ? lang["toast-pet-anim-on"] || "Companion animations enabled"
          : lang["toast-pet-anim-off"] || "Companion animations paused",
      );
    });
  }

  const reducedMotionToggle = document.getElementById("reducedMotionToggle");
  if (reducedMotionToggle) {
    reducedMotionToggle.checked =
      localStorage.getItem("mori_reduced_motion") === "true";
    if (reducedMotionToggle.checked) {
      document.body.classList.add("reduced-motion");
    }
    reducedMotionToggle.addEventListener("change", (e) => {
      localStorage.setItem("mori_reduced_motion", String(e.target.checked));
      document.body.classList.toggle("reduced-motion", e.target.checked);
      cuyaxCompanion.refreshVisibilityAndMotion();
      const lang = translations[currentLang] || translations.en;
      showToast(
        e.target.checked
          ? lang["toast-reduced-motion-on"] || "Reduced motion enabled"
          : lang["toast-reduced-motion-off"] || "Reduced motion disabled",
      );
    });
  }

  const resetPetPosBtn = document.getElementById("resetPetPosBtn");
  if (resetPetPosBtn) {
    resetPetPosBtn.addEventListener("click", () => {
      cuyaxCompanion.resetPosition();
      const lang = translations[currentLang] || translations.en;
      showToast(lang["toast-pet-reset"] || "Companion position reset");
    });
  }

  // 3. Apply active visual presets
  applyColorAccent();
  applyFont();
  applyAnimSpeed();
  applyTextSize();
  applyGlassmorphism();
  applyUiCorner();
}
