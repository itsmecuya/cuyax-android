# Screenshot & Visual Verification Manifest

## Status Summary
- **Web Preview Server**: Verified HTTP `200 OK` on `http://127.0.0.1:3000/` (Express static + `/api/http` proxy).
- **Live Headless Browser Screenshots (Chromium / Playwright)**: **BLOCKED** — Neither Chromium nor Playwright browser binaries are installed inside the `/app/applet` runtime environment, so automated DOM/screenshot rendering could not be executed live.

## Existing & Placeholder Distribution Assets
| Asset Path | Status | Description |
|---|---|---|
| `public/assets/cuyax-mark.svg` | Verified | Official CUYAX C-X obsidian/pink emblem |
| `public/assets/aistudio/qris_5b19eafb.jpg` | Verified | PapSky QRIS code (`NMID ID1022193763185`) |
| `distribution/screenshots/.gitkeep` | Placeholder | Target directory for release screenshots once captured on device/emulator or desktop Chromium |

## Required Manual / CI Capture Targets
1. Splash & Adaptive Theme (Dark Obsidian + Daylight Light)
2. Home Page + Platform Discovery Grid (18 platforms)
3. Floating Download Queue Bubble (Active / Paused / ETA Telemetry)
4. Settings Main Menu + Diagnostics Redacted Probe Output
5. Community Welcome Modal & Official Update Modal
