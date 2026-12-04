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
