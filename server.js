import express from "express";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import dns from "node:dns/promises";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const MAX_PROXY_RESPONSE_BYTES = 16 * 1024 * 1024;

export function isPrivateIpv4(ip) {
  const parts = String(ip || "").split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return true; // 0/8, 10/8, 127/8, 224/4+
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 Link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 Private
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0.0/24 IETF, 192.0.2.0/24 TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return true; // 192.88.99.0/24 6to4 Relay
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 Private
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 TEST-NET-3
  return false;
}

function parseIpv6Bytes(ip) {
  let addr = String(ip || "").split("%")[0].trim().toLowerCase();
  if (!addr || net.isIP(addr) !== 6) return null;

  const lastColon = addr.lastIndexOf(":");
  let tailBytes = null;
  if (addr.includes(".")) {
    const ipv4Part = addr.slice(lastColon + 1);
    const octets = ipv4Part.split(".").map((n) => Number(n));
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return null;
    }
    tailBytes = octets;
    addr = addr.slice(0, lastColon);
  }

  const dblIdx = addr.indexOf("::");
  let headGroups = [];
  let tailGroups = [];
  if (dblIdx !== -1) {
    const headRaw = addr.slice(0, dblIdx);
    const tailRaw = addr.slice(dblIdx + 2);
    headGroups = headRaw ? headRaw.split(":") : [];
    tailGroups = tailRaw ? tailRaw.split(":") : [];
  } else {
    headGroups = addr.split(":");
  }

  const totalGroupsTarget = tailBytes ? 6 : 8;
  const zeroFill = totalGroupsTarget - (headGroups.length + tailGroups.length);
  if ((dblIdx === -1 && zeroFill !== 0) || (dblIdx !== -1 && zeroFill < 0)) {
    return null;
  }

  const groups = [...headGroups, ...Array(zeroFill).fill("0"), ...tailGroups];
  if (groups.length !== totalGroupsTarget) return null;

  const out = new Uint8Array(16);
  for (let i = 0; i < groups.length; i++) {
    const val = parseInt(groups[i] || "0", 16);
    if (Number.isNaN(val) || val < 0 || val > 0xffff) return null;
    out[i * 2] = (val >> 8) & 0xff;
    out[i * 2 + 1] = val & 0xff;
  }
  if (tailBytes) {
    out[12] = tailBytes[0];
    out[13] = tailBytes[1];
    out[14] = tailBytes[2];
    out[15] = tailBytes[3];
  }
  return out;
}

function matchesIpv6Prefix(bytes, prefixBytes, prefixBits) {
  const fullBytes = Math.floor(prefixBits / 8);
  const remBits = prefixBits % 8;
  for (let i = 0; i < fullBytes; i++) {
    if (bytes[i] !== prefixBytes[i]) return false;
  }
  if (remBits > 0) {
    const mask = (0xff << (8 - remBits)) & 0xff;
    if ((bytes[fullBytes] & mask) !== (prefixBytes[fullBytes] & mask)) return false;
  }
  return true;
}

export function isPrivateIp(ip) {
  if (!ip || typeof ip !== "string") return true;
  const cleaned = ip.split("%")[0].trim().replace(/^\[|\]$/g, "").toLowerCase();
  const ver = net.isIP(cleaned);
  if (ver === 4) return isPrivateIpv4(cleaned);
  if (ver === 6) {
    const bytes = parseIpv6Bytes(cleaned);
    if (!bytes) return true;

    // IPv4-mapped IPv6 (::ffff:0:0/96)
    const isMapped =
      bytes.slice(0, 10).every((b) => b === 0) &&
      bytes[10] === 0xff &&
      bytes[11] === 0xff;
    if (isMapped) {
      return isPrivateIpv4(`${bytes[12]}.${bytes[13]}.${bytes[14]}.${bytes[15]}`);
    }

    // Explicit IANA special-purpose blocks (defense in depth)
    if (matchesIpv6Prefix(bytes, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 96)) return true; // ::/96
    if (matchesIpv6Prefix(bytes, [0x00, 0x64, 0xff, 0x9b, 0, 0, 0, 0, 0, 0, 0, 0], 96)) return true; // 64:ff9b::/96
    if (matchesIpv6Prefix(bytes, [0x00, 0x64, 0xff, 0x9b, 0x00, 0x01], 48)) return true; // 64:ff9b:1::/48
    if (matchesIpv6Prefix(bytes, [0x01, 0x00, 0, 0, 0, 0, 0, 0], 64)) return true; // 100::/64
    if (matchesIpv6Prefix(bytes, [0x5f, 0x00], 16)) return true; // 5f00::/16

    // Permit only global-unicast 2000::/3 (blocks ULA fc00::/7, link-local fe80::/10, multicast ff00::/8, etc.)
    if ((bytes[0] & 0xe0) !== 0x20) return true;

    // Special-purpose blocks inside 2000::/3:
    if (matchesIpv6Prefix(bytes, [0x20, 0x01, 0x00], 23)) return true; // 2001::/23 (IETF, Teredo, Benchmarking)
    if (matchesIpv6Prefix(bytes, [0x20, 0x01, 0x00, 0x10], 28)) return true; // 2001:10::/28 (ORCHID)
    if (matchesIpv6Prefix(bytes, [0x20, 0x01, 0x00, 0x20], 28)) return true; // 2001:20::/28 (ORCHIDv2)
    if (matchesIpv6Prefix(bytes, [0x20, 0x01, 0x0d, 0xb8], 32)) return true; // 2001:db8::/32 (Documentation)
    if (matchesIpv6Prefix(bytes, [0x20, 0x02], 16)) return true; // 2002::/16 (6to4)
    if (matchesIpv6Prefix(bytes, [0x3f, 0xff, 0x00], 20)) return true; // 3fff::/20 (Documentation RFC 9637)

    return false;
  }
  return true;
}

export async function assertPublicHttpUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed");
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Local or internal hosts are blocked");
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error("Private network addresses are blocked");
    }
    return parsed;
  }

  const resolved = await dns.lookup(host, { all: true });
  if (!resolved || resolved.length === 0) {
    throw new Error(`Could not resolve host: ${host}`);
  }
  for (const entry of resolved) {
    if (isPrivateIp(entry.address)) {
      throw new Error("Host resolved to a private network address");
    }
  }
  return parsed;
}

/**
 * DNS-pinning lookup callback passed into Node http/https requests so the
 * actual socket connection validates and connects only to verified public IPs.
 */
export function createSafeLookup(preferredFamily, resolver = dns.lookup) {
  return async (hostname, opts, cb) => {
    if (typeof opts === "function") {
      cb = opts;
      opts = {};
    }
    try {
      const cleanedHost = String(hostname || "").replace(/^\[|\]$/g, "").toLowerCase();
      if (
        !cleanedHost ||
        cleanedHost === "localhost" ||
        cleanedHost.endsWith(".localhost") ||
        cleanedHost.endsWith(".local") ||
        cleanedHost.endsWith(".internal")
      ) {
        return cb(new Error("Local or internal hosts are blocked"));
      }

      const ipVer = net.isIP(cleanedHost);
      if (ipVer) {
        if (isPrivateIp(cleanedHost)) {
          return cb(new Error("Private network addresses are blocked"));
        }
        if (opts && opts.all) {
          return cb(null, [{ address: cleanedHost, family: ipVer }]);
        }
        return cb(null, cleanedHost, ipVer);
      }

      const lookupOpts = { all: true };
      const reqFamily = preferredFamily || (opts && opts.family) || 0;
      if (reqFamily === 4 || reqFamily === 6) {
        lookupOpts.family = reqFamily;
      }

      const resolved = await resolver(cleanedHost, lookupOpts);
      if (!resolved || resolved.length === 0) {
        return cb(new Error(`Could not resolve host: ${cleanedHost}`));
      }
      for (const entry of resolved) {
        if (isPrivateIp(entry.address)) {
          return cb(new Error("Host resolved to a private network address"));
        }
      }

      if (opts && opts.all) {
        return cb(null, resolved);
      }
      return cb(null, resolved[0].address, resolved[0].family);
    } catch (err) {
      return cb(err);
    }
  };
}

function sanitizeOutgoingHeaders(rawHeaders = {}) {
  const blocked = new Set([
    "host",
    "connection",
    "content-length",
    "transfer-encoding",
    "keep-alive",
    "proxy-connection",
    "te",
    "trailer",
    "upgrade",
  ]);
  const out = {};
  for (const [k, v] of Object.entries(rawHeaders || {})) {
    if (!k || v === undefined || v === null) continue;
    const cleanKey = String(k).replace(/[\r\n:]/g, "").trim();
    const lower = cleanKey.toLowerCase();
    if (!cleanKey || blocked.has(lower)) continue;
    out[cleanKey] = String(v).replace(/[\r\n]/g, " ");
  }
  return out;
}

function normalizeResponseHeaders(headers = {}) {
  const out = {};
  for (const [k, v] of Object.entries(headers || {})) {
    if (Array.isArray(v)) {
      out[k.toLowerCase()] = k.toLowerCase() === "set-cookie" ? v.join("\n") : v.join(", ");
    } else if (v !== undefined) {
      out[k.toLowerCase()] = String(v);
    }
  }
  return out;
}

function buildUrlWithParams(rawUrl, params) {
  if (!params || typeof params !== "object") return rawUrl;
  const u = new URL(rawUrl);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) {
      u.searchParams.set(k, String(v));
    }
  }
  return u.toString();
}

function requestWithPinnedDns({
  url,
  method = "GET",
  headers = {},
  bodyBuffer = null,
  timeout = 30000,
  rejectUnauthorized = true,
  ipv4Only = false,
  stream = false,
  maxBytes = MAX_PROXY_RESPONSE_BYTES,
}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const isHttps = parsed.protocol === "https:";
    const transport = isHttps ? https : http;
    const safeLookup = createSafeLookup(ipv4Only ? 4 : undefined);

    const requestHeaders = { ...headers };
    if (bodyBuffer && !Object.keys(requestHeaders).some((k) => k.toLowerCase() === "content-length")) {
      requestHeaders["Content-Length"] = String(bodyBuffer.length);
    }

    const reqOptions = {
      protocol: parsed.protocol,
      hostname: parsed.hostname.replace(/^\[|\]$/g, ""),
      port: parsed.port || (isHttps ? 443 : 80),
      path: `${parsed.pathname}${parsed.search}`,
      method,
      headers: requestHeaders,
      lookup: safeLookup,
      agent: false,
      ...(isHttps ? { rejectUnauthorized } : {}),
    };

    const req = transport.request(reqOptions, (res) => {
      if (stream) {
        return resolve({
          status: res.statusCode || 502,
          headers: res.headers,
          stream: res,
        });
      }

      const chunks = [];
      let total = 0;
      let settled = false;

      res.on("data", (chunk) => {
        if (settled) return;
        total += chunk.length;
        if (total > maxBytes) {
          settled = true;
          res.destroy();
          req.destroy();
          reject(new Error(`HTTP response exceeds ${maxBytes} byte limit`));
          return;
        }
        chunks.push(chunk);
      });

      res.on("end", () => {
        if (settled) return;
        settled = true;
        resolve({
          status: res.statusCode || 502,
          headers: res.headers,
          data: Buffer.concat(chunks),
        });
      });

      res.on("error", (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      });
    });

    req.setTimeout(timeout, () => {
      req.destroy(new Error(`Request timed out after ${timeout}ms`));
    });

    req.on("error", (err) => reject(err));

    if (bodyBuffer && method !== "GET" && method !== "HEAD") {
      req.write(bodyBuffer);
    }
    req.end();
  });
}

export async function performProxiedRequest(options) {
  const method = String(options.method || (options.data !== undefined ? "POST" : "GET")).toUpperCase();
  const initialUrl = buildUrlWithParams(options.url, options.params);
  let currentUrl = initialUrl;
  let currentMethod = method;
  let currentData = options.data;
  const headers = sanitizeOutgoingHeaders(options.headers);
  const timeout = Math.min(180000, Math.max(3000, Number(options.readTimeout || options.connectTimeout || 30000)));
  const manualRedirect = options.redirect === "manual";

  const cookieMap = new Map();
  if (headers.Cookie || headers.cookie) {
    const rawCookie = headers.Cookie || headers.cookie;
    for (const pair of String(rawCookie).split(";")) {
      const idx = pair.indexOf("=");
      if (idx > 0) {
        cookieMap.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
      }
    }
  }

  const maxHops = manualRedirect ? 0 : 8;
  for (let hop = 0; hop <= maxHops; hop++) {
    await assertPublicHttpUrl(currentUrl);

    const reqHeaders = { ...headers };
    if (cookieMap.size > 0) {
      reqHeaders.Cookie = Array.from(cookieMap.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    }

    let bodyBuffer = null;
    if (currentData !== undefined && currentMethod !== "GET" && currentMethod !== "HEAD") {
      if (typeof currentData === "object" && !Buffer.isBuffer(currentData)) {
        const contentType = String(reqHeaders["Content-Type"] || reqHeaders["content-type"] || "");
        if (contentType.includes("application/x-www-form-urlencoded")) {
          bodyBuffer = Buffer.from(new URLSearchParams(currentData).toString(), "utf8");
        } else {
          bodyBuffer = Buffer.from(JSON.stringify(currentData), "utf8");
          if (!reqHeaders["Content-Type"] && !reqHeaders["content-type"]) {
            reqHeaders["Content-Type"] = "application/json";
          }
        }
      } else {
        bodyBuffer = Buffer.isBuffer(currentData)
          ? currentData
          : Buffer.from(String(currentData), "utf8");
      }
    }

    const res = await requestWithPinnedDns({
      url: currentUrl,
      method: currentMethod,
      headers: reqHeaders,
      bodyBuffer,
      timeout,
      rejectUnauthorized: !options.disableSSLValidation,
      ipv4Only: Boolean(options.ipv4Only),
      stream: false,
    });

    const normHeaders = normalizeResponseHeaders(res.headers);

    if (Array.isArray(res.headers?.["set-cookie"])) {
      for (const sc of res.headers["set-cookie"]) {
        const firstPart = sc.split(";")[0];
        const eqIdx = firstPart.indexOf("=");
        if (eqIdx > 0) {
          cookieMap.set(firstPart.slice(0, eqIdx).trim(), firstPart.slice(eqIdx + 1).trim());
        }
      }
    }

    const location = normHeaders.location;
    if (!manualRedirect && res.status >= 300 && res.status < 400 && location && hop < maxHops) {
      currentUrl = new URL(location, currentUrl).toString();
      if (res.status === 301 || res.status === 302 || res.status === 303) {
        currentMethod = "GET";
        currentData = undefined;
      }
      continue;
    }

    const buf = Buffer.isBuffer(res.data) ? res.data : Buffer.from(res.data || "");
    const wantsBinary = options.responseType === "arraybuffer" || options.responseType === "blob";

    return {
      status: res.status,
      headers: normHeaders,
      data: wantsBinary ? buf.toString("base64") : buf.toString("utf8"),
      isBase64: wantsBinary,
      url: currentUrl,
    };
  }

  throw new Error("Too many redirects");
}

export const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "10mb" }));

app.post("/api/http", async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.url || typeof body.url !== "string") {
      return res.status(400).json({ error: "Missing url" });
    }
    const result = await performProxiedRequest(body);
    return res.json(result);
  } catch (err) {
    const msg = err?.message || "HTTP proxy request failed";
    const status = msg.includes("blocked") || msg.includes("Invalid URL") || msg.includes("Only http") ? 400 : 502;
    return res.status(status).json({ error: msg });
  }
});

app.get("/api/download", async (req, res) => {
  try {
    const rawUrl = typeof req.query.url === "string" ? req.query.url : "";
    const rawFilename = typeof req.query.filename === "string" ? req.query.filename : "cuyax-media";
    const safeFilename = path.basename(rawFilename).replace(/["\r\n]/g, "_") || "cuyax-media";
    if (!rawUrl) {
      return res.status(400).json({ error: "Missing url query parameter" });
    }

    let currentUrl = rawUrl;
    let streamRes = null;
    const reqHeaders = {
      "User-Agent":
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36",
    };
    if (typeof req.query.referer === "string" && /^https?:\/\//i.test(req.query.referer)) {
      reqHeaders.Referer = req.query.referer.replace(/[\r\n]/g, " ");
    }

    for (let hop = 0; hop <= 5; hop++) {
      await assertPublicHttpUrl(currentUrl);
      const candidate = await requestWithPinnedDns({
        url: currentUrl,
        method: "GET",
        headers: reqHeaders,
        timeout: 45000,
        stream: true,
      });

      if (candidate.status >= 300 && candidate.status < 400 && candidate.headers?.location && hop < 5) {
        candidate.stream?.destroy?.();
        currentUrl = new URL(candidate.headers.location, currentUrl).toString();
        continue;
      }
      streamRes = candidate;
      break;
    }

    if (!streamRes || streamRes.status >= 400) {
      streamRes?.stream?.destroy?.();
      return res.status(streamRes?.status || 502).json({ error: "Upstream download failed" });
    }

    const contentType = streamRes.headers["content-type"] || "application/octet-stream";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"`);
    if (streamRes.headers["content-length"]) {
      res.setHeader("Content-Length", streamRes.headers["content-length"]);
    }

    streamRes.stream.on("error", () => {
      if (!res.headersSent) {
        res.status(502).json({ error: "Upstream download stream interrupted" });
      } else {
        res.destroy();
      }
    });
    res.on("close", () => {
      streamRes.stream.destroy();
    });
    streamRes.stream.pipe(res);
  } catch (err) {
    const msg = err?.message || "Download proxy failed";
    return res.status(400).json({ error: msg });
  }
});

app.use(express.static(PUBLIC_DIR));

const isMainEntry = (() => {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return false;
  }
})();

if (isMainEntry) {
  app.listen(PORT, HOST, () => {
    console.log(`CUYAX web server listening on http://${HOST}:${PORT}`);
  });
}
