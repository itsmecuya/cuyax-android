# Pemecahan Masalah (Troubleshooting) — CUYAX

Gunakan panduan ini untuk mengatasi kendala jaringan, ekstraksi platform, penyimpanan Android, atau pemasangan pembaruan.

---

## 1. Error HTTP 403 / 410 / 429 Saat Mengunduh

- **Penyebab Umum**: Tautan CDN sementara sudah kedaluwarsa (`410`), server sumber menolak *User-Agent* atau mewajibkan header `Referer` tertentu (`403`), atau pembatasan laju (*rate limit* `429`) dari penyedia media.
- **Langkah Perbaikan**:
  1. Jalankan ulang analisis pada URL asli (jangan gunakan tautan CDN lama yang kedaluwarsa).
  2. Pastikan **Header Spoofing** aktif di **Settings → Network**.
  3. Untuk kasus **YouTube HTTP 403**, saat ini modul YouTube berstatus *Perlu Perawatan* akibat rotasi kunci/proteksi endpoint eksternal dan sedang dijadwalkan untuk pembaruan scraper berikutnya.
  4. Untuk **SoundCloud**, beberapa track modern hanya menyediakan stream HLS (`.m3u8`) dan tidak menyediakan berkas MP3 progresif langsung.

---

## 2. Unduhan Gagal atau Terhenti di Latar Belakang

- Pastikan izin **Notifikasi** diaktifkan pada Android 13+ agar *Foreground Service* dapat berjalan stabil tanpa dihentikan agresif oleh penghemat baterai sistem.
- Periksa jumlah slot konkurensi di **Settings → Behavior** (turunkan ke `1` atau `2` jika jaringan tidak stabil).
- Jika unduhan sempat terhenti saat aplikasi ditutup, buka kembali **Download Bubble** dan ketuk **Resume / Retry** pada tugas yang dipulihkan sebagai `paused`.

---

## 3. Berkas Tidak Muncul di Galeri atau Gagal Menulis ke Storage

- Secara bawaan CUYAX menyimpan media ke folder bersama `Download/CUYAX` (atau sub-folder kategori sesuai pengaturan).
- Jika Anda memilih folder kustom atau SD Card dan gagal menulis file, pilih ulang folder melalui **Settings → Storage → Download Folder** agar izin Android SAF (*Storage Access Framework*) diperbarui.
- Gunakan **Settings → Gallery → Rescan Folder** jika file sudah ada di penyimpanan namun belum tampil di tab Gallery.

---

## 4. Pembaruan Dalam Aplikasi Tidak Bisa Memasang APK

- Periksa apakah izin **Install unknown apps** untuk CUYAX sudah diizinkan di pengaturan Android (aplikasi akan mengarahkan ke halaman izin tersebut melalui `openUnknownSourcesSettings()` bila belum aktif).
- Jika muncul error ketidakcocokan SHA-256 atau sertifikat penandatangan, batalkan pemasangan dan unduh ulang APK langsung dari [`https://github.com/itsmecuya/CUYAX/releases`](https://github.com/itsmecuya/CUYAX/releases).

---

## 5. Cara Mengirim Laporan Diagnostics yang Aman

1. Buka **Settings → System Diagnostics**.
2. Ketuk **Run health check** untuk menguji konektivitas 20 endpoint (feed update, GitHub Releases, dan 18 platform).
3. Ketuk **Copy Diagnostics Report**. Laporan otomatis melewati fungsi `redactSensitiveText` untuk menyamarkan token, cookie, header otorisasi, dan path direktori lokal sebelum Anda menempelkannya ke GitHub Issues atau kontak pengembang.
