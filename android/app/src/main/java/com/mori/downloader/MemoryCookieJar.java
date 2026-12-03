package com.mori.downloader;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import okhttp3.Cookie;
import okhttp3.CookieJar;
import okhttp3.HttpUrl;

/**
 * In-memory OkHttp cookie storage shared by the main and share activities.
 *
 * Cookies are keyed by name + domain + path + host-only scope so cookies with
 * the same name on different paths are not overwritten. Every request applies
 * OkHttp's domain/path/Secure matching and drops expired entries.
 */
final class MemoryCookieJar implements CookieJar {
    private final Map<String, Cookie> cookies = new LinkedHashMap<>();

    @Override
    public synchronized void saveFromResponse(HttpUrl url, List<Cookie> received) {
        pruneExpired(System.currentTimeMillis());
        for (Cookie cookie : received) {
            if (!cookie.matches(url)) {
                continue;
            }
            String key = keyOf(cookie);
            if (cookie.expiresAt() <= System.currentTimeMillis()) {
                cookies.remove(key);
            } else {
                cookies.put(key, cookie);
            }
        }
    }

    @Override
    public synchronized List<Cookie> loadForRequest(HttpUrl url) {
        long now = System.currentTimeMillis();
        pruneExpired(now);
        List<Cookie> matching = new ArrayList<>();
        for (Cookie cookie : cookies.values()) {
            if (cookie.expiresAt() > now && cookie.matches(url)) {
                matching.add(cookie);
            }
        }
        return matching;
    }

    private void pruneExpired(long now) {
        Iterator<Cookie> iterator = cookies.values().iterator();
        while (iterator.hasNext()) {
            if (iterator.next().expiresAt() <= now) {
                iterator.remove();
            }
        }
    }

    private String keyOf(Cookie cookie) {
        return cookie.name() + "\n" + cookie.domain() + "\n" + cookie.path()
                + "\n" + cookie.hostOnly();
    }
}
