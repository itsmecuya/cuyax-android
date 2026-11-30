import { BatteryCharging, BatteryLow, ShieldCheck } from "lucide-react";
import type { BatteryPowerStatus } from "../../core/downloadPowerPolicy";

interface BatterySaverPreferenceSectionProps {
  batterySaverEnabled: boolean;
  powerStatus: BatteryPowerStatus;
  isBackgroundDownloadRestricted: boolean;
  isIndonesian: boolean;
  onToggleBatterySaver: (enabled: boolean) => void;
  onUpdateSimulatedPower: (updater: (prev: BatteryPowerStatus) => BatteryPowerStatus) => void;
}

export function BatterySaverPreferenceSection({
  batterySaverEnabled,
  powerStatus,
  isBackgroundDownloadRestricted,
  isIndonesian,
  onToggleBatterySaver,
  onUpdateSimulatedPower
}: BatterySaverPreferenceSectionProps) {
  const statusHeadline = (() => {
    if (!batterySaverEnabled) {
      return isIndonesian
        ? "Pembatasan Hemat Baterai dimatikan"
        : "Battery Saver restriction disabled";
    }
    if (isBackgroundDownloadRestricted) {
      return isIndonesian
        ? `Aktif membatasi unduhan standar (${powerStatus.batteryLevelPercent}% · baterai)`
        : `Actively pausing standard downloads (${powerStatus.batteryLevelPercent}% · on battery)`;
    }
    if (powerStatus.isCharging) {
      return isIndonesian
        ? `Perangkat sedang mengisi daya (${powerStatus.batteryLevelPercent}%) — unduhan berjalan normal`
        : `Charging (${powerStatus.batteryLevelPercent}%) — all downloads allowed`;
    }
    return isIndonesian
      ? `Siaga (${powerStatus.batteryLevelPercent}%) — akan menjeda jika Hemat Baterai sistem aktif`
      : `Standby (${powerStatus.batteryLevelPercent}%) — pauses standard items when system Battery Saver activates`;
  })();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-zinc-950 dark:text-zinc-50">
            {isIndonesian ? "Hormati Hemat Baterai" : "Respect Battery Saver"}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {isIndonesian
              ? "Jeda otomatis unduhan standar saat Hemat Baterai aktif dan perangkat tidak mengisi daya."
              : "Automatically pause standard queued transfers when Battery Saver is active off charger."}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={batterySaverEnabled}
          onClick={() => onToggleBatterySaver(!batterySaverEnabled)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            batterySaverEnabled
              ? "bg-[#DB2777] dark:bg-[#F472B6]"
              : "bg-zinc-300 dark:bg-zinc-700"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              batterySaverEnabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Live Power Policy Card */}
      <div
        className={`rounded-xl border p-3.5 space-y-2.5 ${
          isBackgroundDownloadRestricted
            ? "border-[#B45309]/40 dark:border-[#FBBF24]/40 bg-[#FEF3C7]/60 dark:bg-[#451A03]/50"
            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B]"
        }`}
      >
        <div className="flex items-center gap-2">
          {isBackgroundDownloadRestricted ? (
            <BatteryLow className="h-4 w-4 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
          ) : powerStatus.isCharging ? (
            <BatteryCharging className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
          ) : (
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#DB2777] dark:text-[#F472B6]" />
          )}
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {statusHeadline}
          </span>
        </div>

        {/* Interactive power state toggles for browser testing */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              onUpdateSimulatedPower((prev) => ({
                ...prev,
                isSystemBatterySaver: !prev.isSystemBatterySaver,
                batteryLevelPercent: !prev.isSystemBatterySaver
                  ? Math.min(prev.batteryLevelPercent, 18)
                  : prev.batteryLevelPercent
              }))
            }
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              powerStatus.isSystemBatterySaver
                ? "border-[#B45309]/40 dark:border-[#FBBF24]/40 bg-[#FEF3C7] dark:bg-[#451A03] text-[#92400E] dark:text-[#FDE68A]"
                : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111114] text-zinc-700 dark:text-zinc-300"
            }`}
          >
            {isIndonesian ? "Hemat Baterai Sistem:" : "System Saver:"}{" "}
            {powerStatus.isSystemBatterySaver ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSimulatedPower((prev) => ({
                ...prev,
                isCharging: !prev.isCharging
              }))
            }
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              powerStatus.isCharging
                ? "border-[#15803D]/40 dark:border-[#4ADE80]/40 bg-[#DCFCE7] dark:bg-[#052E16] text-[#15803D] dark:text-[#4ADE80]"
                : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111114] text-zinc-700 dark:text-zinc-300"
            }`}
          >
            {isIndonesian ? "Pengisi Daya:" : "Charging:"}{" "}
            {powerStatus.isCharging ? "YES" : "NO"}
          </button>
        </div>
      </div>
    </div>
  );
}
