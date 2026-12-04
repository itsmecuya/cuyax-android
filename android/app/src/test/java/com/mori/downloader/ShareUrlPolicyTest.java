package com.mori.downloader;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class ShareUrlPolicyTest {
    @Test
    public void extractsExplicitHttpAndHttpsUrlsFromSharedText() {
        assertEquals("https://example.com/video?id=7",
                ShareUrlPolicy.extractFirstHttpUrl("Check this: https://example.com/video?id=7"));
        assertEquals("http://example.org/path",
                ShareUrlPolicy.extractFirstHttpUrl("http://example.org/path."));
    }

    @Test
    public void rejectsPlainTextAndUnsupportedSchemes() {
        assertNull(ShareUrlPolicy.extractFirstHttpUrl("just a title, not a URL"));
        assertNull(ShareUrlPolicy.extractFirstHttpUrl("javascript:alert(1)"));
        assertNull(ShareUrlPolicy.extractFirstHttpUrl("file:///sdcard/private.txt"));
    }

    @Test
    public void rejectsMalformedOrCredentialBearingUrls() {
        assertFalse(ShareUrlPolicy.isValidHttpUrl("https:///missing-host"));
        assertFalse(ShareUrlPolicy.isValidHttpUrl("https://user:pass@example.com/path"));
        assertFalse(ShareUrlPolicy.isValidHttpUrl("https://example.com:99999/path"));
        assertFalse(ShareUrlPolicy.isValidHttpUrl("https://example.com/space here"));
    }

    @Test
    public void ignoresInvalidCandidateAndFindsNextExplicitUrl() {
        assertEquals("https://safe.example/path",
                ShareUrlPolicy.extractFirstHttpUrl(
                        "broken https://user:pass@bad.example/ then https://safe.example/path"));
    }
}
