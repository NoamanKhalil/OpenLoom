import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

const MOCK_SOURCES = [{ id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' }]

test.describe('Shortcut hints', () => {
  test('idle screen shows start shortcut hint', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    await expect(page.getByText(/⌘⇧R/)).toBeVisible()
    await app.close()
  })

  test('recording screen shows stop shortcut hint', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    // stub MediaRecorder so recording flow works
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

    await page.getByRole('button', { name: /start recording/i }).click()
    await expect(page.getByText(/⌘⇧S/)).toBeVisible()
    await app.close()
  })
})
