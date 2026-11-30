import { BatteryCharging, BatteryLow, BatteryMedium } from 'lucide-react';
import { AppLanguage, BatteryPowerStatus } from '../../types/cuyax';

interface BatterySaverPreferenceSectionProps {
  language: AppLanguage;
  batterySaverEnabled: boolean;
  powerStatus: BatteryPowerStatus;
  onToggleBatterySaver: (enabled: boolean) => void;
  onRefreshStatus: () => void;
}

export function BatterySaverPreferenceSection({
  language,
  batterySaverEnabled,
  powerStatus,
  onToggleBatterySaver,
  onRefreshStatus,
}: BatterySaverPreferenceSectionProps) {
  const isId = language === 'id';

  const activeRestricted =
    batterySaverEnabled && powerStatus.isSystemBatterySaver && !powerStatus.isCharging;

  const statusLabel = !batterySaverEnabled
    ? isId
      ? 'Nonaktif'
      : 'Off'
    : activeRestricted
      ? isId
        ? 'Aktif (Membatasi)'
        : 'Active'
      : powerStatus.isCharging
        ? isId
          ? 'Mengisi Daya'
          : 'Charging'
        : isId
          ? 'Siaga'
          : 'Standby';

  const Icon = powerStatus.isCharging
    ? BatteryCharging
    : activeRestricted
      ? BatteryLow
      : BatteryMedium;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#09090B] dark:text-[#FAFAFA]">
            {isId ? 'Hemat Baterai untuk Unduhan' : 'Battery Saver Download Policy'}
          </p>
          <p className="text-xs text-[#52525B] dark:text-[#A1A1AA]">
            {isId
              ? 'Jeda unduhan latar belakang normal saat baterai rendah dan tidak mengisi daya.'
              : 'Pause standard background transfers when battery is low and unplugged.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={batterySaverEnabled}
          onClick={() => onToggleBatterySaver(!batterySaverEnabled)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            batterySaverEnabled ? 'bg-[#DB2777] dark:bg-[#F472B6]' : 'bg-[#E4E4E7] dark:bg-[#27272A]'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#09090B] transition ${
              batterySaverEnabled ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5]/75 dark:bg-[#18181B]/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
          <span className="font-semibold text-[#09090B] dark:text-[#FAFAFA]">{statusLabel}</span>
          <span className="font-mono tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
            · {powerStatus.batteryLevelPercent}%
          </span>
        </div>

        <button
          type="button"
          onClick={onRefreshStatus}
          className="font-semibold text-[#DB2777] dark:text-[#F472B6] hover:underline"
        >
          {isId ? 'Segarkan Status' : 'Refresh'}
        </button>
      </div>
    </div>
  );
}
