import type { PlatformStatus } from "../core/models";

interface PlatformStatusBadgeProps {
  status: PlatformStatus;
  isIndonesian: boolean;
}

export function PlatformStatusBadge({ status, isIndonesian }: PlatformStatusBadgeProps) {
  const config: Record<
    PlatformStatus,
    { label: string; classes: string }
  > = {
    AVAILABLE: {
      label: isIndonesian ? "Tersedia" : "Available",
      classes:
        "bg-[#DCFCE7] text-[#15803D] dark:bg-[#052E16] dark:text-[#4ADE80]"
    },
    PARTIAL: {
      label: isIndonesian ? "Parsial" : "Partial",
      classes:
        "bg-[#FEF3C7] text-[#B45309] dark:bg-[#451A03] dark:text-[#FBBF24]"
    },
    EXPERIMENTAL: {
      label: isIndonesian ? "Eksperimental" : "Experimental",
      classes:
        "bg-[#FCE7F3] text-[#DB2777] dark:bg-[#500724] dark:text-[#F472B6]"
    },
    UNAVAILABLE: {
      label: isIndonesian ? "Tidak Tersedia" : "Unavailable",
      classes:
        "bg-[#FEE2E2] text-[#DC2626] dark:bg-[#450A0A] dark:text-[#F87171]"
    },
    NOT_IMPLEMENTED: {
      label: isIndonesian ? "Belum Tersedia" : "Not Implemented",
      classes:
        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
    }
  };

  const { label, classes } = config[status];

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold whitespace-nowrap shrink-0 ${classes}`}
    >
      {label}
    </span>
  );
}
