<p align="center">
  <img src="assets/cuyax-icon.svg" width="128" alt="CUYAX black and pink icon">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>Save anything, from anywhere.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0-ff4fa3?style=flat-square" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/Android-Media%20Downloader-17121a?style=flat-square" alt="Android media downloader">
  <a href="https://github.com/itsme-cuya/CUYAX/releases"><img src="https://img.shields.io/badge/Download-GitHub%20Releases-ff4fa3?style=flat-square" alt="GitHub Releases"></a>
</p>

**CUYAX** is an Android media downloader with a distinct black-and-pink identity. The first release focuses on its core downloader experience: take a supported media link, fetch available media, and save it directly to the device.

## Current release scope

- Core media downloader and download management.
- Share or paste supported media links into CUYAX.
- WhatsApp connection and configured channel shortcut.
- Official WhatsApp community channel: https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d
- Dark interface with CUYAX black-and-pink branding.

### Tools status

The Tools menu is still an early-stage area and is not yet considered fully reliable:

| Tool | Current status |
|---|---|
| Image to PDF | Known issue; currently not working correctly |
| TikTok User Finder | Known issue; requires repair |
| Username Checker | Results need accuracy improvements |
| MORI Username Checker | Results need accuracy improvements |

These limitations do not change the current focus of the first release: the downloader has passed the user's physical-device smoke test. Tools improvements are planned for subsequent updates.

## Screenshots

<p align="center">
  <img src="assets/1.webp" width="24%" alt="CUYAX screenshot 1">
  <img src="assets/2.webp" width="24%" alt="CUYAX screenshot 2">
  <img src="assets/3.webp" width="24%" alt="CUYAX screenshot 3">
  <img src="assets/4.webp" width="24%" alt="CUYAX screenshot 4">
</p>

## Download

Official Android builds will be published on [CUYAX GitHub Releases](https://github.com/itsme-cuya/CUYAX/releases). Only builds explicitly marked as releases should be treated as public downloads.

## Project identity

- Product name: **CUYAX**
- Current app version: **1.0.0**
- Android application ID: `com.cuyax.app`
- Development source: this private repository.
- Public release page: [itsme-cuya/CUYAX](https://github.com/itsme-cuya/CUYAX)
- Support: [WhatsApp](https://wa.me/628172300004)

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

## License and source availability

CUYAX is distributed under the GNU General Public License v3.0. Preserve the applicable upstream copyright and license notices. For every public binary release, the corresponding complete source code and required notices must be made available to recipients, even though the day-to-day development repository remains private. The public release must include a corresponding source archive or an equivalent GPL-compliant source offer.

See [LICENSE](LICENSE) and applicable third-party notices.
