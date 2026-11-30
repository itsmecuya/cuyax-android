import { FilenameTemplate } from "./filenameTemplate";
import type {
  CuyaxPreferencesState,
  DownloadHistoryEntry,
  HistoryAttemptStatus
} from "./models";

const PREFS_STORAGE_KEY = "cuyax_preferences_v1";
const HISTORY_STORAGE_KEY = "cuyax_download_history_v1";

export const DEFAULT_PREFERENCES: CuyaxPreferencesState = {
  themeMode: "SYSTEM",
  language: "en",
  downloadDirectory: FilenameTemplate.folderOptions[0],
  filenameTemplate: FilenameTemplate.templates[0],
  wifiOnly: false,
  batterySaverEnabled: true,
  clipboardDetection: true,
  maxConcurrentDownloads: 2
};

export function createSeedHistory(): DownloadHistoryEntry[] {
  const now = Date.now();
  return [
    {
      id: "queue-critical-release",
      title: "cuyax_critical_patch_notes.pdf",
      sourceUrl: "https://cdn.example.org/docs/cuyax_critical_patch_notes.pdf",
      platformName: "Direct HTTP/HTTPS URL",
      status: "QUEUED",
      attemptedAtEpochMs: now - 5 * 60 * 1000,
      sizeLabel: "1.8 MB",
      noteEn: "Queued for transfer (standard priority)",
      noteId: "Diantrekan untuk transfer (prioritas normal)",
      isHighPriority: false,
      queueOrder: 1,
      bytesDownloaded: 0,
      totalBytes: -1,
      supportsRange: false,
      mimeType: "application/pdf"
    },
    {
      id: "queue-sample-reel",
      title: "sample-reel-1080p.mp4",
      sourceUrl: "https://cdn.example.org/samples/sample-reel-1080p.mp4",
      platformName: "Direct HTTP/HTTPS URL",
      status: "QUEUED",
      attemptedAtEpochMs: now - 10 * 60 * 1000,
      sizeLabel: "14.6 MB",
      noteEn: "Queued for transfer (standard priority)",
      noteId: "Diantrekan untuk transfer (prioritas normal)",
      isHighPriority: false,
      queueOrder: 2,
      bytesDownloaded: 0,
      totalBytes: -1,
      supportsRange: false,
      mimeType: "video/mp4"
    },
    {
      id: "attempt-tiktok-741290",
      title: "TikTok Public Clip #741290",
      sourceUrl: "https://www.tiktok.com/@creator/video/741290",
      platformName: "TikTok",
      status: "FAILED",
      attemptedAtEpochMs: now - 25 * 60 * 1000,
      sizeLabel: "—",
      noteEn: "Extractor pending Phase 4",
      noteId: "Ekstraktor menunggu Fase 4",
      isHighPriority: false,
      queueOrder: 3,
      bytesDownloaded: 0,
      totalBytes: -1,
      supportsRange: false
    },
    {
      id: "attempt-direct-sample",
      title: "sample-clip.mp4",
      sourceUrl: "https://cdn.example.org/samples/sample-clip.mp4",
      platformName: "Direct HTTP/HTTPS URL",
      status: "FAILED",
      attemptedAtEpochMs: now - 2 * 60 * 60 * 1000,
      sizeLabel: "—",
      noteEn: "Tap Retry to probe & download via HTTP proxy",
      noteId: "Ketuk Coba Lagi untuk memeriksa & mengunduh via proxy HTTP",
      isHighPriority: false,
      queueOrder: 4,
      bytesDownloaded: 0,
      totalBytes: -1,
      supportsRange: false,
      mimeType: "video/mp4"
    },
    {
      id: "attempt-manifest-export",
      title: "cuyax_sample_manifest.json",
      sourceUrl: "https://example.org/cuyax/manifest.json",
      platformName: "Direct HTTP/HTTPS URL",
      status: "COMPLETED",
      attemptedAtEpochMs: now - 24 * 60 * 60 * 1000,
      sizeLabel: "4.2 KB",
      noteEn: "Sample metadata fixture verified",
      noteId: "Sampel metadata terverifikasi",
      isHighPriority: false,
      queueOrder: 5,
      bytesDownloaded: 4301,
      totalBytes: 4301,
      supportsRange: true,
      mimeType: "application/json"
    }
  ];
}

export function loadPreferences(): CuyaxPreferencesState {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<CuyaxPreferencesState>;
    return {
      themeMode:
        parsed.themeMode === "LIGHT" ||
        parsed.themeMode === "DARK" ||
        parsed.themeMode === "SYSTEM"
          ? parsed.themeMode
          : DEFAULT_PREFERENCES.themeMode,
      language: parsed.language === "id" ? "id" : "en",
      downloadDirectory:
        parsed.downloadDirectory && parsed.downloadDirectory.trim()
          ? parsed.downloadDirectory
          : DEFAULT_PREFERENCES.downloadDirectory,
      filenameTemplate:
        parsed.filenameTemplate && parsed.filenameTemplate.trim()
          ? parsed.filenameTemplate
          : DEFAULT_PREFERENCES.filenameTemplate,
      wifiOnly: typeof parsed.wifiOnly === "boolean" ? parsed.wifiOnly : DEFAULT_PREFERENCES.wifiOnly,
      batterySaverEnabled:
        typeof parsed.batterySaverEnabled === "boolean"
          ? parsed.batterySaverEnabled
          : DEFAULT_PREFERENCES.batterySaverEnabled,
      clipboardDetection:
        typeof parsed.clipboardDetection === "boolean"
          ? parsed.clipboardDetection
          : DEFAULT_PREFERENCES.clipboardDetection,
      maxConcurrentDownloads: Math.min(
        3,
        Math.max(1, Number(parsed.maxConcurrentDownloads) || 2)
      )
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: CuyaxPreferencesState): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota failures
  }
}

export function loadHistory(): DownloadHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedHistory();
      saveHistory(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return createSeedHistory();
  } catch {
    return createSeedHistory();
  }
}

export function saveHistory(entries: DownloadHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota failures
  }
}

const VALID_STATUSES: HistoryAttemptStatus[] = [
  "QUEUED",
  "RETRYING",
  "ACTIVE",
  "DOWNLOADING",
  "COMPLETED",
  "FAILED",
  "CANCELLED"
];

export const DownloadHistoryJsonCodec = {
  SCHEMA_VERSION: 1,

  exportToJson(entries: DownloadHistoryEntry[], exportedAtEpochMs = Date.now()): string {
    const payload = {
      app: "CUYAX",
      schemaVersion: this.SCHEMA_VERSION,
      exportedAtIso: new Date(exportedAtEpochMs).toISOString(),
      records: entries.map((entry) => ({
        id: entry.id,
        title: entry.title,
        sourceUrl: entry.sourceUrl,
        platformName: entry.platformName,
        status: entry.status,
        attemptedAtEpochMs: entry.attemptedAtEpochMs,
        attemptedAtIso: new Date(entry.attemptedAtEpochMs).toISOString(),
        sizeLabel: entry.sizeLabel,
        noteEn: entry.noteEn,
        noteId: entry.noteId,
        isHighPriority: entry.isHighPriority,
        queueOrder: entry.queueOrder,
        bytesDownloaded: entry.bytesDownloaded,
        totalBytes: entry.totalBytes,
        supportsRange: entry.supportsRange,
        ...(entry.mimeType ? { mimeType: entry.mimeType } : {}),
        ...(entry.localBlobId ? { localBlobId: entry.localBlobId } : {})
      }))
    };
    return JSON.stringify(payload, null, 2);
  },

  parseFromJson(
    rawJson: string,
    fallbackEpochMs = Date.now()
  ): { ok: true; records: DownloadHistoryEntry[] } | { ok: false; empty: boolean; error: string } {
    const trimmed = rawJson.trim();
    if (!trimmed) {
      return { ok: false, empty: false, error: "Empty JSON content" };
    }

    let recordsArray: unknown[];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        recordsArray = parsed;
      } else if (parsed && typeof parsed === "object" && Array.isArray((parsed as { records?: unknown }).records)) {
        recordsArray = (parsed as { records: unknown[] }).records;
      } else {
        return { ok: false, empty: false, error: "Missing records array" };
      }
    } catch {
      return { ok: false, empty: false, error: "Invalid JSON syntax" };
    }

    const result: DownloadHistoryEntry[] = [];
    const seenIds = new Set<string>();

    for (const item of recordsArray) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const sourceUrl = typeof obj.sourceUrl === "string" ? obj.sourceUrl.trim() : "";
      if (!title || !sourceUrl) continue;

      const rawId = typeof obj.id === "string" ? obj.id.trim() : "";
      const id = rawId || `imported-${crypto.randomUUID()}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const rawStatus = typeof obj.status === "string" ? obj.status.trim().toUpperCase() : "";
      const status: HistoryAttemptStatus = VALID_STATUSES.includes(rawStatus as HistoryAttemptStatus)
        ? (rawStatus as HistoryAttemptStatus)
        : "FAILED";

      let epochMs = fallbackEpochMs;
      if (typeof obj.attemptedAtEpochMs === "number" && obj.attemptedAtEpochMs > 0) {
        epochMs = obj.attemptedAtEpochMs;
      } else if (typeof obj.attemptedAtIso === "string") {
        const parsedTime = Date.parse(obj.attemptedAtIso);
        if (Number.isFinite(parsedTime) && parsedTime > 0) {
          epochMs = parsedTime;
        }
      }

      result.push({
        id,
        title,
        sourceUrl,
        platformName:
          typeof obj.platformName === "string" && obj.platformName.trim()
            ? obj.platformName.trim()
            : "Direct HTTP/HTTPS URL",
        status,
        attemptedAtEpochMs: epochMs,
        sizeLabel:
          typeof obj.sizeLabel === "string" && obj.sizeLabel.trim()
            ? obj.sizeLabel.trim()
            : "—",
        noteEn:
          typeof obj.noteEn === "string" && obj.noteEn.trim()
            ? obj.noteEn.trim()
            : "Imported from JSON backup",
        noteId:
          typeof obj.noteId === "string" && obj.noteId.trim()
            ? obj.noteId.trim()
            : "Diimpor dari cadangan JSON",
        isHighPriority: Boolean(obj.isHighPriority),
        queueOrder: typeof obj.queueOrder === "number" ? obj.queueOrder : epochMs,
        bytesDownloaded:
          typeof obj.bytesDownloaded === "number" ? Math.max(0, obj.bytesDownloaded) : 0,
        totalBytes: typeof obj.totalBytes === "number" ? obj.totalBytes : -1,
        supportsRange: Boolean(obj.supportsRange),
        mimeType: typeof obj.mimeType === "string" && obj.mimeType.trim() ? obj.mimeType.trim() : null,
        localBlobId: typeof obj.localBlobId === "string" && obj.localBlobId.trim() ? obj.localBlobId.trim() : null
      });
    }

    if (result.length === 0) {
      return { ok: false, empty: true, error: "No valid download history records found" };
    }

    return { ok: true, records: result };
  }
};

// Lightweight IndexedDB store for downloaded media blobs so completed files can be opened in Gallery or re-saved
const BLOB_DB_NAME = "cuyax_blobs_db";
const BLOB_STORE = "media_blobs";

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(BLOB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        db.createObjectStore(BLOB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<void> {
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, "readwrite");
      tx.objectStore(BLOB_STORE).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore IndexedDB failures
  }
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openBlobDb();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, "readonly");
      const req = tx.objectStore(BLOB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE, "readwrite");
      tx.objectStore(BLOB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
