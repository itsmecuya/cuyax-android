package com.mori.downloader;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;

import okhttp3.Dns;

/**
 * Prevents the native scraper HTTP bridge from reaching loopback, private,
 * link-local, carrier-grade NAT, multicast, and reserved address ranges.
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
            if (a == 100 && b >= 64 && b <= 127) return false; // CGNAT
            if (a == 169 && b == 254) return false;
            if (a == 172 && b >= 16 && b <= 31) return false;
            if (a == 192 && b == 0 && c <= 2) return false; // IETF protocol assignments and TEST-NET-1/2
            if (a == 192 && b == 168) return false;
            if (a == 192 && b == 88 && c == 99) return false;
            if (a == 198 && (b == 18 || b == 19)) return false; // benchmarking
            if (a == 198 && b == 51 && c == 100) return false; // TEST-NET-2
            if (a == 203 && b == 0 && c == 113) return false;
            return true;
        }

        if (address instanceof Inet6Address) {
            // IPv4-mapped IPv6 addresses must pass the IPv4 policy too.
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

            // Only global-unicast 2000::/3 is accepted. This excludes ULA,
            // link-local, loopback, unspecified, multicast, and IPv4-compatible.
            if ((bytes[0] & 0xe0) != 0x20) return false;
            // IETF special-purpose assignments (2001::/23), 6to4 (2002::/16),
            // and documentation-only space (2001:db8::/32, 3fff::/20).
            if ((bytes[0] & 0xff) == 0x20 && (bytes[1] & 0xff) == 0x01
                    && (bytes[2] & 0xfe) == 0x00) return false;
            if ((bytes[0] & 0xff) == 0x20 && (bytes[1] & 0xff) == 0x02) return false;
            if ((bytes[0] & 0xff) == 0x20 && (bytes[1] & 0xff) == 0x01
                    && (bytes[2] & 0xff) == 0x0d && (bytes[3] & 0xff) == 0xb8) return false;
            if ((bytes[0] & 0xff) == 0x3f && (bytes[1] & 0xf0) == 0xf0) return false;
            return true;
        }
        return false;
    }
}
