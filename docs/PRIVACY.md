# CUYAX Privacy & Security Posture

## 1. Local-First Data Handling
- History, queue state (`cuyax_dl_queue_v1`), companion state, and preferences are stored strictly on-device in `localStorage` and Android shared storage under `Download/CUYAX`.
- CUYAX ships **no** third-party telemetry SDKs, analytics trackers, or remote logging beacons.

## 2. Diagnostic Log Redaction
- `public/js/modules/settings/diagnostics.js` (`redactSensitiveText`) strips `Bearer` tokens, `Authorization` / `Cookie` / `Set-Cookie` headers, sensitive URL query parameters (`token`, `access_token`, `auth`, `key`, `api_key`, `sig`, `signature`, `expires`, `pwd`, `secret`), GitHub personal access tokens, and OS user directory names before displaying or copying diagnostic reports.

## 3. Network & Bridge Hardening
- TLS certificate validation is strictly enforced across both Web Preview (`rejectUnauthorized: true` in `server.js`) and Android `OkHttpClient` (`mori_bypass_ssl` is actively purged in `security-init.js` and `behavior.js`).
- `PublicInternetDns` blocks loopback, link-local, and private RFC1918/IPv6 ranges in native HTTP requests.
- `DownloadPathPolicy` and `SharedStoragePathPolicy` prevent directory traversal in file saves and FileProvider URIs.

## 4. Android Permissions
- `INTERNET`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC`, `POST_NOTIFICATIONS`, `VIBRATE`, `WAKE_LOCK`: Core foreground downloads and completion alerts.
- `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="29"`): Scoped only to Android 10 and below.
- `REQUEST_INSTALL_PACKAGES`: Used solely for user-initiated, user-confirmed installation of verified official CUYAX APK updates matching `com.cuyax.app`, `sha256`, and the pinned Release signing certificate.
