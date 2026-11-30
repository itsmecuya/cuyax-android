package com.cuyax.app.feature.downloads

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.database.CuyaxDatabase
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.DownloadHistoryJsonCodec
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.DownloadTab
import com.cuyax.app.core.model.HistoryFilter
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
    val filteredHistory: List<DownloadHistoryEntity> = emptyList(),
    val isSelectionMode: Boolean = false,
    val selectedIds: Set<String> = emptySet(),
    val transferNotice: TransferNotice? = null,
    val lastRemovedItem: DownloadHistoryEntity? = null
)

class DownloadsViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = (application as CuyaxApplication).database.downloadHistoryDao()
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
        Triple(tab, filter, Pair(query, history))
    }

    private val selectionStateFlow = combine(
        isSelectionModeFlow,
        selectedIdsFlow,
        transferNoticeFlow,
        lastRemovedItemFlow
    ) { isSelectionMode, selectedIds, transferNotice, lastRemovedItem ->
        listOf(isSelectionMode, selectedIds, transferNotice, lastRemovedItem)
    }

    @Suppress("UNCHECKED_CAST")
    val uiState: StateFlow<DownloadsUiState> = combine(
        queryStateFlow,
        selectionStateFlow
    ) { (tab, filter, queryAndHistory), auxiliary ->
        val isSelectionMode = auxiliary[0] as Boolean
        val selectedIds = auxiliary[1] as Set<String>
        val transferNotice = auxiliary[2] as TransferNotice?
        val lastRemovedItem = auxiliary[3] as DownloadHistoryEntity?
        val (query, history) = queryAndHistory
        val trimmedQuery = query.trim()
        val searched = if (trimmedQuery.isEmpty()) {
            history
        } else {
            history.filter { item ->
                item.title.contains(trimmedQuery, ignoreCase = true) ||
                    item.sourceUrl.contains(trimmedQuery, ignoreCase = true)
            }
        }
        val filtered = when (filter) {
            HistoryFilter.ALL -> searched
            HistoryFilter.COMPLETED -> searched.filter { it.status == HistoryAttemptStatus.COMPLETED.name }
            HistoryFilter.FAILED -> searched.filter { it.status == HistoryAttemptStatus.FAILED.name }
            HistoryFilter.IN_PROGRESS -> searched.filter {
                it.status == HistoryAttemptStatus.QUEUED.name ||
                    it.status == HistoryAttemptStatus.RETRYING.name ||
                    it.status == HistoryAttemptStatus.ACTIVE.name
            }
        }
        val validHistoryIds = history.map { it.id }.toSet()
        val activeSelectionMode = isSelectionMode && history.isNotEmpty()
        DownloadsUiState(
            selectedTab = tab,
            historyFilter = filter,
            searchQuery = query,
            history = history,
            filteredHistory = filtered,
            isSelectionMode = activeSelectionMode,
            selectedIds = if (activeSelectionMode) selectedIds.intersect(validHistoryIds) else emptySet(),
            transferNotice = transferNotice,
            lastRemovedItem = lastRemovedItem
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = DownloadsUiState()
    )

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

    fun exitSelectionMode() {
        isSelectionModeFlow.value = false
        selectedIdsFlow.value = emptySet()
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

    fun retrySelected() {
        val ids = uiState.value.selectedIds.toList()
        if (ids.isEmpty()) return
        viewModelScope.launch {
            dao.updateAttemptStatusByIds(
                ids = ids,
                status = HistoryAttemptStatus.RETRYING.name,
                attemptedAtEpochMs = System.currentTimeMillis(),
                noteEn = "Retrying in queue (transfer execution starts in Phase 5)",
                noteId = "Mencoba ulang di antrean (transfer dimulai di Fase 5)"
            )
            selectedIdsFlow.value = emptySet()
            isSelectionModeFlow.value = false
        }
    }

    fun removeSelected() {
        val ids = uiState.value.selectedIds.toList()
        if (ids.isEmpty()) return
        viewModelScope.launch {
            dao.deleteByIds(ids)
            selectedIdsFlow.value = emptySet()
            isSelectionModeFlow.value = false
            lastRemovedItemFlow.value = null
        }
    }

    fun retryAttempt(id: String) {
        viewModelScope.launch {
            dao.updateAttemptStatus(
                id = id,
                status = HistoryAttemptStatus.RETRYING.name,
                attemptedAtEpochMs = System.currentTimeMillis(),
                noteEn = "Retrying in queue (transfer execution starts in Phase 5)",
                noteId = "Mencoba ulang di antrean (transfer dimulai di Fase 5)"
            )
        }
    }

    fun removeAttempt(id: String) {
        val existing = uiState.value.history.firstOrNull { it.id == id }
        viewModelScope.launch {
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
