package com.cuyax.app.core

import com.cuyax.app.core.model.FilenameTemplate
import com.cuyax.app.core.model.FilenameTokens
import com.cuyax.app.core.model.GalleryCategory
import com.cuyax.app.core.model.GalleryMediaItem
import com.cuyax.app.core.model.GallerySortOrder
import com.cuyax.app.core.model.MediaFormatSupport
import com.cuyax.app.core.model.PlayableMediaKind
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CuyaxCoreLogicTest {
    @Test
    fun filenameTemplateSanitizesAndFormatsTokens() {
        val formatted = FilenameTemplate.format(
            template = "{platform}_{id}_{quality}.{ext}",
            tokens = FilenameTokens(
                title = "Sample: Clip/Test?",
                platform = "tiktok",
                quality = "1080p",
                id = "741290",
                date = "2026-11-30",
                ext = "MP4"
            )
        )
        assertEquals("tiktok_741290_1080p.mp4", formatted)
        assertEquals("Sample_ClipTest", FilenameTemplate.sanitizeSegment("Sample: Clip/Test?"))
    }

    @Test
    fun mediaFormatSupportDetectsKindsAndGeneratesValidWav() {
        assertEquals(PlayableMediaKind.VIDEO, MediaFormatSupport.detectKind("clip.mp4"))
        assertEquals(PlayableMediaKind.AUDIO, MediaFormatSupport.detectKind("track.wav"))
        assertEquals(PlayableMediaKind.UNSUPPORTED, MediaFormatSupport.detectKind("archive.zip"))

        val wav = MediaFormatSupport.createOfflineWavBytes(1.0, 440.0, 22050)
        assertEquals("RIFF", String(wav.sliceArray(0..3), Charsets.US_ASCII))
        assertEquals("WAVE", String(wav.sliceArray(8..11), Charsets.US_ASCII))
        assertTrue(wav.size > 44)
    }

    @Test
    fun galleryFilterAndSortWorksByQueryAndOrder() {
        val items = listOf(
            GalleryMediaItem("1", "Bravo.mp4", "u1", "video/mp4", PlayableMediaKind.VIDEO, GalleryCategory.VIDEO, sizeBytes = 100, addedAtMs = 2),
            GalleryMediaItem("2", "Alpha.mp4", "u2", "video/mp4", PlayableMediaKind.VIDEO, GalleryCategory.VIDEO, sizeBytes = 300, addedAtMs = 1),
            GalleryMediaItem("3", "Song.mp3", "u3", "audio/mpeg", PlayableMediaKind.AUDIO, GalleryCategory.AUDIO, sizeBytes = 500, addedAtMs = 3)
        )

        val sortedByName = MediaFormatSupport.filterAndSort(items, GalleryCategory.VIDEO, "", GallerySortOrder.NAME)
        assertEquals(listOf("Alpha.mp4", "Bravo.mp4"), sortedByName.map { it.title })

        val sortedBySize = MediaFormatSupport.filterAndSort(items, GalleryCategory.VIDEO, "bravo", GallerySortOrder.SIZE)
        assertEquals(listOf("Bravo.mp4"), sortedBySize.map { it.title })
    }
}
