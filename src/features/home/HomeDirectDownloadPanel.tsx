import { Download, Flag, Loader2, RefreshCw } from "lucide-react";
import type { DirectUrlProbeResult } from "../../core/downloadPowerPolicy";
import { MediaFormatSupport } from "../../core/mediaFormatSupport";
import type { DownloadHistoryEntry } from "../../core/models";
import type { DirectDownloadQueueOutcome } from "../../state/CuyaxContext";

export type DirectProbeUiState =
  | { type: "IDLE" }
  | { type: "PROBING" }
  | { type: "READY"; metadata: DirectUrlProbeResult }
  | { type: "FAILED"; message: string; statusCode?: number };

interface HomeDirectDownloadPanelProps {
  probeState: DirectProbeUiState;
  highPrioritySelected: boolean;
  isIndonesian: boolean;
  onToggleHighPriority: () => void;
  onRetryProbe: () => void;
  onDownloadNow: () => void;
}

export function HomeDirectDownloadPanel({
  probeState,
  highPrioritySelected,
  isIndonesian,
  onToggleHighPriority,
  onRetryProbe,
  onDownloadNow
}: HomeDirectDownloadPanelProps) {
  return (
    <div className="space-y-3">
      {probeState.type === "PROBING" && (
        <div className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#DB2777] dark:text-[#F472B6]" />
          <span>
            {isIndonesian
              ? "Memeriksa header server, ukuran berkas, dan dukungan HTTP Range..."
              : "Probing server headers, file size, and HTTP Range support..."}
          </span>
        </div>
      )}

      {probeState.type === "READY" && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-3.5 space-y-1">
          <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
            {probeState.metadata.suggestedFileName}
          </div>
          <div className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400 tabular-nums">
            {probeState.metadata.contentLengthBytes > 0
              ? MediaFormatSupport.formatFileSize(probeState.metadata.contentLengthBytes)
              : isIndonesian
                ? "Ukuran tidak diketahui"
                : "Unknown size"}{" "}
            · {probeState.metadata.mimeType || "application/octet-stream"} · HTTP{" "}
            {probeState.metadata.httpStatusCode}
          </div>
          <div
            className={`text-xs ${
              probeState.metadata.supportsRange
                ? "text-[#15803D] dark:text-[#4ADE80]"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            {probeState.metadata.supportsRange
              ? isIndonesian
                ? "Dukungan Resume: HTTP Range tersedia (bytes)"
                : "Resume support: HTTP Range supported (bytes)"
              : isIndonesian
                ? "Dukungan Resume: Unduhan aliran tunggal saja"
                : "Resume support: Single-stream only (no Range header)"}
          </div>
        </div>
      )}

      {probeState.type === "FAILED" && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#B45309]/40 dark:border-[#FBBF24]/30 bg-[#FEF3C7] dark:bg-[#451A03] px-3.5 py-2.5">
          <span className="text-xs text-[#B45309] dark:text-[#FBBF24]">
            {isIndonesian
              ? `Pemeriksaan server gagal: ${probeState.message}`
              : `Server probe notice: ${probeState.message}`}
          </span>
          <button
            type="button"
            onClick={onRetryProbe}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isIndonesian ? "Uji Lagi" : "Re-probe"}</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleHighPriority}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            highPrioritySelected
              ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#DB2777] dark:text-[#F472B6]"
              : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900"
          }`}
        >
          <Flag className="h-3.5 w-3.5" />
          <span>{isIndonesian ? "Prioritas Tinggi" : "High Priority"}</span>
        </button>

        <button
          type="button"
          onClick={onDownloadNow}
          className="inline-flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>{isIndonesian ? "Unduh Sekarang" : "Download Now"}</span>
        </button>
      </div>
    </div>
  );
}

interface HomeDownloadLaunchFeedbackProps {
  launchOutcome: DirectDownloadQueueOutcome | null;
  isIndonesian: boolean;
  onOpenDownloads: () => void;
  onOpenExistingFile: (entry: DownloadHistoryEntry) => void;
  onConfirmRedownload: () => void;
  onDismiss: () => void;
}

export function HomeDownloadLaunchFeedback({
  launchOutcome,
  isIndonesian,
  onOpenDownloads,
  onOpenExistingFile,
  onConfirmRedownload,
  onDismiss
}: HomeDownloadLaunchFeedbackProps) {
  if (!launchOutcome) return null;

  if (launchOutcome.type === "QUEUED") {
    const paused = launchOutcome.pausedByBatterySaver;
    return (
      <div
        className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs ${
          paused
            ? "bg-[#FEF3C7] dark:bg-[#451A03] text-[#B45309] dark:text-[#FBBF24]"
            : "bg-[#DCFCE7] dark:bg-[#052E16] text-[#15803D] dark:text-[#4ADE80]"
        }`}
      >
        <span>
          {paused
            ? isIndonesian
              ? `Diantrekan (${launchOutcome.fileName}) — dijeda Hemat Baterai.`
              : `Queued (${launchOutcome.fileName}) — paused by Battery Saver.`
            : isIndonesian
              ? `Mengunduh ${launchOutcome.fileName} ke folder unduhan browser.`
              : `Downloading ${launchOutcome.fileName} via browser transfer.`}
        </span>
        <button
          type="button"
          onClick={onOpenDownloads}
          className="font-semibold underline-offset-2 hover:underline whitespace-nowrap shrink-0"
        >
          {isIndonesian ? "Lihat" : "Open"}
        </button>
      </div>
    );
  }

  if (launchOutcome.type === "DUPLICATE_ACTIVE") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#B45309]/40 bg-[#FEF3C7] dark:bg-[#451A03] px-3.5 py-2.5 text-xs text-[#B45309] dark:text-[#FBBF24]">
        <span>
          {isIndonesian
            ? `URL ini sudah ada di antrean aktif (${launchOutcome.existing.title}).`
            : `This URL is already queued or downloading (${launchOutcome.existing.title}).`}
        </span>
        <button
          type="button"
          onClick={onOpenDownloads}
          className="font-semibold underline-offset-2 hover:underline whitespace-nowrap shrink-0"
        >
          {isIndonesian ? "Buka Unduhan" : "View Queue"}
        </button>
      </div>
    );
  }

  if (launchOutcome.type === "CONFIRM_REDOWNLOAD") {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      >
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-6 space-y-4">
          <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
            {isIndonesian ? "URL Sudah Pernah Diunduh" : "File Already Downloaded"}
          </h3>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {isIndonesian
              ? `"${launchOutcome.existing.title}" sudah selesai diunduh (${launchOutcome.existing.sizeLabel}). Ingin mengunduh salinan baru atau membuka berkas yang ada?`
              : `"${launchOutcome.existing.title}" was already completed (${launchOutcome.existing.sizeLabel}). Would you like to download it again or open the existing file?`}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              {isIndonesian ? "Batal" : "Cancel"}
            </button>
            {launchOutcome.existing.localBlobId && (
              <button
                type="button"
                onClick={() => onOpenExistingFile(launchOutcome.existing)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                {isIndonesian ? "Buka Berkas" : "Open File"}
              </button>
            )}
            <button
              type="button"
              onClick={onConfirmRedownload}
              className="rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-4 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 whitespace-nowrap"
            >
              {isIndonesian ? "Unduh Lagi" : "Download Again"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
