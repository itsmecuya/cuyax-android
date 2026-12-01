package com.cuyax.app.scraper.platform.reddit

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperHealth
import com.cuyax.app.scraper.contract.ScraperHealthStatus
import com.cuyax.app.scraper.http.ScraperHeaderProfile
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.http.ScraperHttpResult
import com.cuyax.app.scraper.platform.PlatformExtractionAdapter

class RedditScraper(private val httpClient: ScraperHttpClient = ScraperHttpClient()) : PlatformExtractionAdapter {
    override val platformId = "reddit"
    override val displayName = "Reddit"
    override val isImplemented = true
    override val supportedDomains = listOf("reddit.com", "redd.it")
    override val status = PlatformStatus.EXPERIMENTAL
    override val plannedPhase = "Phase 4"
    override val capabilities = ScraperCapabilities(supportsVideo = true, supportsImage = true, supportsCollection = true)
    override val notesEn = "Experimental public post JSON media extraction; Reddit rate limits and access restrictions may apply."
    override val notesId = "Ekstraksi media JSON postingan publik eksperimental; batas akses dan rate limit Reddit tetap berlaku."
    override val headerProfile = ScraperHeaderProfile(userAgent = "CUYAX/0.1 (Android; public Reddit post metadata)", acceptHeader = "application/json")
    override fun canHandle(url: String) = RedditUrlParser.inspect(url).isValid
    override suspend fun extract(url: String): ExtractionResult {
        val parsed = RedditUrlParser.inspect(url)
        if (!parsed.isValid || parsed.normalizedUrl == null) return ExtractionResult.Failure(ExtractionError.InvalidUrl(parsed.rejectionReason ?: url))
        var postUrl = parsed.normalizedUrl
        if (parsed.isShortlink) {
            when (val resolved = httpClient.getText(postUrl, headerProfile)) {
                is ScraperHttpResult.Failure -> return ExtractionResult.Failure(resolved.error)
                is ScraperHttpResult.Success -> {
                    val final = RedditUrlParser.inspect(resolved.response.finalUrl)
                    if (!final.isValid || final.isShortlink || final.normalizedUrl == null) return ExtractionResult.Failure(
                        ExtractionError.EmptyResult("reddit", "Reddit shortlink did not resolve to a public post URL.")
                    )
                    postUrl = final.normalizedUrl
                }
            }
        }
        val endpoint = RedditUrlParser.jsonEndpoint(postUrl) ?: return ExtractionResult.Failure(ExtractionError.InvalidUrl(postUrl))
        return when (val response = httpClient.getText(endpoint, headerProfile)) {
            is ScraperHttpResult.Failure -> ExtractionResult.Failure(response.error)
            is ScraperHttpResult.Success -> RedditMetadataParser.parseJson(response.response.body, postUrl)
        }
    }
    override fun health() = ScraperHealth(
        platformId = platformId, status = ScraperHealthStatus.EXPERIMENTAL,
        platformStatus = PlatformStatus.EXPERIMENTAL,
        note = "Public Reddit JSON extractor implemented; live endpoint/device verification pending."
    )
}
