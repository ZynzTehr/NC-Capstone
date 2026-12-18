// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'
import { siteUrl } from './app.config.ts'
import { E2E_BASE_URL, E2E_PORT, E2E_WITHDRAWN_PORT, E2E_WITHDRAWN_URL } from './e2e/support/ports.ts'

// `vp run audit:live` sets this to run the privacy-audit suite against the live address. Any other value stops the run.
const liveUrl = process.env['PRIVACY_AUDIT_URL']
if (liveUrl !== undefined && liveUrl !== siteUrl) {
  throw new Error('PRIVACY_AUDIT_URL must equal siteUrl in app.config.ts')
}

export default defineConfig({
  testDir: 'e2e',
  testMatch: liveUrl === undefined ? '**/*.spec.ts' : ['**/11-privacy-security-and-a11y.spec.ts'],
  grep: liveUrl === undefined ? undefined : /@(?:live-audit|pen-live)/,
  outputDir: 'artifacts/test-results',
  fullyParallel: true,
  forbidOnly: true,
  timeout: process.env['CI'] ? 90_000 : 30_000,
  expect: { timeout: process.env['CI'] ? 15_000 : 5_000 },
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list']],
  // Every page asks for reduced motion, so a check never reads a half-drawn screen. A row about motion opts in with
  // `test.use({ reducedMotion: 'no-preference' })`.
  use: { baseURL: liveUrl ?? E2E_BASE_URL, trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
            // Linux Chromium marks Blink's WebBluetooth feature experimental (stable on macOS/Win/Android/CrOS),
            // causing "Unrecognized feature: 'bluetooth'" console warnings for Permissions-Policy: bluetooth=().
            ...(process.platform === 'linux' ? ['--enable-blink-features=WebBluetooth'] : []),
          ],
        },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer:
    liveUrl === undefined
      ? [
          {
            command: 'node scripts/serve-out.ts',
            url: E2E_BASE_URL,
            reuseExistingServer: false,
            env: { PORT: E2E_PORT },
          },
          {
            command: 'node scripts/serve-out.ts',
            url: E2E_WITHDRAWN_URL,
            reuseExistingServer: false,
            env: { PORT: E2E_WITHDRAWN_PORT, SERVE_DIR: 'artifacts/withdrawn-export' },
          },
        ]
      : undefined,
})
