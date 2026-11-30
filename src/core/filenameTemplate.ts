export interface FilenameTokens {
  title: string;
  platform: string;
  quality: string;
  id: string;
  date: string;
  ext: string;
}

export const FilenameTemplate = {
  templates: [
    '{title}_{quality}.{ext}',
    '{platform}_{id}_{quality}.{ext}',
    '{date}_{platform}_{title}.{ext}',
    '{title}.{ext}',
  ],
  folderOptions: [
    'Download/CUYAX',
    'Movies/CUYAX',
    'Music/CUYAX',
    'Documents/CUYAX',
  ],
  sanitizeSegment(value: string): string {
    const cleaned = value
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^[._]+|[._]+$/g, '');
    return cleaned.length > 0 ? cleaned : 'cuyax_media';
  },
  format(template: string, tokens: FilenameTokens): string {
    const safeExt = this.sanitizeSegment(tokens.ext).toLowerCase() || 'mp4';
    const rendered = template
      .replace(/\{title\}/g, this.sanitizeSegment(tokens.title))
      .replace(/\{platform\}/g, this.sanitizeSegment(tokens.platform))
      .replace(/\{quality\}/g, this.sanitizeSegment(tokens.quality))
      .replace(/\{id\}/g, this.sanitizeSegment(tokens.id))
      .replace(/\{date\}/g, this.sanitizeSegment(tokens.date))
      .replace(/\{ext\}/g, safeExt);

    return rendered.endsWith(`.${safeExt}`) ? rendered : `${rendered}.${safeExt}`;
  },
};
