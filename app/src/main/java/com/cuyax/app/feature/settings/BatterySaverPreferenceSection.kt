package com.cuyax.app.feature.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BatteryAlert
import androidx.compose.material.icons.outlined.BatteryChargingFull
import androidx.compose.material.icons.outlined.BatterySaver
import androidx.compose.material.icons.outlined.BatteryStd
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.designsystem.LocalCuyaxStatusColors
import com.cuyax.app.core.power.BatteryPowerStatus
import com.cuyax.app.core.power.DownloadPowerPolicy

@Composable
fun BatterySaverPreferenceRow(
    enabled: Boolean,
    powerStatus: BatteryPowerStatus,
    isIndonesian: Boolean,
    onToggle: (Boolean) -> Unit
) {
    val statusColors = LocalCuyaxStatusColors.current
    val isRestricted = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
        batterySaverEnabled = enabled,
        powerStatus = powerStatus
    )
    val isChargingBypass = enabled && powerStatus.isSystemBatterySaver && powerStatus.isCharging

    val statusContainerColor = when {
        isRestricted -> statusColors.warningContainer
        isChargingBypass -> statusColors.completedContainer
        else -> MaterialTheme.colorScheme.surfaceVariant
    }
    val statusContentColor = when {
        isRestricted -> statusColors.warning
        isChargingBypass -> statusColors.completed
        else -> MaterialTheme.colorScheme.onSurfaceVariant
    }
    val statusBorderColor = when {
        isRestricted -> statusColors.warning.copy(alpha = 0.4f)
        isChargingBypass -> statusColors.completed.copy(alpha = 0.4f)
        else -> MaterialTheme.colorScheme.outline
    }
    val statusIcon = when {
        isRestricted -> Icons.Outlined.BatteryAlert
        isChargingBypass -> Icons.Outlined.BatteryChargingFull
        enabled -> Icons.Outlined.BatterySaver
        else -> Icons.Outlined.BatteryStd
    }
    val statusTitle = when {
        isRestricted -> if (isIndonesian) {
            "Aktif — Unduhan latar belakang dibatasi"
        } else {
            "Active — Background downloads restricted"
        }
        isChargingBypass -> if (isIndonesian) {
            "Mengisi daya — Pembatasan dilewati sementara"
        } else {
            "Charging — Restriction bypassed while plugged in"
        }
        enabled -> if (isIndonesian) {
            "Siaga — Mengikuti Hemat Baterai sistem"
        } else {
            "Standby — Following system Battery Saver"
        }
        else -> if (isIndonesian) {
            "Mati — Unduhan latar belakang tidak dibatasi"
        } else {
            "Off — Background downloads unrestricted"
        }
    }
    val statusDetail = when {
        isRestricted -> if (isIndonesian) {
            "Hemat Baterai sistem aktif dan perangkat tidak mengisi daya."
        } else {
            "System Battery Saver is on and the device is unplugged."
        }
        isChargingBypass -> if (isIndonesian) {
            "Hemat Baterai sistem aktif, tetapi pengisi daya terhubung."
        } else {
            "System Battery Saver is on, but a charger is connected."
        }
        enabled -> if (isIndonesian) {
            "Antrean latar belakang dijeda otomatis jika Hemat Baterai sistem aktif tanpa pengisi daya."
        } else {
            "Background transfers pause automatically if system Battery Saver turns on while unplugged."
        }
        else -> if (isIndonesian) {
            "Transfer latar belakang tetap berjalan meskipun Hemat Baterai sistem aktif."
        } else {
            "Background transfers continue even when system Battery Saver turns on."
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .padding(end = 12.dp)
            ) {
                Text(
                    text = if (isIndonesian) "Hemat Baterai" else "Battery Saver",
                    style = MaterialTheme.typography.bodyLarge
                )
                Text(
                    text = if (isIndonesian) {
                        "Batasi aktivitas unduhan latar belakang saat Hemat Baterai sistem aktif, kecuali saat mengisi daya."
                    } else {
                        "Restrict background download activity when system Battery Saver is active, unless charging."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Switch(
                checked = enabled,
                onCheckedChange = onToggle,
                modifier = Modifier.testTag("settings_battery_saver_switch")
            )
        }

        Surface(
            shape = RoundedCornerShape(12.dp),
            color = statusContainerColor,
            border = BorderStroke(1.dp, statusBorderColor),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("settings_battery_saver_status")
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.Top
            ) {
                Icon(
                    imageVector = statusIcon,
                    contentDescription = statusTitle,
                    tint = statusContentColor,
                    modifier = Modifier
                        .padding(top = 1.dp)
                        .size(18.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = statusTitle,
                            style = MaterialTheme.typography.labelLarge,
                            color = statusContentColor,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = if (powerStatus.isCharging) {
                                "${powerStatus.batteryLevelPercent}% ⚡"
                            } else {
                                "${powerStatus.batteryLevelPercent}%"
                            },
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = statusContentColor
                        )
                    }
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = statusDetail,
                        style = MaterialTheme.typography.bodySmall,
                        color = statusContentColor
                    )
                }
            }
        }
    }
}
