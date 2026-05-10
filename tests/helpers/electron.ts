import { _electron as electron, ElectronApplication, Page } from '@playwright/test'
import path from 'path'

const MAIN_ENTRY = path.join(__dirname, '../../out/main/index.js')

export async function launchApp(): Promise<{ app: ElectronApplication; page: Page }> {
  const app = await electron.launch({
    args: [MAIN_ENTRY],
    env: { ...process.env, NODE_ENV: 'test' }
  })
  const page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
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

  await page.evaluate(
    ({ sources, saveResult }) => {
      ;(window as Window & typeof globalThis & { api: unknown }).api = {
        getSources: () => Promise.resolve(sources),
        saveRecording: () => Promise.resolve(saveResult)
      }
    },
    { sources, saveResult }
  )
}
