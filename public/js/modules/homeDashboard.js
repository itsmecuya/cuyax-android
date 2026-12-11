// homeDashboard.js — Home summary metrics, recent downloads feed, platform category filter, & queue sync
import { translations } from "../i18n/index.js";
import { showModal, escapeHtml } from "../ui.js";
import { onHistoryItemClick } from "./history.js";
import { currentLang, switchToSingleMode, downloadBtn } from "./core.js";

function renderHomeStatsAndRecent() {
  const totalSavedEl = document.getElementById("homeStatDownloads");
  const historyCountEl = document.getElementById("homeStatHistory");
  const recentListEl = document.getElementById("homeRecentList");
  const recentEmptyEl = document.getElementById("homeRecentEmpty");

  let history = [];
  try {
    history = JSON.parse(localStorage.getItem("mori_history") || "[]");
  } catch (_) {}

  const storedCount = parseInt(localStorage.getItem("mori_dl_count") || "0", 10);
  const totalCount = Math.max(storedCount, history.length);

  if (totalSavedEl) totalSavedEl.textContent = totalCount.toLocaleString();
  if (historyCountEl) historyCountEl.textContent = history.length.toLocaleString();

  if (!recentListEl) return;

  const recentItems = history.slice(0, 3);
  recentListEl.innerHTML = "";

  if (recentItems.length === 0) {
    recentListEl.classList.add("hidden");
    recentEmptyEl?.classList.remove("hidden");
    return;
  }

  recentEmptyEl?.classList.add("hidden");
  recentListEl.classList.remove("hidden");

  const lang = translations[currentLang] || translations.en || {};
  const placeholderThumb =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23888'%3E%3Cpath d='M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z'/%3E%3C/svg%3E";

  recentItems.forEach((item) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "cuyax-recent-row";

    const thumb =
      item.localThumbnail ||
      (item.thumbnail && !item.thumbnail.startsWith("thumb_")
        ? item.thumbnail
        : "") ||
      placeholderThumb;
    const savedFiles = item.localFiles?.length || 0;
    const dateText = item.timestamp
      ? new Date(item.timestamp).toLocaleDateString([], {
          month: "short",
          day: "numeric",
        })
      : "";
    const metaLabel =
      savedFiles > 0
        ? `${savedFiles} ${lang["label-files-saved"] || "saved"}`
        : dateText || lang["status-ready"] || "Ready";

    row.innerHTML = `
      <div class="cuyax-recent-thumb">
        <img src="${escapeHtml(thumb)}" alt="" referrerpolicy="no-referrer" />
      </div>
      <div class="cuyax-recent-info">
        <div class="cuyax-recent-title">${escapeHtml(item.title || "Media")}</div>
        <div class="cuyax-recent-meta">${escapeHtml(metaLabel)}</div>
      </div>
      <span class="cuyax-recent-arrow" aria-hidden="true">›</span>
    `;

    row.querySelector("img")?.addEventListener(
      "error",
      (ev) => {
        ev.currentTarget.src = placeholderThumb;
      },
      { once: true },
    );

    row.addEventListener("click", () => {
      if (typeof onHistoryItemClick === "function") {
        onHistoryItemClick(item);
      } else {
        showModal(item, (url) => {
          switchToSingleMode(url);
          downloadBtn?.click();
        });
      }
    });

    recentListEl.appendChild(row);
  });
}

function initPlatformCategoryFilters() {
  const filterBar = document.getElementById("platformCategoryBar");
  const platformRail = document.getElementById("platformDiscoveryGrid");
  if (!filterBar || !platformRail) return;

  filterBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".cuyax-cat-tab[data-category]");
    if (!btn) return;
    const cat = btn.getAttribute("data-category");

    filterBar.querySelectorAll(".cuyax-cat-tab").forEach((el) => {
      el.classList.toggle("active", el === btn);
    });

    platformRail.querySelectorAll(".platform-card").forEach((card) => {
      const cardCat = card.getAttribute("data-cat") || "all";
      const match = cat === "all" || cardCat.split(" ").includes(cat);
      card.classList.toggle("hidden", !match);
    });
  });
}

function initHomeQueueChip() {
  const chip = document.getElementById("homeQueueChip");
  if (!chip) return;
  chip.addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("downloadBubbleBtn")?.click();
  });

  const syncChip = () => {
    const countEl = document.getElementById("homeQueueCount");
    const dbBadge = document.getElementById("dbBadge");
    const hasActive = document.body?.classList.contains("has-active-downloads");
    chip.classList.toggle("is-active", Boolean(hasActive));
    if (countEl) {
      countEl.textContent = hasActive ? dbBadge?.textContent || "1" : "0";
    }
  };

  window.addEventListener("cuyax_queue_updated", () => setTimeout(syncChip, 40));
  window.addEventListener("mori_download_started", () => setTimeout(syncChip, 60));
  window.addEventListener("mori_download_ended", () => setTimeout(syncChip, 60));
  window.addEventListener("mori_download_cancelled", () => setTimeout(syncChip, 60));
  window.addEventListener("mori_file_saved", () => setTimeout(syncChip, 60));
  setTimeout(syncChip, 250);
}

export function initHomeDashboard() {
  renderHomeStatsAndRecent();
  initPlatformCategoryFilters();
  initHomeQueueChip();

  [
    "mori_file_saved",
    "mori_download_ended",
    "mori_favorite_toggled",
    "cuyax_analyze_success",
    "mori_language_changed",
  ].forEach((evt) => {
    window.addEventListener(evt, () => setTimeout(renderHomeStatsAndRecent, 40));
  });
}
