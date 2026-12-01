package com.cuyax.app.scraper

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
import com.cuyax.app.scraper.platform.reddit.RedditMetadataParser
import com.cuyax.app.scraper.platform.reddit.RedditUrlParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RedditScraperTest {
    @Test
    fun acceptsPublicPostAndShortlinkUrlsButRejectsOtherHostsAndNonPostPages() {
        val post = RedditUrlParser.inspect("https://www.reddit.com/r/androiddev/comments/abc123/title/?utm_source=x")
        assertTrue(post.isValid)
        assertEquals("https://www.reddit.com/r/androiddev/comments/abc123/title/", post.normalizedUrl)
        assertEquals("https://www.reddit.com/r/androiddev/comments/abc123/title.json?raw_json=1", RedditUrlParser.jsonEndpoint(post.normalizedUrl!!))

        val short = RedditUrlParser.inspect("https://redd.it/abc123")
        assertTrue(short.isValid)
        assertTrue(short.isShortlink)
        assertFalse(RedditUrlParser.inspect("https://reddit.com/r/androiddev").isValid)
        assertFalse(RedditUrlParser.inspect("https://reddit.com.evil.example/comments/abc123").isValid)
        assertFalse(RedditUrlParser.inspect("https://example.com/comments/abc123").isValid)
    }

    @Test
    fun extractsPublicVideoImageAndGalleryMediaWithoutInventingUrls() {
        val json = """
            [
              {"data":{"children":[{"data":{
                "title":"Public demo post",
                "author":"demo_user",
                "permalink":"/r/test/comments/abc123/public_demo/",
                "thumbnail":"https://preview.redd.it/thumb.jpg",
                "media":{"reddit_video":{"fallback_url":"https://v.redd.it/abc123/DASH_720.mp4?source=fallback"}},
                "preview":{"images":[{"source":{"url":"https://preview.redd.it/image.jpg?width=1080","mime":"image/jpeg"}}]},
                "gallery_data":{"items":[{"media_id":"gallery1"},{"media_id":"gallery2"}]},
                "media_metadata":{"gallery1":{"s":{"u":"https://i.redd.it/gallery1.jpg"}},"gallery2":{"s":{"u":"https://i.redd.it/gallery2.jpg"}}}
              }}]}}
            ]
        """.trimIndent()
        val result = RedditMetadataParser.parseJson(json, "https://www.reddit.com/comments/abc123/")
        assertTrue(result is ExtractionResult.Success)
        val success = result as ExtractionResult.Success
        assertEquals("Public demo post", success.title)
        assertEquals("u/demo_user", success.authorName)
        assertEquals(3, success.variants.size)
        assertTrue(success.variants.any { it.kind == MediaKind.VIDEO && it.url.contains("DASH_720") })
        assertFalse(success.variants.any { it.url.contains("image.jpg") }) // video preview is only a thumbnail
        assertTrue(success.variants.any { it.kind == MediaKind.IMAGE && it.url.contains("gallery1.jpg") })
        assertTrue(success.variants.any { it.kind == MediaKind.IMAGE && it.url.contains("gallery2.jpg") })
        assertTrue(success.isCollection)
    }

    @Test
    fun textOnlyAndRemovedPostsReturnStructuredErrors() {
        val textOnly = """[{"data":{"children":[{"data":{"title":"Text","selftext":"hello","author":"user"}}]}}]"""
        val empty = RedditMetadataParser.parseJson(textOnly, "https://www.reddit.com/comments/1/")
        assertTrue(empty is ExtractionResult.Failure)
        assertTrue((empty as ExtractionResult.Failure).error is ExtractionError.EmptyResult)

        val removed = """[{"data":{"children":[{"data":{"title":"Removed","removed_by_category":"moderator"}}]}}]"""
        val blocked = RedditMetadataParser.parseJson(removed, "https://www.reddit.com/comments/2/")
        assertTrue(blocked is ExtractionResult.Failure)
        assertTrue((blocked as ExtractionResult.Failure).error is ExtractionError.RestrictedContent)
    }

    @Test
    fun defaultRegistryRegistersRedditAsExperimentalAndRoutesItsPublicPosts() {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val scraper = registry.findScraper("https://www.reddit.com/r/test/comments/abc123/post/")
        assertEquals("reddit", scraper?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, scraper?.status)
        assertTrue(scraper?.isImplemented == true)
    }
}
