package com.cuyax.app.feature.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ArrowDropDown
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cuyax.app.BuildConfig
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.FilenameTemplate
import com.cuyax.app.core.model.FilenameTokens
import com.cuyax.app.core.model.ThemeMode

@Composable
fun SettingsScreen(settingsViewModel: SettingsViewModel) {
    val state by settingsViewModel.uiState.collectAsState()
    val powerStatus by settingsViewModel.powerStatus.collectAsState()
    val isId = state.language == AppLanguage.INDONESIAN

    LaunchedEffect(Unit) {
        settingsViewModel.refreshPowerStatus()
    }

    var folderDropdownOpen by remember { mutableStateOf(false) }
    var templateDropdownOpen by remember { mutableStateOf(false) }
    var blueprintOpen by remember { mutableStateOf(false) }

    val previewFilename = remember(state.filenameTemplate) {
        FilenameTemplate.format(
            template = state.filenameTemplate,
            tokens = FilenameTokens(
                title = "Sample Media Clip",
                platform = "tiktok",
                quality = "1080p",
                id = "741290",
                date = "2026-11-30",
                ext = "mp4"
            )
        )
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = if (isId) "Pengaturan" else "Settings",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = if (isId) {
                        "Atur tampilan, bahasa, lokasi unduhan, dan privasi lokal-pertama."
                    } else {
                        "Customize appearance, language, download paths, and local-first privacy defaults."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Tampilan" else "Appearance") {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                ) {
                    ThemeMode.entries.forEach { mode ->
                        val label = when (mode) {
                            ThemeMode.SYSTEM -> if (isId) "Sistem" else "System"
                            ThemeMode.LIGHT -> if (isId) "Terang" else "Light"
                            ThemeMode.DARK -> if (isId) "Gelap" else "Dark"
                        }
                        FilterChip(
                            selected = state.themeMode == mode,
                            onClick = { settingsViewModel.setThemeMode(mode) },
                            label = { Text(label) },
                            modifier = Modifier.testTag("settings_theme_${mode.name.lowercase()}")
                        )
                    }
                }
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Bahasa" else "Language") {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.horizontalScroll(rememberScrollState())
                ) {
                    AppLanguage.entries.forEach { lang ->
                        FilterChip(
                            selected = state.language == lang,
                            onClick = { settingsViewModel.setLanguage(lang) },
                            label = { Text(lang.displayName) },
                            modifier = Modifier.testTag("settings_lang_${lang.code}")
                        )
                    }
                }
            }
        }

        item {
            SettingsSectionCard(
                title = if (isId) "Lokasi Unduhan & Penamaan" else "Download Location & Filenames"
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = if (isId) "Folder Target" else "Target Folder",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Box {
                            OutlinedButton(
                                onClick = { folderDropdownOpen = true },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("settings_folder_button")
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = state.downloadDirectory,
                                        style = MaterialTheme.typography.bodyMedium
                                    )
                                    Icon(Icons.Outlined.ArrowDropDown, contentDescription = null)
                                }
                            }
                            DropdownMenu(
                                expanded = folderDropdownOpen,
                                onDismissRequest = { folderDropdownOpen = false }
                            ) {
                                FilenameTemplate.folderOptions.forEach { folder ->
                                    DropdownMenuItem(
                                        text = { Text(folder) },
                                        onClick = {
                                            settingsViewModel.setDownloadDirectory(folder)
                                            folderDropdownOpen = false
                                        }
                                    )
                                }
                            }
                        }
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = if (isId) "Templat Nama Berkas" else "Filename Template",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Box {
                            OutlinedButton(
                                onClick = { templateDropdownOpen = true },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("settings_template_button")
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = state.filenameTemplate,
                                        fontFamily = JetBrainsMonoFontFamily,
                                        style = MaterialTheme.typography.labelSmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Icon(Icons.Outlined.ArrowDropDown, contentDescription = null)
                                }
                            }
                            DropdownMenu(
                                expanded = templateDropdownOpen,
                                onDismissRequest = { templateDropdownOpen = false }
                            ) {
                                FilenameTemplate.templates.forEach { template ->
                                    DropdownMenuItem(
                                        text = {
                                            Text(
                                                text = template,
                                                fontFamily = JetBrainsMonoFontFamily,
                                                style = MaterialTheme.typography.labelSmall
                                            )
                                        },
                                        onClick = {
                                            settingsViewModel.setFilenameTemplate(template)
                                            templateDropdownOpen = false
                                        }
                                    )
                                }
                            }
                        }
                    }

                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = if (isId) "Contoh Output" else "Example Output",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = "${state.downloadDirectory}/$previewFilename",
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.testTag("settings_filename_preview")
                        )
                    }
                }
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Preferensi Unduhan" else "Download Preferences") {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                            Text(
                                text = if (isId) "Unduh hanya via Wi-Fi" else "Wi-Fi only downloads",
                                style = MaterialTheme.typography.bodyLarge
                            )
                            Text(
                                text = if (isId) {
                                    "Jeda antrean otomatis saat menggunakan jaringan seluler berkuota."
                                } else {
                                    "Pause queued transfers automatically on metered cellular networks."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(
                            checked = state.wifiOnly,
                            onCheckedChange = settingsViewModel::setWifiOnly,
                            modifier = Modifier.testTag("settings_wifi_only_switch")
                        )
                    }

                    BatterySaverPreferenceRow(
                        enabled = state.batterySaverEnabled,
                        powerStatus = powerStatus,
                        isIndonesian = isId,
                        onToggle = settingsViewModel::setBatterySaverEnabled
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                            Text(
                                text = if (isId) "Deteksi tautan papan klip" else "Clipboard link detection",
                                style = MaterialTheme.typography.bodyLarge
                            )
                            Text(
                                text = if (isId) {
                                    "Tawarkan inspeksi URL yang disalin saat kembali ke CUYAX."
                                } else {
                                    "Prompt to inspect copied URLs when returning to CUYAX."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Switch(
                            checked = state.clipboardDetection,
                            onCheckedChange = settingsViewModel::setClipboardDetection,
                            modifier = Modifier.testTag("settings_clipboard_switch")
                        )
                    }

                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = if (isId) "Unduhan bersamaan" else "Concurrent downloads",
                            style = MaterialTheme.typography.bodyLarge
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf(1, 2, 3).forEach { limit ->
                                FilterChip(
                                    selected = state.maxConcurrentDownloads == limit,
                                    onClick = { settingsViewModel.setMaxConcurrentDownloads(limit) },
                                    label = {
                                        Text(
                                            text = limit.toString(),
                                            fontFamily = JetBrainsMonoFontFamily
                                        )
                                    },
                                    modifier = Modifier.testTag("settings_concurrent_$limit")
                                )
                            }
                        }
                    }
                }
            }
        }

        item {
            SettingsSectionCard(
                title = if (isId) "Privasi & Kebijakan Nol-Biaya" else "Privacy & Zero-Cost Policy"
            ) {
                Text(
                    text = if (isId) {
                        "CUYAX menyimpan preferensi secara lokal tanpa telemetri, tanpa iklan, dan tanpa API berbayar."
                    } else {
                        "CUYAX stores preferences locally with zero telemetry, zero ads, and zero paid APIs or cloud servers."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(12.dp))
                OutlinedButton(
                    onClick = settingsViewModel::resetPreferences,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.testTag("settings_reset_button")
                ) {
                    Text(if (isId) "Atur Ulang Preferensi" else "Reset Preferences")
                }
            }
        }

        item {
            SettingsSectionCard(title = if (isId) "Tentang CUYAX" else "About CUYAX") {
                Text(
                    text = "CUYAX (${BuildConfig.APPLICATION_ID}) · v${BuildConfig.VERSION_NAME}",
                    fontFamily = JetBrainsMonoFontFamily,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = if (isId) {
                        "Arsitektur Kotlin & Jetpack Compose yang dikembangkan secara independen."
                    } else {
                        "Independently written Kotlin & Jetpack Compose architecture."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(12.dp))
                Button(
                    onClick = { blueprintOpen = true },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.testTag("settings_inspect_project_button")
                ) {
                    Text(
                        if (isId) {
                            "Periksa Proyek Android & Tata Kelola"
                        } else {
                            "Inspect Android Project & Governance"
                        }
                    )
                }
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }

    if (blueprintOpen) {
        ProjectBlueprintDialog(
            language = state.language,
            onDismiss = { blueprintOpen = false }
        )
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
