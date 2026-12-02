<p align="center">
  <img src="../assets/cuyax-icon.svg" width="128" alt="CUYAX black and pink icon">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>Unduh apa saja, dari mana saja.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Versi-1.0.0-ff4fa3?style=flat-square" alt="Versi 1.0.0">
  <img src="https://img.shields.io/badge/Android-Downloader-17121a?style=flat-square" alt="Pengunduh Android">
  <a href="https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d"><img src="https://img.shields.io/badge/WhatsApp-ITSME.CUYA-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="Kanal ITSME.CUYA"></a>
</p>

CUYAX adalah aplikasi pengunduh media Android untuk menyimpan video, foto, dan audio dari platform yang didukung langsung ke perangkat. Dilengkapi pengelolaan unduhan dan utilitas media dengan tampilan gelap serta aksen merah muda.

## Tangkapan layar

<p align="center">
  <img src="../assets/1.webp" width="24%" alt="Tampilan CUYAX 1">
  <img src="../assets/2.webp" width="24%" alt="Tampilan CUYAX 2">
  <img src="../assets/3.webp" width="24%" alt="Tampilan CUYAX 3">
  <img src="../assets/4.webp" width="24%" alt="Tampilan CUYAX 4">
</p>

## Instalasi

Rilis publik sedang disiapkan. Saat ini belum ada paket instalasi resmi yang dipublikasikan.

Jika sudah tersedia, APK terverifikasi akan diterbitkan melalui [CUYAX Releases](https://github.com/itsme-cuya/CUYAX/releases).

## Informasi proyek

- Produk: **CUYAX**
- Versi aplikasi saat ini: **1.0.0**
- ID aplikasi Android: `com.cuyax.app`
- Halaman proyek publik: [itsme-cuya/CUYAX](https://github.com/itsme-cuya/CUYAX)
- Pengumuman dan pembaruan: [Kanal WhatsApp ITSME.CUYA](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d)
- Laporan bug: [WhatsApp support](https://wa.me/628172300004)

## Build dari source

Persyaratan: Node.js 22, JDK 21, Android SDK, dan Android platform build tools.

```bash
npm ci
npm test
npx cap sync android
cd android
./gradlew assembleDebug
```

APK debug dihasilkan di `android/app/build/outputs/apk/debug/`.

## Lisensi

Distribusi ini mencakup perangkat lunak yang tunduk pada GNU General Public License versi 3.0. Lihat [LICENSE](../LICENSE) dan pemberitahuan komponen pihak ketiga untuk ketentuan yang berlaku.
