// e2e/licences.spec.ts
// Rows LC1 to LC3 of ticket 60 (LC4 and LC5, which open the file in a window, are in smoke.spec.ts: only that file may name a path for the guard) (the licences stage, the owner's yes of 2026-12-08), against the built out/ served as static files:
// About's line R60 and its link R64, and the plain-text file of third-party licences served from the same origin.
import { readFileSync } from 'node:fs'
import { CONTENT_SECURITY_POLICY, REFERRER_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { tabTo } from './support/keyboard.ts'

const PATH = '/third-party-licences.txt'

const R60 = 'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).'
const R64 = 'The licences of the code and the type this site uses (opens in a new tab)'
const link = (page: Page) => aboutDialog(page).getByRole('link', { name: R64, exact: true })

for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 900 },
]) {
  test.describe(`at ${size.width} by ${size.height}`, () => {
    test.use({ viewport: size })

    test('LC1 About names the libraries and has one link to the file, right after, with a target of 44 by 44', async ({
      page,
      a11y,
    }) => {
      await page.goto('/')
      await openAbout(page)
      const section = aboutDialog(page).locator('li', { hasText: R60 })
      await expect(section).toBeVisible()
      // The link is the next line of the same list, after R60 and nothing between.
      await expect(section.locator('xpath=following-sibling::li[1]')).toHaveText(R64)
      await expect(aboutDialog(page).getByRole('link')).toHaveCount(1)
      await expect(link(page)).toBeVisible()
      await expect(link(page)).toHaveAttribute('href', PATH)
      await expect(link(page)).toHaveAttribute('target', '_blank')
      await expect(link(page)).toHaveAttribute('rel', 'noopener noreferrer')
      const box = await link(page).boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
      await a11y.check('about/filled')
      await closeAbout(page)
    })
  })
}

test('LC2 the link is reached by Tab in page order, with a visible focus ring', async ({ page, a11y }) => {
  a11y.notApplicable('LC1 checks About with the link')
  await page.goto('/')
  await openAbout(page)
  // Tab from the top of the dialog: every stop shows the ring (tabTo fails on one without), and the link comes after Close and the
  // text's own stop, in the order of the page. Its place in the list is the next line after R60, which LC1 reads from the page.
  const stops = await tabTo(page, R64)
  expect(stops.at(-1)).toEqual({ name: R64, ring: true })
  expect(stops.map((stop) => stop.name).indexOf('Close')).toBeLessThan(stops.length - 1)
  await expect(link(page)).toBeFocused()
  await expect(link(page)).not.toHaveAttribute('tabindex', /.*/)
})

test('LC3 the file is served from the same origin as plain text, with the site headers, and is the generated file', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('LC3 reads the served file, not a screen')
  await page.goto('/')
  const served = await page.request.get(PATH)
  expect(served.status()).toBe(200)
  expect(new URL(served.url()).origin).toBe(new URL(page.url()).origin)
  expect(new URL(served.url()).search).toBe('')
  expect(served.headers()['content-type']).toBe('text/plain; charset=utf-8')
  expect(served.headers()['content-security-policy']).toBe(CONTENT_SECURITY_POLICY)
  expect(served.headers()['referrer-policy']).toBe(REFERRER_POLICY)
  // The bytes served are the committed file, which scripts/third-party-licences.test.ts holds equal to what node_modules says.
  const body = await served.text()
  expect(body).toBe(readFileSync('public/third-party-licences.txt', 'utf8'))
  for (const entry of [
    'react\nVersion: 19.3.1',
    'react-dom\nVersion: 19.3.1',
    'scheduler\nVersion: 0.28.0',
    'qrcode\nVersion: 1.5.4',
    'dijkstrajs\nVersion: 1.0.3',
    'jsqr\nVersion: 1.4.0',
    'gsap\nVersion: 3.15.1',
    'Anton\nVersion: 2.116',
    'Atkinson Hyperlegible Bold\nVersion: 1.006',
  ]) {
    expect(body, entry).toContain(entry)
  }
  expect(body).toContain('Permission is hereby granted, free of charge')
  expect(body).toContain('Apache License')
  expect(body).toContain('SIL OPEN FONT LICENSE Version 1.1')
})
