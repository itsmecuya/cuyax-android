package com.cuyax.app.core.database

import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.util.Locale
import java.util.UUID

object DownloadHistoryJsonCodec {
    const val SCHEMA_VERSION = 1

    fun exportToJson(
        entries: List<DownloadHistoryEntity>,
        exportedAtEpochMs: Long = System.currentTimeMillis()
    ): String {
        val recordsArray = JSONArray()
        for (entry in entries) {
            val obj = JSONObject().apply {
                put("id", entry.id)
                put("title", entry.title)
                put("sourceUrl", entry.sourceUrl)
                put("platformName", entry.platformName)
                put("status", entry.status)
                put("attemptedAtEpochMs", entry.attemptedAtEpochMs)
                put("attemptedAtIso", Instant.ofEpochMilli(entry.attemptedAtEpochMs).toString())
                put("sizeLabel", entry.sizeLabel)
                put("noteEn", entry.noteEn)
                put("noteId", entry.noteId)
                put("isHighPriority", entry.isHighPriority)
                put("queueOrder", entry.queueOrder)
                put("bytesDownloaded", entry.bytesDownloaded)
                put("totalBytes", entry.totalBytes)
                put("supportsRange", entry.supportsRange)
                entry.mimeType?.let { put("mimeType", it) }
                entry.localUriString?.let { put("localUriString", it) }
            }
            recordsArray.put(obj)
        }

        val root = JSONObject().apply {
            put("app", "CUYAX")
            put("schemaVersion", SCHEMA_VERSION)
            put("exportedAtIso", Instant.ofEpochMilli(exportedAtEpochMs).toString())
            put("records", recordsArray)
        }

        return root.toString(2)
    }

    fun parseFromJson(
        rawJson: String,
        fallbackEpochMs: Long = System.currentTimeMillis()
    ): Result<List<DownloadHistoryEntity>> {
        val trimmed = rawJson.trim()
        if (trimmed.isEmpty()) {
            return Result.failure(IllegalArgumentException("Empty JSON content"))
        }

        val recordsArray = try {
            if (trimmed.startsWith("[")) {
                JSONArray(trimmed)
            } else {
                val obj = JSONObject(trimmed)
                obj.optJSONArray("records")
                    ?: return Result.failure(IllegalArgumentException("Missing records array"))
            }
        } catch (ex: Exception) {
            return Result.failure(ex)
        }

        val parsed = mutableListOf<DownloadHistoryEntity>()
        val seenIds = mutableSetOf<String>()

        for (index in 0 until recordsArray.length()) {
            val obj = recordsArray.optJSONObject(index) ?: continue
            val title = obj.optString("title", "").trim()
            val sourceUrl = obj.optString("sourceUrl", "").trim()
            if (title.isEmpty() || sourceUrl.isEmpty()) continue

            val rawId = obj.optString("id", "").trim()
            val id = if (rawId.isNotEmpty()) rawId else "imported-${UUID.randomUUID()}"
            if (!seenIds.add(id)) continue

            val normalizedStatus = normalizeStatus(obj.optString("status", ""))
            val epochMs = resolveEpochMs(obj, fallbackEpochMs)

            parsed += DownloadHistoryEntity(
                id = id,
                title = title,
                sourceUrl = sourceUrl,
                platformName = obj.optString("platformName", "").trim()
                    .ifEmpty { "Direct HTTP/HTTPS URL" },
                status = normalizedStatus,
                attemptedAtEpochMs = epochMs,
                sizeLabel = obj.optString("sizeLabel", "").trim().ifEmpty { "—" },
                noteEn = obj.optString("noteEn", "").trim()
                    .ifEmpty { "Imported from JSON backup" },
                noteId = obj.optString("noteId", "").trim()
                    .ifEmpty { "Diimpor dari cadangan JSON" },
                isHighPriority = obj.optBoolean("isHighPriority", false),
                queueOrder = obj.optLong("queueOrder", epochMs),
                bytesDownloaded = obj.optLong("bytesDownloaded", 0L).coerceAtLeast(0L),
                totalBytes = obj.optLong("totalBytes", -1L),
                supportsRange = obj.optBoolean("supportsRange", false),
                mimeType = obj.optString("mimeType", "").trim().ifEmpty { null },
                localUriString = obj.optString("localUriString", "").trim().ifEmpty { null }
            )
        }

        if (parsed.isEmpty()) {
            return Result.failure(NoSuchElementException("No valid download history records found"))
        }

        return Result.success(parsed)
    }

    private fun normalizeStatus(rawStatus: String): String {
        val upper = rawStatus.trim().uppercase(Locale.ROOT)
        return HistoryAttemptStatus.entries
            .firstOrNull { it.name == upper }
            ?.name
            ?: HistoryAttemptStatus.FAILED.name
    }

    private fun resolveEpochMs(obj: JSONObject, fallbackEpochMs: Long): Long {
        val epoch = obj.optLong("attemptedAtEpochMs", -1L)
        if (epoch > 0L) {
            return epoch
        }
        val iso = obj.optString("attemptedAtIso", "").trim()
        if (iso.isNotEmpty()) {
            runCatching { Instant.parse(iso).toEpochMilli() }
                .getOrNull()
                ?.takeIf { it > 0L }
                ?.let { return it }
        }
        return fallbackEpochMs
    }
}
