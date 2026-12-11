# Panduan & Status Screenshot CUYAX

> **Status Saat Ini:** 5 tangkapan layar aplikasi nyata (`01-splash-and-theme.png` sampai `05-about-developer-and-qris.png`) telah diambil dari runtime aplikasi CUYAX menggunakan Playwright Chromium pada viewport potret Android `390×844` (`@2x`) melalui [`scripts/capture-screenshots.mjs`](https://github.com/itsmecuya/cuyax-android/blob/main/scripts/capture-screenshots.mjs) dan diverifikasi tanpa rekayasa mockup maupun gambar buatan AI.

## Daftar Screenshot Resmi

| Berkas | Skenario Tampilan Terverifikasi |
|---|---|
| [`01-splash-and-theme.png`](01-splash-and-theme.png) | Layar pembuka (`#cuyaxSplash`) dengan identitas **Obsidian-Black & Electric Pink** serta maskot CUYA. |
| [`02-home-capture-deck.png`](02-home-capture-deck.png) | Halaman **Home** dengan bilah input URL, indikator deteksi platform (`TikTok detected · Ready to analyze`), tombol Paste/Analyze, dan kartu 18 platform. |
| [`03-download-bubble-queue.png`](03-download-bubble-queue.png) | **Floating Download Bubble** dalam keadaan terbuka menampilkan antrean tugas aktif dan kontrol jeda/batal. |
| [`04-settings-and-diagnostics.png`](04-settings-and-diagnostics.png) | Sub-halaman **Diagnostics** dengan status jaringan, konfigurasi native bridge, dan daftar uji konektivitas endpoint resmi. |
| [`05-about-developer-and-qris.png`](05-about-developer-and-qris.png) | Sub-halaman **About Developer** (`SURYA ALFARIZKY` / `@ITSME.CUYA`), tautan komunitas & dukungan, serta kartu QRIS dengan tombol perbesar. |

Untuk memperbarui tangkapan layar secara otomatis sebelum rilis baru, jalankan:

```bash
node scripts/capture-screenshots.mjs --strict
```
