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
  testMatch:
    liveUrl === undefined
      ? '**/*.spec.ts'
      : ['**/privacy-audit.spec.ts', '**/pen-policy.spec.ts', '**/pen-host.spec.ts'],
  outputDir: 'artifacts/test-results',
  fullyParallel: true,
  forbidOnly: true,
  timeout: process.env['CI'] ? 90_000 : 30_000,
  expect: { timeout: process.env['CI'] ? 15_000 : 5_000 },
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list']],
  // Every page asks for reduced motion, so a check never reads a half-drawn screen. A row about motion opts in with
  // `test.use({ reducedMotion: 'no-preference' })`.
  use: { baseURL: liveUrl ?? 'http://127.0.0.1:4173', trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // The opening page draws its light in WebGL (ticket 59, stage C). Headless Chromium on a Mac, on its default OpenGL
        // backend, prints a "GPU stall due to ReadPixels" performance warning at the first WebGL canvas of every browser
        // process, and the privacy guard fails any console warning. The Metal backend prints nothing. This changes the test
        // browser's graphics backend only; the guard is as it was.
        launchOptions: { args: process.platform === 'darwin' ? ['--use-angle=metal'] : [] },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer:
    liveUrl === undefined
      ? [
          { command: 'node scripts/serve-out.ts', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
          {
            command: 'node scripts/serve-out.ts',
            url: 'http://127.0.0.1:4175',
            reuseExistingServer: false,
            env: { PORT: '4175', SERVE_DIR: 'artifacts/withdrawn-export' },
          },
        ]
      : undefined,
})
