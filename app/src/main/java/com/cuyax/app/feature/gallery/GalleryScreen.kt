package com.cuyax.app.feature.gallery

import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AudioFile
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.VideoFile
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.GalleryCategory
import com.cuyax.app.core.model.GalleryMediaItem
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.PlayableMediaKind
import java.util.UUID

@Composable
fun GalleryScreen(language: AppLanguage) {
    val context = LocalContext.current
    var selectedCategory by remember { mutableStateOf(GalleryCategory.VIDEO) }
    var mediaItems by remember { mutableStateOf<List<GalleryMediaItem>>(emptyList()) }
    var activeItem by remember { mutableStateOf<GalleryMediaItem?>(null) }
    var unsupportedMessage by remember { mutableStateOf<String?>(null) }
    val categories = GalleryCategory.entries

    val openMediaLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult

        val mimeType = context.contentResolver.getType(uri).orEmpty()
        var displayName = uri.lastPathSegment ?: "media_file"
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (idx >= 0) {
                    displayName = cursor.getString(idx) ?: displayName
                }
            }
        }

        val kind = MediaFormatSupport.detectKind(displayName, mimeType)
        if (kind == PlayableMediaKind.UNSUPPORTED) {
            unsupportedMessage = if (language == AppLanguage.INDONESIAN) {
                "Format berkas tidak didukung untuk pemutaran native."
            } else {
                "Unsupported file format for native playback."
            }
            return@rememberLauncherForActivityResult
        }

        unsupportedMessage = null
        val category = if (kind == PlayableMediaKind.VIDEO) {
            GalleryCategory.VIDEO
        } else {
            GalleryCategory.AUDIO
        }

        val item = GalleryMediaItem(
            id = UUID.randomUUID().toString(),
            title = displayName,
            uriString = uri.toString(),
            mimeType = mimeType.ifBlank { if (kind == PlayableMediaKind.VIDEO) "video/mp4" else "audio/mpeg" },
            mediaKind = kind,
            category = category
        )
        mediaItems = listOf(item) + mediaItems
        selectedCategory = category
        activeItem = item
    }

    val visibleItems = remember(mediaItems, selectedCategory) {
        mediaItems.filter { it.category == selectedCategory }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 20.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(
                text = if (language == AppLanguage.INDONESIAN) "Galeri Media" else "Media Gallery",
                style = MaterialTheme.typography.headlineMedium,
                color = MaterialTheme.colorScheme.onBackground
            )

            Button(
                onClick = { openMediaLauncher.launch(arrayOf("video/*", "audio/*")) }
            ) {
                Icon(
                    imageVector = Icons.Default.FolderOpen,
                    contentDescription = null
                )
                Spacer(modifier = Modifier.padding(horizontal = 4.dp))
                Text(
                    text = if (language == AppLanguage.INDONESIAN) "Buka Media" else "Open Media"
                )
            }
        }

        if (unsupportedMessage != null) {
            Text(
                text = unsupportedMessage.orEmpty(),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error
            )
        }

        activeItem?.let { current ->
            MediaPreviewPlayer(
                item = current,
                language = language,
                onClose = { activeItem = null }
            )
        }

        ScrollableTabRow(
            selectedTabIndex = categories.indexOf(selectedCategory),
            edgePadding = 0.dp
        ) {
            categories.forEach { category ->
                val label = when (category) {
                    GalleryCategory.VIDEO -> "Video"
                    GalleryCategory.IMAGES -> if (language == AppLanguage.INDONESIAN) "Gambar" else "Images"
                    GalleryCategory.AUDIO -> "Audio"
                    GalleryCategory.DOCUMENTS -> if (language == AppLanguage.INDONESIAN) "Dokumen" else "Documents"
                }
                Tab(
                    selected = selectedCategory == category,
                    onClick = { selectedCategory = category },
                    text = { Text(label) }
                )
            }
        }

        if (visibleItems.isEmpty()) {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        text = if (language == AppLanguage.INDONESIAN) {
                            "Belum ada berkas media lokal."
                        } else {
                            "No local media files loaded yet."
                        },
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = if (language == AppLanguage.INDONESIAN) {
                            "Ketuk Buka Media untuk memutar video atau audio lokal langsung di dalam CUYAX. Pengindeksan MediaStore otomatis hadir di Fase 8."
                        } else {
                            "Tap Open Media to preview a local video or audio file directly inside CUYAX. Automatic MediaStore indexing arrives in Phase 8."
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                items(visibleItems, key = { it.id }) { item ->
                    Card(
                        shape = RoundedCornerShape(14.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 12.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                modifier = Modifier.weight(1f)
                            ) {
                                Icon(
                                    imageVector = if (item.mediaKind == PlayableMediaKind.VIDEO) {
                                        Icons.Default.VideoFile
                                    } else {
                                        Icons.Default.AudioFile
                                    },
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary
                                )
                                Column {
                                    Text(
                                        text = item.title,
                                        style = MaterialTheme.typography.titleSmall,
                                        color = MaterialTheme.colorScheme.onSurface,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        text = item.mimeType,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant
                                    )
                                }
                            }

                            IconButton(onClick = { activeItem = item }) {
                                Icon(
                                    imageVector = Icons.Default.PlayArrow,
                                    contentDescription = if (language == AppLanguage.INDONESIAN) "Putar" else "Play"
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
