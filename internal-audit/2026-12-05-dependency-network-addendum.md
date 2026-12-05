# CUYAX dependency and network-security addendum

Date: 2026-12-05  
Reviewed branch: `main`  
Reviewed HEAD before this addendum: `02e4d578662c7c218d480eaf30f6a5f94cedecd2`  
Lockfile blob: `d0d438d7a34a655cb1dcd9ca90d467f62c835405`

This addendum supplements `2026-12-05-dependency-and-appdata-review.md`. It records exact package-to-advisory comparisons and a static review of the scraper HTTP path. It does not claim to replace a fresh registry-backed `npm audit --json`.

## 1. Exact lockfile dependency paths

The relevant lockfile relationships are:

- Root `axios@1.21.1` (root range `^1.16.0`).
- Root `form-data@4.0.6` (root range `^4.0.6`).
- `axios@1.21.1` also depends on `form-data@^4.0.6`.
- `@capacitor/cli@7.6.11` depends on `xml2js@^0.6.2`; resolved `xml2js@0.6.2`.
- `plist@3.1.1` depends on `@xmldom/xmldom@^0.9.10`; resolved `@xmldom/xmldom@0.9.12`.
- `cheerio@1.2.0` depends on `undici@^7.19.0`; resolved `undici@7.30.2`.

These are direct lockfile relationships. The audit did not establish whether every direct dependency is imported by application runtime code, and did not remove packages.

## 2. Advisory comparison

### Axios 1.21.1

The Axios maintainer's security page lists multiple advisories published Nov 28, 2026. The reviewed advisories specify fixed version `1.21.0` for the 1.x line, including:

- GHSA-h3x3-jpp4-wjp8 — string streams can exceed `maxBodyLength`.
- GHSA-v49q-r8gq-mv24 — data-URL estimator disagreement can bypass `maxContentLength`.
- GHSA-96x6-9jq2-jqcp — Node HTTP adapter may forward credentials to attacker-controlled subdomains.
- GHSA-6746-99mh-37fc — prototype-polluted unsubscribe can cause uncaught fetch cleanup exception.
- GHSA-rxwm-8xgm-85qq — prototype-pollution gadget can reroute absolute requests.
- GHSA-2m9r-3c99-8x45 — large FormData array indices can cause denial of service.
- GHSA-hxh7-q3v4-r388 — multipart serializer resource exhaustion.
- GHSA-r7r7-378m-mqq3 — Node rate-limit event-loop starvation.

Resolved `axios@1.21.1` is above the stated patched version for these advisories. This is a version-range comparison, not a proof that all usage paths are safe or that no later advisory exists.

### @xmldom/xmldom 0.9.12

The maintainer's security advisories reviewed for the 0.9.x line list `0.9.12` as patched for the relevant Aug 21, 2026 issues, including malformed-input parsing, XML-name validation bypasses, and DocType validation. Resolved `@xmldom/xmldom@0.9.12` meets those stated fixed ranges. The dependency is transitive through `plist@3.1.1`, itself present in the Capacitor CLI dependency graph. This does not mean the whole CLI graph is free of advisories.

### Undici 7.30.2

The reviewed Undici advisories specify `7.30.2` as the patched 7.x version for the relevant redirect-cache and cache-interceptor findings. Resolved `undici@7.30.2` meets those ranges. It is transitive through `cheerio@1.2.0`.

### Form-data 4.0.6 — unresolved conflicting report

The established maintainer-reviewed GHSA-hmw2-7cc7-3qxx (CVE-2026-12143) lists `4.0.6` as patched for CRLF injection in multipart field names and filenames.

A separate report published Dec 5, 2026, CVE-2026-145492, claims versions through `4.0.6` are affected through `options.contentType` and `options.header`, but the report points to the same v4.0.6 source and references the earlier GHSA. At the time of this review, no separate maintainer-reviewed GHSA or fixed release was verified for CVE-2026-145492.

Therefore:
- Do not describe `form-data@4.0.6` as definitively vulnerable based only on the new third-party report.
- Do not describe it as fully cleared either.
- Keep the finding open pending maintainer confirmation, an npm/OSV/GHSA record reconciliation, and inspection of whether CUYAX passes attacker-controlled multipart header/content-type options.
- No speculative upgrade, override, or package removal was made.

## 3. Scraper network path and transport policy

Static code observations:

- `capacitor.config.json` enables CapacitorHttp and CapacitorCookies.
- `public/js/scrapers/httpHelper.js` supports the native JavaScript bridge, CapacitorHttp, and browser fetch fallback. It allows HTTP and HTTPS destinations because the downloader must contact multiple provider endpoints.
- `AndroidManifest.xml` sets `android:usesCleartextTraffic="true"`; no `network_security_config` file was found in the Android resource tree. The app CSP also permits both `http:` and `https:` in `connect-src`.
- Both native OkHttp clients use `PublicInternetDns`, which rejects many private, local, link-local, multicast, carrier-grade NAT, and reserved address ranges, and is used for redirect hostname resolution as well.
- `MainActivity` and `ShareActivity` use normal platform TLS validation in their shared OkHttp clients; no trust-all certificate manager or permissive hostname verifier was found in the inspected builders.
- The settings UI exposes a `Bypass SSL errors` toggle. `httpHelper.js` sets `disableSSLValidation` in the CapacitorHttp config when enabled. However, when the Android native bridge branch is selected, the bridge options currently forward URL, method, headers, response type, and data — not `disableSSLValidation`. The toggle therefore appears not to affect that native bridge path. Its exact behavior on the CapacitorHttp fallback requires runtime testing.
- The native bridge accepts arbitrary HTTP(S) URLs for scraper functionality; the DNS policy is an important SSRF boundary. Static DNS range checks are not a substitute for a maintained IANA special-purpose address registry or device-level network tests.

Assessment and follow-up:

1. Keep the native OkHttp certificate validation intact; do not implement trust-all TLS to make the UI toggle appear functional.
2. Decide whether the SSL-bypass setting should be removed, disabled on Android native bridge, or explicitly documented as unavailable there. Any UI change requires translation and settings regression tests.
3. Review the DNS filter against the current IANA IPv4/IPv6 special-purpose registries and add tests for every rejected range, including IPv4-mapped IPv6 and redirect hops.
4. Enumerate actual provider URLs and redirects before restricting cleartext traffic. A blanket cleartext deny may break supported providers; do not change it without a compatibility test matrix.
5. Test redirect chains that resolve to private/link-local/reserved IPs and verify the request is rejected before connection.
6. Test certificate errors on the native bridge and CapacitorHttp paths to confirm neither silently disables certificate verification.

## 4. Decision

No source, manifest, dependency, or workflow files were changed. This is a documentation-only addendum because the current evidence supports version-range classification and risk identification, but not a safe package change or transport-policy redesign.

## 5. Remaining evidence

- Fresh `npm audit --json` from the actual lockfile and current npm registry.
- Maintainer confirmation/status for CVE-2026-145492.
- Runtime matrix for SSL errors, HTTP-only providers, HTTPS redirects, and private-IP redirect rejection.
- Complete provider endpoint/redirect inventory.
- Full Gradle runtime dependency graph and license/SBOM output.
