import { useState } from 'react';
import { FILENAME_TEMPLATES, formatFilenameTemplate } from '../core/filenameTemplate';
import type { CuyaxCopy } from '../core/i18n';
import type { AppLanguage, CuyaxPreferences, ThemeMode } from '../types/cuyax';
import { ProjectBlueprintModal } from './ProjectBlueprintModal';

interface SettingsScreenProps {
  copy: CuyaxCopy;
  preferences: CuyaxPreferences;
  onThemeChange: (mode: ThemeMode) => void;
  onLanguageChange: (language: AppLanguage) => void;
  onDirectoryChange: (dir: string) => void;
  onTemplateChange: (template: string) => void;
  onWifiOnlyChange: (enabled: boolean) => void;
  onClipboardChange: (enabled: boolean) => void;
  onConcurrentChange: (limit: number) => void;
  onResetPreferences: () => void;
}

const FOLDER_OPTIONS = ['Download/CUYAX', 'Movies/CUYAX', 'Music/CUYAX', 'Documents/CUYAX'];

export function SettingsScreen({
  copy,
  preferences,
  onThemeChange,
  onLanguageChange,
  onDirectoryChange,
  onTemplateChange,
  onWifiOnlyChange,
  onClipboardChange,
  onConcurrentChange,
  onResetPreferences,
}: SettingsScreenProps) {
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const previewFilename = formatFilenameTemplate(preferences.filenameTemplate, {
    title: 'Sample Media Clip',
    platform: 'tiktok',
    quality: '1080p',
    id: '741290',
    date: '2026-11-30',
    ext: 'mp4',
  });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
          {copy.settings.title}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{copy.settings.subtitle}</p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Appearance */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {copy.settings.appearanceTitle}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ['system', copy.settings.themeSystem],
                ['light', copy.settings.themeLight],
                ['dark', copy.settings.themeDark],
              ] as Array<[ThemeMode, string]>
            ).map(([mode, label]) => {
              const active = preferences.themeMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onThemeChange(mode)}
                  className={`min-h-[42px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                    active
                      ? 'border-pink-600 bg-pink-600 text-white dark:border-pink-500 dark:bg-pink-500 dark:text-zinc-950'
                      : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Language */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {copy.settings.languageTitle}
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ['en', 'English'],
                ['id', 'Bahasa Indonesia'],
              ] as Array<[AppLanguage, string]>
            ).map(([lang, label]) => {
              const active = preferences.language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onLanguageChange(lang)}
                  className={`min-h-[42px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-pink-600 ${
                    active
                      ? 'border-pink-600 bg-pink-600 text-white dark:border-pink-500 dark:bg-pink-500 dark:text-zinc-950'
                      : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-600'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Storage & Filename Template */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {copy.settings.storageTitle}
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="cuyax-folder-select"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                {copy.settings.downloadFolderLabel}
              </label>
              <select
                id="cuyax-folder-select"
                value={preferences.downloadDirectory}
                onChange={(e) => onDirectoryChange(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus:border-pink-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {FOLDER_OPTIONS.map((folder) => (
                  <option key={folder} value={folder}>
                    {folder}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cuyax-template-select"
                className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                {copy.settings.filenameTemplateLabel}
              </label>
              <select
                id="cuyax-template-select"
                value={preferences.filenameTemplate}
                onChange={(e) => onTemplateChange(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-300 bg-white px-3 font-mono text-xs text-zinc-900 focus:border-pink-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {FILENAME_TEMPLATES.map((tpl) => (
                  <option key={tpl} value={tpl}>
                    {tpl}
                  </option>
                ))}
              </select>
            </div>

            <div className="border-t border-zinc-100 pt-3 dark:border-zinc-800">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {copy.settings.filenamePreviewLabel}
              </p>
              <p
                data-testid="filename-preview"
                className="mt-1 truncate font-mono text-xs font-medium text-pink-600 dark:text-pink-400"
              >
                {preferences.downloadDirectory}/{previewFilename}
              </p>
            </div>
          </div>
        </section>

        {/* Download Preferences */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {copy.settings.preferencesTitle}
          </h2>

          <div className="mt-4 space-y-4">
            <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {copy.settings.wifiOnlyLabel}
                </span>
                <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                  {copy.settings.wifiOnlyDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.wifiOnly}
                onChange={(e) => onWifiOnlyChange(e.target.checked)}
                className="mt-1 h-5 w-5 accent-pink-600"
              />
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-4">
              <div>
                <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {copy.settings.clipboardLabel}
                </span>
                <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                  {copy.settings.clipboardDesc}
                </span>
              </div>
              <input
                type="checkbox"
                checked={preferences.clipboardDetection}
                onChange={(e) => onClipboardChange(e.target.checked)}
                className="mt-1 h-5 w-5 accent-pink-600"
              />
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              <label
                htmlFor="cuyax-concurrent-select"
                className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
              >
                {copy.settings.concurrentLabel}
              </label>
              <select
                id="cuyax-concurrent-select"
                value={preferences.maxConcurrentDownloads}
                onChange={(e) => onConcurrentChange(Number(e.target.value))}
                className="min-h-[40px] rounded-xl border border-zinc-300 bg-white px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-pink-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </div>
          </div>
        </section>

        {/* Privacy & Reset */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {copy.settings.privacyTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {copy.settings.privacyBody}
          </p>
          <button
            type="button"
            onClick={onResetPreferences}
            className="mt-4 min-h-[42px] rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-pink-500 hover:text-pink-600 whitespace-nowrap dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-pink-400 dark:hover:text-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
          >
            {copy.settings.resetPrefs}
          </button>
        </section>

        {/* About CUYAX */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <h2 className="font-display text-base font-semibold text-zinc-950 dark:text-white">
            {copy.settings.aboutTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {copy.settings.aboutBody}
          </p>
          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            className="mt-4 min-h-[42px] rounded-xl bg-pink-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pink-700 whitespace-nowrap dark:bg-pink-500 dark:text-zinc-950 dark:hover:bg-pink-400 focus-visible:outline-2 focus-visible:outline-pink-600"
          >
            {copy.settings.inspectProjectBtn}
          </button>
        </section>
      </div>

      <ProjectBlueprintModal open={inspectorOpen} onClose={() => setInspectorOpen(false)} />
    </div>
  );
}
