package com.cuyax.app.core.download

import android.webkit.MimeTypeMap
import com.cuyax.app.core.model.FilenameTemplate
import java.net.URI
import java.net.URLDecoder
import java.util.Locale

data class DirectUrlProbeResult(
    val requestedUrl: String,
    val resolvedUrl: String,
    val suggestedFileName: String,
    val mimeType: String?,
    val contentLengthBytes: Long,
    val supportsRange: Boolean,
    val eTag: String?,
    val lastModified: String?,
    val httpStatusCode: Int
)

sealed interface ProbeOutcome {
    data class Success(val metadata: DirectUrlProbeResult) : ProbeOutcome
    data class Failure(
        val errorMessage: String,
        val statusCode: Int? = null,
        val isInvalidUrl: Boolean = false
    ) : ProbeOutcome
}

sealed interface TransferResult {
    data class Completed(
        val bytesDownloaded: Long,
        val totalBytes: Long,
        val mimeType: String?,
        val eTag: String?,
        val supportsRange: Boolean
    ) : TransferResult

    data class Failed(
        val errorMessage: String,
        val statusCode: Int? = null,
        val bytesDownloaded: Long = 0L,
        val totalBytes: Long = -1L,
        val supportsRange: Boolean = false,
        val eTag: String? = null,
        val isRetryable: Boolean = true
    ) : TransferResult

    data class Cancelled(
        val bytesDownloaded: Long,
        val totalBytes: Long,
        val supportsRange: Boolean,
        val eTag: String?
    ) : TransferResult
}

object DirectUrlMetadataParser {
    fun parseContentRangeTotal(contentRangeHeader: String?): Long? {
        if (contentRangeHeader.isNullOrBlank()) return null
        val slashPart = contentRangeHeader.substringAfter('/', "").trim()
        if (slashPart.isEmpty() || slashPart == "*") return null
        return slashPart.toLongOrNull()?.takeIf { it > 0L }
    }

    fun parseContentDispositionFilename(contentDisposition: String?): String? {
        if (contentDisposition.isNullOrBlank()) return null
        val extRegex = Regex("""filename\*\s*=\s*(?:[A-Za-z0-9_-]+'')?([^;]+)""", RegexOption.IGNORE_CASE)
        extRegex.find(contentDisposition)?.groupValues?.getOrNull(1)?.let { encoded ->
            val decoded = runCatching {
                URLDecoder.decode(encoded.trim().trim('"', '\''), "UTF-8")
            }.getOrNull()
            if (!decoded.isNullOrBlank()) return decoded
        }

        val stdRegex = Regex("""filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;]+)""", RegexOption.IGNORE_CASE)
        val match = stdRegex.find(contentDisposition) ?: return null
        val candidate = match.groupValues.drop(1).firstOrNull { it.isNotBlank() }?.trim()?.trim('"', '\'')
        return candidate?.takeIf { it.isNotBlank() }
    }

    fun resolveFilename(
        url: String,
        contentDisposition: String?,
        mimeType: String?
    ): String {
        val fromHeader = parseContentDispositionFilename(contentDisposition)
        val fromPath = runCatching {
            val rawPath = URI(url).path.orEmpty()
            val leaf = rawPath.substringAfterLast('/').trim()
            if (leaf.isNotBlank()) URLDecoder.decode(leaf, "UTF-8") else null
        }.getOrNull()

        val rawName = (fromHeader ?: fromPath).orEmpty().trim()
        val sanitized = sanitizeFileName(rawName)
        if (sanitized.contains('.')) {
            return sanitized
        }

        val cleanMime = mimeType?.substringBefore(';')?.trim()?.lowercase(Locale.ROOT)
        val extFromMime = cleanMime?.let { mime ->
            runCatching {
                MimeTypeMap.getSingleton()?.getExtensionFromMimeType(mime)
            }.getOrNull() ?: fallbackExtensionForMime(mime)
        }?.takeIf { it.isNotBlank() }

        return if (extFromMime != null) {
            "$sanitized.$extFromMime"
        } else {
            sanitized
        }
    }

    fun sanitizeFileName(rawName: String): String {
        val cleaned = rawName
            .substringAfterLast('/')
            .substringAfterLast('\\')
            .trim()
            .replace(Regex("[<>:\"/\\\\|?*\\u0000-\\u001F]"), "_")
            .replace(Regex("\\s+"), "_")
            .replace(Regex("_+"), "_")
            .trim('.', '_', ' ')
        return cleaned.ifEmpty { "cuyax_download_${System.currentTimeMillis()}" }
    }

    fun sanitizeUniquePartFileName(id: String, suggestedName: String): String {
        val safeId = FilenameTemplate.sanitizeSegment(id)
        val safeName = sanitizeFileName(suggestedName)
        return "${safeId}_${safeName}.part"
    }

    private fun fallbackExtensionForMime(mime: String): String? = when (mime) {
        "video/mp4" -> "mp4"
        "video/webm" -> "webm"
        "audio/mpeg" -> "mp3"
        "audio/wav", "audio/x-wav" -> "wav"
        "audio/mp4" -> "m4a"
        "image/jpeg" -> "jpg"
        "image/png" -> "png"
        "image/webp" -> "webp"
        "application/pdf" -> "pdf"
        "application/json" -> "json"
        "application/zip" -> "zip"
        "text/plain" -> "txt"
        "application/octet-stream" -> "bin"
        else -> null
    }
}
