package com.cuyax.app.scraper.platform.tiktok

import java.net.URI
import java.util.Locale

enum class TikTokUrlKind {
    VIDEO,
    PHOTO_POST,
    SHORTLINK
}

data class TikTokParsedUrl(
    val isValid: Boolean,
    val normalizedUrl: String? = null,
    val host: String? = null,
    val kind: TikTokUrlKind? = null,
    val videoId: String? = null,
    val rejectionReason: String? = null
)

object TikTokUrlParser {
    private val STANDARD_HOSTS = setOf(
        "tiktok.com",
        "www.tiktok.com",
        "m.tiktok.com"
    )

    private val SHORTLINK_HOSTS = setOf(
        "vt.tiktok.com",
        "vm.tiktok.com"
    )

    private val OFFICIAL_CDN_OR_PAGE_SUFFIXES = setOf(
        "tiktok.com",
        "tiktokv.com",
        "tiktokcdn.com",
        "tiktokcdn-us.com"
    )

    private val VIDEO_PATH_REGEX = Regex("""^/@[^/]+/video/(\d+)(?:/.*)?$""")
    private val PHOTO_PATH_REGEX = Regex("""^/@[^/]+/photo/(\d+)(?:/.*)?$""")
    private val MOBILE_V_REGEX = Regex("""^/v/(\d+)(?:\.html)?/?$""")
    private val EMBED_REGEX = Regex("""^/embed/v2/(\d+)/?$""")
    private val T_SHORT_REGEX = Regex("""^/t/([A-Za-z0-9_-]{5,32})/?$""")
    private val SUBDOMAIN_SHORT_CODE_REGEX = Regex("""^/([A-Za-z0-9_-]{5,32})/?$""")

    fun isAllowedTikTokHost(rawHost: String?): Boolean {
        val host = rawHost?.trim()?.lowercase(Locale.ROOT) ?: return false
        return host in STANDARD_HOSTS || host in SHORTLINK_HOSTS
    }

    fun isTrustedTikTokMediaHost(rawHost: String?): Boolean {
        val host = rawHost?.trim()?.lowercase(Locale.ROOT) ?: return false
        return OFFICIAL_CDN_OR_PAGE_SUFFIXES.any { suffix ->
            host == suffix || host.endsWith(".$suffix")
        }
    }

    fun inspect(rawUrl: String): TikTokParsedUrl {
        val trimmed = rawUrl.trim()
        if (trimmed.isEmpty()) {
            return TikTokParsedUrl(isValid = false, rejectionReason = "Empty TikTok URL")
        }

        val uri = runCatching { URI(trimmed) }.getOrNull()
            ?: return TikTokParsedUrl(isValid = false, rejectionReason = "Malformed URL syntax")

        val scheme = uri.scheme?.lowercase(Locale.ROOT)
        if (scheme != "http" && scheme != "https") {
            return TikTokParsedUrl(
                isValid = false,
                rejectionReason = "Only http:// and https:// URLs are supported"
            )
        }

        val host = uri.host?.lowercase(Locale.ROOT)
            ?: return TikTokParsedUrl(isValid = false, rejectionReason = "Missing URL host")

        if (!isAllowedTikTokHost(host)) {
            return TikTokParsedUrl(
                isValid = false,
                host = host,
                rejectionReason = "Unsupported or non-official TikTok domain: $host"
            )
        }

        val path = uri.path?.trim().orEmpty()
        if (host in SHORTLINK_HOSTS) {
            val match = SUBDOMAIN_SHORT_CODE_REGEX.matchEntire(path)
                ?: return TikTokParsedUrl(
                    isValid = false,
                    host = host,
                    rejectionReason = "Invalid TikTok shortlink path"
                )
            val code = match.groupValues[1]
            return TikTokParsedUrl(
                isValid = true,
                normalizedUrl = "https://$host/$code",
                host = host,
                kind = TikTokUrlKind.SHORTLINK
            )
        }

        T_SHORT_REGEX.matchEntire(path)?.let { match ->
            val code = match.groupValues[1]
            return TikTokParsedUrl(
                isValid = true,
                normalizedUrl = "https://www.tiktok.com/t/$code",
                host = host,
                kind = TikTokUrlKind.SHORTLINK
            )
        }

        VIDEO_PATH_REGEX.matchEntire(path)?.let { match ->
            val id = match.groupValues[1]
            val cleanUri = URI("https", "www.tiktok.com", path.trimEnd('/'), null)
            return TikTokParsedUrl(
                isValid = true,
                normalizedUrl = cleanUri.toASCIIString(),
                host = host,
                kind = TikTokUrlKind.VIDEO,
                videoId = id
            )
        }

        PHOTO_PATH_REGEX.matchEntire(path)?.let { match ->
            val id = match.groupValues[1]
            val cleanUri = URI("https", "www.tiktok.com", path.trimEnd('/'), null)
            return TikTokParsedUrl(
                isValid = true,
                normalizedUrl = cleanUri.toASCIIString(),
                host = host,
                kind = TikTokUrlKind.PHOTO_POST,
                videoId = id
            )
        }

        (MOBILE_V_REGEX.matchEntire(path) ?: EMBED_REGEX.matchEntire(path))?.let { match ->
            val id = match.groupValues[1]
            val cleanUri = URI("https", "www.tiktok.com", path.trimEnd('/'), null)
            return TikTokParsedUrl(
                isValid = true,
                normalizedUrl = cleanUri.toASCIIString(),
                host = host,
                kind = TikTokUrlKind.VIDEO,
                videoId = id
            )
        }

        return TikTokParsedUrl(
            isValid = false,
            host = host,
            rejectionReason = "URL must point to a public TikTok video, photo post, or share link (e.g. /@user/video/<id> or vt.tiktok.com/<code>)."
        )
    }
}
