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
    "{title}_{quality}.{ext}",
    "{platform}_{id}_{quality}.{ext}",
    "{date}_{platform}_{title}.{ext}",
    "{title}.{ext}"
  ],
  folderOptions: [
    "Download/CUYAX",
    "Movies/CUYAX",
    "Music/CUYAX",
    "Documents/CUYAX"
  ],
  sanitizeSegment(value: string): string {
    const cleaned = value
      .trim()
      // eslint-disable-next-line no-control-regex
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "")
      .replace(/\s+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^[._]+|[._]+$/g, "");
    return cleaned || "cuyax_media";
  },
  format(template: string, tokens: FilenameTokens): string {
    const safeExt = this.sanitizeSegment(tokens.ext).toLowerCase() || "mp4";
    const rendered = template
      .replaceAll("{title}", this.sanitizeSegment(tokens.title))
      .replaceAll("{platform}", this.sanitizeSegment(tokens.platform))
      .replaceAll("{quality}", this.sanitizeSegment(tokens.quality))
      .replaceAll("{id}", this.sanitizeSegment(tokens.id))
      .replaceAll("{date}", this.sanitizeSegment(tokens.date))
      .replaceAll("{ext}", safeExt);

    return rendered.endsWith(`.${safeExt}`) ? rendered : `${rendered}.${safeExt}`;
  }
};
