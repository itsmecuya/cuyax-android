import { BatteryPowerStatus } from '../types/cuyax';

export const DownloadPowerPolicy = {
  shouldRestrictBackgroundDownloads(
    batterySaverEnabled: boolean,
    powerStatus: BatteryPowerStatus
  ): boolean {
    return (
      batterySaverEnabled &&
      powerStatus.isSystemBatterySaver &&
      !powerStatus.isCharging
    );
  },

  shouldRestrictDownload(
    batterySaverEnabled: boolean,
    powerStatus: BatteryPowerStatus,
    isHighPriority: boolean
  ): boolean {
    if (isHighPriority) return false;
    return this.shouldRestrictBackgroundDownloads(batterySaverEnabled, powerStatus);
  },
};
