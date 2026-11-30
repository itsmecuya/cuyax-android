export interface AndroidArtifactEntry {
  path: string;
  category: 'Gradle' | 'Kotlin Core' | 'Compose Screens' | 'Scraper Contract' | 'AI Handoff' | 'Docs & Config';
  summary: string;
}

export const ANDROID_PROJECT_FILES: AndroidArtifactEntry[] = [
  { path: 'settings.gradle.kts', category: 'Gradle', summary: 'Root Gradle settings for :app module' },
  { path: 'gradle/libs.versions.toml', category: 'Gradle', summary: 'Free open-source version catalog (Compose, Material 3, OkHttp, Jsoup, WorkManager, DataStore)' },
  { path: 'app/build.gradle.kts', category: 'Gradle', summary: 'com.cuyax.app config (minSdk 26, targetSdk 35, Compose BOM)' },
  { path: 'app/src/main/AndroidManifest.xml', category: 'Kotlin Core', summary: 'Launcher activity + ACTION_SEND text/plain share receiver' },
  { path: 'app/src/main/java/com/cuyax/app/core/designsystem/Theme.kt', category: 'Kotlin Core', summary: 'Light (white + pink) and Dark (near-black + pink) Material 3 schemes' },
  { path: 'app/src/main/java/com/cuyax/app/core/database/DownloadHistoryEntity.kt', category: 'Kotlin Core', summary: 'Room @Entity for persistent download attempt history' },
  { path: 'app/src/main/java/com/cuyax/app/core/database/DownloadHistoryDao.kt', category: 'Kotlin Core', summary: 'Room @Dao with Flow observation, retry status update, and delete queries' },
  { path: 'app/src/main/java/com/cuyax/app/core/database/CuyaxDatabase.kt', category: 'Kotlin Core', summary: 'Room database singleton with initial sample history callback' },
  { path: 'app/src/main/java/com/cuyax/app/core/navigation/CuyaxDestination.kt', category: 'Kotlin Core', summary: '5-tab Compose NavigationBar & NavHost' },
  { path: 'app/src/main/java/com/cuyax/app/scraper/contract/PlatformScraper.kt', category: 'Scraper Contract', summary: 'PlatformScraper interface, ExtractionResult, ScraperRegistry, and UrlDetector' },
  { path: 'app/src/main/java/com/cuyax/app/feature/home/HomeScreen.kt', category: 'Compose Screens', summary: 'Home screen with URL intake, clipboard paste, empty recents, and platform catalog' },
  { path: 'app/src/main/java/com/cuyax/app/feature/downloads/DownloadsScreen.kt', category: 'Compose Screens', summary: 'Downloads Queue/Active/Completed/Failed tabs' },
  { path: 'app/src/main/java/com/cuyax/app/feature/tools/ToolsScreen.kt', category: 'Compose Screens', summary: 'Categorized built-in media tools roadmap' },
  { path: 'app/src/main/java/com/cuyax/app/feature/gallery/GalleryScreen.kt', category: 'Compose Screens', summary: 'Local Video/Images/Audio/Documents gallery tabs' },
  { path: 'app/src/main/java/com/cuyax/app/feature/settings/SettingsScreen.kt', category: 'Compose Screens', summary: 'Theme, EN/ID language, storage, preferences, and About CUYAX' },
  { path: 'AI-HANDOFF/PROJECT_STATE.json', category: 'AI Handoff', summary: 'Phase 0 / TASK-001 state & private cuyax-android GitHub sync tracking' },
  { path: 'AI-HANDOFF/TASK_QUEUE.md', category: 'AI Handoff', summary: 'Controlled Phase 0 to Phase 10 task queue' },
  { path: 'config/remote_config.schema.json', category: 'Docs & Config', summary: 'JSON schema for GitHub-hosted non-blocking remote config' },
  { path: '.github/workflows/android-ci.yml', category: 'Docs & Config', summary: 'Free GitHub Actions CI for Gradle unit tests and web checks' },
];

export const KOTLIN_CONTRACT_SNIPPET = `interface PlatformScraper {
    val platformId: String
    val displayName: String
    val isImplemented: Boolean
    fun canHandle(url: String): Boolean
    suspend fun extract(url: String): ExtractionResult
    fun health(): ScraperHealth
}`;
