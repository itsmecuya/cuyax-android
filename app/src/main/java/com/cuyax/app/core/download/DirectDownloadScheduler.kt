package com.cuyax.app.core.download

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.workDataOf
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus

class DirectDownloadScheduler(context: Context) {
    private val appContext = context.applicationContext

    fun enqueue(
        downloadId: String,
        constraints: Constraints
    ): String {
        val request = OneTimeWorkRequestBuilder<DirectDownloadWorker>()
            .setInputData(workDataOf(DirectDownloadWorker.KEY_DOWNLOAD_ID to downloadId))
            .setConstraints(constraints)
            .addTag(tagFor(downloadId))
            .build()

        runCatching {
            WorkManager.getInstance(appContext).enqueueUniqueWork(
                uniqueWorkName(downloadId),
                ExistingWorkPolicy.KEEP,
                request
            )
        }
        return request.id.toString()
    }

    fun cancel(downloadId: String) {
        runCatching {
            WorkManager.getInstance(appContext).cancelUniqueWork(uniqueWorkName(downloadId))
        }
        DownloadNotifications.cancelProgressNotification(appContext, downloadId)
    }

    companion object {
        private val ACTIVE_STATUSES = setOf(
            HistoryAttemptStatus.QUEUED.name,
            HistoryAttemptStatus.RETRYING.name,
            HistoryAttemptStatus.ACTIVE.name,
            HistoryAttemptStatus.DOWNLOADING.name
        )

        fun uniqueWorkName(downloadId: String): String = "cuyax_direct_dl_$downloadId"

        fun tagFor(downloadId: String): String = "download_$downloadId"

        fun findActiveDuplicate(
            entries: List<DownloadHistoryEntity>,
            normalizedUrl: String
        ): DownloadHistoryEntity? {
            return entries.firstOrNull { entry ->
                entry.sourceUrl.equals(normalizedUrl, ignoreCase = false) &&
                    entry.status in ACTIVE_STATUSES
            }
        }

        fun findCompletedDuplicate(
            entries: List<DownloadHistoryEntity>,
            normalizedUrl: String
        ): DownloadHistoryEntity? {
            return entries.firstOrNull { entry ->
                entry.sourceUrl.equals(normalizedUrl, ignoreCase = false) &&
                    entry.status == HistoryAttemptStatus.COMPLETED.name
            }
        }
    }
}
