import React, { useMemo, useRef } from 'react';
import {
  CheckSquare,
  Download,
  Flag,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DownloadQueueOrdering } from '../../core/downloadQueueOrdering';
import { useCuyax } from '../../state/CuyaxContext';
import { DownloadHistoryItem, DownloadTab, HistoryFilter } from '../../types/cuyax';
import { DownloadHistoryRow } from './DownloadHistoryRow';
import { DownloadsBatterySaverBanner } from './DownloadsBatterySaverBanner';

function matchesTab(item: DownloadHistoryItem, tab: DownloadTab): boolean {
  switch (tab) {
    case 'QUEUE':
      return item.status === 'QUEUED' || item.status === 'RETRYING';
    case 'ACTIVE':
      return item.status === 'ACTIVE' || item.status === 'DOWNLOADING';
    case 'COMPLETED':
      return item.status === 'COMPLETED';
    case 'FAILED':
      return item.status === 'FAILED';
    case 'CANCELLED':
      return item.status === 'CANCELLED';
  }
}

function matchesFilter(item: DownloadHistoryItem, filter: HistoryFilter): boolean {
  switch (filter) {
    case 'ALL':
      return true;
    case 'COMPLETED':
      return item.status === 'COMPLETED';
    case 'FAILED':
      return item.status === 'FAILED';
    case 'CANCELLED':
      return item.status === 'CANCELLED';
    case 'IN_PROGRESS':
      return (
        item.status === 'QUEUED' ||
        item.status === 'RETRYING' ||
        item.status === 'ACTIVE' ||
        item.status === 'DOWNLOADING'
      );
  }
}

export function DownloadsScreen() {
  const {
    preferences,
    powerStatus,
    isBackgroundDownloadRestricted,
    history,
    orderedQueue,
    highPriorityQueueCount,
    selectedTab,
    setSelectedTab,
    historyFilter,
    setHistoryFilter,
    searchQuery,
    setSearchQuery,
    isSelectionMode,
    toggleSelectionMode,
    selectedIds,
    toggleSelection,
    toggleSelectAll,
    transferNotice,
    clearTransferNotice,
    notifyExportSuccess,
    notifyTransferError,
    lastRemovedItem,
    undoRemove,
    dismissUndo,
    retryAttempt,
    retrySelected,
    cancelDownload,
    removeAttempt,
    removeSelected,
    clearCompleted,
    restoreSampleHistory,
    toggleHighPriority,
    setHighPrioritySelected,
    moveQueueItemUp,
    moveQueueItemDown,
    importHistoryJson,
    buildExportJson,
    openDownloadedFile,
  } = useCuyax();

  const isId = preferences.language === 'id';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tabItems = useMemo(() => {
    if (selectedTab === 'QUEUE') return orderedQueue;
    return history.filter((item) => matchesTab(item, selectedTab));
  }, [history, orderedQueue, selectedTab]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (!matchesFilter(item, historyFilter)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.platformName.toLowerCase().includes(q) ||
        item.sourceUrl.toLowerCase().includes(q)
      );
    });
  }, [history, historyFilter, searchQuery]);

  const visibleHistoryIds = useMemo(() => filteredHistory.map((h) => h.id), [filteredHistory]);

  const tabs: { id: DownloadTab; labelEn: string; labelId: string; count: number }[] = [
    {
      id: 'QUEUE',
      labelEn: 'Queue',
      labelId: 'Antrean',
      count: orderedQueue.length,
    },
    {
      id: 'ACTIVE',
      labelEn: 'Active',
      labelId: 'Aktif',
      count: history.filter((h) => matchesTab(h, 'ACTIVE')).length,
    },
    {
      id: 'COMPLETED',
      labelEn: 'Completed',
      labelId: 'Selesai',
      count: history.filter((h) => matchesTab(h, 'COMPLETED')).length,
    },
    {
      id: 'FAILED',
      labelEn: 'Failed',
      labelId: 'Gagal',
      count: history.filter((h) => matchesTab(h, 'FAILED')).length,
    },
    {
      id: 'CANCELLED',
      labelEn: 'Cancelled',
      labelId: 'Dibatalkan',
      count: history.filter((h) => matchesTab(h, 'CANCELLED')).length,
    },
  ];

  const filters: { id: HistoryFilter; labelEn: string; labelId: string; count: number }[] = [
    { id: 'ALL', labelEn: 'All', labelId: 'Semua', count: history.length },
    {
      id: 'IN_PROGRESS',
      labelEn: 'In Progress',
      labelId: 'Berjalan',
      count: history.filter((h) => matchesFilter(h, 'IN_PROGRESS')).length,
    },
    {
      id: 'COMPLETED',
      labelEn: 'Completed',
      labelId: 'Selesai',
      count: history.filter((h) => matchesFilter(h, 'COMPLETED')).length,
    },
    {
      id: 'FAILED',
      labelEn: 'Failed',
      labelId: 'Gagal',
      count: history.filter((h) => matchesFilter(h, 'FAILED')).length,
    },
    {
      id: 'CANCELLED',
      labelEn: 'Cancelled',
      labelId: 'Dibatalkan',
      count: history.filter((h) => matchesFilter(h, 'CANCELLED')).length,
    },
  ];

  const handleExport = () => {
    try {
      const { payload, count } = buildExportJson();
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cuyax_history_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notifyExportSuccess(count);
    } catch {
      notifyTransferError(isId ? 'Gagal mengekspor cadangan JSON.' : 'Failed to export JSON backup.');
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      importHistoryJson(text);
    } catch {
      notifyTransferError(isId ? 'Gagal membaca berkas JSON.' : 'Failed to read JSON file.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Toolbar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Unduhan & Antrean' : 'Downloads & Queue'}
          </h1>
          <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Kelola antrean prioritas, transfer aktif, dan cadangan riwayat JSON.'
              : 'Manage priority queue ordering, active transfers, and JSON history backups.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] hover:border-[#DB2777] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
            <span>{isId ? 'Ekspor JSON' : 'Export History'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] hover:border-[#DB2777] whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
            <span>{isId ? 'Impor JSON' : 'Import History'}</span>
          </button>

          <button
            type="button"
            onClick={clearCompleted}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA] whitespace-nowrap shrink-0"
          >
            <span>{isId ? 'Bersihkan Selesai' : 'Clear Completed'}</span>
          </button>
        </div>
      </div>

      {isBackgroundDownloadRestricted && (
        <DownloadsBatterySaverBanner
          language={preferences.language}
          batteryPercent={powerStatus.batteryLevelPercent}
          highPriorityQueueCount={highPriorityQueueCount}
        />
      )}

      {transferNotice && (
        <div
          className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium ${
            transferNotice.isError
              ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-[#FCE7F3]/50 dark:bg-[#500724]/50 border-[#F472B6]/40 text-[#831843] dark:text-[#FBCFE8]'
          }`}
        >
          <span>{transferNotice.message}</span>
          <button
            type="button"
            onClick={clearTransferNotice}
            className="p-1 rounded hover:opacity-75 shrink-0"
            aria-label={isId ? 'Tutup notifikasi' : 'Dismiss notice'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {lastRemovedItem && (
        <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <span className="text-[#09090B] dark:text-[#FAFAFA] truncate">
            {isId
              ? `Dihapus: ${lastRemovedItem.title}`
              : `Removed: ${lastRemovedItem.title}`}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={undoRemove}
              className="font-semibold text-[#DB2777] dark:text-[#F472B6] hover:underline"
            >
              {isId ? 'Urungkan' : 'Undo'}
            </button>
            <button
              type="button"
              onClick={dismissUndo}
              className="text-[#52525B] dark:text-[#A1A1AA]"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Queue / Status Tabs */}
      <section className="space-y-3">
        <div className="flex flex-wrap gap-1.5 border-b border-[#E4E4E7] dark:border-[#27272A] pb-2">
          {tabs.map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                }`}
              >
                <span>{isId ? tab.labelId : tab.labelEn}</span>
                <span className="font-mono tabular-nums opacity-85">{tab.count}</span>
              </button>
            );
          })}
        </div>

        {tabItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] p-6 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Tidak ada item pada tab ini.'
              : 'No items in this view.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {tabItems.map((item, idx) => (
              <DownloadHistoryRow
                key={`tab-${item.id}`}
                item={item}
                language={preferences.language}
                isSelectionMode={isSelectionMode}
                isSelected={selectedIds.has(item.id)}
                queuePosition={selectedTab === 'QUEUE' ? idx + 1 : undefined}
                canMoveUp={
                  selectedTab === 'QUEUE'
                    ? DownloadQueueOrdering.canMoveUp(orderedQueue, item.id)
                    : false
                }
                canMoveDown={
                  selectedTab === 'QUEUE'
                    ? DownloadQueueOrdering.canMoveDown(orderedQueue, item.id)
                    : false
                }
                onToggleSelect={toggleSelection}
                onToggleHighPriority={toggleHighPriority}
                onMoveUp={moveQueueItemUp}
                onMoveDown={moveQueueItemDown}
                onOpenFile={(h) => openDownloadedFile(h)}
                onCancel={cancelDownload}
                onRetry={retryAttempt}
                onRemove={removeAttempt}
              />
            ))}
          </div>
        )}
      </section>

      {/* Attempt History */}
      <section className="space-y-3 pt-2 border-t border-[#E4E4E7] dark:border-[#27272A]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Riwayat Percobaan' : 'Attempt History'}
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectionMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 ${
                isSelectionMode
                  ? 'border-[#DB2777] bg-[#FCE7F3] text-[#831843] dark:bg-[#500724] dark:text-[#FBCFE8]'
                  : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA]'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{isId ? 'Pilih' : 'Select'}</span>
            </button>

            {visibleHistoryIds.length > 0 && (
              <button
                type="button"
                onClick={() => toggleSelectAll(visibleHistoryIds)}
                className="px-3 py-1.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA] whitespace-nowrap shrink-0"
              >
                {isId ? 'Pilih Semua' : 'Select All'}
              </button>
            )}
          </div>
        </div>

        {/* Multi-select batch action bar */}
        {isSelectionMode && selectedIds.size > 0 && (
          <div className="rounded-xl border border-[#DB2777]/40 bg-[#FCE7F3]/40 dark:bg-[#500724]/40 p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-[#831843] dark:text-[#FBCFE8]">
              {selectedIds.size} {isId ? 'dipilih' : 'selected'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHighPrioritySelected(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] whitespace-nowrap shrink-0"
              >
                <Flag className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
                <span>{isId ? 'Prioritas Tinggi' : 'High Priority'}</span>
              </button>
              <button
                type="button"
                onClick={retrySelected}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
                <span>{isId ? 'Coba Ulang Terpilih' : 'Retry Selected'}</span>
              </button>
              <button
                type="button"
                onClick={removeSelected}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isId ? 'Hapus Terpilih' : 'Delete Selected'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#52525B] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isId ? 'Cari judul, platform, atau URL...' : 'Search title, platform, or URL...'}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-sm text-[#09090B] dark:text-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#DB2777]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => {
              const active = historyFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setHistoryFilter(f.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FCE7F3] text-[#831843] dark:bg-[#500724] dark:text-[#FBCFE8]'
                      : 'border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  <span>{isId ? f.labelId : f.labelEn}</span>
                  <span className="font-mono tabular-nums">{f.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] p-8 text-center space-y-3">
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
              {isId
                ? 'Tidak ada riwayat percobaan yang cocok.'
                : 'No matching download history records.'}
            </p>
            {history.length === 0 && (
              <button
                type="button"
                onClick={restoreSampleHistory}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold"
              >
                {isId ? 'Pulihkan Riwayat Contoh' : 'Restore Sample History'}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredHistory.map((item) => (
              <DownloadHistoryRow
                key={`hist-${item.id}`}
                item={item}
                language={preferences.language}
                isSelectionMode={isSelectionMode}
                isSelected={selectedIds.has(item.id)}
                onToggleSelect={toggleSelection}
                onToggleHighPriority={toggleHighPriority}
                onOpenFile={(h) => openDownloadedFile(h)}
                onCancel={cancelDownload}
                onRetry={retryAttempt}
                onRemove={removeAttempt}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
