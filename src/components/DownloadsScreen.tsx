import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Film,
  Image,
  Link2,
  Music,
  RefreshCw,
  RotateCw,
  Search,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  countHistoryByFilter,
  filterDownloadHistory,
  formatAttemptTimestamp,
  importHistoryFromJson,
  inferMediaTypeFromUrl,
  searchDownloadHistory,
  toggleSelectAllIds,
  toggleSelectionId,
} from '../core/downloadHistory';
import {
  clampSwipeOffset,
  computeDismissThresholdPx,
  computeSwipeProgress,
  resolveAxisLock,
  shouldDismissOnRelease,
  type SwipeAxisLock,
} from '../core/swipeGesture';
import type { CuyaxCopy } from '../core/i18n';
import type {
  AppLanguage,
  DownloadAttemptStatus,
  DownloadHistoryRecord,
  DownloadTab,
  HistoryMediaType,
  HistoryStatusFilter,
} from '../types/cuyax';

interface DownloadsScreenProps {
  copy: CuyaxCopy;
  language: AppLanguage;
  history: DownloadHistoryRecord[];
  onRetryAttempt: (id: string) => void;
  onRemoveAttempt: (id: string) => void;
  onRestoreAttempt: (record: DownloadHistoryRecord) => void;
  onClearCompleted: () => void;
  onRetrySelected: (selectedIds: ReadonlySet<string>) => void;
  onRemoveSelected: (selectedIds: ReadonlySet<string>) => void;
  onRestoreSampleHistory: () => void;
  onExportHistory: () => string;
  onImportHistory: (
    records: DownloadHistoryRecord[],
  ) => { addedCount: number; updatedCount: number };
}

const TABS: Array<{ tab: DownloadTab; statuses: DownloadAttemptStatus[] }> = [
  { tab: 'queue', statuses: ['queued', 'retrying'] },
  { tab: 'active', statuses: ['active'] },
  { tab: 'completed', statuses: ['completed'] },
  { tab: 'failed', statuses: ['failed'] },
];

const HISTORY_FILTERS: HistoryStatusFilter[] = ['all', 'completed', 'failed', 'in_progress'];

const STATUS_STYLE_MAP: Record<
  DownloadAttemptStatus,
  { containerClass: string; textClass: string }
> = {
  completed: {
    containerClass: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
    textClass: 'font-semibold text-emerald-700 dark:text-emerald-400',
  },
  retrying: {
    containerClass: 'bg-pink-500/12 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400',
    textClass: 'font-semibold text-pink-600 dark:text-pink-400',
  },
  active: {
    containerClass: 'bg-pink-500/12 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400',
    textClass: 'font-semibold text-pink-600 dark:text-pink-400',
  },
  queued: {
    containerClass: 'bg-zinc-500/10 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
    textClass: 'font-semibold text-zinc-700 dark:text-zinc-300',
  },
  failed: {
    containerClass: 'bg-red-500/12 text-red-600 dark:bg-red-500/15 dark:text-red-400',
    textClass: 'font-semibold text-red-600 dark:text-red-400',
  },
};

const MEDIA_PREVIEW_STYLE_MAP: Record<
  HistoryMediaType,
  { containerClass: string; code: string }
> = {
  video: {
    containerClass: 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    code: 'VID',
  },
  image: {
    containerClass: 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    code: 'IMG',
  },
  audio: {
    containerClass: 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    code: 'AUD',
  },
  document: {
    containerClass: 'bg-zinc-500/10 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    code: 'DOC',
  },
  link: {
    containerClass: 'bg-zinc-500/10 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
    code: 'URL',
  },
};

function MediaPreviewThumbnail({
  mediaType,
  label,
}: {
  mediaType: HistoryMediaType;
  label: string;
}) {
  const { containerClass, code } = MEDIA_PREVIEW_STYLE_MAP[mediaType];
  return (
    <div
      data-testid={`media-preview-${mediaType}`}
      data-media-type={mediaType}
      title={label}
      aria-label={label}
      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl ring-1 ring-black/5 ring-inset dark:ring-white/10 ${containerClass}`}
    >
      {mediaType === 'video' && <Film className="h-4.5 w-4.5" aria-hidden="true" />}
      {mediaType === 'image' && <Image className="h-4.5 w-4.5" aria-hidden="true" />}
      {mediaType === 'audio' && <Music className="h-4.5 w-4.5" aria-hidden="true" />}
      {mediaType === 'document' && <FileText className="h-4.5 w-4.5" aria-hidden="true" />}
      {mediaType === 'link' && <Link2 className="h-4.5 w-4.5" aria-hidden="true" />}
      <span className="font-mono text-[9px] font-semibold leading-none tracking-wider">
        {code}
      </span>
    </div>
  );
}

function StatusIcon({ status }: { status: DownloadAttemptStatus }) {
  const { containerClass } = STATUS_STYLE_MAP[status];
  const iconName =
    status === 'completed'
      ? 'CheckCircle'
      : status === 'failed'
        ? 'ErrorOutline'
        : status === 'retrying'
          ? 'Refresh'
          : status === 'active'
            ? 'Downloading'
            : 'Queued';
  return (
    <span
      data-testid={`status-icon-${status}`}
      data-icon={iconName}
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ring-1 ring-black/5 ring-inset dark:ring-white/10 ${containerClass}`}
    >
      {status === 'completed' && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'retrying' && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'active' && <ArrowDownCircle className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'queued' && <Clock className="h-3.5 w-3.5" aria-hidden="true" />}
      {status === 'failed' && <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />}
    </span>
  );
}

interface HistoryRowProps {
  item: DownloadHistoryRecord;
  copy: CuyaxCopy;
  language: AppLanguage;
  swipeEnabled: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onRetry: () => void;
  onRemove: () => void;
}

function isInteractiveChildTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.closest('button, input, label, a, select, textarea') !== null;
}

function HistoryRow({
  item,
  copy,
  language,
  swipeEnabled,
  isSelected = false,
  onToggleSelect,
  onRetry,
  onRemove,
}: HistoryRowProps) {
  const statusLabel = copy.downloads.statusLabels[item.status];
  const formattedTime = formatAttemptTimestamp(item.attemptedAtIso, language);
  const note = language === 'id' ? item.noteId : item.noteEn;
  const { textClass } = STATUS_STYLE_MAP[item.status];
  const mediaType = inferMediaTypeFromUrl(item.sourceUrl, item.platformName);
  const mediaLabel = copy.downloads.mediaTypes[mediaType];

  const rowRef = useRef<HTMLLIElement | null>(null);
  const dismissTimerRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    axisLock: SwipeAxisLock;
    width: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    axisLock: 'idle',
    width: 360,
  });

  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  const dismissThreshold = computeDismissThresholdPx(gestureRef.current.width);
  const swipeProgress = computeSwipeProgress(offsetX, dismissThreshold);
  const readyToDismiss = swipeProgress >= 1 || isDismissing;

  const resetGesture = () => {
    gestureRef.current.active = false;
    gestureRef.current.axisLock = 'idle';
    setIsDragging(false);
    setOffsetX(0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeEnabled || isDismissing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (isInteractiveChildTarget(e.target)) return;

    const width = rowRef.current?.getBoundingClientRect().width ?? 360;
    const now = performance.now();
    didSwipeRef.current = false;
    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: now,
      velocityX: 0,
      axisLock: 'idle',
      width,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId || isDismissing) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.axisLock === 'idle') {
      const nextLock = resolveAxisLock(dx, dy);
      if (nextLock === 'idle') return;
      if (nextLock === 'vertical') {
        g.active = false;
        g.axisLock = 'vertical';
        return;
      }
      g.axisLock = 'horizontal';
      if (dx < 0) {
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic or unsupported pointer capture in automated environments.
        }
      }
    }

    if (g.axisLock !== 'horizontal') return;

    const now = performance.now();
    const dt = Math.max(1, now - g.lastTime);
    g.velocityX = (e.clientX - g.lastX) / dt;
    g.lastX = e.clientX;
    g.lastTime = now;

    if (dx < -4) {
      didSwipeRef.current = true;
    }

    const clamped = clampSwipeOffset(dx, Math.max(g.width, 320));
    setOffsetX(clamped);
  };

  const handlePointerFinish = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released.
      }
    }

    const wasHorizontal = g.axisLock === 'horizontal';
    const currentVelocity = g.velocityX;
    const width = g.width;
    g.active = false;
    g.axisLock = 'idle';

    if (!wasHorizontal || cancelled) {
      setIsDragging(false);
      setOffsetX(0);
      return;
    }

    if (
      shouldDismissOnRelease({
        offsetX,
        containerWidth: width,
        velocityX: currentVelocity,
      })
    ) {
      setIsDragging(false);
      setIsDismissing(true);
      setOffsetX(-Math.max(width, 360));
      dismissTimerRef.current = window.setTimeout(() => {
        onRemove();
      }, 145);
    } else {
      resetGesture();
    }
  };

  const handleCardClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onToggleSelect?.();
  };

  const showBackdrop = swipeProgress > 0.02 || isDismissing;

  return (
    <li
      ref={rowRef}
      data-testid={`swipe-row-${item.id}`}
      data-swipe-offset={Math.round(offsetX)}
      data-swipe-ready={readyToDismiss ? 'true' : 'false'}
      className="relative overflow-hidden rounded-2xl"
    >
      <div
        aria-hidden="true"
        data-testid={`swipe-delete-backdrop-${item.id}`}
        style={{ opacity: showBackdrop ? Math.min(1, 0.25 + swipeProgress * 0.75) : 0 }}
        className={`pointer-events-none absolute inset-0 flex items-center justify-end rounded-2xl px-6 text-white transition-opacity duration-100 ${
          readyToDismiss ? 'bg-red-600 dark:bg-red-600' : 'bg-red-500/90 dark:bg-red-600/85'
        }`}
      >
        <div
          style={{
            transform: `scale(${0.9 + swipeProgress * 0.14})`,
          }}
          className="flex items-center gap-2 text-xs font-semibold tracking-wide transition-transform duration-100"
        >
          <Trash2 className="h-4 w-4 shrink-0" />
          <span>{copy.downloads.swipeDeleteLabel}</span>
        </div>
      </div>

      <div
        onClick={handleCardClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => handlePointerFinish(e, false)}
        onPointerCancel={(e) => handlePointerFinish(e, true)}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          opacity: isDismissing ? 0 : 1,
          touchAction: swipeEnabled ? 'pan-y' : 'auto',
        }}
        className={`relative flex flex-col gap-3 rounded-2xl border bg-white p-4 select-none sm:flex-row sm:items-center sm:justify-between dark:bg-zinc-900 ${
          isDragging
            ? 'transition-none'
            : 'transition-[transform,opacity,border-color] duration-150 ease-out'
        } ${
          onToggleSelect ? 'cursor-pointer' : swipeEnabled ? 'cursor-grab active:cursor-grabbing' : ''
        } ${
          isSelected
            ? 'border-pink-500 dark:border-pink-400'
            : 'border-zinc-200 dark:border-zinc-800'
        }`}
      >
        <div className="flex min-w-0 items-start gap-3">
          {onToggleSelect && (
            <label
              onClick={(e) => e.stopPropagation()}
              className="flex h-12 w-6 shrink-0 cursor-pointer items-center justify-center"
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={onToggleSelect}
                aria-label={`${copy.downloads.selectItemPrefix} ${item.title}`}
                className="h-4.5 w-4.5 cursor-pointer rounded border-zinc-300 accent-pink-600 dark:border-zinc-600 dark:accent-pink-500"
              />
            </label>
          )}
          <MediaPreviewThumbnail mediaType={mediaType} label={mediaLabel} />
          <div className="min-w-0 space-y-1">
            <p className="truncate font-display text-sm font-semibold text-zinc-950 dark:text-white">
              {item.title}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
              <StatusIcon status={item.status} />
              <span className={textClass}>{statusLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{mediaLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{item.platformName}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={item.attemptedAtIso} className="font-mono tabular-nums">
                {formattedTime}
              </time>
              {item.sizeLabel !== '—' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{item.sizeLabel}</span>
                </>
              )}
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{note}</p>
            <p className="truncate font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
              {item.sourceUrl}
            </p>
          </div>
        </div>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2 self-end sm:self-center shrink-0"
        >
          <button
            type="button"
            onClick={onRetry}
            aria-label={`${copy.downloads.retry} ${item.title}`}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 whitespace-nowrap dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
          >
            <RotateCw className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.downloads.retry}</span>
          </button>

          <button
            type="button"
            onClick={onRemove}
            aria-label={`${copy.downloads.remove} ${item.title}`}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-red-500 hover:text-red-600 whitespace-nowrap dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-red-400 dark:hover:text-red-400 focus-visible:outline-2 focus-visible:outline-pink-600"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.downloads.remove}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

export function DownloadsScreen({
  copy,
  language,
  history,
  onRetryAttempt,
  onRemoveAttempt,
  onRestoreAttempt,
  onClearCompleted,
  onRetrySelected,
  onRemoveSelected,
  onRestoreSampleHistory,
  onExportHistory,
  onImportHistory,
}: DownloadsScreenProps) {
  const [activeTab, setActiveTab] = useState<DownloadTab>('queue');
  const [historyFilter, setHistoryFilter] = useState<HistoryStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [lastRemovedRecord, setLastRemovedRecord] = useState<DownloadHistoryRecord | null>(null);
  const [transferNotice, setTransferNotice] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const activeStatuses = TABS.find((t) => t.tab === activeTab)?.statuses ?? ['queued', 'retrying'];
  const filteredItems = history.filter((item) => activeStatuses.includes(item.status));

  const searchedHistory = searchDownloadHistory(history, searchQuery);
  const filteredHistory = filterDownloadHistory(history, historyFilter, searchQuery);
  const filterCounts = countHistoryByFilter(searchedHistory);
  const visibleSelectableIds = new Set([
    ...filteredHistory.map((item) => item.id),
    ...filteredItems.map((item) => item.id),
  ]);
  const activeSelectionMode = isSelectionMode && history.length > 0;
  const activeSelectedIds = activeSelectionMode
    ? new Set([...selectedIds].filter((id) => visibleSelectableIds.has(id)))
    : new Set<string>();
  const allSelected =
    filteredHistory.length > 0 &&
    filteredHistory.every((item) => activeSelectedIds.has(item.id));
  const hasCompleted = history.some((item) => item.status === 'completed');

  const handleToggleSelectionMode = () => {
    setIsSelectionMode((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedIds(new Set());
      }
      return next;
    });
  };

  const handleToggleSelect = (id: string) => {
    setIsSelectionMode(true);
    setSelectedIds((prev) => {
      const pruned = new Set([...prev].filter((existingId) => visibleSelectableIds.has(existingId)));
      return toggleSelectionId(pruned, id);
    });
  };

  const handleToggleSelectAll = () => {
    if (filteredHistory.length === 0) return;
    setIsSelectionMode(true);
    setSelectedIds(toggleSelectAllIds(filteredHistory, activeSelectedIds));
  };

  const handleRemoveWithUndo = (item: DownloadHistoryRecord) => {
    setLastRemovedRecord(item);
    onRemoveAttempt(item.id);
  };

  const handleUndoRemove = () => {
    if (!lastRemovedRecord) return;
    onRestoreAttempt(lastRemovedRecord);
    setLastRemovedRecord(null);
  };

  const handleClearCompleted = () => {
    onClearCompleted();
    setSelectedIds(new Set());
    setLastRemovedRecord(null);
  };

  const handleRetrySelected = () => {
    if (activeSelectedIds.size === 0) return;
    onRetrySelected(activeSelectedIds);
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  };

  const handleRemoveSelected = () => {
    if (activeSelectedIds.size === 0) return;
    onRemoveSelected(activeSelectedIds);
    setSelectedIds(new Set());
    setIsSelectionMode(false);
    setLastRemovedRecord(null);
  };

  const handleExportHistory = () => {
    if (history.length === 0) return;
    const jsonPayload = onExportHistory();
    const blob = new Blob([jsonPayload], { type: 'application/json' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'cuyax-download-history.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setTransferNotice({
      kind: 'success',
      message: `${copy.downloads.exportedSuccess} (${history.length})`,
    });
  };

  const handleImportClick = () => {
    importInputRef.current?.click();
  };

  const handleImportFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = importHistoryFromJson(text);
      if (!result.ok) {
        setTransferNotice({
          kind: 'error',
          message:
            result.error === 'empty_records'
              ? copy.downloads.importErrorEmpty
              : copy.downloads.importErrorInvalid,
        });
        return;
      }

      const { addedCount, updatedCount } = onImportHistory(result.records);
      setHistoryFilter('all');
      setSearchQuery('');
      setSelectedIds(new Set());
      setIsSelectionMode(false);
      setLastRemovedRecord(null);
      setTransferNotice({
        kind: 'success',
        message: `${copy.downloads.importedSuccess}: ${addedCount} ${copy.downloads.importedDetailAdded}, ${updatedCount} ${copy.downloads.importedDetailUpdated}`,
      });
    } catch {
      setTransferNotice({
        kind: 'error',
        message: copy.downloads.importErrorInvalid,
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-zinc-200 pb-5 dark:border-zinc-800">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
              {copy.downloads.title}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{copy.downloads.subtitle}</p>
          </div>

          <input
            ref={importInputRef}
            data-testid="downloads-import-input"
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleImportFileChange(e)}
            className="sr-only"
          />

          <div
            data-testid="downloads-header-actions"
            className="flex flex-wrap items-center gap-2 shrink-0"
          >
            <button
              type="button"
              data-testid="downloads-export-json"
              onClick={handleExportHistory}
              disabled={history.length === 0}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-zinc-300 disabled:hover:text-zinc-800 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 dark:disabled:hover:border-zinc-700 dark:disabled:hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-pink-600"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.downloads.exportJson}</span>
            </button>

            <button
              type="button"
              data-testid="downloads-import-json"
              onClick={handleImportClick}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.downloads.importJson}</span>
            </button>

            {history.length > 0 && (
              <>
                <button
                  type="button"
                  data-testid="downloads-selection-toggle"
                  onClick={handleToggleSelectionMode}
                  aria-pressed={activeSelectionMode}
                  className={`inline-flex min-h-[42px] items-center rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                    activeSelectionMode
                      ? 'border-pink-600 bg-pink-600 text-white hover:bg-pink-700 dark:border-pink-500 dark:bg-pink-500 dark:text-zinc-950 dark:hover:bg-pink-400'
                      : 'border-zinc-300 bg-white text-zinc-800 hover:border-pink-500 hover:text-pink-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400'
                  }`}
                >
                  {activeSelectionMode ? copy.downloads.exitSelectMode : copy.downloads.enterSelectMode}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  disabled={filteredHistory.length === 0}
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-zinc-300 disabled:hover:text-zinc-800 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 dark:disabled:hover:border-zinc-700 dark:disabled:hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-pink-600"
                >
                  {allSelected ? copy.downloads.deselectAll : copy.downloads.selectAll}
                </button>

                <button
                  type="button"
                  onClick={handleClearCompleted}
                  disabled={!hasCompleted}
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-zinc-300 disabled:hover:text-zinc-800 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 dark:disabled:hover:border-zinc-700 dark:disabled:hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-pink-600"
                >
                  {copy.downloads.clearCompleted}
                </button>
              </>
            )}
          </div>
        </header>

        {transferNotice && (
          <div
            role={transferNotice.kind === 'error' ? 'alert' : 'status'}
            data-testid="downloads-transfer-notice"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${
              transferNotice.kind === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            <span>{transferNotice.message}</span>
            <button
              type="button"
              onClick={() => setTransferNotice(null)}
              aria-label={copy.downloads.dismissNotice}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-pink-600"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div data-testid="downloads-search-bar" className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="text"
              data-testid="downloads-search-input"
              aria-label={copy.downloads.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.downloads.searchPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white pr-10 pl-10 text-sm text-zinc-950 placeholder:text-zinc-400 transition-colors focus:border-pink-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-pink-400"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                data-testid="downloads-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label={copy.downloads.clearSearch}
                className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:text-zinc-800 dark:text-zinc-500 dark:hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {history.length > 0 && (
            <div
              role="group"
              aria-label={copy.downloads.filterLabel}
              data-testid="history-filter-bar"
              className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 self-start lg:self-auto shrink-0 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {HISTORY_FILTERS.map((filter) => {
                const isActive = historyFilter === filter;
                const count = filterCounts[filter];
                return (
                  <button
                    key={filter}
                    type="button"
                    aria-pressed={isActive}
                    data-testid={`history-filter-${filter}`}
                    onClick={() => setHistoryFilter(filter)}
                    className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                      isActive
                        ? 'bg-white text-pink-600 shadow-xs dark:bg-zinc-800 dark:text-pink-400'
                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    <span>{copy.downloads.filters[filter]}</span>
                    <span className="ml-2 font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {lastRemovedRecord && (
          <div
            role="status"
            data-testid="downloads-undo-banner"
            className="fixed right-4 bottom-20 left-4 z-40 flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-zinc-950 px-4 py-3 text-sm text-white shadow-lg md:right-8 md:bottom-6 md:left-auto md:min-w-[340px] md:max-w-md dark:border-zinc-700 dark:bg-zinc-900"
          >
            <span className="truncate">
              {copy.downloads.removedUndoPrefix}{' '}
              <strong className="font-semibold">{lastRemovedRecord.title}</strong>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="downloads-undo-button"
                onClick={handleUndoRemove}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-pink-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-pink-500 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-pink-400"
              >
                <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.downloads.undoRemove}</span>
              </button>
              <button
                type="button"
                onClick={() => setLastRemovedRecord(null)}
                aria-label={copy.downloads.dismissNotice}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-pink-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {activeSelectionMode && (
          <div
            data-testid="downloads-batch-bar"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pink-200 bg-pink-50/70 px-4 py-2.5 dark:border-pink-900/60 dark:bg-pink-950/30"
          >
            <span className="font-mono text-xs font-semibold tabular-nums text-pink-700 dark:text-pink-300">
              {activeSelectedIds.size} {copy.downloads.selectedLabel}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="downloads-retry-selected"
                onClick={handleRetrySelected}
                disabled={activeSelectedIds.size === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-zinc-300 disabled:hover:text-zinc-800 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 dark:disabled:hover:border-zinc-700 dark:disabled:hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                <RotateCw className="h-3.5 w-3.5 shrink-0" />
                <span>{copy.downloads.retrySelected}</span>
              </button>

              <button
                type="button"
                data-testid="downloads-delete-selected"
                onClick={handleRemoveSelected}
                disabled={activeSelectedIds.size === 0}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:border-red-500 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-zinc-300 whitespace-nowrap shrink-0 dark:border-zinc-700 dark:bg-zinc-950 dark:text-red-400 dark:hover:border-red-400 dark:disabled:hover:border-zinc-700 focus-visible:outline-2 focus-visible:outline-pink-600"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>{copy.downloads.removeSelected}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div
          role="tablist"
          aria-label={copy.downloads.title}
          className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {TABS.map(({ tab, statuses }) => {
            const isSelected = activeTab === tab;
            const count = history.filter((item) => statuses.includes(item.status)).length;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab)}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                  isSelected
                    ? 'bg-white text-pink-600 shadow-xs dark:bg-zinc-800 dark:text-pink-400'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                <span>{copy.downloads.tabs[tab]}</span>
                <span className="ml-2 font-mono text-xs tabular-nums text-zinc-400 dark:text-zinc-500">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div role="tabpanel" data-testid={`downloads-panel-${activeTab}`}>
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
              <p className="font-display text-base font-semibold text-zinc-950 dark:text-white">
                {copy.downloads.emptyTitle}
              </p>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {copy.downloads.emptyBody}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredItems.map((item) => (
                <HistoryRow
                  key={`tab-${item.id}`}
                  item={item}
                  copy={copy}
                  language={language}
                  swipeEnabled={!activeSelectionMode}
                  isSelected={activeSelectedIds.has(item.id)}
                  onToggleSelect={activeSelectionMode ? () => handleToggleSelect(item.id) : undefined}
                  onRetry={() => onRetryAttempt(item.id)}
                  onRemove={() => handleRemoveWithUndo(item)}
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Persistent Attempt History List */}
      <section aria-labelledby="download-history-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="download-history-heading"
            className="font-display text-lg font-semibold text-zinc-950 dark:text-white"
          >
            {copy.downloads.historyTitle}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {copy.downloads.historySubtitle}
            {!activeSelectionMode && history.length > 0 && (
              <>
                {' · '}
                <span>{copy.downloads.swipeHint}</span>
              </>
            )}
          </p>
        </div>

        {history.length === 0 ? (
          <div
            data-testid="download-history-empty"
            className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-900/50"
          >
            <p className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {copy.downloads.historyEmptyTitle}
            </p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {copy.downloads.historyEmptyBody}
            </p>
            <button
              type="button"
              onClick={onRestoreSampleHistory}
              className="mt-4 min-h-[42px] rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
            >
              {copy.downloads.restoreSample}
            </button>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div
            data-testid="download-history-filter-empty"
            className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-900/50"
          >
            <p className="font-display text-base font-semibold text-zinc-950 dark:text-white">
              {copy.downloads.filterEmptyTitle}
            </p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {copy.downloads.filterEmptyBody}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-[42px] rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
                >
                  {copy.downloads.clearSearch}
                </button>
              )}
              {historyFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setHistoryFilter('all')}
                  className="min-h-[42px] rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
                >
                  {copy.downloads.showAll}
                </button>
              )}
            </div>
          </div>
        ) : (
          <ul data-testid="download-history-list" className="space-y-3">
            {filteredHistory.map((item) => (
              <HistoryRow
                key={`history-${item.id}`}
                item={item}
                copy={copy}
                language={language}
                swipeEnabled={!activeSelectionMode}
                isSelected={activeSelectedIds.has(item.id)}
                onToggleSelect={activeSelectionMode ? () => handleToggleSelect(item.id) : undefined}
                onRetry={() => onRetryAttempt(item.id)}
                onRemove={() => handleRemoveWithUndo(item)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
