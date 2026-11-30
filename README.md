# CUYAX

**DOWNLOAD ANYTHING.**

Independent, local-first Android Multi-Platform Downloader and Media Utility (`com.cuyax.app` / `com.aistudio.cuyax.kzmprt`).

## Architecture & Features

- **Native Kotlin + Jetpack Compose + Material 3:** Adaptive `NavigationBar` / `NavigationRail` shell, Edge-to-Edge layout, Light/Dark/System themes with pink accents, and bundled `Plus Jakarta Sans`, `DM Sans`, and `JetBrains Mono` typography.
- **Home (`HomeScreen`):** Universal URL intake, clipboard paste, `ACTION_SEND` share intent handling, localized URL validation, modular `PlatformScraper` status inspection, Room attempt logging, completed recents, and a 16-platform roadmap overview.
- **Downloads (`DownloadsScreen`):** Queue/Active/Completed/Failed tabs with counts, Room-backed persistent attempt history, search, status filter chips, swipe-to-dismiss with undo, multi-select batch Retry/Delete, and JSON backup Export/Import via Storage Access Framework.
- **Tools (`ToolsScreen`):** Categorized local-first media tool catalog (`Video & Audio`, `Images & Docs`, `Discovery & Links`) with interactive native engine specification dialogs.
- **Gallery (`GalleryScreen`):** Local media browser with Storage Access Framework document picker, built-in offline 440Hz WAV preview sample, search & sort (`Newest`, `Name`, `Size`), and native `MediaPlayer`/`VideoView` preview with seek bar, mute, playback speed (`1x`–`2x`), and fullscreen video dialog.
- **Settings (`SettingsScreen`):** Persistent Jetpack DataStore preferences for theme, EN/ID language, target folder, filename template with live output preview, Wi-Fi only toggle, clipboard detection, concurrent download limit, reset, and Android project architecture inspector.

## Repository Layout

- `app/` — Native Android Kotlin + Jetpack Compose application
- `docs/` — Architecture, roadmap, independence policy, and platform research template
- `config/` — Remote configuration JSON schema and example
- `AI-HANDOFF/` — Development governance, state tracking, task queue, and evidence logs
- `.github/workflows/` — GitHub Actions CI for Android unit tests
