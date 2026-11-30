import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectUrl } from './urlDetector';
import { TARGET_PLATFORMS } from './platforms';
import { formatFilenameTemplate, sanitizeFilenameSegment } from './filenameTemplate';

test('inspectUrl rejects empty, malformed, and non-http schemes', () => {
  const empty = inspectUrl('   ');
  assert.equal(empty.isValid, false);
  assert.equal(empty.errorKey, 'empty');

  const malformed = inspectUrl('not a url');
  assert.equal(malformed.isValid, false);
  assert.equal(malformed.errorKey, 'invalid_format');

  const ftp = inspectUrl('ftp://example.com/archive.zip');
  assert.equal(ftp.isValid, false);
  assert.equal(ftp.errorKey, 'unsupported_scheme');
});

test('inspectUrl detects all 16 target platforms accurately and honestly reports Phase 0 status', () => {
  const sampleUrls: Array<[string, string]> = [
    ['https://www.tiktok.com/@creator/video/712345', 'tiktok'],
    ['https://www.instagram.com/reel/abc123/', 'instagram'],
    ['https://youtu.be/dQw4w9WgXcQ', 'youtube'],
    ['https://fb.watch/xyz/', 'facebook'],
    ['https://x.com/user/status/12345', 'x'],
    ['https://open.spotify.com/track/123', 'spotify'],
    ['https://music.apple.com/us/album/demo/123', 'apple_music'],
    ['https://pin.it/abc123', 'pinterest'],
    ['https://www.threads.net/@user/post/123', 'threads'],
    ['https://www.reddit.com/r/android/comments/123', 'reddit'],
    ['https://www.bilibili.com/video/BV123', 'bilibili'],
    ['https://www.pixiv.net/en/artworks/12345', 'pixiv'],
    ['https://www.douyin.com/video/12345', 'douyin'],
    ['https://www.xiaohongshu.com/explore/123', 'rednote'],
    ['https://artist.bandcamp.com/track/song', 'bandcamp'],
    ['https://terabox.com/s/12345', 'terabox'],
  ];

  assert.equal(TARGET_PLATFORMS.length, 16);

  for (const [url, expectedId] of sampleUrls) {
    const res = inspectUrl(url);
    assert.equal(res.isValid, true, `Expected valid URL for ${url}`);
    assert.equal(res.platformId, expectedId, `Expected ${expectedId} for ${url}`);
    assert.equal(res.isDirectMedia, false);
    assert.equal(res.scraperImplemented, false);
  }
});

test('inspectUrl classifies unknown HTTP/HTTPS hosts as direct media candidates', () => {
  const res = inspectUrl('https://cdn.example.org/samples/clip.mp4');
  assert.equal(res.isValid, true);
  assert.equal(res.platformId, 'direct');
  assert.equal(res.isDirectMedia, true);
  assert.equal(res.plannedPhase, 'Phase 2');
});

test('filename template sanitizer strips illegal path characters cleanly', () => {
  assert.equal(sanitizeFilenameSegment('My: Illegal/Title?'), 'My_IllegalTitle');

  const formatted = formatFilenameTemplate('{platform}_{title}_{quality}.{ext}', {
    title: 'Sample Video 01',
    platform: 'tiktok',
    quality: '1080p',
    id: '9988',
    date: '2026-11-30',
    ext: 'mp4',
  });
  assert.equal(formatted, 'tiktok_Sample_Video_01_1080p.mp4');
});
