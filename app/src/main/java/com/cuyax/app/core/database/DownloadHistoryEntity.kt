package com.cuyax.app.core.database

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class HistoryAttemptStatus {
    QUEUED,
    RETRYING,
    ACTIVE,
    COMPLETED,
    FAILED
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
    val queueOrder: Long = attemptedAtEpochMs
)
