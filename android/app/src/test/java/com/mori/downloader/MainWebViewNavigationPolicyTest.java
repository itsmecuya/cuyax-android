package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class MainWebViewNavigationPolicyTest {
    @Test
    public void allowsOnlyCapacitorLocalOrigin() {
        assertTrue(MainWebViewNavigationPolicy.isTrustedLocalUrl("https://localhost/"));
        assertTrue(MainWebViewNavigationPolicy.isTrustedLocalUrl("https://localhost/index.html"));
        assertFalse(MainWebViewNavigationPolicy.isTrustedLocalUrl("https://localhost.evil.example/"));
        assertFalse(MainWebViewNavigationPolicy.isTrustedLocalUrl("http://localhost/"));
        assertFalse(MainWebViewNavigationPolicy.isTrustedLocalUrl("https://127.0.0.1/"));
        assertFalse(MainWebViewNavigationPolicy.isTrustedLocalUrl("https://localhost:444/"));
        assertFalse(MainWebViewNavigationPolicy.isTrustedLocalUrl("https://user@localhost/"));
    }

    @Test
    public void externalTopLevelUserNavigationOpensOutsideWebView() {
        assertEquals(MainWebViewNavigationPolicy.Decision.OPEN_EXTERNAL,
                MainWebViewNavigationPolicy.decide("https://example.com/path", true, true, false));
    }

    @Test
    public void blocksExternalFramesRedirectsAndScriptInitiatedNavigation() {
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("https://example.com/frame", false, true, false));
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("https://example.com/redirect", true, true, true));
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("https://example.com/script", true, false, false));
    }

    @Test
    public void blocksDangerousAndMalformedSchemes() {
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("javascript:alert(1)", true, true, false));
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("file:///etc/passwd", true, true, false));
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("intent://example#Intent;scheme=https;end", true, true, false));
        assertEquals(MainWebViewNavigationPolicy.Decision.BLOCK,
                MainWebViewNavigationPolicy.decide("https://", true, true, false));
    }
}
