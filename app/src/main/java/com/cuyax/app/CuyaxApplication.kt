package com.cuyax.app

import android.app.Application
import com.cuyax.app.core.database.CuyaxDatabase
import com.cuyax.app.core.download.DirectDownloadClient
import com.cuyax.app.core.download.DirectDownloadScheduler
import com.cuyax.app.core.download.DownloadStoragePublisher
import com.cuyax.app.core.power.BatteryPowerMonitor
import com.cuyax.app.core.preferences.CuyaxPreferencesRepository
import com.cuyax.app.scraper.contract.ScraperRegistry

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

    val scraperRegistry: ScraperRegistry by lazy {
        ScraperRegistry()
    }
}
