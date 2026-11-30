import { FilenameTemplate } from "./filenameTemplate";
import type { DownloadHistoryEntry, HistoryAttemptStatus } from "./models";

export interface BatteryPowerStatus {
  batteryLevelPercent: number;
  isCharging: boolean;
  isSystemBatterySaver: boolean;
}

export const DownloadPowerPolicy = {
  shouldRestrictBackgroundDownloads(
    batterySaverEnabled: boolean,
    powerStatus: BatteryPowerStatus
  ): boolean {
    return (
      batterySaverEnabled &&
      powerStatus.isSystemBatterySaver &&
      !powerStatus.isCharging
    );
  },

  shouldRestrictDownload(
    batterySaverEnabled: boolean,
    powerStatus: BatteryPowerStatus,
    isHighPriority: boolean
  ): boolean {
    if (isHighPriority) return false;
    return this.shouldRestrictBackgroundDownloads(batterySaverEnabled, powerStatus);
  }
};

export const DownloadQueueOrdering = {
  isQueueStatus(status: HistoryAttemptStatus): boolean {
    return status === "QUEUED" || status === "RETRYING";
  },

  sortQueue(items: DownloadHistoryEntry[]): DownloadHistoryEntry[] {
    return [...items].sort((a, b) => {
      if (a.isHighPriority !== b.isHighPriority) {
        return a.isHighPriority ? -1 : 1;
      }
      if (a.queueOrder !== b.queueOrder) {
        return a.queueOrder - b.queueOrder;
      }
      if (a.attemptedAtEpochMs !== b.attemptedAtEpochMs) {
        return b.attemptedAtEpochMs - a.attemptedAtEpochMs;
      }
      return a.id.localeCompare(b.id);
    });
  },

  canMoveUp(orderedQueue: DownloadHistoryEntry[], id: string): boolean {
    const index = orderedQueue.findIndex((item) => item.id === id);
    return (
      index > 0 &&
      orderedQueue[index].isHighPriority === orderedQueue[index - 1].isHighPriority
    );
  },

  canMoveDown(orderedQueue: DownloadHistoryEntry[], id: string): boolean {
    const index = orderedQueue.findIndex((item) => item.id === id);
    return (
      index >= 0 &&
      index < orderedQueue.length - 1 &&
      orderedQueue[index].isHighPriority === orderedQueue[index + 1].isHighPriority
    );
  },

  moveItem(
    orderedQueue: DownloadHistoryEntry[],
    id: string,
    direction: -1 | 1
  ): DownloadHistoryEntry[] {
    const index = orderedQueue.findIndex((item) => item.id === id);
    if (index === -1) return [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedQueue.length) return [];
    if (orderedQueue[index].isHighPriority !== orderedQueue[targetIndex].isHighPriority) {
      return [];
    }

    const reordered = [...orderedQueue];
    const current = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = current;

    return reordered.map((entity, pos) => ({
      ...entity,
      queueOrder: pos + 1
    }));
  }
};

export interface DirectUrlProbeResult {
  requestedUrl: string;
  resolvedUrl: string;
  suggestedFileName: string;
  mimeType: string | null;
  contentLengthBytes: number;
  supportsRange: boolean;
  eTag: string | null;
  lastModified: string | null;
  httpStatusCode: number;
}

const MIME_EXT_FALLBACK: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/json": "json",
  "application/zip": "zip",
  "text/plain": "txt",
  "application/octet-stream": "bin"
};

export const DirectUrlMetadataParser = {
  parseContentRangeTotal(contentRangeHeader?: string | null): number | null {
    if (!contentRangeHeader) return null;
    const slashIdx = contentRangeHeader.indexOf("/");
    if (slashIdx === -1) return null;
    const totalPart = contentRangeHeader.slice(slashIdx + 1).trim();
    if (!totalPart || totalPart === "*") return null;
    const parsed = Number.parseInt(totalPart, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  },

  parseContentDispositionFilename(contentDisposition?: string | null): string | null {
    if (!contentDisposition) return null;
    const extMatch = contentDisposition.match(
      /filename\*\s*=\s*(?:[A-Za-z0-9_-]+'')?([^;]+)/i
    );
    if (extMatch?.[1]) {
      try {
        const decoded = decodeURIComponent(extMatch[1].trim().replace(/^["']|["']$/g, ""));
        if (decoded) return decoded;
      } catch {
        // ignore decode error
      }
    }

    const stdMatch = contentDisposition.match(
      /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;]+)/i
    );
    const candidate = (stdMatch?.[1] || stdMatch?.[2] || "")
      .trim()
      .replace(/^["']|["']$/g, "");
    return candidate || null;
  },

  sanitizeFileName(rawName: string): string {
    const leaf = rawName.split("/").pop()?.split("\\").pop() ?? "";
    const cleaned = leaf
      .trim()
      // eslint-disable-next-line no-control-regex
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^[._ ]+|[._ ]+$/g, "");
    return cleaned || `cuyax_download_${Date.now()}`;
  },

  resolveFilename(
    url: string,
    contentDisposition?: string | null,
    mimeType?: string | null
  ): string {
    const fromHeader = this.parseContentDispositionFilename(contentDisposition);
    let fromPath: string | null = null;
    try {
      const u = new URL(url);
      const leaf = u.pathname.split("/").filter(Boolean).pop();
      if (leaf) {
        fromPath = decodeURIComponent(leaf);
      }
    } catch {
      fromPath = null;
    }

    const rawName = (fromHeader || fromPath || "").trim();
    const sanitized = this.sanitizeFileName(rawName);
    if (sanitized.includes(".")) {
      return sanitized;
    }

    const cleanMime = mimeType?.split(";")[0]?.trim().toLowerCase() ?? "";
    const extFromMime = MIME_EXT_FALLBACK[cleanMime];
    return extFromMime ? `${sanitized}.${extFromMime}` : sanitized;
  },

  sanitizeUniquePartFileName(id: string, suggestedName: string): string {
    const safeId = FilenameTemplate.sanitizeSegment(id);
    const safeName = this.sanitizeFileName(suggestedName);
    return `${safeId}_${safeName}.part`;
  }
};
