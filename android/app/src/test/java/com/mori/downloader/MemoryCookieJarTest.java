package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import okhttp3.Cookie;
import okhttp3.HttpUrl;
import org.junit.Test;

public class MemoryCookieJarTest {
    private static final HttpUrl HTTPS_ACCOUNT =
            HttpUrl.get("https://example.com/account/login");
    private static final HttpUrl HTTPS_PUBLIC =
            HttpUrl.get("https://example.com/public");
    private static final HttpUrl HTTPS_ADMIN =
            HttpUrl.get("https://example.com/admin/panel");
    private static final HttpUrl HTTPS_SUBDOMAIN =
            HttpUrl.get("https://sub.example.com/account");
    private static final HttpUrl HTTP_ACCOUNT =
            HttpUrl.get("http://example.com/account/login");

    @Test
    public void onlyReturnsCookiesWhosePathsMatch() {
        MemoryCookieJar jar = new MemoryCookieJar();
        Cookie account = new Cookie.Builder()
                .name("session").value("account")
                .hostOnlyDomain("example.com").path("/account").build();
        jar.saveFromResponse(HTTPS_ACCOUNT, Collections.singletonList(account));

        assertEquals(1, jar.loadForRequest(HTTPS_ACCOUNT).size());
        assertTrue(jar.loadForRequest(HTTPS_PUBLIC).isEmpty());
    }

    @Test
    public void preservesSameNameCookiesOnDifferentPaths() {
        MemoryCookieJar jar = new MemoryCookieJar();
        Cookie root = new Cookie.Builder()
                .name("sid").value("root")
                .hostOnlyDomain("example.com").path("/").build();
        Cookie admin = new Cookie.Builder()
                .name("sid").value("admin")
                .hostOnlyDomain("example.com").path("/admin").build();
        jar.saveFromResponse(HTTPS_ACCOUNT, Collections.singletonList(root));
        jar.saveFromResponse(HTTPS_ADMIN, Collections.singletonList(admin));

        List<Cookie> adminCookies = jar.loadForRequest(HTTPS_ADMIN);
        assertEquals(2, adminCookies.size());
        assertTrue(adminCookies.stream().anyMatch(c -> "root".equals(c.value())));
        assertTrue(adminCookies.stream().anyMatch(c -> "admin".equals(c.value())));
        List<Cookie> publicCookies = jar.loadForRequest(HTTPS_PUBLIC);
        assertEquals(1, publicCookies.size());
        assertEquals("root", publicCookies.get(0).value());
    }

    @Test
    public void respectsHostOnlyAndDomainCookieScopes() {
        MemoryCookieJar jar = new MemoryCookieJar();
        Cookie hostOnly = new Cookie.Builder()
                .name("host").value("only")
                .hostOnlyDomain("example.com").path("/").build();
        Cookie domain = new Cookie.Builder()
                .name("domain").value("shared")
                .domain("example.com").path("/").build();
        jar.saveFromResponse(HTTPS_ACCOUNT, Arrays.asList(hostOnly, domain));

        List<Cookie> subdomainCookies = jar.loadForRequest(HTTPS_SUBDOMAIN);
        assertEquals(1, subdomainCookies.size());
        assertEquals("domain", subdomainCookies.get(0).name());
    }

    @Test
    public void doesNotSendSecureCookiesOverHttp() {
        MemoryCookieJar jar = new MemoryCookieJar();
        Cookie secure = new Cookie.Builder()
                .name("secure").value("secret")
                .hostOnlyDomain("example.com").path("/").secure().build();
        jar.saveFromResponse(HTTPS_ACCOUNT, Collections.singletonList(secure));

        assertEquals(1, jar.loadForRequest(HTTPS_ACCOUNT).size());
        assertTrue(jar.loadForRequest(HTTP_ACCOUNT).isEmpty());
    }

    @Test
    public void dropsExpiredCookies() {
        MemoryCookieJar jar = new MemoryCookieJar();
        Cookie expired = new Cookie.Builder()
                .name("old").value("stale")
                .hostOnlyDomain("example.com").path("/")
                .expiresAt(System.currentTimeMillis() - 1000L).build();
        jar.saveFromResponse(HTTPS_ACCOUNT, Collections.singletonList(expired));

        assertTrue(jar.loadForRequest(HTTPS_ACCOUNT).isEmpty());
    }

    @Test
    public void doesNotReturnCookiesForAnotherHost() {
        MemoryCookieJar jar = new MemoryCookieJar();
        Cookie cookie = new Cookie.Builder()
                .name("sid").value("value")
                .hostOnlyDomain("example.com").path("/").build();
        jar.saveFromResponse(HTTPS_ACCOUNT, Collections.singletonList(cookie));

        assertFalse(jar.loadForRequest(HttpUrl.get("https://other.example/account")).size() > 0);
    }
}
