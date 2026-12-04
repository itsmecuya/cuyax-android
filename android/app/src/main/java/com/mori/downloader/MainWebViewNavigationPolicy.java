package com.mori.downloader;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/**
 * The main Capacitor WebView owns powerful JavaScript interfaces.
 * Keep it on the packaged localhost origin and send deliberate external
 * top-level navigations to the system browser instead.
 */
final class MainWebViewNavigationPolicy {
    enum Decision { ALLOW_LOCAL, OPEN_EXTERNAL, BLOCK }

    private MainWebViewNavigationPolicy() {}

    static Decision decide(String rawUrl, boolean mainFrame, boolean userGesture, boolean redirect) {
        if (rawUrl == null || rawUrl.isEmpty()) return Decision.BLOCK;
        final URI uri;
        try {
            uri = new URI(rawUrl);
        } catch (URISyntaxException | IllegalArgumentException invalid) {
            return Decision.BLOCK;
        }

        String scheme = uri.getScheme();
        if (scheme == null) return Decision.BLOCK;
        scheme = scheme.toLowerCase(Locale.ROOT);

        if ("https".equals(scheme)
                && "localhost".equalsIgnoreCase(uri.getHost())
                && uri.getRawUserInfo() == null
                && (uri.getPort() == -1 || uri.getPort() == 443)) {
            return Decision.ALLOW_LOCAL;
        }

        if (mainFrame && userGesture && !redirect
                && ("https".equals(scheme) || "http".equals(scheme))
                && uri.getHost() != null
                && uri.getRawUserInfo() == null) {
            return Decision.OPEN_EXTERNAL;
        }
        return Decision.BLOCK;
    }

    static boolean isTrustedLocalUrl(String rawUrl) {
        return decide(rawUrl, true, false, false) == Decision.ALLOW_LOCAL;
    }
}
