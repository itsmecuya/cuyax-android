import { PlatformStatus, TARGET_PLATFORMS } from "./models";

export type MediaKind = "VIDEO" | "IMAGE" | "AUDIO" | "DOCUMENT";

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
  qualityLabel?: string | null;
  widthPx?: number | null;
  heightPx?: number | null;
  bitrateKbps?: number | null;
  estimatedSizeBytes?: number | null;
}

export interface AudioMetadata {
  title?: string | null;
  artist?: string | null;
  album?: string | null;
  durationSeconds?: number | null;
}

export type UrlValidationError = "EMPTY" | "INVALID_FORMAT" | "UNSUPPORTED_SCHEME";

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
  errorKey: UrlValidationError | null;
  errorMessage: string | null;
}

export interface ExtractionSuccess {
  ok: true;
  platformId: string;
  sourceUrl: string;
  title: string;
  authorName?: string | null;
  thumbnailUrl?: string | null;
  variants: MediaVariant[];
  audioMetadata?: AudioMetadata | null;
  isCollection: boolean;
  limitations: string[];
}

export type ExtractionErrorType =
  | "InvalidUrl"
  | "UnsupportedPlatform"
  | "NoMatchingScraper"
  | "NotYetImplemented"
  | "NetworkFailure"
  | "Timeout"
  | "EmptyResult"
  | "RestrictedContent";

export interface ExtractionFailure {
  ok: false;
  errorType: ExtractionErrorType;
  message: string;
  platformId?: string;
  plannedPhase?: string;
  host?: string;
  statusCode?: number;
}

export type ExtractionResult = ExtractionSuccess | ExtractionFailure;

export const PLATFORM_DESCRIPTORS: ScraperDescriptor[] = [
  {
    platformId: "tiktok",
    platformName: "TikTok",
    supportedDomains: ["tiktok.com", "m.tiktok.com", "vt.tiktok.com", "vm.tiktok.com", "t.tiktok.com"],
    status: "EXPERIMENTAL",
    plannedPhase: "Phase 4",
    capabilities: {
      supportsVideo: true,
      supportsAudio: true,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: true,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn:
      "Public HTML/oEmbed, ephemeral session cookie continuity & safe shortlink parser active (Experimental).",
    notesId:
      "Parser HTML/oEmbed, kontinuitas sesi publik sementara & shortlink aman TikTok aktif (Eksperimental)."
  },
  {
    platformId: "instagram",
    platformName: "Instagram",
    supportedDomains: ["instagram.com", "instagr.am"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 4",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public posts/reels only; private or login-gated content never bypassed.",
    notesId: "Hanya postingan/reel publik; konten privat atau terkunci login tidak dilewati."
  },
  {
    platformId: "youtube",
    platformName: "YouTube",
    supportedDomains: ["youtube.com", "youtu.be", "music.youtube.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 4",
    capabilities: {
      supportsVideo: true,
      supportsAudio: true,
      supportsImage: false,
      supportsCollection: false,
      supportsQualitySelection: true,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public video/audio format inspection scheduled for Phase 4.",
    notesId: "Inspeksi format video/audio publik dijadwalkan pada Fase 4."
  },
  {
    platformId: "facebook",
    platformName: "Facebook",
    supportedDomains: ["facebook.com", "fb.watch", "m.facebook.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 4",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: false,
      supportsCollection: false,
      supportsQualitySelection: true,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public Watch/Reel metadata lookup pending Phase 4 research.",
    notesId: "Pencarian metadata Watch/Reel publik menunggu riset Fase 4."
  },
  {
    platformId: "x",
    platformName: "X / Twitter",
    supportedDomains: ["x.com", "twitter.com", "mobile.twitter.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 4",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: true,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public post media variant lookup scheduled for Phase 4.",
    notesId: "Pencarian varian media postingan publik dijadwalkan pada Fase 4."
  },
  {
    platformId: "spotify",
    platformName: "Spotify",
    supportedDomains: ["open.spotify.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: false,
      supportsAudio: true,
      supportsImage: false,
      supportsCollection: false,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "DRM streams are never bypassed; public track/album metadata scope only.",
    notesId: "Stream DRM tidak pernah dilewati; hanya metadata lagu/album publik."
  },
  {
    platformId: "apple_music",
    platformName: "Apple Music",
    supportedDomains: ["music.apple.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: false,
      supportsAudio: true,
      supportsImage: false,
      supportsCollection: false,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "DRM streams are never bypassed; public catalog/preview metadata only.",
    notesId: "Stream DRM tidak pernah dilewati; hanya metadata katalog/pratinjau publik."
  },
  {
    platformId: "pinterest",
    platformName: "Pinterest",
    supportedDomains: ["pinterest.com", "pin.it"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: false,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public pin image/video extraction planned in Phase 7.",
    notesId: "Ekstraksi gambar/video pin publik direncanakan di Fase 7."
  },
  {
    platformId: "threads",
    platformName: "Threads",
    supportedDomains: ["threads.net"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public post media extraction planned in Phase 7.",
    notesId: "Ekstraksi media postingan publik direncanakan di Fase 7."
  },
  {
    platformId: "reddit",
    platformName: "Reddit",
    supportedDomains: ["reddit.com", "redd.it", "old.reddit.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 4",
    capabilities: {
      supportsVideo: true,
      supportsAudio: true,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: true,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public post JSON & media manifest extraction scheduled for Phase 4.",
    notesId: "Ekstraksi JSON & manifes media postingan publik dijadwalkan pada Fase 4."
  },
  {
    platformId: "bilibili",
    platformName: "Bilibili",
    supportedDomains: ["bilibili.com", "b23.tv"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: true,
      supportsAudio: true,
      supportsImage: false,
      supportsCollection: false,
      supportsQualitySelection: true,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public video metadata lookup planned in Phase 7.",
    notesId: "Pencarian metadata video publik direncanakan di Fase 7."
  },
  {
    platformId: "pixiv",
    platformName: "Pixiv",
    supportedDomains: ["pixiv.net"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: false,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public artwork metadata subject to public header & ToS review.",
    notesId: "Metadata karya publik tunduk pada tinjauan header & ToS."
  },
  {
    platformId: "douyin",
    platformName: "Douyin",
    supportedDomains: ["douyin.com", "v.douyin.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: false,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Regional public endpoint feasibility audit pending.",
    notesId: "Audit kelayakan endpoint publik regional masih menunggu."
  },
  {
    platformId: "rednote",
    platformName: "RedNote / Xiaohongshu",
    supportedDomains: ["xiaohongshu.com", "xhslink.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: true,
      supportsAudio: false,
      supportsImage: true,
      supportsCollection: true,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public note image/video feasibility audit pending.",
    notesId: "Audit kelayakan gambar/video catatan publik masih menunggu."
  },
  {
    platformId: "bandcamp",
    platformName: "Bandcamp",
    supportedDomains: ["bandcamp.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: false,
      supportsAudio: true,
      supportsImage: false,
      supportsCollection: true,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public streamable track & album metadata planned in Phase 7.",
    notesId: "Metadata trek & album publik direncanakan di Fase 7."
  },
  {
    platformId: "terabox",
    platformName: "TeraBox",
    supportedDomains: ["terabox.com", "1024terabox.com", "teraboxapp.com"],
    status: "NOT_IMPLEMENTED",
    plannedPhase: "Phase 7",
    capabilities: {
      supportsVideo: true,
      supportsAudio: true,
      supportsImage: true,
      supportsCollection: false,
      supportsQualitySelection: false,
      publicAccessOnly: true,
      drmProtectedNeverBypassed: true
    },
    notesEn: "Public share-link access subject to rate-limit & ToS review.",
    notesId: "Akses tautan berbagi publik tunduk pada tinjauan batas laju & ToS."
  }
];

export const UrlDetector = {
  inspect(
    rawInput: string,
    descriptors: ScraperDescriptor[] = PLATFORM_DESCRIPTORS
  ): UrlDetectionOutcome {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: "NOT_IMPLEMENTED",
        plannedPhase: null,
        errorKey: "EMPTY",
        errorMessage: "Enter a URL before inspecting."
      };
    }

    const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//);
    let parsedUrl: URL | null = null;
    try {
      parsedUrl = new URL(trimmed);
    } catch {
      parsedUrl = null;
    }

    if (!schemeMatch && !parsedUrl) {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: "NOT_IMPLEMENTED",
        plannedPhase: null,
        errorKey: "INVALID_FORMAT",
        errorMessage:
          "Enter a complete URL including domain name (e.g. https://example.com/video.mp4)."
      };
    }

    const rawScheme = (parsedUrl?.protocol.replace(":", "") || schemeMatch?.[1] || "").toLowerCase();
    if (rawScheme !== "http" && rawScheme !== "https") {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: "NOT_IMPLEMENTED",
        plannedPhase: null,
        errorKey: "UNSUPPORTED_SCHEME",
        errorMessage: "Only http:// and https:// URLs are supported."
      };
    }

    if (!parsedUrl || !parsedUrl.hostname || !parsedUrl.hostname.includes(".")) {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: "NOT_IMPLEMENTED",
        plannedPhase: null,
        errorKey: "INVALID_FORMAT",
        errorMessage:
          "Enter a complete URL including domain name (e.g. https://example.com/video.mp4)."
      };
    }

    const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
    const normalizedString = parsedUrl.toString();

    const matchedDescriptor = descriptors.find((descriptor) =>
      descriptor.supportedDomains.some((rawDomain) => {
        const domain = rawDomain.toLowerCase().replace(/^www\./, "");
        return host === domain || host.endsWith(`.${domain}`);
      })
    );

    if (matchedDescriptor) {
      const implemented =
        matchedDescriptor.status === "AVAILABLE" ||
        matchedDescriptor.status === "PARTIAL" ||
        matchedDescriptor.status === "EXPERIMENTAL";
      return {
        normalizedUrl: normalizedString,
        isValid: true,
        detectedPlatformId: matchedDescriptor.platformId,
        detectedPlatformName: matchedDescriptor.platformName,
        host,
        isDirectMedia: false,
        scraperImplemented: implemented,
        platformStatus: matchedDescriptor.status,
        plannedPhase: matchedDescriptor.plannedPhase,
        errorKey: null,
        errorMessage: null
      };
    }

    const matchedRoadmap = TARGET_PLATFORMS.find((platform) =>
      platform.hostPatterns.some(
        (domain) => host === domain || host.endsWith(`.${domain}`)
      )
    );

    if (matchedRoadmap) {
      return {
        normalizedUrl: normalizedString,
        isValid: true,
        detectedPlatformId: matchedRoadmap.id,
        detectedPlatformName: matchedRoadmap.name,
        host,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: "NOT_IMPLEMENTED",
        plannedPhase: matchedRoadmap.plannedPhase,
        errorKey: null,
        errorMessage: null
      };
    }

    return {
      normalizedUrl: normalizedString,
      isValid: true,
      detectedPlatformId: "direct",
      detectedPlatformName: "Direct HTTP/HTTPS URL",
      host,
      isDirectMedia: true,
      scraperImplemented: true,
      platformStatus: "AVAILABLE",
      plannedPhase: "Phase 2",
      errorKey: null,
      errorMessage: null
    };
  }
};
