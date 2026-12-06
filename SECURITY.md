# Security Policy

## Supported Versions

Only the latest stable CUYAX release receives security fixes.

| Version | Supported |
| --- | --- |
| 1.0.x | :white_check_mark: |
| < 1.0.0 | :x: |

## Reporting a Vulnerability

Please report security vulnerabilities privately. Do not publish exploit details in a public issue before a fix is available.

- **GitHub Security Advisory:** [Report a vulnerability privately](https://github.com/itsme-cuya/CUYAX/security/advisories/new).
- If private advisories are unavailable, contact the maintainer through the repository owner's verified GitHub profile and request a private reporting channel. Do not include credentials, private user data, or live secrets in a report.

Please include:
- A clear description of the issue and its potential impact.
- Affected CUYAX version, Android version, and device model.
- Reproduction steps or a minimal proof of concept.
- Relevant logs with tokens, personal data, and other secrets removed.

## Implemented Controls

- **Native SSRF & DNS Validation (`PublicInternetDns.java`)**: Prefix-mask validation blocks loopback, private, link-local, carrier-grade NAT (`100.64.0.0/10`), benchmarking (`198.18.0.0/15`), IPv4-mapped IPv6 (`::ffff:0:0/96`), NAT64 (`64:ff9b::/96`, `64:ff9b:1::/48`), discard (`100::/64`), SRv6 (`5f00::/16`), IETF protocol assignments (`2001::/23`), ORCHID/ORCHIDv2 (`2001:10::/28`, `2001:20::/28`), 6to4 (`2002::/16`), and documentation blocks (`2001:db8::/32`, `3fff::/20`) on initial requests and redirects.
- **Web Proxy SSRF & DNS-Pinning (`/server.js`)**: `/api/http` and `/api/download` validate target URLs and attach `createSafeLookup` directly to Node `http`/`https` requests with connection pooling disabled (`agent: false`), eliminating DNS rebinding TOCTOU windows, stripping CRLF header characters, capping `/api/http` buffered responses at 16 MiB, and re-validating every manual redirect hop.
- **WebView & JS Bridge Isolation**: `MainActivity` and `ShareActivity` enforce `setAllowFileAccessFromFileURLs(false)`, `setAllowUniversalAccessFromFileURLs(false)`, `MIXED_CONTENT_NEVER_ALLOW`, strict `Content-Security-Policy` headers, navigation policies (`MainWebViewNavigationPolicy`, `ShareWebViewNavigationPolicy`), `ShareUrlPolicy` HTTP(S) extraction, and safe JSON/JS escaping (`JSONObject.quote` / `buildHttpErrorJson`). The untrusted in-app sniffer WebView never receives privileged JavascriptInterfaces.
- **Native Filesystem Confinement**: `DownloadPathPolicy` and `SharedStoragePathPolicy` canonicalize paths before reading/writing/opening/deleting media and require direct child placement for output files.
- **Android Backup & Biometric Hardening**: `AndroidManifest.xml` sets `android:allowBackup="false"` with explicit `backup_rules.xml` and `data_extraction_rules.xml` excluding `CapacitorStorage`, caches, and internal files. `@capgo/capacitor-native-biometric@7.6.0` is hardened with a backported `BiometricPrompt.CryptoObject` validation patch (`patches/capgo-native-biometric/AuthActivity.java`).

## Scope

Security reports are especially welcome for:
- Native filesystem and download path handling, including path traversal and symlink escapes.
- WebView navigation, JavaScript bridge exposure, and cross-origin content.
- Scraper network requests, redirects, DNS/IP validation, and server-side request forgery.
- Local data protection, backup behavior, and permission handling.
- Vulnerabilities in bundled JavaScript, Android dependencies, and native components.

Scraper failures caused only by upstream website/API changes are ordinary bug reports, not security vulnerabilities.

## Response

Reports will be triaged by severity and available maintainer capacity. Please allow reasonable time for acknowledgement and remediation; no fixed response-time guarantee is currently offered.
