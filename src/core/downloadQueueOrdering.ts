import { DownloadHistoryItem } from '../types/cuyax';

export const DownloadQueueOrdering = {
  isQueueStatus(status: string): boolean {
    return status === 'QUEUED' || status === 'RETRYING';
  },

  sortQueue(items: DownloadHistoryItem[]): DownloadHistoryItem[] {
    return [...items].sort((a, b) => {
      if (a.isHighPriority !== b.isHighPriority) {
        return a.isHighPriority ? -1 : 1;
      }
      if (a.queueOrder !== b.queueOrder) {
        return a.queueOrder - b.queueOrder;
      }
      if (a.attemptedAtEpochMs !== b.attemptedAtEpochMs) {
        return b.attemptedAtEpochMs - a.attemptedAtEpochMs;
      }
      return a.id.localeCompare(b.id);
    });
  },

  canMoveUp(orderedQueue: DownloadHistoryItem[], id: string): boolean {
    const index = orderedQueue.findIndex((item) => item.id === id);
    return index > 0 && orderedQueue[index].isHighPriority === orderedQueue[index - 1].isHighPriority;
  },

  canMoveDown(orderedQueue: DownloadHistoryItem[], id: string): boolean {
    const index = orderedQueue.findIndex((item) => item.id === id);
    return (
      index >= 0 &&
      index < orderedQueue.length - 1 &&
      orderedQueue[index].isHighPriority === orderedQueue[index + 1].isHighPriority
    );
  },

  moveItem(
    orderedQueue: DownloadHistoryItem[],
    id: string,
    direction: -1 | 1
  ): DownloadHistoryItem[] {
    const index = orderedQueue.findIndex((item) => item.id === id);
    if (index === -1) return [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedQueue.length) return [];
    if (orderedQueue[index].isHighPriority !== orderedQueue[targetIndex].isHighPriority) {
      return [];
    }

    const reordered = [...orderedQueue];
    const current = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = current;

    return reordered.map((item, pos) => ({
      ...item,
      queueOrder: pos + 1,
    }));
  },
};
