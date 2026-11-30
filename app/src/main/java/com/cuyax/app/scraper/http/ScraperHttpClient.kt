package com.cuyax.app.scraper.http

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.platform.tiktok.TikTokSessionCookies
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.IOException
import java.net.SocketTimeoutException
import java.util.concurrent.TimeUnit

data class ScraperHeaderProfile(
    val userAgent: String,
    val acceptLanguage: String = "en-US,en;q=0.9",
    val acceptHeader: String = "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
    val extraHeaders: Map<String, String> = emptyMap()
) {
    companion object {
        val DefaultPublicDesktop = ScraperHeaderProfile(
            userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        )

        val JsonApiClient = ScraperHeaderProfile(
            userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            acceptHeader = "application/json,text/plain;q=0.8,*/*;q=0.5"
        )
    }
}

data class ScraperHttpResponse(
    val statusCode: Int,
    val finalUrl: String,
    val headers: Map<String, String>,
    val body: String,
    val contentType: String? = null
)

sealed interface ScraperHttpResult {
    data class Success(val response: ScraperHttpResponse) : ScraperHttpResult
    data class Failure(val error: ExtractionError) : ScraperHttpResult
}

/**
 * Shared zero-cost OkHttp wrapper for modular platform scrapers.
 * Handles public GET requests, header profiles, timeouts, and structured error mapping
 * without storing credentials or bypassing authentication walls.
 */
class ScraperHttpClient(
    private val httpClient: OkHttpClient = defaultClient()
) {
    suspend fun getText(
        url: String,
        headerProfile: ScraperHeaderProfile = ScraperHeaderProfile.DefaultPublicDesktop
    ): ScraperHttpResult = withContext(Dispatchers.IO) {
        val requestBuilder = Request.Builder()
            .url(url)
            .get()
            .header("User-Agent", headerProfile.userAgent)
            .header("Accept", headerProfile.acceptHeader)
            .header("Accept-Language", headerProfile.acceptLanguage)

        headerProfile.extraHeaders.forEach { (key, value) ->
            if (value.isNotBlank()) {
                requestBuilder.header(key, value)
            }
        }

        try {
            httpClient.newCall(requestBuilder.build()).execute().use { response ->
                val code = response.code
                val contentType = response.header("Content-Type")
                if (code == 401 || code == 403 || code == 451) {
                    return@withContext ScraperHttpResult.Failure(
                        ExtractionError.RestrictedContent(
                            reason = "Platform returned HTTP $code (private, auth-gated, or geo/policy restricted)."
                        )
                    )
                }
                if (!response.isSuccessful) {
                    return@withContext ScraperHttpResult.Failure(
                        ExtractionError.NetworkFailure(
                            message = "Server responded with HTTP $code ${response.message}".trim(),
                            statusCode = code
                        )
                    )
                }

                val bodyString = response.body?.string().orEmpty()
                val headerMap = mutableMapOf<String, String>()
                for (i in 0 until response.headers.size) {
                    headerMap[response.headers.name(i)] = response.headers.value(i)
                }

                ScraperHttpResult.Success(
                    ScraperHttpResponse(
                        statusCode = code,
                        finalUrl = response.request.url.toString(),
                        headers = headerMap,
                        body = bodyString,
                        contentType = contentType
                    )
                )
            }
        } catch (timeout: SocketTimeoutException) {
            ScraperHttpResult.Failure(
                ExtractionError.Timeout(
                    message = timeout.message ?: "Request timed out while contacting platform server"
                )
            )
        } catch (io: IOException) {
            ScraperHttpResult.Failure(
                ExtractionError.NetworkFailure(
                    message = io.message ?: "Network connection failed"
                )
            )
        }
    }

    companion object {
        fun defaultClient(): OkHttpClient {
            return OkHttpClient.Builder()
                .connectTimeout(12, TimeUnit.SECONDS)
                .readTimeout(15, TimeUnit.SECONDS)
                .writeTimeout(15, TimeUnit.SECONDS)
                .callTimeout(25, TimeUnit.SECONDS)
                .followRedirects(true)
                .followSslRedirects(true)
                .cookieJar(TikTokSessionCookies.cookieJar)
                .build()
        }
    }
}
