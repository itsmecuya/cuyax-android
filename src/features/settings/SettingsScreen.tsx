import { useMemo, useState } from 'react';
import { BookOpen, RotateCcw, ShieldCheck } from 'lucide-react';
import { FilenameTemplate } from '../../core/filenameTemplate';
import { useCuyax } from '../../state/CuyaxContext';
import { AppLanguage, ThemeMode } from '../../types/cuyax';
import { BatterySaverPreferenceSection } from './BatterySaverPreferenceSection';
import { ProjectBlueprintDialog } from './ProjectBlueprintDialog';

export function SettingsScreen() {
  const {
    preferences,
    setThemeMode,
    setLanguage,
    setDownloadDirectory,
    setFilenameTemplate,
    setWifiOnly,
    setBatterySaverEnabled,
    setClipboardDetection,
    setMaxConcurrentDownloads,
    resetPreferences,
    powerStatus,
    refreshPowerStatus,
  } = useCuyax();

  const isId = preferences.language === 'id';
  const [showBlueprint, setShowBlueprint] = useState(false);

  const exampleOutput = useMemo(
    () =>
      FilenameTemplate.format(preferences.filenameTemplate, {
        title: 'sunset_city_walk',
        platform: 'tiktok',
        quality: '1080p',
        id: '741290',
        date: '2026-11-30',
        ext: 'mp4',
      }),
    [preferences.filenameTemplate]
  );

  const themeOptions: { id: ThemeMode; labelEn: string; labelId: string }[] = [
    { id: 'SYSTEM', labelEn: 'System', labelId: 'Sistem' },
    { id: 'LIGHT', labelEn: 'Light', labelId: 'Terang' },
    { id: 'DARK', labelEn: 'Dark', labelId: 'Gelap' },
  ];

  const langOptions: { id: AppLanguage; label: string }[] = [
    { id: 'en', label: 'English' },
    { id: 'id', label: 'Bahasa Indonesia' },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#09090B] dark:text-[#FAFAFA]">
          {isId ? 'Pengaturan' : 'Settings'}
        </h1>
        <p className="text-sm text-[#52525B] dark:text-[#A1A1AA]">
          {isId
            ? 'Preferensi tema, bahasa, penamaan berkas, dan kebijakan daya tersimpan secara lokal.'
            : 'Theme, language, filename formatting, and power preferences stored locally in your browser.'}
        </p>
      </header>

      {/* Appearance & Language */}
      <section className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-5 space-y-5">
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Tampilan Tema' : 'Appearance'}
          </p>
          <div className="flex flex-wrap gap-2">
            {themeOptions.map((opt) => {
              const active = preferences.themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemeMode(opt.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                      : 'border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]'
                  }`}
                >
                  {isId ? opt.labelId : opt.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2.5">
          <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Bahasa Antarmuka' : 'Language'}
          </p>
          <div className="flex flex-wrap gap-2">
            {langOptions.map((opt) => {
              const active = preferences.language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                      : 'border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:text-[#09090B] dark:hover:text-[#FAFAFA]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Download Location & Filenames */}
      <section className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-5 space-y-5">
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Folder Target Unduhan' : 'Target Folder'}
          </p>
          <div className="flex flex-wrap gap-2">
            {FilenameTemplate.folderOptions.map((folder) => {
              const active = preferences.downloadDirectory === folder;
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setDownloadDirectory(folder)}
                  className={`px-3.5 py-2 rounded-xl font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FCE7F3] text-[#831843] border border-[#F472B6] dark:bg-[#500724] dark:text-[#FBCFE8] dark:border-[#DB2777]'
                      : 'border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  {folder}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-3">
          <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Templat Nama Berkas' : 'Filename Template'}
          </p>
          <div className="flex flex-wrap gap-2">
            {FilenameTemplate.templates.map((tpl) => {
              const active = preferences.filenameTemplate === tpl;
              return (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setFilenameTemplate(tpl)}
                  className={`px-3 py-2 rounded-xl font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                      : 'border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  {tpl}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] px-3.5 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52525B] dark:text-[#A1A1AA]">
              {isId ? 'Contoh Hasil' : 'Example Output'}
            </p>
            <p className="font-mono text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] mt-0.5 break-all">
              {preferences.downloadDirectory}/{exampleOutput}
            </p>
          </div>
        </div>
      </section>

      {/* Download Preferences */}
      <section className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-5 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Unduh hanya melalui Wi-Fi' : 'Wi-Fi only downloads'}
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {isId
                ? 'Preferensi jaringan untuk tugas latar belakang.'
                : 'Prefer unmetered Wi-Fi connections for queued transfers.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.wifiOnly}
            onClick={() => setWifiOnly(!preferences.wifiOnly)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              preferences.wifiOnly ? 'bg-[#DB2777] dark:bg-[#F472B6]' : 'bg-[#E4E4E7] dark:bg-[#27272A]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#09090B] transition ${
                preferences.wifiOnly ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A]">
          <BatterySaverPreferenceSection
            language={preferences.language}
            batterySaverEnabled={preferences.batterySaverEnabled}
            powerStatus={powerStatus}
            onToggleBatterySaver={setBatterySaverEnabled}
            onRefreshStatus={refreshPowerStatus}
          />
        </div>

        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Deteksi Tautan Clipboard' : 'Clipboard link detection'}
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {isId
                ? 'Langsung periksa URL setelah tombol Tempel diklik di Beranda.'
                : 'Automatically inspect URLs immediately after clicking Paste on Home.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.clipboardDetection}
            onClick={() => setClipboardDetection(!preferences.clipboardDetection)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              preferences.clipboardDetection
                ? 'bg-[#DB2777] dark:bg-[#F472B6]'
                : 'bg-[#E4E4E7] dark:bg-[#27272A]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#09090B] transition ${
                preferences.clipboardDetection ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Unduhan Bersamaan Maksimal' : 'Concurrent downloads'}
            </p>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
              {isId
                ? 'Jumlah pekerja stream HTTP yang berjalan paralel.'
                : 'Maximum parallel HTTP download streams.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((num) => {
              const active = preferences.maxConcurrentDownloads === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setMaxConcurrentDownloads(num)}
                  className={`w-10 h-9 rounded-xl font-mono tabular-nums text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#DB2777] dark:bg-[#F472B6] text-white dark:text-[#09090B]'
                      : 'border border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Privacy & Governance */}
      <section className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#DB2777] dark:text-[#F472B6] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-sm font-bold text-[#09090B] dark:text-[#FAFAFA]">
              {isId ? 'Kebijakan Privasi & Tanpa Biaya' : 'Privacy & Zero-Cost Policy'}
            </h2>
            <p className="text-xs text-[#52525B] dark:text-[#A1A1AA] leading-relaxed">
              {isId
                ? 'CUYAX berjalan independen tanpa akun berbayar, pelacak pihak ketiga, atau pembypass DRM/login privat.'
                : 'CUYAX operates independently with zero paid subscriptions, zero tracking analytics, and never bypasses DRM or private login walls.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setShowBlueprint(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#09090B] dark:text-[#FAFAFA] hover:border-[#DB2777] whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#DB2777] dark:text-[#F472B6]" />
            <span>
              {isId ? 'Inspeksi Proyek & Tata Kelola' : 'Inspect Project & Governance'}
            </span>
          </button>

          <button
            type="button"
            onClick={resetPreferences}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111114] text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA] hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isId ? 'Setel Ulang Preferensi' : 'Reset Preferences'}</span>
          </button>
        </div>
      </section>

      {showBlueprint && (
        <ProjectBlueprintDialog
          language={preferences.language}
          onClose={() => setShowBlueprint(false)}
        />
      )}
    </div>
  );
}
