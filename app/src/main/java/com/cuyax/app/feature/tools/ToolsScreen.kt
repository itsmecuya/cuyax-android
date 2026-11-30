package com.cuyax.app.feature.tools

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.CuyaxCatalog
import com.cuyax.app.core.model.MediaToolItem
import com.cuyax.app.core.model.ToolCategory

private enum class ToolFilter {
    ALL,
    VIDEO_AUDIO,
    IMAGE_DOCUMENT,
    DISCOVERY_LINKS
}

@Composable
fun ToolsScreen(language: AppLanguage) {
    val isId = language == AppLanguage.INDONESIAN
    var selectedFilter by remember { mutableStateOf(ToolFilter.ALL) }
    var selectedTool by remember { mutableStateOf<MediaToolItem?>(null) }

    val visibleTools = remember(selectedFilter) {
        when (selectedFilter) {
            ToolFilter.ALL -> CuyaxCatalog.builtInTools
            ToolFilter.VIDEO_AUDIO -> CuyaxCatalog.builtInTools.filter { it.category == ToolCategory.VIDEO_AUDIO }
            ToolFilter.IMAGE_DOCUMENT -> CuyaxCatalog.builtInTools.filter { it.category == ToolCategory.IMAGE_DOCUMENT }
            ToolFilter.DISCOVERY_LINKS -> CuyaxCatalog.builtInTools.filter { it.category == ToolCategory.DISCOVERY_LINKS }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = if (isId) "Alat Media" else "Media Tools",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = if (isId) {
                        "Utilitas lokal-pertama yang dirancang untuk pemrosesan di perangkat tanpa layanan berbayar."
                    } else {
                        "Local-first utilities designed for on-device processing with zero paid dependencies."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                ToolFilter.entries.forEach { filter ->
                    val label = when (filter) {
                        ToolFilter.ALL -> if (isId) "Semua Alat" else "All Tools"
                        ToolFilter.VIDEO_AUDIO -> "Video & Audio"
                        ToolFilter.IMAGE_DOCUMENT -> if (isId) "Gambar & Dokumen" else "Images & Docs"
                        ToolFilter.DISCOVERY_LINKS -> if (isId) "Pencarian & Tautan" else "Discovery & Links"
                    }
                    FilterChip(
                        selected = selectedFilter == filter,
                        onClick = { selectedFilter = filter },
                        label = { Text(label) },
                        modifier = Modifier.testTag("tools_filter_${filter.name.lowercase()}")
                    )
                }
            }
        }

        items(visibleTools, key = { it.id }) { tool ->
            val offlineLabel = if (tool.offlineCapable) {
                if (isId) "Offline di Perangkat" else "Offline On-Device"
            } else {
                if (isId) "Pemeriksaan Jaringan Publik" else "Public Network Check"
            }

            Card(
                onClick = { selectedTool = tool },
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("tool_card_${tool.id}")
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (isId) tool.titleId else tool.titleEn,
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = if (isId) tool.descriptionId else tool.descriptionEn,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Icon(
                            imageVector = Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Text(
                            text = tool.plannedPhase,
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "·",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = offlineLabel,
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }

    selectedTool?.let { tool ->
        Dialog(onDismissRequest = { selectedTool = null }) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("tool_detail_dialog")
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = tool.plannedPhase,
                                fontFamily = JetBrainsMonoFontFamily,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = if (isId) tool.titleId else tool.titleEn,
                                style = MaterialTheme.typography.titleLarge,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                        }
                        IconButton(onClick = { selectedTool = null }) {
                            Icon(
                                imageVector = Icons.Outlined.Close,
                                contentDescription = if (isId) "Tutup" else "Close"
                            )
                        }
                    }

                    Text(
                        text = if (isId) tool.descriptionId else tool.descriptionEn,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text(
                                text = if (isId) "Mesin Native Terencana" else "Planned Native Engine",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurface
                            )
                            Text(
                                text = if (isId) tool.enginePlanId else tool.enginePlanEn,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }

                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                    Text(
                        text = if (isId) {
                            "Hanya spesifikasi terencana — eksekusi belum diaktifkan pada Fase 0."
                        } else {
                            "Planned specification only — execution is not enabled in Phase 0."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        Button(
                            onClick = { selectedTool = null },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.testTag("tool_dialog_close_button")
                        ) {
                            Text(if (isId) "Tutup" else "Close")
                        }
                    }
                }
            }
        }
    }
}
