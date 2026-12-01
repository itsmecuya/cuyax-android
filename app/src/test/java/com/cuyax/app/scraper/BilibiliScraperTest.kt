package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
import com.cuyax.app.scraper.platform.bilibili.BilibiliScraper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BilibiliScraperTest {
    @Test
    fun parsesPublicVideoMetadataAndRequestedPart() {
        val json = """
            {
              "code":0,
              "data":{
                "title":"Public demo",
                "pic":"https://i0.hdslb.com/bfs/archive/demo.jpg",
                "owner":{"name":"Demo uploader"},
                "cid":100,
                "pages":[
                  {"page":1,"cid":100,"part":"Part one"},
                  {"page":2,"cid":200,"part":"Part two"}
                ]
              }
            }
        """.trimIndent()
        val scraper = BilibiliScraper()
        assertEquals(100L, scraper.parseVideoMetadata(json, 1)?.cid)
        val second = scraper.parseVideoMetadata(json, 2)
        assertEquals(200L, second?.cid)
        assertEquals("Public demo", second?.title)
        assertEquals("Demo uploader", second?.author)
    }

    @Test
    fun acceptsOnlySingleDirectHttpsMp4FromOfficialBilibiliCdn() {
        val metadata = BilibiliScraper.VideoMetadata(100, "Public demo", "Uploader", null)
        val json = """
            {"code":0,"data":{"format":"mp4","durl":[
              {"url":"https://upos-sz-mirrorcos.bilivideo.com/upgcxcode/demo.mp4?expires=1","size":12345}
            ]}}
        """.trimIndent()
        val result = BilibiliScraper().parsePublicMp4(json, "https://www.bilibili.com/video/BV1xx", metadata)
        assertTrue(result is ExtractionResult.Success)
        val success = result as ExtractionResult.Success
        assertEquals(MediaKind.VIDEO, success.variants.single().kind)
        assertEquals(12345L, success.variants.single().estimatedSizeBytes)
    }

    @Test
    fun rejectsDashSegmentsExternalHostsAndUnavailablePublicStreams() {
        val metadata = BilibiliScraper.VideoMetadata(100, "Public demo", "Uploader", null)
        val dash = """{"code":0,"data":{"durl":[{"url":"https://upos-sz-mirrorcos.bilivideo.com/video.m4s"}]}}"""
        val dashResult = BilibiliScraper().parsePublicMp4(dash, "https://www.bilibili.com/video/BV1xx", metadata)
        assertTrue(dashResult is ExtractionResult.Failure)
        assertTrue((dashResult as ExtractionResult.Failure).error is ExtractionError.EmptyResult)

        val spoofed = """{"code":0,"data":{"durl":[{"url":"https://bilivideo.com.evil.test/video.mp4"}]}}"""
        assertTrue(BilibiliScraper().parsePublicMp4(spoofed, "https://www.bilibili.com/video/BV1xx", metadata) is ExtractionResult.Failure)

        val restricted = """{"code":-101,"message":"not logged in"}"""
        assertTrue(BilibiliScraper().parsePublicMp4(restricted, "https://www.bilibili.com/video/BV1xx", metadata) is ExtractionResult.Failure)
    }

    @Test
    fun registersBilibiliAsExperimentalAndLeavesDouyinUnimplemented() {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val bilibili = registry.findScraper("https://www.bilibili.com/video/BV1xx")
        assertEquals("bilibili", bilibili?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, bilibili?.status)
        assertTrue(bilibili?.isImplemented == true)
        assertFalse(registry.findScraper("https://www.douyin.com/video/123")?.isImplemented == true)
        assertEquals(PlatformStatus.NOT_IMPLEMENTED, registry.findScraper("https://www.douyin.com/video/123")?.status)
    }
}
