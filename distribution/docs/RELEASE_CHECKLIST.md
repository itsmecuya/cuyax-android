# CUYAX Release Publishing Checklist

1. Build signed Release APK from private source repository `Adminpapsky/cuyax-android` using official signing certificate (`SHA-256: 3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856`).
2. Verify APK signature with `apksigner verify --print-certs`.
3. Compute lowercase SHA-256 checksum of `CUYAX v<versionName>.apk`.
4. Upload the signed APK and checksum file to GitHub Releases on `itsmecuya/CUYAX` (non-draft, non-prerelease tag).
5. Update `latest.json` in `itsmecuya/cuyax` using `distribution/latest.json.template` with the exact `apkUrl`, `sha256`, `versionCode`, and `versionName`.
6. Update `itsmecuya/itsme-cuya-developer-hub` catalog metadata using `distribution/developer-hub/`.
