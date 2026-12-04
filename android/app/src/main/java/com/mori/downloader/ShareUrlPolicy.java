package com.mori.downloader;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Extracts only explicit HTTP(S) links from text shared into the privileged share activity. */
final class ShareUrlPolicy {
    private static final Pattern URL_PATTERN =
            Pattern.compile("https?://[^\\s<>]+", Pattern.CASE_INSENSITIVE);

    private ShareUrlPolicy() {}

    static String extractFirstHttpUrl(String sharedText) {
        if (sharedText == null || sharedText.trim().isEmpty()) return null;
        Matcher matcher = URL_PATTERN.matcher(sharedText);
        while (matcher.find()) {
            String candidate = trimTrailingPunctuation(matcher.group());
            if (isValidHttpUrl(candidate)) return candidate;
        }
        return null;
    }

    static boolean isValidHttpUrl(String candidate) {
        if (candidate == null || candidate.isEmpty()) return false;
        try {
            URI uri = new URI(candidate);
            String scheme = uri.getScheme();
            if (scheme == null
                    || !("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                    || uri.getHost() == null
                    || uri.getRawUserInfo() != null
                    || uri.getPort() > 65535
                    || uri.getPort() == 0) {
                return false;
            }
            return true;
        } catch (URISyntaxException | IllegalArgumentException invalid) {
            return false;
        }
    }

    private static String trimTrailingPunctuation(String value) {
        int end = value.length();
        while (end > 0) {
            char last = value.charAt(end - 1);
            if (last == '.' || last == ',' || last == '!' || last == '?'
                    || last == ';' || last == ':' || last == ')' || last == ']'
                    || last == '}' || last == '"' || last == '\'') {
                end--;
            } else {
                break;
            }
        }
        return value.substring(0, end);
    }
}
