package com.cuyax.app.scraper.contract

import java.net.URI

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

data class UrlDetectionOutcome(
    val normalizedUrl: String?,
    val isValid: Boolean,
    val detectedPlatformId: String?,
    val detectedPlatformName: String?,
    val host: String?,
    val errorMessage: String? = null
)

object UrlDetector {
    private val hostMappings: List<Pair<String, List<String>>> = listOf(
        "tiktok" to listOf("tiktok.com", "vt.tiktok.com", "vm.tiktok.com"),
        "instagram" to listOf("instagram.com", "instagr.am"),
        "youtube" to listOf("youtube.com", "youtu.be", "music.youtube.com"),
        "facebook" to listOf("facebook.com", "fb.watch", "m.facebook.com"),
        "x" to listOf("x.com", "twitter.com"),
        "spotify" to listOf("open.spotify.com"),
        "apple_music" to listOf("music.apple.com"),
        "pinterest" to listOf("pinterest.com", "pin.it"),
        "threads" to listOf("threads.net"),
        "reddit" to listOf("reddit.com", "redd.it", "old.reddit.com"),
        "bilibili" to listOf("bilibili.com", "b23.tv"),
        "pixiv" to listOf("pixiv.net"),
        "douyin" to listOf("douyin.com"),
        "rednote" to listOf("xiaohongshu.com", "xhslink.com"),
        "bandcamp" to listOf("bandcamp.com"),
        "terabox" to listOf("terabox.com", "1024terabox.com")
    )

    private val displayNames = mapOf(
        "tiktok" to "TikTok",
        "instagram" to "Instagram",
        "youtube" to "YouTube",
        "facebook" to "Facebook",
        "x" to "X / Twitter",
        "spotify" to "Spotify",
        "apple_music" to "Apple Music",
        "pinterest" to "Pinterest",
        "threads" to "Threads",
        "reddit" to "Reddit",
        "bilibili" to "Bilibili",
        "pixiv" to "Pixiv",
        "douyin" to "Douyin",
        "rednote" to "RedNote / Xiaohongshu",
        "bandcamp" to "Bandcamp",
        "terabox" to "TeraBox",
        "direct" to "Direct HTTP/HTTPS Media"
    )

    fun inspect(rawInput: String): UrlDetectionOutcome {
        val trimmed = rawInput.trim()
        if (trimmed.isEmpty()) {
            return UrlDetectionOutcome(
                normalizedUrl = null,
                isValid = false,
                detectedPlatformId = null,
                detectedPlatformName = null,
                host = null,
                errorMessage = "URL cannot be empty."
            )
        }

        val parsed = runCatching { URI(trimmed) }.getOrNull()
        val scheme = parsed?.scheme?.lowercase()
        val host = parsed?.host?.lowercase()?.removePrefix("www.")

        if (parsed == null || (scheme != "http" && scheme != "https") || host.isNullOrBlank()) {
            return UrlDetectionOutcome(
                normalizedUrl = null,
                isValid = false,
                detectedPlatformId = null,
                detectedPlatformName = null,
                host = null,
                errorMessage = "Enter a valid http:// or https:// URL."
            )
        }

        val matched = hostMappings.firstOrNull { (_, domains) ->
            domains.any { domain -> host == domain || host.endsWith(".$domain") }
        }

        val platformId = matched?.first ?: "direct"
        return UrlDetectionOutcome(
            normalizedUrl = trimmed,
            isValid = true,
            detectedPlatformId = platformId,
            detectedPlatformName = displayNames[platformId] ?: platformId,
            host = host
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
                    plannedPhase = if (detection.detectedPlatformId == "direct") "Phase 2" else "Phase 3/4"
                )
            )

        return scraper.extract(detection.normalizedUrl)
    }
}
