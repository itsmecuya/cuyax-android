package com.cuyax.app

import android.app.Application
import com.cuyax.app.core.database.CuyaxDatabase
import com.cuyax.app.scraper.contract.ScraperRegistry

class CuyaxApplication : Application() {
    val database: CuyaxDatabase by lazy {
        CuyaxDatabase.getInstance(this)
    }

    val scraperRegistry: ScraperRegistry by lazy {
        ScraperRegistry()
    }
}
