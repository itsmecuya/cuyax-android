/**
 * URL Utilities for CUYAX Media Downloader
 * Handles URL extraction, protocol normalization, and tracker parameter stripping.
 */

import { firstHttpUrl, parseShareText } from "./shareLink.js";

/**
 * Extracts a clean URL from an input string (which may contain share text, comments, etc.)
 * and normalizes the protocol. Cloud-drive captions keep their extraction code.
 * @param {string} text - Raw input text or URL
 * @returns {string} Clean normalized URL
 */
export function extractCleanUrl(text) {
  if (!text || typeof text !== "string") return "";
  const share = parseShareText(text);
  if (share) return share.url;

  const first = firstHttpUrl(text);
  let clean = first || text.trim();

  if (!clean) return "";

  // Ensure it has a protocol if missing
  if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
    clean = "https://" + clean;
  }

  return cleanUrl(clean);
}

/**
 * Backwards-compatible alias for extractCleanUrl.
 */
export function getCleanUrl(text) {
  return extractCleanUrl(text);
}

/**
 * Strips tracking parameters and normalizes URL trailing slashes.
 * @param {string} url - Target URL to clean
 * @returns {string} Sanitized URL
 */
export function cleanUrl(url) {
  if (!url) return "";
  try {
    const u = new URL(url);
    const trackerParams = [
      "igsh",
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "s",
      "t",
      "si",
      "feature",
    ];

    trackerParams.forEach((p) => u.searchParams.delete(p));

    if (u.hostname.includes("tiktok.com") || u.hostname.includes("tt.site")) {
      u.search = ""; // TikTok tracking parameters
    } else if (
      u.hostname.includes("youtube.com") ||
      u.hostname.includes("youtu.be")
    ) {
      const shortsMatch = u.pathname.match(/\/shorts\/([^"&?/\s]{11})/i);
      if (shortsMatch) {
        return `https://www.youtube.com/watch?v=${shortsMatch[1]}`;
      }
      if (u.hostname.includes("youtube.com") && u.searchParams.has("v")) {
        const v = u.searchParams.get("v");
        u.search = "";
        u.searchParams.set("v", v);
      }
    } else if (
      u.hostname.includes("xiaohongshu.com") ||
      u.hostname.includes("rednote.com") ||
      u.hostname.includes("xhslink.com") ||
      u.hostname.includes("xhslink.cn")
    ) {
      // Keep xsec_token for Xiaohongshu / RedNote security validation
    } else if (u.hostname.includes("bilibili.com") || u.hostname.includes("bilibili.tv")) {
      // biar multi video ga fallback mulu ke 1 download
      const part = u.searchParams.get("p");
      u.search = "";
      if (part) u.searchParams.set("p", part);
    } else if (
      u.hostname.includes("terabox") ||
      u.hostname.includes("1024tera") ||
      u.hostname.includes("nephobox") ||
      u.hostname.includes("4funbox") ||
      u.hostname.includes("mirrobox") ||
      u.hostname.includes("momerybox") ||
      u.hostname.includes("tibibox")
    ) {
      // Keep query parameters (e.g. surl) for TeraBox
    } else if (!u.hostname.includes("facebook.com")) {
      if (!u.searchParams.has("id") && !u.searchParams.has("story_fbid")) {
        u.search = "";
      }
    }

    return u.href.replace(/\/$/, "");
  } catch (e) {
    return url.split("?")[0].replace(/\/$/, "");
  }
}

export const SUPPORTED_PLATFORM_RULES = [
  { key: "tiktok", name: "TikTok", test: (u) => /(?:^|\.)(?:tiktok\.com|tt\.site)$/i.test(u.hostname) || u.hostname.includes("tiktok.com") },
  { key: "instagram", name: "Instagram", test: (u) => /(?:^|\.)(?:instagram\.com|instagr\.am|ddinstagram\.com)$/i.test(u.hostname) },
  { key: "youtube", name: "YouTube", test: (u) => /(?:^|\.)(?:youtube\.com|youtu\.be)$/i.test(u.hostname) },
  { key: "twitter", name: "Twitter / X", test: (u) => /(?:^|\.)(?:twitter\.com|x\.com|t\.co|fxtwitter\.com|vxtwitter\.com|fixupx\.com)$/i.test(u.hostname) },
  { key: "spotify", name: "Spotify", test: (u) => /(?:^|\.)spotify\.com$/i.test(u.hostname) },
  { key: "bilibili", name: "Bilibili", test: (u) => /(?:^|\.)(?:bilibili\.com|b23\.tv|bili\.im|bilibili\.tv)$/i.test(u.hostname) },
  { key: "douyin", name: "Douyin", test: (u) => /(?:^|\.)(?:douyin\.com|iesdouyin\.com)$/i.test(u.hostname) },
  { key: "rednote", name: "RedNote", test: (u) => /(?:^|\.)(?:xiaohongshu\.com|rednote\.com|xhslink\.com|xhslink\.cn)$/i.test(u.hostname) },
  { key: "threads", name: "Threads", test: (u) => /(?:^|\.)(?:threads\.net|threads\.com)$/i.test(u.hostname) },
  { key: "pinterest", name: "Pinterest", test: (u) => /(?:^|\.)(?:pinterest\.[a-z.]+|pin\.it)$/i.test(u.hostname) },
  { key: "applemusic", name: "Apple Music", test: (u) => /(?:^|\.)music\.apple\.com$/i.test(u.hostname) },
  { key: "facebook", name: "Facebook", test: (u) => /(?:^|\.)(?:facebook\.com|fb\.watch|fb\.com)$/i.test(u.hostname) },
  { key: "bandcamp", name: "Bandcamp", test: (u) => /(?:^|\.)bandcamp\.com$/i.test(u.hostname) },
  { key: "pixiv", name: "Pixiv", test: (u) => /(?:^|\.)pixiv\.net$/i.test(u.hostname) },
  { key: "reddit", name: "Reddit", test: (u) => /(?:^|\.)(?:reddit\.com|redd\.it)$/i.test(u.hostname) },
  {
    key: "terabox",
    name: "TeraBox",
    test: (u) =>
      /(?:terabox|1024tera|nephobox|4funbox|mirrobox|momerybox|tibibox)/i.test(
        u.hostname,
      ),
  },
  { key: "soundcloud", name: "SoundCloud", test: (u) => /(?:^|\.)(?:soundcloud\.com|on\.soundcloud\.com)$/i.test(u.hostname) },
  { key: "weibo", name: "Weibo", test: (u) => /(?:^|\.)(?:weibo\.com|weibo\.cn)$/i.test(u.hostname) },
];

/**
 * Identifies which of CUYAX's 18 supported platforms owns a URL.
 * @param {string} rawUrl
 * @returns {{ key: string, name: string, url: string } | null}
 */
export function detectSupportedPlatform(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  let normalized = rawUrl.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }
  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  for (const rule of SUPPORTED_PLATFORM_RULES) {
    if (rule.test(parsed)) {
      return { key: rule.key, name: rule.name, url: parsed.href };
    }
  }
  return null;
}

export function isSupportedPlatformUrl(rawUrl) {
  return Boolean(detectSupportedPlatform(rawUrl));
}

