# Architectural Decisions Log

## ADR-001: Single `:app` Gradle Module for Phase 0
- **Decision:** Use a single `:app` module with clean package boundaries (`core/`, `feature/`, `scraper/`) instead of premature multi-module Gradle splitting.
- **Rationale:** Ensures immediate compatibility with standard Android Studio imports and keeps Phase 0 straightforward while allowing 1:1 package extraction into Gradle subprojects later.

## ADR-002: Strict Zero-Cost & Local-First Policy
- **Decision:** Exclude Firebase, paid analytics, and runtime AI API dependencies from `com.cuyax.app`. Use free AndroidX libraries (`DataStore`, `WorkManager`, `Room`, `OkHttp`, `Jsoup`) and GitHub-hosted JSON for optional remote config.
- **Rationale:** Satisfies zero personal outlay and user privacy requirements.

## ADR-003: Honest Scraper & Tool Reporting
- **Decision:** Unimplemented platform scrapers return `ExtractionError.NotYetImplemented` and UI displays explicit `Planned` labels.
- **Rationale:** Prevents misleading users with mock downloads or unverified claims.
