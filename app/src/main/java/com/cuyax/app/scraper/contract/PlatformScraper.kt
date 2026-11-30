package com.cuyax.app.scraper.contract

import com.cuyax.app.core.model.CuyaxCatalog
import java.net.URI
import java.util.Locale

enum class MediaKind {
    VIDEO,
    IMAGE,
    AUDIO,
    DOCUMENT
}

data class MediaVariant(
    val id: String,
    val kind: MediaKind,
    val url: String,
    val mimeType: String,
    val qualityLabel: String? = null,
    val widthPx: Int? = null,
    val heightPx: Int? = null,
    val bitrateKbps: Int? = null,
    val estimatedSizeBytes: Long? = null
)

data class AudioMetadata(
    val title: String? = null,
    val artist: String? = null,
    val album: String? = null,
    val durationSeconds: Int? = null
)

sealed interface ExtractionError {
    data class InvalidUrl(val rawUrl: String) : ExtractionError
    data class UnsupportedPlatform(val host: String) : ExtractionError
    data class NotYetImplemented(val platformId: String, val plannedPhase: String) : ExtractionError
    data class NetworkFailure(val message: String, val statusCode: Int? = null) : ExtractionError
    data class RestrictedContent(val reason: String) : ExtractionError
}

sealed interface ExtractionResult {
    data class Success(
        val platformId: String,
        val sourceUrl: String,
        val title: String,
        val authorName: String? = null,
        val thumbnailUrl: String? = null,
        val variants: List<MediaVariant>,
        val audioMetadata: AudioMetadata? = null,
        val isCollection: Boolean = false,
        val limitations: List<String> = emptyList()
    ) : ExtractionResult

    data class Failure(
        val error: ExtractionError
    ) : ExtractionResult
}

enum class ScraperHealthStatus {
    NOT_IMPLEMENTED,
    HEALTHY,
    DEGRADED,
    UNAVAILABLE
}

data class ScraperHealth(
    val platformId: String,
    val status: ScraperHealthStatus,
    val note: String
)

interface PlatformScraper {
    val platformId: String
    val displayName: String
    val isImplemented: Boolean
    fun canHandle(url: String): Boolean
    suspend fun extract(url: String): ExtractionResult
    fun health(): ScraperHealth
}

enum class UrlValidationError {
    EMPTY,
    INVALID_FORMAT,
    UNSUPPORTED_SCHEME
}

data class UrlDetectionOutcome(
    val normalizedUrl: String?,
    val isValid: Boolean,
    val detectedPlatformId: String?,
    val detectedPlatformName: String?,
    val host: String?,
    val isDirectMedia: Boolean = false,
    val scraperImplemented: Boolean = false,
    val plannedPhase: String? = null,
    val errorKey: UrlValidationError? = null,
    val errorMessage: String? = null
)

object UrlDetector {
    fun inspect(rawInput: String): UrlDetectionOutcome {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) {
            return UrlDetectionOutcome(
                normalizedUrl = null,
                isValid = false,
                detectedPlatformId = null,
                detectedPlatformName = null,
                host = null,
                errorKey = UrlValidationError.EMPTY,
                errorMessage = "Enter a URL before inspecting."
            )
        }

        val parsed = runCatching { URI(trimmed) }.getOrNull()
        val rawScheme = parsed?.scheme?.lowercase(Locale.ROOT)
        if (parsed == null || rawScheme.isNullOrBlank()) {
            return UrlDetectionOutcome(
                normalizedUrl = null,
                isValid = false,
                detectedPlatformId = null,
                detectedPlatformName = null,
                host = null,
                errorKey = UrlValidationError.INVALID_FORMAT,
                errorMessage = "Enter a complete URL including domain name (e.g. https://example.com/video.mp4)."
            )
        }

        if (rawScheme != "http" && rawScheme != "https") {
            return UrlDetectionOutcome(
                normalizedUrl = null,
                isValid = false,
                detectedPlatformId = null,
                detectedPlatformName = null,
                host = null,
                errorKey = UrlValidationError.UNSUPPORTED_SCHEME,
                errorMessage = "Only http:// and https:// URLs are supported."
            )
        }

        val host = parsed.host?.lowercase(Locale.ROOT)?.removePrefix("www.")
        if (host.isNullOrBlank() || !host.contains('.')) {
            return UrlDetectionOutcome(
                normalizedUrl = null,
                isValid = false,
                detectedPlatformId = null,
                detectedPlatformName = null,
                host = null,
                errorKey = UrlValidationError.INVALID_FORMAT,
                errorMessage = "Enter a complete URL including domain name (e.g. https://example.com/video.mp4)."
            )
        }

        val matched = CuyaxCatalog.targetPlatforms.firstOrNull { platform ->
            platform.hostPatterns.any { domain -> host == domain || host.endsWith(".$domain") }
        }

        if (matched != null) {
            return UrlDetectionOutcome(
                normalizedUrl = parsed.toString(),
                isValid = true,
                detectedPlatformId = matched.id,
                detectedPlatformName = matched.name,
                host = host,
                isDirectMedia = false,
                scraperImplemented = false,
                plannedPhase = matched.plannedPhase
            )
        }

        return UrlDetectionOutcome(
            normalizedUrl = parsed.toString(),
            isValid = true,
            detectedPlatformId = "direct",
            detectedPlatformName = "Direct HTTP/HTTPS URL",
            host = host,
            isDirectMedia = true,
            scraperImplemented = false,
            plannedPhase = "Phase 2"
        )
    }
}

class ScraperRegistry(
    private val scrapers: List<PlatformScraper> = emptyList()
) {
    fun registeredScrapers(): List<PlatformScraper> = scrapers

    suspend fun dispatch(url: String): ExtractionResult {
        val detection = UrlDetector.inspect(url)
        if (!detection.isValid || detection.normalizedUrl == null) {
            return ExtractionResult.Failure(ExtractionError.InvalidUrl(url))
        }

        val scraper = scrapers.firstOrNull { it.canHandle(detection.normalizedUrl) }
            ?: return ExtractionResult.Failure(
                ExtractionError.NotYetImplemented(
                    platformId = detection.detectedPlatformId ?: "unknown",
                    plannedPhase = detection.plannedPhase ?: if (detection.isDirectMedia) "Phase 2" else "Phase 4"
                )
            )

        return scraper.extract(detection.normalizedUrl)
    }
}
