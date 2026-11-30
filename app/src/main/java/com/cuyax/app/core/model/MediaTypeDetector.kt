package com.cuyax.app.core.model

enum class HistoryMediaType {
    VIDEO,
    IMAGE,
    AUDIO,
    DOCUMENT,
    LINK
}

object MediaTypeDetector {
    private val videoExtensions = setOf(
        ".mp4", ".mov", ".mkv", ".webm", ".avi", ".m4v", ".flv", ".ts", ".m3u8", ".mpd"
    )
    private val imageExtensions = setOf(
        ".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".bmp", ".svg", ".heic"
    )
    private val audioExtensions = setOf(
        ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".opus", ".wav", ".wma"
    )
    private val documentExtensions = setOf(
        ".pdf", ".json", ".txt", ".csv", ".md", ".xml", ".zip", ".rar", ".7z", ".epub", ".doc", ".docx"
    )

    fun infer(sourceUrl: String, platformName: String = ""): HistoryMediaType {
        val cleanUrl = sourceUrl.trim().lowercase()
            .substringBefore('#')
            .substringBefore('?')

        if (videoExtensions.any { cleanUrl.endsWith(it) }) return HistoryMediaType.VIDEO
        if (imageExtensions.any { cleanUrl.endsWith(it) }) return HistoryMediaType.IMAGE
        if (audioExtensions.any { cleanUrl.endsWith(it) }) return HistoryMediaType.AUDIO
        if (documentExtensions.any { cleanUrl.endsWith(it) }) return HistoryMediaType.DOCUMENT

        if (
            cleanUrl.contains("/video/") ||
            cleanUrl.contains("/videos/") ||
            cleanUrl.contains("/reel/") ||
            cleanUrl.contains("/reels/") ||
            cleanUrl.contains("/shorts/") ||
            cleanUrl.contains("/watch") ||
            cleanUrl.contains("/clip/")
        ) {
            return HistoryMediaType.VIDEO
        }

        if (
            cleanUrl.contains("/photo/") ||
            cleanUrl.contains("/photos/") ||
            cleanUrl.contains("/image/") ||
            cleanUrl.contains("/images/") ||
            cleanUrl.contains("/artworks/") ||
            cleanUrl.contains("/pin/")
        ) {
            return HistoryMediaType.IMAGE
        }

        if (
            cleanUrl.contains("/track/") ||
            cleanUrl.contains("/album/") ||
            cleanUrl.contains("/playlist/") ||
            cleanUrl.contains("/audio/") ||
            cleanUrl.contains("/podcast/") ||
            cleanUrl.contains("/episode/")
        ) {
            return HistoryMediaType.AUDIO
        }

        val platform = platformName.trim().lowercase()
        return when {
            platform.contains("tiktok") ||
                platform.contains("youtube") ||
                platform.contains("bilibili") ||
                platform.contains("douyin") -> HistoryMediaType.VIDEO
            platform.contains("pixiv") ||
                platform.contains("pinterest") -> HistoryMediaType.IMAGE
            platform.contains("spotify") ||
                platform.contains("apple music") ||
                platform.contains("bandcamp") -> HistoryMediaType.AUDIO
            platform.contains("terabox") -> HistoryMediaType.DOCUMENT
            else -> HistoryMediaType.LINK
        }
    }
}
