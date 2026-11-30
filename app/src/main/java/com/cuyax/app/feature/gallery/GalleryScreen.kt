package com.cuyax.app.feature.gallery

import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AudioFile
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.VideoFile
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Sort
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.GalleryCategory
import com.cuyax.app.core.model.GalleryMediaItem
import com.cuyax.app.core.model.GallerySortOrder
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.PlayableMediaKind
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.util.UUID

@Composable
fun GalleryScreen(language: AppLanguage) {
    val context = LocalContext.current
    val isId = language == AppLanguage.INDONESIAN

    var selectedCategory by remember { mutableStateOf(GalleryCategory.VIDEO) }
    var searchQuery by remember { mutableStateOf("") }
    var sortOrder by remember { mutableStateOf(GallerySortOrder.NEWEST) }
    var sortMenuExpanded by remember { mutableStateOf(false) }
    var mediaItems by remember { mutableStateOf<List<GalleryMediaItem>>(emptyList()) }
    var activeItem by remember { mutableStateOf<GalleryMediaItem?>(null) }
    var unsupportedMessage by remember { mutableStateOf<String?>(null) }
    val categories = GalleryCategory.entries

    // Seed built-in offline WAV preview file on disk in app cache
    LaunchedEffect(Unit) {
        val sampleItem = withContext(Dispatchers.IO) {
            runCatching {
                val sampleFile = File(context.cacheDir, "cuyax_preview_tone.wav")
                if (!sampleFile.exists()) {
                    sampleFile.writeBytes(MediaFormatSupport.createOfflineWavBytes(2.0, 440.0))
                }
                val sizeBytes = sampleFile.length()
                GalleryMediaItem(
                    id = "cuyax-offline-wav-preview",
                    title = "cuyax_preview_tone.wav",
                    uriString = Uri.fromFile(sampleFile).toString(),
                    mimeType = "audio/wav",
                    mediaKind = PlayableMediaKind.AUDIO,
                    category = GalleryCategory.AUDIO,
                    sourceLabel = if (isId) "Pratinjau WAV offline bawaan" else "Built-in offline WAV preview",
                    sizeBytes = sizeBytes,
                    sizeLabel = MediaFormatSupport.formatFileSize(sizeBytes),
                    addedAtMs = 1700000000000L,
                    isSample = true
                )
            }.getOrNull()
        }
        if (sampleItem != null && mediaItems.none { it.id == sampleItem.id }) {
            mediaItems = mediaItems + sampleItem
        }
    }

    val openMediaLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult

        val mimeType = context.contentResolver.getType(uri).orEmpty()
        var displayName = uri.lastPathSegment ?: "media_file"
        var sizeBytes = 0L
        context.contentResolver.query(
            uri,
            arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
            null,
            null,
            null
        )?.use { cursor ->
            if (cursor.moveToFirst()) {
                val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (nameIdx >= 0) {
                    displayName = cursor.getString(nameIdx) ?: displayName
                }
                val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
                    sizeBytes = cursor.getLong(sizeIdx)
                }
            }
        }

        val kind = MediaFormatSupport.detectKind(displayName, mimeType)
        if (kind == PlayableMediaKind.UNSUPPORTED) {
            unsupportedMessage = if (isId) {
                "Format berkas tidak didukung. Pilih format video atau audio umum (MP4, WebM, MOV, MKV, MP3, M4A, WAV, OGG, FLAC)."
            } else {
                "Unsupported file type. Choose a common video or audio format (MP4, WebM, MOV, MKV, MP3, M4A, WAV, OGG, FLAC)."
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
            category = category,
            sourceLabel = if (isId) "Berkas perangkat lokal" else "Local device file",
            sizeBytes = sizeBytes,
            sizeLabel = MediaFormatSupport.formatFileSize(sizeBytes),
            addedAtMs = System.currentTimeMillis(),
            isSample = false
        )
        mediaItems = listOf(item) + mediaItems
        selectedCategory = category
        activeItem = item
    }

    val visibleItems = remember(mediaItems, selectedCategory, searchQuery, sortOrder) {
        MediaFormatSupport.filterAndSort(
            items = mediaItems,
            category = selectedCategory,
            searchQuery = searchQuery,
            sortOrder = sortOrder
        )
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (isId) "Galeri Media" else "Media Gallery",
                        style = MaterialTheme.typography.headlineMedium,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                    Text(
                        text = if (isId) {
                            "Jelajahi video, gambar, audio, dan dokumen lokal."
                        } else {
                            "Browse locally downloaded videos, images, audio, and documents."
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                Spacer(modifier = Modifier.width(8.dp))

                Button(
                    onClick = { openMediaLauncher.launch(arrayOf("video/*", "audio/*")) },
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.testTag("gallery_open_local_button")
                ) {
                    Icon(
                        imageVector = Icons.Default.FolderOpen,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = if (isId) "Buka Media" else "Open Media"
                    )
                }
            }
        }

        if (unsupportedMessage != null) {
            item {
                Card(
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = unsupportedMessage.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }
        }

        activeItem?.let { current ->
            item(key = "player_${current.id}") {
                MediaPreviewPlayer(
                    item = current,
                    language = language,
                    onClose = { activeItem = null }
                )
            }
        }

        item {
            ScrollableTabRow(
                selectedTabIndex = categories.indexOf(selectedCategory),
                edgePadding = 0.dp
            ) {
                categories.forEach { category ->
                    val label = when (category) {
                        GalleryCategory.VIDEO -> "Video"
                        GalleryCategory.IMAGES -> if (isId) "Gambar" else "Images"
                        GalleryCategory.AUDIO -> "Audio"
                        GalleryCategory.DOCUMENTS -> if (isId) "Dokumen" else "Documents"
                    }
                    Tab(
                        selected = selectedCategory == category,
                        onClick = { selectedCategory = category },
                        text = { Text(label) },
                        modifier = Modifier.testTag("gallery_tab_${category.name.lowercase()}")
                    )
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    modifier = Modifier
                        .weight(1f)
                        .testTag("gallery_search_input"),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Outlined.Search,
                            contentDescription = null
                        )
                    },
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = { searchQuery = "" }) {
                                Icon(
                                    imageVector = Icons.Outlined.Close,
                                    contentDescription = if (isId) "Hapus" else "Clear"
                                )
                            }
                        }
                    },
                    placeholder = {
                        Text(
                            text = if (isId) {
                                "Cari media lokal..."
                            } else {
                                "Search local media..."
                            },
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                )

                Box {
                    val sortLabel = when (sortOrder) {
                        GallerySortOrder.NEWEST -> if (isId) "Terbaru" else "Newest"
                        GallerySortOrder.NAME -> if (isId) "Nama" else "Name"
                        GallerySortOrder.SIZE -> if (isId) "Ukuran" else "Size"
                    }
                    OutlinedButton(
                        onClick = { sortMenuExpanded = true },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .height(54.dp)
                            .testTag("gallery_sort_button")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Sort,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(sortLabel)
                    }
                    DropdownMenu(
                        expanded = sortMenuExpanded,
                        onDismissRequest = { sortMenuExpanded = false }
                    ) {
                        GallerySortOrder.entries.forEach { order ->
                            val label = when (order) {
                                GallerySortOrder.NEWEST -> if (isId) "Terbaru" else "Newest"
                                GallerySortOrder.NAME -> if (isId) "Nama" else "Name"
                                GallerySortOrder.SIZE -> if (isId) "Ukuran" else "Size"
                            }
                            DropdownMenuItem(
                                text = { Text(label) },
                                onClick = {
                                    sortOrder = order
                                    sortMenuExpanded = false
                                }
                            )
                        }
                    }
                }
            }
        }

        if (visibleItems.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            text = if (isId) "Pustaka masih kosong" else "Library is empty",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = if (isId) {
                                "Buka berkas video atau audio lokal untuk memutar pratinjau native di dalam CUYAX (atau coba sampel WAV offline di tab Audio). Pengindeksan MediaStore otomatis hadir di Fase 8."
                            } else {
                                "Open a local video or audio file to preview native playback inside CUYAX (or try the offline WAV sample in the Audio tab). Automatic MediaStore indexing arrives in Phase 8."
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        } else {
            items(visibleItems, key = { it.id }) { item ->
                val isPlayingItem = activeItem?.id == item.id
                val sourceText = if (item.isSample) {
                    if (isId) "Pratinjau WAV offline bawaan" else "Built-in offline WAV preview"
                } else {
                    if (isId) "Berkas perangkat lokal" else "Local device file"
                }
                Card(
                    shape = RoundedCornerShape(14.dp),
                    colors = CardDefaults.cardColors(
                        containerColor = if (isPlayingItem) {
                            MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.25f)
                        } else {
                            MaterialTheme.colorScheme.surface
                        }
                    ),
                    border = BorderStroke(
                        1.dp,
                        if (isPlayingItem) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("gallery_item_${item.id}")
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 12.dp)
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
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(28.dp)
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
                                    text = "$sourceText · ${item.sizeLabel}",
                                    fontFamily = JetBrainsMonoFontFamily,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(
                                onClick = { activeItem = item },
                                modifier = Modifier.testTag("gallery_preview_${item.id}")
                            ) {
                                Icon(
                                    imageVector = Icons.Default.PlayArrow,
                                    contentDescription = if (isId) "Pratinjau ${item.title}" else "Preview ${item.title}"
                                )
                            }
                            IconButton(
                                onClick = {
                                    mediaItems = mediaItems.filterNot { it.id == item.id }
                                    if (activeItem?.id == item.id) {
                                        activeItem = null
                                    }
                                },
                                modifier = Modifier.testTag("gallery_remove_${item.id}")
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.DeleteOutline,
                                    contentDescription = if (isId) "Hapus ${item.title}" else "Remove ${item.title}"
                                )
                            }
                        }
                    }
                }
            }
        }

        item { Spacer(modifier = Modifier.height(16.dp)) }
    }
}
