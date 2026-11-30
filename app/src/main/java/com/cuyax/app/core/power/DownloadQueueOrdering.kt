package com.cuyax.app.core.power

import com.cuyax.app.core.database.DownloadHistoryEntity
import com.cuyax.app.core.database.HistoryAttemptStatus

object DownloadQueueOrdering {
    private val queueComparator = compareByDescending<DownloadHistoryEntity> { it.isHighPriority }
        .thenBy { it.queueOrder }
        .thenByDescending { it.attemptedAtEpochMs }
        .thenBy { it.id }

    fun isQueueStatus(status: String): Boolean {
        return status == HistoryAttemptStatus.QUEUED.name ||
            status == HistoryAttemptStatus.RETRYING.name
    }

    fun sortQueue(items: List<DownloadHistoryEntity>): List<DownloadHistoryEntity> {
        return items.sortedWith(queueComparator)
    }

    fun canMoveUp(orderedQueue: List<DownloadHistoryEntity>, id: String): Boolean {
        val index = orderedQueue.indexOfFirst { it.id == id }
        return index > 0 && orderedQueue[index].isHighPriority == orderedQueue[index - 1].isHighPriority
    }

    fun canMoveDown(orderedQueue: List<DownloadHistoryEntity>, id: String): Boolean {
        val index = orderedQueue.indexOfFirst { it.id == id }
        return index in 0 until orderedQueue.lastIndex &&
            orderedQueue[index].isHighPriority == orderedQueue[index + 1].isHighPriority
    }

    fun moveItem(
        orderedQueue: List<DownloadHistoryEntity>,
        id: String,
        direction: Int
    ): List<DownloadHistoryEntity> {
        if (direction != -1 && direction != 1) return emptyList()
        val index = orderedQueue.indexOfFirst { it.id == id }
        if (index == -1) return emptyList()
        val targetIndex = index + direction
        if (targetIndex !in orderedQueue.indices) return emptyList()
        if (orderedQueue[index].isHighPriority != orderedQueue[targetIndex].isHighPriority) {
            return emptyList()
        }

        val reordered = orderedQueue.toMutableList()
        val current = reordered[index]
        reordered[index] = reordered[targetIndex]
        reordered[targetIndex] = current

        return reordered.mapIndexed { pos, entity ->
            entity.copy(queueOrder = (pos + 1).toLong())
        }
    }
}
