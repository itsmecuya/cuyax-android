import { TARGET_PLATFORM_DESCRIPTORS } from '../data/catalog';
import { ScraperDescriptor, UrlDetectionOutcome } from '../types/cuyax';

export type TikTokUrlKind = 'VIDEO' | 'PHOTO_POST' | 'SHORTLINK';

export interface TikTokParsedUrl {
  isValid: boolean;
  normalizedUrl?: string;
  host?: string;
  kind?: TikTokUrlKind;
  videoId?: string;
  rejectionReason?: string;
}

const SHORTLINK_HOSTS = new Set(['vt.tiktok.com', 'vm.tiktok.com']);

const NON_PAGE_SUBDOMAINS = new Set([
  'ads',
  'business',
  'developers',
  'seller',
  'affiliate',
  'open-api',
  'sf16-ies-music',
  'p16-sign',
  'v16-webapp-prime',
]);

const OFFICIAL_CDN_OR_PAGE_SUFFIXES = [
  'tiktok.com',
  'tiktokv.com',
  'tiktokv-us.com',
  'tiktokcdn.com',
  'tiktokcdn-us.com',
  'tiktokcdn-eu.com',
  'tiktokcdn-in.com',
  'tiktokcdn-ap.com',
  'byteoversea.com',
  'ibytedtos.com',
  'ibyteimg.com',
  'muscdn.com',
  'ttwstatic.com',
];

const VIDEO_PATH_REGEX = /^\/@[^/]*\/video\/(\d+)(?:\/.*)?$/;
const PHOTO_PATH_REGEX = /^\/@[^/]*\/photo\/(\d+)(?:\/.*)?$/;
const SHARE_VIDEO_REGEX = /^\/share\/video\/(\d+)(?:\/.*)?$/;
const MOBILE_V_REGEX = /^\/v\/(\d+)(?:\.html)?\/?$/;
const EMBED_REGEX = /^\/embed\/v2\/(\d+)\/?$/;
const T_SHORT_REGEX = /^\/t\/([A-Za-z0-9_-]{5,32})\/?$/;
const SUBDOMAIN_SHORT_CODE_REGEX = /^\/([A-Za-z0-9_-]{5,32})\/?$/;

export const TikTokUrlParser = {
  isAllowedTikTokHost(rawHost?: string | null): boolean {
    const host = rawHost?.trim().toLowerCase();
    if (!host) return false;
    if (host === 'tiktok.com') return true;
    if (SHORTLINK_HOSTS.has(host)) return true;
    if (!host.endsWith('.tiktok.com')) return false;
    const subdomain = host.slice(0, host.length - '.tiktok.com'.length);
    if (!subdomain || subdomain.includes('.')) {
      return subdomain === 'www' || subdomain === 'm' || subdomain === 't';
    }
    return !NON_PAGE_SUBDOMAINS.has(subdomain);
  },

  isTrustedTikTokMediaHost(rawHost?: string | null): boolean {
    const host = rawHost?.trim().toLowerCase();
    if (!host) return false;
    return OFFICIAL_CDN_OR_PAGE_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  },

  inspect(rawUrl: string): TikTokParsedUrl {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return { isValid: false, rejectionReason: 'Empty TikTok URL' };
    }

    let uri: URL;
    try {
      uri = new URL(trimmed);
    } catch {
      return { isValid: false, rejectionReason: 'Malformed URL syntax' };
    }

    const scheme = uri.protocol.replace(':', '').toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return { isValid: false, rejectionReason: 'Only http:// and https:// URLs are supported' };
    }

    const host = uri.hostname.toLowerCase();
    if (!host) {
      return { isValid: false, rejectionReason: 'Missing URL host' };
    }

    if (!this.isAllowedTikTokHost(host)) {
      return {
        isValid: false,
        host,
        rejectionReason: `Unsupported or non-official TikTok domain: ${host}`,
      };
    }

    const path = uri.pathname.trim();
    if (SHORTLINK_HOSTS.has(host)) {
      const tMatch = path.match(T_SHORT_REGEX);
      if (tMatch) {
        return {
          isValid: true,
          normalizedUrl: `https://${host}/t/${tMatch[1]}`,
          host,
          kind: 'SHORTLINK',
        };
      }
      const subMatch = path.match(SUBDOMAIN_SHORT_CODE_REGEX);
      if (!subMatch) {
        return { isValid: false, host, rejectionReason: 'Invalid TikTok shortlink path' };
      }
      return {
        isValid: true,
        normalizedUrl: `https://${host}/${subMatch[1]}`,
        host,
        kind: 'SHORTLINK',
      };
    }

    const tShortMatch = path.match(T_SHORT_REGEX);
    if (tShortMatch) {
      return {
        isValid: true,
        normalizedUrl: `https://www.tiktok.com/t/${tShortMatch[1]}`,
        host,
        kind: 'SHORTLINK',
      };
    }

    const videoMatch = path.match(VIDEO_PATH_REGEX);
    if (videoMatch) {
      const cleanPath = path.replace(/\/+$/, '');
      return {
        isValid: true,
        normalizedUrl: `https://www.tiktok.com${cleanPath}`,
        host,
        kind: 'VIDEO',
        videoId: videoMatch[1],
      };
    }

    const photoMatch = path.match(PHOTO_PATH_REGEX);
    if (photoMatch) {
      const cleanPath = path.replace(/\/+$/, '');
      return {
        isValid: true,
        normalizedUrl: `https://www.tiktok.com${cleanPath}`,
        host,
        kind: 'PHOTO_POST',
        videoId: photoMatch[1],
      };
    }

    const fallbackMatch =
      path.match(SHARE_VIDEO_REGEX) || path.match(MOBILE_V_REGEX) || path.match(EMBED_REGEX);
    if (fallbackMatch) {
      const id = fallbackMatch[1];
      return {
        isValid: true,
        normalizedUrl: `https://www.tiktok.com/@/video/${id}`,
        host,
        kind: 'VIDEO',
        videoId: id,
      };
    }

    return {
      isValid: false,
      host,
      rejectionReason:
        'URL must point to a public TikTok video, photo post, or share link (e.g. /@user/video/<id> or vt.tiktok.com/<code>).',
    };
  },
};

export const UrlDetector = {
  extractNormalizedHost(rawUrl: string): string | null {
    try {
      const url = new URL(rawUrl.trim());
      const host = url.hostname.toLowerCase().replace(/^www\./, '');
      return host || null;
    } catch {
      return null;
    }
  },

  matchesAnyDomain(url: string, domains: string[]): boolean {
    const host = this.extractNormalizedHost(url);
    if (!host) return false;
    return domains.some((rawDomain) => {
      const domain = rawDomain.toLowerCase().replace(/^www\./, '');
      return host === domain || host.endsWith(`.${domain}`);
    });
  },

  inspect(
    rawInput: string,
    descriptors: ScraperDescriptor[] = TARGET_PLATFORM_DESCRIPTORS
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
        platformStatus: 'NOT_IMPLEMENTED',
        plannedPhase: null,
        errorKey: 'EMPTY',
        errorMessage: 'Enter a URL before inspecting.',
      };
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: 'NOT_IMPLEMENTED',
        plannedPhase: null,
        errorKey: 'INVALID_FORMAT',
        errorMessage:
          'Enter a complete URL including domain name (e.g. https://example.com/video.mp4).',
      };
    }

    const scheme = parsed.protocol.replace(':', '').toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: 'NOT_IMPLEMENTED',
        plannedPhase: null,
        errorKey: 'UNSUPPORTED_SCHEME',
        errorMessage: 'Only http:// and https:// URLs are supported.',
      };
    }

    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || !host.includes('.')) {
      return {
        normalizedUrl: null,
        isValid: false,
        detectedPlatformId: null,
        detectedPlatformName: null,
        host: null,
        isDirectMedia: false,
        scraperImplemented: false,
        platformStatus: 'NOT_IMPLEMENTED',
        plannedPhase: null,
        errorKey: 'INVALID_FORMAT',
        errorMessage:
          'Enter a complete URL including domain name (e.g. https://example.com/video.mp4).',
      };
    }

    const matchedDescriptor = descriptors.find((descriptor) =>
      descriptor.supportedDomains.some((rawDomain) => {
        const domain = rawDomain.toLowerCase().replace(/^www\./, '');
        return host === domain || host.endsWith(`.${domain}`);
      })
    );

    if (matchedDescriptor) {
      const implemented =
        matchedDescriptor.status === 'AVAILABLE' ||
        matchedDescriptor.status === 'PARTIAL' ||
        matchedDescriptor.status === 'EXPERIMENTAL';
      return {
        normalizedUrl: parsed.toString(),
        isValid: true,
        detectedPlatformId: matchedDescriptor.platformId,
        detectedPlatformName: matchedDescriptor.platformName,
        host,
        isDirectMedia: false,
        scraperImplemented: implemented,
        platformStatus: matchedDescriptor.status,
        plannedPhase: matchedDescriptor.plannedPhase,
      };
    }

    return {
      normalizedUrl: parsed.toString(),
      isValid: true,
      detectedPlatformId: 'direct',
      detectedPlatformName: 'Direct HTTP/HTTPS URL',
      host,
      isDirectMedia: true,
      scraperImplemented: true,
      platformStatus: 'AVAILABLE',
      plannedPhase: 'Phase 2',
    };
  },
};
