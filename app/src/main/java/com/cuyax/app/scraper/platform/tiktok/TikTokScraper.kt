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
 * Uses public Desktop/Mobile HTML hydration (`__UNIVERSAL_DATA_FOR_REHYDRATION__`,
 * `webapp.reflow.video.detail`, `SIGI_STATE`, OpenGraph), official `oEmbed` supplement,
 * and shared ephemeral in-memory session cookies so signed ByteDance CDN streams transfer
 * cleanly through CUYAX's Direct URL Downloader.
 */
class TikTokScraper(
    private val httpClient: ScraperHttpClient = ScraperHttpClient(),
    private val redirectResolver: TikTokRedirectResolver = TikTokRedirectResolver(),
    private val oEmbedEndpointUrl: String = DEFAULT_OEMBED_ENDPOINT,
    private val diagnosticLogger: (String) -> Unit = TikTokDiagnosticLogger::logInfo
) : PlatformExtractionAdapter {
    override val platformId: String = "tiktok"
    override val displayName: String = "TikTok"
    override val isImplemented: Boolean = true
    override val supportedDomains: List<String> = listOf(
        "tiktok.com",
        "m.tiktok.com",
        "vt.tiktok.com",
        "vm.tiktok.com",
        "t.tiktok.com"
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
        "Public HTML/oEmbed, ephemeral session cookie continuity & safe shortlink parser active (Experimental); awaiting physical release-build device verification."
    override val notesId: String =
        "Parser HTML/oEmbed, kontinuitas sesi publik sementara & shortlink aman TikTok aktif (Eksperimental); menunggu verifikasi build rilis di perangkat fisik."

    override val headerProfile: ScraperHeaderProfile = ScraperHeaderProfile(
        userAgent = DESKTOP_BROWSER_UA,
        acceptLanguage = "en-US,en;q=0.9,id;q=0.8",
        acceptHeader = "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        extraHeaders = mapOf(
            "Referer" to "https://www.tiktok.com/",
            "Upgrade-Insecure-Requests" to "1"
        )
    )

    private val mobileFallbackHeaderProfile = ScraperHeaderProfile(
        userAgent = MOBILE_BROWSER_UA,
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
        val trace = TikTokDiagnosticTrace()
        val initialParse = TikTokUrlParser.inspect(url)
        val initialNormalized = initialParse.normalizedUrl
        if (!initialParse.isValid || initialNormalized == null) {
            trace.record(
                stage = TikTokParseStage.URL_PARSE,
                urlOrHost = url,
                outcome = "invalid_url",
                errorCategory = "InvalidUrl",
                detail = initialParse.rejectionReason
            )
            trace.emitToLog(diagnosticLogger)
            return ExtractionResult.Failure(
                ExtractionError.InvalidUrl(initialParse.rejectionReason ?: url)
            )
        }

        trace.record(
            stage = TikTokParseStage.URL_PARSE,
            urlOrHost = initialNormalized,
            outcome = "kind=${initialParse.kind?.name}"
        )

        var targetVideoId = initialParse.videoId
        val targetUrl = if (initialParse.kind == TikTokUrlKind.SHORTLINK) {
            when (val resolved = redirectResolver.resolve(initialNormalized, trace)) {
                is TikTokRedirectOutcome.Resolved -> {
                    val reparsed = TikTokUrlParser.inspect(resolved.targetUrl)
                    val cleanTarget = reparsed.normalizedUrl
                    if (!reparsed.isValid || cleanTarget == null || reparsed.kind == TikTokUrlKind.SHORTLINK) {
                        val targetPathHost = TikTokDiagnosticTrace.sanitizeHost(resolved.targetUrl) ?: "tiktok.com"
                        val err = if (resolved.targetUrl.contains("/login", ignoreCase = true)) {
                            ExtractionError.RestrictedContent(
                                "TikTok shortlink redirected to a login wall on $targetPathHost (private/restricted content is never bypassed)."
                            )
                        } else {
                            ExtractionError.EmptyResult(
                                platformId = platformId,
                                reason = "TikTok shortlink resolved to a non-video page on $targetPathHost (${reparsed.rejectionReason ?: "unsupported path"})."
                            )
                        }
                        trace.record(
                            stage = TikTokParseStage.SHORTLINK_RESOLVE,
                            urlOrHost = resolved.targetUrl,
                            outcome = "non_media_target",
                            errorCategory = err::class.simpleName
                        )
                        trace.emitToLog(diagnosticLogger)
                        return ExtractionResult.Failure(err)
                    }
                    targetVideoId = reparsed.videoId
                    cleanTarget
                }
                is TikTokRedirectOutcome.Failed -> {
                    trace.emitToLog(diagnosticLogger)
                    return ExtractionResult.Failure(resolved.error)
                }
            }
        } else {
            initialNormalized
        }

        val pageResult = httpClient.getText(targetUrl, headerProfile)
        val finalResult = when (pageResult) {
            is ScraperHttpResult.Success -> {
                val resp = pageResult.response
                trace.record(
                    stage = TikTokParseStage.PAGE_FETCH,
                    urlOrHost = resp.finalUrl,
                    httpStatus = resp.statusCode,
                    contentType = resp.contentType,
                    outcome = "html_bytes=${resp.body.length}"
                )

                val initialParsed = TikTokMetadataParser.parseHtml(
                    html = resp.body,
                    sourceUrl = resp.finalUrl,
                    trace = trace,
                    expectedVideoId = targetVideoId
                )

                if (initialParsed is ExtractionResult.Success) {
                    initialParsed
                } else {
                    val isRestricted = (initialParsed as? ExtractionResult.Failure)?.error is ExtractionError.RestrictedContent
                    val oEmbedInfo = fetchPublicOEmbed(targetUrl, trace)

                    // Retry once with Mobile browser profile only when desktop returned a shell without streams and not restricted/CAPTCHA.
                    val mobileRetryResult = if (!isRestricted) {
                        val mobilePage = httpClient.getText(targetUrl, mobileFallbackHeaderProfile)
                        if (mobilePage is ScraperHttpResult.Success) {
                            trace.record(
                                stage = TikTokParseStage.MOBILE_FALLBACK_FETCH,
                                urlOrHost = mobilePage.response.finalUrl,
                                httpStatus = mobilePage.response.statusCode,
                                contentType = mobilePage.response.contentType,
                                outcome = "html_bytes=${mobilePage.response.body.length}"
                            )
                            TikTokMetadataParser.parseHtml(
                                html = mobilePage.response.body,
                                sourceUrl = mobilePage.response.finalUrl,
                                oEmbedSupplement = oEmbedInfo,
                                trace = trace,
                                expectedVideoId = targetVideoId
                            )
                        } else {
                            null
                        }
                    } else {
                        null
                    }

                    when {
                        mobileRetryResult is ExtractionResult.Success -> mobileRetryResult
                        oEmbedInfo != null -> TikTokMetadataParser.parseHtml(
                            html = resp.body,
                            sourceUrl = resp.finalUrl,
                            oEmbedSupplement = oEmbedInfo,
                            trace = trace,
                            expectedVideoId = targetVideoId
                        )
                        else -> initialParsed
                    }
                }
            }

            is ScraperHttpResult.Failure -> {
                val failErr = pageResult.error
                val code = (failErr as? ExtractionError.NetworkFailure)?.statusCode
                trace.record(
                    stage = TikTokParseStage.PAGE_FETCH,
                    urlOrHost = targetUrl,
                    httpStatus = code,
                    outcome = "fetch_failed",
                    errorCategory = failErr::class.simpleName,
                    detail = when (failErr) {
                        is ExtractionError.RestrictedContent -> failErr.reason
                        is ExtractionError.NetworkFailure -> failErr.message
                        is ExtractionError.Timeout -> failErr.message
                        else -> null
                    }
                )
                if (failErr is ExtractionError.RestrictedContent) {
                    val oEmbedInfo = fetchPublicOEmbed(targetUrl, trace)
                    if (oEmbedInfo != null) {
                        trace.emitToLog(diagnosticLogger)
                        return ExtractionResult.Failure(
                            ExtractionError.RestrictedContent(
                                "Public page restricted (${failErr.reason}), though oEmbed resolved \"${oEmbedInfo.title ?: "post"}\" by ${oEmbedInfo.authorName ?: "creator"}."
                            )
                        )
                    }
                }
                ExtractionResult.Failure(failErr)
            }
        }

        trace.emitToLog(diagnosticLogger)
        return finalResult
    }

    private suspend fun fetchPublicOEmbed(
        canonicalUrl: String,
        trace: TikTokDiagnosticTrace
    ): TikTokOEmbedInfo? {
        val encoded = runCatching { URLEncoder.encode(canonicalUrl, "UTF-8") }.getOrNull() ?: return null
        val oEmbedUrl = "$oEmbedEndpointUrl?url=$encoded"
        val res = httpClient.getText(oEmbedUrl, ScraperHeaderProfile.JsonApiClient)
        return when (res) {
            is ScraperHttpResult.Success -> {
                val parsed = TikTokMetadataParser.parseOEmbedJson(res.response.body)
                trace.record(
                    stage = TikTokParseStage.OEMBED_FALLBACK,
                    urlOrHost = res.response.finalUrl,
                    httpStatus = res.response.statusCode,
                    contentType = res.response.contentType,
                    outcome = if (parsed != null) "oembed_ok" else "oembed_empty"
                )
                parsed
            }
            is ScraperHttpResult.Failure -> {
                trace.record(
                    stage = TikTokParseStage.OEMBED_FALLBACK,
                    urlOrHost = oEmbedEndpointUrl,
                    httpStatus = (res.error as? ExtractionError.NetworkFailure)?.statusCode,
                    outcome = "oembed_failed",
                    errorCategory = res.error::class.simpleName
                )
                null
            }
        }
    }

    override fun health(): ScraperHealth {
        return ScraperHealth(
            platformId = platformId,
            status = ScraperHealthStatus.EXPERIMENTAL,
            platformStatus = status,
            note = "TikTok public HTML/oEmbed, ephemeral session cookies & safe shortlink resolver active; release device verification pending."
        )
    }

    companion object {
        private const val DEFAULT_OEMBED_ENDPOINT = "https://www.tiktok.com/oembed"
        const val DESKTOP_BROWSER_UA =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        private const val MOBILE_BROWSER_UA =
            "Mozilla/5.0 (Linux; Android 13; Redmi Note 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"

        fun cdnRequestHeadersForUrl(url: String): Map<String, String> {
            val host = runCatching { java.net.URI(url).host?.lowercase() }.getOrNull()
                ?: runCatching { okhttp3.HttpUrl.Companion.run { url } }.let {
                    runCatching { url.substringAfter("://").substringBefore('/').substringBefore(':').lowercase() }.getOrNull()
                }
            return if (TikTokUrlParser.isTrustedTikTokMediaHost(host)) {
                mapOf(
                    "Referer" to "https://www.tiktok.com/",
                    "User-Agent" to DESKTOP_BROWSER_UA
                )
            } else {
                emptyMap()
            }
        }
    }
}
