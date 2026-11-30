package com.cuyax.app.core.database

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

@Database(
    entities = [DownloadHistoryEntity::class],
    version = 3,
    exportSchema = false
)
abstract class CuyaxDatabase : RoomDatabase() {
    abstract fun downloadHistoryDao(): DownloadHistoryDao

    companion object {
        @Volatile
        private var instance: CuyaxDatabase? = null

        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "ALTER TABLE download_history ADD COLUMN isHighPriority INTEGER NOT NULL DEFAULT 0"
                )
                db.execSQL(
                    "ALTER TABLE download_history ADD COLUMN queueOrder INTEGER NOT NULL DEFAULT 0"
                )
                db.execSQL(
                    "UPDATE download_history SET queueOrder = attemptedAtEpochMs WHERE queueOrder = 0"
                )
            }
        }

        val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "ALTER TABLE download_history ADD COLUMN bytesDownloaded INTEGER NOT NULL DEFAULT 0"
                )
                db.execSQL(
                    "ALTER TABLE download_history ADD COLUMN totalBytes INTEGER NOT NULL DEFAULT -1"
                )
                db.execSQL(
                    "ALTER TABLE download_history ADD COLUMN supportsRange INTEGER NOT NULL DEFAULT 0"
                )
                db.execSQL("ALTER TABLE download_history ADD COLUMN eTag TEXT")
                db.execSQL("ALTER TABLE download_history ADD COLUMN mimeType TEXT")
                db.execSQL("ALTER TABLE download_history ADD COLUMN partFileName TEXT")
                db.execSQL("ALTER TABLE download_history ADD COLUMN localUriString TEXT")
                db.execSQL("ALTER TABLE download_history ADD COLUMN workRequestId TEXT")
            }
        }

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
                .addMigrations(MIGRATION_1_2, MIGRATION_2_3)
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
                    id = "queue-critical-release",
                    title = "cuyax_critical_patch_notes.pdf",
                    sourceUrl = "https://cdn.example.org/docs/cuyax_critical_patch_notes.pdf",
                    platformName = "Direct HTTP/HTTPS URL",
                    status = HistoryAttemptStatus.QUEUED.name,
                    attemptedAtEpochMs = now - 5 * 60 * 1000L,
                    sizeLabel = "1.8 MB",
                    noteEn = "Queued for transfer (standard priority)",
                    noteId = "Diantrekan untuk transfer (prioritas normal)",
                    isHighPriority = false,
                    queueOrder = 1L,
                    mimeType = "application/pdf"
                ),
                DownloadHistoryEntity(
                    id = "queue-sample-reel",
                    title = "sample-reel-1080p.mp4",
                    sourceUrl = "https://cdn.example.org/samples/sample-reel-1080p.mp4",
                    platformName = "Direct HTTP/HTTPS URL",
                    status = HistoryAttemptStatus.QUEUED.name,
                    attemptedAtEpochMs = now - 10 * 60 * 1000L,
                    sizeLabel = "14.6 MB",
                    noteEn = "Queued for transfer (standard priority)",
                    noteId = "Diantrekan untuk transfer (prioritas normal)",
                    isHighPriority = false,
                    queueOrder = 2L,
                    mimeType = "video/mp4"
                ),
                DownloadHistoryEntity(
                    id = "attempt-tiktok-741290",
                    title = "TikTok Public Clip #741290",
                    sourceUrl = "https://www.tiktok.com/@creator/video/741290",
                    platformName = "TikTok",
                    status = HistoryAttemptStatus.FAILED.name,
                    attemptedAtEpochMs = now - 25 * 60 * 1000L,
                    sizeLabel = "—",
                    noteEn = "Extractor pending Phase 4",
                    noteId = "Ekstraktor menunggu Fase 4",
                    isHighPriority = false,
                    queueOrder = 3L
                ),
                DownloadHistoryEntity(
                    id = "attempt-direct-sample",
                    title = "sample-clip.mp4",
                    sourceUrl = "https://cdn.example.org/samples/sample-clip.mp4",
                    platformName = "Direct HTTP/HTTPS URL",
                    status = HistoryAttemptStatus.FAILED.name,
                    attemptedAtEpochMs = now - 2 * 60 * 60 * 1000L,
                    sizeLabel = "—",
                    noteEn = "Tap Retry to probe & download via OkHttp",
                    noteId = "Ketuk Coba Lagi untuk memeriksa & mengunduh via OkHttp",
                    isHighPriority = false,
                    queueOrder = 4L,
                    mimeType = "video/mp4"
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
                    noteId = "Sampel metadata terverifikasi",
                    isHighPriority = false,
                    queueOrder = 5L,
                    mimeType = "application/json"
                )
            )
        }
    }
}
