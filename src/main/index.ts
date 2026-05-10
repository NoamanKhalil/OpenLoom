import {
  app,
  BrowserWindow,
  ipcMain,
  desktopCapturer,
  shell,
  Tray,
  Menu,
  globalShortcut,
  nativeImage,
  screen as electronScreen,
  session,
  dialog
} from 'electron'
import { join } from 'path'
import { homedir } from 'os'
import { readFileSync, writeFileSync } from 'fs'
import { mkdir, writeFile, unlink } from 'fs/promises'
import { spawn } from 'child_process'
import { deflateSync } from 'zlib'
import ffmpegStatic from 'ffmpeg-static'

// In a packaged app the ffmpeg binary lives outside the asar archive
const ffmpegPath = app.isPackaged
  ? join(process.resourcesPath, 'ffmpeg')
  : (ffmpegStatic as string)

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

interface AppSettings {
  saveLocation: string
  resolution: '720p' | '1080p' | '4K'
  micDeviceId: string
  cameraDeviceId: string
}

const DEFAULT_SETTINGS: AppSettings = {
  saveLocation: join(homedir(), 'Movies', 'OpenLoom'),
  resolution: '1080p',
  micDeviceId: '',
  cameraDeviceId: ''
}

let _settings: AppSettings | null = null

function getSettings(): AppSettings {
  if (_settings) return _settings
  try {
    const raw = readFileSync(join(app.getPath('userData'), 'settings.json'), 'utf8')
    _settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    _settings = { ...DEFAULT_SETTINGS }
  }
  return _settings!
}

function persistSettings(s: AppSettings) {
  _settings = s
  writeFileSync(join(app.getPath('userData'), 'settings.json'), JSON.stringify(s, null, 2))
}

let mainWindow: BrowserWindow | null = null
let camWindow: BrowserWindow | null = null
let annotateWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isRecording = false
let isAnnotating = false

// ---------------------------------------------------------------------------
// Programmatic tray icon (22x22 PNG, no asset file needed)
// ---------------------------------------------------------------------------

function crc32(buf: Buffer): number {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  let crc = 0xffffffff
  for (const byte of buf) crc = t[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crcBuf])
}

function makeTrayIcon(recording: boolean) {
  const size = 22
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8   // bit depth
  ihdr[9] = 6   // RGBA

  const cx = size / 2
  const cy = size / 2
  const radius = size / 2 - 3
  const rows: Buffer[] = []

  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4)
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx
      const dy = y + 0.5 - cy
      const alpha = Math.sqrt(dx * dx + dy * dy) <= radius ? 255 : 0
      const i = 1 + x * 4
      row[i] = recording ? 255 : 0     // R
      row[i + 1] = recording ? 59 : 0  // G
      row[i + 2] = recording ? 48 : 0  // B
      row[i + 3] = alpha
    }
    rows.push(row)
  }

  const png = Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(Buffer.concat(rows))),
    pngChunk('IEND', Buffer.alloc(0))
  ])

  const img = nativeImage.createFromBuffer(png)
  if (!recording) img.setTemplateImage(true)
  return img
}

// ---------------------------------------------------------------------------
// Tray
// ---------------------------------------------------------------------------

function updateTrayMenu() {
  if (!tray) return
  tray.setImage(makeTrayIcon(isRecording))
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Start Recording',
        enabled: !isRecording,
        click: () => mainWindow?.webContents.send('trigger-start')
      },
      {
        label: 'Stop Recording',
        enabled: isRecording,
        click: () => mainWindow?.webContents.send('trigger-stop')
      },
      { type: 'separator' },
      { label: 'Show OpenLoom', click: () => { mainWindow?.show(); mainWindow?.focus() } },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() }
    ])
  )
}

function createTray() {
  tray = new Tray(makeTrayIcon(false))
  tray.setToolTip('OpenLoom')
  updateTrayMenu()
}

// ---------------------------------------------------------------------------
// Cam overlay window — no content protection so it appears in the recording
// ---------------------------------------------------------------------------

function createCamOverlay() {
  const { width, height } = electronScreen.getPrimaryDisplay().workAreaSize

  // Allow camera and screen-capture permissions in all renderer windows
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(['media', 'display-capture'].includes(permission))
  })
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return ['media', 'display-capture'].includes(permission)
  })

  camWindow = new BrowserWindow({
    width: 200,
    height: 200,
    x: width - 220,
    y: height - 220,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false
    }
  })
  camWindow.setAlwaysOnTop(true, 'floating')

  if (process.env['ELECTRON_RENDERER_URL']) {
    // Use URL() to avoid double-slash when ELECTRON_RENDERER_URL has a trailing slash
    camWindow.loadURL(new URL('cam.html', process.env['ELECTRON_RENDERER_URL']).href)
  } else {
    camWindow.loadFile(join(__dirname, '../renderer/cam.html'))
  }

  camWindow.webContents.on('did-fail-load', (_e, code, desc) => {
    console.error('[cam] failed to load:', code, desc)
  })
}

// ---------------------------------------------------------------------------
// Main window
// ---------------------------------------------------------------------------

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 560,
    height: 720,
    minWidth: 480,
    minHeight: 600,
    resizable: true,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#171717',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false
    }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// ---------------------------------------------------------------------------
// Annotation overlay — fullscreen transparent canvas, click-through when idle
// ---------------------------------------------------------------------------

function createAnnotateOverlay() {
  const { width, height } = electronScreen.getPrimaryDisplay().bounds
  annotateWindow = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    show: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: false
    }
  })
  annotateWindow.setIgnoreMouseEvents(true, { forward: true })
  annotateWindow.setAlwaysOnTop(true, 'screen-saver')

  if (process.env['ELECTRON_RENDERER_URL']) {
    annotateWindow.loadURL(new URL('annotate.html', process.env['ELECTRON_RENDERER_URL']).href)
  } else {
    annotateWindow.loadFile(join(__dirname, '../renderer/annotate.html'))
  }
}

function toggleAnnotate() {
  if (!annotateWindow) return
  isAnnotating = !isAnnotating
  if (isAnnotating) {
    annotateWindow.setIgnoreMouseEvents(false)
    annotateWindow.webContents.send('annotate-activate')
  } else {
    annotateWindow.setIgnoreMouseEvents(true, { forward: true })
    annotateWindow.webContents.send('annotate-deactivate')
  }
}

// ---------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------

app.whenReady().then(() => {
  createWindow()
  createTray()
  createCamOverlay()
  createAnnotateOverlay()

  globalShortcut.register('CommandOrControl+Shift+R', () => {
    if (!isRecording) mainWindow?.webContents.send('trigger-start')
  })
  globalShortcut.register('CommandOrControl+Shift+S', () => {
    if (isRecording) mainWindow?.webContents.send('trigger-stop')
  })
  globalShortcut.register('CommandOrControl+Shift+A', () => toggleAnnotate())

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().filter((w) => w !== camWindow && w !== annotateWindow).length === 0) {
      createWindow()
    }
  })
})

app.on('will-quit', () => globalShortcut.unregisterAll())

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ---------------------------------------------------------------------------
// IPC handlers
// ---------------------------------------------------------------------------

ipcMain.on('recording-state-changed', (_event, recording: boolean, camEnabled: boolean) => {
  isRecording = recording
  updateTrayMenu()
  if (recording && camEnabled) {
    camWindow?.webContents.send('cam-device-id', getSettings().cameraDeviceId)
    camWindow?.show()
  } else {
    camWindow?.hide()
  }
})

ipcMain.handle('hide-cam', () => camWindow?.hide())

ipcMain.handle('deactivate-annotate', () => { if (isAnnotating) toggleAnnotate() })

ipcMain.handle('get-settings', () => getSettings())

ipcMain.handle('save-settings', (_event, settings: AppSettings) => {
  persistSettings(settings)
})

ipcMain.handle('pick-save-folder', async () => {
  const result = await dialog.showOpenDialog({ properties: ['openDirectory'], defaultPath: getSettings().saveLocation })
  return result.canceled ? null : result.filePaths[0]
})

ipcMain.handle('show-in-finder', (_event, filepath: string) => {
  shell.showItemInFolder(filepath)
})


ipcMain.handle('get-sources', async () => {
  const sources = await desktopCapturer.getSources({
    types: ['screen', 'window'],
    thumbnailSize: { width: 400, height: 225 },
    fetchWindowIcons: false
  })
  return sources.map((s) => ({
    id: s.id,
    name: s.name,
    thumbnail: s.thumbnail.toDataURL()
  }))
})

ipcMain.handle('save-recording', async (_event, buffer: ArrayBuffer) => {
  const dir = getSettings().saveLocation
  await mkdir(dir, { recursive: true })

  const ts = Date.now()
  const webmPath = join(dir, `recording-${ts}.webm`)
  const mp4Path = join(dir, `recording-${ts}.mp4`)

  await writeFile(webmPath, Buffer.from(buffer))

  await new Promise<void>((resolve, reject) => {
    const ff = spawn(ffmpegPath as string, [
      '-i', webmPath,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '22',
      '-c:a', 'aac',
      '-movflags', '+faststart',
      mp4Path
    ])
    ff.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))
    )
  })

  await unlink(webmPath)
  shell.showItemInFolder(mp4Path)
  return mp4Path
})
