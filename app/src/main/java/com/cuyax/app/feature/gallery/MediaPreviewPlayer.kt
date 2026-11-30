package com.cuyax.app.feature.gallery

import android.media.MediaPlayer
import android.net.Uri
import android.widget.VideoView
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material.icons.filled.FullscreenExit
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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.model.AppLanguage
import com.cuyax.app.core.model.GalleryMediaItem
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.PlayableMediaKind
import kotlinx.coroutines.delay

private val PLAYBACK_RATES = listOf(1f, 1.25f, 1.5f, 2f)

@Composable
fun MediaPreviewPlayer(
    item: GalleryMediaItem,
    language: AppLanguage,
    onClose: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val isId = language == AppLanguage.INDONESIAN
    val parsedUri = remember(item.uriString) { Uri.parse(item.uriString) }
    var isPlaying by remember(item.id) { mutableStateOf(false) }
    var isMuted by remember(item.id) { mutableStateOf(false) }
    var positionMs by remember(item.id) { mutableLongStateOf(0L) }
    var durationMs by remember(item.id) { mutableLongStateOf(0L) }
    var rateIndex by remember(item.id) { mutableIntStateOf(0) }
    var isFullscreen by remember(item.id) { mutableStateOf(false) }
    var playbackError by remember(item.id) { mutableStateOf(false) }

    var videoViewRef by remember(item.id) { mutableStateOf<VideoView?>(null) }
    var videoPlayerRef by remember(item.id) { mutableStateOf<MediaPlayer?>(null) }
    var audioPlayerRef by remember(item.id) { mutableStateOf<MediaPlayer?>(null) }

    val playbackRate = PLAYBACK_RATES[rateIndex]

    fun applyRate(player: MediaPlayer?, rate: Float) {
        if (player == null) return
        runCatching {
            val wasPlaying = player.isPlaying
            player.playbackParams = player.playbackParams.setSpeed(rate)
            if (!wasPlaying && player.isPlaying) {
                player.pause()
            }
        }
    }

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

    val playerCardContent: @Composable (Boolean) -> Unit = { fullscreenMode ->
        Card(
            shape = RoundedCornerShape(if (fullscreenMode) 0.dp else 16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = if (fullscreenMode) null else BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            modifier = if (fullscreenMode) Modifier.fillMaxSize() else modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (isId) "Sedang Diputar" else "Now Playing",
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

                    IconButton(
                        onClick = {
                            if (fullscreenMode) {
                                isFullscreen = false
                            } else {
                                onClose()
                            }
                        },
                        modifier = Modifier.testTag("player_close_button")
                    ) {
                        Icon(
                            imageVector = if (fullscreenMode) Icons.Default.FullscreenExit else Icons.Default.Close,
                            contentDescription = if (isId) "Tutup pratinjau" else "Close preview"
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                if (item.mediaKind == PlayableMediaKind.VIDEO) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .fillMaxWidth()
                            .then(
                                if (fullscreenMode) Modifier.weight(1f) else Modifier.aspectRatio(16f / 9f)
                            )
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
                                        if (playbackRate != 1f) {
                                            applyRate(mp, playbackRate)
                                        }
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
                        Column {
                            Text(
                                text = item.mimeType,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = "${item.sourceLabel} · ${item.sizeLabel}",
                                fontFamily = JetBrainsMonoFontFamily,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }

                if (playbackError) {
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = if (isId) {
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
                            },
                            modifier = Modifier.testTag("player_play_pause_button")
                        ) {
                            Icon(
                                imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                contentDescription = if (isPlaying) {
                                    if (isId) "Jeda" else "Pause"
                                } else {
                                    if (isId) "Putar" else "Play"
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
                            },
                            modifier = Modifier.testTag("player_mute_button")
                        ) {
                            Icon(
                                imageVector = if (isMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                                contentDescription = if (isMuted) {
                                    if (isId) "Bunyikan" else "Unmute"
                                } else {
                                    if (isId) "Bisukan" else "Mute"
                                }
                            )
                        }

                        Text(
                            text = "${MediaFormatSupport.formatDuration(positionMs)} / ${MediaFormatSupport.formatDuration(durationMs)}",
                            fontFamily = JetBrainsMonoFontFamily,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        OutlinedButton(
                            onClick = {
                                val nextIdx = (rateIndex + 1) % PLAYBACK_RATES.size
                                rateIndex = nextIdx
                                val nextRate = PLAYBACK_RATES[nextIdx]
                                applyRate(videoPlayerRef, nextRate)
                                applyRate(audioPlayerRef, nextRate)
                            },
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.testTag("player_speed_button")
                        ) {
                            val label = if (playbackRate == 1f || playbackRate == 2f) {
                                "${playbackRate.toInt()}x"
                            } else {
                                "${playbackRate}x"
                            }
                            Text(
                                text = label,
                                fontFamily = JetBrainsMonoFontFamily,
                                style = MaterialTheme.typography.labelSmall
                            )
                        }

                        if (item.mediaKind == PlayableMediaKind.VIDEO) {
                            IconButton(
                                onClick = { isFullscreen = !isFullscreen },
                                modifier = Modifier.testTag("player_fullscreen_button")
                            ) {
                                Icon(
                                    imageVector = if (isFullscreen) {
                                        Icons.Default.FullscreenExit
                                    } else {
                                        Icons.Default.Fullscreen
                                    },
                                    contentDescription = if (isId) "Layar penuh" else "Fullscreen"
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (isFullscreen) {
        Dialog(
            onDismissRequest = { isFullscreen = false },
            properties = DialogProperties(usePlatformDefaultWidth = false)
        ) {
            playerCardContent(true)
        }
    } else {
        playerCardContent(false)
    }
}
