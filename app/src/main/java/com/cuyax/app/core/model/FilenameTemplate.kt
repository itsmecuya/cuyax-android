package com.cuyax.app.core.model

import java.util.Locale

data class FilenameTokens(
    val title: String,
    val platform: String,
    val quality: String,
    val id: String,
    val date: String,
    val ext: String
)

object FilenameTemplate {
    val templates: List<String> = listOf(
        "{title}_{quality}.{ext}",
        "{platform}_{id}_{quality}.{ext}",
        "{date}_{platform}_{title}.{ext}",
        "{title}.{ext}"
    )

    val folderOptions: List<String> = listOf(
        "Download/CUYAX",
        "Movies/CUYAX",
        "Music/CUYAX",
        "Documents/CUYAX"
    )

    fun sanitizeSegment(value: String): String {
        val cleaned = value
            .trim()
            .replace(Regex("[<>:\"/\\\\|?*\\u0000-\\u001F]"), "")
            .replace(Regex("\\s+"), "_")
            .replace(Regex("_+"), "_")
            .replace(Regex("^[._]+|[._]+$"), "")
        return cleaned.ifEmpty { "cuyax_media" }
    }

    fun format(template: String, tokens: FilenameTokens): String {
        val safeExt = sanitizeSegment(tokens.ext).lowercase(Locale.ROOT).ifEmpty { "mp4" }
        val rendered = template
            .replace("{title}", sanitizeSegment(tokens.title))
            .replace("{platform}", sanitizeSegment(tokens.platform))
            .replace("{quality}", sanitizeSegment(tokens.quality))
            .replace("{id}", sanitizeSegment(tokens.id))
            .replace("{date}", sanitizeSegment(tokens.date))
            .replace("{ext}", safeExt)

        return if (rendered.endsWith(".$safeExt")) rendered else "$rendered.$safeExt"
    }
}
