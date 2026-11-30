import { useState } from "react";
import { CheckCircle2, ClipboardPaste, Search, X } from "lucide-react";
import { PlatformStatusBadge } from "../../components/PlatformStatusBadge";
import type { DirectUrlProbeResult } from "../../core/downloadPowerPolicy";
import type {
  DownloadHistoryEntry,
  ExtractionProcessStatus
} from "../../core/models";
import {
  PLATFORM_DESCRIPTORS,
  UrlDetector,
  type ExtractionResult,
  type ExtractionSuccess,
  type MediaVariant,
  type UrlDetectionOutcome
} from "../../core/urlDetector";
import {
  type DirectDownloadQueueOutcome,
  useCuyax
} from "../../state/CuyaxContext";
import {
  HomeDirectDownloadPanel,
  HomeDownloadLaunchFeedback,
  type DirectProbeUiState
} from "./HomeDirectDownloadPanel";
import {
  HomeExtractionPanel,
  ScraperCapabilitiesSummary,
  type ExtractionUiOutcome
} from "./HomeExtractionPanel";

export function HomeScreen() {
  const {
    preferences,
    recentCompleted,
    setDestination,
    enqueueDirectDownload,
    enqueueExtractedVariant,
    logInspectionAttempt,
    openDownloadedFile
  } = useCuyax();

  const isId = preferences.language === "id";

  const [urlInput, setUrlInput] = useState("");
  const [detectionOutcome, setDetectionOutcome] = useState<UrlDetectionOutcome | null>(null);
  const [processStatus, setProcessStatus] = useState<ExtractionProcessStatus>("IDLE");
  const [extractionOutcome, setExtractionOutcome] = useState<ExtractionUiOutcome | null>(null);
  const [probeState, setProbeState] = useState<DirectProbeUiState>({ type: "IDLE" });
  const [highPriority, setHighPriority] = useState(false);
  const [launchOutcome, setLaunchOutcome] = useState<DirectDownloadQueueOutcome | null>(null);
  const [pendingVariant, setPendingVariant] = useState<{
    extraction: ExtractionSuccess;
    variant: MediaVariant;
  } | null>(null);
  const [variantQueueError, setVariantQueueError] = useState<string | null>(null);
  const [attemptLogged, setAttemptLogged] = useState(false);
  const [clipboardNotice, setClipboardNotice] = useState<string | null>(null);

  const runProbe = async (normalizedUrl: string) => {
    setProbeState({ type: "PROBING" });
    try {
      const resp = await fetch("/api/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalizedUrl })
      });
      const data = (await resp.json()) as
        | { ok: true; metadata: DirectUrlProbeResult }
        | { ok: false; errorMessage: string; statusCode?: number };
      if (data.ok) {
        setProbeState({ type: "READY", metadata: data.metadata });
      } else {
        setProbeState({
          type: "FAILED",
          message: data.errorMessage,
          statusCode: data.statusCode
        });
      }
    } catch (err) {
      setProbeState({
        type: "FAILED",
        message: err instanceof Error ? err.message : "Probe request failed"
      });
    }
  };

  const inspectUrl = async (rawValue: string) => {
    setClipboardNotice(null);
    setAttemptLogged(false);
    setLaunchOutcome(null);
    setPendingVariant(null);
    setVariantQueueError(null);
    setExtractionOutcome(null);

    const detection = UrlDetector.inspect(rawValue, PLATFORM_DESCRIPTORS);
    setDetectionOutcome(detection);

    if (!detection.isValid || !detection.normalizedUrl) {
      setProcessStatus("FAILED");
      setProbeState({ type: "IDLE" });
      return;
    }

    if (detection.isDirectMedia) {
      setProcessStatus("DIRECT_URL_READY");
      await runProbe(detection.normalizedUrl);
      return;
    }

    const descriptor = PLATFORM_DESCRIPTORS.find(
      (d) => d.platformId === detection.detectedPlatformId
    );
    if (!detection.scraperImplemented || !descriptor) {
      setProcessStatus("NOT_IMPLEMENTED");
      setExtractionOutcome({
        type: "PLATFORM_NOT_IMPLEMENTED",
        descriptor,
        plannedPhase: detection.plannedPhase || "Phase 4"
      });
      return;
    }

    if (detection.detectedPlatformId === "tiktok") {
      setProcessStatus("EXTRACTING");
      try {
        const resp = await fetch("/api/extract/tiktok", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: detection.normalizedUrl })
        });
        const result = (await resp.json()) as ExtractionResult;
        if (result.ok) {
          if (result.variants.length === 0) {
            setProcessStatus("EMPTY_RESULT");
            setExtractionOutcome({
              type: "ERROR",
              failure: {
                ok: false,
                errorType: "EmptyResult",
                platformId: "tiktok",
                message: "No downloadable public media variants found on this page."
              }
            });
          } else {
            setProcessStatus("MEDIA_READY");
            setExtractionOutcome({
              type: "MEDIA_EXTRACTED",
              result,
              descriptor
            });
          }
        } else {
          setProcessStatus(result.errorType === "EmptyResult" ? "EMPTY_RESULT" : "FAILED");
          setExtractionOutcome({ type: "ERROR", failure: result });
        }
      } catch (err) {
        setProcessStatus("FAILED");
        setExtractionOutcome({
          type: "ERROR",
          failure: {
            ok: false,
            errorType: "NetworkFailure",
            message: err instanceof Error ? err.message : "Extraction request failed"
          }
        });
      }
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();
      if (!trimmed) {
        setClipboardNotice(
          isId ? "Papan klip kosong atau tidak tersedia." : "Clipboard is empty or unavailable."
        );
        return;
      }
      setUrlInput(trimmed);
      await inspectUrl(trimmed);
    } catch {
      setClipboardNotice(
        isId
          ? "Izin papan klip diblokir oleh peramban. Tempel URL langsung ke kolom input."
          : "Clipboard permission blocked by browser. Paste URL directly into the input field."
      );
    }
  };

  const handleClear = () => {
    setUrlInput("");
    setDetectionOutcome(null);
    setProcessStatus("IDLE");
    setExtractionOutcome(null);
    setProbeState({ type: "IDLE" });
    setLaunchOutcome(null);
    setPendingVariant(null);
    setVariantQueueError(null);
    setAttemptLogged(false);
    setClipboardNotice(null);
  };

  const handleDirectDownload = (forceRedownload = false) => {
    if (!detectionOutcome?.isValid || !detectionOutcome.normalizedUrl) return;
    const outcome = enqueueDirectDownload({
      url: detectionOutcome.normalizedUrl,
      platformName: detectionOutcome.detectedPlatformName || "Direct HTTP/HTTPS URL",
      probed: probeState.type === "READY" ? probeState.metadata : null,
      isHighPriority: highPriority,
      forceRedownload
    });
    setPendingVariant(null);
    setLaunchOutcome(outcome);
  };

  const handleEnqueueVariant = (
    extraction: ExtractionSuccess,
    variant: MediaVariant,
    forceRedownload = false
  ) => {
    const outcome = enqueueExtractedVariant({
      extraction,
      variant,
      isHighPriority: highPriority,
      forceRedownload
    });
    if (outcome.type === "REJECTED") {
      setVariantQueueError(outcome.reason);
      return;
    }
    setVariantQueueError(null);
    if (outcome.type === "CONFIRM_REDOWNLOAD") {
      setPendingVariant({ extraction, variant });
    } else {
      setPendingVariant(null);
    }
    setLaunchOutcome(outcome);
  };

  const handleLogAttempt = () => {
    if (!detectionOutcome?.isValid || !detectionOutcome.normalizedUrl) return;
    const urlObj = new URL(detectionOutcome.normalizedUrl);
    const leaf = urlObj.pathname.split("/").filter(Boolean).pop();
    const platformLabel = detectionOutcome.detectedPlatformName || "Platform URL";
    const title = leaf
      ? `${platformLabel} · ${leaf}`
      : detectionOutcome.host || detectionOutcome.normalizedUrl;

    const entry: DownloadHistoryEntry = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      sourceUrl: detectionOutcome.normalizedUrl,
      platformName: platformLabel,
      status: "FAILED",
      attemptedAtEpochMs: Date.now(),
      sizeLabel: "—",
      noteEn: `Extractor status: ${detectionOutcome.platformStatus} (${detectionOutcome.plannedPhase || "Phase 4"})`,
      noteId: `Status ekstraktor: ${detectionOutcome.platformStatus} (${detectionOutcome.plannedPhase || "Fase 4"})`,
      isHighPriority: false,
      queueOrder: Date.now(),
      bytesDownloaded: 0,
      totalBytes: -1,
      supportsRange: false
    };

    logInspectionAttempt(entry);
    setAttemptLogged(true);
  };

  const localizedValidationError = detectionOutcome && !detectionOutcome.isValid
    ? detectionOutcome.errorKey === "EMPTY"
      ? isId
        ? "Masukkan URL terlebih dahulu sebelum memeriksa."
        : "Enter a URL before inspecting."
      : detectionOutcome.errorKey === "UNSUPPORTED_SCHEME"
        ? isId
          ? "Hanya URL http:// dan https:// yang didukung."
          : "Only http:// and https:// URLs are supported."
        : isId
          ? "Masukkan URL lengkap beserta nama domain (mis. https://example.com/video.mp4)."
          : "Enter a complete URL including domain name (e.g. https://example.com/video.mp4)."
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1.5">
        <p className="font-mono text-xs font-medium tracking-wider text-[#DB2777] dark:text-[#F472B6]">
          {isId ? "UNDUH APA SAJA." : "DOWNLOAD ANYTHING."}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
          {isId ? "Penerima Media Universal" : "Universal Media Intake"}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {isId
            ? "Validasi tautan, deteksi platform target, dan periksa kesiapan ekstraksi melalui arsitektur scraper modular CUYAX."
            : "Validate links, detect target platforms, and inspect extraction readiness across the CUYAX modular scraper architecture."}
        </p>
      </div>

      {/* Intake Card */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#18181B]/70 p-5 space-y-4">
        <label
          htmlFor="home-url-input"
          className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
        >
          {isId ? "URL media atau platform" : "Media or platform URL"}
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void inspectUrl(urlInput);
          }}
          className="space-y-3"
        >
          <div className="relative">
            <input
              id="home-url-input"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setClipboardNotice(null);
                setAttemptLogged(false);
                setExtractionOutcome(null);
                setProbeState({ type: "IDLE" });
                setLaunchOutcome(null);
              }}
              placeholder={
                isId
                  ? "https://www.tiktok.com/@kreator/video/... atau URL berkas langsung"
                  : "https://www.tiktok.com/@creator/video/... or direct file URL"
              }
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-4 py-3 pr-10 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:border-[#DB2777] dark:focus:border-[#F472B6] focus:outline-none"
            />
            {urlInput && (
              <button
                type="button"
                onClick={handleClear}
                aria-label={isId ? "Hapus" : "Clear"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePaste}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardPaste className="h-4 w-4" />
              <span>{isId ? "Tempel" : "Paste"}</span>
            </button>

            <button
              type="submit"
              className="inline-flex flex-1 min-w-[180px] items-center justify-center gap-2 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] px-5 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              <span>{isId ? "Periksa URL" : "Inspect URL"}</span>
            </button>
          </div>
        </form>

        {clipboardNotice && (
          <p className="text-xs text-zinc-600 dark:text-zinc-400">{clipboardNotice}</p>
        )}

        {localizedValidationError && (
          <p className="text-sm font-medium text-[#DC2626] dark:text-[#F87171]">
            {localizedValidationError}
          </p>
        )}

        {detectionOutcome?.isValid && (
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {isId ? "Hasil Inspeksi URL" : "URL Inspection Result"}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold text-[#DB2777] dark:text-[#F472B6]">
                {detectionOutcome.detectedPlatformName}
              </span>
              {!detectionOutcome.isDirectMedia && (
                <PlatformStatusBadge
                  status={detectionOutcome.platformStatus}
                  isIndonesian={isId}
                />
              )}
              {detectionOutcome.host && (
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {detectionOutcome.host}
                </span>
              )}
            </div>

            {detectionOutcome.isDirectMedia ? (
              <HomeDirectDownloadPanel
                probeState={probeState}
                highPrioritySelected={highPriority}
                isIndonesian={isId}
                onToggleHighPriority={() => setHighPriority((v) => !v)}
                onRetryProbe={() => {
                  if (detectionOutcome.normalizedUrl) {
                    void runProbe(detectionOutcome.normalizedUrl);
                  }
                }}
                onDownloadNow={() => handleDirectDownload(false)}
              />
            ) : (
              <HomeExtractionPanel
                outcome={detectionOutcome}
                processStatus={processStatus}
                extractionOutcome={extractionOutcome}
                highPrioritySelected={highPriority}
                attemptLogged={attemptLogged}
                variantQueueError={variantQueueError}
                isIndonesian={isId}
                onToggleHighPriority={() => setHighPriority((v) => !v)}
                onLogAttempt={handleLogAttempt}
                onEnqueueVariant={(extraction, variant) =>
                  handleEnqueueVariant(extraction, variant, false)
                }
              />
            )}

            <HomeDownloadLaunchFeedback
              launchOutcome={launchOutcome}
              isIndonesian={isId}
              onOpenDownloads={() => {
                setLaunchOutcome(null);
                setDestination("downloads");
              }}
              onOpenExistingFile={(existing) => {
                setLaunchOutcome(null);
                void openDownloadedFile(existing).then((ok) => {
                  if (!ok) setDestination("downloads");
                });
              }}
              onConfirmRedownload={() => {
                if (pendingVariant) {
                  handleEnqueueVariant(
                    pendingVariant.extraction,
                    pendingVariant.variant,
                    true
                  );
                } else {
                  handleDirectDownload(true);
                }
              }}
              onDismiss={() => {
                setLaunchOutcome(null);
                setPendingVariant(null);
              }}
            />
          </div>
        )}
      </section>

      {/* Recently Downloaded */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
          {isId ? "Baru Diunduh" : "Recently Downloaded"}
        </h2>

        {recentCompleted.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-1">
            <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {isId ? "Belum ada unduhan selesai" : "No completed downloads yet"}
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {isId
                ? "Unduhan HTTP/HTTPS langsung disimpan ke folder unduhan peramban dan di-cache di Galeri."
                : "Direct HTTP/HTTPS downloads save via browser transfer and cache locally in Gallery."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentCompleted.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] px-4 py-3"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {item.platformName} · {item.sizeLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Target Platform Coverage */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            {isId ? "Cakupan Platform Target" : "Target Platform Coverage"}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {isId
              ? "16 platform peta jalan dipantau dengan status implementasi jujur. Tidak melewati DRM atau dinding login privat."
              : "16 roadmap platforms tracked with honest implementation status. No DRM or private login walls are bypassed."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {PLATFORM_DESCRIPTORS.map((descriptor) => (
            <article
              key={descriptor.platformId}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {descriptor.platformName}
                  </h3>
                  <PlatformStatusBadge status={descriptor.status} isIndonesian={isId} />
                </div>
                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {isId ? descriptor.notesId : descriptor.notesEn}
                </p>
                <ScraperCapabilitiesSummary
                  capabilities={descriptor.capabilities}
                  isIndonesian={isId}
                />
              </div>

              <div className="pt-2.5 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center gap-2 font-mono text-[11px]">
                <span className="text-[#DB2777] dark:text-[#F472B6] shrink-0">
                  {descriptor.plannedPhase}
                </span>
                <span className="text-zinc-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-zinc-500 dark:text-zinc-400 truncate">
                  {descriptor.supportedDomains.join(", ")}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
