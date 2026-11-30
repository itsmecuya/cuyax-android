package com.cuyax.app.feature.gallery

import android.media.MediaPlayer
import android.net.Uri
import android.widget.VideoView
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MusicNote
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.GalleryMediaItem
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.PlayableMediaKind
import kotlinx.coroutines.delay

@Composable
fun MediaPreviewPlayer(
    item: GalleryMediaItem,
    language: AppLanguage,
    onClose: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val parsedUri = remember(item.uriString) { Uri.parse(item.uriString) }
    var isPlaying by remember(item.id) { mutableStateOf(false) }
    var isMuted by remember(item.id) { mutableStateOf(false) }
    var positionMs by remember(item.id) { mutableLongStateOf(0L) }
    var durationMs by remember(item.id) { mutableLongStateOf(0L) }
    var playbackError by remember(item.id) { mutableStateOf(false) }

    var videoViewRef by remember(item.id) { mutableStateOf<VideoView?>(null) }
    var videoPlayerRef by remember(item.id) { mutableStateOf<MediaPlayer?>(null) }
    var audioPlayerRef by remember(item.id) { mutableStateOf<MediaPlayer?>(null) }

    if (item.mediaKind == PlayableMediaKind.AUDIO) {
        DisposableEffect(item.id, parsedUri) {
            val player = MediaPlayer()
            audioPlayerRef = player
            try {
                player.setDataSource(context, parsedUri)
                player.setOnPreparedListener { prepared ->
                    durationMs = prepared.duration.toLong().coerceAtLeast(0L)
                    val vol = if (isMuted) 0f else 1f
                    prepared.setVolume(vol, vol)
                }
                player.setOnCompletionListener {
                    isPlaying = false
                    positionMs = 0L
                }
                player.setOnErrorListener { _, _, _ ->
                    playbackError = true
                    isPlaying = false
                    true
                }
                player.prepareAsync()
            } catch (_: Exception) {
                playbackError = true
            }

            onDispose {
                audioPlayerRef = null
                runCatching {
                    if (player.isPlaying) {
                        player.stop()
                    }
                    player.release()
                }
            }
        }
    } else {
        DisposableEffect(item.id) {
            onDispose {
                videoPlayerRef = null
                runCatching { videoViewRef?.stopPlayback() }
                videoViewRef = null
            }
        }
    }

    LaunchedEffect(item.id, isPlaying, videoViewRef, audioPlayerRef) {
        while (isPlaying) {
            val currentPos = when (item.mediaKind) {
                PlayableMediaKind.VIDEO -> videoViewRef?.currentPosition?.toLong() ?: positionMs
                PlayableMediaKind.AUDIO -> audioPlayerRef?.currentPosition?.toLong() ?: positionMs
                PlayableMediaKind.UNSUPPORTED -> positionMs
            }
            positionMs = currentPos.coerceAtLeast(0L)
            delay(250L)
        }
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (language == AppLanguage.INDONESIAN) "Sedang Diputar" else "Now Playing",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Text(
                        text = item.title,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                IconButton(onClick = onClose) {
                    Icon(
                        imageVector = Icons.Default.Close,
                        contentDescription = if (language == AppLanguage.INDONESIAN) "Tutup pratinjau" else "Close preview"
                    )
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            if (item.mediaKind == PlayableMediaKind.VIDEO) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(16f / 9f)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color.Black)
                ) {
                    AndroidView(
                        factory = { viewContext ->
                            VideoView(viewContext).apply {
                                setVideoURI(parsedUri)
                                setOnPreparedListener { mp ->
                                    videoPlayerRef = mp
                                    durationMs = mp.duration.toLong().coerceAtLeast(0L)
                                    val vol = if (isMuted) 0f else 1f
                                    mp.setVolume(vol, vol)
                                }
                                setOnCompletionListener {
                                    isPlaying = false
                                    positionMs = 0L
                                }
                                setOnErrorListener { _, _, _ ->
                                    playbackError = true
                                    isPlaying = false
                                    true
                                }
                                videoViewRef = this
                            }
                        },
                        update = { view ->
                            videoViewRef = view
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            } else {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                        .padding(16.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.MusicNote,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(28.dp)
                    )
                    Text(
                        text = item.mimeType,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            if (playbackError) {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = if (language == AppLanguage.INDONESIAN) {
                        "Perangkat tidak dapat memutar codec berkas ini secara native."
                    } else {
                        "Unable to decode this media format natively on this device."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            val maxRange = durationMs.coerceAtLeast(1L).toFloat()
            Slider(
                value = positionMs.coerceIn(0L, durationMs.coerceAtLeast(1L)).toFloat(),
                onValueChange = { target ->
                    val seekMs = target.toInt()
                    positionMs = seekMs.toLong()
                    when (item.mediaKind) {
                        PlayableMediaKind.VIDEO -> videoViewRef?.seekTo(seekMs)
                        PlayableMediaKind.AUDIO -> audioPlayerRef?.seekTo(seekMs)
                        PlayableMediaKind.UNSUPPORTED -> Unit
                    }
                },
                valueRange = 0f..maxRange,
                enabled = !playbackError && durationMs > 0L,
                modifier = Modifier.fillMaxWidth()
            )

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        enabled = !playbackError,
                        onClick = {
                            when (item.mediaKind) {
                                PlayableMediaKind.VIDEO -> {
                                    val view = videoViewRef ?: return@IconButton
                                    if (view.isPlaying) {
                                        view.pause()
                                        isPlaying = false
                                    } else {
                                        view.start()
                                        isPlaying = true
                                    }
                                }
                                PlayableMediaKind.AUDIO -> {
                                    val player = audioPlayerRef ?: return@IconButton
                                    if (player.isPlaying) {
                                        player.pause()
                                        isPlaying = false
                                    } else {
                                        player.start()
                                        isPlaying = true
                                    }
                                }
                                PlayableMediaKind.UNSUPPORTED -> Unit
                            }
                        }
                    ) {
                        Icon(
                            imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                            contentDescription = if (isPlaying) {
                                if (language == AppLanguage.INDONESIAN) "Jeda" else "Pause"
                            } else {
                                if (language == AppLanguage.INDONESIAN) "Putar" else "Play"
                            }
                        )
                    }

                    IconButton(
                        onClick = {
                            val nextMuted = !isMuted
                            isMuted = nextMuted
                            val vol = if (nextMuted) 0f else 1f
                            videoPlayerRef?.setVolume(vol, vol)
                            audioPlayerRef?.setVolume(vol, vol)
                        }
                    ) {
                        Icon(
                            imageVector = if (isMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                            contentDescription = if (isMuted) {
                                if (language == AppLanguage.INDONESIAN) "Bunyikan" else "Unmute"
                            } else {
                                if (language == AppLanguage.INDONESIAN) "Bisukan" else "Mute"
                            }
                        )
                    }
                }

                Text(
                    text = "${MediaFormatSupport.formatDuration(positionMs)} / ${MediaFormatSupport.formatDuration(durationMs)}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}
