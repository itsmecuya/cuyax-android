package com.cuyax.app.scraper.platform.bandcamp

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperHealth
import com.cuyax.app.scraper.contract.ScraperHealthStatus
import com.cuyax.app.scraper.http.ScraperHeaderProfile
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.http.ScraperHttpResult
import com.cuyax.app.scraper.platform.PlatformExtractionAdapter
import com.cuyax.app.scraper.platform.tiktok.TikTokJsonReader
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import org.jsoup.Jsoup

/** Public Bandcamp stream extractor; paid/private tracks are never unlocked. */
class BandcampScraper(
    private val httpClient: ScraperHttpClient = ScraperHttpClient()
) : PlatformExtractionAdapter {
    override val platformId = "bandcamp"
    override val displayName = "Bandcamp"
    override val isImplemented = true
    override val supportedDomains = listOf("bandcamp.com")
    override val status = PlatformStatus.EXPERIMENTAL
    override val plannedPhase = "Phase 7"
    override val capabilities = ScraperCapabilities(supportsVideo = false, supportsAudio = true, supportsCollection = true)
    override val notesEn = "Experimental public MP3 stream extraction only; purchase-gated or private tracks are never unlocked."
    override val notesId = "Ekstraksi stream MP3 publik eksperimental; trek berbayar atau privat tidak dibuka."
    override val headerProfile = ScraperHeaderProfile(
        userAgent = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
        acceptHeader = "text/html,application/xhtml+xml,*/*;q=0.8"
    )

    override fun canHandle(url: String) =
        com.cuyax.app.scraper.contract.UrlDetector.matchesAnyDomain(url, supportedDomains)

    override suspend fun extract(url: String): ExtractionResult {
        if (!canHandle(url)) return ExtractionResult.Failure(
            ExtractionError.UnsupportedPlatform(
                com.cuyax.app.scraper.contract.UrlDetector.extractNormalizedHost(url) ?: "unknown"
            )
        )
        return when (val response = httpClient.getText(url, headerProfile)) {
            is ScraperHttpResult.Failure -> ExtractionResult.Failure(response.error)
            is ScraperHttpResult.Success -> parsePublicPage(response.response.body, response.response.finalUrl)
        }
    }

    internal fun parsePublicPage(html: String, sourceUrl: String): ExtractionResult {
        if (html.isBlank()) return ExtractionResult.Failure(
            ExtractionError.EmptyResult(platformId, "Bandcamp returned an empty public page.")
        )
        val doc = Jsoup.parse(html, sourceUrl)
        val raw = doc.selectFirst("[data-tralbum]")?.attr("data-tralbum")
            ?: return ExtractionResult.Failure(
                ExtractionError.EmptyResult(platformId, "No public Bandcamp track metadata was exposed on this page.")
            )
        val root = TikTokJsonReader.parse(raw)
        val tracks = TikTokJsonReader.arr(root, "trackinfo").orEmpty()
        val album = TikTokJsonReader.str(root, "album_title")
        val artist = TikTokJsonReader.str(root, "artist")
        val variants = linkedMapOf<String, MediaVariant>()
        var firstTrackTitle: String? = null
        tracks.forEachIndexed { index, track ->
            val title = TikTokJsonReader.str(track, "title")?.takeIf { it.isNotBlank() }
            if (firstTrackTitle == null) firstTrackTitle = title
            val stream = TikTokJsonReader.str(TikTokJsonReader.obj(track, "file"), "mp3-128")
                ?: return@forEachIndexed
            val parsed = stream.toHttpUrlOrNull() ?: return@forEachIndexed
            val trustedHost = parsed.host == "bandcamp.com" || parsed.host.endsWith(".bandcamp.com") ||
                parsed.host == "bcbits.com" || parsed.host.endsWith(".bcbits.com")
            if (parsed.scheme != "https" || !trustedHost) return@forEachIndexed
            val value = parsed.toString()
            variants.putIfAbsent(
                value,
                MediaVariant(
                    id = "bandcamp-track-$index",
                    kind = MediaKind.AUDIO,
                    url = value,
                    mimeType = "audio/mpeg",
                    qualityLabel = title ?: "MP3 128 kbps"
                )
            )
        }
        if (variants.isEmpty()) return ExtractionResult.Failure(
            ExtractionError.EmptyResult(
                platformId,
                "No publicly streamable MP3 URL was exposed. Purchase-gated, private, or unavailable tracks are not unlocked."
            )
        )
        return ExtractionResult.Success(
            platformId = platformId,
            sourceUrl = sourceUrl,
            title = album?.takeIf { it.isNotBlank() } ?: firstTrackTitle ?: doc.title().ifBlank { "Bandcamp audio" },
            authorName = artist,
            thumbnailUrl = doc.selectFirst("meta[property=og:image]")?.attr("content")
                ?.takeIf { it.startsWith("https://") },
            variants = variants.values.toList(),
            isCollection = variants.size > 1,
            limitations = listOf("Only publicly exposed Bandcamp MP3 stream URLs are used; no purchase, login, or access control is bypassed.")
        )
    }

    override fun descriptor() = com.cuyax.app.scraper.contract.ScraperDescriptor(
        platformId = platformId,
        platformName = displayName,
        supportedDomains = supportedDomains,
        status = status,
        plannedPhase = plannedPhase,
        capabilities = capabilities,
        notesEn = notesEn,
        notesId = notesId
    )

    override fun health() = ScraperHealth(
        platformId = platformId,
        status = ScraperHealthStatus.EXPERIMENTAL,
        platformStatus = PlatformStatus.EXPERIMENTAL,
        note = "Public Bandcamp MP3 stream extraction implemented; live page/device verification pending."
    )
}
