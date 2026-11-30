import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePlaybackProgress,
  createOfflineWavBytes,
  detectPlayableMediaKind,
  extractFileExtension,
  filterGalleryMediaItems,
  formatFileSize,
  formatMediaTime,
} from './mediaPlayer';
import type { GalleryMediaItem } from '../types/cuyax';

test('extractFileExtension strips query/hash and handles edge cases', () => {
  assert.equal(extractFileExtension('https://cdn.example.com/clip.MP4?token=123#t=1'), 'mp4');
  assert.equal(extractFileExtension('voice_note.m4a'), 'm4a');
  assert.equal(extractFileExtension('README'), '');
  assert.equal(extractFileExtension('.hiddenfile'), '');
});

test('detectPlayableMediaKind recognizes common video and audio formats and MIME types', () => {
  assert.equal(detectPlayableMediaKind('clip.mp4'), 'video');
  assert.equal(detectPlayableMediaKind('clip.webm'), 'video');
  assert.equal(detectPlayableMediaKind('clip.mov'), 'video');
  assert.equal(detectPlayableMediaKind('clip.mkv'), 'video');
  assert.equal(detectPlayableMediaKind('track.mp3'), 'audio');
  assert.equal(detectPlayableMediaKind('track.m4a'), 'audio');
  assert.equal(detectPlayableMediaKind('track.wav'), 'audio');
  assert.equal(detectPlayableMediaKind('track.flac'), 'audio');
  assert.equal(detectPlayableMediaKind('blob:123', 'video/mp4'), 'video');
  assert.equal(detectPlayableMediaKind('blob:456', 'audio/mpeg'), 'audio');
  assert.equal(detectPlayableMediaKind('report.pdf', 'application/pdf'), 'unsupported');
});

test('formatMediaTime formats seconds safely for minute and hour durations', () => {
  assert.equal(formatMediaTime(0), '0:00');
  assert.equal(formatMediaTime(2.8), '0:02');
  assert.equal(formatMediaTime(75), '1:15');
  assert.equal(formatMediaTime(3665), '1:01:05');
  assert.equal(formatMediaTime(Number.NaN), '0:00');
  assert.equal(formatMediaTime(-5), '0:00');
});

test('computePlaybackProgress clamps smoothly between 0 and 1', () => {
  assert.equal(computePlaybackProgress(0, 10), 0);
  assert.equal(computePlaybackProgress(5, 10), 0.5);
  assert.equal(computePlaybackProgress(14, 10), 1);
  assert.equal(computePlaybackProgress(3, 0), 0);
  assert.equal(computePlaybackProgress(Number.NaN, 10), 0);
});

test('formatFileSize outputs readable units', () => {
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');
});

test('filterGalleryMediaItems filters by category and query and respects sortOrder', () => {
  const items: GalleryMediaItem[] = [
    {
      id: '1',
      title: 'z_sample.mp4',
      category: 'video',
      mediaKind: 'video',
      sourceLabel: 'Local file',
      mimeType: 'video/mp4',
      srcUrl: 'blob:1',
      sizeBytes: 1000,
      sizeLabel: '1.0 KB',
      addedAtMs: 100,
    },
    {
      id: '2',
      title: 'a_clip.mp4',
      category: 'video',
      mediaKind: 'video',
      sourceLabel: 'TikTok download',
      mimeType: 'video/mp4',
      srcUrl: 'blob:2',
      sizeBytes: 5000,
      sizeLabel: '4.9 KB',
      addedAtMs: 200,
    },
    {
      id: '3',
      title: 'tone.wav',
      category: 'audio',
      mediaKind: 'audio',
      sourceLabel: 'Offline tone',
      mimeType: 'audio/wav',
      srcUrl: 'blob:3',
      sizeBytes: 88244,
      sizeLabel: '86.2 KB',
      addedAtMs: 300,
    },
  ];

  const newestVideos = filterGalleryMediaItems(items, 'video', '', 'newest');
  assert.deepEqual(
    newestVideos.map((i) => i.id),
    ['2', '1']
  );

  const byName = filterGalleryMediaItems(items, 'video', '', 'name');
  assert.deepEqual(
    byName.map((i) => i.id),
    ['2', '1']
  );

  const byQuery = filterGalleryMediaItems(items, 'video', 'tiktok', 'newest');
  assert.deepEqual(
    byQuery.map((i) => i.id),
    ['2']
  );
});

test('createOfflineWavBytes builds a valid RIFF WAVE PCM header and payload', () => {
  const wav = createOfflineWavBytes(2.0, 440, 22050);
  const ascii = (start: number, len: number) =>
    String.fromCharCode(...wav.slice(start, start + len));
  assert.equal(ascii(0, 4), 'RIFF');
  assert.equal(ascii(8, 4), 'WAVE');
  assert.equal(ascii(12, 4), 'fmt ');
  assert.equal(ascii(36, 4), 'data');
  assert.equal(wav.byteLength, 44 + 22050 * 2 * 2);
});
