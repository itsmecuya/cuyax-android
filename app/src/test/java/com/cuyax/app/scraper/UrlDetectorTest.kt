package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.ScraperRegistry
import com.cuyax.app.scraper.contract.UrlDetector
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class UrlDetectorTest {
    @Test
    fun rejectsEmptyAndMalformedUrls() {
        assertFalse(UrlDetector.inspect("").isValid)
        assertFalse(UrlDetector.inspect("not-a-url").isValid)
        assertFalse(UrlDetector.inspect("ftp://example.com/file.mp4").isValid)
    }

    @Test
    fun detectsKnownPlatformsAndDirectUrls() {
        val tiktok = UrlDetector.inspect("https://www.tiktok.com/@user/video/123456")
        assertTrue(tiktok.isValid)
        assertEquals("tiktok", tiktok.detectedPlatformId)

        val direct = UrlDetector.inspect("https://cdn.example.com/clip.mp4")
        assertTrue(direct.isValid)
        assertEquals("direct", direct.detectedPlatformId)
    }

    @Test
    fun registryHonestyReturnsNotYetImplementedWhenNoScrapersRegistered() = runTest {
        val registry = ScraperRegistry()
        val result = registry.dispatch("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        assertTrue(result is ExtractionResult.Failure)
        val failure = result as ExtractionResult.Failure
        assertTrue(failure.error is ExtractionError.NotYetImplemented)
    }
}
