// e2e/money-calendar.spec.ts
// Browser suite money-calendar: Spending Plan daily calendar & list views, Without/With pay comparison,
// partial/empty/unresolved/filled states, plan lengths (14d, 21d, unsure/180d), week sheet, privacy, and a11y.
import { openAbout } from './support/about-dialog.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  backToStart,
  calendarDayButtons,
  editFromPicture,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { chooseLength, endField, openPlanDates, setPlanEnd, unsureTick } from './support/plan-end.ts'
import { openCardBill, saveBillForm } from './support/typed-card-bill.ts'
import {
  DANA_COSTS,
  DAY_1,
  addCost,
  amountIn,
  ensureCheck,
  press,
  typeBalances,
  typePay,
} from './support/typed-dana.ts'
import type { CostSpec } from './support/typed-dana.ts'
import { HELP_RECORD, saveRecord } from './support/typed-record.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const CAPTION = 'Money left at the end of each day'
const CARD_LINE = 'does not include: card money, access not confirmed'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const ticket = (page: Page) => page.locator('main aside').first()
const receipt = (page: Page) => page.locator('#full-daily-plan aside')
const dayPanel = (page: Page) => page.locator('#full-daily-plan [data-day-panel]')
const listRowButtons = (page: Page) => page.locator('#full-daily-plan button[aria-pressed][aria-expanded]')
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** Pages the 7-day List view until a day matching `shortLabel` (e.g. "Sat, Dec 5") is visible, then returns its button. */
async function findListDay(page: Page, shortLabel: string) {
  const row = listRowButtons(page).filter({ hasText: shortLabel })
  if ((await row.count()) > 0) return row.first()
  const prev = page.locator('#full-daily-plan').getByRole('button', { name: 'Previous seven days', exact: true })
  while (await prev.isEnabled()) {
    await prev.click()
    if ((await row.count()) > 0) return row.first()
  }
  const next = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
  while (await next.isEnabled()) {
    await next.click()
    if ((await row.count()) > 0) return row.first()
  }
  return row.first()
}

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadExample(page: Page, who: 'Dana' | 'Renee'): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, `Load ${who === 'Dana' ? 'John' : who}'s example`)
  await expectPicture(page)
}

/** $100 cash and $200 on a card whose access is "I don't know", then costs, then Spending Plan. */
async function typeUnknownCard(page: Page, costs: CostSpec[], length: string | null = null): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  if (length === '14 days' || length === '21 days') await chooseLength(page, length)
  else if (length !== null) await chooseLength(page, 'unsure')
  await ensureCheck(page, 'chk-cash')
  await counter.fill(amountIn(page, 'Cash'), '100')
  await ensureCheck(page, 'chk-card')
  await counter.fill(amountIn(page, 'Money on my release card'), '200')
  await counter.check(
    page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
  )
  for (const cost of costs) await addCost(page, counter, cost)
  await submitEnter(page)
}

const UNSURE = "I'm not sure. Show me how long my money will last"
const FOOD6: CostSpec = {
  label: 'Food',
  amount: '6',
  when: 'Every day',
  first: DAY_1,
  permitted: 'Cash only',
}

async function typeNotSure(page: Page, cash: string): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await openPlanDates(page)
  await unsureTick(page).check()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, { label: 'Food', amount: '1', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await submitEnter(page)
}

test('CB1 John: shortfall ticket shows Dec 11 -$7, calendar holds 14 days, and day receipt details Food and Bus', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
  await expect(ticket(page)).toContainText('Dec 11 · Without new pay')
  await expect(ticket(page)).toContainText('$7 short')
  await openDailyPlan(page, 'calendar')
  const cells = calendarDayButtons(page)
  await expect(cells).toHaveCount(14)
  await cells.filter({ hasText: /^Fri Dec 11/ }).click()
  await expect(receipt(page)).toContainText('Friday, Dec 11')
  await expect(receipt(page)).toContainText('Food')
  await expect(receipt(page)).toContainText('−$6')
  await expect(receipt(page)).toContainText('Bus')
  await expect(receipt(page)).toContainText('−$4')
  await expect(receipt(page)).toContainText('$7 short')
  await expect(page.locator('#full-daily-plan')).toContainText('Covers listed costs only.')
  await a11y.check('picture/filled')
})

test('CB3 List and Calendar views keep the 14 days and selected day receipt in sync', async ({ page, a11y }) => {
  a11y.notApplicable('CB3 repeats the picture, which CB1 and CB5 check')
  await loadExample(page, 'Dana')
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await expect(receipt(page)).toContainText('Saturday, Dec 5')
  await expect(receipt(page)).toContainText('$53 left')
  await page.locator('#full-daily-plan').getByRole('button', { name: 'List', exact: true }).click()
  const rows = listRowButtons(page)
  await expect(rows).toHaveCount(7)
  await expect(rows.first()).toContainText('Tue, Dec 1')
  await expect(rows.first()).toContainText('$153 left')
  await expect(dayPanel(page)).toContainText('Family contribution')
  await expect(dayPanel(page)).toContainText('$53 left')
  const fri11 = await findListDay(page, 'Fri, Dec 11')
  await expect(fri11).toContainText('$7 short')
  await page.locator('#full-daily-plan').getByRole('button', { name: 'Calendar', exact: true }).click()
  await expect(calendarDayButtons(page)).toHaveCount(14)
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await expect(receipt(page)).toContainText('Saturday, Dec 5')
})

test('CB4 assigning Food to Cash on Enter surfaces Cash runs short first on Wed Dec 9 and clears Food from unresolved', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB4 walks screens that CB1, CB6 and CB8 check')
  await loadExample(page, 'Dana')
  await editFromPicture(page)
  await page.getByRole('button', { name: 'Change Food', exact: true }).click()
  await page
    .getByRole('radiogroup', { name: 'Paid from', exact: true })
    .getByRole('radio', { name: 'Cash', exact: true })
    .check()
  await submitEnter(page)
  await expect(ticket(page)).toContainText('Cash runs short first: Wed Dec 9, −$10 short.')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved).not.toContainText('Food')
  await expect(unresolved).toContainText('Prepaid phone')
})

test('CB5 at 320 wide every calendar day button is >= 44x44 and 200 percent text has zero sideways scroll', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await page.setViewportSize({ width: 320, height: 640 })
  await openDailyPlan(page, 'calendar')
  expect(await sideways(page)).toBe(0)
  const buttons = calendarDayButtons(page)
  await expect(buttons).toHaveCount(14)
  for (let index = 0; index < (await buttons.count()); index += 1) {
    const box = await buttons.nth(index).boundingBox()
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  expect(await sideways(page)).toBe(0)
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  await a11y.check('picture/filled')
})

test('CB6 session Y: partial figure names unconfirmed card and stays within 14-day plan', async ({ page, a11y }) => {
  await typeUnknownCard(page, [FOOD6])
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Up to $100')
  await expect(page.locator('main')).toContainText(CARD_LINE)
  await expect(ticket(page)).toContainText('Up to $16 left on Dec 14')
  await openDailyPlan(page, 'calendar')
  await expect(calendarDayButtons(page)).toHaveCount(14)
  await a11y.check('picture/partial')
})

test('CB7 session X: no costs listed tells the person to add a cost and passes empty-picture a11y', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [])
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Up to $100')
  await expect(ticket(page)).toContainText('No costs listed yet. Add a cost to see when money runs short.')
  await a11y.check('picture/empty')
})

test('CB8 Enter at 320 wide shows partial usable tally and unconfirmed card note cleanly at 200 percent text', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  await page.setViewportSize({ width: 320, height: 640 })
  const counter = entryCounter()
  await ensureCheck(page, 'chk-cash')
  await counter.fill(amountIn(page, 'Cash'), '100')
  await ensureCheck(page, 'chk-card')
  await counter.fill(amountIn(page, 'Money on my release card'), '200')
  await counter.check(
    page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
  )
  const tally = page.locator('[data-side-column]')
  await expect(tally).toContainText('$100')
  await tally.getByRole('button', { name: 'How is this added up?', exact: true }).click()
  await expect(tally).toContainText(CARD_LINE)
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  expect(await sideways(page)).toBe(0)
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  await a11y.check('enter/partial')
})

test('CB9 the week sheet preview carries the calendar and Actual lines', async ({ page, a11y }) => {
  await loadExample(page, 'Dana')
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const table = page.getByRole('table', { name: CAPTION, exact: true })
  await expect(table).toBeVisible()
  const cell = table.locator('td', { hasText: `${MINUS}$7 short` })
  await expect(cell).toHaveCount(1)
  await expect(cell).toContainText('11')
  await expect(cell).toContainText('Actual:')
  await expect(page.getByRole('heading', { name: 'Costs and calendar' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Assets', exact: true })).toBeVisible()
  await a11y.check('week-sheet/fictional')
})

test('CB10 selected day and edits stay out of the URL, history state, and browser storage', async ({ page, a11y }) => {
  a11y.notApplicable('CB10 is a privacy row under the privacy guard')
  await loadExample(page, 'Dana')
  const address = page.url()
  await openDailyPlan(page, 'calendar')
  await calendarDayButtons(page)
    .filter({ hasText: /^Sat Dec 5/ })
    .click()
  await calendarDayButtons(page)
    .filter({ hasText: /^Fri Dec 11/ })
    .click()
  expect(page.url()).toBe(address)
  expect(JSON.stringify(await entryState(page))).not.toContain('2026-12-11')
  await editFromPicture(page)
  expect(page.url()).toBe(address)
  expect(await entryState(page)).toEqual({ app: true, screen: 'enter', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

test('CB11 a long figure never causes sideways scroll at 320 wide', async ({ page, a11y }) => {
  a11y.notApplicable('CB11 measures overflow itself at 320 wide')
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '9999.99', null)
  await addCost(page, counter, { label: 'Rent', amount: '1234.50', day: DAY_1, permitted: 'Cash only' })
  await submitEnter(page)
  await page.setViewportSize({ width: 320, height: 640 })
  await openDailyPlan(page, 'calendar')
  expect(await sideways(page)).toBe(0)
  await openDailyPlan(page, 'list')
  expect(await sideways(page)).toBe(0)
})

test('CB12 About and limits explains how days are counted', async ({ page, a11y }) => {
  a11y.notApplicable('CB12 reads About dialog wording')
  await loadExample(page, 'Dana')
  await openAbout(page)
  await expect(page.getByRole('heading', { name: 'How days are counted' })).toBeVisible()
  await expect(page.getByText('A daily cost I entered through the plan end keeps going')).toBeVisible()
})

test('CB13 all four Spending Plan states pass accessibility: unresolved, filled, partial, empty', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toBeVisible()
  await a11y.check('picture/unresolved')

  await loadExample(page, 'Renee')
  await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toHaveCount(0)
  await a11y.check('picture/filled')

  await typeUnknownCard(page, [FOOD6])
  await expect(page.locator('main')).toContainText(CARD_LINE)
  await a11y.check('picture/partial')

  await typeUnknownCard(page, [])
  await expect(ticket(page)).toContainText('No costs listed yet.')
  await a11y.check('picture/empty')
})

test('CB16 John on Dec 5: day receipt shows $123 start, Food -$6, Bus -$4, Family contribution -$60, $53 left', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await openDailyPlan(page, 'list')
  await (await findListDay(page, 'Sat, Dec 5')).click()
  await expect(dayPanel(page)).toContainText('$123')
  await expect(dayPanel(page)).toContainText('Food')
  await expect(dayPanel(page)).toContainText('−$6')
  await expect(dayPanel(page)).toContainText('Bus')
  await expect(dayPanel(page)).toContainText('−$4')
  await expect(dayPanel(page)).toContainText('Family contribution')
  await expect(dayPanel(page)).toContainText('−$60')
  await expect(dayPanel(page)).toContainText('$53 left')
  await a11y.check('picture/filled')
})

test('CB17 switching days updates the day receipt cleanly with zero console errors', async ({ page, a11y }) => {
  a11y.notApplicable('CB17 repeats the picture, which CB1 and CB16 check')
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await loadExample(page, 'Dana')
  await openDailyPlan(page, 'list')
  await (await findListDay(page, 'Sat, Dec 5')).click()
  await expect(dayPanel(page)).toContainText('Family contribution')
  await (await findListDay(page, 'Fri, Dec 11')).click()
  await expect(dayPanel(page)).toContainText('$7 short')
  await expect(dayPanel(page)).not.toContainText('Family contribution')
  await (await findListDay(page, 'Sat, Dec 5')).click()
  await expect(dayPanel(page)).toContainText('$53 left')
  expect(problems).toEqual([])
})

test('CB19 21-day plan draws 21 days and reports Day 17 Thu Dec 17 short inside the plan', async ({ page, a11y }) => {
  await typeUnknownCard(page, [FOOD6], '21 days')
  await expect(ticket(page)).toContainText('Dec 17')
  await expect(ticket(page)).toContainText('$2 short')
  await openDailyPlan(page, 'calendar')
  await expect(calendarDayButtons(page)).toHaveCount(21)
  await a11y.check('picture/partial')
})

test('CB20 not sure: plan runs to the first short day on Dec 17 and week sheet still prints the 14 plan days', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [FOOD6], UNSURE)
  await expect(ticket(page)).toContainText('Dec 17')
  await expect(ticket(page)).toContainText('$2 short')
  await openWeekSheet(page)
  const table = page.getByRole('table', { name: new RegExp(`^${CAPTION}`) })
  await expect(table).toBeVisible()
  await expect(table.locator('td', { hasText: 'Actual:' })).toHaveCount(14)
  await expect(table.locator('td', { hasText: `${MINUS}$2 short` })).toHaveCount(0)
  await a11y.check('week-sheet/partial')
})

test('CB21 not sure with no short day in 180 days covers through May 29 with zero overflow at 320 wide', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await typeNotSure(page, '180')
  await expect(ticket(page)).toContainText('$0 left on May 29')
  await openDailyPlan(page, 'list')
  const rows = listRowButtons(page)
  await expect(rows).toHaveCount(7)
  await expect(rows.first()).toContainText('Tue, Dec 1')
  await expect(page.locator('#full-daily-plan aside')).toContainText('On May 29')
  await expect(page.locator('#full-daily-plan aside')).toContainText('$0 left')
  const may29 = await findListDay(page, 'Sat, May 29')
  await expect(may29).toContainText('$0 left')
  expect(await sideways(page)).toBe(0)
  await a11y.check('picture/filled')
})

test('CB22 not sure persists through Enter edits, week-sheet print, record save, and card bill save', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB22 walks screens checked by CB20 and record/card-bill suites')
  const card: CostSpec = {
    label: 'Credit card minimum',
    amount: '10',
    day: DAY_1,
    permitted: 'Cash only',
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
  }
  await typeUnknownCard(page, [FOOD6, card], UNSURE)
  await expect(ticket(page)).toContainText('Dec 16')
  await openWeekSheet(page)
  await press(page, 'Print this sheet')
  await page.goBack()
  await expectPicture(page)
  await expect(ticket(page)).toContainText('Dec 16')

  await press(page, 'Record what happened')
  await saveRecord(page, HELP_RECORD, 1)
  await press(page, 'Back to my money picture')
  await expectPicture(page)
  await expect(ticket(page)).toContainText('Dec 16')

  await backToStart(page)
  await openCardBill(page)
  await page.locator('main summary', { hasText: 'Check bill details or another kind of bill' }).click()
  await saveBillForm(page)
  await press(page, 'Show me what to say')
  await press(page, 'I asked — track their reply')
  await press(page, 'Review my plan')
  await expectPicture(page)
  await expect(ticket(page)).toContainText('Dec 16')
})

test('CB22b loading Renee over a not-sure plan resets to a fixed 14-day plan', async ({ page, a11y }) => {
  a11y.notApplicable('CB22b walks screens checked by CB1 and CB20')
  await loadExample(page, 'Dana')
  await editFromPicture(page)
  await openPlanDates(page)
  await unsureTick(page).check()
  await submitEnter(page)
  await backToStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Renee's example")
  await expectPicture(page)
  await openDailyPlan(page, 'calendar')
  await expect(calendarDayButtons(page)).toHaveCount(14)
  await editFromPicture(page)
  await openPlanDates(page)
  await expect(endField(page)).toContainText('Dec 14, 2026')
  await expect(unsureTick(page)).not.toBeChecked()
})

test('CB28 and CB29 expected pay after plan stays out of the 14-day grid while pay on Day 9 shows Exp chip on Dec 9 only', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await openDailyPlan(page, 'calendar')
  await expect(calendarDayButtons(page).filter({ hasText: /Exp|Pay/ })).toHaveCount(0)

  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter, '2026-12-09')
  for (const spec of DANA_COSTS) await addCost(page, counter, spec)
  await submitEnter(page)
  await openDailyPlan(page, 'calendar')
  const marked = calendarDayButtons(page).filter({ hasText: /Pay expected/ })
  await expect(marked).toHaveCount(1)
  await expect(marked.first()).toContainText('Wed Dec 9')
  await a11y.check('picture/filled')
})

test('CB40 multi-month plan starting Dec 20 crosses into January cleanly', async ({ page, a11y }) => {
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await openEnter(page)
  const counter = entryCounter()
  await setPlanEnd(page, '2027-01-09')
  await typeBalances(page, counter, '100', null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: 'Day 1, Sun Dec 20',
    permitted: 'Cash only',
  })
  await submitEnter(page)
  await expect(ticket(page)).toContainText('Dec 30')
  await expect(ticket(page)).toContainText('$10 short')
  await openDailyPlan(page, 'list')
  await expect(listRowButtons(page)).toHaveCount(7)
  await expect(await findListDay(page, 'Fri, Jan 1')).toContainText('$30 short')
  await expect(page.locator('#full-daily-plan aside')).toContainText('On Jan 9')
  await a11y.check('picture/partial')
})
