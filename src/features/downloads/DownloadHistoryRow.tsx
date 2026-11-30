import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ExternalLink,
  Flag,
  RotateCcw,
  Square,
  Trash2,
  XCircle,
} from 'lucide-react';
import { MediaFormatSupport } from '../../core/mediaFormatSupport';
import { MediaTypeDetector } from '../../core/mediaTypeDetector';
import { AppLanguage, DownloadHistoryItem } from '../../types/cuyax';

interface DownloadHistoryRowProps {
  item: DownloadHistoryItem;
  language: AppLanguage;
  isSelectionMode: boolean;
  isSelected: boolean;
  queuePosition?: number;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onToggleSelect: (id: string) => void;
  onToggleHighPriority: (id: string) => void;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onOpenFile: (item: DownloadHistoryItem) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}

function mediaBadgeCode(item: DownloadHistoryItem): string {
  const kind = MediaTypeDetector.infer(item.sourceUrl, item.platformName);
  switch (kind) {
    case 'VIDEO':
      return 'VID';
    case 'IMAGE':
      return 'IMG';
    case 'AUDIO':
      return 'AUD';
    case 'DOCUMENT':
      return 'DOC';
    default:
      return 'URL';
  }
}

function statusMeta(status: DownloadHistoryItem['status'], isId: boolean) {
  switch (status) {
    case 'COMPLETED':
      return {
        label: isId ? 'Selesai' : 'Completed',
        color: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'DOWNLOADING':
    case 'ACTIVE':
      return {
        label: isId ? 'Mengunduh' : 'Downloading',
        color: 'text-[#DB2777] dark:text-[#F472B6]',
      };
    case 'QUEUED':
      return {
        label: isId ? 'Antrean' : 'Queued',
        color: 'text-sky-600 dark:text-sky-400',
      };
    case 'RETRYING':
      return {
        label: isId ? 'Mencoba Ulang' : 'Retrying',
        color: 'text-sky-600 dark:text-sky-400',
      };
    case 'CANCELLED':
      return {
        label: isId ? 'Dibatalkan' : 'Cancelled',
        color: 'text-amber-600 dark:text-amber-400',
      };
    case 'FAILED':
    default:
      return {
        label: isId ? 'Gagal' : 'Failed',
        color: 'text-red-600 dark:text-red-400',
      };
  }
}

export function DownloadHistoryRow({
  item,
  language,
  isSelectionMode,
  isSelected,
  queuePosition,
  canMoveUp,
  canMoveDown,
  onToggleSelect,
  onToggleHighPriority,
  onMoveUp,
  onMoveDown,
  onOpenFile,
  onCancel,
  onRetry,
  onRemove,
}: DownloadHistoryRowProps) {
  const isId = language === 'id';
  const badge = mediaBadgeCode(item);
  const st = statusMeta(item.status, isId);
  const isActive =
    item.status === 'QUEUED' ||
    item.status === 'RETRYING' ||
    item.status === 'ACTIVE' ||
    item.status === 'DOWNLOADING';

  const progressRatio =
    item.totalBytes > 0 && item.bytesDownloaded >= 0
      ? Math.min(100, Math.round((item.bytesDownloaded / item.totalBytes) * 100))
      : null;

  const formattedTime = new Date(item.attemptedAtEpochMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        isSelected
          ? 'border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3]/25 dark:bg-[#500724]/25'
          : 'border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114]'
      }`}
    >
      <div className="flex items-start gap-3">
        {isSelectionMode && (
          <button
            type="button"
            onClick={() => onToggleSelect(item.id)}
            className="mt-1 text-[#DB2777] dark:text-[#F472B6] shrink-0"
            aria-label={isId ? 'Pilih item' : 'Select item'}
          >
            {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
          </button>
        )}

        <div className="w-10 h-10 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center font-mono text-xs font-bold text-[#DB2777] dark:text-[#F472B6] shrink-0">
          {queuePosition ? `#${queuePosition}` : badge}
        </div>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#09090B] dark:text-[#FAFAFA] truncate">
              {item.title}
            </h3>
            <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${st.color}`}>
              {st.label}
              {progressRatio !== null && item.status === 'DOWNLOADING' ? ` · ${progressRatio}%` : ''}
            </span>
          </div>

          <p className="font-mono tabular-nums text-xs text-[#52525B] dark:text-[#A1A1AA] truncate">
            {item.platformName}
            {' · '}
            {item.sizeLabel}
            {' · '}
            {formattedTime}
            {item.isHighPriority ? (isId ? ' · Prioritas Tinggi' : ' · High Priority') : ''}
            {item.supportsRange ? (isId ? ' · Range' : ' · Resumable') : ''}
          </p>

          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            {isId ? item.noteId : item.noteEn}
          </p>

          {(item.status === 'DOWNLOADING' || item.status === 'ACTIVE') && (
            <div className="pt-1 space-y-1">
              <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] dark:bg-[#18181B] overflow-hidden">
                {progressRatio !== null ? (
                  <div
                    className="h-full bg-[#DB2777] dark:bg-[#F472B6] transition-all duration-200"
                    style={{ width: `${progressRatio}%` }}
                  />
                ) : (
                  <div className="h-full w-1/3 bg-[#DB2777] dark:bg-[#F472B6] animate-pulse" />
                )}
              </div>
              <p className="font-mono tabular-nums text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
                {MediaFormatSupport.formatFileSize(item.bytesDownloaded)}
                {item.totalBytes > 0
                  ? ` / ${MediaFormatSupport.formatFileSize(item.totalBytes)}`
                  : ''}
              </p>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {queuePosition !== undefined && onMoveUp && onMoveDown && (
              <>
                <button
                  type="button"
                  disabled={!canMoveUp}
                  onClick={() => onMoveUp(item.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] disabled:opacity-35 hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
                  title={isId ? 'Naikkan urutan' : 'Move up'}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canMoveDown}
                  onClick={() => onMoveDown(item.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] disabled:opacity-35 hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
                  title={isId ? 'Turunkan urutan' : 'Move down'}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {item.status !== 'COMPLETED' && (
              <button
                type="button"
                onClick={() => onToggleHighPriority(item.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  item.isHighPriority
                    ? 'bg-[#FCE7F3] text-[#831843] border-[#F472B6] dark:bg-[#500724] dark:text-[#FBCFE8] dark:border-[#DB2777]'
                    : 'border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]'
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>{isId ? 'Prioritas' : 'Priority'}</span>
              </button>
            )}

            {item.status === 'COMPLETED' && item.localUriString && (
              <button
                type="button"
                onClick={() => onOpenFile(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3 h-3" />
                <span>{isId ? 'Buka' : 'Open'}</span>
              </button>
            )}

            {isActive ? (
              <button
                type="button"
                onClick={() => onCancel(item.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{isId ? 'Batalkan' : 'Cancel'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRetry(item.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] hover:border-[#DB2777] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
                <span>{isId ? 'Coba Lagi' : 'Retry'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isId ? 'Hapus' : 'Remove'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
