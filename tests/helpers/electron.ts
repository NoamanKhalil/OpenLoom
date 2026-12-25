import { _electron as electron, ElectronApplication, Page } from '@playwright/test'
import path from 'path'

const MAIN_ENTRY = path.join(__dirname, '../../out/main/index.js')
const pageApp = new WeakMap<Page, ElectronApplication>()

function isMainWindow(page: Page): boolean {
  const url = page.url()
  return url.includes('index.html') || url.includes('renderer/index')
}

async function waitForMainWindow(app: ElectronApplication): Promise<Page> {
  const existing = app.windows().find(isMainWindow)
  if (existing) return existing

  const deadline = Date.now() + 10_000
  while (Date.now() < deadline) {
    const match = app.windows().find(isMainWindow)
    if (match) return match
    try {
      const opened = await app.waitForEvent('window', { timeout: 250 })
      if (isMainWindow(opened)) return opened
    } catch {
      // Keep polling until the main renderer window appears.
    }
  }

  throw new Error('OpenLoom main window did not open')
}

export async function launchApp(): Promise<{ app: ElectronApplication; page: Page }> {
  const app = await electron.launch({
    args: [MAIN_ENTRY],
    env: { ...process.env, NODE_ENV: 'test' }
  })
  const page = await waitForMainWindow(app)
  await page.waitForLoadState('domcontentloaded')
  pageApp.set(page, app)
  return { app, page }
}

// Stubs window.api so tests don't need real screen-recording permissions
export async function stubApi(
  page: Page,
  overrides: {
    sources?: Array<{ id: string; name: string; thumbnail: string }>
    saveResult?: string
  } = {}
) {
  const sources = overrides.sources ?? [
    { id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' },
    { id: 'window:1:0', name: 'Finder', thumbnail: '' }
  ]
  const saveResult = overrides.saveResult ?? '/Users/test/Movies/OpenLoom/recording-1234.webm'

  const app = pageApp.get(page)
  if (!app) {
    throw new Error('stubApi requires a page returned by launchApp()')
  }

  // contextBridge freezes window.api, so stub the main-process IPC handlers instead.
  await app.evaluate(
    ({ ipcMain }, payload) => {
      ipcMain.removeHandler('get-sources')
      ipcMain.handle('get-sources', async () => payload.sources)
      ipcMain.removeHandler('save-recording')
      ipcMain.handle('save-recording', async () => payload.saveResult)
    },
    { sources, saveResult }
  )
}
