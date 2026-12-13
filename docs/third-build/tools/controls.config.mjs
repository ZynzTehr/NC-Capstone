import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  testDir: '.',
  testMatch: 'controls.spec.mjs',
  outputDir: fileURLToPath(new URL('../../../artifacts/third-build/controls-tests', import.meta.url)),
  workers: 1,
  retries: 0,
  timeout: 20000,
  reporter: 'line',
  use: {
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
    deviceScaleFactor: 1,
    hasTouch: true,
    serviceWorkers: 'block',
    actionTimeout: 4000
  },
  projects: ['chromium', 'webkit'].map(browserName => ({ name: browserName, use: { browserName } }))
})
