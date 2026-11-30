package com.cuyax.app.feature.downloads

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Downloading
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.FileDownload
import androidx.compose.material.icons.outlined.FileUpload
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Link
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.SwipeToDismissBox
import androidx.compose.material3.SwipeToDismissBoxValue
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberSwipeToDismissBoxState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.designsystem.LocalCuyaxStatusColors
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.DownloadTab
import com.cuyax.app.core.model.HistoryFilter
import com.cuyax.app.core.model.HistoryMediaType
import com.cuyax.app.core.model.MediaTypeDetector
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.DateFormat
import java.util.Date

@Composable
fun DownloadsScreen(
    language: AppLanguage,
    downloadsViewModel: DownloadsViewModel = viewModel()
) {
    val uiState by downloadsViewModel.uiState.collectAsState()
    val tabs = DownloadTab.entries
    val isId = language == AppLanguage.INDONESIAN
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()

    val exportJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        coroutineScope.launch {
            runCatching {
                val (payload, count) = downloadsViewModel.buildExportJson()
                withContext(Dispatchers.IO) {
                    context.contentResolver.openOutputStream(uri)?.use { stream ->
                        stream.write(payload.toByteArray(Charsets.UTF_8))
                    } ?: error("Unable to open output stream")
                }
                count
            }.onSuccess { count ->
                downloadsViewModel.notifyExportSuccess(count, language)
            }.onFailure {
                downloadsViewModel.notifyTransferError(
                    if (isId) "Gagal mengekspor berkas JSON." else "Failed to export JSON file."
                )
            }
        }
    }

    val importJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        coroutineScope.launch {
            runCatching {
                withContext(Dispatchers.IO) {
                    context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use {
                        it.readText()
                    } ?: error("Unable to open input stream")
                }
            }.onSuccess { rawJson ->
                downloadsViewModel.importHistoryJson(rawJson, language)
            }.onFailure {
                downloadsViewModel.notifyTransferError(
                    if (isId) "Gagal membaca berkas JSON." else "Failed to read JSON file."
                )
            }
        }
    }

    val filteredTabItems = uiState.history.filter { item ->
        when (uiState.selectedTab) {
            DownloadTab.QUEUE -> item.status == HistoryAttemptStatus.QUEUED.name ||
                item.status == HistoryAttemptStatus.RETRYING.name
            DownloadTab.ACTIVE -> item.status == HistoryAttemptStatus.ACTIVE.name
            DownloadTab.COMPLETED -> item.status == HistoryAttemptStatus.COMPLETED.name
            DownloadTab.FAILED -> item.status == HistoryAttemptStatus.FAILED.name
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Spacer(modifier = Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (isId) "Manajer Unduhan" else "Download Manager",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                ) {
                    TextButton(
                        onClick = { exportJsonLauncher.launch("cuyax-download-history.json") },
                        enabled = uiState.history.isNotEmpty()
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.FileDownload,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.size(4.dp))
                        Text(if (isId) "Ekspor Riwayat" else "Export History")
                    }
                    TextButton(
                        onClick = { importJsonLauncher.launch(arrayOf("application/json", "text/plain")) }
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.FileUpload,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.size(4.dp))
                        Text(if (isId) "Impor Riwayat" else "Import History")
                    }
                    if (uiState.history.isNotEmpty()) {
                        val allSelected = uiState.filteredHistory.isNotEmpty() &&
                            uiState.selectedIds.size == uiState.filteredHistory.size
                        val hasCompleted = uiState.history.any {
                            it.status == HistoryAttemptStatus.COMPLETED.name
                        }
                        TextButton(onClick = downloadsViewModel::toggleSelectionMode) {
                            Text(
                                if (uiState.isSelectionMode) {
                                    if (isId) "Batal" else "Cancel"
                                } else {
                                    if (isId) "Pilih" else "Select"
                                }
                            )
                        }
                        TextButton(
                            onClick = downloadsViewModel::toggleSelectAll,
                            enabled = uiState.filteredHistory.isNotEmpty()
                        ) {
                            Text(
                                if (allSelected) {
                                    if (isId) "Batal Pilih" else "Deselect All"
                                } else {
                                    if (isId) "Pilih Semua" else "Select All"
                                }
                            )
                        }
                        TextButton(
                            onClick = downloadsViewModel::clearCompleted,
                            enabled = hasCompleted
                        ) {
                            Text(if (isId) "Hapus Selesai" else "Clear Completed")
                        }
                    }
                }
            }
            uiState.transferNotice?.let { notice ->
                Spacer(modifier = Modifier.height(8.dp))
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = if (notice.isError) {
                            MaterialTheme.colorScheme.errorContainer
                        } else {
                            MaterialTheme.colorScheme.surfaceVariant
                        }
                    ),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = notice.message,
                            style = MaterialTheme.typography.bodySmall,
                            color = if (notice.isError) {
                                MaterialTheme.colorScheme.onErrorContainer
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            },
                            modifier = Modifier.weight(1f)
                        )
                        IconButton(onClick = downloadsViewModel::clearTransferNotice) {
                            Icon(
                                imageVector = Icons.Outlined.Close,
                                contentDescription = if (isId) "Tutup pemberitahuan" else "Dismiss notice",
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }
            Spacer(modifier = Modifier.height(10.dp))
            OutlinedTextField(
                value = uiState.searchQuery,
                onValueChange = downloadsViewModel::setSearchQuery,
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Outlined.Search,
                        contentDescription = null
                    )
                },
                trailingIcon = {
                    if (uiState.searchQuery.isNotEmpty()) {
                        IconButton(onClick = { downloadsViewModel.setSearchQuery("") }) {
                            Icon(
                                imageVector = Icons.Outlined.Close,
                                contentDescription = if (isId) "Hapus Pencarian" else "Clear Search"
                            )
                        }
                    }
                },
                placeholder = {
                    Text(
                        if (isId) {
                            "Cari berdasarkan nama berkas atau URL sumber..."
                        } else {
                            "Search by filename or source URL..."
                        }
                    )
                }
            )
            if (uiState.history.isNotEmpty()) {
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    HistoryFilter.entries.forEach { filter ->
                        val label = when (filter) {
                            HistoryFilter.ALL -> if (isId) "Semua" else "All"
                            HistoryFilter.COMPLETED -> if (isId) "Selesai" else "Completed"
                            HistoryFilter.FAILED -> if (isId) "Gagal" else "Failed"
                            HistoryFilter.IN_PROGRESS -> if (isId) "Berjalan" else "In Progress"
                        }
                        FilterChip(
                            selected = uiState.historyFilter == filter,
                            onClick = { downloadsViewModel.setHistoryFilter(filter) },
                            label = { Text(label) }
                        )
                    }
                }
            }
            uiState.lastRemovedItem?.let { removed ->
                Spacer(modifier = Modifier.height(10.dp))
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 14.dp, end = 4.dp, top = 6.dp, bottom = 6.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isId) {
                                "Dihapus: ${removed.title}"
                            } else {
                                "Removed: ${removed.title}"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = downloadsViewModel::undoRemove) {
                            Text(if (isId) "Urungkan" else "Undo")
                        }
                        IconButton(onClick = downloadsViewModel::dismissUndo) {
                            Icon(
                                imageVector = Icons.Outlined.Close,
                                contentDescription = if (isId) "Tutup pemberitahuan" else "Dismiss notice",
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }
            if (uiState.isSelectionMode) {
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (isId) {
                            "${uiState.selectedIds.size} dipilih"
                        } else {
                            "${uiState.selectedIds.size} selected"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                    OutlinedButton(
                        onClick = downloadsViewModel::retrySelected,
                        enabled = uiState.selectedIds.isNotEmpty()
                    ) {
                        Text(if (isId) "Coba Ulang Terpilih" else "Retry Selected")
                    }
                    OutlinedButton(
                        onClick = downloadsViewModel::removeSelected,
                        enabled = uiState.selectedIds.isNotEmpty()
                    ) {
                        Text(if (isId) "Hapus Terpilih" else "Delete Selected")
                    }
                }
            }
        }

        item {
            ScrollableTabRow(
                selectedTabIndex = tabs.indexOf(uiState.selectedTab),
                edgePadding = 0.dp
            ) {
                tabs.forEach { tab ->
                    val label = when (tab) {
                        DownloadTab.QUEUE -> if (isId) "Antrean" else "Queue"
                        DownloadTab.ACTIVE -> if (isId) "Aktif" else "Active"
                        DownloadTab.COMPLETED -> if (isId) "Selesai" else "Completed"
                        DownloadTab.FAILED -> if (isId) "Gagal" else "Failed"
                    }
                    Tab(
                        selected = uiState.selectedTab == tab,
                        onClick = { downloadsViewModel.selectTab(tab) },
                        text = { Text(label) }
                    )
                }
            }
        }

        if (filteredTabItems.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = if (isId) "Belum ada tugas di tab ini." else "No tasks in this tab yet.",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = if (isId) {
                                "Antrean unduhan WorkManager dan transfer latar belakang dijadwalkan pada Fase 5."
                            } else {
                                "WorkManager download queueing and background transfers are scheduled for Phase 5."
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        } else {
            items(filteredTabItems, key = { "tab_${it.id}" }) { item ->
                SwipeableDownloadHistoryRow(
                    item = item,
                    isIndonesian = isId,
                    swipeEnabled = !uiState.isSelectionMode,
                    isSelected = item.id in uiState.selectedIds,
                    onToggleSelect = if (uiState.isSelectionMode) {
                        { downloadsViewModel.toggleSelection(item.id) }
                    } else {
                        null
                    },
                    onRetry = { downloadsViewModel.retryAttempt(item.id) },
                    onRemove = { downloadsViewModel.removeAttempt(item.id) }
                )
            }
        }

        item {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = if (isId) {
                    "Riwayat Percobaan Persisten (Room) · Geser kiri untuk hapus"
                } else {
                    "Persistent Attempt History (Room) · Swipe left to delete"
                },
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onBackground
            )
        }

        if (uiState.history.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = if (isId) "Riwayat unduhan kosong." else "Download history is empty.",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        OutlinedButton(onClick = downloadsViewModel::restoreSampleHistory) {
                            Text(if (isId) "Pulihkan Sampel Riwayat" else "Restore Sample History")
                        }
                    }
                }
            }
        } else if (uiState.filteredHistory.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = if (isId) "Tidak ada unduhan yang cocok dengan filter ini." else "No downloads match this filter.",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (uiState.searchQuery.isNotBlank()) {
                                OutlinedButton(onClick = { downloadsViewModel.setSearchQuery("") }) {
                                    Text(if (isId) "Hapus Pencarian" else "Clear Search")
                                }
                            }
                            if (uiState.historyFilter != HistoryFilter.ALL) {
                                OutlinedButton(onClick = { downloadsViewModel.setHistoryFilter(HistoryFilter.ALL) }) {
                                    Text(if (isId) "Tampilkan Semua" else "Show All")
                                }
                            }
                        }
                    }
                }
            }
        } else {
            items(uiState.filteredHistory, key = { "history_${it.id}" }) { item ->
                SwipeableDownloadHistoryRow(
                    item = item,
                    isIndonesian = isId,
                    swipeEnabled = !uiState.isSelectionMode,
                    isSelected = item.id in uiState.selectedIds,
                    onToggleSelect = if (uiState.isSelectionMode) {
                        { downloadsViewModel.toggleSelection(item.id) }
                    } else {
                        null
                    },
                    onRetry = { downloadsViewModel.retryAttempt(item.id) },
                    onRemove = { downloadsViewModel.removeAttempt(item.id) }
                )
            }
        }

        item { Spacer(modifier = Modifier.height(24.dp)) }
    }
}

@Composable
private fun SwipeableDownloadHistoryRow(
    item: DownloadHistoryEntity,
    isIndonesian: Boolean,
    swipeEnabled: Boolean,
    isSelected: Boolean,
    onToggleSelect: (() -> Unit)?,
    onRetry: () -> Unit,
    onRemove: () -> Unit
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
            onRemove = onRemove
        )
    }
}

private data class StatusPresentation(
    val icon: androidx.compose.ui.graphics.vector.ImageVector,
    val label: String,
    val tint: androidx.compose.ui.graphics.Color,
    val container: androidx.compose.ui.graphics.Color
)

@Composable
private fun DownloadHistoryRow(
    item: DownloadHistoryEntity,
    isIndonesian: Boolean,
    isSelected: Boolean = false,
    onToggleSelect: (() -> Unit)? = null,
    onRetry: () -> Unit,
    onRemove: () -> Unit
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
        HistoryAttemptStatus.FAILED -> StatusPresentation(
            icon = Icons.Outlined.ErrorOutline,
            label = if (isIndonesian) "Gagal" else "Failed",
            tint = statusColors.failed,
            container = statusColors.failedContainer
        )
    }

    val iconVector = presentation.icon
    val labelText = presentation.label
    val tintColor = presentation.tint
    val containerColor = presentation.container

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

    Card(
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(
            width = 1.dp,
            color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
        ),
        modifier = if (onToggleSelect != null) {
            Modifier
                .fillMaxWidth()
                .clickable(onClick = onToggleSelect)
        } else {
            Modifier.fillMaxWidth()
        }
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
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
                                .background(containerColor),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = iconVector,
                                contentDescription = labelText,
                                tint = tintColor,
                                modifier = Modifier.size(13.dp)
                            )
                        }
                        Text(
                            text = "$labelText · $mediaTypeLabel · ${item.platformName} · $formattedTime",
                            style = MaterialTheme.typography.labelMedium,
                            color = tintColor,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
                IconButton(onClick = onRetry) {
                    Icon(
                        imageVector = Icons.Outlined.Refresh,
                        contentDescription = if (isIndonesian) "Coba lagi ${item.title}" else "Retry ${item.title}"
                    )
                }
                IconButton(onClick = onRemove) {
                    Icon(
                        imageVector = Icons.Outlined.DeleteOutline,
                        contentDescription = if (isIndonesian) "Hapus ${item.title}" else "Remove ${item.title}"
                    )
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
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
