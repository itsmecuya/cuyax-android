import type {
  GalleryCategory,
  GalleryMediaItem,
  GallerySortOrder,
  PlayableMediaKind
} from "./models";

const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v", "mkv", "3gp", "ogv"]);
const AUDIO_EXTENSIONS = new Set(["mp3", "m4a", "aac", "wav", "ogg", "opus", "flac", "weba"]);
const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif", "svg"]);
const DOCUMENT_EXTENSIONS = new Set(["pdf", "json", "txt", "csv", "md"]);

export const MediaFormatSupport = {
  detectKind(nameOrUri: string, mimeType?: string | null): PlayableMediaKind {
    const normalizedMime = (mimeType ?? "").trim().toLowerCase();
    if (normalizedMime.startsWith("video/")) return "VIDEO";
    if (normalizedMime.startsWith("audio/")) return "AUDIO";
    if (normalizedMime.startsWith("image/")) return "IMAGE";
    if (
      normalizedMime === "application/pdf" ||
      normalizedMime === "application/json" ||
      normalizedMime.startsWith("text/")
    ) {
      return "DOCUMENT";
    }

    const clean = nameOrUri.split("?")[0].split("#")[0].trim().toLowerCase();
    const fileName = clean.slice(clean.lastIndexOf("/") + 1);
    const dotIdx = fileName.lastIndexOf(".");
    const ext = dotIdx >= 0 ? fileName.slice(dotIdx + 1) : "";

    if (VIDEO_EXTENSIONS.has(ext)) return "VIDEO";
    if (AUDIO_EXTENSIONS.has(ext)) return "AUDIO";
    if (IMAGE_EXTENSIONS.has(ext)) return "IMAGE";
    if (DOCUMENT_EXTENSIONS.has(ext)) return "DOCUMENT";
    return "UNSUPPORTED";
  },

  categoryForKind(kind: PlayableMediaKind): GalleryCategory | null {
    switch (kind) {
      case "VIDEO":
        return "VIDEO";
      case "AUDIO":
        return "AUDIO";
      case "IMAGE":
        return "IMAGES";
      case "DOCUMENT":
        return "DOCUMENTS";
      default:
        return null;
    }
  },

  formatDuration(millis: number): string {
    if (!Number.isFinite(millis) || millis <= 0) return "0:00";
    const totalSeconds = Math.floor(millis / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    if (hours > 0) {
      return `${hours}:${pad(minutes)}:${pad(seconds)}`;
    }
    return `${minutes}:${pad(seconds)}`;
  },

  formatFileSize(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const kb = 1024;
    const mb = kb * 1024;
    const gb = mb * 1024;
    if (bytes < kb) return `${bytes} B`;
    if (bytes < mb) return `${(bytes / kb).toFixed(1)} KB`;
    if (bytes < gb) return `${(bytes / mb).toFixed(1)} MB`;
    return `${(bytes / gb).toFixed(2)} GB`;
  },

  filterAndSort(
    items: GalleryMediaItem[],
    category: GalleryCategory,
    searchQuery: string,
    sortOrder: GallerySortOrder
  ): GalleryMediaItem[] {
    const trimmed = searchQuery.trim().toLowerCase();
    const filtered = items.filter(
      (item) =>
        item.category === category &&
        (trimmed.length === 0 ||
          item.title.toLowerCase().includes(trimmed) ||
          item.sourceLabel.toLowerCase().includes(trimmed))
    );

    return [...filtered].sort((a, b) => {
      switch (sortOrder) {
        case "NAME":
          return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
        case "SIZE":
          return b.sizeBytes - a.sizeBytes;
        case "NEWEST":
        default:
          return b.addedAtMs - a.addedAtMs;
      }
    });
  },

  createOfflineWavBytes(
    durationSeconds = 2.0,
    frequencyHz = 440.0,
    sampleRate = 22050
  ): Uint8Array {
    const safeDuration =
      Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 1.0;
    const sampleCount = Math.max(1, Math.floor(safeDuration * sampleRate));
    const dataByteLength = sampleCount * 2;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    const writeAscii = (offset: number, text: string) => {
      for (let i = 0; i < text.length; i++) {
        view.setUint8(offset + i, text.charCodeAt(i));
      }
    };

    writeAscii(0, "RIFF");
    view.setUint32(4, 36 + dataByteLength, true);
    writeAscii(8, "WAVE");
    writeAscii(12, "fmt ");
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // Linear PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // Byte rate
    view.setUint16(32, 2, true); // Block align
    view.setUint16(34, 16, true); // Bits per sample
    writeAscii(36, "data");
    view.setUint32(40, dataByteLength, true);

    const fadeSamples = Math.min(Math.floor(sampleRate * 0.08), Math.floor(sampleCount / 4));
    for (let i = 0; i < sampleCount; i++) {
      const t = i / sampleRate;
      let envelope = 1.0;
      if (fadeSamples > 0 && i < fadeSamples) {
        envelope = i / fadeSamples;
      } else if (fadeSamples > 0 && i > sampleCount - fadeSamples) {
        envelope = (sampleCount - i) / fadeSamples;
      }
      const harmonic =
        Math.sin(2 * Math.PI * frequencyHz * t) * 0.72 +
        Math.sin(2 * Math.PI * frequencyHz * 1.5 * t) * 0.28;
      const pcm = Math.max(-1, Math.min(1, harmonic * 0.28 * envelope));
      const sample = Math.max(-32768, Math.min(32767, Math.round(pcm * 32767)));
      view.setInt16(44 + i * 2, sample, true);
    }

    return new Uint8Array(buffer);
  }
};
