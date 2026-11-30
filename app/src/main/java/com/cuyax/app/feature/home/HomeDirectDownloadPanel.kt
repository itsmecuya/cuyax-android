package com.cuyax.app.feature.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.designsystem.LocalCuyaxStatusColors
import com.cuyax.app.core.model.MediaFormatSupport

@Composable
fun HomeDirectDownloadPanel(
    probeState: DirectProbeUiState,
    highPrioritySelected: Boolean,
    isIndonesian: Boolean,
    onToggleHighPriority: () -> Unit,
    onRetryProbe: () -> Unit,
    onDownloadNow: () -> Unit
) {
    val statusColors = LocalCuyaxStatusColors.current

    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        when (probeState) {
            DirectProbeUiState.Idle -> Unit
            DirectProbeUiState.Probing -> {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.testTag("home_probe_loading")
                ) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(16.dp),
                        strokeWidth = 2.dp
                    )
                    Text(
                        text = if (isIndonesian) {
                            "Memeriksa header server, ukuran berkas, dan dukungan HTTP Range..."
                        } else {
                            "Probing server headers, file size, and HTTP Range support..."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            is DirectProbeUiState.Ready -> {
                val meta = probeState.metadata
                val sizeText = if (meta.contentLengthBytes > 0L) {
                    MediaFormatSupport.formatFileSize(meta.contentLengthBytes)
                } else {
                    if (isIndonesian) "Ukuran tidak diketahui" else "Unknown size"
                }
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("home_probe_metadata_card")
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Text(
                            text = meta.suggestedFileName,
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = "$sizeText · ${meta.mimeType ?: "application/octet-stream"} · HTTP ${meta.httpStatusCode}",
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = if (meta.supportsRange) {
                                if (isIndonesian) {
                                    "Dukungan Resume: HTTP Range tersedia (bytes)"
                                } else {
                                    "Resume support: HTTP Range supported (bytes)"
                                }
                            } else {
                                if (isIndonesian) {
                                    "Dukungan Resume: Unduhan aliran tunggal saja"
                                } else {
                                    "Resume support: Single-stream only (no Range header)"
                                }
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = if (meta.supportsRange) {
                                statusColors.completed
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            }
                        )
                    }
                }
            }

            is DirectProbeUiState.Failed -> {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = statusColors.warningContainer,
                    border = BorderStroke(1.dp, statusColors.warning.copy(alpha = 0.4f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("home_probe_error_card")
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isIndonesian) {
                                "Pemeriksaan server gagal: ${probeState.message}"
                            } else {
                                "Server probe notice: ${probeState.message}"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = statusColors.warning,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = onRetryProbe) {
                            Icon(
                                imageVector = Icons.Outlined.Refresh,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(if (isIndonesian) "Uji Lagi" else "Re-probe")
                        }
                    }
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            FilterChip(
                selected = highPrioritySelected,
                onClick = onToggleHighPriority,
                leadingIcon = {
                    Icon(
                        imageVector = if (highPrioritySelected) Icons.Filled.Flag else Icons.Outlined.Flag,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                },
                label = { Text(if (isIndonesian) "Prioritas Tinggi" else "High Priority") },
                modifier = Modifier.testTag("home_high_priority_chip")
            )

            Button(
                onClick = onDownloadNow,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
                    .testTag("home_download_now_button")
            ) {
                Icon(
                    imageVector = Icons.Outlined.Download,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(if (isIndonesian) "Unduh Sekarang" else "Download Now")
            }
        }
    }
}

@Composable
fun HomeDownloadLaunchFeedback(
    launchState: DirectDownloadLaunchState,
    isIndonesian: Boolean,
    onOpenDownloads: () -> Unit,
    onOpenExistingFile: (com.cuyax.app.core.database.DownloadHistoryEntity) -> Unit,
    onConfirmRedownload: () -> Unit,
    onDismissLaunchState: () -> Unit
) {
    val statusColors = LocalCuyaxStatusColors.current

    when (launchState) {
        DirectDownloadLaunchState.None -> Unit
        is DirectDownloadLaunchState.Queued -> {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (launchState.pausedByBatterySaver) {
                        statusColors.warningContainer
                    } else {
                        statusColors.completedContainer
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("home_download_queued_notice")
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (launchState.pausedByBatterySaver) {
                                if (isIndonesian) {
                                    "Diantrekan (${launchState.fileName}) — dijeda Hemat Baterai."
                                } else {
                                    "Queued (${launchState.fileName}) — paused by Battery Saver."
                                }
                            } else {
                                if (isIndonesian) {
                                    "Mengunduh ${launchState.fileName} ke Downloads/CUYAX."
                                } else {
                                    "Downloading ${launchState.fileName} to Downloads/CUYAX."
                                }
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = if (launchState.pausedByBatterySaver) {
                                statusColors.warning
                            } else {
                                statusColors.completed
                            },
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = onOpenDownloads) {
                            Text(if (isIndonesian) "Lihat" else "Open")
                        }
                    }
                }
            }

            is DirectDownloadLaunchState.DuplicateActive -> {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = statusColors.warningContainer,
                    border = BorderStroke(1.dp, statusColors.warning.copy(alpha = 0.4f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("home_duplicate_active_notice")
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isIndonesian) {
                                "URL ini sudah ada di antrean aktif (${launchState.existing.title})."
                            } else {
                                "This URL is already queued or downloading (${launchState.existing.title})."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = statusColors.warning,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = onOpenDownloads) {
                            Text(if (isIndonesian) "Buka Unduhan" else "View Queue")
                        }
                    }
                }
            }

            is DirectDownloadLaunchState.ConfirmRedownload -> {
                AlertDialog(
                    onDismissRequest = onDismissLaunchState,
                    modifier = Modifier.testTag("home_duplicate_confirm_dialog"),
                    title = {
                        Text(
                            if (isIndonesian) {
                                "URL Sudah Pernah Diunduh"
                            } else {
                                "File Already Downloaded"
                            }
                        )
                    },
                    text = {
                        Text(
                            if (isIndonesian) {
                                "\"${launchState.existing.title}\" sudah selesai diunduh (${launchState.existing.sizeLabel}). Ingin mengunduh salinan baru atau membuka berkas yang ada?"
                            } else {
                                "\"${launchState.existing.title}\" was already completed (${launchState.existing.sizeLabel}). Would you like to download it again or open the existing file?"
                            }
                        )
                    },
                    confirmButton = {
                        Button(onClick = onConfirmRedownload) {
                            Text(if (isIndonesian) "Unduh Lagi" else "Download Again")
                        }
                    },
                    dismissButton = {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (launchState.existing.localUriString != null) {
                                OutlinedButton(onClick = { onOpenExistingFile(launchState.existing) }) {
                                    Text(if (isIndonesian) "Buka Berkas" else "Open File")
                                }
                            }
                            TextButton(onClick = onDismissLaunchState) {
                                Text(if (isIndonesian) "Batal" else "Cancel")
                            }
                        }
                    }
                )
            }
        }
}
