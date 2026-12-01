package com.cuyax.app.scraper

import com.cuyax.app.core.download.DirectDownloadClient
import com.cuyax.app.core.download.TransferResult
import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.engine.DirectDownloadEnqueueBridge
import com.cuyax.app.scraper.engine.DirectDownloadQueueOutcome
import com.cuyax.app.scraper.engine.ExtractedDownloadRequest
import com.cuyax.app.scraper.engine.ExtractionEngine
import com.cuyax.app.scraper.engine.ExtractionEngineOutcome
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
import com.cuyax.app.scraper.platform.tiktok.TikTokMetadataParser
import com.cuyax.app.scraper.platform.tiktok.TikTokRedirectResolver
import com.cuyax.app.scraper.platform.tiktok.TikTokScraper
import com.cuyax.app.scraper.platform.tiktok.TikTokUrlKind
import com.cuyax.app.scraper.platform.tiktok.TikTokUrlParser
import kotlinx.coroutines.runBlocking
import okhttp3.OkHttpClient
import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.nio.file.Files
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

private data class LocalMockReq(
    val method: String,
    val pathWithQuery: String,
    val hostHeader: String,
    val headers: Map<String, String>
)

private class TikTokLocalTestServer {
    private val serverSocket = ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"))
    private val executor = Executors.newCachedThreadPool()
    private val handlers = ConcurrentHashMap<String, (LocalMockReq, OutputStream) -> Unit>()
    @Volatile
    private var running = true

    val port: Int get() = serverSocket.localPort
    val baseHttpUrl: String get() = "http://127.0.0.1:$port"

    init {
        executor.execute {
            while (running) {
                val sock = runCatching { serverSocket.accept() }.getOrNull() ?: break
                executor.execute {
                    sock.use { client ->
                        val reader = BufferedReader(InputStreamReader(client.getInputStream(), Charsets.US_ASCII))
                        val reqLine = reader.readLine() ?: return@use
                        val parts = reqLine.split(' ')
                        if (parts.size < 2) return@use
                        val method = parts[0]
                        val fullPath = parts[1]

                        val headers = mutableMapOf<String, String>()
                        while (true) {
                            val line = reader.readLine() ?: break
                            if (line.isEmpty()) break
                            val idx = line.indexOf(':')
                            if (idx > 0) {
                                headers[line.substring(0, idx).trim().lowercase()] =
                                    line.substring(idx + 1).trim()
                            }
                        }

                        val host = headers["host"]?.substringBefore(':')?.lowercase().orEmpty()
                        val pathOnly = fullPath.substringBefore('?')
                        val key = "$host$pathOnly"
                        val handler = handlers[key] ?: handlers[pathOnly]
                        val out = client.getOutputStream()
                        if (handler == null) {
                            send(out, 404, "Not Found", emptyMap(), ByteArray(0))
                        } else {
                            runCatching { handler(LocalMockReq(method, fullPath, host, headers), out) }
                        }
                    }
                }
            }
        }
    }

    fun route(hostAndPath: String, block: (LocalMockReq, OutputStream) -> Unit) {
        handlers[hostAndPath] = block
    }

    fun close() {
        running = false
        runCatching { serverSocket.close() }
        executor.shutdownNow()
    }

    companion object {
        fun send(
            out: OutputStream,
            code: Int,
            reason: String,
            headers: Map<String, String>,
            body: ByteArray
        ) {
            val sb = StringBuilder("HTTP/1.1 $code $reason\r\n")
            headers.forEach { (k, v) -> sb.append("$k: $v\r\n") }
            if (!headers.containsKey("Content-Length")) {
                sb.append("Content-Length: ${body.size}\r\n")
            }
            sb.append("Connection: close\r\n\r\n")
            out.write(sb.toString().toByteArray(Charsets.US_ASCII))
            if (body.isNotEmpty()) {
                out.write(body)
            }
            out.flush()
        }
    }
}

class TikTokScraperTest {
    private lateinit var server: TikTokLocalTestServer
    private lateinit var tempDir: File

    @Before
    fun setUp() {
        server = TikTokLocalTestServer()
        tempDir = Files.createTempDirectory("cuyax_tiktok_test").toFile()
    }

    @After
    fun tearDown() {
        server.close()
        tempDir.deleteRecursively()
    }

    private fun buildRedirectedTikTokOkHttp(followRedirects: Boolean): OkHttpClient {
        return OkHttpClient.Builder()
            .connectTimeout(3, TimeUnit.SECONDS)
            .readTimeout(3, TimeUnit.SECONDS)
            .followRedirects(followRedirects)
            .followSslRedirects(followRedirects)
            .addInterceptor { chain ->
                val original = chain.request()
                val host = original.url.host
                val encodedPath = original.url.encodedPath
                val encodedQuery = original.url.encodedQuery
                val localUrl = buildString {
                    append("http://127.0.0.1:${server.port}")
                    append(encodedPath)
                    if (!encodedQuery.isNullOrEmpty()) {
                        append('?').append(encodedQuery)
                    }
                }
                val rewritten = original.newBuilder()
                    .url(localUrl)
                    .header("Host", host)
                    .build()
                chain.proceed(rewritten)
            }
            .build()
    }

    @Test
    fun urlParserValidatesOfficialVideoPhotoShortlinksAndRejectsSpoofedOrInvalidUrls() {
        val video = TikTokUrlParser.inspect("https://www.tiktok.com/@cuyaxdemo/video/7412345678901234567?is_from_webapp=1")
        assertTrue(video.isValid)
        assertEquals(TikTokUrlKind.VIDEO, video.kind)
        assertEquals("7412345678901234567", video.videoId)
        assertEquals("https://www.tiktok.com/@cuyaxdemo/video/7412345678901234567", video.normalizedUrl)

        val photo = TikTokUrlParser.inspect("https://www.tiktok.com/@cuyaxdemo/photo/7412345678901234568")
        assertTrue(photo.isValid)
        assertEquals(TikTokUrlKind.PHOTO_POST, photo.kind)

        val shortVt = TikTokUrlParser.inspect("https://vt.tiktok.com/ZSY999888/")
        assertTrue(shortVt.isValid)
        assertEquals(TikTokUrlKind.SHORTLINK, shortVt.kind)

        val shortT = TikTokUrlParser.inspect("https://www.tiktok.com/t/ZTR123456/")
        assertTrue(shortT.isValid)
        assertEquals(TikTokUrlKind.SHORTLINK, shortT.kind)

        val invalidOrSpoofed = listOf(
            "",
            "https://tiktok.com.evil.com/@user/video/12345",
            "https://fake-tiktok.com/@user/video/12345",
            "https://tikwm.com/@user/video/12345",
            "https://www.tiktok.com/",
            "https://www.tiktok.com/@user",
            "https://www.tiktok.com/login",
            "ftp://www.tiktok.com/@user/video/12345"
        )
        for (badUrl in invalidOrSpoofed) {
            val parsed = TikTokUrlParser.inspect(badUrl)
            assertFalse("Expected rejection for $badUrl", parsed.isValid)
        }
    }

    @Test
    fun otherPlatformUrlsAreRejectedByTikTokAndRoutedToTheirRespectiveRegistryAdapters() {
        val tikTokScraper = TikTokScraper()
        assertFalse(tikTokScraper.canHandle("https://www.instagram.com/reel/abc123/"))
        assertFalse(tikTokScraper.canHandle("https://www.youtube.com/watch?v=dQw4w9WgXcQ"))
        assertFalse(tikTokScraper.canHandle("https://open.spotify.com/track/111"))

        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val ig = registry.findScraper("https://www.instagram.com/reel/abc123/")
        assertEquals("instagram", ig?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, ig?.status)
        assertTrue(ig?.isImplemented == true)
    }

    @Test
    fun redirectResolverResolvesValidShortlinksAndBlocksUntrustedExternalRedirects() = runBlocking {
        server.route("vt.tiktok.com/ZSYgood1") { _, out ->
            TikTokLocalTestServer.send(
                out = out,
                code = 302,
                reason = "Found",
                headers = mapOf("Location" to "https://www.tiktok.com/@creator/video/7412345678901234567"),
                body = ByteArray(0)
            )
        }
        server.route("www.tiktok.com/@creator/video/7412345678901234567") { _, out ->
            TikTokLocalTestServer.send(out, 200, "OK", emptyMap(), "ok".toByteArray())
        }
        server.route("vt.tiktok.com/ZSYevil") { _, out ->
            TikTokLocalTestServer.send(
                out = out,
                code = 302,
                reason = "Found",
                headers = mapOf("Location" to "https://evil.example.org/phish.apk"),
                body = ByteArray(0)
            )
        }

        val resolver = TikTokRedirectResolver(noRedirectClient = buildRedirectedTikTokOkHttp(followRedirects = false))

        val ok = resolver.resolve("https://vt.tiktok.com/ZSYgood1")
        assertTrue(ok is com.cuyax.app.scraper.platform.tiktok.TikTokRedirectOutcome.Resolved)
        val resolved = ok as com.cuyax.app.scraper.platform.tiktok.TikTokRedirectOutcome.Resolved
        assertEquals("https://www.tiktok.com/@creator/video/7412345678901234567", resolved.targetUrl)
        assertEquals(1, resolved.hops)

        val blocked = resolver.resolve("https://vt.tiktok.com/ZSYevil")
        assertTrue(blocked is com.cuyax.app.scraper.platform.tiktok.TikTokRedirectOutcome.Failed)
        assertTrue((blocked as com.cuyax.app.scraper.platform.tiktok.TikTokRedirectOutcome.Failed).error is ExtractionError.RestrictedContent)
    }

    @Test
    fun metadataParserExtractsVideoVariantsThumbnailsPhotoCarouselsAndChallengeErrors() {
        val sampleHtml = """
            <html>
              <head><title>TikTok</title></head>
              <body>
                <script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">
                {
                  "__DEFAULT_SCOPE__": {
                    "webapp.video-detail": {
                      "statusCode": 0,
                      "itemInfo": {
                        "itemStruct": {
                          "desc": "Sunrise timelapse #nature",
                          "author": {
                            "uniqueId": "cuyax_creator",
                            "nickname": "Cuyax Creator"
                          },
                          "video": {
                            "originCover": "https://p16-sign.tiktokcdn.com/cover.jpg",
                            "bitrateInfo": [
                              {
                                "GearName": "normal_1080_0",
                                "Bitrate": 2400000,
                                "PlayAddr": {
                                  "Width": 1080,
                                  "Height": 1920,
                                  "DataSize": 1048576,
                                  "UrlList": ["https://v16-webapp-prime.tiktok.com/video_1080.mp4"]
                                }
                              },
                              {
                                "GearName": "normal_540_0",
                                "Bitrate": 850000,
                                "PlayAddr": {
                                  "Width": 540,
                                  "Height": 960,
                                  "DataSize": 409600,
                                  "UrlList": ["https://v16-webapp-prime.tiktok.com/video_540.mp4"]
                                }
                              }
                            ]
                          },
                          "music": {
                            "title": "Morning Ambient",
                            "authorName": "Artist One",
                            "duration": 24,
                            "playUrl": "https://sf16-ies-music.tiktokcdn.com/audio.mp3"
                          }
                        }
                      }
                    }
                  }
                }
                </script>
              </body>
            </html>
        """.trimIndent()

        val result = TikTokMetadataParser.parseHtml(
            html = sampleHtml,
            sourceUrl = "https://www.tiktok.com/@cuyax_creator/video/7412345678901234567"
        )
        assertTrue(result is ExtractionResult.Success)
        val success = result as ExtractionResult.Success
        assertEquals("Sunrise timelapse #nature", success.title)
        assertEquals("Cuyax Creator (@cuyax_creator)", success.authorName)
        assertEquals("https://p16-sign.tiktokcdn.com/cover.jpg", success.thumbnailUrl)
        assertEquals(3, success.variants.size)
        assertEquals("1920p (normal_1080_0)", success.variants[0].qualityLabel)
        assertEquals(1048576L, success.variants[0].estimatedSizeBytes)
        assertEquals(2400, success.variants[0].bitrateKbps)
        assertEquals(MediaKind.AUDIO, success.variants[2].kind)
        assertEquals("Morning Ambient", success.audioMetadata?.title)

        val challengeHtml = "<html><body><div class=\"captcha-verify\">Verify</div></body></html>"
        val blocked = TikTokMetadataParser.parseHtml(challengeHtml, "https://www.tiktok.com/@a/video/1")
        assertTrue(blocked is ExtractionResult.Failure)
        assertTrue((blocked as ExtractionResult.Failure).error is ExtractionError.RestrictedContent)
    }

    @Test
    fun fullShortlinkExtractionHandlesOEmbedNetworkErrorsAndStreamsRealBytesWithReferer() = runBlocking {
        val videoBytes = ByteArray(64 * 1024) { ((it * 19 + 5) % 256).toByte() }
        var observedDownloadReferer: String? = null

        val rehydrationHtml = """
            <html><body>
            <script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">
            {
              "__DEFAULT_SCOPE__": {
                "webapp.video-detail": {
                  "statusCode": 0,
                  "itemInfo": {
                    "itemStruct": {
                      "desc": "Demo TikTok Public Video",
                      "author": {"uniqueId": "demo", "nickname": "Demo User"},
                      "video": {
                        "originCover": "${server.baseHttpUrl}/thumb.jpg",
                        "bitrateInfo": [
                          {
                            "GearName": "normal_720_0",
                            "Bitrate": 1200000,
                            "PlayAddr": {
                              "Width": 720,
                              "Height": 1280,
                              "DataSize": ${videoBytes.size},
                              "UrlList": ["https://v16-webapp-prime.tiktokcdn.com/demo_720.mp4"]
                            }
                          }
                        ]
                      }
                    }
                  }
                }
              }
            }
            </script>
            </body></html>
        """.trimIndent()

        // 1. Shortlink redirect -> canonical TikTok video URL
        server.route("vt.tiktok.com/ZSYend2end") { _, out ->
            TikTokLocalTestServer.send(
                out = out,
                code = 302,
                reason = "Found",
                headers = mapOf("Location" to "https://www.tiktok.com/@demo/video/7412345678909999999"),
                body = ByteArray(0)
            )
        }
        server.route("www.tiktok.com/@demo/video/7412345678909999999") { _, out ->
            TikTokLocalTestServer.send(
                out = out,
                code = 200,
                reason = "OK",
                headers = mapOf("Content-Type" to "text/html; charset=utf-8"),
                body = rehydrationHtml.toByteArray(Charsets.UTF_8)
            )
        }
        server.route("v16-webapp-prime.tiktokcdn.com/demo_720.mp4") { req, out ->
            observedDownloadReferer = req.headers["referer"]
            TikTokLocalTestServer.send(
                out = out,
                code = 200,
                reason = "OK",
                headers = mapOf(
                    "Content-Type" to "video/mp4",
                    "Accept-Ranges" to "bytes"
                ),
                body = videoBytes
            )
        }

        // 2. Metadata-only HTML + oEmbed supplement scenario (no fake stream URL invented)
        server.route("www.tiktok.com/@demo/video/7412345678900000001") { _, out ->
            TikTokLocalTestServer.send(
                out = out,
                code = 200,
                reason = "OK",
                headers = mapOf("Content-Type" to "text/html"),
                body = "<html><body><div>Minimal page without streams</div></body></html>".toByteArray()
            )
        }
        server.route("www.tiktok.com/oembed") { _, out ->
            val json = """{"title":"Public oEmbed Title","author_name":"Demo Creator","thumbnail_url":"https://p16.tiktokcdn.com/t.jpg"}"""
            TikTokLocalTestServer.send(out, 200, "OK", mapOf("Content-Type" to "application/json"), json.toByteArray())
        }

        // 3. Network failure HTTP 503
        server.route("www.tiktok.com/@demo/video/7412345678900000503") { _, out ->
            TikTokLocalTestServer.send(out, 503, "Service Unavailable", emptyMap(), ByteArray(0))
        }

        val httpClient = ScraperHttpClient(buildRedirectedTikTokOkHttp(followRedirects = true))
        val redirectResolver = TikTokRedirectResolver(buildRedirectedTikTokOkHttp(followRedirects = false))
        val tikTokScraper = TikTokScraper(
            httpClient = httpClient,
            redirectResolver = redirectResolver,
            oEmbedEndpointUrl = "https://www.tiktok.com/oembed"
        )

        val registry = TargetPlatformCatalog.createDefaultRegistry(httpClient).apply {
            register(tikTokScraper)
        }

        val capturedRequests = mutableListOf<ExtractedDownloadRequest>()
        val bridge = object : DirectDownloadEnqueueBridge {
            override suspend fun enqueueDirectTransfer(
                request: ExtractedDownloadRequest,
                forceRedownload: Boolean
            ): DirectDownloadQueueOutcome {
                capturedRequests += request
                return DirectDownloadQueueOutcome.Queued(request.downloadId, request.title, false)
            }
        }
        val engine = ExtractionEngine(registry, enqueueBridge = bridge)

        // End-to-end: Shortlink -> Redirect -> Extract -> Queue -> Real Streaming Download with Referer
        val outcome = engine.inspectAndExtract("https://vt.tiktok.com/ZSYend2end")
        assertTrue("Expected MediaExtracted but got: $outcome", outcome is ExtractionEngineOutcome.MediaExtracted)
        val extracted = (outcome as ExtractionEngineOutcome.MediaExtracted).result
        assertEquals("Demo TikTok Public Video", extracted.title)
        assertEquals(1, extracted.variants.size)

        val queueOutcome = engine.enqueueExtractedVariant(extracted, extracted.variants.first())
        assertTrue("Expected Queued but got: $queueOutcome", queueOutcome is DirectDownloadQueueOutcome.Queued)
        val request = capturedRequests.single()
        assertEquals("TikTok", request.platformName)

        val directClient = DirectDownloadClient(buildRedirectedTikTokOkHttp(followRedirects = true))
        val destPart = File(tempDir, "tiktok_downloaded.part")
        val downloadHeaders = TikTokScraper.cdnRequestHeadersForUrl(request.sourceUrl)
        val transfer = directClient.downloadToFile(
            rawUrl = request.sourceUrl,
            destinationPartFile = destPart,
            requestHeaders = downloadHeaders
        )

        assertTrue("Expected Completed transfer but got: $transfer", transfer is TransferResult.Completed)
        assertEquals("https://www.tiktok.com/", observedDownloadReferer)
        assertEquals(videoBytes.size.toLong(), destPart.length())
        assertArrayEquals(videoBytes, destPart.readBytes())

        // Metadata-only oEmbed fallback should report informative EmptyResult, never fake media
        val metadataOnlyOutcome = engine.inspectAndExtract("https://www.tiktok.com/@demo/video/7412345678900000001")
        assertTrue("Expected Error for metadata-only page but got: $metadataOnlyOutcome", metadataOnlyOutcome is ExtractionEngineOutcome.Error)
        val emptyErr = (metadataOnlyOutcome as ExtractionEngineOutcome.Error).error as ExtractionError.EmptyResult
        assertTrue(emptyErr.reason.contains("Demo Creator"))
        assertTrue(emptyErr.reason.contains("Public oEmbed Title"))

        // Network 503 failure
        val errorOutcome = engine.inspectAndExtract("https://www.tiktok.com/@demo/video/7412345678900000503")
        assertTrue("Expected Error for 503 page but got: $errorOutcome", errorOutcome is ExtractionEngineOutcome.Error)
        assertTrue((errorOutcome as ExtractionEngineOutcome.Error).error is ExtractionError.NetworkFailure)
    }
}
