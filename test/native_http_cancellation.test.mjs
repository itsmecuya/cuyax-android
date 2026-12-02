import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const files = {
  main: await readFile(new URL("android/app/src/main/java/com/mori/downloader/MainActivity.java", root), "utf8"),
  share: await readFile(new URL("android/app/src/main/java/com/mori/downloader/ShareActivity.java", root), "utf8"),
  helper: await readFile(new URL("public/js/scrapers/httpHelper.js", root), "utf8"),
};

for (const [name, source] of [["MainActivity", files.main], ["ShareActivity", files.share]]) {
  assert.match(source, /ConcurrentHashMap<String, Call> activeHttpCalls/,
    name + " must track active OkHttp calls by request ID");
  assert.match(source, /ConcurrentHashMap<String, java\.util\.concurrent\.atomic\.AtomicBoolean> httpCancellationFlags/,
    name + " must track cancellation before the executor starts");
  assert.match(source, /final java\.util\.concurrent\.atomic\.AtomicBoolean cancellationFlag = new java\.util\.concurrent\.atomic\.AtomicBoolean\(false\)/,
    name + " must register a pending cancellation flag before queueing work");
  assert.match(source, /httpCancellationFlags\.put\(reqId, cancellationFlag\);[\s\S]*?executor\.execute\(\(\) -> \{/,
    name + " must register the flag before submitting the task");
  assert.match(source, /if \(flag != null\) flag\.set\(true\);[\s\S]*?if \(call != null\) call\.cancel\(\);/,
    name + " must cancel both queued and active requests");
  assert.match(source, /activeHttpCalls\.put\(reqId, call\);[\s\S]*?if \(flag != null && flag\.get\(\)\) call\.cancel\(\);/,
    name + " must re-check cancellation after the OkHttp call is registered");
  assert.match(source, /httpCancellationFlags\.remove\(reqId, cancellationFlag\)/,
    name + " must remove only its own cancellation token after completion");
  assert.match(source, /catch \(RuntimeException rejected\)[\s\S]*?httpCancellationFlags\.remove\(reqId, cancellationFlag\)/,
    name + " must clean up cancellation tokens if the executor rejects submission");
  assert.match(source, /public String httpRequest\(String optionsJson\)/,
    name + " must preserve the synchronous bridge API");
}

assert.match(files.share, /private volatile boolean httpBridgeDestroyed = false/,
  "ShareActivity must track its destroyed lifecycle state");
assert.match(files.share, /httpCancellationFlags\.put\(reqId, cancellationFlag\);[\s\S]*?if \(httpBridgeDestroyed \|\| isFinishing\(\) \|\| isDestroyed\(\)\) cancellationFlag\.set\(true\)/,
  "ShareActivity must close the race between request registration and destruction");
const shareDestroyStart = files.share.indexOf("protected void onDestroy()");
assert.notEqual(shareDestroyStart, -1, "ShareActivity must implement onDestroy");
const shareDestroyOpen = files.share.indexOf("{", shareDestroyStart);
assert.notEqual(shareDestroyOpen, -1, "ShareActivity onDestroy must have a body");
let shareDestroyDepth = 0;
let shareDestroyEnd = -1;
for (let i = shareDestroyOpen; i < files.share.length; i++) {
  if (files.share[i] === "{") shareDestroyDepth++;
  else if (files.share[i] === "}" && --shareDestroyDepth === 0) {
    shareDestroyEnd = i;
    break;
  }
}
assert.notEqual(shareDestroyEnd, -1, "ShareActivity onDestroy body must be balanced");
const shareDestroyCode = files.share.slice(shareDestroyOpen + 1, shareDestroyEnd)
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\/\/.*$/gm, "");
assert.match(shareDestroyCode, /httpBridgeDestroyed\s*=\s*true/,
  "ShareActivity destruction must close the HTTP bridge");
assert.match(shareDestroyCode, /for \(java\.util\.concurrent\.atomic\.AtomicBoolean flag : httpCancellationFlags\.values\(\)\)\s*\{\s*flag\.set\(true\);\s*\}/,
  "ShareActivity destruction must cancel queued HTTP requests");
assert.match(shareDestroyCode, /for \(Call call : activeHttpCalls\.values\(\)\)\s*\{\s*call\.cancel\(\);\s*\}/,
  "ShareActivity destruction must cancel active HTTP calls");
assert.doesNotMatch(shareDestroyCode, /executor\s*\.\s*shutdown(?:Now)?\s*\(/,
  "ShareActivity destruction must not stop the shared executor used by downloads");

assert.match(files.helper, /nativeBridge\.cancelHttpRequest\?\.\(reqId\)/,
  "JS timeout must invoke native cancellation when available");
assert.match(files.helper, /request timed out after/i,
  "JS timeout must still reject the waiting promise");

console.log("Native HTTP cancellation bridge regression checks passed (source-contract checks only).");
