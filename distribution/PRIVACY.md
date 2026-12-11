# Kebijakan Privasi — CUYAX Android Scraper Downloader

**CUYAX** (`com.cuyax.app`) dibangun dengan prinsip **local-first** dan **minim pengumpulan data**. Dokumen ini menjelaskan bagaimana data diproses langsung di perangkat Anda sesuai implementasi aktual kode sumber CUYAX.

---

## 1. Data yang Tidak Dikumpulkan Pengembang

CUYAX **tidak** menyertakan SDK analitik iklan, pelacak perilaku pengguna, atau server pengumpul riwayat pengembang.
- Kami **tidak** mewajibkan pembuatan akun atau login ke layanan pengembang.
- Kami **tidak** mengunggah riwayat unduhan, berkas yang Anda simpan, kata sandi/PIN lokal, maupun isi clipboard Anda ke server pengembang.
- Pencadangan cloud sistem Android dinonaktifkan (`android:allowBackup="false"` dan pengecualian `CapacitorStorage`) sehingga data sensitif lokal tidak ikut tersinkron ke backup cloud otomatis.

---

## 2. Data yang Disimpan Secara Lokal di Perangkat

Seluruh data operasional CUYAX disimpan secara lokal pada perangkat Anda:
- **Preferensi Aplikasi & Antrean** (`localStorage`): pengaturan bahasa, mode tema, batas konkurensi, template nama file, riwayat lokal (`mori_history`), antrean unduhan (`cuyax_dl_queue_v1`), waktu cek pembaruan terakhir, serta preferensi dialog sambutan komunitas.
- **Berkas Media Tersimpan**: video, audio, gambar, dan dokumen PDF disimpan ke folder pilihan pengguna (secara bawaan di `Download/CUYAX` pada penyimpanan bersama Android).
- **Mode Samaran (Incognito)**: saat diaktifkan, unduhan baru tidak dicatat ke riwayat lokal aplikasi.
- **Kunci Privasi (Privacy Lock)**: hash PIN lokal dan autentikasi Android `BiometricPrompt` diproses sepenuhnya di perangkat oleh sistem Android tanpa mengirim data biometrik ke luar perangkat.

Pengguna dapat menghapus seluruh riwayat, cache thumbnail, atau mereset data aplikasi kapan saja melalui menu **Settings**.

---

## 3. Koneksi Jaringan Eksternal

CUYAX hanya melakukan koneksi jaringan ke tujuan berikut saat diperlukan oleh fitur yang Anda picu:
1. **Platform / Ekstraktor Media Tujuan**: saat Anda menempel atau menganalisis URL media, aplikasi menghubungi host platform atau resolver terkait untuk mengambil metadata serta aliran unduhan media yang Anda minta.
2. **Pemeriksaan Pembaruan Resmi**: saat pengecekan update dijalankan (otomatis per 12 jam atau manual), aplikasi hanya menghubungi endpoint resmi ber-HTTPS:
   - `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`
   - `https://api.github.com/repos/itsmecuya/CUYAX/releases/latest`
3. **Uji Konektivitas Diagnostics**: hanya berjalan saat Anda menekan tombol **Run health check** di **Settings → Diagnostics** untuk memeriksa keterjangkauan endpoint resmi dan 18 penyedia platform.

Semua koneksi Android melalui bridge internal (`OkHttpClient`) menerapkan validasi TLS penuh dan filter DNS `PublicInternetDns` untuk menolak permintaan menuju IP lokal/privat (proteksi SSRF).

---

## 4. Redaksi Laporan Diagnostics

Jika Anda memilih menyalin laporan Diagnostics untuk membantu pelaporan bug, fungsi `redactSensitiveText` secara otomatis menyamarkan:
- Header `Authorization`, `Cookie`, `Set-Cookie`, `X-API-Key`, dan `Bearer` token;
- Parameter query URL sensitif (`token`, `access_token`, `auth`, `key`, `api_key`, `sig`, `signature`, `expires`, `password`, `secret`, `session`);
- Pola token GitHub (`ghp_`, `github_pat_`, dll.) dan nama direktori pengguna sistem operasi (`/Users/<nama>`, `/home/<nama>`).

---

## 5. Izin Android yang Digunakan

- **Internet & Status Jaringan (`INTERNET`, `ACCESS_NETWORK_STATE`)**: menganalisis tautan, mengunduh media, dan memeriksa pembaruan resmi.
- **Layanan Latar Depan, Wake Lock & Notifikasi (`FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC`, `WAKE_LOCK`, `POST_NOTIFICATIONS`)**: menjaga unduhan berukuran besar tetap berjalan stabil dan menampilkan progres beserta tombol **Cancel**.
- **Penyimpanan (`READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` hingga Android 10 `maxSdkVersion="29"`, serta akses folder unduhan / SAF / `MANAGE_EXTERNAL_STORAGE` opsional saat memilih direktori bebas)**: menyimpan dan menampilkan berkas hasil unduhan di tab Gallery. CUYAX **tidak** mendeklarasikan izin baca media menyeluruh Android 13+ (`READ_MEDIA_IMAGES/VIDEO/AUDIO`).
- **Pemasangan Pembaruan (`REQUEST_INSTALL_PACKAGES`)**: digunakan khusus bila pengguna memilih memasang pembaruan APK resmi CUYAX yang telah lolos verifikasi `com.cuyax.app`, digest SHA-256, dan pin sertifikat penandatangan.

---

## 6. Kontak Terkait Privasi

Untuk pertanyaan mengenai privasi atau laporan kerentanan keamanan, hubungi pengembang melalui:
- GitHub Issues / Security Advisory: [`itsmecuya/CUYAX`](https://github.com/itsmecuya/CUYAX) / [`itsmecuya/cuyax-android`](https://github.com/itsmecuya/cuyax-android)
- WhatsApp Pengembang: [`+62 817-2300-004`](https://wa.me/628172300004)
