// e2e/money-fit.spec.ts
// Browser suite money-fit: verifies third-build Spending Plan calendar cells, list rows, pay tags,
// unknown/long cost names, and breakdown rows fit cleanly across 320 to 1280 widths with zero sideways scroll.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  calendarDayButtons,
  findListDay,
  openDailyPlan,
  openTodayBreakdown,
  submitEnter,
} from './support/picture-helpers.ts'
import { DANA_COSTS, addCost, press, typeBalances, typePay } from './support/typed-dana.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function openStart(page: Page, now = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(now))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

/** Verifies no visible child of a calendar day button overflows its button box vertically or horizontally. */
async function partsPastTheirCard(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    for (const btn of document.querySelectorAll('#full-daily-plan button[aria-pressed]')) {
      const strong = btn.querySelector('strong')
      if (strong === null || !/^\d+$/.test((strong.textContent ?? '').trim())) continue
      const box = btn.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      for (const part of btn.querySelectorAll('*')) {
        const rect = part.getBoundingClientRect()
        if (rect.width <= 1 || rect.height <= 1) continue
        const past = Math.max(
          rect.right - box.right,
          box.left - rect.left,
          rect.bottom - box.bottom,
          box.top - rect.top,
        )
        if (past > 1.5) found.push(`${(part.textContent ?? '').trim().slice(0, 30)} (${Math.round(past)}px)`)
      }
    }
    return found
  })
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('FIT1 a pay day that is not short stays inside its calendar card at 320, 390, 700, 800, 1024 and 1280', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter, '2026-12-09')
  for (const spec of DANA_COSTS) await addCost(page, counter, spec)
  await submitEnter(page)
  await openDailyPlan(page, 'calendar')
  for (const width of [320, 390, 700, 800, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const cells = calendarDayButtons(page)
    await expect(cells).toHaveCount(14)
    expect(await partsPastTheirCard(page), `${width}: parts past their card`).toEqual([])
    await expect(cells.filter({ hasText: /^Wed Dec 9/ })).toContainText('Pay expected')
    expect(await sideways(page), `${width}: sideways scroll`).toBeLessThanOrEqual(0)
  }
  a11y.notApplicable('FIT1 reads the sizes of the picture that CB48 checks')
})

test('FIT2 an unknown one-off cost and a long cost name render cleanly in Coming up and day receipt at 390 and 1280', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '500', null)
  await addCost(page, counter, { label: 'Phone', amount: 'unknown', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, {
    label: 'Family contribution and more',
    amount: '120',
    day: 'Day 3, Thu Dec 3',
    permitted: 'Cash only',
  })
  await submitEnter(page)
  await openDailyPlan(page, 'calendar')
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await partsPastTheirCard(page), `${width}: parts past their card`).toEqual([])
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(page.locator('#full-daily-plan aside')).toContainText('Phone')
    await expect(page.locator('#full-daily-plan aside')).toContainText('Unknown')
    await calendarDayButtons(page)
      .filter({ hasText: /^Thu Dec 3/ })
      .click()
    await expect(page.locator('#full-daily-plan aside')).toContainText('Family contribution and more')
    await expect(page.locator('#full-daily-plan aside')).toContainText('−$120')
    expect(await sideways(page), `${width}: sideways scroll`).toBeLessThanOrEqual(0)
  }
  a11y.notApplicable('FIT2 reads the sizes of the picture that CB35 checks')
})

test('FIT3 a plan starting on Monday Nov 2 pads Sunday cleanly and keeps 14 day cells without overflow', async ({
  page,
  a11y,
}) => {
  await openStart(page, '2026-11-02T12:00:00')
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: 'Day 1, Mon Nov 2',
    permitted: 'Cash only',
  })
  await submitEnter(page)
  await openDailyPlan(page, 'calendar')
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(calendarDayButtons(page)).toHaveCount(14)
    await expect(calendarDayButtons(page).first()).toContainText('Mon Nov 2')
    expect(await partsPastTheirCard(page), `${width}`).toEqual([])
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
  }
  a11y.notApplicable('FIT3 reads one cell of the picture that CB35 checks')
})

test('FIT4 John at 390: last plan day fits cleanly in both List and Calendar views with >= 44px touch targets', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
  await openDailyPlan(page, 'list')
  const listLast = await findListDay(page, 'Mon Dec 14')
  await expect(listLast).toContainText('Mon, Dec 14')
  await expect(listLast).toContainText('$37 short')
  const listBox = await listLast.boundingBox()
  expect(listBox?.height ?? 0).toBeGreaterThanOrEqual(44)
  await openDailyPlan(page, 'calendar')
  const calLast = calendarDayButtons(page).last()
  await expect(calLast).toContainText('Mon Dec 14')
  await expect(calLast).toContainText('−$37')
  const calBox = await calLast.boundingBox()
  expect(calBox?.width ?? 0).toBeGreaterThanOrEqual(44)
  expect(calBox?.height ?? 0).toBeGreaterThanOrEqual(44)
  expect(await partsPastTheirCard(page)).toEqual([])
  a11y.notApplicable('FIT4 reads one cell of the picture that CB35 checks')
})

test('FIT5 Dana at 1280 and 390: What can I spend breakdown rows align cleanly inside the dialog', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    const dialog = await openTodayBreakdown(page)
    await expect(dialog).toContainText('$4,000')
    await expect(dialog).toContainText('Release card')
    expect(await sideways(page), `${width}`).toBeLessThanOrEqual(0)
    await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  }
  a11y.notApplicable('FIT5 reads the rows of the picture that PL1 checks')
})
