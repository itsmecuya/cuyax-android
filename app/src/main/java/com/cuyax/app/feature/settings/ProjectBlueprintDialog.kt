package com.cuyax.app.feature.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.model.AppLanguage

private data class ArchitectureModuleEntry(
    val path: String,
    val category: String,
    val summaryEn: String,
    val summaryId: String
)

private val ARCHITECTURE_MODULES = listOf(
    ArchitectureModuleEntry(
        "app/build.gradle.kts",
        "Gradle",
        "Kotlin + Jetpack Compose + Room + DataStore + OkHttp + Jsoup configuration",
        "Konfigurasi Kotlin + Jetpack Compose + Room + DataStore + OkHttp + Jsoup"
    ),
    ArchitectureModuleEntry(
        "core/designsystem/Theme.kt",
        "Kotlin Core",
        "Light (white + pink) and Dark (near-black + pink) Material 3 schemes with Plus Jakarta Sans, DM Sans, and JetBrains Mono",
        "Skema Material 3 Terang & Gelap dengan tipografi Plus Jakarta Sans, DM Sans, dan JetBrains Mono"
    ),
    ArchitectureModuleEntry(
        "core/database/CuyaxDatabase.kt",
        "Kotlin Core",
        "Room @Database + DAO for persistent download attempt history and JSON export/import",
        "Room @Database + DAO untuk riwayat percobaan unduhan persisten dan ekspor/impor JSON"
    ),
    ArchitectureModuleEntry(
        "core/preferences/CuyaxPreferencesRepository.kt",
        "Kotlin Core",
        "Jetpack DataStore preferences for theme, EN/ID language, folder, template, and network rules",
        "Preferensi Jetpack DataStore untuk tema, bahasa EN/ID, folder, templat, dan aturan jaringan"
    ),
    ArchitectureModuleEntry(
        "scraper/contract/PlatformScraper.kt",
        "Scraper Contract",
        "PlatformScraper interface, ExtractionResult, ScraperRegistry, and UrlDetector",
        "Antarmuka PlatformScraper, ExtractionResult, ScraperRegistry, dan UrlDetector"
    ),
    ArchitectureModuleEntry(
        "feature/*",
        "Compose Screens",
        "Home, Downloads, Tools, Gallery (with native MediaPlayer), and Settings screens",
        "Layar Beranda, Unduhan, Alat, Galeri (dengan MediaPlayer native), dan Pengaturan"
    )
)

private const val KOTLIN_CONTRACT_SNIPPET = """interface PlatformScraper {
    val platformId: String
    val displayName: String
    val isImplemented: Boolean
    fun canHandle(url: String): Boolean
    suspend fun extract(url: String): ExtractionResult
    fun health(): ScraperHealth
}"""

@Composable
fun ProjectBlueprintDialog(
    language: AppLanguage,
    onDismiss: () -> Unit
) {
    val isId = language == AppLanguage.INDONESIAN

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 560.dp)
                .testTag("project_blueprint_dialog")
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "com.cuyax.app · Phase 0 / TASK-001",
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = if (isId) {
                                "Arsitektur Proyek Android & Scraper"
                            } else {
                                "Android Project & Scraper Architecture"
                            },
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(
                            imageVector = Icons.Outlined.Close,
                            contentDescription = if (isId) "Tutup" else "Close"
                        )
                    }
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                Column(
                    modifier = Modifier
                        .verticalScroll(rememberScrollState())
                        .padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = if (isId) "Kontrak Scraper Kotlin Modular" else "Modular Kotlin Scraper Contract",
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = Color(0xFF09090B),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = KOTLIN_CONTRACT_SNIPPET,
                                fontFamily = JetBrainsMonoFontFamily,
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFFAFAFA),
                                modifier = Modifier
                                    .horizontalScroll(rememberScrollState())
                                    .padding(14.dp)
                            )
                        }
                    }

                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = if (isId) {
                                "Modul Inti Aplikasi (${ARCHITECTURE_MODULES.size})"
                            } else {
                                "Core Application Modules (${ARCHITECTURE_MODULES.size})"
                            },
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface
                        )

                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = MaterialTheme.colorScheme.surface,
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column {
                                ARCHITECTURE_MODULES.forEachIndexed { idx, entry ->
                                    if (idx > 0) {
                                        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                                    }
                                    Column(
                                        modifier = Modifier.padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Text(
                                                text = entry.path,
                                                fontFamily = JetBrainsMonoFontFamily,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.onSurface,
                                                modifier = Modifier.weight(1f)
                                            )
                                            Text(
                                                text = entry.category,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                        }
                                        Text(
                                            text = if (isId) entry.summaryId else entry.summaryEn,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
