package com.cuyax.app.scraper.platform.tiktok

import com.cuyax.app.scraper.contract.AudioMetadata
import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.MediaVariant
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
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
 * (`__UNIVERSAL_DATA_FOR_REHYDRATION__`, `SIGI_STATE`, `__NEXT_DATA__`, or OpenGraph tags)
 * and TikTok's official public oEmbed endpoint. Never invents fake media URLs or bypasses
 * verification walls.
 */
object TikTokMetadataParser {
    private val CHALLENGE_MARKERS = listOf(
        "captcha-verify",
        "verify-bar-box",
        "secsdk-captcha",
        "tt_captcha",
        "bytedance-captcha",
        "_wafchallengeid",
        "slardar-waf",
        "Please enable cookies"
    )

    private val UNIVERSAL_SCRIPT_REGEX = Regex(
        """<script[^>]*id=["']__UNIVERSAL_DATA_FOR_REHYDRATION__["'][^>]*>([\s\S]*?)</script>""",
        RegexOption.IGNORE_CASE
    )
    private val SIGI_SCRIPT_REGEX = Regex(
        """<script[^>]*id=["']SIGI_STATE["'][^>]*>([\s\S]*?)</script>""",
        RegexOption.IGNORE_CASE
    )
    private val NEXT_DATA_REGEX = Regex(
        """<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)</script>""",
        RegexOption.IGNORE_CASE
    )

    fun parseOEmbedJson(rawJson: String): TikTokOEmbedInfo? {
        val root = TikTokJsonReader.parseObject(cleanJsonScriptPayload(rawJson)) ?: return null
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
        oEmbedSupplement: TikTokOEmbedInfo? = null,
        trace: TikTokDiagnosticTrace? = null,
        expectedVideoId: String? = null
    ): ExtractionResult {
        if (html.isBlank()) {
            trace?.record(
                stage = TikTokParseStage.HTML_PARSE,
                urlOrHost = sourceUrl,
                outcome = "empty_html",
                errorCategory = "EmptyResult",
                detail = "Blank HTML response"
            )
            return ExtractionResult.Failure(
                ExtractionError.EmptyResult("tiktok", "TikTok returned an empty HTML response.")
            )
        }

        val matchedChallenge = CHALLENGE_MARKERS.firstOrNull { html.contains(it, ignoreCase = true) }
        if (matchedChallenge != null) {
            val supplementNote = oEmbedSupplement?.let { buildSupplementSuffix(it) }.orEmpty()
            trace?.record(
                stage = TikTokParseStage.HTML_PARSE,
                urlOrHost = sourceUrl,
                outcome = "challenge_detected",
                errorCategory = "RestrictedContent",
                detail = "marker=$matchedChallenge"
            )
            return ExtractionResult.Failure(
                ExtractionError.RestrictedContent(
                    "TikTok served a public anti-bot/CAPTCHA challenge ($matchedChallenge; not bypassed).$supplementNote"
                )
            )
        }

        val doc = Jsoup.parse(html, sourceUrl)
        val parseDiagnostics = mutableListOf<String>()

        // 1. __UNIVERSAL_DATA_FOR_REHYDRATION__ (supporting desktop webapp.video-detail and mobile webapp.reflow.video.detail)
        val universalJsonText = doc.getElementById("__UNIVERSAL_DATA_FOR_REHYDRATION__")?.data()
            ?.takeIf { it.isNotBlank() }
            ?: UNIVERSAL_SCRIPT_REGEX.find(html)?.groupValues?.getOrNull(1)

        if (!universalJsonText.isNullOrBlank()) {
            val cleanedUniversal = cleanJsonScriptPayload(universalJsonText)
            val root = TikTokJsonReader.parseObject(cleanedUniversal)
            if (root == null) {
                parseDiagnostics += "universal_json_parse_failed(len=${cleanedUniversal.length})"
            } else {
                val scope = TikTokJsonReader.obj(root, "__DEFAULT_SCOPE__")
                if (scope == null) {
                    parseDiagnostics += "universal_missing_default_scope"
                } else {
                    val candidateKeys = buildList {
                        add("webapp.video-detail")
                        add("webapp.reflow.video.detail")
                        scope.keys.forEach { key ->
                            if (key != "webapp.video-detail" && key != "webapp.reflow.video.detail") {
                                val node = scope[key]
                                if (TikTokJsonReader.obj(node, "itemInfo") != null ||
                                    TikTokJsonReader.obj(node, "itemStruct") != null
                                ) {
                                    add(key)
                                }
                            }
                        }
                    }

                    var nonZeroStatusMsg: String? = null
                    var nonZeroStatusCode: Int? = null
                    for (scopeKey in candidateKeys) {
                        val detailNode = TikTokJsonReader.obj(scope, scopeKey) ?: continue
                        val statusCode = TikTokJsonReader.int(detailNode, "statusCode") ?: 0
                        val itemInfo = TikTokJsonReader.obj(detailNode, "itemInfo")
                        val itemStruct = TikTokJsonReader.obj(itemInfo, "itemStruct")
                            ?: TikTokJsonReader.obj(detailNode, "itemStruct")

                        if (itemStruct != null && statusCode == 0) {
                            trace?.record(
                                stage = TikTokParseStage.HTML_PARSE,
                                urlOrHost = sourceUrl,
                                outcome = "universal_scope_matched",
                                detail = "key=$scopeKey"
                            )
                            return extractFromItemStruct(
                                itemStruct = itemStruct,
                                sourceUrl = sourceUrl,
                                oEmbedSupplement = oEmbedSupplement,
                                trace = trace
                            )
                        }

                        if (statusCode != 0) {
                            nonZeroStatusCode = statusCode
                            nonZeroStatusMsg = TikTokJsonReader.str(detailNode, "statusMsg")
                                ?.takeIf { it.isNotBlank() }
                            parseDiagnostics += "$scopeKey(statusCode=$statusCode)"
                        } else {
                            parseDiagnostics += "$scopeKey(missing_itemStruct)"
                        }
                    }

                    if (nonZeroStatusCode != null) {
                        val reason = describeTikTokStatus(nonZeroStatusCode, nonZeroStatusMsg, oEmbedSupplement)
                        trace?.record(
                            stage = TikTokParseStage.HTML_PARSE,
                            urlOrHost = sourceUrl,
                            outcome = "tiktok_status_error",
                            errorCategory = "RestrictedContent",
                            detail = "keyStatusCode=$nonZeroStatusCode"
                        )
                        return ExtractionResult.Failure(
                            ExtractionError.RestrictedContent(reason)
                        )
                    }
                }
            }
        } else {
            parseDiagnostics += "no_universal_hydration_script"
        }

        // 2. SIGI_STATE fallback
        val sigiJsonText = doc.getElementById("SIGI_STATE")?.data()
            ?.takeIf { it.isNotBlank() }
            ?: SIGI_SCRIPT_REGEX.find(html)?.groupValues?.getOrNull(1)
        if (!sigiJsonText.isNullOrBlank()) {
            val sigiRoot = TikTokJsonReader.parseObject(cleanJsonScriptPayload(sigiJsonText))
            val itemModule = TikTokJsonReader.obj(sigiRoot, "ItemModule")
            val matchedItem = if (expectedVideoId != null) {
                (itemModule?.get(expectedVideoId) as? Map<*, *>)
                    ?: (itemModule?.values?.firstOrNull() as? Map<*, *>)
            } else {
                itemModule?.values?.firstOrNull() as? Map<*, *>
            }
            if (matchedItem != null) {
                trace?.record(
                    stage = TikTokParseStage.HTML_PARSE,
                    urlOrHost = sourceUrl,
                    outcome = "sigi_state_matched"
                )
                return extractFromItemStruct(
                    itemStruct = matchedItem,
                    sourceUrl = sourceUrl,
                    oEmbedSupplement = oEmbedSupplement,
                    trace = trace
                )
            } else {
                parseDiagnostics += "sigi_present_without_itemModule"
            }
        }

        // 3. __NEXT_DATA__ fallback
        val nextJsonText = doc.getElementById("__NEXT_DATA__")?.data()
            ?.takeIf { it.isNotBlank() }
            ?: NEXT_DATA_REGEX.find(html)?.groupValues?.getOrNull(1)
        if (!nextJsonText.isNullOrBlank()) {
            val nextRoot = TikTokJsonReader.parseObject(cleanJsonScriptPayload(nextJsonText))
            val props = TikTokJsonReader.obj(nextRoot, "props")
            val pageProps = TikTokJsonReader.obj(props, "pageProps")
            val itemInfo = TikTokJsonReader.obj(pageProps, "itemInfo")
            val nextItemStruct = TikTokJsonReader.obj(itemInfo, "itemStruct")
                ?: TikTokJsonReader.obj(pageProps, "itemStruct")
            if (nextItemStruct != null) {
                trace?.record(
                    stage = TikTokParseStage.HTML_PARSE,
                    urlOrHost = sourceUrl,
                    outcome = "next_data_matched"
                )
                return extractFromItemStruct(
                    itemStruct = nextItemStruct,
                    sourceUrl = sourceUrl,
                    oEmbedSupplement = oEmbedSupplement,
                    trace = trace
                )
            }
            parseDiagnostics += "next_data_without_itemStruct"
        }

        // 4. OpenGraph / meta tag fallback (only if real og:video media URL exists).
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
            trace?.record(
                stage = TikTokParseStage.HTML_PARSE,
                urlOrHost = sourceUrl,
                outcome = "opengraph_video_matched"
            )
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

        val isMinimalJsShell = html.length < 4096 &&
            parseDiagnostics.contains("no_universal_hydration_script") &&
            (html.contains("<noscript", ignoreCase = true) || !html.contains("og:title", ignoreCase = true))

        val diagNote = parseDiagnostics.joinToString(", ").ifBlank { "no_stream_fields" }
        trace?.record(
            stage = TikTokParseStage.HTML_PARSE,
            urlOrHost = sourceUrl,
            outcome = if (isMinimalJsShell) "js_shell_no_ssr" else "no_media_variants",
            errorCategory = "EmptyResult",
            detail = "htmlLen=${html.length}; $diagNote"
        )

        val metaDesc = oEmbedSupplement ?: if (ogTitle != null || ogThumb != null) {
            TikTokOEmbedInfo(title = ogTitle ?: ogDesc, authorName = null, authorUrl = null, thumbnailUrl = ogThumb)
        } else {
            null
        }

        val reason = when {
            metaDesc != null ->
                "TikTok public metadata resolved${buildSupplementSuffix(metaDesc)}, but no directly accessible video/image stream URL was exposed ($diagNote)."
            isMinimalJsShell ->
                "TikTok returned a lightweight JS shell without server-rendered post metadata ($diagNote)."
            else ->
                "No downloadable public TikTok media metadata was found on this page ($diagNote)."
        }
        return ExtractionResult.Failure(ExtractionError.EmptyResult("tiktok", reason))
    }

    private fun extractFromItemStruct(
        itemStruct: Any,
        sourceUrl: String,
        oEmbedSupplement: TikTokOEmbedInfo?,
        trace: TikTokDiagnosticTrace?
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

        val videoVariants = mutableListOf<MediaVariant>()
        val otherVariants = mutableListOf<MediaVariant>()
        val seenUrls = mutableSetOf<String>()
        var droppedInvalidUrlCount = 0

        // 1. Check photo carousel (imagePost) if present.
        val imagePost = TikTokJsonReader.obj(itemStruct, "imagePost")
        val imagesList = TikTokJsonReader.arr(imagePost, "images").orEmpty()
        var isCollection = false
        if (imagesList.isNotEmpty()) {
            isCollection = imagesList.size > 1
            imagesList.forEachIndexed { idx, imgEntry ->
                val imageUrlContainer = TikTokJsonReader.obj(imgEntry, "imageURL")
                    ?: TikTokJsonReader.obj(imgEntry, "displayImage")
                val rawUrls = extractRawUrlStrings(imageUrlContainer)
                val validUrl = rawUrls.firstNotNullOfOrNull { cleanHttpUrl(it) }
                if (validUrl == null && rawUrls.isNotEmpty()) {
                    droppedInvalidUrlCount++
                }
                if (validUrl != null && seenUrls.add(validUrl)) {
                    val mime = if (validUrl.contains(".webp", ignoreCase = true)) "image/webp" else "image/jpeg"
                    otherVariants += MediaVariant(
                        id = "tiktok-img-${idx + 1}",
                        kind = MediaKind.IMAGE,
                        url = validUrl,
                        mimeType = mime,
                        qualityLabel = "Slide ${idx + 1}"
                    )
                }
            }
        }

        // 2. Check bitrateInfo streams (highest quality first).
        val bitrateInfo = TikTokJsonReader.arr(videoObj, "bitrateInfo").orEmpty()
        bitrateInfo.forEachIndexed { idx, entry ->
            val playAddrNode = (entry as? Map<*, *>)?.let { map ->
                map["PlayAddr"] ?: map["playAddr"]
            }
            val rawUrls = extractRawUrlStrings(playAddrNode)
            val streamUrl = rawUrls.firstNotNullOfOrNull { cleanHttpUrl(it) }
            if (streamUrl == null && rawUrls.isNotEmpty()) {
                droppedInvalidUrlCount++
            }
            if (streamUrl != null && seenUrls.add(streamUrl)) {
                val width = TikTokJsonReader.int(playAddrNode, "Width")
                    ?: TikTokJsonReader.int(playAddrNode, "width")
                    ?: TikTokJsonReader.int(videoObj, "width")
                val height = TikTokJsonReader.int(playAddrNode, "Height")
                    ?: TikTokJsonReader.int(playAddrNode, "height")
                    ?: TikTokJsonReader.int(videoObj, "height")
                val dataSize = TikTokJsonReader.long(playAddrNode, "DataSize")
                    ?: TikTokJsonReader.long(playAddrNode, "dataSize")
                val bitrateBps = TikTokJsonReader.long(entry, "Bitrate")
                    ?: TikTokJsonReader.long(entry, "bitrate")
                val gearName = TikTokJsonReader.str(entry, "GearName")
                    ?: TikTokJsonReader.str(entry, "gearName")
                val qualityLabel = buildQualityLabel(height, gearName, idx)

                videoVariants += MediaVariant(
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

        // 3. Fallback to playAddr / downloadAddr fields (supports both String and Object UrlList).
        if (videoVariants.isEmpty() && videoObj != null) {
            val width = TikTokJsonReader.int(videoObj, "width")
            val height = TikTokJsonReader.int(videoObj, "height")
            val primaryLabel = height?.let { "${it}p" } ?: "Standard"

            val playRaw = (videoObj["playAddr"] ?: videoObj["PlayAddr"])
            val playUrl = extractRawUrlStrings(playRaw).firstNotNullOfOrNull { cleanHttpUrl(it) }
            if (playUrl != null && seenUrls.add(playUrl)) {
                videoVariants += MediaVariant(
                    id = "tiktok-play",
                    kind = MediaKind.VIDEO,
                    url = playUrl,
                    mimeType = "video/mp4",
                    qualityLabel = primaryLabel,
                    widthPx = width,
                    heightPx = height,
                    estimatedSizeBytes = TikTokJsonReader.long(playRaw, "DataSize")
                        ?: TikTokJsonReader.long(playRaw, "dataSize")
                )
            }

            val dlRaw = (videoObj["downloadAddr"] ?: videoObj["DownloadAddr"])
            val downloadUrl = extractRawUrlStrings(dlRaw).firstNotNullOfOrNull { cleanHttpUrl(it) }
            if (downloadUrl != null && seenUrls.add(downloadUrl)) {
                videoVariants += MediaVariant(
                    id = "tiktok-download",
                    kind = MediaKind.VIDEO,
                    url = downloadUrl,
                    mimeType = "video/mp4",
                    qualityLabel = "$primaryLabel (Download)",
                    widthPx = width,
                    heightPx = height,
                    estimatedSizeBytes = TikTokJsonReader.long(dlRaw, "DataSize")
                        ?: TikTokJsonReader.long(dlRaw, "dataSize")
                )
            }
        }

        // Sort video variants highest resolution / highest bitrate first.
        val sortedVideos = videoVariants.sortedWith(
            compareByDescending<MediaVariant> { it.heightPx ?: 0 }
                .thenByDescending { it.bitrateKbps ?: 0 }
        )

        // 4. Optional audio track if music.playUrl exists (String or Object UrlList).
        val musicObj = TikTokJsonReader.obj(itemStruct, "music")
        val musicTitle = TikTokJsonReader.str(musicObj, "title")?.trim()?.takeIf { it.isNotEmpty() }
        val musicAuthor = TikTokJsonReader.str(musicObj, "authorName")?.trim()?.takeIf { it.isNotEmpty() }
        val musicDuration = TikTokJsonReader.int(musicObj, "duration")
        val musicPlayNode = musicObj?.get("playUrl") ?: musicObj?.get("playAddr")
        val musicPlayUrl = extractRawUrlStrings(musicPlayNode).firstNotNullOfOrNull { cleanHttpUrl(it) }
        if (musicPlayUrl != null && seenUrls.add(musicPlayUrl)) {
            otherVariants += MediaVariant(
                id = "tiktok-audio",
                kind = MediaKind.AUDIO,
                url = musicPlayUrl,
                mimeType = "audio/mpeg",
                qualityLabel = musicTitle ?: "Audio Track"
            )
        }

        val variants = sortedVideos + otherVariants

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
            trace?.record(
                stage = TikTokParseStage.VARIANT_VALIDATION,
                urlOrHost = sourceUrl,
                outcome = "no_valid_variants",
                errorCategory = "EmptyResult",
                detail = "droppedInvalid=$droppedInvalidUrlCount"
            )
            return ExtractionResult.Failure(
                ExtractionError.EmptyResult(
                    platformId = "tiktok",
                    reason = "Public metadata retrieved${buildSupplementSuffix(detail)}, but no direct downloadable video/image/audio URLs were exposed."
                )
            )
        }

        trace?.record(
            stage = TikTokParseStage.VARIANT_VALIDATION,
            urlOrHost = sourceUrl,
            outcome = "variants_ready",
            detail = "video=${sortedVideos.size},other=${otherVariants.size},dropped=$droppedInvalidUrlCount"
        )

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

    private fun extractRawUrlStrings(node: Any?): List<String> {
        if (node == null) return emptyList()
        if (node is String) return listOf(node)
        val map = node as? Map<*, *> ?: return emptyList()
        val results = mutableListOf<String>()
        listOf("UrlList", "urlList", "url_list").forEach { listKey ->
            val arr = map[listKey] as? List<*>
            arr?.forEach { entry ->
                (entry as? String)?.let { results += it }
            }
        }
        listOf("url", "Url", "mainUrl", "backupUrl").forEach { strKey ->
            (map[strKey] as? String)?.let { results += it }
        }
        return results
    }

    private fun cleanJsonScriptPayload(raw: String): String {
        return raw.trim()
            .removePrefix("\uFEFF")
            .removePrefix("<!--")
            .removeSuffix("-->")
            .trim()
            .removeSuffix(";")
            .trim()
    }

    private fun describeTikTokStatus(
        statusCode: Int,
        statusMsg: String?,
        oEmbedSupplement: TikTokOEmbedInfo?
    ): String {
        val base = when (statusCode) {
            10204 -> "TikTok post not found or removed (statusCode=10204)."
            10216, 10222 -> "TikTok post is private or restricted (statusCode=$statusCode)."
            10221 -> "TikTok post is unavailable in this region or removed (statusCode=10221)."
            else -> statusMsg ?: "TikTok post unavailable or restricted (statusCode=$statusCode)."
        }
        val suffix = oEmbedSupplement?.let { buildSupplementSuffix(it) }.orEmpty()
        return "$base$suffix"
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

    fun cleanHttpUrl(raw: String?): String? {
        val trimmed = raw?.trim()?.takeIf { it.isNotEmpty() } ?: return null
        val httpUrl = trimmed.toHttpUrlOrNull()
        if (httpUrl != null) {
            val scheme = httpUrl.scheme.lowercase()
            if ((scheme == "http" || scheme == "https") && httpUrl.host.isNotBlank()) {
                return httpUrl.toString()
            }
            return null
        }
        val uri = runCatching { URI(trimmed) }.getOrNull() ?: return null
        val scheme = uri.scheme?.lowercase()
        if (scheme != "http" && scheme != "https") return null
        if (uri.host.isNullOrBlank()) return null
        return uri.toASCIIString()
    }
}
