package com.cuyax.app.feature.downloads

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.outlined.ArrowDownward
import androidx.compose.material.icons.outlined.ArrowUpward
import androidx.compose.material.icons.outlined.BatteryAlert
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Cancel
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Downloading
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Link
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.OpenInNew
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.SwipeToDismissBox
import androidx.compose.material3.SwipeToDismissBoxValue
import androidx.compose.material3.Text
import androidx.compose.material3.rememberSwipeToDismissBoxState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.designsystem.LocalCuyaxStatusColors
import com.cuyax.app.core.model.HistoryMediaType
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.MediaTypeDetector
import com.cuyax.app.core.power.DownloadQueueOrdering
import java.text.DateFormat
import java.util.Date

@Composable
fun SwipeableDownloadHistoryRow(
    item: DownloadHistoryEntity,
    isIndonesian: Boolean,
    swipeEnabled: Boolean,
    isSelected: Boolean,
    onToggleSelect: (() -> Unit)?,
    onRetry: () -> Unit,
    onRemove: () -> Unit,
    onCancel: (() -> Unit)? = null,
    onOpenFile: (() -> Unit)? = null,
    isBatterySaverRestricted: Boolean = false,
    showQueueControls: Boolean = false,
    queuePosition: Int? = null,
    canMoveUp: Boolean = false,
    canMoveDown: Boolean = false,
    onToggleHighPriority: (() -> Unit)? = null,
    onMoveUp: (() -> Unit)? = null,
    onMoveDown: (() -> Unit)? = null
) {
    val dismissState = rememberSwipeToDismissBoxState(
        confirmValueChange = { target ->
            target == SwipeToDismissBoxValue.EndToStart
        }
    )

    LaunchedEffect(dismissState.currentValue) {
        if (dismissState.currentValue == SwipeToDismissBoxValue.EndToStart) {
            onRemove()
        }
    }

    SwipeToDismissBox(
        state = dismissState,
        enableDismissFromStartToEnd = false,
        enableDismissFromEndToStart = swipeEnabled,
        backgroundContent = {
            val isTargetDelete = dismissState.targetValue == SwipeToDismissBoxValue.EndToStart
            val bgColor = if (isTargetDelete) {
                MaterialTheme.colorScheme.error
            } else {
                MaterialTheme.colorScheme.errorContainer
            }
            val contentColor = if (isTargetDelete) {
                MaterialTheme.colorScheme.onError
            } else {
                MaterialTheme.colorScheme.onErrorContainer
            }
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .clip(RoundedCornerShape(14.dp))
                    .background(bgColor)
                    .padding(horizontal = 20.dp),
                contentAlignment = Alignment.CenterEnd
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.DeleteOutline,
                        contentDescription = null,
                        tint = contentColor
                    )
                    Text(
                        text = if (isIndonesian) "Hapus" else "Delete",
                        style = MaterialTheme.typography.labelLarge,
                        color = contentColor
                    )
                }
            }
        }
    ) {
        DownloadHistoryRow(
            item = item,
            isIndonesian = isIndonesian,
            isSelected = isSelected,
            onToggleSelect = onToggleSelect,
            onRetry = onRetry,
            onRemove = onRemove,
            onCancel = onCancel,
            onOpenFile = onOpenFile,
            isBatterySaverRestricted = isBatterySaverRestricted,
            showQueueControls = showQueueControls,
            queuePosition = queuePosition,
            canMoveUp = canMoveUp,
            canMoveDown = canMoveDown,
            onToggleHighPriority = onToggleHighPriority,
            onMoveUp = onMoveUp,
            onMoveDown = onMoveDown
        )
    }
}

private data class StatusPresentation(
    val icon: ImageVector,
    val label: String,
    val tint: Color,
    val container: Color
)

@Composable
private fun DownloadHistoryRow(
    item: DownloadHistoryEntity,
    isIndonesian: Boolean,
    isSelected: Boolean = false,
    onToggleSelect: (() -> Unit)? = null,
    onRetry: () -> Unit,
    onRemove: () -> Unit,
    onCancel: (() -> Unit)? = null,
    onOpenFile: (() -> Unit)? = null,
    isBatterySaverRestricted: Boolean = false,
    showQueueControls: Boolean = false,
    queuePosition: Int? = null,
    canMoveUp: Boolean = false,
    canMoveDown: Boolean = false,
    onToggleHighPriority: (() -> Unit)? = null,
    onMoveUp: (() -> Unit)? = null,
    onMoveDown: (() -> Unit)? = null
) {
    val status = runCatching { HistoryAttemptStatus.valueOf(item.status) }
        .getOrDefault(HistoryAttemptStatus.FAILED)
    val statusColors = LocalCuyaxStatusColors.current

    val presentation = when (status) {
        HistoryAttemptStatus.COMPLETED -> StatusPresentation(
            icon = Icons.Outlined.CheckCircle,
            label = if (isIndonesian) "Selesai" else "Completed",
            tint = statusColors.completed,
            container = statusColors.completedContainer
        )
        HistoryAttemptStatus.DOWNLOADING -> StatusPresentation(
            icon = Icons.Outlined.Downloading,
            label = if (isIndonesian) "Mengunduh" else "Downloading",
            tint = statusColors.retrying,
            container = statusColors.retryingContainer
        )
        HistoryAttemptStatus.RETRYING -> StatusPresentation(
            icon = Icons.Outlined.Refresh,
            label = if (isIndonesian) "Mencoba Lagi" else "Retrying",
            tint = statusColors.retrying,
            container = statusColors.retryingContainer
        )
        HistoryAttemptStatus.ACTIVE -> StatusPresentation(
            icon = Icons.Outlined.Downloading,
            label = if (isIndonesian) "Aktif" else "Active",
            tint = statusColors.retrying,
            container = statusColors.retryingContainer
        )
        HistoryAttemptStatus.QUEUED -> StatusPresentation(
            icon = Icons.Outlined.Schedule,
            label = if (isIndonesian) "Diantrekan" else "Queued",
            tint = statusColors.queued,
            container = statusColors.queuedContainer
        )
        HistoryAttemptStatus.CANCELLED -> StatusPresentation(
            icon = Icons.Outlined.Cancel,
            label = if (isIndonesian) "Dibatalkan" else "Cancelled",
            tint = statusColors.queued,
            container = statusColors.queuedContainer
        )
        HistoryAttemptStatus.FAILED -> StatusPresentation(
            icon = Icons.Outlined.ErrorOutline,
            label = if (isIndonesian) "Gagal" else "Failed",
            tint = statusColors.failed,
            container = statusColors.failedContainer
        )
    }

    val formattedTime = remember(item.attemptedAtEpochMs) {
        DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT)
            .format(Date(item.attemptedAtEpochMs))
    }

    val mediaType = remember(item.sourceUrl, item.platformName) {
        MediaTypeDetector.infer(item.sourceUrl, item.platformName)
    }
    val mediaIcon = when (mediaType) {
        HistoryMediaType.VIDEO -> Icons.Outlined.Movie
        HistoryMediaType.IMAGE -> Icons.Outlined.Image
        HistoryMediaType.AUDIO -> Icons.Outlined.MusicNote
        HistoryMediaType.DOCUMENT -> Icons.Outlined.Description
        HistoryMediaType.LINK -> Icons.Outlined.Link
    }
    val mediaTypeLabel = when (mediaType) {
        HistoryMediaType.VIDEO -> "Video"
        HistoryMediaType.IMAGE -> if (isIndonesian) "Gambar" else "Image"
        HistoryMediaType.AUDIO -> "Audio"
        HistoryMediaType.DOCUMENT -> if (isIndonesian) "Dokumen" else "Document"
        HistoryMediaType.LINK -> if (isIndonesian) "Tautan" else "Link"
    }
    val mediaShortCode = when (mediaType) {
        HistoryMediaType.VIDEO -> "VID"
        HistoryMediaType.IMAGE -> "IMG"
        HistoryMediaType.AUDIO -> "AUD"
        HistoryMediaType.DOCUMENT -> "DOC"
        HistoryMediaType.LINK -> "URL"
    }

    val metaLine = buildString {
        append(presentation.label)
        append(" · ")
        append(mediaTypeLabel)
        append(" · ")
        append(item.platformName)
        append(" · ")
        append(formattedTime)
        if (item.sizeLabel != "—" && item.sizeLabel.isNotBlank()) {
            append(" · ")
            append(item.sizeLabel)
        }
    }

    val isQueuedItem = DownloadQueueOrdering.isQueueStatus(item.status)
    val isDownloading = status == HistoryAttemptStatus.DOWNLOADING || status == HistoryAttemptStatus.ACTIVE
    val showCancelButton = (isQueuedItem || isDownloading) && onCancel != null
    val showOpenButton = status == HistoryAttemptStatus.COMPLETED && !item.localUriString.isNullOrBlank() && onOpenFile != null
    val showPausedBadge = isBatterySaverRestricted && isQueuedItem && !item.isHighPriority
    val showBypassBadge = isBatterySaverRestricted && item.isHighPriority && (isQueuedItem || isDownloading)
    val showResumableBadge = item.supportsRange && item.bytesDownloaded > 0L &&
        (status == HistoryAttemptStatus.FAILED || status == HistoryAttemptStatus.CANCELLED)

    Card(
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(
            width = if (item.isHighPriority) 1.5.dp else 1.dp,
            color = when {
                isSelected -> MaterialTheme.colorScheme.primary
                item.isHighPriority -> MaterialTheme.colorScheme.primary.copy(alpha = 0.55f)
                else -> MaterialTheme.colorScheme.outline
            }
        ),
        modifier = (if (onToggleSelect != null) {
            Modifier
                .fillMaxWidth()
                .clickable(onClick = onToggleSelect)
        } else {
            Modifier.fillMaxWidth()
        }).testTag("history_row_${item.id}")
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                if (onToggleSelect != null) {
                    Checkbox(
                        checked = isSelected,
                        onCheckedChange = { onToggleSelect() }
                    )
                }
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(
                            imageVector = mediaIcon,
                            contentDescription = mediaTypeLabel,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = mediaShortCode,
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = item.title,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(20.dp)
                                .clip(RoundedCornerShape(6.dp))
                                .background(presentation.container),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = presentation.icon,
                                contentDescription = presentation.label,
                                tint = presentation.tint,
                                modifier = Modifier.size(13.dp)
                            )
                        }
                        Text(
                            text = metaLine,
                            style = MaterialTheme.typography.labelMedium,
                            color = presentation.tint,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
                if (!showQueueControls && onToggleHighPriority != null && status != HistoryAttemptStatus.COMPLETED) {
                    IconButton(
                        onClick = onToggleHighPriority,
                        modifier = Modifier.testTag("priority_button_${item.id}")
                    ) {
                        Icon(
                            imageVector = if (item.isHighPriority) Icons.Filled.Flag else Icons.Outlined.Flag,
                            contentDescription = if (isIndonesian) {
                                if (item.isHighPriority) "Hapus prioritas tinggi ${item.title}" else "Atur prioritas tinggi ${item.title}"
                            } else {
                                if (item.isHighPriority) "Clear high priority ${item.title}" else "Set high priority ${item.title}"
                            },
                            tint = if (item.isHighPriority) {
                                MaterialTheme.colorScheme.primary
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            }
                        )
                    }
                }
                if (showOpenButton && onOpenFile != null) {
                    IconButton(
                        onClick = onOpenFile,
                        modifier = Modifier.testTag("open_file_button_${item.id}")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.OpenInNew,
                            contentDescription = if (isIndonesian) "Buka ${item.title}" else "Open ${item.title}",
                            tint = MaterialTheme.colorScheme.primary
                        )
                    }
                }
                if (showCancelButton && onCancel != null) {
                    IconButton(
                        onClick = onCancel,
                        modifier = Modifier.testTag("cancel_button_${item.id}")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Cancel,
                            contentDescription = if (isIndonesian) "Batalkan ${item.title}" else "Cancel ${item.title}",
                            tint = MaterialTheme.colorScheme.error
                        )
                    }
                } else {
                    IconButton(
                        onClick = onRetry,
                        modifier = Modifier.testTag("retry_button_${item.id}")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Refresh,
                            contentDescription = if (isIndonesian) "Coba lagi ${item.title}" else "Retry ${item.title}"
                        )
                    }
                }
                IconButton(
                    onClick = onRemove,
                    modifier = Modifier.testTag("remove_button_${item.id}")
                ) {
                    Icon(
                        imageVector = Icons.Outlined.DeleteOutline,
                        contentDescription = if (isIndonesian) "Hapus ${item.title}" else "Remove ${item.title}"
                    )
                }
            }

            if (isDownloading) {
                Spacer(modifier = Modifier.height(8.dp))
                if (item.totalBytes > 0L) {
                    val progress = (item.bytesDownloaded.toFloat() / item.totalBytes.toFloat()).coerceIn(0f, 1f)
                    LinearProgressIndicator(
                        progress = { progress },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(4.dp))
                            .testTag("download_progress_${item.id}")
                    )
                } else {
                    LinearProgressIndicator(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(4.dp))
                            .testTag("download_progress_${item.id}")
                    )
                }
            }

            if (item.isHighPriority || showBypassBadge || showPausedBadge || showResumableBadge) {
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                ) {
                    if (item.isHighPriority) {
                        RowStatusPill(
                            icon = Icons.Filled.Flag,
                            label = if (isIndonesian) "PRIORITAS TINGGI" else "HIGH PRIORITY",
                            contentColor = MaterialTheme.colorScheme.primary,
                            containerColor = MaterialTheme.colorScheme.primaryContainer,
                            modifier = Modifier.testTag("high_priority_badge_${item.id}")
                        )
                    }
                    if (showBypassBadge) {
                        RowStatusPill(
                            icon = Icons.Outlined.Bolt,
                            label = if (isIndonesian) "LEWATI HEMAT BATERAI" else "BYPASSES BATTERY SAVER",
                            contentColor = statusColors.completed,
                            containerColor = statusColors.completedContainer,
                            modifier = Modifier.testTag("bypass_battery_saver_badge_${item.id}")
                        )
                    }
                    if (showPausedBadge) {
                        RowStatusPill(
                            icon = Icons.Outlined.BatteryAlert,
                            label = if (isIndonesian) "DIJEDA HEMAT BATERAI" else "PAUSED BY BATTERY SAVER",
                            contentColor = statusColors.warning,
                            containerColor = statusColors.warningContainer,
                            modifier = Modifier.testTag("paused_battery_saver_badge_${item.id}")
                        )
                    }
                    if (showResumableBadge) {
                        RowStatusPill(
                            icon = Icons.Outlined.Refresh,
                            label = if (isIndonesian) {
                                "LANJUTKAN (${MediaFormatSupport.formatFileSize(item.bytesDownloaded)})"
                            } else {
                                "RESUMABLE (${MediaFormatSupport.formatFileSize(item.bytesDownloaded)})"
                            },
                            contentColor = statusColors.completed,
                            containerColor = statusColors.completedContainer,
                            modifier = Modifier.testTag("resumable_badge_${item.id}")
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = if (isIndonesian) item.noteId else item.noteEn,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Text(
                text = item.sourceUrl,
                fontFamily = JetBrainsMonoFontFamily,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            if (showQueueControls) {
                Spacer(modifier = Modifier.height(10.dp))
                HorizontalDivider(color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f))
                Spacer(modifier = Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (queuePosition != null) {
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = MaterialTheme.colorScheme.surfaceVariant
                            ) {
                                Text(
                                    text = "#$queuePosition",
                                    fontFamily = JetBrainsMonoFontFamily,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                )
                            }
                        }
                        if (onToggleHighPriority != null) {
                            FilterChip(
                                selected = item.isHighPriority,
                                onClick = onToggleHighPriority,
                                leadingIcon = {
                                    Icon(
                                        imageVector = if (item.isHighPriority) Icons.Filled.Flag else Icons.Outlined.Flag,
                                        contentDescription = null,
                                        modifier = Modifier.size(16.dp)
                                    )
                                },
                                label = {
                                    Text(if (isIndonesian) "Prioritas Tinggi" else "High Priority")
                                },
                                modifier = Modifier.testTag("queue_priority_chip_${item.id}")
                            )
                        }
                    }

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconButton(
                            onClick = { onMoveUp?.invoke() },
                            enabled = canMoveUp,
                            modifier = Modifier.testTag("queue_move_up_${item.id}")
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.ArrowUpward,
                                contentDescription = if (isIndonesian) {
                                    "Geser ${item.title} ke atas"
                                } else {
                                    "Move ${item.title} up"
                                }
                            )
                        }
                        IconButton(
                            onClick = { onMoveDown?.invoke() },
                            enabled = canMoveDown,
                            modifier = Modifier.testTag("queue_move_down_${item.id}")
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.ArrowDownward,
                                contentDescription = if (isIndonesian) {
                                    "Geser ${item.title} ke bawah"
                                } else {
                                    "Move ${item.title} down"
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RowStatusPill(
    icon: ImageVector,
    label: String,
    contentColor: Color,
    containerColor: Color,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(8.dp),
        color = containerColor,
        modifier = modifier
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = contentColor,
                modifier = Modifier.size(13.dp)
            )
            Text(
                text = label,
                fontFamily = JetBrainsMonoFontFamily,
                style = MaterialTheme.typography.labelSmall,
                color = contentColor
            )
        }
    }
}
