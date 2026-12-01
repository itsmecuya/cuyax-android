package com.cuyax.app.scraper.platform.reddit

import okhttp3.HttpUrl.Companion.toHttpUrlOrNull

data class RedditUrlResult(val isValid: Boolean, val normalizedUrl: String? = null, val isShortlink: Boolean = false, val rejectionReason: String? = null)

object RedditUrlParser {
    private val domains = setOf("reddit.com", "www.reddit.com", "old.reddit.com", "redd.it", "www.redd.it")
    fun inspect(rawUrl: String): RedditUrlResult {
        val parsed = rawUrl.trim().toHttpUrlOrNull() ?: return RedditUrlResult(false, rejectionReason = "Enter a valid Reddit post URL.")
        if (parsed.host.lowercase() !in domains) return RedditUrlResult(false, rejectionReason = "URL is not hosted on an official Reddit domain.")
        if (parsed.host.endsWith("redd.it")) {
            if (parsed.encodedPath.trim('/').isBlank()) return RedditUrlResult(false, rejectionReason = "Reddit shortlink does not contain a post ID.")
            return RedditUrlResult(true, parsed.newBuilder().scheme("https").build().toString(), true)
        }
        val segments = parsed.pathSegments
        val i = segments.indexOf("comments")
        val id = segments.getOrNull(i + 1)
        if (i < 0 || id.isNullOrBlank() || !id.matches(Regex("[a-zA-Z0-9]+"))) {
            return RedditUrlResult(false, rejectionReason = "Only individual public Reddit post URLs are supported.")
        }
        val canonical = parsed.newBuilder().scheme("https").host("www.reddit.com").encodedPath("/comments/$id/").query(null).fragment(null).build().toString()
        return RedditUrlResult(true, canonical)
    }
    fun jsonEndpoint(postUrl: String): String? {
        val parsed = inspect(postUrl)
        if (!parsed.isValid || parsed.isShortlink) return null
        return parsed.normalizedUrl?.trimEnd('/')?.plus(".json?raw_json=1")
    }
}
