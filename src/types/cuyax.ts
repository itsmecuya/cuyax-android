export type CuyaxRoute = 'home' | 'downloads' | 'tools' | 'gallery' | 'settings';

export type ThemeMode = 'system' | 'light' | 'dark';

export type AppLanguage = 'en' | 'id';

export type DownloadTab = 'queue' | 'active' | 'completed' | 'failed';

export type DownloadAttemptStatus = 'queued' | 'retrying' | 'active' | 'completed' | 'failed';

export type HistoryStatusFilter = 'all' | 'completed' | 'failed' | 'in_progress';

export type HistoryMediaType = 'video' | 'image' | 'audio' | 'document' | 'link';

export interface DownloadHistoryRecord {
  id: string;
  title: string;
  sourceUrl: string;
  platformName: string;
  status: DownloadAttemptStatus;
  attemptedAtIso: string;
  sizeLabel: string;
  noteEn: string;
  noteId: string;
}

export type ToolCategory = 'all' | 'video_audio' | 'image_document' | 'discovery_links';

export type GalleryCategory = 'video' | 'images' | 'audio' | 'documents';

export type GallerySortOrder = 'newest' | 'name' | 'size';

export type PlayableMediaKind = 'video' | 'audio' | 'unsupported';

export interface GalleryMediaItem {
  id: string;
  title: string;
  category: GalleryCategory;
  mediaKind: PlayableMediaKind;
  sourceLabel: string;
  mimeType: string;
  srcUrl: string;
  sizeBytes: number;
  sizeLabel: string;
  addedAtMs: number;
  isSample?: boolean;
}

export type PlatformSupportStatus = 'planned' | 'research_required' | 'scraper_ready';

export interface PlatformRoadmapItem {
  id: string;
  name: string;
  hosts: string[];
  status: PlatformSupportStatus;
  plannedPhase: string;
  notesEn: string;
  notesId: string;
}

export interface UrlInspectionResult {
  isValid: boolean;
  normalizedUrl: string | null;
  host: string | null;
  platformId: string | null;
  platformName: string | null;
  isDirectMedia: boolean;
  scraperImplemented: boolean;
  plannedPhase: string | null;
  errorKey: 'empty' | 'invalid_format' | 'unsupported_scheme' | null;
}

export interface MediaToolItem {
  id: string;
  category: Exclude<ToolCategory, 'all'>;
  plannedPhase: string;
  offlineCapable: boolean;
  titleEn: string;
  titleId: string;
  descriptionEn: string;
  descriptionId: string;
  enginePlanEn: string;
  enginePlanId: string;
}

export interface CuyaxPreferences {
  themeMode: ThemeMode;
  language: AppLanguage;
  downloadDirectory: string;
  filenameTemplate: string;
  wifiOnly: boolean;
  clipboardDetection: boolean;
  maxConcurrentDownloads: number;
}
