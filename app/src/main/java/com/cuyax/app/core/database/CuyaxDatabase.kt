package com.cuyax.app.core.database

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

@Database(
    entities = [DownloadHistoryEntity::class],
    version = 1,
    exportSchema = false
)
abstract class CuyaxDatabase : RoomDatabase() {
    abstract fun downloadHistoryDao(): DownloadHistoryDao

    companion object {
        @Volatile
        private var instance: CuyaxDatabase? = null

        fun getInstance(context: Context): CuyaxDatabase {
            return instance ?: synchronized(this) {
                instance ?: buildDatabase(context.applicationContext).also { instance = it }
            }
        }

        private fun buildDatabase(appContext: Context): CuyaxDatabase {
            return Room.databaseBuilder(
                appContext,
                CuyaxDatabase::class.java,
                "cuyax_app.db"
            )
                .addCallback(object : Callback() {
                    override fun onCreate(db: SupportSQLiteDatabase) {
                        super.onCreate(db)
                        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
                            getInstance(appContext)
                                .downloadHistoryDao()
                                .insertAllIgnore(seedAttempts())
                        }
                    }
                })
                .build()
        }

        fun seedAttempts(): List<DownloadHistoryEntity> {
            val now = System.currentTimeMillis()
            return listOf(
                DownloadHistoryEntity(
                    id = "attempt-tiktok-741290",
                    title = "TikTok Public Clip #741290",
                    sourceUrl = "https://www.tiktok.com/@creator/video/741290",
                    platformName = "TikTok",
                    status = HistoryAttemptStatus.FAILED.name,
                    attemptedAtEpochMs = now - 25 * 60 * 1000L,
                    sizeLabel = "—",
                    noteEn = "Extractor pending Phase 4",
                    noteId = "Ekstraktor menunggu Fase 4"
                ),
                DownloadHistoryEntity(
                    id = "attempt-direct-sample",
                    title = "sample-clip.mp4",
                    sourceUrl = "https://cdn.example.org/samples/sample-clip.mp4",
                    platformName = "Direct HTTP/HTTPS URL",
                    status = HistoryAttemptStatus.FAILED.name,
                    attemptedAtEpochMs = now - 2 * 60 * 60 * 1000L,
                    sizeLabel = "—",
                    noteEn = "Direct downloader pending Phase 2",
                    noteId = "Pengunduh langsung menunggu Fase 2"
                ),
                DownloadHistoryEntity(
                    id = "attempt-manifest-export",
                    title = "cuyax_sample_manifest.json",
                    sourceUrl = "https://example.org/cuyax/manifest.json",
                    platformName = "Direct HTTP/HTTPS URL",
                    status = HistoryAttemptStatus.COMPLETED.name,
                    attemptedAtEpochMs = now - 24 * 60 * 60 * 1000L,
                    sizeLabel = "4.2 KB",
                    noteEn = "Sample metadata fixture verified",
                    noteId = "Sampel metadata terverifikasi"
                )
            )
        }
    }
}
