import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearCompletedAttempts,
  countHistoryByFilter,
  DEFAULT_SEED_HISTORY,
  exportHistoryToJson,
  filterDownloadHistory,
  formatAttemptTimestamp,
  importHistoryFromJson,
  inferMediaTypeFromUrl,
  mergeImportedHistory,
  recordUrlAttempt,
  removeDownloadAttempt,
  removeSelectedAttempts,
  restoreDownloadAttempt,
  retryDownloadAttempt,
  retrySelectedAttempts,
  searchDownloadHistory,
  toggleSelectAllIds,
  toggleSelectionId,
} from './downloadHistory';
import { inspectUrl } from './urlDetector';

test('retryDownloadAttempt transitions item to retrying with updated timestamp', () => {
  const targetId = DEFAULT_SEED_HISTORY[0].id;
  const nextIso = '2026-11-30T18:30:00.000Z';
  const updated = retryDownloadAttempt(DEFAULT_SEED_HISTORY, targetId, nextIso);
  const retried = updated.find((item) => item.id === targetId);

  assert.ok(retried);
  assert.equal(retried.status, 'retrying');
  assert.equal(retried.attemptedAtIso, nextIso);
});

test('removeDownloadAttempt deletes only the targeted record and restoreDownloadAttempt brings it back in order', () => {
  const removedItem = DEFAULT_SEED_HISTORY[1];
  const updated = removeDownloadAttempt(DEFAULT_SEED_HISTORY, removedItem.id);

  assert.equal(updated.length, DEFAULT_SEED_HISTORY.length - 1);
  assert.equal(updated.some((item) => item.id === removedItem.id), false);

  const restored = restoreDownloadAttempt(updated, removedItem);
  assert.equal(restored.length, DEFAULT_SEED_HISTORY.length);
  assert.deepEqual(
    restored.map((item) => item.id),
    DEFAULT_SEED_HISTORY.map((item) => item.id),
  );
});

test('clearCompletedAttempts removes only completed entries', () => {
  const updated = clearCompletedAttempts(DEFAULT_SEED_HISTORY);
  assert.equal(updated.some((item) => item.status === 'completed'), false);
  assert.equal(updated.length, 2);
});

test('toggleSelectionId, toggleSelectAllIds, and batch retry/remove operate accurately', () => {
  const firstOnly = toggleSelectionId(new Set(), DEFAULT_SEED_HISTORY[0].id);
  assert.equal(firstOnly.has(DEFAULT_SEED_HISTORY[0].id), true);
  const twoAdded = toggleSelectionId(firstOnly, DEFAULT_SEED_HISTORY[1].id);
  assert.equal(twoAdded.size, 2);
  const afterUncheck = toggleSelectionId(twoAdded, DEFAULT_SEED_HISTORY[0].id);
  assert.deepEqual([...afterUncheck], [DEFAULT_SEED_HISTORY[1].id]);

  const selectedAll = toggleSelectAllIds(DEFAULT_SEED_HISTORY, new Set());
  assert.equal(selectedAll.size, DEFAULT_SEED_HISTORY.length);

  const deselected = toggleSelectAllIds(DEFAULT_SEED_HISTORY, selectedAll);
  assert.equal(deselected.size, 0);

  const twoIds = new Set([DEFAULT_SEED_HISTORY[0].id, DEFAULT_SEED_HISTORY[1].id]);
  const retriedBatch = retrySelectedAttempts(DEFAULT_SEED_HISTORY, twoIds, '2026-11-30T19:15:00.000Z');
  assert.equal(retriedBatch[0].status, 'retrying');
  assert.equal(retriedBatch[1].status, 'retrying');
  assert.equal(retriedBatch[2].status, 'completed');

  const removedBatch = removeSelectedAttempts(DEFAULT_SEED_HISTORY, twoIds);
  assert.equal(removedBatch.length, 1);
  assert.equal(removedBatch[0].id, DEFAULT_SEED_HISTORY[2].id);
});

test('filterDownloadHistory and countHistoryByFilter categorize All, Completed, Failed, and In Progress states', () => {
  const mixed = [
    ...DEFAULT_SEED_HISTORY,
    {
      ...DEFAULT_SEED_HISTORY[0],
      id: 'queued-1',
      status: 'queued' as const,
    },
    {
      ...DEFAULT_SEED_HISTORY[0],
      id: 'retrying-1',
      status: 'retrying' as const,
    },
    {
      ...DEFAULT_SEED_HISTORY[0],
      id: 'active-1',
      status: 'active' as const,
    },
  ];

  assert.equal(filterDownloadHistory(mixed, 'all').length, 6);
  assert.equal(filterDownloadHistory(mixed, 'completed').length, 1);
  assert.equal(filterDownloadHistory(mixed, 'failed').length, 2);
  assert.equal(
    filterDownloadHistory(mixed, 'in_progress').map((i) => i.status).join(','),
    'queued,retrying,active',
  );

  assert.deepEqual(countHistoryByFilter(mixed), {
    all: 6,
    completed: 1,
    failed: 2,
    in_progress: 3,
  });
});

test('searchDownloadHistory filters by filename or source URL case-insensitively and composes with status filter', () => {
  const byFilename = searchDownloadHistory(DEFAULT_SEED_HISTORY, '  SAMPLE-CLIP.MP4 ');
  assert.equal(byFilename.length, 1);
  assert.equal(byFilename[0].id, 'attempt-direct-sample');

  const byUrl = searchDownloadHistory(DEFAULT_SEED_HISTORY, 'tiktok.com/@creator');
  assert.equal(byUrl.length, 1);
  assert.equal(byUrl[0].id, 'attempt-tiktok-741290');

  const bySharedDomain = filterDownloadHistory(DEFAULT_SEED_HISTORY, 'completed', 'example.org');
  assert.equal(bySharedDomain.length, 1);
  assert.equal(bySharedDomain[0].id, 'attempt-manifest-export');
});

test('recordUrlAttempt prepends an honest failed attempt for valid inspected URLs', () => {
  const validInspection = inspectUrl('https://youtu.be/dQw4w9WgXcQ');
  const updated = recordUrlAttempt(DEFAULT_SEED_HISTORY, validInspection, '2026-11-30T19:00:00.000Z');

  assert.equal(updated.length, DEFAULT_SEED_HISTORY.length + 1);
  assert.equal(updated[0].platformName, 'YouTube');
  assert.equal(updated[0].status, 'failed');
  assert.match(updated[0].noteEn, /Phase 4/);
});

test('formatAttemptTimestamp formats valid ISO dates cleanly', () => {
  const formatted = formatAttemptTimestamp('2026-11-30T17:40:00.000Z', 'en');
  assert.ok(formatted.length > 0);
  assert.equal(formatAttemptTimestamp('invalid-date', 'en'), 'invalid-date');
});

test('inferMediaTypeFromUrl infers video, image, audio, document, and link types from URL metadata', () => {
  assert.equal(inferMediaTypeFromUrl('https://cdn.example.org/samples/sample-clip.mp4?token=123'), 'video');
  assert.equal(inferMediaTypeFromUrl('https://www.tiktok.com/@creator/video/741290', 'TikTok'), 'video');
  assert.equal(inferMediaTypeFromUrl('https://cdn.example.org/gallery/banner.webp#hero'), 'image');
  assert.equal(inferMediaTypeFromUrl('https://www.pixiv.net/en/artworks/99812', 'Pixiv'), 'image');
  assert.equal(inferMediaTypeFromUrl('https://cdn.example.org/audio/demo.flac'), 'audio');
  assert.equal(inferMediaTypeFromUrl('https://artist.bandcamp.com/track/sunrise', 'Bandcamp'), 'audio');
  assert.equal(inferMediaTypeFromUrl('https://example.org/cuyax/manifest.json'), 'document');
  assert.equal(inferMediaTypeFromUrl('https://example.org/docs/guide.pdf'), 'document');
  assert.equal(inferMediaTypeFromUrl('https://example.org/share/item-42', 'Direct HTTP/HTTPS URL'), 'link');
});

test('exportHistoryToJson serializes Room-compatible envelope and uppercase statuses', () => {
  const json = exportHistoryToJson(DEFAULT_SEED_HISTORY, '2026-11-30T19:00:00.000Z');
  const parsed = JSON.parse(json);

  assert.equal(parsed.app, 'CUYAX');
  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.exportedAtIso, '2026-11-30T19:00:00.000Z');
  assert.equal(parsed.records.length, DEFAULT_SEED_HISTORY.length);
  assert.equal(parsed.records[0].status, 'FAILED');
  assert.equal(typeof parsed.records[0].attemptedAtEpochMs, 'number');
  assert.equal(parsed.records[2].status, 'COMPLETED');
});

test('importHistoryFromJson accepts Room-format JSON envelopes, raw arrays, and rejects malformed files', () => {
  const roomJson = JSON.stringify({
    app: 'CUYAX',
    schemaVersion: 1,
    records: [
      {
        id: 'room-item-1',
        title: 'room_video.mp4',
        sourceUrl: 'https://cdn.example.org/room_video.mp4',
        platformName: 'Direct HTTP/HTTPS URL',
        status: 'COMPLETED',
        attemptedAtEpochMs: 1796060400000,
        sizeLabel: '12.4 MB',
        noteEn: 'Saved via Room',
        noteId: 'Tersimpan via Room',
      },
    ],
  });

  const imported = importHistoryFromJson(roomJson);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.records.length, 1);
    assert.equal(imported.records[0].status, 'completed');
    assert.equal(imported.records[0].attemptedAtIso, new Date(1796060400000).toISOString());
  }

  const invalid = importHistoryFromJson('{bad json');
  assert.deepEqual(invalid, { ok: false, error: 'invalid_json' });

  const empty = importHistoryFromJson(JSON.stringify({ app: 'CUYAX', records: [] }));
  assert.deepEqual(empty, { ok: false, error: 'empty_records' });
});

test('mergeImportedHistory upserts matching IDs, adds new entries, and sorts newest-first', () => {
  const existing = [DEFAULT_SEED_HISTORY[0]];
  const imported = [
    {
      ...DEFAULT_SEED_HISTORY[0],
      status: 'completed' as const,
      attemptedAtIso: '2026-11-30T20:00:00.000Z',
    },
    {
      ...DEFAULT_SEED_HISTORY[2],
      id: 'new-room-import',
      attemptedAtIso: '2026-11-30T21:00:00.000Z',
    },
  ];

  const result = mergeImportedHistory(existing, imported);
  assert.equal(result.addedCount, 1);
  assert.equal(result.updatedCount, 1);
  assert.equal(result.merged.length, 2);
  assert.equal(result.merged[0].id, 'new-room-import');
  assert.equal(result.merged[1].status, 'completed');
});

