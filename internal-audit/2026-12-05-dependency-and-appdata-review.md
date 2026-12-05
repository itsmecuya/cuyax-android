# CUYAX dependency and app-data review

Date: 2026-12-05  
Branch: `main`  
Reviewed commit: `6ac0a3f8b882b105919cd76b0708964f261f436c`  
Scope: lockfile inventory, native app-data persistence, FileProvider configuration. This is a static review; it is not a fresh `npm audit`, Android runtime test, or backup/restore test.

## 1. Lockfile inventory

Reviewed `package-lock.json` (lockfileVersion 3), blob SHA:

`d0d438d7a34a655cb1dcd9ca90d467f62c835405`

The lockfile contains 203 package entries, including the root and workspace records. Relevant resolved versions:

| Package | Resolved version | Note |
|---|---:|---|
| axios | 1.21.1 | Release notes state the fix for GHSA-mrwp-f3q8-3g9p is included through the updated follow-redirects range; axios advisory GHSA-pmv8-rq9r-6j72 is patched from 1.18.0 |
| follow-redirects | 1.16.3 | Above the 1.16.2 floor specified by axios 1.21.1 |
| form-data | 4.0.6 | At the published fixed floor for GHSA-hmw2-7cc7-3qxx |
| glob | 14.0.6 | At the fixed version previously identified for CVE-2026-137196 |
| undici | 7.30.2 | At the fixed version for GHSA-9v6h-8rgp-m69f and GHSA-5rm8-gv32-r954 |
| tar | 7.5.21 | Explicit root override |
| brace-expansion | 5.1.2 | Explicit root override |
| minimatch | 11.0.10 | Explicit root override |
| xml2js | 0.6.2 | Transitive dependency of @capacitor/cli; a separate low-severity CVE-2026-142213 report describes a CDATA escaping issue in builder usage |

The package lock is therefore not enough to reproduce the earlier report of 3 vulnerabilities (1 moderate, 2 high). The exact original npm audit JSON, advisory IDs, affected dependency paths, npm version, and audit timestamp are not available in this review. Public advisory/version checks are not a substitute for a live registry-backed `npm audit --json`. No dependency was changed and no claim is made that the earlier findings are cleared.

## 2. App data and backup configuration

Manifest evidence from `android/app/src/main/AndroidManifest.xml`:

- `android:allowBackup="true"`
- No `android:fullBackupContent` or `android:dataExtractionRules` attribute is declared.
- The WebView app uses DOM storage; the native sniff WebView also enables database storage.
- `MainActivity` reads and writes the `CapacitorStorage` SharedPreferences file. The native bridge stores settings and `mori_pending_share_history_list` there.
- `ShareActivity` reads settings from the same `CapacitorStorage` preferences and mirrors them into its localStorage context.

Assessment: app settings and pending share-history data are persisted in app-private storage. With backup enabled and no explicit backup/data-extraction policy referenced in the manifest, the backup inclusion/exclusion policy is not explicit. This needs a product decision and verification against Android cloud backup and device-to-device transfer behavior. Do not disable backup blindly; first determine whether users expect settings migration and whether any stored history or credentials are sensitive.

Recommended follow-up:
1. Inventory all persisted WebView localStorage/IndexedDB, SharedPreferences, databases, cookies, and files.
2. Decide which settings should migrate and which histories/session-like values must never be backed up.
3. Add explicit legacy backup and Android 12+ data-extraction rules (or deliberately disable backup) and test backup/restore plus device transfer.
4. Confirm that clearing app data and uninstall/reinstall behavior matches the privacy and product expectations.

## 3. FileProvider path scope

Manifest declares a non-exported AndroidX FileProvider with URI grants. Its `@xml/file_paths` currently contains:

- `external-path` with path `.` (the shared external-storage root)
- `cache-path` with path `.`
- `external-files-path` with path `.`
- `files-path` with path `.`

Native call sites use FileProvider for APK installation, sharing/opening files, and opening selected directories. The inspected call sites at MainActivity lines 651, 918, and 1063 apply `SharedStoragePathPolicy` checks before issuing URIs for shared-storage files/directories.

Assessment: the provider is not exported, which is an important control, and current call sites include path validation. However, the configured `external-path` root is broader than the apparent download/share needs. A future or overlooked URI-issuing call could expose a larger portion of shared storage than intended. Narrow the configured roots to the actual CUYAX-managed download directory and required app-specific directories after auditing every FileProvider call site. Preserve explicit URI grant flags and regression-test APK installation, file sharing, and folder opening.

## 4. No changes made

This review deliberately makes no runtime or manifest changes:
- No dependency upgrade was justified from the available exact evidence.
- No backup policy was selected without the product's intended migration behavior.
- No FileProvider root was narrowed without a complete call-site and download-path regression test.
- No CI workflow was dispatched; available GitHub actions in this workflow do not provide a dispatch operation.

## 5. Remaining evidence required

- Obtain a fresh `npm audit --json` from a network-enabled runner and retain the full advisory paths.
- Reconcile that output with the earlier 3-finding report.
- Inspect all persisted storage keys and backup payload behavior.
- Enumerate every FileProvider URI creation and verify recipients/URI grant flags.
- Run Android backup/restore, file-sharing, folder-picker, and APK-update regression tests on a device or emulator.
