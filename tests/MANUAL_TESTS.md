# OpenLoom — Manual Test Checklists

Manual tests cover hardware-dependent flows that automated e2e tests cannot verify.
Run these after `npm run build && npm run preview` on a real macOS machine.

---

## Phase 1 — Core Recording

### Setup
- [ ] macOS screen recording permission granted (System Settings → Privacy & Security → Screen Recording → OpenLoom)
- [ ] Microphone permission granted (or intentionally denied to test graceful fallback)
- `~/Movies/OpenLoom/` does not need to exist — the app should create it

---

### 1.1 App Launch
| # | Step | Expected |
|---|------|----------|
| 1 | Launch OpenLoom | Window opens, dark background, "OpenLoom" heading visible |
| 2 | Inspect source grid | At least one source thumbnail visible (your screen or an open window) |
| 3 | Thumbnails render | Each card shows a recognisable screenshot of the source, not a black or broken image |

---

### 1.2 Source Selection
| # | Step | Expected |
|---|------|----------|
| 4 | Click a source card | Card border turns red, others deselected |
| 5 | Click "Refresh" button | Source list reloads; new windows/screens appear if opened since launch |
| 6 | Select screen source | "Start Recording" button becomes enabled |
| 7 | Select window source | "Start Recording" button becomes enabled |

---

### 1.3 Recording Flow
| # | Step | Expected |
|---|------|----------|
| 8  | Click "Start Recording" | Source picker disappears; red pulsing indicator + "Recording in progress" shown |
| 9  | Wait 5 seconds | Timer counts up: 00:01, 00:02, 00:03, 00:04, 00:05 |
| 10 | Speak into mic | (No in-app indicator yet — verify after saving) |
| 11 | Click "Stop Recording" | "Saving recording…" spinner appears briefly |
| 12 | Save completes | "Saved →" banner shows full path; Finder opens and highlights the file |
| 13 | "Start Recording" button returns | Source picker visible again; previous source still selected |

---

### 1.4 Saved File Verification
| # | Step | Expected |
|---|------|----------|
| 14 | Open file in Finder | File exists at `~/Movies/OpenLoom/recording-<timestamp>.webm` |
| 15 | Open file in QuickTime / IINA | Video plays — screen content visible, no black frame at start |
| 16 | Check audio (if mic was granted) | Voice clearly audible; no clipping or silence throughout |
| 17 | Check video duration | Duration matches how long you recorded (±1s) |
| 18 | Record a second time | New `.webm` file created alongside first; no overwrite |

---

### 1.5 Permission Denied Scenarios
| # | Step | Expected |
|---|------|----------|
| 19 | Deny screen recording permission, launch app | Source grid is empty; "No sources found. Grant screen recording permission…" message shown |
| 20 | Deny mic permission, start recording | Recording still starts; saved file has video but no audio track (or system audio if available) |

---

### 1.6 Edge Cases
| # | Step | Expected |
|---|------|----------|
| 21 | Record for 5+ minutes | File saves successfully; no crash or memory issue |
| 22 | Close window while recording | App handles gracefully — either stops recording and saves, or prompts user |
| 23 | Disk nearly full (< 100 MB free) | Error banner shown after save attempt; no silent data loss |

---

---

## Phase 2 — Webcam bubble, Tray, Global Shortcuts

### Setup
- Camera permission granted (System Settings → Privacy & Security → Camera → OpenLoom)
- Previous Phase 1 tests still passing

---

### 2.1 Menu Bar Tray
| # | Step | Expected |
|---|------|----------|
| 1 | Launch app | A small circle icon appears in the menu bar |
| 2 | Right-click / click tray icon | Menu shows: Start Recording (enabled), Stop Recording (disabled), Show OpenLoom, Quit |
| 3 | Click "Show OpenLoom" from tray | Main window comes to front if hidden |
| 4 | Click "Quit" from tray | App exits completely |

---

### 2.2 Global Shortcuts
| # | Step | Expected |
|---|------|----------|
| 5 | Press ⌘⇧R with app in background | Recording starts; tray icon turns red |
| 6 | Press ⌘⇧S while recording | Recording stops and saves; tray icon returns to default |
| 7 | Press ⌘⇧R while already recording | Nothing happens (shortcut is a no-op) |
| 8 | Press ⌘⇧S while not recording | Nothing happens |

---

### 2.3 Tray recording controls
| # | Step | Expected |
|---|------|----------|
| 9  | Click "Start Recording" from tray menu | Recording starts; "Stop Recording" becomes enabled in tray menu |
| 10 | Click "Stop Recording" from tray menu | Recording stops and saves; tray menu reverts |

---

### 2.4 Camera bubble — off
| # | Step | Expected |
|---|------|----------|
| 11 | Leave camera toggle OFF, record | No cam bubble appears on screen; recording is screen-only |
| 12 | Open saved MP4 | No webcam inset in the video |

---

### 2.5 Camera bubble — on
| # | Step | Expected |
|---|------|----------|
| 13 | Toggle camera ON | Button turns blue: "Camera on — bubble will appear" |
| 14 | Click Start Recording | A circular webcam bubble appears floating in the bottom-right corner |
| 15 | Drag the cam bubble | It moves freely around the screen |
| 16 | Hover over cam bubble | A small ✕ close button appears |
| 17 | Click ✕ | Cam bubble hides; recording continues without it |
| 18 | Stop recording | Cam bubble disappears |
| 19 | Open saved MP4 | Webcam inset visible in bottom-right corner of the video |
| 20 | Cam bubble does NOT appear in the recording | The floating window is excluded from capture |

---

### 2.6 Camera permission denied
| # | Step | Expected |
|---|------|----------|
| 21 | Deny camera permission, toggle cam ON, start recording | Recording proceeds; cam bubble shows "No camera" fallback; saved MP4 has no cam inset |

---

---

## Phase 3 — Annotation Overlay

### Setup
- App running (`npm run dev`)
- Phase 1 & 2 manual tests still passing

---

### 3.1 Activation
| # | Step | Expected |
|---|------|----------|
| 1 | Press ⌘⇧A | Toolbar appears at top-center of screen; cursor changes to crosshair |
| 2 | Press ⌘⇧A again | Toolbar disappears; cursor returns to normal; underlying apps are interactive again |
| 3 | Press Esc while annotating | Toolbar hides; annotation mode deactivated |
| 4 | Click "✕ Done" in toolbar | Same as Esc |

---

### 3.2 Drawing tools
| # | Step | Expected |
|---|------|----------|
| 5  | Select Pen ✏️, draw on screen | Smooth freehand stroke appears |
| 6  | Select Arrow ↗, drag across screen | Arrow with filled head drawn from start to end |
| 7  | Select Rect ▭, drag across screen | Rectangle outline drawn |
| 8  | Select Highlight 🖍, drag across screen | Thick semi-transparent stroke (like a highlighter) |
| 9  | Select Laser 🔴, move mouse | Glowing red dot follows cursor; fades after cursor stops; no persistent mark |

---

### 3.3 Colors
| # | Step | Expected |
|---|------|----------|
| 10 | Select each color swatch and draw | Stroke renders in the chosen color |
| 11 | Active color swatch has a white border ring | Visual indicator of selected color |

---

### 3.4 Undo & Clear
| # | Step | Expected |
|---|------|----------|
| 12 | Draw 3 strokes, press ⌘Z | Last stroke removed; previous two remain |
| 13 | Click "↩ Undo" button | Same as ⌘Z |
| 14 | Click "🗑 Clear" | All strokes removed; canvas blank |

---

### 3.5 Recording integration
| # | Step | Expected |
|---|------|----------|
| 15 | Start recording, activate annotation (⌘⇧A), draw | Annotations are visible on screen while recording |
| 16 | Stop recording, open saved MP4 | Annotations appear in the video exactly as drawn |
| 17 | Annotations persist between activations | Deactivating and re-activating keeps existing strokes |
| 18 | Clear, deactivate | Canvas is empty when re-activated |

---

---

## Phase 4 — Trim Editor

### Setup
- Record a short clip (10–30 seconds) using the app
- Click "✂️ Trim" in the saved banner

---

### 4.1 Trim window opens
| # | Step | Expected |
|---|------|----------|
| 1 | Click "✂️ Trim" | A new window opens titled "Trim Recording" |
| 2 | Video loads in the preview | The recording plays correctly in the preview area |
| 3 | Timeline shows full duration | Both in/out handles at 0% and 100% respectively |
| 4 | Time labels show correct values | In = 00:00.0, Out = recording duration |

---

### 4.2 Timeline handles
| # | Step | Expected |
|---|------|----------|
| 5 | Drag the left (in) handle right | In-point moves; left label updates; video seeks to in-point |
| 6 | Drag the right (out) handle left | Out-point moves; right label updates; video seeks to out-point |
| 7 | "X selected" label updates | Shows duration between in and out points |
| 8 | Click anywhere on the timeline | Playhead jumps to that position |
| 9 | Handles cannot cross each other | In cannot go past out; out cannot go past in |

---

### 4.3 Preview playback
| # | Step | Expected |
|---|------|----------|
| 10 | Click "▶ Preview" | Video plays from in-point |
| 11 | Playhead moves during playback | White line tracks current position |
| 12 | Playback stops at out-point | Video pauses when it reaches the out handle |
| 13 | Click "⏸ Pause" | Video pauses; button reverts to "▶ Preview" |
| 14 | Click "▶ Preview" again | Resumes from in-point |

---

### 4.4 Export
| # | Step | Expected |
|---|------|----------|
| 15 | Set in/out points, click "✂️ Export Trimmed" | Button shows "Exporting…" |
| 16 | Export completes | "Saved → /path/recording_trimmed.mp4" shown; Finder opens to file |
| 17 | Open trimmed file | Duration matches selected range (±0.5s) |
| 18 | Video/audio quality unchanged | No visible re-encoding artifacts for short clips |
| 19 | Click "Cancel" | Trim window closes; original file untouched |
| 20 | Click "✂️ Trim" again on same recording | Trim window reopens with that file loaded |

---

---

## Phase 6 — Settings UI

### Setup
- App running (`npm run dev`)
- Previous phases still working

---

### 6.1 Navigation
| # | Step | Expected |
|---|------|----------|
| 1 | Click ⚙️ in title bar | Settings screen slides in; ⚙️ turns highlighted |
| 2 | Click ← Back | Returns to recording screen; settings icon returns to normal |
| 3 | Open settings while recording is active | Settings screen accessible; recording continues unaffected |

---

### 6.2 Recording Quality
| # | Step | Expected |
|---|------|----------|
| 4 | Click "720p" | Button highlights red |
| 5 | Click "1080p" | Button highlights red; 720p deselects |
| 6 | Click "4K" | Button highlights red |
| 7 | Save settings, make a recording at 720p vs 1080p | 1080p file is noticeably larger |

---

### 6.3 Save Location
| # | Step | Expected |
|---|------|----------|
| 8  | Current save location shown in settings | Matches `~/Movies/OpenLoom` on first launch |
| 9  | Click "Change…" | macOS folder picker opens |
| 10 | Pick a new folder | Path updates in the settings field |
| 11 | Save settings, make a recording | New recording appears in the chosen folder |
| 12 | Relaunch app, open settings | New save location is still set (persisted) |

---

### 6.4 Microphone
| # | Step | Expected |
|---|------|----------|
| 13 | Dropdown shows "System Default" + available mics | At least one mic listed |
| 14 | Select a specific mic, save, record | Recording uses that mic (verify by listening) |
| 15 | Set mic back to "System Default" | Uses system default mic |

---

### 6.5 Camera
| # | Step | Expected |
|---|------|----------|
| 16 | Dropdown shows "System Default" + available cameras | At least one camera listed |
| 17 | Select specific camera, save, enable cam, record | Camera bubble shows feed from selected camera |
| 18 | Relaunch, open settings | Selected camera is still set |

---

### 6.6 Persistence
| # | Step | Expected |
|---|------|----------|
| 19 | Change all settings, save, quit, relaunch | All settings restored correctly |
| 20 | Settings saved to `~/Library/Application Support/openloom/settings.json` | JSON file exists with correct values |

---

## Future Phases
- Phase 7: Packaging / auto-update
