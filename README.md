<p align="center">
  <img src="assets/cuyax-mark.svg" width="128" alt="CUYAX official logo mark">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>Save anything, from anywhere.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0-ff4fa3?style=flat-square" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/Android-Media%20Downloader-17121a?style=flat-square" alt="Android media downloader">
  <img src="https://img.shields.io/badge/Platforms-18%20Supported-ff4fa3?style=flat-square" alt="18 Supported Platforms">
  <a href="https://github.com/itsmecuya/CUYAX/releases"><img src="https://img.shields.io/badge/Download-GitHub%20Releases-ff4fa3?style=flat-square" alt="GitHub Releases"></a>
</p>

**CUYAX** is an Android media downloader with an **Obsidian-Black & Pink** identity (`#0b090d` / `#17121a` / `#ff4fa3`), synchronized with upstream MORI v4.8.0 improvements while preserving CUYAX branding, package identity (`com.cuyax.app`), and native Android hardening.

## Highlights

- **18 Supported Platforms**: YouTube, TikTok, Instagram, Twitter/X, Facebook, Threads, SoundCloud, Weibo, Spotify, Apple Music, Bandcamp, Pinterest, Bilibili, Douyin, RedNote, Pixiv, Reddit, and TeraBox.
- **Redesigned Home & Navigation**: Minimalist header with Quick History/Settings access, floating media URL bar, split **Paste / Analyze** FAB, result cards with title renaming, and floating Download Bubble.
- **Batch & Queue Downloader**: Item selection, concurrent download queue, retry failed items, duplicate URL prevention, custom filename templates, and Android foreground notification progress with instant **Cancel**.
- **History, Gallery & Privacy Lock**: Multi-select history actions, unread indicator, built-in media player & Gallery tab, PIN + Android Biometric lock (`CryptoObject` hardened), and `allowBackup="false"`.
- **Diagnostics & Offline Tools**: System Diagnostics dashboard plus offline/online media utilities (Live Sniffer, Audio Extractor, Image/PDF/Video converters, Link Resolver).
- **Official WhatsApp Community Channel**: https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d

> **Note on Tools & Scraper Source**: Editable scraper sources (`src-scrapers/`) and the deterministic compiler (`scripts/compile-scrapers.mjs`) have been restored and are checked byte-for-byte against the committed bundle and Ed25519 signature in CI. Some utilities inside the Tools menu (Image to PDF, TikTok User Finder, Username Checker) remain early-stage/experimental and require separate device validation.

## Download

Official Android builds will be published on [CUYAX GitHub Releases](https://github.com/itsmecuya/CUYAX/releases). Only builds explicitly marked as releases should be treated as public downloads.

## Project identity

- Product name: **CUYAX**
- Current app version: **1.0.0** (`versionCode 35`)
- Android application ID: `com.cuyax.app`
- Source code repository: [itsmecuya/cuyax-android](https://github.com/itsmecuya/cuyax-android)
- Public release & update feed repository: [itsmecuya/CUYAX](https://github.com/itsmecuya/CUYAX) (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` — `itsmecuya/CUYAX` and `itsmecuya/cuyax` refer to the same repository)
- Developer GitHub profile: [itsmecuya](https://github.com/itsmecuya)
- Developer Hub: [itsme-cuya-hub.vercel.app](https://itsme-cuya-hub.vercel.app) ([source](https://github.com/itsmecuya/itsme-cuya-developer-hub))
- Support: [WhatsApp](https://wa.me/628172300004) · [Instagram](https://instagram.com/itsme.cuya) · [WhatsApp Channel](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d) · [WhatsApp Community](https://chat.whatsapp.com/JPFnTYtMgWk3ZTT5zk7q7d?s=cl&p=a&iam=2)

## Build from source

Requirements: Node.js 22, JDK 21, Android SDK, and Android platform build tools.

```bash
npm ci
npm run lint
npm test
npm run check:scrapers
npx cap sync android
cd android
./gradlew :app:testDebugUnitTest :app:lintDebug :app:assembleDebug
```

The debug APK is generated under `android/app/build/outputs/apk/debug/`.

For local web preview:

```bash
npm start
```

## License and source availability

CUYAX is distributed under the GNU General Public License v3.0. Preserve the applicable upstream copyright and license notices (`coflyn/Mori`). For every public binary release, the corresponding complete source code and required notices must be made available to recipients.

See [LICENSE](LICENSE), [LICENSE_AUDIT.md](LICENSE_AUDIT.md), [SECURITY.md](SECURITY.md), and [sbom.cdx.json](sbom.cdx.json). The exact-commit corresponding-source package can be generated with the manual [CUYAX Corresponding Source Archive workflow](.github/workflows/cuyax-source-archive.yml); its artifact must be attached to the matching public release before distributing the binary.
