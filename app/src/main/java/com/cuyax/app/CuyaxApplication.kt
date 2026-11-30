package com.cuyax.app

import android.app.Application
import com.cuyax.app.core.database.CuyaxDatabase
import com.cuyax.app.core.download.DirectDownloadClient
import com.cuyax.app.core.download.DirectDownloadScheduler
import com.cuyax.app.core.download.DownloadStoragePublisher
import com.cuyax.app.core.power.BatteryPowerMonitor
import com.cuyax.app.core.preferences.CuyaxPreferencesRepository
import com.cuyax.app.scraper.contract.ScraperRegistry
import com.cuyax.app.scraper.engine.DirectDownloadEnqueueBridge
import com.cuyax.app.scraper.engine.ExtractionEngine
import com.cuyax.app.scraper.engine.RoomDirectDownloadBridge
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.platform.TargetPlatformCatalog

class CuyaxApplication : Application() {
    val database: CuyaxDatabase by lazy {
        CuyaxDatabase.getInstance(this)
    }

    val preferencesRepository: CuyaxPreferencesRepository by lazy {
        CuyaxPreferencesRepository(this)
    }

    val batteryPowerMonitor: BatteryPowerMonitor by lazy {
        BatteryPowerMonitor(this)
    }

    val directDownloadClient: DirectDownloadClient by lazy {
        DirectDownloadClient()
    }

    val storagePublisher: DownloadStoragePublisher by lazy {
        DownloadStoragePublisher(this)
    }

    val downloadScheduler: DirectDownloadScheduler by lazy {
        DirectDownloadScheduler(this)
    }

    val scraperHttpClient: ScraperHttpClient by lazy {
        ScraperHttpClient()
    }

    val scraperRegistry: ScraperRegistry by lazy {
        TargetPlatformCatalog.createDefaultRegistry(scraperHttpClient)
    }

    val directDownloadEnqueueBridge: DirectDownloadEnqueueBridge by lazy {
        RoomDirectDownloadBridge(
            dao = database.downloadHistoryDao(),
            scheduler = downloadScheduler,
            preferencesRepository = preferencesRepository,
            batteryPowerMonitor = batteryPowerMonitor
        )
    }

    val extractionEngine: ExtractionEngine by lazy {
        ExtractionEngine(
            scraperRegistry = scraperRegistry,
            enqueueBridge = directDownloadEnqueueBridge
        )
    }
}
