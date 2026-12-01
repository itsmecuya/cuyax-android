package com.cuyax.app.scraper.platform.bilibili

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
 * Conservative anonymous Bilibili extractor. Uses public metadata and the
 * low-quality public MP4 endpoint only; login-gated qualities and DASH merging
 * are intentionally unsupported.
 */
class BilibiliScraper(
    private val httpClient: ScraperHttpClient = ScraperHttpClient()
) : PlatformExtractionAdapter {
    override val platformId = "bilibili"
    override val displayName = "Bilibili"
    override val isImplemented = true
    override val supportedDomains = listOf("bilibili.com", "b23.tv")
    override val status = PlatformStatus.EXPERIMENTAL
    override val plannedPhase = "Phase 7"
    override val capabilities = ScraperCapabilities(supportsVideo = true)
    override val notesEn = "Experimental public low-resolution MP4 only; login-gated qualities and DASH streams are not accessed."
    override val notesId = "Hanya MP4 publik resolusi rendah eksperimental; kualitas yang perlu login dan stream DASH tidak diakses."
    override val headerProfile = ScraperHeaderProfile(
        userAgent = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36",
        acceptHeader = "application/json,text/plain,*/*;q=0.8",
        extraHeaders = mapOf("Referer" to "https://www.bilibili.com/")
    )

    override fun canHandle(url: String) =
        com.cuyax.app.scraper.contract.UrlDetector.matchesAnyDomain(url, supportedDomains)

    override suspend fun extract(url: String): ExtractionResult {
        if (!canHandle(url)) return ExtractionResult.Failure(
            ExtractionError.UnsupportedPlatform(
                com.cuyax.app.scraper.contract.UrlDetector.extractNormalizedHost(url) ?: "unknown"
            )
        )
        val input = url.toHttpUrlOrNull()
            ?: return ExtractionResult.Failure(ExtractionError.InvalidUrl(url))
        val pageUrl = if (input.host == "b23.tv" || input.host.endsWith(".b23.tv")) {
            when (val redirect = httpClient.getText(url, headerProfile)) {
                is ScraperHttpResult.Failure -> return ExtractionResult.Failure(redirect.error)
                is ScraperHttpResult.Success -> redirect.response.finalUrl
            }
        } else url
        val page = pageUrl.toHttpUrlOrNull()
            ?: return ExtractionResult.Failure(ExtractionError.InvalidUrl(pageUrl))
        if (page.host != "bilibili.com" && !page.host.endsWith(".bilibili.com")) {
            return ExtractionResult.Failure(ExtractionError.RestrictedContent("Bilibili shortlink resolved outside the official public domain."))
        }
        val bvid = BILIBILI_VIDEO.find(page.encodedPath)?.groupValues?.getOrNull(1)
            ?: return ExtractionResult.Failure(ExtractionError.InvalidUrl(url))
        val pageNumber = page.queryParameter("p")?.toIntOrNull()?.coerceAtLeast(1) ?: 1
        val metadataUrl = "https://api.bilibili.com/x/web-interface/view".toHttpUrl().newBuilder()
            .addQueryParameter("bvid", bvid)
            .build()
            .toString()
        val metadata = when (val response = httpClient.getText(metadataUrl, headerProfile)) {
            is ScraperHttpResult.Failure -> return ExtractionResult.Failure(response.error)
            is ScraperHttpResult.Success -> parseVideoMetadata(response.response.body, pageNumber)
                ?: return ExtractionResult.Failure(ExtractionError.EmptyResult(platformId, "Bilibili did not expose public video metadata for this page."))
        }
        val playUrl = "https://api.bilibili.com/x/player/playurl".toHttpUrl().newBuilder()
            .addQueryParameter("bvid", bvid)
            .addQueryParameter("cid", metadata.cid.toString())
            .addQueryParameter("qn", "16")
            .addQueryParameter("fnval", "0")
            .addQueryParameter("fnver", "0")
            .addQueryParameter("fourk", "0")
            .build()
            .toString()
        return when (val response = httpClient.getText(playUrl, headerProfile)) {
            is ScraperHttpResult.Failure -> ExtractionResult.Failure(response.error)
            is ScraperHttpResult.Success -> parsePublicMp4(response.response.body, pageUrl, metadata)
        }
    }

    internal data class VideoMetadata(
        val cid: Long,
        val title: String,
        val author: String?,
        val thumbnail: String?
    )

    internal fun parseVideoMetadata(rawJson: String, pageNumber: Int = 1): VideoMetadata? {
        val root = TikTokJsonReader.parse(rawJson)
        if (TikTokJsonReader.int(root, "code") != 0) return null
        val data = TikTokJsonReader.obj(root, "data") ?: return null
        val pages = TikTokJsonReader.arr(data, "pages").orEmpty()
        val selectedPage = pages.firstOrNull { TikTokJsonReader.int(it, "page") == pageNumber }
        val cid = (if (pages.isEmpty()) TikTokJsonReader.long(data, "cid") else TikTokJsonReader.long(selectedPage, "cid"))
            ?: return null
        val owner = TikTokJsonReader.obj(data, "owner")
        return VideoMetadata(
            cid = cid,
            title = TikTokJsonReader.str(data, "title")?.takeIf { it.isNotBlank() } ?: "Bilibili video",
            author = TikTokJsonReader.str(owner, "name"),
            thumbnail = TikTokJsonReader.str(data, "pic")?.takeIf { it.startsWith("https://") }
        )
    }

    internal fun parsePublicMp4(rawJson: String, sourceUrl: String, metadata: VideoMetadata): ExtractionResult {
        val root = TikTokJsonReader.parse(rawJson)
        if (TikTokJsonReader.int(root, "code") != 0) return ExtractionResult.Failure(
            ExtractionError.RestrictedContent("Bilibili did not provide an anonymous public MP4 stream for this video.")
        )
        val data = TikTokJsonReader.obj(root, "data")
        val durl = TikTokJsonReader.arr(data, "durl").orEmpty()
        if (durl.size != 1) return ExtractionResult.Failure(
            ExtractionError.EmptyResult(platformId, "Only a single direct public MP4 stream is supported; segmented or DASH streams are not merged.")
        )
        val item = durl.first()
        val rawUrl = TikTokJsonReader.str(item, "url") ?: return ExtractionResult.Failure(
            ExtractionError.EmptyResult(platformId, "Bilibili returned no direct MP4 URL.")
        )
        val parsed = rawUrl.toHttpUrlOrNull() ?: return ExtractionResult.Failure(
            ExtractionError.EmptyResult(platformId, "Bilibili returned an invalid media URL.")
        )
        val trustedHost = parsed.host.endsWith(".bilivideo.com") || parsed.host == "bilivideo.com" ||
            parsed.host.endsWith(".biliapi.net") || parsed.host == "biliapi.net"
        if (parsed.scheme != "https" || !trustedHost || !parsed.encodedPath.endsWith(".mp4", true)) {
            return ExtractionResult.Failure(
                ExtractionError.EmptyResult(platformId, "Bilibili did not expose a supported direct HTTPS MP4 file.")
            )
        }
        val size = TikTokJsonReader.long(item, "size")
        return ExtractionResult.Success(
            platformId = platformId,
            sourceUrl = sourceUrl,
            title = metadata.title,
            authorName = metadata.author,
            thumbnailUrl = metadata.thumbnail,
            variants = listOf(
                MediaVariant(
                    id = "bilibili-public-mp4",
                    kind = MediaKind.VIDEO,
                    url = parsed.toString(),
                    mimeType = "video/mp4",
                    qualityLabel = "Public 360p",
                    estimatedSizeBytes = size
                )
            ),
            limitations = listOf("Anonymous public MP4 only. Login-gated qualities, DASH audio/video streams, and protected content are not accessed.")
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
        note = "Anonymous public MP4 endpoint implemented; live endpoint/device verification pending."
    )

    companion object {
        private val BILIBILI_VIDEO = Regex("/video/(BV[0-9A-Za-z]+)", RegexOption.IGNORE_CASE)
    }
}
