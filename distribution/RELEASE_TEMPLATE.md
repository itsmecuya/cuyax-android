# Template Catatan Rilis Publik — CUYAX

> Gunakan template ini saat menerbitkan rilis resmi di `https://github.com/itsmecuya/CUYAX/releases` **hanya setelah** CI, penandatanganan APK rilis resmi, uji perangkat fisik, dan pembuatan arsip corresponding source lulus pada commit SHA yang sama.

```markdown
## CUYAX v<VERSION_NAME> (Build <VERSION_CODE>)

Rilis resmi **CUYAX Android Scraper Downloader** (`com.cuyax.app`) untuk Android 7.0+ (`minSdk 24`).

### Ringkasan Perubahan
- <Sorotan fitur / perbaikan utama 1>
- <Sorotan fitur / perbaikan utama 2>
- <Pembaruan keamanan atau kompatibilitas platform>

### Catatan Kompatibilitas Platform
- **Aktif**: TikTok, Instagram, Twitter/X, Facebook, Threads, Spotify, Apple Music, Bandcamp, Bilibili, Douyin, RedNote, Pinterest, Pixiv, Reddit, TeraBox, Weibo
- **Catatan Khusus**:
  - YouTube: <status aktual pada rilis ini>
  - SoundCloud: <status aktual pada rilis ini>

### Identitas Paket & Verifikasi Keamanan
- **Application ID**: `com.cuyax.app`
- **Version**: `<VERSION_NAME>` (`versionCode <VERSION_CODE>`)
- **Signing Certificate SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **APK SHA-256**: `<LOWERCASE_64_HEX_APK_SHA256>`
- **Source Commit SHA**: `<VERIFIED_40_CHAR_COMMIT_SHA>`

Verifikasi integritas berkas sebelum pemasangan:
\`\`\`bash
sha256sum -c SHA256SUMS.txt
\`\`\`

### Lampiran Wajib Rilis Publik (GPL-3.0-or-later)
- `CUYAX v<VERSION_NAME>.apk` (bertanda tangan resmi)
- `CUYAX-corresponding-source-<COMMIT_SHA>.zip`
- `CUYAX-source-manifest-<COMMIT_SHA>.txt`
- `SHA256SUMS.txt`
- `LICENSE`
- `THIRD_PARTY_NOTICES.md`

### Saluran & Dukungan Resmi
- Developer Hub: https://itsme-cuya-hub.vercel.app
- WhatsApp Channel: https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d
- Komunitas WhatsApp: https://chat.whatsapp.com/JPFnTYtMgWk3ZTT5zk7q7d?s=cl&p=a&iam=2
```
