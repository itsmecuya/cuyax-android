package com.mori.downloader;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;

import okhttp3.Dns;

/**
 * Prevents the native scraper HTTP bridge from reaching loopback, private,
 * link-local, carrier-grade NAT, multicast, and IANA special-purpose ranges.
 * Every redirect is resolved through this policy as well.
 */
final class PublicInternetDns implements Dns {
    static final PublicInternetDns INSTANCE = new PublicInternetDns();

    private PublicInternetDns() {}

    @Override
    public List<InetAddress> lookup(String hostname) throws UnknownHostException {
        if (hostname == null || hostname.trim().isEmpty()) {
            throw new UnknownHostException("Empty host");
        }
        List<InetAddress> addresses = Dns.SYSTEM.lookup(hostname);
        if (addresses == null || addresses.isEmpty()) {
            throw new UnknownHostException("No address records");
        }
        for (InetAddress address : addresses) {
            if (!isPublicInternetAddress(address)) {
                throw new UnknownHostException("Blocked non-public network address");
            }
        }
        return addresses;
    }

    private static boolean matchesPrefix(byte[] bytes, int[] prefix, int prefixBits) {
        int fullBytes = prefixBits / 8;
        int remBits = prefixBits % 8;
        for (int i = 0; i < fullBytes; i++) {
            if ((bytes[i] & 0xff) != (prefix[i] & 0xff)) return false;
        }
        if (remBits > 0) {
            int mask = (0xff << (8 - remBits)) & 0xff;
            if ((bytes[fullBytes] & mask) != (prefix[fullBytes] & mask)) return false;
        }
        return true;
    }

    static boolean isPublicInternetAddress(InetAddress address) {
        if (address == null || address.isAnyLocalAddress() || address.isLoopbackAddress()
                || address.isLinkLocalAddress() || address.isSiteLocalAddress()
                || address.isMulticastAddress()) {
            return false;
        }

        byte[] bytes = address.getAddress();
        if (address instanceof Inet4Address) {
            int a = bytes[0] & 0xff;
            int b = bytes[1] & 0xff;
            int c = bytes[2] & 0xff;

            if (a == 0 || a == 10 || a == 127 || a >= 224) return false;
            if (a == 100 && b >= 64 && b <= 127) return false; // 100.64.0.0/10 CGNAT
            if (a == 169 && b == 254) return false; // 169.254.0.0/16 Link-local
            if (a == 172 && b >= 16 && b <= 31) return false; // 172.16.0.0/12 Private
            if (a == 192 && b == 0 && (c == 0 || c == 2)) return false; // 192.0.0.0/24 IETF, 192.0.2.0/24 TEST-NET-1
            if (a == 192 && b == 168) return false; // 192.168.0.0/16 Private
            if (a == 192 && b == 88 && c == 99) return false; // 192.88.99.0/24 6to4 Relay
            if (a == 198 && (b == 18 || b == 19)) return false; // 198.18.0.0/15 Benchmarking
            if (a == 198 && b == 51 && c == 100) return false; // 198.51.100.0/24 TEST-NET-2
            if (a == 203 && b == 0 && c == 113) return false; // 203.0.113.0/24 TEST-NET-3
            return true;
        }

        if (address instanceof Inet6Address) {
            // IPv4-mapped IPv6 addresses (::ffff:0:0/96) must pass the IPv4 policy too.
            boolean mapped = true;
            for (int i = 0; i < 10; i++) mapped &= bytes[i] == 0;
            mapped &= (bytes[10] & 0xff) == 0xff && (bytes[11] & 0xff) == 0xff;
            if (mapped) {
                try {
                    return isPublicInternetAddress(InetAddress.getByAddress(
                            new byte[]{bytes[12], bytes[13], bytes[14], bytes[15]}));
                } catch (UnknownHostException impossible) {
                    return false;
                }
            }

            // Explicit defense-in-depth blocks for NAT64, Discard, SRv6, and IPv4-compatible space.
            if (matchesPrefix(bytes, new int[]{0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00}, 96)) return false; // ::/96
            if (matchesPrefix(bytes, new int[]{0x00, 0x64, 0xff, 0x9b, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00}, 96)) return false; // 64:ff9b::/96
            if (matchesPrefix(bytes, new int[]{0x00, 0x64, 0xff, 0x9b, 0x00, 0x01}, 48)) return false; // 64:ff9b:1::/48
            if (matchesPrefix(bytes, new int[]{0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00}, 64)) return false; // 100::/64
            if (matchesPrefix(bytes, new int[]{0x5f, 0x00}, 16)) return false; // 5f00::/16

            // Only global-unicast 2000::/3 is accepted. This excludes ULA (fc00::/7),
            // link-local (fe80::/10), loopback, unspecified, and multicast (ff00::/8).
            if ((bytes[0] & 0xe0) != 0x20) return false;

            // IANA special-purpose ranges inside 2000::/3:
            if (matchesPrefix(bytes, new int[]{0x20, 0x01, 0x00}, 23)) return false; // 2001::/23 (IETF, Teredo, Benchmarking)
            if (matchesPrefix(bytes, new int[]{0x20, 0x01, 0x00, 0x10}, 28)) return false; // 2001:10::/28 (ORCHID)
            if (matchesPrefix(bytes, new int[]{0x20, 0x01, 0x00, 0x20}, 28)) return false; // 2001:20::/28 (ORCHIDv2)
            if (matchesPrefix(bytes, new int[]{0x20, 0x01, 0x0d, 0xb8}, 32)) return false; // 2001:db8::/32 (Documentation)
            if (matchesPrefix(bytes, new int[]{0x20, 0x02}, 16)) return false; // 2002::/16 (6to4)
            if (matchesPrefix(bytes, new int[]{0x3f, 0xff, 0x00}, 20)) return false; // 3fff::/20 (Documentation RFC 9637)
            return true;
        }
        return false;
    }
}
