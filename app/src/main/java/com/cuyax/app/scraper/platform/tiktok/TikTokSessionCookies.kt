package com.cuyax.app.scraper.platform.tiktok

import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap

/**
 * Ephemeral in-memory CookieJar shared between public TikTok page requests and
 * TikTok CDN transfers during the current app process.
 * - Never persists cookies to disk or Room database.
 * - Never logs cookie values.
 * - Only stores and forwards anonymous session cookies on official TikTok/CDN domains.
 */
class TikTokInMemoryCookieJar : CookieJar {
    private val store = ConcurrentHashMap<String, Cookie>()

    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        val host = url.host.lowercase(Locale.ROOT)
        if (!TikTokUrlParser.isTrustedTikTokMediaHost(host) && !TikTokUrlParser.isAllowedTikTokHost(host)) {
            return
        }
        val now = System.currentTimeMillis()
        cookies.forEach { cookie ->
            val key = "${cookie.domain.lowercase(Locale.ROOT)}|${cookie.path}|${cookie.name}"
            if (cookie.expiresAt < now) {
                store.remove(key)
            } else {
                store[key] = cookie
            }
        }
    }

    override fun loadForRequest(url: HttpUrl): List<Cookie> {
        val host = url.host.lowercase(Locale.ROOT)
        if (!TikTokUrlParser.isTrustedTikTokMediaHost(host) && !TikTokUrlParser.isAllowedTikTokHost(host)) {
            return emptyList()
        }
        val now = System.currentTimeMillis()
        val matched = LinkedHashMap<String, Cookie>()

        store.entries.removeIf { it.value.expiresAt < now }

        store.values.forEach { cookie ->
            if (cookie.matches(url)) {
                matched[cookie.name] = cookie
            } else if (
                TikTokUrlParser.isTrustedTikTokMediaHost(host) &&
                cookie.domain.lowercase(Locale.ROOT).trimStart('.') == "tiktok.com" &&
                cookie.name in ANONYMOUS_CDN_SESSION_COOKIES
            ) {
                // ByteDance CDN URLs on tiktokcdn* often validate anonymous ttwid/tt_chain_token
                // cookies issued on www.tiktok.com alongside Referer + matching User-Agent.
                if (!cookie.secure || url.isHttps) {
                    matched.putIfAbsent(cookie.name, cookie)
                }
            }
        }
        return matched.values.toList()
    }

    fun clear() {
        store.clear()
    }

    companion object {
        private val ANONYMOUS_CDN_SESSION_COOKIES = setOf(
            "ttwid",
            "tt_chain_token",
            "s_v_web_id",
            "tt_csrf_token"
        )
    }
}

object TikTokSessionCookies {
    val cookieJar: TikTokInMemoryCookieJar = TikTokInMemoryCookieJar()
}
