package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class ShareWebViewNavigationPolicyTest {
    @Test
    public void allowsOnlyPackagedSharePage() {
        assertEquals(ShareWebViewNavigationPolicy.Decision.ALLOW_LOCAL,
                ShareWebViewNavigationPolicy.decide(
                        "file:///android_asset/public/share.html", true, false, false));
        assertTrue(ShareWebViewNavigationPolicy.isTrustedSharePage(
                "file:///android_asset/public/share.html"));
    }

    @Test
    public void allowsAboutBlankForLocalWebViewCleanup() {
        assertEquals(ShareWebViewNavigationPolicy.Decision.ALLOW_LOCAL,
                ShareWebViewNavigationPolicy.decide("about:blank", true, false, false));
    }

    @Test
    public void opensUserClickedHttpLinksOutsidePrivilegedWebView() {
        assertEquals(ShareWebViewNavigationPolicy.Decision.OPEN_EXTERNAL,
                ShareWebViewNavigationPolicy.decide(
                        "https://example.com/path", true, true, false));
        assertEquals(ShareWebViewNavigationPolicy.Decision.OPEN_EXTERNAL,
                ShareWebViewNavigationPolicy.decide(
                        "http://example.com/path", true, true, false));
    }

    @Test
    public void blocksRedirectsAndScriptInitiatedExternalNavigation() {
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "https://example.com/path", true, false, false));
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "https://example.com/path", true, true, true));
    }

    @Test
    public void blocksSubframesAndNonHttpSchemes() {
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "https://example.com/frame", false, true, false));
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "intent://example", true, true, false));
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "javascript:alert(1)", true, true, false));
    }

    @Test
    public void rejectsOtherFilePagesAndQueryVariants() {
        assertFalse(ShareWebViewNavigationPolicy.isTrustedSharePage(
                "file:///android_asset/public/index.html"));
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "file:///android_asset/public/share.html?remote=1", true, false, false));
        assertEquals(ShareWebViewNavigationPolicy.Decision.BLOCK,
                ShareWebViewNavigationPolicy.decide(
                        "file:///android_asset/../private.html", true, false, false));
    }
}
