import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

const MOCK_SOURCES = [{ id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' }]

test.describe('Camera toggle', () => {
  test('camera toggle button is visible on idle screen', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    await expect(page.getByText(/camera off/i)).toBeVisible()
    await app.close()
  })

  test('clicking camera toggle switches to camera on state', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    await page.getByText(/camera off/i).click()
    await expect(page.getByText(/camera on/i)).toBeVisible()
    await app.close()
  })

  test('clicking camera toggle again turns camera off', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    await page.getByText(/camera off/i).click()
    await page.getByText(/camera on/i).click()
    await expect(page.getByText(/camera off/i)).toBeVisible()
    await app.close()
  })
})
