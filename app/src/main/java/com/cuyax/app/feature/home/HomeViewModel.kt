package com.cuyax.app.feature.home

import androidx.lifecycle.ViewModel
import com.cuyax.app.core.model.CuyaxCatalog
import com.cuyax.app.core.model.PlatformRoadmapItem
import com.cuyax.app.scraper.contract.UrlDetectionOutcome
import com.cuyax.app.scraper.contract.UrlDetector
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class HomeUiState(
    val urlInput: String = "",
    val detectionOutcome: UrlDetectionOutcome? = null,
    val recentDownloadsEmpty: Boolean = true,
    val platforms: List<PlatformRoadmapItem> = CuyaxCatalog.targetPlatforms
)

class HomeViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(HomeUiState())
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    fun onUrlChanged(value: String) {
        _uiState.update { it.copy(urlInput = value) }
    }

    fun analyzeUrl() {
        val current = _uiState.value.urlInput
        val outcome = UrlDetector.inspect(current)
        _uiState.update { it.copy(detectionOutcome = outcome) }
    }

    fun clearInput() {
        _uiState.update { it.copy(urlInput = "", detectionOutcome = null) }
    }
}
