import type {
  GalleryCategory,
  GalleryMediaItem,
  GallerySortOrder,
  PlayableMediaKind,
} from '../types/cuyax';

const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'm4v', 'mkv', '3gp', 'ogv']);
const AUDIO_EXTENSIONS = new Set(['mp3', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'flac', 'weba']);

export const PLAYABLE_FILE_ACCEPT =
  'video/*,audio/*,.mp4,.webm,.mov,.m4v,.mkv,.3gp,.ogv,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac,.weba';

export function extractFileExtension(filenameOrUrl: string): string {
  const clean = filenameOrUrl.split('#')[0].split('?')[0].trim().toLowerCase();
  const lastSlash = clean.lastIndexOf('/');
  const basename = lastSlash >= 0 ? clean.slice(lastSlash + 1) : clean;
  const dotIndex = basename.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === basename.length - 1) {
    return '';
  }
  return basename.slice(dotIndex + 1);
}

export function detectPlayableMediaKind(
  filenameOrUrl: string,
  mimeType?: string
): PlayableMediaKind {
  const normalizedMime = mimeType?.trim().toLowerCase() ?? '';
  if (normalizedMime.startsWith('video/')) {
    return 'video';
  }
  if (normalizedMime.startsWith('audio/')) {
    return 'audio';
  }

  const ext = extractFileExtension(filenameOrUrl);
  if (VIDEO_EXTENSIONS.has(ext)) {
    return 'video';
  }
  if (AUDIO_EXTENSIONS.has(ext)) {
    return 'audio';
  }
  return 'unsupported';
}

export function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const paddedSecs = String(secs).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${paddedSecs}`;
  }
  return `${minutes}:${paddedSecs}`;
}

export function computePlaybackProgress(currentTime: number, duration: number): number {
  if (
    !Number.isFinite(currentTime) ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    currentTime <= 0
  ) {
    return 0;
  }
  if (currentTime >= duration) {
    return 1;
  }
  return currentTime / duration;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function filterGalleryMediaItems(
  items: GalleryMediaItem[],
  category: GalleryCategory,
  searchQuery: string,
  sortOrder: GallerySortOrder
): GalleryMediaItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (item.category !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.sourceLabel.toLowerCase().includes(normalizedQuery)
    );
  });

  return [...filtered].sort((a, b) => {
    switch (sortOrder) {
      case 'name':
        return a.title.localeCompare(b.title);
      case 'size':
        return b.sizeBytes - a.sizeBytes;
      case 'newest':
      default:
        return b.addedAtMs - a.addedAtMs;
    }
  });
}

export function createOfflineWavBytes(
  durationSeconds = 2.0,
  frequencyHz = 440,
  sampleRate = 22050
): Uint8Array<ArrayBuffer> {
  const safeDuration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 1.0;
  const sampleCount = Math.max(1, Math.floor(safeDuration * sampleRate));
  const dataByteLength = sampleCount * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const fadeSamples = Math.min(Math.floor(sampleRate * 0.08), Math.floor(sampleCount / 4));
  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleRate;
    let envelope = 1;
    if (fadeSamples > 0 && i < fadeSamples) {
      envelope = i / fadeSamples;
    } else if (fadeSamples > 0 && i > sampleCount - fadeSamples) {
      envelope = (sampleCount - i) / fadeSamples;
    }
    const harmonic =
      Math.sin(2 * Math.PI * frequencyHz * t) * 0.72 +
      Math.sin(2 * Math.PI * frequencyHz * 1.5 * t) * 0.28;
    const pcm = Math.max(-1, Math.min(1, harmonic * 0.28 * envelope));
    view.setInt16(44 + i * 2, Math.round(pcm * 32767), true);
  }

  return new Uint8Array(buffer);
}
