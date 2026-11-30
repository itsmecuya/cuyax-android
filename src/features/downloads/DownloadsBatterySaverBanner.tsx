import { BatteryWarning, ShieldCheck } from 'lucide-react';
import { AppLanguage } from '../../types/cuyax';

interface DownloadsBatterySaverBannerProps {
  language: AppLanguage;
  batteryPercent: number;
  highPriorityQueueCount: number;
}

export function DownloadsBatterySaverBanner({
  language,
  batteryPercent,
  highPriorityQueueCount,
}: DownloadsBatterySaverBannerProps) {
  const isId = language === 'id';

  return (
    <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <BatteryWarning className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs">
          <p className="font-display text-sm font-bold text-amber-900 dark:text-amber-200">
            {isId
              ? 'Hemat Baterai Aktif — Unduhan latar belakang dibatasi'
              : 'Battery Saver Active — Background downloads restricted'}
          </p>
          <p className="text-amber-800 dark:text-amber-300">
            {isId
              ? `Baterai perangkat ${batteryPercent}% tanpa pengisi daya. Unduhan prioritas normal dijeda kecuali ditandai Prioritas Tinggi.`
              : `Device battery is at ${batteryPercent}% on battery power. Standard queue items stay paused unless marked High Priority.`}
          </p>
        </div>
      </div>

      {highPriorityQueueCount > 0 && (
        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-semibold text-amber-900 dark:text-amber-200 shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#DB2777] dark:text-[#F472B6]" />
          <span>
            {highPriorityQueueCount}{' '}
            {isId ? 'prioritas tinggi aktif' : 'high-priority bypass'}
          </span>
        </span>
      )}
    </div>
  );
}
