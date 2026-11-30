export interface FilenameTokens {
  title: string;
  platform: string;
  quality: string;
  id: string;
  date: string;
  ext: string;
}

export const FILENAME_TEMPLATES = [
  '{title}_{quality}.{ext}',
  '{platform}_{id}_{quality}.{ext}',
  '{date}_{platform}_{title}.{ext}',
  '{title}.{ext}',
] as const;

export function sanitizeFilenameSegment(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '');
  return cleaned || 'cuyax_media';
}

export function formatFilenameTemplate(template: string, tokens: FilenameTokens): string {
  const safeExt = sanitizeFilenameSegment(tokens.ext).toLowerCase() || 'mp4';
  const rendered = template
    .replace(/\{title\}/g, sanitizeFilenameSegment(tokens.title))
    .replace(/\{platform\}/g, sanitizeFilenameSegment(tokens.platform))
    .replace(/\{quality\}/g, sanitizeFilenameSegment(tokens.quality))
    .replace(/\{id\}/g, sanitizeFilenameSegment(tokens.id))
    .replace(/\{date\}/g, sanitizeFilenameSegment(tokens.date))
    .replace(/\{ext\}/g, safeExt);

  return rendered.endsWith(`.${safeExt}`) ? rendered : `${rendered}.${safeExt}`;
}
