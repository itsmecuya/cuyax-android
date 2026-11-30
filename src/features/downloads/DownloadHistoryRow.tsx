import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Flag,
  RefreshCw,
  Trash2,
  X,
  XCircle
} from "lucide-react";
import { MediaFormatSupport } from "../../core/mediaFormatSupport";
import { MediaTypeDetector } from "../../core/mediaTypeDetector";
import type { DownloadHistoryEntry, HistoryMediaType } from "../../core/models";

interface DownloadHistoryRowProps {
  entry: DownloadHistoryEntry;
  isIndonesian: boolean;
  selectionMode: boolean;
  selected: boolean;
  queuePosition?: number;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  isBatterySaverRestricted: boolean;
  onToggleSelected: () => void;
  onRetry: () => void;
  onCancel: () => void;
  onRemove: () => void;
  onTogglePriority: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onOpenFile: () => void;
}

function mediaBadgeLabel(type: HistoryMediaType): string {
  switch (type) {
    case "VIDEO":
      return "VID";
    case "IMAGE":
      return "IMG";
    case "AUDIO":
      return "AUD";
    case "DOCUMENT":
      return "DOC";
    case "LINK":
    default:
      return "URL";
  }
}

function formatRelativeTime(epochMs: number, isIndonesian: boolean): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
  if (diffSec < 60) return isIndonesian ? "baru saja" : "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return isIndonesian ? `${mins}m lalu` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return isIndonesian ? `${hrs}j lalu` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return isIndonesian ? `${days}h lalu` : `${days}d ago`;
}

export function DownloadHistoryRow({
  entry,
  isIndonesian,
  selectionMode,
  selected,
  queuePosition,
  canMoveUp = false,
  canMoveDown = false,
  isBatterySaverRestricted,
  onToggleSelected,
  onRetry,
  onCancel,
  onRemove,
  onTogglePriority,
  onMoveUp,
  onMoveDown,
  onOpenFile
}: DownloadHistoryRowProps) {
  const mediaType = MediaTypeDetector.infer(entry.sourceUrl, entry.platformName);
  const isDownloading = entry.status === "DOWNLOADING" || entry.status === "ACTIVE";
  const isQueued = entry.status === "QUEUED" || entry.status === "RETRYING";
  const isPausedBySaver = isQueued && !entry.isHighPriority && isBatterySaverRestricted;

  const progressFraction =
    entry.totalBytes > 0
      ? Math.min(1, Math.max(0, entry.bytesDownloaded / entry.totalBytes))
      : null;

  const statusLabel = (() => {
    switch (entry.status) {
      case "COMPLETED":
        return isIndonesian ? "Selesai" : "Completed";
      case "DOWNLOADING":
      case "ACTIVE":
        return isIndonesian ? "Mengunduh" : "Downloading";
      case "QUEUED":
        return isPausedBySaver
          ? isIndonesian
            ? "Dijeda"
            : "Paused"
          : isIndonesian
            ? "Antrean"
            : "Queued";
      case "RETRYING":
        return isIndonesian ? "Mencoba lagi" : "Retrying";
      case "CANCELLED":
        return isIndonesian ? "Dibatalkan" : "Cancelled";
      case "FAILED":
      default:
        return isIndonesian ? "Gagal" : "Failed";
    }
  })();

  const statusIcon = (() => {
    if (entry.status === "COMPLETED") {
      return <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />;
    }
    if (entry.status === "FAILED") {
      return <XCircle className="h-4 w-4 text-[#DC2626] dark:text-[#F87171]" />;
    }
    if (entry.status === "CANCELLED") {
      return <X className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />;
    }
    if (isDownloading) {
      return <Download className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6] animate-pulse" />;
    }
    return <Clock className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]" />;
  })();

  return (
    <article
      className={`rounded-2xl border p-4 transition-colors ${
        selected
          ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3]/40 dark:bg-[#500724]/30"
          : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114]"
      }`}
    >
      <div className="flex items-start gap-3">
        {selectionMode && (
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelected}
            aria-label={isIndonesian ? `Pilih ${entry.title}` : `Select ${entry.title}`}
            className="mt-1 h-4 w-4 accent-[#DB2777] rounded border-zinc-300 dark:border-zinc-700"
          />
        )}

        {/* Media Type Badge */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-[#18181B] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
            {mediaBadgeLabel(mediaType)}
          </div>
          {typeof queuePosition === "number" && (
            <span className="font-mono text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums">
              #{queuePosition}
            </span>
          )}
        </div>

        {/* Main details */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                {entry.title}
              </h3>
              <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {entry.sourceUrl}
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 shrink-0">
              {statusIcon}
              <span>{statusLabel}</span>
            </div>
          </div>

          {/* Metadata & Status tags */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {entry.platformName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{entry.sizeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeTime(entry.attemptedAtEpochMs, isIndonesian)}</span>
            {entry.supportsRange && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[10px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  RESUMABLE
                </span>
              </>
            )}
          </div>

          {/* Priority / Saver badges */}
          {(entry.isHighPriority || isPausedBySaver) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {entry.isHighPriority && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FCE7F3] dark:bg-[#500724] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#9D174D] dark:text-[#FBCFE8]">
                  <Flag className="h-3 w-3" />
                  {isIndonesian ? "PRIORITAS TINGGI" : "HIGH PRIORITY"}
                </span>
              )}
              {entry.isHighPriority && isBatterySaverRestricted && isQueued && (
                <span className="inline-flex items-center rounded-md bg-[#DCFCE7] dark:bg-[#052E16] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  {isIndonesian ? "MELEWATI HEMAT BATERAI" : "BYPASSES BATTERY SAVER"}
                </span>
              )}
              {isPausedBySaver && (
                <span className="inline-flex items-center rounded-md bg-[#FEF3C7] dark:bg-[#451A03] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                  {isIndonesian ? "DIJEDA HEMAT BATERAI" : "PAUSED BY BATTERY SAVER"}
                </span>
              )}
            </div>
          )}

          {/* Note */}
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {isIndonesian ? entry.noteId : entry.noteEn}
          </p>

          {/* Live Transfer Progress */}
          {isDownloading && (
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-600 dark:text-zinc-400 tabular-nums">
                <span>
                  {MediaFormatSupport.formatFileSize(entry.bytesDownloaded)}
                  {entry.totalBytes > 0
                    ? ` / ${MediaFormatSupport.formatFileSize(entry.totalBytes)}`
                    : ""}
                </span>
                <span>
                  {progressFraction !== null ? `${Math.round(progressFraction * 100)}%` : "…"}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className={`h-full rounded-full bg-[#DB2777] dark:bg-[#F472B6] transition-all ${
                    progressFraction === null ? "w-1/2 animate-pulse" : ""
                  }`}
                  style={
                    progressFraction !== null
                      ? { width: `${Math.round(progressFraction * 100)}%` }
                      : undefined
                  }
                />
              </div>
            </div>
          )}

          {/* Row Actions */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {entry.status === "COMPLETED" && entry.localBlobId && (
              <button
                type="button"
                onClick={onOpenFile}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#DB2777] dark:bg-[#F472B6] px-2.5 py-1.5 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{isIndonesian ? "Buka" : "Open"}</span>
              </button>
            )}

            {(isDownloading || isQueued) && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                <span>{isIndonesian ? "Batal" : "Cancel"}</span>
              </button>
            )}

            {(entry.status === "FAILED" ||
              entry.status === "CANCELLED" ||
              entry.status === "COMPLETED") && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>
                  {entry.status === "COMPLETED"
                    ? isIndonesian
                      ? "Unduh Ulang"
                      : "Re-download"
                    : isIndonesian
                      ? "Coba Lagi"
                      : "Retry"}
                </span>
              </button>
            )}

            {entry.status !== "COMPLETED" && (
              <button
                type="button"
                onClick={onTogglePriority}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  entry.isHighPriority
                    ? "border-[#DB2777]/40 dark:border-[#F472B6]/40 bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
                    : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                <span>
                  {entry.isHighPriority
                    ? isIndonesian
                      ? "Standar"
                      : "Standard"
                    : isIndonesian
                      ? "Prioritas"
                      : "High Priority"}
                </span>
              </button>
            )}

            {isQueued && onMoveUp && onMoveDown && (
              <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B]">
                <button
                  type="button"
                  disabled={!canMoveUp}
                  onClick={onMoveUp}
                  aria-label={isIndonesian ? "Naikkan antrean" : "Move up in queue"}
                  className="p-1.5 text-zinc-700 dark:text-zinc-300 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-l-lg"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canMoveDown}
                  onClick={onMoveDown}
                  aria-label={isIndonesian ? "Turunkan antrean" : "Move down in queue"}
                  className="p-1.5 text-zinc-700 dark:text-zinc-300 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-r-lg border-l border-zinc-200 dark:border-zinc-800"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onRemove}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-500 hover:text-[#DC2626] dark:text-zinc-400 dark:hover:text-[#F87171] whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isIndonesian ? "Hapus" : "Remove"}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
