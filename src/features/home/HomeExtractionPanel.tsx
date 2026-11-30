import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  Film,
  Flag,
  History,
  Image as ImageIcon,
  Info,
  Loader2,
  Music,
  ShieldAlert,
} from 'lucide-react';
import { MediaFormatSupport } from '../../core/mediaFormatSupport';
import {
  AppLanguage,
  ExtractionEngineOutcome,
  ExtractionError,
  ExtractionProcessStatus,
  MediaVariant,
} from '../../types/cuyax';

interface HomeExtractionPanelProps {
  language: AppLanguage;
  processStatus: ExtractionProcessStatus;
  outcome: ExtractionEngineOutcome;
  isHighPriority: boolean;
  onToggleHighPriority: () => void;
  onDownloadVariant: (variant: MediaVariant) => void;
  onLogAttempt: () => void;
}

function formatErrorDetails(error: ExtractionError, isId: boolean): { title: string; body: string } {
  switch (error.type) {
    case 'InvalidUrl':
      return {
        title: isId ? 'URL Tidak Valid' : 'Invalid URL',
        body: error.rawUrl,
      };
    case 'NotYetImplemented':
      return {
        title: isId
          ? `Scraper ${error.platformId} belum tersedia (${error.plannedPhase})`
          : `${error.platformId} scraper not yet implemented (${error.plannedPhase})`,
        body: isId
          ? 'Adaptasi ekstraksi platform ini dijadwalkan pada fase berikutnya. Anda dapat mencatat percobaan ke riwayat.'
          : 'This platform scraper adapter is scheduled on the roadmap. You can log this attempt to History.',
      };
    case 'RestrictedContent':
      return {
        title: isId ? 'Konten Terbatas atau Privat' : 'Restricted or Private Content',
        body: error.reason,
      };
    case 'EmptyResult':
      return {
        title: isId ? 'Tidak Ada Media Ditemukan' : 'No Downloadable Media Found',
        body: error.reason,
      };
    case 'Timeout':
      return {
        title: isId ? 'Batas Waktu Koneksi Habis' : 'Connection Timed Out',
        body: error.message,
      };
    case 'NetworkFailure':
      return {
        title: isId ? 'Kegagalan Jaringan' : 'Network Failure',
        body: error.statusCode ? `${error.message} (HTTP ${error.statusCode})` : error.message,
      };
    default:
      return {
        title: isId ? 'Platform Belum Didukung' : 'Unsupported Platform',
        body: isId
          ? 'Gunakan URL HTTP/HTTPS langsung atau platform yang didukung.'
          : 'Use a direct HTTP/HTTPS URL or a supported platform.',
      };
  }
}

export function HomeExtractionPanel({
  language,
  processStatus,
  outcome,
  isHighPriority,
  onToggleHighPriority,
  onDownloadVariant,
  onLogAttempt,
}: HomeExtractionPanelProps) {
  const isId = language === 'id';
  const [thumbFailed, setThumbFailed] = useState(false);
  const [loggedFeedback, setLoggedFeedback] = useState(false);

  if (
    processStatus === 'VALIDATING_URL' ||
    processStatus === 'SELECTING_SCRAPER' ||
    processStatus === 'EXTRACTING'
  ) {
    return (
      <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#52525B] dark:text-[#A1A1AA]">
          <Loader2 className="w-4 h-4 animate-spin text-[#DB2777] dark:text-[#F472B6] shrink-0" />
          <span>
            {isId
              ? 'Mengekstrak metadata media publik...'
              : 'Extracting public media metadata...'}
          </span>
        </div>
      </div>
    );
  }

  if (outcome.kind === 'MEDIA_EXTRACTED') {
    const { result } = outcome;
    return (
      <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl bg-[#F4F4F5]/75 dark:bg-[#18181B]/80 border border-[#E4E4E7] dark:border-[#27272A]">
          {result.thumbnailUrl && !thumbFailed ? (
            <img
              src={`/api/proxy-thumbnail?url=${encodeURIComponent(result.thumbnailUrl)}`}
              alt={result.title}
              onError={() => setThumbFailed(true)}
              className="w-full sm:w-28 h-36 sm:h-28 object-cover rounded-xl border border-[#E4E4E7] dark:border-[#27272A] shrink-0 bg-black/5"
            />
          ) : (
            <div className="w-full sm:w-28 h-28 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] flex items-center justify-center shrink-0">
              <Film className="w-6 h-6 text-[#DB2777] dark:text-[#F472B6]" />
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#DB2777] dark:text-[#F472B6]">
                {outcome.descriptor?.platformName || result.platformId}
                {result.isCollection ? (isId ? ' · Koleksi' : ' · Collection') : ''}
              </span>

              <button
                type="button"
                onClick={onToggleHighPriority}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                  isHighPriority
                    ? 'bg-[#FCE7F3] text-[#831843] border-[#F472B6] dark:bg-[#500724] dark:text-[#FBCFE8] dark:border-[#DB2777]'
                    : 'bg-white dark:bg-[#111114] text-[#52525B] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A]'
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>{isId ? 'Prioritas Tinggi' : 'High Priority'}</span>
              </button>
            </div>

            <h3 className="font-display text-base font-bold text-[#09090B] dark:text-[#FAFAFA] line-clamp-2">
              {result.title}
            </h3>

            {result.authorName && (
              <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">{result.authorName}</p>
            )}

            {result.audioMetadata?.title && (
              <p className="flex items-center gap-1.5 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                <Music className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6] shrink-0" />
                <span className="truncate">
                  {result.audioMetadata.title}
                  {result.audioMetadata.artist ? ` — ${result.audioMetadata.artist}` : ''}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? `Varian Media Tersedia (${result.variants.length})`
              : `Available Media Variants (${result.variants.length})`}
          </p>
          <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114]">
            {result.variants.map((variant) => {
              const Icon =
                variant.kind === 'AUDIO'
                  ? Music
                  : variant.kind === 'IMAGE'
                    ? ImageIcon
                    : Film;
              const dims =
                variant.widthPx && variant.heightPx
                  ? `${variant.widthPx}×${variant.heightPx}`
                  : null;
              const bitrate = variant.bitrateKbps ? `${variant.bitrateKbps} kbps` : null;
              const size =
                variant.estimatedSizeBytes && variant.estimatedSizeBytes > 0
                  ? MediaFormatSupport.formatFileSize(variant.estimatedSizeBytes)
                  : null;
              const metaParts = [variant.kind, variant.mimeType, dims, bitrate, size].filter(
                Boolean
              );

              return (
                <div
                  key={variant.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#FCE7F3]/70 dark:bg-[#500724]/70 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA] truncate">
                        {variant.qualityLabel || variant.kind}
                      </p>
                      <p className="font-mono tabular-nums text-xs text-[#52525B] dark:text-[#A1A1AA] truncate">
                        {metaParts.join(' · ')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDownloadVariant(variant)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DB2777] hover:bg-[#BE185D] dark:bg-[#F472B6] dark:hover:bg-[#EC4899] text-white dark:text-[#09090B] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    <span>{isId ? 'Unduh' : 'Download'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {result.limitations && result.limitations.length > 0 && (
          <div className="flex items-start gap-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#DB2777] dark:text-[#F472B6]" />
            <span>{result.limitations.join(' ')}</span>
          </div>
        )}
      </div>
    );
  }

  if (outcome.kind === 'PLATFORM_NOT_IMPLEMENTED' || outcome.kind === 'ERROR') {
    const { title, body } = formatErrorDetails(outcome.error, isId);
    const isWarning = outcome.kind === 'PLATFORM_NOT_IMPLEMENTED';

    return (
      <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-3">
        <div
          className={`p-3.5 rounded-xl border flex items-start gap-3 ${
            isWarning
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200'
              : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-200'
          }`}
        >
          {isWarning ? (
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <div className="text-xs space-y-1 min-w-0">
            <p className="font-semibold text-sm">{title}</p>
            <p className="break-words opacity-90">{body}</p>
            {outcome.descriptor && (
              <p className="opacity-80">
                {isId ? outcome.descriptor.notesId : outcome.descriptor.notesEn}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onLogAttempt();
              setLoggedFeedback(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] hover:border-[#DB2777] transition-colors whitespace-nowrap shrink-0"
          >
            <History className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
            <span>
              {loggedFeedback
                ? isId
                  ? 'Tercatat ke Riwayat'
                  : 'Logged to History'
                : isId
                  ? 'Catat Percobaan ke Riwayat'
                  : 'Log Attempt to History'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return null;
}
