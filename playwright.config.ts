// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'
import { siteUrl } from './app.config.ts'

// `vp run audit:live` sets this to run the privacy-audit suite against the live address. Any other value stops the run.
const liveUrl = process.env['PRIVACY_AUDIT_URL']
if (liveUrl !== undefined && liveUrl !== siteUrl) {
  throw new Error('PRIVACY_AUDIT_URL must equal siteUrl in app.config.ts')
}

export default defineConfig({
  testDir: 'e2e',
  testMatch: liveUrl === undefined ? '**/*.spec.ts' : '**/privacy-audit.spec.ts',
  outputDir: 'artifacts/test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: liveUrl ?? 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer:
    liveUrl === undefined
      ? { command: 'node scripts/serve-out.ts', url: 'http://127.0.0.1:4173', reuseExistingServer: false }
      : undefined,
})
