package com.cuyax.app.core.download

import android.content.Context
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.work.CoroutineWorker
import androidx.work.ForegroundInfo
import androidx.work.WorkerParameters
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.scraper.platform.tiktok.TikTokScraper
import kotlinx.coroutines.flow.first

class DirectDownloadWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val downloadId = inputData.getString(KEY_DOWNLOAD_ID) ?: return Result.failure()
        val app = applicationContext as? CuyaxApplication ?: return Result.failure()
        val dao = app.database.downloadHistoryDao()
        val client = app.directDownloadClient
        val storage = app.storagePublisher

        val entry = dao.getById(downloadId) ?: return Result.success()
        if (entry.status == HistoryAttemptStatus.COMPLETED.name ||
            entry.status == HistoryAttemptStatus.CANCELLED.name
        ) {
            return Result.success()
        }

        val partFileName = entry.partFileName
            ?: DirectUrlMetadataParser.sanitizeUniquePartFileName(entry.id, entry.title)
        val partFile = java.io.File(storage.stagingDir(), partFileName)

        if (entry.partFileName == null) {
            dao.upsert(
                entry.copy(
                    partFileName = partFileName,
                    status = HistoryAttemptStatus.DOWNLOADING.name,
                    workRequestId = id.toString(),
                    noteEn = "Connecting to server...",
                    noteId = "Menghubungkan ke server..."
                )
            )
        } else {
            dao.updateTransferProgress(
                id = entry.id,
                status = HistoryAttemptStatus.DOWNLOADING.name,
                bytesDownloaded = partFile.takeIf { it.exists() }?.length() ?: entry.bytesDownloaded,
                totalBytes = entry.totalBytes,
                supportsRange = entry.supportsRange,
                eTag = entry.eTag,
                mimeType = entry.mimeType,
                sizeLabel = formatSizeProgress(
                    downloaded = partFile.takeIf { it.exists() }?.length() ?: entry.bytesDownloaded,
                    total = entry.totalBytes,
                    fallback = entry.sizeLabel
                ),
                noteEn = if (entry.supportsRange && partFile.exists() && partFile.length() > 0L) {
                    "Resuming download via HTTP Range..."
                } else {
                    "Downloading..."
                },
                noteId = if (entry.supportsRange && partFile.exists() && partFile.length() > 0L) {
                    "Melanjutkan unduhan via HTTP Range..."
                } else {
                    "Mengunduh..."
                }
            )
        }

        runCatching {
            setForeground(
                createForegroundInfo(
                    downloadId = entry.id,
                    title = entry.title,
                    bytesDownloaded = entry.bytesDownloaded,
                    totalBytes = entry.totalBytes
                )
            )
        }

        val extraHeaders = TikTokScraper.cdnRequestHeadersForUrl(entry.sourceUrl)
        val transferResult = client.downloadToFile(
            rawUrl = entry.sourceUrl,
            destinationPartFile = partFile,
            expectedETag = entry.eTag,
            supportsRangeHint = entry.supportsRange,
            requestHeaders = extraHeaders,
            isCancelled = { isStopped }
        ) { downloaded, total, supportsRange, eTag, mimeType ->
            val currentDbStatus = dao.getById(entry.id)?.status
            if (currentDbStatus == HistoryAttemptStatus.CANCELLED.name) {
                return@downloadToFile
            }
            val sizeLabel = formatSizeProgress(downloaded, total, entry.sizeLabel)
            val progressTextEn = buildProgressNoteEn(downloaded, total)
            val progressTextId = buildProgressNoteId(downloaded, total)

            dao.updateTransferProgress(
                id = entry.id,
                status = HistoryAttemptStatus.DOWNLOADING.name,
                bytesDownloaded = downloaded,
                totalBytes = total,
                supportsRange = supportsRange,
                eTag = eTag,
                mimeType = mimeType ?: entry.mimeType,
                sizeLabel = sizeLabel,
                noteEn = progressTextEn,
                noteId = progressTextId
            )

            DownloadNotifications.updateProgressNotificationIfAllowed(
                context = applicationContext,
                downloadId = entry.id,
                title = entry.title,
                bytesDownloaded = downloaded,
                totalBytes = total
            )
        }

        DownloadNotifications.cancelProgressNotification(applicationContext, entry.id)

        val latestEntry = dao.getById(entry.id)
        if (latestEntry?.status == HistoryAttemptStatus.CANCELLED.name ||
            transferResult is TransferResult.Cancelled
        ) {
            val cancelled = transferResult as? TransferResult.Cancelled
            val bytes = cancelled?.bytesDownloaded
                ?: partFile.takeIf { it.exists() }?.length()
                ?: entry.bytesDownloaded
            val total = cancelled?.totalBytes?.takeIf { it > 0L } ?: entry.totalBytes
            val rangeSupport = cancelled?.supportsRange ?: entry.supportsRange
            dao.upsert(
                (latestEntry ?: entry).copy(
                    status = HistoryAttemptStatus.CANCELLED.name,
                    bytesDownloaded = bytes,
                    totalBytes = total,
                    supportsRange = rangeSupport,
                    eTag = cancelled?.eTag ?: entry.eTag,
                    partFileName = if (rangeSupport && partFile.exists()) partFileName else null,
                    workRequestId = null,
                    sizeLabel = formatSizeProgress(bytes, total, entry.sizeLabel),
                    noteEn = if (rangeSupport && bytes > 0L) {
                        "Cancelled at ${MediaFormatSupport.formatFileSize(bytes)} (resumable)"
                    } else {
                        "Download cancelled by user"
                    },
                    noteId = if (rangeSupport && bytes > 0L) {
                        "Dibatalkan pada ${MediaFormatSupport.formatFileSize(bytes)} (dapat dilanjutkan)"
                    } else {
                        "Unduhan dibatalkan oleh pengguna"
                    }
                )
            )
            if (!rangeSupport) {
                storage.deletePartFile(partFileName)
            }
            return Result.success()
        }

        return when (transferResult) {
            is TransferResult.Completed -> {
                val configuredFolder = runCatching {
                    app.preferencesRepository.preferencesFlow.first().downloadDirectory
                }.getOrDefault("Download/CUYAX")

                val resolvedMime = transferResult.mimeType
                    ?.substringBefore(';')
                    ?.trim()
                    ?.takeIf {
                        it.isNotBlank() &&
                            !it.equals("application/octet-stream", ignoreCase = true) &&
                            !it.equals("binary/octet-stream", ignoreCase = true)
                    }
                    ?: entry.mimeType

                val publishResult = storage.publishToPublicDownloads(
                    partFile = partFile,
                    desiredDisplayName = entry.title,
                    mimeType = resolvedMime,
                    configuredFolder = configuredFolder
                )

                publishResult.fold(
                    onSuccess = { published ->
                        val sizeLabel = MediaFormatSupport.formatFileSize(published.byteSize)
                        dao.markCompleted(
                            id = entry.id,
                            status = HistoryAttemptStatus.COMPLETED.name,
                            attemptedAtEpochMs = System.currentTimeMillis(),
                            bytesDownloaded = published.byteSize,
                            totalBytes = published.byteSize,
                            supportsRange = transferResult.supportsRange,
                            eTag = transferResult.eTag,
                            mimeType = resolvedMime,
                            sizeLabel = sizeLabel,
                            localUriString = published.uriString,
                            partFileName = null,
                            noteEn = "Saved to $configuredFolder ($sizeLabel)",
                            noteId = "Tersimpan di $configuredFolder ($sizeLabel)"
                        )
                        DownloadNotifications.postCompletionNotification(
                            context = applicationContext,
                            downloadId = entry.id,
                            title = published.displayName,
                            sizeLabel = sizeLabel,
                            success = true
                        )
                        Result.success()
                    },
                    onFailure = { err ->
                        val msg = err.message ?: "Unable to save file to device storage"
                        dao.upsert(
                            (latestEntry ?: entry).copy(
                                status = HistoryAttemptStatus.FAILED.name,
                                bytesDownloaded = transferResult.bytesDownloaded,
                                totalBytes = transferResult.totalBytes,
                                workRequestId = null,
                                noteEn = "Storage error: $msg",
                                noteId = "Kesalahan penyimpanan: $msg"
                            )
                        )
                        DownloadNotifications.postCompletionNotification(
                            context = applicationContext,
                            downloadId = entry.id,
                            title = entry.title,
                            sizeLabel = entry.sizeLabel,
                            success = false,
                            errorDetail = msg
                        )
                        Result.failure()
                    }
                )
            }

            is TransferResult.Failed -> {
                val sizeLabel = formatSizeProgress(
                    transferResult.bytesDownloaded,
                    transferResult.totalBytes,
                    entry.sizeLabel
                )
                val resumeHintEn = if (transferResult.supportsRange && transferResult.bytesDownloaded > 0L) {
                    " · Tap Retry to resume"
                } else {
                    ""
                }
                val resumeHintId = if (transferResult.supportsRange && transferResult.bytesDownloaded > 0L) {
                    " · Ketuk Coba Lagi untuk melanjutkan"
                } else {
                    ""
                }
                dao.upsert(
                    (latestEntry ?: entry).copy(
                        status = HistoryAttemptStatus.FAILED.name,
                        attemptedAtEpochMs = System.currentTimeMillis(),
                        bytesDownloaded = transferResult.bytesDownloaded,
                        totalBytes = transferResult.totalBytes,
                        supportsRange = transferResult.supportsRange,
                        eTag = transferResult.eTag ?: entry.eTag,
                        partFileName = if (transferResult.supportsRange && partFile.exists()) partFileName else null,
                        workRequestId = null,
                        sizeLabel = sizeLabel,
                        noteEn = "Failed: ${transferResult.errorMessage}$resumeHintEn",
                        noteId = "Gagal: ${transferResult.errorMessage}$resumeHintId"
                    )
                )
                if (!transferResult.supportsRange) {
                    storage.deletePartFile(partFileName)
                }
                DownloadNotifications.postCompletionNotification(
                    context = applicationContext,
                    downloadId = entry.id,
                    title = entry.title,
                    sizeLabel = sizeLabel,
                    success = false,
                    errorDetail = transferResult.errorMessage
                )
                Result.failure()
            }

            is TransferResult.Cancelled -> Result.success()
        }
    }

    private fun createForegroundInfo(
        downloadId: String,
        title: String,
        bytesDownloaded: Long,
        totalBytes: Long
    ): ForegroundInfo {
        val notificationId = DownloadNotifications.notificationIdFor(downloadId)
        val notification = DownloadNotifications.buildProgressNotification(
            context = applicationContext,
            downloadId = downloadId,
            title = title,
            bytesDownloaded = bytesDownloaded,
            totalBytes = totalBytes
        )
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ForegroundInfo(
                notificationId,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            ForegroundInfo(notificationId, notification)
        }
    }

    private fun formatSizeProgress(downloaded: Long, total: Long, fallback: String): String {
        return when {
            total > 0L -> "${MediaFormatSupport.formatFileSize(downloaded)} / ${MediaFormatSupport.formatFileSize(total)}"
            downloaded > 0L -> MediaFormatSupport.formatFileSize(downloaded)
            else -> fallback
        }
    }

    private fun buildProgressNoteEn(downloaded: Long, total: Long): String {
        return if (total > 0L) {
            val percent = ((downloaded * 100L) / total).toInt().coerceIn(0, 100)
            "Downloading $percent% (${MediaFormatSupport.formatFileSize(downloaded)} / ${MediaFormatSupport.formatFileSize(total)})"
        } else {
            "Downloading (${MediaFormatSupport.formatFileSize(downloaded)})"
        }
    }

    private fun buildProgressNoteId(downloaded: Long, total: Long): String {
        return if (total > 0L) {
            val percent = ((downloaded * 100L) / total).toInt().coerceIn(0, 100)
            "Mengunduh $percent% (${MediaFormatSupport.formatFileSize(downloaded)} / ${MediaFormatSupport.formatFileSize(total)})"
        } else {
            "Mengunduh (${MediaFormatSupport.formatFileSize(downloaded)})"
        }
    }

    companion object {
        const val KEY_DOWNLOAD_ID = "key_download_id"
    }
}
