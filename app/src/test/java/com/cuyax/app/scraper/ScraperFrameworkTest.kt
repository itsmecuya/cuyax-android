package com.cuyax.app.scraper

import com.cuyax.app.core.download.DirectDownloadClient
import com.cuyax.app.core.download.TransferResult
import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionProcessStatus
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaKind
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.contract.PlatformScraper
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperHealth
import com.cuyax.app.scraper.contract.ScraperHealthStatus
import com.cuyax.app.scraper.contract.ScraperRegistry
import com.cuyax.app.scraper.contract.UrlDetector
import com.cuyax.app.scraper.engine.DirectDownloadEnqueueBridge
import com.cuyax.app.scraper.engine.DirectDownloadQueueOutcome
import com.cuyax.app.scraper.engine.ExtractedDownloadRequest
import com.cuyax.app.scraper.engine.ExtractionEngine
import com.cuyax.app.scraper.engine.ExtractionEngineOutcome
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.http.ScraperHttpResult
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
import kotlinx.coroutines.delay
import kotlinx.coroutines.test.runTest
import okhttp3.OkHttpClient
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.BufferedReader
import java.io.File
import java.io.IOException
import java.io.InputStreamReader
import java.net.InetAddress
import java.net.ServerSocket
import java.net.SocketTimeoutException
import java.nio.file.Files
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

private class TestFixturePlatformScraper(
    override val platformId: String,
    override val displayName: String,
    override val supportedDomains: List<String>,
    override val status: PlatformStatus = PlatformStatus.AVAILABLE,
    private val block: suspend (String) -> ExtractionResult
) : PlatformScraper {
    override val isImplemented: Boolean = status != PlatformStatus.NOT_IMPLEMENTED
    override val capabilities: ScraperCapabilities = ScraperCapabilities(
        supportsVideo = true,
        supportsAudio = true,
        supportsQualitySelection = true
    )

    override fun canHandle(url: String): Boolean = UrlDetector.matchesAnyDomain(url, supportedDomains)

    override suspend fun extract(url: String): ExtractionResult = block(url)

    override fun health(): ScraperHealth = ScraperHealth(
        platformId = platformId,
        status = ScraperHealthStatus.HEALTHY,
        platformStatus = status,
        note = "Test fixture scraper (unit tests only)"
    )
}

private class RecordingEnqueueBridge : DirectDownloadEnqueueBridge {
    val requests = mutableListOf<ExtractedDownloadRequest>()

    override suspend fun enqueueDirectTransfer(
        request: ExtractedDownloadRequest,
        forceRedownload: Boolean
    ): DirectDownloadQueueOutcome {
        requests += request
        return DirectDownloadQueueOutcome.Queued(
            downloadId = request.downloadId,
            fileName = request.title,
            pausedByBatterySaver = false
        )
    }
}

class ScraperFrameworkTest {
    @Test
    fun defaultCatalogRegistersAll16PlatformsWithHonestStatusesAndNoFakeScrapers() = runTest {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val descriptors = registry.descriptors()

        val expectedIds = setOf(
            "tiktok", "instagram", "youtube", "facebook", "x",
            "spotify", "apple_music", "pinterest", "threads", "reddit",
            "bilibili", "pixiv", "douyin", "rednote", "bandcamp", "terabox"
        )
        assertEquals(16, descriptors.size)
        assertEquals(expectedIds, descriptors.map { it.platformId }.toSet())

        val tiktok = descriptors.first { it.platformId == "tiktok" }
        assertEquals(PlatformStatus.EXPERIMENTAL, tiktok.status)

        val reddit = descriptors.first { it.platformId == "reddit" }
        assertEquals(PlatformStatus.EXPERIMENTAL, reddit.status)
        assertTrue(registry.registeredScrapers().first { it.platformId == "reddit" }.isImplemented)
        val experimentalIds = setOf("instagram", "facebook", "x", "pinterest", "threads")
        experimentalIds.forEach { id ->
            assertEquals(PlatformStatus.EXPERIMENTAL, descriptors.first { it.platformId == id }.status)
            assertTrue(registry.registeredScrapers().first { it.platformId == id }.isImplemented)
        }
        val implementedIds = experimentalIds + setOf("tiktok", "reddit")
        val remaining = descriptors.filter { it.platformId !in implementedIds }
        assertEquals(9, remaining.size)
        assertTrue(remaining.all { it.status == PlatformStatus.NOT_IMPLEMENTED })
        assertTrue(registry.registeredScrapers().filter { it.platformId !in implementedIds }.none { it.isImplemented })
    }

    @Test
    fun knownPlatformUrlsSelectMatchingAdapterAndReturnNotImplementedForUnimplementedPlatforms() = runTest {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val engine = ExtractionEngine(registry)

        // TikTok adapter is implemented/EXPERIMENTAL and selected for TikTok media URLs
        val tiktokScraper = registry.findScraper("https://www.tiktok.com/@creator/video/123")
        assertNotNull(tiktokScraper)
        assertEquals("tiktok", tiktokScraper?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, tiktokScraper?.status)

        val unimplementedPlatformUrls = mapOf(
            "https://youtu.be/dQw4w9WgXcQ" to "youtube",
            "https://open.spotify.com/track/111" to "spotify",
            "https://music.apple.com/us/album/222" to "apple_music",
            "https://www.bilibili.com/video/BV1xx" to "bilibili",
            "https://www.pixiv.net/artworks/555" to "pixiv",
            "https://www.douyin.com/video/666" to "douyin",
            "https://www.xiaohongshu.com/explore/777" to "rednote",
            "https://artist.bandcamp.com/track/song" to "bandcamp",
            "https://1024terabox.com/s/888" to "terabox"
        )

        for ((url, expectedPlatformId) in unimplementedPlatformUrls) {
            val statuses = mutableListOf<ExtractionProcessStatus>()
            val outcome = engine.inspectAndExtract(url) { statuses += it }

            assertTrue("Expected PlatformNotImplemented for $url", outcome is ExtractionEngineOutcome.PlatformNotImplemented)
            val notImpl = outcome as ExtractionEngineOutcome.PlatformNotImplemented
            assertEquals(expectedPlatformId, notImpl.error.platformId)
            assertEquals(PlatformStatus.NOT_IMPLEMENTED, notImpl.descriptor?.status)
            assertEquals(ExtractionProcessStatus.NOT_IMPLEMENTED, statuses.last())
        }
    }

    @Test
    fun unknownDirectUrlRoutesToDirectDownloadInsteadOfScraper() = runTest {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val engine = ExtractionEngine(registry)

        val statuses = mutableListOf<ExtractionProcessStatus>()
        val outcome = engine.inspectAndExtract("https://cdn.example.org/releases/sample.mp4") {
            statuses += it
        }

        assertTrue(outcome is ExtractionEngineOutcome.DirectUrlDetected)
        val direct = outcome as ExtractionEngineOutcome.DirectUrlDetected
        assertTrue(direct.detection.isDirectMedia)
        assertEquals("direct", direct.detection.detectedPlatformId)
        assertEquals(ExtractionProcessStatus.DIRECT_URL_READY, statuses.last())
    }

    @Test
    fun invalidUrlsAreRejectedWithStructuredValidationErrors() = runTest {
        val registry = TargetPlatformCatalog.createDefaultRegistry()
        val engine = ExtractionEngine(registry)

        val invalidInputs = listOf("", "   ", "not-a-url", "https://localhost/clip.mp4", "ftp://example.com/file.mp4")
        for (input in invalidInputs) {
            val outcome = engine.inspectAndExtract(input)
            assertTrue("Expected Error for '$input'", outcome is ExtractionEngineOutcome.Error)
            val errorOutcome = outcome as ExtractionEngineOutcome.Error
            assertTrue(errorOutcome.error is ExtractionError.InvalidUrl)
            assertEquals(ExtractionProcessStatus.FAILED, errorOutcome.processStatus)
        }
    }

    @Test
    fun noMatchingScraperInEmptyRegistryHandlesPlatformUrlWithoutCrashing() = runTest {
        val emptyRegistry = ScraperRegistry()
        val engine = ExtractionEngine(emptyRegistry)

        val outcome = engine.inspectAndExtract("https://www.tiktok.com/@creator/video/99")
        assertTrue(outcome is ExtractionEngineOutcome.Error)
        val err = outcome as ExtractionEngineOutcome.Error
        assertTrue(err.error is ExtractionError.NoMatchingScraper)
        assertEquals("tiktok", (err.error as ExtractionError.NoMatchingScraper).detectedPlatformId)
        assertEquals(ExtractionProcessStatus.NOT_IMPLEMENTED, err.processStatus)
    }

    @Test
    fun modularRegistrySelectionIsolatesPlatformsAndHandlesErrorsCleanly() = runTest {
        val registry = TargetPlatformCatalog.createDefaultRegistry()

        // Replace only Reddit with a test-only fixture scraper; other platform adapters remain isolated.
        val timeoutScraper = TestFixturePlatformScraper(
            platformId = "reddit",
            displayName = "Reddit",
            supportedDomains = listOf("reddit.com", "redd.it")
        ) {
            delay(500)
            ExtractionResult.Failure(ExtractionError.Timeout("late"))
        }
        registry.register(timeoutScraper)

        val shortTimeoutEngine = ExtractionEngine(registry, defaultTimeoutMs = 50L)
        val timeoutOutcome = shortTimeoutEngine.inspectAndExtract("https://www.reddit.com/r/test/comments/1")
        assertTrue(timeoutOutcome is ExtractionEngineOutcome.Error)
        assertTrue((timeoutOutcome as ExtractionEngineOutcome.Error).error is ExtractionError.Timeout)

        // Verify adding/overriding Reddit did not disturb the independent experimental Instagram adapter.
        val instagram = registry.findScraper("https://www.instagram.com/reel/abc123/")
        assertEquals("instagram", instagram?.platformId)
        assertEquals(PlatformStatus.EXPERIMENTAL, instagram?.status)

        // Empty variants on Success must convert to EmptyResult error.
        registry.register(
            TestFixturePlatformScraper(
                platformId = "pinterest",
                displayName = "Pinterest",
                supportedDomains = listOf("pinterest.com", "pin.it")
            ) { url ->
                ExtractionResult.Success(
                    platformId = "pinterest",
                    sourceUrl = url,
                    title = "Text-only pin",
                    variants = emptyList()
                )
            }
        )
        val emptyOutcome = shortTimeoutEngine.inspectAndExtract("https://www.pinterest.com/pin/123/")
        assertTrue(emptyOutcome is ExtractionEngineOutcome.Error)
        val emptyErr = emptyOutcome as ExtractionEngineOutcome.Error
        assertEquals(ExtractionProcessStatus.EMPTY_RESULT, emptyErr.processStatus)
        assertTrue(emptyErr.error is ExtractionError.EmptyResult)

        // Network IOException and SocketTimeoutException from scraper extract() are mapped safely.
        registry.register(
            TestFixturePlatformScraper(
                platformId = "threads",
                displayName = "Threads",
                supportedDomains = listOf("threads.net")
            ) {
                throw IOException("Connection reset by peer")
            }
        )
        val ioOutcome = shortTimeoutEngine.inspectAndExtract("https://www.threads.net/@a/post/1")
        assertTrue(ioOutcome is ExtractionEngineOutcome.Error)
        assertTrue((ioOutcome as ExtractionEngineOutcome.Error).error is ExtractionError.NetworkFailure)

        registry.register(
            TestFixturePlatformScraper(
                platformId = "pixiv",
                displayName = "Pixiv",
                supportedDomains = listOf("pixiv.net")
            ) {
                throw SocketTimeoutException("Read timed out")
            }
        )
        val sockOutcome = shortTimeoutEngine.inspectAndExtract("https://www.pixiv.net/artworks/1")
        assertTrue(sockOutcome is ExtractionEngineOutcome.Error)
        assertTrue((sockOutcome as ExtractionEngineOutcome.Error).error is ExtractionError.Timeout)
    }

    @Test
    fun extractionResultIntegratesWithDirectDownloadBridgeAndRealHttpDownloader() = runTest {
        val serverSocket = ServerSocket(0, 10, InetAddress.getByName("127.0.0.1"))
        val executor = Executors.newSingleThreadExecutor()
        val mediaPayload = ByteArray(32 * 1024) { ((it * 17) % 256).toByte() }
        val tempDir = Files.createTempDirectory("cuyax_scraper_bridge_test").toFile()

        executor.execute {
            while (!serverSocket.isClosed) {
                val sock = runCatching { serverSocket.accept() }.getOrNull() ?: break
                sock.use { client ->
                    val reader = BufferedReader(InputStreamReader(client.getInputStream(), Charsets.US_ASCII))
                    val reqLine = reader.readLine().orEmpty()
                    while (reader.readLine().orEmpty().isNotEmpty()) {
                        // consume headers
                    }
                    val out = client.getOutputStream()
                    if (reqLine.contains("/media/extracted_1080p.mp4")) {
                        val header = "HTTP/1.1 200 OK\r\nContent-Type: video/mp4\r\nContent-Length: ${mediaPayload.size}\r\nConnection: close\r\n\r\n"
                        out.write(header.toByteArray(Charsets.US_ASCII))
                        out.write(mediaPayload)
                    } else if (reqLine.contains("/restricted")) {
                        val header = "HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                        out.write(header.toByteArray(Charsets.US_ASCII))
                    } else {
                        val header = "HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
                        out.write(header.toByteArray(Charsets.US_ASCII))
                    }
                    out.flush()
                }
            }
        }

        try {
            val baseUrl = "http://127.0.0.1:${serverSocket.localPort}"
            val httpClient = ScraperHttpClient(
                OkHttpClient.Builder()
                    .connectTimeout(3, TimeUnit.SECONDS)
                    .readTimeout(3, TimeUnit.SECONDS)
                    .build()
            )

            // Verify ScraperHttpClient maps HTTP 403 to RestrictedContent & HTTP 503 to NetworkFailure.
            val forbidden = httpClient.getText("$baseUrl/restricted")
            assertTrue(forbidden is ScraperHttpResult.Failure)
            assertTrue((forbidden as ScraperHttpResult.Failure).error is ExtractionError.RestrictedContent)

            val serverDown = httpClient.getText("$baseUrl/unavailable")
            assertTrue(serverDown is ScraperHttpResult.Failure)
            assertTrue((serverDown as ScraperHttpResult.Failure).error is ExtractionError.NetworkFailure)

            // Wire a test-only fixture scraper returning a real localhost media URL -> ExtractionEngine -> Bridge -> DirectDownloadClient.
            val registry = TargetPlatformCatalog.createDefaultRegistry(httpClient)
            val mockScraper = TestFixturePlatformScraper(
                platformId = "tiktok",
                displayName = "TikTok",
                supportedDomains = listOf("tiktok.com"),
                status = PlatformStatus.EXPERIMENTAL
            ) { sourceUrl ->
                ExtractionResult.Success(
                    platformId = "tiktok",
                    sourceUrl = sourceUrl,
                    title = "Fixture Public Clip",
                    authorName = "@fixture",
                    variants = listOf(
                        MediaVariant(
                            id = "v-1080",
                            kind = MediaKind.VIDEO,
                            url = "$baseUrl/media/extracted_1080p.mp4",
                            mimeType = "video/mp4",
                            qualityLabel = "1080p",
                            estimatedSizeBytes = mediaPayload.size.toLong()
                        )
                    )
                )
            }
            registry.register(mockScraper)

            val bridge = RecordingEnqueueBridge()
            val engine = ExtractionEngine(registry, enqueueBridge = bridge)

            val extractionOutcome = engine.inspectAndExtract("https://www.tiktok.com/@fixture/video/42")
            assertTrue(extractionOutcome is ExtractionEngineOutcome.MediaExtracted)
            val extracted = (extractionOutcome as ExtractionEngineOutcome.MediaExtracted).result
            assertEquals(1, extracted.variants.size)

            val enqueueOutcome = engine.enqueueExtractedVariant(
                extraction = extracted,
                variant = extracted.variants.first(),
                isHighPriority = true
            )
            assertTrue(enqueueOutcome is DirectDownloadQueueOutcome.Queued)
            assertEquals(1, bridge.requests.size)

            val queuedRequest = bridge.requests.first()
            assertEquals("$baseUrl/media/extracted_1080p.mp4", queuedRequest.sourceUrl)
            assertEquals("TikTok", queuedRequest.platformName)
            assertTrue(queuedRequest.isHighPriority)
            assertTrue(queuedRequest.title.endsWith(".mp4"))

            // Pass the enqueued URL through the actual DirectDownloadClient to verify full end-to-end streaming.
            val directClient = DirectDownloadClient()
            val outputPart = File(tempDir, "${queuedRequest.title}.part")
            val transfer = directClient.downloadToFile(queuedRequest.sourceUrl, outputPart)
            assertTrue(transfer is TransferResult.Completed)
            assertEquals(mediaPayload.size.toLong(), outputPart.length())
            val expectedExperimental = setOf("reddit", "instagram", "facebook", "x", "pinterest", "threads")
            assertTrue(TargetPlatformCatalog.descriptors.filter { it.platformId !in expectedExperimental && it.platformId != "tiktok" }
                .all { it.status == PlatformStatus.NOT_IMPLEMENTED })
        } finally {
            serverSocket.close()
            executor.shutdownNow()
            tempDir.deleteRecursively()
        }
    }
}
