# Pertanyaan yang Sering Diajukan (FAQ) — CUYAX

---

### Apakah CUYAX benar-benar gratis dan bebas iklan?
Ya. CUYAX adalah proyek sumber terbuka berlisensi **GPL-3.0-or-later** tanpa iklan, tanpa akun berbayar, tanpa *paywall*, dan tanpa SDK pelacakan analitik. Dukungan sukarela melalui Trakteer, Saweria, atau QRIS bersifat opsional sepenuhnya.

---

### Mengapa APK rilis belum tersedia sekarang?
Saat ini paket distribusi sedang berada pada tahap **Pre-Release (`BELUM SIAP RILIS PUBLIK`)** hingga seluruh verifikasi CI, penandatanganan APK rilis resmi dengan sertifikat pengembang, arsip *corresponding source* GPL-3.0, dan uji perangkat fisik selesai. Jangan mempercayai APK yang beredar di luar [`https://github.com/itsmecuya/CUYAX/releases`](https://github.com/itsmecuya/CUYAX/releases).

---

### Mengapa ada catatan khusus untuk YouTube dan SoundCloud?
CUYAX mengutamakan transparansi status daripada klaim palsu. Saat ini modul **YouTube** terdampak error HTTP 403 akibat perubahan/rotasi endpoint pihak ketiga, sedangkan **SoundCloud** mendukung metadata track publik namun banyak track modern hanya menyediakan stream HLS (`.m3u8`) tanpa MP3 progresif langsung. Keduanya dicatat jujur pada [COMPATIBILITY.md](COMPATIBILITY.md).

---

### Apakah CUYAX tersedia untuk iOS?
Belum. Rilis publik pertama difokuskan untuk **Android 7.0+ (`minSdk 24`)**. Belum ada paket rilis iOS yang dipublikasikan.

---

### Di mana berkas unduhan saya disimpan?
Secara bawaan berkas disimpan ke folder sistem `Download/CUYAX` di penyimpanan bersama Android, dengan nama berkas yang mengikuti template pilihan Anda di **Settings → Storage**. Anda dapat memilih folder tujuan kustom melalui pemilih folder Android.

---

### Bagaimana cara memastikan APK CUYAX asli dan aman?
1. Unduh hanya dari `https://github.com/itsmecuya/CUYAX/releases`.
2. Periksa hash SHA-256 berkas terhadap `SHA256SUMS.txt` atau [`latest.json`](https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json) resmi di `itsmecuya/CUYAX`.
3. Pastikan sidik jari sertifikat APK cocok dengan `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`.

---

### Di mana source code CUYAX tersedia?
Kode sumber aplikasi berada di [`https://github.com/itsmecuya/cuyax-android`](https://github.com/itsmecuya/cuyax-android), dan setiap rilis biner publik di `itsmecuya/CUYAX` disertai arsip *corresponding source* pada commit yang sama sesuai lisensi **GPL-3.0-or-later**.

---

### Bagaimana jika pemilik platform ingin layanan mereka dihapus atau disesuaikan?
Jika Anda mewakili pemilik platform atau situs web yang tercantum dan ingin mengajukan penyesuaian atau penghapusan modul scraper terkait, silakan buka Issue pada repositori [`itsmecuya/CUYAX`](https://github.com/itsmecuya/CUYAX/issues) atau hubungi pengembang melalui kontak resmi.
