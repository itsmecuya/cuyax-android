package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
import com.cuyax.app.scraper.platform.applemusic.AppleMusicPreviewScraper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AppleMusicPreviewScraperTest {
    @Test
    fun extractsOnlyOfficialPublicPreviewClips() {
        val json = """
            {
              "resultCount": 2,
              "results": [
                {"wrapperType":"collection","collectionName":"Demo Album","artistName":"Demo Artist"},
                {"wrapperType":"track","trackId":12345,"trackName":"First Song","artistName":"Demo Artist","collectionName":"Demo Album","previewUrl":"https://audio-ssl.itunes.apple.com/itunes-assets/preview/first.m4a"},
                {"wrapperType":"track","trackId":12346,"trackName":"Second Song","artistName":"Demo Artist","collectionName":"Demo Album","previewUrl":"https://audio-ssl.itunes.apple.com/itunes-assets/preview/second.m4a"}
              ]
            }
        """.trimIndent()
        val result = AppleMusicPreviewScraper().parseLookupJson(json, "https://music.apple.com/us/album/demo/123456789")
        assertTrue(result is ExtractionResult.Success)
        val success = result as ExtractionResult.Success
        assertEquals("Demo Album", success.title)
        assertEquals("Demo Artist", success.authorName)
        assertEquals(2, success.variants.size)
        assertTrue(success.variants.all { it.kind == MediaKind.AUDIO && it.mimeType == "audio/mp4" })
        assertTrue(success.variants.all { it.qualityLabel == "Official preview" })
        assertTrue(success.limitations.any { it.contains("short samples") })
    }

    @Test
    fun rejectsUntrustedPreviewHostsAndNeverInventsFullTracks() {
        val json = """
            {"resultCount":1,"results":[
              {"trackName":"No preview","artistName":"Demo","previewUrl":"https://evil.example.test/full-track.m4a"}
            ]}
        """.trimIndent()
        val result = AppleMusicPreviewScraper().parseLookupJson(json, "https://music.apple.com/us/album/demo/123456789")
        assertTrue(result is ExtractionResult.Failure)
        assertTrue((result as ExtractionResult.Failure).error is ExtractionError.EmptyResult)
    }

    @Test
    fun registersAppleMusicAsExperimentalAndKeepsSpotifyUnimplemented() {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val apple = registry.findScraper("https://music.apple.com/us/album/demo/123456789")
        assertEquals("apple_music", apple?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, apple?.status)
        assertTrue(apple?.isImplemented == true)
        assertEquals(PlatformStatus.NOT_IMPLEMENTED, registry.findScraper("https://open.spotify.com/track/123")?.status)
    }
}
