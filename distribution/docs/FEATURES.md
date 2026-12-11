# Daftar Fitur & Arsitektur Teknis — CUYAX

Dokumen ini merangkum fitur aktual yang tersedia pada **CUYAX Android Scraper Downloader** (`com.cuyax.app`, versi `1.0.0` / Build `35`).

---

## 1. Arsitektur 3 Lapisan

1. **Android Native Shell (`com.cuyax.app` / namespace `com.mori.downloader`)**
   - `MainActivity.java`: Bridge HTTP berbasis OkHttp dengan validasi TLS penuh, `PublicInternetDns` (pemblokiran IP privat/lokal anti-SSRF), `MemoryCookieJar`, manajemen izin penyimpanan terkonfinasi (`DownloadPathPolicy`, `SharedStoragePathPolicy`), serta verifikasi pembaruan APK (`installVerifiedApkUpdate`).
   - `ShareActivity.java`: Overlay cepat (*Quick Save*) yang menerima intent berbagi `ACTION_SEND` dari sistem Android dengan validasi URL (`ShareUrlPolicy`) dan kebijakan navigasi WebView ketat (`ShareWebViewNavigationPolicy`).
   - `DownloadForegroundService.java`: Layanan latar depan dengan notifikasi progres langsung dan aksi **Cancel**.
2. **Capacitor / Web UI Layer (`public/`)**
   - Antarmuka *single-page* responsif beridentitas **Obsidian-Black & Electric Pink** (`#0B090D` / `#FF4FA3` / `#E02C84` AA light contrast / `#F4EDF2`) dengan dukungan **11 bahasa** (termasuk `ar` dan `ckb` RTL).
   - Asisten chibi interaktif **CUYA** (`companion.js`) yang bereaksi terhadap status analisis, unduhan, dan pengaturan *Reduce Motion*.
3. **Signed Scraper Engine (`bundle.js` + `bundle.js.sig`)**
   - 18 modul ekstraktor di `src-scrapers/` yang dikompilasi deterministik (`scripts/compile-scrapers.mjs`) dan diverifikasi tanda tangan Ed25519 (`cli/bundle-signing-key.pub.pem`) di CI.

---

## 2. Pengunduhan & Scheduler Antrean

- **Deteksi Tautan 18 Platform**: Indikator otomatis di layar Home (`SUPPORTED_PLATFORM_RULES` / `detectSupportedPlatform`).
- **Mode Batch Multi-URL**: Ekstraksi beberapa URL sekaligus dengan pemilihan hasil terstruktur.
- **Persistent Download Queue (`cuyax_dl_queue_v1`)**:
  - Slot unduhan paralel yang dapat diatur (`1–5` slot).
  - Tombol prioritas (`↑`), jeda (*pause*), lanjut (*resume*), ulangi (*retry*), dan batal (*cancel*).
  - Telemetri kecepatan dan estimasi waktu selesai (ETA) langsung di **Download Bubble**.
  - Pemulihan otomatis tugas aktif yang terhenti menjadi status `paused` saat aplikasi dimulai ulang.
  - Pemeriksaan duplikat URL otomatis.

---

## 3. Brankas Media, Galeri & Pemutar

- **History**: Daftar riwayat lokal dengan pencarian, filter kategori, favorit, multi-pilih, dan auto-clear terjadwal.
- **Gallery**: Pemindai folder `Download/CUYAX` (atau folder kustom pilihan pengguna) yang mengelompokkan Video, Audio, Gambar, dan PDF.
- **Pemutar & Penampil Internal**: Pemutar video/audio dengan *gesture seek* dan *fullscreen*, serta penampil/kompresor/ekspor PDF offline berbasis `pdf.js` dan `pdf-lib`.

---

## 4. Utilitas Tools

Menu **Tools** menyediakan utilitas pengolahan lokal maupun resolver web:
- **Stabil / Aktif**:
  - Offline Video-to-Audio Extractor
  - Image Converter (JPG / PNG / WebP)
  - PDF Compressor & PDF to Image
  - Offline Video Compressor & Video FPS Converter
  - Shortlink Resolver (`linkResolver.js`)
  - Live Browser Media Sniffer (`sniffer.js`, berjalan pada WebView terisolasi tanpa akses bridge JavaScript utama)
  - Anime Reverse Search (`animeSearch.js`)
- **Tahap Awal / Eksperimental** *(memerlukan validasi perangkat lanjutan)*:
  - Image to PDF (`imageToPdf.js`)
  - TikTok User Finder (`tiktokFinder.js`)
  - Multi-Platform Username Checker (`usernameChecker.js`)

---

## 5. Pengaturan, Privasi & Diagnostics

- **5 Grup Pengaturan, 11 Sub-halaman**: Appearance, Behavior, Storage, Language, Network, Diagnostics, Privacy Lock, Advanced, About, Developer (`@ITSME.CUYA` + modal QRIS), dan Changelog/Update.
- **Privacy Lock**: PIN lokal dan autentikasi `BiometricPrompt` Android yang diperkuat dengan `CryptoObject` (`@capgo/capacitor-native-biometric` + backport `AuthActivity.java`).
- **System Diagnostics**: Uji konektivitas langsung untuk **20 endpoint** (feed update resmi, GitHub Releases, dan 18 penyedia platform) lengkap dengan klasifikasi status, waktu uji terakhir, dan fungsi `redactSensitiveText` untuk membersihkan token/cookie sebelum log disalin.
