import { useState } from "react";
import { BookmarkPlus, Download, Flag, Loader2, Music2 } from "lucide-react";
import { PlatformStatusBadge } from "../../components/PlatformStatusBadge";
import { MediaFormatSupport } from "../../core/mediaFormatSupport";
import type { ExtractionProcessStatus } from "../../core/models";
import type {
  ExtractionFailure,
  ExtractionSuccess,
  MediaVariant,
  ScraperCapabilities,
  ScraperDescriptor,
  UrlDetectionOutcome
} from "../../core/urlDetector";

export type ExtractionUiOutcome =
  | { type: "MEDIA_EXTRACTED"; result: ExtractionSuccess; descriptor?: ScraperDescriptor }
  | {
      type: "PLATFORM_NOT_IMPLEMENTED";
      descriptor?: ScraperDescriptor;
      plannedPhase: string;
    }
  | { type: "ERROR"; failure: ExtractionFailure };

export function ScraperCapabilitiesSummary({
  capabilities,
  isIndonesian
}: {
  capabilities: ScraperCapabilities;
  isIndonesian: boolean;
}) {
  const tags: string[] = [];
  if (capabilities.supportsVideo) tags.push("Video");
  if (capabilities.supportsAudio) tags.push("Audio");
  if (capabilities.supportsImage) tags.push(isIndonesian ? "Gambar" : "Image");
  if (capabilities.supportsCollection) tags.push(isIndonesian ? "Koleksi" : "Collection");
  if (capabilities.publicAccessOnly) tags.push(isIndonesian ? "Publik Saja" : "Public Only");

  return (
    <p className="text-xs text-zinc-500 dark:text-zinc-400">
      {tags.join(" · ")}
    </p>
  );
}

interface HomeExtractionPanelProps {
  outcome: UrlDetectionOutcome;
  processStatus: ExtractionProcessStatus;
  extractionOutcome: ExtractionUiOutcome | null;
  highPrioritySelected: boolean;
  attemptLogged: boolean;
  variantQueueError: string | null;
  isIndonesian: boolean;
  onToggleHighPriority: () => void;
  onLogAttempt: () => void;
  onEnqueueVariant: (extraction: ExtractionSuccess, variant: MediaVariant) => void;
}

export function HomeExtractionPanel({
  outcome,
  processStatus,
  extractionOutcome,
  highPrioritySelected,
  attemptLogged,
  variantQueueError,
  isIndonesian,
  onToggleHighPriority,
  onLogAttempt,
  onEnqueueVariant
}: HomeExtractionPanelProps) {
  const [thumbFailed, setThumbFailed] = useState(false);

  const isLoading =
    processStatus === "VALIDATING_URL" ||
    processStatus === "SELECTING_SCRAPER" ||
    processStatus === "EXTRACTING";

  return (
    <div className="space-y-3">
      {isLoading && (
        <div className="flex items-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#DB2777] dark:text-[#F472B6]" />
          <span>
            {isIndonesian
              ? `Mengekstrak metadata & stream publik dari ${outcome.detectedPlatformName || "platform"}...`
              : `Extracting public metadata & streams from ${outcome.detectedPlatformName || "platform"}...`}
          </span>
        </div>
      )}

      {extractionOutcome?.type === "MEDIA_EXTRACTED" && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 space-y-3">
          <div className="flex items-start gap-3">
            {extractionOutcome.result.thumbnailUrl && !thumbFailed && (
              <img
                src={`/api/proxy-thumbnail?url=${encodeURIComponent(
                  extractionOutcome.result.thumbnailUrl
                )}`}
                alt={extractionOutcome.result.title}
                referrerPolicy="no-referrer"
                onError={() => setThumbFailed(true)}
                className="h-18 w-18 rounded-xl object-cover shrink-0 border border-zinc-200 dark:border-zinc-800"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 line-clamp-2">
                {extractionOutcome.result.title}
              </div>
              {extractionOutcome.result.authorName && (
                <div className="text-xs font-medium text-[#DB2777] dark:text-[#F472B6]">
                  {extractionOutcome.result.authorName}
                </div>
              )}
              {extractionOutcome.result.audioMetadata?.title && (
                <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <Music2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{extractionOutcome.result.audioMetadata.title}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={onToggleHighPriority}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                highPrioritySelected
                  ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#DB2777] dark:text-[#F472B6]"
                  : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{isIndonesian ? "Prioritas Tinggi" : "High Priority"}</span>
            </button>
          </div>

          <div className="space-y-2">
            {extractionOutcome.result.variants.map((variant) => {
              const details = [
                variant.mimeType,
                variant.widthPx && variant.heightPx
                  ? `${variant.widthPx}×${variant.heightPx}`
                  : null,
                variant.bitrateKbps && variant.bitrateKbps > 0
                  ? `${variant.bitrateKbps} kbps`
                  : null,
                variant.estimatedSizeBytes && variant.estimatedSizeBytes > 0
                  ? MediaFormatSupport.formatFileSize(variant.estimatedSizeBytes)
                  : isIndonesian
                    ? "Ukuran streaming"
                    : "Stream size"
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <div
                  key={variant.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      {variant.kind} · {variant.qualityLabel || variant.mimeType}
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 truncate tabular-nums">
                      {details}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEnqueueVariant(extractionOutcome.result, variant)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-3.5 py-2 text-xs font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isIndonesian ? "Unduh" : "Download"}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {extractionOutcome.result.limitations[0] && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {extractionOutcome.result.limitations[0]}
            </p>
          )}
        </div>
      )}

      {extractionOutcome?.type === "ERROR" && (
        <div className="rounded-xl border border-[#B45309]/40 bg-[#FEF3C7] dark:bg-[#451A03] px-3.5 py-3 text-xs text-[#B45309] dark:text-[#FBBF24]">
          {extractionOutcome.failure.errorType === "Timeout"
            ? isIndonesian
              ? `Waktu permintaan ke platform habis: ${extractionOutcome.failure.message}`
              : `Platform request timed out: ${extractionOutcome.failure.message}`
            : extractionOutcome.failure.errorType === "NetworkFailure"
              ? isIndonesian
                ? `Koneksi ke platform gagal: ${extractionOutcome.failure.message}`
                : `Platform connection failed: ${extractionOutcome.failure.message}`
              : extractionOutcome.failure.message}
        </div>
      )}

      {extractionOutcome?.type === "PLATFORM_NOT_IMPLEMENTED" && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <PlatformStatusBadge
              status={extractionOutcome.descriptor?.status ?? outcome.platformStatus}
              isIndonesian={isIndonesian}
            />
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {outcome.plannedPhase || "Phase 4"}
            </span>
          </div>
          {extractionOutcome.descriptor && (
            <ScraperCapabilitiesSummary
              capabilities={extractionOutcome.descriptor.capabilities}
              isIndonesian={isIndonesian}
            />
          )}
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {isIndonesian
              ? `Status Scraper: Belum Tersedia (NOT_IMPLEMENTED) — Fondasi registry & kontrak sudah siap; ekstraktor nyata dijadwalkan pada ${outcome.plannedPhase || "Fase 4"} tanpa melewati DRM/login.`
              : `Scraper Status: Not Implemented (NOT_IMPLEMENTED) — Modular registry & contract are ready; live extractor is scheduled for ${outcome.plannedPhase || "Phase 4"} without bypassing DRM/login walls.`}
          </p>
        </div>
      )}

      {variantQueueError && (
        <p className="text-xs font-medium text-[#DC2626] dark:text-[#F87171]">
          {variantQueueError}
        </p>
      )}

      {extractionOutcome?.type !== "MEDIA_EXTRACTED" && !isLoading && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onLogAttempt}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors whitespace-nowrap"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            <span>{isIndonesian ? "Catat ke Riwayat" : "Log Attempt to History"}</span>
          </button>
          {attemptLogged && (
            <span className="text-xs font-medium text-[#DB2777] dark:text-[#F472B6]">
              {isIndonesian ? "Tersimpan ke Riwayat Unduhan." : "Saved to Download History."}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
