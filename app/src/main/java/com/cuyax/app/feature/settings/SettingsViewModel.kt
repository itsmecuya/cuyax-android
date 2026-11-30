package com.cuyax.app.feature.settings

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.cuyax.app.CuyaxApplication
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.ThemeMode
import com.cuyax.app.core.power.BatteryPowerStatus
import com.cuyax.app.core.preferences.CuyaxPreferencesState
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

typealias SettingsUiState = CuyaxPreferencesState

class SettingsViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as CuyaxApplication
    private val repository = app.preferencesRepository

    val uiState: StateFlow<SettingsUiState> = repository.preferencesFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = CuyaxPreferencesState()
    )

    val powerStatus: StateFlow<BatteryPowerStatus> = app.batteryPowerMonitor.statusFlow

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch { repository.setThemeMode(mode) }
    }

    fun cycleThemeMode() {
        val entries = ThemeMode.entries
        val next = entries[(entries.indexOf(uiState.value.themeMode) + 1) % entries.size]
        setThemeMode(next)
    }

    fun setLanguage(language: AppLanguage) {
        viewModelScope.launch { repository.setLanguage(language) }
    }

    fun setDownloadDirectory(directory: String) {
        viewModelScope.launch { repository.setDownloadDirectory(directory) }
    }

    fun setFilenameTemplate(template: String) {
        viewModelScope.launch { repository.setFilenameTemplate(template) }
    }

    fun setWifiOnly(enabled: Boolean) {
        viewModelScope.launch { repository.setWifiOnly(enabled) }
    }

    fun setBatterySaverEnabled(enabled: Boolean) {
        viewModelScope.launch { repository.setBatterySaverEnabled(enabled) }
    }

    fun setClipboardDetection(enabled: Boolean) {
        viewModelScope.launch { repository.setClipboardDetection(enabled) }
    }

    fun setMaxConcurrentDownloads(limit: Int) {
        viewModelScope.launch { repository.setMaxConcurrentDownloads(limit) }
    }

    fun refreshPowerStatus() {
        app.batteryPowerMonitor.refresh()
    }

    fun resetPreferences() {
        viewModelScope.launch { repository.resetPreferences() }
    }
}
