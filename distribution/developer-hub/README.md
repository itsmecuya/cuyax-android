# Developer Hub Integration Package — CUYAX

Paket integrasi siap pakai untuk mendaftarkan dan menyinkronkan **CUYAX Android Scraper Downloader** (`com.cuyax.app`) pada [`itsmecuya/itsme-cuya-developer-hub`](https://github.com/itsmecuya/itsme-cuya-developer-hub) (`https://itsme-cuya-hub.vercel.app`) dengan standar presentasi setara **CUYARA Core**.

## Isi Paket

- `cuyax.product.json` — Metadata terstruktur produk (`id`, `appId`, `version`, `versionCode`, identitas palet `#0B090D` / `#FF4FA3`, 18 platform, fitur aktual, status screenshot, dan tautan resmi).
- `cuyax.product.snippet.ts` — Snippet TypeScript siap tempel untuk `src/data/products.ts`, `src/data/changelog.ts`, dan `src/data/documentation.ts` (8 bagian standar dokumentasi Hub), termasuk helper transisi aman dari `in_development` ke `released`.
- `notify-developer-hub.yml` — Workflow GitHub Actions (`repository_dispatch` `product-release-published`) yang siap dipasang di `itsmecuya/CUYAX/.github/workflows/` saat rilis APK stabil diterbitkan.
- `INTEGRATION_NOTES.md` — Panduan langkah demi langkah dan aturan invarians `catalog.test.ts`.

> **Catatan Batasan:** Paket ini disiapkan di dalam workspace CUYAX dan **belum** di-commit maupun di-deploy ke repositori `itsmecuya/itsme-cuya-developer-hub` tanpa persetujuan eksplisit pengguna.
