import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  DirectUrlMetadataParser,
  DownloadPowerPolicy,
  DownloadQueueOrdering,
  type BatteryPowerStatus,
  type DirectUrlProbeResult
} from "../core/downloadPowerPolicy";
import { MediaFormatSupport } from "../core/mediaFormatSupport";
import type {
  AppLanguage,
  CuyaxDestination,
  CuyaxPreferencesState,
  DownloadHistoryEntry,
  GalleryMediaItem,
  ThemeMode
} from "../core/models";
import {
  DEFAULT_PREFERENCES,
  deleteMediaBlob,
  getMediaBlob,
  loadHistory,
  loadPreferences,
  saveHistory,
  saveMediaBlob,
  savePreferences,
  createSeedHistory
} from "../core/storage";
import { UrlDetector, type ExtractionSuccess, type MediaVariant } from "../core/urlDetector";

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number;
}

export type DirectDownloadQueueOutcome =
  | {
      type: "QUEUED";
      downloadId: string;
      fileName: string;
      pausedByBatterySaver: boolean;
    }
  | { type: "DUPLICATE_ACTIVE"; existing: DownloadHistoryEntry }
  | { type: "CONFIRM_REDOWNLOAD"; existing: DownloadHistoryEntry }
  | { type: "REJECTED"; reason: string };

interface CuyaxContextValue {
  destination: CuyaxDestination;
  setDestination: (dest: CuyaxDestination) => void;
  preferences: CuyaxPreferencesState;
  resolvedDarkMode: boolean;
  powerStatus: BatteryPowerStatus;
  setSimulatedPowerStatus: (updater: (prev: BatteryPowerStatus) => BatteryPowerStatus) => void;
  isBackgroundDownloadRestricted: boolean;
  history: DownloadHistoryEntry[];
  orderedQueue: DownloadHistoryEntry[];
  recentCompleted: DownloadHistoryEntry[];
  galleryItems: GalleryMediaItem[];
  activeGalleryItemId: string | null;
  setActiveGalleryItemId: (id: string | null) => void;
  addGalleryItems: (items: GalleryMediaItem[]) => void;
  removeGalleryItem: (id: string) => void;

  // Preferences actions
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  setLanguage: (lang: AppLanguage) => void;
  setDownloadDirectory: (dir: string) => void;
  setFilenameTemplate: (tpl: string) => void;
  setWifiOnly: (enabled: boolean) => void;
  setBatterySaverEnabled: (enabled: boolean) => void;
  setClipboardDetection: (enabled: boolean) => void;
  setMaxConcurrentDownloads: (limit: number) => void;
  resetPreferences: () => void;

  // Download actions
  enqueueDirectDownload: (params: {
    url: string;
    platformName: string;
    probed?: DirectUrlProbeResult | null;
    isHighPriority: boolean;
    forceRedownload?: boolean;
  }) => DirectDownloadQueueOutcome;
  enqueueExtractedVariant: (params: {
    extraction: ExtractionSuccess;
    variant: MediaVariant;
    isHighPriority: boolean;
    forceRedownload?: boolean;
  }) => DirectDownloadQueueOutcome;
  logInspectionAttempt: (entry: DownloadHistoryEntry) => void;
  retryAttempt: (id: string) => void;
  retrySelected: (ids: string[]) => void;
  cancelDownload: (id: string) => void;
  removeAttempt: (id: string) => DownloadHistoryEntry | null;
  removeSelected: (ids: string[]) => void;
  restoreRemovedAttempt: (entry: DownloadHistoryEntry) => void;
  clearCompleted: () => void;
  restoreSampleHistory: () => void;
  replaceHistoryWithImported: (entries: DownloadHistoryEntry[]) => void;
  toggleHighPriority: (id: string) => void;
  setHighPrioritySelected: (ids: string[], highPriority: boolean) => void;
  moveQueueItem: (id: string, direction: -1 | 1) => void;
  openDownloadedFile: (entry: DownloadHistoryEntry) => Promise<boolean>;
}

const CuyaxContext = createContext<CuyaxContextValue | null>(null);

function extensionForMime(mimeType?: string | null): string | null {
  const clean = mimeType?.split(";")[0]?.trim().toLowerCase();
  if (!clean) return null;
  switch (clean) {
    case "video/mp4":
      return "mp4";
    case "video/webm":
      return "webm";
    case "video/quicktime":
      return "mov";
    case "audio/mpeg":
      return "mp3";
    case "audio/mp4":
      return "m4a";
    case "audio/wav":
    case "audio/x-wav":
      return "wav";
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return null;
  }
}

export function CuyaxProvider({ children }: { children: React.ReactNode }) {
  const [destination, setDestination] = useState<CuyaxDestination>("home");
  const [preferences, setPreferences] = useState<CuyaxPreferencesState>(() => loadPreferences());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const [powerStatus, setPowerStatus] = useState<BatteryPowerStatus>({
    batteryLevelPercent: 100,
    isCharging: false,
    isSystemBatterySaver: false
  });
  const [history, setHistory] = useState<DownloadHistoryEntry[]>(() => loadHistory());
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([]);
  const [activeGalleryItemId, setActiveGalleryItemId] = useState<string | null>(null);

  const activeControllersRef = useRef<Map<string, AbortController>>(new Map());
  const historyRef = useRef(history);
  historyRef.current = history;

  // Listen to OS dark mode changes
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const resolvedDarkMode = useMemo(() => {
    if (preferences.themeMode === "DARK") return true;
    if (preferences.themeMode === "LIGHT") return false;
    return systemPrefersDark;
  }, [preferences.themeMode, systemPrefersDark]);

  // Apply .dark class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedDarkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedDarkMode]);

  // Persist preferences
  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  // Persist history
  useEffect(() => {
    saveHistory(history);
  }, [history]);

  // Real Battery Status API integration when supported by browser
  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (!nav.getBattery) return;
    let mounted = true;
    let batteryRef: BatteryManagerLike | null = null;
    const syncBattery = () => {
      if (!mounted || !batteryRef) return;
      const pct = Math.round(batteryRef.level * 100);
      setPowerStatus((prev) => ({
        ...prev,
        batteryLevelPercent: pct,
        isCharging: batteryRef!.charging,
        isSystemBatterySaver: prev.isSystemBatterySaver || (!batteryRef!.charging && pct <= 20)
      }));
    };

    nav
      .getBattery()
      .then((bat) => {
        if (!mounted) return;
        batteryRef = bat;
        syncBattery();
        bat.addEventListener("levelchange", syncBattery);
        bat.addEventListener("chargingchange", syncBattery);
      })
      .catch(() => {});

    return () => {
      mounted = false;
      if (batteryRef) {
        batteryRef.removeEventListener("levelchange", syncBattery);
        batteryRef.removeEventListener("chargingchange", syncBattery);
      }
    };
  }, []);

  // Seed offline 440Hz WAV preview item into Gallery
  useEffect(() => {
    const wavBytes = MediaFormatSupport.createOfflineWavBytes(2.0, 440.0);
    const wavBlob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    const wavUrl = URL.createObjectURL(wavBlob);
    const sampleItem: GalleryMediaItem = {
      id: "cuyax-offline-wav-preview",
      title: "cuyax_preview_tone.wav",
      uriString: wavUrl,
      mimeType: "audio/wav",
      mediaKind: "AUDIO",
      category: "AUDIO",
      sourceLabel: "Built-in offline WAV preview",
      sizeBytes: wavBytes.byteLength,
      sizeLabel: MediaFormatSupport.formatFileSize(wavBytes.byteLength),
      addedAtMs: 1700000000000,
      isSample: true
    };
    setGalleryItems((prev) =>
      prev.some((i) => i.id === sampleItem.id) ? prev : [...prev, sampleItem]
    );
    return () => {
      URL.revokeObjectURL(wavUrl);
    };
  }, []);

  const isBackgroundDownloadRestricted = useMemo(
    () =>
      DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
        preferences.batterySaverEnabled,
        powerStatus
      ),
    [preferences.batterySaverEnabled, powerStatus]
  );

  const orderedQueue = useMemo(
    () =>
      DownloadQueueOrdering.sortQueue(
        history.filter((entry) => DownloadQueueOrdering.isQueueStatus(entry.status))
      ),
    [history]
  );

  const recentCompleted = useMemo(
    () => history.filter((entry) => entry.status === "COMPLETED").slice(0, 5),
    [history]
  );

  const updateHistoryEntry = useCallback(
    (id: string, updater: (item: DownloadHistoryEntry) => DownloadHistoryEntry) => {
      setHistory((prev) => prev.map((item) => (item.id === id ? updater(item) : item)));
    },
    []
  );

  const triggerBrowserSave = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, []);

  // Execute a queued direct/extracted HTTP transfer via /api/proxy-download
  const startTransfer = useCallback(
    async (entry: DownloadHistoryEntry) => {
      if (activeControllersRef.current.has(entry.id)) return;
      const controller = new AbortController();
      activeControllersRef.current.set(entry.id, controller);

      updateHistoryEntry(entry.id, (item) => ({
        ...item,
        status: "DOWNLOADING",
        noteEn: "Downloading via HTTP stream...",
        noteId: "Mengunduh melalui aliran HTTP..."
      }));

      try {
        const proxyUrl = `/api/proxy-download?url=${encodeURIComponent(entry.sourceUrl)}`;
        const resp = await fetch(proxyUrl, { signal: controller.signal });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status} ${resp.statusText}`.trim());
        }

        const totalHeader = resp.headers.get("content-length");
        const totalBytes = totalHeader ? Number.parseInt(totalHeader, 10) : entry.totalBytes;
        const mimeType =
          resp.headers.get("content-type")?.split(";")[0]?.trim() ||
          entry.mimeType ||
          "application/octet-stream";
        const supportsRange =
          resp.headers.get("accept-ranges")?.toLowerCase() === "bytes" || entry.supportsRange;

        const reader = resp.body?.getReader();
        if (!reader) {
          throw new Error("Empty response stream");
        }

        const chunks: BlobPart[] = [];
        let downloaded = 0;
        let lastUiUpdate = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            downloaded += value.byteLength;
            const now = Date.now();
            if (now - lastUiUpdate > 200) {
              lastUiUpdate = now;
              const knownTotal = Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : -1;
              updateHistoryEntry(entry.id, (item) => ({
                ...item,
                status: "DOWNLOADING",
                bytesDownloaded: downloaded,
                totalBytes: knownTotal,
                sizeLabel:
                  knownTotal > 0
                    ? `${MediaFormatSupport.formatFileSize(downloaded)} / ${MediaFormatSupport.formatFileSize(knownTotal)}`
                    : MediaFormatSupport.formatFileSize(downloaded),
                supportsRange,
                mimeType
              }));
            }
          }
        }

        const blob = new Blob(chunks, { type: mimeType });
        const finalSize = blob.size || downloaded;
        const blobId = `blob_${entry.id}`;
        await saveMediaBlob(blobId, blob);

        // Register in Gallery if playable/viewable
        const kind = MediaFormatSupport.detectKind(entry.title, mimeType);
        const category = MediaFormatSupport.categoryForKind(kind);
        if (category) {
          const objectUrl = URL.createObjectURL(blob);
          setGalleryItems((prev) => [
            {
              id: blobId,
              title: entry.title,
              uriString: objectUrl,
              mimeType,
              mediaKind: kind,
              category,
              sourceLabel: entry.platformName,
              sizeBytes: finalSize,
              sizeLabel: MediaFormatSupport.formatFileSize(finalSize),
              addedAtMs: Date.now(),
              isSample: false
            },
            ...prev.filter((g) => g.id !== blobId)
          ]);
        }

        // Trigger browser file save
        triggerBrowserSave(blob, entry.title);

        updateHistoryEntry(entry.id, (item) => ({
          ...item,
          status: "COMPLETED",
          attemptedAtEpochMs: Date.now(),
          bytesDownloaded: finalSize,
          totalBytes: finalSize,
          sizeLabel: MediaFormatSupport.formatFileSize(finalSize),
          supportsRange,
          mimeType,
          localBlobId: blobId,
          noteEn: "Saved via browser download & cached in Gallery",
          noteId: "Disimpan melalui unduhan peramban & di-cache di Galeri"
        }));
      } catch (err) {
        if (controller.signal.aborted) {
          updateHistoryEntry(entry.id, (item) => ({
            ...item,
            status: "CANCELLED",
            attemptedAtEpochMs: Date.now(),
            noteEn: "Download cancelled by user",
            noteId: "Unduhan dibatalkan oleh pengguna"
          }));
        } else {
          const msg = err instanceof Error ? err.message : "Transfer failed";
          updateHistoryEntry(entry.id, (item) => ({
            ...item,
            status: "FAILED",
            attemptedAtEpochMs: Date.now(),
            noteEn: `Transfer failed: ${msg}`,
            noteId: `Transfer gagal: ${msg}`
          }));
        }
      } finally {
        activeControllersRef.current.delete(entry.id);
      }
    },
    [triggerBrowserSave, updateHistoryEntry]
  );

  // Queue dispatcher respecting maxConcurrentDownloads and Battery Saver policy
  useEffect(() => {
    const activeCount = history.filter(
      (h) => h.status === "DOWNLOADING" || h.status === "ACTIVE"
    ).length;
    const availableSlots = Math.max(0, preferences.maxConcurrentDownloads - activeCount);
    if (availableSlots === 0) return;

    const eligible = orderedQueue.filter((item) => {
      const detection = UrlDetector.inspect(item.sourceUrl);
      // Allow direct media or extracted CDN stream URLs (anything that isn't an unimplemented platform page)
      const isStreamOrDirect = detection.isValid && (detection.isDirectMedia || item.id.startsWith("ext-"));
      if (!isStreamOrDirect) return false;
      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        item.isHighPriority
      );
      return !restricted;
    });

    eligible.slice(0, availableSlots).forEach((item) => {
      if (!activeControllersRef.current.has(item.id)) {
        void startTransfer(item);
      }
    });
  }, [
    history,
    orderedQueue,
    preferences.maxConcurrentDownloads,
    preferences.batterySaverEnabled,
    powerStatus,
    startTransfer
  ]);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, themeMode }));
  }, []);

  const cycleThemeMode = useCallback(() => {
    const order: ThemeMode[] = ["SYSTEM", "LIGHT", "DARK"];
    setPreferences((prev) => ({
      ...prev,
      themeMode: order[(order.indexOf(prev.themeMode) + 1) % order.length]
    }));
  }, []);

  const setLanguage = useCallback((language: AppLanguage) => {
    setPreferences((prev) => ({ ...prev, language }));
  }, []);

  const setDownloadDirectory = useCallback((downloadDirectory: string) => {
    setPreferences((prev) => ({ ...prev, downloadDirectory }));
  }, []);

  const setFilenameTemplate = useCallback((filenameTemplate: string) => {
    setPreferences((prev) => ({ ...prev, filenameTemplate }));
  }, []);

  const setWifiOnly = useCallback((wifiOnly: boolean) => {
    setPreferences((prev) => ({ ...prev, wifiOnly }));
  }, []);

  const setBatterySaverEnabled = useCallback((batterySaverEnabled: boolean) => {
    setPreferences((prev) => ({ ...prev, batterySaverEnabled }));
  }, []);

  const setClipboardDetection = useCallback((clipboardDetection: boolean) => {
    setPreferences((prev) => ({ ...prev, clipboardDetection }));
  }, []);

  const setMaxConcurrentDownloads = useCallback((limit: number) => {
    setPreferences((prev) => ({
      ...prev,
      maxConcurrentDownloads: Math.min(3, Math.max(1, limit))
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const findActiveDuplicate = (normalizedUrl: string) =>
    historyRef.current.find(
      (entry) =>
        entry.sourceUrl === normalizedUrl &&
        (entry.status === "QUEUED" ||
          entry.status === "RETRYING" ||
          entry.status === "ACTIVE" ||
          entry.status === "DOWNLOADING")
    );

  const findCompletedDuplicate = (normalizedUrl: string) =>
    historyRef.current.find(
      (entry) => entry.sourceUrl === normalizedUrl && entry.status === "COMPLETED"
    );

  const enqueueDirectDownload = useCallback(
    ({
      url,
      platformName,
      probed,
      isHighPriority,
      forceRedownload = false
    }: {
      url: string;
      platformName: string;
      probed?: DirectUrlProbeResult | null;
      isHighPriority: boolean;
      forceRedownload?: boolean;
    }): DirectDownloadQueueOutcome => {
      const inspection = UrlDetector.inspect(url);
      if (!inspection.isValid || !inspection.normalizedUrl) {
        return {
          type: "REJECTED",
          reason: inspection.errorMessage || "Invalid HTTP/HTTPS URL."
        };
      }
      const normalizedUrl = inspection.normalizedUrl;

      const activeDup = findActiveDuplicate(normalizedUrl);
      if (activeDup) return { type: "DUPLICATE_ACTIVE", existing: activeDup };

      if (!forceRedownload) {
        const completedDup = findCompletedDuplicate(normalizedUrl);
        if (completedDup) return { type: "CONFIRM_REDOWNLOAD", existing: completedDup };
      }

      const fileName =
        probed?.suggestedFileName ||
        DirectUrlMetadataParser.resolveFilename(normalizedUrl, null, null);
      const downloadId = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        isHighPriority
      );

      const totalBytes = probed?.contentLengthBytes ?? -1;
      const entry: DownloadHistoryEntry = {
        id: downloadId,
        title: fileName,
        sourceUrl: normalizedUrl,
        platformName: platformName || "Direct HTTP/HTTPS URL",
        status: "QUEUED",
        attemptedAtEpochMs: Date.now(),
        sizeLabel: totalBytes > 0 ? MediaFormatSupport.formatFileSize(totalBytes) : "—",
        noteEn: restricted
          ? "Paused by Battery Saver — waiting for charger or Battery Saver off"
          : isHighPriority
            ? "Queued with high priority"
            : "Queued for direct HTTP/HTTPS transfer",
        noteId: restricted
          ? "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
          : isHighPriority
            ? "Diantrekan dengan prioritas tinggi"
            : "Diantrekan untuk transfer HTTP/HTTPS langsung",
        isHighPriority,
        queueOrder: Date.now(),
        bytesDownloaded: 0,
        totalBytes,
        supportsRange: probed?.supportsRange ?? false,
        eTag: probed?.eTag ?? null,
        mimeType: probed?.mimeType ?? null,
        partFileName: DirectUrlMetadataParser.sanitizeUniquePartFileName(downloadId, fileName)
      };

      setHistory((prev) => [entry, ...prev]);
      return {
        type: "QUEUED",
        downloadId,
        fileName,
        pausedByBatterySaver: restricted
      };
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const enqueueExtractedVariant = useCallback(
    ({
      extraction,
      variant,
      isHighPriority,
      forceRedownload = false
    }: {
      extraction: ExtractionSuccess;
      variant: MediaVariant;
      isHighPriority: boolean;
      forceRedownload?: boolean;
    }): DirectDownloadQueueOutcome => {
      const inspection = UrlDetector.inspect(variant.url);
      if (!inspection.isValid || !inspection.normalizedUrl) {
        return {
          type: "REJECTED",
          reason: inspection.errorMessage || "Invalid extracted media URL."
        };
      }
      const normalizedUrl = inspection.normalizedUrl;

      const activeDup = findActiveDuplicate(normalizedUrl);
      if (activeDup) return { type: "DUPLICATE_ACTIVE", existing: activeDup };

      if (!forceRedownload) {
        const completedDup = findCompletedDuplicate(normalizedUrl);
        if (completedDup) return { type: "CONFIRM_REDOWNLOAD", existing: completedDup };
      }

      const cleanTitle = extraction.title.trim().slice(0, 72);
      const cleanQuality = variant.qualityLabel?.trim().slice(0, 24);
      const rawTitle = [cleanTitle, cleanQuality].filter(Boolean).join("_");
      const safeBaseName = DirectUrlMetadataParser.sanitizeFileName(rawTitle);
      const expectedExt = extensionForMime(variant.mimeType);
      const resolvedName =
        expectedExt && !safeBaseName.toLowerCase().endsWith(`.${expectedExt}`)
          ? `${safeBaseName}.${expectedExt}`
          : DirectUrlMetadataParser.resolveFilename(normalizedUrl, null, variant.mimeType);

      const downloadId = `ext-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        isHighPriority
      );
      const totalBytes =
        variant.estimatedSizeBytes && variant.estimatedSizeBytes > 0
          ? variant.estimatedSizeBytes
          : -1;

      const entry: DownloadHistoryEntry = {
        id: downloadId,
        title: resolvedName,
        sourceUrl: normalizedUrl,
        platformName: extraction.platformId === "tiktok" ? "TikTok" : extraction.platformId,
        status: "QUEUED",
        attemptedAtEpochMs: Date.now(),
        sizeLabel: totalBytes > 0 ? MediaFormatSupport.formatFileSize(totalBytes) : "—",
        noteEn: restricted
          ? "Paused by Battery Saver — waiting for charger or Battery Saver off"
          : isHighPriority
            ? "Queued with high priority"
            : "Queued for direct HTTP/HTTPS transfer",
        noteId: restricted
          ? "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
          : isHighPriority
            ? "Diantrekan dengan prioritas tinggi"
            : "Diantrekan untuk transfer HTTP/HTTPS langsung",
        isHighPriority,
        queueOrder: Date.now(),
        bytesDownloaded: 0,
        totalBytes,
        supportsRange: false,
        mimeType: variant.mimeType,
        partFileName: DirectUrlMetadataParser.sanitizeUniquePartFileName(downloadId, resolvedName)
      };

      setHistory((prev) => [entry, ...prev]);
      return {
        type: "QUEUED",
        downloadId,
        fileName: resolvedName,
        pausedByBatterySaver: restricted
      };
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const logInspectionAttempt = useCallback((entry: DownloadHistoryEntry) => {
    setHistory((prev) => [entry, ...prev.filter((item) => item.id !== entry.id)]);
  }, []);

  const applyRetry = useCallback(
    (item: DownloadHistoryEntry): DownloadHistoryEntry => {
      const inspection = UrlDetector.inspect(item.sourceUrl);
      const isStreamOrDirect =
        inspection.isValid && (inspection.isDirectMedia || item.id.startsWith("ext-"));
      const now = Date.now();
      if (!isStreamOrDirect) {
        return {
          ...item,
          status: "FAILED",
          attemptedAtEpochMs: now,
          noteEn: "Platform scraper pending Phase 4",
          noteId: "Ekstraktor platform menunggu Fase 4"
        };
      }

      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        item.isHighPriority
      );
      const sysSaver = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
        preferences.batterySaverEnabled,
        powerStatus
      );
      const wasCompleted = item.status === "COMPLETED";

      if (restricted) {
        return {
          ...item,
          status: "QUEUED",
          attemptedAtEpochMs: now,
          bytesDownloaded: wasCompleted ? 0 : item.bytesDownloaded,
          noteEn: "Paused by Battery Saver — waiting for charger or Battery Saver off",
          noteId: "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
        };
      }
      if (item.isHighPriority && sysSaver) {
        return {
          ...item,
          status: "RETRYING",
          attemptedAtEpochMs: now,
          bytesDownloaded: wasCompleted ? 0 : item.bytesDownloaded,
          noteEn: "High priority — bypassing Battery Saver constraints",
          noteId: "Prioritas tinggi — melewati batas Hemat Baterai"
        };
      }
      return {
        ...item,
        status: "RETRYING",
        attemptedAtEpochMs: now,
        bytesDownloaded: wasCompleted ? 0 : item.bytesDownloaded,
        noteEn: "Queued for direct HTTP/HTTPS transfer...",
        noteId: "Diantrekan untuk transfer HTTP/HTTPS langsung..."
      };
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const retryAttempt = useCallback(
    (id: string) => {
      setHistory((prev) => prev.map((item) => (item.id === id ? applyRetry(item) : item)));
    },
    [applyRetry]
  );

  const retrySelected = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      setHistory((prev) => prev.map((item) => (idSet.has(item.id) ? applyRetry(item) : item)));
    },
    [applyRetry]
  );

  const cancelDownload = useCallback((id: string) => {
    const controller = activeControllersRef.current.get(id);
    if (controller) {
      controller.abort();
    } else {
      setHistory((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "CANCELLED",
                attemptedAtEpochMs: Date.now(),
                noteEn: "Download cancelled by user",
                noteId: "Unduhan dibatalkan oleh pengguna"
              }
            : item
        )
      );
    }
  }, []);

  const removeAttempt = useCallback((id: string): DownloadHistoryEntry | null => {
    const existing = historyRef.current.find((h) => h.id === id) ?? null;
    const controller = activeControllersRef.current.get(id);
    if (controller) controller.abort();
    if (existing?.localBlobId) {
      void deleteMediaBlob(existing.localBlobId);
    }
    setHistory((prev) => prev.filter((item) => item.id !== id));
    return existing;
  }, []);

  const removeSelected = useCallback((ids: string[]) => {
    const idSet = new Set(ids);
    for (const item of historyRef.current) {
      if (idSet.has(item.id)) {
        const controller = activeControllersRef.current.get(item.id);
        if (controller) controller.abort();
        if (item.localBlobId) void deleteMediaBlob(item.localBlobId);
      }
    }
    setHistory((prev) => prev.filter((item) => !idSet.has(item.id)));
  }, []);

  const restoreRemovedAttempt = useCallback((entry: DownloadHistoryEntry) => {
    setHistory((prev) => [entry, ...prev.filter((i) => i.id !== entry.id)]);
  }, []);

  const clearCompleted = useCallback(() => {
    setHistory((prev) => prev.filter((item) => item.status !== "COMPLETED"));
  }, []);

  const restoreSampleHistory = useCallback(() => {
    const seed = createSeedHistory();
    setHistory((prev) => {
      const existingIds = new Set(prev.map((i) => i.id));
      const missing = seed.filter((s) => !existingIds.has(s.id));
      return [...prev, ...missing];
    });
  }, []);

  const replaceHistoryWithImported = useCallback((entries: DownloadHistoryEntry[]) => {
    setHistory((prev) => {
      const map = new Map(prev.map((item) => [item.id, item]));
      for (const imported of entries) {
        map.set(imported.id, imported);
      }
      return Array.from(map.values()).sort(
        (a, b) => b.attemptedAtEpochMs - a.attemptedAtEpochMs
      );
    });
  }, []);

  const applyPriority = useCallback(
    (item: DownloadHistoryEntry, nextPriority: boolean): DownloadHistoryEntry => {
      const isQueued = DownloadQueueOrdering.isQueueStatus(item.status);
      if (!isQueued) return { ...item, isHighPriority: nextPriority };
      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        nextPriority
      );
      const sysSaver = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
        preferences.batterySaverEnabled,
        powerStatus
      );
      if (nextPriority && sysSaver) {
        return {
          ...item,
          isHighPriority: true,
          status: "RETRYING",
          noteEn: "High priority — bypassing Battery Saver constraints",
          noteId: "Prioritas tinggi — melewati batas Hemat Baterai"
        };
      }
      if (nextPriority) {
        return {
          ...item,
          isHighPriority: true,
          noteEn: "Queued with high priority",
          noteId: "Diantrekan dengan prioritas tinggi"
        };
      }
      if (restricted) {
        return {
          ...item,
          isHighPriority: false,
          status: "QUEUED",
          noteEn: "Paused by Battery Saver — waiting for charger or Battery Saver off",
          noteId: "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
        };
      }
      return {
        ...item,
        isHighPriority: false,
        noteEn: "Queued for transfer (standard priority)",
        noteId: "Diantrekan untuk transfer (prioritas normal)"
      };
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const toggleHighPriority = useCallback(
    (id: string) => {
      setHistory((prev) =>
        prev.map((item) => (item.id === id ? applyPriority(item, !item.isHighPriority) : item))
      );
    },
    [applyPriority]
  );

  const setHighPrioritySelected = useCallback(
    (ids: string[], highPriority: boolean) => {
      const idSet = new Set(ids);
      setHistory((prev) =>
        prev.map((item) =>
          idSet.has(item.id) && item.status !== "COMPLETED"
            ? applyPriority(item, highPriority)
            : item
        )
      );
    },
    [applyPriority]
  );

  const moveQueueItem = useCallback(
    (id: string, direction: -1 | 1) => {
      const reordered = DownloadQueueOrdering.moveItem(orderedQueue, id, direction);
      if (reordered.length === 0) return;
      const orderMap = new Map(reordered.map((r) => [r.id, r.queueOrder]));
      setHistory((prev) =>
        prev.map((item) =>
          orderMap.has(item.id) ? { ...item, queueOrder: orderMap.get(item.id)! } : item
        )
      );
    },
    [orderedQueue]
  );

  const addGalleryItems = useCallback((items: GalleryMediaItem[]) => {
    setGalleryItems((prev) => [...items, ...prev]);
  }, []);

  const removeGalleryItem = useCallback((id: string) => {
    setGalleryItems((prev) => prev.filter((i) => i.id !== id));
    setActiveGalleryItemId((prev) => (prev === id ? null : prev));
  }, []);

  const openDownloadedFile = useCallback(
    async (entry: DownloadHistoryEntry): Promise<boolean> => {
      if (!entry.localBlobId) return false;
      const blob = await getMediaBlob(entry.localBlobId);
      if (!blob) return false;
      const kind = MediaFormatSupport.detectKind(entry.title, entry.mimeType);
      const category = MediaFormatSupport.categoryForKind(kind);
      if (category && (kind === "VIDEO" || kind === "AUDIO")) {
        const existing = galleryItems.find((g) => g.id === entry.localBlobId);
        if (!existing) {
          const url = URL.createObjectURL(blob);
          setGalleryItems((prev) => [
            {
              id: entry.localBlobId!,
              title: entry.title,
              uriString: url,
              mimeType: entry.mimeType || "application/octet-stream",
              mediaKind: kind,
              category,
              sourceLabel: entry.platformName,
              sizeBytes: blob.size,
              sizeLabel: MediaFormatSupport.formatFileSize(blob.size),
              addedAtMs: Date.now(),
              isSample: false
            },
            ...prev
          ]);
        }
        setActiveGalleryItemId(entry.localBlobId);
        setDestination("gallery");
        return true;
      }
      triggerBrowserSave(blob, entry.title);
      return true;
    },
    [galleryItems, triggerBrowserSave]
  );

  return (
    <CuyaxContext.Provider
      value={{
        destination,
        setDestination,
        preferences,
        resolvedDarkMode,
        powerStatus,
        setSimulatedPowerStatus: setPowerStatus,
        isBackgroundDownloadRestricted,
        history,
        orderedQueue,
        recentCompleted,
        galleryItems,
        activeGalleryItemId,
        setActiveGalleryItemId,
        addGalleryItems,
        removeGalleryItem,
        setThemeMode,
        cycleThemeMode,
        setLanguage,
        setDownloadDirectory,
        setFilenameTemplate,
        setWifiOnly,
        setBatterySaverEnabled,
        setClipboardDetection,
        setMaxConcurrentDownloads,
        resetPreferences,
        enqueueDirectDownload,
        enqueueExtractedVariant,
        logInspectionAttempt,
        retryAttempt,
        retrySelected,
        cancelDownload,
        removeAttempt,
        removeSelected,
        restoreRemovedAttempt,
        clearCompleted,
        restoreSampleHistory,
        replaceHistoryWithImported,
        toggleHighPriority,
        setHighPrioritySelected,
        moveQueueItem,
        openDownloadedFile
      }}
    >
      {children}
    </CuyaxContext.Provider>
  );
}

export function useCuyax(): CuyaxContextValue {
  const ctx = useContext(CuyaxContext);
  if (!ctx) throw new Error("useCuyax must be used inside CuyaxProvider");
  return ctx;
}
