# Platform Feasibility Research Template

Use this checklist before implementing any `PlatformScraper`:

1. **Platform ID & Hostnames:** Canonical domain and shortlink hosts.
2. **Public Endpoint / Official API Availability:** Document public HTML metadata (`og:*`, JSON-LD), oEmbed endpoints, or free unauthenticated APIs.
3. **Authentication & DRM Boundaries:** Confirm whether public content is accessible without login and verify zero DRM circumvention is needed.
4. **Media Variants & Limitations:** Supported formats (MP4, WebM, JPEG, WebP, M4A), quality tiers, and collection/carousel support.
5. **Terms & Compliance Notes:** Rate limits, required headers, and legal/ToS constraints.
6. **Verification Evidence:** Recorded fixture tests and real network test results before marking `SCRAPER_READY`.
