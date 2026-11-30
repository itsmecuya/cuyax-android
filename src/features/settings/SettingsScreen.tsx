import { useMemo, useState } from "react";
import { BookOpen, RotateCcw } from "lucide-react";
import { FilenameTemplate } from "../../core/filenameTemplate";
import type { AppLanguage, ThemeMode } from "../../core/models";
import { useCuyax } from "../../state/CuyaxContext";
import { BatterySaverPreferenceSection } from "./BatterySaverPreferenceSection";
import { ProjectBlueprintDialog } from "./ProjectBlueprintDialog";

export function SettingsScreen() {
  const {
    preferences,
    powerStatus,
    isBackgroundDownloadRestricted,
    setThemeMode,
    setLanguage,
    setDownloadDirectory,
    setFilenameTemplate,
    setWifiOnly,
    setBatterySaverEnabled,
    setClipboardDetection,
    setMaxConcurrentDownloads,
    setSimulatedPowerStatus,
    resetPreferences
  } = useCuyax();

  const isId = preferences.language === "id";
  const [showBlueprint, setShowBlueprint] = useState(false);

  const previewFilename = useMemo(
    () =>
      FilenameTemplate.format(preferences.filenameTemplate, {
        title: "sample_reel",
        platform: "tiktok",
        quality: "1080p",
        id: "741290",
        date: "2026-04-01",
        ext: "mp4"
      }),
    [preferences.filenameTemplate]
  );

  const themeOptions: { value: ThemeMode; labelEn: string; labelId: string }[] = [
    { value: "SYSTEM", labelEn: "System", labelId: "Sistem" },
    { value: "LIGHT", labelEn: "Light", labelId: "Terang" },
    { value: "DARK", labelEn: "Dark", labelId: "Gelap" }
  ];

  const languageOptions: { value: AppLanguage; label: string }[] = [
    { value: "en", label: "English" },
    { value: "id", label: "Bahasa Indonesia" }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          {isId ? "Pengaturan" : "Settings"}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {isId
            ? "Sesuaikan tema, bahasa, templat penamaan berkas, kebijakan baterai, dan batas unduhan bersamaan."
            : "Configure appearance, language, filename templates, battery saver rules, and concurrency."}
        </p>
      </div>

      {/* Appearance & Language */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-5">
        <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
          {isId ? "Tampilan & Bahasa" : "Appearance & Language"}
        </h2>

        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {isId ? "Mode Tema" : "Theme Mode"}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map((opt) => {
              const active = preferences.themeMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setThemeMode(opt.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {isId ? opt.labelId : opt.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {isId ? "Bahasa Antarmuka" : "Interface Language"}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {languageOptions.map((opt) => {
              const active = preferences.language === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLanguage(opt.value)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Storage & Filename Template */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
          {isId ? "Penyimpanan & Penamaan Berkas" : "Storage & Filename Naming"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="settings-folder-select"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              {isId ? "Lokasi Unduhan Preferensi" : "Preferred Download Folder"}
            </label>
            <select
              id="settings-folder-select"
              value={preferences.downloadDirectory}
              onChange={(e) => setDownloadDirectory(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-3 py-2.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:border-[#DB2777] dark:focus:border-[#F472B6] focus:outline-none"
            >
              {FilenameTemplate.folderOptions.map((folder) => (
                <option key={folder} value={folder}>
                  {folder}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="settings-template-select"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              {isId ? "Templat Nama Berkas" : "Filename Template"}
            </label>
            <select
              id="settings-template-select"
              value={preferences.filenameTemplate}
              onChange={(e) => setFilenameTemplate(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-3 py-2.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:border-[#DB2777] dark:focus:border-[#F472B6] focus:outline-none"
            >
              {FilenameTemplate.templates.map((tpl) => (
                <option key={tpl} value={tpl}>
                  {tpl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-3.5 py-2.5 space-y-1">
          <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            {isId ? "Contoh Hasil Keluaran" : "Example Output"}
          </div>
          <div className="font-mono text-xs text-zinc-900 dark:text-zinc-100 break-all">
            {preferences.downloadDirectory}/{previewFilename}
          </div>
        </div>
      </section>

      {/* Network, Battery & Queue Controls */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-5">
        <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
          {isId ? "Kebijakan Transfer & Baterai" : "Transfer & Battery Policy"}
        </h2>

        {/* Wi-Fi only */}
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
              {isId ? "Hanya Wi-Fi (Preferensi)" : "Wi-Fi Only (Preference)"}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Menandai preferensi agar unduhan besar menghindari jaringan seluler."
                : "Mark preference to avoid metered cellular connections for queued transfers."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.wifiOnly}
            onClick={() => setWifiOnly(!preferences.wifiOnly)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              preferences.wifiOnly
                ? "bg-[#DB2777] dark:bg-[#F472B6]"
                : "bg-zinc-300 dark:bg-zinc-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                preferences.wifiOnly ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
          <BatterySaverPreferenceSection
            batterySaverEnabled={preferences.batterySaverEnabled}
            powerStatus={powerStatus}
            isBackgroundDownloadRestricted={isBackgroundDownloadRestricted}
            isIndonesian={isId}
            onToggleBatterySaver={setBatterySaverEnabled}
            onUpdateSimulatedPower={setSimulatedPowerStatus}
          />
        </div>

        {/* Clipboard link detection */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
              {isId ? "Deteksi tautan papan klip" : "Clipboard link detection"}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Aktifkan penempelan cepat URL media di Beranda."
                : "Enable quick media link intake from clipboard paste actions."}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.clipboardDetection}
            onClick={() => setClipboardDetection(!preferences.clipboardDetection)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              preferences.clipboardDetection
                ? "bg-[#DB2777] dark:bg-[#F472B6]"
                : "bg-zinc-300 dark:bg-zinc-700"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                preferences.clipboardDetection ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Concurrent downloads */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
              {isId ? "Unduhan Bersamaan Maksimum" : "Max Concurrent Downloads"}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isId
                ? "Batasi jumlah aliran transfer HTTP paralel."
                : "Limit the number of parallel HTTP transfer streams."}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5">
            {[1, 2, 3].map((count) => {
              const active = preferences.maxConcurrentDownloads === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setMaxConcurrentDownloads(count)}
                  className={`h-9 w-9 rounded-xl border font-mono text-xs font-bold transition-colors ${
                    active
                      ? "border-[#DB2777] dark:border-[#F472B6] bg-[#FCE7F3] dark:bg-[#500724] text-[#9D174D] dark:text-[#FBCFE8]"
                      : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* About & Reset */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              {isId ? "Tentang CUYAX" : "About CUYAX"}
            </h2>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              CUYAX v0.1.0-alpha · React + TypeScript + Express
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBlueprint(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {isId ? "Tinjau Proyek & Tata Kelola" : "Inspect Project & Governance"}
              </span>
            </button>

            <button
              type="button"
              onClick={resetPreferences}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-[#DC2626] dark:text-[#F87171] hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isId ? "Atur Ulang Preferensi" : "Reset Preferences"}</span>
            </button>
          </div>
        </div>
      </section>

      {showBlueprint && (
        <ProjectBlueprintDialog
          isIndonesian={isId}
          onClose={() => setShowBlueprint(false)}
        />
      )}
    </div>
  );
}
