import { AppShell } from './components/AppShell';
import { DownloadsScreen } from './features/downloads/DownloadsScreen';
import { GalleryScreen } from './features/gallery/GalleryScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { ToolsScreen } from './features/tools/ToolsScreen';
import { CuyaxProvider, useCuyax } from './state/CuyaxContext';

function CuyaxContent() {
  const { route } = useCuyax();

  return (
    <AppShell>
      {route === 'home' && <HomeScreen />}
      {route === 'downloads' && <DownloadsScreen />}
      {route === 'tools' && <ToolsScreen />}
      {route === 'gallery' && <GalleryScreen />}
      {route === 'settings' && <SettingsScreen />}
    </AppShell>
  );
}

export function App() {
  return (
    <CuyaxProvider>
      <CuyaxContent />
    </CuyaxProvider>
  );
}

export default App;
