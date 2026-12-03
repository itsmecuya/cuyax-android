package com.mori.downloader;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/**
 * Keeps the bridge-bearing share WebView on its packaged local page.
 * External links may leave the WebView only after a direct user gesture.
 */
final class ShareWebViewNavigationPolicy {
    enum Decision { ALLOW_LOCAL, OPEN_EXTERNAL, BLOCK }

    private static final String LOCAL_SHARE_PATH = "/android_asset/public/share.html";

    private ShareWebViewNavigationPolicy() {}

    static Decision decide(String rawUrl, boolean mainFrame, boolean userGesture, boolean redirect) {
        if (!mainFrame || rawUrl == null || rawUrl.isEmpty()) return Decision.BLOCK;
        final URI uri;
        try {
            uri = new URI(rawUrl);
        } catch (URISyntaxException | IllegalArgumentException invalid) {
            return Decision.BLOCK;
        }

        String scheme = uri.getScheme();
        if (scheme == null) return Decision.BLOCK;
        scheme = scheme.toLowerCase(Locale.ROOT);

        if ("about".equals(scheme) && "blank".equalsIgnoreCase(uri.getSchemeSpecificPart())) {
            return Decision.ALLOW_LOCAL;
        }

        if ("file".equals(scheme)
                && uri.getRawAuthority() == null
                && LOCAL_SHARE_PATH.equals(uri.getRawPath())
                && uri.getRawQuery() == null) {
            return Decision.ALLOW_LOCAL;
        }

        if (("http".equals(scheme) || "https".equals(scheme))
                && userGesture && !redirect && uri.getHost() != null) {
            return Decision.OPEN_EXTERNAL;
        }
        return Decision.BLOCK;
    }

    static boolean isTrustedSharePage(String rawUrl) {
        return decide(rawUrl, true, false, false) == Decision.ALLOW_LOCAL
                && rawUrl != null
                && rawUrl.startsWith("file:");
    }
}
