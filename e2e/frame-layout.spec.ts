// e2e/frame-layout.spec.ts
// Browser suite frame-layout: rows FR1 to FR10 of ticket 56, stage A. The frame of every screen in the redesign
// mockup's measures: a 75rem wrap with a 2rem gutter, so the name, the screen and the foot share one left edge at 1280;
// a one-column screen keeps its boxes at 36rem inside it; the header bar's height and the phone's second row of tabs;
// the foot as one row; the fictional tag in an eyebrow over the heading and no tag in the header; buttons sized to their
// label; and the door pictures on Start. The clock is fixed at 2026-12-01 noon and window.print is stubbed.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { press } from './support/typed-dana.ts'

type Locator = ReturnType<Page['locator']>

const DESKTOP = { width: 1280, height: 900 }
const PHONE = { width: 390, height: 844 }
const DEMONSTRATION = 'Demonstration build, fictional examples, not yet reviewed for public use'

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
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('FR1 at 1280 the name, the screen and the foot start at x=72, in a 1136 pixel wrap', async ({ page, a11y }) => {
  a11y.notApplicable('FR1 measures positions; the screens are checked by their own suites')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  const logo = await boxOf(page.locator('header svg'))
  const main = await boxOf(page.locator('main'))
  const saved = await boxOf(foot(page).getByText('Nothing is saved. Reloading clears it.'))
  expect(logo.x).toBeCloseTo(72, 0)
  expect(main.x).toBeCloseTo(72, 0)
  expect(main.width).toBeCloseTo(1136, 0)
  expect(saved.x).toBeCloseTo(72, 0)
  const tabs = await boxOf(page.getByRole('navigation', { name: 'Screens' }))
  expect(tabs.x + tabs.width).toBeCloseTo(1208, 0)
})

test('FR2 a one-column screen keeps its boxes at 36rem, left aligned at the frame edge', async ({ page, a11y }) => {
  a11y.notApplicable('FR2 measures positions; the examples screen is checked by its own suite')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  await page.getByRole('button', { name: 'Try a fictional example', exact: true }).click()
  await expect(heading(page, 'Try a fictional example')).toBeFocused()
  const main = await boxOf(page.locator('main'))
  const logo = await boxOf(page.locator('header svg'))
  expect(main.x).toBeCloseTo(72, 0)
  expect(logo.x).toBeCloseTo(main.x, 0)
  expect(main.width).toBeLessThanOrEqual(36 * 16 + 0.5)
  const saved = await boxOf(foot(page).getByText('Nothing is saved. Reloading clears it.'))
  expect(saved.x).toBeCloseTo(main.x, 0)
})

test('FR3 the bar is 67 pixels tall at 1280, and on a phone the tabs take a row under the smaller lockup', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR3 measures the bar; the tabs are checked by their own suite')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  const bar = await boxOf(page.locator('header').locator('xpath=ancestor::div[1]'))
  expect(bar.height).toBeCloseTo(67 - 1, 0) // the 67 pixel bar is 66 inside and a 1 pixel rule under it
  // The lockup is 15.5 rem wide (about 36 pixels tall), and 13.5 rem on a phone (about 31).
  const lockup = page.locator('header svg')
  expect((await boxOf(lockup)).width).toBeCloseTo(248, 0)
  await page.setViewportSize(PHONE)
  expect((await boxOf(lockup)).width).toBeCloseTo(216, 0)
  const name = await boxOf(page.locator('header'))
  const tabs = await boxOf(page.getByRole('navigation', { name: 'Screens' }))
  expect(tabs.y).toBeGreaterThanOrEqual(name.y + name.height)
  // Ask Wren shares the row with the tabs below 40em (ticket 61, stage 3a, D3): together they span it, in that order.
  const ask = await boxOf(page.locator('[data-wren="bar"]'))
  expect(ask.x).toBeGreaterThanOrEqual(tabs.x + tabs.width - 1)
  expect(tabs.width + ask.width).toBeGreaterThan(PHONE.width * 0.6)
})

test('FR4 the foot is one row: the bold line, the links in the mockup order, the demonstration line at the right', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR4 measures the foot; the links are checked by their own suites')
  await page.setViewportSize(DESKTOP)
  await openDana(page)
  const row = foot(page).locator(':scope > div > *')
  expect(await row.allTextContents()).toEqual([
    'Nothing is saved. Reloading clears it.',
    'About and limits',
    'Clear my work',
    'Motion: Still',
    DEMONSTRATION,
  ])
  const boxes = await Promise.all((await row.all()).map((item) => boxOf(item)))
  // On the picture the foot leaves out Blank sheet to print, which the page has its own button for (ticket 61, stage 3b, U2 A), so
  // the row holds four items besides the demonstration line. The four share one row (ticket 62 added the Motion button, last of the links).
  const middles = boxes.slice(0, 4).map((box) => box.y + box.height / 2)
  expect(Math.max(...middles) - Math.min(...middles), 'the bold line and the links share a row').toBeLessThanOrEqual(1)
  const demonstration = boxes[4]
  expect((demonstration?.x ?? 0) + (demonstration?.width ?? 0)).toBeCloseTo(1208, 0)
  for (const box of boxes.slice(1, 4)) expect(box.height).toBeGreaterThanOrEqual(44)
  expect(await row.first().evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
  await page.setViewportSize(PHONE)
  const phone = await Promise.all((await row.all()).map((item) => boxOf(item)))
  expect(new Set(phone.map((box) => Math.round(box.y))).size, 'the row wraps on a phone').toBeGreaterThan(1)
})

test('FR4b on a screen that keeps Blank sheet to print the foot is still five items, sharing one row at 1280', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR4b measures the foot of Food; its links are checked by their own suites')
  await page.setViewportSize(DESKTOP)
  await openDana(page)
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Food' }).click()
  await expect(heading(page, 'Choose my assistance route')).toBeVisible()
  const row = foot(page).locator(':scope > div > *')
  expect(await row.allTextContents()).toEqual([
    'Nothing is saved. Reloading clears it.',
    'About and limits',
    'Clear my work',
    'Blank sheet to print',
    'Motion: Still',
    DEMONSTRATION,
  ])
  const boxes = await Promise.all((await row.all()).map((item) => boxOf(item)))
  // The five share one row; the demonstration line may wrap to a row of its own at the right.
  const middles = boxes.slice(0, 5).map((box) => box.y + box.height / 2)
  expect(Math.max(...middles) - Math.min(...middles), 'the bold line and the links share a row').toBeLessThanOrEqual(1)
  const demonstration = boxes[5]
  expect((demonstration?.x ?? 0) + (demonstration?.width ?? 0)).toBeCloseTo(1208, 0)
  for (const box of boxes.slice(1, 5)) expect(box.height).toBeGreaterThanOrEqual(44)
})

test('FR5 the foot offers Clear my work only with work held, and keeps the demonstration line on a blank page', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR5 repeats the foot of FR4')
  await openStart(page)
  expect(await foot(page).locator(':scope > div > *').allTextContents()).toEqual([
    'Nothing is saved. Reloading clears it.',
    'About and limits',
    'Motion: Still',
    DEMONSTRATION,
  ])
  await expect(page.getByText(DEMONSTRATION, { exact: true })).toBeVisible()
  // On a blank page at 1280 the bold line and the two links share one row (Start has its own blank-sheet row, ticket 61, stage 3b,
  // U2 A), and the demonstration line is at the right edge, on that row or on a row of its own (ticket 62 added the Motion button).
  await page.setViewportSize(DESKTOP)
  const boxes = await Promise.all((await foot(page).locator(':scope > div > *').all()).map((item) => boxOf(item)))
  const middles = boxes.slice(0, 3).map((box) => box.y + box.height / 2)
  expect(Math.max(...middles) - Math.min(...middles), 'the bold line and the links share a row').toBeLessThanOrEqual(1)
  const last = boxes.at(-1)
  expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(1208, 0)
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
  const eyebrow = tag(page).locator('xpath=..')
  await expect(eyebrow).toContainText('Step 2 of 2')
  const above = await boxOf(eyebrow)
  const h1 = await boxOf(heading(page, 'Will my money last?'))
  expect(above.y + above.height).toBeLessThanOrEqual(h1.y + 1)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(tag(page).locator('xpath=..')).toContainText('Step 1 of 2')
  await expect(tag(page)).toHaveText('FICTIONAL: DANA')
})

test('FR7 every other screen that shows the example keeps the tag, in the same look, over its heading', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR7 repeats the tag on screens that their own suites check')
  await openDana(page)
  const look = await tag(page).evaluate((element) => {
    const style = getComputedStyle(element)
    return { border: style.borderTopWidth, weight: style.fontWeight, size: style.fontSize, fill: style.backgroundColor }
  })
  for (const [label, title] of [
    ['My week sheet', 'My week sheet'],
    ['Update from today', 'Update from today'],
    ['Record what happened', 'Record what happened'],
  ] as const) {
    await press(page, label)
    await expect(heading(page, title)).toBeFocused()
    await expect(tag(page), title).toHaveText('FICTIONAL: DANA')
    const here = await tag(page).evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        border: style.borderTopWidth,
        weight: style.fontWeight,
        size: style.fontSize,
        fill: style.backgroundColor,
      }
    })
    expect(here, title).toEqual(look)
    const tagBox = await boxOf(tag(page))
    const h1 = await boxOf(heading(page, title))
    expect(tagBox.y + tagBox.height, title).toBeLessThanOrEqual(h1.y + 1)
    await page.goBack()
    await expect(heading(page, 'Will my money last?')).toBeVisible()
  }
  expect(look).toEqual({ border: '2px', weight: '700', size: '15px', fill: 'rgb(255, 253, 247)' })
})

test('FR8 the primary and the secondary button are sized to their label at 390, 10 by 22 pixels of padding', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR8 measures a button; the picture is checked by its own suite')
  await page.setViewportSize(PHONE)
  await openDana(page)
  const button = page.getByRole('button', { name: 'My week sheet', exact: true })
  const box = await boxOf(button)
  expect(box.width).toBeLessThan(250)
  const style = await button.evaluate((element) => {
    const css = getComputedStyle(element)
    return { top: css.paddingTop, side: css.paddingLeft }
  })
  expect(style).toEqual({ top: '10px', side: '22px' })
  expect(box.height).toBeGreaterThanOrEqual(49)
  expect(box.height).toBeLessThanOrEqual(50)
})

test('FR9 Start: the doors carry their foot lines and pictures, hidden from assistive technology', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR9 checks Start, which the start suite and the accessibility table cover')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  const money = page.getByRole('button', { name: 'Work on my money', exact: true })
  const credit = page.getByRole('button', { name: 'Check my credit and identity', exact: true })
  await expect(money).toBeVisible()
  await expect(credit).toBeVisible()
  const doors = page.locator('main ul').first().locator('> li')
  await expect(doors.nth(0).getByText('Start with my money →')).toBeVisible()
  await expect(doors.nth(1).getByText('Answer one question →')).toBeVisible()
  const art = doors.nth(0).locator('[aria-hidden="true"]').first()
  await expect(art).toContainText('December 2026')
  await expect(art).toContainText('FICTIONAL EXAMPLE')
  await expect(art).toContainText('$153')
  await expect(art).toContainText('−$37')
  await expect(doors.nth(1).locator('[aria-hidden="true"]').first()).toContainText('SAMPLE')
  const radius = await doors.nth(0).evaluate((element) => getComputedStyle(element).borderTopLeftRadius)
  expect(radius).toBe('18px')
  const first = await boxOf(doors.nth(0))
  const second = await boxOf(doors.nth(1))
  expect(first.x).toBeCloseTo(72, 0)
  expect(second.x + second.width).toBeCloseTo(1208, 0)
  // The foot lines sit at the same height: the two doors are the same height and the lines are pinned to the foot.
  const lines = [await boxOf(doors.nth(0).locator('> span').last()), await boxOf(doors.nth(1).locator('> span').last())]
  expect(Math.abs((lines[0]?.y ?? 0) - (lines[1]?.y ?? 1))).toBeLessThanOrEqual(1)
  await page.setViewportSize(PHONE)
  const shadow = await doors.nth(0).evaluate((element) => getComputedStyle(element).boxShadow)
  expect(shadow).toContain('4px 4px')
})

test('FR10 Start: the quiet entries are one inline row with a 2 pixel Ink rule under each, and a column on a phone', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('FR10 checks Start, which the start suite and the accessibility table cover')
  await page.setViewportSize(DESKTOP)
  await openStart(page)
  const items = page.locator('main ul').nth(1).locator('> li')
  // Six entries (with Ask about a card bill from ticket 19 and Check release-card terms from ticket 20) and Sign up last.
  await expect(items).toHaveCount(7)
  await expect(items.nth(0)).toContainText('Start food assistance')
  await expect(items.nth(1)).toContainText('Ask about a card bill')
  await expect(items.nth(2)).toContainText('Continue my work')
  await expect(items.nth(3)).toContainText('Check release-card terms')
  const rule = await items.nth(4).evaluate((element) => {
    const css = getComputedStyle(element)
    return { width: css.borderBottomWidth, colour: css.borderBottomColor, display: css.display }
  })
  expect(rule).toEqual({ width: '2px', colour: 'rgb(27, 36, 51)', display: 'flex' })
  const label = items.nth(4).getByRole('button', { name: 'Try a fictional example', exact: true })
  expect(await label.evaluate((element) => getComputedStyle(element).fontSize)).toBe('18px')
  expect(await label.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
  // Food's entry is long (its label and its description), so it may stand on a row of its own; two short entries share one.
  const one = await boxOf(items.nth(4))
  const two = await boxOf(items.nth(5))
  expect(Math.abs(one.y - two.y)).toBeLessThanOrEqual(1)
  expect(two.x - (one.x + one.width)).toBeCloseTo(28, 0)
  await page.setViewportSize(PHONE)
  const phone = await Promise.all((await items.all()).map((item) => boxOf(item)))
  expect(new Set(phone.map((box) => Math.round(box.x))).size, 'one column').toBe(1)
  const note = items.nth(4).locator('span')
  expect(await note.evaluate((element) => getComputedStyle(element).textDecorationLine)).toBe('underline')
})
