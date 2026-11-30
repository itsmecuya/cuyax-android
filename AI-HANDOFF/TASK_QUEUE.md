# CUYAX Task Queue

- [x] **TASK-001 (Phase 0):** Initialize CUYAX project identity (`com.cuyax.app`), Kotlin/Compose foundation, 5-screen navigation, Light/Dark pink themes, EN/ID support, `PlatformScraper` contract, docs, `AI-HANDOFF`, and interactive web preview.
- [x] **Phase 1 Enhancements (Prior Session):** Connect Android `SettingsViewModel` to `DataStore` preferences, implement adaptive `NavigationRail` for wide screens, add system Battery Saver monitoring (`BatteryManager`/`PowerManager`), and implement manual queue reordering + High Priority Battery Saver bypass.
- [x] **TASK-002 (Direct URL Downloader):** Implement real HTTP/HTTPS direct URL downloader (`OkHttp` streaming to `.part` files, `HEAD` + `Range: bytes=0-0` metadata probe, `206 Partial Content` HTTP Range resume, `WorkManager` foreground service + notifications, duplicate detection, cancellation/retry, and `MediaStore.Downloads` / legacy storage publishing + `ACTION_VIEW` open).
- [ ] **TASK-003 (Phase 3):** Build `ScraperRegistry` HTTP client abstraction, header profiles, error mapper, and health diagnostics.
- [ ] **TASK-004 (Phase 4):** Research and implement initial public-endpoint platform scrapers with real unit/fixture tests.
- [ ] **TASK-005 (Phase 5):** Expand `WorkManager` + `Room` multi-slot queue scheduling, concurrent download limits, and SAF folder export options.
- [ ] **TASK-006 (Phase 6):** Build local-first media tools progressively (starting with Shortlink Resolver and Image Converter/Scaler).
- [ ] **TASK-007 (Phase 7):** Evaluate and integrate additional roadmap platforms within legal/technical boundaries.
- [ ] **TASK-008 (Phase 8):** Connect `Gallery` screen directly to `MediaStore` media collections and filename template engine.
- [ ] **TASK-009 (Phase 9):** Implement GitHub-hosted cached remote config fetcher with schema validation.
- [ ] **TASK-010 (Phase 10):** Security, R8 compatibility, API 26–35 device testing, and release audit.
