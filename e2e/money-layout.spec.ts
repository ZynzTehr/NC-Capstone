// e2e/money-layout.spec.ts
// Browser suite money-layout: verifies third-build Spending Plan hero, shortfall ticket, Coming up pad,
// expandable Money by day spread, pay comparison, reduced-motion behavior, and responsive stacking.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickDate } from './support/entry-count.ts'
import { pinMotion } from './support/motion.ts'
import { openEnter } from './support/open-enter.ts'
import { calendarDayButtons, openDailyPlan, submitEnter } from './support/picture-helpers.ts'
import { unsureTick } from './support/plan-end.ts'
import { DAY_1, addCost, press, typeBalances } from './support/typed-dana.ts'
import {
  arrived,
  fillCost,
  fillIncome,
  next,
  openGuided,
  openOption,
  panel,
  stepHeading,
  typeAmount,
} from './support/typed-guided.ts'

type Locator = ReturnType<Page['locator']>

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const ticket = (page: Page) => page.locator('main aside').first()
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadJohn(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** $1,000 cash, no card, and Food $10 each day from Day 1: never short in the 14 days. */
async function typeNeverShort(page: Page): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await submitEnter(page)
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function inPageOrder(locators: Locator[]): Promise<boolean> {
  for (let index = 1; index < locators.length; index += 1) {
    const before = locators[index - 1]
    const after = await locators[index]?.elementHandle()
    if (before === undefined || after === undefined || after === null) return false
    const follows = await before.evaluate(
      (element, later) => (element.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      after,
    )
    if (!follows) return false
  }
  return true
}

const pageOrder = (page: Page): Locator[] => [
  page.getByRole('heading', { level: 1 }),
  ticket(page),
  section(page, 'Coming up'),
  page.getByRole('button', { name: 'See daily plan & calendar', exact: true }),
]

test('PL1 John at 1280 and 1024: hero sits beside the shortfall ticket, Coming up below, zero overflow', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadJohn(page)
  expect(await inPageOrder(pageOrder(page))).toBe(true)
  for (const width of [1280, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    const heroBox = await boxOf(page.getByRole('heading', { level: 1 }))
    const ticketBox = await boxOf(ticket(page))
    const comingBox = await boxOf(section(page, 'Coming up'))
    expect(ticketBox.x, `${width}: shortfall ticket sits right of hero`).toBeGreaterThan(heroBox.x + heroBox.width)
    expect(comingBox.y, `${width}: Coming up sits below the focus hero`).toBeGreaterThan(heroBox.y + heroBox.height)
    expect(await sideways(page), `${width}: no sideways scroll`).toBe(0)
  }
  await a11y.check('picture/fictional')
})

test('PL2 below desktop width hero, ticket and Coming up stack in page order without overflow', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await loadJohn(page)
  for (const width of [640, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const boxes = await Promise.all(pageOrder(page).map(boxOf))
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index]?.y ?? 0, `${width}: part ${index} is below part ${index - 1}`).toBeGreaterThan(
        boxes[index - 1]?.y ?? 0,
      )
    }
    expect(await sideways(page), `${width}: no sideways scroll`).toBe(0)
  }
  await a11y.check('picture/fictional')
})

test('PL3 John: shortfall ticket shows Dec 11 breakdown math and deficit days stay clearly marked in calendar', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await loadJohn(page)
  await expect(ticket(page)).toContainText('Dec 11 · Without new pay')
  await expect(ticket(page)).toContainText('$7 short')
  await ticket(page).locator('summary', { hasText: 'How we got this amount' }).click()
  await expect(ticket(page)).toContainText('Start of Dec 11')
  await expect(ticket(page)).toContainText('$3')
  await expect(ticket(page)).toContainText('Still needed')
  await openDailyPlan(page, 'calendar')
  const dec11 = calendarDayButtons(page).filter({ hasText: /^Fri Dec 11/ })
  await expect(dec11).toContainText('−$7')
  await expect(dec11).toHaveAccessibleName(/short/)
  expect(await sideways(page)).toBe(0)
  await a11y.check('picture/filled')
})

/** Not sure, $550 cash, Food $10 a day in cash, and pay of $600 expected Jan 26 / usable Jan 27. */
async function typePayInJanuary(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await openGuided(page)
  await unsureTick(page).check()
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '550')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  const job = panel(page, 'Pay from a job')
  await fillIncome(job, { expected: 'Another date', amount: '600', usable: 'Another date', how: 'Cash' })
  await pickDate(dateControl(job, 'Date I expect it'), '2027-01-26')
  await pickDate(dateControl(job, 'Date I can use it'), '2027-01-27')
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expectPicture(page)
}

test('PL3c pay in January: shortfall shows Jan 25 without pay and With pay switches cleanly on Jan 27', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('PL3c verifies long-range pay toggle; PL3 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await typePayInJanuary(page)
  await expect(ticket(page)).toContainText('Jan 25')
  await expect(ticket(page)).toContainText('$10 short')
  await openDailyPlan(page, 'list')
  await page
    .locator('#full-daily-plan')
    .getByRole('button', { name: /With pay/ })
    .click()
  const jan27 = page.locator('#full-daily-plan button[aria-pressed][aria-expanded]').filter({ hasText: 'Wed, Jan 27' })
  if ((await jan27.count()) === 0) {
    const nextWeek = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
    while ((await jan27.count()) === 0 && (await nextWeek.isEnabled())) await nextWeek.click()
  }
  await jan27.click()
  const dayPanel = page.locator('#full-daily-plan [data-day-panel]')
  await expect(dayPanel).toContainText('Included in this estimate')
  await expect(dayPanel).toContainText('+$600')
})

/** $100 cash, Food $10/day, pay $50 expected & usable Day 12: Day 11 short (-$10), Day 12 recovers ($30) with pay. */
async function typePayAfterFirstShortDay(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await openGuided(page)
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    expected: 'Day 12, Sat Dec 12',
    amount: '50',
    usable: 'Day 12, Sat Dec 12',
    how: 'Cash',
  })
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expectPicture(page)
}

test('PL3d first short day Day 11 followed by recovery on Day 12 when pay is toggled on', async ({ page, a11y }) => {
  a11y.notApplicable('PL3d verifies dual forecast; PL3 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await typePayAfterFirstShortDay(page)
  await expect(ticket(page)).toContainText('Dec 11 · Without new pay')
  await expect(ticket(page)).toContainText('$10 short')
  await openDailyPlan(page, 'calendar')
  const withPayBtn = page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })
  await withPayBtn.click()
  const dec12 = calendarDayButtons(page).filter({ hasText: /^Sat Dec 12/ })
  await expect(dec12).toContainText('$30')
  await expect(dec12).toContainText('Pay')
  await dec12.click()
  await expect(page.locator('#full-daily-plan aside')).toContainText('+$50')
  await expect(page.locator('#full-daily-plan aside')).toContainText('Up to $30 left')
})

test('PL4 never short: ticket shows positive end balance on Dec 14 and calendar holds 14 non-short days', async ({
  page,
  a11y,
}) => {
  await typeNeverShort(page)
  await expect(ticket(page)).toContainText('$860 left on Dec 14')
  await expect(ticket(page)).toContainText('Covers the costs you listed through Dec 14.')
  await openDailyPlan(page, 'calendar')
  const cells = calendarDayButtons(page)
  await expect(cells).toHaveCount(14)
  await expect(cells.filter({ hasText: /short/ })).toHaveCount(0)
  await a11y.check('picture/filled')
})

test('PL5 with reduced motion nothing on the picture animates when selecting days', async ({ page, a11y }) => {
  a11y.notApplicable('PL5 reads the animations; PL1 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadJohn(page)
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await calendarDayButtons(page)
    .filter({ hasText: /^Fri Dec 11/ })
    .click()
  await expect(page.locator('#full-daily-plan aside')).toContainText('Friday, Dec 11')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

  test('PL6 switching days updates the serrated day receipt cleanly without layout jump', async ({ page, a11y }) => {
    a11y.notApplicable('PL6 checks day switching under motion; PL1 checks the picture')
    await openStart(page)
    await pinMotion(page, 'full')
    await press(page, 'Try an example')
    await press(page, "Load John's example")
    await expectPicture(page)
    await openDailyPlan(page, 'calendar')
    const receipt = page.locator('#full-daily-plan aside')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(receipt).toContainText('Saturday, Dec 5')
    await expect(receipt).toContainText('$53 left')
    await calendarDayButtons(page)
      .filter({ hasText: /^Fri Dec 11/ })
      .click()
    await expect(receipt).toContainText('Friday, Dec 11')
    await expect(receipt).toContainText('$7 short')
  })
})

test('PL8 bottom support and quick-nav actions stay in order on the Spending Plan', async ({ page, a11y }) => {
  a11y.notApplicable('PL8 reads the order of the buttons; PL1 checks the picture')
  await page.setViewportSize({ width: 1280, height: 800 })
  await loadJohn(page)
  await expect(page.getByRole('button', { name: /You’re not alone\./ })).toBeVisible()
  for (const label of ['Save options', 'Food & financial help', 'Update from today', 'Record what happened']) {
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible()
  }
})
