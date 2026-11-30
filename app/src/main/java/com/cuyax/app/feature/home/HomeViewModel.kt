package com.cuyax.app.feature.home

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.download.DirectDownloadScheduler
import com.cuyax.app.core.download.DirectUrlMetadataParser
import com.cuyax.app.core.download.DirectUrlProbeResult
import com.cuyax.app.core.download.ProbeOutcome
import com.cuyax.app.core.model.CuyaxCatalog
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.PlatformRoadmapItem
import com.cuyax.app.core.power.DownloadPowerPolicy
import com.cuyax.app.scraper.contract.UrlDetectionOutcome
import com.cuyax.app.scraper.contract.UrlDetector
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.net.URI
import java.util.UUID

sealed interface DirectProbeUiState {
    data object Idle : DirectProbeUiState
    data object Probing : DirectProbeUiState
    data class Ready(val metadata: DirectUrlProbeResult) : DirectProbeUiState
    data class Failed(val message: String, val statusCode: Int? = null) : DirectProbeUiState
}

sealed interface DirectDownloadLaunchState {
    data object None : DirectDownloadLaunchState
    data class Queued(
        val downloadId: String,
        val fileName: String,
        val pausedByBatterySaver: Boolean
    ) : DirectDownloadLaunchState

    data class DuplicateActive(val existing: DownloadHistoryEntity) : DirectDownloadLaunchState
    data class ConfirmRedownload(val existing: DownloadHistoryEntity) : DirectDownloadLaunchState
}

data class HomeUiState(
    val urlInput: String = "",
    val detectionOutcome: UrlDetectionOutcome? = null,
    val probeState: DirectProbeUiState = DirectProbeUiState.Idle,
    val highPriorityForNewDownload: Boolean = false,
    val launchState: DirectDownloadLaunchState = DirectDownloadLaunchState.None,
    val attemptLogged: Boolean = false,
    val clipboardNotice: String? = null,
    val recentCompleted: List<DownloadHistoryEntity> = emptyList(),
    val platforms: List<PlatformRoadmapItem> = CuyaxCatalog.targetPlatforms
)

class HomeViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as CuyaxApplication
    private val dao = app.database.downloadHistoryDao()
    private val client = app.directDownloadClient
    private val scheduler = app.downloadScheduler
    private val storagePublisher = app.storagePublisher
    private val preferencesRepository = app.preferencesRepository
    private val batteryPowerMonitor = app.batteryPowerMonitor

    private val localState = MutableStateFlow(HomeUiState())
    private var probeJob: Job? = null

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
        probeJob?.cancel()
        localState.update {
            it.copy(
                urlInput = value,
                clipboardNotice = null,
                attemptLogged = false,
                probeState = DirectProbeUiState.Idle,
                launchState = DirectDownloadLaunchState.None
            )
        }
    }

    fun analyzeUrl() {
        val current = localState.value.urlInput
        val outcome = UrlDetector.inspect(current)
        probeJob?.cancel()
        localState.update {
            it.copy(
                detectionOutcome = outcome,
                attemptLogged = false,
                clipboardNotice = null,
                launchState = DirectDownloadLaunchState.None,
                probeState = if (outcome.isValid && outcome.isDirectMedia) {
                    DirectProbeUiState.Probing
                } else {
                    DirectProbeUiState.Idle
                }
            )
        }

        val normalizedUrl = outcome.normalizedUrl
        if (outcome.isValid && outcome.isDirectMedia && normalizedUrl != null) {
            launchProbe(normalizedUrl)
        }
    }

    fun retryProbe() {
        val outcome = localState.value.detectionOutcome ?: return
        val normalizedUrl = outcome.normalizedUrl ?: return
        if (!outcome.isValid || !outcome.isDirectMedia) return
        localState.update { it.copy(probeState = DirectProbeUiState.Probing) }
        launchProbe(normalizedUrl)
    }

    private fun launchProbe(normalizedUrl: String) {
        probeJob?.cancel()
        probeJob = viewModelScope.launch {
            when (val result = client.probe(normalizedUrl)) {
                is ProbeOutcome.Success -> {
                    localState.update {
                        it.copy(probeState = DirectProbeUiState.Ready(result.metadata))
                    }
                }
                is ProbeOutcome.Failure -> {
                    localState.update {
                        it.copy(
                            probeState = DirectProbeUiState.Failed(
                                message = result.errorMessage,
                                statusCode = result.statusCode
                            )
                        )
                    }
                }
            }
        }
    }

    fun toggleNewDownloadHighPriority() {
        localState.update {
            it.copy(highPriorityForNewDownload = !it.highPriorityForNewDownload)
        }
    }

    fun applyClipboardText(text: String?, unavailableMessage: String) {
        val trimmed = text?.trim().orEmpty()
        if (trimmed.isEmpty()) {
            localState.update { it.copy(clipboardNotice = unavailableMessage) }
            return
        }
        onUrlChanged(trimmed)
        analyzeUrl()
    }

    fun clearInput() {
        probeJob?.cancel()
        localState.update {
            it.copy(
                urlInput = "",
                detectionOutcome = null,
                probeState = DirectProbeUiState.Idle,
                launchState = DirectDownloadLaunchState.None,
                attemptLogged = false,
                clipboardNotice = null
            )
        }
    }

    fun startDirectDownload(forceRedownload: Boolean = false) {
        val snapshot = localState.value
        val outcome = snapshot.detectionOutcome ?: return
        val normalizedUrl = outcome.normalizedUrl ?: return
        if (!outcome.isValid || !outcome.isDirectMedia) return

        viewModelScope.launch {
            val existingByUrl = dao.getBySourceUrl(normalizedUrl)
            val activeDuplicate = DirectDownloadScheduler.findActiveDuplicate(existingByUrl, normalizedUrl)
            if (activeDuplicate != null) {
                localState.update {
                    it.copy(launchState = DirectDownloadLaunchState.DuplicateActive(activeDuplicate))
                }
                return@launch
            }

            if (!forceRedownload) {
                val completedDuplicate = DirectDownloadScheduler.findCompletedDuplicate(existingByUrl, normalizedUrl)
                if (completedDuplicate != null) {
                    localState.update {
                        it.copy(launchState = DirectDownloadLaunchState.ConfirmRedownload(completedDuplicate))
                    }
                    return@launch
                }
            }

            val probed = (snapshot.probeState as? DirectProbeUiState.Ready)?.metadata
            val fileName = probed?.suggestedFileName
                ?: DirectUrlMetadataParser.resolveFilename(normalizedUrl, null, null)
            val downloadId = "dl-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(5)}"
            val partFileName = DirectUrlMetadataParser.sanitizeUniquePartFileName(downloadId, fileName)

            val prefs = preferencesRepository.preferencesFlow.first()
            batteryPowerMonitor.refresh()
            val powerStatus = batteryPowerMonitor.statusFlow.value
            val highPriority = snapshot.highPriorityForNewDownload
            val restricted = DownloadPowerPolicy.shouldRestrictDownload(
                batterySaverEnabled = prefs.batterySaverEnabled,
                powerStatus = powerStatus,
                isHighPriority = highPriority
            )

            val totalBytes = probed?.contentLengthBytes ?: -1L
            val sizeLabel = if (totalBytes > 0L) {
                MediaFormatSupport.formatFileSize(totalBytes)
            } else {
                "—"
            }

            val entry = DownloadHistoryEntity(
                id = downloadId,
                title = fileName,
                sourceUrl = normalizedUrl,
                platformName = outcome.detectedPlatformName ?: "Direct HTTP/HTTPS URL",
                status = HistoryAttemptStatus.QUEUED.name,
                attemptedAtEpochMs = System.currentTimeMillis(),
                sizeLabel = sizeLabel,
                noteEn = when {
                    restricted -> "Paused by Battery Saver — waiting for charger or Battery Saver off"
                    highPriority -> "Queued with high priority"
                    else -> "Queued for direct HTTP/HTTPS transfer"
                },
                noteId = when {
                    restricted -> "Dijeda oleh Hemat Baterai — menunggu pengisi daya atau Hemat Baterai mati"
                    highPriority -> "Diantrekan dengan prioritas tinggi"
                    else -> "Diantrekan untuk transfer HTTP/HTTPS langsung"
                },
                isHighPriority = highPriority,
                queueOrder = System.currentTimeMillis(),
                bytesDownloaded = 0L,
                totalBytes = totalBytes,
                supportsRange = probed?.supportsRange ?: false,
                eTag = probed?.eTag,
                mimeType = probed?.mimeType,
                partFileName = partFileName
            )

            dao.upsert(entry)

            if (!restricted) {
                val constraints = DownloadPowerPolicy.buildWorkConstraints(
                    wifiOnly = prefs.wifiOnly,
                    batterySaverEnabled = prefs.batterySaverEnabled,
                    powerStatus = powerStatus,
                    isHighPriority = highPriority
                )
                val workId = scheduler.enqueue(entry.id, constraints)
                dao.updateWorkRequestId(entry.id, workId)
            }

            localState.update {
                it.copy(
                    launchState = DirectDownloadLaunchState.Queued(
                        downloadId = entry.id,
                        fileName = entry.title,
                        pausedByBatterySaver = restricted
                    )
                )
            }
        }
    }

    fun openExistingFile(existing: DownloadHistoryEntity): Boolean {
        return storagePublisher.openDownloadedFile(existing.localUriString, existing.mimeType)
    }

    fun dismissLaunchState() {
        localState.update { it.copy(launchState = DirectDownloadLaunchState.None) }
    }

    fun logInspectionAttempt() {
        val outcome = localState.value.detectionOutcome ?: return
        val normalizedUrl = outcome.normalizedUrl ?: return
        if (!outcome.isValid || outcome.isDirectMedia) return

        val pathLeaf = runCatching {
            URI(normalizedUrl).path
                ?.split('/')
                ?.lastOrNull { it.isNotBlank() }
        }.getOrNull()

        val platformLabel = outcome.detectedPlatformName ?: "Platform URL"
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
            noteEn = "Extractor pending ${outcome.plannedPhase ?: "Phase 4"}",
            noteId = "Ekstraktor menunggu ${outcome.plannedPhase ?: "Fase 4"}"
        )

        viewModelScope.launch {
            dao.upsert(entry)
            localState.update { it.copy(attemptLogged = true) }
        }
    }
}
