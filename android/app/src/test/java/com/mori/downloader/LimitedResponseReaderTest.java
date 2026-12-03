package com.mori.downloader;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.fail;

import java.io.ByteArrayInputStream;
import java.io.IOException;

import org.junit.Test;

public class LimitedResponseReaderTest {
    @Test
    public void acceptsResponseAtExactLimit() throws Exception {
        byte[] expected = new byte[32];
        for (int i = 0; i < expected.length; i++) expected[i] = (byte) i;
        assertArrayEquals(expected, LimitedResponseReader.read(new ByteArrayInputStream(expected), expected.length));
    }

    @Test
    public void rejectsResponseAboveLimit() throws Exception {
        byte[] input = new byte[33];
        try {
            LimitedResponseReader.read(new ByteArrayInputStream(input), 32);
            fail("Expected oversized response to be rejected");
        } catch (IOException expected) {
            assertEquals("HTTP response exceeds 32 byte limit", expected.getMessage());
        }
    }

    @Test
    public void acceptsEmptyResponse() throws Exception {
        assertArrayEquals(new byte[0], LimitedResponseReader.read(new ByteArrayInputStream(new byte[0])));
    }
}
