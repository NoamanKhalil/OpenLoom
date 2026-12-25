# OpenLoom — Product Doc

The GitHub repository description calls OpenLoom a free open-source alternative to Loom. The package describes it as an offline screen recorder for macOS.

- **Platform:** macOS desktop app (Electron)
- **Status:** Version 0.1.0. Pricing is not listed in the repository. The repository is public on GitHub and does not include a LICENSE file.
- **Repositories:** [NoamanKhalil/OpenLoom](https://github.com/NoamanKhalil/OpenLoom)

## Core

- Record a screen or a window chosen from a grid of source thumbnails, with microphone audio. If the microphone is unavailable, recording still starts without an audio track.
- Recordings save as MP4 files. The default save location is `~/Movies/OpenLoom/`. After a successful save, Finder highlights the saved file.
- Menu bar tray with Start Recording, Stop Recording, Show OpenLoom, and Quit.
- Global shortcuts: Cmd-Shift-R to start recording, Cmd-Shift-S to stop recording, and Cmd-Shift-A to toggle the annotation overlay.
- Webcam bubble: a draggable circular camera overlay that can be shown while recording.
- Annotation overlay (Cmd-Shift-A): pen, arrow, rectangle, highlight, and laser pointer, with colors, undo, and clear.
- Settings: recording quality (720p, 1080p, 4K), save location, microphone choice, and camera choice.

## Platform and tech

- Electron, React, TypeScript, and ffmpeg-static.
- Playwright end-to-end tests for launch, source picking, recording flow, camera toggle, shortcut hints, tray/shortcut triggers, the annotation toolbar, and the settings UI.
- `electron-builder` is configured for a macOS DMG (`npm run make`). The manual test checklist lists packaging and auto-update as a future phase. Auto-update is not implemented in the app.

## Documentation notes

There is no README. Feature behavior above is taken from the application source, `package.json`, the Playwright tests, and `tests/MANUAL_TESTS.md`. The GitHub repository has no homepage, and this repository does not include a live product site.
