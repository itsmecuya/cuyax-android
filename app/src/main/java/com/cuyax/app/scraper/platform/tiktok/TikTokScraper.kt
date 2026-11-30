package com.cuyax.app.scraper.platform.tiktok

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperDescriptor
import com.cuyax.app.scraper.contract.ScraperHealth
import com.cuyax.app.scraper.contract.ScraperHealthStatus
import com.cuyax.app.scraper.http.ScraperHeaderProfile
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.http.ScraperHttpResult
import com.cuyax.app.scraper.platform.PlatformExtractionAdapter
import java.net.URLEncoder

/**
 * Modular TikTok public extractor adapter.
 * Marked EXPERIMENTAL until verified live against external TikTok servers on a device;
 * all unit/integration tests in CI run deterministically against local HTTP fixtures.
 */
class TikTokScraper(
    private val httpClient: ScraperHttpClient = ScraperHttpClient(),
    private val redirectResolver: TikTokRedirectResolver = TikTokRedirectResolver(),
    private val oEmbedEndpointUrl: String = DEFAULT_OEMBED_ENDPOINT
) : PlatformExtractionAdapter {
    override val platformId: String = "tiktok"
    override val displayName: String = "TikTok"
    override val isImplemented: Boolean = true
    override val supportedDomains: List<String> = listOf(
        "tiktok.com",
        "m.tiktok.com",
        "vt.tiktok.com",
        "vm.tiktok.com"
    )
    override val status: PlatformStatus = PlatformStatus.EXPERIMENTAL
    override val plannedPhase: String = "Phase 4"
    override val capabilities: ScraperCapabilities = ScraperCapabilities(
        supportsVideo = true,
        supportsAudio = true,
        supportsImage = true,
        supportsCollection = true,
        supportsQualitySelection = true,
        publicAccessOnly = true,
        drmProtectedNeverBypassed = true
    )
    override val notesEn: String =
        "Public HTML/oEmbed & safe shortlink parser active (Experimental); awaiting live external TikTok device validation. Never bypasses private accounts or challenges."
    override val notesId: String =
        "Parser HTML/oEmbed & shortlink aman TikTok aktif (Eksperimental); menunggu verifikasi langsung ke server TikTok di perangkat. Tidak melewati akun privat/CAPTCHA."

    override val headerProfile: ScraperHeaderProfile = ScraperHeaderProfile(
        userAgent = PUBLIC_BROWSER_UA,
        acceptLanguage = "en-US,en;q=0.9,id;q=0.8",
        acceptHeader = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        extraHeaders = mapOf("Referer" to "https://www.tiktok.com/")
    )

    override fun descriptor(): ScraperDescriptor = ScraperDescriptor(
        platformId = platformId,
        platformName = displayName,
        supportedDomains = supportedDomains,
        status = status,
        plannedPhase = plannedPhase,
        capabilities = capabilities,
        notesEn = notesEn,
        notesId = notesId
    )

    override fun canHandle(url: String): Boolean {
        return TikTokUrlParser.inspect(url).isValid
    }

    override suspend fun extract(url: String): ExtractionResult {
        val initialParse = TikTokUrlParser.inspect(url)
        val initialNormalized = initialParse.normalizedUrl
        if (!initialParse.isValid || initialNormalized == null) {
            return ExtractionResult.Failure(
                ExtractionError.InvalidUrl(initialParse.rejectionReason ?: url)
            )
        }

        val targetUrl = if (initialParse.kind == TikTokUrlKind.SHORTLINK) {
            when (val resolved = redirectResolver.resolve(initialNormalized)) {
                is TikTokRedirectOutcome.Resolved -> {
                    val reparsed = TikTokUrlParser.inspect(resolved.targetUrl)
                    val cleanTarget = reparsed.normalizedUrl
                    if (!reparsed.isValid || cleanTarget == null || reparsed.kind == TikTokUrlKind.SHORTLINK) {
                        return ExtractionResult.Failure(
                            ExtractionError.UnsupportedPlatform(
                                reparsed.host ?: "shortlink-target"
                            )
                        )
                    }
                    cleanTarget
                }
                is TikTokRedirectOutcome.Failed -> {
                    return ExtractionResult.Failure(resolved.error)
                }
            }
        } else {
            initialNormalized
        }

        val pageResult = httpClient.getText(targetUrl, headerProfile)
        return when (pageResult) {
            is ScraperHttpResult.Success -> {
                val initialParsedResult = TikTokMetadataParser.parseHtml(
                    html = pageResult.response.body,
                    sourceUrl = pageResult.response.finalUrl
                )
                if (initialParsedResult is ExtractionResult.Success) {
                    initialParsedResult
                } else {
                    // Try official public oEmbed API to supplement accurate title/creator/thumbnail info if HTML lacked stream details.
                    val oEmbedInfo = fetchPublicOEmbed(targetUrl)
                    if (oEmbedInfo != null) {
                        TikTokMetadataParser.parseHtml(
                            html = pageResult.response.body,
                            sourceUrl = pageResult.response.finalUrl,
                            oEmbedSupplement = oEmbedInfo
                        )
                    } else {
                        initialParsedResult
                    }
                }
            }

            is ScraperHttpResult.Failure -> {
                if (pageResult.error is ExtractionError.RestrictedContent) {
                    val oEmbedInfo = fetchPublicOEmbed(targetUrl)
                    if (oEmbedInfo != null) {
                        return ExtractionResult.Failure(
                            ExtractionError.RestrictedContent(
                                "Public page restricted (${pageResult.error.reason}), though oEmbed resolved \"${oEmbedInfo.title ?: "post"}\" by ${oEmbedInfo.authorName ?: "creator"}."
                            )
                        )
                    }
                }
                ExtractionResult.Failure(pageResult.error)
            }
        }
    }

    private suspend fun fetchPublicOEmbed(canonicalUrl: String): TikTokOEmbedInfo? {
        val encoded = runCatching { URLEncoder.encode(canonicalUrl, "UTF-8") }.getOrNull() ?: return null
        val oEmbedUrl = "$oEmbedEndpointUrl?url=$encoded"
        val res = httpClient.getText(oEmbedUrl, ScraperHeaderProfile.JsonApiClient)
        return if (res is ScraperHttpResult.Success) {
            TikTokMetadataParser.parseOEmbedJson(res.response.body)
        } else {
            null
        }
    }

    override fun health(): ScraperHealth {
        return ScraperHealth(
            platformId = platformId,
            status = ScraperHealthStatus.EXPERIMENTAL,
            platformStatus = status,
            note = "TikTok public HTML/oEmbed & safe shortlink resolver registered; live external verification pending."
        )
    }

    companion object {
        private const val DEFAULT_OEMBED_ENDPOINT = "https://www.tiktok.com/oembed"
        private const val PUBLIC_BROWSER_UA =
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36"

        fun cdnRequestHeadersForUrl(url: String): Map<String, String> {
            val host = runCatching { java.net.URI(url).host?.lowercase() }.getOrNull()
            return if (TikTokUrlParser.isTrustedTikTokMediaHost(host)) {
                mapOf(
                    "Referer" to "https://www.tiktok.com/",
                    "User-Agent" to PUBLIC_BROWSER_UA
                )
            } else {
                emptyMap()
            }
        }
    }
}
