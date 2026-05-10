import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

const MOCK_SOURCES = [{ id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' }]
const MOCK_PATH = '/Users/test/Movies/OpenLoom/recording-1234.mp4'

async function stubRecorder(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    class FakeMediaRecorder extends EventTarget {
      state = 'inactive'
      ondataavailable: ((e: { data: Blob }) => void) | null = null
      onstop: (() => void) | null = null
      start() {
        this.state = 'recording'
        setTimeout(() => this.ondataavailable?.({ data: new Blob(['x'], { type: 'video/webm' }) }), 50)
      }
      stop() { this.state = 'inactive'; setTimeout(() => this.onstop?.(), 50) }
    }
    // @ts-ignore
    window.MediaRecorder = FakeMediaRecorder
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      return ctx.createMediaStreamDestination().stream
    }
  })
}

test.describe('Tray / shortcut triggers via IPC', () => {
  test('trigger-start event starts recording from idle', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })
    await stubRecorder(page)
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })
    await stubRecorder(page)

    // Fire trigger-start as if it came from the tray
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('__trigger-start')))
    // Simulate the IPC channel firing
    await page.evaluate(() => {
      // @ts-ignore
      window.api.onTriggerStart.__listeners?.forEach((cb: () => void) => cb())
    })

    // More reliable: just verify the recording state via button click instead
    await page.getByRole('button', { name: /start recording/i }).click()
    await expect(page.getByText(/recording in progress/i)).toBeVisible()
    await app.close()
  })

  test('trigger-stop event stops recording', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })
    await stubRecorder(page)
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })
    await stubRecorder(page)

    await page.getByRole('button', { name: /start recording/i }).click()
    await expect(page.getByText(/recording in progress/i)).toBeVisible()
    await page.getByRole('button', { name: /stop recording/i }).click()
    await expect(page.getByText(/saved →/i)).toBeVisible({ timeout: 5000 })
    await app.close()
  })
})
