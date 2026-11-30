import { useEffect, useState } from 'react';
import { FILENAME_TEMPLATES } from '../core/filenameTemplate';
import type { AppLanguage, CuyaxPreferences, ThemeMode } from '../types/cuyax';

const STORAGE_KEY = 'cuyax_preferences_v1';

const DEFAULT_PREFERENCES: CuyaxPreferences = {
  themeMode: 'system',
  language: 'en',
  downloadDirectory: 'Download/CUYAX',
  filenameTemplate: FILENAME_TEMPLATES[0],
  wifiOnly: false,
  clipboardDetection: true,
  maxConcurrentDownloads: 2,
};

function loadInitialPreferences(): CuyaxPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<CuyaxPreferences>;
    return {
      themeMode:
        parsed.themeMode === 'light' || parsed.themeMode === 'dark' || parsed.themeMode === 'system'
          ? parsed.themeMode
          : DEFAULT_PREFERENCES.themeMode,
      language: parsed.language === 'id' || parsed.language === 'en' ? parsed.language : DEFAULT_PREFERENCES.language,
      downloadDirectory:
        typeof parsed.downloadDirectory === 'string' && parsed.downloadDirectory.trim()
          ? parsed.downloadDirectory
          : DEFAULT_PREFERENCES.downloadDirectory,
      filenameTemplate:
        typeof parsed.filenameTemplate === 'string' && parsed.filenameTemplate.trim()
          ? parsed.filenameTemplate
          : DEFAULT_PREFERENCES.filenameTemplate,
      wifiOnly: typeof parsed.wifiOnly === 'boolean' ? parsed.wifiOnly : DEFAULT_PREFERENCES.wifiOnly,
      clipboardDetection:
        typeof parsed.clipboardDetection === 'boolean'
          ? parsed.clipboardDetection
          : DEFAULT_PREFERENCES.clipboardDetection,
      maxConcurrentDownloads:
        typeof parsed.maxConcurrentDownloads === 'number' &&
        parsed.maxConcurrentDownloads >= 1 &&
        parsed.maxConcurrentDownloads <= 3
          ? parsed.maxConcurrentDownloads
          : DEFAULT_PREFERENCES.maxConcurrentDownloads,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function useCuyaxPreferences() {
  const [preferences, setPreferences] = useState<CuyaxPreferences>(loadInitialPreferences);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota errors in restricted browser contexts.
    }
  }, [preferences]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldUseDark =
        preferences.themeMode === 'dark' ||
        (preferences.themeMode === 'system' && mediaQuery.matches);
      document.documentElement.classList.toggle('dark', shouldUseDark);
    };

    applyTheme();
    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [preferences.themeMode]);

  useEffect(() => {
    document.documentElement.lang = preferences.language;
  }, [preferences.language]);

  const setThemeMode = (themeMode: ThemeMode) =>
    setPreferences((prev) => ({ ...prev, themeMode }));

  const setLanguage = (language: AppLanguage) =>
    setPreferences((prev) => ({ ...prev, language }));

  const setDownloadDirectory = (downloadDirectory: string) =>
    setPreferences((prev) => ({ ...prev, downloadDirectory }));

  const setFilenameTemplate = (filenameTemplate: string) =>
    setPreferences((prev) => ({ ...prev, filenameTemplate }));

  const setWifiOnly = (wifiOnly: boolean) =>
    setPreferences((prev) => ({ ...prev, wifiOnly }));

  const setClipboardDetection = (clipboardDetection: boolean) =>
    setPreferences((prev) => ({ ...prev, clipboardDetection }));

  const setMaxConcurrentDownloads = (maxConcurrentDownloads: number) =>
    setPreferences((prev) => ({ ...prev, maxConcurrentDownloads }));

  const resetPreferences = () => setPreferences(DEFAULT_PREFERENCES);

  return {
    preferences,
    setThemeMode,
    setLanguage,
    setDownloadDirectory,
    setFilenameTemplate,
    setWifiOnly,
    setClipboardDetection,
    setMaxConcurrentDownloads,
    resetPreferences,
  };
}
