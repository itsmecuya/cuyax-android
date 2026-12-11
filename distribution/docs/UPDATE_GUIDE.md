# Panduan Pembaruan & Keamanan Auto-Update — CUYAX

CUYAX menggunakan satu repositori publik resmi (`itsmecuya/CUYAX`) untuk distribusi APK maupun feed metadata pembaruan `latest.json` (`itsmecuya/CUYAX` dan `itsmecuya/cuyax` merupakan repositori yang sama, bukan dua target terpisah), disertai verifikasi kriptografis sisi klien agar pengguna terlindungi dari APK tiruan atau serangan *man-in-the-middle*.

---

## 1. Endpoint Resmi Pembaruan

| Fungsi | URL Resmi |
|---|---|
| **Feed Metadata Versi (`latest.json`)** | `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json` |
| **API Rilis Terbaru** | `https://api.github.com/repos/itsmecuya/CUYAX/releases/latest` |
| **Halaman Unduhan Rilis Resmi** | `https://github.com/itsmecuya/CUYAX/releases` |

---

## 2. Alur Pemeriksaan Pembaruan di Aplikasi

1. **Pemeriksaan Otomatis**: Berjalan setelah splash screen, welcome modal, dan user guide selesai, dengan jeda (*cooldown*) minimal **12 jam** antar pengecekan otomatis.
2. **Pemeriksaan Manual**: Buka **Settings → Check for Updates** untuk memeriksa versi terbaru kapan saja.
3. **Snooze Per Versi**: Jika Anda memilih menunda pembaruan, aplikasi mengingat `versionCode` tersebut agar tidak mengganggu terus-menerus hingga ada versi yang lebih baru.
4. **Filter Rilis Publik**: Rilis berstatus *draft* atau *pre-release* pada GitHub Releases otomatis diabaikan dari jalur pembaruan pengguna akhir.

---

## 3. Verifikasi Native Android Sebelum Pemasangan

Saat pengguna memilih memasang pembaruan APK dari dalam aplikasi (`MainActivity.installVerifiedApkUpdate`), shell native Android menjalankan pemeriksaan berlapis berikut:

1. **Allowlist Host HTTPS**: URL unduhan APK dan seluruh hop redirect wajib memakai HTTPS pada host resmi GitHub (`github.com/itsmecuya/CUYAX/...` serta host aset/CDN resmi GitHub).
2. **Batas Ukuran Berkas**: Unduhan pembaruan dibatasi maksimal **200 MB** (`MAX_APK_UPDATE_BYTES`) untuk mencegah kegagalan memori atau payload abnormal.
3. **Validasi Identitas Paket & Anti-Downgrade**: `PackageManager` memeriksa bahwa berkas APK benar-benar memiliki `packageName == "com.cuyax.app"` dan `versionCode` lebih tinggi dari versi yang sedang terpasang.
4. **Verifikasi Digest SHA-256**: Hash SHA-256 berkas APK yang diunduh dihitung ulang di perangkat dan dicocokkan persis dengan `sha256` pada `latest.json`.
5. **Pin Sertifikat Penandatangan Resmi**: Sertifikat penandatangan APK wajib cocok dengan SHA-256 resmi CUYAX:
   ```text
   3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856
   ```
6. **Penyerahan Aman ke System Installer**: Setelah seluruh cek lulus, CUYAX menyerahkan APK ke installer sistem Android melalui `FileProvider` (`Intent.ACTION_VIEW`) dan izin standar `REQUEST_INSTALL_PACKAGES`.

Jika suatu rilis belum memiliki pasangan `apkUrl` + `sha256` terverifikasi di `latest.json`, aplikasi otomatis mengarahkan pengguna ke halaman resmi [`https://github.com/itsmecuya/CUYAX/releases`](https://github.com/itsmecuya/CUYAX/releases) untuk verifikasi manual.
