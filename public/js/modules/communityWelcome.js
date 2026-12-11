// communityWelcome.js — Official CUYAX Community Welcome popup controller
import { openExternalUrl } from "./core.js";
import { CUYA_MASCOT_SVG } from "./companion.js";

export const HIDE_COMMUNITY_WELCOME_KEY = "cuyax_hide_community_welcome";
export const COMMUNITY_CHANNEL_URL =
  "https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d";
export const COMMUNITY_GROUP_URL =
  "https://chat.whatsapp.com/JPFnTYtMgWk3ZTT5zk7q7d?s=cl&p=a&iam=2";

function renderMascotSafe(container) {
  if (!container || container.childElementCount > 0) return;
  const scopedSvg = CUYA_MASCOT_SVG
    .replace(/cuyaHairGrad/g, "welcomeCuyaHairGrad")
    .replace(/cuyaIrisGrad/g, "welcomeCuyaIrisGrad")
    .replace(/cuyaJacketGrad/g, "welcomeCuyaJacketGrad");
  container.innerHTML = scopedSvg;
}

export function initCommunityWelcome(onComplete = null) {
  const overlay = document.getElementById("communityWelcomeOverlay");
  const mascotSlot = document.getElementById("communityWelcomeMascot");
  const closeX = document.getElementById("closeCommunityWelcomeX");
  const closeBtn = document.getElementById("closeCommunityWelcomeBtn");
  const hideCheckbox = document.getElementById("hideCommunityWelcomeCheckbox");
  const channelBtn = document.getElementById("welcomeWaChannelBtn");
  const groupBtn = document.getElementById("welcomeWaGroupBtn");

  let completed = false;
  const finish = () => {
    if (completed) return;
    completed = true;
    if (typeof onComplete === "function") {
      onComplete();
    }
  };

  if (!overlay) {
    finish();
    return;
  }

  let isHidden = false;
  try {
    isHidden = localStorage.getItem(HIDE_COMMUNITY_WELCOME_KEY) === "true";
  } catch (_) {}

  if (isHidden) {
    overlay.classList.add("hidden");
    finish();
    return;
  }

  renderMascotSafe(mascotSlot);

  const dismiss = () => {
    try {
      if (hideCheckbox?.checked) {
        localStorage.setItem(HIDE_COMMUNITY_WELCOME_KEY, "true");
      }
    } catch (_) {}
    overlay.classList.add("hidden");
    finish();
  };

  closeX?.addEventListener("click", dismiss);
  closeBtn?.addEventListener("click", dismiss);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) dismiss();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.classList.contains("hidden")) {
      dismiss();
    }
  });

  channelBtn?.addEventListener("click", () => {
    openExternalUrl(COMMUNITY_CHANNEL_URL);
  });

  groupBtn?.addEventListener("click", () => {
    openExternalUrl(COMMUNITY_GROUP_URL);
  });

  overlay.classList.remove("hidden");
}
