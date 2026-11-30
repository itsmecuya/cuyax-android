import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DirectUrlMetadataParser } from '../core/directUrlMetadata';
import { DownloadHistoryJsonCodec } from '../core/downloadHistoryJsonCodec';
import { DownloadPowerPolicy } from '../core/downloadPowerPolicy';
import { DownloadQueueOrdering } from '../core/downloadQueueOrdering';
import { FilenameTemplate } from '../core/filenameTemplate';
import { MediaFormatSupport } from '../core/mediaFormatSupport';
import { UrlDetector } from '../core/urlDetector';
import { createSeedHistory } from '../data/catalog';
import {
  AppLanguage,
  BatteryPowerStatus,
  CuyaxPreferencesState,
  CuyaxRoute,
  DownloadHistoryItem,
  DownloadTab,
  ExtractionSuccess,
  GalleryCategory,
  GalleryMediaItem,
  HistoryFilter,
  MediaVariant,
  ThemeMode,
  TransferNotice,
} from '../types/cuyax';

const PREFS_STORAGE_KEY = 'cuyax_preferences_v1';
const HISTORY_STORAGE_KEY = 'cuyax_download_history_v1';

const DEFAULT_PREFS: CuyaxPreferencesState = {
  themeMode: 'SYSTEM',
  language: 'en',
  downloadDirectory: FilenameTemplate.folderOptions[0],
  filenameTemplate: FilenameTemplate.templates[0],
  wifiOnly: false,
  batterySaverEnabled: true,
  clipboardDetection: true,
  maxConcurrentDownloads: 2,
};

function loadInitialPrefs(): CuyaxPreferencesState {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<CuyaxPreferencesState>;
    const themeMode: ThemeMode =
      parsed.themeMode === 'LIGHT' || parsed.themeMode === 'DARK' || parsed.themeMode === 'SYSTEM'
        ? parsed.themeMode
        : 'SYSTEM';
    const language: AppLanguage = parsed.language === 'id' ? 'id' : 'en';
    const maxConcurrent =
      typeof parsed.maxConcurrentDownloads === 'number'
        ? Math.min(3, Math.max(1, Math.round(parsed.maxConcurrentDownloads)))
        : 2;
    return {
      themeMode,
      language,
      downloadDirectory: parsed.downloadDirectory || DEFAULT_PREFS.downloadDirectory,
      filenameTemplate: parsed.filenameTemplate || DEFAULT_PREFS.filenameTemplate,
      wifiOnly: Boolean(parsed.wifiOnly),
      batterySaverEnabled:
        typeof parsed.batterySaverEnabled === 'boolean' ? parsed.batterySaverEnabled : true,
      clipboardDetection:
        typeof parsed.clipboardDetection === 'boolean' ? parsed.clipboardDetection : true,
      maxConcurrentDownloads: maxConcurrent,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadInitialHistory(): DownloadHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === null) {
      const seed = createSeedHistory();
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => {
        // Blob URLs from previous browser sessions are no longer valid
        const isBlob = typeof item.localUriString === 'string' && item.localUriString.startsWith('blob:');
        return {
          ...item,
          localUriString: isBlob ? null : item.localUriString ?? null,
          // Recover any interrupted active downloads back to QUEUED
          status:
            item.status === 'DOWNLOADING' || item.status === 'ACTIVE' ? 'QUEUED' : item.status,
        };
      });
    }
    return createSeedHistory();
  } catch {
    return createSeedHistory();
  }
}

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number;
}

export type EnqueueOutcome =
  | { kind: 'QUEUED'; downloadId: string; fileName: string; pausedByBatterySaver: boolean }
  | { kind: 'DUPLICATE_ACTIVE'; existing: DownloadHistoryItem }
  | { kind: 'CONFIRM_REDOWNLOAD'; existing: DownloadHistoryItem }
  | { kind: 'REJECTED'; reason: string };

interface CuyaxContextValue {
  route: CuyaxRoute;
  setRoute: (route: CuyaxRoute) => void;
  preferences: CuyaxPreferencesState;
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
  powerStatus: BatteryPowerStatus;
  refreshPowerStatus: () => void;
  isBackgroundDownloadRestricted: boolean;
  history: DownloadHistoryItem[];
  orderedQueue: DownloadHistoryItem[];
  highPriorityQueueCount: number;
  selectedTab: DownloadTab;
  setSelectedTab: (tab: DownloadTab) => void;
  historyFilter: HistoryFilter;
  setHistoryFilter: (filter: HistoryFilter) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isSelectionMode: boolean;
  toggleSelectionMode: () => void;
  selectedIds: Set<string>;
  toggleSelection: (id: string) => void;
  toggleSelectAll: (visibleIds: string[]) => void;
  transferNotice: TransferNotice | null;
  clearTransferNotice: () => void;
  notifyExportSuccess: (count: number) => void;
  notifyTransferError: (message: string) => void;
  lastRemovedItem: DownloadHistoryItem | null;
  undoRemove: () => void;
  dismissUndo: () => void;
  enqueueDirectDownload: (params: {
    url: string;
    fileName: string;
    platformName: string;
    totalBytes: number;
    supportsRange: boolean;
    eTag?: string | null;
    mimeType?: string | null;
    isHighPriority: boolean;
    forceRedownload: boolean;
  }) => EnqueueOutcome;
  enqueueExtractedVariant: (params: {
    extraction: ExtractionSuccess;
    variant: MediaVariant;
    isHighPriority: boolean;
    forceRedownload: boolean;
  }) => EnqueueOutcome;
  logInspectionAttempt: (entry: DownloadHistoryItem) => void;
  retryAttempt: (id: string) => void;
  retrySelected: () => void;
  cancelDownload: (id: string) => void;
  removeAttempt: (id: string) => void;
  removeSelected: () => void;
  clearCompleted: () => void;
  restoreSampleHistory: () => void;
  toggleHighPriority: (id: string) => void;
  setHighPrioritySelected: (isHighPriority: boolean) => void;
  moveQueueItemUp: (id: string) => void;
  moveQueueItemDown: (id: string) => void;
  importHistoryJson: (rawJson: string) => void;
  buildExportJson: () => { payload: string; count: number };
  openDownloadedFile: (item: DownloadHistoryItem) => boolean;
  galleryItems: GalleryMediaItem[];
  addGalleryItem: (item: GalleryMediaItem) => void;
  removeGalleryItem: (id: string) => void;
  activeGalleryItem: GalleryMediaItem | null;
  setActiveGalleryItem: (item: GalleryMediaItem | null) => void;
}

const CuyaxContext = createContext<CuyaxContextValue | null>(null);

const ACTIVE_STATUSES = new Set(['QUEUED', 'RETRYING', 'ACTIVE', 'DOWNLOADING']);

function extensionForMime(mimeType?: string | null): string | null {
  const clean = mimeType?.split(';')[0].trim().toLowerCase();
  if (!clean) return null;
  const map: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'audio/mpeg': 'mp3',
    'audio/mp4': 'm4a',
    'audio/wav': 'wav',
    'audio/x-wav': 'wav',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  return map[clean] ?? null;
}

export function CuyaxProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<CuyaxRoute>('home');
  const [preferences, setPreferences] = useState<CuyaxPreferencesState>(loadInitialPrefs);
  const [history, setHistory] = useState<DownloadHistoryItem[]>(loadInitialHistory);
  const [powerStatus, setPowerStatus] = useState<BatteryPowerStatus>({
    batteryLevelPercent: 100,
    isCharging: true,
    isSystemBatterySaver: false,
  });

  const [selectedTab, setSelectedTab] = useState<DownloadTab>('QUEUE');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [transferNotice, setTransferNotice] = useState<TransferNotice | null>(null);
  const [lastRemovedItem, setLastRemovedItem] = useState<DownloadHistoryItem | null>(null);

  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>([]);
  const [activeGalleryItem, setActiveGalleryItem] = useState<GalleryMediaItem | null>(null);

  const activeControllersRef = useRef<Map<string, AbortController>>(new Map());
  const runningIdsRef = useRef<Set<string>>(new Set());
  const historyRef = useRef(history);
  historyRef.current = history;

  // Persist preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // ignore storage quota errors
    }
  }, [preferences]);

  // Persist history
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const useDark =
        preferences.themeMode === 'DARK' ||
        (preferences.themeMode === 'SYSTEM' && media.matches);
      document.documentElement.classList.toggle('dark', useDark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [preferences.themeMode]);

  // Seed offline 440Hz WAV preview file in Gallery
  useEffect(() => {
    const wavBytes = MediaFormatSupport.createOfflineWavBytes(2.0, 440.0);
    const wavBlob = new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
    const wavUrl = URL.createObjectURL(wavBlob);
    const sampleItem: GalleryMediaItem = {
      id: 'cuyax-offline-wav-preview',
      title: 'cuyax_preview_tone.wav',
      uriString: wavUrl,
      mimeType: 'audio/wav',
      mediaKind: 'AUDIO',
      category: 'AUDIO',
      sourceLabel: 'Built-in offline WAV preview',
      sizeBytes: wavBytes.byteLength,
      sizeLabel: MediaFormatSupport.formatFileSize(wavBytes.byteLength),
      addedAtMs: 1700000000000,
      isSample: true,
    };
    setGalleryItems((prev) =>
      prev.some((i) => i.id === sampleItem.id) ? prev : [...prev, sampleItem]
    );
    return () => {
      URL.revokeObjectURL(wavUrl);
    };
  }, []);

  // Battery monitor via Web Battery API (with graceful fallback)
  const refreshPowerStatus = useCallback(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManagerLike> };
    if (typeof nav.getBattery !== 'function') return;
    nav
      .getBattery()
      .then((battery) => {
        const levelPercent = Math.round(battery.level * 100);
        setPowerStatus({
          batteryLevelPercent: levelPercent,
          isCharging: battery.charging,
          isSystemBatterySaver: !battery.charging && levelPercent <= 20,
        });
      })
      .catch(() => {
        // ignore if unsupported
      });
  }, []);

  useEffect(() => {
    refreshPowerStatus();
  }, [refreshPowerStatus]);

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
        history.filter((item) => DownloadQueueOrdering.isQueueStatus(item.status))
      ),
    [history]
  );

  const highPriorityQueueCount = useMemo(
    () => orderedQueue.filter((item) => item.isHighPriority).length,
    [orderedQueue]
  );

  const addGalleryItem = useCallback((item: GalleryMediaItem) => {
    setGalleryItems((prev) => [item, ...prev.filter((x) => x.id !== item.id)]);
  }, []);

  const removeGalleryItem = useCallback((id: string) => {
    setGalleryItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target && target.uriString.startsWith('blob:') && !target.isSample) {
        URL.revokeObjectURL(target.uriString);
      }
      return prev.filter((x) => x.id !== id);
    });
    setActiveGalleryItem((prev) => (prev?.id === id ? null : prev));
  }, []);

  const startDownloadWorker = useCallback(
    async (item: DownloadHistoryItem) => {
      if (runningIdsRef.current.has(item.id)) return;
      runningIdsRef.current.add(item.id);
      const controller = new AbortController();
      activeControllersRef.current.set(item.id, controller);

      setHistory((prev) =>
        prev.map((h) =>
          h.id === item.id
            ? {
                ...h,
                status: 'DOWNLOADING',
                noteEn: 'Downloading via CUYAX HTTP stream proxy...',
                noteId: 'Mengunduh via proxy stream HTTP CUYAX...',
              }
            : h
        )
      );

      try {
        const proxyUrl = `/api/download?url=${encodeURIComponent(item.sourceUrl)}&filename=${encodeURIComponent(item.title)}`;
        const response = await fetch(proxyUrl, { signal: controller.signal });
        if (!response.ok || !response.body) {
          let errMsg = `HTTP ${response.status}`;
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // ignore
          }
          throw new Error(errMsg);
        }

        const headerLen = Number(response.headers.get('content-length') ?? -1);
        const totalBytes = Number.isFinite(headerLen) && headerLen > 0 ? headerLen : item.totalBytes;
        const mimeType =
          response.headers.get('content-type')?.split(';')[0].trim() || item.mimeType || 'application/octet-stream';
        const supportsRange = response.headers.get('accept-ranges')?.toLowerCase() === 'bytes' || item.supportsRange;

        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let downloaded = 0;
        let lastUiUpdate = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            downloaded += value.byteLength;
            const now = Date.now();
            if (now - lastUiUpdate >= 200) {
              lastUiUpdate = now;
              const label =
                totalBytes > 0
                  ? `${MediaFormatSupport.formatFileSize(downloaded)} / ${MediaFormatSupport.formatFileSize(totalBytes)}`
                  : MediaFormatSupport.formatFileSize(downloaded);
              setHistory((prev) =>
                prev.map((h) =>
                  h.id === item.id
                    ? {
                        ...h,
                        status: 'DOWNLOADING',
                        bytesDownloaded: downloaded,
                        totalBytes,
                        sizeLabel: label,
                        supportsRange,
                        mimeType,
                      }
                    : h
                )
              );
            }
          }
        }

        const blobParts = chunks.map((chunk) => chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer);
        const blob = new Blob(blobParts, { type: mimeType });
        const blobUrl = URL.createObjectURL(blob);
        const finalSizeLabel = MediaFormatSupport.formatFileSize(downloaded);

        // Trigger browser download save
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = item.title;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        // Register into Gallery if playable media
        const kind = MediaFormatSupport.detectKind(item.title, mimeType);
        if (kind !== 'UNSUPPORTED') {
          const category: GalleryCategory =
            kind === 'VIDEO'
              ? 'VIDEO'
              : kind === 'AUDIO'
                ? 'AUDIO'
                : kind === 'IMAGE'
                  ? 'IMAGES'
                  : 'DOCUMENTS';
          addGalleryItem({
            id: `dl-gallery-${item.id}`,
            title: item.title,
            uriString: blobUrl,
            mimeType,
            mediaKind: kind,
            category,
            sourceLabel: item.platformName,
            sizeBytes: downloaded,
            sizeLabel: finalSizeLabel,
            addedAtMs: Date.now(),
            isSample: false,
          });
        }

        setHistory((prev) =>
          prev.map((h) =>
            h.id === item.id
              ? {
                  ...h,
                  status: 'COMPLETED',
                  bytesDownloaded: downloaded,
                  totalBytes: downloaded,
                  sizeLabel: finalSizeLabel,
                  supportsRange,
                  mimeType,
                  localUriString: blobUrl,
                  noteEn: `Saved locally (${finalSizeLabel})`,
                  noteId: `Tersimpan secara lokal (${finalSizeLabel})`,
                }
              : h
          )
        );
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        const message = err instanceof Error ? err.message : 'Network transfer failed';
        setHistory((prev) =>
          prev.map((h) =>
            h.id === item.id
              ? {
                  ...h,
                  status: 'FAILED',
                  noteEn: `Transfer failed: ${message}`,
                  noteId: `Transfer gagal: ${message}`,
                }
              : h
          )
        );
      } finally {
        runningIdsRef.current.delete(item.id);
        activeControllersRef.current.delete(item.id);
      }
    },
    [addGalleryItem]
  );

  // Queue scheduler effect
  useEffect(() => {
    const activeCount = history.filter(
      (h) => h.status === 'DOWNLOADING' || h.status === 'ACTIVE'
    ).length;
    const availableSlots = Math.max(0, preferences.maxConcurrentDownloads - activeCount);
    if (availableSlots === 0) return;

    const candidates = orderedQueue.filter((item) => {
      if (runningIdsRef.current.has(item.id)) return false;
      const detection = UrlDetector.inspect(item.sourceUrl);
      // Only auto-run direct HTTP URLs or already-extracted CDN media URLs (not placeholder example.org seeds unless retried? Wait: let user click retry on seeds or auto-run newly queued!)
      if (!detection.isDirectMedia && !item.id.startsWith('ext-')) return false;
      // Avoid auto-fetching the illustrative cdn.example.org seed fixtures on initial load
      if (item.sourceUrl.includes('cdn.example.org')) return false;
      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        item.isHighPriority
      );
      return !restricted;
    });

    candidates.slice(0, availableSlots).forEach((item) => {
      void startDownloadWorker(item);
    });
  }, [
    history,
    orderedQueue,
    preferences.maxConcurrentDownloads,
    preferences.batterySaverEnabled,
    powerStatus,
    startDownloadWorker,
  ]);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setPreferences((p) => ({ ...p, themeMode }));
  }, []);

  const cycleThemeMode = useCallback(() => {
    const order: ThemeMode[] = ['SYSTEM', 'LIGHT', 'DARK'];
    setPreferences((p) => {
      const next = order[(order.indexOf(p.themeMode) + 1) % order.length];
      return { ...p, themeMode: next };
    });
  }, []);

  const setLanguage = useCallback((language: AppLanguage) => {
    setPreferences((p) => ({ ...p, language }));
  }, []);

  const setDownloadDirectory = useCallback((downloadDirectory: string) => {
    setPreferences((p) => ({ ...p, downloadDirectory }));
  }, []);

  const setFilenameTemplate = useCallback((filenameTemplate: string) => {
    setPreferences((p) => ({ ...p, filenameTemplate }));
  }, []);

  const setWifiOnly = useCallback((wifiOnly: boolean) => {
    setPreferences((p) => ({ ...p, wifiOnly }));
  }, []);

  const setBatterySaverEnabled = useCallback((batterySaverEnabled: boolean) => {
    setPreferences((p) => ({ ...p, batterySaverEnabled }));
  }, []);

  const setClipboardDetection = useCallback((clipboardDetection: boolean) => {
    setPreferences((p) => ({ ...p, clipboardDetection }));
  }, []);

  const setMaxConcurrentDownloads = useCallback((limit: number) => {
    setPreferences((p) => ({
      ...p,
      maxConcurrentDownloads: Math.min(3, Math.max(1, limit)),
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFS);
  }, []);

  const enqueueDirectDownload: CuyaxContextValue['enqueueDirectDownload'] = useCallback(
    (params) => {
      const detection = UrlDetector.inspect(params.url);
      if (!detection.isValid || !detection.normalizedUrl) {
        return { kind: 'REJECTED', reason: detection.errorMessage || 'Invalid URL' };
      }
      const normalizedUrl = detection.normalizedUrl;
      const existing = historyRef.current;
      const activeDup = existing.find(
        (e) => e.sourceUrl === normalizedUrl && ACTIVE_STATUSES.has(e.status)
      );
      if (activeDup) {
        return { kind: 'DUPLICATE_ACTIVE', existing: activeDup };
      }
      if (!params.forceRedownload) {
        const completedDup = existing.find(
          (e) => e.sourceUrl === normalizedUrl && e.status === 'COMPLETED'
        );
        if (completedDup) {
          return { kind: 'CONFIRM_REDOWNLOAD', existing: completedDup };
        }
      }

      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        params.isHighPriority
      );

      const id = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const sizeLabel =
        params.totalBytes > 0 ? MediaFormatSupport.formatFileSize(params.totalBytes) : '—';

      const entry: DownloadHistoryItem = {
        id,
        title: params.fileName,
        sourceUrl: normalizedUrl,
        platformName: params.platformName || 'Direct HTTP/HTTPS URL',
        status: 'QUEUED',
        attemptedAtEpochMs: Date.now(),
        sizeLabel,
        noteEn: restricted
          ? 'Paused by Battery Saver — waiting for charger or Battery Saver off'
          : params.isHighPriority
            ? 'Queued with high priority'
            : 'Queued for direct HTTP/HTTPS transfer',
        noteId: restricted
          ? 'Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati'
          : params.isHighPriority
            ? 'Diantrekan dengan prioritas tinggi'
            : 'Diantrekan untuk transfer HTTP/HTTPS langsung',
        isHighPriority: params.isHighPriority,
        queueOrder: Date.now(),
        bytesDownloaded: 0,
        totalBytes: params.totalBytes,
        supportsRange: params.supportsRange,
        eTag: params.eTag ?? null,
        mimeType: params.mimeType ?? null,
        partFileName: DirectUrlMetadataParser.sanitizeUniquePartFileName(id, params.fileName),
      };

      setHistory((prev) => [entry, ...prev]);
      return {
        kind: 'QUEUED',
        downloadId: id,
        fileName: params.fileName,
        pausedByBatterySaver: restricted,
      };
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const enqueueExtractedVariant: CuyaxContextValue['enqueueExtractedVariant'] = useCallback(
    ({ extraction, variant, isHighPriority, forceRedownload }) => {
      const inspection = UrlDetector.inspect(variant.url);
      if (!inspection.isValid || !inspection.normalizedUrl) {
        return { kind: 'REJECTED', reason: inspection.errorMessage || 'Invalid extracted media URL.' };
      }

      const cleanTitle = extraction.title.trim().slice(0, 72);
      const cleanQuality = variant.qualityLabel?.trim().slice(0, 24);
      const rawTitle = [cleanTitle, cleanQuality].filter(Boolean).join('_');
      const safeBaseName = DirectUrlMetadataParser.sanitizeFileName(rawTitle);
      const ext = extensionForMime(variant.mimeType);
      const resolvedName =
        ext && !safeBaseName.toLowerCase().endsWith(`.${ext}`)
          ? `${safeBaseName}.${ext}`
          : DirectUrlMetadataParser.resolveFilename(inspection.normalizedUrl, null, variant.mimeType);

      const id = `ext-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const existing = historyRef.current;
      const activeDup = existing.find(
        (e) => e.sourceUrl === inspection.normalizedUrl && ACTIVE_STATUSES.has(e.status)
      );
      if (activeDup) {
        return { kind: 'DUPLICATE_ACTIVE', existing: activeDup };
      }
      if (!forceRedownload) {
        const completedDup = existing.find(
          (e) => e.sourceUrl === inspection.normalizedUrl && e.status === 'COMPLETED'
        );
        if (completedDup) {
          return { kind: 'CONFIRM_REDOWNLOAD', existing: completedDup };
        }
      }

      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        isHighPriority
      );
      const totalBytes = variant.estimatedSizeBytes && variant.estimatedSizeBytes > 0 ? variant.estimatedSizeBytes : -1;
      const sizeLabel = totalBytes > 0 ? MediaFormatSupport.formatFileSize(totalBytes) : '—';

      const entry: DownloadHistoryItem = {
        id,
        title: resolvedName,
        sourceUrl: inspection.normalizedUrl,
        platformName: extraction.platformId === 'tiktok' ? 'TikTok' : extraction.platformId,
        status: 'QUEUED',
        attemptedAtEpochMs: Date.now(),
        sizeLabel,
        noteEn: restricted
          ? 'Paused by Battery Saver — waiting for charger or Battery Saver off'
          : isHighPriority
            ? 'Queued with high priority'
            : 'Queued for direct HTTP/HTTPS transfer',
        noteId: restricted
          ? 'Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati'
          : isHighPriority
            ? 'Diantrekan dengan prioritas tinggi'
            : 'Diantrekan untuk transfer HTTP/HTTPS langsung',
        isHighPriority,
        queueOrder: Date.now(),
        bytesDownloaded: 0,
        totalBytes,
        supportsRange: false,
        mimeType: variant.mimeType,
        partFileName: DirectUrlMetadataParser.sanitizeUniquePartFileName(id, resolvedName),
      };

      setHistory((prev) => [entry, ...prev]);
      return {
        kind: 'QUEUED',
        downloadId: id,
        fileName: resolvedName,
        pausedByBatterySaver: restricted,
      };
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const logInspectionAttempt = useCallback((entry: DownloadHistoryItem) => {
    setHistory((prev) => [entry, ...prev.filter((h) => h.id !== entry.id)]);
  }, []);

  const retryAttempt = useCallback(
    (id: string) => {
      const item = historyRef.current.find((h) => h.id === id);
      if (!item) return;
      const now = Date.now();
      const detection = UrlDetector.inspect(item.sourceUrl);
      if (!detection.isDirectMedia && !item.id.startsWith('ext-')) {
        setHistory((prev) =>
          prev.map((h) =>
            h.id === id
              ? {
                  ...h,
                  status: 'FAILED',
                  attemptedAtEpochMs: now,
                  noteEn: 'Platform scraper pending Phase 4',
                  noteId: 'Ekstraktor platform menunggu Fase 4',
                }
              : h
          )
        );
        return;
      }

      const restricted = DownloadPowerPolicy.shouldRestrictDownload(
        preferences.batterySaverEnabled,
        powerStatus,
        item.isHighPriority
      );
      const updated: DownloadHistoryItem = {
        ...item,
        status: restricted ? 'QUEUED' : 'RETRYING',
        attemptedAtEpochMs: now,
        bytesDownloaded: item.status === 'COMPLETED' ? 0 : item.bytesDownloaded,
        localUriString: item.status === 'COMPLETED' ? null : item.localUriString,
        noteEn: restricted
          ? 'Paused by Battery Saver — waiting for charger or Battery Saver off'
          : 'Queued for direct HTTP/HTTPS transfer...',
        noteId: restricted
          ? 'Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati'
          : 'Diantrekan untuk transfer HTTP/HTTPS langsung...',
      };
      setHistory((prev) => prev.map((h) => (h.id === id ? updated : h)));
      if (!restricted && item.sourceUrl.includes('cdn.example.org')) {
        void startDownloadWorker(updated);
      }
    },
    [preferences.batterySaverEnabled, powerStatus, startDownloadWorker]
  );

  const retrySelected = useCallback(() => {
    const ids = Array.from(selectedIds);
    ids.forEach((id) => retryAttempt(id));
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  }, [selectedIds, retryAttempt]);

  const cancelDownload = useCallback((id: string) => {
    const controller = activeControllersRef.current.get(id);
    if (controller) {
      controller.abort();
      activeControllersRef.current.delete(id);
    }
    runningIdsRef.current.delete(id);

    setHistory((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const keepPart = item.supportsRange && item.bytesDownloaded > 0;
        return {
          ...item,
          status: 'CANCELLED',
          attemptedAtEpochMs: Date.now(),
          workRequestId: null,
          noteEn: keepPart
            ? `Cancelled at ${MediaFormatSupport.formatFileSize(item.bytesDownloaded)} (resumable)`
            : 'Download cancelled by user',
          noteId: keepPart
            ? `Dibatalkan pada ${MediaFormatSupport.formatFileSize(item.bytesDownloaded)} (dapat dilanjutkan)`
            : 'Unduhan dibatalkan oleh pengguna',
        };
      })
    );
  }, []);

  const removeAttempt = useCallback((id: string) => {
    const controller = activeControllersRef.current.get(id);
    if (controller) {
      controller.abort();
      activeControllersRef.current.delete(id);
    }
    runningIdsRef.current.delete(id);
    const existing = historyRef.current.find((h) => h.id === id) ?? null;
    setHistory((prev) => prev.filter((h) => h.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (existing) {
      setLastRemovedItem(existing);
    }
  }, []);

  const removeSelected = useCallback(() => {
    const ids = selectedIds;
    if (ids.size === 0) return;
    ids.forEach((id) => {
      const controller = activeControllersRef.current.get(id);
      if (controller) {
        controller.abort();
        activeControllersRef.current.delete(id);
      }
      runningIdsRef.current.delete(id);
    });
    setHistory((prev) => prev.filter((h) => !ids.has(h.id)));
    setSelectedIds(new Set());
    setIsSelectionMode(false);
    setLastRemovedItem(null);
  }, [selectedIds]);

  const undoRemove = useCallback(() => {
    if (!lastRemovedItem) return;
    const item = lastRemovedItem;
    setHistory((prev) => [item, ...prev.filter((h) => h.id !== item.id)]);
    setLastRemovedItem(null);
  }, [lastRemovedItem]);

  const dismissUndo = useCallback(() => setLastRemovedItem(null), []);

  const clearCompleted = useCallback(() => {
    setHistory((prev) => prev.filter((h) => h.status !== 'COMPLETED'));
    setLastRemovedItem(null);
  }, []);

  const restoreSampleHistory = useCallback(() => {
    setHistory((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const seeds = createSeedHistory().filter((s) => !existingIds.has(s.id));
      return [...prev, ...seeds];
    });
  }, []);

  const toggleHighPriority = useCallback(
    (id: string) => {
      setHistory((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextPriority = !item.isHighPriority;
          if (!DownloadQueueOrdering.isQueueStatus(item.status)) {
            return { ...item, isHighPriority: nextPriority };
          }
          const restricted = DownloadPowerPolicy.shouldRestrictDownload(
            preferences.batterySaverEnabled,
            powerStatus,
            nextPriority
          );
          const sysRestricted = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            preferences.batterySaverEnabled,
            powerStatus
          );
          if (nextPriority && sysRestricted) {
            return {
              ...item,
              isHighPriority: true,
              status: 'RETRYING',
              noteEn: 'High priority — bypassing Battery Saver constraints',
              noteId: 'Prioritas tinggi — melewati batas Hemat Baterai',
            };
          }
          if (nextPriority) {
            return {
              ...item,
              isHighPriority: true,
              noteEn: 'Queued with high priority',
              noteId: 'Diantrekan dengan prioritas tinggi',
            };
          }
          if (restricted) {
            return {
              ...item,
              isHighPriority: false,
              status: 'QUEUED',
              noteEn: 'Paused by Battery Saver — waiting for charger or Battery Saver off',
              noteId: 'Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati',
            };
          }
          return {
            ...item,
            isHighPriority: false,
            noteEn: 'Queued for transfer (standard priority)',
            noteId: 'Diantrekan untuk transfer (prioritas normal)',
          };
        })
      );
    },
    [preferences.batterySaverEnabled, powerStatus]
  );

  const setHighPrioritySelected = useCallback(
    (isHighPriority: boolean) => {
      if (selectedIds.size === 0) return;
      setHistory((prev) =>
        prev.map((item) => {
          if (!selectedIds.has(item.id) || item.status === 'COMPLETED') return item;
          return {
            ...item,
            isHighPriority,
            noteEn: isHighPriority ? 'Queued with high priority' : item.noteEn,
            noteId: isHighPriority ? 'Diantrekan dengan prioritas tinggi' : item.noteId,
          };
        })
      );
      setSelectedIds(new Set());
      setIsSelectionMode(false);
    },
    [selectedIds]
  );

  const moveQueueItemUp = useCallback(
    (id: string) => {
      const reordered = DownloadQueueOrdering.moveItem(orderedQueue, id, -1);
      if (reordered.length === 0) return;
      const byId = new Map(reordered.map((r) => [r.id, r]));
      setHistory((prev) => prev.map((h) => byId.get(h.id) ?? h));
    },
    [orderedQueue]
  );

  const moveQueueItemDown = useCallback(
    (id: string) => {
      const reordered = DownloadQueueOrdering.moveItem(orderedQueue, id, 1);
      if (reordered.length === 0) return;
      const byId = new Map(reordered.map((r) => [r.id, r]));
      setHistory((prev) => prev.map((h) => byId.get(h.id) ?? h));
    },
    [orderedQueue]
  );

  const toggleSelectionMode = useCallback(() => {
    setIsSelectionMode((prev) => {
      if (prev) setSelectedIds(new Set());
      return !prev;
    });
  }, []);

  const toggleSelection = useCallback((id: string) => {
    setIsSelectionMode(true);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((visibleIds: string[]) => {
    if (visibleIds.length === 0) return;
    setIsSelectionMode(true);
    setSelectedIds((prev) => {
      const allPresent = visibleIds.every((id) => prev.has(id));
      return allPresent ? new Set() : new Set(visibleIds);
    });
  }, []);

  const buildExportJson = useCallback(() => {
    const payload = DownloadHistoryJsonCodec.exportToJson(historyRef.current);
    return { payload, count: historyRef.current.length };
  }, []);

  const importHistoryJson = useCallback(
    (rawJson: string) => {
      const isId = preferences.language === 'id';
      const parsed = DownloadHistoryJsonCodec.parseFromJson(rawJson);
      if (!parsed.ok) {
        setTransferNotice({
          message: isId
            ? parsed.reason === 'no_records'
              ? 'Tidak ada catatan riwayat valid di dalam berkas JSON tersebut.'
              : 'Gagal membaca berkas JSON riwayat unduhan.'
            : parsed.reason === 'no_records'
              ? 'No valid download history records were found in that JSON file.'
              : 'Could not parse JSON file. Select a valid CUYAX history backup.',
          isError: true,
        });
        return;
      }

      setHistory((prev) => {
        const map = new Map(prev.map((i) => [i.id, i]));
        for (const item of parsed.items) {
          map.set(item.id, item);
        }
        return Array.from(map.values()).sort((a, b) => b.attemptedAtEpochMs - a.attemptedAtEpochMs);
      });
      setHistoryFilter('ALL');
      setSearchQuery('');
      setIsSelectionMode(false);
      setSelectedIds(new Set());
      setLastRemovedItem(null);
      setTransferNotice({
        message: isId
          ? `Berhasil mengimpor cadangan riwayat (${parsed.items.length})`
          : `Imported history backup (${parsed.items.length})`,
        isError: false,
      });
    },
    [preferences.language]
  );

  const notifyExportSuccess = useCallback(
    (count: number) => {
      const isId = preferences.language === 'id';
      setTransferNotice({
        message: isId
          ? `Berhasil mengekspor cadangan riwayat JSON (${count})`
          : `Exported history backup JSON (${count})`,
        isError: false,
      });
    },
    [preferences.language]
  );

  const notifyTransferError = useCallback((message: string) => {
    setTransferNotice({ message, isError: true });
  }, []);

  const clearTransferNotice = useCallback(() => setTransferNotice(null), []);

  const openDownloadedFile = useCallback(
    (item: DownloadHistoryItem) => {
      const matchingGallery = galleryItems.find((g) => g.id === `dl-gallery-${item.id}`);
      if (matchingGallery) {
        setActiveGalleryItem(matchingGallery);
        setRoute('gallery');
        return true;
      }
      if (item.localUriString) {
        const a = document.createElement('a');
        a.href = item.localUriString;
        a.download = item.title;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return true;
      }
      const isId = preferences.language === 'id';
      setTransferNotice({
        message: isId
          ? 'Berkas lokal dari sesi sebelumnya tidak tersedia di memori browser.'
          : 'Downloaded file from a previous browser session is not cached in memory.',
        isError: true,
      });
      return false;
    },
    [galleryItems, preferences.language]
  );

  const value: CuyaxContextValue = {
    route,
    setRoute,
    preferences,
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
    powerStatus,
    refreshPowerStatus,
    isBackgroundDownloadRestricted,
    history,
    orderedQueue,
    highPriorityQueueCount,
    selectedTab,
    setSelectedTab,
    historyFilter,
    setHistoryFilter,
    searchQuery,
    setSearchQuery,
    isSelectionMode,
    toggleSelectionMode,
    selectedIds,
    toggleSelection,
    toggleSelectAll,
    transferNotice,
    clearTransferNotice,
    notifyExportSuccess,
    notifyTransferError,
    lastRemovedItem,
    undoRemove,
    dismissUndo,
    enqueueDirectDownload,
    enqueueExtractedVariant,
    logInspectionAttempt,
    retryAttempt,
    retrySelected,
    cancelDownload,
    removeAttempt,
    removeSelected,
    clearCompleted,
    restoreSampleHistory,
    toggleHighPriority,
    setHighPrioritySelected,
    moveQueueItemUp,
    moveQueueItemDown,
    importHistoryJson,
    buildExportJson,
    openDownloadedFile,
    galleryItems,
    addGalleryItem,
    removeGalleryItem,
    activeGalleryItem,
    setActiveGalleryItem,
  };

  return <CuyaxContext.Provider value={value}>{children}</CuyaxContext.Provider>;
}

export function useCuyax(): CuyaxContextValue {
  const ctx = useContext(CuyaxContext);
  if (!ctx) throw new Error('useCuyax must be used inside CuyaxProvider');
  return ctx;
}
