# CUYAX Official Auto-Update System

## 1. Single Public Distribution & Update Repository
| Purpose | Official Repository | Endpoint |
|---|---|---|
| Update Manifest Feed (`latest.json`) | `itsmecuya/CUYAX` | `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` |
| Public Releases & APKs | `itsmecuya/CUYAX` | `https://api.github.com/repos/itsmecuya/CUYAX/releases/latest` |

Note: `itsmecuya/CUYAX` and `itsmecuya/cuyax` refer to the **same** GitHub repository (canonicalized to `itsmecuya/CUYAX`). Legacy/unauthorized slugs such as `itsme-cuya/cuyax` are permanently disallowed.

## 2. Manifest Schema (`latest.json`)
```json
{
  "appId": "com.cuyax.app",
  "versionName": "1.0.0",
  "versionCode": 35,
  "tag": "v1.0.0",
  "apkUrl": "",
  "sha256": "",
  "signingCertSha256": "3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856",
  "minSdk": 24,
  "minimumSupportedVersionCode": 35
}
```

## 3. Client Verification Rules (`public/js/modules/update.js`)
- Strict HTTPS allowlist:
  - `https://github.com/itsmecuya/CUYAX/...`
  - `https://api.github.com/repos/itsmecuya/CUYAX/...`
  - `https://raw.githubusercontent.com/itsmecuya/CUYAX/...`
  - `https://objects.githubusercontent.com/...`
  - `https://release-assets.githubusercontent.com/...`
  - `https://github-releases.githubusercontent.com/...`
- Rejects `appId !== "com.cuyax.app"`, invalid `versionCode`/semver, wrong `signingCertSha256`, or non-empty `apkUrl` without a 64-character hex `sha256`.
- Ignores GitHub `draft` and `prerelease` entries.
- Startup auto-check runs after splash and onboarding overlays finish, respects a **12-hour cooldown** (`cuyax_last_update_check_ts`), and respects per-`versionCode` snooze (`cuyax_skip_update_code_<code >`) when dismissed with **Later**.

## 4. Native Android Verification & Installation (`MainActivity.java`)
When an Android APK binary URL and SHA-256 are present in `latest.json`:
1. Checks `canRequestPackageInstalls()`; if not granted, prompts the user and opens Android's **Install unknown apps** settings screen for `com.cuyax.app`.
2. Downloads the APK over `OkHttpClient` + `PublicInternetDns` into app-private `cache/updates/`, validating final redirect URLs against the strict allowlist and a 200 MB ceiling.
3. Computes actual SHA-256 digest and rejects on mismatch (`sha256_mismatch`).
4. Inspects the APK via `PackageManager.getPackageArchiveInfo(...)`:
   - Verifies `packageName == "com.cuyax.app"`.
   - Rejects version downgrades (`archiveCode < currentCode`).
   - Verifies signer certificate SHA-256 equals `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`.
5. Shares the verified APK via `FileProvider` (`${applicationId}.fileprovider`) using `Intent.ACTION_VIEW`, presenting Android's standard user-confirmation package installer dialog.

If `apkUrl` is empty or the user runs the Web build, **Update Now** safely opens `https://github.com/itsmecuya/CUYAX/releases/latest`.
