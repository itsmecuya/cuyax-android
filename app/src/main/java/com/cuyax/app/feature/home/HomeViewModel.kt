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
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.power.DownloadPowerPolicy
import com.cuyax.app.scraper.contract.ExtractionProcessStatus
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.contract.ScraperDescriptor
import com.cuyax.app.scraper.contract.UrlDetectionOutcome
import com.cuyax.app.scraper.contract.UrlDetector
import com.cuyax.app.scraper.engine.DirectDownloadQueueOutcome
import com.cuyax.app.scraper.engine.ExtractionEngineOutcome
import com.cuyax.app.scraper.platform.TargetPlatformCatalog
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
    val extractionProcessStatus: ExtractionProcessStatus = ExtractionProcessStatus.IDLE,
    val extractionOutcome: ExtractionEngineOutcome? = null,
    val probeState: DirectProbeUiState = DirectProbeUiState.Idle,
    val highPriorityForNewDownload: Boolean = false,
    val launchState: DirectDownloadLaunchState = DirectDownloadLaunchState.None,
    val pendingVariantRedownload: Pair<ExtractionResult.Success, MediaVariant>? = null,
    val variantQueueError: String? = null,
    val attemptLogged: Boolean = false,
    val clipboardNotice: String? = null,
    val recentCompleted: List<DownloadHistoryEntity> = emptyList(),
    val platformDescriptors: List<ScraperDescriptor> = TargetPlatformCatalog.descriptors
)

class HomeViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as CuyaxApplication
    private val dao = app.database.downloadHistoryDao()
    private val client = app.directDownloadClient
    private val scheduler = app.downloadScheduler
    private val storagePublisher = app.storagePublisher
    private val preferencesRepository = app.preferencesRepository
    private val batteryPowerMonitor = app.batteryPowerMonitor
    private val scraperRegistry = app.scraperRegistry
    private val extractionEngine = app.extractionEngine

    private val localState = MutableStateFlow(
        HomeUiState(platformDescriptors = scraperRegistry.descriptors())
    )
    private var probeJob: Job? = null
    private var extractJob: Job? = null

    val uiState: StateFlow<HomeUiState> = combine(
        localState,
        dao.observeAll()
    ) { state, history ->
        state.copy(
            recentCompleted = history.filter { it.status == HistoryAttemptStatus.COMPLETED.name }.take(5),
            platformDescriptors = scraperRegistry.descriptors()
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = HomeUiState(platformDescriptors = scraperRegistry.descriptors())
    )

    fun onUrlChanged(value: String) {
        probeJob?.cancel()
        extractJob?.cancel()
        localState.update {
            it.copy(
                urlInput = value,
                clipboardNotice = null,
                attemptLogged = false,
                extractionProcessStatus = ExtractionProcessStatus.IDLE,
                extractionOutcome = null,
                probeState = DirectProbeUiState.Idle,
                launchState = DirectDownloadLaunchState.None,
                pendingVariantRedownload = null,
                variantQueueError = null
            )
        }
    }

    fun analyzeUrl() {
        val current = localState.value.urlInput
        probeJob?.cancel()
        extractJob?.cancel()

        // Run synchronous URL detection immediately so UI validation & tests observe instant feedback.
        val quickDetection = scraperRegistry.inspectUrl(current)
        localState.update {
            it.copy(
                detectionOutcome = quickDetection,
                attemptLogged = false,
                clipboardNotice = null,
                launchState = DirectDownloadLaunchState.None,
                pendingVariantRedownload = null,
                variantQueueError = null,
                extractionOutcome = null,
                extractionProcessStatus = if (!quickDetection.isValid) {
                    ExtractionProcessStatus.FAILED
                } else {
                    ExtractionProcessStatus.SELECTING_SCRAPER
                },
                probeState = if (quickDetection.isValid && quickDetection.isDirectMedia) {
                    DirectProbeUiState.Probing
                } else {
                    DirectProbeUiState.Idle
                }
            )
        }

        extractJob = viewModelScope.launch {
            val outcome = extractionEngine.inspectAndExtract(current) { status ->
                localState.update { it.copy(extractionProcessStatus = status) }
            }
            when (outcome) {
                is ExtractionEngineOutcome.DirectUrlDetected -> {
                    localState.update {
                        it.copy(
                            detectionOutcome = outcome.detection,
                            extractionOutcome = outcome,
                            probeState = DirectProbeUiState.Probing
                        )
                    }
                    outcome.detection.normalizedUrl?.let { launchProbe(it) }
                }

                is ExtractionEngineOutcome.MediaExtracted -> {
                    localState.update {
                        it.copy(
                            detectionOutcome = outcome.detection,
                            extractionOutcome = outcome
                        )
                    }
                }

                is ExtractionEngineOutcome.PlatformNotImplemented -> {
                    localState.update {
                        it.copy(
                            detectionOutcome = outcome.detection,
                            extractionOutcome = outcome
                        )
                    }
                }

                is ExtractionEngineOutcome.Error -> {
                    localState.update {
                        it.copy(
                            detectionOutcome = outcome.detection ?: it.detectionOutcome,
                            extractionOutcome = outcome,
                            extractionProcessStatus = outcome.processStatus
                        )
                    }
                }
            }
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
        extractJob?.cancel()
        localState.update {
            it.copy(
                urlInput = "",
                detectionOutcome = null,
                extractionProcessStatus = ExtractionProcessStatus.IDLE,
                extractionOutcome = null,
                probeState = DirectProbeUiState.Idle,
                launchState = DirectDownloadLaunchState.None,
                pendingVariantRedownload = null,
                variantQueueError = null,
                attemptLogged = false,
                clipboardNotice = null
            )
        }
    }

    fun enqueueExtractedVariant(
        extraction: ExtractionResult.Success,
        variant: MediaVariant,
        forceRedownload: Boolean = false
    ) {
        val highPriority = localState.value.highPriorityForNewDownload
        viewModelScope.launch {
            val outcome = extractionEngine.enqueueExtractedVariant(
                extraction = extraction,
                variant = variant,
                isHighPriority = highPriority,
                forceRedownload = forceRedownload
            )
            when (outcome) {
                is DirectDownloadQueueOutcome.Queued -> {
                    localState.update {
                        it.copy(
                            pendingVariantRedownload = null,
                            variantQueueError = null,
                            launchState = DirectDownloadLaunchState.Queued(
                                downloadId = outcome.downloadId,
                                fileName = outcome.fileName,
                                pausedByBatterySaver = outcome.pausedByBatterySaver
                            )
                        )
                    }
                }
                is DirectDownloadQueueOutcome.DuplicateActive -> {
                    localState.update {
                        it.copy(
                            pendingVariantRedownload = null,
                            launchState = DirectDownloadLaunchState.DuplicateActive(outcome.existing)
                        )
                    }
                }
                is DirectDownloadQueueOutcome.ConfirmRedownload -> {
                    localState.update {
                        it.copy(
                            pendingVariantRedownload = extraction to variant,
                            launchState = DirectDownloadLaunchState.ConfirmRedownload(outcome.existing)
                        )
                    }
                }
                is DirectDownloadQueueOutcome.Rejected -> {
                    localState.update {
                        it.copy(variantQueueError = outcome.reason)
                    }
                }
            }
        }
    }

    fun confirmRedownloadAction() {
        val pendingVariant = localState.value.pendingVariantRedownload
        if (pendingVariant != null) {
            enqueueExtractedVariant(
                extraction = pendingVariant.first,
                variant = pendingVariant.second,
                forceRedownload = true
            )
        } else {
            startDirectDownload(forceRedownload = true)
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
                        it.copy(
                            pendingVariantRedownload = null,
                            launchState = DirectDownloadLaunchState.ConfirmRedownload(completedDuplicate)
                        )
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
                    pendingVariantRedownload = null,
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
        localState.update {
            it.copy(
                launchState = DirectDownloadLaunchState.None,
                pendingVariantRedownload = null
            )
        }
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
            noteEn = "Extractor status: ${outcome.platformStatus.name} (${outcome.plannedPhase ?: "Phase 4"})",
            noteId = "Status ekstraktor: ${outcome.platformStatus.name} (${outcome.plannedPhase ?: "Fase 4"})"
        )

        viewModelScope.launch {
            dao.upsert(entry)
            localState.update { it.copy(attemptLogged = true) }
        }
    }
}
