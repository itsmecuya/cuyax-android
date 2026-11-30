import { useMemo } from "react";
import {
  Download,
  Home,
  Image as ImageIcon,
  Monitor,
  Moon,
  Settings,
  Sun,
  Wrench
} from "lucide-react";
import type { CuyaxDestination } from "./core/models";
import { DownloadsScreen } from "./features/downloads/DownloadsScreen";
import { GalleryScreen } from "./features/gallery/GalleryScreen";
import { HomeScreen } from "./features/home/HomeScreen";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import { ToolsScreen } from "./features/tools/ToolsScreen";
import { CuyaxProvider, useCuyax } from "./state/CuyaxContext";

function CuyaxShell() {
  const {
    destination,
    setDestination,
    preferences,
    orderedQueue,
    cycleThemeMode
  } = useCuyax();

  const isId = preferences.language === "id";

  const navItems: {
    id: CuyaxDestination;
    labelEn: string;
    labelId: string;
    icon: typeof Home;
    badge?: number;
  }[] = useMemo(
    () => [
      { id: "home", labelEn: "Home", labelId: "Beranda", icon: Home },
      {
        id: "downloads",
        labelEn: "Downloads",
        labelId: "Unduhan",
        icon: Download,
        badge: orderedQueue.length > 0 ? orderedQueue.length : undefined
      },
      { id: "tools", labelEn: "Tools", labelId: "Alat", icon: Wrench },
      { id: "gallery", labelEn: "Gallery", labelId: "Galeri", icon: ImageIcon },
      { id: "settings", labelEn: "Settings", labelId: "Setelan", icon: Settings }
    ],
    [orderedQueue.length]
  );

  const themeLabel = (() => {
    switch (preferences.themeMode) {
      case "LIGHT":
        return isId ? "Terang" : "Light";
      case "DARK":
        return isId ? "Gelap" : "Dark";
      case "SYSTEM":
      default:
        return isId ? "Sistem" : "System";
    }
  })();

  const ThemeIcon =
    preferences.themeMode === "LIGHT"
      ? Sun
      : preferences.themeMode === "DARK"
        ? Moon
        : Monitor;

  const renderScreen = () => {
    switch (destination) {
      case "home":
        return <HomeScreen />;
      case "downloads":
        return <DownloadsScreen />;
      case "tools":
        return <ToolsScreen />;
      case "gallery":
        return <GalleryScreen />;
      case "settings":
        return <SettingsScreen />;
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090B] text-zinc-950 dark:text-zinc-50 flex flex-col md:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col border-r border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-[#111114] p-4 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-2 pt-1 flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[#DB2777] dark:bg-[#F472B6] flex items-center justify-center font-mono text-xs font-extrabold text-white dark:text-zinc-950">
              CX
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
                CUYAX
              </div>
              <div className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                DOWNLOAD ANYTHING
              </div>
            </div>
          </div>

          <nav className="space-y-1" aria-label="Primary Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = destination === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDestination(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 hover:text-zinc-950 dark:hover:text-zinc-100"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{isId ? item.labelId : item.labelEn}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="font-mono text-[11px] rounded-md bg-[#DB2777] dark:bg-[#F472B6] px-1.5 py-0.5 text-white dark:text-zinc-950 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={cycleThemeMode}
          className="w-full flex items-center justify-between gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800"
        >
          <span className="inline-flex items-center gap-2">
            <ThemeIcon className="h-4 w-4 text-[#DB2777] dark:text-[#F472B6]" />
            <span>{isId ? "Tema" : "Theme"}</span>
          </span>
          <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            {themeLabel}
          </span>
        </button>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[#DB2777] dark:bg-[#F472B6] flex items-center justify-center font-mono text-[11px] font-extrabold text-white dark:text-zinc-950">
            CX
          </div>
          <span className="text-base font-extrabold tracking-tight">CUYAX</span>
        </div>

        <button
          type="button"
          onClick={cycleThemeMode}
          aria-label={isId ? "Ganti tema" : "Cycle theme"}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
        >
          <ThemeIcon className="h-3.5 w-3.5 text-[#DB2777] dark:text-[#F472B6]" />
          <span>{themeLabel}</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-24 md:pb-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {renderScreen()}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 backdrop-blur grid grid-cols-5"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = destination === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setDestination(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                active
                  ? "text-[#DB2777] dark:text-[#F472B6]"
                  : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              <div className="relative">
                <Icon className="h-4 w-4" />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 rounded-full bg-[#DB2777] dark:bg-[#F472B6] px-1 text-[9px] font-mono font-bold text-white dark:text-zinc-950 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="truncate max-w-full px-1">
                {isId ? item.labelId : item.labelEn}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <CuyaxProvider>
      <CuyaxShell />
    </CuyaxProvider>
  );
}
