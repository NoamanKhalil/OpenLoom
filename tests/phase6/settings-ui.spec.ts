import { test, expect } from '@playwright/test'
import { launchApp, stubApi } from '../helpers/electron'

test.describe('Settings screen', () => {
  test('gear icon is visible in the title bar', async () => {
    const { app, page } = await launchApp()
    await expect(page.getByTitle('Settings')).toBeVisible()
    await app.close()
  })

  test('clicking gear icon navigates to settings screen', async () => {
    const { app, page } = await launchApp()

    // Stub getSettings so the settings panel loads
    await page.evaluate(() => {
      // @ts-ignore
      window.api.getSettings = () => Promise.resolve({
        saveLocation: '/Users/test/Movies/OpenLoom',
        resolution: '1080p',
        micDeviceId: '',
        cameraDeviceId: ''
      })
      // @ts-ignore
      window.api.saveSettings = () => Promise.resolve()
      // @ts-ignore
      window.api.pickSaveFolder = () => Promise.resolve(null)
    })

    await page.getByTitle('Settings').click()
    await expect(page.getByText('Recording Quality')).toBeVisible()
    await expect(page.getByText('Save Location')).toBeVisible()
    await app.close()
  })

  test('Back button returns to main screen', async () => {
    const { app, page } = await launchApp()

    await page.evaluate(() => {
      // @ts-ignore
      window.api.getSettings = () => Promise.resolve({
        saveLocation: '/Users/test/Movies/OpenLoom',
        resolution: '1080p', micDeviceId: '', cameraDeviceId: ''
      })
      // @ts-ignore
      window.api.saveSettings = () => Promise.resolve()
      // @ts-ignore
      window.api.pickSaveFolder = () => Promise.resolve(null)
    })

    await page.getByTitle('Settings').click()
    await expect(page.getByText('← Back')).toBeVisible()
    await page.getByText('← Back').click()
    await expect(page.getByText('Select source')).toBeVisible()
    await app.close()
  })

  test('quality buttons are present (720p, 1080p, 4K)', async () => {
    const { app, page } = await launchApp()

    await page.evaluate(() => {
      // @ts-ignore
      window.api.getSettings = () => Promise.resolve({
        saveLocation: '/tmp', resolution: '1080p', micDeviceId: '', cameraDeviceId: ''
      })
      // @ts-ignore
      window.api.saveSettings = () => Promise.resolve()
    })

    await page.getByTitle('Settings').click()
    await expect(page.getByRole('button', { name: '720p' })).toBeVisible()
    await expect(page.getByRole('button', { name: '1080p' })).toBeVisible()
    await expect(page.getByRole('button', { name: '4K' })).toBeVisible()
    await app.close()
  })
})
