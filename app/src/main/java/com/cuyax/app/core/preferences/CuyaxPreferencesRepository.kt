package com.cuyax.app.core.preferences

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.FilenameTemplate
import com.cuyax.app.core.model.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.cuyaxPrefsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "cuyax_preferences_v1"
)

data class CuyaxPreferencesState(
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val language: AppLanguage = AppLanguage.ENGLISH,
    val downloadDirectory: String = FilenameTemplate.folderOptions.first(),
    val filenameTemplate: String = FilenameTemplate.templates.first(),
    val wifiOnly: Boolean = false,
    val batterySaverEnabled: Boolean = true,
    val clipboardDetection: Boolean = true,
    val maxConcurrentDownloads: Int = 2
)

class CuyaxPreferencesRepository(private val context: Context) {
    private object Keys {
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val LANGUAGE = stringPreferencesKey("language")
        val DOWNLOAD_DIRECTORY = stringPreferencesKey("download_directory")
        val FILENAME_TEMPLATE = stringPreferencesKey("filename_template")
        val WIFI_ONLY = booleanPreferencesKey("wifi_only")
        val BATTERY_SAVER_ENABLED = booleanPreferencesKey("battery_saver_enabled")
        val CLIPBOARD_DETECTION = booleanPreferencesKey("clipboard_detection")
        val MAX_CONCURRENT_DOWNLOADS = intPreferencesKey("max_concurrent_downloads")
    }

    val preferencesFlow: Flow<CuyaxPreferencesState> = context.cuyaxPrefsDataStore.data.map { prefs ->
        val themeMode = runCatching {
            ThemeMode.valueOf(prefs[Keys.THEME_MODE] ?: ThemeMode.SYSTEM.name)
        }.getOrDefault(ThemeMode.SYSTEM)

        val languageCode = prefs[Keys.LANGUAGE] ?: AppLanguage.ENGLISH.code
        val language = AppLanguage.entries.firstOrNull { it.code == languageCode }
            ?: AppLanguage.ENGLISH

        val downloadDir = prefs[Keys.DOWNLOAD_DIRECTORY]
            ?.takeIf { it.isNotBlank() }
            ?: FilenameTemplate.folderOptions.first()

        val filenameTpl = prefs[Keys.FILENAME_TEMPLATE]
            ?.takeIf { it.isNotBlank() }
            ?: FilenameTemplate.templates.first()

        val maxConcurrent = (prefs[Keys.MAX_CONCURRENT_DOWNLOADS] ?: 2).coerceIn(1, 3)

        CuyaxPreferencesState(
            themeMode = themeMode,
            language = language,
            downloadDirectory = downloadDir,
            filenameTemplate = filenameTpl,
            wifiOnly = prefs[Keys.WIFI_ONLY] ?: false,
            batterySaverEnabled = prefs[Keys.BATTERY_SAVER_ENABLED] ?: true,
            clipboardDetection = prefs[Keys.CLIPBOARD_DETECTION] ?: true,
            maxConcurrentDownloads = maxConcurrent
        )
    }

    suspend fun setThemeMode(mode: ThemeMode) {
        context.cuyaxPrefsDataStore.edit { it[Keys.THEME_MODE] = mode.name }
    }

    suspend fun setLanguage(language: AppLanguage) {
        context.cuyaxPrefsDataStore.edit { it[Keys.LANGUAGE] = language.code }
    }

    suspend fun setDownloadDirectory(directory: String) {
        context.cuyaxPrefsDataStore.edit { it[Keys.DOWNLOAD_DIRECTORY] = directory }
    }

    suspend fun setFilenameTemplate(template: String) {
        context.cuyaxPrefsDataStore.edit { it[Keys.FILENAME_TEMPLATE] = template }
    }

    suspend fun setWifiOnly(enabled: Boolean) {
        context.cuyaxPrefsDataStore.edit { it[Keys.WIFI_ONLY] = enabled }
    }

    suspend fun setBatterySaverEnabled(enabled: Boolean) {
        context.cuyaxPrefsDataStore.edit { it[Keys.BATTERY_SAVER_ENABLED] = enabled }
    }

    suspend fun setClipboardDetection(enabled: Boolean) {
        context.cuyaxPrefsDataStore.edit { it[Keys.CLIPBOARD_DETECTION] = enabled }
    }

    suspend fun setMaxConcurrentDownloads(limit: Int) {
        context.cuyaxPrefsDataStore.edit {
            it[Keys.MAX_CONCURRENT_DOWNLOADS] = limit.coerceIn(1, 3)
        }
    }

    suspend fun resetPreferences() {
        context.cuyaxPrefsDataStore.edit { it.clear() }
    }
}
