import { defineConfig } from '@playwright/test'
import path from 'path'

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: 1,
  reporter: [['html', { outputFolder: 'playwright-report', open: 'never' }], ['list']],
  use: {
    // shared across all tests — Electron launch args set per-test
  },
  projects: [
    {
      name: 'phase1',
      testMatch: 'tests/phase1/**/*.spec.ts'
    },
    {
      name: 'phase2',
      testMatch: 'tests/phase2/**/*.spec.ts'
    },
    {
      name: 'phase3',
      testMatch: 'tests/phase3/**/*.spec.ts'
    },
    {
      name: 'phase6',
      testMatch: 'tests/phase6/**/*.spec.ts'
    },
  ]
})
