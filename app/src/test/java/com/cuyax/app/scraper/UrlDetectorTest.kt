package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.ScraperRegistry
import com.cuyax.app.scraper.contract.UrlDetector
import com.cuyax.app.scraper.contract.UrlValidationError
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class UrlDetectorTest {
    @Test
    fun rejectsEmptyMalformedAndUnsupportedSchemeUrls() {
        val empty = UrlDetector.inspect("   ")
        assertFalse(empty.isValid)
        assertEquals(UrlValidationError.EMPTY, empty.errorKey)

        val noScheme = UrlDetector.inspect("not-a-url")
        assertFalse(noScheme.isValid)
        assertEquals(UrlValidationError.INVALID_FORMAT, noScheme.errorKey)

        val noDot = UrlDetector.inspect("https://localhost/video.mp4")
        assertFalse(noDot.isValid)
        assertEquals(UrlValidationError.INVALID_FORMAT, noDot.errorKey)

        val ftp = UrlDetector.inspect("ftp://example.com/file.mp4")
        assertFalse(ftp.isValid)
        assertEquals(UrlValidationError.UNSUPPORTED_SCHEME, ftp.errorKey)
    }

    @Test
    fun detectsKnownPlatformsAndDirectUrls() {
        val tiktok = UrlDetector.inspect("https://www.tiktok.com/@user/video/123456")
        assertTrue(tiktok.isValid)
        assertEquals("tiktok", tiktok.detectedPlatformId)
        assertEquals("Phase 4", tiktok.plannedPhase)
        assertFalse(tiktok.isDirectMedia)

        val direct = UrlDetector.inspect("https://cdn.example.com/clip.mp4")
        assertTrue(direct.isValid)
        assertEquals("direct", direct.detectedPlatformId)
        assertEquals("Phase 2", direct.plannedPhase)
        assertTrue(direct.isDirectMedia)
    }

    @Test
    fun registryHonestyReturnsNotYetImplementedWhenNoScrapersRegistered() = runTest {
        val registry = ScraperRegistry()
        val result = registry.dispatch("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
        assertTrue(result is ExtractionResult.Failure)
        val failure = result as ExtractionResult.Failure
        assertTrue(failure.error is ExtractionError.NotYetImplemented)
        val notImplemented = failure.error as ExtractionError.NotYetImplemented
        assertEquals("Phase 4", notImplemented.plannedPhase)
    }
}
