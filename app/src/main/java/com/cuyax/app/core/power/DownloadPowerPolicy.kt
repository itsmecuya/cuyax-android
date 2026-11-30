package com.cuyax.app.core.power

import androidx.work.Constraints
import androidx.work.NetworkType

data class BatteryPowerStatus(
    val batteryLevelPercent: Int = 100,
    val isCharging: Boolean = false,
    val isSystemBatterySaver: Boolean = false
)

object DownloadPowerPolicy {
    fun shouldRestrictBackgroundDownloads(
        batterySaverEnabled: Boolean,
        powerStatus: BatteryPowerStatus
    ): Boolean {
        return batterySaverEnabled &&
            powerStatus.isSystemBatterySaver &&
            !powerStatus.isCharging
    }

    fun shouldRestrictDownload(
        batterySaverEnabled: Boolean,
        powerStatus: BatteryPowerStatus,
        isHighPriority: Boolean
    ): Boolean {
        if (isHighPriority) {
            return false
        }
        return shouldRestrictBackgroundDownloads(
            batterySaverEnabled = batterySaverEnabled,
            powerStatus = powerStatus
        )
    }

    fun buildWorkConstraints(
        wifiOnly: Boolean,
        batterySaverEnabled: Boolean,
        powerStatus: BatteryPowerStatus,
        isHighPriority: Boolean = false
    ): Constraints {
        return Constraints.Builder()
            .setRequiredNetworkType(
                if (wifiOnly) NetworkType.UNMETERED else NetworkType.CONNECTED
            )
            .setRequiresBatteryNotLow(
                !isHighPriority && batterySaverEnabled && !powerStatus.isCharging
            )
            .build()
    }
}
