# Changelog — CUYAX Android Scraper Downloader

Semua catatan rilis publik **CUYAX** (`com.cuyax.app`) dicatat secara kronologis di berkas ini berdasarkan implementasi aktual pada repositori sumber `itsmecuya/cuyax-android`.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) dan [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] (Build 35) — Target Rilis Publik Awal *(Pre-Release)*

### Identitas & Arsitektur Produk
- Penetapan identitas resmi Android: **`com.cuyax.app`** (`versionName: "1.0.0"`, `versionCode: 35`, `minSdk: 24`, Java namespace `com.mori.downloader`).
- Identitas visual **Obsidian-Black & Electric Pink** (`#0B090D`, `#FF4FA3`, `#E02C84` AA light contrast, `#F4EDF2`) beserta logo resmi `cuyax-mark.svg` dan asisten chibi **CUYA**.
- Sinkronisasi mesin scraper dari baseline upstream `coflyn/Mori` v4.8.0 (`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`) dengan penandatanganan Ed25519 terverifikasi CI (`bundle.js` + `bundle.js.sig`).

### Fitur Utama Aplikasi
- **18 Platform Media**: TikTok, Instagram, Twitter/X, Facebook, Threads, Spotify, Apple Music, Bandcamp, Bilibili, Douyin, RedNote, Pinterest, Pixiv, Reddit, TeraBox, Weibo, serta YouTube & SoundCloud (lihat catatan kompatibilitas di bawah).
- **Direct Capture & Deteksi Link Otomatis**: Indikator deteksi platform langsung pada kolom URL, clipboard prompt berpenjaga, mode **Batch** multi-URL, serta **Share Overlay (`ShareActivity`)** dari menu Share sistem Android.
- **Scheduler Antrean & Download Bubble**: Antrean persisten (`cuyax_dl_queue_v1`), pembatas konkurensi nyata (`1–5` slot), tombol prioritas (`↑`), jeda/lanjut/ulangi/batal, pemulihan tugas terputus saat aplikasi dibuka kembali, dan notifikasi progres *foreground* Android (`DownloadForegroundService`).
- **History, Gallery & Privacy Lock**: Pencarian, kategori, favorit, pratinjau offline, pemindai folder `Download/CUYAX`, ekspor PDF galeri, serta penguncian PIN + Android `BiometricPrompt` (`CryptoObject`).
- **Pengaturan & Diagnostics**: Menu 5 grup, 11 sub-halaman terstruktur, 11 bahasa (termasuk `ar` dan `ckb` RTL), profil pengembang (`@ITSME.CUYA`) dengan modal QRIS zoom, pemeriksaan konektivitas 20 endpoint non-opaque dengan klasifikasi status & waktu cek terakhir, serta redaksi kredensial otomatis (`redactSensitiveText`).
- **Sistem Auto-Update Terverifikasi**: Mengonsumsi [`latest.json`](https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json) dan APK resmi dari satu repositori publik `itsmecuya/CUYAX` dengan cooldown 12 jam, snooze per `versionCode`, verifikasi SHA-256, pemeriksaan downgrade, dan pin sertifikat resmi (`3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`).

### Keamanan & Privasi
- Penegakan validasi TLS tanpa opsi bypass SSL (`mori_bypass_ssl` otomatis dibersihkan di startup).
- Filter DNS SSRF (`PublicInternetDns`) untuk memblokir alamat loopback, link-local, dan rentang privat RFC1918/IPv6.
- Validasi path penyimpanan (`DownloadPathPolicy`, `SharedStoragePathPolicy`) terhadap *directory traversal* dan konfigurasi `android:allowBackup="false"`.

### Catatan Jujur & Keterbatasan Saat Ini
- **YouTube**: Mengalami error HTTP 403 akibat rotasi kunci/proteksi endpoint pihak ketiga; perbaikan dijadwalkan pada siklus pembaruan scraper bertanda tangan berikutnya.
- **SoundCloud**: Resolusi metadata track publik berjalan, sedangkan track tanpa stream MP3 progresif bergantung pada fallback HLS (`.m3u8`).
- **Utilitas Tools Eksperimental**: Fitur Image to PDF, TikTok User Finder, dan Username Checker berstatus tahap awal dan masih memerlukan pengujian perangkat lanjutan.
- **Status Rilis Biner**: APK rilis publik belum dipublikasikan ke `itsmecuya/CUYAX/releases` sampai seluruh gerbang CI, penandatanganan rilis, dan uji perangkat fisik selesai.
