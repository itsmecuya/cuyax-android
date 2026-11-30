package com.cuyax.app.scraper.platform.tiktok

import java.net.URI
import java.util.Locale

enum class TikTokParseStage {
    URL_PARSE,
    SHORTLINK_RESOLVE,
    PAGE_FETCH,
    HTML_PARSE,
    MOBILE_FALLBACK_FETCH,
    OEMBED_FALLBACK,
    VARIANT_VALIDATION
}

data class TikTokDiagnosticEvent(
    val stage: TikTokParseStage,
    val host: String?,
    val httpStatus: Int? = null,
    val contentType: String? = null,
    val outcome: String,
    val errorCategory: String? = null,
    val detail: String? = null
)

class TikTokDiagnosticTrace {
    private val events = mutableListOf<TikTokDiagnosticEvent>()

    fun record(
        stage: TikTokParseStage,
        urlOrHost: String?,
        httpStatus: Int? = null,
        contentType: String? = null,
        outcome: String,
        errorCategory: String? = null,
        detail: String? = null
    ) {
        events += TikTokDiagnosticEvent(
            stage = stage,
            host = sanitizeHost(urlOrHost),
            httpStatus = httpStatus,
            contentType = contentType?.substringBefore(';')?.trim()?.takeIf { it.isNotEmpty() },
            outcome = outcome,
            errorCategory = errorCategory,
            detail = sanitizeDetail(detail)
        )
    }

    fun snapshot(): List<TikTokDiagnosticEvent> = events.toList()

    fun summaryLine(): String {
        if (events.isEmpty()) return "no-trace"
        return events.joinToString(" -> ") { ev ->
            buildString {
                append(ev.stage.name)
                append('(')
                append("host=").append(ev.host ?: "-")
                ev.httpStatus?.let { append(",http=").append(it) }
                ev.contentType?.let { append(",type=").append(it) }
                append(",outcome=").append(ev.outcome)
                ev.errorCategory?.let { append(",err=").append(it) }
                ev.detail?.let { append(",note=").append(it) }
                append(')')
            }
        }
    }

    fun emitToLog(logger: (String) -> Unit = TikTokDiagnosticLogger::logInfo) {
        logger("trace=${summaryLine()}")
    }

    companion object {
        fun sanitizeHost(urlOrHost: String?): String? {
            val raw = urlOrHost?.trim()?.takeIf { it.isNotEmpty() } ?: return null
            val parsedHost = if (raw.contains("://")) {
                runCatching { URI(raw).host }.getOrNull()
            } else {
                raw.substringBefore('/').substringBefore('?').substringBefore('#')
            }
            return parsedHost?.lowercase(Locale.ROOT)?.takeIf { it.isNotBlank() }
        }

        /**
         * Strips query strings, fragments, and common sensitive header/cookie patterns
         * so tokens, signed URLs, or cookies are never emitted in logs or UI messages.
         */
        fun sanitizeDetail(detail: String?): String? {
            val raw = detail?.trim()?.takeIf { it.isNotEmpty() } ?: return null
            return raw
                .replace(Regex("""(Cookie|Set-Cookie|Authorization)\s*[:=]\s*[^\s;,]+""", RegexOption.IGNORE_CASE), "$1=[REDACTED]")
                .replace(Regex("""https?://[^\s?]+(\?[^\s]+)""")) { m ->
                    m.value.substringBefore('?') + "?[REDACTED]"
                }
                .take(180)
        }
    }
}

object TikTokDiagnosticLogger {
    private const val TAG = "CUYAX_TikTok"

    fun logInfo(message: String) {
        val safe = TikTokDiagnosticTrace.sanitizeDetail(message) ?: return
        runCatching {
            val logClass = Class.forName("android.util.Log")
            val method = logClass.getMethod("i", String::class.java, String::class.java)
            method.invoke(null, TAG, safe)
        }
    }

    fun logWarning(message: String) {
        val safe = TikTokDiagnosticTrace.sanitizeDetail(message) ?: return
        runCatching {
            val logClass = Class.forName("android.util.Log")
            val method = logClass.getMethod("w", String::class.java, String::class.java)
            method.invoke(null, TAG, safe)
        }
    }
}
