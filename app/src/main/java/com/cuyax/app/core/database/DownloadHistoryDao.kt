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
