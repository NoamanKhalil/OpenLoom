import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

const MOCK_SOURCES = [{ id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' }]
const MOCK_SAVE_PATH = '/Users/test/Movies/OpenLoom/recording-1234.webm'

// Stubs MediaRecorder so recording flow works without real capture hardware
async function stubMediaRecorder(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    class FakeMediaRecorder extends EventTarget {
      state: string = 'inactive'
      ondataavailable: ((e: { data: Blob }) => void) | null = null
      onstop: (() => void) | null = null

      start(_timeslice?: number) {
        this.state = 'recording'
        // emit a small data chunk immediately
        setTimeout(() => {
          this.ondataavailable?.({ data: new Blob(['fake'], { type: 'video/webm' }) })
        }, 50)
      }

      stop() {
        this.state = 'inactive'
        setTimeout(() => this.onstop?.(), 50)
      }
    }

    // @ts-ignore
    window.MediaRecorder = FakeMediaRecorder

    // stub getUserMedia to return a silent stream
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      const dest = ctx.createMediaStreamDestination()
      return dest.stream
    }
  })
}

test.describe('Recording flow', () => {
  test('transitions to recording state when Start is clicked', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)

    await page.getByRole('button', { name: /start recording/i }).click()
    await expect(page.getByText(/recording in progress/i)).toBeVisible()
    await app.close()
  })

  test('shows Stop Recording button while recording', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)

    await page.getByRole('button', { name: /start recording/i }).click()
    await expect(page.getByRole('button', { name: /stop recording/i })).toBeVisible()
    await app.close()
  })

  test('timer is visible and starts from 00:00 during recording', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)

    await page.getByRole('button', { name: /start recording/i }).click()
    await expect(page.getByText('00:00')).toBeVisible()
    await app.close()
  })

  test('returns to idle state after stop and shows saved path', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES, saveResult: MOCK_SAVE_PATH })
    await stubMediaRecorder(page)

    await page.getByRole('button', { name: /start recording/i }).click()
    await page.getByRole('button', { name: /stop recording/i }).click()

    await expect(page.getByText(/saved →/i)).toBeVisible({ timeout: 5000 })
    await expect(page.getByText(MOCK_SAVE_PATH)).toBeVisible()
    await expect(page.getByRole('button', { name: /start recording/i })).toBeVisible()
    await app.close()
  })
})
