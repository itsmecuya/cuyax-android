package com.cuyax.app.scraper.platform.reddit

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.platform.tiktok.TikTokJsonReader
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import org.jsoup.parser.Parser

object RedditMetadataParser {
    fun parseJson(rawJson: String, sourceUrl: String): ExtractionResult {
        val root = TikTokJsonReader.parse(rawJson)
        val listing = (root as? List<*>)?.firstOrNull()
        val data = TikTokJsonReader.obj(listing, "data")
        val children = TikTokJsonReader.arr(data, "children")
        val post = TikTokJsonReader.obj(children?.firstOrNull(), "data")
            ?: return ExtractionResult.Failure(ExtractionError.EmptyResult("reddit", "No public Reddit post data was found in the response."))
        if (TikTokJsonReader.str(post, "removed_by_category") != null) {
            return ExtractionResult.Failure(ExtractionError.RestrictedContent("This Reddit post is removed or unavailable."))
        }
        val title = TikTokJsonReader.str(post, "title")?.trim()?.takeIf { it.isNotEmpty() } ?: "Reddit post"
        val author = TikTokJsonReader.str(post, "author")?.takeIf { it.isNotBlank() }
        val permalink = TikTokJsonReader.str(post, "permalink")
        val canonical = permalink?.let { "https://www.reddit.com" + it } ?: sourceUrl
        val variants = linkedMapOf<String, MediaVariant>()
        fun add(id: String, rawUrl: String?, kind: MediaKind, mime: String, quality: String? = null) {
            val url = cleanUrl(rawUrl) ?: return
            variants.putIfAbsent(url, MediaVariant(id, kind, url, mime, qualityLabel = quality))
        }
        val media = TikTokJsonReader.obj(post, "media")
        val secure = TikTokJsonReader.obj(post, "secure_media")
        val video = TikTokJsonReader.obj(media, "reddit_video") ?: TikTokJsonReader.obj(secure, "reddit_video")
        val videoUrl = TikTokJsonReader.str(video, "fallback_url")
        add("reddit-video", videoUrl, MediaKind.VIDEO, "video/mp4", "Reddit video")
        // Reddit preview images on video posts are thumbnails, not the original image asset.
        val images = if (videoUrl.isNullOrBlank()) {
            TikTokJsonReader.arr(TikTokJsonReader.obj(post, "preview"), "images").orEmpty()
        } else emptyList()
        images.forEachIndexed { i, image ->
            val src = TikTokJsonReader.obj(image, "source")
            add("reddit-preview-$i", TikTokJsonReader.str(src, "url"), MediaKind.IMAGE,
                TikTokJsonReader.str(src, "mime") ?: "image/jpeg", "Image ${i + 1}")
        }
        val gallery = TikTokJsonReader.arr(TikTokJsonReader.obj(post, "gallery_data"), "items").orEmpty()
        val metadata = TikTokJsonReader.obj(post, "media_metadata")
        gallery.forEachIndexed { i, item ->
            val id = TikTokJsonReader.str(item, "media_id") ?: return@forEachIndexed
            val source = TikTokJsonReader.obj(TikTokJsonReader.obj(metadata, id), "s")
            add("reddit-gallery-$i", TikTokJsonReader.str(source, "u") ?: TikTokJsonReader.str(source, "gif"),
                MediaKind.IMAGE, "image/jpeg", "Image ${i + 1}")
        }
        val postUrl = TikTokJsonReader.str(post, "url_overridden_by_dest") ?: TikTokJsonReader.str(post, "url")
        val hint = TikTokJsonReader.str(post, "post_hint").orEmpty()
        if (hint == "image" || postUrl.orEmpty().substringBefore('?').matches(Regex("(?i).+\\.(jpg|jpeg|png|webp|gif)$"))) {
            add("reddit-image", postUrl, MediaKind.IMAGE, "image/*", "Original image")
        }
        if (variants.isEmpty()) {
            return ExtractionResult.Failure(ExtractionError.EmptyResult("reddit",
                "Reddit returned post metadata but no supported public media URL. Text-only posts are not downloadable."))
        }
        return ExtractionResult.Success(
            platformId = "reddit", sourceUrl = canonical, title = title,
            authorName = author?.let { "u/$it" },
            thumbnailUrl = cleanUrl(TikTokJsonReader.str(post, "thumbnail")),
            variants = variants.values.toList(), isCollection = gallery.size > 1,
            limitations = listOf("Only media URLs exposed by public Reddit post JSON are used.", "Some Reddit DASH video URLs may not include a separate audio track.")
        )
    }
    private fun cleanUrl(raw: String?): String? {
        if (raw.isNullOrBlank() || raw == "self" || raw == "default") return null
        val decoded = Parser.unescapeEntities(raw, false).replace("&amp;", "&")
        val parsed = decoded.toHttpUrlOrNull() ?: return null
        return parsed.toString().takeIf { parsed.scheme == "https" }
    }
}
