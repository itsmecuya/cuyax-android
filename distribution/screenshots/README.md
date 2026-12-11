# Panduan & Status Screenshot CUYAX

> **Status Saat Ini:** Belum ada tangkapan layar aplikasi di direktori ini.  
> Lingkungan pengembangan kontainer tidak memiliki browser Chromium atau emulator Android untuk merender tangkapan layar nyata. **CUYAX tidak menyertakan screenshot simulasi atau gambar buatan AI.**

## Daftar Screenshot Resmi yang Harus Diambil Sebelum Rilis Publik

Setelah membangun atau menjalankan pratinjau aplikasi pada perangkat Android fisik, emulator, atau browser Chromium nyata, ambil dan simpan berkas PNG/WebP bersih (resolusi potret Android konsisten) ke direktori ini dengan nama berikut:

| Nama Berkas Target | Skenario Tampilan yang Harus Ditangkap |
|---|---|
| `01-splash-and-theme.png` | Layar pembuka (`#cuyaxSplash`) dan tampilan adaptif Dark Obsidian (`#0B090D` / `#FF4FA3`) maupun mode Light (`#E02C84`). |
| `02-home-capture-deck.png` | Halaman **Home** dengan bilah input URL, indikator deteksi platform (`#detectedPlatformHint`), tombol Paste/Analyze, serta kartu hasil analisis. |
| `03-download-bubble-queue.png` | **Floating Download Bubble** dalam keadaan terbuka menampilkan antrean aktif, item terantre (`Queued` dengan tombol prioritas `↑`), dan telemetri kecepatan/ETA. |
| `04-settings-and-diagnostics.png` | Menu utama **Settings** 5 grup dan sub-halaman **Diagnostics** setelah menjalankan uji konektivitas 20 endpoint. |
| `05-about-developer-and-qris.png` | Sub-halaman **About Developer** (`SURYA ALFARIZKY` / `@ITSME.CUYA`) dengan kartu QRIS dan modal zoom QRIS yang tajam. |

Setelah berkas screenshot ditambahkan, perbarui bagian **Status Screenshot & Pratinjau UI** pada `distribution/README.md` untuk menampilkannya.
