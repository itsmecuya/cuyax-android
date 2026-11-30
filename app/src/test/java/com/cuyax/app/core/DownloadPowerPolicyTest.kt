package com.cuyax.app.core

import androidx.work.NetworkType
import com.cuyax.app.core.power.BatteryPowerStatus
import com.cuyax.app.core.power.DownloadPowerPolicy
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DownloadPowerPolicyTest {
    @Test
    fun restrictsOnlyWhenSettingEnabledSystemSaverOnAndUnplugged() {
        val restricted = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            batterySaverEnabled = true,
            powerStatus = BatteryPowerStatus(
                batteryLevelPercent = 18,
                isCharging = false,
                isSystemBatterySaver = true
            )
        )
        assertTrue(restricted)
    }

    @Test
    fun highPriorityBypassesBatterySaverRestrictionAndWorkConstraints() {
        val activeBatterySaver = BatteryPowerStatus(
            batteryLevelPercent = 14,
            isCharging = false,
            isSystemBatterySaver = true
        )

        assertTrue(
            DownloadPowerPolicy.shouldRestrictDownload(
                batterySaverEnabled = true,
                powerStatus = activeBatterySaver,
                isHighPriority = false
            )
        )
        assertFalse(
            DownloadPowerPolicy.shouldRestrictDownload(
                batterySaverEnabled = true,
                powerStatus = activeBatterySaver,
                isHighPriority = true
            )
        )

        val criticalConstraints = DownloadPowerPolicy.buildWorkConstraints(
            wifiOnly = false,
            batterySaverEnabled = true,
            powerStatus = activeBatterySaver,
            isHighPriority = true
        )
        assertEquals(NetworkType.CONNECTED, criticalConstraints.requiredNetworkType)
        assertFalse(criticalConstraints.requiresBatteryNotLow())
    }

    @Test
    fun allowsDownloadsWhileChargingEvenWhenSystemBatterySaverIsOn() {
        val restricted = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            batterySaverEnabled = true,
            powerStatus = BatteryPowerStatus(
                batteryLevelPercent = 12,
                isCharging = true,
                isSystemBatterySaver = true
            )
        )
        assertFalse(restricted)
    }

    @Test
    fun allowsDownloadsWhenSystemBatterySaverIsOff() {
        val restricted = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            batterySaverEnabled = true,
            powerStatus = BatteryPowerStatus(
                batteryLevelPercent = 45,
                isCharging = false,
                isSystemBatterySaver = false
            )
        )
        assertFalse(restricted)
    }

    @Test
    fun allowsDownloadsWhenSettingIsDisabledRegardlessOfPowerState() {
        val cases = listOf(
            BatteryPowerStatus(batteryLevelPercent = 10, isCharging = false, isSystemBatterySaver = true),
            BatteryPowerStatus(batteryLevelPercent = 10, isCharging = true, isSystemBatterySaver = true),
            BatteryPowerStatus(batteryLevelPercent = 80, isCharging = false, isSystemBatterySaver = false),
            BatteryPowerStatus(batteryLevelPercent = 80, isCharging = true, isSystemBatterySaver = false)
        )
        cases.forEach { status ->
            assertFalse(
                DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
                    batterySaverEnabled = false,
                    powerStatus = status
                )
            )
        }
    }

    @Test
    fun buildsWorkConstraintsMatchingWifiOnlyAndBatterySaverPolicy() {
        val unpluggedConstraints = DownloadPowerPolicy.buildWorkConstraints(
            wifiOnly = true,
            batterySaverEnabled = true,
            powerStatus = BatteryPowerStatus(
                batteryLevelPercent = 20,
                isCharging = false,
                isSystemBatterySaver = true
            )
        )
        assertEquals(NetworkType.UNMETERED, unpluggedConstraints.requiredNetworkType)
        assertTrue(unpluggedConstraints.requiresBatteryNotLow())

        val chargingConstraints = DownloadPowerPolicy.buildWorkConstraints(
            wifiOnly = false,
            batterySaverEnabled = true,
            powerStatus = BatteryPowerStatus(
                batteryLevelPercent = 20,
                isCharging = true,
                isSystemBatterySaver = true
            )
        )
        assertEquals(NetworkType.CONNECTED, chargingConstraints.requiredNetworkType)
        assertFalse(chargingConstraints.requiresBatteryNotLow())

        val disabledConstraints = DownloadPowerPolicy.buildWorkConstraints(
            wifiOnly = false,
            batterySaverEnabled = false,
            powerStatus = BatteryPowerStatus(
                batteryLevelPercent = 15,
                isCharging = false,
                isSystemBatterySaver = true
            )
        )
        assertEquals(NetworkType.CONNECTED, disabledConstraints.requiredNetworkType)
        assertFalse(disabledConstraints.requiresBatteryNotLow())
    }
}
