package com.cuyax.app.core.power

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.PowerManager
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class BatteryPowerMonitor(context: Context) {
    private val appContext = context.applicationContext
    private val batteryManager = appContext.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
    private val powerManager = appContext.getSystemService(Context.POWER_SERVICE) as? PowerManager

    private val _statusFlow = MutableStateFlow(readCurrentStatus())
    val statusFlow: StateFlow<BatteryPowerStatus> = _statusFlow.asStateFlow()

    private val powerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val batteryIntent = if (intent?.action == Intent.ACTION_BATTERY_CHANGED) {
                intent
            } else {
                null
            }
            _statusFlow.value = readCurrentStatus(batteryIntent)
        }
    }

    init {
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_BATTERY_CHANGED)
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
            addAction(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED)
        }
        runCatching {
            ContextCompat.registerReceiver(
                appContext,
                powerReceiver,
                filter,
                ContextCompat.RECEIVER_EXPORTED
            )
        }
    }

    fun refresh() {
        _statusFlow.value = readCurrentStatus()
    }

    private fun readCurrentStatus(batteryIntent: Intent? = null): BatteryPowerStatus {
        val stickyIntent = batteryIntent ?: runCatching {
            appContext.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        }.getOrNull()

        val capacityFromManager = runCatching {
            batteryManager?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        }.getOrNull()?.takeIf { it in 0..100 }

        val levelFromIntent = stickyIntent?.let { intent ->
            val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = intent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
            if (level >= 0 && scale > 0) {
                ((level * 100f) / scale).toInt().coerceIn(0, 100)
            } else {
                null
            }
        }

        val batteryLevelPercent = capacityFromManager ?: levelFromIntent ?: 100

        val isChargingFromManager = runCatching { batteryManager?.isCharging }.getOrNull()
        val isChargingFromIntent = stickyIntent?.let { intent ->
            val status = intent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
            val plugged = intent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
            status == BatteryManager.BATTERY_STATUS_CHARGING ||
                status == BatteryManager.BATTERY_STATUS_FULL ||
                plugged != 0
        }
        val isCharging = isChargingFromManager ?: isChargingFromIntent ?: false

        val isSystemBatterySaver = runCatching {
            powerManager?.isPowerSaveMode
        }.getOrNull() ?: false

        return BatteryPowerStatus(
            batteryLevelPercent = batteryLevelPercent,
            isCharging = isCharging,
            isSystemBatterySaver = isSystemBatterySaver
        )
    }
}
