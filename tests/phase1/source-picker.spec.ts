import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

const MOCK_SOURCES = [
  { id: 'screen:0:0', name: 'Entire Screen', thumbnail: '' },
  { id: 'window:1:0', name: 'Finder', thumbnail: '' }
]

test.describe('Source picker', () => {
  test('displays all sources returned by the API', async () => {
    const { app, page } = await launchApp()
    await page.exposeFunction('mockGetSources', () => MOCK_SOURCES)
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    for (const src of MOCK_SOURCES) {
      await expect(page.getByText(src.name)).toBeVisible()
    }
    await app.close()
  })

  test('first source is selected by default', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    const firstCard = page.getByText('Entire Screen').locator('..')
    await expect(firstCard).toHaveClass(/border-red-500/)
    await app.close()
  })

  test('clicking a source card selects it', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    await page.getByText('Finder').click()
    const finderCard = page.getByText('Finder').locator('..')
    await expect(finderCard).toHaveClass(/border-red-500/)
    await app.close()
  })

  test('shows "No sources found" message when API returns empty array', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: [] })
    await page.reload()
    await stubApi(page, { sources: [] })

    await expect(page.getByText(/no sources found/i)).toBeVisible()
    await app.close()
  })

  test('Start Recording button is disabled with no selection', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: [] })
    await page.reload()
    await stubApi(page, { sources: [] })

    const btn = page.getByRole('button', { name: /start recording/i })
    await expect(btn).toBeDisabled()
    await app.close()
  })

  test('Start Recording button is enabled when a source is selected', async () => {
    const { app, page } = await launchApp()
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })
    await page.reload()
    await stubApi(page, { sources: MOCK_SOURCES })

    const btn = page.getByRole('button', { name: /start recording/i })
    await expect(btn).toBeEnabled()
    await app.close()
  })
})
