import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

const MOCK_SOURCES = [{ id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' }]
const MOCK_PATH = '/Users/test/Movies/OpenLoom/recording-1234.mp4'

test.describe('Trim button in saved banner', () => {
  test('Trim button appears after a recording is saved', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })

    // Stub MediaRecorder so we can complete a recording flow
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
    await page.getByRole('button', { name: /stop recording/i }).click()
    await expect(page.getByRole('button', { name: /trim/i })).toBeVisible({ timeout: 5000 })
    await app.close()
  })

  test('Show in Finder and Trim buttons both appear', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_PATH })

    await page.evaluate(() => {
      class FakeMediaRecorder extends EventTarget {
        state = 'inactive'
        ondataavailable: ((e: { data: Blob }) => void) | null = null
        onstop: (() => void) | null = null
        start() { this.state = 'recording'; setTimeout(() => this.ondataavailable?.({ data: new Blob(['x'], { type: 'video/webm' }) }), 50) }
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
    await page.getByRole('button', { name: /stop recording/i }).click()
    await expect(page.getByText(/show in finder/i)).toBeVisible({ timeout: 5000 })
    await expect(page.getByRole('button', { name: /trim/i })).toBeVisible({ timeout: 5000 })
    await app.close()
  })
})
