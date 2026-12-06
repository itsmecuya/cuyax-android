# CUYAX — Instruksi Sinkronisasi Handoff ke Repository Resmi

Target repository resmi: `itsme-cuya/cuyax-android` (branch `main`)

## 1. Catatan Penting Mengenai Status Baseline Git
- Workspace container ini **tidak memiliki direktori `.git`** maupun history commit lokal dari `itsme-cuya/cuyax-android`.
- Karena baseline Git tidak tersedia di container, status diff persis terhadap `origin/main` untuk file-file proyek ditandai sebagai `unknown` pada manifest (kecuali `.env.example` yang ditambahkan saat penyiapan runtime preview web AI Studio).
- Jalankan `git status` dan `git diff` setelah menyalin isi `cuyax-workspace/` ke clone resmi `itsme-cuya/cuyax-android` untuk mengonfirmasi diff aktual terhadap commit `main` terbaru.

## 2. Daftar Pengecualian Keamanan (Sudah Dikeluarkan dari Paket)
Paket ini **tidak menyertakan**:
- `.git`
- `node_modules/` dan `cli/node_modules/`
- Build output Android/iOS (`android/app/build/`, `android/.gradle/`, `android/local.properties`, `android/app/src/main/assets/public/`, `ios/App/Pods/`, `ios/App/build/`)
- File biner sementara (`*.apk`, `*.aab`, `*.ipa`)
- Keystore & private key (`*.jks`, `*.keystore`, `*.p12`, `*.key`, private Ed25519 signing key) — hanya `cli/bundle-signing-key.pub.pem` (public key) yang dipertahankan
- `.env`, credentials, token, password, dan GitHub Secrets
- `bun.lock` (dikecualikan agar tidak menimpa `package-lock.json` pada `itsme-cuya/cuyax-android` yang dipakai oleh `npm ci`)

## 3. Langkah Penerapan Aman ke `itsme-cuya/cuyax-android` (`main`)

```bash
# 1. Ekstrak arsip handoff
mkdir -p /tmp/cuyax-handoff && cd /tmp/cuyax-handoff
unzip /path/to/CUYAX-final-handoff-package.zip

# 2. Verifikasi integritas seluruh file sebelum menyalin
sha256sum -c SHA256SUMS.txt

# 3. Clone atau pastikan berada di working tree bersih itsme-cuya/cuyax-android (main)
git clone https://github.com/itsme-cuya/cuyax-android.git /tmp/cuyax-android
cd /tmp/cuyax-android
git checkout main
git pull --ff-only origin main

# 4. Sinkronkan file kerja (JANGAN gunakan --delete sebelum meninjau package-lock.json/.git!)
rsync -av \
  --exclude='.git' \
  --exclude='package-lock.json' \
  --exclude='.env.example' \
  /tmp/cuyax-handoff/cuyax-workspace/ /tmp/cuyax-android/

# Opsional: salin .env.example hanya jika ingin menyertakan template PORT=3000 di repo
# cp /tmp/cuyax-handoff/cuyax-workspace/.env.example /tmp/cuyax-android/.env.example

# 5. Tinjau seluruh perubahan nyata terhadap origin/main sebelum commit
git status
git diff
```

> **Perhatian**: Pastikan `package-lock.json` yang sudah ada di `itsme-cuya/cuyax-android` tetap terjaga (atau jalankan `npm install --package-lock-only` jika memang ada perubahan dependensi di `package.json`). Pastikan juga `android/gradlew` tetap memiliki permission executable (`chmod +x android/gradlew`).

## 4. Urutan Verifikasi Wajib Setelah Sinkronisasi

```bash
cd /tmp/cuyax-android
npm ci
npm run lint
npm run check:scrapers
npm test
npm audit --audit-level=high
npx cap sync android
cd android
chmod +x ./gradlew
./gradlew :app:testDebugUnitTest --no-daemon
./gradlew :app:lintDebug --no-daemon
./gradlew :app:assembleDebug --no-daemon
```

Setelah seluruh verifikasi lokal lulus dan perubahan di-push ke `main`, ikuti urutan gerbang rilis pada `RELEASE_RUNBOOK.md`:
1. Jalankan & pastikan lulus `.github/workflows/android-ci.yml`.
2. Jalankan `.github/workflows/android-release-apk.yml` dengan GitHub Secrets resmi.
3. Lakukan QA smoke test APK signed release pada perangkat fisik Android.
4. Jalankan `.github/workflows/cuyax-source-archive.yml` dengan 40-char commit SHA yang tepat sama.
