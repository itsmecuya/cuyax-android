export type ThemeMode = "SYSTEM" | "LIGHT" | "DARK";

export type AppLanguage = "en" | "id";

export type CuyaxDestination =
  | "home"
  | "downloads"
  | "tools"
  | "gallery"
  | "settings";

export type PlatformSupportStatus =
  | "PLANNED"
  | "RESEARCH_REQUIRED"
  | "SCRAPER_READY";

export type PlatformStatus =
  | "AVAILABLE"
  | "PARTIAL"
  | "UNAVAILABLE"
  | "EXPERIMENTAL"
  | "NOT_IMPLEMENTED";

export type ExtractionProcessStatus =
  | "IDLE"
  | "VALIDATING_URL"
  | "SELECTING_SCRAPER"
  | "EXTRACTING"
  | "MEDIA_READY"
  | "DIRECT_URL_READY"
  | "EMPTY_RESULT"
  | "NOT_IMPLEMENTED"
  | "FAILED";

export type DownloadTab =
  | "QUEUE"
  | "ACTIVE"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type HistoryFilter =
  | "ALL"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "IN_PROGRESS";

export type HistoryAttemptStatus =
  | "QUEUED"
  | "RETRYING"
  | "ACTIVE"
  | "DOWNLOADING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export type ToolCategory =
  | "VIDEO_AUDIO"
  | "IMAGE_DOCUMENT"
  | "DISCOVERY_LINKS";

export type GalleryCategory = "VIDEO" | "IMAGES" | "AUDIO" | "DOCUMENTS";

export type GallerySortOrder = "NEWEST" | "NAME" | "SIZE";

export type PlayableMediaKind = "VIDEO" | "AUDIO" | "IMAGE" | "DOCUMENT" | "UNSUPPORTED";

export type HistoryMediaType = "VIDEO" | "IMAGE" | "AUDIO" | "DOCUMENT" | "LINK";

export interface PlatformRoadmapItem {
  id: string;
  name: string;
  hostPatterns: string[];
  status: PlatformSupportStatus;
  plannedPhase: string;
  notesEn: string;
  notesId: string;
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

export interface DownloadHistoryEntry {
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
  localBlobId?: string | null;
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

export const TARGET_PLATFORMS: PlatformRoadmapItem[] = [
  {
    id: "tiktok",
    name: "TikTok",
    hostPatterns: ["tiktok.com", "vt.tiktok.com", "vm.tiktok.com"],
    status: "PLANNED",
    plannedPhase: "Phase 4",
    notesEn: "Public post metadata & non-watermarked stream feasibility under Phase 4 audit.",
    notesId: "Audit kelayakan metadata publik & stream untuk Fase 4."
  },
  {
    id: "instagram",
    name: "Instagram",
    hostPatterns: ["instagram.com", "instagr.am"],
    status: "PLANNED",
    plannedPhase: "Phase 4",
    notesEn: "Public reels/posts subject to authentication boundaries.",
    notesId: "Reel/postingan publik sesuai batasan autentikasi."
  },
  {
    id: "youtube",
    name: "YouTube",
    hostPatterns: ["youtube.com", "youtu.be", "music.youtube.com"],
    status: "PLANNED",
    plannedPhase: "Phase 4",
    notesEn: "Public video/audio stream inspection scheduled for Phase 4.",
    notesId: "Inspeksi stream video/audio publik dijadwalkan pada Fase 4."
  },
  {
    id: "facebook",
    name: "Facebook",
    hostPatterns: ["facebook.com", "fb.watch", "m.facebook.com"],
    status: "PLANNED",
    plannedPhase: "Phase 4",
    notesEn: "Public watch/reel metadata extraction pending Phase 4 research.",
    notesId: "Ekstraksi metadata video publik menunggu riset Fase 4."
  },
  {
    id: "x",
    name: "X / Twitter",
    hostPatterns: ["x.com", "twitter.com"],
    status: "PLANNED",
    plannedPhase: "Phase 4",
    notesEn: "Public post media manifest lookup scheduled for Phase 4.",
    notesId: "Pencarian media postingan publik dijadwalkan pada Fase 4."
  },
  {
    id: "spotify",
    name: "Spotify",
    hostPatterns: ["open.spotify.com"],
    status: "RESEARCH_REQUIRED",
    plannedPhase: "Phase 7",
    notesEn: "DRM streams are never bypassed; public metadata scope only.",
    notesId: "Stream DRM tidak pernah dilewati; hanya cakupan metadata publik."
  },
  {
    id: "apple_music",
    name: "Apple Music",
    hostPatterns: ["music.apple.com"],
    status: "RESEARCH_REQUIRED",
    plannedPhase: "Phase 7",
    notesEn: "DRM streams are never bypassed; public catalog metadata only.",
    notesId: "Stream DRM tidak pernah dilewati; hanya metadata katalog publik."
  },
  {
    id: "pinterest",
    name: "Pinterest",
    hostPatterns: ["pinterest.com", "pin.it"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Public pin image/video extraction planned in Phase 7.",
    notesId: "Ekstraksi gambar/video pin publik direncanakan di Fase 7."
  },
  {
    id: "threads",
    name: "Threads",
    hostPatterns: ["threads.net"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Public post media extraction planned in Phase 7.",
    notesId: "Ekstraksi media postingan publik direncanakan di Fase 7."
  },
  {
    id: "reddit",
    name: "Reddit",
    hostPatterns: ["reddit.com", "redd.it", "old.reddit.com"],
    status: "PLANNED",
    plannedPhase: "Phase 4",
    notesEn: "Public post JSON & media manifest extraction planned in Phase 4.",
    notesId: "Ekstraksi JSON & media postingan publik direncanakan di Fase 4."
  },
  {
    id: "bilibili",
    name: "Bilibili",
    hostPatterns: ["bilibili.com", "b23.tv"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Public video metadata lookup planned in Phase 7.",
    notesId: "Pencarian metadata video publik direncanakan di Fase 7."
  },
  {
    id: "pixiv",
    name: "Pixiv",
    hostPatterns: ["pixiv.net"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Public artwork metadata subject to request header & ToS review.",
    notesId: "Metadata karya publik tunduk pada tinjauan header & ToS."
  },
  {
    id: "douyin",
    name: "Douyin",
    hostPatterns: ["douyin.com"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Regional public endpoint feasibility audit pending.",
    notesId: "Audit kelayakan endpoint publik regional masih menunggu."
  },
  {
    id: "rednote",
    name: "RedNote / Xiaohongshu",
    hostPatterns: ["xiaohongshu.com", "xhslink.com"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Public note image/video feasibility audit pending.",
    notesId: "Audit kelayakan gambar/video catatan publik masih menunggu."
  },
  {
    id: "bandcamp",
    name: "Bandcamp",
    hostPatterns: ["bandcamp.com"],
    status: "PLANNED",
    plannedPhase: "Phase 7",
    notesEn: "Public streamable track & album metadata planned in Phase 7.",
    notesId: "Metadata trek & album publik direncanakan di Fase 7."
  },
  {
    id: "terabox",
    name: "TeraBox",
    hostPatterns: ["terabox.com", "1024terabox.com"],
    status: "RESEARCH_REQUIRED",
    plannedPhase: "Phase 7",
    notesEn: "Public share-link access subject to strict rate-limit & ToS review.",
    notesId: "Akses tautan berbagi publik tunduk pada tinjauan batas laju & ToS."
  }
];

export const BUILT_IN_TOOLS: MediaToolItem[] = [
  {
    id: "video_compressor",
    category: "VIDEO_AUDIO",
    plannedPhase: "Phase 6",
    offlineCapable: true,
    titleEn: "Video Compressor",
    titleId: "Kompresor Video",
    descriptionEn: "Reduce file size with target resolution and bitrate presets.",
    descriptionId: "Kurangi ukuran berkas dengan preset resolusi dan bitrate.",
    enginePlanEn: "Local browser WebCodecs / MediaRecorder transcoding pipeline (H.264 / VP9).",
    enginePlanId: "Pipeline transcoding WebCodecs / MediaRecorder lokal di peramban (H.264 / VP9)."
  },
  {
    id: "video_to_audio",
    category: "VIDEO_AUDIO",
    plannedPhase: "Phase 6",
    offlineCapable: true,
    titleEn: "Video to Audio Extractor",
    titleId: "Ekstraktor Video ke Audio",
    descriptionEn: "Extract clean audio tracks from local video files.",
    descriptionId: "Ekstrak trek audio bersih dari berkas video lokal.",
    enginePlanEn: "Local Web Audio API / demuxer audio track extraction.",
    enginePlanId: "Ekstraksi trek audio Web Audio API / demuxer lokal."
  },
  {
    id: "video_fps_converter",
    category: "VIDEO_AUDIO",
    plannedPhase: "Phase 6",
    offlineCapable: true,
    titleEn: "Video FPS Converter",
    titleId: "Konverter FPS Video",
    descriptionEn: "Normalize video frame rates (24, 30, 60 fps) offline.",
    descriptionId: "Normalisasi frame rate video (24, 30, 60 fps) secara offline.",
    enginePlanEn: "Client-side WebCodecs frame-rate presentation filter.",
    enginePlanId: "Filter frame-rate presentasi WebCodecs di sisi klien."
  },
  {
    id: "image_converter",
    category: "IMAGE_DOCUMENT",
    plannedPhase: "Phase 6",
    offlineCapable: true,
    titleEn: "Image Converter & Scaler",
    titleId: "Konverter & Pengubah Skala Gambar",
    descriptionEn: "Batch convert PNG, JPEG, and WebP with exact dimension scaling.",
    descriptionId: "Konversi batch PNG, JPEG, dan WebP dengan skala dimensi presisi.",
    enginePlanEn: "HTML5 Canvas / OffscreenCanvas image encoding pipeline (100% offline).",
    enginePlanId: "Pipeline enkode gambar HTML5 Canvas / OffscreenCanvas (100% offline)."
  },
  {
    id: "pdf_compressor",
    category: "IMAGE_DOCUMENT",
    plannedPhase: "Phase 6",
    offlineCapable: true,
    titleEn: "PDF Compressor",
    titleId: "Kompresor PDF",
    descriptionEn: "Shrink heavy PDFs by re-sampling embedded page images locally.",
    descriptionId: "Perkecil PDF besar dengan resampling gambar halaman secara lokal.",
    enginePlanEn: "Local PDF page rasterization and re-encoding pipeline.",
    enginePlanId: "Pipeline rasterisasi dan enkode ulang halaman PDF secara lokal."
  },
  {
    id: "media_sniffer",
    category: "DISCOVERY_LINKS",
    plannedPhase: "Phase 6",
    offlineCapable: false,
    titleEn: "Media Sniffer",
    titleId: "Detektor Media",
    descriptionEn: "Inspect direct media stream URLs from publicly accessible web pages.",
    descriptionId: "Periksa URL stream media langsung dari halaman web publik.",
    enginePlanEn: "Server-side fetch + Cheerio HTML & OpenGraph/JSON-LD media tag scanner.",
    enginePlanId: "Pemindai tag media HTML & OpenGraph/JSON-LD dengan fetch server + Cheerio."
  },
  {
    id: "shortlink_resolver",
    category: "DISCOVERY_LINKS",
    plannedPhase: "Phase 6",
    offlineCapable: false,
    titleEn: "Shortlink Resolver",
    titleId: "Pengurai Tautan Pendek",
    descriptionEn: "Trace HTTP redirect chains safely before opening or queuing links.",
    descriptionId: "Lacak rantai redirect HTTP dengan aman sebelum membuka tautan.",
    enginePlanEn: "Non-executing HEAD/GET redirect tracer with hop history.",
    enginePlanId: "Pelacak redirect HEAD/GET aman dengan riwayat lompatan."
  },
  {
    id: "username_checker",
    category: "DISCOVERY_LINKS",
    plannedPhase: "Phase 6",
    offlineCapable: false,
    titleEn: "Username Availability Checker",
    titleId: "Pemeriksa Nama Pengguna",
    descriptionEn: "Check public profile handle availability across supported platforms.",
    descriptionId: "Periksa ketersediaan nama pengguna publik di platform yang didukung.",
    enginePlanEn: "Rate-limited public HTTP status checks without authentication.",
    enginePlanId: "Pemeriksaan status HTTP publik dengan pembatasan laju tanpa login."
  },
  {
    id: "anime_scene_search",
    category: "DISCOVERY_LINKS",
    plannedPhase: "Phase 6",
    offlineCapable: false,
    titleEn: "Anime Scene Search",
    titleId: "Pencari Adegan Anime",
    descriptionEn: "Identify episode & timestamp from a public frame image.",
    descriptionId: "Identifikasi episode & stempel waktu dari tangkapan gambar.",
    enginePlanEn: "Free public frame-matching API integration (rate-limited, opt-in).",
    enginePlanId: "Integrasi API pencocokan frame publik gratis (batas laju, opsional)."
  },
  {
    id: "tiktok_profile_lookup",
    category: "DISCOVERY_LINKS",
    plannedPhase: "Phase 6",
    offlineCapable: false,
    titleEn: "TikTok Public Profile Lookup",
    titleId: "Pencari Profil Publik TikTok",
    descriptionEn: "Inspect publicly available TikTok creator metadata safely.",
    descriptionId: "Periksa metadata kreator TikTok yang tersedia untuk publik.",
    enginePlanEn: "Unauthenticated public HTML metadata parser (no private data).",
    enginePlanId: "Parser metadata HTML publik tanpa autentikasi (tanpa data pribadi)."
  }
];
