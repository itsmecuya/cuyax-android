package com.cuyax.app.scraper.platform.tiktok

import com.cuyax.app.scraper.contract.AudioMetadata
import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.MediaVariant
import org.jsoup.Jsoup
import java.net.URI

data class TikTokOEmbedInfo(
    val title: String?,
    val authorName: String?,
    val authorUrl: String?,
    val thumbnailUrl: String?
)

/**
 * Extracts real, publicly exposed metadata and media streams from TikTok public HTML
 * (`__UNIVERSAL_DATA_FOR_REHYDRATION__`, `SIGI_STATE`, or OpenGraph tags) and TikTok's
 * official public oEmbed endpoint. Never invents fake media URLs or bypasses verification walls.
 */
object TikTokMetadataParser {
    private val CHALLENGE_MARKERS = listOf(
        "captcha-verify",
        "verify-bar-box",
        "secsdk-captcha",
        "Please enable cookies"
    )

    fun parseOEmbedJson(rawJson: String): TikTokOEmbedInfo? {
        val root = TikTokJsonReader.parseObject(rawJson) ?: return null
        val title = TikTokJsonReader.str(root, "title")?.trim()?.takeIf { it.isNotEmpty() }
        val author = TikTokJsonReader.str(root, "author_name")?.trim()?.takeIf { it.isNotEmpty() }
        val authorUrl = TikTokJsonReader.str(root, "author_url")?.trim()?.takeIf { it.isNotEmpty() }
        val thumb = cleanHttpUrl(TikTokJsonReader.str(root, "thumbnail_url"))
        if (title == null && author == null && thumb == null) return null
        return TikTokOEmbedInfo(
            title = title,
            authorName = author,
            authorUrl = authorUrl,
            thumbnailUrl = thumb
        )
    }

    fun parseHtml(
        html: String,
        sourceUrl: String,
        oEmbedSupplement: TikTokOEmbedInfo? = null
    ): ExtractionResult {
        if (html.isBlank()) {
            return ExtractionResult.Failure(
                ExtractionError.EmptyResult("tiktok", "TikTok returned an empty HTML response.")
            )
        }

        if (CHALLENGE_MARKERS.any { html.contains(it, ignoreCase = true) }) {
            val supplementNote = oEmbedSupplement?.let { info ->
                buildSupplementSuffix(info)
            }.orEmpty()
            return ExtractionResult.Failure(
                ExtractionError.RestrictedContent(
                    "TikTok served a public anti-bot/CAPTCHA challenge (not bypassed).$supplementNote"
                )
            )
        }

        val doc = Jsoup.parse(html, sourceUrl)

        val universalJsonText = doc.getElementById("__UNIVERSAL_DATA_FOR_REHYDRATION__")?.data()
        if (!universalJsonText.isNullOrBlank()) {
            val root = TikTokJsonReader.parseObject(universalJsonText)
            val scope = TikTokJsonReader.obj(root, "__DEFAULT_SCOPE__")
            val videoDetail = TikTokJsonReader.obj(scope, "webapp.video-detail")
            val statusCode = TikTokJsonReader.int(videoDetail, "statusCode") ?: 0
            val itemInfo = TikTokJsonReader.obj(videoDetail, "itemInfo")
            val itemStruct = TikTokJsonReader.obj(itemInfo, "itemStruct")

            if (itemStruct != null && statusCode == 0) {
                return extractFromItemStruct(
                    itemStruct = itemStruct,
                    sourceUrl = sourceUrl,
                    oEmbedSupplement = oEmbedSupplement
                )
            }

            if (statusCode != 0) {
                val statusMsg = TikTokJsonReader.str(videoDetail, "statusMsg")
                    ?.takeIf { it.isNotBlank() }
                    ?: "Post unavailable or private (statusCode=$statusCode)"
                return ExtractionResult.Failure(
                    ExtractionError.RestrictedContent(statusMsg)
                )
            }
        }

        val sigiJsonText = doc.getElementById("SIGI_STATE")?.data()
        if (!sigiJsonText.isNullOrBlank()) {
            val sigiRoot = TikTokJsonReader.parseObject(sigiJsonText)
            val itemModule = TikTokJsonReader.obj(sigiRoot, "ItemModule")
            val firstItem = itemModule?.values?.firstOrNull() as? Map<*, *>
            if (firstItem != null) {
                return extractFromItemStruct(
                    itemStruct = firstItem,
                    sourceUrl = sourceUrl,
                    oEmbedSupplement = oEmbedSupplement
                )
            }
        }

        // OpenGraph / meta tag fallback (only if real og:video media URL exists).
        val ogTitle = doc.selectFirst("meta[property=og:title]")?.attr("content")?.trim()
            ?.takeIf { it.isNotEmpty() }
        val ogDesc = doc.selectFirst("meta[property=og:description]")?.attr("content")?.trim()
            ?.takeIf { it.isNotEmpty() }
        val ogThumb = cleanHttpUrl(doc.selectFirst("meta[property=og:image]")?.attr("content"))
        val ogVideo = cleanHttpUrl(
            doc.selectFirst("meta[property=og:video:secure_url]")?.attr("content")
                ?: doc.selectFirst("meta[property=og:video]")?.attr("content")
        )

        if (ogVideo != null) {
            return ExtractionResult.Success(
                platformId = "tiktok",
                sourceUrl = sourceUrl,
                title = oEmbedSupplement?.title ?: ogTitle ?: ogDesc ?: "TikTok Video",
                authorName = oEmbedSupplement?.authorName,
                thumbnailUrl = ogThumb ?: oEmbedSupplement?.thumbnailUrl,
                variants = listOf(
                    MediaVariant(
                        id = "tiktok-og-video",
                        kind = MediaKind.VIDEO,
                        url = ogVideo,
                        mimeType = "video/mp4",
                        qualityLabel = "Public Stream"
                    )
                ),
                limitations = listOf(
                    "Extracted from public OpenGraph tags; multi-bitrate streams unavailable."
                )
            )
        }

        val metaDesc = oEmbedSupplement ?: if (ogTitle != null || ogThumb != null) {
            TikTokOEmbedInfo(title = ogTitle ?: ogDesc, authorName = null, authorUrl = null, thumbnailUrl = ogThumb)
        } else {
            null
        }

        val reason = if (metaDesc != null) {
            "TikTok public metadata resolved${buildSupplementSuffix(metaDesc)}, but no directly accessible video/image stream URL was exposed on the public page."
        } else {
            "No downloadable public TikTok media metadata was found on this page."
        }
        return ExtractionResult.Failure(ExtractionError.EmptyResult("tiktok", reason))
    }

    private fun extractFromItemStruct(
        itemStruct: Any,
        sourceUrl: String,
        oEmbedSupplement: TikTokOEmbedInfo?
    ): ExtractionResult {
        val desc = TikTokJsonReader.str(itemStruct, "desc")?.trim()?.takeIf { it.isNotEmpty() }
        val authorObj = TikTokJsonReader.obj(itemStruct, "author")
        val uniqueId = TikTokJsonReader.str(authorObj, "uniqueId")?.trim()?.takeIf { it.isNotEmpty() }
        val nickname = TikTokJsonReader.str(authorObj, "nickname")?.trim()?.takeIf { it.isNotEmpty() }
        val formattedAuthor = when {
            nickname != null && uniqueId != null -> "$nickname (@$uniqueId)"
            uniqueId != null -> "@$uniqueId"
            nickname != null -> nickname
            else -> oEmbedSupplement?.authorName
        }

        val videoObj = TikTokJsonReader.obj(itemStruct, "video")
        val thumbnail = cleanHttpUrl(TikTokJsonReader.str(videoObj, "originCover"))
            ?: cleanHttpUrl(TikTokJsonReader.str(videoObj, "cover"))
            ?: cleanHttpUrl(TikTokJsonReader.str(videoObj, "dynamicCover"))
            ?: oEmbedSupplement?.thumbnailUrl

        val variants = mutableListOf<MediaVariant>()
        val seenUrls = mutableSetOf<String>()

        // 1. Check photo carousel (imagePost) if present.
        val imagePost = TikTokJsonReader.obj(itemStruct, "imagePost")
        val imagesList = TikTokJsonReader.arr(imagePost, "images").orEmpty()
        var isCollection = false
        if (imagesList.isNotEmpty()) {
            isCollection = imagesList.size > 1
            imagesList.forEachIndexed { idx, imgEntry ->
                val imageUrlContainer = TikTokJsonReader.obj(imgEntry, "imageURL")
                val urlList = TikTokJsonReader.arr(imageUrlContainer, "urlList").orEmpty()
                val firstImageUrl = urlList.firstNotNullOfOrNull { cleanHttpUrl(it as? String) }
                if (firstImageUrl != null && seenUrls.add(firstImageUrl)) {
                    variants += MediaVariant(
                        id = "tiktok-img-${idx + 1}",
                        kind = MediaKind.IMAGE,
                        url = firstImageUrl,
                        mimeType = "image/jpeg",
                        qualityLabel = "Slide ${idx + 1}"
                    )
                }
            }
        }

        // 2. Check bitrateInfo streams (highest quality first).
        val bitrateInfo = TikTokJsonReader.arr(videoObj, "bitrateInfo").orEmpty()
        bitrateInfo.forEachIndexed { idx, entry ->
            val playAddrObj = TikTokJsonReader.obj(entry, "PlayAddr")
            val urlList = TikTokJsonReader.arr(playAddrObj, "UrlList").orEmpty()
            val streamUrl = urlList.firstNotNullOfOrNull { cleanHttpUrl(it as? String) }
            if (streamUrl != null && seenUrls.add(streamUrl)) {
                val width = TikTokJsonReader.int(playAddrObj, "Width")
                    ?: TikTokJsonReader.int(videoObj, "width")
                val height = TikTokJsonReader.int(playAddrObj, "Height")
                    ?: TikTokJsonReader.int(videoObj, "height")
                val dataSize = TikTokJsonReader.long(playAddrObj, "DataSize")
                val bitrateBps = TikTokJsonReader.long(entry, "Bitrate")
                val gearName = TikTokJsonReader.str(entry, "GearName")
                val qualityLabel = buildQualityLabel(height, gearName, idx)

                variants += MediaVariant(
                    id = "tiktok-vid-$idx",
                    kind = MediaKind.VIDEO,
                    url = streamUrl,
                    mimeType = "video/mp4",
                    qualityLabel = qualityLabel,
                    widthPx = width,
                    heightPx = height,
                    bitrateKbps = bitrateBps?.div(1000L)?.toInt(),
                    estimatedSizeBytes = dataSize
                )
            }
        }

        // 3. Fallback to direct playAddr / downloadAddr fields if bitrateInfo had no usable URL.
        if (variants.none { it.kind == MediaKind.VIDEO } && videoObj != null) {
            val width = TikTokJsonReader.int(videoObj, "width")
            val height = TikTokJsonReader.int(videoObj, "height")
            val directPlay = cleanHttpUrl(TikTokJsonReader.str(videoObj, "playAddr"))
            val directDownload = cleanHttpUrl(TikTokJsonReader.str(videoObj, "downloadAddr"))
            val primaryLabel = height?.let { "${it}p" } ?: "Standard"

            if (directPlay != null && seenUrls.add(directPlay)) {
                variants += MediaVariant(
                    id = "tiktok-play",
                    kind = MediaKind.VIDEO,
                    url = directPlay,
                    mimeType = "video/mp4",
                    qualityLabel = primaryLabel,
                    widthPx = width,
                    heightPx = height
                )
            }
            if (directDownload != null && seenUrls.add(directDownload)) {
                variants += MediaVariant(
                    id = "tiktok-download",
                    kind = MediaKind.VIDEO,
                    url = directDownload,
                    mimeType = "video/mp4",
                    qualityLabel = "$primaryLabel (Download)"
                )
            }
        }

        // 4. Optional audio track if music.playUrl exists.
        val musicObj = TikTokJsonReader.obj(itemStruct, "music")
        val musicTitle = TikTokJsonReader.str(musicObj, "title")?.trim()?.takeIf { it.isNotEmpty() }
        val musicAuthor = TikTokJsonReader.str(musicObj, "authorName")?.trim()?.takeIf { it.isNotEmpty() }
        val musicDuration = TikTokJsonReader.int(musicObj, "duration")
        val musicPlayUrl = cleanHttpUrl(TikTokJsonReader.str(musicObj, "playUrl"))
        if (musicPlayUrl != null && seenUrls.add(musicPlayUrl)) {
            variants += MediaVariant(
                id = "tiktok-audio",
                kind = MediaKind.AUDIO,
                url = musicPlayUrl,
                mimeType = "audio/mpeg",
                qualityLabel = musicTitle ?: "Audio Track"
            )
        }

        val audioMetadata = if (musicTitle != null || musicAuthor != null || musicDuration != null) {
            AudioMetadata(
                title = musicTitle,
                artist = musicAuthor,
                durationSeconds = musicDuration
            )
        } else {
            null
        }

        val finalTitle = desc ?: oEmbedSupplement?.title ?: "TikTok Post"
        if (variants.isEmpty()) {
            val detail = TikTokOEmbedInfo(
                title = finalTitle,
                authorName = formattedAuthor,
                authorUrl = oEmbedSupplement?.authorUrl,
                thumbnailUrl = thumbnail
            )
            return ExtractionResult.Failure(
                ExtractionError.EmptyResult(
                    platformId = "tiktok",
                    reason = "Public metadata retrieved${buildSupplementSuffix(detail)}, but no direct downloadable video/audio URLs were exposed."
                )
            )
        }

        return ExtractionResult.Success(
            platformId = "tiktok",
            sourceUrl = sourceUrl,
            title = finalTitle,
            authorName = formattedAuthor,
            thumbnailUrl = thumbnail,
            variants = variants,
            audioMetadata = audioMetadata,
            isCollection = isCollection,
            limitations = listOf(
                "Public unauthenticated extraction; private posts and protected streams are never bypassed."
            )
        )
    }

    private fun buildQualityLabel(height: Int?, gearName: String?, index: Int): String {
        val resLabel = when {
            height != null && height > 0 -> "${height}p"
            else -> null
        }
        val cleanGear = gearName?.trim()?.takeIf { it.isNotEmpty() }
        return when {
            resLabel != null && cleanGear != null -> "$resLabel ($cleanGear)"
            resLabel != null -> resLabel
            cleanGear != null -> cleanGear
            else -> "Stream ${index + 1}"
        }
    }

    private fun buildSupplementSuffix(info: TikTokOEmbedInfo): String {
        val parts = listOfNotNull(
            info.authorName?.let { "by $it" },
            info.title?.let { "\"${it.take(60)}\"" }
        )
        return if (parts.isEmpty()) "" else " (${parts.joinToString(" — ")})"
    }

    private fun cleanHttpUrl(raw: String?): String? {
        val trimmed = raw?.trim()?.takeIf { it.isNotEmpty() } ?: return null
        val uri = runCatching { URI(trimmed) }.getOrNull() ?: return null
        val scheme = uri.scheme?.lowercase()
        if (scheme != "http" && scheme != "https") return null
        if (uri.host.isNullOrBlank()) return null
        return uri.toASCIIString()
    }
}
