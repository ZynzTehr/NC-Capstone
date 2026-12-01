import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { name } from '../app.config.ts'
import { CONTENT_SECURITY_POLICY } from '../scripts/policy.ts'

test('the built site loads under the policy', async ({ page }) => {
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
  await expect(page).toHaveTitle(name)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)

  const commit = await page.locator('meta[name="build-commit"]').getAttribute('content')
  expect(commit).toMatch(/^[0-9a-f]{7,40}(-dirty)?$/)
  const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
  expect((commit ?? '').replace(/-dirty$/, '')).toBe(head)

  const family = await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily)
  expect(family).toContain('system-ui')

  expect(await page.evaluate(() => Reflect.get(window, 'cspViolations'))).toEqual([])
  expect(consoleErrors).toEqual([])
  expect(pageErrors).toEqual([])
  expect(requests.length).toBeGreaterThan(0)
  for (const request of requests) {
    expect(request.method).toBe('GET')
    expect(request.url.startsWith('http://127.0.0.1:4173')).toBe(true)
  }
})
