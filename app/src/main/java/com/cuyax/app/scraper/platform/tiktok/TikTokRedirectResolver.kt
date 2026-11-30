package com.cuyax.app.scraper.platform.tiktok

import com.cuyax.app.scraper.contract.ExtractionError
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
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
 * redirects are never followed.
 */
class TikTokRedirectResolver(
    private val noRedirectClient: OkHttpClient = defaultNoRedirectClient(),
    private val maxHops: Int = 5,
    private val allowedHostCheck: (String?) -> Boolean = TikTokUrlParser::isAllowedTikTokHost
) {
    suspend fun resolve(shortUrl: String): TikTokRedirectOutcome = withContext(Dispatchers.IO) {
        var currentUrl = shortUrl
        var hops = 0

        try {
            while (hops < maxHops) {
                val parsedUri = runCatching { URI(currentUrl) }.getOrNull()
                    ?: return@withContext TikTokRedirectOutcome.Failed(
                        ExtractionError.InvalidUrl(currentUrl)
                    )
                val scheme = parsedUri.scheme?.lowercase()
                if (scheme != "http" && scheme != "https") {
                    return@withContext TikTokRedirectOutcome.Failed(
                        ExtractionError.InvalidUrl(currentUrl)
                    )
                }
                if (!allowedHostCheck(parsedUri.host)) {
                    return@withContext TikTokRedirectOutcome.Failed(
                        ExtractionError.RestrictedContent(
                            "Redirect left official TikTok domains (${parsedUri.host ?: "unknown"})."
                        )
                    )
                }

                val request = Request.Builder()
                    .url(currentUrl)
                    .get()
                    .header("User-Agent", PUBLIC_USER_AGENT)
                    .build()

                val nextLocation: String? = noRedirectClient.newCall(request).execute().use { response ->
                    val code = response.code
                    when {
                        code in 300..399 -> response.header("Location")
                        code == 401 || code == 403 || code == 451 -> {
                            return@withContext TikTokRedirectOutcome.Failed(
                                ExtractionError.RestrictedContent(
                                    "TikTok shortlink access was restricted (HTTP $code)."
                                )
                            )
                        }
                        !response.isSuccessful -> {
                            return@withContext TikTokRedirectOutcome.Failed(
                                ExtractionError.NetworkFailure(
                                    message = "Shortlink resolution failed with HTTP $code",
                                    statusCode = code
                                )
                            )
                        }
                        else -> null
                    }
                }

                if (nextLocation.isNullOrBlank()) {
                    return@withContext TikTokRedirectOutcome.Resolved(currentUrl, hops)
                }

                val resolvedTarget = runCatching { parsedUri.resolve(nextLocation).toString() }.getOrNull()
                    ?: return@withContext TikTokRedirectOutcome.Failed(
                        ExtractionError.InvalidUrl(nextLocation)
                    )
                val targetUri = runCatching { URI(resolvedTarget) }.getOrNull()
                    ?: return@withContext TikTokRedirectOutcome.Failed(
                        ExtractionError.InvalidUrl(resolvedTarget)
                    )

                if (!allowedHostCheck(targetUri.host)) {
                    return@withContext TikTokRedirectOutcome.Failed(
                        ExtractionError.RestrictedContent(
                            "Blocked unsafe redirect to non-TikTok domain: ${targetUri.host ?: "unknown"}"
                        )
                    )
                }

                currentUrl = resolvedTarget
                hops++
            }

            TikTokRedirectOutcome.Failed(
                ExtractionError.NetworkFailure("Too many redirects while resolving TikTok shortlink")
            )
        } catch (timeout: SocketTimeoutException) {
            TikTokRedirectOutcome.Failed(
                ExtractionError.Timeout(timeout.message ?: "Timed out resolving TikTok shortlink")
            )
        } catch (io: IOException) {
            TikTokRedirectOutcome.Failed(
                ExtractionError.NetworkFailure(io.message ?: "Failed resolving TikTok shortlink")
            )
        }
    }

    companion object {
        private const val PUBLIC_USER_AGENT = "CUYAX-Android/0.1.0 (PublicTikTokResolver)"

        fun defaultNoRedirectClient(): OkHttpClient {
            return OkHttpClient.Builder()
                .connectTimeout(10, TimeUnit.SECONDS)
                .readTimeout(12, TimeUnit.SECONDS)
                .followRedirects(false)
                .followSslRedirects(false)
                .build()
        }
    }
}
