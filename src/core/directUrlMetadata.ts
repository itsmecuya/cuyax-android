import { FilenameTemplate } from './filenameTemplate';

const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mp4': 'm4a',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'application/json': 'json',
  'application/zip': 'zip',
  'text/plain': 'txt',
  'application/octet-stream': 'bin',
};

export const DirectUrlMetadataParser = {
  parseContentRangeTotal(contentRangeHeader?: string | null): number | null {
    if (!contentRangeHeader || !contentRangeHeader.trim()) return null;
    const slashIdx = contentRangeHeader.lastIndexOf('/');
    if (slashIdx === -1) return null;
    const slashPart = contentRangeHeader.slice(slashIdx + 1).trim();
    if (!slashPart || slashPart === '*') return null;
    const num = Number(slashPart);
    return Number.isFinite(num) && num > 0 ? num : null;
  },

  parseContentDispositionFilename(contentDisposition?: string | null): string | null {
    if (!contentDisposition || !contentDisposition.trim()) return null;
    const extMatch = contentDisposition.match(/filename\*\s*=\s*(?:[A-Za-z0-9_-]+'')?([^;]+)/i);
    if (extMatch?.[1]) {
      try {
        const decoded = decodeURIComponent(extMatch[1].trim().replace(/^["']|["']$/g, ''));
        if (decoded.trim()) return decoded.trim();
      } catch {
        // ignore malformed encoding
      }
    }
    const stdMatch = contentDisposition.match(/filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;]+)/i);
    const candidate = (stdMatch?.[1] || stdMatch?.[2] || '').trim().replace(/^["']|["']$/g, '');
    return candidate || null;
  },

  sanitizeFileName(rawName: string): string {
    const leaf = rawName.split('/').pop()?.split('\\').pop() ?? '';
    const cleaned = leaf
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^[._\s]+|[._\s]+$/g, '');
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
      const parsed = new URL(url);
      const leaf = parsed.pathname.split('/').pop()?.trim() ?? '';
      if (leaf) {
        fromPath = decodeURIComponent(leaf);
      }
    } catch {
      // ignore
    }

    const rawName = (fromHeader || fromPath || '').trim();
    const sanitized = this.sanitizeFileName(rawName);
    if (sanitized.includes('.')) return sanitized;

    const cleanMime = mimeType?.split(';')[0].trim().toLowerCase() ?? '';
    const ext = MIME_TO_EXT[cleanMime];
    return ext ? `${sanitized}.${ext}` : sanitized;
  },

  sanitizeUniquePartFileName(id: string, suggestedName: string): string {
    const safeId = FilenameTemplate.sanitizeSegment(id);
    const safeName = this.sanitizeFileName(suggestedName);
    return `${safeId}_${safeName}.part`;
  },
};
