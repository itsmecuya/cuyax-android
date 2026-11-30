import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { DownloadsScreen } from './components/DownloadsScreen';
import { GalleryScreen } from './components/GalleryScreen';
import { HomeScreen } from './components/HomeScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { ToolsScreen } from './components/ToolsScreen';
import { getCopy } from './core/i18n';
import { useCuyaxPreferences } from './hooks/useCuyaxPreferences';
import { useDownloadHistory } from './hooks/useDownloadHistory';
import type { CuyaxRoute, ThemeMode } from './types/cuyax';

const THEME_CYCLE: ThemeMode[] = ['system', 'light', 'dark'];

export default function App() {
  const [activeRoute, setActiveRoute] = useState<CuyaxRoute>('home');
  const {
    preferences,
    setThemeMode,
    setLanguage,
    setDownloadDirectory,
    setFilenameTemplate,
    setWifiOnly,
    setClipboardDetection,
    setMaxConcurrentDownloads,
    resetPreferences,
  } = useCuyaxPreferences();
  const {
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
  } = useDownloadHistory();

  const copy = getCopy(preferences.language);

  const handleCycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(preferences.themeMode);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    setThemeMode(next);
  };

  return (
    <AppShell
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      copy={copy}
      language={preferences.language}
      themeMode={preferences.themeMode}
      onCycleTheme={handleCycleTheme}
    >
      {activeRoute === 'home' && (
        <HomeScreen
          copy={copy}
          language={preferences.language}
          onLogAttempt={logInspectionAttempt}
        />
      )}
      {activeRoute === 'downloads' && (
        <DownloadsScreen
          copy={copy}
          language={preferences.language}
          history={history}
          onRetryAttempt={retryAttempt}
          onRemoveAttempt={removeAttempt}
          onRestoreAttempt={restoreAttempt}
          onClearCompleted={clearCompleted}
          onRetrySelected={retrySelected}
          onRemoveSelected={removeSelected}
          onRestoreSampleHistory={restoreSampleHistory}
          onExportHistory={exportHistory}
          onImportHistory={importHistoryRecords}
        />
      )}
      {activeRoute === 'tools' && <ToolsScreen copy={copy} language={preferences.language} />}
      {activeRoute === 'gallery' && <GalleryScreen copy={copy} />}
      {activeRoute === 'settings' && (
        <SettingsScreen
          copy={copy}
          preferences={preferences}
          onThemeChange={setThemeMode}
          onLanguageChange={setLanguage}
          onDirectoryChange={setDownloadDirectory}
          onTemplateChange={setFilenameTemplate}
          onWifiOnlyChange={setWifiOnly}
          onClipboardChange={setClipboardDetection}
          onConcurrentChange={setMaxConcurrentDownloads}
          onResetPreferences={resetPreferences}
        />
      )}
    </AppShell>
  );
}
