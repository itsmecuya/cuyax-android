package com.cuyax.app.core.database

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface DownloadHistoryDao {
    @Query("SELECT * FROM download_history ORDER BY attemptedAtEpochMs DESC")
    fun observeAll(): Flow<List<DownloadHistoryEntity>>

    @Query("SELECT * FROM download_history ORDER BY attemptedAtEpochMs DESC")
    suspend fun getAllSnapshot(): List<DownloadHistoryEntity>

    @Query("SELECT * FROM download_history WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): DownloadHistoryEntity?

    @Query("SELECT * FROM download_history WHERE sourceUrl = :sourceUrl ORDER BY attemptedAtEpochMs DESC")
    suspend fun getBySourceUrl(sourceUrl: String): List<DownloadHistoryEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entry: DownloadHistoryEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(entries: List<DownloadHistoryEntity>)

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertAllIgnore(entries: List<DownloadHistoryEntity>)

    @Query(
        "UPDATE download_history SET status = :status, attemptedAtEpochMs = :attemptedAtEpochMs, noteEn = :noteEn, noteId = :noteId WHERE id = :id"
    )
    suspend fun updateAttemptStatus(
        id: String,
        status: String,
        attemptedAtEpochMs: Long,
        noteEn: String,
        noteId: String
    )

    @Query(
        """
        UPDATE download_history
        SET status = :status,
            bytesDownloaded = :bytesDownloaded,
            totalBytes = :totalBytes,
            supportsRange = :supportsRange,
            eTag = :eTag,
            mimeType = :mimeType,
            sizeLabel = :sizeLabel,
            noteEn = :noteEn,
            noteId = :noteId
        WHERE id = :id
        """
    )
    suspend fun updateTransferProgress(
        id: String,
        status: String,
        bytesDownloaded: Long,
        totalBytes: Long,
        supportsRange: Boolean,
        eTag: String?,
        mimeType: String?,
        sizeLabel: String,
        noteEn: String,
        noteId: String
    )

    @Query(
        """
        UPDATE download_history
        SET status = :status,
            attemptedAtEpochMs = :attemptedAtEpochMs,
            bytesDownloaded = :bytesDownloaded,
            totalBytes = :totalBytes,
            supportsRange = :supportsRange,
            eTag = :eTag,
            mimeType = :mimeType,
            sizeLabel = :sizeLabel,
            localUriString = :localUriString,
            partFileName = :partFileName,
            workRequestId = NULL,
            noteEn = :noteEn,
            noteId = :noteId
        WHERE id = :id
        """
    )
    suspend fun markCompleted(
        id: String,
        status: String,
        attemptedAtEpochMs: Long,
        bytesDownloaded: Long,
        totalBytes: Long,
        supportsRange: Boolean,
        eTag: String?,
        mimeType: String?,
        sizeLabel: String,
        localUriString: String?,
        partFileName: String?,
        noteEn: String,
        noteId: String
    )

    @Query("UPDATE download_history SET workRequestId = :workRequestId WHERE id = :id")
    suspend fun updateWorkRequestId(id: String, workRequestId: String?)

    @Query("UPDATE download_history SET isHighPriority = :isHighPriority WHERE id = :id")
    suspend fun updatePriority(id: String, isHighPriority: Boolean)

    @Query("UPDATE download_history SET isHighPriority = :isHighPriority WHERE id IN (:ids)")
    suspend fun updatePriorityByIds(ids: List<String>, isHighPriority: Boolean)

    @Query("DELETE FROM download_history WHERE id = :id")
    suspend fun deleteById(id: String)

    @Query("DELETE FROM download_history WHERE status = :completedStatus")
    suspend fun clearCompleted(completedStatus: String = HistoryAttemptStatus.COMPLETED.name)

    @Query("DELETE FROM download_history WHERE id IN (:ids)")
    suspend fun deleteByIds(ids: List<String>)

    @Query(
        "UPDATE download_history SET status = :status, attemptedAtEpochMs = :attemptedAtEpochMs, noteEn = :noteEn, noteId = :noteId WHERE id IN (:ids)"
    )
    suspend fun updateAttemptStatusByIds(
        ids: List<String>,
        status: String,
        attemptedAtEpochMs: Long,
        noteEn: String,
        noteId: String
    )

    @Query("DELETE FROM download_history")
    suspend fun clearAll()
}
