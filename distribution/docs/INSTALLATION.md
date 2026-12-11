# Panduan Instalasi — CUYAX

> **Status Rilis Saat Ini:** Pre-Release. APK rilis bertanda tangan resmi belum dipublikasikan ke [GitHub Releases](https://github.com/itsmecuya/CUYAX/releases). Hanya pasang berkas APK yang terbit di repositori resmi `itsmecuya/CUYAX` setelah lolos verifikasi checksum dan sertifikat.

---

## 1. Prasyarat Perangkat

- **Sistem Operasi**: Android **7.0 (Nougat / API 24)** atau lebih tinggi (`targetSdk 35`).
- **Arsitektur CPU (ABI)**: `arm64-v8a`, `armeabi-v7a`, atau `x86_64`.
- **Ruang Penyimpanan**: Minimal ~60 MB ruang kosong untuk pemasangan aplikasi + ruang bebas untuk media unduhan di `Download/CUYAX`.
- **Platform Lain**: Rilis publik perdana difokuskan pada **Android**. Paket iOS belum dirilis untuk publik.

---

## 2. Langkah Instalasi APK Resmi (Saat Rilis Tersedia)

1. Buka halaman resmi [`https://github.com/itsmecuya/CUYAX/releases`](https://github.com/itsmecuya/CUYAX/releases) dan pastikan tag rilis berstatus **Latest / Published** (bukan *draft* dari sumber tidak dikenal).
2. Unduh berkas APK resmi (`CUYAX v<versi>.apk`) beserta berkas `SHA256SUMS.txt` dari halaman rilis yang sama.
3. **Verifikasi Checksum SHA-256** sebelum memasang:
   ```bash
   sha256sum -c SHA256SUMS.txt
   ```
   Atau di Android / Windows / macOS, bandingkan hash SHA-256 berkas APK dengan nilai 64 karakter hex pada `SHA256SUMS.txt` dan [`latest.json`](https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json).
4. *(Opsional untuk verifikasi lanjutan)* Pastikan sidik jari sertifikat penandatangan APK cocok dengan pin sertifikat resmi CUYAX:
   ```text
   3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856
   ```
   ```bash
   apksigner verify --print-certs "CUYAX v<versi>.apk"
   ```
5. Ketuk berkas APK di pengelola berkas Android. Jika diminta oleh sistem, aktifkan izin **Pasang aplikasi yang tidak dikenal (*Install unknown apps*)** hanya untuk aplikasi pengelola berkas yang Anda gunakan, lalu selesaikan pemasangan.

---

## 3. Izin Opsional Setelah Pemasangan

- **Notifikasi (`POST_NOTIFICATIONS`, Android 13+)**: Untuk menampilkan progres unduhan aktif pada notifikasi *foreground* beserta tombol **Cancel**.
- **Pasang Pembaruan (`REQUEST_INSTALL_PACKAGES`)**: Hanya diminta jika Anda menekan **Install Update** di dalam aplikasi setelah APK pembaruan lolos verifikasi SHA-256 dan sertifikat resmi.

---

## 4. Menjalankan Pratinjau Web / Build dari Source

Untuk pengembang atau kontributor yang ingin menjalankan pratinjau web lokal atau membangun APK debug dari source code resmi (`itsmecuya/cuyax-android`):

```bash
git clone https://github.com/itsmecuya/cuyax-android.git
cd cuyax-android
npm ci
npm run lint
npm test
npm run check:scrapers
npm start
```

Untuk build APK Android debug (membutuhkan Node.js 22, JDK 21, dan Android SDK):

```bash
npx cap sync android
cd android
./gradlew :app:testDebugUnitTest :app:lintDebug :app:assembleDebug
```
