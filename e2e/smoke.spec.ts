import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { inlineProblems } from '../scripts/export-checks.ts'
import { CONTENT_SECURITY_POLICY, DEMONSTRATION_LINE, NOT_FOUND_HEADING, REFERRER_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import { aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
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

// LC4 and LC5 of ticket 60 (the licences stage). They live here because only this file and the guard's own may list a path for the
// guard to allow (rule T3): the window that About's link opens is at /third-party-licences.txt, which the guard otherwise names as a
// wrong address. Chromium only: WebKit wraps a plain-text file in `<pre style="...">`, and the policy's `style-src 'self'` refuses that
// attribute, so the guard names a violation and a console error in WebKit's own viewer. The policy is the owner's; the finding is
// reported in ticket 60. LC3 in e2e/licences.spec.ts reads the same file in both browsers without opening a window.
test.describe('the licences file opened in a window of its own', () => {
  test.use({ extraPaths: ['/third-party-licences.txt'] })
  const R64 = 'The licences of the code and the type this site uses (opens in a new tab)'

  test('LC4 About links to the file, which opens in a window with its text, under the site headers', async ({
    page,
    context,
    browserName,
    a11y,
  }) => {
    test.skip(
      browserName !== 'chromium',
      "WebKit's own text viewer breaks the policy's style-src (reported in ticket 60)",
    )
    a11y.notApplicable('LC4 reads the window the link opens; e2e/licences.spec.ts checks About with the link')
    await page.goto('/')
    await openAbout(page)
    const answered = context.waitForEvent(
      'response',
      (candidate) => new URL(candidate.url()).pathname === '/third-party-licences.txt',
    )
    const opened = context.waitForEvent('page')
    await aboutDialog(page).getByRole('link', { name: R64, exact: true }).click()
    const popup = await opened
    const response = await answered
    expect(response.status()).toBe(200)
    expect(response.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
    expect(response.headers()['referrer-policy']).toBe(REFERRER_POLICY)
    await popup.waitForLoadState()
    expect(new URL(popup.url()).pathname).toBe('/third-party-licences.txt')
    const shown = await popup.evaluate(() => document.body.innerText)
    for (const entry of [
      'react\nVersion: 19.3.1',
      'qrcode\nVersion: 1.5.4',
      'jsqr\nVersion: 1.4.0',
      'gsap\nVersion: 3.15.1',
      'Anton\nVersion: 2.116',
    ]) {
      expect(shown, entry).toContain(entry)
    }
    await popup.close()
  })

  test('LC5 opening it changes nothing on the page behind: no entry, no state, no title, no opener, no referrer', async ({
    page,
    context,
    browserName,
    a11y,
  }) => {
    test.skip(
      browserName !== 'chromium',
      "WebKit's own text viewer breaks the policy's style-src (reported in ticket 60)",
    )
    a11y.notApplicable('LC5 reads the page behind the link, which e2e/licences.spec.ts checks')
    const requests: { url: string; referer: string | undefined }[] = []
    const pending: Promise<void>[] = []
    context.on('request', (request) => {
      if (new URL(request.url()).pathname !== '/third-party-licences.txt') return
      pending.push(
        request.allHeaders().then((headers) => {
          requests.push({ url: request.url(), referer: headers['referer'] })
        }),
      )
    })
    await page.goto('/')
    await page.evaluate(() => {
      Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
    })
    await openAbout(page)
    const read = () =>
      page.evaluate(() => ({
        length: history.length,
        state: history.state as unknown,
        title: document.title,
        url: location.href,
      }))
    const before = await read()
    const opened = context.waitForEvent('page')
    await aboutDialog(page).getByRole('link', { name: R64, exact: true }).click()
    const popup = await opened
    await popup.waitForLoadState()
    expect(await popup.evaluate(() => window.opener as unknown)).toBeNull()
    await popup.close()
    await page.bringToFront()
    await Promise.all(pending)
    expect(requests).toHaveLength(1)
    expect(requests[0]?.referer).toBeUndefined()
    await expect(aboutDialog(page)).toBeVisible()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(await read()).toEqual(before)
    await closeAbout(page)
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
