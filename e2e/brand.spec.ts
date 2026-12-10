// e2e/brand.spec.ts
// Rows BR1 to BR5 of ticket 61 (the owner's rename and brand assets of 2026-12-09), against the built out/ served as static files:
// the name in the title and the top bar, the favicon files and links, the share tags, and the lockup's size at 320, 390 and 1280 and
// with 200 percent text, in the app's bar (BR5, the not-found page's, is in smoke.spec.ts: only that file may list a path for the guard).
import { readFileSync } from 'node:fs'
import { name, siteUrl } from '../app.config.ts'
import { iconLinkProblems, SHARE_LINE, shareTagProblems } from '../scripts/deployed-checks.ts'
import { BRAND_FILES } from '../scripts/export-checks.ts'
import { CONTENT_SECURITY_POLICY, PERMISSIONS_POLICY, REFERRER_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

const SIZES = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]

const TYPES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png' }

const setTextSize = (page: Page, percent: number) =>
  page.evaluate((size) => {
    document.documentElement.style.fontSize = `${size}%`
  }, percent)

/** The lockup's box, the bar's box and the window's room, for the bar that is on screen. */
async function lockupFit(page: Page) {
  return page.evaluate(() => {
    const drawing = document.querySelector('header svg')
    const header = document.querySelector('header')
    if (drawing === null || header === null) throw new Error('the lockup is not on the page')
    const box = drawing.getBoundingClientRect()
    const bar = header.parentElement?.getBoundingClientRect()
    return {
      x: box.x,
      right: box.right,
      width: box.width,
      height: box.height,
      barRight: bar?.right ?? 0,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      hidden: drawing.getAttribute('aria-hidden'),
      drawings: header.querySelectorAll('svg').length,
      text: header.textContent,
    }
  })
}

test('BR1 the built document is titled with the name and its share tags are the name, the line and the card at siteUrl', async ({
  a11y,
}) => {
  a11y.notApplicable('BR1 reads the built files')
  const html = readFileSync('out/index.html', 'utf8')
  expect(html).toContain(`<title>${name}</title>`)
  expect(shareTagProblems(html, siteUrl, name, SHARE_LINE)).toEqual([])
  expect(iconLinkProblems(html)).toEqual([])
  expect(iconLinkProblems(readFileSync('out/404.html', 'utf8'))).toEqual([])
  expect(readFileSync('out/404.html', 'utf8')).toContain(`<span class="brand-name">${name}</span>`)
})

test('BR2 the five brand files are served from the root with the site headers and an image type', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('BR2 reads the served files, not a screen')
  await page.goto('/')
  for (const file of Object.keys(BRAND_FILES)) {
    const path = `/${file.slice('out/'.length)}`
    const served = await page.request.get(path)
    expect(served.status(), path).toBe(200)
    expect(served.headers()['content-type'], path).toBe(TYPES[path.split('.').at(-1) ?? ''])
    expect(served.headers()['content-security-policy'], path).toBe(CONTENT_SECURITY_POLICY)
    expect(served.headers()['referrer-policy'], path).toBe(REFERRER_POLICY)
    expect(served.headers()['permissions-policy'], path).toBe(PERMISSIONS_POLICY)
    expect((await served.body()).length, path).toBeGreaterThan(100)
  }
})

test('BR3 the running page lists the icons in its head', async ({ page, a11y }) => {
  a11y.notApplicable('BR3 reads the head')
  await page.goto('/')
  await expect(page.locator('head link[rel="icon"]')).toHaveCount(3)
  await expect(page.locator('head link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/apple-touch-icon.png')
  await expect(page.locator('head meta[property="og:image"]')).toHaveAttribute('content', `${siteUrl}/share-card.png`)
})

for (const size of SIZES) {
  test.describe(`at ${size.width} by ${size.height}`, () => {
    test.use({ viewport: size })

    test('BR4 the top bar names the site as text beside a hidden drawing, and the lockup fits the bar at 100 and at 200 percent text', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('BR4 measures the bar; the screens are checked by their own suites')
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const banner = page.getByRole('banner')
      await expect(banner).toHaveText(name)
      const plain = await lockupFit(page)
      expect(plain.drawings).toBe(1)
      expect(plain.hidden).toBe('true')
      expect(plain.text).toBe(name)
      // 443 by 64, never wider than the bar.
      expect(plain.width / plain.height).toBeCloseTo(443 / 64, 1)
      expect(plain.right).toBeLessThanOrEqual(plain.barRight + 0.5)
      expect(plain.sideways).toBe(0)
      if (size.width >= 1280) {
        expect(plain.width).toBeCloseTo(248, 0)
        expect(plain.height).toBeCloseTo(35.8, 0)
      } else {
        expect(plain.width).toBeCloseTo(216, 0)
        expect(plain.height).toBeCloseTo(31.2, 0)
      }
      await setTextSize(page, 200)
      const large = await lockupFit(page)
      expect(large.right).toBeLessThanOrEqual(large.barRight + 0.5)
      expect(large.x).toBeGreaterThanOrEqual(0)
      expect(large.sideways).toBe(0)
      expect(large.width / large.height).toBeCloseTo(443 / 64, 1)
      // The lockup stays whole and readable: at least 150 pixels wide.
      expect(large.width).toBeGreaterThanOrEqual(150)
    })
  })
}
