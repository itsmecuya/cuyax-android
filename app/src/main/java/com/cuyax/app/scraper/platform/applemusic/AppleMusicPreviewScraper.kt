package com.cuyax.app.scraper.platform.applemusic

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
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull

/**
 * Uses Apple's public iTunes Lookup API to expose official short audio previews only.
 * It never attempts to retrieve full Apple Music subscription/DRM tracks.
 */
class AppleMusicPreviewScraper(
    private val httpClient: ScraperHttpClient = ScraperHttpClient()
) : PlatformExtractionAdapter {
    override val platformId = "apple_music"
    override val displayName = "Apple Music"
    override val isImplemented = true
    override val supportedDomains = listOf("music.apple.com")
    override val status = PlatformStatus.EXPERIMENTAL
    override val plannedPhase = "Phase 7"
    override val capabilities = ScraperCapabilities(
        supportsVideo = false,
        supportsAudio = true,
        supportsCollection = true,
        publicAccessOnly = true,
        drmProtectedNeverBypassed = true
    )
    override val notesEn = "Official public iTunes preview clips only; full subscription/DRM tracks are never extracted."
    override val notesId = "Hanya klip pratinjau resmi iTunes yang publik; trek penuh berlangganan/DRM tidak diekstrak."
    override val headerProfile = ScraperHeaderProfile.JsonApiClient

    override fun canHandle(url: String) =
        com.cuyax.app.scraper.contract.UrlDetector.matchesAnyDomain(url, supportedDomains)

    override suspend fun extract(url: String): ExtractionResult {
        val page = url.toHttpUrlOrNull()
            ?: return ExtractionResult.Failure(ExtractionError.InvalidUrl(url))
        if (!canHandle(url)) return ExtractionResult.Failure(
            ExtractionError.UnsupportedPlatform(page.host)
        )
        val id = page.queryParameter("i")
            ?: page.encodedPath.substringAfterLast('/').takeIf { it.matches(Regex("\\d{5,}")) }
            ?: return ExtractionResult.Failure(
                ExtractionError.InvalidUrl(url)
            )
        val storefront = page.encodedPath.trim('/').substringBefore('/').takeIf { it.matches(Regex("[a-zA-Z]{2}")) }
        val lookup = "https://itunes.apple.com/lookup".toHttpUrl().newBuilder()
            .addQueryParameter("id", id)
            .addQueryParameter("entity", "song")
            .apply { if (storefront != null) addQueryParameter("country", storefront) }
            .build()
            .toString()
        return when (val response = httpClient.getText(lookup, headerProfile)) {
            is ScraperHttpResult.Failure -> ExtractionResult.Failure(response.error)
            is ScraperHttpResult.Success -> parseLookupJson(response.response.body, url)
        }
    }

    internal fun parseLookupJson(rawJson: String, sourceUrl: String): ExtractionResult {
        val root = TikTokJsonReader.parse(rawJson)
        val results = TikTokJsonReader.arr(root, "results").orEmpty()
        val variants = linkedMapOf<String, MediaVariant>()
        var firstTrack: String? = null
        var firstArtist: String? = null
        var collection: String? = null
        results.forEachIndexed { index, result ->
            val preview = TikTokJsonReader.str(result, "previewUrl") ?: return@forEachIndexed
            val parsed = preview.toHttpUrlOrNull() ?: return@forEachIndexed
            val trustedHost = parsed.host == "itunes.apple.com" || parsed.host.endsWith(".itunes.apple.com")
            val directPreview = parsed.encodedPath.lowercase().let { it.endsWith(".m4a") || it.endsWith(".mp4") }
            if (parsed.scheme != "https" || !trustedHost || !directPreview) return@forEachIndexed
            val track = TikTokJsonReader.str(result, "trackName")
            val artist = TikTokJsonReader.str(result, "artistName")
            val album = TikTokJsonReader.str(result, "collectionName")
            if (firstTrack == null) firstTrack = track
            if (firstArtist == null) firstArtist = artist
            if (collection == null) collection = album
            val value = parsed.toString()
            variants.putIfAbsent(
                value,
                MediaVariant(
                    id = "apple-music-preview-${TikTokJsonReader.str(result, "trackId") ?: index}",
                    kind = MediaKind.AUDIO,
                    url = value,
                    mimeType = if (parsed.encodedPath.endsWith(".m4a", true)) "audio/mp4" else "audio/mp4",
                    qualityLabel = "Official preview"
                )
            )
        }
        if (variants.isEmpty()) return ExtractionResult.Failure(
            ExtractionError.EmptyResult(
                platformId,
                "Apple's public catalog returned no supported preview clip. Full subscription/DRM audio is not available through this extractor."
            )
        )
        return ExtractionResult.Success(
            platformId = platformId,
            sourceUrl = sourceUrl,
            title = collection ?: firstTrack ?: "Apple Music preview",
            authorName = firstArtist,
            variants = variants.values.toList(),
            isCollection = variants.size > 1,
            limitations = listOf("Official preview clips only; these are short samples, not full tracks. Subscription and DRM protections are not bypassed.")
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
        note = "Official Apple preview lookup implemented; live endpoint/device verification pending."
    )
}
