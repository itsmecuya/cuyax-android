import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  isPrivateIpv4,
  isPrivateIp,
  assertPublicHttpUrl,
  createSafeLookup,
} from "../server.js";

const serverSource = await readFile(new URL("../server.js", import.meta.url), "utf8");
assert.doesNotMatch(serverSource, /from\s+["']axios["']/, "server.js must not depend on axios");
assert.doesNotMatch(serverSource, /require\(["']axios["']\)/, "server.js must not require axios");
assert.match(serverSource, /MAX_PROXY_RESPONSE_BYTES\s*=/, "server.js must enforce a bounded buffer size");

// IPv4 IANA special-purpose blocks
for (const blockedV4 of [
  "0.0.0.0",
  "10.0.0.1",
  "100.64.0.1",
  "127.0.0.1",
  "169.254.169.254",
  "172.16.0.1",
  "192.0.0.1",
  "192.0.2.1",
  "192.88.99.1",
  "192.168.1.1",
  "198.18.0.1",
  "198.51.100.1",
  "203.0.113.1",
  "224.0.0.1",
  "255.255.255.255",
]) {
  assert.equal(isPrivateIpv4(blockedV4), true, `Expected IPv4 ${blockedV4} to be blocked`);
  assert.equal(isPrivateIp(blockedV4), true, `Expected IP ${blockedV4} to be blocked`);
}

for (const publicV4 of ["8.8.8.8", "1.1.1.1", "192.0.1.1", "198.51.101.1"]) {
  assert.equal(isPrivateIpv4(publicV4), false, `Expected public IPv4 ${publicV4} to be allowed`);
  assert.equal(isPrivateIp(publicV4), false, `Expected public IP ${publicV4} to be allowed`);
}

// IPv6 IANA special-purpose & boundary checks (including 3fff::/20)
for (const blockedV6 of [
  "::",
  "::1",
  "::ffff:127.0.0.1",
  "::ffff:169.254.169.254",
  "64:ff9b::1",
  "64:ff9b:1::1",
  "100::1",
  "5f00::1",
  "fc00::1",
  "fd12:3456:789a::1",
  "fe80::1",
  "ff02::1",
  "2001::1",
  "2001:2::1",
  "2001:10::1",
  "2001:20::1",
  "2001:db8::1",
  "2002:0808:0808::1",
  "3fff::1",
  "3fff:0fff:ffff::1",
]) {
  assert.equal(isPrivateIp(blockedV6), true, `Expected IPv6 ${blockedV6} to be blocked`);
}

for (const publicV6 of [
  "2001:4860:4860::8888",
  "2606:4700:4700::1111",
  "3ff0::1",
  "3fff:1000::1",
]) {
  assert.equal(isPrivateIp(publicV6), false, `Expected public IPv6 ${publicV6} to be allowed`);
}

// URL validation
for (const badUrl of [
  "http://localhost:3000/",
  "http://sub.localhost/api",
  "http://metadata.local/",
  "http://service.internal/",
  "http://[::1]/",
  "http://[::ffff:127.0.0.1]/",
  "http://169.254.169.254/latest/meta-data/",
  "file:///etc/passwd",
  "ftp://example.com/file",
  "javascript:alert(1)",
]) {
  await assert.rejects(() => assertPublicHttpUrl(badUrl), `Expected bad URL to reject: ${badUrl}`);
}

const okParsed = await assertPublicHttpUrl("https://8.8.8.8/dns-query");
assert.equal(okParsed.hostname, "8.8.8.8");

// DNS-pinning lookup prevents DNS rebinding
const rebindLookup = createSafeLookup(0, async () => [{ address: "127.0.0.1", family: 4 }]);
await new Promise((resolve) => {
  rebindLookup("rebind.example.com", {}, (err) => {
    assert.ok(err && /private/i.test(err.message), "DNS rebinding to 127.0.0.1 must fail inside socket lookup");
    resolve();
  });
});

const safeLookup = createSafeLookup(4, async () => [{ address: "93.184.216.34", family: 4 }]);
await new Promise((resolve, reject) => {
  safeLookup("example.com", { all: true }, (err, list) => {
    if (err) return reject(err);
    assert.deepEqual(list, [{ address: "93.184.216.34", family: 4 }]);
    resolve();
  });
});

console.log("Server SSRF, CIDR, and DNS-pinning proxy checks passed.");
