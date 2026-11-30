import { HistoryMediaType } from '../types/cuyax';

const VIDEO_EXTS = ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v', '.flv', '.ts', '.m3u8', '.mpd'];
const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp', '.svg', '.heic'];
const AUDIO_EXTS = ['.mp3', '.m4a', '.aac', '.flac', '.ogg', '.opus', '.wav', '.wma'];
const DOC_EXTS = ['.pdf', '.json', '.txt', '.csv', '.md', '.xml', '.zip', '.rar', '.7z', '.epub', '.doc', '.docx'];

export const MediaTypeDetector = {
  infer(sourceUrl: string, platformName = ''): HistoryMediaType {
    const cleanUrl = sourceUrl.trim().toLowerCase().split('#')[0].split('?')[0];

    if (VIDEO_EXTS.some((ext) => cleanUrl.endsWith(ext))) return 'VIDEO';
    if (IMAGE_EXTS.some((ext) => cleanUrl.endsWith(ext))) return 'IMAGE';
    if (AUDIO_EXTS.some((ext) => cleanUrl.endsWith(ext))) return 'AUDIO';
    if (DOC_EXTS.some((ext) => cleanUrl.endsWith(ext))) return 'DOCUMENT';

    if (
      cleanUrl.includes('/video/') ||
      cleanUrl.includes('/videos/') ||
      cleanUrl.includes('/reel/') ||
      cleanUrl.includes('/reels/') ||
      cleanUrl.includes('/shorts/') ||
      cleanUrl.includes('/watch') ||
      cleanUrl.includes('/clip/')
    ) {
      return 'VIDEO';
    }

    if (
      cleanUrl.includes('/photo/') ||
      cleanUrl.includes('/photos/') ||
      cleanUrl.includes('/image/') ||
      cleanUrl.includes('/images/') ||
      cleanUrl.includes('/artworks/') ||
      cleanUrl.includes('/pin/')
    ) {
      return 'IMAGE';
    }

    if (
      cleanUrl.includes('/track/') ||
      cleanUrl.includes('/album/') ||
      cleanUrl.includes('/playlist/') ||
      cleanUrl.includes('/audio/') ||
      cleanUrl.includes('/podcast/') ||
      cleanUrl.includes('/episode/')
    ) {
      return 'AUDIO';
    }

    const platform = platformName.trim().toLowerCase();
    if (
      platform.includes('tiktok') ||
      platform.includes('youtube') ||
      platform.includes('bilibili') ||
      platform.includes('douyin')
    ) {
      return 'VIDEO';
    }
    if (platform.includes('pixiv') || platform.includes('pinterest')) {
      return 'IMAGE';
    }
    if (
      platform.includes('spotify') ||
      platform.includes('apple music') ||
      platform.includes('bandcamp')
    ) {
      return 'AUDIO';
    }
    if (platform.includes('terabox')) {
      return 'DOCUMENT';
    }
    return 'LINK';
  },
};
