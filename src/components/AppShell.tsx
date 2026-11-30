import React from 'react';
import {
  Download,
  FolderOpen,
  Home,
  Monitor,
  Moon,
  Settings,
  Sun,
  Wrench,
} from 'lucide-react';
import { useCuyax } from '../state/CuyaxContext';
import { CuyaxRoute } from '../types/cuyax';

interface NavDestination {
  id: CuyaxRoute;
  labelEn: string;
  labelId: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DESTINATIONS: NavDestination[] = [
  { id: 'home', labelEn: 'Home', labelId: 'Beranda', icon: Home },
  { id: 'downloads', labelEn: 'Downloads', labelId: 'Unduhan', icon: Download },
  { id: 'tools', labelEn: 'Tools', labelId: 'Alat', icon: Wrench },
  { id: 'gallery', labelEn: 'Gallery', labelId: 'Galeri', icon: FolderOpen },
  { id: 'settings', labelEn: 'Settings', labelId: 'Pengaturan', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { route, setRoute, preferences, cycleThemeMode, orderedQueue, history } = useCuyax();
  const isId = preferences.language === 'id';

  const themeLabel =
    preferences.themeMode === 'SYSTEM'
      ? isId
        ? 'Sistem'
        : 'System'
      : preferences.themeMode === 'LIGHT'
        ? isId
          ? 'Terang'
          : 'Light'
        : isId
          ? 'Gelap'
          : 'Dark';

  const ThemeIcon =
    preferences.themeMode === 'SYSTEM'
      ? Monitor
      : preferences.themeMode === 'LIGHT'
        ? Sun
        : Moon;

  const activeTransferCount =
    orderedQueue.length +
    history.filter((h) => h.status === 'DOWNLOADING' || h.status === 'ACTIVE').length;

  return (
    <div className="min-h-screen bg-white text-[#09090B] dark:bg-[#09090B] dark:text-[#FAFAFA] flex flex-col md:flex-row">
      {/* Desktop Navigation Rail */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 border-r border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5]/55 dark:bg-[#18181B]/60 sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#E4E4E7] dark:border-[#27272A]">
          <button
            type="button"
            onClick={() => setRoute('home')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] dark:focus-visible:ring-[#F472B6] rounded-md"
          >
            <span className="font-display text-xl font-extrabold tracking-tight text-[#09090B] dark:text-[#FAFAFA] whitespace-nowrap">
              CUYAX
            </span>
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {DESTINATIONS.map((dest) => {
            const Icon = dest.icon;
            const selected = route === dest.id;
            const label = isId ? dest.labelId : dest.labelEn;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => setRoute(dest.id)}
                data-testid={`nav_${dest.id}`}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] dark:focus-visible:ring-[#F472B6] ${
                  selected
                    ? 'bg-[#FCE7F3] text-[#831843] dark:bg-[#500724] dark:text-[#FBCFE8] font-semibold'
                    : 'text-[#52525B] dark:text-[#A1A1AA] hover:bg-[#E4E4E7]/50 dark:hover:bg-[#27272A]/60 hover:text-[#09090B] dark:hover:text-[#FAFAFA]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      selected
                        ? 'text-[#DB2777] dark:text-[#F472B6]'
                        : 'text-[#52525B] dark:text-[#A1A1AA]'
                    }`}
                  />
                  <span>{label}</span>
                </span>
                {dest.id === 'downloads' && activeTransferCount > 0 && (
                  <span className="font-mono tabular-nums text-xs text-[#DB2777] dark:text-[#F472B6]">
                    {activeTransferCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
          <button
            type="button"
            onClick={cycleThemeMode}
            data-testid="theme_cycle_button"
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-sm font-medium text-[#DB2777] dark:text-[#F472B6] hover:bg-[#FCE7F3]/40 dark:hover:bg-[#500724]/40 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777]"
          >
            <span className="flex items-center gap-2.5">
              <ThemeIcon className="w-4 h-4 shrink-0" />
              <span>{themeLabel}</span>
            </span>
            <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              {isId ? 'Tema' : 'Theme'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-5 h-13 border-b border-[#E4E4E7] dark:border-[#27272A] bg-white/95 dark:bg-[#111114]/95 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="font-display text-base font-extrabold tracking-tight text-[#09090B] dark:text-[#FAFAFA] whitespace-nowrap shrink-0"
        >
          CUYAX
        </button>

        <button
          type="button"
          onClick={cycleThemeMode}
          data-testid="theme_cycle_button_mobile"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FCE7F3]/60 dark:bg-[#500724]/60 text-xs font-medium text-[#DB2777] dark:text-[#F472B6] whitespace-nowrap shrink-0"
        >
          <ThemeIcon className="w-3.5 h-3.5" />
          <span>{themeLabel}</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-20 md:pb-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] grid grid-cols-5"
      >
        {DESTINATIONS.map((dest) => {
          const Icon = dest.icon;
          const selected = route === dest.id;
          const label = isId ? dest.labelId : dest.labelEn;
          return (
            <button
              key={dest.id}
              type="button"
              onClick={() => setRoute(dest.id)}
              data-testid={`nav_mobile_${dest.id}`}
              className={`flex flex-col items-center justify-center py-2 px-1 gap-1 text-[11px] font-medium transition-colors whitespace-nowrap min-h-[52px] ${
                selected
                  ? 'text-[#DB2777] dark:text-[#F472B6]'
                  : 'text-[#52525B] dark:text-[#A1A1AA]'
              }`}
            >
              <span
                className={`px-3 py-0.5 rounded-full transition-colors ${
                  selected ? 'bg-[#FCE7F3] dark:bg-[#500724]' : ''
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
