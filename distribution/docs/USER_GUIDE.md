# Panduan Pengguna — CUYAX

Panduan langkah demi langkah untuk mengunduh media, mengelola antrean, menggunakan Share Sheet Android, serta mengatur privasi dan antarmuka di **CUYAX** (`com.cuyax.app`).

---

## 1. Mengunduh Media Tunggal (Direct Capture)

1. Salin tautan media dari salah satu dari **18 platform yang didukung**.
2. Buka **CUYAX**. Jika opsi *Auto Paste* aktif, aplikasi akan menawarkan penempelan tautan setelah splash & dialog pembuka selesai; atau ketuk tombol **Paste** pada bilah aksi utama.
3. Perhatikan indikator deteksi platform (`#detectedPlatformHint`) yang muncul otomatis di bawah tajuk *Direct Capture*.
4. Ketuk **Analyze**. Setelah pratinjau muncul:
   - Anda dapat mengganti judul/nama berkas terlebih dahulu pada kartu hasil.
   - Pilih kualitas video, audio MP3, gambar, atau ketuk **Download All / Export PDF** jika media berupa galeri multi-foto.

---

## 2. Mode Batch (Multi-URL)

1. Ketuk tombol **Batch** di kanan atas kartu *Direct Capture*.
2. Tempel beberapa URL (satu URL per baris) ke area input batch.
3. Ketuk **Analyze batch** untuk memindai seluruh tautan dan memilih item yang ingin dimasukkan ke antrean unduhan.

---

## 3. Quick Save Langsung dari Aplikasi Lain (Android Share Sheet)

1. Saat melihat video, foto, atau lagu di aplikasi pihak ketiga, ketuk tombol **Share**.
2. Pilih **CUYAX** (`ShareActivity`) dari daftar aplikasi berbagi Android.
3. Overlay *Quick Save* akan menganalisis URL secara langsung tanpa perlu menyalin manual, dan memvalidasi tautan dengan kebijakan keamanan URL HTTP(S).

---

## 4. Download Bubble & Scheduler Antrean

Ketuk chip **Queue** di header kanan atas atau tombol **Download Bubble** mengambang di pojok kiri bawah untuk membuka panel antrean:

- **Konkurensi Nyata (`1–5` Slot)**: Atur jumlah unduhan bersamaan di **Settings → Behavior**.
- **Prioritas Item (`↑`)**: Naikkan tugas yang sedang `Queued` agar diproses terlebih dahulu pada slot berikutnya.
- **Pause / Resume / Retry / Cancel**: Hentikan sementara tugas aktif, lanjutkan dari status terjeda, ulangi tugas gagal, atau batalkan seketika (termasuk melalui tombol **Cancel** pada notifikasi *foreground* Android).
- **Pemulihan Tugas Terputus**: Jika aplikasi tertutup saat mengunduh, tugas aktif otomatis dipulihkan sebagai `paused` saat CUYAX dibuka kembali agar tidak hilang.
- **Anti-Duplikat URL**: Mencegah URL yang sama ditambahkan berulang kali ke antrean atau riwayat bila opsi aktif.

---

## 5. History, Gallery & Pemutar Bawaan

- **History**: Menyimpan riwayat tautan dan media lokal Anda. Mendukung filter kategori, penanda favorit, mode pilih banyak (*multi-select*), dan pembersihan otomatis sesuai rentang waktu pilihan.
- **Gallery**: Memindai folder penyimpanan `Download/CUYAX` untuk Video, Audio, Gambar, dan PDF, lengkap dengan pemutar video/audio internal dan penampil PDF offline.
- **Template Nama File**: Di **Settings → Storage**, atur pola penamaan menggunakan placeholder seperti `{platform}`, `{title}`, `{num}`, dan `{date}`.

---

## 6. Privasi, Privacy Lock & Tampilan

- **Mode Samaran (Incognito)**: Menonaktifkan pencatatan unduhan baru ke History lokal.
- **Privacy Lock**: Kunci tab **Gallery**, **History**, atau **Settings** menggunakan **PIN** lokal dan/atau **Biometrik Android** (`BiometricPrompt` dengan pengamanan `CryptoObject`).
- **Tema & Bahasa**: Pilih mode tampilan **System**, **Obsidian Dark**, atau **Daylight Light**, atur 8 aksen warna, aktifkan **Reduce Motion** (termasuk untuk animasi maskot **CUYA**), serta pilih salah satu dari **11 bahasa** (`en`, `id`, `zh`, `ja`, `ko`, `ar` RTL, `ckb` RTL, `ru`, `tl`, `hi`, `es`).
