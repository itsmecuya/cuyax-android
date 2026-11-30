package com.cuyax.app.feature.downloads

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import androidx.work.Constraints
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.database.CuyaxDatabase
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.DownloadHistoryJsonCodec
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.download.DirectDownloadScheduler
import com.cuyax.app.core.download.DirectUrlMetadataParser
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.DownloadTab
import com.cuyax.app.core.model.HistoryFilter
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.power.BatteryPowerStatus
import com.cuyax.app.core.power.DownloadPowerPolicy
import com.cuyax.app.core.power.DownloadQueueOrdering
import com.cuyax.app.scraper.contract.UrlDetector
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class TransferNotice(
    val message: String,
    val isError: Boolean
)

data class DownloadsUiState(
    val selectedTab: DownloadTab = DownloadTab.QUEUE,
    val historyFilter: HistoryFilter = HistoryFilter.ALL,
    val searchQuery: String = "",
    val history: List<DownloadHistoryEntity> = emptyList(),
    val orderedQueue: List<DownloadHistoryEntity> = emptyList(),
    val filteredHistory: List<DownloadHistoryEntity> = emptyList(),
    val tabCounts: Map<DownloadTab, Int> = emptyMap(),
    val filterCounts: Map<HistoryFilter, Int> = emptyMap(),
    val isSelectionMode: Boolean = false,
    val selectedIds: Set<String> = emptySet(),
    val transferNotice: TransferNotice? = null,
    val lastRemovedItem: DownloadHistoryEntity? = null,
    val batterySaverEnabled: Boolean = true,
    val powerStatus: BatteryPowerStatus = BatteryPowerStatus(),
    val isBackgroundDownloadRestricted: Boolean = false,
    val highPriorityQueueCount: Int = 0,
    val workConstraints: Constraints = DownloadPowerPolicy.buildWorkConstraints(
        wifiOnly = false,
        batterySaverEnabled = true,
        powerStatus = BatteryPowerStatus()
    ),
    val highPriorityWorkConstraints: Constraints = DownloadPowerPolicy.buildWorkConstraints(
        wifiOnly = false,
        batterySaverEnabled = true,
        powerStatus = BatteryPowerStatus(),
        isHighPriority = true
    )
)

private data class QueryTuple(
    val tab: DownloadTab,
    val filter: HistoryFilter,
    val query: String,
    val history: List<DownloadHistoryEntity>
)

private data class AuxiliaryTuple(
    val isSelectionMode: Boolean,
    val selectedIds: Set<String>,
    val transferNotice: TransferNotice?,
    val lastRemovedItem: DownloadHistoryEntity?
)

class DownloadsViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as CuyaxApplication
    private val dao = app.database.downloadHistoryDao()
    private val preferencesRepository = app.preferencesRepository
    private val batteryPowerMonitor = app.batteryPowerMonitor
    private val scheduler = app.downloadScheduler
    private val storagePublisher = app.storagePublisher
    private val selectedTabFlow = MutableStateFlow(DownloadTab.QUEUE)
    private val historyFilterFlow = MutableStateFlow(HistoryFilter.ALL)
    private val searchQueryFlow = MutableStateFlow("")
    private val isSelectionModeFlow = MutableStateFlow(false)
    private val selectedIdsFlow = MutableStateFlow<Set<String>>(emptySet())
    private val transferNoticeFlow = MutableStateFlow<TransferNotice?>(null)
    private val lastRemovedItemFlow = MutableStateFlow<DownloadHistoryEntity?>(null)

    private val queryStateFlow = combine(
        selectedTabFlow,
        historyFilterFlow,
        searchQueryFlow,
        dao.observeAll()
    ) { tab, filter, query, history ->
        QueryTuple(tab, filter, query, history)
    }

    private val auxiliaryStateFlow = combine(
        isSelectionModeFlow,
        selectedIdsFlow,
        transferNoticeFlow,
        lastRemovedItemFlow
    ) { isSelectionMode, selectedIds, transferNotice, lastRemovedItem ->
        AuxiliaryTuple(isSelectionMode, selectedIds, transferNotice, lastRemovedItem)
    }

    val uiState: StateFlow<DownloadsUiState> = combine(
        queryStateFlow,
        auxiliaryStateFlow,
        preferencesRepository.preferencesFlow,
        batteryPowerMonitor.statusFlow
    ) { queryTuple, aux, prefs, powerStatus ->
        val trimmedQuery = queryTuple.query.trim()
        val history = queryTuple.history
        val searched = if (trimmedQuery.isEmpty()) {
            history
        } else {
            history.filter { item ->
                item.title.contains(trimmedQuery, ignoreCase = true) ||
                    item.sourceUrl.contains(trimmedQuery, ignoreCase = true)
            }
        }
        val filtered = when (queryTuple.filter) {
            HistoryFilter.ALL -> searched
            HistoryFilter.COMPLETED -> searched.filter { it.status == HistoryAttemptStatus.COMPLETED.name }
            HistoryFilter.FAILED -> searched.filter { it.status == HistoryAttemptStatus.FAILED.name }
            HistoryFilter.CANCELLED -> searched.filter { it.status == HistoryAttemptStatus.CANCELLED.name }
            HistoryFilter.IN_PROGRESS -> searched.filter {
                it.status == HistoryAttemptStatus.QUEUED.name ||
                    it.status == HistoryAttemptStatus.RETRYING.name ||
                    it.status == HistoryAttemptStatus.ACTIVE.name ||
                    it.status == HistoryAttemptStatus.DOWNLOADING.name
            }
        }

        val tabCounts = mapOf(
            DownloadTab.QUEUE to history.count {
                it.status == HistoryAttemptStatus.QUEUED.name ||
                    it.status == HistoryAttemptStatus.RETRYING.name
            },
            DownloadTab.ACTIVE to history.count {
                it.status == HistoryAttemptStatus.ACTIVE.name ||
                    it.status == HistoryAttemptStatus.DOWNLOADING.name
            },
            DownloadTab.COMPLETED to history.count { it.status == HistoryAttemptStatus.COMPLETED.name },
            DownloadTab.FAILED to history.count { it.status == HistoryAttemptStatus.FAILED.name },
            DownloadTab.CANCELLED to history.count { it.status == HistoryAttemptStatus.CANCELLED.name }
        )

        val filterCounts = mapOf(
            HistoryFilter.ALL to searched.size,
            HistoryFilter.COMPLETED to searched.count { it.status == HistoryAttemptStatus.COMPLETED.name },
            HistoryFilter.FAILED to searched.count { it.status == HistoryAttemptStatus.FAILED.name },
            HistoryFilter.CANCELLED to searched.count { it.status == HistoryAttemptStatus.CANCELLED.name },
            HistoryFilter.IN_PROGRESS to searched.count {
                it.status == HistoryAttemptStatus.QUEUED.name ||
                    it.status == HistoryAttemptStatus.RETRYING.name ||
                    it.status == HistoryAttemptStatus.ACTIVE.name ||
                    it.status == HistoryAttemptStatus.DOWNLOADING.name
            }
        )

        val orderedQueue = DownloadQueueOrdering.sortQueue(
            history.filter { DownloadQueueOrdering.isQueueStatus(it.status) }
        )
        val validHistoryIds = history.map { it.id }.toSet()
        val activeSelectionMode = aux.isSelectionMode && history.isNotEmpty()
        val restricted = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            batterySaverEnabled = prefs.batterySaverEnabled,
            powerStatus = powerStatus
        )
        val constraints = DownloadPowerPolicy.buildWorkConstraints(
            wifiOnly = prefs.wifiOnly,
            batterySaverEnabled = prefs.batterySaverEnabled,
            powerStatus = powerStatus,
            isHighPriority = false
        )
        val criticalConstraints = DownloadPowerPolicy.buildWorkConstraints(
            wifiOnly = prefs.wifiOnly,
            batterySaverEnabled = prefs.batterySaverEnabled,
            powerStatus = powerStatus,
            isHighPriority = true
        )
        DownloadsUiState(
            selectedTab = queryTuple.tab,
            historyFilter = queryTuple.filter,
            searchQuery = queryTuple.query,
            history = history,
            orderedQueue = orderedQueue,
            filteredHistory = filtered,
            tabCounts = tabCounts,
            filterCounts = filterCounts,
            isSelectionMode = activeSelectionMode,
            selectedIds = if (activeSelectionMode) aux.selectedIds.intersect(validHistoryIds) else emptySet(),
            transferNotice = aux.transferNotice,
            lastRemovedItem = aux.lastRemovedItem,
            batterySaverEnabled = prefs.batterySaverEnabled,
            powerStatus = powerStatus,
            isBackgroundDownloadRestricted = restricted,
            highPriorityQueueCount = orderedQueue.count { it.isHighPriority },
            workConstraints = constraints,
            highPriorityWorkConstraints = criticalConstraints
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = DownloadsUiState()
    )

    fun refreshPowerStatus() {
        batteryPowerMonitor.refresh()
    }

    fun selectTab(tab: DownloadTab) {
        selectedTabFlow.value = tab
    }

    fun setHistoryFilter(filter: HistoryFilter) {
        historyFilterFlow.value = filter
    }

    fun setSearchQuery(query: String) {
        searchQueryFlow.value = query
    }

    fun toggleSelectionMode() {
        val next = !isSelectionModeFlow.value
        isSelectionModeFlow.value = next
        if (!next) {
            selectedIdsFlow.value = emptySet()
        }
    }

    fun toggleSelection(id: String) {
        if (!isSelectionModeFlow.value) {
            isSelectionModeFlow.value = true
        }
        val current = selectedIdsFlow.value
        selectedIdsFlow.value = if (id in current) current - id else current + id
    }

    fun toggleSelectAll() {
        val visibleIds = uiState.value.filteredHistory.map { it.id }.toSet()
        if (visibleIds.isEmpty()) return
        isSelectionModeFlow.value = true
        selectedIdsFlow.value = if (selectedIdsFlow.value.containsAll(visibleIds)) {
            emptySet()
        } else {
            visibleIds
        }
    }

    fun clearCompleted() {
        viewModelScope.launch {
            dao.clearCompleted()
            lastRemovedItemFlow.value = null
        }
    }

    fun moveQueueItemUp(id: String) {
        val reordered = DownloadQueueOrdering.moveItem(
            orderedQueue = uiState.value.orderedQueue,
            id = id,
            direction = -1
        )
        if (reordered.isEmpty()) return
        viewModelScope.launch {
            dao.upsertAll(reordered)
        }
    }

    fun moveQueueItemDown(id: String) {
        val reordered = DownloadQueueOrdering.moveItem(
            orderedQueue = uiState.value.orderedQueue,
            id = id,
            direction = 1
        )
        if (reordered.isEmpty()) return
        viewModelScope.launch {
            dao.upsertAll(reordered)
        }
    }

    fun toggleHighPriority(id: String) {
        val snapshot = uiState.value
        val target = snapshot.history.firstOrNull { it.id == id } ?: return
        val nextPriority = !target.isHighPriority
        val updated = applyPriorityUpdate(
            item = target,
            isHighPriority = nextPriority,
            batterySaverEnabled = snapshot.batterySaverEnabled,
            powerStatus = snapshot.powerStatus
        )
        viewModelScope.launch {
            dao.upsert(updated)
            dispatchIfEligibleDirectDownload(updated, snapshot)
        }
    }

    fun setHighPrioritySelected(isHighPriority: Boolean) {
        val snapshot = uiState.value
        val selected = snapshot.selectedIds
        if (selected.isEmpty()) return
        val updates = snapshot.history
            .filter { it.id in selected && it.status != HistoryAttemptStatus.COMPLETED.name }
            .map { item ->
                applyPriorityUpdate(
                    item = item,
                    isHighPriority = isHighPriority,
                    batterySaverEnabled = snapshot.batterySaverEnabled,
                    powerStatus = snapshot.powerStatus
                )
            }
        viewModelScope.launch {
            if (updates.isNotEmpty()) {
                dao.upsertAll(updates)
                updates.forEach { dispatchIfEligibleDirectDownload(it, snapshot) }
            }
            selectedIdsFlow.value = emptySet()
            isSelectionModeFlow.value = false
        }
    }

    fun retrySelected() {
        val snapshot = uiState.value
        val selected = snapshot.selectedIds
        if (selected.isEmpty()) return
        val now = System.currentTimeMillis()
        val updates = snapshot.history
            .filter { it.id in selected }
            .map { item ->
                applyRetryUpdate(
                    item = item,
                    nowEpochMs = now,
                    batterySaverEnabled = snapshot.batterySaverEnabled,
                    powerStatus = snapshot.powerStatus
                )
            }
        viewModelScope.launch {
            if (updates.isNotEmpty()) {
                dao.upsertAll(updates)
                updates.forEach { dispatchIfEligibleDirectDownload(it, snapshot) }
            }
            selectedIdsFlow.value = emptySet()
            isSelectionModeFlow.value = false
        }
    }

    fun removeSelected() {
        val ids = uiState.value.selectedIds.toList()
        if (ids.isEmpty()) return
        val toRemove = uiState.value.history.filter { it.id in ids }
        viewModelScope.launch {
            toRemove.forEach { item ->
                scheduler.cancel(item.id)
                storagePublisher.deletePartFile(item.partFileName)
            }
            dao.deleteByIds(ids)
            selectedIdsFlow.value = emptySet()
            isSelectionModeFlow.value = false
            lastRemovedItemFlow.value = null
        }
    }

    fun retryAttempt(id: String) {
        val snapshot = uiState.value
        val item = snapshot.history.firstOrNull { it.id == id } ?: return
        val updated = applyRetryUpdate(
            item = item,
            nowEpochMs = System.currentTimeMillis(),
            batterySaverEnabled = snapshot.batterySaverEnabled,
            powerStatus = snapshot.powerStatus
        )
        viewModelScope.launch {
            dao.upsert(updated)
            dispatchIfEligibleDirectDownload(updated, snapshot)
        }
    }

    fun cancelDownload(id: String) {
        val item = uiState.value.history.firstOrNull { it.id == id } ?: return
        scheduler.cancel(id)
        viewModelScope.launch {
            val partBytes = item.bytesDownloaded
            val keepPart = item.supportsRange && partBytes > 0L
            if (!keepPart) {
                storagePublisher.deletePartFile(item.partFileName)
            }
            dao.upsert(
                item.copy(
                    status = HistoryAttemptStatus.CANCELLED.name,
                    attemptedAtEpochMs = System.currentTimeMillis(),
                    workRequestId = null,
                    partFileName = if (keepPart) item.partFileName else null,
                    noteEn = if (keepPart) {
                        "Cancelled at ${MediaFormatSupport.formatFileSize(partBytes)} (resumable)"
                    } else {
                        "Download cancelled by user"
                    },
                    noteId = if (keepPart) {
                        "Dibatalkan pada ${MediaFormatSupport.formatFileSize(partBytes)} (dapat dilanjutkan)"
                    } else {
                        "Unduhan dibatalkan oleh pengguna"
                    }
                )
            )
        }
    }

    fun openDownloadedFile(item: DownloadHistoryEntity, language: AppLanguage) {
        val opened = storagePublisher.openDownloadedFile(item.localUriString, item.mimeType)
        if (!opened) {
            val isId = language == AppLanguage.INDONESIAN
            transferNoticeFlow.value = TransferNotice(
                message = if (isId) {
                    "Tidak dapat membuka berkas atau tidak ada aplikasi penampil yang cocok."
                } else {
                    "Unable to open file or no compatible viewer app found on device."
                },
                isError = true
            )
        }
    }

    private suspend fun dispatchIfEligibleDirectDownload(
        item: DownloadHistoryEntity,
        snapshot: DownloadsUiState
    ) {
        if (!DownloadQueueOrdering.isQueueStatus(item.status)) return
        val detection = UrlDetector.inspect(item.sourceUrl)
        if (!detection.isValid || !detection.isDirectMedia) return

        val restricted = DownloadPowerPolicy.shouldRestrictDownload(
            batterySaverEnabled = snapshot.batterySaverEnabled,
            powerStatus = snapshot.powerStatus,
            isHighPriority = item.isHighPriority
        )
        if (restricted) return

        val constraints = if (item.isHighPriority) {
            snapshot.highPriorityWorkConstraints
        } else {
            snapshot.workConstraints
        }
        val workId = scheduler.enqueue(item.id, constraints)
        dao.updateWorkRequestId(item.id, workId)
    }

    private fun applyPriorityUpdate(
        item: DownloadHistoryEntity,
        isHighPriority: Boolean,
        batterySaverEnabled: Boolean,
        powerStatus: BatteryPowerStatus
    ): DownloadHistoryEntity {
        val isQueuedOrRetrying = DownloadQueueOrdering.isQueueStatus(item.status)
        if (!isQueuedOrRetrying) {
            return item.copy(isHighPriority = isHighPriority)
        }

        val restricted = DownloadPowerPolicy.shouldRestrictDownload(
            batterySaverEnabled = batterySaverEnabled,
            powerStatus = powerStatus,
            isHighPriority = isHighPriority
        )
        val systemBatterySaverActive = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            batterySaverEnabled = batterySaverEnabled,
            powerStatus = powerStatus
        )

        return when {
            isHighPriority && systemBatterySaverActive -> item.copy(
                isHighPriority = true,
                status = HistoryAttemptStatus.RETRYING.name,
                noteEn = "High priority — bypassing Battery Saver constraints",
                noteId = "Prioritas tinggi — melewati batas Hemat Baterai"
            )
            isHighPriority -> item.copy(
                isHighPriority = true,
                noteEn = "Queued with high priority",
                noteId = "Diantrekan dengan prioritas tinggi"
            )
            restricted -> {
                scheduler.cancel(item.id)
                item.copy(
                    isHighPriority = false,
                    status = HistoryAttemptStatus.QUEUED.name,
                    workRequestId = null,
                    noteEn = "Paused by Battery Saver — waiting for charger or Battery Saver off",
                    noteId = "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
                )
            }
            else -> item.copy(
                isHighPriority = false,
                noteEn = "Queued for transfer (standard priority)",
                noteId = "Diantrekan untuk transfer (prioritas normal)"
            )
        }
    }

    private fun applyRetryUpdate(
        item: DownloadHistoryEntity,
        nowEpochMs: Long,
        batterySaverEnabled: Boolean,
        powerStatus: BatteryPowerStatus
    ): DownloadHistoryEntity {
        val isDirect = UrlDetector.inspect(item.sourceUrl).isDirectMedia
        if (!isDirect) {
            return item.copy(
                status = HistoryAttemptStatus.FAILED.name,
                attemptedAtEpochMs = nowEpochMs,
                noteEn = "Platform scraper pending Phase 4",
                noteId = "Ekstraktor platform menunggu Fase 4"
            )
        }

        val restricted = DownloadPowerPolicy.shouldRestrictDownload(
            batterySaverEnabled = batterySaverEnabled,
            powerStatus = powerStatus,
            isHighPriority = item.isHighPriority
        )
        val systemBatterySaverActive = DownloadPowerPolicy.shouldRestrictBackgroundDownloads(
            batterySaverEnabled = batterySaverEnabled,
            powerStatus = powerStatus
        )
        val wasCompleted = item.status == HistoryAttemptStatus.COMPLETED.name
        val partName = if (wasCompleted || item.partFileName.isNullOrBlank()) {
            DirectUrlMetadataParser.sanitizeUniquePartFileName(item.id, item.title)
        } else {
            item.partFileName
        }

        return when {
            restricted -> item.copy(
                status = HistoryAttemptStatus.QUEUED.name,
                attemptedAtEpochMs = nowEpochMs,
                partFileName = partName,
                bytesDownloaded = if (wasCompleted) 0L else item.bytesDownloaded,
                localUriString = if (wasCompleted) null else item.localUriString,
                noteEn = "Paused by Battery Saver — waiting for charger or Battery Saver off",
                noteId = "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
            )
            item.isHighPriority && systemBatterySaverActive -> item.copy(
                status = HistoryAttemptStatus.RETRYING.name,
                attemptedAtEpochMs = nowEpochMs,
                partFileName = partName,
                bytesDownloaded = if (wasCompleted) 0L else item.bytesDownloaded,
                localUriString = if (wasCompleted) null else item.localUriString,
                noteEn = "High priority — bypassing Battery Saver constraints",
                noteId = "Prioritas tinggi — melewati batas Hemat Baterai"
            )
            else -> item.copy(
                status = HistoryAttemptStatus.RETRYING.name,
                attemptedAtEpochMs = nowEpochMs,
                partFileName = partName,
                bytesDownloaded = if (wasCompleted) 0L else item.bytesDownloaded,
                localUriString = if (wasCompleted) null else item.localUriString,
                noteEn = if (item.supportsRange && item.bytesDownloaded > 0L && !wasCompleted) {
                    "Resuming from ${MediaFormatSupport.formatFileSize(item.bytesDownloaded)}..."
                } else {
                    "Queued for direct HTTP/HTTPS transfer..."
                },
                noteId = if (item.supportsRange && item.bytesDownloaded > 0L && !wasCompleted) {
                    "Melanjutkan dari ${MediaFormatSupport.formatFileSize(item.bytesDownloaded)}..."
                } else {
                    "Diantrekan untuk transfer HTTP/HTTPS langsung..."
                }
            )
        }
    }

    fun removeAttempt(id: String) {
        val existing = uiState.value.history.firstOrNull { it.id == id }
        viewModelScope.launch {
            scheduler.cancel(id)
            storagePublisher.deletePartFile(existing?.partFileName)
            dao.deleteById(id)
            selectedIdsFlow.value = selectedIdsFlow.value - id
            if (existing != null) {
                lastRemovedItemFlow.value = existing
            }
        }
    }

    fun undoRemove() {
        val removed = lastRemovedItemFlow.value ?: return
        viewModelScope.launch {
            dao.upsert(removed)
            lastRemovedItemFlow.value = null
        }
    }

    fun dismissUndo() {
        lastRemovedItemFlow.value = null
    }

    fun restoreSampleHistory() {
        viewModelScope.launch {
            dao.insertAllIgnore(CuyaxDatabase.seedAttempts())
        }
    }

    suspend fun buildExportJson(): Pair<String, Int> {
        val snapshot = dao.getAllSnapshot()
        return DownloadHistoryJsonCodec.exportToJson(snapshot) to snapshot.size
    }

    fun importHistoryJson(rawJson: String, language: AppLanguage) {
        val isId = language == AppLanguage.INDONESIAN
        val parsed = DownloadHistoryJsonCodec.parseFromJson(rawJson)
        parsed.onSuccess { imported ->
            viewModelScope.launch {
                dao.upsertAll(imported)
                historyFilterFlow.value = HistoryFilter.ALL
                searchQueryFlow.value = ""
                isSelectionModeFlow.value = false
                selectedIdsFlow.value = emptySet()
                lastRemovedItemFlow.value = null
                transferNoticeFlow.value = TransferNotice(
                    message = if (isId) {
                        "Berhasil mengimpor cadangan riwayat (${imported.size})"
                    } else {
                        "Imported history backup (${imported.size})"
                    },
                    isError = false
                )
            }
        }.onFailure { err ->
            val isEmptyError = err is NoSuchElementException
            transferNoticeFlow.value = TransferNotice(
                message = if (isId) {
                    if (isEmptyError) {
                        "Tidak ada catatan riwayat valid di dalam berkas JSON tersebut."
                    } else {
                        "Gagal membaca berkas JSON riwayat unduhan."
                    }
                } else {
                    if (isEmptyError) {
                        "No valid download history records were found in that JSON file."
                    } else {
                        "Could not parse JSON file. Select a valid CUYAX history backup."
                    }
                },
                isError = true
            )
        }
    }

    fun notifyExportSuccess(count: Int, language: AppLanguage) {
        val isId = language == AppLanguage.INDONESIAN
        transferNoticeFlow.value = TransferNotice(
            message = if (isId) {
                "Berhasil mengekspor cadangan riwayat JSON ($count)"
            } else {
                "Exported history backup JSON ($count)"
            },
            isError = false
        )
    }

    fun notifyTransferError(message: String) {
        transferNoticeFlow.value = TransferNotice(message = message, isError = true)
    }

    fun clearTransferNotice() {
        transferNoticeFlow.value = null
    }
}
