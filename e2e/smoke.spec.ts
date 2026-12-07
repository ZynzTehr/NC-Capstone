import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { inlineProblems } from '../scripts/export-checks.ts'
import { CONTENT_SECURITY_POLICY, DEMONSTRATION_LINE, NOT_FOUND_HEADING, REFERRER_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'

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
})
