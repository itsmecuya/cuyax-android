package com.cuyax.app.scraper.platform

import com.cuyax.app.scraper.contract.ExtractionError
import com.cuyax.app.scraper.contract.ExtractionResult
import com.cuyax.app.scraper.contract.PlatformScraper
import com.cuyax.app.scraper.contract.PlatformStatus
import com.cuyax.app.scraper.contract.ScraperCapabilities
import com.cuyax.app.scraper.contract.ScraperDescriptor
import com.cuyax.app.scraper.contract.ScraperHealth
import com.cuyax.app.scraper.contract.ScraperHealthStatus
import com.cuyax.app.scraper.contract.ScraperRegistry
import com.cuyax.app.scraper.contract.UrlDetector
import com.cuyax.app.scraper.http.ScraperHeaderProfile
import com.cuyax.app.scraper.http.ScraperHttpClient
import com.cuyax.app.scraper.platform.tiktok.TikTokScraper
import com.cuyax.app.scraper.platform.reddit.RedditScraper
import com.cuyax.app.scraper.platform.opengraph.PublicOpenGraphScraper
import com.cuyax.app.scraper.platform.bandcamp.BandcampScraper
import com.cuyax.app.scraper.platform.applemusic.AppleMusicPreviewScraper
import com.cuyax.app.scraper.platform.bilibili.BilibiliScraper

/**
 * Modular adapter base for individual platform scrapers.
 * Each platform owns its descriptor, supported domain patterns, header profile, and capability flags
 * without coupling unrelated platforms together.
 */
interface PlatformExtractionAdapter : PlatformScraper {
    val headerProfile: ScraperHeaderProfile
        get() = ScraperHeaderProfile.DefaultPublicDesktop
}

/**
 * Honest NOT_IMPLEMENTED adapter used for roadmap platforms until real verified extraction
 * is implemented in Phase 4 / Phase 7. Never returns fake media variants.
 */
class RoadmapPlatformStubAdapter(
    private val spec: ScraperDescriptor,
    @Suppress("unused") private val httpClient: ScraperHttpClient? = null,
    override val headerProfile: ScraperHeaderProfile = ScraperHeaderProfile.DefaultPublicDesktop
) : PlatformExtractionAdapter {
    override val platformId: String get() = spec.platformId
    override val displayName: String get() = spec.platformName
    override val isImplemented: Boolean = false
    override val supportedDomains: List<String> get() = spec.supportedDomains
    override val status: PlatformStatus get() = spec.status
    override val plannedPhase: String get() = spec.plannedPhase
    override val capabilities: ScraperCapabilities get() = spec.capabilities
    override val notesEn: String get() = spec.notesEn
    override val notesId: String get() = spec.notesId

    override fun descriptor(): ScraperDescriptor = spec

    override fun canHandle(url: String): Boolean {
        return UrlDetector.matchesAnyDomain(url, spec.supportedDomains)
    }

    override suspend fun extract(url: String): ExtractionResult {
        if (!canHandle(url)) {
            val host = UrlDetector.extractNormalizedHost(url) ?: "unknown"
            return ExtractionResult.Failure(ExtractionError.UnsupportedPlatform(host))
        }
        return ExtractionResult.Failure(
            ExtractionError.NotYetImplemented(
                platformId = spec.platformId,
                plannedPhase = spec.plannedPhase
            )
        )
    }

    override fun health(): ScraperHealth {
        return ScraperHealth(
            platformId = spec.platformId,
            status = ScraperHealthStatus.NOT_IMPLEMENTED,
            platformStatus = spec.status,
            note = "Registered modular adapter (${spec.plannedPhase}); extractor pending implementation."
        )
    }
}

object TargetPlatformCatalog {
    val descriptors: List<ScraperDescriptor> = listOf(
        TikTokScraper().descriptor(),
        ScraperDescriptor(
            platformId = "instagram",
            platformName = "Instagram",
            supportedDomains = listOf("instagram.com", "instagr.am"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 4",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true,
                supportsCollection = true
            ),
            notesEn = "Experimental public Open Graph media metadata; private or login-gated content is never bypassed.",
            notesId = "Metadata media Open Graph publik eksperimental; konten privat atau terkunci login tidak dilewati."
        ),
        ScraperDescriptor(
            platformId = "youtube",
            platformName = "YouTube",
            supportedDomains = listOf("youtube.com", "youtu.be", "music.youtube.com"),
            status = PlatformStatus.NOT_IMPLEMENTED,
            plannedPhase = "Phase 4",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsAudio = true,
                supportsQualitySelection = true
            ),
            notesEn = "Public video/audio format inspection scheduled for Phase 4.",
            notesId = "Inspeksi format video/audio publik dijadwalkan pada Fase 4."
        ),
        ScraperDescriptor(
            platformId = "facebook",
            platformName = "Facebook",
            supportedDomains = listOf("facebook.com", "fb.watch", "m.facebook.com"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 4",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsQualitySelection = true
            ),
            notesEn = "Experimental public Open Graph media metadata; access restrictions are not bypassed.",
            notesId = "Metadata media Open Graph publik eksperimental; pembatasan akses tidak dilewati."
        ),
        ScraperDescriptor(
            platformId = "x",
            platformName = "X / Twitter",
            supportedDomains = listOf("x.com", "twitter.com", "mobile.twitter.com"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 4",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true,
                supportsCollection = true,
                supportsQualitySelection = true
            ),
            notesEn = "Experimental public Open Graph media metadata; direct media URLs only.",
            notesId = "Pencarian varian media postingan publik dijadwalkan pada Fase 4."
        ),
        ScraperDescriptor(
            platformId = "spotify",
            platformName = "Spotify",
            supportedDomains = listOf("open.spotify.com"),
            status = PlatformStatus.NOT_IMPLEMENTED,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = false,
                supportsAudio = true,
                publicAccessOnly = true,
                drmProtectedNeverBypassed = true
            ),
            notesEn = "DRM streams are never bypassed; public track/album metadata scope only.",
            notesId = "Stream DRM tidak pernah dilewati; hanya metadata lagu/album publik."
        ),
        ScraperDescriptor(
            platformId = "apple_music",
            platformName = "Apple Music",
            supportedDomains = listOf("music.apple.com"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = false,
                supportsAudio = true,
                publicAccessOnly = true,
                drmProtectedNeverBypassed = true
            ),
            notesEn = "Experimental official catalog preview clips only; full subscription/DRM tracks are never extracted.",
            notesId = "Hanya klip pratinjau katalog resmi eksperimental; trek penuh berlangganan/DRM tidak diekstrak."
        ),
        ScraperDescriptor(
            platformId = "pinterest",
            platformName = "Pinterest",
            supportedDomains = listOf("pinterest.com", "pin.it"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true
            ),
            notesEn = "Experimental public pin Open Graph media extraction; live verification pending.",
            notesId = "Ekstraksi media Open Graph pin publik eksperimental; verifikasi langsung menunggu."
        ),
        ScraperDescriptor(
            platformId = "threads",
            platformName = "Threads",
            supportedDomains = listOf("threads.net"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true,
                supportsCollection = true
            ),
            notesEn = "Experimental public post Open Graph media extraction; live verification pending.",
            notesId = "Ekstraksi media Open Graph postingan publik eksperimental; verifikasi langsung menunggu."
        ),
        ScraperDescriptor(
            platformId = "reddit",
            platformName = "Reddit",
            supportedDomains = listOf("reddit.com", "redd.it", "old.reddit.com"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 4",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsAudio = true,
                supportsImage = true,
                supportsCollection = true,
                supportsQualitySelection = true
            ),
            notesEn = "Experimental public post JSON media extraction; live endpoint/device verification pending.",
            notesId = "Ekstraksi media JSON postingan publik eksperimental; verifikasi endpoint/perangkat masih menunggu."
        ),
        ScraperDescriptor(
            platformId = "bilibili",
            platformName = "Bilibili",
            supportedDomains = listOf("bilibili.com", "b23.tv"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsAudio = true,
                supportsQualitySelection = true
            ),
            notesEn = "Experimental anonymous public MP4 only; login-gated qualities and DASH streams are not accessed.",
            notesId = "Hanya MP4 publik anonim eksperimental; kualitas yang perlu login dan stream DASH tidak diakses."
        ),
        ScraperDescriptor(
            platformId = "pixiv",
            platformName = "Pixiv",
            supportedDomains = listOf("pixiv.net"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = false,
                supportsImage = true,
                supportsCollection = true
            ),
            notesEn = "Experimental public artwork preview image extraction only; original-resolution or login-gated media is not bypassed.",
            notesId = "Ekstraksi gambar pratinjau karya publik eksperimental; media resolusi asli atau terkunci login tidak dilewati."
        ),
        ScraperDescriptor(
            platformId = "douyin",
            platformName = "Douyin",
            supportedDomains = listOf("douyin.com", "v.douyin.com"),
            status = PlatformStatus.NOT_IMPLEMENTED,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true
            ),
            notesEn = "Regional public endpoint feasibility audit pending.",
            notesId = "Audit kelayakan endpoint publik regional masih menunggu."
        ),
        ScraperDescriptor(
            platformId = "rednote",
            platformName = "RedNote / Xiaohongshu",
            supportedDomains = listOf("xiaohongshu.com", "xhslink.com"),
            status = PlatformStatus.NOT_IMPLEMENTED,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true,
                supportsCollection = true
            ),
            notesEn = "Public note image/video feasibility audit pending.",
            notesId = "Audit kelayakan gambar/video catatan publik masih menunggu."
        ),
        ScraperDescriptor(
            platformId = "bandcamp",
            platformName = "Bandcamp",
            supportedDomains = listOf("bandcamp.com"),
            status = PlatformStatus.EXPERIMENTAL,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = false,
                supportsAudio = true,
                supportsCollection = true
            ),
            notesEn = "Experimental public MP3 stream extraction only; purchase-gated tracks are never unlocked.",
            notesId = "Ekstraksi stream MP3 publik eksperimental; trek berbayar tidak dibuka."
        ),
        ScraperDescriptor(
            platformId = "terabox",
            platformName = "TeraBox",
            supportedDomains = listOf("terabox.com", "1024terabox.com", "teraboxapp.com"),
            status = PlatformStatus.NOT_IMPLEMENTED,
            plannedPhase = "Phase 7",
            capabilities = ScraperCapabilities(
                supportsVideo = true,
                supportsImage = true,
                supportsAudio = true
            ),
            notesEn = "Public share-link access subject to rate-limit & ToS review.",
            notesId = "Akses tautan berbagi publik tunduk pada tinjauan batas laju & ToS."
        )
    )

    fun createDefaultRegistry(
        httpClient: ScraperHttpClient = ScraperHttpClient()
    ): ScraperRegistry {
        val registry = ScraperRegistry()
        descriptors.forEach { spec ->
            if (spec.platformId == "tiktok") {
                registry.register(TikTokScraper(httpClient = httpClient))
            } else if (spec.platformId == "reddit") {
                registry.register(RedditScraper(httpClient = httpClient))
            } else if (spec.platformId == "bandcamp") {
                registry.register(BandcampScraper(httpClient = httpClient))
            } else if (spec.platformId == "apple_music") {
                registry.register(AppleMusicPreviewScraper(httpClient = httpClient))
            } else if (spec.platformId == "bilibili") {
                registry.register(BilibiliScraper(httpClient = httpClient))
            } else if (spec.platformId in setOf("instagram", "facebook", "x", "pinterest", "threads", "pixiv")) {
                registry.register(PublicOpenGraphScraper(spec = spec, httpClient = httpClient))
            } else {
                registry.register(RoadmapPlatformStubAdapter(spec = spec, httpClient = httpClient))
            }
        }
        return registry
    }
}
