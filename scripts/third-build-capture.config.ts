// scripts/third-build-capture.config.ts
// Separate candidate-capture Playwright config running against the built out/ export under exact VERIFICATION.md conditions.
import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  testDir: '.',
  testMatch: 'third-build-capture.spec.ts',
  outputDir: fileURLToPath(new URL('../artifacts/third-build/candidate-results', import.meta.url)),
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4183',
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] },
      },
    },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'node scripts/serve-out.ts',
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    url: 'http://127.0.0.1:4183/',
    reuseExistingServer: false,
  },
})
