package com.cuyax.app.core.model

enum class ThemeMode {
    SYSTEM,
    LIGHT,
    DARK
}

enum class AppLanguage(val code: String, val displayName: String) {
    ENGLISH("en", "English"),
    INDONESIAN("id", "Bahasa Indonesia")
}

enum class PlatformSupportStatus {
    PLANNED,
    RESEARCH_REQUIRED,
    SCRAPER_READY
}

data class PlatformRoadmapItem(
    val id: String,
    val name: String,
    val hostPatterns: List<String>,
    val status: PlatformSupportStatus,
    val notes: String
)

enum class DownloadTab {
    QUEUE,
    ACTIVE,
    COMPLETED,
    FAILED
}

enum class HistoryFilter {
    ALL,
    COMPLETED,
    FAILED,
    IN_PROGRESS
}

data class DownloadItem(
    val id: String,
    val title: String,
    val sourceUrl: String,
    val platformId: String,
    val progressPercent: Int,
    val bytesDownloaded: Long,
    val totalBytes: Long,
    val status: DownloadTab
)

enum class ToolCategory {
    VIDEO_AUDIO,
    IMAGE_DOCUMENT,
    DISCOVERY_LINKS
}

data class MediaToolItem(
    val id: String,
    val titleEn: String,
    val titleId: String,
    val descriptionEn: String,
    val descriptionId: String,
    val category: ToolCategory,
    val plannedPhase: String,
    val isAvailable: Boolean = false
)

enum class GalleryCategory {
    VIDEO,
    IMAGES,
    AUDIO,
    DOCUMENTS
}

object CuyaxCatalog {
    val targetPlatforms: List<PlatformRoadmapItem> = listOf(
        PlatformRoadmapItem("tiktok", "TikTok", listOf("tiktok.com", "vt.tiktok.com"), PlatformSupportStatus.PLANNED, "Public metadata and media availability under Phase 4 review."),
        PlatformRoadmapItem("instagram", "Instagram", listOf("instagram.com", "instagr.am"), PlatformSupportStatus.PLANNED, "Public posts/reels subject to authentication constraints."),
        PlatformRoadmapItem("youtube", "YouTube", listOf("youtube.com", "youtu.be", "music.youtube.com"), PlatformSupportStatus.PLANNED, "Public stream metadata inspection planned in Phase 4."),
        PlatformRoadmapItem("facebook", "Facebook", listOf("facebook.com", "fb.watch"), PlatformSupportStatus.PLANNED, "Public video extraction research pending."),
        PlatformRoadmapItem("x", "X / Twitter", listOf("x.com", "twitter.com"), PlatformSupportStatus.PLANNED, "Public post media metadata research pending."),
        PlatformRoadmapItem("spotify", "Spotify", listOf("open.spotify.com"), PlatformSupportStatus.RESEARCH_REQUIRED, "DRM-protected streams will not be bypassed; metadata only if permitted."),
        PlatformRoadmapItem("apple_music", "Apple Music", listOf("music.apple.com"), PlatformSupportStatus.RESEARCH_REQUIRED, "DRM-protected streams will not be bypassed; public metadata only."),
        PlatformRoadmapItem("pinterest", "Pinterest", listOf("pinterest.com", "pin.it"), PlatformSupportStatus.PLANNED, "Public pin image/video extraction planned in Phase 7."),
        PlatformRoadmapItem("threads", "Threads", listOf("threads.net"), PlatformSupportStatus.PLANNED, "Public post media extraction planned in Phase 7."),
        PlatformRoadmapItem("reddit", "Reddit", listOf("reddit.com", "redd.it"), PlatformSupportStatus.PLANNED, "Public JSON/media manifest extraction planned in Phase 4."),
        PlatformRoadmapItem("bilibili", "Bilibili", listOf("bilibili.com", "b23.tv"), PlatformSupportStatus.PLANNED, "Public stream lookup planned in Phase 7."),
        PlatformRoadmapItem("pixiv", "Pixiv", listOf("pixiv.net"), PlatformSupportStatus.PLANNED, "Public illustration metadata subject to headers/ToS."),
        PlatformRoadmapItem("douyin", "Douyin", listOf("douyin.com"), PlatformSupportStatus.PLANNED, "Regional public endpoint research pending."),
        PlatformRoadmapItem("rednote", "RedNote / Xiaohongshu", listOf("xiaohongshu.com", "xhslink.com"), PlatformSupportStatus.PLANNED, "Public post media research pending."),
        PlatformRoadmapItem("bandcamp", "Bandcamp", listOf("bandcamp.com"), PlatformSupportStatus.PLANNED, "Public streamable track metadata planned in Phase 7."),
        PlatformRoadmapItem("terabox", "TeraBox", listOf("terabox.com", "1024terabox.com"), PlatformSupportStatus.RESEARCH_REQUIRED, "Share-link resolution subject to rate-limit & ToS review.")
    )

    val builtInTools: List<MediaToolItem> = listOf(
        MediaToolItem("video_compressor", "Video Compressor", "Kompresor Video", "On-device H.264/HEVC bitrate and resolution reducer.", "Pengurang bitrate dan resolusi H.264/HEVC di perangkat.", ToolCategory.VIDEO_AUDIO, "Phase 6"),
        MediaToolItem("video_to_audio", "Video to Audio Extractor", "Ekstraktor Video ke Audio", "Offline remux or transcode to M4A/AAC/MP3.", "Ekstrak atau transkode offline ke M4A/AAC/MP3.", ToolCategory.VIDEO_AUDIO, "Phase 6"),
        MediaToolItem("video_fps_converter", "Video FPS Converter", "Konverter FPS Video", "Frame rate normalization using Media3 Transformer.", "Normalisasi frame rate menggunakan Media3 Transformer.", ToolCategory.VIDEO_AUDIO, "Phase 6"),
        MediaToolItem("image_converter", "Image Converter & Scaler", "Konverter & Pengubah Skala Gambar", "Convert PNG, JPEG, and WebP offline with quality control.", "Konversi PNG, JPEG, dan WebP offline dengan kontrol kualitas.", ToolCategory.IMAGE_DOCUMENT, "Phase 6"),
        MediaToolItem("pdf_compressor", "PDF Compressor", "Kompresor PDF", "Local PDF page optimization and image downsampling.", "Optimasi halaman PDF lokal dan downsampling gambar.", ToolCategory.IMAGE_DOCUMENT, "Phase 6"),
        MediaToolItem("media_sniffer", "Media Sniffer", "Detektor Media", "Inspect direct media URLs from public web responses.", "Periksa URL media langsung dari respons web publik.", ToolCategory.DISCOVERY_LINKS, "Phase 6"),
        MediaToolItem("shortlink_resolver", "Shortlink Resolver", "Pengurai Tautan Pendek", "Expand shortened links safely via HTTP HEAD/redirect inspection.", "Perluas tautan pendek dengan aman melalui inspeksi redirect HTTP.", ToolCategory.DISCOVERY_LINKS, "Phase 6"),
        MediaToolItem("username_checker", "Username Availability Checker", "Pemeriksa Ketersediaan Nama Pengguna", "Check public handle availability across supported networks.", "Periksa ketersediaan nama pengguna publik di berbagai jaringan.", ToolCategory.DISCOVERY_LINKS, "Phase 6"),
        MediaToolItem("anime_scene_search", "Anime Scene Search", "Pencari Adegan Anime", "Frame lookup via public trace endpoints when online.", "Pencarian frame melalui endpoint publik saat online.", ToolCategory.DISCOVERY_LINKS, "Phase 6"),
        MediaToolItem("tiktok_profile_lookup", "TikTok Public Profile Lookup", "Pencari Profil Publik TikTok", "Inspect publicly accessible TikTok profile metadata.", "Periksa metadata profil TikTok yang dapat diakses publik.", ToolCategory.DISCOVERY_LINKS, "Phase 6")
    )
}
