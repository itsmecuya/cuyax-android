package com.cuyax.app.scraper.platform.opengraph

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperDescriptor
import com.cuyax.app.scraper.contract.ScraperHealth
import com.cuyax.app.scraper.contract.ScraperHealthStatus
import com.cuyax.app.scraper.contract.UrlDetector
import com.cuyax.app.scraper.http.ScraperHeaderProfile
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.http.ScraperHttpResult
import com.cuyax.app.scraper.platform.PlatformExtractionAdapter
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import org.jsoup.Jsoup

/**
 * Conservative public-page metadata adapter. It only accepts explicit media URLs
 * exposed in public Open Graph/Twitter metadata; thumbnails are never treated as
 * downloadable media unless the page identifies an image post.
 */
class PublicOpenGraphScraper(
    private val spec: ScraperDescriptor,
    private val httpClient: ScraperHttpClient = ScraperHttpClient()
) : PlatformExtractionAdapter {
    override val platformId get() = spec.platformId
    override val displayName get() = spec.platformName
    override val isImplemented = true
    override val supportedDomains get() = spec.supportedDomains
    override val status = PlatformStatus.EXPERIMENTAL
    override val plannedPhase get() = spec.plannedPhase
    override val capabilities get() = spec.capabilities
    override val notesEn get() = spec.notesEn
    override val notesId get() = spec.notesId
    override val headerProfile = ScraperHeaderProfile(
        userAgent = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
        acceptHeader = "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        acceptLanguage = "en-US,en;q=0.9,id;q=0.8",
        extraHeaders = if (platformId == "pixiv") mapOf("Referer" to "https://www.pixiv.net/") else emptyMap()
    )

    override fun descriptor() = spec.copy(status = status)
    override fun canHandle(url: String) = UrlDetector.matchesAnyDomain(url, supportedDomains)

    override suspend fun extract(url: String): ExtractionResult {
        if (!canHandle(url)) return ExtractionResult.Failure(
            ExtractionError.UnsupportedPlatform(UrlDetector.extractNormalizedHost(url) ?: "unknown")
        )
        return when (val fetched = httpClient.getText(url, headerProfile)) {
            is ScraperHttpResult.Failure -> ExtractionResult.Failure(fetched.error)
            is ScraperHttpResult.Success -> parsePublicPage(fetched.response.body, fetched.response.finalUrl)
        }
    }

    internal fun parsePublicPage(html: String, sourceUrl: String): ExtractionResult {
        if (html.isBlank()) return ExtractionResult.Failure(
            ExtractionError.EmptyResult(platformId, "The public page returned an empty response.")
        )
        val challengeMarkers = listOf("captcha-verify", "verify you are human", "challenge-platform", "cf-chl-")
        val marker = challengeMarkers.firstOrNull { html.contains(it, ignoreCase = true) }
        if (marker != null) return ExtractionResult.Failure(
            ExtractionError.RestrictedContent("The platform returned an anti-bot or verification challenge ($marker); CUYAX does not bypass it.")
        )
        val doc = Jsoup.parse(html, sourceUrl)
        val title = doc.selectFirst("meta[property=og:title]")?.attr("content")?.trim()
            ?.takeIf { it.isNotBlank() }
            ?: doc.title().trim().takeIf { it.isNotBlank() }
            ?: displayName
        val author = doc.selectFirst("meta[property=og:site_name]")?.attr("content")
        val ogType = doc.selectFirst("meta[property=og:type]")?.attr("content").orEmpty().lowercase()
        val variants = linkedMapOf<String, MediaVariant>()

        fun add(raw: String?, kind: MediaKind, mime: String, id: String) {
            if (raw.isNullOrBlank()) return
            val parsed = raw.trim().toHttpUrlOrNull() ?: return
            if (parsed.scheme != "https") return
            val path = parsed.encodedPath.lowercase()
            val directFile = when (kind) {
                MediaKind.VIDEO -> path.endsWith(".mp4") || path.endsWith(".mov") || path.endsWith(".webm")
                MediaKind.IMAGE -> path.endsWith(".jpg") || path.endsWith(".jpeg") ||
                    path.endsWith(".png") || path.endsWith(".webp") || path.endsWith(".gif")
                else -> false
            }
            // Do not mistake an embedded player page or HLS manifest for a media file.
            if (!directFile) return
            val value = parsed.toString()
            variants.putIfAbsent(value, MediaVariant(id, kind, value, mime, qualityLabel = if (platformId == "pixiv" && kind == MediaKind.IMAGE) "Public preview" else null))
        }

        val videoUrl = sequenceOf(
            "meta[property=og:video:secure_url]",
            "meta[property=og:video]",
            "meta[property=og:video:url]",
            "meta[name=twitter:player:stream]"
        ).mapNotNull { selector -> doc.selectFirst(selector)?.attr("content")?.takeIf { it.isNotBlank() } }
            .firstOrNull()
        val videoMime = doc.selectFirst("meta[property=og:video:type]")?.attr("content")
            ?.takeIf { it.contains("video", true) } ?: "video/mp4"
        add(videoUrl, MediaKind.VIDEO, videoMime, "$platformId-public-video")

        val imageUrl = doc.selectFirst("meta[property=og:image:secure_url]")?.attr("content")
            ?.takeIf { it.isNotBlank() }
            ?: doc.selectFirst("meta[property=og:image]")?.attr("content")?.takeIf { it.isNotBlank() }
        val isExplicitImage = ogType == "photo" || ogType == "image" ||
            (videoUrl.isNullOrBlank() && imageUrl.orEmpty().substringBefore('?')
                .matches(Regex("(?i).+\\.(jpg|jpeg|png|webp|gif)$")))
        if (variants.isEmpty() && isExplicitImage) {
            add(imageUrl, MediaKind.IMAGE, "image/*", "$platformId-public-image")
        }

        if (variants.isEmpty()) return ExtractionResult.Failure(
            ExtractionError.EmptyResult(
                platformId,
                "Public page metadata was found, but it did not expose a direct downloadable media URL. Login-gated or protected media is not bypassed."
            )
        )
        return ExtractionResult.Success(
            platformId = platformId,
            sourceUrl = sourceUrl,
            title = title,
            authorName = author,
            thumbnailUrl = imageUrl?.takeIf { it.toHttpUrlOrNull()?.scheme == "https" },
            variants = variants.values.toList(),
            limitations = listOf("Experimental public metadata extraction; results depend on media URLs exposed by the platform page.", "Pixiv results are public preview images only, not original-resolution artwork.")
        )
    }

    override fun health() = ScraperHealth(
        platformId = platformId,
        status = ScraperHealthStatus.EXPERIMENTAL,
        platformStatus = PlatformStatus.EXPERIMENTAL,
        note = "Public Open Graph media extraction implemented; live endpoint/device verification pending."
    )
}
