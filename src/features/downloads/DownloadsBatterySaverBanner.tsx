import { BatteryWarning } from "lucide-react";

interface DownloadsBatterySaverBannerProps {
  batteryLevelPercent: number;
  highPriorityQueueCount: number;
  isIndonesian: boolean;
}

export function DownloadsBatterySaverBanner({
  batteryLevelPercent,
  highPriorityQueueCount,
  isIndonesian
}: DownloadsBatterySaverBannerProps) {
  return (
    <div className="rounded-xl border border-[#B45309]/40 dark:border-[#FBBF24]/40 bg-[#FEF3C7]/70 dark:bg-[#451A03]/60 px-4 py-3 flex items-start gap-3">
      <BatteryWarning className="h-5 w-5 shrink-0 text-[#B45309] dark:text-[#FBBF24] mt-0.5" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-sm font-semibold text-[#92400E] dark:text-[#FDE68A]">
          {isIndonesian
            ? "Hemat Baterai aktif — unduhan standar dijeda"
            : "Battery Saver active — standard downloads paused"}
        </div>
        <p className="text-xs text-[#92400E]/90 dark:text-[#FDE68A]/85 leading-relaxed">
          {isIndonesian
            ? `Baterai ${batteryLevelPercent}% dan tidak sedang diisi daya. Unduhan standar menunggu pengisi daya atau Hemat Baterai mati.${
                highPriorityQueueCount > 0
                  ? ` ${highPriorityQueueCount} unduhan prioritas tinggi tetap berjalan.`
                  : ""
              }`
            : `Battery at ${batteryLevelPercent}% on battery power. Standard queued items wait for charging or Battery Saver off.${
                highPriorityQueueCount > 0
                  ? ` ${highPriorityQueueCount} high-priority item${highPriorityQueueCount === 1 ? "" : "s"} bypass restriction.`
                  : ""
              }`}
        </p>
      </div>
    </div>
  );
}
