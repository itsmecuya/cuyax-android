import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Globe,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { UrlDetector } from '../../core/urlDetector';
import { TARGET_PLATFORM_DESCRIPTORS } from '../../data/catalog';
import { useCuyax } from '../../state/CuyaxContext';
import {
  DirectDownloadLaunchState,
  DirectProbeUiState,
  DirectUrlProbeResult,
  ExtractionEngineOutcome,
  ExtractionProcessStatus,
  ExtractionResult,
  MediaVariant,
  PlatformStatus,
  ScraperDescriptor,
  UrlDetectionOutcome,
} from '../../types/cuyax';
import { HomeDirectDownloadPanel } from './HomeDirectDownloadPanel';
import { HomeExtractionPanel } from './HomeExtractionPanel';

function statusText(status: PlatformStatus, isId: boolean): { label: string; colorClass: string } {
  switch (status) {
    case 'AVAILABLE':
      return {
        label: isId ? 'Tersedia' : 'Available',
        colorClass: 'text-emerald-600 dark:text-emerald-400',
      };
    case 'EXPERIMENTAL':
      return {
        label: isId ? 'Eksperimental' : 'Experimental',
        colorClass: 'text-[#DB2777] dark:text-[#F472B6]',
      };
    case 'PARTIAL':
      return {
        label: isId ? 'Sebagian' : 'Partial',
        colorClass: 'text-amber-600 dark:text-amber-400',
      };
    case 'UNAVAILABLE':
      return {
        label: isId ? 'Tidak Tersedia' : 'Unavailable',
        colorClass: 'text-red-600 dark:text-red-400',
      };
    case 'NOT_IMPLEMENTED':
    default:
      return {
        label: isId ? 'Roadmap' : 'Planned',
        colorClass: 'text-[#52525B] dark:text-[#A1A1AA]',
      };
  }
}

export function HomeScreen() {
  const {
    preferences,
    history,
    enqueueDirectDownload,
    enqueueExtractedVariant,
    logInspectionAttempt,
    openDownloadedFile,
    setRoute,
  } = useCuyax();

  const isId = preferences.language === 'id';

  const [urlInput, setUrlInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [detection, setDetection] = useState<UrlDetectionOutcome | null>(null);
  const [processStatus, setProcessStatus] = useState<ExtractionProcessStatus>('IDLE');
  const [extractionOutcome, setExtractionOutcome] = useState<ExtractionEngineOutcome | null>(null);
  const [probeState, setProbeState] = useState<DirectProbeUiState>({ status: 'IDLE' });
  const [launchState, setLaunchState] = useState<DirectDownloadLaunchState>({ status: 'NONE' });
  const [isHighPriority, setIsHighPriority] = useState(false);

  const recentCompleted = useMemo(
    () => history.filter((item) => item.status === 'COMPLETED').slice(0, 5),
    [history]
  );

  const probeUrl = useCallback(async (normalizedUrl: string) => {
    setProbeState({ status: 'PROBING' });
    try {
      const resp = await fetch('/api/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalizedUrl }),
      });
      const data = (await resp.json()) as
        | { ok: true; metadata: DirectUrlProbeResult }
        | { ok: false; errorMessage: string; statusCode?: number };

      if (data.ok) {
        setProbeState({ status: 'READY', metadata: data.metadata });
      } else {
        setProbeState({
          status: 'FAILED',
          message: data.errorMessage,
          statusCode: data.statusCode,
        });
      }
    } catch (err) {
      setProbeState({
        status: 'FAILED',
        message: err instanceof Error ? err.message : 'Network error during probe',
      });
    }
  }, []);

  const inspectUrl = useCallback(
    async (rawOverride?: string) => {
      const input = (rawOverride ?? urlInput).trim();
      setLaunchState({ status: 'NONE' });
      const outcome = UrlDetector.inspect(input);

      if (!outcome.isValid || !outcome.normalizedUrl) {
        let localized = outcome.errorMessage || 'Invalid URL';
        if (outcome.errorKey === 'EMPTY') {
          localized = isId ? 'Masukkan URL sebelum memeriksa.' : 'Enter a URL before inspecting.';
        } else if (outcome.errorKey === 'UNSUPPORTED_SCHEME') {
          localized = isId
            ? 'Hanya URL http:// dan https:// yang didukung.'
            : 'Only http:// and https:// URLs are supported.';
        } else if (outcome.errorKey === 'INVALID_FORMAT') {
          localized = isId
            ? 'Masukkan URL lengkap beserta nama domain (mis. https://example.com/video.mp4).'
            : 'Enter a complete URL including domain name (e.g. https://example.com/video.mp4).';
        }
        setValidationError(localized);
        setDetection(null);
        setExtractionOutcome(null);
        setProcessStatus('IDLE');
        return;
      }

      setValidationError(null);
      setDetection(outcome);

      if (outcome.isDirectMedia) {
        setProcessStatus('DIRECT_URL_READY');
        setExtractionOutcome({ kind: 'DIRECT_URL_DETECTED', detection: outcome });
        await probeUrl(outcome.normalizedUrl);
        return;
      }

      const descriptor: ScraperDescriptor | undefined = TARGET_PLATFORM_DESCRIPTORS.find(
        (d) => d.platformId === outcome.detectedPlatformId
      );

      if (!outcome.scraperImplemented || outcome.detectedPlatformId !== 'tiktok') {
        setProcessStatus('NOT_IMPLEMENTED');
        setExtractionOutcome({
          kind: 'PLATFORM_NOT_IMPLEMENTED',
          detection: outcome,
          descriptor,
          error: {
            type: 'NotYetImplemented',
            platformId: outcome.detectedPlatformName || outcome.detectedPlatformId || 'platform',
            plannedPhase: outcome.plannedPhase || 'Phase 4',
          },
        });
        return;
      }

      setProcessStatus('EXTRACTING');
      setExtractionOutcome(null);
      try {
        const resp = await fetch('/api/extract/tiktok', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: outcome.normalizedUrl }),
        });
        const result = (await resp.json()) as ExtractionResult;
        if (result.ok) {
          setProcessStatus('MEDIA_READY');
          setExtractionOutcome({
            kind: 'MEDIA_EXTRACTED',
            detection: outcome,
            result,
            descriptor,
          });
        } else {
          setProcessStatus(result.error.type === 'EmptyResult' ? 'EMPTY_RESULT' : 'FAILED');
          setExtractionOutcome({
            kind: 'ERROR',
            detection: outcome,
            processStatus: result.error.type === 'EmptyResult' ? 'EMPTY_RESULT' : 'FAILED',
            error: result.error,
            descriptor,
          });
        }
      } catch (err) {
        setProcessStatus('FAILED');
        setExtractionOutcome({
          kind: 'ERROR',
          detection: outcome,
          processStatus: 'FAILED',
          error: {
            type: 'NetworkFailure',
            message: err instanceof Error ? err.message : 'Unable to reach extraction server',
          },
          descriptor,
        });
      }
    },
    [isId, probeUrl, urlInput]
  );

  // Check URL query parameter (?url=...) on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get('url')?.trim();
    if (shared) {
      setUrlInput(shared);
      void inspectUrl(shared);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setUrlInput(text.trim());
        setValidationError(null);
        if (preferences.clipboardDetection) {
          void inspectUrl(text.trim());
        }
      } else {
        setValidationError(isId ? 'Clipboard kosong.' : 'Clipboard is empty.');
      }
    } catch {
      setValidationError(
        isId
          ? 'Izin clipboard ditolak browser. Tempel URL secara manual ke kotak input.'
          : 'Clipboard access blocked by browser. Paste the URL manually into the input box.'
      );
    }
  };

  const handleStartDirectDownload = (forceRedownload: boolean) => {
    if (!detection?.normalizedUrl) return;
    const readyMeta = probeState.status === 'READY' ? probeState.metadata : null;
    const fallbackName = detection.normalizedUrl.split('/').pop()?.split('?')[0] || `cuyax_${Date.now()}`;
    const result = enqueueDirectDownload({
      url: readyMeta?.resolvedUrl || detection.normalizedUrl,
      fileName: readyMeta?.suggestedFileName || fallbackName,
      platformName: detection.detectedPlatformName || 'Direct HTTP/HTTPS URL',
      totalBytes: readyMeta?.contentLengthBytes ?? -1,
      supportsRange: readyMeta?.supportsRange ?? false,
      eTag: readyMeta?.eTag,
      mimeType: readyMeta?.mimeType,
      isHighPriority,
      forceRedownload,
    });

    if (result.kind === 'QUEUED') {
      setLaunchState({
        status: 'QUEUED',
        downloadId: result.downloadId,
        fileName: result.fileName,
        pausedByBatterySaver: result.pausedByBatterySaver,
      });
    } else if (result.kind === 'DUPLICATE_ACTIVE') {
      setLaunchState({ status: 'DUPLICATE_ACTIVE', existing: result.existing });
    } else if (result.kind === 'CONFIRM_REDOWNLOAD') {
      setLaunchState({ status: 'CONFIRM_REDOWNLOAD', existing: result.existing });
    } else {
      setValidationError(result.reason);
    }
  };

  const handleDownloadVariant = (variant: MediaVariant) => {
    if (extractionOutcome?.kind !== 'MEDIA_EXTRACTED') return;
    const result = enqueueExtractedVariant({
      extraction: extractionOutcome.result,
      variant,
      isHighPriority,
      forceRedownload: false,
    });
    if (result.kind === 'QUEUED') {
      setLaunchState({
        status: 'QUEUED',
        downloadId: result.downloadId,
        fileName: result.fileName,
        pausedByBatterySaver: result.pausedByBatterySaver,
      });
    } else if (result.kind === 'DUPLICATE_ACTIVE') {
      setLaunchState({ status: 'DUPLICATE_ACTIVE', existing: result.existing });
    } else if (result.kind === 'CONFIRM_REDOWNLOAD') {
      setLaunchState({ status: 'CONFIRM_REDOWNLOAD', existing: result.existing });
    } else {
      setValidationError(result.reason);
    }
  };

  const handleLogFailedAttempt = () => {
    if (!detection?.normalizedUrl) return;
    logInspectionAttempt({
      id: `inspect-${Date.now()}`,
      title: detection.detectedPlatformName
        ? `${detection.detectedPlatformName} (${detection.host || 'link'})`
        : detection.normalizedUrl,
      sourceUrl: detection.normalizedUrl,
      platformName: detection.detectedPlatformName || 'Unknown',
      status: 'FAILED',
      attemptedAtEpochMs: Date.now(),
      sizeLabel: '—',
      noteEn:
        extractionOutcome?.kind === 'PLATFORM_NOT_IMPLEMENTED'
          ? `Platform scraper pending ${detection.plannedPhase || 'Phase 4'}`
          : 'Extraction returned no downloadable media stream',
      noteId:
        extractionOutcome?.kind === 'PLATFORM_NOT_IMPLEMENTED'
          ? `Ekstraktor platform menunggu ${detection.plannedPhase || 'Fase 4'}`
          : 'Ekstraksi tidak menemukan stream media yang dapat diunduh',
      isHighPriority,
      queueOrder: Date.now(),
      bytesDownloaded: 0,
      totalBytes: -1,
      supportsRange: false,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="space-y-1">
        <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#DB2777] dark:text-[#F472B6]">
          CUYAX · DOWNLOAD ANYTHING.
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#09090B] dark:text-[#FAFAFA]">
          {isId ? 'Asupan Tautan Universal' : 'Universal Media Intake'}
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          {isId
            ? 'Tempel tautan media langsung atau URL TikTok publik untuk memeriksa metadata dan mengunduh secara lokal.'
            : 'Paste a direct media URL or public TikTok link to inspect headers, extract variants, and queue local downloads.'}
        </p>
      </header>

      {/* URL Intake Card */}
      <section className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (validationError) setValidationError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void inspectUrl();
                }
              }}
              placeholder="https://example.com/video.mp4 or https://www.tiktok.com/@user/video/..."
              aria-label={isId ? 'Masukkan tautan media' : 'Enter media URL'}
              className="w-full h-11 pl-3.5 pr-9 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5]/60 dark:bg-[#18181B] text-sm font-mono text-[#09090B] dark:text-[#FAFAFA] placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 focus:outline-none focus:ring-2 focus:ring-[#DB2777] dark:focus:ring-[#F472B6]"
            />
            {urlInput && (
              <button
                type="button"
                onClick={() => {
                  setUrlInput('');
                  setValidationError(null);
                  setDetection(null);
                  setExtractionOutcome(null);
                  setProbeState({ status: 'IDLE' });
                  setLaunchState({ status: 'NONE' });
                  setProcessStatus('IDLE');
                }}
                aria-label={isId ? 'Hapus URL' : 'Clear URL'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handlePasteClipboard()}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-3.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-sm font-medium text-[#09090B] dark:text-[#FAFAFA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] whitespace-nowrap shrink-0"
            >
              <ClipboardPaste className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
              <span>{isId ? 'Tempel' : 'Paste'}</span>
            </button>

            <button
              type="button"
              onClick={() => void inspectUrl()}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl bg-[#DB2777] hover:bg-[#BE185D] dark:bg-[#F472B6] dark:hover:bg-[#EC4899] text-white dark:text-[#09090B] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>{isId ? 'Periksa Tautan' : 'Inspect URL'}</span>
            </button>
          </div>
        </div>

        {validationError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{validationError}</p>
        )}

        {detection && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[#52525B] dark:text-[#A1A1AA]">
                <Globe className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
                <span className="font-semibold text-[#09090B] dark:text-[#FAFAFA]">
                  {detection.detectedPlatformName}
                </span>
                {detection.host && <span>· {detection.host}</span>}
                {detection.plannedPhase && <span>· {detection.plannedPhase}</span>}
              </div>
              <span className={`font-semibold ${statusText(detection.platformStatus, isId).colorClass}`}>
                {statusText(detection.platformStatus, isId).label}
              </span>
            </div>

            {detection.isDirectMedia ? (
              <HomeDirectDownloadPanel
                language={preferences.language}
                probeState={probeState}
                launchState={launchState}
                isHighPriority={isHighPriority}
                onToggleHighPriority={() => setIsHighPriority((v) => !v)}
                onReprobe={() => {
                  if (detection.normalizedUrl) void probeUrl(detection.normalizedUrl);
                }}
                onStartDownload={handleStartDirectDownload}
                onDismissLaunchFeedback={() => setLaunchState({ status: 'NONE' })}
                onOpenExistingFile={(item) => openDownloadedFile(item)}
                onNavigateToDownloads={() => setRoute('downloads')}
              />
            ) : (
              extractionOutcome && (
                <HomeExtractionPanel
                  language={preferences.language}
                  processStatus={processStatus}
                  outcome={extractionOutcome}
                  isHighPriority={isHighPriority}
                  onToggleHighPriority={() => setIsHighPriority((v) => !v)}
                  onDownloadVariant={handleDownloadVariant}
                  onLogAttempt={handleLogFailedAttempt}
                />
              )
            )}
          </div>
        )}
      </section>

      {/* Recently Downloaded */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Baru Saja Diunduh' : 'Recently Downloaded'}
          </h2>
          <button
            type="button"
            onClick={() => setRoute('downloads')}
            className="text-xs font-semibold text-[#DB2777] dark:text-[#F472B6] hover:underline whitespace-nowrap shrink-0"
          >
            {isId ? 'Semua Unduhan →' : 'All Downloads →'}
          </button>
        </div>

        {recentCompleted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] p-6 text-center text-sm text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Belum ada unduhan yang selesai.'
              : 'No completed downloads yet.'}
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A] rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114]">
            {recentCompleted.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA] truncate">
                      {item.title}
                    </p>
                    <p className="font-mono tabular-nums text-xs text-[#52525B] dark:text-[#A1A1AA] truncate">
                      {item.platformName} · {item.sizeLabel} · {isId ? item.noteId : item.noteEn}
                    </p>
                  </div>
                </div>
                {item.localUriString && (
                  <button
                    type="button"
                    onClick={() => openDownloadedFile(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-semibold text-[#DB2777] dark:text-[#F472B6] hover:bg-[#FCE7F3]/50 dark:hover:bg-[#500724]/50 whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isId ? 'Buka' : 'Open'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Target Platform Coverage (16 Platforms) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Cakupan Platform Target (16)' : 'Target Platform Coverage (16)'}
            </h2>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {isId
                ? 'Hanya akses publik tanpa login; aliran DRM tidak pernah dilewati.'
                : 'Public unauthenticated access only; DRM streams are never bypassed.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#DB2777] dark:text-[#F472B6]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {TARGET_PLATFORM_DESCRIPTORS.filter((d) => d.status !== 'NOT_IMPLEMENTED').length}/
              {TARGET_PLATFORM_DESCRIPTORS.length} {isId ? 'Aktif' : 'Active'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TARGET_PLATFORM_DESCRIPTORS.map((platform) => {
            const st = statusText(platform.status, isId);
            const mediaCaps = [
              platform.capabilities.supportsVideo ? 'Video' : null,
              platform.capabilities.supportsAudio ? 'Audio' : null,
              platform.capabilities.supportsImage ? (isId ? 'Gambar' : 'Image') : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <div
                key={platform.platformId}
                className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#09090B] dark:text-[#FAFAFA] truncate">
                    {platform.platformName}
                  </span>
                  <span className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${st.colorClass}`}>
                    {st.label}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate">
                  {platform.supportedDomains.slice(0, 2).join(', ')} · {platform.plannedPhase}
                </p>
                <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] line-clamp-2">
                  {isId ? platform.notesId : platform.notesEn}
                </p>
                {mediaCaps && (
                  <p className="font-mono text-[11px] text-[#DB2777] dark:text-[#F472B6] pt-0.5">
                    {mediaCaps}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
