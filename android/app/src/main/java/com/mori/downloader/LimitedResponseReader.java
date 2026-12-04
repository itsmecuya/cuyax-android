package com.mori.downloader;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** Reads small HTTP bridge responses without allowing unbounded memory use. */
final class LimitedResponseReader {
    static final int MAX_RESPONSE_BYTES = 16 * 1024 * 1024;
    private static final int BUFFER_SIZE = 8192;

    private LimitedResponseReader() {}

    static byte[] read(InputStream input) throws IOException {
        return read(input, MAX_RESPONSE_BYTES);
    }

    static byte[] read(InputStream input, int maxBytes) throws IOException {
        if (input == null) throw new IOException("Response stream is unavailable");
        if (maxBytes < 0) throw new IllegalArgumentException("maxBytes must not be negative");
        ByteArrayOutputStream output = new ByteArrayOutputStream(Math.min(maxBytes, BUFFER_SIZE));
        byte[] buffer = new byte[BUFFER_SIZE];
        int total = 0;
        int count;
        while ((count = input.read(buffer)) != -1) {
            if (count == 0) continue;
            if (count > maxBytes - total) throw new IOException("HTTP response exceeds " + maxBytes + " byte limit");
            output.write(buffer, 0, count);
            total += count;
        }
        return output.toByteArray();
    }
}
