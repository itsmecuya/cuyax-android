# CUYAX scraper provenance and corresponding-source audit

Audit date: 2026-12-05  
Repository: `Adminpapsky/cuyax-android`  
Audited main commit: `24d8b1eed875ad564023e88a7b6caebdd583e3fc`

## Confirmed upstream provenance

The legacy import workflow `.github/workflows/cuyax-mori-fork.yml` records the upstream source pin:

- Upstream repository: `https://github.com/coflyn/Mori`
- Pinned commit: `fa31ce070be8889f175b5b423eaaa54803c87a03`
- Upstream commit date: `2026-12-01T12:13:51Z`
- Upstream commit message: `fix: polish rename title input, save state, toast, and i18n`

The current CUYAX scraper bundle and the bundle at that exact upstream commit have the same Git blob SHA:

- CUYAX `public/js/scrapers/bundle.js`: `8bba2b5359de651f3f37d1efb388a9eb1e86c2be`
- Upstream `public/js/scrapers/bundle.js` at pinned commit: `8bba2b5359de651f3f37d1efb388a9eb1e86c2be`

This establishes byte-identical bundle provenance at the pinned upstream revision; it does not establish that the current CUYAX wrapper/helper files are byte-identical to upstream.

The root `LICENSE` blob is also byte-identical to the upstream root license at the pinned commit:

- CUYAX `LICENSE`: `f288702d2fa16d3cdf0035b15a9fcbc552cd88e7`
- Upstream `LICENSE`: `f288702d2fa16d3cdf0035b15a9fcbc552cd88e7`

## Corresponding-source gap remains open

A recursive tree inspection of both the pinned upstream commit and current CUYAX main found neither:

- `src-scrapers/`
- `scripts/compile-scrapers.mjs`

The upstream package metadata at the pinned commit declares `compile:scrapers` as `node scripts/compile-scrapers.mjs`, but the referenced script and source directory are absent from that commit tree. The current upstream main tree inspected on 2026-12-05 also has no such source directory or build script.

Therefore:
- The exact origin of the distributed bundle is now pinned and independently hash-matched.
- The preferred editable source inputs and reproducible build script for that exact bundle have not been recovered.
- Do not claim the GPL corresponding-source obligation is closed based solely on the bundle hash or the presence of the GPL license file.
- Do not fabricate source files by de-minifying the bundle and calling that the original preferred form.
- Do not remove upstream copyright/license notices or rename the source engine to conceal provenance.

## Current CUYAX source files

Current main contains:
- `public/js/scrapers/bundle.js` — byte-identical to upstream pinned bundle.
- `public/js/scrapers/index.js` — CUYAX runtime loader; differs from the pinned upstream loader.
- `public/js/scrapers/httpHelper.js` — runtime HTTP bridge helper; its blob SHA differs from the pinned upstream helper.

The loader retains MORI identifiers and the GPLv3/copyright notice. Keep those notices until a documented rights-holder/licensing review establishes what may lawfully be changed.

## Required next step before redistribution

Obtain the complete corresponding scraper source and build inputs from the upstream rights holder or a verifiable upstream source snapshot that matches the pinned bundle. Record the source commit/archive hash, build tool version, build command, and output hash. Then run the documented build and prove its output matches `8bba2b5359de651f3f37d1efb388a9eb1e86c2be`. If the exact inputs cannot be recovered, treat the scraper bundle as a distribution blocker and do not publish a binary while claiming complete corresponding source is provided.

## Scope

This audit is a Git-tree/blob-provenance inspection only. It is not a legal opinion and does not prove runtime correctness, provider availability, or license compliance for every component in the APK.
