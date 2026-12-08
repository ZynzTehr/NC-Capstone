import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { inlineProblems } from '../scripts/export-checks.ts'
import { CONTENT_SECURITY_POLICY, DEMONSTRATION_LINE, NOT_FOUND_HEADING, REFERRER_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import { FAST_DEVICE, stubDevice } from './support/motion.ts'

test('the built site loads under the policy', async ({ page, a11y }) => {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  const requests: { method: string; url: string }[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }))
  await page.addInitScript(() => {
    const log: string[] = []
    Object.defineProperty(window, 'cspViolations', { value: log })
    document.addEventListener('securitypolicyviolation', (event) => {
      log.push(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })

  const response = await page.goto('/')
  expect(response?.status()).toBe(200)
  expect(response?.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)

  const html = page.locator('html')
  await expect(html).toHaveAttribute('lang', 'en')
  await expect(html).toHaveAttribute('translate', 'no')
  await expect(page).toHaveTitle(`Start - ${name}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What do you need today?')

  const commit = await page.locator('meta[name="build-commit"]').getAttribute('content')
  expect(commit).toMatch(/^[0-9a-f]{7,40}(-dirty)?$/)
  const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
  expect((commit ?? '').replace(/-dirty$/, '')).toBe(head)

  const family = await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily)
  expect(family).toContain('system-ui')

  await a11y.check('start/empty')

  expect(await page.evaluate(() => Reflect.get(window, 'cspViolations'))).toEqual([])
  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
  expect(requests.length).toBeGreaterThan(0)
  for (const request of requests) {
    expect(request.method).toBe('GET')
    expect(request.url.startsWith('http://127.0.0.1:4173')).toBe(true)
  }
})

test('the demonstration line shows and the head says noindex', async ({ page, a11y }) => {
  await page.goto('/')
  await a11y.check('start/empty')
  await expect(page.getByText(DEMONSTRATION_LINE, { exact: true })).toBeVisible()
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex')
})

test.describe('a path that does not exist', () => {
  test.use({ extraPaths: ['/no-such-page'] })

  test('shows the static 404 page', async ({ page, a11y }) => {
    a11y.notApplicable('static 404 document')
    const response = await page.goto('/no-such-page')
    expect(response?.status()).toBe(404)
    expect(response?.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(response?.headers()['referrer-policy']).toBe(REFERRER_POLICY)
    await expect(page.getByRole('heading', { level: 1, name: NOT_FOUND_HEADING })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Go to the start page' })).toHaveAttribute('href', '/')
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex')
    expect(inlineProblems('out/404.html', readFileSync('out/404.html', 'utf8'))).toEqual([])
  })
})

test.describe('the opening page', () => {
  test.use({ landing: true })

  test('the title is the welcome title while it is open', async ({ page, a11y }) => {
    a11y.notApplicable('the opening page is checked by e2e/landing.spec.ts')
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Skip to the app' })).toBeVisible()
    await expect(page).toHaveTitle(`Welcome - ${name}`)
  })
  // LB14, the 404 run. It lives here because only this file and the guard's own may list a path for the guard to allow
  // (rule T3), and a film that answers 404 is exactly that. It skips until the film of the door shutting has been made.
  test.describe('a film that answers 404', () => {
    test.skip(!existsSync('out/landing/door-shut-1080.mp4'), 'the film of the door shutting has not been made yet')
    test.use({ reducedMotion: 'no-preference', extraPaths: ['/landing/door-shut-1080.mp4'] })
    // Automatic is read from the device and from real frames, so a busy machine could lower it mid-row. The device is stood in for
    // (ticket 62, decision 15) and the level stays Full.
    test.beforeEach(async ({ page }) => {
      await stubDevice(page, FAST_DEVICE)
    })

    test('LB14 the poster stays: no error, no empty frame, and the film runs to the app', async ({
      page,
      browserName,
      a11y,
    }) => {
      test.skip(browserName !== 'chromium', 'a film is read in Chromium only')
      test.setTimeout(90_000)
      a11y.notApplicable('the opening page is checked by e2e/landing.spec.ts')
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.route('**/landing/door-shut-1080.mp4', (route) =>
        route.fulfill({
          status: 404,
          body: '',
          headers: { 'Content-Security-Policy': CONTENT_SECURITY_POLICY, 'Referrer-Policy': REFERRER_POLICY },
        }),
      )
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Skip to the app' })).toBeVisible()
      await page.waitForTimeout(1500)
      const poster = page.locator('[data-act="1"] img').first()
      await expect(poster).toHaveJSProperty('complete', true)
      expect(await poster.evaluate((image) => getComputedStyle(image).opacity)).toBe('1')
      expect(await page.locator('[data-act="1"] video').evaluate((video) => getComputedStyle(video).opacity)).toBe('0')
      // The film runs to the app: scroll to the end and wait for the page to end by itself.
      for (const share of [0.3, 0.6, 0.9, 1]) {
        await page.evaluate((p) => scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight)), share)
        await page.waitForTimeout(1200)
      }
      await expect(page.locator('[data-landing-open]')).toHaveCount(0, { timeout: 15_000 })
      expect(errors).toEqual([])
    })
  })
})
