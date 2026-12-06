package com.mori.downloader;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.net.InetAddress;

import org.junit.Test;

public class PublicInternetDnsTest {
    private InetAddress ip(int... octets) throws Exception {
        byte[] bytes = new byte[octets.length];
        for (int i = 0; i < octets.length; i++) bytes[i] = (byte) octets[i];
        return InetAddress.getByAddress(bytes);
    }

    @Test
    public void allowsPublicIpv4() throws Exception {
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(8, 8, 8, 8)));
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(1, 1, 1, 1)));
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(192, 0, 1, 1)));
    }

    @Test
    public void blocksPrivateAndLocalIpv4Ranges() throws Exception {
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(0, 0, 0, 0)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(127, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(10, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(172, 16, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(192, 168, 1, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(169, 254, 169, 254)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(100, 64, 0, 1)));
    }

    @Test
    public void blocksReservedIpv4Ranges() throws Exception {
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(192, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(192, 0, 2, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(192, 88, 99, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(198, 51, 100, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(198, 18, 0, 1)));
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(192, 1, 1, 1)));
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(198, 51, 101, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(203, 0, 113, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(224, 0, 0, 1)));
    }

    @Test
    public void allowsGlobalUnicastIpv6AndBlocksSpecialPurposeIpv6() throws Exception {
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(
                0x20, 0x01, 0x48, 0x60, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x88)));
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(
                0x3f, 0xf0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertTrue(PublicInternetDns.isPublicInternetAddress(ip(
                0x3f, 0xff, 0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0xfc, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0xfe, 0x80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x20, 0x01, 0x0d, 0xb8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x20, 0x01, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x20, 0x01, 0, 0x10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x20, 0x01, 0, 0x20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x20, 0x02, 8, 8, 8, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x3f, 0xff, 0x00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x3f, 0xff, 0x0f, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x00, 0x64, 0xff, 0x9b, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x01, 0x00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0x5f, 0x00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)));
    }

    @Test
    public void blocksIpv4MappedPrivateIpv6() throws Exception {
        assertFalse(PublicInternetDns.isPublicInternetAddress(ip(
                0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 127, 0, 0, 1)));
    }
}
