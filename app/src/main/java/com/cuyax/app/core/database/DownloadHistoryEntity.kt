package com.cuyax.app.core.database

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class HistoryAttemptStatus {
    QUEUED,
    RETRYING,
    ACTIVE,
    DOWNLOADING,
    COMPLETED,
    FAILED,
    CANCELLED
}

@Entity(tableName = "download_history")
data class DownloadHistoryEntity(
    @PrimaryKey val id: String,
    val title: String,
    val sourceUrl: String,
    val platformName: String,
    val status: String,
    val attemptedAtEpochMs: Long,
    val sizeLabel: String,
    val noteEn: String,
    val noteId: String,
    val isHighPriority: Boolean = false,
    val queueOrder: Long = attemptedAtEpochMs,
    val bytesDownloaded: Long = 0L,
    val totalBytes: Long = -1L,
    val supportsRange: Boolean = false,
    val eTag: String? = null,
    val mimeType: String? = null,
    val partFileName: String? = null,
    val localUriString: String? = null,
    val workRequestId: String? = null
)
