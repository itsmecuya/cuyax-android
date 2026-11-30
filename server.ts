import express, { type Request, type Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";
import * as cheerio from "cheerio";
import { TikTokUrlParser } from "./src/core/tiktokUrlParser.ts";
import { DirectUrlMetadataParser } from "./src/core/downloadPowerPolicy.ts";
import type {
  AudioMetadata,
  ExtractionResult,
  MediaVariant
} from "./src/core/urlDetector.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 13; Redmi Note 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const PROBE_UA = "CUYAX-Web/0.1.0 (DirectDownloader)";

const CHALLENGE_MARKERS = [
  "captcha-verify",
  "verify-bar-box",
  "secsdk-captcha",
  "tt_captcha",
  "bytedance-captcha",
  "_wafchallengeid",
  "slardar-waf",
  "Please enable cookies"
];

function isPublicHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes(".")) return null;
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function cleanHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const parsed = isPublicHttpUrl(raw);
  return parsed ? parsed.toString() : null;
}

function cleanJsonScriptPayload(raw: string): string {
  return raw
    .trim()
    .replace(/^\uFEFF/, "")
    .replace(/^<!--/, "")
    .replace(/-->$/, "")
    .trim()
    .replace(/;$/, "")
    .trim();
}

function extractRawUrlStrings(node: unknown): string[] {
  if (!node) return [];
  if (typeof node === "string") return [node];
  if (typeof node !== "object") return [];
  const map = node as Record<string, unknown>;
  const results: string[] = [];
  for (const key of ["UrlList", "urlList", "url_list"]) {
    const arr = map[key];
    if (Array.isArray(arr)) {
      for (const entry of arr) {
        if (typeof entry === "string") results.push(entry);
      }
    }
  }
  for (const key of ["url", "Url", "mainUrl", "backupUrl"]) {
    if (typeof map[key] === "string") results.push(map[key] as string);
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
  if (!info) return "";
  const parts: string[] = [];
  if (info.authorName) parts.push(`by ${info.authorName}`);
  if (info.title) parts.push(`"${info.title.slice(0, 60)}"`);
  return parts.length > 0 ? ` (${parts.join(" — ")})` : "";
}

function buildQualityLabel(height?: number | null, gearName?: string | null, index = 0): string {
  const resLabel = height && height > 0 ? `${height}p` : null;
  const cleanGear = gearName?.trim() || null;
  if (resLabel && cleanGear) return `${resLabel} (${cleanGear})`;
  if (resLabel) return resLabel;
  if (cleanGear) return cleanGear;
  return `Stream ${index + 1}`;
}

function extractFromItemStruct(
  itemStruct: Record<string, unknown>,
  sourceUrl: string,
  oEmbedSupplement?: TikTokOEmbedInfo | null
): ExtractionResult {
  const desc = typeof itemStruct.desc === "string" ? itemStruct.desc.trim() || null : null;
  const authorObj = (itemStruct.author as Record<string, unknown>) || {};
  const uniqueId = typeof authorObj.uniqueId === "string" ? authorObj.uniqueId.trim() || null : null;
  const nickname = typeof authorObj.nickname === "string" ? authorObj.nickname.trim() || null : null;
  const formattedAuthor =
    nickname && uniqueId
      ? `${nickname} (@${uniqueId})`
      : uniqueId
        ? `@${uniqueId}`
        : nickname || oEmbedSupplement?.authorName || null;

  const videoObj = (itemStruct.video as Record<string, unknown>) || null;
  const thumbnail =
    cleanHttpUrl(videoObj?.originCover) ||
    cleanHttpUrl(videoObj?.cover) ||
    cleanHttpUrl(videoObj?.dynamicCover) ||
    oEmbedSupplement?.thumbnailUrl ||
    null;

  const videoVariants: MediaVariant[] = [];
  const otherVariants: MediaVariant[] = [];
  const seenUrls = new Set<string>();

  const imagePost = itemStruct.imagePost as Record<string, unknown> | undefined;
  const imagesList = Array.isArray(imagePost?.images) ? imagePost.images : [];
  let isCollection = false;
  if (imagesList.length > 0) {
    isCollection = imagesList.length > 1;
    imagesList.forEach((imgEntry, idx) => {
      const entry = imgEntry as Record<string, unknown>;
      const container = entry?.imageURL || entry?.displayImage;
      const validUrl = extractRawUrlStrings(container).map(cleanHttpUrl).find(Boolean) || null;
      if (validUrl && !seenUrls.has(validUrl)) {
        seenUrls.add(validUrl);
        const mime = validUrl.toLowerCase().includes(".webp") ? "image/webp" : "image/jpeg";
        otherVariants.push({
          id: `tiktok-img-${idx + 1}`,
          kind: "IMAGE",
          url: validUrl,
          mimeType: mime,
          qualityLabel: `Slide ${idx + 1}`
        });
      }
    });
  }

  const bitrateInfo = Array.isArray(videoObj?.bitrateInfo) ? videoObj.bitrateInfo : [];
  bitrateInfo.forEach((entryRaw, idx) => {
    const entry = entryRaw as Record<string, unknown>;
    const playAddrNode = (entry?.PlayAddr || entry?.playAddr) as Record<string, unknown> | undefined;
    const streamUrl = extractRawUrlStrings(playAddrNode).map(cleanHttpUrl).find(Boolean) || null;
    if (streamUrl && !seenUrls.has(streamUrl)) {
      seenUrls.add(streamUrl);
      const width = Number(playAddrNode?.Width ?? playAddrNode?.width ?? videoObj?.width) || null;
      const height = Number(playAddrNode?.Height ?? playAddrNode?.height ?? videoObj?.height) || null;
      const dataSize = Number(playAddrNode?.DataSize ?? playAddrNode?.dataSize) || null;
      const bitrateBps = Number(entry?.Bitrate ?? entry?.bitrate) || null;
      const gearName = (entry?.GearName ?? entry?.gearName) as string | undefined;
      videoVariants.push({
        id: `tiktok-vid-${idx}`,
        kind: "VIDEO",
        url: streamUrl,
        mimeType: "video/mp4",
        qualityLabel: buildQualityLabel(height, gearName, idx),
        widthPx: width,
        heightPx: height,
        bitrateKbps: bitrateBps ? Math.floor(bitrateBps / 1000) : null,
        estimatedSizeBytes: dataSize
      });
    }
  });

  if (videoVariants.length === 0 && videoObj) {
    const width = Number(videoObj.width) || null;
    const height = Number(videoObj.height) || null;
    const primaryLabel = height ? `${height}p` : "Standard";

    const playRaw = videoObj.playAddr ?? videoObj.PlayAddr;
    const playUrl = extractRawUrlStrings(playRaw).map(cleanHttpUrl).find(Boolean) || null;
    if (playUrl && !seenUrls.has(playUrl)) {
      seenUrls.add(playUrl);
      const playObj = typeof playRaw === "object" && playRaw ? (playRaw as Record<string, unknown>) : null;
      videoVariants.push({
        id: "tiktok-play",
        kind: "VIDEO",
        url: playUrl,
        mimeType: "video/mp4",
        qualityLabel: primaryLabel,
        widthPx: width,
        heightPx: height,
        estimatedSizeBytes: Number(playObj?.DataSize ?? playObj?.dataSize) || null
      });
    }

    const dlRaw = videoObj.downloadAddr ?? videoObj.DownloadAddr;
    const downloadUrl = extractRawUrlStrings(dlRaw).map(cleanHttpUrl).find(Boolean) || null;
    if (downloadUrl && !seenUrls.has(downloadUrl)) {
      seenUrls.add(downloadUrl);
      const dlObj = typeof dlRaw === "object" && dlRaw ? (dlRaw as Record<string, unknown>) : null;
      videoVariants.push({
        id: "tiktok-download",
        kind: "VIDEO",
        url: downloadUrl,
        mimeType: "video/mp4",
        qualityLabel: `${primaryLabel} (Download)`,
        widthPx: width,
        heightPx: height,
        estimatedSizeBytes: Number(dlObj?.DataSize ?? dlObj?.dataSize) || null
      });
    }
  }

  videoVariants.sort((a, b) => {
    const hDiff = (b.heightPx ?? 0) - (a.heightPx ?? 0);
    if (hDiff !== 0) return hDiff;
    return (b.bitrateKbps ?? 0) - (a.bitrateKbps ?? 0);
  });

  const musicObj = itemStruct.music as Record<string, unknown> | undefined;
  const musicTitle = typeof musicObj?.title === "string" ? musicObj.title.trim() || null : null;
  const musicAuthor =
    typeof musicObj?.authorName === "string" ? musicObj.authorName.trim() || null : null;
  const musicDuration = Number(musicObj?.duration) || null;
  const musicPlayUrl =
    extractRawUrlStrings(musicObj?.playUrl ?? musicObj?.playAddr)
      .map(cleanHttpUrl)
      .find(Boolean) || null;

  if (musicPlayUrl && !seenUrls.has(musicPlayUrl)) {
    seenUrls.add(musicPlayUrl);
    otherVariants.push({
      id: "tiktok-audio",
      kind: "AUDIO",
      url: musicPlayUrl,
      mimeType: "audio/mpeg",
      qualityLabel: musicTitle || "Audio Track"
    });
  }

  const variants = [...videoVariants, ...otherVariants];
  const audioMetadata: AudioMetadata | null =
    musicTitle || musicAuthor || musicDuration
      ? { title: musicTitle, artist: musicAuthor, durationSeconds: musicDuration }
      : null;

  const finalTitle = desc || oEmbedSupplement?.title || "TikTok Post";
  if (variants.length === 0) {
    const suffix = buildSupplementSuffix({
      title: finalTitle,
      authorName: formattedAuthor ?? undefined,
      thumbnailUrl: thumbnail ?? undefined
    });
    return {
      ok: false,
      errorType: "EmptyResult",
      platformId: "tiktok",
      message: `Public metadata retrieved${suffix}, but no direct downloadable video/image/audio URLs were exposed.`
    };
  }

  return {
    ok: true,
    platformId: "tiktok",
    sourceUrl,
    title: finalTitle,
    authorName: formattedAuthor,
    thumbnailUrl: thumbnail,
    variants,
    audioMetadata,
    isCollection,
    limitations: [
      "Public unauthenticated extraction; private posts and protected streams are never bypassed."
    ]
  };
}

function parseTikTokHtml(
  html: string,
  sourceUrl: string,
  oEmbedSupplement?: TikTokOEmbedInfo | null,
  expectedVideoId?: string
): ExtractionResult {
  if (!html.trim()) {
    return {
      ok: false,
      errorType: "EmptyResult",
      platformId: "tiktok",
      message: "TikTok returned an empty HTML response."
    };
  }

  const lowerHtml = html.toLowerCase();
  const matchedChallenge = CHALLENGE_MARKERS.find((m) => lowerHtml.includes(m.toLowerCase()));
  if (matchedChallenge) {
    return {
      ok: false,
      errorType: "RestrictedContent",
      platformId: "tiktok",
      message: `TikTok served a public anti-bot/CAPTCHA challenge (${matchedChallenge}; not bypassed).${buildSupplementSuffix(oEmbedSupplement)}`
    };
  }

  const $ = cheerio.load(html);
  const diagnostics: string[] = [];

  const universalText = $("#__UNIVERSAL_DATA_FOR_REHYDRATION__").html()?.trim();
  if (universalText) {
    try {
      const root = JSON.parse(cleanJsonScriptPayload(universalText)) as Record<string, unknown>;
      const scope = root.__DEFAULT_SCOPE__ as Record<string, unknown> | undefined;
      if (scope) {
        const candidateKeys = ["webapp.video-detail", "webapp.reflow.video.detail"];
        for (const key of Object.keys(scope)) {
          if (!candidateKeys.includes(key)) {
            const node = scope[key] as Record<string, unknown> | undefined;
            if (node?.itemInfo || node?.itemStruct) candidateKeys.push(key);
          }
        }
        let nonZeroStatusCode: number | null = null;
        let nonZeroStatusMsg: string | null = null;

        for (const key of candidateKeys) {
          const detailNode = scope[key] as Record<string, unknown> | undefined;
          if (!detailNode) continue;
          const statusCode = Number(detailNode.statusCode ?? 0);
          const itemInfo = detailNode.itemInfo as Record<string, unknown> | undefined;
          const itemStruct = (itemInfo?.itemStruct || detailNode.itemStruct) as
            | Record<string, unknown>
            | undefined;

          if (itemStruct && statusCode === 0) {
            return extractFromItemStruct(itemStruct, sourceUrl, oEmbedSupplement);
          }
          if (statusCode !== 0) {
            nonZeroStatusCode = statusCode;
            nonZeroStatusMsg =
              typeof detailNode.statusMsg === "string" ? detailNode.statusMsg : null;
            diagnostics.push(`${key}(statusCode=${statusCode})`);
          } else {
            diagnostics.push(`${key}(missing_itemStruct)`);
          }
        }

        if (nonZeroStatusCode !== null) {
          const base =
            nonZeroStatusCode === 10204
              ? "TikTok post not found or removed (statusCode=10204)."
              : nonZeroStatusCode === 10216 || nonZeroStatusCode === 10222
                ? `TikTok post is private or restricted (statusCode=${nonZeroStatusCode}).`
                : nonZeroStatusCode === 10221
                  ? "TikTok post is unavailable in this region or removed (statusCode=10221)."
                  : nonZeroStatusMsg ||
                    `TikTok post unavailable or restricted (statusCode=${nonZeroStatusCode}).`;
          return {
            ok: false,
            errorType: "RestrictedContent",
            platformId: "tiktok",
            message: `${base}${buildSupplementSuffix(oEmbedSupplement)}`
          };
        }
      } else {
        diagnostics.push("universal_missing_default_scope");
      }
    } catch {
      diagnostics.push("universal_json_parse_failed");
    }
  } else {
    diagnostics.push("no_universal_hydration_script");
  }

  const sigiText = $("#SIGI_STATE").html()?.trim();
  if (sigiText) {
    try {
      const sigiRoot = JSON.parse(cleanJsonScriptPayload(sigiText)) as Record<string, unknown>;
      const itemModule = sigiRoot.ItemModule as Record<string, Record<string, unknown>> | undefined;
      const matchedItem =
        (expectedVideoId && itemModule?.[expectedVideoId]) ||
        (itemModule ? Object.values(itemModule)[0] : undefined);
      if (matchedItem) {
        return extractFromItemStruct(matchedItem, sourceUrl, oEmbedSupplement);
      }
      diagnostics.push("sigi_present_without_itemModule");
    } catch {
      diagnostics.push("sigi_parse_failed");
    }
  }

  const nextText = $("#__NEXT_DATA__").html()?.trim();
  if (nextText) {
    try {
      const nextRoot = JSON.parse(cleanJsonScriptPayload(nextText)) as Record<string, unknown>;
      const props = nextRoot.props as Record<string, unknown> | undefined;
      const pageProps = props?.pageProps as Record<string, unknown> | undefined;
      const itemInfo = pageProps?.itemInfo as Record<string, unknown> | undefined;
      const itemStruct = (itemInfo?.itemStruct || pageProps?.itemStruct) as
        | Record<string, unknown>
        | undefined;
      if (itemStruct) {
        return extractFromItemStruct(itemStruct, sourceUrl, oEmbedSupplement);
      }
      diagnostics.push("next_data_without_itemStruct");
    } catch {
      diagnostics.push("next_data_parse_failed");
    }
  }

  const ogTitle = $('meta[property="og:title"]').attr("content")?.trim() || undefined;
  const ogDesc = $('meta[property="og:description"]').attr("content")?.trim() || undefined;
  const ogThumb = cleanHttpUrl($('meta[property="og:image"]').attr("content")) || undefined;
  const ogVideo =
    cleanHttpUrl($('meta[property="og:video:secure_url"]').attr("content")) ||
    cleanHttpUrl($('meta[property="og:video"]').attr("content"));

  if (ogVideo) {
    return {
      ok: true,
      platformId: "tiktok",
      sourceUrl,
      title: oEmbedSupplement?.title || ogTitle || ogDesc || "TikTok Video",
      authorName: oEmbedSupplement?.authorName || null,
      thumbnailUrl: ogThumb || oEmbedSupplement?.thumbnailUrl || null,
      variants: [
        {
          id: "tiktok-og-video",
          kind: "VIDEO",
          url: ogVideo,
          mimeType: "video/mp4",
          qualityLabel: "Public Stream"
        }
      ],
      isCollection: false,
      limitations: [
        "Extracted from public OpenGraph tags; multi-bitrate streams unavailable."
      ]
    };
  }

  const metaDesc: TikTokOEmbedInfo | null =
    oEmbedSupplement ||
    (ogTitle || ogThumb ? { title: ogTitle || ogDesc, thumbnailUrl: ogThumb } : null);
  const diagNote = diagnostics.join(", ") || "no_stream_fields";

  const reason = metaDesc
    ? `TikTok public metadata resolved${buildSupplementSuffix(metaDesc)}, but no directly accessible video/image stream URL was exposed (${diagNote}).`
    : html.length < 4096 && diagnostics.includes("no_universal_hydration_script")
      ? `TikTok returned a lightweight JS shell without server-rendered post metadata (${diagNote}).`
      : `No downloadable public TikTok media metadata was found on this page (${diagNote}).`;

  return {
    ok: false,
    errorType: "EmptyResult",
    platformId: "tiktok",
    message: reason
  };
}

async function fetchTextWithCookies(
  url: string,
  userAgent: string,
  cookieMap: Map<string, string>
): Promise<{ ok: true; statusCode: number; finalUrl: string; body: string } | { ok: false; statusCode?: number; message: string }> {
  try {
    let currentUrl = url;
    for (let hop = 0; hop < 5; hop++) {
      const cookieHeader = Array.from(cookieMap.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
      const resp = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(12000),
        headers: {
          "User-Agent": userAgent,
          "Accept-Language": "en-US,en;q=0.9,id;q=0.8",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          Referer: "https://www.tiktok.com/",
          ...(cookieHeader ? { Cookie: cookieHeader } : {})
        }
      });

      const setCookies = resp.headers.getSetCookie?.() ?? [];
      for (const rawCookie of setCookies) {
        const pair = rawCookie.split(";")[0];
        const eqIdx = pair.indexOf("=");
        if (eqIdx > 0) {
          cookieMap.set(pair.slice(0, eqIdx).trim(), pair.slice(eqIdx + 1).trim());
        }
      }

      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get("location");
        if (!loc) break;
        const resolved = new URL(loc, currentUrl);
        if (!isPublicHttpUrl(resolved.toString())) {
          return { ok: false, message: "Redirected to unsupported target URL" };
        }
        currentUrl = resolved.toString();
        continue;
      }

      const body = await resp.text();
      if (!resp.ok) {
        return {
          ok: false,
          statusCode: resp.status,
          message: `HTTP ${resp.status} ${resp.statusText}`.trim()
        };
      }
      return { ok: true, statusCode: resp.status, finalUrl: currentUrl, body };
    }
    return { ok: false, message: "Too many redirects" };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Network connection failed"
    };
  }
}

async function fetchTikTokOEmbed(canonicalUrl: string): Promise<TikTokOEmbedInfo | null> {
  try {
    const endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(canonicalUrl)}`;
    const resp = await fetch(endpoint, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": DESKTOP_UA,
        Accept: "application/json"
      }
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as Record<string, unknown>;
    const title = typeof data.title === "string" ? data.title.trim() || undefined : undefined;
    const authorName =
      typeof data.author_name === "string" ? data.author_name.trim() || undefined : undefined;
    const authorUrl =
      typeof data.author_url === "string" ? data.author_url.trim() || undefined : undefined;
    const thumbnailUrl = cleanHttpUrl(data.thumbnail_url) || undefined;
    if (!title && !authorName && !thumbnailUrl) return null;
    return { title, authorName, authorUrl, thumbnailUrl };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // 1. Direct HTTP/HTTPS URL Probe (HEAD + 1-byte Range fallback)
  app.post("/api/probe", async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
    const parsedUrl = isPublicHttpUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({
        ok: false,
        errorMessage: "Invalid or non-public HTTP/HTTPS URL",
        isInvalidUrl: true
      });
      return;
    }

    const normalizedUrl = parsedUrl.toString();

    const buildProbeSuccess = (resp: globalThis.Response, isRangeProbe: boolean) => {
      const resolvedUrl = resp.url || normalizedUrl;
      const contentType = resp.headers.get("content-type")?.split(";")[0]?.trim() || null;
      const contentDisposition = resp.headers.get("content-disposition");
      const contentRange = resp.headers.get("content-range");
      const acceptRanges = resp.headers.get("accept-ranges");

      let contentLength = -1;
      if (resp.status === 206) {
        contentLength = DirectUrlMetadataParser.parseContentRangeTotal(contentRange) ?? -1;
      } else {
        const lenHeader = resp.headers.get("content-length");
        if (lenHeader) {
          const parsedLen = Number.parseInt(lenHeader, 10);
          if (Number.isFinite(parsedLen) && parsedLen >= 0) contentLength = parsedLen;
        }
      }

      const supportsRange =
        resp.status === 206 ||
        (acceptRanges?.toLowerCase() === "bytes") ||
        (isRangeProbe && Boolean(contentRange));

      const suggestedFileName = DirectUrlMetadataParser.resolveFilename(
        resolvedUrl,
        contentDisposition,
        contentType
      );

      return {
        ok: true,
        metadata: {
          requestedUrl: normalizedUrl,
          resolvedUrl,
          suggestedFileName,
          mimeType: contentType,
          contentLengthBytes: contentLength,
          supportsRange,
          eTag: resp.headers.get("etag"),
          lastModified: resp.headers.get("last-modified"),
          httpStatusCode: resp.status
        }
      };
    };

    try {
      const headResp = await fetch(normalizedUrl, {
        method: "HEAD",
        redirect: "follow",
        signal: AbortSignal.timeout(10000),
        headers: { "User-Agent": PROBE_UA }
      });

      if (headResp.ok) {
        const probe = buildProbeSuccess(headResp, false);
        if (probe.metadata.contentLengthBytes >= 0) {
          res.json(probe);
          return;
        }
      }

      const rangeResp = await fetch(normalizedUrl, {
        method: "GET",
        redirect: "follow",
        signal: AbortSignal.timeout(10000),
        headers: {
          "User-Agent": PROBE_UA,
          Range: "bytes=0-0"
        }
      });

      // Consume/cancel body immediately
      await rangeResp.body?.cancel().catch(() => {});

      if (!rangeResp.ok) {
        if (headResp.ok) {
          res.json(buildProbeSuccess(headResp, false));
          return;
        }
        res.json({
          ok: false,
          errorMessage: `Server responded with HTTP ${rangeResp.status}`,
          statusCode: rangeResp.status
        });
        return;
      }

      res.json(buildProbeSuccess(rangeResp, true));
    } catch (err) {
      res.json({
        ok: false,
        errorMessage: err instanceof Error ? err.message : "Unable to connect to server"
      });
    }
  });

  // 2. TikTok Public Extraction Endpoint
  app.post("/api/extract/tiktok", async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
    const parsed = TikTokUrlParser.inspect(rawUrl);
    if (!parsed.isValid || !parsed.normalizedUrl) {
      res.json({
        ok: false,
        errorType: "InvalidUrl",
        message: parsed.rejectionReason || rawUrl
      } satisfies ExtractionResult);
      return;
    }

    const cookieMap = new Map<string, string>();
    let targetUrl = parsed.normalizedUrl;
    let targetVideoId = parsed.videoId;

    if (parsed.kind === "SHORTLINK") {
      const redirectProbe = await fetchTextWithCookies(targetUrl, DESKTOP_UA, cookieMap);
      if (!redirectProbe.ok) {
        res.json({
          ok: false,
          errorType: "NetworkFailure",
          statusCode: redirectProbe.statusCode,
          message: redirectProbe.message
        } satisfies ExtractionResult);
        return;
      }
      const reparsed = TikTokUrlParser.inspect(redirectProbe.finalUrl);
      if (!reparsed.isValid || !reparsed.normalizedUrl || reparsed.kind === "SHORTLINK") {
        const isLogin = redirectProbe.finalUrl.toLowerCase().includes("/login");
        res.json({
          ok: false,
          errorType: isLogin ? "RestrictedContent" : "EmptyResult",
          platformId: "tiktok",
          message: isLogin
            ? "TikTok shortlink redirected to a login wall (private/restricted content is never bypassed)."
            : `TikTok shortlink resolved to a non-video page (${reparsed.rejectionReason || "unsupported path"}).`
        } satisfies ExtractionResult);
        return;
      }
      targetUrl = reparsed.normalizedUrl;
      targetVideoId = reparsed.videoId;

      const initialParsed = parseTikTokHtml(redirectProbe.body, redirectProbe.finalUrl, null, targetVideoId);
      if (initialParsed.ok) {
        res.json(initialParsed);
        return;
      }
    }

    const pageRes = await fetchTextWithCookies(targetUrl, DESKTOP_UA, cookieMap);
    if (!pageRes.ok) {
      const oEmbed = await fetchTikTokOEmbed(targetUrl);
      if (oEmbed) {
        res.json({
          ok: false,
          errorType: "RestrictedContent",
          platformId: "tiktok",
          message: `Public page unavailable (${pageRes.message}), though oEmbed resolved${buildSupplementSuffix(oEmbed)}.`
        } satisfies ExtractionResult);
        return;
      }
      res.json({
        ok: false,
        errorType: "NetworkFailure",
        statusCode: pageRes.statusCode,
        message: pageRes.message
      } satisfies ExtractionResult);
      return;
    }

    const initialParsed = parseTikTokHtml(pageRes.body, pageRes.finalUrl, null, targetVideoId);
    if (initialParsed.ok) {
      res.json(initialParsed);
      return;
    }

    const oEmbed = await fetchTikTokOEmbed(targetUrl);
    if (initialParsed.errorType !== "RestrictedContent") {
      const mobileRes = await fetchTextWithCookies(targetUrl, MOBILE_UA, cookieMap);
      if (mobileRes.ok) {
        const mobileParsed = parseTikTokHtml(
          mobileRes.body,
          mobileRes.finalUrl,
          oEmbed,
          targetVideoId
        );
        if (mobileParsed.ok) {
          res.json(mobileParsed);
          return;
        }
      }
    }

    if (oEmbed) {
      res.json(parseTikTokHtml(pageRes.body, pageRes.finalUrl, oEmbed, targetVideoId));
      return;
    }

    res.json(initialParsed);
  });

  // 3. Streaming Proxy Download Endpoint (avoids browser CORS & preserves TikTok Referer headers)
  app.get("/api/proxy-download", async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const parsedUrl = isPublicHttpUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({ error: "Invalid or non-public URL" });
      return;
    }

    const isTikTokCdn = TikTokUrlParser.isTrustedTikTokMediaHost(parsedUrl.hostname);
    const headers: Record<string, string> = {
      "User-Agent": isTikTokCdn ? DESKTOP_UA : PROBE_UA
    };
    if (isTikTokCdn) {
      headers.Referer = "https://www.tiktok.com/";
    }
    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
      headers.Range = rangeHeader;
    }

    try {
      const upstream = await fetch(parsedUrl.toString(), {
        method: "GET",
        redirect: "follow",
        headers
      });

      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).json({
          error: `Upstream HTTP ${upstream.status} ${upstream.statusText}`.trim()
        });
        return;
      }

      res.status(upstream.status);
      const forwardHeaders = [
        "content-type",
        "content-length",
        "content-range",
        "accept-ranges",
        "etag",
        "last-modified"
      ];
      for (const h of forwardHeaders) {
        const val = upstream.headers.get(h);
        if (val) res.setHeader(h, val);
      }

      if (!upstream.body) {
        res.end();
        return;
      }

      const nodeStream = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
      req.on("close", () => {
        nodeStream.destroy();
      });
      nodeStream.pipe(res);
    } catch (err) {
      if (!res.headersSent) {
        res.status(502).json({
          error: err instanceof Error ? err.message : "Proxy download failed"
        });
      }
    }
  });

  // 4. Proxy Thumbnail Endpoint
  app.get("/api/proxy-thumbnail", async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const parsedUrl = isPublicHttpUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).end();
      return;
    }

    const isTikTokCdn = TikTokUrlParser.isTrustedTikTokMediaHost(parsedUrl.hostname);
    try {
      const upstream = await fetch(parsedUrl.toString(), {
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent": DESKTOP_UA,
          ...(isTikTokCdn ? { Referer: "https://www.tiktok.com/" } : {})
        }
      });
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const contentType = upstream.headers.get("content-type") || "image/jpeg";
      if (!contentType.startsWith("image/")) {
        res.status(415).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > 2 * 1024 * 1024) {
        res.status(413).end();
        return;
      }
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`CUYAX server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
