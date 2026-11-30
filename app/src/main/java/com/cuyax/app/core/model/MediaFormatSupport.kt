package com.cuyax.app.core.model

import java.util.Locale

enum class PlayableMediaKind {
    VIDEO,
    AUDIO,
    UNSUPPORTED
}

data class GalleryMediaItem(
    val id: String,
    val title: String,
    val uriString: String,
    val mimeType: String,
    val mediaKind: PlayableMediaKind,
    val category: GalleryCategory
)

object MediaFormatSupport {
    private val videoExtensions = setOf("mp4", "webm", "mov", "m4v", "mkv", "3gp", "ogv")
    private val audioExtensions = setOf("mp3", "m4a", "aac", "wav", "ogg", "opus", "flac", "weba")

    fun detectKind(nameOrUri: String, mimeType: String? = null): PlayableMediaKind {
        val normalizedMime = mimeType?.trim()?.lowercase(Locale.ROOT).orEmpty()
        if (normalizedMime.startsWith("video/")) {
            return PlayableMediaKind.VIDEO
        }
        if (normalizedMime.startsWith("audio/")) {
            return PlayableMediaKind.AUDIO
        }

        val clean = nameOrUri.substringBefore('?').substringBefore('#').trim().lowercase(Locale.ROOT)
        val fileName = clean.substringAfterLast('/')
        val ext = fileName.substringAfterLast('.', "")
        return when {
            ext in videoExtensions -> PlayableMediaKind.VIDEO
            ext in audioExtensions -> PlayableMediaKind.AUDIO
            else -> PlayableMediaKind.UNSUPPORTED
        }
    }

    fun formatDuration(millis: Long): String {
        if (millis <= 0L) return "0:00"
        val totalSeconds = millis / 1000L
        val hours = totalSeconds / 3600L
        val minutes = (totalSeconds % 3600L) / 60L
        val seconds = totalSeconds % 60L
        return if (hours > 0L) {
            String.format(Locale.US, "%d:%02d:%02d", hours, minutes, seconds)
        } else {
            String.format(Locale.US, "%d:%02d", minutes, seconds)
        }
    }
}
