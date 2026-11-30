# CUYAX Architecture

## Clean Architecture & Future Modularization

Phase 0 uses a single `:app` Gradle module with strict package boundaries so migration into multi-module Gradle libraries (`:core:model`, `:core:network`, `:scraper:*`, `:feature:*`) remains straightforward:

- `com.cuyax.app.core.designsystem` — Light (white + pink) and Dark (near-black + pink) Material 3 color schemes and typography.
- `com.cuyax.app.core.model` — Immutable domain models, platform roadmap catalog, and built-in tool catalog.
- `com.cuyax.app.core.navigation` — Compose Navigation destinations (`Home`, `Downloads`, `Tools`, `Gallery`, `Settings`) and adaptive scaffold.
- `com.cuyax.app.scraper.contract` — Isolated `PlatformScraper` interface, normalized `ExtractionResult`, `MediaVariant`, `ExtractionError`, `ScraperHealth`, `UrlDetector`, and `ScraperRegistry`.
- `com.cuyax.app.feature.*` — Unidirectional data flow (`StateFlow` + `ViewModel`) screens without cross-feature coupling.

## Scraper Isolation Contract

Every platform extractor implements `PlatformScraper`:

```kotlin
interface PlatformScraper {
    val platformId: String
    val displayName: String
    val isImplemented: Boolean
    fun canHandle(url: String): Boolean
    suspend fun extract(url: String): ExtractionResult
    fun health(): ScraperHealth
}
```

Unimplemented platforms honestly return `ExtractionError.NotYetImplemented` instead of faking responses. DRM, paywalls, and private authentication walls are never bypassed.
