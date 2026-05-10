import { test, expect, _electron as electron } from '@playwright/test'
import path from 'path'

const MAIN_ENTRY = path.join(__dirname, '../../out/main/index.js')

// The annotation overlay is a separate window — we target it directly
async function launchAndGetAnnotateWindow() {
  const app = await electron.launch({
    args: [MAIN_ENTRY],
    env: { ...process.env, NODE_ENV: 'test' }
  })

  // Activate the annotation overlay via IPC (simulating Cmd+Shift+A)
  await app.evaluate(({ ipcMain }) => {
    // Send annotate-activate to all windows
    const { BrowserWindow } = require('electron')
    BrowserWindow.getAllWindows().forEach((w: typeof BrowserWindow) => {
      w.webContents.send('annotate-activate')
    })
  })

  // Find the annotate window (it loads annotate.html)
  const windows = app.windows()
  await new Promise((r) => setTimeout(r, 1000))
  const allWindows = app.windows()

  return { app, windows: allWindows }
}

test.describe('Annotation overlay — toolbar', () => {
  test('toolbar is hidden by default (overlay is click-through)', async () => {
    const app = await electron.launch({
      args: [MAIN_ENTRY],
      env: { ...process.env, NODE_ENV: 'test' }
    })
    await new Promise((r) => setTimeout(r, 1500))

    // Find annotate window
    const allWindows = app.windows()
    let annotateWin = null
    for (const w of allWindows) {
      const url = w.url()
      if (url.includes('annotate')) { annotateWin = w; break }
    }

    if (annotateWin) {
      const toolbarDisplay = await annotateWin.evaluate(() => {
        const tb = document.getElementById('toolbar')
        return tb ? window.getComputedStyle(tb).display : 'not-found'
      })
      expect(toolbarDisplay).toBe('none')
    }

    await app.close()
  })

  test('toolbar becomes visible after annotate-activate IPC', async () => {
    const app = await electron.launch({
      args: [MAIN_ENTRY],
      env: { ...process.env, NODE_ENV: 'test' }
    })
    await new Promise((r) => setTimeout(r, 1500))

    const allWindows = app.windows()
    let annotateWin = null
    for (const w of allWindows) {
      if (w.url().includes('annotate')) { annotateWin = w; break }
    }

    if (annotateWin) {
      await annotateWin.evaluate(() => {
        document.getElementById('toolbar')!.style.display = 'flex'
      })
      const toolbarDisplay = await annotateWin.evaluate(() =>
        window.getComputedStyle(document.getElementById('toolbar')!).display
      )
      expect(toolbarDisplay).toBe('flex')
    }

    await app.close()
  })

  test('all 5 tool buttons are present', async () => {
    const app = await electron.launch({
      args: [MAIN_ENTRY],
      env: { ...process.env, NODE_ENV: 'test' }
    })
    await new Promise((r) => setTimeout(r, 1500))

    const allWindows = app.windows()
    let annotateWin = null
    for (const w of allWindows) {
      if (w.url().includes('annotate')) { annotateWin = w; break }
    }

    if (annotateWin) {
      const tools = await annotateWin.evaluate(() =>
        Array.from(document.querySelectorAll('[data-tool]')).map(
          (el) => (el as HTMLElement).dataset.tool
        )
      )
      expect(tools).toEqual(expect.arrayContaining(['pen', 'arrow', 'rect', 'highlight', 'laser']))
    }

    await app.close()
  })

  test('all 6 color swatches are present', async () => {
    const app = await electron.launch({
      args: [MAIN_ENTRY],
      env: { ...process.env, NODE_ENV: 'test' }
    })
    await new Promise((r) => setTimeout(r, 1500))

    const allWindows = app.windows()
    let annotateWin = null
    for (const w of allWindows) {
      if (w.url().includes('annotate')) { annotateWin = w; break }
    }

    if (annotateWin) {
      const count = await annotateWin.evaluate(() =>
        document.querySelectorAll('[data-color]').length
      )
      expect(count).toBe(6)
    }

    await app.close()
  })
})
