# Repository URL Audit

## Canonical Repository Map
| Role | Canonical URL / Slug | Notes |
|---|---|---|
| Source Code & Development (Public) | `https://github.com/itsmecuya/cuyax-android` | Active source repository; not exposed as update feed or end-user APK release hub |
| Public Releases, Documentation & Update Feed | `https://github.com/itsmecuya/CUYAX` | Single public distribution target: README, docs, release tags, APK assets, AND `latest.json` (`https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json`; `itsmecuya/CUYAX` and `itsmecuya/cuyax` are the same repository) |
| Developer Hub Source | `https://github.com/itsmecuya/itsme-cuya-developer-hub` | Companion product catalog |
| Developer Hub Website | `https://itsme-cuya-hub.vercel.app` | Live product showcase |
| Developer GitHub Profile | `https://github.com/itsmecuya` | Author profile (`SURYA ALFARIZKY` / `@ITSME.CUYA`) |
| Upstream Provenance | `https://github.com/coflyn/Mori` | Baseline commit `1b98fa4364ae8f169c07e6f4f95f1398e45259e1` (`GPL-3.0-or-later`) |

## Forbidden / Retired Slugs
- `itsme-cuya/cuyax` — **BLOCKED** (retired/disallowed typo slug; never used in update checks, manifests, UI, or docs).
- `itsme-cuya/CUYAX` — **REPLACED** across `public/js/`, `public/index.html`, `landing/`, `cli/`, `docs/`, `.github/workflows/`, `README.md`, `GUIDE.md`, `CHANGELOG.md`, `RELEASE_RUNBOOK.md`, `SECURITY.md`, `THIRD_PARTY_NOTICES.md`, `sbom.cdx.json`, and all active `test/*.test.mjs` files with `itsmecuya/CUYAX`.
- Historical archive files under `docs/backups/` remain intentionally untouched as baseline snapshots.
