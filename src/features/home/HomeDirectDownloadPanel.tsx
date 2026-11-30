import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { MediaFormatSupport } from '../../core/mediaFormatSupport';
import {
  AppLanguage,
  DirectDownloadLaunchState,
  DirectProbeUiState,
  DownloadHistoryItem,
} from '../../types/cuyax';

interface HomeDirectDownloadPanelProps {
  language: AppLanguage;
  probeState: DirectProbeUiState;
  launchState: DirectDownloadLaunchState;
  isHighPriority: boolean;
  onToggleHighPriority: () => void;
  onReprobe: () => void;
  onStartDownload: (forceRedownload: boolean) => void;
  onDismissLaunchFeedback: () => void;
  onOpenExistingFile: (item: DownloadHistoryItem) => void;
  onNavigateToDownloads: () => void;
}

export function HomeDirectDownloadPanel({
  language,
  probeState,
  launchState,
  isHighPriority,
  onToggleHighPriority,
  onReprobe,
  onStartDownload,
  onDismissLaunchFeedback,
  onOpenExistingFile,
  onNavigateToDownloads,
}: HomeDirectDownloadPanelProps) {
  const isId = language === 'id';

  const getSizeText = () => {
    if (probeState.status === 'READY' && probeState.metadata.contentLengthBytes > 0) {
      return MediaFormatSupport.formatFileSize(probeState.metadata.contentLengthBytes);
    }
    return isId ? 'Ukuran belum diketahui' : 'Size unknown';
  };

  return (
    <div className="space-y-3 pt-2 border-t border-[#E4E4E7] dark:border-[#27272A]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#DB2777] dark:text-[#F472B6]">
            {isId ? 'Unduhan Langsung HTTP/HTTPS' : 'Direct HTTP/HTTPS Transfer'}
          </p>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Deteksi metadata file & dukungan HTTP Range sebelum mengunduh.'
              : 'Probe file metadata and HTTP Range resume support before queuing.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleHighPriority}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
            isHighPriority
              ? 'bg-[#FCE7F3] text-[#831843] border-[#F472B6] dark:bg-[#500724] dark:text-[#FBCFE8] dark:border-[#DB2777]'
              : 'bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A] hover:border-[#DB2777]/50'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>{isId ? 'Prioritas Tinggi' : 'High Priority'}</span>
        </button>
      </div>

      {probeState.status === 'PROBING' && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#52525B] dark:text-[#A1A1AA]">
          <Loader2 className="w-4 h-4 animate-spin text-[#DB2777] dark:text-[#F472B6] shrink-0" />
          <span>{isId ? 'Memeriksa header file dari server...' : 'Probing server headers & file metadata...'}</span>
        </div>
      )}

      {probeState.status === 'READY' && (
        <div className="p-3.5 rounded-xl bg-[#F4F4F5]/80 dark:bg-[#18181B]/90 border border-[#E4E4E7] dark:border-[#27272A] space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA] break-all">
                {probeState.metadata.suggestedFileName}
              </p>
              <p className="font-mono tabular-nums text-xs text-[#52525B] dark:text-[#A1A1AA] mt-0.5">
                {getSizeText()}
                {' · '}
                {probeState.metadata.mimeType || 'application/octet-stream'}
                {' · '}
                HTTP {probeState.metadata.httpStatusCode}
                {' · '}
                {probeState.metadata.supportsRange
                  ? isId
                    ? 'Dukungan Range'
                    : 'Resumable (Range)'
                  : isId
                    ? 'Tanpa Range'
                    : 'No Range'}
              </p>
            </div>
            <button
              type="button"
              onClick={onReprobe}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isId ? 'Periksa Ulang' : 'Re-probe'}</span>
            </button>
          </div>
        </div>
      )}

      {probeState.status === 'FAILED' && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {isId ? 'Pemeriksaan header gagal' : 'Header probe failed'}
                {probeState.statusCode ? ` (HTTP ${probeState.statusCode})` : ''}
              </p>
              <p className="mt-0.5">{probeState.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onReprobe}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#111114] border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isId ? 'Periksa Ulang' : 'Re-probe'}</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onStartDownload(false)}
          disabled={probeState.status === 'PROBING'}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] dark:bg-[#F472B6] dark:hover:bg-[#EC4899] text-white dark:text-[#09090B] text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <ArrowDownToLine className="w-4 h-4" />
          <span>{isId ? 'Unduh Sekarang' : 'Download Now'}</span>
        </button>

        {probeState.status === 'IDLE' && (
          <button
            type="button"
            onClick={onReprobe}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-sm font-medium text-[#09090B] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{isId ? 'Periksa Header' : 'Probe Headers'}</span>
          </button>
        )}
      </div>

      {launchState.status === 'QUEUED' && (
        <div className="p-3.5 rounded-xl bg-[#FCE7F3]/50 dark:bg-[#500724]/40 border border-[#F472B6]/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 text-xs text-[#831843] dark:text-[#FBCFE8]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#DB2777] dark:text-[#F472B6]" />
            <div>
              <p className="font-semibold">
                {launchState.pausedByBatterySaver
                  ? isId
                    ? `Diantrekan & dijeda Hemat Baterai: ${launchState.fileName}`
                    : `Queued (paused by Battery Saver): ${launchState.fileName}`
                  : isId
                    ? `Ditambahkan ke antrean unduhan: ${launchState.fileName}`
                    : `Queued for download: ${launchState.fileName}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateToDownloads}
              className="px-3 py-1 rounded-lg bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {isId ? 'Lihat Antrean' : 'View Queue'}
            </button>
            <button
              type="button"
              onClick={onDismissLaunchFeedback}
              className="px-2 py-1 text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
            >
              {isId ? 'Tutup' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      {launchState.status === 'DUPLICATE_ACTIVE' && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-amber-800 dark:text-amber-200 font-medium">
            {isId
              ? `"${launchState.existing.title}" sudah berada di antrean atau sedang berjalan.`
              : `"${launchState.existing.title}" is already active or queued.`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateToDownloads}
              className="px-3 py-1 rounded-lg bg-amber-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {isId ? 'Buka Unduhan' : 'Open Downloads'}
            </button>
            <button
              type="button"
              onClick={onDismissLaunchFeedback}
              className="px-2 py-1 text-xs font-medium text-amber-800 dark:text-amber-200"
            >
              {isId ? 'Tutup' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      {launchState.status === 'CONFIRM_REDOWNLOAD' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111114] border border-[#E4E4E7] dark:border-[#27272A] p-5 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Unduh Ulang Berkas?' : 'Download File Again?'}
            </h3>
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
              {isId
                ? `URL ini sudah pernah selesai diunduh sebagai "${launchState.existing.title}".`
                : `This URL already completed as "${launchState.existing.title}".`}
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onDismissLaunchFeedback}
                className="px-3.5 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
              >
                {isId ? 'Batal' : 'Cancel'}
              </button>
              {launchState.existing.localUriString && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenExistingFile(launchState.existing);
                    onDismissLaunchFeedback();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DB2777] text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isId ? 'Buka Berkas' : 'Open File'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDismissLaunchFeedback();
                  onStartDownload(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B] text-xs font-semibold"
              >
                {isId ? 'Unduh Lagi' : 'Download Again'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
