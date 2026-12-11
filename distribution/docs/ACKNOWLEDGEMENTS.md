# Acknowledgements & Upstream Attributions — CUYAX

CUYAX dibangun dengan menghormati penuh kontribusi proyek sumber terbuka upstream dan pustaka komunitas yang menyertainya.

---

## 1. Upstream Origin

- **`coflyn/Mori` (`@coflyn/mori`)**
  - Repositori: [`https://github.com/coflyn/Mori`](https://github.com/coflyn/Mori)
  - Baseline Commit: `1b98fa4364ae8f169c07e6f4f95f1398e45259e1`
  - Lisensi: `GPL-3.0-or-later`
  - Kontribusi dalam fondasi CUYAX: arsitektur awal mesin pengunduh, modul scraper di `src-scrapers/`, kompiler deterministik `scripts/compile-scrapers.mjs`, kunci verifikasi publik Ed25519 (`cli/bundle-signing-key.pub.pem`), dan perangkat CLI workspace (`cli/`).
  - Catatan warisan (*heritage*): Proyek upstream Mori juga mencantumkan atribusi ke **Scrapr** pada dokumentasinya.

---

## 2. Pustaka & Plugin Sumber Terbuka Utama

| Komponen | Peran di CUYAX | Lisensi |
|---|---|---|
| **Capacitor (`@capacitor/core`, `android`, `app`, `clipboard`, `filesystem`, `haptics`, `network`, `share`, `@capacitor-community/media`)** | Jembatan runtime hybrid Android & API perangkat | MIT |
| **`@capgo/capacitor-native-biometric` (`7.6.0` + backport `8.3.6` `AuthActivity.java`)** | Autentikasi biometrik `BiometricPrompt` dengan pengamanan `CryptoObject` | MPL-2.0 |
| **OkHttp (`4.12.0`) & Okio** | Klien HTTP native Android untuk resolver, unduhan latar depan, & DNS anti-SSRF | Apache-2.0 |
| **AndroidX (`appcompat`, `core`, `core-splashscreen`, `coordinatorlayout`, `biometric`)** | Komponen antarmuka dan kompatibilitas sistem Android | Apache-2.0 |
| **`pdf-lib` (`1.17.1`)** | Pembuatan dan ekspor dokumen PDF langsung di perangkat | MIT |
| **`pdf.js` / `pdfjs-dist`** | Pratinjau dan rendering PDF ke gambar secara offline | Apache-2.0 |
| **`cheerio`** | Parsing HTML ringan untuk ekstraktor & CLI | MIT |
| **`express` (`5.3.0`)** | Server pratinjau web lokal dan proxy `/api/http` & `/api/download` | MIT |
| **`fflate` (`0.8.3`)** | Pemrosesan ZIP/arsip Ugoira dan verifikasi paket | MIT |

Daftar komponen lengkap dan metadata SPDX/PURL tersedia pada [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) serta `sbom.cdx.json` di repositori sumber [`itsmecuya/cuyax-android`](https://github.com/itsmecuya/cuyax-android).
