package com.cuyax.app.core

import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus
import com.cuyax.app.core.power.DownloadQueueOrdering
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DownloadQueueOrderingTest {
    private fun item(
        id: String,
        isHighPriority: Boolean = false,
        queueOrder: Long = 10L
    ) = DownloadHistoryEntity(
        id = id,
        title = id,
        sourceUrl = "https://example.com/$id.mp4",
        platformName = "Direct HTTP/HTTPS URL",
        status = HistoryAttemptStatus.QUEUED.name,
        attemptedAtEpochMs = 1_700_000_000_000L,
        sizeLabel = "2 MB",
        noteEn = "Queued",
        noteId = "Diantrekan",
        isHighPriority = isHighPriority,
        queueOrder = queueOrder
    )

    @Test
    fun sortQueueRanksHighPriorityFirstThenQueueOrder() {
        val sorted = DownloadQueueOrdering.sortQueue(
            listOf(
                item("normal-late", isHighPriority = false, queueOrder = 5L),
                item("critical-second", isHighPriority = true, queueOrder = 2L),
                item("normal-first", isHighPriority = false, queueOrder = 1L),
                item("critical-first", isHighPriority = true, queueOrder = 1L)
            )
        )

        assertEquals(
            listOf("critical-first", "critical-second", "normal-first", "normal-late"),
            sorted.map { it.id }
        )
    }

    @Test
    fun manualMoveSwapsItemsWithinSamePriorityTierAndNormalizesOrder() {
        val initial = DownloadQueueOrdering.sortQueue(
            listOf(
                item("critical", isHighPriority = true, queueOrder = 1L),
                item("normal-1", isHighPriority = false, queueOrder = 2L),
                item("normal-2", isHighPriority = false, queueOrder = 3L),
                item("normal-3", isHighPriority = false, queueOrder = 4L)
            )
        )

        assertFalse(DownloadQueueOrdering.canMoveUp(initial, "critical"))
        assertFalse(DownloadQueueOrdering.canMoveDown(initial, "critical"))
        assertFalse(DownloadQueueOrdering.canMoveUp(initial, "normal-1"))
        assertTrue(DownloadQueueOrdering.canMoveUp(initial, "normal-2"))
        assertTrue(DownloadQueueOrdering.canMoveDown(initial, "normal-2"))
        assertFalse(DownloadQueueOrdering.canMoveDown(initial, "normal-3"))

        val movedUp = DownloadQueueOrdering.moveItem(initial, "normal-3", direction = -1)
        assertEquals(
            listOf("critical", "normal-1", "normal-3", "normal-2"),
            movedUp.map { it.id }
        )
        assertEquals(listOf(1L, 2L, 3L, 4L), movedUp.map { it.queueOrder })

        val blockedCrossTier = DownloadQueueOrdering.moveItem(initial, "normal-1", direction = -1)
        assertTrue(blockedCrossTier.isEmpty())
    }
}
