# CUYAX — Final Workspace Handoff Manifest

- **Target Repository**: `itsme-cuya/cuyax-android` (branch `main`)
- **Generated at (UTC)**: `2026-12-06T18:55:11.895Z`
- **Git Baseline Available**: **Tidak** (`.git` tidak ada di container AI Studio; status diff terhadap `origin/main` untuk file pra-ada dicatat sebagai `unknown` sesuai aturan kejujuran audit).
- **Total File Dalam Paket**: `363` file
- **Ringkasan Status**:
  - `added`: `1` (`.env.example`)
  - `modified`: `0` (tidak dapat dipastikan tanpa baseline Git)
  - `unknown`: `362`

## Cakupan Area Kerja yang Terinventarisasi di Workspace
- **Settings & About Developer & QRIS**: `public/index.html`, `public/css/settings.css`, `public/js/modules/settings/*`, `public/js/app.js`, `public/assets/aistudio/qris_5b19eafb.jpg`
- **Lokalisasi (11 Bahasa + RTL)**: `public/js/i18n/index.js`, `public/js/i18n/locales/{ar,ckb,en,es,hi,id,ja,ko,ru,tl,zh}.js`, `android/app/src/main/res/values*/strings.xml`, `translations/*`
- **Runtime WebView, Downloader, Player, Landing & Scrapers**: `public/js/**`, `public/css/**`, `server.js`, `landing/**`, `src-scrapers/**`, `public/js/scrapers/bundle.js`, `public/js/scrapers/bundle.js.sig`, `scripts/compile-scrapers.mjs`
- **Pengujian Otomatis (18 Suites)**: `test/runner.js` dan `test/*.test.mjs` (termasuk `settings_developer_profile.test.mjs`, `settings_and_guide.test.mjs`, `release_workflows.test.mjs`, `cuyax_runtime_bugfixes.test.mjs`, `cuyax_decoupling_and_update.test.mjs`)
- **Workflow CI/CD & Release Preparation**: `.github/workflows/*.yml`, `RELEASE_NOTES_v1.0.0.md`, `RELEASE_RUNBOOK.md`, `CHANGELOG.md`, `README.md`, `GUIDE.md`, `THIRD_PARTY_NOTICES.md`, `LICENSE_AUDIT.md`, `sbom.cdx.json`, `internal-audit/*`
- **Native Android, iOS, CLI & Patches**: `android/**`, `ios/**`, `cli/**`, `patches/**`, `scripts/apply-native-biometric-hardening.mjs`

## Daftar Lengkap File, Status, Fungsi Utama & SHA-256

| Path | Status | Fungsi / Perubahan Utama | SHA-256 |
| --- | --- | --- | --- |
| `.env.example` | `added` | Template env var lokal (PORT=3000) yang dibuat saat setup preview web AI Studio; bebas secret & opsional untuk cuyax-android. | `97fbfbc6ba76b530dbbd25096d61fb361ec99d4d308b32fda3509441db316385` |
| `.github/workflows/android-ci.yml` | `unknown` | Workflow GitHub Actions CI utama (Node 22, JDK 21, lint, check:scrapers, audit, test, cap sync, Gradle test/lint/debug APK). | `446d38aa1a001a71b12456f330edd5d45693b6d6972a5670bc2b0c1b9b9fbbc8` |
| `.github/workflows/android-debug-apk.yml` | `unknown` | Workflow manual build Debug APK untuk verifikasi perangkat. | `d22cd29b93954e0a0b3bb4ea8eff2999adbc1810e2a969d3acaefdbaf815e3d7` |
| `.github/workflows/android-dependency-audit.yml` | `unknown` | Workflow audit dependensi runtime Android Gradle. | `b4052c53601183be6ce361ae2fa506f11aaed861175730a08cecc0d82d325f74` |
| `.github/workflows/android-release-apk.yml` | `unknown` | Workflow manual build Release APK & AAB bertanda tangan resmi (verifikasi 4 secret & SHA-256 sertifikat). | `c89dcaa2aacde15a33d3529b89901d8d9574b337d2f23c2350c37574979f8585` |
| `.github/workflows/cuyax-mori-fork.yml` | `unknown` | Workflow arsip legacy upstream import (dinonaktifkan permanen dengan if: false). | `e68309f30f1fee8bb0222265bb8265e87c5835eb91e30c13e83e32d32880a39d` |
| `.github/workflows/cuyax-source-archive.yml` | `unknown` | Workflow manual pembuat arsip corresponding-source persis berdasarkan commit SHA 40-karakter. | `1ce075fa5f7d9ff5bcad00b238957a993e85ddff073a74300737f6b07a6007f8` |
| `.github/workflows/sanity.yml` | `unknown` | Workflow sanity check runner GitHub Actions. | `868819cecd54528ba1ff629e04511ae41fd617f1e0046438e546d1688b7717e3` |
| `.gitignore` | `unknown` | Aturan pengecualian Git (Gradle, node_modules, APK/AAB, keystore, iOS Pods, IDE, cpp). | `c325ea0b51aaf51f22a02dc50fa46cfee4742c8d18f102d650aecf83844b6148` |
| `android/.gitignore` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/.gitignore). | `065e4a92a240fe11a0ea230491ad9dabef143f5fd5a3e6884ad6f0395666a971` |
| `android/app/.gitignore` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/app/.gitignore). | `99c54e51ee601a60fbde8016b2cbf717483bc2e92773be86c9247d02a7fa6ea4` |
| `android/app/build.gradle` | `unknown` | Konfigurasi Gradle modul :app Android (applicationId com.cuyax.app, namespace com.mori.downloader, versionCode 35, versionName 1.0.0, release signing via env vars). | `c4445e20c6a2fffcd5b018d9805da8aeee7055e08ee44cbd61b0848ab752b732` |
| `android/app/capacitor.build.gradle` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/app/capacitor.build.gradle). | `964ff64aac120c9d00de6e98040dc2c9f2d7a851e47acb954d3bb315ad0be738` |
| `android/app/proguard-rules.pro` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/app/proguard-rules.pro). | `850a0f28d5cf07b167abf6e2fb6790e6d8e3ab61fc2671ccd0a89f6c7a4ee7a0` |
| `android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java` | `unknown` | Instrumented test Android (ExampleInstrumentedTest.java). | `ff50b4c110a7434312f9af54171f9e8523b015836f707c9b387b76d4c38a97f8` |
| `android/app/src/main/AndroidManifest.xml` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/app/src/main/AndroidManifest.xml). | `300b1a6762ffc532d6bf5faf0a0afa94ee58a04755e33dd36dde5bcec387ff8c` |
| `android/app/src/main/assets/capacitor.config.json` | `unknown` | Aset konfigurasi runtime Capacitor Android (capacitor.config.json). | `4b5708070a31f69f2b5703e3861588aed5eaf2262119d84e63766e273633cd66` |
| `android/app/src/main/assets/capacitor.plugins.json` | `unknown` | Aset konfigurasi runtime Capacitor Android (capacitor.plugins.json). | `c34a0c9a7e54541375abf37e9f820b830828d9dff6d310bf37dee04abdf5e792` |
| `android/app/src/main/java/com/mori/downloader/DownloadForegroundService.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (DownloadForegroundService.java). | `ef954d328b4ac068d9661fc3e719f6893a0845b959bce6789de355e07cf30f3e` |
| `android/app/src/main/java/com/mori/downloader/DownloadPathPolicy.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (DownloadPathPolicy.java). | `93b579e503f1636dd63f0303a76dc7568b10ae2310687fa62f8a648eaa08ea44` |
| `android/app/src/main/java/com/mori/downloader/LimitedResponseReader.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (LimitedResponseReader.java). | `cae7a59818575b110712d3676a245dc066c19d235d356650cf4cb49609a81020` |
| `android/app/src/main/java/com/mori/downloader/MainActivity.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (MainActivity.java). | `bc9ec63561309629e2b1661d08c7ed99e1be11fd1b02e99741f95de215195d7f` |
| `android/app/src/main/java/com/mori/downloader/MainWebViewNavigationPolicy.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (MainWebViewNavigationPolicy.java). | `2943d08c05a58c6682bf7f7814bc2b5248ff052bc522400406bac194b735ec28` |
| `android/app/src/main/java/com/mori/downloader/MemoryCookieJar.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (MemoryCookieJar.java). | `f5f89c872b4b3a71747b8e8d7b328f4990f7388046964068a34ba8a753f24a84` |
| `android/app/src/main/java/com/mori/downloader/PublicInternetDns.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (PublicInternetDns.java). | `1aa020f3aea0712f69a57665dbeed85ec3e021aac06a857b02c2469a7550b248` |
| `android/app/src/main/java/com/mori/downloader/ShareActivity.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (ShareActivity.java). | `3f404d125c3b85aa92df09c1dd1337a0b9b2f7e0cac9548b574df75c1628d7bc` |
| `android/app/src/main/java/com/mori/downloader/SharedStoragePathPolicy.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (SharedStoragePathPolicy.java). | `de0980728426f582ef2c037bc9bb4d830d22047b30c293a18daa3c687f4b36a3` |
| `android/app/src/main/java/com/mori/downloader/ShareUrlPolicy.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (ShareUrlPolicy.java). | `b72d69c4ba3b46948574ba3cb0f29f983002f8c002065a65ceb69c02bff50e64` |
| `android/app/src/main/java/com/mori/downloader/ShareWebViewNavigationPolicy.java` | `unknown` | Kode native Java Android untuk WebView, keamanan SSRF/DNS, storage policy, & foreground download (ShareWebViewNavigationPolicy.java). | `c63e6863941e21be19d42806fb657e481178afec1fc52d7a32d5a13102de5f91` |
| `android/app/src/main/res/drawable/cuyax_brand_icon.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable/cuyax_brand_icon.xml). | `f78055392c483ca42f08af184a1188b1c6c97fc950ab2fbd8d032fccb953829d` |
| `android/app/src/main/res/drawable/ic_launcher_background.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable/ic_launcher_background.xml). | `27a1ef5ac19b02065b5f7c0714133cdbdef963d55eb1996d775a724d243ce340` |
| `android/app/src/main/res/drawable/ic_launcher_legacy.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable/ic_launcher_legacy.xml). | `2af0d2b2ed3c99aaa7d48afb398722998cff2a67b6660508f584280ebd27fc02` |
| `android/app/src/main/res/drawable/ic_launcher_monochrome.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable/ic_launcher_monochrome.xml). | `cf5b684be47939caa9ca5ffc2e27f7d62e2ca69d80b11c0a7a36be8c6759dfc4` |
| `android/app/src/main/res/drawable/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable/splash.png). | `2695d82727b6ef2453567c42e4106f8d84416ab663a3bf895383c41090fd56e7` |
| `android/app/src/main/res/drawable-land-hdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-hdpi/splash.png). | `6d55d53c68c464f914b2cb98ad00ed9f72c13c992d371e3a3ac1718bfc861d0d` |
| `android/app/src/main/res/drawable-land-ldpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-ldpi/splash.png). | `cc76ce9a4b06755222598b8db7364ba28c4f29072a51c58511049a3a2ad86a25` |
| `android/app/src/main/res/drawable-land-mdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-mdpi/splash.png). | `ea23321aa1e6353c56b50669f1aa0369860dfc6eb25e8f437d1aeb99f03848fb` |
| `android/app/src/main/res/drawable-land-night-hdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-night-hdpi/splash.png). | `6d55d53c68c464f914b2cb98ad00ed9f72c13c992d371e3a3ac1718bfc861d0d` |
| `android/app/src/main/res/drawable-land-night-ldpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-night-ldpi/splash.png). | `cc76ce9a4b06755222598b8db7364ba28c4f29072a51c58511049a3a2ad86a25` |
| `android/app/src/main/res/drawable-land-night-mdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-night-mdpi/splash.png). | `ea23321aa1e6353c56b50669f1aa0369860dfc6eb25e8f437d1aeb99f03848fb` |
| `android/app/src/main/res/drawable-land-night-xhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-night-xhdpi/splash.png). | `fbd27f15c4aad263e20131c2b8891da9c7160d06021172fe4f3adfc681297c54` |
| `android/app/src/main/res/drawable-land-night-xxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-night-xxhdpi/splash.png). | `62c2d93232ac0705ed5d8d7f2410181329796a0d9646575d826085393f9ea2b6` |
| `android/app/src/main/res/drawable-land-night-xxxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-night-xxxhdpi/splash.png). | `3003388c9aa791f3417afe27f6fa351c7ec32d2f4421f4e1715f6021fc34a41b` |
| `android/app/src/main/res/drawable-land-xhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-xhdpi/splash.png). | `fbd27f15c4aad263e20131c2b8891da9c7160d06021172fe4f3adfc681297c54` |
| `android/app/src/main/res/drawable-land-xxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-xxhdpi/splash.png). | `62c2d93232ac0705ed5d8d7f2410181329796a0d9646575d826085393f9ea2b6` |
| `android/app/src/main/res/drawable-land-xxxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-land-xxxhdpi/splash.png). | `3003388c9aa791f3417afe27f6fa351c7ec32d2f4421f4e1715f6021fc34a41b` |
| `android/app/src/main/res/drawable-night/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-night/splash.png). | `cc76ce9a4b06755222598b8db7364ba28c4f29072a51c58511049a3a2ad86a25` |
| `android/app/src/main/res/drawable-port-hdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-hdpi/splash.png). | `30690252549820692444be2b8601a671a6d44e7a79a04456b85cd73a2c239da0` |
| `android/app/src/main/res/drawable-port-ldpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-ldpi/splash.png). | `2f39a2c9dce1ebe3df4201feb7a263be282ebcad0b702592f3d7b061922dbc59` |
| `android/app/src/main/res/drawable-port-mdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-mdpi/splash.png). | `2695d82727b6ef2453567c42e4106f8d84416ab663a3bf895383c41090fd56e7` |
| `android/app/src/main/res/drawable-port-night-hdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-night-hdpi/splash.png). | `30690252549820692444be2b8601a671a6d44e7a79a04456b85cd73a2c239da0` |
| `android/app/src/main/res/drawable-port-night-ldpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-night-ldpi/splash.png). | `2f39a2c9dce1ebe3df4201feb7a263be282ebcad0b702592f3d7b061922dbc59` |
| `android/app/src/main/res/drawable-port-night-mdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-night-mdpi/splash.png). | `2695d82727b6ef2453567c42e4106f8d84416ab663a3bf895383c41090fd56e7` |
| `android/app/src/main/res/drawable-port-night-xhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-night-xhdpi/splash.png). | `54f99ca7d7883e9122175fb6546ff28c771c00e9eabf1056298dbd778095cf3b` |
| `android/app/src/main/res/drawable-port-night-xxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-night-xxhdpi/splash.png). | `b1099750babfdc6535c27cd959c8848fb4ad8472abbf9a4a410f0dfe365cb61e` |
| `android/app/src/main/res/drawable-port-night-xxxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-night-xxxhdpi/splash.png). | `385814eceaa115c56d5f899f44e9563f47f41ff2562df25217459ef4a03f3dab` |
| `android/app/src/main/res/drawable-port-xhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-xhdpi/splash.png). | `54f99ca7d7883e9122175fb6546ff28c771c00e9eabf1056298dbd778095cf3b` |
| `android/app/src/main/res/drawable-port-xxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-xxhdpi/splash.png). | `b1099750babfdc6535c27cd959c8848fb4ad8472abbf9a4a410f0dfe365cb61e` |
| `android/app/src/main/res/drawable-port-xxxhdpi/splash.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-port-xxxhdpi/splash.png). | `385814eceaa115c56d5f899f44e9563f47f41ff2562df25217459ef4a03f3dab` |
| `android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml). | `082cc0b7d6ac183b10fbf052767f3c66e744e67eeaa53acc18314932b117a533` |
| `android/app/src/main/res/layout/activity_main.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/layout/activity_main.xml). | `5d770feb791313b947020cbfc57e5c733c556dac5e9e49261a1190e527073253` |
| `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml). | `ada31da9e23f4520f3753e71ca23799a107431473daa3774b6cecac26847260c` |
| `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml). | `ada31da9e23f4520f3753e71ca23799a107431473daa3774b6cecac26847260c` |
| `android/app/src/main/res/mipmap-hdpi/ic_launcher_background.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-hdpi/ic_launcher_background.png). | `354170350794112566a42aae31829c59c1b554b5b7cddcb50674d50e16127483` |
| `android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png). | `1f8607fd95190c0c8ea1224719502c06818447bb3004151384de66e11258dd07` |
| `android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png). | `b08e6d01a6d084ec86c4b85664dbb277b28169c6e47788b75bb67c29e2c7eb92` |
| `android/app/src/main/res/mipmap-hdpi/ic_launcher.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-hdpi/ic_launcher.png). | `e2c762b3204e21773f28e1433f071c8608eebdea67bbe735e427cbb868643a2c` |
| `android/app/src/main/res/mipmap-ldpi/ic_launcher_background.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-ldpi/ic_launcher_background.png). | `cdd6705553990746eecaf0786dc83fbd32023506a8c0051f1f0f766d56d56919` |
| `android/app/src/main/res/mipmap-ldpi/ic_launcher_foreground.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-ldpi/ic_launcher_foreground.png). | `ac61da299c22c01873bfb3e5df45a21bbf5ddd87c7f9a5bebc3a8ed9477c781f` |
| `android/app/src/main/res/mipmap-ldpi/ic_launcher_round.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-ldpi/ic_launcher_round.png). | `6d82f34348eec3d90f6046d6631401ede604b295aa2496a143d3ed676e428b33` |
| `android/app/src/main/res/mipmap-ldpi/ic_launcher.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-ldpi/ic_launcher.png). | `989c3737df10134b22ad3c1718050bd3a34d03c62f475e51e2f496f6ab238a1d` |
| `android/app/src/main/res/mipmap-mdpi/ic_launcher_background.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-mdpi/ic_launcher_background.png). | `22428169d7aa4c4a943bea5b653266045b96a1efd92e8724dd628a3a17cab107` |
| `android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png). | `9390576002ebcb70a74118c9325f3843d382c46c3f90606cf2ef2c9a34654354` |
| `android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png). | `789e4fe22000f719cea9e0a2252b64f016529c6b7edd9ca4ed3dbe7ff6062bd3` |
| `android/app/src/main/res/mipmap-mdpi/ic_launcher.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-mdpi/ic_launcher.png). | `f38a0f8e88e5597a6b1664cba6495e1445df7b87f0abac1acef7b8146fffc471` |
| `android/app/src/main/res/mipmap-xhdpi/ic_launcher_background.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xhdpi/ic_launcher_background.png). | `e9aeef6c56d0ec4178b797f50717f5b65a8ba874226c400e557b7fc53c5555d9` |
| `android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png). | `82a7608c74a965d843308c626a73958c0c54cac6ce7124fe2751cc154bd3e86f` |
| `android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png). | `8924967395a095d925dc83d2d19123373d42540e778c77f72fcf9231b772922a` |
| `android/app/src/main/res/mipmap-xhdpi/ic_launcher.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xhdpi/ic_launcher.png). | `c62436890fec832b80b619256bcec220eb9892561fab74f3b9b5b1253cb0546b` |
| `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_background.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxhdpi/ic_launcher_background.png). | `c4891161198786c5d0f2895fd67a739ca18c0f27410295293878db2ea49e8e3f` |
| `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png). | `53a13cc3225ebaa0b76a0de63be6b96458d01f37243e0c3cf078a3a2515706fd` |
| `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png). | `1e82c714665eb0a2375ad23d45635e82a6cff810ef573081a9ae33a8eb8ddfdb` |
| `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png). | `0e2e3c3817a9a16f94f8a2ea500835ad12e23610f74955fbf299dac4df172ad9` |
| `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_background.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_background.png). | `7a704311157de8d8f7cde5593f55b3cc2e578cb0d58ff98ebc4a2dff70611e1a` |
| `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png). | `018e27701a39614423759afc8c0b8b101b425d62d2fe0bbdffb960bf1c51a716` |
| `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png). | `1e2eeefea76dfb64efab80a48835d348c3f990091f120eaab1bf1c58b3610d40` |
| `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png). | `e7e60a19726666ac2a3403d6bdbdd52f028fd902c69972bb567a9f1c9876a6e7` |
| `android/app/src/main/res/values/ic_launcher_background.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/values/ic_launcher_background.xml). | `63cead80669a6522812f58949db379c6efd63aac6e43469878ba0bc0102d658c` |
| `android/app/src/main/res/values/strings.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/values/strings.xml). | `a2aa6f61432cd4d3755eb6302f20a815627a238a413373a687e0ff077d5ed0f5` |
| `android/app/src/main/res/values/styles.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/values/styles.xml). | `5b974d2b539376ddebdd5b1f768ea5216bdcdb5be5434d71ec700964c59988c0` |
| `android/app/src/main/res/values-es/strings.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/values-es/strings.xml). | `99ffd1f7ef4480fc1c2f11fca27a448e1512602fa34dd9105563f8c565f8c588` |
| `android/app/src/main/res/values-in/strings.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/values-in/strings.xml). | `99cccbe7543efefb943959916d3d375359c2f95ea5b7334475d6f7bf1ae6810e` |
| `android/app/src/main/res/values-zh-rCN/strings.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/values-zh-rCN/strings.xml). | `c4be84071f43c5f879660ce74c22e6f7cace24b8bb6bc6ad65b75c3299bcbd1b` |
| `android/app/src/main/res/xml/backup_rules.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/xml/backup_rules.xml). | `584ed9ff8c2c2953ce3d37fcbb0addc1e3da65749c6a87402f7489192f356994` |
| `android/app/src/main/res/xml/config.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/xml/config.xml). | `e9dcda493e663c5c4db9e3cb3bd968477a6e90aa8840bcbba40d72ed54b767ce` |
| `android/app/src/main/res/xml/data_extraction_rules.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/xml/data_extraction_rules.xml). | `f8e7cfa0a0872de922fad1c354fb551cee7d5cada791c5c5a8d3d70066e1fc27` |
| `android/app/src/main/res/xml/file_paths.xml` | `unknown` | Resource Android: ikon, splash, layout, string multi-bahasa, styles, & aturan XML (android/app/src/main/res/xml/file_paths.xml). | `c36689a650acb735f3c44efd0ce3a9fe77d2b323f8c51f299fc3c77d6c5b229a` |
| `android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java` | `unknown` | Unit test JUnit native Android (ExampleUnitTest.java). | `d4045ae8fac1f0807e6b24eb34e68409a9a235df9d1a3f896fb8c9a49424363d` |
| `android/app/src/test/java/com/mori/downloader/DownloadPathPolicyTest.java` | `unknown` | Unit test JUnit native Android (DownloadPathPolicyTest.java). | `9d72f81451dabebab68607506116296436e916f8a30171b1966045af300a6d82` |
| `android/app/src/test/java/com/mori/downloader/LimitedResponseReaderTest.java` | `unknown` | Unit test JUnit native Android (LimitedResponseReaderTest.java). | `38a69ef804a2977fb1eccc393741fb35d3d67ee6d8c16e38876a8103877df541` |
| `android/app/src/test/java/com/mori/downloader/MainWebViewNavigationPolicyTest.java` | `unknown` | Unit test JUnit native Android (MainWebViewNavigationPolicyTest.java). | `fd601a215084c0fbd7c342a383e8907033d84b5cf1c51e237c2d7bcda957b3d6` |
| `android/app/src/test/java/com/mori/downloader/MemoryCookieJarTest.java` | `unknown` | Unit test JUnit native Android (MemoryCookieJarTest.java). | `75531ec7a1eb135575823fccade61b8bb52ddb4be6170f9254ee9ed1208d3493` |
| `android/app/src/test/java/com/mori/downloader/OkHttpCancellationRuntimeTest.java` | `unknown` | Unit test JUnit native Android (OkHttpCancellationRuntimeTest.java). | `e6a6f910c993dd040fd2114c9c43941d3d305294a7dd1a0aae20c5f53037a648` |
| `android/app/src/test/java/com/mori/downloader/PublicInternetDnsTest.java` | `unknown` | Unit test JUnit native Android (PublicInternetDnsTest.java). | `658ee8e2865bf2e2e30765cad36d27d8482254267c0658c7f76b2d3493c59610` |
| `android/app/src/test/java/com/mori/downloader/SharedStoragePathPolicyTest.java` | `unknown` | Unit test JUnit native Android (SharedStoragePathPolicyTest.java). | `da32f25509d1b208b02f8b222c497e25c8ac1ca4580dc5b9541876b9dbdba84a` |
| `android/app/src/test/java/com/mori/downloader/ShareUrlPolicyTest.java` | `unknown` | Unit test JUnit native Android (ShareUrlPolicyTest.java). | `e111f39b6aa40b6f996f2a9b376612da6ecdd871f1aeecd4f3c9783d2adf5a2e` |
| `android/app/src/test/java/com/mori/downloader/ShareWebViewNavigationPolicyTest.java` | `unknown` | Unit test JUnit native Android (ShareWebViewNavigationPolicyTest.java). | `037c1116229201e017a27b047e52da9f7f0bad329f60cd8f22f1420e68bc7547` |
| `android/build.gradle` | `unknown` | Konfigurasi Gradle root Android (AGP 8.13.0, repositories, variables.gradle). | `46ade7db7afeb8049ccea59fce83095dca736ceb8c9acd79cc944e988c3357d9` |
| `android/capacitor-cordova-android-plugins/build.gradle` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/capacitor-cordova-android-plugins/build.gradle). | `8f5cea7b546643b388fc1f3a83633cc12657fea59fec8ae19d76253cb6c13cc1` |
| `android/capacitor-cordova-android-plugins/cordova.variables.gradle` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/capacitor-cordova-android-plugins/cordova.variables.gradle). | `268844885a8d04cf34044ffbe362499ca14836fd1123d05e64f94b12798a8bb9` |
| `android/capacitor-cordova-android-plugins/src/main/AndroidManifest.xml` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/capacitor-cordova-android-plugins/src/main/AndroidManifest.xml). | `2e3e383475f0e6cb76f0a7b46017a546663fba8e5bd1ef2a537412afac2ee9b5` |
| `android/capacitor-cordova-android-plugins/src/main/java/.gitkeep` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/capacitor-cordova-android-plugins/src/main/java/.gitkeep). | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `android/capacitor-cordova-android-plugins/src/main/res/.gitkeep` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/capacitor-cordova-android-plugins/src/main/res/.gitkeep). | `01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b` |
| `android/capacitor.settings.gradle` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/capacitor.settings.gradle). | `6f3eed8116439a36ee59e5adb87787beac35ca0ee1be473ef1cb0e77d6812382` |
| `android/gradle/wrapper/gradle-wrapper.jar` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/gradle/wrapper/gradle-wrapper.jar). | `7d3a4ac4de1c32b59bc6a4eb8ecb8e612ccd0cf1ae1e99f66902da64df296172` |
| `android/gradle/wrapper/gradle-wrapper.properties` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/gradle/wrapper/gradle-wrapper.properties). | `9a479a85aa879bb55284fc16d0de5b81a745c3854f4e2d88c42e7debaf007435` |
| `android/gradle.properties` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/gradle.properties). | `3bab15c5b8bc4c2f4b6cf525497d15ad4abca53a460e6dd2eb0f0135817d31e6` |
| `android/gradlew` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/gradlew). | `b187b4c52e749f5760afdd6fadc31b2a98ad35fb249bf0dff03b72650f320409` |
| `android/gradlew.bat` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/gradlew.bat). | `1d297e00bd21de3ace22b4d7f2de1f9dfa858883d66bbf7c1ccbecccec8f4f3b` |
| `android/settings.gradle` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/settings.gradle). | `6ce098d15ebd69b44c4ecd786bca1bdc366340d2459b2af4d7bb0ab317aa9669` |
| `android/variables.gradle` | `unknown` | Konfigurasi & wrapper Gradle proyek Android Capacitor (android/variables.gradle). | `83d502c9ed8fcf1dd4791482067abeedbebae49fafe9cd14a8a1f5891deb0d88` |
| `assets/1.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (1.webp). | `f846beb482ea30a7f7c3487d94c9cb6a8c90872d38f6ae12bb9f217a7001089f` |
| `assets/2.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (2.webp). | `50ea1cffb4ec5dd2545b4cf8a2b8b99584ad795d19582c66e32773d838edcabb` |
| `assets/3.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (3.webp). | `b75de099ac9575bd2e9acc17a18fbed6e0a3be44ccab02313fbe23f03683d3d8` |
| `assets/4.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (4.webp). | `20c9313d652441ad05bb19bbe798a7137bd9a8ca60686869c9568c4c8a85f396` |
| `assets/5.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (5.webp). | `ea75e402ceb0a356c72a00021ddf3928c76de2c778557df15a54a84635e66d98` |
| `assets/6.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (6.webp). | `4bfab492458f0576bb979047ebc0acb2a8b649affd0e110cb697424693aafada` |
| `assets/7.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (7.webp). | `561ba73bf03172b3bb27b6dfad9bd1e493db276f40560e417f8d1eb6230acd2d` |
| `assets/8.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (8.webp). | `3cb687719bfc88abec66377bd7002b72809652942aff80b72bfcabf6f1b6a70a` |
| `assets/cli.webp` | `unknown` | Aset gambar dokumentasi & ikon repositori (cli.webp). | `b365b2bc110337ee81e427a785f163eef4d4de6f3782aae936cdd7fda24e1cfd` |
| `assets/cuyax-icon.svg` | `unknown` | Aset gambar dokumentasi & ikon repositori (cuyax-icon.svg). | `75f78de2a51593c009bfb3d90089a417505aa7684855f0e535fa9a2191b1c8bb` |
| `assets/icon.png` | `unknown` | Aset gambar dokumentasi & ikon repositori (icon.png). | `9f3246327d9252bf4b75c0e2ad5e143ddd830613f5a32b64251715612f47c332` |
| `capacitor.config.json` | `unknown` | Konfigurasi Capacitor (appId com.cuyax.app, appName CUYAX, webDir public, CapacitorHttp/Cookies). | `71d5536dade35db6872edf395c01464d2b0409fa06f38333362257c2fed7093f` |
| `CHANGELOG.md` | `unknown` | Catatan perubahan resmi CUYAX (termasuk rilis 1.0.0 sinkronisasi Mori v4.8.0, redesign UI, dan security hardening). | `9836dfa8cd0891294159bc4035e85b4acb09c0a87c3df865dae6c281d2a01875` |
| `cli/bundle-signing-key.pub.pem` | `unknown` | Public key Ed25519 untuk memverifikasi tanda tangan bundle scraper (bukan private key). | `53db15fb3dba3335b65c81cdaa02120bc719af25f704d662773c3d5ef7ce12f3` |
| `cli/CHANGELOG.md` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/CHANGELOG.md). | `fbeffa26379db23492564bdd1f5e1ec5d30ed662d6c82d0e842e50d787d712ee` |
| `cli/engine.js` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/engine.js). | `1e8d282491edfead7adafa2bd2c14894b7703b4a4b3a521feaab8d90ddeb7c7f` |
| `cli/index.js` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/index.js). | `09df9e6e26de33ebbe2597fb1298b756e592df0f09f0181cc795918792a65b38` |
| `cli/LICENSE` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/LICENSE). | `3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986` |
| `cli/package.json` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/package.json). | `d0a6f7019e2f3e3443ae7b07c50f7db9f89edbbb6286122029faf1ca92fb5a77` |
| `cli/README.md` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/README.md). | `e68d98bcd51971ad15e51ed55abf005c47f2950f249243c8c36d4116caabc61d` |
| `cli/translations/README-id.md` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/translations/README-id.md). | `50a382561a4e2092f5443608799817f6fdb0a8bcbeb899108c741d3045a6b001` |
| `cli/translations/README-zh-CN.md` | `unknown` | Komponen CUYAX/Mori CLI workspace (cli/translations/README-zh-CN.md). | `3599ac4eebffb95ac192e8203f994864b2d1b80d69281e847f44f67b36b0659c` |
| `CONTRIBUTING.md` | `unknown` | Panduan kontribusi dan alur pengembangan repositori CUYAX. | `48045e8257abd3de852a2196918ff2531069432c6c6406f2c4ddbfa17db374e7` |
| `GUIDE.md` | `unknown` | Panduan pengguna CUYAX (termasuk tautan saluran WhatsApp resmi dan penggunaan fitur). | `9d3448015d04d19bb66b11a742d43470f30377ba9291a6b2d6ac39c7be2fa69c` |
| `internal-audit/2026-12-05-android-dependency-address-policy.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-android-dependency-address-policy.md). | `19985600d0e3d15a2a3fe5e22f3259d75b9cab527f067174b4c430e7c65207cd` |
| `internal-audit/2026-12-05-android-permission-review.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-android-permission-review.md). | `bb8fbf967dd9fe095eb96b406b30f8798bdb22afaf4f31a7761510fa206f148b` |
| `internal-audit/2026-12-05-dependency-and-appdata-review.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-dependency-and-appdata-review.md). | `ba873b0c3e7cee2378ae11fa29d5a10787c29df1d55e83750b5f7a6219df1acf` |
| `internal-audit/2026-12-05-dependency-android-followup.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-dependency-android-followup.md). | `cb9c21c8172e6ea682b2ee4ca2a7f987b97c412657a8578524364d5a2b7df04e` |
| `internal-audit/2026-12-05-dependency-network-addendum.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-dependency-network-addendum.md). | `5201ac33a9ecd2e847e2cd62a325a16a9ecd38f6edea6e28d298675bff2f55ab` |
| `internal-audit/2026-12-05-release-gate-recheck.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-release-gate-recheck.md). | `70a484868dffa098ee6d19122f14077beded094469a136191f384a14fa2dcd59` |
| `internal-audit/2026-12-05-scraper-provenance.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-05-scraper-provenance.md). | `7eeed3b0f30bfc4cf138089b6f46420b9a85cb3a2d8a0c647fc03f7a11994e83` |
| `internal-audit/2026-12-06-release-gate-recheck.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-06-release-gate-recheck.md). | `bd2a71a427ce7703962ca93cc282daca59954f25496ce10c89eedc37f6ead1ae` |
| `internal-audit/2026-12-06-scraper-source-recovery.md` | `unknown` | Dokumen catatan audit internal & release gate (2026-12-06-scraper-source-recovery.md). | `56219ec59d6f981a4112543293a7ca6feaeb620ce1aa17e039a8b5bc6560118e` |
| `internal-audit/CUYAX_ANDROID_RESOLVED_DEPENDENCY_AUDIT_2026-12-03.md` | `unknown` | Dokumen catatan audit internal & release gate (CUYAX_ANDROID_RESOLVED_DEPENDENCY_AUDIT_2026-12-03.md). | `bd7b09e2936c02cbc924d4193fc8bb018efaf12d36ec553ec7da53e57cd4829b` |
| `internal-audit/CUYAX_RELEASE_GATE_2026-12-02.md` | `unknown` | Dokumen catatan audit internal & release gate (CUYAX_RELEASE_GATE_2026-12-02.md). | `c458e648ef1195a6cdba37eb1f3254bc106d79508530e466fe77972eb07b7227` |
| `ios/.gitignore` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/.gitignore). | `2b7132a9943d2622e51e656897ca5162f56b121b40b423dedce1fbc699dba88a` |
| `ios/App/App/AppDelegate.swift` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/AppDelegate.swift). | `de68f04bdfd23067d09ce8ede40f43c43faa554b597d1c1d9894c87019ccc747` |
| `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png). | `2afdac253980104ccb3d909654583917eda1725acaaef5e0c214ebd9905b554c` |
| `ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json). | `30cdf27ab0ec2bcb51c244b829ea2f2202978c4bb8374299e90c09ea4017276c` |
| `ios/App/App/Assets.xcassets/Contents.json` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Contents.json). | `972ec1fd42325872438eb085ac29e94f51c10788ec18ec5549439950866c541d` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Contents.json` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Contents.json). | `cfabec10f16bc5ae4b60f28dccc7f1626fd59b13135e064350ce36f484b44f95` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Default@1x~universal~anyany-dark.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Default@1x~universal~anyany-dark.png). | `b8da9dbb16b94afb2b3b028d619b68590519d63b932296e8e78308661c298e9d` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Default@1x~universal~anyany.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Default@1x~universal~anyany.png). | `3d3f9d413ce8d475d6f38e9a4c35bffbd2e2808ca9857ee0e9073f70a358f967` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Default@2x~universal~anyany-dark.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Default@2x~universal~anyany-dark.png). | `b8da9dbb16b94afb2b3b028d619b68590519d63b932296e8e78308661c298e9d` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Default@2x~universal~anyany.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Default@2x~universal~anyany.png). | `3d3f9d413ce8d475d6f38e9a4c35bffbd2e2808ca9857ee0e9073f70a358f967` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany-dark.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany-dark.png). | `b8da9dbb16b94afb2b3b028d619b68590519d63b932296e8e78308661c298e9d` |
| `ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany.png). | `3d3f9d413ce8d475d6f38e9a4c35bffbd2e2808ca9857ee0e9073f70a358f967` |
| `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-1.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-1.png). | `1b5002b74a5500e697298ced06ca2811ac33f2771f236f3c720ff23243890530` |
| `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-2.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-2.png). | `1b5002b74a5500e697298ced06ca2811ac33f2771f236f3c720ff23243890530` |
| `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png). | `1b5002b74a5500e697298ced06ca2811ac33f2771f236f3c720ff23243890530` |
| `ios/App/App/Base.lproj/LaunchScreen.storyboard` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Base.lproj/LaunchScreen.storyboard). | `87a42e842164d75f39cca56a2cf743652f4d8e858f2eba12ae21a8ddcd9a21c6` |
| `ios/App/App/Base.lproj/Main.storyboard` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Base.lproj/Main.storyboard). | `7b7dc7acc67134bfaa80e5ce9c9068ba53db5369b9b70248aa7439fc2b09daae` |
| `ios/App/App/Info.plist` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App/Info.plist). | `2a6414bbbb637f6b9447ac37b576e31ae029c7592e8f2b1837d7af1b933f7eb6` |
| `ios/App/App.xcodeproj/project.pbxproj` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App.xcodeproj/project.pbxproj). | `99de14f3e1cb7767a5c3b00db7d6cb7dbba20319466501ec8c695779ba7eefba` |
| `ios/App/App.xcodeproj/project.xcworkspace/contents.xcworkspacedata` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App.xcodeproj/project.xcworkspace/contents.xcworkspacedata). | `7f3b00b5c3fdb45242d7b87e1e5c4e25d1fa8129a16c94295ecc4e8ea2235c5f` |
| `ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme). | `ab9c23929c0f034980cdd329dd79eaf03fb2e6deb43d6626c508900ff949997a` |
| `ios/App/App.xcworkspace/contents.xcworkspacedata` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App.xcworkspace/contents.xcworkspacedata). | `abfb1cf96702dd24364fde352c3c03150d53be70274432628ae401dba35c20ef` |
| `ios/App/App.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/App.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist). | `dfa0f9bb85b95ccba9c6811adadf8cb407fb5d52088e89db83ebc308ec448542` |
| `ios/App/Podfile` | `unknown` | Proyek & aset wrapper Capacitor iOS (ios/App/Podfile). | `93850282793dd8853d9636f702bb80a2b77864e4603e69e447bfb47b6f5ff0ac` |
| `landing/assets/icon.png` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/icon.png). | `9f3246327d9252bf4b75c0e2ad5e143ddd830613f5a32b64251715612f47c332` |
| `landing/assets/logo.png` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/logo.png). | `e1abc7a65f229a7eabd9ad222d113c6aa516d7ba8bdab3a7db2a911e5601e253` |
| `landing/assets/ss1.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss1.jpeg). | `78962885bfce3409f0db6a58017fd8d5c89a524e88e53d06eb0c5e7c0e9e8301` |
| `landing/assets/ss10.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss10.jpeg). | `de262304a0e4f672afb992aa0749bff0f3ad3f03cdd9616258786565a6031b40` |
| `landing/assets/ss11.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss11.jpeg). | `a361d587eebb8de739ca8c7a1bbf2937467eb3de3311ac431f63e7f4f03a77b1` |
| `landing/assets/ss12.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss12.jpeg). | `d12adc8b22210260188466bd2d4b1e3bc80347ab30e4677e2c661b88e2f22b6f` |
| `landing/assets/ss13.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss13.jpeg). | `aaab88b97a37073618d97e047dabbd4e7a05d9703a5163e571dcabb43400b9fc` |
| `landing/assets/ss14.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss14.jpeg). | `fdf7a892a4a2f5e507660e35b99708918e333d84a31eb5006519010d1d0fa04b` |
| `landing/assets/ss15.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss15.jpeg). | `bf408e40cfc3da839e5322099c4d41b7bb6de6945006491df2a0a61ad82c93d1` |
| `landing/assets/ss2.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss2.jpeg). | `489f713efc7dd006e39d0d13596aa11b9910fd8a81341952fe576b6a9411c076` |
| `landing/assets/ss3.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss3.jpeg). | `ec9ce6986e2757f43f4f2643dd10aa5d435fe618c41d3a32edd93e4fada7064a` |
| `landing/assets/ss4.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss4.jpeg). | `9aad35308a8ee1fa846588576d5743d9404352681cf959f8300a0a1e0e9c6623` |
| `landing/assets/ss5.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss5.jpeg). | `419a53fe4a0a45a814cfd3ac873c0bf534c6091b828ced29ce569a49c0698a0c` |
| `landing/assets/ss6.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss6.jpeg). | `b90ed905439d6268f4f355ebfa7f5c02e22c4a256779816330ae76e4d3e716e2` |
| `landing/assets/ss7.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss7.jpeg). | `a1d7992e13b8f9cf230a8a9422e8a8529bf240caf2a65f91898159b1e3859976` |
| `landing/assets/ss8.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss8.jpeg). | `f394be285e1737c204207e7729fd0ecc18dc619ca1e0c8687b8c86fe7dad260b` |
| `landing/assets/ss9.jpeg` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/assets/ss9.jpeg). | `39f84ed158da26cf21b7e4ac917184521086ea6e5799d3733b932855d27a9356` |
| `landing/css/style.css` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/css/style.css). | `1febd4ea183c13d4cf16650efd101285ccc23e15f4cbd32a2cb902aa6f27bc98` |
| `landing/index.html` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/index.html). | `9ea0f3bae80b9a91f43828534dfed2c6023e04bbf63af8864b3fcbbbf96faf4b` |
| `landing/js/main.js` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/js/main.js). | `4bc19fcd59f20d9fcfa7cbcbce5a8b70ae94e7449614779a5990fd7ee594dc5d` |
| `landing/robots.txt` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/robots.txt). | `16ceb5ee3e0dc13aa9adf31a3ebbe45a1d965b8c2b9f72eaf84e5911e140ed95` |
| `landing/sitemap.xml` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/sitemap.xml). | `abdf0fd94921b3a3c05e0785047f3141f3f287b17c5173abb53f1b677cb30706` |
| `landing/vercel.json` | `unknown` | Situs landing page statis CUYAX yang telah dipisahkan dari upstream Mori (landing/vercel.json). | `f91c66a44fb4186c4d6be9ae89d68c058f5c7abe811b20f60159302b96029c09` |
| `LICENSE` | `unknown` | Teks lisensi GNU General Public License v3.0 (GPL-3.0). | `3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986` |
| `LICENSE_AUDIT.md` | `unknown` | Rekonsiliasi audit lisensi, npm audit, pemulihan src-scrapers, SBOM, dan gerbang rilis. | `027682c9ac78c4070308a0c28f207146468cc31ef17428f6b914b3a2866ad28e` |
| `package.json` | `unknown` | Manifest npm root & workspace cli, script dev/start/lint/test/build/check:scrapers/postinstall, dan overrides keamanan. | `3e34be7e62d09ae87a6fa4d30394edab53d3a41d32e1d513bb9757107d95f671` |
| `patches/capgo-native-biometric/AuthActivity.java` | `unknown` | Patch hardening CryptoObject MPL-2.0 untuk plugin biometrik Android (AuthActivity.java). | `fd0f774f1edbdba4391c29f2f54bdcb527ef4a7f7168871d8ae1f9c649ce30d1` |
| `patches/capgo-native-biometric/LICENSE` | `unknown` | Patch hardening CryptoObject MPL-2.0 untuk plugin biometrik Android (LICENSE). | `86cf9656479f1edb82245b985f4a2cc0d503b945766ebeda4269c60b307699ae` |
| `patches/capgo-native-biometric/NOTICE.md` | `unknown` | Patch hardening CryptoObject MPL-2.0 untuk plugin biometrik Android (NOTICE.md). | `8c9a7cd332d46ff4e2bfc7d48fe51e508100fa2940e3425c2d424d031285f40a` |
| `public/assets/aistudio/qris_5b19eafb.jpg` | `unknown` | Aset gambar QRIS donasi developer yang ditampilkan pada menu About Developer dan modal zoom (#qrisZoomOverlay). | `5b19eafb5ca4277574bb4b8807a9d3e9bfe715d595831e39f18ed8d8dddd4061` |
| `public/assets/branding/cuyax-logo.svg` | `unknown` | Aset branding vektor SVG CUYAX (cuyax-logo.svg). | `5e2d05b831238291d195d09359529ad9d33ffe687961435fdbac3bd21821723f` |
| `public/assets/cuyax-icon.svg` | `unknown` | Aset branding vektor SVG CUYAX (cuyax-icon.svg). | `d84676e4ea2424a64361d10f8b68464552c2268fa1d12108a982fe4ff4572e10` |
| `public/assets/cuyax-mark.svg` | `unknown` | Aset branding vektor SVG CUYAX (cuyax-mark.svg). | `ae996913014ecf0399cafd85c640e52d277135d8f4b5f59b2dfb0db9a27f4f31` |
| `public/assets/cuyax-mono.svg` | `unknown` | Aset branding vektor SVG CUYAX (cuyax-mono.svg). | `14f0b39d31e28d08b7c69bbac6e3f7c32ac216b74fe2944c40ca3601591aebc9` |
| `public/css/base.css` | `unknown` | Stylesheet UI CUYAX (base.css) dengan tema Obsidian-Black & Pink. | `8e4b1fecacd27fe926c4a3d07fdf57cc526c7626cc459d217c62c41855fd0ace` |
| `public/css/companion.css` | `unknown` | Stylesheet UI CUYAX (companion.css) dengan tema Obsidian-Black & Pink. | `9b9ad0b237a8ada3597b00f4ead82cbb9323c579bdd381b3658cbd22d77f320d` |
| `public/css/components.css` | `unknown` | Stylesheet UI CUYAX (components.css) dengan tema Obsidian-Black & Pink. | `04f64f4dc8f783486ecaed2ae9471f4c14d85ee4715c11f5ff91f4be5db29f2d` |
| `public/css/gallery.css` | `unknown` | Stylesheet UI CUYAX (gallery.css) dengan tema Obsidian-Black & Pink. | `fd256341583d8695fa72c72dac22adda34ea178cab9c76302d4f476e58dabef4` |
| `public/css/history.css` | `unknown` | Stylesheet UI CUYAX (history.css) dengan tema Obsidian-Black & Pink. | `366a495eeb4714ad9516457cc567596972914860ab013bf91a30b8d8065877e7` |
| `public/css/home.css` | `unknown` | Stylesheet UI CUYAX (home.css) dengan tema Obsidian-Black & Pink. | `d5422f821e2221da0126aba431f35daa0a47834094a70d7314ace0efe692b92e` |
| `public/css/layout.css` | `unknown` | Stylesheet UI CUYAX (layout.css) dengan tema Obsidian-Black & Pink. | `985d2052a60cd45d6eb053465e417622df1c2452b21973e5bdd7e47d2dfb19ae` |
| `public/css/modals.css` | `unknown` | Stylesheet UI CUYAX (modals.css) dengan tema Obsidian-Black & Pink. | `b19025599a605de93db60bdf47d9e7a4145945f97bc496a5937530bdc3480d73` |
| `public/css/rtl.css` | `unknown` | Stylesheet UI CUYAX (rtl.css) dengan tema Obsidian-Black & Pink. | `2e81a77a054479c05df367dcb533bdfcc0374890824df9aef6074cdb83557f6b` |
| `public/css/settings.css` | `unknown` | Styling menu Settings 5-grup, kartu About Developer, tautan resmi, frame QRIS putih tanpa crop, dan modal zoom QRIS. | `b486ebcce65fe190baed6392640e315b412f5ea2409895cba3023993c96b2fca` |
| `public/css/splash.css` | `unknown` | Stylesheet UI CUYAX (splash.css) dengan tema Obsidian-Black & Pink. | `9e9f1b6d888537d4bb6a6d1de5d1cb5885aa4a005d310bedb506ffb583a2c9bc` |
| `public/css/style.css` | `unknown` | Stylesheet UI CUYAX (style.css) dengan tema Obsidian-Black & Pink. | `961454c80a3b9a0c7de93149dcaa6cf044ceb98dced5d2f75c4def4d3049eac6` |
| `public/css/tools.css` | `unknown` | Stylesheet UI CUYAX (tools.css) dengan tema Obsidian-Black & Pink. | `fd77c1adfa5ec69fb569939762f61a56cfc3c759e69cedb01167de993eddc8ed` |
| `public/css/variables.css` | `unknown` | Stylesheet UI CUYAX (variables.css) dengan tema Obsidian-Black & Pink. | `68b09a355db0276a6174ba87d652cddaae200807d61443652a730dacba0aa548` |
| `public/index.html` | `unknown` | HTML utama SPA CUYAX: splash, Home, Gallery, Tools, History, Settings (5 grup), About Developer, QRIS modal & zoom overlay, Guide. | `f0e04949aa1ec0b0269f8e06c4debdfb06a744b4401de4d69e6696ced3b81ae6` |
| `public/js/app.js` | `unknown` | Entry point frontend: boot, user guide, navigasi halaman/tab, swipe gesture, dan handler hardware back (termasuk sub-halaman Settings). | `4d9ca7b344a77ebd0f46b8470e40057ab2a4866aa84beec7fa1a051ffef483eb` |
| `public/js/components/player.js` | `unknown` | Pemutar media kustom CUYAX dengan pencegahan spinner macet pada sumber lokal dan handler loadedmetadata tunggal. | `8f856d006841cb717309171a30e0899410ff20dd9603f064731c755e75f8f9bb` |
| `public/js/downloader/filename.js` | `unknown` | Subsistem downloader CUYAX (filename.js). | `63186efdb740cef82a46c7af8906ee668ec08bcc77e37ffbbc83c97d7c68a396` |
| `public/js/downloader/headers.js` | `unknown` | Subsistem downloader CUYAX (headers.js). | `4688cf8096ca77d536c43791d3b136f611b0e762b2910508d8e39f9bb7744c6c` |
| `public/js/downloader/index.js` | `unknown` | Subsistem downloader CUYAX (index.js). | `4d9ab029df7412fb4372eb6d82802a48696d91779ac275d74f4215ad315dd45c` |
| `public/js/downloader/postProcess.js` | `unknown` | Subsistem downloader CUYAX (postProcess.js). | `50f1c1afe8f1a8e844dc47dc0433932f6d939cbce9592a8421195f2201724bd7` |
| `public/js/downloader/resolver.js` | `unknown` | Subsistem downloader CUYAX (resolver.js). | `5fb0b2e22f98540a29e15ea92a7b9a442c8eaa3c8c69d10c58d0c82a44024499` |
| `public/js/downloader/storage.js` | `unknown` | Subsistem downloader CUYAX (storage.js). | `a093bbce348d3bdf2bb76bc51dcdd3024ce3bb47a934f1f16ceb80172246f40f` |
| `public/js/i18n/index.js` | `unknown` | Manajer i18n, deteksi bahasa perangkat, dan dukungan RTL (ar/ckb). | `126fca3090550d9fdab47af7d0a1880eda719f5fc98c9f5cfef9e66c531f083b` |
| `public/js/i18n/locales/ar.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'ar' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `6111afad567e36a40a390dc66261042dda4759c940bf1965fb1cee25c5ec4930` |
| `public/js/i18n/locales/ckb.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'ckb' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `cedbf200c5a3ac4e766046050c397a777a1b0191fe5f0f6530372d8a4775e28b` |
| `public/js/i18n/locales/en.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'en' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `70591f4f26177b2430046603f40f14b9ef95bfcc052c283d91d615cb7c11b2e6` |
| `public/js/i18n/locales/es.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'es' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `1387b811b995848048cad50b9c6d4cf5d801f3271dd75dbd827d8bfae0168b11` |
| `public/js/i18n/locales/hi.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'hi' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `ba75598c459ec8229718080273164b34e9ddbd59de2995b483a6b1695656b07b` |
| `public/js/i18n/locales/id.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'id' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `445139f304bf02db58c5726d781c79944fb951daa8934e5f2f0821590d030757` |
| `public/js/i18n/locales/ja.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'ja' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `51ac3c56349359fefdcf0fad0b14f76f8985eba33e5d60e52103b86936b74908` |
| `public/js/i18n/locales/ko.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'ko' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `6b7eceea6161a3c52d7c12dd41e044a7de324b917d30256735f7db9ac1d56195` |
| `public/js/i18n/locales/ru.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'ru' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `f86c6379df5a572e1382ac675df5d736a59b8edf94ad75e975cd0b1b243772a8` |
| `public/js/i18n/locales/tl.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'tl' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `9eb6f43df42957b254ab9b475c8727cf098b5fc021d00f2797e8b0dcc7a02e1b` |
| `public/js/i18n/locales/zh.js` | `unknown` | Kamus lokalisasi UI CUYAX untuk bahasa 'zh' (termasuk kunci Settings baru, About Developer, QRIS, dan kebijakan). | `2f70579fee1c9ce9b8bdf86e05ea915fdf3c79ccb0487383d1755fe3624f2ceb` |
| `public/js/modules/authManager.js` | `unknown` | Modul fitur aplikasi web CUYAX (authManager.js). | `da86b42b2e3448399a68bd748f4ff8d7c3f2ef9179003632570a87d1b05bc695` |
| `public/js/modules/batchManager.js` | `unknown` | Modul fitur aplikasi web CUYAX (batchManager.js). | `24c2a85b05b7d4f94762f4c73e38304027dd17ddb49d4efe986b788752fee468` |
| `public/js/modules/bgAnimation.js` | `unknown` | Modul fitur aplikasi web CUYAX (bgAnimation.js). | `63ef9e77a88f8a7e7004a823481efa9ac77f0db1210e5f37cdc2d3af48df93d2` |
| `public/js/modules/companion.js` | `unknown` | Modul fitur aplikasi web CUYAX (companion.js). | `4c163ca2ead3ea49c3074132bb6a0f1a59082cde3a1ac228c7c8c872458060a8` |
| `public/js/modules/core.js` | `unknown` | Konstanta inti (APP_VERSION 1.0.0, GITHUB_REPO itsme-cuya/CUYAX), referensi DOM, dan utilitas storage/mode. | `431b28d3180d3b001cfe16b49d970e54d596dcaa4846eb84213c8252eee668f6` |
| `public/js/modules/download.js` | `unknown` | Orkestrator analisis & unduhan media serta encoding PDF chunked tanpa konkatenasi byte-by-byte. | `c77c36c6d05df258f8ba06403ce9294547a8b9c9d4c10d251f90997e4d95ece8` |
| `public/js/modules/gallery.js` | `unknown` | Halaman Gallery, pemutar audio/video viewer, perbaikan definisi cleanPath, dan antrean thumbnail video. | `eedfc6dd183909dc5e195800fd02386472f113abe7e8a82b02e083003d1b9370` |
| `public/js/modules/history.js` | `unknown` | Modul fitur aplikasi web CUYAX (history.js). | `b2c45fba959c9d054993ac76b7727350a2efc7fea4dd2347c62969f777a3a8e2` |
| `public/js/modules/homeDashboard.js` | `unknown` | Modul fitur aplikasi web CUYAX (homeDashboard.js). | `e1f09cbda9027e9bf25afcc41ad7a6546a6534d5c7fa7e4de7dcd865c99ff133` |
| `public/js/modules/intents.js` | `unknown` | Modul fitur aplikasi web CUYAX (intents.js). | `390e6e991c793f9b3e8c38af42fcd6160c448efc983cd23c736ddc969a18ba52` |
| `public/js/modules/modals.js` | `unknown` | Modul fitur aplikasi web CUYAX (modals.js). | `0f2d6f0c653e3ee1177d7e8a5a1ba834937ba58250ea60b23e544e1988d14e1f` |
| `public/js/modules/settings/appearance.js` | `unknown` | Pengontrol tampilan Settings: tema gelap/terang, aksen warna obsidian-black & pink (#ff4fa3), ukuran teks, sudut UI, font. | `e62b7feab18ce552ada404bef392c3e5d566859e2eeae86ae42347b57f87c286` |
| `public/js/modules/settings/behavior.js` | `unknown` | Pengontrol perilaku Settings: auto-paste, auto-download, incognito, Wi-Fi only, format batch, template nama file. | `0d83f80e16b1a1c1247862f555f41265ab015e7864c90a491ca3a3764d3e0bbe` |
| `public/js/modules/settings/diagnostics.js` | `unknown` | Halaman System Diagnostics untuk pemeriksaan runtime, plugin Capacitor, dan status penyimpanan. | `0226d6ac84349e6e60cb93f035ff41e87ee46b76037d66e0eb87d72aae9c3c71` |
| `public/js/modules/settings/index.js` | `unknown` | Aggregator ekspor modul-modul Settings. | `2b250d1fb069671c3eefec72d09511ce720ba862285362d3b6f25015d3a4fce9` |
| `public/js/modules/settings/language.js` | `unknown` | Pengontrol Settings: menu sub-halaman, modal kebijakan/lisensi, tautan About Developer/WhatsApp, QRIS zoom modal, dan pemilih bahasa. | `ff967bedb170fc669f66f166ab926830ea24d7996ae908d9c211d1b364fe0d56` |
| `public/js/modules/settings/nativeSync.js` | `unknown` | Sinkronisasi preferensi web (localStorage) ke SharedPreferences native Android. | `943b75d29cfdb6613eda7856de7727fd4b16c12a3517045d3e36c075af7b7f37` |
| `public/js/modules/settings/storage.js` | `unknown` | Pengaturan folder download video/musik CUYAX, pembersihan cache, wipe data, dan auto-clean cache Tools. | `31d72ab109a598ffed22590df7c6c28c0aae5abb0b0c1f47ac7be1c39fed7d89` |
| `public/js/modules/settings.js` | `unknown` | Facade entrypoint penginisialisasi modul Settings. | `d46237dd0dda3a4c2128464f6bd010142ce3458f4f0a61c94e3e0ea79420f958` |
| `public/js/modules/splash.js` | `unknown` | Modul fitur aplikasi web CUYAX (splash.js). | `a84f7a8f7ddaff0ad90f26616a8e21811fde1a6cbdf97eed686293e77653dc67` |
| `public/js/modules/tools/animeSearch.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (animeSearch.js). | `ecda65d8c1e455e617302fbac412370f987c61cad453f22a51f01c8ec61db591` |
| `public/js/modules/tools/audioExtractor.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (audioExtractor.js). | `68c34a13e416417e77c1f3f1a88a4293d881513042103c7fef2d27ce507e5eac` |
| `public/js/modules/tools/fpsConverter.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (fpsConverter.js). | `3828a708bb31559bf76a4e5c6480914d5df0c010070127425c8bae0354b7587a` |
| `public/js/modules/tools/imageConverter.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (imageConverter.js). | `61177153a108625d6ab32725d57b6016006e28a986aacd7fcd2d75eeb648ff14` |
| `public/js/modules/tools/imageToPdf.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (imageToPdf.js). | `1a441f6557de21e800cb394a1d3b87b994c9f4e7feecc14129e547f2c0f806bd` |
| `public/js/modules/tools/index.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (index.js). | `546e183597d57404edd6a0776c998f627df3ea13b8b76c2848f00017c11573af` |
| `public/js/modules/tools/linkResolver.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (linkResolver.js). | `bd7c733feee6763e9d83ef537166e237e8406ccbabf08323f8630b60a27c24ed` |
| `public/js/modules/tools/pdfCompressor.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (pdfCompressor.js). | `0b925ebbdab46544ecd2b8b504018c1116230eb6e0520905df48105d31c2b02b` |
| `public/js/modules/tools/pdfToImage.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (pdfToImage.js). | `a38bee59e1be75e07a7441baf8a9010d9835c17698a13f4c0b62b041a071c479` |
| `public/js/modules/tools/sniffer.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (sniffer.js). | `81d733637347a983e0a001eeeae8212080339ff08036265c5bcedd74c9032256` |
| `public/js/modules/tools/storageHelper.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (storageHelper.js). | `0ee5c541d7205b2d420b9fcfd5e0b1f04919951cd8f13fc81bd6dd011bd82a81` |
| `public/js/modules/tools/tiktokFinder.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (tiktokFinder.js). | `4ce7ed2f3ccee54cfd6327438b4f0515202aaad1718296ebcc3f39b6b4e0a075` |
| `public/js/modules/tools/usernameChecker.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (usernameChecker.js). | `f65a8d0525cf048330e5fbe4bf536e25ee353a9e2ba6bc8111f26204cd8465f6` |
| `public/js/modules/tools/videoCompressor.js` | `unknown` | Modul utilitas/alat bantu pada tab Tools (videoCompressor.js). | `b4287b0938190da1e758affcc4eef01a42f84568c331503dbfb86f1ce0be39cc` |
| `public/js/modules/update.js` | `unknown` | Pemeriksa rilis GitHub itsme-cuya/CUYAX, validasi host APK tepercaya, serta aksi Share & Report Bug. | `1401d1db4caa7ba152cced3e11ca0c2d11b81bf0eab1c50c5d3596abfb9651e7` |
| `public/js/scrapers/bundle.js` | `unknown` | Bundle scraper terkompilasi deterministik dari src-scrapers/ (konsisten dan terverifikasi oleh bundle.js.sig). | `649f217d8a0bdb4458adbf893a42269cd4a83d11c78bf419b4107eb95ce50600` |
| `public/js/scrapers/bundle.js.sig` | `unknown` | Tanda tangan Ed25519 untuk verifikasi integritas public/js/scrapers/bundle.js. | `f1750d7f770ec9863d11820fb10cf2f0602cc7caa95fc038c4d420490b05a503` |
| `public/js/scrapers/httpHelper.js` | `unknown` | Loader & helper runtime scraper di webview (httpHelper.js). | `de7d33062a5db2f30f59c747aaa18f41ff716df3822691aca90de8bb71caeb2e` |
| `public/js/scrapers/index.js` | `unknown` | Loader & helper runtime scraper di webview (index.js). | `52eeb7637f6c0e4a625551991a4dca45c9f9a0c786cf3b9339b7b3edfe6dbb21` |
| `public/js/share.js` | `unknown` | Logika halaman Share Sheet Android termasuk folder default Download/CUYAX. | `0e350f0f4c8519e78dd26b77a9e40c28caa711206bfe026a60af43c6422b4339` |
| `public/js/ui/downloadBubble.js` | `unknown` | Komponen UI hasil unduhan & download bubble (downloadBubble.js). | `4b36cdddabd4a3cd823b0dce3c0b35085fa72c3c89e1b0d9d5105b89f3f540c2` |
| `public/js/ui/nativeDownload.js` | `unknown` | Jembatan unduhan file native Android dan fallback unduhan browser web dengan mempertahankan nama file. | `78e4728c85249501dd7e45f3b8263894c8e14202e32989883ca8577483bc3486` |
| `public/js/ui/result.js` | `unknown` | Renderer kartu hasil analisis media, carousel slide, rename judul, salin caption, dan cleanup blob URL PDF. | `f32792b9a6a3abdc4a4d59b017cd3c8d2a918d4ed2d2bf0c8b234c4deed19203` |
| `public/js/ui/resultModal.js` | `unknown` | Komponen UI hasil unduhan & download bubble (resultModal.js). | `b0da1cd79045cfb0f44afd86c120de2492af81b72c305d8c01e17886ffe2444f` |
| `public/js/ui.js` | `unknown` | File proyek (public/js/ui.js). | `93f5b8018c650c5be6c04c7434724ebfa7a6e862f2884df250c1bb543e3b4d9a` |
| `public/js/utils/device.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (device.js). | `8e72f4e1bb96e5ed0404872e0524a51f01644b81c0b02700fd6ed481b7ae251c` |
| `public/js/utils/http.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (http.js). | `50139758cf98e081a73d2518cfef7b2a29e9b511be0260548099623582633018` |
| `public/js/utils/index.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (index.js). | `5d31b46474dd8c017a0afe79742c8e065c8a0142b447d75fabdbb252dd59714c` |
| `public/js/utils/media.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (media.js). | `f2930ec7f3912dab3e265720fc0f4c223951e34542ca596f87b5386becb69cd0` |
| `public/js/utils/pdfHelper.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (pdfHelper.js). | `03f9e9ce79a6c13cbc425254440cc496b4d40650bfd267ba66e95b2819183588` |
| `public/js/utils/plugins.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (plugins.js). | `b4a7de45c3a8a26d463b043bae5114400ae7ed4bd6e7b294fd787e7490f61a6f` |
| `public/js/utils/shareLink.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (shareLink.js). | `9e5341df8307f0b73fc960aba130f7bad6eebbd6444db762a7113578c6269f34` |
| `public/js/utils/sound.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (sound.js). | `a6d006943d3536f8ce8447721caddaf9527d41815a98158b42ca9afbb04f94fb` |
| `public/js/utils/toast.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (toast.js). | `12a045f4d6eb82f52e2257fc5bb02dd6db3c01882a4ae10a0cde672c4ac4beb6` |
| `public/js/utils/urlUtils.js` | `unknown` | Utilitas helper frontend dan bridge Capacitor (urlUtils.js). | `00b5b86dd0eda780a9e2e8fa736fd7e04939c03f48675c2ce690522f950a968a` |
| `public/js/vendor/pdf-lib.min.js` | `unknown` | Pustaka JS vendor offline (pdf-lib.min.js) untuk pemrosesan PDF. | `0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f` |
| `public/js/vendor/pdf.min.js` | `unknown` | Pustaka JS vendor offline (pdf.min.js) untuk pemrosesan PDF. | `978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c` |
| `public/js/vendor/pdf.worker.min.js` | `unknown` | Pustaka JS vendor offline (pdf.worker.min.js) untuk pemrosesan PDF. | `38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2` |
| `public/scrapers-version.json` | `unknown` | Metadata versi bundle scraper aktif (v9) untuk validasi sinkronisasi bundle. | `8e6fa1103578041c1e263cac80e9db23ccd9e18263ec486c4f4445b58d0c9f75` |
| `public/share.html` | `unknown` | Halaman UI Android Share Sheet untuk menerima link yang dibagikan dari aplikasi lain. | `e7cf674220cc204b13e81d7a7b0119b71e6fbae8f64da2f8d72dfac1a958dd4a` |
| `README.md` | `unknown` | Dokumentasi utama proyek CUYAX, identitas aplikasi, fitur, dan instruksi build. | `237ef4ea44b9bfce21f5adbd4985871da5f89af57a47d1f626cce3d97846b957` |
| `RELEASE_NOTES_v1.0.0.md` | `unknown` | Draf catatan rilis publik CUYAX v1.0.0 (Build 35) beserta daftar lampiran wajib dan limitasi platform. | `9ba01856a3b747b79eb97a6fef449b89e6eb795b6bf4c132dfb186e71a6f48ac` |
| `RELEASE_RUNBOOK.md` | `unknown` | Runbook 14 langkah eksekusi rilis final CUYAX (CI, signed release build, QA perangkat, Play Protect, source archive). | `8cb5a0bbfd2dc785354235af1e8ac2f90eab52d8ef483bcafa677f9e0ed809d0` |
| `sbom.cdx.json` | `unknown` | Inventaris SBOM CycloneDX 1.5 (241 komponen npm, Maven Android, dan vendor JS beserta metadata lisensi). | `90cce580c154cd38941fd949f67f8c3a8ca9f884950d7d5049810537e20fa0fa` |
| `scripts/apply-native-biometric-hardening.mjs` | `unknown` | Script postinstall yang menerapkan backport CryptoObject hardening ke @capgo/capacitor-native-biometric@7.6.0. | `94a5a374a223feabb8996f366f039feac0b2a9ecdf90a6d916a22a360baf4b20` |
| `scripts/compile-scrapers.mjs` | `unknown` | Compiler deterministik & verifikator Ed25519 (--check) untuk src-scrapers/ -> public/js/scrapers/bundle.js. | `109f81faa3d85ec1871a8d35f8b5c43c03e0a730ba7969d0caa1aefa31e31d8d` |
| `SECURITY.md` | `unknown` | Kebijakan pelaporan kerentanan dan praktik keamanan CUYAX. | `31a062ad899d0ff61b84aa05b6a9b3d3a5578238bab915dd2cf15686e2bab93d` |
| `server.js` | `unknown` | Server preview web Express (port 3000, 0.0.0.0) dengan DNS-pinning SSRF-hardened proxy (/api/http, /api/download). | `8028113c187e8171d4cea554072a7f3e7e31d4dc5f5572c4b9e31a9a96a9e050` |
| `src-scrapers/applemusic.js` | `unknown` | Modul sumber scraper platform (applemusic.js) — tidak diubah, konsisten dengan bundle.js. | `a9c53a64ea99b79134b12bba0961acc987d73b5b31321f76a7dc3399528d762e` |
| `src-scrapers/bandcamp.js` | `unknown` | Modul sumber scraper platform (bandcamp.js) — tidak diubah, konsisten dengan bundle.js. | `3d9e295b895cc33fe5af8cd50b49ce65a1b1ab0a42f77fe02205ce30c5675071` |
| `src-scrapers/bilibili.js` | `unknown` | Modul sumber scraper platform (bilibili.js) — tidak diubah, konsisten dengan bundle.js. | `049ce2da6657f24b10dc1182c8a6c4fa30ca00c573b07e71029faf2116d63099` |
| `src-scrapers/douyin.js` | `unknown` | Modul sumber scraper platform (douyin.js) — tidak diubah, konsisten dengan bundle.js. | `c596fa6566ee65931ae0a9c2e8f49e92ef1354f0d669a7d992f515c1653dfa49` |
| `src-scrapers/facebook.js` | `unknown` | Modul sumber scraper platform (facebook.js) — tidak diubah, konsisten dengan bundle.js. | `941af384ae1d1cd5c8a59d3731f9f7dc52dc24e4215994bbef8b35e93085e623` |
| `src-scrapers/httpHelper.js` | `unknown` | Modul sumber scraper platform (httpHelper.js) — tidak diubah, konsisten dengan bundle.js. | `55ddfcb9b5bb58fb9d915f4f29e21feae38e5015f8334880e85c844e8f50f746` |
| `src-scrapers/index.js` | `unknown` | Modul sumber scraper platform (index.js) — tidak diubah, konsisten dengan bundle.js. | `8bf45db5f0a2c2c3d198f804e71cc5af723f8dc95933aa85945acb99f0663e28` |
| `src-scrapers/instagram.js` | `unknown` | Modul sumber scraper platform (instagram.js) — tidak diubah, konsisten dengan bundle.js. | `0b59e596305128857598e71e605bb78944bdbeb2c0e7d6086a5894a2e83e15c3` |
| `src-scrapers/pinterest.js` | `unknown` | Modul sumber scraper platform (pinterest.js) — tidak diubah, konsisten dengan bundle.js. | `ff6596769dfb756f6882271c18b898a3dd437e2c40e35f8d7fdf02d417d60179` |
| `src-scrapers/pixiv.js` | `unknown` | Modul sumber scraper platform (pixiv.js) — tidak diubah, konsisten dengan bundle.js. | `c757bc642db93d6b15c1e91fdf8bf102acc230a8a6e50950d1b68a31b5e2cc2e` |
| `src-scrapers/reddit.js` | `unknown` | Modul sumber scraper platform (reddit.js) — tidak diubah, konsisten dengan bundle.js. | `566b3693a5652f5de4535beb7e178de080224606c5c8db342ea68b0449d8b6a7` |
| `src-scrapers/rednote.js` | `unknown` | Modul sumber scraper platform (rednote.js) — tidak diubah, konsisten dengan bundle.js. | `c63785559aa584909478885ee1381c307eee6d3fa603d418cb51d9e7f5fdb039` |
| `src-scrapers/soundcloud.js` | `unknown` | Modul sumber scraper platform (soundcloud.js) — tidak diubah, konsisten dengan bundle.js. | `992cf3d8395ea79015a93fc0754176ab790639d6df50760f237a1226b0c84177` |
| `src-scrapers/spotify.js` | `unknown` | Modul sumber scraper platform (spotify.js) — tidak diubah, konsisten dengan bundle.js. | `c267e2155f8e27ec58f89caa4ab309ded3956b57601234f4c17f9921b514415f` |
| `src-scrapers/terabox.js` | `unknown` | Modul sumber scraper platform (terabox.js) — tidak diubah, konsisten dengan bundle.js. | `a947de174842a450b278ca5f4b7b94ddbf9436fe4fb55344cd3595268075477f` |
| `src-scrapers/threads.js` | `unknown` | Modul sumber scraper platform (threads.js) — tidak diubah, konsisten dengan bundle.js. | `3c4e77cd40a40adc2c31e7dccef70c90437717be5ef7263ff8589ff2b74e8a58` |
| `src-scrapers/tiktok.js` | `unknown` | Modul sumber scraper platform (tiktok.js) — tidak diubah, konsisten dengan bundle.js. | `110742a7c5d50f8d1d74dbd8580afd714b1aceaede841776cc61a9210b3356c5` |
| `src-scrapers/twitter.js` | `unknown` | Modul sumber scraper platform (twitter.js) — tidak diubah, konsisten dengan bundle.js. | `85fd77894b291e1382f856266f11757489cbd89e82670f88bb3b1c6fcece8bde` |
| `src-scrapers/weibo.js` | `unknown` | Modul sumber scraper platform (weibo.js) — tidak diubah, konsisten dengan bundle.js. | `ebc8ce98d5cee32fbda8d874ccca9373e2452b7d25d737bacfd2fb8a02712d48` |
| `src-scrapers/youtube.js` | `unknown` | Modul sumber scraper platform (youtube.js) — tidak diubah, konsisten dengan bundle.js. | `46bc1063d9fa509ed171e68510ed1ffabf5e5b96c5fdf107cbae119ddd8b827c` |
| `test/cuyax_decoupling_and_update.test.mjs` | `unknown` | Tes decoupling dari coflyn/Mori, validasi host update, CLI repo default, dan pembersihan teks locale. | `c682f8d0b1f9ce01cb3137fee3e192ed045fb7e982c1841b5761f6e7f06aa7c0` |
| `test/cuyax_runtime_bugfixes.test.mjs` | `unknown` | Tes regresi bugfix runtime (gallery, download, nativeDownload, share, player, result, tools, landing decoupling, notices). | `d8219be752aaa03b60416acf1288a0db97994eff11ad9c8487e082b974f5a071` |
| `test/filename.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (filename.test.mjs). | `e0ef73268815c10f120050c019b12f538054e546ce25ab9b9e67ea3a13565383` |
| `test/main_webview_bridge_security.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (main_webview_bridge_security.test.mjs). | `b6902721c42c6a1b1c260364f21505b084c69fea0740e07b27bf05afc9a80de0` |
| `test/native_biometric_patch.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (native_biometric_patch.test.mjs). | `521a82260336a59f83e506e088a85ee4b597e825f25054d9bff2d4952eaaee03` |
| `test/native_file_write_security.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (native_file_write_security.test.mjs). | `4c4b0c120d41c17c7cbe9d1d21e87af32801b163c0b9b346ce46fb82d94aab83` |
| `test/native_http_cancellation.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (native_http_cancellation.test.mjs). | `0f432612e92623cfca7a91a70ef108a33331906f8c5bbab47c506c4979dea280` |
| `test/native_mori_binary_removal.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (native_mori_binary_removal.test.mjs). | `feb1df426d2f912bc2803f8741197dc377f5388197fc3fd0c202535816b2e811` |
| `test/native_security_and_v48_sync.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (native_security_and_v48_sync.test.mjs). | `7e53c7c06e2d5d04b5efe5f256505d982bc0d46da6e5a5fcd2b7c83ebe5e0a26` |
| `test/progress.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (progress.test.mjs). | `570503d6a8382ff55740da62079a6db767d5e1ee3a5bae40eeebc9bf17b5e42e` |
| `test/release_workflows.test.mjs` | `unknown` | Tes kontrak workflow CI, signed release, source archive SHA-40, Gradle identity, RELEASE_RUNBOOK, dan RELEASE_NOTES. | `572c92e49fbdda951822f413b3cbd6c2896c4abd05e3951ca52ef85d8ff9a35e` |
| `test/runner.js` | `unknown` | Runner utama 18 suite pengujian Node.js. | `96b8858ed3a18e40b1727b04d7dba071b92ccf2349ad143ccc22222ee301c59d` |
| `test/scraper_bundle.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (scraper_bundle.test.mjs). | `0f426b7aaf56e92e1e9044ea9c1d35f1e391759b918363011211b376b3d04c53` |
| `test/server_ssrf_and_proxy.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (server_ssrf_and_proxy.test.mjs). | `921055aadcb400b7e83c8a9749d4e4c764429f3aa4a7ae2934391baa37c059bd` |
| `test/settings_and_guide.test.mjs` | `unknown` | Tes integrasi Settings, default appearance/language, saluran WhatsApp, branding CUYAX, dan Android styles/splash. | `2727bf7bf9d1b2ac9318cd6ca7dd125b37041da020b6cdf4a9c523f2758fff4b` |
| `test/settings_developer_profile.test.mjs` | `unknown` | Tes regresi redesign Settings 5-grup, About Developer, tautan resmi, QRIS + zoom modal, dan kelengkapan 11 locale. | `0cf6357d549b41693386b9707ccfec266f3458f6e2a7fa4d4ef0630a3f767832` |
| `test/share_render_security.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (share_render_security.test.mjs). | `04bc6cab3383bf64d46676cb50868b1dcdc551226873c7c9d0773460ff296e7c` |
| `test/tool_history.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (tool_history.test.mjs). | `44473bf3b87eb3653ebce0fc7284a5d1faf6e101c78961cf2c86b77ec34425e6` |
| `test/tools.test.mjs` | `unknown` | Suite pengujian otomatis Node.js (tools.test.mjs). | `81850b6f56b3af04df1c6c381761169aca59428f388603eb5f026c39c64f4500` |
| `THIRD_PARTY_NOTICES.md` | `unknown` | Konsolidasi atribusi & lisensi pihak ketiga (Mori GPL-3.0-or-later, backport MPL-2.0, vendor pdf-lib/pdf.js, npm & Gradle). | `cd43435e76c672963954169a3b8d2ec881c54177d66fc6fddca50bd0565800e6` |
| `translations/GUIDE-es.md` | `unknown` | Terjemahan dokumentasi README/GUIDE (GUIDE-es.md). | `3d463db85501c3b784f9e6f7796580f3b002b4fb150ebfab3b225e147c6b4305` |
| `translations/GUIDE-id.md` | `unknown` | Terjemahan dokumentasi README/GUIDE (GUIDE-id.md). | `79fa113357ccb500807f2a29fd502f28bb21b67dfdbc3a6e7556e0c26f049287` |
| `translations/GUIDE-zh-CN.md` | `unknown` | Terjemahan dokumentasi README/GUIDE (GUIDE-zh-CN.md). | `4158ecdff8de0f27efef2d71846ccfa150d2b0aeaab98ebefc8e0981481c2600` |
| `translations/README-es.md` | `unknown` | Terjemahan dokumentasi README/GUIDE (README-es.md). | `d110964969781c74a4957b7d1ea4609d3ecb3e2484d7f9f9f789f0c6d57861c3` |
| `translations/README-id.md` | `unknown` | Terjemahan dokumentasi README/GUIDE (README-id.md). | `8274abbbd3659bf9da602f58bafe8a4489239574d1eaf0ed1b586aef2080fffe` |
| `translations/README-zh-CN.md` | `unknown` | Terjemahan dokumentasi README/GUIDE (README-zh-CN.md). | `a46f4bb734ed08297dc04880125840d4903746648829b38c1d82f8ac1859d187` |

## Daftar File yang Belum Dapat Dipastikan Status Perubahannya (`unknown`)

Karena tidak ada baseline `.git` di workspace container, seluruh `362` file pra-ada berikut berstatus `unknown` dan wajib dikonfirmasi via `git status` / `git diff` di clone resmi `itsme-cuya/cuyax-android` (`main`):

- `.github/workflows/android-ci.yml`
- `.github/workflows/android-debug-apk.yml`
- `.github/workflows/android-dependency-audit.yml`
- `.github/workflows/android-release-apk.yml`
- `.github/workflows/cuyax-mori-fork.yml`
- `.github/workflows/cuyax-source-archive.yml`
- `.github/workflows/sanity.yml`
- `.gitignore`
- `android/.gitignore`
- `android/app/.gitignore`
- `android/app/build.gradle`
- `android/app/capacitor.build.gradle`
- `android/app/proguard-rules.pro`
- `android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java`
- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/assets/capacitor.config.json`
- `android/app/src/main/assets/capacitor.plugins.json`
- `android/app/src/main/java/com/mori/downloader/DownloadForegroundService.java`
- `android/app/src/main/java/com/mori/downloader/DownloadPathPolicy.java`
- `android/app/src/main/java/com/mori/downloader/LimitedResponseReader.java`
- `android/app/src/main/java/com/mori/downloader/MainActivity.java`
- `android/app/src/main/java/com/mori/downloader/MainWebViewNavigationPolicy.java`
- `android/app/src/main/java/com/mori/downloader/MemoryCookieJar.java`
- `android/app/src/main/java/com/mori/downloader/PublicInternetDns.java`
- `android/app/src/main/java/com/mori/downloader/ShareActivity.java`
- `android/app/src/main/java/com/mori/downloader/SharedStoragePathPolicy.java`
- `android/app/src/main/java/com/mori/downloader/ShareUrlPolicy.java`
- `android/app/src/main/java/com/mori/downloader/ShareWebViewNavigationPolicy.java`
- `android/app/src/main/res/drawable/cuyax_brand_icon.xml`
- `android/app/src/main/res/drawable/ic_launcher_background.xml`
- `android/app/src/main/res/drawable/ic_launcher_legacy.xml`
- `android/app/src/main/res/drawable/ic_launcher_monochrome.xml`
- `android/app/src/main/res/drawable/splash.png`
- `android/app/src/main/res/drawable-land-hdpi/splash.png`
- `android/app/src/main/res/drawable-land-ldpi/splash.png`
- `android/app/src/main/res/drawable-land-mdpi/splash.png`
- `android/app/src/main/res/drawable-land-night-hdpi/splash.png`
- `android/app/src/main/res/drawable-land-night-ldpi/splash.png`
- `android/app/src/main/res/drawable-land-night-mdpi/splash.png`
- `android/app/src/main/res/drawable-land-night-xhdpi/splash.png`
- `android/app/src/main/res/drawable-land-night-xxhdpi/splash.png`
- `android/app/src/main/res/drawable-land-night-xxxhdpi/splash.png`
- `android/app/src/main/res/drawable-land-xhdpi/splash.png`
- `android/app/src/main/res/drawable-land-xxhdpi/splash.png`
- `android/app/src/main/res/drawable-land-xxxhdpi/splash.png`
- `android/app/src/main/res/drawable-night/splash.png`
- `android/app/src/main/res/drawable-port-hdpi/splash.png`
- `android/app/src/main/res/drawable-port-ldpi/splash.png`
- `android/app/src/main/res/drawable-port-mdpi/splash.png`
- `android/app/src/main/res/drawable-port-night-hdpi/splash.png`
- `android/app/src/main/res/drawable-port-night-ldpi/splash.png`
- `android/app/src/main/res/drawable-port-night-mdpi/splash.png`
- `android/app/src/main/res/drawable-port-night-xhdpi/splash.png`
- `android/app/src/main/res/drawable-port-night-xxhdpi/splash.png`
- `android/app/src/main/res/drawable-port-night-xxxhdpi/splash.png`
- `android/app/src/main/res/drawable-port-xhdpi/splash.png`
- `android/app/src/main/res/drawable-port-xxhdpi/splash.png`
- `android/app/src/main/res/drawable-port-xxxhdpi/splash.png`
- `android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml`
- `android/app/src/main/res/layout/activity_main.xml`
- `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml`
- `android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher_background.png`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-hdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-ldpi/ic_launcher_background.png`
- `android/app/src/main/res/mipmap-ldpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-ldpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-ldpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher_background.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-mdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher_background.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-xhdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_background.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_background.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png`
- `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png`
- `android/app/src/main/res/values/ic_launcher_background.xml`
- `android/app/src/main/res/values/strings.xml`
- `android/app/src/main/res/values/styles.xml`
- `android/app/src/main/res/values-es/strings.xml`
- `android/app/src/main/res/values-in/strings.xml`
- `android/app/src/main/res/values-zh-rCN/strings.xml`
- `android/app/src/main/res/xml/backup_rules.xml`
- `android/app/src/main/res/xml/config.xml`
- `android/app/src/main/res/xml/data_extraction_rules.xml`
- `android/app/src/main/res/xml/file_paths.xml`
- `android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java`
- `android/app/src/test/java/com/mori/downloader/DownloadPathPolicyTest.java`
- `android/app/src/test/java/com/mori/downloader/LimitedResponseReaderTest.java`
- `android/app/src/test/java/com/mori/downloader/MainWebViewNavigationPolicyTest.java`
- `android/app/src/test/java/com/mori/downloader/MemoryCookieJarTest.java`
- `android/app/src/test/java/com/mori/downloader/OkHttpCancellationRuntimeTest.java`
- `android/app/src/test/java/com/mori/downloader/PublicInternetDnsTest.java`
- `android/app/src/test/java/com/mori/downloader/SharedStoragePathPolicyTest.java`
- `android/app/src/test/java/com/mori/downloader/ShareUrlPolicyTest.java`
- `android/app/src/test/java/com/mori/downloader/ShareWebViewNavigationPolicyTest.java`
- `android/build.gradle`
- `android/capacitor-cordova-android-plugins/build.gradle`
- `android/capacitor-cordova-android-plugins/cordova.variables.gradle`
- `android/capacitor-cordova-android-plugins/src/main/AndroidManifest.xml`
- `android/capacitor-cordova-android-plugins/src/main/java/.gitkeep`
- `android/capacitor-cordova-android-plugins/src/main/res/.gitkeep`
- `android/capacitor.settings.gradle`
- `android/gradle/wrapper/gradle-wrapper.jar`
- `android/gradle/wrapper/gradle-wrapper.properties`
- `android/gradle.properties`
- `android/gradlew`
- `android/gradlew.bat`
- `android/settings.gradle`
- `android/variables.gradle`
- `assets/1.webp`
- `assets/2.webp`
- `assets/3.webp`
- `assets/4.webp`
- `assets/5.webp`
- `assets/6.webp`
- `assets/7.webp`
- `assets/8.webp`
- `assets/cli.webp`
- `assets/cuyax-icon.svg`
- `assets/icon.png`
- `capacitor.config.json`
- `CHANGELOG.md`
- `cli/bundle-signing-key.pub.pem`
- `cli/CHANGELOG.md`
- `cli/engine.js`
- `cli/index.js`
- `cli/LICENSE`
- `cli/package.json`
- `cli/README.md`
- `cli/translations/README-id.md`
- `cli/translations/README-zh-CN.md`
- `CONTRIBUTING.md`
- `GUIDE.md`
- `internal-audit/2026-12-05-android-dependency-address-policy.md`
- `internal-audit/2026-12-05-android-permission-review.md`
- `internal-audit/2026-12-05-dependency-and-appdata-review.md`
- `internal-audit/2026-12-05-dependency-android-followup.md`
- `internal-audit/2026-12-05-dependency-network-addendum.md`
- `internal-audit/2026-12-05-release-gate-recheck.md`
- `internal-audit/2026-12-05-scraper-provenance.md`
- `internal-audit/2026-12-06-release-gate-recheck.md`
- `internal-audit/2026-12-06-scraper-source-recovery.md`
- `internal-audit/CUYAX_ANDROID_RESOLVED_DEPENDENCY_AUDIT_2026-12-03.md`
- `internal-audit/CUYAX_RELEASE_GATE_2026-12-02.md`
- `ios/.gitignore`
- `ios/App/App/AppDelegate.swift`
- `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`
- `ios/App/App/Assets.xcassets/AppIcon.appiconset/Contents.json`
- `ios/App/App/Assets.xcassets/Contents.json`
- `ios/App/App/Assets.xcassets/Splash.imageset/Contents.json`
- `ios/App/App/Assets.xcassets/Splash.imageset/Default@1x~universal~anyany-dark.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/Default@1x~universal~anyany.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/Default@2x~universal~anyany-dark.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/Default@2x~universal~anyany.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany-dark.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/Default@3x~universal~anyany.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-1.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732-2.png`
- `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png`
- `ios/App/App/Base.lproj/LaunchScreen.storyboard`
- `ios/App/App/Base.lproj/Main.storyboard`
- `ios/App/App/Info.plist`
- `ios/App/App.xcodeproj/project.pbxproj`
- `ios/App/App.xcodeproj/project.xcworkspace/contents.xcworkspacedata`
- `ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme`
- `ios/App/App.xcworkspace/contents.xcworkspacedata`
- `ios/App/App.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist`
- `ios/App/Podfile`
- `landing/assets/icon.png`
- `landing/assets/logo.png`
- `landing/assets/ss1.jpeg`
- `landing/assets/ss10.jpeg`
- `landing/assets/ss11.jpeg`
- `landing/assets/ss12.jpeg`
- `landing/assets/ss13.jpeg`
- `landing/assets/ss14.jpeg`
- `landing/assets/ss15.jpeg`
- `landing/assets/ss2.jpeg`
- `landing/assets/ss3.jpeg`
- `landing/assets/ss4.jpeg`
- `landing/assets/ss5.jpeg`
- `landing/assets/ss6.jpeg`
- `landing/assets/ss7.jpeg`
- `landing/assets/ss8.jpeg`
- `landing/assets/ss9.jpeg`
- `landing/css/style.css`
- `landing/index.html`
- `landing/js/main.js`
- `landing/robots.txt`
- `landing/sitemap.xml`
- `landing/vercel.json`
- `LICENSE`
- `LICENSE_AUDIT.md`
- `package.json`
- `patches/capgo-native-biometric/AuthActivity.java`
- `patches/capgo-native-biometric/LICENSE`
- `patches/capgo-native-biometric/NOTICE.md`
- `public/assets/aistudio/qris_5b19eafb.jpg`
- `public/assets/branding/cuyax-logo.svg`
- `public/assets/cuyax-icon.svg`
- `public/assets/cuyax-mark.svg`
- `public/assets/cuyax-mono.svg`
- `public/css/base.css`
- `public/css/companion.css`
- `public/css/components.css`
- `public/css/gallery.css`
- `public/css/history.css`
- `public/css/home.css`
- `public/css/layout.css`
- `public/css/modals.css`
- `public/css/rtl.css`
- `public/css/settings.css`
- `public/css/splash.css`
- `public/css/style.css`
- `public/css/tools.css`
- `public/css/variables.css`
- `public/index.html`
- `public/js/app.js`
- `public/js/components/player.js`
- `public/js/downloader/filename.js`
- `public/js/downloader/headers.js`
- `public/js/downloader/index.js`
- `public/js/downloader/postProcess.js`
- `public/js/downloader/resolver.js`
- `public/js/downloader/storage.js`
- `public/js/i18n/index.js`
- `public/js/i18n/locales/ar.js`
- `public/js/i18n/locales/ckb.js`
- `public/js/i18n/locales/en.js`
- `public/js/i18n/locales/es.js`
- `public/js/i18n/locales/hi.js`
- `public/js/i18n/locales/id.js`
- `public/js/i18n/locales/ja.js`
- `public/js/i18n/locales/ko.js`
- `public/js/i18n/locales/ru.js`
- `public/js/i18n/locales/tl.js`
- `public/js/i18n/locales/zh.js`
- `public/js/modules/authManager.js`
- `public/js/modules/batchManager.js`
- `public/js/modules/bgAnimation.js`
- `public/js/modules/companion.js`
- `public/js/modules/core.js`
- `public/js/modules/download.js`
- `public/js/modules/gallery.js`
- `public/js/modules/history.js`
- `public/js/modules/homeDashboard.js`
- `public/js/modules/intents.js`
- `public/js/modules/modals.js`
- `public/js/modules/settings/appearance.js`
- `public/js/modules/settings/behavior.js`
- `public/js/modules/settings/diagnostics.js`
- `public/js/modules/settings/index.js`
- `public/js/modules/settings/language.js`
- `public/js/modules/settings/nativeSync.js`
- `public/js/modules/settings/storage.js`
- `public/js/modules/settings.js`
- `public/js/modules/splash.js`
- `public/js/modules/tools/animeSearch.js`
- `public/js/modules/tools/audioExtractor.js`
- `public/js/modules/tools/fpsConverter.js`
- `public/js/modules/tools/imageConverter.js`
- `public/js/modules/tools/imageToPdf.js`
- `public/js/modules/tools/index.js`
- `public/js/modules/tools/linkResolver.js`
- `public/js/modules/tools/pdfCompressor.js`
- `public/js/modules/tools/pdfToImage.js`
- `public/js/modules/tools/sniffer.js`
- `public/js/modules/tools/storageHelper.js`
- `public/js/modules/tools/tiktokFinder.js`
- `public/js/modules/tools/usernameChecker.js`
- `public/js/modules/tools/videoCompressor.js`
- `public/js/modules/update.js`
- `public/js/scrapers/bundle.js`
- `public/js/scrapers/bundle.js.sig`
- `public/js/scrapers/httpHelper.js`
- `public/js/scrapers/index.js`
- `public/js/share.js`
- `public/js/ui/downloadBubble.js`
- `public/js/ui/nativeDownload.js`
- `public/js/ui/result.js`
- `public/js/ui/resultModal.js`
- `public/js/ui.js`
- `public/js/utils/device.js`
- `public/js/utils/http.js`
- `public/js/utils/index.js`
- `public/js/utils/media.js`
- `public/js/utils/pdfHelper.js`
- `public/js/utils/plugins.js`
- `public/js/utils/shareLink.js`
- `public/js/utils/sound.js`
- `public/js/utils/toast.js`
- `public/js/utils/urlUtils.js`
- `public/js/vendor/pdf-lib.min.js`
- `public/js/vendor/pdf.min.js`
- `public/js/vendor/pdf.worker.min.js`
- `public/scrapers-version.json`
- `public/share.html`
- `README.md`
- `RELEASE_NOTES_v1.0.0.md`
- `RELEASE_RUNBOOK.md`
- `sbom.cdx.json`
- `scripts/apply-native-biometric-hardening.mjs`
- `scripts/compile-scrapers.mjs`
- `SECURITY.md`
- `server.js`
- `src-scrapers/applemusic.js`
- `src-scrapers/bandcamp.js`
- `src-scrapers/bilibili.js`
- `src-scrapers/douyin.js`
- `src-scrapers/facebook.js`
- `src-scrapers/httpHelper.js`
- `src-scrapers/index.js`
- `src-scrapers/instagram.js`
- `src-scrapers/pinterest.js`
- `src-scrapers/pixiv.js`
- `src-scrapers/reddit.js`
- `src-scrapers/rednote.js`
- `src-scrapers/soundcloud.js`
- `src-scrapers/spotify.js`
- `src-scrapers/terabox.js`
- `src-scrapers/threads.js`
- `src-scrapers/tiktok.js`
- `src-scrapers/twitter.js`
- `src-scrapers/weibo.js`
- `src-scrapers/youtube.js`
- `test/cuyax_decoupling_and_update.test.mjs`
- `test/cuyax_runtime_bugfixes.test.mjs`
- `test/filename.test.mjs`
- `test/main_webview_bridge_security.test.mjs`
- `test/native_biometric_patch.test.mjs`
- `test/native_file_write_security.test.mjs`
- `test/native_http_cancellation.test.mjs`
- `test/native_mori_binary_removal.test.mjs`
- `test/native_security_and_v48_sync.test.mjs`
- `test/progress.test.mjs`
- `test/release_workflows.test.mjs`
- `test/runner.js`
- `test/scraper_bundle.test.mjs`
- `test/server_ssrf_and_proxy.test.mjs`
- `test/settings_and_guide.test.mjs`
- `test/settings_developer_profile.test.mjs`
- `test/share_render_security.test.mjs`
- `test/tool_history.test.mjs`
- `test/tools.test.mjs`
- `THIRD_PARTY_NOTICES.md`
- `translations/GUIDE-es.md`
- `translations/GUIDE-id.md`
- `translations/GUIDE-zh-CN.md`
- `translations/README-es.md`
- `translations/README-id.md`
- `translations/README-zh-CN.md`
