package com.cuyax.app.core.download

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

data class PublishedDownloadFile(
    val uriString: String,
    val displayName: String,
    val byteSize: Long
)

class DownloadStoragePublisher(private val context: Context) {
    private val appContext = context.applicationContext

    fun stagingDir(): File {
        return File(appContext.filesDir, "cuyax_part_downloads").apply { mkdirs() }
    }

    fun partFileFor(downloadId: String, suggestedName: String): File {
        val fileName = DirectUrlMetadataParser.sanitizeUniquePartFileName(downloadId, suggestedName)
        return File(stagingDir(), fileName)
    }

    fun deletePartFile(partFileName: String?) {
        if (partFileName.isNullOrBlank()) return
        runCatching {
            val file = File(stagingDir(), partFileName)
            if (file.exists()) {
                file.delete()
            }
        }
    }

    fun publishToPublicDownloads(
        partFile: File,
        desiredDisplayName: String,
        mimeType: String?,
        configuredFolder: String
    ): Result<PublishedDownloadFile> = runCatching {
        require(partFile.exists()) { "Staging part file does not exist" }
        val safeName = DirectUrlMetadataParser.sanitizeFileName(desiredDisplayName)
        val effectiveMime = mimeType?.substringBefore(';')?.trim()
            ?.takeIf { it.isNotBlank() }
            ?: "application/octet-stream"

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            publishViaMediaStore(partFile, safeName, effectiveMime, configuredFolder)
        } else {
            publishLegacyOrAppScoped(partFile, safeName, effectiveMime, configuredFolder)
        }
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun publishViaMediaStore(
        partFile: File,
        displayName: String,
        mimeType: String,
        configuredFolder: String
    ): PublishedDownloadFile {
        val resolver = appContext.contentResolver
        val relativePath = resolveMediaStoreRelativePath(configuredFolder)
        val values = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, displayName)
            put(MediaStore.Downloads.MIME_TYPE, mimeType)
            put(MediaStore.Downloads.RELATIVE_PATH, relativePath)
            put(MediaStore.Downloads.IS_PENDING, 1)
        }

        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: error("Unable to create MediaStore entry in $relativePath")

        var copiedBytes = 0L
        try {
            resolver.openOutputStream(uri)?.use { out ->
                FileInputStream(partFile).use { input ->
                    val buffer = ByteArray(8 * 1024)
                    while (true) {
                        val read = input.read(buffer)
                        if (read == -1) break
                        if (read > 0) {
                            out.write(buffer, 0, read)
                            copiedBytes += read
                        }
                    }
                    out.flush()
                }
            } ?: error("Unable to open MediaStore output stream")

            val publishValues = ContentValues().apply {
                put(MediaStore.Downloads.IS_PENDING, 0)
            }
            resolver.update(uri, publishValues, null, null)
            partFile.delete()
            return PublishedDownloadFile(
                uriString = uri.toString(),
                displayName = displayName,
                byteSize = copiedBytes
            )
        } catch (t: Throwable) {
            runCatching { resolver.delete(uri, null, null) }
            throw t
        }
    }

    private fun publishLegacyOrAppScoped(
        partFile: File,
        displayName: String,
        mimeType: String,
        configuredFolder: String
    ): PublishedDownloadFile {
        val subFolder = configuredFolder.substringAfter('/', "CUYAX")
            .ifBlank { "CUYAX" }

        @Suppress("DEPRECATION")
        val publicDownloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        val publicTargetDir = File(publicDownloads, subFolder)
        val targetDir = if (runCatching { publicTargetDir.mkdirs() || publicTargetDir.exists() }.getOrDefault(false) &&
            publicTargetDir.canWrite()
        ) {
            publicTargetDir
        } else {
            File(
                appContext.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: appContext.filesDir,
                subFolder
            ).apply { mkdirs() }
        }

        val destFile = resolveUniqueFile(targetDir, displayName)
        var copiedBytes = 0L
        FileInputStream(partFile).use { input ->
            FileOutputStream(destFile).use { out ->
                val buffer = ByteArray(8 * 1024)
                while (true) {
                    val read = input.read(buffer)
                    if (read == -1) break
                    if (read > 0) {
                        out.write(buffer, 0, read)
                        copiedBytes += read
                    }
                }
                out.flush()
            }
        }
        partFile.delete()

        MediaScannerConnection.scanFile(
            appContext,
            arrayOf(destFile.absolutePath),
            arrayOf(mimeType),
            null
        )

        val contentUri = runCatching {
            FileProvider.getUriForFile(
                appContext,
                "${appContext.packageName}.fileprovider",
                destFile
            )
        }.getOrElse { Uri.fromFile(destFile) }

        return PublishedDownloadFile(
            uriString = contentUri.toString(),
            displayName = destFile.name,
            byteSize = copiedBytes
        )
    }

    private fun resolveMediaStoreRelativePath(configuredFolder: String): String {
        val cleaned = configuredFolder.trim().trim('/')
        return when {
            cleaned.startsWith(Environment.DIRECTORY_DOWNLOADS) -> cleaned
            cleaned.contains('/') -> "${Environment.DIRECTORY_DOWNLOADS}/${cleaned.substringAfter('/')}"
            cleaned.isNotEmpty() -> "${Environment.DIRECTORY_DOWNLOADS}/$cleaned"
            else -> "${Environment.DIRECTORY_DOWNLOADS}/CUYAX"
        }
    }

    private fun resolveUniqueFile(dir: File, desiredName: String): File {
        var candidate = File(dir, desiredName)
        if (!candidate.exists()) return candidate
        val base = desiredName.substringBeforeLast('.', desiredName)
        val ext = desiredName.substringAfterLast('.', "")
        var index = 1
        while (candidate.exists()) {
            val nextName = if (ext.isNotEmpty()) "${base}_($index).$ext" else "${base}_($index)"
            candidate = File(dir, nextName)
            index++
        }
        return candidate
    }

    fun openDownloadedFile(uriString: String?, mimeType: String?): Boolean {
        if (uriString.isNullOrBlank()) return false
        return runCatching {
            val uri = Uri.parse(uriString)
            val resolvedMime = mimeType?.takeIf { it.isNotBlank() }
                ?: appContext.contentResolver.getType(uri)
                ?: "*/*"
            val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, resolvedMime)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            appContext.startActivity(viewIntent)
            true
        }.getOrDefault(false)
    }
}
