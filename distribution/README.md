<p align="center">
  <img src="assets/cuyax-mark.svg" width="128" height="128" alt="CUYAX Official Logo Mark">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>Save anything, from anywhere.</strong><br>
Pengunduh media Android berarsitektur <em>local-first</em> dengan identitas <strong>Obsidian-Black &amp; Electric Pink</strong>.</p>

<p align="center">
  <a href="https://github.com/itsmecuya/CUYAX/releases/latest"><img src="https://img.shields.io/github/v/release/itsmecuya/CUYAX?label=Latest%20Release&color=ff4fa3&style=flat-square" alt="Latest Release"></a>
  <a href="https://github.com/itsmecuya/CUYAX/releases/latest"><img src="https://img.shields.io/github/release-date/itsmecuya/CUYAX?label=Released&color=17121a&style=flat-square" alt="Release Date"></a>
  <a href="https://github.com/itsmecuya/CUYAX/releases"><img src="https://img.shields.io/github/downloads/itsmecuya/CUYAX/total?label=Downloads&color=ff4fa3&style=flat-square" alt="Total Downloads"></a>
  <img src="https://img.shields.io/badge/Android-7.0%2B%20(minSdk%2024)-17121a?style=flat-square" alt="Android 7.0+">
  <img src="https://img.shields.io/badge/Platforms-18%20Supported-ff4fa3?style=flat-square" alt="18 Supported Platforms">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-GPL--3.0--or--later-17121a?style=flat-square" alt="GPL-3.0-or-later"></a>
  <a href="https://itsme-cuya-hub.vercel.app"><img src="https://img.shields.io/badge/Developer%20Hub-itsme--cuya--hub-ff4fa3?style=flat-square" alt="Developer Hub"></a>
</p>

<p align="center">
  <a href="https://github.com/itsmecuya/CUYAX/releases/latest"><strong>Unduh APK Terbaru</strong></a> ·
  <a href="https://github.com/itsmecuya/CUYAX/releases">Catatan Rilis</a> ·
  <a href="docs/INSTALLATION.md">Instalasi</a> ·
  <a href="docs/USER_GUIDE.md">Panduan</a> ·
  <a href="docs/COMPATIBILITY.md">Kompatibilitas</a> ·
  <a href="https://github.com/itsmecuya/cuyax-android">Source Code</a> ·
  <a href="https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json">Update Feed</a>
</p>

---

<!-- CUYAX:RELEASE_STATUS_START -->
> **Unduhan Resmi:** Rilis Android resmi beserta berkas checksum `SHA256SUMS.txt` dan arsip *corresponding source* GPL-3.0 dipublikasikan secara terpusat di [**GitHub Releases (`itsmecuya/CUYAX/releases/latest`)**](https://github.com/itsmecuya/CUYAX/releases/latest). Pastikan berkas APK selalu diverifikasi terhadap `SHA256SUMS.txt` dan sidik jari sertifikat penandatangan resmi `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856` sebelum pemasangan.
<!-- CUYAX:RELEASE_STATUS_END -->

<details>
<summary><strong>Daftar Isi</strong></summary>

1. [Apa Itu CUYAX?](#apa-itu-cuyax)
2. [Pratinjau Antarmuka (Screenshots)](#pratinjau-antarmuka-screenshots)
3. [Fitur Utama & Utilitas](#fitur-utama--utilitas)
4. [Matriks Kompatibilitas 18 Platform](#matriks-kompatibilitas-18-platform)
5. [Cara Instalasi & Verifikasi SHA-256](#cara-instalasi--verifikasi-sha-256)
6. [Panduan Penggunaan Singkat](#panduan-penggunaan-singkat)
7. [Sistem Auto-Update & Keamanan](#sistem-auto-update--keamanan)
8. [FAQ & Pemecahan Masalah](#faq--pemecahan-masalah)
9. [Privasi & Keamanan Data](#privasi--keamanan-data)
10. [Changelog & Ekosistem Repositori Resmi](#changelog--ekosistem-repositori-resmi)
11. [Dokumentasi Lengkap](#dokumentasi-lengkap)
12. [Pengembang, Komunitas & Dukungan](#pengembang-komunitas--dukungan)
13. [Lisensi & Atribusi Upstream](#lisensi--atribusi-upstream)

</details>

---

## Apa Itu CUYAX?

**CUYAX** (`com.cuyax.app`) adalah aplikasi pengunduh media Android gratis dan sumber terbuka (`GPL-3.0-or-later`) yang dikembangkan oleh **SURYA ALFARIZKY** (`@ITSME.CUYA`, Bandar Lampung, Indonesia).

Dirancang dengan pendekatan **local-first** tanpa akun, tanpa iklan, dan tanpa pelacak analitik pihak ketiga, CUYAX membantu Anda menyimpan video, audio, gambar, galeri carousel, maupun dokumen PDF dari **18 platform media & sosial** langsung ke penyimpanan perangkat Android Anda.

- **Identitas Visual Resmi**: **Obsidian Black** (`#0B090D` / `#17121A`), **Electric Pink** (`#FF4FA3` dark / `#E02C84` AA light contrast), dan **Silver** (`#F4EDF2`) bersama asisten chibi **CUYA**.
- **Tema Adaptif**: Mengikuti mode **System** secara bawaan, dengan pilihan **Obsidian Dark** dan **Daylight Light** plus 8 palet aksen dan kontrol *Reduce Motion*.
- **11 Bahasa + RTL**: Mendukung Bahasa Indonesia, Inggris, Mandarin, Jepang, Korea, Arab (RTL), Kurdi Tengah (RTL), Rusia, Tagalog, Hindi, dan Spanyol.

---

## Pratinjau Antarmuka (Screenshots)

<!-- CUYAX:SCREENSHOTS_START -->
| <img src="screenshots/01-splash-and-theme.png" width="220" alt="CUYAX splash screen and adaptive Obsidian-Black & Electric Pink theme"> | <img src="screenshots/02-home-capture-deck.png" width="220" alt="CUYAX home direct capture deck with live 18-platform URL detection"> | <img src="screenshots/03-download-bubble-queue.png" width="220" alt="CUYAX floating download bubble showing concurrent queue"> |
| --- | --- | --- |
| **Splash & Adaptive Theme** | **Home & URL Detection** | **Download Bubble & Queue** |

| <img src="screenshots/04-settings-and-diagnostics.png" width="220" alt="CUYAX System Diagnostics view inside Settings"> | <img src="screenshots/05-about-developer-and-qris.png" width="220" alt="CUYAX About Developer profile for Surya Alfarizky and QRIS donation card"> |
| --- | --- |
| **Settings & Diagnostics** | **About Developer & QRIS** |

Seluruh tangkapan layar di atas diambil langsung dari runtime aplikasi CUYAX melalui [`scripts/capture-screenshots.mjs`](https://github.com/itsmecuya/cuyax-android/blob/main/scripts/capture-screenshots.mjs) tanpa rekayasa mockup maupun gambar buatan AI.
<!-- CUYAX:SCREENSHOTS_END -->

---

## Fitur Utama & Utilitas

| Kategori | Kemampuan Aktual di Aplikasi |
|---|---|
| **Direct Capture & Share Sheet** | Deteksi otomatis tautan untuk 18 platform di kolom input, mode **Batch** multi-URL, serta *Quick Save* langsung dari menu Share Android (`ShareActivity`). |
| **Scheduler Antrean & Download Bubble** | Antrean persisten (`cuyax_dl_queue_v1`), slot konkuren yang dapat diatur (`1–5`), promosi prioritas (`↑`), jeda/lanjut/ulangi/batal, pemulihan tugas terputus, pencegahan duplikat URL, dan notifikasi *foreground* Android dengan tombol **Cancel**. |
| **Brankas, Galeri & Pemutar** | **History** dengan multi-pilih, favorit, filter kategori, dan pratinjau offline; tab **Gallery** yang memindai folder `Download/CUYAX` untuk Video, Audio, Gambar, dan PDF; pemutar media internal dengan *gesture seek* & *fullscreen*; serta penampil PDF offline. |
| **Utilitas Media (Tools)** | Ekstraktor Audio offline, Konverter Gambar (JPG/PNG/WebP), Kompresor PDF, PDF ke Gambar, Kompresor Video & Konverter FPS offline, Shortlink Resolver, dan *Live Browser Media Sniffer*. *(Catatan transparan: utilitas Image to PDF, TikTok User Finder, dan Username Checker berstatus eksperimental tahap awal.)* |
| **Keamanan & Diagnostics** | Validasi TLS penuh tanpa bypass SSL, `PublicInternetDns` anti-SSRF, *Privacy Lock* (PIN + Android `BiometricPrompt` `CryptoObject`), mode **Incognito**, `allowBackup="false"`, dan **Diagnostics** 20 endpoint dengan redaksi token otomatis (`redactSensitiveText`). |

Rincian teknis lengkap tersedia pada [docs/FEATURES.md](docs/FEATURES.md).

---

## Matriks Kompatibilitas 18 Platform

CUYAX hanya mencantumkan 18 platform yang memiliki modul scraper dan aturan deteksi URL terverifikasi di dalam kode sumber:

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
| **YouTube** | Video, Shorts, Playlist | **Perlu Perawatan** — Terdampak HTTP 403 / rotasi kunci endpoint konversi pihak ketiga; dijadwalkan pada pembaruan scraper bertanda tangan berikutnya. |
| **SoundCloud** | Track publik & metadata `api-v2` | **Parsial / Perlu Perawatan** — Metadata track publik berjalan, namun banyak track modern hanya menyediakan stream HLS (`.m3u8`) tanpa MP3 progresif langsung. |

- **Kompatibilitas Perangkat**: Android **7.0+ (`minSdk 24`, `targetSdk 35`)** untuk arsitektur `arm64-v8a`, `armeabi-v7a`, dan `x86_64`. Paket iOS belum dirilis untuk publik.
- Rincian lengkap tersedia di [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md).

---

## Cara Instalasi & Verifikasi SHA-256

1. Unduh berkas APK resmi beserta `SHA256SUMS.txt` hanya dari [**GitHub Releases Terbaru**](https://github.com/itsmecuya/CUYAX/releases/latest).
2. Verifikasi keutuhan berkas sebelum pemasangan:
   ```bash
   sha256sum -c SHA256SUMS.txt
   ```
3. *(Opsional)* Pastikan sidik jari sertifikat penandatangan APK cocok persis dengan sertifikat resmi CUYAX:
   ```text
   3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856
   ```
   ```bash
   apksigner verify --print-certs CUYAX-v*.apk
   ```
4. Buka APK di perangkat Android Anda, berikan izin *Install unknown apps* hanya pada pengelola berkas yang Anda gunakan bila diminta, lalu selesaikan pemasangan.

Lihat panduan lengkap di [docs/INSTALLATION.md](docs/INSTALLATION.md).

---

## Panduan Penggunaan Singkat

1. **Tempel atau Bagikan URL**: Salin tautan dari salah satu dari 18 platform dan ketuk **Paste → Analyze**, atau gunakan **Share → CUYAX** langsung dari aplikasi asal.
2. **Pilih Format atau Batch**: Ubah judul bila perlu, pilih resolusi/format atau **Download All / Export PDF** pada galeri foto, atau aktifkan **Batch** untuk banyak tautan sekaligus.
3. **Kelola Antrean & Hasil**: Buka **Download Bubble** / **Queue** untuk menjeda, memprioritaskan (`↑`), mengulangi, atau membatalkan tugas. Seluruh berkas tersimpan dapat diakses melalui tab **History** dan **Gallery** (`Download/CUYAX`).

Panduan lengkap tersedia di [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

---

## Sistem Auto-Update & Keamanan

CUYAX memeriksa pembaruan secara otomatis setiap **12 jam** (atau manual via **Settings → Check for Updates**):
- **Feed Versi Resmi**: [`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`](https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json) *(berada pada repositori distribusi yang sama: `itsmecuya/CUYAX`)*
- **Halaman Rilis Resmi**: [`https://github.com/itsmecuya/CUYAX/releases`](https://github.com/itsmecuya/CUYAX/releases)

Sebelum installer sistem dijalankan, kode native Android (`MainActivity.java`) memverifikasi:
1. Seluruh URL unduhan dan redirect berada di allowlist HTTPS resmi GitHub (`itsmecuya/CUYAX` & host aset resmi GitHub).
2. Identitas paket `com.cuyax.app` cocok dan `versionCode` tidak mengalami *downgrade*.
3. Digest **SHA-256** berkas APK cocok persis dengan nilai pada `latest.json`.
4. Sertifikat penandatangan APK cocok dengan pin SHA-256 `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`.

Rincian lengkap tersedia di [docs/UPDATE_GUIDE.md](docs/UPDATE_GUIDE.md).

---

## FAQ & Pemecahan Masalah

- **Pertanyaan Umum**: Lihat [docs/FAQ.md](docs/FAQ.md) untuk jawaban mengenai lisensi GPL-3.0, lokasi penyimpanan `Download/CUYAX`, status YouTube/SoundCloud, serta permintaan penyesuaian platform.
- **Kendala Error HTTP 403/410/429, Storage, atau Pembaruan**: Lihat [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) dan gunakan **Settings → System Diagnostics → Run health check** (laporan yang disalin otomatis disamarkan oleh `redactSensitiveText`).

---

## Privasi & Keamanan Data

- **Tanpa Akun & Tanpa Analitik**: Tidak ada SDK iklan, pelacak perilaku, atau server pengumpul riwayat pengembang.
- **Kontrol Lokal Penuh**: `android:allowBackup="false"`, *Privacy Lock* (PIN + `BiometricPrompt` `CryptoObject`), mode **Incognito**, validasi TLS ketat, dan filter DNS anti-SSRF (`PublicInternetDns`).
- **Kebijakan Lengkap**: [PRIVACY.md](PRIVACY.md) dan [TERMS.md](TERMS.md).

---

## Changelog & Ekosistem Repositori Resmi

- **Riwayat Versi**: Lihat [CHANGELOG.md](CHANGELOG.md) serta catatan tiap rilis pada [GitHub Releases](https://github.com/itsmecuya/CUYAX/releases).

| Repositori / URL | Fungsi Resmi |
|---|---|
| [`itsmecuya/cuyax-android`](https://github.com/itsmecuya/cuyax-android) | Source code aplikasi (Android + Capacitor Web + Scraper + Test Suite) |
| [`itsmecuya/CUYAX`](https://github.com/itsmecuya/CUYAX) | Pusat distribusi publik, dokumentasi produk, GitHub Releases, aset APK resmi, serta host update feed [`latest.json`](https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json) *(catatan: `itsmecuya/CUYAX` dan `itsmecuya/cuyax` merupakan repositori yang sama)* |
| [`itsmecuya/itsme-cuya-developer-hub`](https://github.com/itsmecuya/itsme-cuya-developer-hub) | Sumber katalog [**Developer Hub**](https://itsme-cuya-hub.vercel.app) |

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
| [CHANGELOG.md](CHANGELOG.md) | Riwayat perubahan resmi setiap rilis |
| [RELEASE_TEMPLATE.md](RELEASE_TEMPLATE.md) | Template catatan rilis & verifikasi untuk setiap tag GitHub Releases |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) | Pemberitahuan lisensi pihak ketiga (`GPL-3.0`, `MPL-2.0`, `MIT`, `Apache-2.0`) |
| [developer-hub/README.md](developer-hub/README.md) | Paket integrasi metadata & dokumentasi untuk ITSME CUYA Developer Hub |

---

## Pengembang, Komunitas & Dukungan

- **Pengembang**: **SURYA ALFARIZKY** (`@ITSME.CUYA`, Bandar Lampung, Indonesia)
- **Developer Hub**: [itsme-cuya-hub.vercel.app](https://itsme-cuya-hub.vercel.app)
- **WhatsApp Channel Resmi**: [Saluran ITSME.CUYA](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d)
- **Grup Komunitas WhatsApp**: [Gabung Diskusi & Masukan](https://chat.whatsapp.com/JPFnTYtMgWk3ZTT5zk7q7d?s=cl&p=a&iam=2)
- **Kontak Pengembang**: [WhatsApp (+62 817-2300-004)](https://wa.me/628172300004)
- **Media Sosial**: [Instagram `@itsme.cuya`](https://www.instagram.com/itsme.cuya/) · [TikTok `@itsme.cuya`](https://www.tiktok.com/@itsme.cuya) · [YouTube `@ITSME-CUYA`](https://www.youtube.com/@ITSME-CUYA)
- **Dukung Pengembangan**: [Trakteer](https://trakteer.id/itsme.cuya) · [Saweria](https://saweria.co/halocuya) · QRIS tersedia langsung di menu **Settings → About Developer** di dalam aplikasi.

---

## Lisensi & Atribusi Upstream

CUYAX didistribusikan di bawah lisensi **GNU General Public License v3.0 or later (`GPL-3.0-or-later`)** ([LICENSE](LICENSE)).

CUYAX mempertahankan atribusi, lisensi, dan provenance dari proyek sumber terbuka **`coflyn/Mori`** (commit baseline [`1b98fa4364ae8f169c07e6f4f95f1398e45259e1`](https://github.com/coflyn/Mori/commit/1b98fa4364ae8f169c07e6f4f95f1398e45259e1)). Untuk setiap rilis biner publik di `itsmecuya/CUYAX`, arsip *corresponding source* pada commit yang sama wajib dilampirkan pada GitHub Release sesuai ketentuan GPL-3.0.
