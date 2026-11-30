import React from 'react';
import { Download, FolderOpen, Home, Settings, Wrench } from 'lucide-react';
import type { CuyaxCopy } from '../core/i18n';
import type { AppLanguage, CuyaxRoute, ThemeMode } from '../types/cuyax';

interface AppShellProps {
  activeRoute: CuyaxRoute;
  onNavigate: (route: CuyaxRoute) => void;
  copy: CuyaxCopy;
  language: AppLanguage;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  route: CuyaxRoute;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'home', icon: Home },
  { route: 'downloads', icon: Download },
  { route: 'tools', icon: Wrench },
  { route: 'gallery', icon: FolderOpen },
  { route: 'settings', icon: Settings },
];

export function AppShell({
  activeRoute,
  onNavigate,
  copy,
  themeMode,
  onCycleTheme,
  children,
}: AppShellProps) {
  const themeLabel =
    themeMode === 'system'
      ? copy.settings.themeSystem
      : themeMode === 'dark'
        ? copy.settings.themeDark
        : copy.settings.themeLight;

  return (
    <div className="min-h-screen bg-white text-zinc-950 transition-colors duration-150 dark:bg-zinc-950 dark:text-zinc-50 md:flex">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-zinc-200 md:bg-zinc-50/70 dark:md:border-zinc-800 dark:md:bg-zinc-900/50">
        <div className="flex h-16 items-center border-b border-zinc-200 px-6 dark:border-zinc-800">
          <span className="font-display text-lg font-extrabold tracking-tight text-zinc-950 whitespace-nowrap dark:text-white">
            CUYAX
          </span>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 space-y-1 p-4">
          {NAV_ITEMS.map(({ route, icon: Icon }) => {
            const label = copy.nav[route];
            const isActive = activeRoute === route;
            return (
              <button
                key={route}
                type="button"
                onClick={() => onNavigate(route)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600 ${
                  isActive
                    ? 'bg-pink-600 text-white dark:bg-pink-500 dark:text-zinc-950'
                    : 'text-zinc-700 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onCycleTheme}
            className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:border-pink-400 hover:text-zinc-950 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-pink-500 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600"
          >
            <span>{copy.settings.appearanceTitle}</span>
            <span className="text-pink-600 dark:text-pink-400">{themeLabel}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header (h-12 = 48px) */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden">
        <span className="font-display text-base font-extrabold tracking-tight text-zinc-950 whitespace-nowrap dark:text-white">
          CUYAX
        </span>
        <button
          type="button"
          onClick={onCycleTheme}
          className="min-h-[44px] px-2 text-xs font-medium text-pink-600 whitespace-nowrap dark:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
        >
          {themeLabel}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pb-20 md:pb-12">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (h-16 = 64px; header+footer <= 13.3% of 844px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 items-center border-t border-zinc-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden"
      >
        {NAV_ITEMS.map(({ route, icon: Icon }) => {
          const label = copy.nav[route];
          const isActive = activeRoute === route;
          return (
            <button
              key={route}
              type="button"
              onClick={() => onNavigate(route)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 transition-colors focus-visible:outline-2 focus-visible:outline-pink-600 ${
                isActive
                  ? 'text-pink-600 dark:text-pink-400'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate text-[11px] font-medium whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
