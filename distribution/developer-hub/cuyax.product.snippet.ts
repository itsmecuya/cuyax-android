/**
 * ITSME CUYA Developer Hub — Drop-in Integration Snippet for CUYAX
 * Benchmark quality modeled after CUYARA Core (`src/data/products.ts`,
 * `src/data/changelog.ts`, and `src/data/documentation.ts` in
 * `itsmecuya/itsme-cuya-developer-hub`).
 *
 * IMPORTANT INVARIANT (`src/utils/catalog.ts`):
 * - While no signed public APK is uploaded to `itsmecuya/CUYAX/releases`,
 *   keep `status: 'in_development'`, `downloadUrl: null`, `githubReleaseUrl: null`,
 *   and `githubRepo: null`.
 * - Once the signed v1.0.0 APK + SHA256SUMS.txt + screenshots are published on
 *   `itsmecuya/CUYAX`, promote using `CUYAX_PRODUCT_RELEASE_TEMPLATE` with the
 *   real `apkSize`, `sha256Checksum`, `releaseDate`, and `screenshots`.
 */

export type ProductStatus = 'released' | 'in_development';
export type ProductLifecycleStage = 'stable' | 'beta' | 'development';
export type ProductSupportStatus = 'active' | 'maintenance' | 'internal-only';
export type DocSectionKey =
  | 'getting-started'
  | 'installation'
  | 'setup-guide'
  | 'user-guide'
  | 'features'
  | 'faq'
  | 'troubleshooting'
  | 'release-notes';

export interface CuyaxDeveloperHubProduct {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  status: ProductStatus;
  lifecycleStage: ProductLifecycleStage;
  platform: 'Android';
  category: string;
  featured: boolean;
  recentlyUpdated: boolean;
  githubRepo: string | null;
  logo: {
    assetUrl: string | null;
    monogram: string;
    recommendedPath: string;
    variant: 'square' | 'wide';
  };
  features: string[];
  screenshots: {
    id: string;
    src: string;
    alt: string;
    caption: string;
    aspectRatio?: string;
  }[];
  version: string | null;
  versionCode: number | null;
  apkSize: string | null;
  architecture: string | null;
  minAndroidVersion: string | null;
  packageName: string | null;
  sha256Checksum: string | null;
  checksumUrl?: string | null;
  updatedAt: string | null;
  releaseDate: string | null;
  releaseNotes: string | null;
  repositoryUrl: string | null;
  downloadUrl: string | null;
  githubReleaseUrl: string | null;
  documentationSlug: string;
  supportStatus: ProductSupportStatus;
  ecosystemRole: string;
  relatedProductIds: string[];
  compatibilityNotes: string;
  roadmapNote: string;
  versionHistory: {
    version: string;
    versionCode: number;
    releaseDate: string;
    summary: string;
    architecture: string;
    apkSize: string;
    downloadUrl: string;
    githubReleaseUrl: string;
  }[];
  releaseSync?: {
    source: 'baseline';
    syncedAt: string | null;
  };
}

const CUYAX_RAW_BASE = 'https://raw.githubusercontent.com/itsmecuya/CUYAX/main';

export const CUYAX_VERIFIED_SCREENSHOTS: CuyaxDeveloperHubProduct['screenshots'] = [
  {
    id: 'cuyax-splash-theme',
    src: `${CUYAX_RAW_BASE}/screenshots/01-splash-and-theme.png`,
    alt: 'CUYAX splash screen and adaptive Obsidian-Black & Electric Pink theme',
    caption: 'Splash & Adaptive Theme — Obsidian-Black & Electric Pink identity with system theme support.',
    aspectRatio: '9:16',
  },
  {
    id: 'cuyax-home-capture',
    src: `${CUYAX_RAW_BASE}/screenshots/02-home-capture-deck.png`,
    alt: 'CUYAX home direct capture deck with live 18-platform URL detection',
    caption: 'Direct Capture — Live 18-platform URL detection, Paste/Analyze controls, and Batch mode.',
    aspectRatio: '9:16',
  },
  {
    id: 'cuyax-download-queue',
    src: `${CUYAX_RAW_BASE}/screenshots/03-download-bubble-queue.png`,
    alt: 'CUYAX floating download bubble showing concurrent queue',
    caption: 'Download Queue — Persistent concurrent slots, priority promotion, and pause/cancel controls.',
    aspectRatio: '9:16',
  },
  {
    id: 'cuyax-settings-diagnostics',
    src: `${CUYAX_RAW_BASE}/screenshots/04-settings-and-diagnostics.png`,
    alt: 'CUYAX System Diagnostics view inside Settings',
    caption: 'System Diagnostics — Endpoint connectivity checks with automatic token and credential redaction.',
    aspectRatio: '9:16',
  },
  {
    id: 'cuyax-about-developer',
    src: `${CUYAX_RAW_BASE}/screenshots/05-about-developer-and-qris.png`,
    alt: 'CUYAX About Developer profile for Surya Alfarizky and QRIS donation card',
    caption: 'About Developer — Surya Alfarizky (@ITSME.CUYA) official channels and QRIS support card.',
    aspectRatio: '9:16',
  },
];

/**
 * Active pre-release catalog entry compliant with `validateProductCatalog`.
 */
export const CUYAX_PRODUCT_PRE_RELEASE: CuyaxDeveloperHubProduct = {
  id: 'cuyax',
  name: 'CUYAX',
  slug: 'cuyax',
  tagline:
    'Local-first Android media downloader across 18 platforms with queue scheduling, biometric vault, and verified updates.',
  description:
    'CUYAX (com.cuyax.app) is an Obsidian-Black & Electric Pink Android media downloader engineered by Surya Alfarizky (@itsme.cuya) under GPL-3.0-or-later. It supports single, batch, and Android Share Sheet capture across 18 platforms with a persistent concurrent download queue, Gallery/PDF tools, Privacy Lock (PIN + CryptoObject BiometricPrompt), and SHA-256 + certificate-pinned update verification. Public APK packages remain locked until signed release verification is finalized.',
  status: 'in_development',
  lifecycleStage: 'development',
  platform: 'Android',
  category: 'Media Utility',
  featured: false,
  recentlyUpdated: false,
  githubRepo: null,
  logo: {
    assetUrl: `${CUYAX_RAW_BASE}/assets/cuyax-mark.svg`,
    monogram: 'CX',
    recommendedPath: 'public/assets/logos/cuyax.png',
    variant: 'square',
  },
  features: [
    'Live URL detection across 18 platforms with single capture, Batch multi-URL mode, and Android Share Sheet Quick Save',
    'Persistent concurrent download queue (1-5 slots) with priority promotion, pause/resume/retry, duplicate URL prevention, and foreground Cancel notification',
    'Local History vault, Download/CUYAX Gallery scanner, built-in gesture media player, and offline PDF viewer/exporter',
    'Privacy Lock with local PIN and Android BiometricPrompt CryptoObject hardening, Incognito mode, and allowBackup="false"',
    'System Diagnostics probing 20 endpoints with automatic credential/token redaction and adaptive Obsidian Dark / Daylight Light themes across 11 languages',
    'Verified Android auto-updater consuming itsmecuya/CUYAX/main/latest.json with HTTPS host allowlist, SHA-256 check, and signing certificate pinning',
  ],
  screenshots: CUYAX_VERIFIED_SCREENSHOTS,
  version: null,
  versionCode: null,
  apkSize: null,
  architecture: 'arm64-v8a, armeabi-v7a, x86_64',
  minAndroidVersion: 'Android 7.0+ (minSdk 24, targetSdk 35)',
  packageName: 'com.cuyax.app',
  sha256Checksum: null,
  checksumUrl: null,
  updatedAt: null,
  releaseDate: null,
  releaseNotes: null,
  repositoryUrl: null,
  downloadUrl: null,
  githubReleaseUrl: null,
  documentationSlug: 'cuyax',
  supportStatus: 'internal-only',
  ecosystemRole: 'Local-First Multi-Platform Media Downloader',
  relatedProductIds: ['cuyara-core', 'cuyara-lite'],
  compatibilityNotes:
    'Android 7.0+ (minSdk 24, targetSdk 35) across arm64-v8a, armeabi-v7a, and x86_64. YouTube is under HTTP 403 maintenance and SoundCloud relies partially on HLS (.m3u8).',
  roadmapNote:
    'Public distribution docs, 5 verified UI screenshots, and Developer Hub metadata prepared; awaiting signed v1.0.0 APK and GPL-3.0 corresponding-source archive publication.',
  versionHistory: [],
};

/**
 * Post-release template: fill `apkSize`, `sha256Checksum`, `releaseDate`,
 * `updatedAt`, and `screenshots` ONLY after `CUYAX v1.0.0.apk` is signed and
 * published as a non-draft, non-prerelease tag on `itsmecuya/CUYAX/releases`.
 */
export function buildReleasedCuyaxProduct(release: {
  version: string;
  versionCode: number;
  apkSize: string;
  sha256Checksum: string;
  releaseDate: string;
  apkAssetFileName?: string;
  screenshots?: CuyaxDeveloperHubProduct['screenshots'];
}): CuyaxDeveloperHubProduct {
  const tag = `v${release.version}`;
  const assetName = encodeURIComponent(release.apkAssetFileName || `CUYAX v${release.version}.apk`);
  const downloadUrl = `https://github.com/itsmecuya/CUYAX/releases/download/${tag}/${assetName}`;
  const githubReleaseUrl = `https://github.com/itsmecuya/CUYAX/releases/tag/${tag}`;

  return {
    ...CUYAX_PRODUCT_PRE_RELEASE,
    status: 'released',
    lifecycleStage: 'stable',
    featured: true,
    recentlyUpdated: true,
    githubRepo: 'itsmecuya/CUYAX',
    screenshots: release.screenshots || CUYAX_VERIFIED_SCREENSHOTS,
    version: release.version,
    versionCode: release.versionCode,
    apkSize: release.apkSize,
    sha256Checksum: release.sha256Checksum,
    checksumUrl: `https://github.com/itsmecuya/CUYAX/releases/download/${tag}/SHA256SUMS.txt`,
    updatedAt: release.releaseDate,
    releaseDate: release.releaseDate,
    releaseNotes:
      'Initial public Android release of CUYAX (com.cuyax.app) featuring 18-platform URL detection, persistent concurrent download queue, Share Sheet Quick Save, Privacy Lock (PIN + CryptoObject BiometricPrompt), 20-endpoint redacted diagnostics, and SHA-256 + cert-pinned updates.',
    repositoryUrl: 'https://github.com/itsmecuya/CUYAX',
    downloadUrl,
    githubReleaseUrl,
    supportStatus: 'active',
    roadmapNote:
      'Stable Android media downloader track; incremental scraper updates and YouTube/SoundCloud maintenance follow via signed releases.',
    versionHistory: [
      {
        version: release.version,
        versionCode: release.versionCode,
        releaseDate: release.releaseDate,
        summary:
          'Initial public Android release with 18-platform capture, persistent queue scheduler, Gallery/History vault, and verified auto-updates.',
        architecture: 'arm64-v8a, armeabi-v7a, x86_64',
        apkSize: release.apkSize,
        downloadUrl,
        githubReleaseUrl,
      },
    ],
    releaseSync: {
      source: 'baseline',
      syncedAt: null,
    },
  };
}

export const CUYAX_PRODUCT = CUYAX_PRODUCT_PRE_RELEASE;

export const CUYAX_CHANGELOG_BASELINE = {
  id: 'cuyax-1.0.0',
  productId: 'cuyax',
  version: '1.0.0',
  date: '2026-12-10',
  summary:
    'CUYAX v1.0.0 (Build 35) — Local-first Android media downloader with Obsidian-Black & Electric Pink UI, 18-platform detection, concurrent queue scheduler, Share Sheet Quick Save, Privacy Lock, and verified auto-updates.',
  changes: {
    Added: [
      'Direct Capture with live 18-platform URL detection, Batch multi-URL mode, and Android Share Sheet Quick Save (ShareActivity).',
      'Persistent download queue (1-5 concurrent slots, priority promotion, pause/resume/retry/cancel, foreground notification, and interrupted task recovery).',
      'History vault, Download/CUYAX Gallery scanner, internal gesture media player, and offline PDF viewer/exporter.',
      'Adaptive Obsidian Dark / Daylight Light themes across 11 languages (including RTL ar/ckb) and interactive CUYA mascot.',
      'System Diagnostics probing 20 endpoints with automatic credential/token redaction.',
    ],
    Security: [
      'Enforced strict TLS validation and PublicInternetDns anti-SSRF prefix filtering.',
      'Backported CryptoObject BiometricPrompt hardening and disabled Android cloud backups (allowBackup="false").',
      'Added SHA-256 digest verification, anti-downgrade check, and signing certificate pinning for official APK updates.',
    ],
  },
};

export const CUYAX_DOCUMENTATION: {
  productId: string;
  productName: string;
  lastReviewed: string | null;
  sections: {
    key: DocSectionKey;
    title: string;
    summary: string;
    content: string[];
    codeSnippet?: { label: string; code: string };
  }[];
} = {
  productId: 'cuyax',
  productName: 'CUYAX',
  lastReviewed: '2026-12-10',
  sections: [
    {
      key: 'getting-started',
      title: 'Getting Started with CUYAX',
      summary: 'Architecture, Obsidian-Black & Electric Pink identity, and local-first media workflow.',
      content: [
        'CUYAX (com.cuyax.app) is a GPL-3.0-or-later Android media downloader supporting 18 platforms with zero user accounts and zero analytics tracking.',
        'Official binaries and release metadata (latest.json) are distributed together from the single public repository itsmecuya/CUYAX (itsmecuya/CUYAX and itsmecuya/cuyax refer to the same repository).',
      ],
    },
    {
      key: 'installation',
      title: 'Installation & Integrity Verification',
      summary: 'Minimum Android requirements and SHA-256 + signing certificate verification.',
      content: [
        'Requires Android 7.0+ (minSdk 24, targetSdk 35) on arm64-v8a, armeabi-v7a, or x86_64.',
        'Always verify SHA256SUMS.txt and confirm the signing certificate SHA-256 matches 3DA5A6ED49D76FB251CE45871458202FC7A8C468A8735F260FF2C749B7597856 before installing.',
      ],
      codeSnippet: {
        label: 'Verify Official Release Checksum & Signature',
        code: 'sha256sum -c SHA256SUMS.txt\napksigner verify --print-certs "CUYAX v1.0.0.apk"',
      },
    },
    {
      key: 'setup-guide',
      title: 'Storage, Permissions & Privacy Lock Setup',
      summary: 'Configuring Download/CUYAX storage, filename templates, and PIN/Biometric lock.',
      content: [
        'Saved files default to Download/CUYAX with customizable templates ({platform}, {title}, {num}, {date}).',
        'Enable Privacy Lock under Settings to guard Gallery, History, or Settings with a local PIN and Android BiometricPrompt CryptoObject authentication.',
      ],
    },
    {
      key: 'user-guide',
      title: 'Single, Batch & Share Sheet Workflows',
      summary: 'Capturing links, prioritizing queue items, and managing saved media offline.',
      content: [
        'Paste a URL in Direct Capture, switch to Batch mode for multi-line extraction, or share directly from another Android app to CUYAX Quick Save.',
        'Open the Download Bubble or header Queue chip to pause, resume, retry, cancel, or prioritize queued downloads.',
      ],
    },
    {
      key: 'features',
      title: 'Core Features & Platform Coverage',
      summary: '18 platform modules, 1-5 slot queue scheduler, 11 languages, and offline tools.',
      content: [
        'Includes TikTok, Instagram, Twitter/X, Facebook, Threads, Spotify, Apple Music, Bandcamp, Bilibili, Douyin, RedNote, Pinterest, Pixiv, Reddit, TeraBox, Weibo, YouTube, and SoundCloud.',
        'Built-in Tools include Audio Extractor, Image/Video/FPS/PDF utilities, Link Resolver, and isolated Live Sniffer (Image to PDF, TikTok User Finder, and Username Checker remain experimental).',
      ],
    },
    {
      key: 'faq',
      title: 'Frequently Asked Questions',
      summary: 'Licensing, pre-release status, storage locations, and platform maintenance transparency.',
      content: [
        'CUYAX is free and open source under GPL-3.0-or-later with upstream attribution to coflyn/Mori.',
        'YouTube currently faces upstream HTTP 403 key-rotation maintenance and SoundCloud resolves metadata while many tracks rely on HLS (.m3u8).',
      ],
    },
    {
      key: 'troubleshooting',
      title: 'Troubleshooting & Redacted Diagnostics',
      summary: 'Handling 403/410/429 CDN errors, background notifications, and safe bug reports.',
      content: [
        'Use Settings -> System Diagnostics -> Run health check to test 20 endpoints. Copied diagnostics automatically redact tokens, cookies, and local home paths.',
      ],
    },
    {
      key: 'release-notes',
      title: 'Release Notes & Auto-Update Security',
      summary: 'Update feed isolation, 12-hour cooldown, and native APK verification.',
      content: [
        'In-app update checks fetch https://raw.githubusercontent.com/itsmecuya/CUYAX/main/latest.json and enforce HTTPS allowlist, com.cuyax.app package match, anti-downgrade, SHA-256 digest match, and signing cert pinning.',
      ],
    },
  ],
};
