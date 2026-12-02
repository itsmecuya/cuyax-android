import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const files = {
  main: await readFile(new URL("android/app/src/main/java/com/mori/downloader/MainActivity.java", root), "utf8"),
  share: await readFile(new URL("android/app/src/main/java/com/mori/downloader/ShareActivity.java", root), "utf8"),
  helper: await readFile(new URL("public/js/scrapers/httpHelper.js", root), "utf8"),
};

function extractMethodBody(source, signature, label) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, label + " must exist");
  const open = source.indexOf("{", start);
  assert.notEqual(open, -1, label + " must have a body");
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    else if (source[i] === "}" && --depth === 0) {
      return source.slice(open + 1, i)
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
    }
  }
  assert.fail(label + " body must have balanced braces");
}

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

for (const [name, source] of [["MainActivity", files.main], ["ShareActivity", files.share]]) {
  assert.match(source, /private volatile boolean httpBridgeDestroyed = false/,
    name + " must track its destroyed lifecycle state");
  assert.match(source, /httpCancellationFlags\.put\(reqId, cancellationFlag\);[\s\S]*?if \(httpBridgeDestroyed \|\| isFinishing\(\) \|\| isDestroyed\(\)\) cancellationFlag\.set\(true\)/,
    name + " must close the race between request registration and destruction");
  if (name === "MainActivity") {
    assert.match(source, /mainHandler\.post\(\(\) -> \{\s*if \(httpBridgeDestroyed \|\| isFinishing\(\) \|\| isDestroyed\(\)\) return;/,
      name + " must not deliver JavaScript callbacks after destruction");
  } else {
    assert.match(source, /mainHandler\.post\(\(\) -> \{\s*WebView target = webView;\s*if \(httpBridgeDestroyed \|\| target == null \|\| isFinishing\(\) \|\| isDestroyed\(\)\) return;/,
      name + " must not deliver JavaScript callbacks after its WebView is destroyed");
  }
  assert.match(source, /JSONObject\.quote\(reqId != null \? reqId : ""\)/,
    name + " must safely quote request IDs before embedding them in JavaScript");
  assert.match(source, /window\.__mori(?:Native|Share)Callbacks\[" \+ quotedReqId \+ "\]/,
    name + " must use the safely quoted request ID as the callback key");
  const destroySignature = name === "MainActivity" ? "public void onDestroy()" : "protected void onDestroy()";
  const destroyCode = extractMethodBody(source, destroySignature, name + " onDestroy");
  assert.match(destroyCode, /httpBridgeDestroyed\s*=\s*true/,
    name + " destruction must close the HTTP bridge");
  assert.match(destroyCode, /for \(java\.util\.concurrent\.atomic\.AtomicBoolean flag : httpCancellationFlags\.values\(\)\)\s*\{\s*flag\.set\(true\);\s*\}/,
    name + " destruction must cancel queued HTTP requests");
  assert.match(destroyCode, /for \(Call call : activeHttpCalls\.values\(\)\)\s*\{\s*call\.cancel\(\);\s*\}/,
    name + " destruction must cancel active HTTP calls");
  assert.doesNotMatch(destroyCode, /executor\s*\.\s*shutdown(?:Now)?\s*\(/,
    name + " destruction must not stop the shared executor");
}


assert.match(files.helper, /nativeBridge\.cancelHttpRequest\?\.\(reqId\)/,
  "JS timeout must invoke native cancellation when available");
assert.match(files.helper, /request timed out after/i,
  "JS timeout must still reject the waiting promise");

console.log("Native HTTP cancellation bridge regression checks passed (source-contract checks only).");
