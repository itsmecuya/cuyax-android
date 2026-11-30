import { useMemo, useRef, useState } from "react";
import {
  CheckSquare,
  Download,
  Flag,
  FolderUp,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X
} from "lucide-react";
import { DownloadQueueOrdering } from "../../core/downloadPowerPolicy";
import type {
  DownloadHistoryEntry,
  DownloadTab,
  HistoryFilter
} from "../../core/models";
import { DownloadHistoryJsonCodec } from "../../core/storage";
import { useCuyax } from "../../state/CuyaxContext";
import { DownloadHistoryRow } from "./DownloadHistoryRow";
import { DownloadsBatterySaverBanner } from "./DownloadsBatterySaverBanner";

export function DownloadsScreen() {
  const {
    preferences,
    history,
    orderedQueue,
    powerStatus,
    isBackgroundDownloadRestricted,
    retryAttempt,
    retrySelected,
    cancelDownload,
    removeAttempt,
    removeSelected,
    restoreRemovedAttempt,
    clearCompleted,
    restoreSampleHistory,
    replaceHistoryWithImported,
    toggleHighPriority,
    setHighPrioritySelected,
    moveQueueItem,
    openDownloadedFile
  } = useCuyax();

  const isId = preferences.language === "id";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedTab, setSelectedTab] = useState<DownloadTab>("QUEUE");
  const [searchQuery, setSearchQuery] = useState("");
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("ALL");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const [lastRemovedEntry, setLastRemovedEntry] = useState<DownloadHistoryEntry | null>(null);

  const activeItems = useMemo(
    () => history.filter((h) => h.status === "ACTIVE" || h.status === "DOWNLOADING"),
    [history]
  );
  const completedItems = useMemo(
    () => history.filter((h) => h.status === "COMPLETED"),
    [history]
  );
  const failedItems = useMemo(
    () => history.filter((h) => h.status === "FAILED"),
    [history]
  );
  const cancelledItems = useMemo(
    () => history.filter((h) => h.status === "CANCELLED"),
    [history]
  );

  const tabCounts: Record<DownloadTab, number> = {
    QUEUE: orderedQueue.length,
    ACTIVE: activeItems.length,
    COMPLETED: completedItems.length,
    FAILED: failedItems.length,
    CANCELLED: cancelledItems.length
  };

  const tabItems = useMemo(() => {
    switch (selectedTab) {
      case "QUEUE":
        return orderedQueue;
      case "ACTIVE":
        return activeItems;
      case "COMPLETED":
        return completedItems;
      case "FAILED":
        return failedItems;
      case "CANCELLED":
        return cancelledItems;
    }
  }, [selectedTab, orderedQueue, activeItems, completedItems, failedItems, cancelledItems]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTabItems = useMemo(() => {
    if (!normalizedQuery) return tabItems;
    return tabItems.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.sourceUrl.toLowerCase().includes(normalizedQuery) ||
        item.platformName.toLowerCase().includes(normalizedQuery)
    );
  }, [tabItems, normalizedQuery]);

  const filteredHistoryItems = useMemo(() => {
    return history.filter((item) => {
      const matchesFilter = (() => {
        switch (historyFilter) {
          case "ALL":
            return true;
          case "COMPLETED":
            return item.status === "COMPLETED";
          case "FAILED":
            return item.status === "FAILED";
          case "CANCELLED":
            return item.status === "CANCELLED";
          case "IN_PROGRESS":
            return (
              item.status === "QUEUED" ||
              item.status === "RETRYING" ||
              item.status === "ACTIVE" ||
              item.status === "DOWNLOADING"
            );
        }
      })();
      if (!matchesFilter) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.sourceUrl.toLowerCase().includes(normalizedQuery) ||
        item.platformName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [history, historyFilter, normalizedQuery]);

  const highPriorityQueueCount = useMemo(
    () => orderedQueue.filter((q) => q.isHighPriority).length,
    [orderedQueue]
  );

  const visibleIds = useMemo(() => {
    const ids = new Set<string>();
    filteredTabItems.forEach((i) => ids.add(i.id));
    filteredHistoryItems.forEach((i) => ids.add(i.id));
    return Array.from(ids);
  }, [filteredTabItems, filteredHistoryItems]);

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportJson = () => {
    const json = DownloadHistoryJsonCodec.exportToJson(history);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cuyax-history-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setTransferNotice(
      isId
        ? `Berhasil mengekspor ${history.length} catatan riwayat ke JSON.`
        : `Exported ${history.length} history record${history.length === 1 ? "" : "s"} to JSON.`
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = DownloadHistoryJsonCodec.parseFromJson(text);
      if (!parsed.ok) {
        setTransferNotice(
          isId ? `Impor JSON gagal: ${parsed.error}` : `JSON import failed: ${parsed.error}`
        );
        return;
      }
      replaceHistoryWithImported(parsed.records);
      setTransferNotice(
        isId
          ? `Berhasil mengimpor ${parsed.records.length} catatan ke riwayat.`
          : `Imported ${parsed.records.length} record${parsed.records.length === 1 ? "" : "s"} into history.`
      );
    } catch {
      setTransferNotice(isId ? "Gagal membaca berkas JSON." : "Unable to read JSON file.");
    }
  };

  const handleRemove = (id: string) => {
    const removed = removeAttempt(id);
    if (removed) setLastRemovedEntry(removed);
  };

  const tabs: { key: DownloadTab; labelEn: string; labelId: string }[] = [
    { key: "QUEUE", labelEn: "Queue", labelId: "Antrean" },
    { key: "ACTIVE", labelEn: "Active", labelId: "Aktif" },
    { key: "COMPLETED", labelEn: "Completed", labelId: "Selesai" },
    { key: "FAILED", labelEn: "Failed", labelId: "Gagal" },
    { key: "CANCELLED", labelEn: "Cancelled", labelId: "Dibatalkan" }
  ];

  const filters: { key: HistoryFilter; labelEn: string; labelId: string; count: number }[] = [
    { key: "ALL", labelEn: "All", labelId: "Semua", count: history.length },
    {
      key: "IN_PROGRESS",
      labelEn: "In Progress",
      labelId: "Berjalan",
      count: orderedQueue.length + activeItems.length
    },
    { key: "COMPLETED", labelEn: "Completed", labelId: "Selesai", count: completedItems.length },
    { key: "FAILED", labelEn: "Failed", labelId: "Gagal", count: failedItems.length },
    { key: "CANCELLED", labelEn: "Cancelled", labelId: "Batal", count: cancelledItems.length }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {isId ? "Unduhan" : "Downloads"}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {isId
            ? "Kelola antrean aktif, prioritas unduhan, ekspor/impor JSON, dan riwayat percobaan."
            : "Manage queued transfers, download priority, JSON export/import, and attempt history."}
        </p>
      </div>

      {/* Battery Saver Banner */}
      {isBackgroundDownloadRestricted && (
        <DownloadsBatterySaverBanner
          batteryLevelPercent={powerStatus.batteryLevelPercent}
          highPriorityQueueCount={highPriorityQueueCount}
          isIndonesian={isId}
        />
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleExportJson}
          disabled={history.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isId ? "Ekspor JSON" : "Export JSON"}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 whitespace-nowrap shrink-0"
        >
          <FolderUp className="h-3.5 w-3.5" />
          <span>{isId ? "Impor JSON" : "Import JSON"}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            void handleImportFile(e);
          }}
        />

        <button
          type="button"
          onClick={() => {
            setSelectionMode((v) => !v);
            setSelectedIds(new Set());
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            selectionMode
              ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
              : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900"
          }`}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>{selectionMode ? (isId ? "Selesai Pilih" : "Done") : isId ? "Pilih" : "Select"}</span>
        </button>

        {selectionMode && visibleIds.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedIds(new Set(visibleIds))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 whitespace-nowrap shrink-0"
          >
            <span>{isId ? "Pilih Semua" : "Select All"}</span>
          </button>
        )}

        {completedItems.length > 0 && (
          <button
            type="button"
            onClick={clearCompleted}
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isId ? "Bersihkan Selesai" : "Clear Completed"}</span>
          </button>
        )}
      </div>

      {/* Batch Action Bar */}
      {selectionMode && selectedIds.size > 0 && (
        <div className="rounded-xl border border-[#DB2777]/30 dark:border-[#F472B6]/30 bg-[#FCE7F3]/50 dark:bg-[#500724]/40 px-4 py-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#9D174D] dark:text-[#FBCFE8] mr-auto tabular-nums">
            {isId ? `${selectedIds.size} dipilih` : `${selectedIds.size} selected`}
          </span>
          <button
            type="button"
            onClick={() => {
              retrySelected(Array.from(selectedIds));
              setSelectionMode(false);
              setSelectedIds(new Set());
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isId ? "Coba Lagi" : "Retry"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHighPrioritySelected(Array.from(selectedIds), true);
              setSelectionMode(false);
              setSelectedIds(new Set());
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>{isId ? "Prioritas Tinggi" : "Set High Priority"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              removeSelected(Array.from(selectedIds));
              setSelectionMode(false);
              setSelectedIds(new Set());
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#DC2626] px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isId ? "Hapus" : "Remove"}</span>
          </button>
        </div>
      )}

      {/* Notices */}
      {transferNotice && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
            {transferNotice}
          </span>
          <button
            type="button"
            onClick={() => setTransferNotice(null)}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {lastRemovedEntry && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-xs text-zinc-700 dark:text-zinc-300 truncate">
            {isId
              ? `Dihapus: ${lastRemovedEntry.title}`
              : `Removed: ${lastRemovedEntry.title}`}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                restoreRemovedAttempt(lastRemovedEntry);
                setLastRemovedEntry(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#DB2777] dark:text-[#F472B6] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isId ? "Urungkan" : "Undo"}</span>
            </button>
            <button
              type="button"
              onClick={() => setLastRemovedEntry(null)}
              className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            isId
              ? "Cari judul, URL, atau platform..."
              : "Search by title, URL, or platform..."
          }
          className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] pl-10 pr-10 py-2.5 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:border-[#DB2777] dark:focus:border-[#F472B6] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category Tabs */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const active = selectedTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedTab(tab.key)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? "border-[#DB2777] dark:border-[#F472B6] text-[#DB2777] dark:text-[#F472B6]"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              <span>{isId ? tab.labelId : tab.labelEn}</span>
              <span className="font-mono text-[11px] opacity-80 tabular-nums">
                ({tabCounts[tab.key]})
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <section className="space-y-3">
        {selectedTab === "QUEUE" && (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isId
              ? "Item prioritas tinggi selalu diproses di bagian atas antrean dan melewati jeda Hemat Baterai."
              : "High-priority items stay at the top of the queue and bypass Battery Saver pausing."}
          </p>
        )}

        {filteredTabItems.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#18181B]/60 p-6 text-center space-y-1.5">
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {isId ? "Tidak ada item di tab ini" : "No items in this view"}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Tambahkan URL langsung atau varian video dari Beranda untuk mulai mengantre."
                : "Queue a direct media file or extracted variant from Home to see transfers here."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredTabItems.map((entry, idx) => (
              <DownloadHistoryRow
                key={entry.id}
                entry={entry}
                isIndonesian={isId}
                selectionMode={selectionMode}
                selected={selectedIds.has(entry.id)}
                queuePosition={selectedTab === "QUEUE" ? idx + 1 : undefined}
                canMoveUp={
                  selectedTab === "QUEUE" &&
                  DownloadQueueOrdering.canMoveUp(orderedQueue, entry.id)
                }
                canMoveDown={
                  selectedTab === "QUEUE" &&
                  DownloadQueueOrdering.canMoveDown(orderedQueue, entry.id)
                }
                isBatterySaverRestricted={isBackgroundDownloadRestricted}
                onToggleSelected={() => toggleSelected(entry.id)}
                onRetry={() => retryAttempt(entry.id)}
                onCancel={() => cancelDownload(entry.id)}
                onRemove={() => handleRemove(entry.id)}
                onTogglePriority={() => toggleHighPriority(entry.id)}
                onMoveUp={
                  selectedTab === "QUEUE" ? () => moveQueueItem(entry.id, -1) : undefined
                }
                onMoveDown={
                  selectedTab === "QUEUE" ? () => moveQueueItem(entry.id, 1) : undefined
                }
                onOpenFile={() => {
                  void openDownloadedFile(entry);
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Attempt History */}
      <section className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            {isId ? "Riwayat Percobaan" : "Attempt History"}
          </h2>
          {history.length === 0 && (
            <button
              type="button"
              onClick={restoreSampleHistory}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-3 py-1.5 text-xs font-semibold text-white dark:text-zinc-950"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isId ? "Pulihkan Riwayat Sampel" : "Restore Sample History"}</span>
            </button>
          )}
        </div>

        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((f) => {
            const active = historyFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setHistoryFilter(f.key)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                <span>{isId ? f.labelId : f.labelEn}</span>
                <span className="font-mono text-[10px] opacity-80">({f.count})</span>
              </button>
            );
          })}
        </div>

        {filteredHistoryItems.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 text-center space-y-2">
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {isId ? "Riwayat kosong" : "No matching history entries"}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Ubah kata kunci pencarian atau pulihkan data sampel untuk melihat log riwayat."
                : "Adjust your search/filter or restore sample history records."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredHistoryItems.map((entry) => (
              <DownloadHistoryRow
                key={`hist-${entry.id}`}
                entry={entry}
                isIndonesian={isId}
                selectionMode={selectionMode}
                selected={selectedIds.has(entry.id)}
                isBatterySaverRestricted={isBackgroundDownloadRestricted}
                onToggleSelected={() => toggleSelected(entry.id)}
                onRetry={() => retryAttempt(entry.id)}
                onCancel={() => cancelDownload(entry.id)}
                onRemove={() => handleRemove(entry.id)}
                onTogglePriority={() => toggleHighPriority(entry.id)}
                onOpenFile={() => {
                  void openDownloadedFile(entry);
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
