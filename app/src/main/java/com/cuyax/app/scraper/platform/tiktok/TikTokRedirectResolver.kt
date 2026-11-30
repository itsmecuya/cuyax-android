package com.cuyax.app.scraper.platform.tiktok

import com.cuyax.app.scraper.contract.ExtractionError
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.jsoup.Jsoup
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.URI
import java.util.concurrent.TimeUnit

sealed interface TikTokRedirectOutcome {
    data class Resolved(val targetUrl: String, val hops: Int) : TikTokRedirectOutcome
    data class Failed(val error: ExtractionError) : TikTokRedirectOutcome
}

/**
 * Safely resolves TikTok share shortlinks (vt.tiktok.com, vm.tiktok.com, tiktok.com/t/...)
 * with strict hop bounds and domain verification on every redirect hop so untrusted external
 * redirects are never followed. Also inspects HTML meta-refresh/canonical links when a shortlink
 * host returns HTTP 200 instead of a 3xx Location header.
 */
class TikTokRedirectResolver(
    private val noRedirectClient: OkHttpClient = defaultNoRedirectClient(),
    private val maxHops: Int = 6,
    private val allowedHostCheck: (String?) -> Boolean = TikTokUrlParser::isAllowedTikTokHost
) {
    suspend fun resolve(
        shortUrl: String,
        trace: TikTokDiagnosticTrace? = null
    ): TikTokRedirectOutcome = withContext(Dispatchers.IO) {
        var currentUrl = shortUrl
        var hops = 0

        try {
            while (hops < maxHops) {
                val parsedUri = runCatching { URI(currentUrl) }.getOrNull()
                    ?: return@withContext fail(
                        trace, currentUrl, null, null, "InvalidUrl", "Malformed URL during redirect"
                    ) {
                        ExtractionError.InvalidUrl(currentUrl)
                    }
                val scheme = parsedUri.scheme?.lowercase()
                if (scheme != "http" && scheme != "https") {
                    return@withContext fail(
                        trace, currentUrl, null, null, "InvalidUrl", "Unsupported scheme"
                    ) {
                        ExtractionError.InvalidUrl(currentUrl)
                    }
                }
                if (!allowedHostCheck(parsedUri.host)) {
                    return@withContext fail(
                        trace, currentUrl, null, null, "RestrictedContent", "Host left official TikTok domains"
                    ) {
                        ExtractionError.RestrictedContent(
                            "Redirect left official TikTok domains (${parsedUri.host ?: "unknown"})."
                        )
                    }
                }

                val request = Request.Builder()
                    .url(currentUrl)
                    .get()
                    .header("User-Agent", DESKTOP_USER_AGENT)
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                    .header("Accept-Language", "en-US,en;q=0.9,id;q=0.8")
                    .build()

                var nextLocation: String? = null
                var responseCode = 0
                var contentType: String? = null
                var htmlBody: String? = null

                noRedirectClient.newCall(request).execute().use { response ->
                    responseCode = response.code
                    contentType = response.header("Content-Type")
                    when {
                        responseCode in 300..399 -> {
                            nextLocation = response.header("Location")
                        }
                        responseCode == 401 || responseCode == 403 || responseCode == 451 -> {
                            return@withContext fail(
                                trace,
                                currentUrl,
                                responseCode,
                                contentType,
                                "RestrictedContent",
                                "Shortlink restricted (HTTP $responseCode)"
                            ) {
                                ExtractionError.RestrictedContent(
                                    "TikTok shortlink access was restricted (HTTP $responseCode)."
                                )
                            }
                        }
                        !response.isSuccessful -> {
                            return@withContext fail(
                                trace,
                                currentUrl,
                                responseCode,
                                contentType,
                                "NetworkFailure",
                                "Shortlink HTTP $responseCode"
                            ) {
                                ExtractionError.NetworkFailure(
                                    message = "Shortlink resolution failed with HTTP $responseCode",
                                    statusCode = responseCode
                                )
                            }
                        }
                        else -> {
                            val isHtml = contentType.orEmpty().contains("html", ignoreCase = true)
                            if (isHtml) {
                                htmlBody = response.body?.string()
                            }
                        }
                    }
                }

                if (nextLocation.isNullOrBlank() && !htmlBody.isNullOrBlank()) {
                    nextLocation = extractHtmlRedirectTarget(htmlBody.orEmpty(), currentUrl)
                }

                if (nextLocation.isNullOrBlank()) {
                    trace?.record(
                        stage = TikTokParseStage.SHORTLINK_RESOLVE,
                        urlOrHost = currentUrl,
                        httpStatus = responseCode,
                        contentType = contentType,
                        outcome = "resolved_hops=$hops"
                    )
                    return@withContext TikTokRedirectOutcome.Resolved(currentUrl, hops)
                }

                val resolvedTarget = runCatching { parsedUri.resolve(nextLocation!!).toString() }.getOrNull()
                    ?: return@withContext fail(
                        trace, currentUrl, responseCode, contentType, "InvalidUrl", "Invalid Location header"
                    ) {
                        ExtractionError.InvalidUrl(nextLocation.orEmpty())
                    }
                val targetUri = runCatching { URI(resolvedTarget) }.getOrNull()
                    ?: return@withContext fail(
                        trace, currentUrl, responseCode, contentType, "InvalidUrl", "Malformed redirect target"
                    ) {
                        ExtractionError.InvalidUrl(resolvedTarget)
                    }

                if (!allowedHostCheck(targetUri.host)) {
                    return@withContext fail(
                        trace,
                        resolvedTarget,
                        responseCode,
                        contentType,
                        "RestrictedContent",
                        "Blocked off-domain redirect"
                    ) {
                        ExtractionError.RestrictedContent(
                            "Blocked unsafe redirect to non-TikTok domain: ${targetUri.host ?: "unknown"}"
                        )
                    }
                }

                trace?.record(
                    stage = TikTokParseStage.SHORTLINK_RESOLVE,
                    urlOrHost = resolvedTarget,
                    httpStatus = responseCode,
                    contentType = contentType,
                    outcome = "hop_${hops + 1}"
                )
                currentUrl = resolvedTarget
                hops++
            }

            fail(
                trace, currentUrl, null, null, "NetworkFailure", "Exceeded maxHops=$maxHops"
            ) {
                ExtractionError.NetworkFailure("Too many redirects while resolving TikTok shortlink")
            }
        } catch (timeout: SocketTimeoutException) {
            fail(
                trace, currentUrl, null, null, "Timeout", timeout.message ?: "Timed out"
            ) {
                ExtractionError.Timeout(timeout.message ?: "Timed out resolving TikTok shortlink")
            }
        } catch (io: IOException) {
            fail(
                trace, currentUrl, null, null, "NetworkFailure", io.message ?: "IO error"
            ) {
                ExtractionError.NetworkFailure(io.message ?: "Failed resolving TikTok shortlink")
            }
        }
    }

    private fun fail(
        trace: TikTokDiagnosticTrace?,
        url: String,
        httpStatus: Int?,
        contentType: String?,
        category: String,
        detail: String,
        errorBuilder: () -> ExtractionError
    ): TikTokRedirectOutcome.Failed {
        trace?.record(
            stage = TikTokParseStage.SHORTLINK_RESOLVE,
            urlOrHost = url,
            httpStatus = httpStatus,
            contentType = contentType,
            outcome = "failed",
            errorCategory = category,
            detail = detail
        )
        return TikTokRedirectOutcome.Failed(errorBuilder())
    }

    private fun extractHtmlRedirectTarget(html: String, baseUrl: String): String? {
        val doc = runCatching { Jsoup.parse(html, baseUrl) }.getOrNull() ?: return null
        val refreshContent = doc.selectFirst("meta[http-equiv=refresh i]")?.attr("content")
        if (!refreshContent.isNullOrBlank()) {
            val refreshUrl = Regex("""url\s*=\s*['"]?([^'";\s]+)""", RegexOption.IGNORE_CASE)
                .find(refreshContent)?.groupValues?.getOrNull(1)
            if (!refreshUrl.isNullOrBlank()) return refreshUrl
        }
        val canonical = doc.selectFirst("link[rel=canonical]")?.attr("href")?.trim()
        if (!canonical.isNullOrBlank() && canonical != baseUrl) return canonical
        val ogUrl = doc.selectFirst("meta[property=og:url]")?.attr("content")?.trim()
        if (!ogUrl.isNullOrBlank() && ogUrl != baseUrl) return ogUrl
        return null
    }

    companion object {
        private const val DESKTOP_USER_AGENT =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

        fun defaultNoRedirectClient(): OkHttpClient {
            return OkHttpClient.Builder()
                .connectTimeout(10, TimeUnit.SECONDS)
                .readTimeout(12, TimeUnit.SECONDS)
                .followRedirects(false)
                .followSslRedirects(false)
                .cookieJar(TikTokSessionCookies.cookieJar)
                .build()
        }
    }
}
