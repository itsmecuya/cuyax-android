import type { AppLanguage } from '../types/cuyax';

export interface CuyaxCopy {
  nav: {
    home: string;
    downloads: string;
    tools: string;
    gallery: string;
    settings: string;
  };
  home: {
    tagline: string;
    heroTitle: string;
    heroSubtitle: string;
    urlLabel: string;
    urlPlaceholder: string;
    paste: string;
    analyze: string;
    clear: string;
    clipboardUnavailable: string;
    validationEmpty: string;
    validationInvalid: string;
    validationScheme: string;
    inspectionTitle: string;
    detectedHost: string;
    detectedPlatform: string;
    contractStatusLabel: string;
    contractPendingDirect: string;
    contractPendingPlatform: string;
    logAttempt: string;
    attemptLogged: string;
    recentTitle: string;
    recentEmptyTitle: string;
    recentEmptyBody: string;
    platformsTitle: string;
    platformsSubtitle: string;
    statusPlanned: string;
    statusResearch: string;
    statusReady: string;
  };
  downloads: {
    title: string;
    subtitle: string;
    tabs: {
      queue: string;
      active: string;
      completed: string;
      failed: string;
    };
    emptyTitle: string;
    emptyBody: string;
    historyTitle: string;
    historySubtitle: string;
    historyEmptyTitle: string;
    historyEmptyBody: string;
    restoreSample: string;
    retry: string;
    remove: string;
    selectAll: string;
    deselectAll: string;
    clearCompleted: string;
    retrySelected: string;
    removeSelected: string;
    selectedLabel: string;
    selectItemPrefix: string;
    enterSelectMode: string;
    exitSelectMode: string;
    filterLabel: string;
    filters: {
      all: string;
      completed: string;
      failed: string;
      in_progress: string;
    };
    filterEmptyTitle: string;
    filterEmptyBody: string;
    showAll: string;
    searchPlaceholder: string;
    clearSearch: string;
    statusLabels: {
      queued: string;
      retrying: string;
      active: string;
      completed: string;
      failed: string;
    };
    mediaTypes: {
      video: string;
      image: string;
      audio: string;
      document: string;
      link: string;
    };
    exportJson: string;
    importJson: string;
    exportedSuccess: string;
    importedSuccess: string;
    importedDetailAdded: string;
    importedDetailUpdated: string;
    importErrorInvalid: string;
    importErrorEmpty: string;
    dismissNotice: string;
    swipeDeleteLabel: string;
    swipeHint: string;
    removedUndoPrefix: string;
    undoRemove: string;
  };
  tools: {
    title: string;
    subtitle: string;
    categories: {
      all: string;
      video_audio: string;
      image_document: string;
      discovery_links: string;
    };
    offlineLabel: string;
    onlineLabel: string;
    notImplementedNotice: string;
    plannedEngineLabel: string;
    close: string;
  };
  gallery: {
    title: string;
    subtitle: string;
    tabs: {
      video: string;
      images: string;
      audio: string;
      documents: string;
    };
    searchPlaceholder: string;
    sortLabel: string;
    sortNewest: string;
    sortName: string;
    sortSize: string;
    emptyTitle: string;
    emptyBody: string;
    openLocalMedia: string;
    playerTitle: string;
    nowPlaying: string;
    play: string;
    pause: string;
    mute: string;
    unmute: string;
    closePlayer: string;
    playbackSpeed: string;
    fullscreen: string;
    seekLabel: string;
    unsupportedFile: string;
    playbackError: string;
    previewBtn: string;
    removeItem: string;
    localSource: string;
    sampleSource: string;
    previewHint: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearanceTitle: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    languageTitle: string;
    storageTitle: string;
    downloadFolderLabel: string;
    filenameTemplateLabel: string;
    filenamePreviewLabel: string;
    preferencesTitle: string;
    wifiOnlyLabel: string;
    wifiOnlyDesc: string;
    clipboardLabel: string;
    clipboardDesc: string;
    concurrentLabel: string;
    privacyTitle: string;
    privacyBody: string;
    resetPrefs: string;
    aboutTitle: string;
    aboutBody: string;
    inspectProjectBtn: string;
  };
}

const EN_COPY: CuyaxCopy = {
  nav: {
    home: 'Home',
    downloads: 'Downloads',
    tools: 'Tools',
    gallery: 'Gallery',
    settings: 'Settings',
  },
  home: {
    tagline: 'DOWNLOAD ANYTHING.',
    heroTitle: 'Universal Media Intake',
    heroSubtitle:
      'Validate links, detect target platforms, and inspect extraction readiness across the CUYAX modular scraper architecture.',
    urlLabel: 'Media or platform URL',
    urlPlaceholder: 'https://www.tiktok.com/@creator/video/... or direct file URL',
    paste: 'Paste',
    analyze: 'Inspect URL',
    clear: 'Clear',
    clipboardUnavailable: 'Clipboard access unavailable in this browser context. Paste with Ctrl/Cmd+V.',
    validationEmpty: 'Enter a URL before inspecting.',
    validationInvalid: 'Enter a complete URL including domain name (e.g. https://example.com/video.mp4).',
    validationScheme: 'Only http:// and https:// URLs are supported.',
    inspectionTitle: 'URL Inspection Result',
    detectedHost: 'Host',
    detectedPlatform: 'Platform',
    contractStatusLabel: 'Scraper Status',
    contractPendingDirect:
      'Not yet implemented — Core direct HTTP/HTTPS downloader is scheduled for Phase 2.',
    contractPendingPlatform:
      'Not yet implemented — Modular PlatformScraper implementation is scheduled for',
    logAttempt: 'Log Attempt to History',
    attemptLogged: 'Saved to Download History.',
    recentTitle: 'Recently Downloaded',
    recentEmptyTitle: 'No completed downloads yet',
    recentEmptyBody:
      'Phase 0 establishes UI navigation and URL detection. Actual file transfers begin in Phase 2 (Direct Downloader) and Phase 5 (Download Manager).',
    platformsTitle: 'Target Platform Coverage',
    platformsSubtitle:
      '16 roadmap platforms tracked with honest implementation status. No DRM or private login walls are bypassed.',
    statusPlanned: 'Planned',
    statusResearch: 'Research Required',
    statusReady: 'Ready',
  },
  downloads: {
    title: 'Download Manager',
    subtitle: 'Queue, active transfers, completed files, and persistent Room attempt history.',
    tabs: {
      queue: 'Queue',
      active: 'Active',
      completed: 'Completed',
      failed: 'Failed',
    },
    emptyTitle: 'No transfers in this tab',
    emptyBody:
      'Concurrent WorkManager transfers, speed tracking, pause/resume via Range headers, and foreground notifications arrive in Phase 5.',
    historyTitle: 'Attempt History',
    historySubtitle: 'Persistent log of past download attempts backed by Room on Android.',
    historyEmptyTitle: 'Download history is empty',
    historyEmptyBody: 'Past download attempts and URL inspections will appear here once recorded.',
    restoreSample: 'Restore Sample History',
    retry: 'Retry',
    remove: 'Remove',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    clearCompleted: 'Clear Completed',
    retrySelected: 'Retry Selected',
    removeSelected: 'Delete Selected',
    selectedLabel: 'selected',
    selectItemPrefix: 'Select',
    enterSelectMode: 'Select',
    exitSelectMode: 'Cancel',
    filterLabel: 'Filter history by status',
    filters: {
      all: 'All',
      completed: 'Completed',
      failed: 'Failed',
      in_progress: 'In Progress',
    },
    filterEmptyTitle: 'No downloads match this filter',
    filterEmptyBody: 'Try switching back to All or another status filter to view recorded attempts.',
    showAll: 'Show All',
    searchPlaceholder: 'Search by filename or source URL...',
    clearSearch: 'Clear Search',
    statusLabels: {
      queued: 'Queued',
      retrying: 'Retrying',
      active: 'Active',
      completed: 'Completed',
      failed: 'Failed',
    },
    mediaTypes: {
      video: 'Video',
      image: 'Image',
      audio: 'Audio',
      document: 'Document',
      link: 'Link',
    },
    exportJson: 'Export History',
    importJson: 'Import History',
    exportedSuccess: 'Exported history backup JSON',
    importedSuccess: 'Imported history backup',
    importedDetailAdded: 'added',
    importedDetailUpdated: 'updated',
    importErrorInvalid: 'Could not parse file. Select a valid CUYAX download history JSON file.',
    importErrorEmpty: 'No valid download history records were found in that JSON file.',
    dismissNotice: 'Dismiss notice',
    swipeDeleteLabel: 'Delete',
    swipeHint: 'Swipe left on an item to delete',
    removedUndoPrefix: 'Removed',
    undoRemove: 'Undo',
  },
  tools: {
    title: 'Media Tools',
    subtitle: 'Local-first utilities designed for on-device processing with zero paid dependencies.',
    categories: {
      all: 'All Tools',
      video_audio: 'Video & Audio',
      image_document: 'Images & Docs',
      discovery_links: 'Discovery & Links',
    },
    offlineLabel: 'Offline On-Device',
    onlineLabel: 'Public Network Check',
    notImplementedNotice: 'Planned specification only — execution is not enabled in Phase 0.',
    plannedEngineLabel: 'Planned Native Engine',
    close: 'Close',
  },
  gallery: {
    title: 'Media Gallery',
    subtitle: 'Browse locally downloaded videos, images, audio, and documents.',
    tabs: {
      video: 'Video',
      images: 'Images',
      audio: 'Audio',
      documents: 'Documents',
    },
    searchPlaceholder: 'Search local media by title or source...',
    sortLabel: 'Sort by',
    sortNewest: 'Newest',
    sortName: 'Name',
    sortSize: 'Size',
    emptyTitle: 'Library is empty',
    emptyBody:
      'Open a local video or audio file to preview native playback inside CUYAX. Automatic MediaStore indexing arrives in Phase 8.',
    openLocalMedia: 'Open Local Video / Audio',
    playerTitle: 'Media Preview',
    nowPlaying: 'Now Playing',
    play: 'Play',
    pause: 'Pause',
    mute: 'Mute',
    unmute: 'Unmute',
    closePlayer: 'Close preview',
    playbackSpeed: 'Playback speed',
    fullscreen: 'Fullscreen',
    seekLabel: 'Seek media position',
    unsupportedFile:
      'Unsupported file type. Choose a common video or audio format (MP4, WebM, MOV, MKV, MP3, M4A, WAV, OGG, FLAC).',
    playbackError: 'This browser cannot decode the selected codec natively.',
    previewBtn: 'Preview',
    removeItem: 'Remove',
    localSource: 'Local device file',
    sampleSource: 'Built-in offline WAV preview',
    previewHint: 'Click Preview on any video or audio item to play it directly inside CUYAX.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Customize appearance, language, download paths, and local-first privacy defaults.',
    appearanceTitle: 'Appearance',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    languageTitle: 'Language',
    storageTitle: 'Download Location & Filenames',
    downloadFolderLabel: 'Target Folder',
    filenameTemplateLabel: 'Filename Template',
    filenamePreviewLabel: 'Example Output',
    preferencesTitle: 'Download Preferences',
    wifiOnlyLabel: 'Wi-Fi only downloads',
    wifiOnlyDesc: 'Pause queued transfers automatically on metered cellular networks.',
    clipboardLabel: 'Clipboard link detection',
    clipboardDesc: 'Prompt to inspect copied URLs when returning to CUYAX.',
    concurrentLabel: 'Concurrent downloads',
    privacyTitle: 'Privacy & Zero-Cost Policy',
    privacyBody:
      'CUYAX stores preferences locally with zero telemetry, zero ads, and zero paid APIs or cloud servers.',
    resetPrefs: 'Reset Preferences',
    aboutTitle: 'About CUYAX',
    aboutBody:
      'Package com.cuyax.app · Independently written Kotlin & Jetpack Compose architecture.',
    inspectProjectBtn: 'Inspect Android Project & Governance',
  },
};

const ID_COPY: CuyaxCopy = {
  nav: {
    home: 'Beranda',
    downloads: 'Unduhan',
    tools: 'Alat',
    gallery: 'Galeri',
    settings: 'Pengaturan',
  },
  home: {
    tagline: 'UNDUH APA SAJA.',
    heroTitle: 'Penerima Media Universal',
    heroSubtitle:
      'Validasi tautan, deteksi platform target, dan periksa kesiapan ekstraksi melalui arsitektur scraper modular CUYAX.',
    urlLabel: 'URL media atau platform',
    urlPlaceholder: 'https://www.tiktok.com/@kreator/video/... atau URL berkas langsung',
    paste: 'Tempel',
    analyze: 'Periksa URL',
    clear: 'Hapus',
    clipboardUnavailable: 'Akses papan klip tidak tersedia di browser ini. Tempel dengan Ctrl/Cmd+V.',
    validationEmpty: 'Masukkan URL terlebih dahulu sebelum memeriksa.',
    validationInvalid: 'Masukkan URL lengkap beserta nama domain (mis. https://example.com/video.mp4).',
    validationScheme: 'Hanya URL http:// dan https:// yang didukung.',
    inspectionTitle: 'Hasil Inspeksi URL',
    detectedHost: 'Host',
    detectedPlatform: 'Platform',
    contractStatusLabel: 'Status Scraper',
    contractPendingDirect:
      'Belum diimplementasikan — Pengunduh HTTP/HTTPS langsung dijadwalkan pada Fase 2.',
    contractPendingPlatform:
      'Belum diimplementasikan — Implementasi PlatformScraper modular dijadwalkan pada',
    logAttempt: 'Catat ke Riwayat',
    attemptLogged: 'Tersimpan ke Riwayat Unduhan.',
    recentTitle: 'Baru Diunduh',
    recentEmptyTitle: 'Belum ada unduhan selesai',
    recentEmptyBody:
      'Fase 0 membangun navigasi UI dan deteksi URL. Transfer berkas dimulai di Fase 2 (Pengunduh Langsung) dan Fase 5 (Manajer Unduhan).',
    platformsTitle: 'Cakupan Platform Target',
    platformsSubtitle:
      '16 platform peta jalan dipantau dengan status implementasi jujur. Tidak melewati DRM atau dinding login privat.',
    statusPlanned: 'Direncanakan',
    statusResearch: 'Perlu Riset',
    statusReady: 'Siap',
  },
  downloads: {
    title: 'Manajer Unduhan',
    subtitle: 'Antrean, transfer aktif, berkas selesai, dan riwayat percobaan persisten Room.',
    tabs: {
      queue: 'Antrean',
      active: 'Aktif',
      completed: 'Selesai',
      failed: 'Gagal',
    },
    emptyTitle: 'Belum ada transfer di tab ini',
    emptyBody:
      'Transfer WorkManager bersamaan, pelacakan kecepatan, jeda/lanjut, dan notifikasi latar depan hadir di Fase 5.',
    historyTitle: 'Riwayat Percobaan',
    historySubtitle: 'Catatan persisten percobaan unduhan sebelumnya yang didukung oleh Room di Android.',
    historyEmptyTitle: 'Riwayat unduhan masih kosong',
    historyEmptyBody: 'Percobaan unduhan dan inspeksi URL sebelumnya akan muncul di sini setelah dicatat.',
    restoreSample: 'Pulihkan Sampel Riwayat',
    retry: 'Coba Lagi',
    remove: 'Hapus',
    selectAll: 'Pilih Semua',
    deselectAll: 'Batal Pilih',
    clearCompleted: 'Hapus Selesai',
    retrySelected: 'Coba Ulang Terpilih',
    removeSelected: 'Hapus Terpilih',
    selectedLabel: 'dipilih',
    selectItemPrefix: 'Pilih',
    enterSelectMode: 'Pilih',
    exitSelectMode: 'Batal',
    filterLabel: 'Filter riwayat berdasarkan status',
    filters: {
      all: 'Semua',
      completed: 'Selesai',
      failed: 'Gagal',
      in_progress: 'Berjalan',
    },
    filterEmptyTitle: 'Tidak ada unduhan yang cocok dengan filter ini',
    filterEmptyBody: 'Coba kembali ke Semua atau filter status lain untuk melihat riwayat percobaan.',
    showAll: 'Tampilkan Semua',
    searchPlaceholder: 'Cari berdasarkan nama berkas atau URL sumber...',
    clearSearch: 'Hapus Pencarian',
    statusLabels: {
      queued: 'Diantrekan',
      retrying: 'Mencoba Lagi',
      active: 'Aktif',
      completed: 'Selesai',
      failed: 'Gagal',
    },
    mediaTypes: {
      video: 'Video',
      image: 'Gambar',
      audio: 'Audio',
      document: 'Dokumen',
      link: 'Tautan',
    },
    exportJson: 'Ekspor Riwayat',
    importJson: 'Impor Riwayat',
    exportedSuccess: 'Berhasil mengekspor cadangan riwayat JSON',
    importedSuccess: 'Berhasil mengimpor cadangan riwayat',
    importedDetailAdded: 'ditambahkan',
    importedDetailUpdated: 'diperbarui',
    importErrorInvalid: 'Gagal membaca berkas. Pilih berkas JSON riwayat unduhan CUYAX yang valid.',
    importErrorEmpty: 'Tidak ada catatan riwayat unduhan valid di dalam berkas JSON tersebut.',
    dismissNotice: 'Tutup pemberitahuan',
    swipeDeleteLabel: 'Hapus',
    swipeHint: 'Geser kiri pada item untuk menghapus',
    removedUndoPrefix: 'Dihapus',
    undoRemove: 'Urungkan',
  },
  tools: {
    title: 'Alat Media',
    subtitle: 'Utilitas lokal-pertama yang dirancang untuk pemrosesan di perangkat tanpa layanan berbayar.',
    categories: {
      all: 'Semua Alat',
      video_audio: 'Video & Audio',
      image_document: 'Gambar & Dokumen',
      discovery_links: 'Pencarian & Tautan',
    },
    offlineLabel: 'Offline di Perangkat',
    onlineLabel: 'Pemeriksaan Jaringan Publik',
    notImplementedNotice: 'Hanya spesifikasi terencana — eksekusi belum diaktifkan pada Fase 0.',
    plannedEngineLabel: 'Mesin Native Terencana',
    close: 'Tutup',
  },
  gallery: {
    title: 'Galeri Media',
    subtitle: 'Jelajahi video, gambar, audio, dan dokumen yang diunduh secara lokal.',
    tabs: {
      video: 'Video',
      images: 'Gambar',
      audio: 'Audio',
      documents: 'Dokumen',
    },
    searchPlaceholder: 'Cari media lokal berdasarkan judul atau sumber...',
    sortLabel: 'Urutkan',
    sortNewest: 'Terbaru',
    sortName: 'Nama',
    sortSize: 'Ukuran',
    emptyTitle: 'Pustaka masih kosong',
    emptyBody:
      'Buka berkas video atau audio lokal untuk memutar pratinjau langsung di dalam CUYAX. Pengindeksan MediaStore otomatis hadir di Fase 8.',
    openLocalMedia: 'Buka Video / Audio Lokal',
    playerTitle: 'Pratinjau Media',
    nowPlaying: 'Sedang Diputar',
    play: 'Putar',
    pause: 'Jeda',
    mute: 'Bisukan',
    unmute: 'Bunyikan',
    closePlayer: 'Tutup pratinjau',
    playbackSpeed: 'Kecepatan putar',
    fullscreen: 'Layar penuh',
    seekLabel: 'Geser posisi media',
    unsupportedFile:
      'Format berkas tidak didukung. Pilih format video atau audio umum (MP4, WebM, MOV, MKV, MP3, M4A, WAV, OGG, FLAC).',
    playbackError: 'Browser ini tidak dapat mendekode codec berkas yang dipilih secara native.',
    previewBtn: 'Pratinjau',
    removeItem: 'Hapus',
    localSource: 'Berkas perangkat lokal',
    sampleSource: 'Pratinjau WAV offline bawaan',
    previewHint: 'Klik Pratinjau pada item video atau audio untuk memutarnya langsung di dalam CUYAX.',
  },
  settings: {
    title: 'Pengaturan',
    subtitle: 'Atur tampilan, bahasa, lokasi unduhan, dan privasi lokal-pertama.',
    appearanceTitle: 'Tampilan',
    themeSystem: 'Sistem',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    languageTitle: 'Bahasa',
    storageTitle: 'Lokasi Unduhan & Penamaan',
    downloadFolderLabel: 'Folder Target',
    filenameTemplateLabel: 'Templat Nama Berkas',
    filenamePreviewLabel: 'Contoh Output',
    preferencesTitle: 'Preferensi Unduhan',
    wifiOnlyLabel: 'Unduh hanya via Wi-Fi',
    wifiOnlyDesc: 'Jeda antrean otomatis saat menggunakan jaringan seluler berkuota.',
    clipboardLabel: 'Deteksi tautan papan klip',
    clipboardDesc: 'Tawarkan inspeksi URL yang disalin saat kembali ke CUYAX.',
    concurrentLabel: 'Unduhan bersamaan',
    privacyTitle: 'Privasi & Kebijakan Nol-Biaya',
    privacyBody:
      'CUYAX menyimpan preferensi secara lokal tanpa telemetri, tanpa iklan, dan tanpa API berbayar.',
    resetPrefs: 'Atur Ulang Preferensi',
    aboutTitle: 'Tentang CUYAX',
    aboutBody:
      'Paket com.cuyax.app · Arsitektur Kotlin & Jetpack Compose yang dikembangkan secara independen.',
    inspectProjectBtn: 'Periksa Proyek Android & Tata Kelola',
  },
};

export function getCopy(language: AppLanguage): CuyaxCopy {
  return language === 'id' ? ID_COPY : EN_COPY;
}
