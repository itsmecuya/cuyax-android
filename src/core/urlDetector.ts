import { TARGET_PLATFORMS } from './platforms';
import type { UrlInspectionResult } from '../types/cuyax';

export function inspectUrl(rawInput: string): UrlInspectionResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isValid: false,
      normalizedUrl: null,
      host: null,
      platformId: null,
      platformName: null,
      isDirectMedia: false,
      scraperImplemented: false,
      plannedPhase: null,
      errorKey: 'empty',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      isValid: false,
      normalizedUrl: null,
      host: null,
      platformId: null,
      platformName: null,
      isDirectMedia: false,
      scraperImplemented: false,
      plannedPhase: null,
      errorKey: 'invalid_format',
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    return {
      isValid: false,
      normalizedUrl: null,
      host: null,
      platformId: null,
      platformName: null,
      isDirectMedia: false,
      scraperImplemented: false,
      plannedPhase: null,
      errorKey: 'unsupported_scheme',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (!host || !host.includes('.')) {
    return {
      isValid: false,
      normalizedUrl: null,
      host: null,
      platformId: null,
      platformName: null,
      isDirectMedia: false,
      scraperImplemented: false,
      plannedPhase: null,
      errorKey: 'invalid_format',
    };
  }

  const matchedPlatform = TARGET_PLATFORMS.find((platform) =>
    platform.hosts.some((domain) => host === domain || host.endsWith(`.${domain}`)),
  );

  if (matchedPlatform) {
    return {
      isValid: true,
      normalizedUrl: parsed.toString(),
      host,
      platformId: matchedPlatform.id,
      platformName: matchedPlatform.name,
      isDirectMedia: false,
      scraperImplemented: matchedPlatform.status === 'scraper_ready',
      plannedPhase: matchedPlatform.plannedPhase,
      errorKey: null,
    };
  }

  return {
    isValid: true,
    normalizedUrl: parsed.toString(),
    host,
    platformId: 'direct',
    platformName: 'Direct HTTP/HTTPS URL',
    isDirectMedia: true,
    scraperImplemented: false,
    plannedPhase: 'Phase 2',
    errorKey: null,
  };
}
