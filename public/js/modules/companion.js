// companion.js — Interactive CUYAX Animated Chibi Companion ("CUYA")
import { translations } from "../i18n/index.js";
import { triggerHaptic } from "../utils/device.js";

const POS_STORAGE_KEY = "cuyax_pet_pos";
const VISIBLE_STORAGE_KEY = "cuyax_pet_visible";
const ANIM_STORAGE_KEY = "cuyax_pet_anim";
const REDUCED_MOTION_KEY = "mori_reduced_motion";

const INACTIVITY_SLEEP_MS = 45000;
const DRAG_THRESHOLD_PX = 6;
const PET_W = 84;
const PET_H = 92;

export const CUYA_MASCOT_SVG = `
<svg class="cuyax-pet-svg" viewBox="0 0 120 124" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="cuyaHairGrad" x1="25" y1="16" x2="95" y2="96" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#221b33" />
      <stop offset="55%" stop-color="#14101e" />
      <stop offset="100%" stop-color="#0c0913" />
    </linearGradient>
    <linearGradient id="cuyaIrisGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#231638" />
      <stop offset="65%" stop-color="#69205d" />
      <stop offset="100%" stop-color="#ff4fa3" />
    </linearGradient>
    <linearGradient id="cuyaJacketGrad" x1="36" y1="70" x2="84" y2="112" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#241e31" />
      <stop offset="100%" stop-color="#130f1b" />
    </linearGradient>
  </defs>

  <!-- Ground shadow -->
  <ellipse cx="60" cy="113" rx="23" ry="5.5" fill="rgba(0,0,0,0.34)" />

  <g class="cuyax-pet-body-group">
    <!-- Left & Right Shoes -->
    <ellipse cx="50" cy="109" rx="7" ry="4" fill="#171221" stroke="#ff4fa3" stroke-width="1.2" />
    <ellipse cx="70" cy="109" rx="7" ry="4" fill="#171221" stroke="#ff4fa3" stroke-width="1.2" />

    <!-- Chibi Hoodie / Cyber Jacket -->
    <path d="M40 75 C38 89, 39 101, 45 105 L75 105 C81 101, 82 89, 80 75 C74 71, 46 71, 40 75 Z" fill="url(#cuyaJacketGrad)" stroke="rgba(255,79,163,0.45)" stroke-width="1.4" />
    <!-- Silver & magenta zipper trim -->
    <path d="M60 76 L60 104" stroke="#cfd5e6" stroke-width="1.4" stroke-linecap="round" opacity="0.7" />
    <path d="M47 77 Q60 83 73 77" stroke="#ff4fa3" stroke-width="2" stroke-linecap="round" fill="none" />
    <!-- Mini CUYAX C-X chest pin -->
    <path d="M70.5 84.5 H66.5 L64.5 86.5 V91.5 L66.5 93.5 H70.5" stroke="#F4EDF2" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    <path d="M68.5 86.5 L72.8 91.5 M72.8 86.5 L68.5 91.5" stroke="#FF4FA3" stroke-width="1.4" stroke-linecap="round" />

    <!-- Left & Right Arms / Paws -->
    <g class="cuyax-pet-arm-l">
      <path d="M41 77 C33 82, 31 91, 36 95 C39 97, 43 93, 44 87 Z" fill="#211b2e" stroke="rgba(255,79,163,0.4)" stroke-width="1.2" />
      <circle cx="36.5" cy="94" r="3.8" fill="#ffe4dd" />
    </g>
    <g class="cuyax-pet-arm-r">
      <path d="M79 77 C87 82, 89 91, 84 95 C81 97, 77 93, 76 87 Z" fill="#211b2e" stroke="rgba(255,79,163,0.4)" stroke-width="1.2" />
      <circle cx="83.5" cy="94" r="3.8" fill="#ffe4dd" />
    </g>

    <!-- Head Group -->
    <g class="cuyax-pet-head-group">
      <!-- Back hair flow -->
      <path d="M27 52 C24 72, 29 86, 39 87 C41 81, 41 72, 39 62 Z" fill="#120d1b" />
      <path d="M93 52 C96 72, 91 86, 81 87 C79 81, 79 72, 81 62 Z" fill="#120d1b" />

      <!-- Cyber Cat-Ear Headphones Back Band -->
      <path d="M26 48 C26 23, 94 23, 94 48" stroke="#2c243b" stroke-width="5.5" stroke-linecap="round" fill="none" />
      <path d="M26 48 C26 23, 94 23, 94 48" stroke="#ff4fa3" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.65" />

      <!-- Cat Ears on Headband -->
      <path d="M29 34 L25 14 L43 24 Z" fill="#221b30" stroke="#ff4fa3" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M31 30 L29 19 L39 25 Z" fill="#ff4fa3" opacity="0.72" />
      <path d="M91 34 L95 14 L77 24 Z" fill="#221b30" stroke="#ff4fa3" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M89 30 L91 19 L81 25 Z" fill="#ff4fa3" opacity="0.72" />

      <!-- Ahoge hair sprout -->
      <path class="cuyax-pet-ahoge" d="M60 20 C58 10, 68 6, 72 13 C67 13, 63 16, 61 20 Z" fill="#1a1426" stroke="#ff7fc0" stroke-width="0.9" />

      <!-- Main Hair Crown -->
      <ellipse cx="60" cy="46" rx="31" ry="27" fill="url(#cuyaHairGrad)" />

      <!-- Face Base -->
      <path d="M33 48 C33 34, 45 27, 60 27 C75 27, 87 34, 87 48 C87 64, 76 74, 60 74 C44 74, 33 64, 33 48 Z" fill="#ffe7e0" />
      <!-- Subtle chin contour -->
      <path d="M46 70 Q60 75 74 70" stroke="#f0c1b6" stroke-width="1.5" stroke-linecap="round" fill="none" />

      <!-- Blush -->
      <ellipse cx="42.5" cy="57.5" rx="5.2" ry="2.6" fill="#ff5ca8" opacity="0.34" />
      <ellipse cx="77.5" cy="57.5" rx="5.2" ry="2.6" fill="#ff5ca8" opacity="0.34" />

      <!-- EYES: Normal -->
      <g class="cuyax-pet-eyes-blink eyes-normal">
        <!-- Left Eye -->
        <ellipse cx="47" cy="50" rx="6" ry="7.4" fill="#ffffff" />
        <ellipse cx="47.2" cy="50.5" rx="4.7" ry="6.2" fill="url(#cuyaIrisGrad)" />
        <circle cx="47.2" cy="51" r="2.2" fill="#110b1c" />
        <circle cx="45.2" cy="47.5" r="1.8" fill="#ffffff" />
        <circle cx="49.2" cy="53.4" r="1" fill="#ffd2ea" />
        <path d="M40.5 45.2 Q47 41.2 53.5 45.2" stroke="#181024" stroke-width="2.2" stroke-linecap="round" fill="none" />

        <!-- Right Eye -->
        <ellipse cx="73" cy="50" rx="6" ry="7.4" fill="#ffffff" />
        <ellipse cx="72.8" cy="50.5" rx="4.7" ry="6.2" fill="url(#cuyaIrisGrad)" />
        <circle cx="72.8" cy="51" r="2.2" fill="#110b1c" />
        <circle cx="70.8" cy="47.5" r="1.8" fill="#ffffff" />
        <circle cx="74.8" cy="53.4" r="1" fill="#ffd2ea" />
        <path d="M66.5 45.2 Q73 41.2 79.5 45.2" stroke="#181024" stroke-width="2.2" stroke-linecap="round" fill="none" />
      </g>

      <!-- EYES: Happy / Excited (^ ^) -->
      <g class="eyes-happy">
        <path d="M41.5 52 Q47 44 52.5 52" stroke="#1e152c" stroke-width="2.7" stroke-linecap="round" fill="none" />
        <path d="M67.5 52 Q73 44 78.5 52" stroke="#1e152c" stroke-width="2.7" stroke-linecap="round" fill="none" />
      </g>

      <!-- EYES: Sleeping (u u) -->
      <g class="eyes-closed">
        <path d="M41.5 50 Q47 55 52.5 50" stroke="#241a35" stroke-width="2.2" stroke-linecap="round" fill="none" />
        <path d="M67.5 50 Q73 55 78.5 50" stroke="#241a35" stroke-width="2.2" stroke-linecap="round" fill="none" />
      </g>

      <!-- EYES: Sad / Confused (> <) -->
      <g class="eyes-dizzy">
        <path d="M42 46 L51 50 L42 54" stroke="#241a35" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        <path d="M78 46 L69 50 L78 54" stroke="#241a35" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
      </g>

      <!-- MOUTHS -->
      <path class="mouth-idle" d="M56 62.5 Q58 65 60 62.5 Q62 65 64 62.5" stroke="#8f455b" stroke-width="1.6" stroke-linecap="round" fill="none" />
      <g class="mouth-happy">
        <path d="M55 61 Q60 69 65 61 Z" fill="#c94670" stroke="#7d2b49" stroke-width="1" />
        <ellipse cx="60" cy="64.6" rx="2.8" ry="1.4" fill="#ff84b6" />
      </g>
      <circle class="mouth-curious" cx="60" cy="63.5" r="2.2" fill="#c95b80" />
      <path class="mouth-sad" d="M55.5 65 Q60 61 64.5 65" stroke="#8f455b" stroke-width="1.7" stroke-linecap="round" fill="none" />

      <!-- Front Bangs + Silver Highlight Ribbon -->
      <path d="M29 45 C30 28, 44 19, 60 19 C76 19, 90 28, 91 45 C87 38, 82 33, 76 42 C72 34, 67 31, 61 42 C57 32, 50 31, 45 43 C40 34, 34 37, 29 45 Z" fill="url(#cuyaHairGrad)" />
      <path d="M41 30 Q51 25 60 29 Q70 25 79 30" stroke="#dbe1f2" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.45" />

      <!-- Cyber Earcups -->
      <rect x="23" y="42" width="9" height="19" rx="4.5" fill="#1e182b" stroke="#ff4fa3" stroke-width="1.5" />
      <rect x="88" y="42" width="9" height="19" rx="4.5" fill="#1e182b" stroke="#ff4fa3" stroke-width="1.5" />
      <circle cx="27.5" cy="51.5" r="2.2" fill="#ff4fa3" />
      <circle cx="92.5" cy="51.5" r="2.2" fill="#ff4fa3" />
    </g>

    <!-- Dynamic State Micro-Effects -->
    <g class="fx-thinking">
      <rect x="78" y="8" width="32" height="17" rx="8.5" fill="#141018" stroke="#FF4FA3" stroke-width="1.2" />
      <circle class="think-dot-1" cx="87" cy="16.5" r="2" fill="#FF4FA3" />
      <circle class="think-dot-2" cx="94" cy="16.5" r="2" fill="#F4EDF2" />
      <circle class="think-dot-3" cx="101" cy="16.5" r="2" fill="#FF4FA3" />
    </g>

    <g class="fx-curious">
      <circle cx="96" cy="17" r="10" fill="#141018" stroke="#FF4FA3" stroke-width="1.3" />
      <text x="96" y="21" text-anchor="middle" font-size="13" font-weight="800" fill="#FF7DC0" font-family="sans-serif">?</text>
    </g>

    <g class="fx-excited">
      <path d="M18 22 L20 16 L22 22 L28 24 L22 26 L20 32 L18 26 L12 24 Z" fill="#FF4FA3" />
      <path d="M98 16 L99.5 12 L101 16 L105 17.5 L101 19 L99.5 23 L98 19 L94 17.5 Z" fill="#F4EDF2" />
      <path d="M92 31 C92 28, 96 28, 96 31 C96 28, 100 28, 100 31 C100 34, 96 37, 96 37 C96 37, 92 34, 92 31 Z" fill="#FF4FA3" />
    </g>

    <g class="fx-sleeping">
      <text class="sleep-z-1" x="85" y="25" font-size="12" font-weight="800" fill="#cfd5e6" font-family="sans-serif">z</text>
      <text class="sleep-z-2" x="95" y="15" font-size="15" font-weight="800" fill="#ff7ec0" font-family="sans-serif">Z</text>
    </g>

    <g class="fx-sad">
      <path d="M84 36 C87 40, 88 43, 86 46 C84 48, 81 46, 82 43 C82.5 40.5, 84 36, 84 36 Z" fill="#8fd3ff" opacity="0.9" />
    </g>
  </g>
</svg>
`;

class CuyaxCompanionManager {
  constructor() {
    this.container = null;
    this.actor = null;
    this.speechEl = null;
    this.state = "idle";
    this.pos = { x: 0, y: 0 };
    this.hasCustomPos = false;
    this.isDragging = false;
    this.dragMoved = false;
    this.pointerId = null;
    this.startPointer = { x: 0, y: 0 };
    this.startPos = { x: 0, y: 0 };
    this.sleepTimer = null;
    this.revertTimer = null;
    this.speechTimer = null;
    this.tapIndex = 0;
  }

  isShareOverlay() {
    const path = window.location.pathname || "";
    return path.endsWith("share.html") || !!document.getElementById("platformBadge");
  }

  isVisibleSetting() {
    return localStorage.getItem(VISIBLE_STORAGE_KEY) !== "false";
  }

  isAnimEnabled() {
    if (localStorage.getItem(REDUCED_MOTION_KEY) === "true") return false;
    if (localStorage.getItem("mori_anim_speed") === "off") return false;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return false;
    return localStorage.getItem(ANIM_STORAGE_KEY) !== "false";
  }

  getLangDict() {
    const lang = localStorage.getItem("mori_lang") || "en";
    return translations[lang] || translations.en || {};
  }

  getSafeBounds() {
    const vw = window.innerWidth || 390;
    const vh = window.innerHeight || 844;
    const isDesktop = vw >= 860;
    const leftRail = isDesktop ? 232 : 12;
    const bottomDock = isDesktop ? 20 : 90;
    const topSafe = 16;
    const rightSafe = 12;
    return {
      minX: leftRail,
      maxX: Math.max(leftRail, vw - PET_W - rightSafe),
      minY: topSafe,
      maxY: Math.max(topSafe, vh - PET_H - bottomDock),
      vw,
      vh,
    };
  }

  getDefaultPosition() {
    const bounds = this.getSafeBounds();
    // Dock cleanly in the bottom-right open corner above the navigation capsule / beside desktop workspace
    return {
      x: bounds.maxX - 4,
      y: Math.max(bounds.minY, bounds.maxY - 6),
    };
  }

  clampPosition(x, y) {
    const b = this.getSafeBounds();
    return {
      x: Math.round(Math.min(b.maxX, Math.max(b.minX, x))),
      y: Math.round(Math.min(b.maxY, Math.max(b.minY, y))),
    };
  }

  loadPosition() {
    try {
      const raw = localStorage.getItem(POS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.xRatio === "number" && typeof parsed.yRatio === "number") {
          const b = this.getSafeBounds();
          const spanX = Math.max(1, b.maxX - b.minX);
          const spanY = Math.max(1, b.maxY - b.minY);
          this.hasCustomPos = true;
          return this.clampPosition(
            b.minX + parsed.xRatio * spanX,
            b.minY + parsed.yRatio * spanY,
          );
        }
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          this.hasCustomPos = true;
          return this.clampPosition(parsed.x, parsed.y);
        }
      }
    } catch (_) {}
    this.hasCustomPos = false;
    return this.getDefaultPosition();
  }

  savePosition() {
    try {
      const b = this.getSafeBounds();
      const spanX = Math.max(1, b.maxX - b.minX);
      const spanY = Math.max(1, b.maxY - b.minY);
      const xRatio = Math.min(1, Math.max(0, (this.pos.x - b.minX) / spanX));
      const yRatio = Math.min(1, Math.max(0, (this.pos.y - b.minY) / spanY));
      localStorage.setItem(
        POS_STORAGE_KEY,
        JSON.stringify({ x: this.pos.x, y: this.pos.y, xRatio, yRatio }),
      );
    } catch (_) {}
  }

  applyPosition(withSnap = false) {
    if (!this.container) return;
    this.pos = this.clampPosition(this.pos.x, this.pos.y);
    this.container.classList.toggle("is-snapping", withSnap);
    this.container.style.transform = `translate3d(${this.pos.x}px, ${this.pos.y}px, 0)`;

    const b = this.getSafeBounds();
    this.container.classList.toggle("flip-speech-down", this.pos.y < 68);
    this.container.classList.toggle("align-speech-left", this.pos.x < b.minX + 60);
    this.container.classList.toggle("align-speech-right", this.pos.x > b.maxX - 60);
  }

  setState(nextState, { duration = 0, speech = null } = {}) {
    if (!this.container) return;
    const valid = new Set([
      "idle",
      "happy",
      "curious",
      "thinking",
      "sleeping",
      "excited",
      "sad",
    ]);
    const target = valid.has(nextState) ? nextState : "idle";
    this.state = target;
    this.container.setAttribute("data-state", target);

    if (this.revertTimer) {
      clearTimeout(this.revertTimer);
      this.revertTimer = null;
    }
    if (duration > 0 && target !== "idle") {
      this.revertTimer = setTimeout(() => {
        if (this.state === target) {
          this.setState("idle");
        }
      }, duration);
    }

    if (speech) {
      this.say(speech);
    }
  }

  say(text, ms = 2400) {
    if (!this.speechEl || !text || !this.isVisibleSetting()) return;
    this.speechEl.textContent = text;
    this.speechEl.classList.add("visible");
    if (this.speechTimer) clearTimeout(this.speechTimer);
    this.speechTimer = setTimeout(() => {
      this.speechEl?.classList.remove("visible");
    }, ms);
  }

  resetSleepTimer() {
    if (this.sleepTimer) clearTimeout(this.sleepTimer);
    if (this.state === "sleeping") {
      this.setState("curious", { duration: 1100 });
    }
    this.sleepTimer = setTimeout(() => {
      if (!this.isDragging && this.state === "idle") {
        this.setState("sleeping");
      }
    }, INACTIVITY_SLEEP_MS);
  }

  refreshVisibilityAndMotion() {
    if (!this.container) return;
    const visible = this.isVisibleSetting();
    const animated = this.isAnimEnabled();
    this.container.classList.toggle("is-hidden", !visible);
    this.container.classList.toggle("is-animated", animated);
    const reduced = localStorage.getItem(REDUCED_MOTION_KEY) === "true";
    document.body?.classList.toggle("reduced-motion", reduced);
  }

  setVisible(val) {
    localStorage.setItem(VISIBLE_STORAGE_KEY, String(Boolean(val)));
    this.refreshVisibilityAndMotion();
    if (val) {
      this.pos = this.loadPosition();
      this.applyPosition(false);
      this.setState("happy", {
        duration: 1800,
        speech: this.getLangDict()["pet-greet-back"] || "I'm back!",
      });
    }
  }

  setAnimated(val) {
    localStorage.setItem(ANIM_STORAGE_KEY, String(Boolean(val)));
    this.refreshVisibilityAndMotion();
  }

  resetPosition() {
    localStorage.removeItem(POS_STORAGE_KEY);
    this.hasCustomPos = false;
    this.pos = this.getDefaultPosition();
    this.applyPosition(true);
    this.setState("happy", {
      duration: 1800,
      speech: this.getLangDict()["pet-pos-reset"] || "Back in spot!",
    });
  }

  handleTap() {
    triggerHaptic?.("light");
    this.resetSleepTimer();
    const dict = this.getLangDict();
    const lines = [
      dict["pet-tap-1"] || "Ready to save!",
      dict["pet-tap-2"] || "Drop a link anytime!",
      dict["pet-tap-3"] || "CUYAX engines online",
      dict["pet-tap-4"] || "Yay~!",
    ];
    const line = lines[this.tapIndex % lines.length];
    const nextState = this.tapIndex % 3 === 1 ? "curious" : "happy";
    this.tapIndex++;
    this.setState(nextState, { duration: 1900, speech: line });
  }

  mount() {
    if (this.isShareOverlay()) return;
    if (this.container && document.body.contains(this.container)) return;

    this.container = document.createElement("div");
    this.container.id = "cuyaxCompanion";
    this.container.className = "cuyax-companion-layer";
    this.container.setAttribute("data-state", "idle");

    this.speechEl = document.createElement("div");
    this.speechEl.id = "cuyaxCompanionSpeech";
    this.speechEl.className = "cuyax-pet-speech";

    this.actor = document.createElement("div");
    this.actor.id = "cuyaxPetActor";
    this.actor.className = "cuyax-pet-actor";
    this.actor.setAttribute("role", "button");
    this.actor.setAttribute("tabindex", "0");
    this.actor.setAttribute(
      "aria-label",
      this.getLangDict()["pet-aria-label"] || "CUYAX Companion",
    );
    this.actor.innerHTML = CUYA_MASCOT_SVG;

    this.container.append(this.speechEl, this.actor);
    document.body.appendChild(this.container);

    this.pos = this.loadPosition();
    this.applyPosition(false);
    this.refreshVisibilityAndMotion();

    this.bindPointerEvents();
    this.bindAppEvents();
    this.resetSleepTimer();
  }

  bindPointerEvents() {
    if (!this.actor) return;

    this.actor.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") {
        return;
      }
      e.stopPropagation();
      this.pointerId = e.pointerId;
      this.isDragging = true;
      this.dragMoved = false;
      this.startPointer = { x: e.clientX, y: e.clientY };
      this.startPos = { ...this.pos };
      try {
        this.actor.setPointerCapture(e.pointerId);
      } catch (_) {}
      this.container?.classList.remove("is-snapping");
      this.resetSleepTimer();
    });

    this.actor.addEventListener("pointermove", (e) => {
      if (!this.isDragging || e.pointerId !== this.pointerId) return;
      const dx = e.clientX - this.startPointer.x;
      const dy = e.clientY - this.startPointer.y;
      if (!this.dragMoved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        this.dragMoved = true;
        this.container?.classList.add("is-dragging");
        this.speechEl?.classList.remove("visible");
        this.setState("curious");
      }
      if (this.dragMoved) {
        this.pos = this.clampPosition(this.startPos.x + dx, this.startPos.y + dy);
        this.applyPosition(false);
      }
    });

    const endPointer = (e) => {
      if (!this.isDragging || e.pointerId !== this.pointerId) return;
      try {
        this.actor.releasePointerCapture(e.pointerId);
      } catch (_) {}
      this.isDragging = false;
      this.pointerId = null;
      this.container?.classList.remove("is-dragging");

      if (this.dragMoved) {
        this.dragMoved = false;
        this.hasCustomPos = true;
        this.applyPosition(true);
        this.savePosition();
        this.setState("happy", { duration: 1200 });
      } else {
        this.handleTap();
      }
    };

    this.actor.addEventListener("pointerup", endPointer);
    this.actor.addEventListener("pointercancel", endPointer);

    this.actor.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.handleTap();
      }
    });
  }

  bindAppEvents() {
    const onResize = () => {
      if (!this.hasCustomPos) {
        this.pos = this.getDefaultPosition();
      }
      this.applyPosition(false);
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(onResize, 120), {
      passive: true,
    });

    ["pointerdown", "keydown", "input"].forEach((evt) => {
      document.addEventListener(evt, () => this.resetSleepTimer(), { passive: true });
    });

    const dict = () => this.getLangDict();

    window.addEventListener("cuyax_analyze_start", () => {
      this.resetSleepTimer();
      this.setState("thinking", { speech: dict()["pet-thinking"] || "Analyzing..." });
    });

    window.addEventListener("cuyax_analyze_success", () => {
      this.resetSleepTimer();
      this.setState("happy", {
        duration: 2400,
        speech: dict()["pet-ready"] || "Links ready!",
      });
    });

    window.addEventListener("cuyax_analyze_error", () => {
      this.resetSleepTimer();
      this.setState("sad", {
        duration: 2600,
        speech: dict()["pet-error"] || "Oops, check link?",
      });
    });

    window.addEventListener("mori_download_started", () => {
      this.resetSleepTimer();
      this.setState("curious", { speech: dict()["pet-downloading"] || "Downloading..." });
    });

    window.addEventListener("mori_file_saved", () => {
      this.resetSleepTimer();
      this.setState("excited", {
        duration: 2800,
        speech: dict()["pet-saved"] || "Saved cleanly!",
      });
    });

    window.addEventListener("mori_download_ended", () => {
      this.resetSleepTimer();
      if (this.state !== "excited" && this.state !== "sad") {
        this.setState("happy", { duration: 2000 });
      }
    });

    window.addEventListener("mori_download_cancelled", () => {
      this.resetSleepTimer();
      this.setState("sad", {
        duration: 1800,
        speech: dict()["pet-cancelled"] || "Cancelled",
      });
    });

    window.addEventListener("cuyax_splash_done", () => {
      if (this.isVisibleSetting()) {
        this.setState("happy", { duration: 1700 });
      }
    });

    window.addEventListener("mori_language_changed", () => {
      if (this.actor) {
        this.actor.setAttribute(
          "aria-label",
          dict()["pet-aria-label"] || "CUYAX Companion",
        );
      }
    });

    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.addEventListener?.(
      "change",
      () => this.refreshVisibilityAndMotion(),
    );
  }

  init() {
    if (this.isShareOverlay()) return;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.mount());
    } else {
      this.mount();
    }
  }
}

export const cuyaxCompanion = new CuyaxCompanionManager();
cuyaxCompanion.init();
window.CuyaxCompanion = cuyaxCompanion;
