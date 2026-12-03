package com.mori.downloader;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.NotificationCompat;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

import okhttp3.Call;
import okhttp3.Dns;
import okhttp3.Cookie;
import okhttp3.CookieJar;
import okhttp3.Headers;
import okhttp3.HttpUrl;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

public class ShareActivity extends AppCompatActivity {

    static {
        try {
            System.loadLibrary("morisec");
        } catch (Throwable ignored) {}
    }

    private static final String TAG = "MoriShare";
    private static final String CHANNEL_ID = "mori_download";
    private static final int NOTIF_ID_BASE = 4000;

    private WebView webView;
    private String sharedUrl = "";
    private ExecutorService executor = Executors.newCachedThreadPool();
    private final java.util.concurrent.ConcurrentHashMap<String, Call> activeHttpCalls = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.concurrent.ConcurrentHashMap<String, java.util.concurrent.atomic.AtomicBoolean> httpCancellationFlags = new java.util.concurrent.ConcurrentHashMap<>();
    private volatile boolean httpBridgeDestroyed = false;
    private Handler mainHandler = new Handler(Looper.getMainLooper());
    private int notifCounter = 0;

    private static final MemoryCookieJar memoryCookieJar = new MemoryCookieJar();

    private static final OkHttpClient sharedClient = new OkHttpClient.Builder()
            .dns(PublicInternetDns.INSTANCE)
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(120, TimeUnit.SECONDS)
            .followRedirects(true)
            .cookieJar(memoryCookieJar)
            .build();

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannel();

        // Extract shared URL from intent
        Intent intent = getIntent();
        if (Intent.ACTION_SEND.equals(intent.getAction()) && "text/plain".equals(intent.getType())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text != null) {
                // Extract first URL from text
                java.util.regex.Matcher m = java.util.regex.Pattern
                        .compile("https?://[^\\s]+")
                        .matcher(text);
                sharedUrl = m.find() ? m.group() : text.trim();
            }
        }

        if (sharedUrl.isEmpty()) {
            finish();
            return;
        }

        if (getWindow() != null) {
            getWindow().setBackgroundDrawableResource(android.R.color.transparent);
        }

        setupWebView();
        setContentView(webView);
    }

    @Override
    protected void onDestroy() {
        httpBridgeDestroyed = true;
        // Cancel only HTTP bridge work. Keep the shared executor alive because
        // background download tasks must be allowed to finish.
        for (java.util.concurrent.atomic.AtomicBoolean flag : httpCancellationFlags.values()) {
            flag.set(true);
        }
        for (Call call : activeHttpCalls.values()) {
            call.cancel();
        }

        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        // Do NOT call executor.shutdownNow() here so background download tasks keep running!
        super.onDestroy();
    }

    private void setupWebView() {
        webView = new WebView(this);
        webView.setBackgroundColor(Color.TRANSPARENT);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        // The packaged page needs file access to load its own assets, but must not
        // use file-origin privileges to read other files or arbitrary web origins.
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);

        // Expose JavascriptInterface
        MoriShareBridge shareBridge = new MoriShareBridge();
        webView.addJavascriptInterface(shareBridge, "MoriShareBridge");
        webView.addJavascriptInterface(shareBridge, "MoriMainBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (ShareWebViewNavigationPolicy.isTrustedSharePage(url)) {
                    injectConfig();
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request == null || request.getUrl() == null) return true;
                ShareWebViewNavigationPolicy.Decision decision =
                        ShareWebViewNavigationPolicy.decide(
                                request.getUrl().toString(),
                                request.isForMainFrame(),
                                request.hasGesture(),
                                request.isRedirect());
                if (decision == ShareWebViewNavigationPolicy.Decision.ALLOW_LOCAL) return false;
                if (decision == ShareWebViewNavigationPolicy.Decision.OPEN_EXTERNAL) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                    } catch (Exception e) {
                        Log.w(TAG, "Unable to open shared-page link externally", e);
                    }
                }
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !ShareWebViewNavigationPolicy.isTrustedSharePage(url);
            }
        });

        webView.loadUrl("file:///android_asset/public/share.html");
    }

    private void injectConfig() {
        SharedPreferences prefs = getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
        String defaultLang = "en";
        try {
            String sysLang = java.util.Locale.getDefault().getLanguage();
            if (sysLang != null) {
                String l = sysLang.toLowerCase();
                if (l.startsWith("zh")) defaultLang = "zh";
                else if (l.startsWith("id") || l.startsWith("in")) defaultLang = "id";
                else if (l.startsWith("ja")) defaultLang = "ja";
                else if (l.startsWith("ko")) defaultLang = "ko";
                else if (l.startsWith("ar")) defaultLang = "ar";
                else if (l.startsWith("ru")) defaultLang = "ru";
                else if (l.startsWith("tl") || l.startsWith("fil")) defaultLang = "tl";
                else if (l.startsWith("hi")) defaultLang = "hi";
                else if (l.startsWith("es")) defaultLang = "es";
            }
        } catch (Exception ignored) {}
        String lang = prefs.getString("mori_lang", defaultLang);
        String theme = prefs.getString("mori_theme", "dark");
        String font = prefs.getString("mori_font", "display");
        String preferServer = prefs.getString("mori_prefer_server", "ask");
        String downloadPath = prefs.getString("mori_download_path", "Mori");
        String autoFolder = prefs.getString("mori_auto_folder", "true");
        String filenameTemplate = prefs.getString("mori_filename", "title");
        String filenameCustom = prefs.getString("mori_filename_custom", "");

        String js = "window.__MORI_SHARE_URL = " + quoteForJavaScript(sharedUrl) + ";" +
                "try { " +
                "  localStorage.setItem('mori_lang', " + quoteForJavaScript(lang) + ");" +
                "  localStorage.setItem('mori_theme', " + quoteForJavaScript(theme) + ");" +
                "  localStorage.setItem('mori_font', " + quoteForJavaScript(font) + ");" +
                "  localStorage.setItem('mori_prefer_server', " + quoteForJavaScript(preferServer) + ");" +
                "  localStorage.setItem('mori_download_path', " + quoteForJavaScript(downloadPath) + ");" +
                "  localStorage.setItem('mori_auto_folder', " + quoteForJavaScript(autoFolder) + ");" +
                "  localStorage.setItem('mori_filename', " + quoteForJavaScript(filenameTemplate) + ");" +
                "  localStorage.setItem('mori_filename_custom', " + quoteForJavaScript(filenameCustom) + ");" +
                "} catch(e) {};" +
                "if (typeof window.onMoriConfigReady === 'function') window.onMoriConfigReady();";
        webView.evaluateJavascript(js, null);
    }

    /**
     * Encode preference and shared-intent values as JavaScript string literals.
     * JSONObject.quote handles quotes, slashes and control characters; explicitly
     * escape JavaScript line separators for compatibility with older WebViews.
     */
    static String quoteForJavaScript(String value) {
        String quoted = JSONObject.quote(value != null ? value : "");
        return quoted.replace(String.valueOf((char) 0x2028), "\\u2028")
                .replace(String.valueOf((char) 0x2029), "\\u2029");
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, getString(R.string.notif_channel_complete), NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(getString(R.string.notif_channel_complete_desc));
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void showDownloadCompleteNotification(String title) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle(getString(R.string.notif_complete))
                .setContentText(title)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true);
        nm.notify(NOTIF_ID_BASE + (notifCounter++), b.build());
    }

    private void showDownloadFailedNotification(String title, String reason) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.stat_notify_error)
                .setContentTitle(getString(R.string.notif_failed))
                .setContentText(title + ": " + reason)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true);
        nm.notify(NOTIF_ID_BASE + (notifCounter++), b.build());
    }

    public class MoriShareBridge {
        @JavascriptInterface
        public String getEngineSecurityKey(String challenge) {
            try {
                return MainActivity.getEngineSecurityKeyNative(ShareActivity.this, challenge);
            } catch (Throwable e) {
                Log.e(TAG, "getEngineSecurityKey error", e);
                return "UNAUTHORIZED_CLONE";
            }
        }

        @JavascriptInterface
        public String getScrapersBinaryBase64() {
            try (InputStream is = getAssets().open("public/js/scrapers.bin")) {
                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                int nRead;
                byte[] data = new byte[16384];
                while ((nRead = is.read(data, 0, data.length)) != -1) {
                    buffer.write(data, 0, nRead);
                }
                return android.util.Base64.encodeToString(buffer.toByteArray(), android.util.Base64.NO_WRAP);
            } catch (Exception e) {
                Log.e(TAG, "Failed to read scrapers.bin from assets", e);
                return "";
            }
        }

        /**
         * Asynchronous HTTP request bridge to keep WebView UI thread completely unblocked.
         * Runs OkHttp request on background executor and calls JS callback with result.
         */
        @JavascriptInterface
        public void httpRequestAsync(String optionsJson, String reqId) {
            final java.util.concurrent.atomic.AtomicBoolean cancellationFlag = new java.util.concurrent.atomic.AtomicBoolean(false);
            if (reqId != null && !reqId.isEmpty()) httpCancellationFlags.put(reqId, cancellationFlag);
            // Re-check after registration to close the race with onDestroy().
            if (httpBridgeDestroyed || isFinishing() || isDestroyed()) cancellationFlag.set(true);
            try {
                executor.execute(() -> {
                String result;
                try {
                    result = httpRequest(optionsJson, reqId);
                } catch (Throwable t) {
                    JSONObject error = new JSONObject();
                    try {
                        error.put("status", 0);
                        error.put("data", "");
                        error.put("error", t.getMessage() != null ? t.getMessage() : t.getClass().getSimpleName());
                    } catch (Exception ignored) {}
                    result = error.toString();
                }
                final String callbackResult = result;
                final String quotedReqId = JSONObject.quote(reqId != null ? reqId : "");
                mainHandler.post(() -> {
                    WebView target = webView;
                    if (httpBridgeDestroyed || target == null || isFinishing() || isDestroyed()) return;
                    String js = "if (window.__moriShareCallbacks && window.__moriShareCallbacks[" + quotedReqId + "]) { " +
                                "  window.__moriShareCallbacks[" + quotedReqId + "](" + JSONObject.quote(callbackResult) + "); " +
                                "  delete window.__moriShareCallbacks[" + quotedReqId + "]; " +
                                "}";
                    target.evaluateJavascript(js, null);
                });
                if (reqId != null && !reqId.isEmpty()) httpCancellationFlags.remove(reqId, cancellationFlag);
                });
            } catch (RuntimeException rejected) {
                if (reqId != null && !reqId.isEmpty()) httpCancellationFlags.remove(reqId, cancellationFlag);
                Log.e(TAG, "httpRequestAsync executor rejected request", rejected);
            }
        }

        /**
         * Synchronous HTTP request bridge (mirrors CapacitorHttp API shape).
         * Called from httpHelper.js via window.MoriShareBridge.
         * NOTE: Must be called off the main thread (Android enforces this).
         *
         * @param optionsJson JSON: { url, method, headers, data, params, responseType }
         * @return JSON: { status, headers, data }
         */
        @JavascriptInterface
        public String httpRequest(String optionsJson) {
            return httpRequest(optionsJson, null);
        }

        @JavascriptInterface
        public void cancelHttpRequest(String reqId) {
            if (reqId == null || reqId.isEmpty()) return;
            java.util.concurrent.atomic.AtomicBoolean flag = httpCancellationFlags.get(reqId);
            if (flag != null) flag.set(true);
            Call call = activeHttpCalls.get(reqId);
            if (call != null) call.cancel();
        }

        private String httpRequest(String optionsJson, String reqId) {
            Call call = null;
            try {
                JSONObject opts = new JSONObject(optionsJson);
                String url        = opts.getString("url");
                String method     = opts.optString("method", "GET").toUpperCase();
                JSONObject hdrsIn = opts.optJSONObject("headers");
                String body       = opts.optString("data", null);
                JSONObject params = opts.optJSONObject("params");
                String respType   = opts.optString("responseType", "text");

                // Append query params
                if (params != null && params.length() > 0) {
                    StringBuilder sb = new StringBuilder(url.contains("?") ? url + "&" : url + "?");
                    Iterator<String> keys = params.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        sb.append(Uri.encode(k)).append("=").append(Uri.encode(params.getString(k)));
                        if (keys.hasNext()) sb.append("&");
                    }
                    url = sb.toString();
                }

                OkHttpClient client = sharedClient;

                Headers.Builder hb = new Headers.Builder();
                if (hdrsIn != null) {
                    Iterator<String> keys = hdrsIn.keys();
                    while (keys.hasNext()) {
                        String k = keys.next();
                        hb.add(k, hdrsIn.getString(k));
                    }
                }

                Request.Builder rb = new Request.Builder().url(url).headers(hb.build());
                if ("POST".equals(method) || "PUT".equals(method)) {
                    String ct = hdrsIn != null
                            ? hdrsIn.optString("Content-Type", "application/x-www-form-urlencoded")
                            : "application/x-www-form-urlencoded";
                    RequestBody rb2 = body != null
                            ? RequestBody.create(body, MediaType.parse(ct))
                            : RequestBody.create("", MediaType.parse(ct));
                    rb = "PUT".equals(method) ? rb.put(rb2) : rb.post(rb2);
                } else if ("DELETE".equals(method)) {
                    rb = rb.delete();
                }

                call = client.newCall(rb.build());
                if (reqId != null && !reqId.isEmpty()) {
                    activeHttpCalls.put(reqId, call);
                    java.util.concurrent.atomic.AtomicBoolean flag = httpCancellationFlags.get(reqId);
                    if (flag != null && flag.get()) call.cancel();
                }
                Response res = call.execute();

                JSONObject resHeaders = new JSONObject();
                for (String name : res.headers().names()) {
                    String lower = name.toLowerCase();
                    if ("set-cookie".equals(lower)) {
                        List<String> values = res.headers().values(name);
                        StringBuilder sb = new StringBuilder();
                        for (String v : values) {
                            if (sb.length() > 0) sb.append("\n");
                            sb.append(v);
                        }
                        resHeaders.put("set-cookie", sb.toString());
                    } else {
                        resHeaders.put(lower, res.header(name));
                    }
                }

                String resData;
                if ("arraybuffer".equals(respType) || "blob".equals(respType)) {
                    byte[] bytes = res.body() != null ? res.body().bytes() : new byte[0];
                    resData = android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP);
                } else {
                    resData = res.body() != null ? res.body().string() : "";
                }

                if (reqId != null && !reqId.isEmpty()) activeHttpCalls.remove(reqId, call);

                JSONObject result = new JSONObject();
                result.put("status", res.code());
                result.put("headers", resHeaders);
                result.put("data", resData);
                result.put("url", res.request().url().toString());
                return result.toString();

            } catch (Exception e) {
                Log.e(TAG, "httpRequest error: " + e.getMessage());
                if (reqId != null && !reqId.isEmpty() && call != null) activeHttpCalls.remove(reqId, call);
                String msg = e.getMessage() != null ? e.getMessage().replace("\"", "'") : e.getClass().getSimpleName();
                return "{\"status\":0,\"data\":\"\",\"error\":\"" + msg + "\"}";
            }
        }

        @JavascriptInterface
        public String getCookiesForUrl(String urlStr) {
            try {
                HttpUrl hu = HttpUrl.parse(urlStr);
                if (hu != null) {
                    List<Cookie> cookies = memoryCookieJar.loadForRequest(hu);
                    StringBuilder sb = new StringBuilder();
                    for (Cookie c : cookies) {
                        if (sb.length() > 0) sb.append("; ");
                        sb.append(c.name()).append("=").append(c.value());
                    }
                    return sb.toString();
                }
            } catch (Exception ignored) {}
            return "";
        }

        /**
         * Download a file natively via OkHttp.
         * Called from share.js after scraping succeeds.
         *
         * @param url         Direct media URL
         * @param filename    Target filename (will be sanitized)
         * @param folder      Subfolder under Downloads/ (e.g. "Mori/TikTok")
         * @param headersJson Extra headers JSON or empty string
         * @param title       Title shown in completion notification
         */
        @JavascriptInterface
        public void downloadFile(String url, String filename, String folder, String headersJson, String title) {
            executor.execute(() -> {
                // Start Foreground Service for background protection
                try {
                    Intent sIntent = new Intent(ShareActivity.this, DownloadForegroundService.class);
                    sIntent.putExtra("title", title != null ? title : getString(R.string.notif_downloading));
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        startForegroundService(sIntent);
                    } else {
                        startService(sIntent);
                    }
                } catch (Exception e) {
                    Log.w(TAG, "Failed to start DownloadForegroundService in ShareActivity: " + e.getMessage());
                }

                File tempFile = null;
                try {
                    OkHttpClient client = sharedClient;

                    Headers.Builder hb = new Headers.Builder();
                    hb.add("User-Agent", "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36");
                    if (headersJson != null && !headersJson.isEmpty()) {
                        try {
                            JSONObject hdrs = new JSONObject(headersJson);
                            Iterator<String> keys = hdrs.keys();
                            while (keys.hasNext()) {
                                String k = keys.next();
                                hb.set(k, hdrs.getString(k));
                            }
                        } catch (Exception ignored) {}
                    }

                    Request req = new Request.Builder().url(url).headers(hb.build()).build();
                    Response res = client.newCall(req).execute();

                    if (!res.isSuccessful() || res.body() == null) {
                        final String errMsg = "HTTP " + res.code();
                        mainHandler.post(() -> {
                            showDownloadFailedNotification(title, errMsg);
                            webView.evaluateJavascript(
                                "window.onDownloadFailed && window.onDownloadFailed(" +
                                quoteForJavaScript(filename) + ", " + quoteForJavaScript(errMsg) + ")", null);
                        });
                        return;
                    }

                    // Resolve custom target directory across storage (e.g. Movies/Mori, Music/Mori, Download/Mori, or custom)
                    boolean hasAllFiles = true;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        hasAllFiles = Environment.isExternalStorageManager();
                    }

                    File targetDir;
                    if (hasAllFiles && folder != null && !folder.trim().isEmpty()) {
                        String trimmed = folder.trim();
                        if (trimmed.startsWith("/")) {
                            targetDir = new File(trimmed);
                        } else {
                            targetDir = new File(Environment.getExternalStorageDirectory(), trimmed);
                        }
                    } else {
                        String sub = "Mori";
                        if (folder != null && folder.trim().toLowerCase().startsWith("download/")) {
                            sub = folder.trim().substring(9).trim();
                        }
                        targetDir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), sub.isEmpty() ? "Mori" : sub);
                    }
                    if (!targetDir.exists() && !targetDir.mkdirs()) {
                        targetDir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Mori");
                        if (!targetDir.exists() && !targetDir.mkdirs()) {
                            throw new java.io.IOException("Unable to create download directory");
                        }
                    }

                    // Native-side canonical validation also resolves traversal and symlink components.
                    File canonicalDir = DownloadPathPolicy.resolveDirectory(
                            Environment.getExternalStorageDirectory(), targetDir);
                    targetDir = canonicalDir;

                    String sanitizedName = sanitize(filename);
                    int dotPos = sanitizedName.lastIndexOf('.');
                    if (dotPos > 0 && dotPos < sanitizedName.length() - 1) {
                        sanitizedName = sanitizedName.substring(0, dotPos) + "." + sanitizedName.substring(dotPos + 1).toLowerCase();
                    }
                    File targetFile = new File(targetDir, sanitizedName);
                    if (targetFile.exists()) {
                        int dot = sanitizedName.lastIndexOf('.');
                        String stem = dot > 0 ? sanitizedName.substring(0, dot) : sanitizedName;
                        String ext  = dot > 0 ? sanitizedName.substring(dot).toLowerCase() : "";
                        int c = 1;
                        while (targetFile.exists()) {
                            targetFile = new File(targetDir, stem + "_" + c + ext);
                            c++;
                        }
                    }

                    // Ensure both output paths remain direct children of the validated directory.
                    targetFile = DownloadPathPolicy.requireDirectChild(canonicalDir, targetFile);

                    // Write to .tmp file first
                    tempFile = new File(targetDir, targetFile.getName() + ".tmp");
                    tempFile = DownloadPathPolicy.requireDirectChild(canonicalDir, tempFile);

                    try (InputStream is = res.body().byteStream();
                         FileOutputStream fos = new FileOutputStream(tempFile)) {
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n = is.read(buf)) != -1) fos.write(buf, 0, n);
                    }

                    // Atomic rename from .tmp to final target file
                    if (!tempFile.renameTo(targetFile)) {
                        // Fallback copy if renameTo fails
                        try (InputStream in = new java.io.FileInputStream(tempFile);
                             FileOutputStream out = new FileOutputStream(targetFile)) {
                            byte[] buf = new byte[8192];
                            int n;
                            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                        }
                        tempFile.delete();
                    }

                    // Explicitly set modified timestamp to NOW (today's date)
                    targetFile.setLastModified(System.currentTimeMillis());

                    // MediaScanner scanFile trigger for Android Gallery indexing
                    final File saved = targetFile;
                    String savedName = saved.getName().toLowerCase();
                    String mimeType = null;
                    int dotIdx = savedName.lastIndexOf('.');
                    if (dotIdx >= 0 && dotIdx < savedName.length() - 1) {
                        String ext = savedName.substring(dotIdx + 1);
                        mimeType = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    }

                    if (mimeType == null) {
                        if (savedName.endsWith(".mp3") || savedName.endsWith(".m4a") || savedName.endsWith(".flac") || savedName.endsWith(".aac") || savedName.endsWith(".wav")) {
                            mimeType = "audio/*";
                        } else if (savedName.endsWith(".jpg") || savedName.endsWith(".jpeg") || savedName.endsWith(".png") || savedName.endsWith(".webp") || savedName.endsWith(".gif")) {
                            mimeType = "image/*";
                        } else if (savedName.endsWith(".mp4") || savedName.endsWith(".mov") || savedName.endsWith(".webm") || savedName.endsWith(".mkv")) {
                            mimeType = "video/*";
                        }
                    }

                    final String finalMime = mimeType;
                    android.media.MediaScannerConnection.scanFile(
                            getApplicationContext(),
                            new String[]{saved.getAbsolutePath()},
                            finalMime != null ? new String[]{finalMime} : null,
                            (path, uri) -> {
                                Log.d(TAG, "MediaScanner indexed: " + path + " -> " + uri);
                                if (uri != null) {
                                    try {
                                        ContentValues values = new ContentValues();
                                        long nowSec = System.currentTimeMillis() / 1000;
                                        long nowMs = System.currentTimeMillis();
                                        values.put(MediaStore.MediaColumns.DATE_MODIFIED, nowSec);
                                        values.put(MediaStore.MediaColumns.DATE_ADDED, nowSec);
                                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                                            values.put(MediaStore.MediaColumns.DATE_TAKEN, nowMs);
                                        }
                                        values.put(MediaStore.Video.VideoColumns.DATE_TAKEN, nowMs);
                                        values.put(MediaStore.Images.ImageColumns.DATE_TAKEN, nowMs);
                                        getContentResolver().update(uri, values, null, null);
                                    } catch (Exception e) {
                                        Log.e(TAG, "Failed to update MediaStore timestamp: " + e.getMessage());
                                    }
                                }
                            });

                    // Broadcast intent fallback for older gallery apps
                    try {
                        Intent mediaScanIntent = new Intent(Intent.ACTION_MEDIA_SCANNER_SCAN_FILE);
                        mediaScanIntent.setData(Uri.fromFile(saved));
                        sendBroadcast(mediaScanIntent);
                    } catch (Exception ignored) {}

                    // Native SharedPreferences update for background history persistence
                    try {
                        SharedPreferences prefs = getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
                        String existingListStr = prefs.getString("mori_pending_share_history_list", "[]");
                        org.json.JSONArray list;
                        try {
                            list = new org.json.JSONArray(existingListStr);
                        } catch (Exception e) {
                            list = new org.json.JSONArray();
                        }
                        
                        boolean updated = false;
                        String isVideo = saved.getAbsolutePath().toLowerCase().endsWith(".mp4") ? "VIDEO" : "IMAGE";
                        for (int i = 0; i < list.length(); i++) {
                            Object rawObj = list.opt(i);
                            JSONObject item = null;
                            if (rawObj instanceof JSONObject) {
                                item = (JSONObject) rawObj;
                            } else if (rawObj instanceof String) {
                                try { item = new JSONObject((String) rawObj); } catch (Exception ignored) {}
                            }

                            if (item != null) {
                                org.json.JSONArray localFiles = item.optJSONArray("localFiles");
                                if (localFiles == null) localFiles = new org.json.JSONArray();
                                
                                JSONObject fObj = new JSONObject();
                                fObj.put("path", saved.getAbsolutePath());
                                fObj.put("uri", saved.getAbsolutePath());
                                fObj.put("type", isVideo);
                                fObj.put("title", title != null ? title : filename);
                                localFiles.put(fObj);

                                item.put("localFiles", localFiles);
                                item.put("localUri", saved.getAbsolutePath());
                                list.put(i, item);
                                updated = true;
                                break;
                            }
                        }

                        if (!updated) {
                            JSONObject newItem = new JSONObject();
                            newItem.put("title", title != null ? title : "Media");
                            newItem.put("url", sharedUrl);
                            newItem.put("sourceUrl", sharedUrl);
                            newItem.put("timestamp", System.currentTimeMillis());
                            newItem.put("localUri", saved.getAbsolutePath());

                            org.json.JSONArray localFiles = new org.json.JSONArray();
                            JSONObject fObj = new JSONObject();
                            fObj.put("path", saved.getAbsolutePath());
                            fObj.put("uri", saved.getAbsolutePath());
                            fObj.put("type", isVideo);
                            fObj.put("title", title != null ? title : filename);
                            localFiles.put(fObj);
                            newItem.put("localFiles", localFiles);

                            list.put(newItem);
                        }

                        prefs.edit().putString("mori_pending_share_history_list", list.toString()).commit();
                    } catch (Exception e) {
                        Log.e(TAG, "Native update pending history error: " + e.getMessage());
                    }

                    mainHandler.post(() -> {
                        showDownloadCompleteNotification(title);
                        if (webView != null) {
                            webView.evaluateJavascript(
                                "window.onDownloadComplete && window.onDownloadComplete(" +
                                quoteForJavaScript(filename) + ", " + quoteForJavaScript(saved.getAbsolutePath()) + ")", null);
                        }
                    });

                } catch (Exception e) {
                    if (tempFile != null && tempFile.exists()) {
                        tempFile.delete();
                    }
                    Log.e(TAG, "downloadFile error: " + e.getMessage());
                    mainHandler.post(() -> {
                        showDownloadFailedNotification(title, e.getMessage());
                        webView.evaluateJavascript(
                            "window.onDownloadFailed && window.onDownloadFailed(" +
                            quoteForJavaScript(filename) + ", " + quoteForJavaScript(e.getMessage()) + ")", null);
                    });
                } finally {
                    try {
                        Intent sIntent = new Intent(ShareActivity.this, DownloadForegroundService.class);
                        stopService(sIntent);
                    } catch (Exception ignored) {}
                }
            });
        }

        /** Save pending share history entry to SharedPreferences for main app to merge */
        @JavascriptInterface
        public void savePendingHistory(String itemJson) {
            try {
                if (itemJson == null || itemJson.trim().isEmpty()) return;
                SharedPreferences prefs = getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
                String existingListStr = prefs.getString("mori_pending_share_history_list", "[]");
                org.json.JSONArray list;
                try {
                    list = new org.json.JSONArray(existingListStr);
                } catch (Exception e) {
                    list = new org.json.JSONArray();
                }
                try {
                    JSONObject obj = new JSONObject(itemJson);
                    list.put(obj);
                } catch (Exception e) {
                    list.put(itemJson);
                }
                prefs.edit().putString("mori_pending_share_history_list", list.toString()).commit();
            } catch (Exception e) {
                Log.e(TAG, "savePendingHistory error: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public String getPendingHistoryList() {
            try {
                SharedPreferences prefs = getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
                return prefs.getString("mori_pending_share_history_list", "[]");
            } catch (Exception e) {
                return "[]";
            }
        }

        @JavascriptInterface
        public void clearPendingHistoryList() {
            try {
                SharedPreferences prefs = getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE);
                prefs.edit().remove("mori_pending_share_history_list").commit();
            } catch (Exception ignored) {}
        }

        /** Dismiss the share overlay */
        @JavascriptInterface
        public void dismiss() {
            mainHandler.post(() -> {
                try {
                    android.webkit.CookieManager.getInstance().flush();
                } catch (Exception ignored) {}
                finish();
            });
        }

        /** Show a native Toast message */
        @JavascriptInterface
        public void showToast(String message) {
            mainHandler.post(() ->
                android.widget.Toast.makeText(ShareActivity.this, message, android.widget.Toast.LENGTH_SHORT).show()
            );
        }

    }
    
    private String sanitize(String name) {
        if (name == null) return "Mori_Media";
        String clean = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        // Remove leading dots to prevent creating Android hidden files (.filename)
        while (clean.startsWith(".")) {
            clean = clean.substring(1).trim();
        }
        return clean.isEmpty() ? "Mori_Media" : clean;
    }
}
