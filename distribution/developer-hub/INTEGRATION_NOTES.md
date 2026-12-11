# Developer Hub Integration Notes (`itsmecuya/itsme-cuya-developer-hub`)

- **Target Repository**: `https://github.com/itsmecuya/itsme-cuya-developer-hub`
- **Live Website**: `https://itsme-cuya-hub.vercel.app`
- **Benchmark Reference**: `CUYARA Core` (`src/data/products.ts`, `src/data/changelog.ts`, `src/data/documentation.ts`)

## Integration Steps (Execute in `itsme-cuya-developer-hub` with User Approval)

1. **Product Catalog (`src/data/products.ts`)**:
   - Replace/update the `cuyax` entry using `CUYAX_PRODUCT_PRE_RELEASE` from `cuyax.product.snippet.ts` while no public APK has been published (`status: 'in_development'`, `downloadUrl: null`, `githubReleaseUrl: null`, `githubRepo: null`) so `catalog.test.ts` invariants pass.
   - Once `CUYAX v1.0.0.apk` is signed and published on `itsmecuya/CUYAX/releases`, switch to `buildReleasedCuyaxProduct(...)` with the verified `apkSize`, 64-hex `sha256Checksum`, `releaseDate`, and captured `screenshots`.
2. **Changelog (`src/data/changelog.ts`)**:
   - Add `CUYAX_CHANGELOG_BASELINE` once the initial public release tag is published.
3. **Documentation (`src/data/documentation.ts`)**:
   - Populate the `cuyax` `ProductDocumentation` entry using `CUYAX_DOCUMENTATION` (covers all 8 `DOC_SECTION_ORDER` keys: `getting-started`, `installation`, `setup-guide`, `user-guide`, `features`, `faq`, `troubleshooting`, `release-notes`).
4. **Logo & Visual Assets**:
   - Copy `distribution/assets/icon.png` -> `public/assets/logos/cuyax.png` (or reference `https://raw.githubusercontent.com/itsmecuya/CUYAX/main/assets/cuyax-mark.svg` after syncing `distribution/` to `itsmecuya/CUYAX`).
5. **Release Dispatch Automation (`itsmecuya/CUYAX`)**:
   - Install `notify-developer-hub.yml` into `itsmecuya/CUYAX/.github/workflows/notify-developer-hub.yml` and configure secret `DEVELOPER_HUB_DISPATCH_TOKEN`.
6. **Validation Inside `itsme-cuya-developer-hub`**:
   ```bash
   npm run lint
   npx --yes tsx --test src/utils/catalog.test.ts src/utils/routes.test.ts src/utils/githubReleases.test.ts src/utils/ultimateUpgrade.test.ts
   npm run build
   ```

## Security & Repo Boundary Rules

- Never link Developer Hub cards, downloads, or `githubRepo` fields to private development mirrors or any legacy `itsme-cuya/*` typo slug.
- Never set `status: 'released'` or populate `downloadUrl` / `sha256Checksum` before the signed APK and `SHA256SUMS.txt` exist on `https://github.com/itsmecuya/CUYAX/releases`.
