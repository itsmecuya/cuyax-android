export type ThemeMode = 'SYSTEM' | 'LIGHT' | 'DARK';

export type AppLanguage = 'en' | 'id';

export type PlatformSupportStatus = 'PLANNED' | 'RESEARCH_REQUIRED' | 'SCRAPER_READY';

export type PlatformStatus =
  | 'AVAILABLE'
  | 'PARTIAL'
  | 'UNAVAILABLE'
  | 'EXPERIMENTAL'
  | 'NOT_IMPLEMENTED';

export type ExtractionProcessStatus =
  | 'IDLE'
  | 'VALIDATING_URL'
  | 'SELECTING_SCRAPER'
  | 'EXTRACTING'
  | 'MEDIA_READY'
  | 'DIRECT_URL_READY'
  | 'EMPTY_RESULT'
  | 'NOT_IMPLEMENTED'
  | 'FAILED';

export type DownloadTab = 'QUEUE' | 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export type HistoryFilter = 'ALL' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'IN_PROGRESS';

export type ToolCategory = 'VIDEO_AUDIO' | 'IMAGE_DOCUMENT' | 'DISCOVERY_LINKS';

export type GalleryCategory = 'VIDEO' | 'IMAGES' | 'AUDIO' | 'DOCUMENTS';

export type GallerySortOrder = 'NEWEST' | 'NAME' | 'SIZE';

export type PlayableMediaKind = 'VIDEO' | 'AUDIO' | 'IMAGE' | 'DOCUMENT' | 'UNSUPPORTED';

export type HistoryMediaType = 'VIDEO' | 'IMAGE' | 'AUDIO' | 'DOCUMENT' | 'LINK';

export type HistoryAttemptStatus =
  | 'QUEUED'
  | 'RETRYING'
  | 'ACTIVE'
  | 'DOWNLOADING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type MediaKind = 'VIDEO' | 'IMAGE' | 'AUDIO' | 'DOCUMENT';

export type UrlValidationError = 'EMPTY' | 'INVALID_FORMAT' | 'UNSUPPORTED_SCHEME';

export type CuyaxRoute = 'home' | 'downloads' | 'tools' | 'gallery' | 'settings';

export interface ScraperCapabilities {
  supportsVideo: boolean;
  supportsAudio: boolean;
  supportsImage: boolean;
  supportsCollection: boolean;
  supportsQualitySelection: boolean;
  publicAccessOnly: boolean;
  drmProtectedNeverBypassed: boolean;
}

export interface ScraperDescriptor {
  platformId: string;
  platformName: string;
  supportedDomains: string[];
  status: PlatformStatus;
  plannedPhase: string;
  capabilities: ScraperCapabilities;
  notesEn: string;
  notesId: string;
}

export interface MediaVariant {
  id: string;
  kind: MediaKind;
  url: string;
  mimeType: string;
  qualityLabel?: string;
  widthPx?: number;
  heightPx?: number;
  bitrateKbps?: number;
  estimatedSizeBytes?: number;
}

export interface AudioMetadata {
  title?: string;
  artist?: string;
  album?: string;
  durationSeconds?: number;
}

export type ExtractionError =
  | { type: 'InvalidUrl'; rawUrl: string; errorKey?: UrlValidationError }
  | { type: 'UnsupportedPlatform'; host: string }
  | { type: 'NoMatchingScraper'; host: string; detectedPlatformId?: string; plannedPhase?: string }
  | { type: 'NotYetImplemented'; platformId: string; plannedPhase: string }
  | { type: 'NetworkFailure'; message: string; statusCode?: number }
  | { type: 'Timeout'; message: string }
  | { type: 'EmptyResult'; platformId: string; reason: string }
  | { type: 'RestrictedContent'; reason: string };

export interface ExtractionSuccess {
  ok: true;
  platformId: string;
  sourceUrl: string;
  title: string;
  authorName?: string;
  thumbnailUrl?: string;
  variants: MediaVariant[];
  audioMetadata?: AudioMetadata;
  isCollection?: boolean;
  limitations?: string[];
}

export interface ExtractionFailure {
  ok: false;
  error: ExtractionError;
}

export type ExtractionResult = ExtractionSuccess | ExtractionFailure;

export interface UrlDetectionOutcome {
  normalizedUrl: string | null;
  isValid: boolean;
  detectedPlatformId: string | null;
  detectedPlatformName: string | null;
  host: string | null;
  isDirectMedia: boolean;
  scraperImplemented: boolean;
  platformStatus: PlatformStatus;
  plannedPhase: string | null;
  errorKey?: UrlValidationError;
  errorMessage?: string;
}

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

export type DirectProbeUiState =
  | { status: 'IDLE' }
  | { status: 'PROBING' }
  | { status: 'READY'; metadata: DirectUrlProbeResult }
  | { status: 'FAILED'; message: string; statusCode?: number };

export type DirectDownloadLaunchState =
  | { status: 'NONE' }
  | { status: 'QUEUED'; downloadId: string; fileName: string; pausedByBatterySaver: boolean }
  | { status: 'DUPLICATE_ACTIVE'; existing: DownloadHistoryItem }
  | { status: 'CONFIRM_REDOWNLOAD'; existing: DownloadHistoryItem };

export type ExtractionEngineOutcome =
  | { kind: 'DIRECT_URL_DETECTED'; detection: UrlDetectionOutcome }
  | { kind: 'MEDIA_EXTRACTED'; detection: UrlDetectionOutcome; result: ExtractionSuccess; descriptor?: ScraperDescriptor }
  | {
      kind: 'PLATFORM_NOT_IMPLEMENTED';
      detection: UrlDetectionOutcome;
      descriptor?: ScraperDescriptor;
      error: Extract<ExtractionError, { type: 'NotYetImplemented' }>;
    }
  | {
      kind: 'ERROR';
      detection?: UrlDetectionOutcome;
      processStatus: ExtractionProcessStatus;
      error: ExtractionError;
      descriptor?: ScraperDescriptor;
    };

export interface DownloadHistoryItem {
  id: string;
  title: string;
  sourceUrl: string;
  platformName: string;
  status: HistoryAttemptStatus;
  attemptedAtEpochMs: number;
  sizeLabel: string;
  noteEn: string;
  noteId: string;
  isHighPriority: boolean;
  queueOrder: number;
  bytesDownloaded: number;
  totalBytes: number;
  supportsRange: boolean;
  eTag?: string | null;
  mimeType?: string | null;
  partFileName?: string | null;
  localUriString?: string | null;
  workRequestId?: string | null;
}

export interface MediaToolItem {
  id: string;
  category: ToolCategory;
  plannedPhase: string;
  offlineCapable: boolean;
  titleEn: string;
  titleId: string;
  descriptionEn: string;
  descriptionId: string;
  enginePlanEn: string;
  enginePlanId: string;
}

export interface GalleryMediaItem {
  id: string;
  title: string;
  uriString: string;
  mimeType: string;
  mediaKind: PlayableMediaKind;
  category: GalleryCategory;
  sourceLabel: string;
  sizeBytes: number;
  sizeLabel: string;
  addedAtMs: number;
  isSample?: boolean;
}

export interface BatteryPowerStatus {
  batteryLevelPercent: number;
  isCharging: boolean;
  isSystemBatterySaver: boolean;
}

export interface CuyaxPreferencesState {
  themeMode: ThemeMode;
  language: AppLanguage;
  downloadDirectory: string;
  filenameTemplate: string;
  wifiOnly: boolean;
  batterySaverEnabled: boolean;
  clipboardDetection: boolean;
  maxConcurrentDownloads: number;
}

export interface TransferNotice {
  message: string;
  isError: boolean;
}
