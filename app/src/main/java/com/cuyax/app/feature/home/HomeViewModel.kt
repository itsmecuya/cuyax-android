package com.cuyax.app.feature.home

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.model.CuyaxCatalog
import com.cuyax.app.core.model.PlatformRoadmapItem
import com.cuyax.app.scraper.contract.UrlDetectionOutcome
import com.cuyax.app.scraper.contract.UrlDetector
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.net.URI
import java.util.UUID

data class HomeUiState(
    val urlInput: String = "",
    val detectionOutcome: UrlDetectionOutcome? = null,
    val attemptLogged: Boolean = false,
    val clipboardNotice: String? = null,
    val recentCompleted: List<DownloadHistoryEntity> = emptyList(),
    val platforms: List<PlatformRoadmapItem> = CuyaxCatalog.targetPlatforms
)

class HomeViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = (application as CuyaxApplication).database.downloadHistoryDao()
    private val localState = MutableStateFlow(HomeUiState())

    val uiState: StateFlow<HomeUiState> = combine(
        localState,
        dao.observeAll()
    ) { state, history ->
        state.copy(
            recentCompleted = history.filter { it.status == HistoryAttemptStatus.COMPLETED.name }.take(5)
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState()
    )

    fun onUrlChanged(value: String) {
        localState.update {
            it.copy(urlInput = value, clipboardNotice = null, attemptLogged = false)
        }
    }

    fun analyzeUrl() {
        val current = localState.value.urlInput
        val outcome = UrlDetector.inspect(current)
        localState.update {
            it.copy(detectionOutcome = outcome, attemptLogged = false, clipboardNotice = null)
        }
    }

    fun applyClipboardText(text: String?, unavailableMessage: String) {
        val trimmed = text?.trim().orEmpty()
        if (trimmed.isEmpty()) {
            localState.update { it.copy(clipboardNotice = unavailableMessage) }
            return
        }
        val outcome = UrlDetector.inspect(trimmed)
        localState.update {
            it.copy(
                urlInput = trimmed,
                detectionOutcome = outcome,
                attemptLogged = false,
                clipboardNotice = null
            )
        }
    }

    fun clearInput() {
        localState.update {
            it.copy(
                urlInput = "",
                detectionOutcome = null,
                attemptLogged = false,
                clipboardNotice = null
            )
        }
    }

    fun logInspectionAttempt() {
        val outcome = localState.value.detectionOutcome ?: return
        val normalizedUrl = outcome.normalizedUrl ?: return
        if (!outcome.isValid) return

        val pathLeaf = runCatching {
            URI(normalizedUrl).path
                ?.split('/')
                ?.lastOrNull { it.isNotBlank() }
        }.getOrNull()

        val platformLabel = outcome.detectedPlatformName ?: "Direct HTTP/HTTPS URL"
        val title = when {
            !pathLeaf.isNullOrBlank() -> "$platformLabel · $pathLeaf"
            !outcome.host.isNullOrBlank() -> outcome.host
            else -> normalizedUrl
        }

        val entry = DownloadHistoryEntity(
            id = "attempt-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(5)}",
            title = title,
            sourceUrl = normalizedUrl,
            platformName = platformLabel,
            status = HistoryAttemptStatus.FAILED.name,
            attemptedAtEpochMs = System.currentTimeMillis(),
            sizeLabel = "—",
            noteEn = if (outcome.isDirectMedia) {
                "Direct downloader pending Phase 2"
            } else {
                "Extractor pending ${outcome.plannedPhase ?: "Phase 4"}"
            },
            noteId = if (outcome.isDirectMedia) {
                "Pengunduh langsung menunggu Fase 2"
            } else {
                "Ekstraktor menunggu ${outcome.plannedPhase ?: "Fase 4"}"
            }
        )

        viewModelScope.launch {
            dao.upsert(entry)
            localState.update { it.copy(attemptLogged = true) }
        }
    }
}
