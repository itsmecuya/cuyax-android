<p align="center">
  <img src="assets/cuyax-icon.svg" width="128" alt="CUYAX black and pink icon">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>Save anything, from anywhere.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0-ff4fa3?style=flat-square" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/Android-Downloader-17121a?style=flat-square" alt="Android downloader">
  <a href="https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d"><img src="https://img.shields.io/badge/WhatsApp-ITSME.CUYA-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="ITSME.CUYA channel"></a>
</p>

CUYAX is an Android media downloader for saving supported videos, photos, and audio directly to your device. It includes download management and built-in media utilities, with a dark interface and pink accents.

## Screenshots

<p align="center">
  <img src="assets/1.webp" width="24%" alt="CUYAX screenshot 1">
  <img src="assets/2.webp" width="24%" alt="CUYAX screenshot 2">
  <img src="assets/3.webp" width="24%" alt="CUYAX screenshot 3">
  <img src="assets/4.webp" width="24%" alt="CUYAX screenshot 4">
</p>

## Installation

The public release is being prepared. No official installable release is published yet.

When available, verified APK builds will be published in [CUYAX Releases](https://github.com/itsme-cuya/CUYAX/releases).

## Project

- Product: **CUYAX**
- Current app version: **1.0.0**
- Android application ID: `com.cuyax.app`
- Development repository: private repository; not intended as a public download endpoint.
- Public project page: [itsme-cuya/CUYAX](https://github.com/itsme-cuya/CUYAX)
- Updates and announcements: [WhatsApp Channel ITSME.CUYA](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d)
- Bug reports: [WhatsApp support](https://wa.me/628172300004)

## Build from source

Requirements: Node.js 22, JDK 21, Android SDK, and Android platform build tools.

```bash
npm ci
npm test
npx cap sync android
cd android
./gradlew assembleDebug
```

The debug APK is generated under `android/app/build/outputs/apk/debug/`.

## License

This distribution includes software governed by the GNU General Public License v3.0. See [LICENSE](LICENSE) and the applicable third-party notices for the corresponding terms.
