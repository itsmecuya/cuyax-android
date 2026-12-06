# CUYAX scraper source recovery — 2026-12-06

## Result

The missing editable scraper inputs and deterministic build script have been restored to the private `main` branch.

- Source origin: `https://github.com/coflyn/Mori`
- Exact upstream commit used: `1b98fa4364ae8f169c07e6f4f95f1398e45259e1`
- Upstream `public/js/scrapers/bundle.js` Git blob: `99613e7b2c247f9e337442d7d0965c4c04a91e30`
- CUYAX `public/js/scrapers/bundle.js` Git blob before and after restoration: `99613e7b2c247f9e337442d7d0965c4c04a91e30`
- Upstream compiler: `scripts/compile-scrapers.mjs`
- Restored source inputs: 20 modules under `src-scrapers/`
- Restored scraper metadata: `public/scrapers-version.json`
- Public Ed25519 verification key remains `cli/bundle-signing-key.pub.pem`
- Existing bundle and signature were not modified.
- The private signing key was not accessed, copied, or added to the repository.

## Reproducibility and signature gate

The restored compiler supports `--check`, which builds the bundle in memory, compares it byte-for-byte with the committed bundle, and verifies the existing Ed25519 signature using the committed public key.

The package scripts `check:scrapers` and `compile:scrapers` are now defined. Both Android CI and the signed-release workflow run `npm run check:scrapers` after dependency installation.

On the first CI run for the recovery commit, the combined JavaScript lint/dependency-audit step completed successfully. Because that step now runs `npm run check:scrapers`, this confirms the exact source-to-bundle comparison and signature verification passed in CI. Android unit tests and the remaining build steps were still running when this note was written.

## Scope and remaining caveats

This recovers the preferred source form and build input corresponding to the byte-identical upstream bundle. It does not by itself establish a complete legal opinion or close every GPL compliance obligation for the whole application. Before public binary distribution, the exact release's complete corresponding source, build scripts, applicable upstream notices, third-party notices, and license offer still need to be packaged and published alongside the binary.

No runtime scraper logic, app permissions, network policy, application identity, signing configuration, or user-facing features were changed by this recovery.
