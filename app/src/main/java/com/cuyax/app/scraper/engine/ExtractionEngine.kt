package com.cuyax.app.scraper.engine

import com.cuyax.app.core.database.DownloadHistoryDao
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.download.DirectDownloadScheduler
import com.cuyax.app.core.download.DirectUrlMetadataParser
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.power.BatteryPowerMonitor
import com.cuyax.app.core.power.DownloadPowerPolicy
import com.cuyax.app.core.preferences.CuyaxPreferencesRepository
import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionProcessStatus
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperDescriptor
import com.cuyax.app.scraper.contract.ScraperRegistry
import com.cuyax.app.scraper.contract.UrlDetectionOutcome
import com.cuyax.app.scraper.contract.UrlDetector
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withTimeout
import java.io.IOException
import java.net.SocketTimeoutException
import java.util.UUID

sealed interface DirectDownloadQueueOutcome {
    data class Queued(
        val downloadId: String,
        val fileName: String,
        val pausedByBatterySaver: Boolean
    ) : DirectDownloadQueueOutcome

    data class DuplicateActive(val existing: DownloadHistoryEntity) : DirectDownloadQueueOutcome
    data class ConfirmRedownload(val existing: DownloadHistoryEntity) : DirectDownloadQueueOutcome
    data class Rejected(val reason: String) : DirectDownloadQueueOutcome
}

data class ExtractedDownloadRequest(
    val downloadId: String,
    val title: String,
    val sourceUrl: String,
    val platformName: String,
    val mimeType: String,
    val estimatedSizeBytes: Long,
    val isHighPriority: Boolean
)

/**
 * Abstraction decoupling the scraper ExtractionEngine from Android Room / WorkManager
 * so integration tests can verify handoff cleanly on JVM without Android framework mocks.
 */
interface DirectDownloadEnqueueBridge {
    suspend fun enqueueDirectTransfer(
        request: ExtractedDownloadRequest,
        forceRedownload: Boolean
    ): DirectDownloadQueueOutcome
}

class RoomDirectDownloadBridge(
    private val dao: DownloadHistoryDao,
    private val scheduler: DirectDownloadScheduler,
    private val preferencesRepository: CuyaxPreferencesRepository,
    private val batteryPowerMonitor: BatteryPowerMonitor
) : DirectDownloadEnqueueBridge {
    override suspend fun enqueueDirectTransfer(
        request: ExtractedDownloadRequest,
        forceRedownload: Boolean
    ): DirectDownloadQueueOutcome {
        val inspection = UrlDetector.inspect(request.sourceUrl)
        val normalizedUrl = inspection.normalizedUrl
        if (!inspection.isValid || normalizedUrl == null) {
            return DirectDownloadQueueOutcome.Rejected(
                inspection.errorMessage ?: "Extracted media URL is not valid HTTP/HTTPS."
            )
        }

        val existingByUrl = dao.getBySourceUrl(normalizedUrl)
        val activeDuplicate = DirectDownloadScheduler.findActiveDuplicate(existingByUrl, normalizedUrl)
        if (activeDuplicate != null) {
            return DirectDownloadQueueOutcome.DuplicateActive(activeDuplicate)
        }

        if (!forceRedownload) {
            val completedDuplicate = DirectDownloadScheduler.findCompletedDuplicate(existingByUrl, normalizedUrl)
            if (completedDuplicate != null) {
                return DirectDownloadQueueOutcome.ConfirmRedownload(completedDuplicate)
            }
        }

        val prefs = preferencesRepository.preferencesFlow.first()
        batteryPowerMonitor.refresh()
        val powerStatus = batteryPowerMonitor.statusFlow.value
        val restricted = DownloadPowerPolicy.shouldRestrictDownload(
            batterySaverEnabled = prefs.batterySaverEnabled,
            powerStatus = powerStatus,
            isHighPriority = request.isHighPriority
        )

        val totalBytes = request.estimatedSizeBytes.takeIf { it > 0L } ?: -1L
        val sizeLabel = if (totalBytes > 0L) {
            MediaFormatSupport.formatFileSize(totalBytes)
        } else {
            "—"
        }
        val partFileName = DirectUrlMetadataParser.sanitizeUniquePartFileName(request.downloadId, request.title)

        val entry = DownloadHistoryEntity(
            id = request.downloadId,
            title = request.title,
            sourceUrl = normalizedUrl,
            platformName = request.platformName,
            status = HistoryAttemptStatus.QUEUED.name,
            attemptedAtEpochMs = System.currentTimeMillis(),
            sizeLabel = sizeLabel,
            noteEn = when {
                restricted -> "Paused by Battery Saver — waiting for charger or Battery Saver off"
                request.isHighPriority -> "Queued with high priority"
                else -> "Queued for direct HTTP/HTTPS transfer"
            },
            noteId = when {
                restricted -> "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
                request.isHighPriority -> "Diantrekan dengan prioritas tinggi"
                else -> "Diantrekan untuk transfer HTTP/HTTPS langsung"
            },
            isHighPriority = request.isHighPriority,
            queueOrder = System.currentTimeMillis(),
            bytesDownloaded = 0L,
            totalBytes = totalBytes,
            supportsRange = false,
            mimeType = request.mimeType,
            partFileName = partFileName
        )

        dao.upsert(entry)

        if (!restricted) {
            val constraints = DownloadPowerPolicy.buildWorkConstraints(
                wifiOnly = prefs.wifiOnly,
                batterySaverEnabled = prefs.batterySaverEnabled,
                powerStatus = powerStatus,
                isHighPriority = request.isHighPriority
            )
            val workId = scheduler.enqueue(entry.id, constraints)
            dao.updateWorkRequestId(entry.id, workId)
        }

        return DirectDownloadQueueOutcome.Queued(
            downloadId = entry.id,
            fileName = entry.title,
            pausedByBatterySaver = restricted
        )
    }
}

sealed interface ExtractionEngineOutcome {
    data class DirectUrlDetected(
        val detection: UrlDetectionOutcome
    ) : ExtractionEngineOutcome

    data class MediaExtracted(
        val detection: UrlDetectionOutcome,
        val result: ExtractionResult.Success,
        val descriptor: ScraperDescriptor?
    ) : ExtractionEngineOutcome

    data class PlatformNotImplemented(
        val detection: UrlDetectionOutcome,
        val descriptor: ScraperDescriptor?,
        val error: ExtractionError.NotYetImplemented
    ) : ExtractionEngineOutcome

    data class Error(
        val detection: UrlDetectionOutcome?,
        val processStatus: ExtractionProcessStatus,
        val error: ExtractionError,
        val descriptor: ScraperDescriptor? = null
    ) : ExtractionEngineOutcome
}

class ExtractionEngine(
    private val scraperRegistry: ScraperRegistry,
    private val enqueueBridge: DirectDownloadEnqueueBridge? = null,
    private val defaultTimeoutMs: Long = 20_000L
) {
    suspend fun inspectAndExtract(
        rawUrl: String,
        onStatusChange: (ExtractionProcessStatus) -> Unit = {}
    ): ExtractionEngineOutcome {
        onStatusChange(ExtractionProcessStatus.VALIDATING_URL)
        val detection = scraperRegistry.inspectUrl(rawUrl)
        val normalizedUrl = detection.normalizedUrl
        if (!detection.isValid || normalizedUrl == null) {
            onStatusChange(ExtractionProcessStatus.FAILED)
            return ExtractionEngineOutcome.Error(
                detection = detection,
                processStatus = ExtractionProcessStatus.FAILED,
                error = ExtractionError.InvalidUrl(rawUrl, detection.errorKey)
            )
        }

        onStatusChange(ExtractionProcessStatus.SELECTING_SCRAPER)
        val scraper = scraperRegistry.findScraper(normalizedUrl)
        if (scraper == null) {
            return if (detection.isDirectMedia) {
                onStatusChange(ExtractionProcessStatus.DIRECT_URL_READY)
                ExtractionEngineOutcome.DirectUrlDetected(detection)
            } else {
                val noMatcherError = ExtractionError.NoMatchingScraper(
                    host = detection.host ?: "unknown",
                    detectedPlatformId = detection.detectedPlatformId,
                    plannedPhase = detection.plannedPhase
                )
                onStatusChange(ExtractionProcessStatus.NOT_IMPLEMENTED)
                ExtractionEngineOutcome.Error(
                    detection = detection,
                    processStatus = ExtractionProcessStatus.NOT_IMPLEMENTED,
                    error = noMatcherError
                )
            }
        }

        val descriptor = scraper.descriptor()
        if (!scraper.isImplemented || scraper.status == PlatformStatus.NOT_IMPLEMENTED) {
            onStatusChange(ExtractionProcessStatus.NOT_IMPLEMENTED)
            return ExtractionEngineOutcome.PlatformNotImplemented(
                detection = detection,
                descriptor = descriptor,
                error = ExtractionError.NotYetImplemented(
                    platformId = scraper.platformId,
                    plannedPhase = scraper.plannedPhase
                )
            )
        }

        onStatusChange(ExtractionProcessStatus.EXTRACTING)
        val rawResult = try {
            withTimeout(defaultTimeoutMs) {
                scraper.extract(normalizedUrl)
            }
        } catch (timeout: TimeoutCancellationException) {
            onStatusChange(ExtractionProcessStatus.FAILED)
            return ExtractionEngineOutcome.Error(
                detection = detection,
                processStatus = ExtractionProcessStatus.FAILED,
                error = ExtractionError.Timeout("Extraction timed out after ${defaultTimeoutMs}ms"),
                descriptor = descriptor
            )
        } catch (ce: CancellationException) {
            throw ce
        } catch (timeout: SocketTimeoutException) {
            onStatusChange(ExtractionProcessStatus.FAILED)
            return ExtractionEngineOutcome.Error(
                detection = detection,
                processStatus = ExtractionProcessStatus.FAILED,
                error = ExtractionError.Timeout(timeout.message ?: "Platform connection timed out"),
                descriptor = descriptor
            )
        } catch (io: IOException) {
            onStatusChange(ExtractionProcessStatus.FAILED)
            return ExtractionEngineOutcome.Error(
                detection = detection,
                processStatus = ExtractionProcessStatus.FAILED,
                error = ExtractionError.NetworkFailure(io.message ?: "Platform connection failed"),
                descriptor = descriptor
            )
        } catch (unexpected: Throwable) {
            onStatusChange(ExtractionProcessStatus.FAILED)
            return ExtractionEngineOutcome.Error(
                detection = detection,
                processStatus = ExtractionProcessStatus.FAILED,
                error = ExtractionError.NetworkFailure(unexpected.message ?: "Unexpected extractor error"),
                descriptor = descriptor
            )
        }

        return when (rawResult) {
            is ExtractionResult.Success -> {
                if (rawResult.variants.isEmpty()) {
                    onStatusChange(ExtractionProcessStatus.EMPTY_RESULT)
                    ExtractionEngineOutcome.Error(
                        detection = detection,
                        processStatus = ExtractionProcessStatus.EMPTY_RESULT,
                        error = ExtractionError.EmptyResult(
                            platformId = scraper.platformId,
                            reason = "No downloadable public media variants found on this page."
                        ),
                        descriptor = descriptor
                    )
                } else {
                    onStatusChange(ExtractionProcessStatus.MEDIA_READY)
                    ExtractionEngineOutcome.MediaExtracted(
                        detection = detection,
                        result = rawResult,
                        descriptor = descriptor
                    )
                }
            }

            is ExtractionResult.Failure -> {
                val nextStatus = when (rawResult.error) {
                    is ExtractionError.EmptyResult -> ExtractionProcessStatus.EMPTY_RESULT
                    is ExtractionError.NotYetImplemented,
                    is ExtractionError.NoMatchingScraper -> ExtractionProcessStatus.NOT_IMPLEMENTED
                    else -> ExtractionProcessStatus.FAILED
                }
                onStatusChange(nextStatus)
                if (rawResult.error is ExtractionError.NotYetImplemented) {
                    ExtractionEngineOutcome.PlatformNotImplemented(
                        detection = detection,
                        descriptor = descriptor,
                        error = rawResult.error
                    )
                } else {
                    ExtractionEngineOutcome.Error(
                        detection = detection,
                        processStatus = nextStatus,
                        error = rawResult.error,
                        descriptor = descriptor
                    )
                }
            }
        }
    }

    suspend fun enqueueExtractedVariant(
        extraction: ExtractionResult.Success,
        variant: MediaVariant,
        isHighPriority: Boolean = false,
        forceRedownload: Boolean = false
    ): DirectDownloadQueueOutcome {
        val bridge = enqueueBridge ?: return DirectDownloadQueueOutcome.Rejected(
            "Download queue bridge is not configured."
        )
        val inspection = UrlDetector.inspect(variant.url)
        if (!inspection.isValid || inspection.normalizedUrl == null) {
            return DirectDownloadQueueOutcome.Rejected(
                inspection.errorMessage ?: "Invalid extracted media URL."
            )
        }

        val descriptor = scraperRegistry.findDescriptor(extraction.platformId)
        val cleanTitle = extraction.title.trim().take(72)
        val cleanQuality = variant.qualityLabel?.trim()?.take(24)
        val rawTitle = listOfNotNull(
            cleanTitle.takeIf { it.isNotEmpty() },
            cleanQuality?.takeIf { it.isNotEmpty() }
        ).joinToString("_")
        val safeBaseName = DirectUrlMetadataParser.sanitizeFileName(rawTitle)
        val expectedExt = extensionForMime(variant.mimeType)
        val resolvedName = if (expectedExt != null && !safeBaseName.lowercase().endsWith(".$expectedExt")) {
            "$safeBaseName.$expectedExt"
        } else {
            DirectUrlMetadataParser.resolveFilename(
                url = inspection.normalizedUrl,
                contentDisposition = null,
                mimeType = variant.mimeType
            )
        }

        val request = ExtractedDownloadRequest(
            downloadId = "ext-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(5)}",
            title = resolvedName,
            sourceUrl = inspection.normalizedUrl,
            platformName = descriptor?.platformName ?: extraction.platformId,
            mimeType = variant.mimeType,
            estimatedSizeBytes = variant.estimatedSizeBytes ?: -1L,
            isHighPriority = isHighPriority
        )
        return bridge.enqueueDirectTransfer(request, forceRedownload = forceRedownload)
    }

    private fun extensionForMime(mimeType: String?): String? {
        val clean = mimeType?.substringBefore(';')?.trim()?.lowercase() ?: return null
        return when (clean) {
            "video/mp4" -> "mp4"
            "video/webm" -> "webm"
            "video/quicktime" -> "mov"
            "audio/mpeg" -> "mp3"
            "audio/mp4" -> "m4a"
            "audio/wav", "audio/x-wav" -> "wav"
            "image/jpeg" -> "jpg"
            "image/png" -> "png"
            "image/webp" -> "webp"
            else -> null
        }
    }
}
