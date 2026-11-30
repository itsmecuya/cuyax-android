package com.cuyax.app.core.download

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.database.HistoryAttemptStatus
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class DownloadCancelReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
        if (context == null || intent?.action != ACTION_CANCEL_DOWNLOAD) return
        val downloadId = intent.getStringExtra(EXTRA_DOWNLOAD_ID) ?: return
        val app = context.applicationContext as? CuyaxApplication ?: return
        val pendingResult = goAsync()

        app.downloadScheduler.cancel(downloadId)
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
            try {
                app.database.downloadHistoryDao().updateAttemptStatus(
                    id = downloadId,
                    status = HistoryAttemptStatus.CANCELLED.name,
                    attemptedAtEpochMs = System.currentTimeMillis(),
                    noteEn = "Download cancelled by user",
                    noteId = "Unduhan dibatalkan oleh pengguna"
                )
            } finally {
                pendingResult.finish()
            }
        }
    }

    companion object {
        const val ACTION_CANCEL_DOWNLOAD = "com.cuyax.app.action.CANCEL_DOWNLOAD"
        const val EXTRA_DOWNLOAD_ID = "extra_download_id"
    }
}
