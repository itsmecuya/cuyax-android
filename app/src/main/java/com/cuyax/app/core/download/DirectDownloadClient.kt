package com.cuyax.app.core.download

import com.cuyax.app.scraper.contract.UrlDetector
import com.cuyax.app.scraper.platform.tiktok.TikTokSessionCookies
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.isActive
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlin.coroutines.coroutineContext

class DirectDownloadClient(
    private val httpClient: OkHttpClient = defaultOkHttpClient()
) {
    suspend fun probe(
        rawUrl: String,
        requestHeaders: Map<String, String> = emptyMap()
    ): ProbeOutcome = withContext(Dispatchers.IO) {
        val inspection = UrlDetector.inspect(rawUrl)
        val normalizedUrl = inspection.normalizedUrl
        if (!inspection.isValid || normalizedUrl == null) {
            return@withContext ProbeOutcome.Failure(
                errorMessage = inspection.errorMessage ?: "Invalid URL",
                isInvalidUrl = true
            )
        }

        val headResult = runCatching {
            val headBuilder = Request.Builder()
                .url(normalizedUrl)
                .head()
                .header("User-Agent", requestHeaders["User-Agent"] ?: USER_AGENT)
            requestHeaders.forEach { (k, v) ->
                if (!k.equals("User-Agent", ignoreCase = true) && v.isNotBlank()) {
                    headBuilder.header(k, v)
                }
            }
            httpClient.newCall(headBuilder.build()).execute().use { response ->
                parseProbeResponse(normalizedUrl, response, isRangeProbe = false)
            }
        }

        val headOutcome = headResult.getOrNull()
        if (headOutcome is ProbeOutcome.Success && headOutcome.metadata.contentLengthBytes >= 0L) {
            return@withContext headOutcome
        }

        // Fall back to a minimal 1-byte Range GET probe when HEAD is unsupported or lacks Content-Length.
        return@withContext runCatching {
            val getBuilder = Request.Builder()
                .url(normalizedUrl)
                .get()
                .header("User-Agent", requestHeaders["User-Agent"] ?: USER_AGENT)
                .header("Range", "bytes=0-0")
            requestHeaders.forEach { (k, v) ->
                if (!k.equals("User-Agent", ignoreCase = true) && v.isNotBlank()) {
                    getBuilder.header(k, v)
                }
            }
            httpClient.newCall(getBuilder.build()).execute().use { response ->
                parseProbeResponse(normalizedUrl, response, isRangeProbe = true)
            }
        }.getOrElse { error ->
            if (headOutcome is ProbeOutcome.Success) {
                headOutcome
            } else {
                ProbeOutcome.Failure(
                    errorMessage = error.message ?: "Unable to connect to server"
                )
            }
        }
    }

    suspend fun downloadToFile(
        rawUrl: String,
        destinationPartFile: File,
        expectedETag: String? = null,
        supportsRangeHint: Boolean = false,
        requestHeaders: Map<String, String> = emptyMap(),
        isCancelled: () -> Boolean = { false },
        onProgress: suspend (
            bytesDownloaded: Long,
            totalBytes: Long,
            supportsRange: Boolean,
            eTag: String?,
            mimeType: String?
        ) -> Unit = { _, _, _, _, _ -> }
    ): TransferResult = withContext(Dispatchers.IO) {
        val inspection = UrlDetector.inspect(rawUrl)
        val normalizedUrl = inspection.normalizedUrl
        if (!inspection.isValid || normalizedUrl == null) {
            return@withContext TransferResult.Failed(
                errorMessage = inspection.errorMessage ?: "Invalid URL",
                isRetryable = false
            )
        }

        destinationPartFile.parentFile?.mkdirs()
        return@withContext executeDownloadAttempt(
            url = normalizedUrl,
            destinationPartFile = destinationPartFile,
            expectedETag = expectedETag,
            supportsRangeHint = supportsRangeHint,
            requestHeaders = requestHeaders,
            allowFreshRetryOn416 = true,
            isCancelled = isCancelled,
            onProgress = onProgress
        )
    }

    private suspend fun executeDownloadAttempt(
        url: String,
        destinationPartFile: File,
        expectedETag: String?,
        supportsRangeHint: Boolean,
        requestHeaders: Map<String, String>,
        allowFreshRetryOn416: Boolean,
        isCancelled: () -> Boolean,
        onProgress: suspend (Long, Long, Boolean, String?, String?) -> Unit
    ): TransferResult {
        if (isCancelled() || !coroutineContext.isActive) {
            val existing = if (destinationPartFile.exists()) destinationPartFile.length() else 0L
            return TransferResult.Cancelled(
                bytesDownloaded = existing,
                totalBytes = -1L,
                supportsRange = supportsRangeHint,
                eTag = expectedETag
            )
        }

        val existingBytes = if (destinationPartFile.exists()) destinationPartFile.length() else 0L
        val attemptResume = existingBytes > 0L && supportsRangeHint
        if (existingBytes > 0L && !supportsRangeHint) {
            destinationPartFile.delete()
        }

        val requestBuilder = Request.Builder()
            .url(url)
            .get()
            .header("User-Agent", requestHeaders["User-Agent"] ?: USER_AGENT)
        requestHeaders.forEach { (k, v) ->
            if (!k.equals("User-Agent", ignoreCase = true) && v.isNotBlank()) {
                requestBuilder.header(k, v)
            }
        }
        if (attemptResume) {
            requestBuilder.header("Range", "bytes=$existingBytes-")
            if (!expectedETag.isNullOrBlank()) {
                requestBuilder.header("If-Range", expectedETag)
            }
        }

        val call = httpClient.newCall(requestBuilder.build())
        var downloaded = if (attemptResume) existingBytes else 0L
        var totalBytes = -1L
        var serverSupportsRange = supportsRangeHint
        var responseETag = expectedETag
        var mimeType: String? = null

        try {
            call.execute().use { response ->
                if (response.code == 416) {
                    val rangeTotal = DirectUrlMetadataParser.parseContentRangeTotal(
                        response.header("Content-Range")
                    )
                    if (rangeTotal != null && existingBytes == rangeTotal && existingBytes > 0L) {
                        return TransferResult.Completed(
                            bytesDownloaded = existingBytes,
                            totalBytes = rangeTotal,
                            mimeType = cleanMime(response),
                            eTag = response.header("ETag") ?: expectedETag,
                            supportsRange = true
                        )
                    }
                    destinationPartFile.delete()
                    if (allowFreshRetryOn416) {
                        return executeDownloadAttempt(
                            url = url,
                            destinationPartFile = destinationPartFile,
                            expectedETag = null,
                            supportsRangeHint = false,
                            requestHeaders = requestHeaders,
                            allowFreshRetryOn416 = false,
                            isCancelled = isCancelled,
                            onProgress = onProgress
                        )
                    }
                    return TransferResult.Failed(
                        errorMessage = "Server rejected Range offset (HTTP 416)",
                        statusCode = 416,
                        bytesDownloaded = 0L,
                        totalBytes = -1L,
                        supportsRange = false
                    )
                }

                if (!response.isSuccessful) {
                    return TransferResult.Failed(
                        errorMessage = "HTTP ${response.code} ${response.message}".trim(),
                        statusCode = response.code,
                        bytesDownloaded = if (attemptResume) existingBytes else 0L,
                        totalBytes = -1L,
                        supportsRange = supportsRangeHint,
                        eTag = expectedETag,
                        isRetryable = response.code >= 500 || response.code == 408 || response.code == 429
                    )
                }

                val body = response.body ?: return TransferResult.Failed(
                    errorMessage = "Empty HTTP response body",
                    statusCode = response.code,
                    bytesDownloaded = existingBytes,
                    supportsRange = supportsRangeHint,
                    eTag = expectedETag
                )

                val isResumed206 = response.code == 206 && attemptResume
                val appendMode = isResumed206
                downloaded = if (isResumed206) existingBytes else 0L

                val bodyLength = body.contentLength()
                totalBytes = when (response.code) {
                    206 -> DirectUrlMetadataParser.parseContentRangeTotal(response.header("Content-Range"))
                        ?: if (bodyLength >= 0L) downloaded + bodyLength else -1L
                    else -> response.header("Content-Length")?.toLongOrNull() ?: bodyLength
                }

                serverSupportsRange = response.code == 206 ||
                    response.header("Accept-Ranges").equals("bytes", ignoreCase = true)
                responseETag = response.header("ETag") ?: expectedETag
                mimeType = cleanMime(response)

                onProgress(downloaded, totalBytes, serverSupportsRange, responseETag, mimeType)

                val buffer = ByteArray(STREAM_BUFFER_BYTES)
                var lastReportedAtMs = System.currentTimeMillis()
                var bytesSinceLastReport = 0L

                FileOutputStream(destinationPartFile, appendMode).use { output ->
                    body.byteStream().use { input ->
                        while (true) {
                            if (isCancelled() || !coroutineContext.isActive) {
                                call.cancel()
                                output.flush()
                                return TransferResult.Cancelled(
                                    bytesDownloaded = downloaded,
                                    totalBytes = totalBytes,
                                    supportsRange = serverSupportsRange,
                                    eTag = responseETag
                                )
                            }

                            val read = input.read(buffer)
                            if (read == -1) break
                            if (read > 0) {
                                output.write(buffer, 0, read)
                                downloaded += read
                                bytesSinceLastReport += read

                                val now = System.currentTimeMillis()
                                if (now - lastReportedAtMs >= PROGRESS_INTERVAL_MS ||
                                    bytesSinceLastReport >= PROGRESS_BYTE_THRESHOLD
                                ) {
                                    lastReportedAtMs = now
                                    bytesSinceLastReport = 0L
                                    onProgress(
                                        downloaded,
                                        totalBytes,
                                        serverSupportsRange,
                                        responseETag,
                                        mimeType
                                    )
                                }
                            }
                        }
                        output.flush()
                    }
                }

                if (isCancelled() || !coroutineContext.isActive) {
                    return TransferResult.Cancelled(
                        bytesDownloaded = downloaded,
                        totalBytes = totalBytes,
                        supportsRange = serverSupportsRange,
                        eTag = responseETag
                    )
                }

                if (totalBytes > 0L && downloaded < totalBytes) {
                    return TransferResult.Failed(
                        errorMessage = "Connection closed early ($downloaded / $totalBytes bytes)",
                        bytesDownloaded = downloaded,
                        totalBytes = totalBytes,
                        supportsRange = serverSupportsRange,
                        eTag = responseETag
                    )
                }

                val finalTotal = if (totalBytes > 0L) totalBytes else downloaded
                onProgress(downloaded, finalTotal, serverSupportsRange, responseETag, mimeType)
                return TransferResult.Completed(
                    bytesDownloaded = downloaded,
                    totalBytes = finalTotal,
                    mimeType = mimeType,
                    eTag = responseETag,
                    supportsRange = serverSupportsRange
                )
            }
        } catch (ce: CancellationException) {
            call.cancel()
            return TransferResult.Cancelled(
                bytesDownloaded = destinationPartFile.takeIf { it.exists() }?.length() ?: downloaded,
                totalBytes = totalBytes,
                supportsRange = serverSupportsRange,
                eTag = responseETag
            )
        } catch (ioe: IOException) {
            val persistedBytes = destinationPartFile.takeIf { it.exists() }?.length() ?: downloaded
            if (isCancelled()) {
                return TransferResult.Cancelled(
                    bytesDownloaded = persistedBytes,
                    totalBytes = totalBytes,
                    supportsRange = serverSupportsRange,
                    eTag = responseETag
                )
            }
            return TransferResult.Failed(
                errorMessage = ioe.message ?: "Network transfer interrupted",
                bytesDownloaded = persistedBytes,
                totalBytes = totalBytes,
                supportsRange = serverSupportsRange,
                eTag = responseETag
            )
        }
    }

    private fun parseProbeResponse(
        requestedUrl: String,
        response: Response,
        isRangeProbe: Boolean
    ): ProbeOutcome {
        if (!response.isSuccessful) {
            return ProbeOutcome.Failure(
                errorMessage = "Server responded with HTTP ${response.code}",
                statusCode = response.code
            )
        }

        val resolvedUrl = response.request.url.toString()
        val contentType = cleanMime(response)
        val contentDisposition = response.header("Content-Disposition")
        val contentRange = response.header("Content-Range")
        val contentLength = if (response.code == 206) {
            DirectUrlMetadataParser.parseContentRangeTotal(contentRange) ?: -1L
        } else {
            response.header("Content-Length")?.toLongOrNull() ?: -1L
        }

        val acceptRanges = response.header("Accept-Ranges")
        val supportsRange = response.code == 206 ||
            acceptRanges.equals("bytes", ignoreCase = true) ||
            (isRangeProbe && contentRange != null)

        val suggestedFileName = DirectUrlMetadataParser.resolveFilename(
            url = resolvedUrl,
            contentDisposition = contentDisposition,
            mimeType = contentType
        )

        return ProbeOutcome.Success(
            DirectUrlProbeResult(
                requestedUrl = requestedUrl,
                resolvedUrl = resolvedUrl,
                suggestedFileName = suggestedFileName,
                mimeType = contentType,
                contentLengthBytes = contentLength,
                supportsRange = supportsRange,
                eTag = response.header("ETag"),
                lastModified = response.header("Last-Modified"),
                httpStatusCode = response.code
            )
        )
    }

    private fun cleanMime(response: Response): String? {
        val headerMime = response.header("Content-Type")?.substringBefore(';')?.trim()
        if (!headerMime.isNullOrBlank()) return headerMime
        return response.body?.contentType()?.let { "${it.type}/${it.subtype}" }
    }

    companion object {
        private const val STREAM_BUFFER_BYTES = 8 * 1024
        private const val PROGRESS_INTERVAL_MS = 250L
        private const val PROGRESS_BYTE_THRESHOLD = 64L * 1024L
        private const val USER_AGENT = "CUYAX-Android/0.1.0 (DirectDownloader)"

        fun defaultOkHttpClient(): OkHttpClient {
            return OkHttpClient.Builder()
                .connectTimeout(20, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .writeTimeout(30, TimeUnit.SECONDS)
                .followRedirects(true)
                .followSslRedirects(true)
                .cookieJar(TikTokSessionCookies.cookieJar)
                .build()
        }
    }
}
