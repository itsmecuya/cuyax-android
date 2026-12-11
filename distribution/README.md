<p align="center">
  <img src="assets/cuyax-mark.svg" width="128" height="128" alt="CUYAX Official Mark">
</p>

<h1 align="center">CUYAX Android Scraper Downloader</h1>

<p align="center"><strong>Save anything, from anywhere.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0%20(Build%2035)-ff4fa3?style=flat-square" alt="CUYAX v1.0.0 Build 35">
  <img src="https://img.shields.io/badge/Android-7.0%2B%20(minSdk%2024)-17121a?style=flat-square" alt="Android 7.0+">
  <img src="https://img.shields.io/badge/Platforms-18%20Verified-ff4fa3?style=flat-square" alt="18 Supported Platforms">
  <img src="https://img.shields.io/badge/License-GPL--3.0--or--later-17121a?style=flat-square" alt="GPL-3.0-or-later">
  <a href="https://itsme-cuya-hub.vercel.app"><img src="https://img.shields.io/badge/Developer%20Hub-itsme--cuya--hub-ff4fa3?style=flat-square" alt="Developer Hub"></a>
</p>

<p align="center">
  <a href="https://github.com/itsmecuya/CUYAX/releases">Releases</a> ·
  <a href="docs/INSTALLATION.md">Instalasi</a> ·
  <a href="docs/USER_GUIDE.md">Panduan Pengguna</a> ·
  <a href="docs/COMPATIBILITY.md">Kompatibilitas</a> ·
  <a href="docs/TROUBLESHOOTING.md">Pemecahan Masalah</a> ·
  <a href="PRIVACY.md">Privasi</a>
</p>

---

> **Status Distribusi Saat Ini:** Paket dokumentasi & rilis ini disiapkan untuk repositori distribusi publik **`itsmecuya/CUYAX`**. Hingga APK rilis bertanda tangan resmi diunggah pada [GitHub Releases](https://github.com/itsmecuya/CUYAX/releases), status rilis biner tetap **Pre-Release (`BELUM SIAP RILIS PUBLIK`)** — jangan mempercayai berkas APK dari sumber tidak resmi.

<details>
<summary><strong>Daftar Isi</strong></summary>

1. [Apa Itu CUYAX?](#apa-itu-cuyax)
2. [Identitas Visual & Arsitektur](#identitas-visual--arsitektur)
3. [Fitur Utama & Utilitas](#fitur-utama--utilitas)
4. [Matriks Kompatibilitas 18 Platform](#matriks-kompatibilitas-18-platform)
5. [Prasyarat & Cara Instalasi](#prasyarat--cara-instalasi)
6. [Panduan Singkat Penggunaan](#panduan-singkat-penggunaan)
7. [Sistem Auto-Update & Verifikasi Keamanan](#sistem-auto-update--verifikasi-keamanan)
8. [Status Screenshot & Pratinjau UI](#status-screenshot--pratinjau-ui)
9. [Pemisahan 4 Repositori Resmi](#pemisahan-4-repositori-resmi)
10. [Dokumentasi Lengkap](#dokumentasi-lengkap)
11. [Komunitas, Dukungan & Donasi](#komunitas-dukungan--donasi)
12. [Lisensi & Atribusi Upstream](#lisensi--atribusi-upstream)

</details>

---

## Apa Itu CUYAX?

**CUYAX** (`com.cuyax.app`) adalah aplikasi pengunduh media Android berarsitektur *local-first* dengan identitas visual **Obsidian-Black & Electric Pink** (`#0B090D` / `#FF4FA3` / `#F4EDF2`) yang dikembangkan oleh **SURYA ALFARIZKY** (`@ITSME.CUYA`, Bandar Lampung, Indonesia).

CUYAX dirancang untuk membantu pengguna menyimpan video, audio, gambar, galeri carousel, maupun dokumen PDF dari **18 platform media & sosial** langsung ke penyimpanan perangkat Android tanpa akun, tanpa pelacak analitik pihak ketiga, dan tetap mempertahankan atribusi sumber terbuka dari proyek upstream `coflyn/Mori` (`GPL-3.0-or-later`).

---

## Identitas Visual & Arsitektur

- **Tema Adaptif**: Mode `"system"` bawaan yang mengikuti pengaturan perangkat, serta mode `"dark"` (Obsidian `#0B090D` + Electric Pink `#FF4FA3`) dan `"light"` (`#FDF9FC` + AA Magenta `#E02C84`) dengan rasio kontras WCAG AA.
- **Asisten Pendamping (CUYA)**: Karakter chibi interaktif (`companion.js`) yang bereaksi terhadap proses analisis, unduhan aktif, dan pengurangan animasi (*Reduce Motion*).
- **Arsitektur 3 Lapisan**:

```text
[ Android Native Shell (com.cuyax.app / com.mori.downloader) ]
  ├─ MainActivity.java       -> Bridge OkHttp, PublicInternetDns (anti-SSRF),
  │                             MemoryCookieJar, DownloadForegroundService,
  │                             & installVerifiedApkUpdate (SHA-256 + cert pin)
  └─ ShareActivity.java      -> Overlay Quick Save dari menu Share Android
        │
[ Capacitor / Web UI Layer (11 Bahasa + RTL ar/ckb) ]
  ├─ Home & Intent           -> Deteksi 18 platform live, Paste/Analyze, Batch
  ├─ Queue & Download Bubble -> Antrean persisten, slot konkuren, pause/retry/promote
  └─ Vault, Gallery & Tools  -> History, pemutar media, Privacy Lock PIN/Biometrik
        │
[ Signed Scraper Engine (bundle.js + bundle.js.sig Ed25519) ]
  └─ 18 Modul Ekstraktor     -> Diverifikasi byte-for-byte terhadap src-scrapers/
```

---

## Fitur Utama & Utilitas

| Kategori | Kemampuan Aktual di Aplikasi |
|---|---|
| **Pengunduhan & Antrean** | Deteksi tautan otomatis untuk 18 platform, mode **Batch** multi-URL, scheduler konkurensi nyata (`1–5` slot), prioritas item (`↑`), jeda/lanjut/ulangi, pencegahan duplikat URL, notifikasi *foreground* Android dengan tombol **Cancel**, serta *Quick Save* via Share Sheet Android (`ShareActivity`). |
| **Brankas, Galeri & Pemutar** | **History** dengan multi-pilih, favorit, filter kategori, dan pratinjau offline; tab **Gallery** yang memindai folder `Download/CUYAX` untuk Video, Audio, Gambar, dan PDF; pemutar media internal dengan *gesture seek*, *fullscreen*, dan penampil PDF offline. |
| **Privasi & Keamanan** | Penyimpanan lokal penuh, `allowBackup="false"`, **Privacy Lock** (PIN + Android `BiometricPrompt` `CryptoObject`), mode **Incognito**, validasi TLS ketat (tanpa opsi bypass SSL), proteksi *path traversal*, serta **Diagnostics** dengan redaksi token/kredensial otomatis. |
| **Utilitas Media (Tools)** | Ekstraktor Audio dari Video (offline), Konverter Gambar (JPG/PNG/WebP), Kompresor PDF, PDF ke Gambar, Kompresor Video & Konverter FPS (offline), Shortlink Resolver, dan *Live Browser Media Sniffer*. *(Catatan jujur: beberapa utilitas eksperimental seperti Image to PDF, TikTok User Finder, dan Username Checker berstatus tahap awal dan memerlukan validasi perangkat lanjutan.)* |
| **Bahasa (11 Lokalisasi)** | Mendukung `en`, `id`, `zh`, `ja`, `ko`, `ar` (RTL), `ckb` (RTL), `ru`, `tl`, `hi`, dan `es`. |

Detail lengkap tersedia pada [docs/FEATURES.md](docs/FEATURES.md).

---

## Matriks Kompatibilitas 18 Platform

CUYAX hanya mencantumkan 18 platform yang memiliki modul scraper dan aturan deteksi URL di dalam kode sumber:

| Platform | Tipe Media Utama | Status Operasional Saat Ini |
|---|---|---|
| **TikTok** | Video (HD/Watermark), Audio MP3, Slideshow Foto, `tt.site` | Aktif |
| **Instagram** | Reels, Postingan Video/Carousel, Stories | Aktif |
| **Twitter / X** | Video multi-resolusi, GIF, Foto | Aktif |
| **Facebook** | Video publik, Reels, Watch (`fb.watch`) | Aktif |
| **Threads** | Video & Foto, tautan pendek `/t/` | Aktif |
| **Spotify** | Track, Album, Playlist (ekstraksi MP3 pihak ketiga) | Aktif |
| **Apple Music** | Track, Album, Playlist | Aktif |
| **Bandcamp** | Track & Album (MP3) | Aktif |
| **Bilibili** | Video, multi-part `?p=`, `b23.tv` / `bili.im` | Aktif |
| **Douyin** | Video & Slideshow foto | Aktif |
| **RedNote (Xiaohongshu)** | Video & Foto Carousel, tautan `xhslink` | Aktif |
| **Pinterest** | Video, Pin Gambar, `pin.it` | Aktif |
| **Pixiv** | Ilustrasi multi-halaman & Ugoira (MP4/GIF/ZIP) | Aktif |
| **Reddit** | Video dengan audio, Gambar, `redd.it` | Aktif |
| **TeraBox** | Berkas & Folder publik yang didukung resolver | Aktif |
| **Weibo** | Video & Gambar postingan publik | Aktif |
| **YouTube** | Video, Shorts, Playlist | **Perlu Perawatan** — Terdampak HTTP 403 / rotasi kunci endpoint konversi eksternal; dijadwalkan pada siklus pembaruan scraper bertanda tangan berikutnya. |
| **SoundCloud** | Track publik & metadata `api-v2` | **Parsial / Perlu Perawatan** — Resolusi metadata track publik berjalan, namun banyak track modern hanya menyediakan stream HLS (`.m3u8`) tanpa MP3 progresif. |

Lihat rincian lengkap batasan dan format pada [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md).

---

## Prasyarat & Cara Instalasi

- **Sistem Operasi**: Android **7.0 (Nougat / API 24)** atau lebih tinggi.
- **Ruang Penyimpanan**: Minimal ~60 MB ruang kosong untuk aplikasi + ruang media di `Download/CUYAX`.
- **Izin Opsional**:
  - Notifikasi (`POST_NOTIFICATIONS` pada Android 13+) untuk melihat progres unduhan latar belakang.
  - Pasang aplikasi tidak dikenal (*Install unknown apps*) hanya jika menginstal pembaruan APK terverifikasi langsung dari dalam aplikasi.

### Langkah Instalasi Resmi (Setelah Rilis Dipublikasikan)

1. Unduh APK bertanda tangan resmi beserta berkas `SHA256SUMS.txt` hanya dari [`https://github.com/itsmecuya/CUYAX/releases`](https://github.com/itsmecuya/CUYAX/releases).
2. Verifikasi integritas berkas sebelum pemasangan:
   ```bash
   sha256sum -c SHA256SUMS.txt
   ```
3. (Opsional bagi pengguna teknis) Pastikan sidik jari sertifikat penandatangan cocok dengan identitas resmi CUYAX:
   ```text
   3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856
   ```
4. Buka berkas APK di perangkat Android dan ikuti dialog pemasangan resmi sistem Android.

Panduan langkah demi langkah dan verifikasi SHA-256 tersedia di [docs/INSTALLATION.md](docs/INSTALLATION.md).

---

## Panduan Singkat Penggunaan

1. **Tempel atau Bagikan Tautan**: Salin URL dari salah satu dari 18 platform, buka CUYAX (indikator platform akan tampil otomatis di bawah kolom input), atau gunakan tombol **Share → CUYAX Quick Save** langsung dari aplikasi asal.
2. **Analisis & Pilih Format**: Ketuk **Analyze**, tinjau pratinjau media, ubah judul bila perlu, lalu ketuk format video/audio/foto atau **Download All / Export PDF** pada galeri multi-foto.
3. **Pantau Antrean**: Ketuk ikon **Download Bubble** di kiri bawah (atau chip **Queue** di header) untuk menjeda, melanjutkan, memprioritaskan item antrean (`↑`), atau membatalkan tugas.
4. **Kelola Hasil**: Semua hasil unduhan dapat diakses melalui tab **History** (termasuk putar offline & filter duplikat) dan tab **Gallery**.

Panduan fitur lanjutan (template nama file, mode batch, folder khusus, Privacy Lock) ada di [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

---

## Sistem Auto-Update & Verifikasi Keamanan

CUYAX memeriksa pembaruan resmi melalui pemisahan endpoint yang ketat:
- **Feed Versi**: `https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json`
- **Halaman Rilis & Aset APK**: `https://github.com/itsmecuya/CUYAX/releases`

Sebelum pemasangan dijalankan di Android, `MainActivity.java` memverifikasi:
1. Host HTTPS resmi pada allowlist GitHub (`github.com/itsmecuya/CUYAX/...` & host CDN rilis resmi GitHub).
2. `packageName == "com.cuyax.app"` dan tidak mengizinkan *downgrade* versi (`versionCode < currentCode`).
3. Digest **SHA-256** berkas APK cocok persis dengan `latest.json`.
4. Sertifikat penandatangan APK cocok dengan pin SHA-256 resmi (`3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`).

Penjelasan mekanisme lengkap tersedia pada [docs/UPDATE_GUIDE.md](docs/UPDATE_GUIDE.md).

---

## Status Screenshot & Pratinjau UI

Direktori [`screenshots/`](screenshots/README.md) saat ini sengaja **belum menyertakan gambar** karena pengambilan screenshot nyata dari browser Chromium maupun perangkat/emulator Android belum dijalankan di lingkungan build kontainer. CUYAX **tidak menggunakan screenshot simulasi atau gambar buatan AI** agar tampilan yang disajikan kepada pengguna tetap 100% akurat terhadap build nyata.

Daftar 5 skenario tangkapan layar yang ditargetkan tersedia pada [`screenshots/README.md`](screenshots/README.md).

---

## Pemisahan 4 Repositori Resmi

| Repositori / URL | Fungsi Resmi |
|---|---|
| [`itsmecuya/cuyax-android`](https://github.com/itsmecuya/cuyax-android) | Source code aplikasi (Android + Capacitor Web + Scraper + Test Suite) |
| [`itsmecuya/CUYAX`](https://github.com/itsmecuya/CUYAX) | Pusat distribusi publik, dokumentasi produk, GitHub Releases, dan aset APK |
| [`itsmecuya/cuyax`](https://github.com/itsmecuya/cuyax) | Feed metadata rilis resmi (`latest.json`) |
| [`itsmecuya/itsme-cuya-developer-hub`](https://github.com/itsmecuya/itsme-cuya-developer-hub) | Sumber katalog [Developer Hub](https://itsme-cuya-hub.vercel.app) |

---

## Dokumentasi Lengkap

| Dokumen | Deskripsi |
|---|---|
| [docs/PRODUCT_SUMMARY.md](docs/PRODUCT_SUMMARY.md) | Ringkasan identitas produk, platform, dan tautan resmi |
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Prasyarat perangkat, unduh resmi, verifikasi SHA-256 & sertifikat |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Penggunaan tunggal, Batch, Share Sheet, Queue, Vault & Privacy Lock |
| [docs/FEATURES.md](docs/FEATURES.md) | Rincian teknis fitur aplikasi dan status utilitas Tools |
| [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md) | Status lengkap 18 platform beserta catatan pemeliharaan jujur |
| [docs/UPDATE_GUIDE.md](docs/UPDATE_GUIDE.md) | Alur auto-update (`latest.json`), cooldown 12 jam, dan verifikasi APK |
| [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Solusi error CDN (403/410/429), izin penyimpanan, dan Diagnostics |
| [docs/FAQ.md](docs/FAQ.md) | Pertanyaan yang sering diajukan pengguna |
| [docs/ACKNOWLEDGEMENTS.md](docs/ACKNOWLEDGEMENTS.md) | Atribusi upstream `coflyn/Mori` & pustaka open-source pihak ketiga |
| [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) | Daftar periksa maintainer sebelum menerbitkan rilis ke publik |
| [PRIVACY.md](PRIVACY.md) | Kebijakan privasi arsitektur lokal & redaksi log Diagnostics |
| [TERMS.md](TERMS.md) | Ketentuan penggunaan wajar & hak cipta konten |
| [CHANGELOG.md](CHANGELOG.md) | Riwayat perubahan resmi `v1.0.0` (Build 35) |
| [RELEASE_TEMPLATE.md](RELEASE_TEMPLATE.md) | Template catatan rilis & verifikasi untuk setiap tag GitHub Releases |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Pemberitahuan lisensi pihak ketiga (`GPL-3.0`, `MPL-2.0`, `MIT`, `Apache-2.0`) |
| [developer-hub/README.md](developer-hub/README.md) | Paket integrasi metadata & dokumentasi untuk ITSME CUYA Developer Hub |

---

## Komunitas, Dukungan & Donasi

- **Developer Hub**: [itsme-cuya-hub.vercel.app](https://itsme-cuya-hub.vercel.app)
- **WhatsApp Channel Resmi**: [Saluran ITSME.CUYA](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d)
- **Grup Komunitas WhatsApp**: [Gabung Diskusi & Masukan](https://chat.whatsapp.com/JPFnTYtMgWk3ZTT5zk7q7d?s=cl&p=a&iam=2)
- **Kontak Pengembang**: [WhatsApp (+62 817-2300-004)](https://wa.me/628172300004)
- **Media Sosial**: [Instagram `@itsme.cuya`](https://www.instagram.com/itsme.cuya/) · [TikTok `@itsme.cuya`](https://www.tiktok.com/@itsme.cuya) · [YouTube `@ITSME-CUYA`](https://www.youtube.com/@ITSME-CUYA)
- **Dukung Pengembangan**: [Trakteer](https://trakteer.id/itsme.cuya) · [Saweria](https://saweria.co/halocuya) · QRIS tersedia langsung di menu **Settings → About Developer** di dalam aplikasi.

---

## Lisensi & Atribusi Upstream

CUYAX didistribusikan di bawah lisensi **GNU General Public License v3.0 or later (`GPL-3.0-or-later`)** ([LICENSE](LICENSE)).

CUYAX mempertahankan atribusi, lisensi, dan provenance dari proyek sumber terbuka **`coflyn/Mori`** (commit baseline [`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`](https://github.com/coflyn/Mori/commit/1b98fa4364ae8f169c07e6f4f95f1398e45259e1)). Untuk setiap rilis biner publik di `itsmecuya/CUYAX`, arsip *corresponding source* pada commit yang sama wajib tersedia sesuai ketentuan GPL-3.0.
