package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperDescriptor
import com.cuyax.app.scraper.platform.opengraph.PublicOpenGraphScraper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PublicOpenGraphScraperTest {
    private fun scraper(id: String = "instagram", domains: List<String> = listOf("instagram.com")) =
        PublicOpenGraphScraper(
            ScraperDescriptor(
                platformId = id,
                platformName = id,
                supportedDomains = domains,
                status = PlatformStatus.EXPERIMENTAL,
                plannedPhase = "Phase 4",
                capabilities = ScraperCapabilities(supportsVideo = true, supportsImage = true),
                notesEn = "Public metadata only",
                notesId = "Metadata publik saja"
            )
        )

    @Test
    fun extractsOnlyDirectPublicMediaFileUrls() {
        val html = """
            <html><head>
              <meta property="og:title" content="Public Reel">
              <meta property="og:type" content="video">
              <meta property="og:video" content="https://cdn.example.test/reel.mp4?token=public">
              <meta property="og:image" content="https://cdn.example.test/thumb.jpg">
            </head></html>
        """.trimIndent()
        val result = scraper().parsePublicPage(html, "https://www.instagram.com/reel/123/")
        assertTrue(result is ExtractionResult.Success)
        val success = result as ExtractionResult.Success
        assertEquals("Public Reel", success.title)
        assertEquals(1, success.variants.size)
        assertEquals("https://cdn.example.test/reel.mp4?token=public", success.variants.single().url)
    }

    @Test
    fun doesNotTreatEmbeddedPlayerOrThumbnailAsDownloadableMedia() {
        val html = """
            <html><head>
              <meta property="og:type" content="video">
              <meta property="og:video" content="https://player.example.test/embed/123">
              <meta property="og:image" content="https://cdn.example.test/thumb.jpg">
            </head></html>
        """.trimIndent()
        val result = scraper().parsePublicPage(html, "https://www.instagram.com/reel/123/")
        assertTrue(result is ExtractionResult.Failure)
        assertTrue((result as ExtractionResult.Failure).error is ExtractionError.EmptyResult)
    }

    @Test
    fun rejectsChallengePagesWithoutAttemptingToBypassThem() {
        val result = scraper().parsePublicPage("<html>verify you are human</html>", "https://www.instagram.com/reel/123/")
        assertTrue(result is ExtractionResult.Failure)
        assertTrue((result as ExtractionResult.Failure).error is ExtractionError.RestrictedContent)
    }
}
