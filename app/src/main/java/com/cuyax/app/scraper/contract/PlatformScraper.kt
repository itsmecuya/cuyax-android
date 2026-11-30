package com.cuyax.app.scraper.contract

import com.cuyax.app.core.model.CuyaxCatalog
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import java.net.URI
import java.util.Locale
import java.util.concurrent.CopyOnWriteArrayList

enum class MediaKind {
    VIDEO,
    IMAGE,
    AUDIO,
    DOCUMENT
}

enum class PlatformStatus {
    AVAILABLE,
    PARTIAL,
    UNAVAILABLE,
    EXPERIMENTAL,
    NOT_IMPLEMENTED
}

enum class ExtractionProcessStatus {
    IDLE,
    VALIDATING_URL,
    SELECTING_SCRAPER,
    EXTRACTING,
    MEDIA_READY,
    DIRECT_URL_READY,
    EMPTY_RESULT,
    NOT_IMPLEMENTED,
    FAILED
}

data class ScraperCapabilities(
    val supportsVideo: Boolean = true,
    val supportsAudio: Boolean = false,
    val supportsImage: Boolean = false,
    val supportsCollection: Boolean = false,
    val supportsQualitySelection: Boolean = false,
    val publicAccessOnly: Boolean = true,
    val drmProtectedNeverBypassed: Boolean = true
)

data class ScraperDescriptor(
    val platformId: String,
    val platformName: String,
    val supportedDomains: List<String>,
    val status: PlatformStatus,
    val plannedPhase: String,
    val capabilities: ScraperCapabilities = ScraperCapabilities(),
    val notesEn: String,
    val notesId: String
)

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
    data class InvalidUrl(
        val rawUrl: String,
        val errorKey: UrlValidationError? = null
    ) : ExtractionError

    data class UnsupportedPlatform(val host: String) : ExtractionError

    data class NoMatchingScraper(
        val host: String,
        val detectedPlatformId: String? = null,
        val plannedPhase: String? = null
    ) : ExtractionError

    data class NotYetImplemented(val platformId: String, val plannedPhase: String) : ExtractionError

    data class NetworkFailure(val message: String, val statusCode: Int? = null) : ExtractionError

    data class Timeout(val message: String) : ExtractionError

    data class EmptyResult(val platformId: String, val reason: String) : ExtractionError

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
    EXPERIMENTAL,
    UNAVAILABLE
}

data class ScraperHealth(
    val platformId: String,
    val status: ScraperHealthStatus,
    val platformStatus: PlatformStatus = when (status) {
        ScraperHealthStatus.HEALTHY -> PlatformStatus.AVAILABLE
        ScraperHealthStatus.DEGRADED -> PlatformStatus.PARTIAL
        ScraperHealthStatus.EXPERIMENTAL -> PlatformStatus.EXPERIMENTAL
        ScraperHealthStatus.UNAVAILABLE -> PlatformStatus.UNAVAILABLE
        ScraperHealthStatus.NOT_IMPLEMENTED -> PlatformStatus.NOT_IMPLEMENTED
    },
    val note: String
)

interface PlatformScraper {
    val platformId: String
    val displayName: String
    val isImplemented: Boolean
    val supportedDomains: List<String> get() = emptyList()
    val status: PlatformStatus
        get() = if (isImplemented) PlatformStatus.AVAILABLE else PlatformStatus.NOT_IMPLEMENTED
    val plannedPhase: String get() = "Phase 4"
    val capabilities: ScraperCapabilities get() = ScraperCapabilities()
    val notesEn: String get() = ""
    val notesId: String get() = ""

    fun descriptor(): ScraperDescriptor = ScraperDescriptor(
        platformId = platformId,
        platformName = displayName,
        supportedDomains = supportedDomains,
        status = status,
        plannedPhase = plannedPhase,
        capabilities = capabilities,
        notesEn = notesEn,
        notesId = notesId
    )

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
    val platformStatus: PlatformStatus = PlatformStatus.NOT_IMPLEMENTED,
    val plannedPhase: String? = null,
    val errorKey: UrlValidationError? = null,
    val errorMessage: String? = null
)

object UrlDetector {
    fun extractNormalizedHost(rawUrl: String): String? {
        val trimmed = rawUrl.trim()
        val parsed = runCatching { URI(trimmed) }.getOrNull()
        val host = parsed?.host ?: trimmed.toHttpUrlOrNull()?.host
        return host?.lowercase(Locale.ROOT)?.removePrefix("www.")?.takeIf { it.isNotBlank() }
    }

    fun matchesAnyDomain(url: String, domains: List<String>): Boolean {
        val host = extractNormalizedHost(url) ?: return false
        return domains.any { rawDomain ->
            val domain = rawDomain.lowercase(Locale.ROOT).removePrefix("www.")
            host == domain || host.endsWith(".$domain")
        }
    }

    fun inspect(
        rawInput: String,
        descriptors: List<ScraperDescriptor> = emptyList()
    ): UrlDetectionOutcome {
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

        val httpUrlFallback = trimmed.toHttpUrlOrNull()
        val parsedUri = runCatching { URI(trimmed) }.getOrNull()
        val rawScheme = (parsedUri?.scheme ?: httpUrlFallback?.scheme)?.lowercase(Locale.ROOT)
        if (rawScheme.isNullOrBlank() || (parsedUri == null && httpUrlFallback == null)) {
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

        val host = (parsedUri?.host ?: httpUrlFallback?.host)?.lowercase(Locale.ROOT)?.removePrefix("www.")
        val normalizedString = httpUrlFallback?.toString() ?: parsedUri?.toString()
        if (host.isNullOrBlank() || !host.contains('.') || normalizedString.isNullOrBlank()) {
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

        val matchedDescriptor = descriptors.firstOrNull { descriptor ->
            descriptor.supportedDomains.any { rawDomain ->
                val domain = rawDomain.lowercase(Locale.ROOT).removePrefix("www.")
                host == domain || host.endsWith(".$domain")
            }
        }
        if (matchedDescriptor != null) {
            val implemented = matchedDescriptor.status == PlatformStatus.AVAILABLE ||
                matchedDescriptor.status == PlatformStatus.PARTIAL ||
                matchedDescriptor.status == PlatformStatus.EXPERIMENTAL
            return UrlDetectionOutcome(
                normalizedUrl = parsed.toString(),
                isValid = true,
                detectedPlatformId = matchedDescriptor.platformId,
                detectedPlatformName = matchedDescriptor.platformName,
                host = host,
                isDirectMedia = false,
                scraperImplemented = implemented,
                platformStatus = matchedDescriptor.status,
                plannedPhase = matchedDescriptor.plannedPhase
            )
        }

        val matchedRoadmap = CuyaxCatalog.targetPlatforms.firstOrNull { platform ->
            platform.hostPatterns.any { domain -> host == domain || host.endsWith(".$domain") }
        }
        if (matchedRoadmap != null) {
            return UrlDetectionOutcome(
                normalizedUrl = parsed.toString(),
                isValid = true,
                detectedPlatformId = matchedRoadmap.id,
                detectedPlatformName = matchedRoadmap.name,
                host = host,
                isDirectMedia = false,
                scraperImplemented = false,
                platformStatus = PlatformStatus.NOT_IMPLEMENTED,
                plannedPhase = matchedRoadmap.plannedPhase
            )
        }

        return UrlDetectionOutcome(
            normalizedUrl = parsed.toString(),
            isValid = true,
            detectedPlatformId = "direct",
            detectedPlatformName = "Direct HTTP/HTTPS URL",
            host = host,
            isDirectMedia = true,
            scraperImplemented = true,
            platformStatus = PlatformStatus.AVAILABLE,
            plannedPhase = "Phase 2"
        )
    }
}

class ScraperRegistry(
    initialScrapers: List<PlatformScraper> = emptyList()
) {
    private val registered = CopyOnWriteArrayList<PlatformScraper>().apply {
        addAll(initialScrapers)
    }

    fun register(scraper: PlatformScraper) {
        registered.removeAll { it.platformId == scraper.platformId }
        registered.add(scraper)
    }

    fun registerAll(scrapers: Iterable<PlatformScraper>) {
        scrapers.forEach { register(it) }
    }

    fun unregister(platformId: String): Boolean {
        return registered.removeAll { it.platformId == platformId }
    }

    fun registeredScrapers(): List<PlatformScraper> = registered.toList()

    fun descriptors(): List<ScraperDescriptor> = registered.map { it.descriptor() }

    fun healthReport(): List<ScraperHealth> = registered.map { it.health() }

    fun findScraper(url: String): PlatformScraper? {
        val detection = UrlDetector.inspect(url, descriptors())
        val normalizedUrl = detection.normalizedUrl ?: return null
        return registered.firstOrNull { it.canHandle(normalizedUrl) }
    }

    fun findDescriptor(platformId: String): ScraperDescriptor? {
        return registered.firstOrNull { it.platformId == platformId }?.descriptor()
    }

    fun inspectUrl(url: String): UrlDetectionOutcome {
        return UrlDetector.inspect(url, descriptors())
    }

    suspend fun dispatch(url: String): ExtractionResult {
        val detection = inspectUrl(url)
        val normalizedUrl = detection.normalizedUrl
        if (!detection.isValid || normalizedUrl == null) {
            return ExtractionResult.Failure(
                ExtractionError.InvalidUrl(url, detection.errorKey)
            )
        }

        val scraper = registered.firstOrNull { it.canHandle(normalizedUrl) }
            ?: return ExtractionResult.Failure(
                ExtractionError.NotYetImplemented(
                    platformId = detection.detectedPlatformId ?: "unknown",
                    plannedPhase = detection.plannedPhase ?: if (detection.isDirectMedia) "Phase 2" else "Phase 4"
                )
            )

        if (!scraper.isImplemented || scraper.status == PlatformStatus.NOT_IMPLEMENTED) {
            return ExtractionResult.Failure(
                ExtractionError.NotYetImplemented(
                    platformId = scraper.platformId,
                    plannedPhase = scraper.plannedPhase
                )
            )
        }

        return scraper.extract(normalizedUrl)
    }
}
