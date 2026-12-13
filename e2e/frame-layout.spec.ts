// e2e/frame-layout.spec.ts
// Browser suite frame-layout: frame alignment for non-spread and spread screens, foot rows and Private Save notice,
// fictional tag eyebrow placement, button touch targets, and third-build Start topic list and resume strip.
// The clock is fixed at 2026-12-01 noon and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { editFromPicture, openWeekSheet } from './support/picture-helpers.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const DESKTOP = { width: 1280, height: 900 }
const PHONE = { width: 390, height: 844 }
const DEMONSTRATION = 'Demonstration build, fictional examples, not yet reviewed for public use'
const SAVED_LINE = 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const foot = (page: Page) => page.getByRole('contentinfo')
const tag = (page: Page) => page.locator('[data-fictional-tag]')
const boxOf = async (locator: Locator) => {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
}

test('FR1 at 1280 the Start cover spread fills the viewport cleanly with zero horizontal overflow', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR1 measures positions; the screens are checked by their own suites')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  const saved = await boxOf(foot(page).getByText(SAVED_LINE))
  expect(saved.x).toBeCloseTo(72, 0)
  await expect(page.locator('[data-guide-header]')).toBeVisible()
})

test('FR2 a one-column non-spread screen keeps its boxes at 36rem, left aligned at the frame edge', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR2 measures positions; the examples screen is checked by its own suite')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  await press(page, 'Try an example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const main = await boxOf(page.locator('main'))
  const logo = await boxOf(page.locator('header svg'))
  expect(main.x).toBeCloseTo(72, 0)
  expect(logo.x).toBeCloseTo(main.x, 0)
  expect(main.width).toBeLessThanOrEqual(36 * 16 + 0.5)
  const saved = await boxOf(foot(page).getByText(SAVED_LINE))
  expect(saved.x).toBeCloseTo(main.x, 0)
})

test('FR3 the non-spread top bar keeps its lockup, tabs and Ask Wren button clean on desktop and phone', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR3 measures the bar; the tabs are checked by their own suite')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  await press(page, 'Try an example')
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const tabs = await boxOf(page.getByRole('navigation', { name: 'Screens' }))
  const ask = await boxOf(page.locator('[data-wren="bar"]'))
  expect(ask.x).toBeGreaterThanOrEqual(tabs.x + tabs.width - 1)
  expect(ask.height).toBeGreaterThanOrEqual(44)
  await page.setViewportSize(PHONE)
  const name = await boxOf(page.locator('header'))
  const phoneTabs = await boxOf(page.getByRole('navigation', { name: 'Screens' }))
  expect(phoneTabs.y).toBeGreaterThanOrEqual(name.y + name.height - 2)
  const phoneAsk = await boxOf(page.locator('[data-wren="bar"]'))
  expect(phoneAsk.height).toBeGreaterThanOrEqual(44)
})

test('FR4 the foot shows the Private Save status line, links in order, and demonstration notice', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR4 measures the foot; the links are checked by their own suites')
  await page.setViewportSize(DESKTOP)
  await openDana(page)
  const row = foot(page).locator(':scope > div > *')
  expect(await row.allTextContents()).toEqual([
    SAVED_LINE,
    'About and limits',
    'Clear my work',
    'Motion: Still',
    DEMONSTRATION,
  ])
  const boxes = await Promise.all((await row.all()).map((item) => boxOf(item)))
  for (const box of boxes.slice(1, 4)) expect(box.height).toBeGreaterThanOrEqual(44)
  expect(await row.first().evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
  await page.setViewportSize(PHONE)
  const phone = await Promise.all((await row.all()).map((item) => boxOf(item)))
  expect(new Set(phone.map((box) => Math.round(box.y))).size, 'the row wraps on a phone').toBeGreaterThan(1)
})

test('FR4b on a screen that keeps Blank sheet to print the foot holds all six items with 44px+ buttons', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR4b measures the foot of Food; its links are checked by their own suites')
  await page.setViewportSize(DESKTOP)
  await openDana(page)
  await press(page, 'Food & financial help')
  await expect(heading(page, 'Help with essentials.')).toBeVisible()
  const row = foot(page).locator(':scope > div > *')
  expect(await row.allTextContents()).toEqual([
    SAVED_LINE,
    'About and limits',
    'Clear my work',
    'Blank sheet to print',
    'Motion: Still',
    DEMONSTRATION,
  ])
  const boxes = await Promise.all((await row.all()).map((item) => boxOf(item)))
  for (const box of boxes.slice(1, 5)) expect(box.height).toBeGreaterThanOrEqual(44)
})

test('FR5 the foot offers Clear my work only with work held, and keeps the demonstration line on a blank page', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR5 repeats the foot of FR4')
  await openStart(page)
  expect(await foot(page).locator(':scope > div > *').allTextContents()).toEqual([
    SAVED_LINE,
    'About and limits',
    'Motion: Still',
    DEMONSTRATION,
  ])
  await expect(page.getByText(DEMONSTRATION, { exact: true })).toBeVisible()
})

test('FR6 a fictional example is tagged over the heading of Enter and the picture, never in the header', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR6 repeats the eyebrow, which the screens suites check')
  await openStart(page)
  await expect(tag(page)).toHaveCount(0)
  await openDana(page)
  await expect(page.locator('header')).not.toContainText('FICTIONAL')
  await expect(tag(page)).toHaveText('FICTIONAL: DANA')
  const above = await boxOf(tag(page))
  const h1 = await boxOf(page.locator('h1').first())
  expect(above.y + above.height).toBeLessThanOrEqual(h1.y + 8)
  await editFromPicture(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await expect(tag(page)).toHaveText('FICTIONAL: DANA')
})

test('FR7 every other screen that shows the example keeps the tag over its heading', async ({ page, a11y }) => {
  a11y.notApplicable('FR7 repeats the tag on screens that their own suites check')
  await openDana(page)
  await openWeekSheet(page)
  await expect(tag(page)).toHaveText('FICTIONAL: DANA')
  const sheetTag = await boxOf(tag(page))
  const sheetH1 = await boxOf(heading(page, 'My week sheet'))
  expect(sheetTag.y + sheetTag.height).toBeLessThanOrEqual(sheetH1.y + 4)
  await page.goBack()
  await expectPicture(page)
  for (const [label, title] of [
    ['Update from today', 'Update from today'],
    ['Record what happened', 'Record what happened'],
  ] as const) {
    await press(page, label)
    await expect(heading(page, title)).toBeFocused()
    await expect(tag(page), title).toHaveText('FICTIONAL: DANA')
    const tagBox = await boxOf(tag(page))
    const h1 = await boxOf(heading(page, title))
    expect(tagBox.y + tagBox.height, title).toBeLessThanOrEqual(h1.y + 4)
    await page.goBack()
    await expectPicture(page)
  }
})

test('FR8 primary action buttons meet the 44px touch target at 390 wide', async ({ page, a11y }) => {
  a11y.notApplicable('FR8 measures buttons; the picture is checked by its own suite')
  await page.setViewportSize(PHONE)
  await openDana(page)
  for (const label of ['What if I buy it?', 'Save or print']) {
    const box = await boxOf(page.getByRole('button', { name: label, exact: true }))
    expect(box.height, label).toBeGreaterThanOrEqual(44)
    expect(box.width, label).toBeGreaterThanOrEqual(44)
  }
})

test('FR9 Start displays the five numbered topics and keeps decorative cover photography hidden from assistive tech', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR9 checks Start, which the start suite and the accessibility table cover')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  const topics = page.locator('main nav[aria-label="Choose a topic"] button')
  await expect(topics).toHaveCount(5)
  await expect(topics.nth(0)).toContainText('01')
  await expect(topics.nth(1)).toContainText('02')
  await expect(topics.nth(2)).toContainText('03')
  await expect(topics.nth(3)).toContainText('04')
  await expect(topics.nth(4)).toContainText('05')
  const hiddenPhotos = await page.locator('[aria-hidden="true"] img').count()
  expect(hiddenPhotos).toBeGreaterThan(0)
})

test('FR10 Start shows the resume links with 44px+ touch targets on desktop and phone', async ({ page, a11y }) => {
  a11y.notApplicable('FR10 checks Start, which the start suite and the accessibility table cover')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  for (const label of ['Open a saved plan', 'Blank worksheet', 'Try an example', 'Where do I start?']) {
    const btn = page.getByRole('button', { name: label, exact: true })
    await expect(btn).toBeVisible()
    const box = await boxOf(btn)
    expect(box.height, label).toBeGreaterThanOrEqual(44)
  }
  await page.setViewportSize(PHONE)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
})
