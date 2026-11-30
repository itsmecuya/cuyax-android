package com.cuyax.app.core.download

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.cuyax.app.MainActivity
import com.cuyax.app.R
import com.cuyax.app.core.model.MediaFormatSupport

object DownloadNotifications {
    const val CHANNEL_ID = "cuyax_direct_downloads"
    private const val CANCEL_REQUEST_OFFSET = 10_000
    private const val RESULT_NOTIFICATION_OFFSET = 20_000

    fun notificationIdFor(downloadId: String): Int {
        return (downloadId.hashCode() and 0x0FFF) + 100
    }

    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                ?: return
            if (manager.getNotificationChannel(CHANNEL_ID) != null) return
            val channel = NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.notification_channel_downloads_name),
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = context.getString(R.string.notification_channel_downloads_desc)
            }
            manager.createNotificationChannel(channel)
        }
    }

    fun buildProgressNotification(
        context: Context,
        downloadId: String,
        title: String,
        bytesDownloaded: Long,
        totalBytes: Long
    ): Notification {
        ensureChannel(context)
        val openAppIntent = PendingIntent.getActivity(
            context,
            notificationIdFor(downloadId),
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val cancelIntent = PendingIntent.getBroadcast(
            context,
            notificationIdFor(downloadId) + CANCEL_REQUEST_OFFSET,
            Intent(context, DownloadCancelReceiver::class.java).apply {
                action = DownloadCancelReceiver.ACTION_CANCEL_DOWNLOAD
                putExtra(DownloadCancelReceiver.EXTRA_DOWNLOAD_ID, downloadId)
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val progressText = if (totalBytes > 0L) {
            val percent = ((bytesDownloaded * 100L) / totalBytes).toInt().coerceIn(0, 100)
            "${MediaFormatSupport.formatFileSize(bytesDownloaded)} / ${MediaFormatSupport.formatFileSize(totalBytes)} ($percent%)"
        } else if (bytesDownloaded > 0L) {
            MediaFormatSupport.formatFileSize(bytesDownloaded)
        } else {
            context.getString(R.string.notification_download_starting)
        }

        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle(title)
            .setContentText(progressText)
            .setContentIntent(openAppIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                context.getString(R.string.notification_action_cancel),
                cancelIntent
            )

        if (totalBytes > 0L) {
            val percent = ((bytesDownloaded * 100L) / totalBytes).toInt().coerceIn(0, 100)
            builder.setProgress(100, percent, false)
        } else {
            builder.setProgress(0, 0, true)
        }

        return builder.build()
    }

    fun postCompletionNotification(
        context: Context,
        downloadId: String,
        title: String,
        sizeLabel: String,
        success: Boolean,
        errorDetail: String? = null
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        ensureChannel(context)

        val openAppIntent = PendingIntent.getActivity(
            context,
            notificationIdFor(downloadId) + RESULT_NOTIFICATION_OFFSET,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(
                if (success) android.R.drawable.stat_sys_download_done else android.R.drawable.stat_notify_error
            )
            .setContentTitle(
                if (success) {
                    context.getString(R.string.notification_download_complete_title, title)
                } else {
                    context.getString(R.string.notification_download_failed_title, title)
                }
            )
            .setContentText(
                if (success) {
                    context.getString(R.string.notification_download_complete_body, sizeLabel)
                } else {
                    errorDetail ?: context.getString(R.string.notification_download_failed_body)
                }
            )
            .setContentIntent(openAppIntent)
            .setAutoCancel(true)
            .build()

        runCatching {
            NotificationManagerCompat.from(context).notify(
                notificationIdFor(downloadId) + RESULT_NOTIFICATION_OFFSET,
                notification
            )
        }
    }

    fun updateProgressNotificationIfAllowed(
        context: Context,
        downloadId: String,
        title: String,
        bytesDownloaded: Long,
        totalBytes: Long
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        val notification = buildProgressNotification(context, downloadId, title, bytesDownloaded, totalBytes)
        runCatching {
            NotificationManagerCompat.from(context).notify(notificationIdFor(downloadId), notification)
        }
    }

    fun cancelProgressNotification(context: Context, downloadId: String) {
        runCatching {
            NotificationManagerCompat.from(context).cancel(notificationIdFor(downloadId))
        }
    }
}
