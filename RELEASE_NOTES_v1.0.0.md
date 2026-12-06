# Public Release Preparation — CUYAX v1.0.0 (Build 35)

> **Draft Status**: Ready for manual publication **only after** `android-ci.yml`, `android-release-apk.yml`, physical-device smoke tests, and `cuyax-source-archive.yml` pass on the same verified commit SHA. Do not publish prior to updating `<COMMIT_SHA>` and verified file checksums below.

---

## Release Title

`CUYAX v1.0.0 (Build 35)`

Suggested Git tag: `v1.0.0` (on `https://github.com/itsme-cuya/CUYAX/releases`)

---

## Draft Public Release Body

```markdown
## CUYAX v1.0.0 (Build 35)

CUYAX is an Android media downloader built with an Obsidian-Black & Pink (`#0b090d` / `#17121a` / `#ff4fa3`) interface, synced with upstream MORI v4.8.0 downloader improvements and hardened for Android.

### What's Included
- **Redesigned Settings & About Developer**: 5 organized settings groups (Application, Download Preferences, Privacy & Security, Support & Community, About), developer profile (`SURYA ALFARIZKY` / `@ITSME.CUYA`), official community/donation links, and built-in QRIS viewer with tap-to-enlarge zoom modal.
- **Download Manager & Foreground Service**: Batch queue selection, concurrent download slots, retry failed items, duplicate URL guard, custom filename templates, and Android foreground notification progress with instant Cancel.
- **Gallery, Player & Offline Tools**: Built-in media player and Gallery tab, PIN + Android biometric lock (`CryptoObject` hardened), `allowBackup="false"`, and offline Image/PDF/Audio utilities.
- **Multilingual UI**: Localized across 11 languages (`en`, `id`, `zh`, `ja`, `ko`, `ar`, `ckb`, `ru`, `tl`, `hi`, `es`) with RTL support for Arabic and Central Kurdish.

### Known Platform Limitations in This Build
- **YouTube**: Currently impacted by upstream HTTP 403 / API key rotation on external conversion endpoints; scheduled for the next signed scraper update.
- **SoundCloud**: Public track metadata resolution works, while modern SoundCloud tracks without progressive MP3 streams rely on HLS (`.m3u8`) fallback with partial format support.

### Verification & Package Identity
- **Application ID**: `com.cuyax.app`
- **Version**: `1.0.0` (`versionCode 35`)
- **Signing Certificate SHA-256**: `3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`
- **Corresponding Source Commit**: `<VERIFIED_40_CHAR_COMMIT_SHA>`

Verify downloaded files before installing:
```bash
sha256sum -c SHA256SUMS.txt
```

### Licensing & Corresponding Source
CUYAX is licensed under the **GNU General Public License v3.0 or later (`GPL-3.0-or-later`)**, preserving upstream MORI (`coflyn/Mori`) and third-party open-source attributions. Full `LICENSE`, `THIRD_PARTY_NOTICES.md`, and the exact corresponding source archive matching this build are attached below.
```

---

## Required Release Attachments Checklist

Before clicking **Publish release** on `https://github.com/itsme-cuya/CUYAX/releases`, verify every item below is attached and listed in `SHA256SUMS.txt`:

- [ ] `CUYAX v1.0.0.apk` (from verified `CUYAX-release-APK` workflow artifact)
- [ ] `app-release.aab` *(optional, from `CUYAX-release-AAB` artifact if distributing AAB)*
- [ ] `CUYAX-corresponding-source-<VERIFIED_40_CHAR_COMMIT_SHA>.zip` (from `cuyax-source-archive.yml`)
- [ ] `CUYAX-source-manifest-<VERIFIED_40_CHAR_COMMIT_SHA>.txt`
- [ ] `SHA256SUMS.txt` (generated over all attached release files above)
- [ ] `LICENSE`
- [ ] `THIRD_PARTY_NOTICES.md`
