# CUYAX Android manifest permission and data-exposure review

Audit date: 2026-12-05  
Audited main commit: `d327ccbeb5d565ac89f34e788d38ccd1ed66aa72`  
Scope: source-level review of manifest declarations and selected native call sites. No APK merged-manifest inspection or device behavior test was performed.

## Findings with code evidence

| Manifest setting / permission | Source evidence | Assessment |
|---|---|---|
| `MANAGE_EXTERNAL_STORAGE` | `MainActivity.hasAllFilesPermission()` checks `Environment.isExternalStorageManager()`; `requestAllFilesPermission()` opens the app-specific all-files settings page. `ShareActivity` checks the same grant before writing custom absolute paths. | Actively used for broad/custom storage-folder support and legacy storage behavior. This is a high-impact permission; verify whether Storage Access Framework + MediaStore can replace it for normal flows. Do not remove until custom-folder and existing download flows are redesigned and tested. |
| `REQUEST_INSTALL_PACKAGES` | `MainActivity.installApk()` opens an APK through FileProvider using `ACTION_VIEW` and package-archive MIME type. | Consistent with the in-app APK update/install feature. Verify the user-facing update flow and Android unknown-app-source authorization. |
| `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` | Requested for Android versions below Android R in `requestAllFilesPermission()`; manifest caps READ at API 32 but WRITE has no maxSdkVersion. | Legacy permission strategy. Reconcile maxSdkVersion and target-SDK behavior; avoid requesting deprecated access on modern Android unless a specific supported flow needs it. |
| `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `READ_MEDIA_AUDIO` | Declared in manifest; no runtime request/call site was established in the limited source scan. | Need inspect gallery/media picker behavior and whether Android Photo Picker / MediaStore can reduce broad access. |
| `android:usesCleartextTraffic="true"` | Manifest-wide opt-in. Scraper providers and native HTTP clients are used by app functionality, but this scan did not enumerate every URL scheme. | Broad network policy. Build a URL inventory and test provider requirements; prefer HTTPS-only and narrowly scoped network security config if compatible. Do not disable globally without validating supported providers. |
| `android:allowBackup="true"` | Manifest enables backup; no backup/data-exclusion rules were established in this review. | Potential exposure of app history, settings, cookies, or other WebView/native data through device backup/transfer. Inspect actual data locations and add explicit backup/data-extraction rules or disable backup if sensitive state is included. |
| `android:requestLegacyExternalStorage="true"` | Declared while target SDK is 36. | Legacy compatibility flag is ineffective for modern target behavior on recent Android versions; remove only after confirming old-device compatibility and storage tests. |

## Additional evidence

- `targetSdkVersion = 36` in `android/variables.gradle`.
- The manifest declares a non-exported `DownloadForegroundService` with `foregroundServiceType="dataSync"`.
- `ShareActivity` receives `ACTION_SEND` text/plain and performs a native HTTP download, then writes to a user-selected or fallback download directory.
- `MainActivity` contains FileProvider-based APK installation and file sharing paths.
- No change to permissions or backup behavior was made during this review.

## Recommended remediation sequence

1. Inventory all data stored by WebView, Capacitor Preferences/Filesystem, download history, cookies, and native app files. Determine which data must not be backed up.
2. Add explicit Android backup/data-extraction rules matching the app's privacy expectations; test restore/transfer behavior on supported Android versions.
3. Trace all storage UI and bridge methods. Keep `MANAGE_EXTERNAL_STORAGE` only if broad arbitrary-folder management is a core feature that cannot be implemented with SAF/MediaStore; otherwise migrate and test before removal.
4. Confirm media permissions are requested only when the user opens a feature that needs them. Prefer Android Photo Picker for one-off selection.
5. Enumerate every HTTP/HTTPS provider endpoint and any redirect chain. Restrict cleartext traffic where possible without breaking supported download services.
6. Reconcile legacy storage permission declarations and remove obsolete flags only after API 24–36 regression tests.
7. Inspect the merged manifest from the exact release variant, including permissions contributed by transitive plugins.

## Release status

This review identifies concrete call sites for broad storage access and package installation, but does not establish that every declared permission is necessary or that backup/network settings are safe. Treat backup/data-exposure, cleartext policy, and permission minimization as open release gates. No permission changes or CI runs were made.
