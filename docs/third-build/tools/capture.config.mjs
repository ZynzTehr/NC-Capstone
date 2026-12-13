// Separate from the product's Playwright suite. This runs only the fictional reference.
import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  testDir: '.',
  testMatch: 'capture.spec.mjs',
  outputDir: fileURLToPath(new URL('../../../artifacts/third-build/test-results', import.meta.url)),
  workers: 2,
  retries: 0,
  timeout: 45000,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4387',
    locale: 'en-US', timezoneId: 'America/Los_Angeles',
    deviceScaleFactor: 1, reducedMotion: 'reduce',
    serviceWorkers: 'block',
    actionTimeout: 5000
  },
  projects: ['chromium', 'webkit'].map(browserName => ({ name: browserName, use: { browserName } })),
  webServer: { command: 'node reference.mjs serve', url: 'http://127.0.0.1:4387/', reuseExistingServer: false }
})
