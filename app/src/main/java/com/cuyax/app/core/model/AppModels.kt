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
    val plannedPhase: String,
    val notesEn: String,
    val notesId: String
)

enum class DownloadTab {
    QUEUE,
    ACTIVE,
    COMPLETED,
    FAILED,
    CANCELLED
}

enum class HistoryFilter {
    ALL,
    COMPLETED,
    FAILED,
    CANCELLED,
    IN_PROGRESS
}

enum class ToolCategory {
    VIDEO_AUDIO,
    IMAGE_DOCUMENT,
    DISCOVERY_LINKS
}

data class MediaToolItem(
    val id: String,
    val category: ToolCategory,
    val plannedPhase: String,
    val offlineCapable: Boolean,
    val titleEn: String,
    val titleId: String,
    val descriptionEn: String,
    val descriptionId: String,
    val enginePlanEn: String,
    val enginePlanId: String
)

enum class GalleryCategory {
    VIDEO,
    IMAGES,
    AUDIO,
    DOCUMENTS
}

enum class GallerySortOrder {
    NEWEST,
    NAME,
    SIZE
}

object CuyaxCatalog {
    val targetPlatforms: List<PlatformRoadmapItem> = listOf(
        PlatformRoadmapItem(
            id = "tiktok",
            name = "TikTok",
            hostPatterns = listOf("tiktok.com", "vt.tiktok.com", "vm.tiktok.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 4",
            notesEn = "Public post metadata & non-watermarked stream feasibility under Phase 4 audit.",
            notesId = "Audit kelayakan metadata publik & stream untuk Fase 4."
        ),
        PlatformRoadmapItem(
            id = "instagram",
            name = "Instagram",
            hostPatterns = listOf("instagram.com", "instagr.am"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 4",
            notesEn = "Public reels/posts subject to authentication boundaries.",
            notesId = "Reel/postingan publik sesuai batasan autentikasi."
        ),
        PlatformRoadmapItem(
            id = "youtube",
            name = "YouTube",
            hostPatterns = listOf("youtube.com", "youtu.be", "music.youtube.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 4",
            notesEn = "Public video/audio stream inspection scheduled for Phase 4.",
            notesId = "Inspeksi stream video/audio publik dijadwalkan pada Fase 4."
        ),
        PlatformRoadmapItem(
            id = "facebook",
            name = "Facebook",
            hostPatterns = listOf("facebook.com", "fb.watch", "m.facebook.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 4",
            notesEn = "Public watch/reel metadata extraction pending Phase 4 research.",
            notesId = "Ekstraksi metadata video publik menunggu riset Fase 4."
        ),
        PlatformRoadmapItem(
            id = "x",
            name = "X / Twitter",
            hostPatterns = listOf("x.com", "twitter.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 4",
            notesEn = "Public post media manifest lookup scheduled for Phase 4.",
            notesId = "Pencarian media postingan publik dijadwalkan pada Fase 4."
        ),
        PlatformRoadmapItem(
            id = "spotify",
            name = "Spotify",
            hostPatterns = listOf("open.spotify.com"),
            status = PlatformSupportStatus.RESEARCH_REQUIRED,
            plannedPhase = "Phase 7",
            notesEn = "DRM streams are never bypassed; public metadata scope only.",
            notesId = "Stream DRM tidak pernah dilewati; hanya cakupan metadata publik."
        ),
        PlatformRoadmapItem(
            id = "apple_music",
            name = "Apple Music",
            hostPatterns = listOf("music.apple.com"),
            status = PlatformSupportStatus.RESEARCH_REQUIRED,
            plannedPhase = "Phase 7",
            notesEn = "DRM streams are never bypassed; public catalog metadata only.",
            notesId = "Stream DRM tidak pernah dilewati; hanya metadata katalog publik."
        ),
        PlatformRoadmapItem(
            id = "pinterest",
            name = "Pinterest",
            hostPatterns = listOf("pinterest.com", "pin.it"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Public pin image/video extraction planned in Phase 7.",
            notesId = "Ekstraksi gambar/video pin publik direncanakan di Fase 7."
        ),
        PlatformRoadmapItem(
            id = "threads",
            name = "Threads",
            hostPatterns = listOf("threads.net"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Public post media extraction planned in Phase 7.",
            notesId = "Ekstraksi media postingan publik direncanakan di Fase 7."
        ),
        PlatformRoadmapItem(
            id = "reddit",
            name = "Reddit",
            hostPatterns = listOf("reddit.com", "redd.it", "old.reddit.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 4",
            notesEn = "Public post JSON & media manifest extraction planned in Phase 4.",
            notesId = "Ekstraksi JSON & media postingan publik direncanakan di Fase 4."
        ),
        PlatformRoadmapItem(
            id = "bilibili",
            name = "Bilibili",
            hostPatterns = listOf("bilibili.com", "b23.tv"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Public video metadata lookup planned in Phase 7.",
            notesId = "Pencarian metadata video publik direncanakan di Fase 7."
        ),
        PlatformRoadmapItem(
            id = "pixiv",
            name = "Pixiv",
            hostPatterns = listOf("pixiv.net"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Public artwork metadata subject to request header & ToS review.",
            notesId = "Metadata karya publik tunduk pada tinjauan header & ToS."
        ),
        PlatformRoadmapItem(
            id = "douyin",
            name = "Douyin",
            hostPatterns = listOf("douyin.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Regional public endpoint feasibility audit pending.",
            notesId = "Audit kelayakan endpoint publik regional masih menunggu."
        ),
        PlatformRoadmapItem(
            id = "rednote",
            name = "RedNote / Xiaohongshu",
            hostPatterns = listOf("xiaohongshu.com", "xhslink.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Public note image/video feasibility audit pending.",
            notesId = "Audit kelayakan gambar/video catatan publik masih menunggu."
        ),
        PlatformRoadmapItem(
            id = "bandcamp",
            name = "Bandcamp",
            hostPatterns = listOf("bandcamp.com"),
            status = PlatformSupportStatus.PLANNED,
            plannedPhase = "Phase 7",
            notesEn = "Public streamable track & album metadata planned in Phase 7.",
            notesId = "Metadata trek & album publik direncanakan di Fase 7."
        ),
        PlatformRoadmapItem(
            id = "terabox",
            name = "TeraBox",
            hostPatterns = listOf("terabox.com", "1024terabox.com"),
            status = PlatformSupportStatus.RESEARCH_REQUIRED,
            plannedPhase = "Phase 7",
            notesEn = "Public share-link access subject to strict rate-limit & ToS review.",
            notesId = "Akses tautan berbagi publik tunduk pada tinjauan batas laju & ToS."
        )
    )

    val builtInTools: List<MediaToolItem> = listOf(
        MediaToolItem(
            id = "video_compressor",
            category = ToolCategory.VIDEO_AUDIO,
            plannedPhase = "Phase 6",
            offlineCapable = true,
            titleEn = "Video Compressor",
            titleId = "Kompresor Video",
            descriptionEn = "Reduce file size with target resolution and bitrate presets.",
            descriptionId = "Kurangi ukuran berkas dengan preset resolusi dan bitrate.",
            enginePlanEn = "On-device Android Media3 Transformer (H.264 / HEVC hardware encoder).",
            enginePlanId = "Android Media3 Transformer di perangkat (encoder perangkat keras H.264 / HEVC)."
        ),
        MediaToolItem(
            id = "video_to_audio",
            category = ToolCategory.VIDEO_AUDIO,
            plannedPhase = "Phase 6",
            offlineCapable = true,
            titleEn = "Video to Audio Extractor",
            titleId = "Ekstraktor Video ke Audio",
            descriptionEn = "Extract clean audio tracks from local video files.",
            descriptionId = "Ekstrak trek audio bersih dari berkas video lokal.",
            enginePlanEn = "Local MediaExtractor + MediaMuxer / AAC track remuxing.",
            enginePlanId = "MediaExtractor + MediaMuxer lokal / remuxing trek AAC."
        ),
        MediaToolItem(
            id = "video_fps_converter",
            category = ToolCategory.VIDEO_AUDIO,
            plannedPhase = "Phase 6",
            offlineCapable = true,
            titleEn = "Video FPS Converter",
            titleId = "Konverter FPS Video",
            descriptionEn = "Normalize video frame rates (24, 30, 60 fps) offline.",
            descriptionId = "Normalisasi frame rate video (24, 30, 60 fps) secara offline.",
            enginePlanEn = "Media3 Transformer frame-rate presentation filter.",
            enginePlanId = "Filter frame-rate presentasi Media3 Transformer."
        ),
        MediaToolItem(
            id = "image_converter",
            category = ToolCategory.IMAGE_DOCUMENT,
            plannedPhase = "Phase 6",
            offlineCapable = true,
            titleEn = "Image Converter & Scaler",
            titleId = "Konverter & Pengubah Skala Gambar",
            descriptionEn = "Batch convert PNG, JPEG, and WebP with exact dimension scaling.",
            descriptionId = "Konversi batch PNG, JPEG, dan WebP dengan skala dimensi presisi.",
            enginePlanEn = "Android ImageDecoder + Bitmap compress pipeline (100% offline).",
            enginePlanId = "Pipeline Android ImageDecoder + Bitmap compress (100% offline)."
        ),
        MediaToolItem(
            id = "pdf_compressor",
            category = ToolCategory.IMAGE_DOCUMENT,
            plannedPhase = "Phase 6",
            offlineCapable = true,
            titleEn = "PDF Compressor",
            titleId = "Kompresor PDF",
            descriptionEn = "Shrink heavy PDFs by re-sampling embedded page images locally.",
            descriptionId = "Perkecil PDF besar dengan resampling gambar halaman secara lokal.",
            enginePlanEn = "Android PdfRenderer + PdfDocument local page re-encoding.",
            enginePlanId = "PdfRenderer + PdfDocument Android untuk enkode ulang halaman lokal."
        ),
        MediaToolItem(
            id = "media_sniffer",
            category = ToolCategory.DISCOVERY_LINKS,
            plannedPhase = "Phase 6",
            offlineCapable = false,
            titleEn = "Media Sniffer",
            titleId = "Detektor Media",
            descriptionEn = "Inspect direct media stream URLs from publicly accessible web pages.",
            descriptionId = "Periksa URL stream media langsung dari halaman web publik.",
            enginePlanEn = "OkHttp + Jsoup HTML & OpenGraph/JSON-LD media tag scanner.",
            enginePlanId = "Pemindai tag media HTML & OpenGraph/JSON-LD dengan OkHttp + Jsoup."
        ),
        MediaToolItem(
            id = "shortlink_resolver",
            category = ToolCategory.DISCOVERY_LINKS,
            plannedPhase = "Phase 6",
            offlineCapable = false,
            titleEn = "Shortlink Resolver",
            titleId = "Pengurai Tautan Pendek",
            descriptionEn = "Trace HTTP redirect chains safely before opening or queuing links.",
            descriptionId = "Lacak rantai redirect HTTP dengan aman sebelum membuka tautan.",
            enginePlanEn = "OkHttp non-executing HEAD/GET redirect tracer with hop history.",
            enginePlanId = "Pelacak redirect HEAD/GET OkHttp dengan riwayat lompatan."
        ),
        MediaToolItem(
            id = "username_checker",
            category = ToolCategory.DISCOVERY_LINKS,
            plannedPhase = "Phase 6",
            offlineCapable = false,
            titleEn = "Username Availability Checker",
            titleId = "Pemeriksa Nama Pengguna",
            descriptionEn = "Check public profile handle availability across supported platforms.",
            descriptionId = "Periksa ketersediaan nama pengguna publik di platform yang didukung.",
            enginePlanEn = "Rate-limited public HTTP status checks without authentication.",
            enginePlanId = "Pemeriksaan status HTTP publik dengan pembatasan laju tanpa login."
        ),
        MediaToolItem(
            id = "anime_scene_search",
            category = ToolCategory.DISCOVERY_LINKS,
            plannedPhase = "Phase 6",
            offlineCapable = false,
            titleEn = "Anime Scene Search",
            titleId = "Pencari Adegan Anime",
            descriptionEn = "Identify episode & timestamp from a public frame image.",
            descriptionId = "Identifikasi episode & stempel waktu dari tangkapan gambar.",
            enginePlanEn = "Free public frame-matching API integration (rate-limited, opt-in).",
            enginePlanId = "Integrasi API pencocokan frame publik gratis (batas laju, opsional)."
        ),
        MediaToolItem(
            id = "tiktok_profile_lookup",
            category = ToolCategory.DISCOVERY_LINKS,
            plannedPhase = "Phase 6",
            offlineCapable = false,
            titleEn = "TikTok Public Profile Lookup",
            titleId = "Pencari Profil Publik TikTok",
            descriptionEn = "Inspect publicly available TikTok creator metadata safely.",
            descriptionId = "Periksa metadata kreator TikTok yang tersedia untuk publik.",
            enginePlanEn = "Unauthenticated public HTML metadata parser (no private data).",
            enginePlanId = "Parser metadata HTML publik tanpa autentikasi (tanpa data pribadi)."
        )
    )
}
