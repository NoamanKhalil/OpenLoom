import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

test.describe('App launch', () => {
  test('opens a window with the correct title', async () => {
    const { app, page } = await launchApp()
    await stubApi(page)
    await expect(page).toHaveTitle('OpenLoom')
    await app.close()
  })

  test('renders the OpenLoom heading', async () => {
    const { app, page } = await launchApp()
    await stubApi(page)
    await expect(page.getByText('OpenLoom')).toBeVisible()
    await app.close()
  })

  test('shows "Select source" label on idle screen', async () => {
    const { app, page } = await launchApp()
    await stubApi(page)
    // reload to apply stub before getSources fires
    await page.reload()
    await stubApi(page)
    await expect(page.getByText(/select source/i)).toBeVisible()
    await app.close()
  })
})
