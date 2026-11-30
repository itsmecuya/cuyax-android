import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { DirectUrlMetadataParser } from './src/core/directUrlMetadata';
import { TikTokUrlParser } from './src/core/urlDetector';
import {
  AudioMetadata,
  DirectUrlProbeResult,
  ExtractionResult,
  MediaVariant,
} from './src/types/cuyax';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DESKTOP_BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MOBILE_BROWSER_UA =
  'Mozilla/5.0 (Linux; Android 13; Redmi Note 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const DIRECT_USER_AGENT = 'CUYAX-Web/0.1.0 (DirectDownloader)';

const CHALLENGE_MARKERS = [
  'captcha-verify',
  'verify-bar-box',
  'secsdk-captcha',
  'tt_captcha',
  'bytedance-captcha',
  '_wafchallengeid',
  'slardar-waf',
  'Please enable cookies',
];

function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL format.');
  }
  const scheme = parsed.protocol.toLowerCase();
  if (scheme !== 'http:' && scheme !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Access to local or internal network hosts is blocked.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Access to private IP ranges is blocked.');
    }
    return parsed;
  }
  try {
    const records = await dns.lookup(host, { all: true });
    if (records.length === 0 || records.some((r) => isPrivateIp(r.address))) {
      throw new Error('Resolved host points to a private or loopback IP address.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('private')) {
      throw err;
    }
    // Allow fetch to surface clean DNS error if hostname cannot be resolved
  }
  return parsed;
}

function cleanMimeType(rawContentType: string | null): string | null {
  if (!rawContentType) return null;
  const base = rawContentType.split(';')[0].trim();
  return base || null;
}

async function probeDirectUrl(rawUrl: string): Promise<
  | { ok: true; metadata: DirectUrlProbeResult }
  | { ok: false; errorMessage: string; statusCode?: number }
> {
  let targetUrl: URL;
  try {
    targetUrl = await assertPublicHttpUrl(rawUrl);
  } catch (err) {
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : 'Invalid URL',
    };
  }

  const buildHeaders = () => ({
    'User-Agent': DIRECT_USER_AGENT,
    ...(TikTokUrlParser.isTrustedTikTokMediaHost(targetUrl.hostname)
      ? { Referer: 'https://www.tiktok.com/', 'User-Agent': DESKTOP_BROWSER_UA }
      : {}),
  });

  let headMeta: DirectUrlProbeResult | null = null;
  try {
    const headResp = await fetch(targetUrl.toString(), {
      method: 'HEAD',
      redirect: 'follow',
      headers: buildHeaders(),
      signal: AbortSignal.timeout(15000),
    });

    if (headResp.ok) {
      const resolvedUrl = headResp.url || targetUrl.toString();
      const mimeType = cleanMimeType(headResp.headers.get('content-type'));
      const contentDisposition = headResp.headers.get('content-disposition');
      const contentLengthRaw = headResp.headers.get('content-length');
      const contentLength = contentLengthRaw ? Number(contentLengthRaw) : -1;
      const acceptRanges = headResp.headers.get('accept-ranges');
      const supportsRange = acceptRanges?.toLowerCase() === 'bytes';
      const suggestedFileName = DirectUrlMetadataParser.resolveFilename(
        resolvedUrl,
        contentDisposition,
        mimeType
      );

      headMeta = {
        requestedUrl: targetUrl.toString(),
        resolvedUrl,
        suggestedFileName,
        mimeType,
        contentLengthBytes: Number.isFinite(contentLength) && contentLength >= 0 ? contentLength : -1,
        supportsRange,
        eTag: headResp.headers.get('etag'),
        lastModified: headResp.headers.get('last-modified'),
        httpStatusCode: headResp.status,
      };

      if (headMeta.contentLengthBytes >= 0) {
        return { ok: true, metadata: headMeta };
      }
    }
  } catch {
    // Fall back to 1-byte range GET probe
  }

  try {
    const rangeResp = await fetch(targetUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      headers: {
        ...buildHeaders(),
        Range: 'bytes=0-0',
      },
      signal: AbortSignal.timeout(15000),
    });

    await rangeResp.body?.cancel();

    if (!rangeResp.ok) {
      if (headMeta) return { ok: true, metadata: headMeta };
      return {
        ok: false,
        errorMessage: `Server responded with HTTP ${rangeResp.status}`,
        statusCode: rangeResp.status,
      };
    }

    const resolvedUrl = rangeResp.url || targetUrl.toString();
    const mimeType = cleanMimeType(rangeResp.headers.get('content-type'));
    const contentDisposition = rangeResp.headers.get('content-disposition');
    const contentRange = rangeResp.headers.get('content-range');
    const contentLength =
      rangeResp.status === 206
        ? DirectUrlMetadataParser.parseContentRangeTotal(contentRange) ?? -1
        : Number(rangeResp.headers.get('content-length') ?? -1);

    const acceptRanges = rangeResp.headers.get('accept-ranges');
    const supportsRange =
      rangeResp.status === 206 ||
      acceptRanges?.toLowerCase() === 'bytes' ||
      Boolean(contentRange);

    const suggestedFileName = DirectUrlMetadataParser.resolveFilename(
      resolvedUrl,
      contentDisposition,
      mimeType
    );

    return {
      ok: true,
      metadata: {
        requestedUrl: targetUrl.toString(),
        resolvedUrl,
        suggestedFileName,
        mimeType,
        contentLengthBytes: Number.isFinite(contentLength) && contentLength >= 0 ? contentLength : -1,
        supportsRange,
        eTag: rangeResp.headers.get('etag'),
        lastModified: rangeResp.headers.get('last-modified'),
        httpStatusCode: rangeResp.status,
      },
    };
  } catch (err) {
    if (headMeta) return { ok: true, metadata: headMeta };
    return {
      ok: false,
      errorMessage: err instanceof Error ? err.message : 'Unable to connect to server',
    };
  }
}

class EphemeralCookieJar {
  private cookies = new Map<string, string>();

  absorb(headers: Headers) {
    const setCookies =
      typeof (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === 'function'
        ? (headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
        : [];
    for (const entry of setCookies) {
      const pair = entry.split(';')[0]?.trim();
      if (!pair) continue;
      const eq = pair.indexOf('=');
      if (eq > 0) {
        this.cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
      }
    }
  }

  headerValue(): string | undefined {
    if (this.cookies.size === 0) return undefined;
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
}

function cleanJsonScriptPayload(raw: string): string {
  return raw
    .trim()
    .replace(/^\uFEFF/, '')
    .replace(/^<!--/, '')
    .replace(/-->$/, '')
    .trim()
    .replace(/;$/, '')
    .trim();
}

function cleanHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    if ((u.protocol === 'http:' || u.protocol === 'https:') && u.hostname) {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function extractRawUrlStrings(node: unknown): string[] {
  if (!node) return [];
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object') return [];
  const rec = node as Record<string, unknown>;
  const results: string[] = [];
  for (const listKey of ['UrlList', 'urlList', 'url_list']) {
    const arr = rec[listKey];
    if (Array.isArray(arr)) {
      for (const entry of arr) {
        if (typeof entry === 'string') results.push(entry);
      }
    }
  }
  for (const strKey of ['url', 'Url', 'mainUrl', 'backupUrl']) {
    if (typeof rec[strKey] === 'string') results.push(rec[strKey] as string);
  }
  return results;
}

interface TikTokOEmbedInfo {
  title?: string;
  authorName?: string;
  authorUrl?: string;
  thumbnailUrl?: string;
}

function buildSupplementSuffix(info?: TikTokOEmbedInfo | null): string {
  if (!info) return '';
  const parts = [
    info.authorName ? `by ${info.authorName}` : null,
    info.title ? `"${info.title.slice(0, 60)}"` : null,
  ].filter(Boolean);
  return parts.length > 0 ? ` (${parts.join(' — ')})` : '';
}

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asStr(node: unknown, key: string): string | undefined {
  const rec = asObj(node);
  const val = rec?.[key];
  return typeof val === 'string' && val.trim() ? val.trim() : undefined;
}

function asNum(node: unknown, key: string): number | undefined {
  const rec = asObj(node);
  const val = rec?.[key];
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() && Number.isFinite(Number(val))) {
    return Number(val);
  }
  return undefined;
}

function extractFromItemStruct(
  itemStruct: Record<string, unknown>,
  sourceUrl: string,
  oEmbed?: TikTokOEmbedInfo | null
): ExtractionResult {
  const desc = asStr(itemStruct, 'desc');
  const authorObj = asObj(itemStruct.author);
  const uniqueId = asStr(authorObj, 'uniqueId');
  const nickname = asStr(authorObj, 'nickname');
  const formattedAuthor =
    nickname && uniqueId
      ? `${nickname} (@${uniqueId})`
      : uniqueId
        ? `@${uniqueId}`
        : nickname || oEmbed?.authorName;

  const videoObj = asObj(itemStruct.video);
  const thumbnail =
    cleanHttpUrl(asStr(videoObj, 'originCover')) ||
    cleanHttpUrl(asStr(videoObj, 'cover')) ||
    cleanHttpUrl(asStr(videoObj, 'dynamicCover')) ||
    oEmbed?.thumbnailUrl ||
    undefined;

  const videoVariants: MediaVariant[] = [];
  const otherVariants: MediaVariant[] = [];
  const seenUrls = new Set<string>();

  const imagePost = asObj(itemStruct.imagePost);
  const imagesList = Array.isArray(imagePost?.images) ? imagePost.images : [];
  let isCollection = false;
  if (imagesList.length > 0) {
    isCollection = imagesList.length > 1;
    imagesList.forEach((imgEntry, idx) => {
      const entryObj = asObj(imgEntry);
      const container = asObj(entryObj?.imageURL) || asObj(entryObj?.displayImage);
      const validUrl = extractRawUrlStrings(container)
        .map((u) => cleanHttpUrl(u))
        .find((u): u is string => Boolean(u));
      if (validUrl && !seenUrls.has(validUrl)) {
        seenUrls.add(validUrl);
        const mime = validUrl.toLowerCase().includes('.webp') ? 'image/webp' : 'image/jpeg';
        otherVariants.push({
          id: `tiktok-img-${idx + 1}`,
          kind: 'IMAGE',
          url: validUrl,
          mimeType: mime,
          qualityLabel: `Slide ${idx + 1}`,
        });
      }
    });
  }

  const bitrateInfo = Array.isArray(videoObj?.bitrateInfo) ? videoObj.bitrateInfo : [];
  bitrateInfo.forEach((entry, idx) => {
    const entryObj = asObj(entry);
    const playAddrNode = entryObj?.PlayAddr ?? entryObj?.playAddr;
    const streamUrl = extractRawUrlStrings(playAddrNode)
      .map((u) => cleanHttpUrl(u))
      .find((u): u is string => Boolean(u));
    if (streamUrl && !seenUrls.has(streamUrl)) {
      seenUrls.add(streamUrl);
      const width = asNum(playAddrNode, 'Width') ?? asNum(playAddrNode, 'width') ?? asNum(videoObj, 'width');
      const height = asNum(playAddrNode, 'Height') ?? asNum(playAddrNode, 'height') ?? asNum(videoObj, 'height');
      const dataSize = asNum(playAddrNode, 'DataSize') ?? asNum(playAddrNode, 'dataSize');
      const bitrateBps = asNum(entryObj, 'Bitrate') ?? asNum(entryObj, 'bitrate');
      const gearName = asStr(entryObj, 'GearName') ?? asStr(entryObj, 'gearName');
      const resLabel = height && height > 0 ? `${height}p` : null;
      const qualityLabel =
        resLabel && gearName
          ? `${resLabel} (${gearName})`
          : resLabel || gearName || `Stream ${idx + 1}`;

      videoVariants.push({
        id: `tiktok-vid-${idx}`,
        kind: 'VIDEO',
        url: streamUrl,
        mimeType: 'video/mp4',
        qualityLabel,
        widthPx: width,
        heightPx: height,
        bitrateKbps: bitrateBps ? Math.floor(bitrateBps / 1000) : undefined,
        estimatedSizeBytes: dataSize,
      });
    }
  });

  if (videoVariants.length === 0 && videoObj) {
    const width = asNum(videoObj, 'width');
    const height = asNum(videoObj, 'height');
    const primaryLabel = height ? `${height}p` : 'Standard';

    const playRaw = videoObj.playAddr ?? videoObj.PlayAddr;
    const playUrl = extractRawUrlStrings(playRaw)
      .map((u) => cleanHttpUrl(u))
      .find((u): u is string => Boolean(u));
    if (playUrl && !seenUrls.has(playUrl)) {
      seenUrls.add(playUrl);
      videoVariants.push({
        id: 'tiktok-play',
        kind: 'VIDEO',
        url: playUrl,
        mimeType: 'video/mp4',
        qualityLabel: primaryLabel,
        widthPx: width,
        heightPx: height,
        estimatedSizeBytes: asNum(playRaw, 'DataSize') ?? asNum(playRaw, 'dataSize'),
      });
    }

    const dlRaw = videoObj.downloadAddr ?? videoObj.DownloadAddr;
    const downloadUrl = extractRawUrlStrings(dlRaw)
      .map((u) => cleanHttpUrl(u))
      .find((u): u is string => Boolean(u));
    if (downloadUrl && !seenUrls.has(downloadUrl)) {
      seenUrls.add(downloadUrl);
      videoVariants.push({
        id: 'tiktok-download',
        kind: 'VIDEO',
        url: downloadUrl,
        mimeType: 'video/mp4',
        qualityLabel: `${primaryLabel} (Download)`,
        widthPx: width,
        heightPx: height,
        estimatedSizeBytes: asNum(dlRaw, 'DataSize') ?? asNum(dlRaw, 'dataSize'),
      });
    }
  }

  videoVariants.sort((a, b) => {
    const hDiff = (b.heightPx ?? 0) - (a.heightPx ?? 0);
    if (hDiff !== 0) return hDiff;
    return (b.bitrateKbps ?? 0) - (a.bitrateKbps ?? 0);
  });

  const musicObj = asObj(itemStruct.music);
  const musicTitle = asStr(musicObj, 'title');
  const musicAuthor = asStr(musicObj, 'authorName');
  const musicDuration = asNum(musicObj, 'duration');
  const musicPlayUrl = extractRawUrlStrings(musicObj?.playUrl ?? musicObj?.playAddr)
    .map((u) => cleanHttpUrl(u))
    .find((u): u is string => Boolean(u));
  if (musicPlayUrl && !seenUrls.has(musicPlayUrl)) {
    seenUrls.add(musicPlayUrl);
    otherVariants.push({
      id: 'tiktok-audio',
      kind: 'AUDIO',
      url: musicPlayUrl,
      mimeType: 'audio/mpeg',
      qualityLabel: musicTitle || 'Audio Track',
    });
  }

  const variants = [...videoVariants, ...otherVariants];
  const audioMetadata: AudioMetadata | undefined =
    musicTitle || musicAuthor || musicDuration !== undefined
      ? { title: musicTitle, artist: musicAuthor, durationSeconds: musicDuration }
      : undefined;

  const finalTitle = desc || oEmbed?.title || 'TikTok Post';
  if (variants.length === 0) {
    const detail: TikTokOEmbedInfo = {
      title: finalTitle,
      authorName: formattedAuthor,
      authorUrl: oEmbed?.authorUrl,
      thumbnailUrl: thumbnail,
    };
    return {
      ok: false,
      error: {
        type: 'EmptyResult',
        platformId: 'tiktok',
        reason: `Public metadata retrieved${buildSupplementSuffix(detail)}, but no direct downloadable video/image/audio URLs were exposed.`,
      },
    };
  }

  return {
    ok: true,
    platformId: 'tiktok',
    sourceUrl,
    title: finalTitle,
    authorName: formattedAuthor,
    thumbnailUrl: thumbnail,
    variants,
    audioMetadata,
    isCollection,
    limitations: [
      'Public unauthenticated extraction; private posts and protected streams are never bypassed.',
    ],
  };
}

function parseTikTokHtml(
  html: string,
  sourceUrl: string,
  oEmbed?: TikTokOEmbedInfo | null,
  expectedVideoId?: string
): ExtractionResult {
  if (!html.trim()) {
    return {
      ok: false,
      error: { type: 'EmptyResult', platformId: 'tiktok', reason: 'TikTok returned an empty HTML response.' },
    };
  }

  const matchedChallenge = CHALLENGE_MARKERS.find((m) =>
    html.toLowerCase().includes(m.toLowerCase())
  );
  if (matchedChallenge) {
    return {
      ok: false,
      error: {
        type: 'RestrictedContent',
        reason: `TikTok served a public anti-bot/CAPTCHA challenge (${matchedChallenge}; not bypassed).${buildSupplementSuffix(oEmbed)}`,
      },
    };
  }

  const $ = cheerio.load(html);
  const parseDiagnostics: string[] = [];

  const universalJsonText = $('#__UNIVERSAL_DATA_FOR_REHYDRATION__').html()?.trim();
  if (universalJsonText) {
    try {
      const root = JSON.parse(cleanJsonScriptPayload(universalJsonText)) as Record<string, unknown>;
      const scope = asObj(root.__DEFAULT_SCOPE__);
      if (!scope) {
        parseDiagnostics.push('universal_missing_default_scope');
      } else {
        const candidateKeys = ['webapp.video-detail', 'webapp.reflow.video.detail'];
        for (const k of Object.keys(scope)) {
          if (!candidateKeys.includes(k)) {
            const node = asObj(scope[k]);
            if (node?.itemInfo || node?.itemStruct) candidateKeys.push(k);
          }
        }

        let nonZeroStatusCode: number | undefined;
        let nonZeroStatusMsg: string | undefined;

        for (const scopeKey of candidateKeys) {
          const detailNode = asObj(scope[scopeKey]);
          if (!detailNode) continue;
          const statusCode = asNum(detailNode, 'statusCode') ?? 0;
          const itemInfo = asObj(detailNode.itemInfo);
          const itemStruct = asObj(itemInfo?.itemStruct) ?? asObj(detailNode.itemStruct);
          if (itemStruct && statusCode === 0) {
            return extractFromItemStruct(itemStruct, sourceUrl, oEmbed);
          }
          if (statusCode !== 0) {
            nonZeroStatusCode = statusCode;
            nonZeroStatusMsg = asStr(detailNode, 'statusMsg');
            parseDiagnostics.push(`${scopeKey}(statusCode=${statusCode})`);
          } else {
            parseDiagnostics.push(`${scopeKey}(missing_itemStruct)`);
          }
        }

        if (nonZeroStatusCode !== undefined) {
          const base =
            nonZeroStatusCode === 10204
              ? 'TikTok post not found or removed (statusCode=10204).'
              : nonZeroStatusCode === 10216 || nonZeroStatusCode === 10222
                ? `TikTok post is private or restricted (statusCode=${nonZeroStatusCode}).`
                : nonZeroStatusCode === 10221
                  ? 'TikTok post is unavailable in this region or removed (statusCode=10221).'
                  : nonZeroStatusMsg || `TikTok post unavailable or restricted (statusCode=${nonZeroStatusCode}).`;
          return {
            ok: false,
            error: {
              type: 'RestrictedContent',
              reason: `${base}${buildSupplementSuffix(oEmbed)}`,
            },
          };
        }
      }
    } catch {
      parseDiagnostics.push('universal_json_parse_failed');
    }
  } else {
    parseDiagnostics.push('no_universal_hydration_script');
  }

  const sigiJsonText = $('#SIGI_STATE').html()?.trim();
  if (sigiJsonText) {
    try {
      const sigiRoot = JSON.parse(cleanJsonScriptPayload(sigiJsonText)) as Record<string, unknown>;
      const itemModule = asObj(sigiRoot.ItemModule);
      const matchedItem =
        (expectedVideoId ? asObj(itemModule?.[expectedVideoId]) : null) ||
        (itemModule ? asObj(Object.values(itemModule)[0]) : null);
      if (matchedItem) {
        return extractFromItemStruct(matchedItem, sourceUrl, oEmbed);
      }
      parseDiagnostics.push('sigi_present_without_itemModule');
    } catch {
      parseDiagnostics.push('sigi_json_parse_failed');
    }
  }

  const nextJsonText = $('#__NEXT_DATA__').html()?.trim();
  if (nextJsonText) {
    try {
      const nextRoot = JSON.parse(cleanJsonScriptPayload(nextJsonText)) as Record<string, unknown>;
      const pageProps = asObj(asObj(nextRoot.props)?.pageProps);
      const itemInfo = asObj(pageProps?.itemInfo);
      const nextItemStruct = asObj(itemInfo?.itemStruct) ?? asObj(pageProps?.itemStruct);
      if (nextItemStruct) {
        return extractFromItemStruct(nextItemStruct, sourceUrl, oEmbed);
      }
      parseDiagnostics.push('next_data_without_itemStruct');
    } catch {
      parseDiagnostics.push('next_data_parse_failed');
    }
  }

  const ogTitle = $('meta[property="og:title"]').attr('content')?.trim() || undefined;
  const ogDesc = $('meta[property="og:description"]').attr('content')?.trim() || undefined;
  const ogThumb = cleanHttpUrl($('meta[property="og:image"]').attr('content')) || undefined;
  const ogVideo =
    cleanHttpUrl($('meta[property="og:video:secure_url"]').attr('content')) ||
    cleanHttpUrl($('meta[property="og:video"]').attr('content'));

  if (ogVideo) {
    return {
      ok: true,
      platformId: 'tiktok',
      sourceUrl,
      title: oEmbed?.title || ogTitle || ogDesc || 'TikTok Video',
      authorName: oEmbed?.authorName,
      thumbnailUrl: ogThumb || oEmbed?.thumbnailUrl,
      variants: [
        {
          id: 'tiktok-og-video',
          kind: 'VIDEO',
          url: ogVideo,
          mimeType: 'video/mp4',
          qualityLabel: 'Public Stream',
        },
      ],
      limitations: ['Extracted from public OpenGraph tags; multi-bitrate streams unavailable.'],
    };
  }

  const isMinimalJsShell =
    html.length < 4096 &&
    parseDiagnostics.includes('no_universal_hydration_script') &&
    (html.toLowerCase().includes('<noscript') || !html.toLowerCase().includes('og:title'));

  const diagNote = parseDiagnostics.join(', ') || 'no_stream_fields';
  const metaDesc: TikTokOEmbedInfo | null =
    oEmbed || (ogTitle || ogThumb ? { title: ogTitle || ogDesc, thumbnailUrl: ogThumb } : null);

  const reason = metaDesc
    ? `TikTok public metadata resolved${buildSupplementSuffix(metaDesc)}, but no directly accessible video/image stream URL was exposed (${diagNote}).`
    : isMinimalJsShell
      ? `TikTok returned a lightweight JS shell without server-rendered post metadata (${diagNote}).`
      : `No downloadable public TikTok media metadata was found on this page (${diagNote}).`;

  return {
    ok: false,
    error: { type: 'EmptyResult', platformId: 'tiktok', reason },
  };
}

async function resolveTikTokShortlink(
  shortUrl: string,
  cookieJar: EphemeralCookieJar
): Promise<{ ok: true; targetUrl: string } | { ok: false; result: ExtractionResult }> {
  let currentUrl = shortUrl;
  for (let hops = 0; hops < 6; hops++) {
    let parsedUri: URL;
    try {
      parsedUri = new URL(currentUrl);
    } catch {
      return {
        ok: false,
        result: { ok: false, error: { type: 'InvalidUrl', rawUrl: currentUrl } },
      };
    }

    if (!TikTokUrlParser.isAllowedTikTokHost(parsedUri.hostname)) {
      return {
        ok: false,
        result: {
          ok: false,
          error: {
            type: 'RestrictedContent',
            reason: `Redirect left official TikTok domains (${parsedUri.hostname}).`,
          },
        },
      };
    }

    const cookieHeader = cookieJar.headerValue();
    const resp = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': DESKTOP_BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      signal: AbortSignal.timeout(12000),
    });
    cookieJar.absorb(resp.headers);

    let nextLocation: string | null = null;
    if (resp.status >= 300 && resp.status < 400) {
      nextLocation = resp.headers.get('location');
    } else if (resp.status === 401 || resp.status === 403 || resp.status === 451) {
      return {
        ok: false,
        result: {
          ok: false,
          error: {
            type: 'RestrictedContent',
            reason: `TikTok shortlink access was restricted (HTTP ${resp.status}).`,
          },
        },
      };
    } else if (!resp.ok) {
      return {
        ok: false,
        result: {
          ok: false,
          error: {
            type: 'NetworkFailure',
            message: `Shortlink resolution failed with HTTP ${resp.status}`,
            statusCode: resp.status,
          },
        },
      };
    } else {
      const ct = resp.headers.get('content-type') || '';
      if (ct.toLowerCase().includes('html')) {
        const html = await resp.text();
        const $ = cheerio.load(html);
        const refreshContent = $('meta[http-equiv="refresh" i]').attr('content');
        const refreshMatch = refreshContent?.match(/url\s*=\s*['"]?([^'";\s]+)/i);
        nextLocation =
          refreshMatch?.[1] ||
          $('link[rel="canonical"]').attr('href')?.trim() ||
          $('meta[property="og:url"]').attr('content')?.trim() ||
          null;
        if (nextLocation === currentUrl) nextLocation = null;
      }
    }

    if (!nextLocation) {
      return { ok: true, targetUrl: currentUrl };
    }

    const resolvedTarget = new URL(nextLocation, currentUrl).toString();
    const targetUri = new URL(resolvedTarget);
    if (!TikTokUrlParser.isAllowedTikTokHost(targetUri.hostname)) {
      return {
        ok: false,
        result: {
          ok: false,
          error: {
            type: 'RestrictedContent',
            reason: `Blocked unsafe redirect to non-TikTok domain: ${targetUri.hostname}`,
          },
        },
      };
    }
    currentUrl = resolvedTarget;
  }

  return {
    ok: false,
    result: {
      ok: false,
      error: {
        type: 'NetworkFailure',
        message: 'Too many redirects while resolving TikTok shortlink',
      },
    },
  };
}

async function fetchPublicOEmbed(canonicalUrl: string): Promise<TikTokOEmbedInfo | null> {
  try {
    const oEmbedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(canonicalUrl)}`;
    const resp = await fetch(oEmbedUrl, {
      headers: {
        'User-Agent': DESKTOP_BROWSER_UA,
        Accept: 'application/json,text/plain;q=0.8,*/*;q=0.5',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as Record<string, unknown>;
    const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : undefined;
    const authorName =
      typeof data.author_name === 'string' && data.author_name.trim()
        ? data.author_name.trim()
        : undefined;
    const authorUrl =
      typeof data.author_url === 'string' && data.author_url.trim()
        ? data.author_url.trim()
        : undefined;
    const thumbnailUrl = cleanHttpUrl(data.thumbnail_url) || undefined;
    if (!title && !authorName && !thumbnailUrl) return null;
    return { title, authorName, authorUrl, thumbnailUrl };
  } catch {
    return null;
  }
}

async function extractTikTok(rawUrl: string): Promise<ExtractionResult> {
  const initialParse = TikTokUrlParser.inspect(rawUrl);
  if (!initialParse.isValid || !initialParse.normalizedUrl) {
    return {
      ok: false,
      error: { type: 'InvalidUrl', rawUrl: initialParse.rejectionReason || rawUrl },
    };
  }

  const cookieJar = new EphemeralCookieJar();
  let targetUrl = initialParse.normalizedUrl;
  let targetVideoId = initialParse.videoId;

  if (initialParse.kind === 'SHORTLINK') {
    const resolved = await resolveTikTokShortlink(targetUrl, cookieJar);
    if (!resolved.ok) return resolved.result;
    const reparsed = TikTokUrlParser.inspect(resolved.targetUrl);
    if (!reparsed.isValid || !reparsed.normalizedUrl || reparsed.kind === 'SHORTLINK') {
      const host = TikTokUrlParser.inspect(resolved.targetUrl).host || 'tiktok.com';
      if (resolved.targetUrl.toLowerCase().includes('/login')) {
        return {
          ok: false,
          error: {
            type: 'RestrictedContent',
            reason: `TikTok shortlink redirected to a login wall on ${host} (private/restricted content is never bypassed).`,
          },
        };
      }
      return {
        ok: false,
        error: {
          type: 'EmptyResult',
          platformId: 'tiktok',
          reason: `TikTok shortlink resolved to a non-video page on ${host}.`,
        },
      };
    }
    targetUrl = reparsed.normalizedUrl;
    targetVideoId = reparsed.videoId;
  }

  try {
    const cookieHeader = cookieJar.headerValue();
    const resp = await fetch(targetUrl, {
      headers: {
        'User-Agent': DESKTOP_BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
        Referer: 'https://www.tiktok.com/',
        'Upgrade-Insecure-Requests': '1',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      signal: AbortSignal.timeout(15000),
    });
    cookieJar.absorb(resp.headers);

    if (resp.status === 401 || resp.status === 403 || resp.status === 451) {
      const oEmbed = await fetchPublicOEmbed(targetUrl);
      if (oEmbed) {
        return {
          ok: false,
          error: {
            type: 'RestrictedContent',
            reason: `Public page restricted (HTTP ${resp.status}), though oEmbed resolved "${oEmbed.title || 'post'}" by ${oEmbed.authorName || 'creator'}.`,
          },
        };
      }
      return {
        ok: false,
        error: {
          type: 'RestrictedContent',
          reason: `Platform returned HTTP ${resp.status} (private, auth-gated, or geo/policy restricted).`,
        },
      };
    }

    if (!resp.ok) {
      return {
        ok: false,
        error: {
          type: 'NetworkFailure',
          message: `Server responded with HTTP ${resp.status}`,
          statusCode: resp.status,
        },
      };
    }

    const html = await resp.text();
    const finalUrl = resp.url || targetUrl;
    const initialParsed = parseTikTokHtml(html, finalUrl, null, targetVideoId);
    if (initialParsed.ok) return initialParsed;

    const isRestricted = initialParsed.error.type === 'RestrictedContent';
    const oEmbed = await fetchPublicOEmbed(targetUrl);

    if (!isRestricted) {
      try {
        const mobileCookie = cookieJar.headerValue();
        const mobileResp = await fetch(targetUrl, {
          headers: {
            'User-Agent': MOBILE_BROWSER_UA,
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
            Referer: 'https://www.tiktok.com/',
            ...(mobileCookie ? { Cookie: mobileCookie } : {}),
          },
          signal: AbortSignal.timeout(12000),
        });
        if (mobileResp.ok) {
          const mobileHtml = await mobileResp.text();
          const mobileParsed = parseTikTokHtml(
            mobileHtml,
            mobileResp.url || targetUrl,
            oEmbed,
            targetVideoId
          );
          if (mobileParsed.ok) return mobileParsed;
        }
      } catch {
        // ignore mobile retry failure
      }
    }

    if (oEmbed) {
      return parseTikTokHtml(html, finalUrl, oEmbed, targetVideoId);
    }

    return initialParsed;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Platform connection failed';
    if (message.toLowerCase().includes('timeout') || message.toLowerCase().includes('abort')) {
      return { ok: false, error: { type: 'Timeout', message } };
    }
    return { ok: false, error: { type: 'NetworkFailure', message } };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/probe', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    if (!rawUrl.trim()) {
      res.status(400).json({ ok: false, errorMessage: 'Missing url parameter' });
      return;
    }
    const outcome = await probeDirectUrl(rawUrl);
    res.json(outcome);
  });

  app.post('/api/extract/tiktok', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    if (!rawUrl.trim()) {
      res.status(400).json({
        ok: false,
        error: { type: 'InvalidUrl', rawUrl: '', errorKey: 'EMPTY' },
      });
      return;
    }
    const result = await extractTikTok(rawUrl);
    res.json(result);
  });

  app.get('/api/download', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const requestedName = typeof req.query.filename === 'string' ? req.query.filename : '';
    try {
      const targetUrl = await assertPublicHttpUrl(rawUrl);
      const isTikTokCdn = TikTokUrlParser.isTrustedTikTokMediaHost(targetUrl.hostname);
      const upstream = await fetch(targetUrl.toString(), {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': isTikTokCdn ? DESKTOP_BROWSER_UA : DIRECT_USER_AGENT,
          ...(isTikTokCdn ? { Referer: 'https://www.tiktok.com/' } : {}),
        },
        signal: AbortSignal.timeout(60000),
      });

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({
          error: `Upstream server responded with HTTP ${upstream.status}`,
        });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const contentLength = upstream.headers.get('content-length');
      const acceptRanges = upstream.headers.get('accept-ranges');
      const etag = upstream.headers.get('etag');
      const resolvedFilename =
        requestedName.trim() ||
        DirectUrlMetadataParser.resolveFilename(
          upstream.url || targetUrl.toString(),
          upstream.headers.get('content-disposition'),
          cleanMimeType(contentType)
        );

      res.setHeader('Content-Type', contentType);
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      if (etag) res.setHeader('ETag', etag);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${DirectUrlMetadataParser.sanitizeFileName(resolvedFilename)}"`
      );

      const nodeStream = Readable.fromWeb(upstream.body as unknown as import('stream/web').ReadableStream);
      req.on('close', () => {
        nodeStream.destroy();
      });
      nodeStream.pipe(res);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to stream download',
      });
    }
  });

  app.get('/api/proxy-thumbnail', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    try {
      const targetUrl = await assertPublicHttpUrl(rawUrl);
      const isTikTokCdn = TikTokUrlParser.isTrustedTikTokMediaHost(targetUrl.hostname);
      const upstream = await fetch(targetUrl.toString(), {
        headers: {
          'User-Agent': DESKTOP_BROWSER_UA,
          ...(isTikTokCdn ? { Referer: 'https://www.tiktok.com/' } : {}),
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const len = Number(upstream.headers.get('content-length') ?? 0);
      if (len > 2 * 1024 * 1024) {
        res.status(413).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength > 2 * 1024 * 1024) {
        res.status(413).end();
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buf);
    } catch {
      res.status(404).end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log('CUYAX server listening on http://0.0.0.0:3000');
  });
}

startServer();
