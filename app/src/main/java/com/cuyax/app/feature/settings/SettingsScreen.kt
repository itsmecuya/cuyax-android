package com.cuyax.app.feature.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.cuyax.app.BuildConfig
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.ThemeMode

@Composable
fun SettingsScreen(settingsViewModel: SettingsViewModel) {
    val state by settingsViewModel.uiState.collectAsState()
    val isId = state.language == AppLanguage.INDONESIAN

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = if (isId) "Pengaturan" else "Settings",
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground
            )
        }

        item {
            SettingsSectionCard(title = if (isId) "Tampilan" else "Appearance") {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    ThemeMode.entries.forEach { mode ->
                        val label = when (mode) {
                            ThemeMode.SYSTEM -> if (isId) "Sistem" else "System"
                            ThemeMode.LIGHT -> if (isId) "Terang" else "Light"
                            ThemeMode.DARK -> if (isId) "Gelap" else "Dark"
                        }
                        FilterChip(
                            selected = state.themeMode == mode,
                            onClick = { settingsViewModel.setThemeMode(mode) },
                            label = { Text(label) }
                        )
                    }
                }
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Bahasa" else "Language") {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    AppLanguage.entries.forEach { lang ->
                        FilterChip(
                            selected = state.language == lang,
                            onClick = { settingsViewModel.setLanguage(lang) },
                            label = { Text(lang.displayName) }
                        )
                    }
                }
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Penyimpanan & Penamaan" else "Storage & Filenames") {
                Text(
                    text = "${if (isId) "Folder" else "Folder"}: ${state.downloadDirectory}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "${if (isId) "Templat" else "Template"}: ${state.filenameTemplate}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Preferensi Unduhan" else "Download Preferences") {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (isId) "Unduh hanya via Wi-Fi" else "Wi-Fi only downloads",
                        style = MaterialTheme.typography.bodyLarge
                    )
                    Switch(
                        checked = state.wifiOnly,
                        onCheckedChange = settingsViewModel::setWifiOnly
                    )
                }
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = if (isId) "Deteksi papan klip" else "Clipboard URL detection",
                        style = MaterialTheme.typography.bodyLarge
                    )
                    Switch(
                        checked = state.clipboardDetection,
                        onCheckedChange = settingsViewModel::setClipboardDetection
                    )
                }
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Privasi & Tentang CUYAX" else "Privacy & About CUYAX") {
                Text(
                    text = "CUYAX (${BuildConfig.APPLICATION_ID}) · v${BuildConfig.VERSION_NAME}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = if (isId) {
                        "Dibangun secara independen, lokal-pertama, tanpa telemetri, dan kebijakan nol-biaya."
                    } else {
                        "Independently built, local-first, zero-telemetry, and strict zero-cost architecture."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        item { Spacer(modifier = Modifier.height(24.dp)) }
    }
}

@Composable
private fun SettingsSectionCard(
    title: String,
    content: @Composable () -> Unit
) {
    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.primary
            )
            Spacer(modifier = Modifier.height(10.dp))
            content()
        }
    }
}
