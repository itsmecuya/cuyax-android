package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
import com.cuyax.app.scraper.platform.bandcamp.BandcampScraper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BandcampScraperTest {
    @Test
    fun extractsOnlyPubliclyExposedMp3TracksFromTralbumMetadata() {
        val html = """
            <html><head><title>Demo Album</title></head><body>
            <div data-tralbum='{"artist":"Demo Artist","album_title":"Demo Album","trackinfo":[
              {"title":"First Track","file":{"mp3-128":"https://t4.bcbits.com/stream/first.mp3"}},
              {"title":"Second Track","file":{"mp3-128":"https://t4.bcbits.com/stream/second.mp3"}}
            ]}'></div>
            </body></html>
        """.trimIndent()
        val result = BandcampScraper().parsePublicPage(html, "https://demo.bandcamp.com/album/demo")
        assertTrue(result is ExtractionResult.Success)
        val success = result as ExtractionResult.Success
        assertEquals("Demo Album", success.title)
        assertEquals("Demo Artist", success.authorName)
        assertEquals(2, success.variants.size)
        assertTrue(success.variants.all { it.kind == MediaKind.AUDIO && it.mimeType == "audio/mpeg" })
        assertTrue(success.isCollection)
    }

    @Test
    fun doesNotUnlockPurchaseGatedOrUntrustedStreamUrls() {
        val html = """
            <div data-tralbum='{"artist":"Demo","trackinfo":[
              {"title":"Paid Track","file":{}},
              {"title":"Spoofed Track","file":{"mp3-128":"https://evilbcbits.com/track.mp3"}}
            ]}'></div>
        """.trimIndent()
        val result = BandcampScraper().parsePublicPage(html, "https://demo.bandcamp.com/track/paid")
        assertTrue(result is ExtractionResult.Failure)
        assertTrue((result as ExtractionResult.Failure).error is ExtractionError.EmptyResult)
    }

    @Test
    fun registersBandcampAsExperimentalWithoutMarkingOtherRoadmapPlatformsImplemented() {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val scraper = registry.findScraper("https://demo.bandcamp.com/track/demo")
        assertEquals("bandcamp", scraper?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, scraper?.status)
        assertTrue(scraper?.isImplemented == true)
        assertEquals(PlatformStatus.NOT_IMPLEMENTED, registry.findScraper("https://youtu.be/dQw4w9WgXcQ")?.status)
    }
}
