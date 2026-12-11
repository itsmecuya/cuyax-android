# Matriks Kompatibilitas — CUYAX

Dokumen ini mencantumkan kompatibilitas perangkat lunak dan status operasional aktual dari **18 platform** yang memiliki modul scraper di dalam kode sumber CUYAX (`src-scrapers/`).

---

## 1. Kompatibilitas Sistem & Perangkat

| Komponen | Spesifikasi Aktual |
|---|---|
| **Android Minimum** | Android 7.0 (API 24 / `minSdkVersion 24`) |
| **Android Target** | Android 15 (API 35 / `targetSdkVersion 35`) |
| **ABI yang Didukung** | `arm64-v8a`, `armeabi-v7a`, `x86_64` |
| **Application ID** | `com.cuyax.app` |
| **Versi Saat Ini** | `1.0.0` (`versionCode: 35`) |
| **iOS** | Belum dirilis — fokus rilis publik perdana adalah Android |
| **Web Preview (Pengembang)** | Node.js 22 + Express (`npm start` di `http://0.0.0.0:3000`) |

---

## 2. Status Aktual 18 Platform Media

> Catatan: Layanan pihak ketiga dapat mengubah struktur halaman, token API, atau kebijakan pembatasan laju (*rate limit*) sewaktu-waktu. Tabel ini hanya mencantumkan status berdasarkan modul yang ada di repositori saat ini tanpa klaim berlebihan.

| # | Platform | Jenis Media yang Didukung | Status Saat Ini | Catatan Teknis |
|---|---|---|---|---|
| 1 | **TikTok** | Video (HD / Watermark), Audio MP3, Slideshow Foto | **Aktif** | Mendukung URL standar maupun tautan pendek `tt.site` / `vt.tiktok.com` / `vm.tiktok.com`. |
| 2 | **Instagram** | Reels, Postingan Video, Carousel Foto, Stories publik | **Aktif** | Konten akun privat memerlukan dukungan akses publik sesuai batas scraper. |
| 3 | **Twitter / X** | Video multi-resolusi, GIF, Foto | **Aktif** | Mendukung `twitter.com` dan `x.com`. |
| 4 | **Facebook** | Video publik, Reels, Watch | **Aktif** | Mendukung tautan `fb.watch` dan `facebook.com`. |
| 5 | **Threads** | Video & Foto postingan publik | **Aktif** | Mendukung tautan `threads.net`, `threads.com`, dan path pendek `/t/`. |
| 6 | **Spotify** | Track, Album, Playlist (ekstraksi MP3 pihak ketiga) | **Aktif** | Bergantung pada resolver konversi pihak ketiga yang tersedia. |
| 7 | **Apple Music** | Track, Album, Playlist | **Aktif** | Mengambil metadata lagu dan tautan unduhan melalui resolver. |
| 8 | **Bandcamp** | Track & Album (MP3) | **Aktif** | Mendukung halaman track dan album publik Bandcamp. |
| 9 | **Bilibili** | Video, multi-part `?p=`, `b23.tv` / `bili.im` | **Aktif** | Mendukung tautan pendek dan pemilihan part video. |
| 10 | **Douyin** | Video & Slideshow foto | **Aktif** | Menyertakan resolver tautan pendek `v.douyin.com` dan konversi `/share/slides/`. |
| 11 | **RedNote (Xiaohongshu)** | Video & Carousel Foto | **Aktif** | Mendukung `xiaohongshu.com` dan tautan pendek `xhslink.com`. |
| 12 | **Pinterest** | Video, Pin Gambar, `pin.it` | **Aktif** | Mendukung resolusi tautan pendek `pin.it`. |
| 13 | **Pixiv** | Ilustrasi multi-halaman & Ugoira (MP4/GIF/ZIP) | **Aktif** | Mendukung ekspor animasi Ugoira dan galeri ilustrasi. |
| 14 | **Reddit** | Video dengan audio, Gambar, `redd.it` | **Aktif** | Mendukung tautan pendek `redd.it` dan postingan media Reddit. |
| 15 | **TeraBox** | Berkas & Folder publik | **Aktif** | Bergantung pada ketersediaan resolver tautan berbagi TeraBox publik. |
| 16 | **Weibo** | Video & Gambar postingan publik | **Aktif** | Mendukung `weibo.com` dan `weibo.cn`. |
| 17 | **YouTube** | Video, Shorts, Playlist | **Perlu Perawatan** | Saat ini terdampak respons **HTTP 403** akibat rotasi kunci/proteksi endpoint pihak ketiga; perbaikan dijadwalkan pada pembaruan scraper bertanda tangan berikutnya. |
| 18 | **SoundCloud** | Track publik & metadata `api-v2` | **Parsial / Perlu Perawatan** | Resolusi metadata track publik berjalan, namun banyak track modern hanya menyediakan stream HLS (`.m3u8`) tanpa berkas MP3 progresif langsung. |
