package com.cuyax.app.feature.downloads

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.FileDownload
import androidx.compose.material.icons.outlined.FileUpload
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.DownloadTab
import com.cuyax.app.core.model.HistoryFilter
import com.cuyax.app.core.power.DownloadQueueOrdering
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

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

    LaunchedEffect(Unit) {
        downloadsViewModel.refreshPowerStatus()
    }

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

    val filteredTabItems = when (uiState.selectedTab) {
        DownloadTab.QUEUE -> uiState.orderedQueue
        DownloadTab.ACTIVE -> uiState.history.filter {
            it.status == HistoryAttemptStatus.ACTIVE.name ||
                it.status == HistoryAttemptStatus.DOWNLOADING.name
        }
        DownloadTab.COMPLETED -> uiState.history.filter { it.status == HistoryAttemptStatus.COMPLETED.name }
        DownloadTab.FAILED -> uiState.history.filter { it.status == HistoryAttemptStatus.FAILED.name }
        DownloadTab.CANCELLED -> uiState.history.filter { it.status == HistoryAttemptStatus.CANCELLED.name }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = if (isId) "Manajer Unduhan" else "Download Manager",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = if (isId) {
                        "Antrean, transfer aktif, berkas selesai, dan riwayat percobaan persisten Room."
                    } else {
                        "Queue, active transfers, completed files, and persistent Room attempt history."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            if (uiState.isBackgroundDownloadRestricted) {
                Spacer(modifier = Modifier.height(10.dp))
            }
            DownloadsBatterySaverBanner(
                visible = uiState.isBackgroundDownloadRestricted,
                batteryLevelPercent = uiState.powerStatus.batteryLevelPercent,
                highPriorityQueueCount = uiState.highPriorityQueueCount,
                isIndonesian = isId
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
            ) {
                TextButton(
                    onClick = { exportJsonLauncher.launch("cuyax-download-history.json") },
                    enabled = uiState.history.isNotEmpty(),
                    modifier = Modifier.testTag("downloads_export_button")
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
                    onClick = { importJsonLauncher.launch(arrayOf("application/json", "text/plain")) },
                    modifier = Modifier.testTag("downloads_import_button")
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
                    TextButton(
                        onClick = downloadsViewModel::toggleSelectionMode,
                        modifier = Modifier.testTag("downloads_select_mode_button")
                    ) {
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
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("downloads_search_input"),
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
                        val count = uiState.filterCounts[filter] ?: 0
                        val label = when (filter) {
                            HistoryFilter.ALL -> if (isId) "Semua" else "All"
                            HistoryFilter.COMPLETED -> if (isId) "Selesai" else "Completed"
                            HistoryFilter.FAILED -> if (isId) "Gagal" else "Failed"
                            HistoryFilter.CANCELLED -> if (isId) "Dibatalkan" else "Cancelled"
                            HistoryFilter.IN_PROGRESS -> if (isId) "Berjalan" else "In Progress"
                        }
                        FilterChip(
                            selected = uiState.historyFilter == filter,
                            onClick = { downloadsViewModel.setHistoryFilter(filter) },
                            label = { Text("$label ($count)") },
                            modifier = Modifier.testTag("history_filter_${filter.name.lowercase()}")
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
                        TextButton(
                            onClick = downloadsViewModel::undoRemove,
                            modifier = Modifier.testTag("downloads_undo_button")
                        ) {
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
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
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
                        onClick = { downloadsViewModel.setHighPrioritySelected(true) },
                        enabled = uiState.selectedIds.isNotEmpty(),
                        modifier = Modifier.testTag("downloads_high_priority_selected_button")
                    ) {
                        Text(if (isId) "Prioritas Tinggi" else "High Priority")
                    }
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
                    val count = uiState.tabCounts[tab] ?: 0
                    val label = when (tab) {
                        DownloadTab.QUEUE -> if (isId) "Antrean" else "Queue"
                        DownloadTab.ACTIVE -> if (isId) "Aktif" else "Active"
                        DownloadTab.COMPLETED -> if (isId) "Selesai" else "Completed"
                        DownloadTab.FAILED -> if (isId) "Gagal" else "Failed"
                        DownloadTab.CANCELLED -> if (isId) "Dibatalkan" else "Cancelled"
                    }
                    Tab(
                        selected = uiState.selectedTab == tab,
                        onClick = { downloadsViewModel.selectTab(tab) },
                        text = { Text("$label ($count)") },
                        modifier = Modifier.testTag("downloads_tab_${tab.name.lowercase()}")
                    )
                }
            }
        }

        if (filteredTabItems.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = if (isId) "Belum ada tugas di tab ini." else "No transfers in this tab.",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = if (isId) {
                                "Masukkan URL langsung di tab Beranda untuk memulai transfer WorkManager/OkHttp, atau ketuk Coba Lagi pada item riwayat."
                            } else {
                                "Inspect a direct URL on Home to launch a live WorkManager/OkHttp transfer, or tap Retry on any item in history."
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        } else if (uiState.selectedTab == DownloadTab.QUEUE) {
            item {
                Text(
                    text = if (isId) {
                        "Urutan antrean: item Prioritas Tinggi berada di atas dan tetap mengunduh saat Hemat Baterai aktif."
                    } else {
                        "Queue order: High Priority items stay on top and continue downloading even when Battery Saver is active."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            itemsIndexed(uiState.orderedQueue, key = { _, item -> "tab_${item.id}" }) { index, item ->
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
                    onRemove = { downloadsViewModel.removeAttempt(item.id) },
                    onCancel = { downloadsViewModel.cancelDownload(item.id) },
                    onOpenFile = { downloadsViewModel.openDownloadedFile(item, language) },
                    isBatterySaverRestricted = uiState.isBackgroundDownloadRestricted,
                    showQueueControls = true,
                    queuePosition = index + 1,
                    canMoveUp = DownloadQueueOrdering.canMoveUp(uiState.orderedQueue, item.id),
                    canMoveDown = DownloadQueueOrdering.canMoveDown(uiState.orderedQueue, item.id),
                    onToggleHighPriority = { downloadsViewModel.toggleHighPriority(item.id) },
                    onMoveUp = { downloadsViewModel.moveQueueItemUp(item.id) },
                    onMoveDown = { downloadsViewModel.moveQueueItemDown(item.id) }
                )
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
                    onRemove = { downloadsViewModel.removeAttempt(item.id) },
                    onCancel = { downloadsViewModel.cancelDownload(item.id) },
                    onOpenFile = { downloadsViewModel.openDownloadedFile(item, language) },
                    isBatterySaverRestricted = uiState.isBackgroundDownloadRestricted,
                    onToggleHighPriority = { downloadsViewModel.toggleHighPriority(item.id) }
                )
            }
        }

        item {
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = if (isId) {
                    "Riwayat Percobaan Persisten (Room) · Geser kiri untuk hapus"
                } else {
                    "Attempt History (Room) · Swipe left on an item to delete"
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
                            text = if (isId) "Riwayat unduhan masih kosong." else "Download history is empty.",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        OutlinedButton(
                            onClick = downloadsViewModel::restoreSampleHistory,
                            modifier = Modifier.testTag("downloads_restore_sample_button")
                        ) {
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
                    onRemove = { downloadsViewModel.removeAttempt(item.id) },
                    onCancel = { downloadsViewModel.cancelDownload(item.id) },
                    onOpenFile = { downloadsViewModel.openDownloadedFile(item, language) },
                    isBatterySaverRestricted = uiState.isBackgroundDownloadRestricted,
                    onToggleHighPriority = { downloadsViewModel.toggleHighPriority(item.id) }
                )
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }
}
