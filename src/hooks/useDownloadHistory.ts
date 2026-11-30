import { useEffect, useState } from 'react';
import {
  clearCompletedAttempts,
  DEFAULT_SEED_HISTORY,
  exportHistoryToJson,
  mergeImportedHistory,
  recordUrlAttempt,
  removeDownloadAttempt,
  removeSelectedAttempts,
  restoreDownloadAttempt,
  retryDownloadAttempt,
  retrySelectedAttempts,
} from '../core/downloadHistory';
import type { DownloadHistoryRecord, UrlInspectionResult } from '../types/cuyax';

const HISTORY_STORAGE_KEY = 'cuyax_download_history_v1';

function loadInitialHistory(): DownloadHistoryRecord[] {
  if (typeof window === 'undefined') {
    return DEFAULT_SEED_HISTORY;
  }
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw === null) {
      return DEFAULT_SEED_HISTORY;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DownloadHistoryRecord[]) : DEFAULT_SEED_HISTORY;
  } catch {
    return DEFAULT_SEED_HISTORY;
  }
}

export function useDownloadHistory() {
  const [history, setHistory] = useState<DownloadHistoryRecord[]>(loadInitialHistory);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors in restricted browser contexts.
    }
  }, [history]);

  const retryAttempt = (id: string) => {
    setHistory((prev) => retryDownloadAttempt(prev, id));
  };

  const removeAttempt = (id: string) => {
    setHistory((prev) => removeDownloadAttempt(prev, id));
  };

  const restoreAttempt = (record: DownloadHistoryRecord) => {
    setHistory((prev) => restoreDownloadAttempt(prev, record));
  };

  const clearCompleted = () => {
    setHistory((prev) => clearCompletedAttempts(prev));
  };

  const retrySelected = (selectedIds: ReadonlySet<string>) => {
    setHistory((prev) => retrySelectedAttempts(prev, selectedIds));
  };

  const removeSelected = (selectedIds: ReadonlySet<string>) => {
    setHistory((prev) => removeSelectedAttempts(prev, selectedIds));
  };

  const logInspectionAttempt = (inspection: UrlInspectionResult) => {
    setHistory((prev) => recordUrlAttempt(prev, inspection));
  };

  const restoreSampleHistory = () => {
    setHistory(DEFAULT_SEED_HISTORY);
  };

  const importHistoryRecords = (
    imported: DownloadHistoryRecord[],
  ): { addedCount: number; updatedCount: number } => {
    const result = mergeImportedHistory(history, imported);
    setHistory(result.merged);
    return {
      addedCount: result.addedCount,
      updatedCount: result.updatedCount,
    };
  };

  const exportHistory = (): string => {
    return exportHistoryToJson(history);
  };

  return {
    history,
    retryAttempt,
    removeAttempt,
    restoreAttempt,
    clearCompleted,
    retrySelected,
    removeSelected,
    logInspectionAttempt,
    restoreSampleHistory,
    exportHistory,
    importHistoryRecords,
  };
}
