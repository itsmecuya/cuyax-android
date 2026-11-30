package com.cuyax.app.core.model

import java.io.ByteArrayOutputStream
import java.util.Locale
import kotlin.math.PI
import kotlin.math.roundToInt
import kotlin.math.sin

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
    val category: GalleryCategory,
    val sourceLabel: String = "Local device file",
    val sizeBytes: Long = 0L,
    val sizeLabel: String = "0 B",
    val addedAtMs: Long = System.currentTimeMillis(),
    val isSample: Boolean = false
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

    fun formatFileSize(bytes: Long): String {
        if (bytes <= 0L) return "0 B"
        val kb = 1024.0
        val mb = kb * 1024.0
        val gb = mb * 1024.0
        return when {
            bytes < kb -> "$bytes B"
            bytes < mb -> String.format(Locale.US, "%.1f KB", bytes / kb)
            bytes < gb -> String.format(Locale.US, "%.1f MB", bytes / mb)
            else -> String.format(Locale.US, "%.2f GB", bytes / gb)
        }
    }

    fun filterAndSort(
        items: List<GalleryMediaItem>,
        category: GalleryCategory,
        searchQuery: String,
        sortOrder: GallerySortOrder
    ): List<GalleryMediaItem> {
        val trimmedQuery = searchQuery.trim()
        val filtered = items.filter { item ->
            item.category == category && (
                trimmedQuery.isEmpty() ||
                    item.title.contains(trimmedQuery, ignoreCase = true) ||
                    item.sourceLabel.contains(trimmedQuery, ignoreCase = true)
                )
        }
        return when (sortOrder) {
            GallerySortOrder.NAME -> filtered.sortedBy { it.title.lowercase(Locale.ROOT) }
            GallerySortOrder.SIZE -> filtered.sortedByDescending { it.sizeBytes }
            GallerySortOrder.NEWEST -> filtered.sortedByDescending { it.addedAtMs }
        }
    }

    fun createOfflineWavBytes(
        durationSeconds: Double = 2.0,
        frequencyHz: Double = 440.0,
        sampleRate: Int = 22050
    ): ByteArray {
        val safeDuration = if (durationSeconds.isFinite() && durationSeconds > 0.0) durationSeconds else 1.0
        val sampleCount = (safeDuration * sampleRate).toInt().coerceAtLeast(1)
        val dataByteLength = sampleCount * 2
        val out = ByteArrayOutputStream(44 + dataByteLength)

        fun writeAscii(text: String) {
            out.write(text.toByteArray(Charsets.US_ASCII))
        }

        fun writeIntLe(value: Int) {
            out.write(value and 0xFF)
            out.write((value ushr 8) and 0xFF)
            out.write((value ushr 16) and 0xFF)
            out.write((value ushr 24) and 0xFF)
        }

        fun writeShortLe(value: Int) {
            out.write(value and 0xFF)
            out.write((value ushr 8) and 0xFF)
        }

        writeAscii("RIFF")
        writeIntLe(36 + dataByteLength)
        writeAscii("WAVE")
        writeAscii("fmt ")
        writeIntLe(16)
        writeShortLe(1) // Linear PCM
        writeShortLe(1) // Mono
        writeIntLe(sampleRate)
        writeIntLe(sampleRate * 2) // Byte rate
        writeShortLe(2) // Block align
        writeShortLe(16) // Bits per sample
        writeAscii("data")
        writeIntLe(dataByteLength)

        val fadeSamples = minOf((sampleRate * 0.08).toInt(), sampleCount / 4)
        for (i in 0 until sampleCount) {
            val t = i.toDouble() / sampleRate.toDouble()
            val envelope = when {
                fadeSamples > 0 && i < fadeSamples -> i.toDouble() / fadeSamples.toDouble()
                fadeSamples > 0 && i > sampleCount - fadeSamples -> (sampleCount - i).toDouble() / fadeSamples.toDouble()
                else -> 1.0
            }
            val harmonic = sin(2.0 * PI * frequencyHz * t) * 0.72 +
                sin(2.0 * PI * frequencyHz * 1.5 * t) * 0.28
            val pcm = (harmonic * 0.28 * envelope).coerceIn(-1.0, 1.0)
            val sample = (pcm * 32767.0).roundToInt().coerceIn(-32768, 32767)
            writeShortLe(sample)
        }

        return out.toByteArray()
    }
}
