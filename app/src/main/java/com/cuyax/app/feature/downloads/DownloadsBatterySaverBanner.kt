package com.cuyax.app.feature.downloads

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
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
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.designsystem.LocalCuyaxStatusColors

@Composable
fun DownloadsBatterySaverBanner(
    visible: Boolean,
    batteryLevelPercent: Int,
    highPriorityQueueCount: Int,
    isIndonesian: Boolean,
    modifier: Modifier = Modifier
) {
    val statusColors = LocalCuyaxStatusColors.current

    AnimatedVisibility(
        visible = visible,
        enter = expandVertically() + fadeIn(),
        exit = shrinkVertically() + fadeOut(),
        modifier = modifier
    ) {
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = statusColors.warningContainer),
            border = BorderStroke(1.dp, statusColors.warning.copy(alpha = 0.45f)),
            modifier = Modifier
                .fillMaxWidth()
                .testTag("downloads_battery_saver_banner")
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.Top
            ) {
                Icon(
                    imageVector = Icons.Outlined.BatteryAlert,
                    contentDescription = if (isIndonesian) {
                        "Pembatasan Hemat Baterai aktif"
                    } else {
                        "Battery Saver restriction active"
                    },
                    tint = statusColors.warning,
                    modifier = Modifier
                        .padding(top = 2.dp)
                        .size(20.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isIndonesian) {
                                "Hemat Baterai Aktif"
                            } else {
                                "Battery Saver Active"
                            },
                            style = MaterialTheme.typography.titleSmall,
                            color = statusColors.warning,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            text = "$batteryLevelPercent%",
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = statusColors.warning
                        )
                    }
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = if (isIndonesian) {
                            if (highPriorityQueueCount > 0) {
                                "Unduhan standar dijeda saat Hemat Baterai aktif, sementara $highPriorityQueueCount item Prioritas Tinggi tetap mengunduh."
                            } else {
                                "Unduhan latar belakang dijeda sementara Hemat Baterai sistem aktif. Tandai item sebagai Prioritas Tinggi atau hubungkan pengisi daya untuk melanjutkan."
                            }
                        } else {
                            if (highPriorityQueueCount > 0) {
                                "Standard downloads are paused while Battery Saver is active, while $highPriorityQueueCount High Priority item(s) continue bypassing Battery Saver."
                            } else {
                                "Standard background downloads are paused while system Battery Saver is on. Mark critical files as High Priority or plug in a charger to continue."
                            }
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = statusColors.warning
                    )
                }
            }
        }
    }
}
