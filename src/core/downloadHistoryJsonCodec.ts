import { DownloadHistoryItem, HistoryAttemptStatus } from '../types/cuyax';

const VALID_STATUSES: HistoryAttemptStatus[] = [
  'QUEUED',
  'RETRYING',
  'ACTIVE',
  'DOWNLOADING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
];

function normalizeStatus(rawStatus: unknown): HistoryAttemptStatus {
  const upper = typeof rawStatus === 'string' ? rawStatus.trim().toUpperCase() : '';
  return VALID_STATUSES.find((s) => s === upper) ?? 'FAILED';
}

function resolveEpochMs(record: Record<string, unknown>, fallbackEpochMs: number): number {
  const epoch = record.attemptedAtEpochMs;
  if (typeof epoch === 'number' && Number.isFinite(epoch) && epoch > 0) {
    return epoch;
  }
  const iso = record.attemptedAtIso;
  if (typeof iso === 'string' && iso.trim().length > 0) {
    const parsed = Date.parse(iso.trim());
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return fallbackEpochMs;
}

export const DownloadHistoryJsonCodec = {
  SCHEMA_VERSION: 1,

  exportToJson(entries: DownloadHistoryItem[], exportedAtEpochMs = Date.now()): string {
    const payload = {
      app: 'CUYAX',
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
        ...(entry.localUriString ? { localUriString: entry.localUriString } : {}),
      })),
    };
    return JSON.stringify(payload, null, 2);
  },

  parseFromJson(
    rawJson: string,
    fallbackEpochMs = Date.now()
  ): { ok: true; items: DownloadHistoryItem[] } | { ok: false; reason: 'empty' | 'invalid' | 'no_records' } {
    const trimmed = rawJson.trim();
    if (!trimmed) {
      return { ok: false, reason: 'empty' };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(trimmed);
    } catch {
      return { ok: false, reason: 'invalid' };
    }

    let recordsArray: unknown[];
    if (Array.isArray(parsedJson)) {
      recordsArray = parsedJson;
    } else if (
      parsedJson &&
      typeof parsedJson === 'object' &&
      Array.isArray((parsedJson as Record<string, unknown>).records)
    ) {
      recordsArray = (parsedJson as Record<string, unknown>).records as unknown[];
    } else {
      return { ok: false, reason: 'invalid' };
    }

    const items: DownloadHistoryItem[] = [];
    const seenIds = new Set<string>();

    for (const rawItem of recordsArray) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const obj = rawItem as Record<string, unknown>;
      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      const sourceUrl = typeof obj.sourceUrl === 'string' ? obj.sourceUrl.trim() : '';
      if (!title || !sourceUrl) continue;

      const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
      const id = rawId || `imported-${crypto.randomUUID()}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const epochMs = resolveEpochMs(obj, fallbackEpochMs);
      items.push({
        id,
        title,
        sourceUrl,
        platformName:
          typeof obj.platformName === 'string' && obj.platformName.trim()
            ? obj.platformName.trim()
            : 'Direct HTTP/HTTPS URL',
        status: normalizeStatus(obj.status),
        attemptedAtEpochMs: epochMs,
        sizeLabel:
          typeof obj.sizeLabel === 'string' && obj.sizeLabel.trim() ? obj.sizeLabel.trim() : '—',
        noteEn:
          typeof obj.noteEn === 'string' && obj.noteEn.trim()
            ? obj.noteEn.trim()
            : 'Imported from JSON backup',
        noteId:
          typeof obj.noteId === 'string' && obj.noteId.trim()
            ? obj.noteId.trim()
            : 'Diimpor dari cadangan JSON',
        isHighPriority: Boolean(obj.isHighPriority),
        queueOrder:
          typeof obj.queueOrder === 'number' && Number.isFinite(obj.queueOrder)
            ? obj.queueOrder
            : epochMs,
        bytesDownloaded:
          typeof obj.bytesDownloaded === 'number' && Number.isFinite(obj.bytesDownloaded)
            ? Math.max(0, obj.bytesDownloaded)
            : 0,
        totalBytes:
          typeof obj.totalBytes === 'number' && Number.isFinite(obj.totalBytes)
            ? obj.totalBytes
            : -1,
        supportsRange: Boolean(obj.supportsRange),
        mimeType:
          typeof obj.mimeType === 'string' && obj.mimeType.trim() ? obj.mimeType.trim() : null,
        localUriString:
          typeof obj.localUriString === 'string' && obj.localUriString.trim()
            ? obj.localUriString.trim()
            : null,
      });
    }

    if (items.length === 0) {
      return { ok: false, reason: 'no_records' };
    }
    return { ok: true, items };
  },
};
