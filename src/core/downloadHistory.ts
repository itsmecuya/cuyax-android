import type {
  AppLanguage,
  DownloadAttemptStatus,
  DownloadHistoryRecord,
  HistoryMediaType,
  HistoryStatusFilter,
  UrlInspectionResult,
} from '../types/cuyax';

export const DEFAULT_SEED_HISTORY: DownloadHistoryRecord[] = [
  {
    id: 'attempt-tiktok-741290',
    title: 'TikTok Public Clip #741290',
    sourceUrl: 'https://www.tiktok.com/@creator/video/741290',
    platformName: 'TikTok',
    status: 'failed',
    attemptedAtIso: '2026-11-30T17:40:00.000Z',
    sizeLabel: '—',
    noteEn: 'Extractor pending Phase 4',
    noteId: 'Ekstraktor menunggu Fase 4',
  },
  {
    id: 'attempt-direct-sample',
    title: 'sample-clip.mp4',
    sourceUrl: 'https://cdn.example.org/samples/sample-clip.mp4',
    platformName: 'Direct HTTP/HTTPS URL',
    status: 'failed',
    attemptedAtIso: '2026-11-30T16:15:00.000Z',
    sizeLabel: '—',
    noteEn: 'Direct downloader pending Phase 2',
    noteId: 'Pengunduh langsung menunggu Fase 2',
  },
  {
    id: 'attempt-manifest-export',
    title: 'cuyax_sample_manifest.json',
    sourceUrl: 'https://example.org/cuyax/manifest.json',
    platformName: 'Direct HTTP/HTTPS URL',
    status: 'completed',
    attemptedAtIso: '2026-11-29T18:10:00.000Z',
    sizeLabel: '4.2 KB',
    noteEn: 'Sample metadata fixture verified',
    noteId: 'Sampel metadata terverifikasi',
  },
];

export function retryDownloadAttempt(
  records: DownloadHistoryRecord[],
  id: string,
  nowIso: string = new Date().toISOString(),
): DownloadHistoryRecord[] {
  return records.map((item) =>
    item.id === id
      ? {
          ...item,
          status: 'retrying',
          attemptedAtIso: nowIso,
          noteEn: 'Retrying in queue (transfer execution starts in Phase 5)',
          noteId: 'Mencoba ulang di antrean (transfer dimulai di Fase 5)',
        }
      : item,
  );
}

export function removeDownloadAttempt(
  records: DownloadHistoryRecord[],
  id: string,
): DownloadHistoryRecord[] {
  return records.filter((item) => item.id !== id);
}

export function restoreDownloadAttempt(
  records: DownloadHistoryRecord[],
  record: DownloadHistoryRecord,
): DownloadHistoryRecord[] {
  const withoutExisting = records.filter((item) => item.id !== record.id);
  return [record, ...withoutExisting].sort((a, b) => {
    const msA = Date.parse(a.attemptedAtIso);
    const msB = Date.parse(b.attemptedAtIso);
    return (Number.isNaN(msB) ? 0 : msB) - (Number.isNaN(msA) ? 0 : msA);
  });
}

export function clearCompletedAttempts(
  records: DownloadHistoryRecord[],
): DownloadHistoryRecord[] {
  return records.filter((item) => item.status !== 'completed');
}

export function retrySelectedAttempts(
  records: DownloadHistoryRecord[],
  selectedIds: ReadonlySet<string>,
  nowIso: string = new Date().toISOString(),
): DownloadHistoryRecord[] {
  if (selectedIds.size === 0) return records;
  return records.map((item) =>
    selectedIds.has(item.id)
      ? {
          ...item,
          status: 'retrying',
          attemptedAtIso: nowIso,
          noteEn: 'Retrying in queue (transfer execution starts in Phase 5)',
          noteId: 'Mencoba ulang di antrean (transfer dimulai di Fase 5)',
        }
      : item,
  );
}

export function removeSelectedAttempts(
  records: DownloadHistoryRecord[],
  selectedIds: ReadonlySet<string>,
): DownloadHistoryRecord[] {
  if (selectedIds.size === 0) return records;
  return records.filter((item) => !selectedIds.has(item.id));
}

export function toggleSelectionId(
  currentSelectedIds: ReadonlySet<string>,
  id: string,
): Set<string> {
  const next = new Set(currentSelectedIds);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

export function toggleSelectAllIds(
  records: DownloadHistoryRecord[],
  currentSelectedIds: ReadonlySet<string>,
): Set<string> {
  if (records.length === 0) return new Set();
  const allSelected = records.every((item) => currentSelectedIds.has(item.id));
  return allSelected ? new Set() : new Set(records.map((item) => item.id));
}

export function searchDownloadHistory(
  records: DownloadHistoryRecord[],
  searchQuery: string,
): DownloadHistoryRecord[] {
  const normalized = searchQuery.trim().toLowerCase();
  if (!normalized) {
    return records;
  }
  return records.filter(
    (item) =>
      item.title.toLowerCase().includes(normalized) ||
      item.sourceUrl.toLowerCase().includes(normalized),
  );
}

export function filterDownloadHistory(
  records: DownloadHistoryRecord[],
  filter: HistoryStatusFilter,
  searchQuery: string = '',
): DownloadHistoryRecord[] {
  const searched = searchDownloadHistory(records, searchQuery);
  switch (filter) {
    case 'all':
      return searched;
    case 'completed':
      return searched.filter((item) => item.status === 'completed');
    case 'failed':
      return searched.filter((item) => item.status === 'failed');
    case 'in_progress':
      return searched.filter(
        (item) => item.status === 'queued' || item.status === 'retrying' || item.status === 'active',
      );
  }
}

export function countHistoryByFilter(
  records: DownloadHistoryRecord[],
): Record<HistoryStatusFilter, number> {
  let completed = 0;
  let failed = 0;
  let inProgress = 0;

  for (const item of records) {
    if (item.status === 'completed') {
      completed += 1;
    } else if (item.status === 'failed') {
      failed += 1;
    } else if (item.status === 'queued' || item.status === 'retrying' || item.status === 'active') {
      inProgress += 1;
    }
  }

  return {
    all: records.length,
    completed,
    failed,
    in_progress: inProgress,
  };
}

export function recordUrlAttempt(
  records: DownloadHistoryRecord[],
  inspection: UrlInspectionResult,
  nowIso: string = new Date().toISOString(),
): DownloadHistoryRecord[] {
  if (!inspection.isValid || !inspection.normalizedUrl) {
    return records;
  }

  const parsedUrl = new URL(inspection.normalizedUrl);
  const pathLeaf = parsedUrl.pathname.split('/').filter(Boolean).pop();
  const title = pathLeaf ? `${inspection.platformName ?? 'Media'} · ${pathLeaf}` : inspection.host ?? inspection.normalizedUrl;

  const newEntry: DownloadHistoryRecord = {
    id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    sourceUrl: inspection.normalizedUrl,
    platformName: inspection.platformName ?? 'Direct HTTP/HTTPS URL',
    status: 'failed',
    attemptedAtIso: nowIso,
    sizeLabel: '—',
    noteEn: inspection.isDirectMedia
      ? 'Direct downloader pending Phase 2'
      : `Extractor pending ${inspection.plannedPhase ?? 'Phase 4'}`,
    noteId: inspection.isDirectMedia
      ? 'Pengunduh langsung menunggu Fase 2'
      : `Ekstraktor menunggu ${inspection.plannedPhase ?? 'Fase 4'}`,
  };

  return [newEntry, ...records];
}

export function formatAttemptTimestamp(iso: string, language: AppLanguage): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v', '.flv', '.ts', '.m3u8', '.mpd'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp', '.svg', '.heic'];
const AUDIO_EXTENSIONS = ['.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus', '.wav', '.wma'];
const DOCUMENT_EXTENSIONS = ['.pdf', '.json', '.txt', '.csv', '.md', '.xml', '.zip', '.rar', '.7z', '.epub', '.doc', '.docx'];

export function inferMediaTypeFromUrl(
  sourceUrl: string,
  platformName: string = '',
): HistoryMediaType {
  const cleanUrl = sourceUrl.trim().toLowerCase().split('#')[0].split('?')[0];

  if (VIDEO_EXTENSIONS.some((ext) => cleanUrl.endsWith(ext))) return 'video';
  if (IMAGE_EXTENSIONS.some((ext) => cleanUrl.endsWith(ext))) return 'image';
  if (AUDIO_EXTENSIONS.some((ext) => cleanUrl.endsWith(ext))) return 'audio';
  if (DOCUMENT_EXTENSIONS.some((ext) => cleanUrl.endsWith(ext))) return 'document';

  if (
    cleanUrl.includes('/video/') ||
    cleanUrl.includes('/videos/') ||
    cleanUrl.includes('/reel/') ||
    cleanUrl.includes('/reels/') ||
    cleanUrl.includes('/shorts/') ||
    cleanUrl.includes('/watch') ||
    cleanUrl.includes('/clip/')
  ) {
    return 'video';
  }

  if (
    cleanUrl.includes('/photo/') ||
    cleanUrl.includes('/photos/') ||
    cleanUrl.includes('/image/') ||
    cleanUrl.includes('/images/') ||
    cleanUrl.includes('/artworks/') ||
    cleanUrl.includes('/pin/')
  ) {
    return 'image';
  }

  if (
    cleanUrl.includes('/track/') ||
    cleanUrl.includes('/album/') ||
    cleanUrl.includes('/playlist/') ||
    cleanUrl.includes('/audio/') ||
    cleanUrl.includes('/podcast/') ||
    cleanUrl.includes('/episode/')
  ) {
    return 'audio';
  }

  const platform = platformName.trim().toLowerCase();
  if (
    platform.includes('tiktok') ||
    platform.includes('youtube') ||
    platform.includes('bilibili') ||
    platform.includes('douyin')
  ) {
    return 'video';
  }
  if (platform.includes('pixiv') || platform.includes('pinterest')) {
    return 'image';
  }
  if (
    platform.includes('spotify') ||
    platform.includes('apple music') ||
    platform.includes('bandcamp')
  ) {
    return 'audio';
  }
  if (platform.includes('terabox')) {
    return 'document';
  }

  return 'link';
}

export const HISTORY_EXPORT_SCHEMA_VERSION = 1;

export interface RoomCompatibleExportRecord {
  id: string;
  title: string;
  sourceUrl: string;
  platformName: string;
  status: string;
  attemptedAtEpochMs: number;
  attemptedAtIso: string;
  sizeLabel: string;
  noteEn: string;
  noteId: string;
}

export interface DownloadHistoryExportEnvelope {
  app: 'CUYAX';
  schemaVersion: number;
  exportedAtIso: string;
  records: RoomCompatibleExportRecord[];
}

const VALID_STATUSES: ReadonlySet<DownloadAttemptStatus> = new Set([
  'queued',
  'retrying',
  'active',
  'completed',
  'failed',
]);

function normalizeImportedStatus(rawStatus: unknown): DownloadAttemptStatus {
  if (typeof rawStatus !== 'string') {
    return 'failed';
  }
  const lowered = rawStatus.trim().toLowerCase();
  if (VALID_STATUSES.has(lowered as DownloadAttemptStatus)) {
    return lowered as DownloadAttemptStatus;
  }
  return 'failed';
}

function resolveIsoAndEpoch(
  rawIso: unknown,
  rawEpochMs: unknown,
  fallbackIso: string,
): { attemptedAtIso: string; attemptedAtEpochMs: number } {
  if (typeof rawIso === 'string' && rawIso.trim().length > 0) {
    const parsedMs = Date.parse(rawIso);
    if (!Number.isNaN(parsedMs)) {
      return {
        attemptedAtIso: new Date(parsedMs).toISOString(),
        attemptedAtEpochMs: parsedMs,
      };
    }
  }
  if (typeof rawEpochMs === 'number' && Number.isFinite(rawEpochMs) && rawEpochMs > 0) {
    return {
      attemptedAtIso: new Date(rawEpochMs).toISOString(),
      attemptedAtEpochMs: Math.floor(rawEpochMs),
    };
  }
  const fallbackMs = Date.parse(fallbackIso);
  const safeMs = Number.isNaN(fallbackMs) ? Date.now() : fallbackMs;
  return {
    attemptedAtIso: new Date(safeMs).toISOString(),
    attemptedAtEpochMs: safeMs,
  };
}

export function exportHistoryToJson(
  records: DownloadHistoryRecord[],
  exportedAtIso: string = new Date().toISOString(),
): string {
  const envelope: DownloadHistoryExportEnvelope = {
    app: 'CUYAX',
    schemaVersion: HISTORY_EXPORT_SCHEMA_VERSION,
    exportedAtIso,
    records: records.map((item) => {
      const parsedMs = Date.parse(item.attemptedAtIso);
      const epochMs = Number.isNaN(parsedMs) ? Date.now() : parsedMs;
      return {
        id: item.id,
        title: item.title,
        sourceUrl: item.sourceUrl,
        platformName: item.platformName,
        status: item.status.toUpperCase(),
        attemptedAtEpochMs: epochMs,
        attemptedAtIso: Number.isNaN(parsedMs) ? item.attemptedAtIso : new Date(parsedMs).toISOString(),
        sizeLabel: item.sizeLabel,
        noteEn: item.noteEn,
        noteId: item.noteId,
      };
    }),
  };

  return JSON.stringify(envelope, null, 2);
}

export type HistoryImportResult =
  | { ok: true; records: DownloadHistoryRecord[] }
  | { ok: false; error: 'invalid_json' | 'empty_records' };

export function importHistoryFromJson(
  rawJson: string,
  nowIso: string = new Date().toISOString(),
): HistoryImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }

  let candidateList: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as { records?: unknown }).records)
  ) {
    candidateList = (parsed as { records: unknown[] }).records;
  }

  if (!candidateList) {
    return { ok: false, error: 'invalid_json' };
  }

  const normalized: DownloadHistoryRecord[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < candidateList.length; i += 1) {
    const raw = candidateList[i];
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;

    const sourceUrl = typeof rec.sourceUrl === 'string' ? rec.sourceUrl.trim() : '';
    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    if (!sourceUrl || !title) continue;

    const rawId = typeof rec.id === 'string' ? rec.id.trim() : '';
    const id = rawId || `imported-${Date.now()}-${i}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const { attemptedAtIso } = resolveIsoAndEpoch(
      rec.attemptedAtIso,
      rec.attemptedAtEpochMs,
      nowIso,
    );

    normalized.push({
      id,
      title,
      sourceUrl,
      platformName:
        typeof rec.platformName === 'string' && rec.platformName.trim().length > 0
          ? rec.platformName.trim()
          : 'Direct HTTP/HTTPS URL',
      status: normalizeImportedStatus(rec.status),
      attemptedAtIso,
      sizeLabel:
        typeof rec.sizeLabel === 'string' && rec.sizeLabel.trim().length > 0
          ? rec.sizeLabel.trim()
          : '—',
      noteEn:
        typeof rec.noteEn === 'string' && rec.noteEn.trim().length > 0
          ? rec.noteEn.trim()
          : 'Imported from JSON backup',
      noteId:
        typeof rec.noteId === 'string' && rec.noteId.trim().length > 0
          ? rec.noteId.trim()
          : 'Diimpor dari cadangan JSON',
    });
  }

  if (normalized.length === 0) {
    return { ok: false, error: 'empty_records' };
  }

  return { ok: true, records: normalized };
}

export function mergeImportedHistory(
  existing: DownloadHistoryRecord[],
  imported: DownloadHistoryRecord[],
): { merged: DownloadHistoryRecord[]; addedCount: number; updatedCount: number } {
  const byId = new Map<string, DownloadHistoryRecord>();
  for (const item of existing) {
    byId.set(item.id, item);
  }

  let addedCount = 0;
  let updatedCount = 0;
  for (const item of imported) {
    if (byId.has(item.id)) {
      updatedCount += 1;
    } else {
      addedCount += 1;
    }
    byId.set(item.id, item);
  }

  const merged = [...byId.values()].sort((a, b) => {
    const msA = Date.parse(a.attemptedAtIso);
    const msB = Date.parse(b.attemptedAtIso);
    return (Number.isNaN(msB) ? 0 : msB) - (Number.isNaN(msA) ? 0 : msA);
  });

  return { merged, addedCount, updatedCount };
}

