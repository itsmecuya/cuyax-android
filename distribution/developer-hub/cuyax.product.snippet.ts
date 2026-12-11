export interface CuyaxDeveloperHubProduct {
  id: string;
  name: string;
  version: string;
  versionCode: number;
  appId: string;
  license: string;
  platformsCount: number;
  releasesUrl: string;
  updateManifestUrl: string;
  whatsappChannelUrl: string;
}

export const CUYAX_PRODUCT: CuyaxDeveloperHubProduct = {
  id: "cuyax",
  name: "CUYAX Android Scraper Downloader",
  version: "1.0.0",
  versionCode: 35,
  appId: "com.cuyax.app",
  license: "GPL-3.0-or-later",
  platformsCount: 18,
  releasesUrl: "https://github.com/itsmecuya/CUYAX/releases/latest",
  updateManifestUrl: "https://raw.githubusercontent.com/itsmecuya/cuyax/main/latest.json",
  whatsappChannelUrl: "https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d",
};
