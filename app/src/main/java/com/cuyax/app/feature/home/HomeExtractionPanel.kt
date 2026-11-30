package com.cuyax.app.feature.home

import android.graphics.BitmapFactory
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.outlined.BookmarkAdd
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Flag
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.cuyax.app.core.designsystem.JetBrainsMonoFontFamily
import com.cuyax.app.core.designsystem.LocalCuyaxStatusColors
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionProcessStatus
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.MediaVariant
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.UrlDetectionOutcome
import com.cuyax.app.scraper.engine.ExtractionEngineOutcome
import com.cuyax.app.scraper.platform.tiktok.TikTokScraper
import com.cuyax.app.scraper.platform.tiktok.TikTokSessionCookies
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.concurrent.TimeUnit

private val ThumbnailHttpClient: OkHttpClient by lazy {
    OkHttpClient.Builder()
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .cookieJar(TikTokSessionCookies.cookieJar)
        .build()
}

@Composable
fun PlatformStatusBadge(
    status: PlatformStatus,
    isIndonesian: Boolean,
    modifier: Modifier = Modifier
) {
    val statusColors = LocalCuyaxStatusColors.current
    val (label, containerColor, contentColor) = when (status) {
        PlatformStatus.AVAILABLE -> Triple(
            if (isIndonesian) "Tersedia" else "Available",
            statusColors.completedContainer,
            statusColors.completed
        )
        PlatformStatus.PARTIAL -> Triple(
            if (isIndonesian) "Parsial" else "Partial",
            statusColors.warningContainer,
            statusColors.warning
        )
        PlatformStatus.EXPERIMENTAL -> Triple(
            if (isIndonesian) "Eksperimental" else "Experimental",
            statusColors.retryingContainer,
            statusColors.retrying
        )
        PlatformStatus.UNAVAILABLE -> Triple(
            if (isIndonesian) "Tidak Tersedia" else "Unavailable",
            statusColors.failedContainer,
            statusColors.failed
        )
        PlatformStatus.NOT_IMPLEMENTED -> Triple(
            if (isIndonesian) "Belum Tersedia" else "Not Implemented",
            statusColors.queuedContainer,
            statusColors.queued
        )
    }

    Surface(
        shape = RoundedCornerShape(8.dp),
        color = containerColor,
        modifier = modifier
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.SemiBold,
            color = contentColor,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun ScraperCapabilitiesSummary(
    capabilities: ScraperCapabilities,
    isIndonesian: Boolean
) {
    val tags = buildList {
        if (capabilities.supportsVideo) add("Video")
        if (capabilities.supportsAudio) add("Audio")
        if (capabilities.supportsImage) add(if (isIndonesian) "Gambar" else "Image")
        if (capabilities.supportsCollection) add(if (isIndonesian) "Koleksi" else "Collection")
        if (capabilities.publicAccessOnly) add(if (isIndonesian) "Publik Saja" else "Public Only")
    }
    Text(
        text = tags.joinToString(" · "),
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant
    )
}

@Composable
private fun ExtractedThumbnailPreview(
    thumbnailUrl: String,
    contentDescription: String
) {
    var bitmap by remember(thumbnailUrl) { mutableStateOf<ImageBitmap?>(null) }

    LaunchedEffect(thumbnailUrl) {
        bitmap = withContext(Dispatchers.IO) {
            runCatching {
                val headers = TikTokScraper.cdnRequestHeadersForUrl(thumbnailUrl)
                val reqBuilder = Request.Builder().url(thumbnailUrl).get()
                headers.forEach { (k, v) -> reqBuilder.header(k, v) }
                ThumbnailHttpClient.newCall(reqBuilder.build()).execute().use { resp ->
                    if (!resp.isSuccessful) return@use null
                    val body = resp.body ?: return@use null
                    val contentLength = body.contentLength()
                    if (contentLength > 2L * 1024L * 1024L) return@use null
                    val bytes = body.bytes()
                    if (bytes.size > 2 * 1024 * 1024) return@use null
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
                }
            }.getOrNull()
        }
    }

    bitmap?.let { img ->
        Image(
            bitmap = img,
            contentDescription = contentDescription,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(72.dp)
                .clip(RoundedCornerShape(10.dp))
                .testTag("extraction_thumbnail_image")
        )
    }
}

@Composable
fun HomePlatformExtractionPanel(
    outcome: UrlDetectionOutcome,
    processStatus: ExtractionProcessStatus,
    extractionOutcome: ExtractionEngineOutcome?,
    highPrioritySelected: Boolean,
    attemptLogged: Boolean,
    variantQueueError: String?,
    isIndonesian: Boolean,
    onToggleHighPriority: () -> Unit,
    onLogAttempt: () -> Unit,
    onEnqueueVariant: (ExtractionResult.Success, MediaVariant) -> Unit
) {
    val statusColors = LocalCuyaxStatusColors.current

    Column(
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.testTag("home_extraction_panel")
    ) {
        if (processStatus == ExtractionProcessStatus.VALIDATING_URL ||
            processStatus == ExtractionProcessStatus.SELECTING_SCRAPER ||
            processStatus == ExtractionProcessStatus.EXTRACTING
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.testTag("home_extraction_loading")
            ) {
                CircularProgressIndicator(
                    modifier = Modifier.size(16.dp),
                    strokeWidth = 2.dp
                )
                Text(
                    text = if (isIndonesian) {
                        "Mengekstrak metadata & stream publik dari ${outcome.detectedPlatformName ?: "platform"}..."
                    } else {
                        "Extracting public metadata & streams from ${outcome.detectedPlatformName ?: "platform"}..."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        when (extractionOutcome) {
            is ExtractionEngineOutcome.MediaExtracted -> {
                val res = extractionOutcome.result
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("home_extracted_media_card")
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.Top
                        ) {
                            res.thumbnailUrl?.let { thumb ->
                                ExtractedThumbnailPreview(
                                    thumbnailUrl = thumb,
                                    contentDescription = res.title
                                )
                            }
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Text(
                                    text = res.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                                res.authorName?.takeIf { it.isNotBlank() }?.let { author ->
                                    Text(
                                        text = author,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                res.audioMetadata?.title?.takeIf { it.isNotBlank() }?.let { audioTitle ->
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Outlined.MusicNote,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(14.dp)
                                        )
                                        Text(
                                            text = audioTitle,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                }
                            }
                        }

                        FilterChip(
                            selected = highPrioritySelected,
                            onClick = onToggleHighPriority,
                            leadingIcon = {
                                Icon(
                                    imageVector = if (highPrioritySelected) Icons.Filled.Flag else Icons.Outlined.Flag,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                            },
                            label = { Text(if (isIndonesian) "Prioritas Tinggi" else "High Priority") },
                            modifier = Modifier.testTag("extracted_high_priority_chip")
                        )

                        res.variants.forEach { variant ->
                            val details = buildList {
                                add(variant.mimeType)
                                if (variant.widthPx != null && variant.heightPx != null) {
                                    add("${variant.widthPx}×${variant.heightPx}")
                                }
                                if (variant.bitrateKbps != null && variant.bitrateKbps > 0) {
                                    add("${variant.bitrateKbps} kbps")
                                }
                                add(
                                    variant.estimatedSizeBytes?.takeIf { it > 0L }?.let {
                                        MediaFormatSupport.formatFileSize(it)
                                    } ?: if (isIndonesian) "Ukuran streaming" else "Stream size"
                                )
                            }.joinToString(" · ")

                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = MaterialTheme.colorScheme.surfaceVariant,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .padding(end = 8.dp)
                                    ) {
                                        Text(
                                            text = "${variant.kind.name} · ${variant.qualityLabel ?: variant.mimeType}",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = MaterialTheme.colorScheme.onSurface
                                        )
                                        Text(
                                            text = details,
                                            fontFamily = JetBrainsMonoFontFamily,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            maxLines = 2,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                    Button(
                                        onClick = { onEnqueueVariant(res, variant) },
                                        shape = RoundedCornerShape(10.dp),
                                        modifier = Modifier.testTag("variant_download_${variant.id}")
                                    ) {
                                        Icon(
                                            imageVector = Icons.Outlined.Download,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(if (isIndonesian) "Unduh" else "Download")
                                    }
                                }
                            }
                        }

                        res.limitations.firstOrNull()?.let { limitNote ->
                            Text(
                                text = limitNote,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }

            is ExtractionEngineOutcome.Error -> {
                val errorText = when (val err = extractionOutcome.error) {
                    is ExtractionError.Timeout -> if (isIndonesian) {
                        "Waktu permintaan ke platform habis: ${err.message}"
                    } else {
                        "Platform request timed out: ${err.message}"
                    }
                    is ExtractionError.NetworkFailure -> if (isIndonesian) {
                        "Koneksi ke platform gagal: ${err.message}"
                    } else {
                        "Platform connection failed: ${err.message}"
                    }
                    is ExtractionError.EmptyResult -> err.reason
                    is ExtractionError.RestrictedContent -> err.reason
                    is ExtractionError.NoMatchingScraper -> if (isIndonesian) {
                        "URL ${err.host} tidak didukung atau bukan tautan media publik yang valid (${err.plannedPhase ?: "Fase 4"})."
                    } else {
                        "URL ${err.host} is unsupported or not a valid public media link (${err.plannedPhase ?: "Phase 4"})."
                    }
                    is ExtractionError.NotYetImplemented -> if (isIndonesian) {
                        "Scraper belum diimplementasikan — dijadwalkan pada ${err.plannedPhase}."
                    } else {
                        "Scraper not yet implemented — scheduled for ${err.plannedPhase}."
                    }
                    is ExtractionError.InvalidUrl -> err.rawUrl
                    is ExtractionError.UnsupportedPlatform -> if (isIndonesian) {
                        "Platform belum didukung: ${err.host}"
                    } else {
                        "Unsupported platform: ${err.host}"
                    }
                }
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = statusColors.warningContainer,
                    border = BorderStroke(1.dp, statusColors.warning.copy(alpha = 0.4f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("home_extraction_error_card")
                ) {
                    Text(
                        text = errorText,
                        style = MaterialTheme.typography.bodySmall,
                        color = statusColors.warning,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            is ExtractionEngineOutcome.PlatformNotImplemented -> {
                val descriptor = extractionOutcome.descriptor
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    PlatformStatusBadge(
                        status = descriptor?.status ?: outcome.platformStatus,
                        isIndonesian = isIndonesian
                    )
                    Text(
                        text = outcome.plannedPhase ?: "Phase 4",
                        fontFamily = JetBrainsMonoFontFamily,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                descriptor?.let {
                    ScraperCapabilitiesSummary(
                        capabilities = it.capabilities,
                        isIndonesian = isIndonesian
                    )
                }

                Text(
                    text = if (isIndonesian) {
                        "Status Scraper: Belum Tersedia (NOT_IMPLEMENTED) — Fondasi registry & kontrak sudah siap; ekstraktor nyata dijadwalkan pada ${outcome.plannedPhase ?: "Fase 4"} tanpa melewati DRM/login."
                    } else {
                        "Scraper Status: Not Implemented (NOT_IMPLEMENTED) — Modular registry & contract are ready; live extractor is scheduled for ${outcome.plannedPhase ?: "Phase 4"} without bypassing DRM/login walls."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            is ExtractionEngineOutcome.DirectUrlDetected,
            null -> Unit
        }

        variantQueueError?.let { errMsg ->
            Text(
                text = errMsg,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error
            )
        }

        if (extractionOutcome !is ExtractionEngineOutcome.MediaExtracted &&
            processStatus != ExtractionProcessStatus.EXTRACTING
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                OutlinedButton(
                    onClick = onLogAttempt,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.testTag("home_log_attempt_button")
                ) {
                    Icon(
                        imageVector = Icons.Outlined.BookmarkAdd,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(if (isIndonesian) "Catat ke Riwayat" else "Log Attempt to History")
                }

                if (attemptLogged) {
                    Text(
                        text = if (isIndonesian) {
                            "Tersimpan ke Riwayat Unduhan."
                        } else {
                            "Saved to Download History."
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}
