package com.cuyax.app.core

import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.download.DirectDownloadClient
import com.cuyax.app.core.download.DirectDownloadScheduler
import com.cuyax.app.core.download.DirectUrlMetadataParser
import com.cuyax.app.core.download.ProbeOutcome
import com.cuyax.app.core.download.TransferResult
import kotlinx.coroutines.test.runTest
import okhttp3.OkHttpClient
import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.nio.file.Files
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

private data class TestHttpRequest(
    val method: String,
    val path: String,
    val headers: Map<String, String>
)

private class LocalTestHttpServer {
    private val serverSocket = ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"))
    private val executor = Executors.newCachedThreadPool()
    private val routes = ConcurrentHashMap<String, (TestHttpRequest, OutputStream) -> Unit>()
    @Volatile
    private var running = true

    val baseUrl: String = "http://127.0.0.1:${serverSocket.localPort}"

    init {
        executor.execute {
            while (running) {
                val socket = runCatching { serverSocket.accept() }.getOrNull() ?: break
                executor.execute { handleConnection(socket) }
            }
        }
    }

    fun route(path: String, handler: (TestHttpRequest, OutputStream) -> Unit) {
        routes[path] = handler
    }

    private fun handleConnection(socket: Socket) {
        socket.use { sock ->
            val reader = BufferedReader(InputStreamReader(sock.getInputStream(), Charsets.US_ASCII))
            val requestLine = reader.readLine() ?: return
            val parts = requestLine.split(' ')
            if (parts.size < 2) return
            val method = parts[0]
            val fullPath = parts[1].substringBefore('?')

            val headers = mutableMapOf<String, String>()
            while (true) {
                val line = reader.readLine() ?: break
                if (line.isEmpty()) break
                val idx = line.indexOf(':')
                if (idx > 0) {
                    val key = line.substring(0, idx).trim().lowercase()
                    val value = line.substring(idx + 1).trim()
                    headers[key] = value
                }
            }

            val handler = routes[fullPath]
            val out = sock.getOutputStream()
            if (handler == null) {
                writeHeaders(out, 404, "Not Found", mapOf("Content-Length" to "0", "Connection" to "close"))
                out.flush()
            } else {
                runCatching { handler(TestHttpRequest(method, fullPath, headers), out) }
            }
        }
    }

    fun close() {
        running = false
        runCatching { serverSocket.close() }
        executor.shutdownNow()
    }

    companion object {
        fun writeHeaders(
            out: OutputStream,
            statusCode: Int,
            reason: String,
            headers: Map<String, String>
        ) {
            val sb = StringBuilder("HTTP/1.1 $statusCode $reason\r\n")
            headers.forEach { (k, v) -> sb.append("$k: $v\r\n") }
            sb.append("\r\n")
            out.write(sb.toString().toByteArray(Charsets.US_ASCII))
        }
    }
}

class DirectDownloadClientTest {
    private lateinit var server: LocalTestHttpServer
    private lateinit var tempDir: File
    private lateinit var client: DirectDownloadClient

    @Before
    fun setUp() {
        server = LocalTestHttpServer()
        tempDir = Files.createTempDirectory("cuyax_dl_test").toFile()
        client = DirectDownloadClient(
            OkHttpClient.Builder()
                .connectTimeout(5, TimeUnit.SECONDS)
                .readTimeout(5, TimeUnit.SECONDS)
                .build()
        )
    }

    @After
    fun tearDown() {
        server.close()
        tempDir.deleteRecursively()
    }

    @Test
    fun probeReadsHeadMetadataIncludingDispositionLengthAndRange() = runTest {
        val payload = ByteArray(4096) { (it % 251).toByte() }
        server.route("/assets/video") { req, out ->
            LocalTestHttpServer.writeHeaders(
                out = out,
                statusCode = 200,
                reason = "OK",
                headers = mapOf(
                    "Content-Type" to "video/mp4",
                    "Content-Disposition" to "attachment; filename=\"demo_clip.mp4\"",
                    "Accept-Ranges" to "bytes",
                    "ETag" to "\"etag-123\"",
                    "Content-Length" to payload.size.toString(),
                    "Connection" to "close"
                )
            )
            if (req.method != "HEAD") {
                out.write(payload)
            }
            out.flush()
        }

        val outcome = client.probe("${server.baseUrl}/assets/video")
        assertTrue(outcome is ProbeOutcome.Success)
        val meta = (outcome as ProbeOutcome.Success).metadata
        assertEquals("demo_clip.mp4", meta.suggestedFileName)
        assertEquals("video/mp4", meta.mimeType)
        assertEquals(4096L, meta.contentLengthBytes)
        assertTrue(meta.supportsRange)
        assertEquals("\"etag-123\"", meta.eTag)
        assertEquals(200, meta.httpStatusCode)
    }

    @Test
    fun probeFallsBackToRangeGetWhenHeadReturns405() = runTest {
        val payload = ByteArray(1024) { (it % 97).toByte() }
        server.route("/fallback.bin") { req, out ->
            if (req.method == "HEAD") {
                LocalTestHttpServer.writeHeaders(
                    out, 405, "Method Not Allowed",
                    mapOf("Content-Length" to "0", "Connection" to "close")
                )
                out.flush()
                return@route
            }
            val range = req.headers["range"]
            if (range == "bytes=0-0") {
                LocalTestHttpServer.writeHeaders(
                    out = out,
                    statusCode = 206,
                    reason = "Partial Content",
                    headers = mapOf(
                        "Content-Type" to "application/octet-stream",
                        "Content-Range" to "bytes 0-0/${payload.size}",
                        "Content-Length" to "1",
                        "Connection" to "close"
                    )
                )
                out.write(byteArrayOf(payload[0]))
            } else {
                LocalTestHttpServer.writeHeaders(
                    out = out,
                    statusCode = 200,
                    reason = "OK",
                    headers = mapOf(
                        "Content-Length" to payload.size.toString(),
                        "Connection" to "close"
                    )
                )
                out.write(payload)
            }
            out.flush()
        }

        val outcome = client.probe("${server.baseUrl}/fallback.bin")
        assertTrue(outcome is ProbeOutcome.Success)
        val meta = (outcome as ProbeOutcome.Success).metadata
        assertEquals("fallback.bin", meta.suggestedFileName)
        assertEquals(1024L, meta.contentLengthBytes)
        assertTrue(meta.supportsRange)
        assertEquals(206, meta.httpStatusCode)
    }

    @Test
    fun validDirectUrlStreamsExactFileBytesAndReportsProgress() = runTest {
        val payloadSize = 256 * 1024 // 256 KiB
        val expectedBytes = ByteArray(payloadSize) { ((it * 31) % 256).toByte() }
        server.route("/media/sample_pack.mp4") { _, out ->
            LocalTestHttpServer.writeHeaders(
                out = out,
                statusCode = 200,
                reason = "OK",
                headers = mapOf(
                    "Content-Type" to "video/mp4",
                    "Accept-Ranges" to "bytes",
                    "Content-Length" to expectedBytes.size.toString(),
                    "Connection" to "close"
                )
            )
            var offset = 0
            val chunk = 16 * 1024
            while (offset < expectedBytes.size) {
                val count = minOf(chunk, expectedBytes.size - offset)
                out.write(expectedBytes, offset, count)
                offset += count
            }
            out.flush()
        }

        val partFile = File(tempDir, "sample_pack.mp4.part")
        val reportedBytes = mutableListOf<Long>()

        val result = client.downloadToFile(
            rawUrl = "${server.baseUrl}/media/sample_pack.mp4",
            destinationPartFile = partFile
        ) { downloaded, _, _, _, _ ->
            reportedBytes += downloaded
        }

        assertTrue(result is TransferResult.Completed)
        val completed = result as TransferResult.Completed
        assertEquals(payloadSize.toLong(), completed.bytesDownloaded)
        assertEquals(payloadSize.toLong(), completed.totalBytes)
        assertEquals("video/mp4", completed.mimeType)
        assertTrue(completed.supportsRange)
        assertTrue(partFile.exists())
        assertEquals(payloadSize.toLong(), partFile.length())
        assertArrayEquals(expectedBytes, partFile.readBytes())
        assertEquals(payloadSize.toLong(), reportedBytes.last())
    }

    @Test
    fun invalidUrlsFailCleanlyWithoutNetworkTransfer() = runTest {
        val partFile = File(tempDir, "invalid.part")

        val probeFtp = client.probe("ftp://example.com/archive.zip")
        assertTrue(probeFtp is ProbeOutcome.Failure)
        assertTrue((probeFtp as ProbeOutcome.Failure).isInvalidUrl)

        val transferMalformed = client.downloadToFile("not-a-valid-url", partFile)
        assertTrue(transferMalformed is TransferResult.Failed)
        val failed = transferMalformed as TransferResult.Failed
        assertFalse(failed.isRetryable)
        assertFalse(partFile.exists())
    }

    @Test
    fun serverErrorReturnsFailedWithHttpStatus() = runTest {
        server.route("/broken/file.mp4") { _, out ->
            LocalTestHttpServer.writeHeaders(
                out, 500, "Internal Server Error",
                mapOf("Content-Length" to "0", "Connection" to "close")
            )
            out.flush()
        }

        val partFile = File(tempDir, "broken.part")
        val result = client.downloadToFile("${server.baseUrl}/broken/file.mp4", partFile)

        assertTrue(result is TransferResult.Failed)
        val failed = result as TransferResult.Failed
        assertEquals(500, failed.statusCode)
        assertTrue(failed.isRetryable)
    }

    @Test
    fun truncatedConnectionDropReportsFailureAndPreservesResumablePart() = runTest {
        val totalSize = 64 * 1024
        val partialChunk = ByteArray(16 * 1024) { 0x4A }
        server.route("/drop.bin") { _, out ->
            LocalTestHttpServer.writeHeaders(
                out = out,
                statusCode = 200,
                reason = "OK",
                headers = mapOf(
                    "Accept-Ranges" to "bytes",
                    "ETag" to "\"drop-v1\"",
                    "Content-Length" to totalSize.toString(),
                    "Connection" to "close"
                )
            )
            out.write(partialChunk)
            out.flush()
            // Handler finishes so socket closes early after 16 KiB instead of 64 KiB
        }

        val partFile = File(tempDir, "drop.bin.part")
        val result = client.downloadToFile("${server.baseUrl}/drop.bin", partFile)

        assertTrue(result is TransferResult.Failed)
        val failed = result as TransferResult.Failed
        assertTrue(failed.supportsRange)
        assertEquals("\"drop-v1\"", failed.eTag)
        assertTrue(partFile.exists())
        assertTrue(partFile.length() in 1L until totalSize.toLong())
    }

    @Test
    fun rangeResumeAppends206TailAndReconstructsExactFile() = runTest {
        val fullPayload = ByteArray(128 * 1024) { ((it * 13 + 7) % 256).toByte() }
        val splitPoint = 48 * 1024
        val requestCount = AtomicInteger(0)

        server.route("/resumable.bin") { req, out ->
            val attempt = requestCount.incrementAndGet()
            val rangeHeader = req.headers["range"]
            if (attempt == 1 || rangeHeader == null) {
                LocalTestHttpServer.writeHeaders(
                    out = out,
                    statusCode = 200,
                    reason = "OK",
                    headers = mapOf(
                        "Accept-Ranges" to "bytes",
                        "ETag" to "\"resume-etag\"",
                        "Content-Type" to "application/octet-stream",
                        "Content-Length" to fullPayload.size.toString(),
                        "Connection" to "close"
                    )
                )
                out.write(fullPayload, 0, splitPoint)
                out.flush()
            } else {
                val startOffset = rangeHeader.removePrefix("bytes=").substringBefore('-').toInt()
                val remaining = fullPayload.size - startOffset
                LocalTestHttpServer.writeHeaders(
                    out = out,
                    statusCode = 206,
                    reason = "Partial Content",
                    headers = mapOf(
                        "Accept-Ranges" to "bytes",
                        "ETag" to "\"resume-etag\"",
                        "Content-Type" to "application/octet-stream",
                        "Content-Range" to "bytes $startOffset-${fullPayload.size - 1}/${fullPayload.size}",
                        "Content-Length" to remaining.toString(),
                        "Connection" to "close"
                    )
                )
                out.write(fullPayload, startOffset, remaining)
                out.flush()
            }
        }

        val partFile = File(tempDir, "resumable.bin.part")
        val firstAttempt = client.downloadToFile("${server.baseUrl}/resumable.bin", partFile)
        assertTrue(firstAttempt is TransferResult.Failed)
        val firstFailed = firstAttempt as TransferResult.Failed
        assertTrue(firstFailed.supportsRange)
        assertEquals(splitPoint.toLong(), partFile.length())

        val secondAttempt = client.downloadToFile(
            rawUrl = "${server.baseUrl}/resumable.bin",
            destinationPartFile = partFile,
            expectedETag = firstFailed.eTag,
            supportsRangeHint = firstFailed.supportsRange
        )

        assertTrue(secondAttempt is TransferResult.Completed)
        val completed = secondAttempt as TransferResult.Completed
        assertEquals(fullPayload.size.toLong(), completed.bytesDownloaded)
        assertEquals(fullPayload.size.toLong(), completed.totalBytes)
        assertArrayEquals(fullPayload, partFile.readBytes())
    }

    @Test
    fun nonRangeServerResetsPartialFileInsteadOfCorrupting() = runTest {
        val payload = ByteArray(1024) { (it % 199).toByte() }
        server.route("/no_range.dat") { _, out ->
            LocalTestHttpServer.writeHeaders(
                out = out,
                statusCode = 200,
                reason = "OK",
                headers = mapOf(
                    "Content-Length" to payload.size.toString(),
                    "Connection" to "close"
                )
            )
            out.write(payload)
            out.flush()
        }

        val partFile = File(tempDir, "no_range.dat.part")
        partFile.writeBytes(ByteArray(300) { 0x7F })

        val result = client.downloadToFile(
            rawUrl = "${server.baseUrl}/no_range.dat",
            destinationPartFile = partFile,
            supportsRangeHint = false
        )

        assertTrue(result is TransferResult.Completed)
        assertEquals(payload.size.toLong(), partFile.length())
        assertArrayEquals(payload, partFile.readBytes())
    }

    @Test
    fun cancellationStopsStreamingMidTransfer() = runTest {
        val totalSize = 512 * 1024
        val chunk = ByteArray(16 * 1024) { 0x22 }
        server.route("/slow_stream.bin") { _, out ->
            LocalTestHttpServer.writeHeaders(
                out = out,
                statusCode = 200,
                reason = "OK",
                headers = mapOf(
                    "Accept-Ranges" to "bytes",
                    "Content-Length" to totalSize.toString(),
                    "Connection" to "close"
                )
            )
            repeat(totalSize / chunk.size) {
                out.write(chunk)
                out.flush()
                Thread.sleep(20)
            }
        }

        val cancelFlag = AtomicBoolean(false)
        val partFile = File(tempDir, "slow_stream.bin.part")
        val result = client.downloadToFile(
            rawUrl = "${server.baseUrl}/slow_stream.bin",
            destinationPartFile = partFile,
            isCancelled = { cancelFlag.get() },
            onProgress = { downloaded, _, _, _, _ ->
                if (downloaded >= 32 * 1024) {
                    cancelFlag.set(true)
                }
            }
        )

        assertTrue(result is TransferResult.Cancelled)
        val cancelled = result as TransferResult.Cancelled
        assertTrue(cancelled.bytesDownloaded < totalSize.toLong())
    }

    @Test
    fun duplicateDetectionIdentifiesActiveAndCompletedUrls() {
        val targetUrl = "https://cdn.example.com/archive.zip"
        val entries = listOf(
            DownloadHistoryEntity(
                id = "1",
                title = "archive.zip",
                sourceUrl = targetUrl,
                platformName = "Direct HTTP/HTTPS URL",
                status = HistoryAttemptStatus.DOWNLOADING.name,
                attemptedAtEpochMs = 100L,
                sizeLabel = "1.0 MB",
                noteEn = "",
                noteId = ""
            ),
            DownloadHistoryEntity(
                id = "2",
                title = "old.zip",
                sourceUrl = "https://cdn.example.com/old.zip",
                platformName = "Direct HTTP/HTTPS URL",
                status = HistoryAttemptStatus.COMPLETED.name,
                attemptedAtEpochMs = 90L,
                sizeLabel = "2.0 MB",
                noteEn = "",
                noteId = ""
            ),
            DownloadHistoryEntity(
                id = "3",
                title = "cancelled.zip",
                sourceUrl = "https://cdn.example.com/cancelled.zip",
                platformName = "Direct HTTP/HTTPS URL",
                status = HistoryAttemptStatus.CANCELLED.name,
                attemptedAtEpochMs = 80L,
                sizeLabel = "—",
                noteEn = "",
                noteId = ""
            )
        )

        assertNotNull(DirectDownloadScheduler.findActiveDuplicate(entries, targetUrl))
        assertNull(DirectDownloadScheduler.findCompletedDuplicate(entries, targetUrl))
        assertNull(DirectDownloadScheduler.findActiveDuplicate(entries, "https://cdn.example.com/old.zip"))
        assertNotNull(DirectDownloadScheduler.findCompletedDuplicate(entries, "https://cdn.example.com/old.zip"))
        assertNull(DirectDownloadScheduler.findActiveDuplicate(entries, "https://cdn.example.com/cancelled.zip"))
    }

    @Test
    fun metadataParserHandlesDispositionContentRangeAndMimeExtensions() {
        val resolved = DirectUrlMetadataParser.resolveFilename(
            url = "https://cdn.example.com/download?id=42",
            contentDisposition = "attachment; filename*=UTF-8''My%20Release%20File.pdf",
            mimeType = "application/pdf"
        )
        assertEquals("My_Release_File.pdf", resolved)

        val fallbackExt = DirectUrlMetadataParser.resolveFilename(
            url = "https://cdn.example.com/stream/asset",
            contentDisposition = null,
            mimeType = "video/mp4; codecs=\"avc1\""
        )
        assertEquals("asset.mp4", fallbackExt)

        assertEquals(65536L, DirectUrlMetadataParser.parseContentRangeTotal("bytes 0-1023/65536"))
        assertNull(DirectUrlMetadataParser.parseContentRangeTotal("bytes */*"))
        assertEquals("dl-1_my_file.mp4.part", DirectUrlMetadataParser.sanitizeUniquePartFileName("dl-1", "my file.mp4"))
    }
}
