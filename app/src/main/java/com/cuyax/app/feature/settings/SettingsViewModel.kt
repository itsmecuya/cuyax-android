package com.cuyax.app.feature.settings

import androidx.lifecycle.ViewModel
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.ThemeMode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class SettingsUiState(
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val language: AppLanguage = AppLanguage.ENGLISH,
    val downloadDirectory: String = "Download/CUYAX",
    val filenameTemplate: String = "{title}_{quality}.{ext}",
    val wifiOnly: Boolean = false,
    val clipboardDetection: Boolean = true
)

class SettingsViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(SettingsUiState())
    val uiState: StateFlow<SettingsUiState> = _uiState.asStateFlow()

    fun setThemeMode(mode: ThemeMode) {
        _uiState.update { it.copy(themeMode = mode) }
    }

    fun setLanguage(language: AppLanguage) {
        _uiState.update { it.copy(language = language) }
    }

    fun setWifiOnly(enabled: Boolean) {
        _uiState.update { it.copy(wifiOnly = enabled) }
    }

    fun setClipboardDetection(enabled: Boolean) {
        _uiState.update { it.copy(clipboardDetection = enabled) }
    }
}
