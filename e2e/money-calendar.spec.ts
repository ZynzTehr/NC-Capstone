// e2e/money-calendar.spec.ts
// Browser suite money-calendar: rows CB1 to CB13 of ticket 42, the calendar of the money picture. Every row runs at
// 360 by 740 unless it says otherwise, with the clock fixed at 2026-12-01 noon and window.print stubbed.
import { openAbout } from './support/about-dialog.ts'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { chooseLength, endField, setPlanEnd, unsureTick } from './support/plan-end.ts'
import { DANA_COSTS, DAY_1, addCost, amountIn, press, typeBalances, typePay } from './support/typed-dana.ts'
import { HELP_RECORD, saveRecord } from './support/typed-record.ts'
import { openCardBill, saveBillForm } from './support/typed-card-bill.ts'
import type { CostSpec } from './support/typed-dana.ts'
import { openEnter } from './support/open-enter.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const CAPTION = 'Money left at the end of each day'
const CARD_LINE = '† does not include: card money, access not confirmed'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const calendar = (page: Page) => page.getByRole('table', { name: `${CAPTION}, December 2026`, exact: true })
const list = (page: Page) => page.getByRole('table', { name: CAPTION, exact: true })
// "I'm not sure" with no short day draws 180 days, December 2026 to May 2027. The range is a line above a bar with a button
// for each month, and one month shows under the bar: the first as a grid, the others as three lines.
const rangeLine = (page: Page) => page.locator('[data-range]')
const monthBar = (page: Page) => page.locator('[data-month-bar]')
const monthButton = (page: Page, label: string) => monthBar(page).getByRole('button', { name: label, exact: true })
const BAR_MONTHS = ['Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027', 'May 2027']
const LATER_BUTTONS = BAR_MONTHS.slice(1)
/** The month button and the heading of each month after December, in order. */
const LATER_MONTHS = ['January 2027', 'February 2027', 'March 2027', 'April 2027', 'May 2027']
const monthBlock = (page: Page, key: string) => page.locator(`[data-month="${key}"]`)
const monthGrid = (page: Page, month: string) => page.getByRole('table', { name: `${CAPTION}, ${month}`, exact: true })
const moreInfo = (page: Page, month: string) =>
  page.getByRole('button', { name: `More info about ${month}`, exact: true })
const lessInfo = (page: Page, month: string) =>
  page.getByRole('button', { name: `Less info about ${month}`, exact: true })
/** '$1,490' is 1490, '−$310' is -310. A figure with a dagger or the word short drops them. */
const dollars = (text: string): number => {
  const negative = text.startsWith(MINUS)
  const value = Number(text.replaceAll(/[^0-9.]/g, ''))
  return negative ? -value : value
}
const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const panel = (page: Page) => page.locator('[data-day-panel]')
const HOW_LONG = 'How long it lasts'
const BACK = 'Back to how long it lasts'
const CHOOSE_A_DAY = 'Choose a day on the calendar to see its money and costs.'
const howLong = (page: Page) => page.getByRole('region', { name: HOW_LONG, exact: true })
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadExample(page: Page, who: 'Dana' | 'Renee'): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, `Load ${who === 'Dana' ? 'John' : who}'s example`)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** $100 cash and $200 on a card whose access is "I don't know", then the costs, then the money picture. The plan length
 *  stays at 14 days unless `length` names another choice of the date field or the tick. */
async function typeUnknownCard(page: Page, costs: CostSpec[], length: string | null = null): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  if (length === '14 days' || length === '21 days') await chooseLength(page, length)
  else if (length !== null) await chooseLength(page, 'unsure')
  await counter.fill(amountIn(page, 'Cash'), '100')
  await counter.fill(amountIn(page, 'Money on my release card'), '200')
  await counter.check(
    page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
  )
  for (const cost of costs) await addCost(page, counter, cost)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const UNSURE = "I'm not sure. Show me how long my money will last"

const FOOD6: CostSpec = {
  label: 'Food',
  amount: '6',
  when: 'Every day',
  first: DAY_1,
  permitted: 'Cash only',
}

/** "I'm not sure" with `cash` dollars and no card, and Food at $1 on every day from Day 1. With $180 no day is short in
 *  the 180 days counted and Day 180 ends on $0; with $100 the money runs short on Day 101, Thu Mar 11. Figures stay at
 *  three digits so that the calendar fits at 360 wide and does not give way to the list. */
async function typeNotSure(page: Page, cash: string, permitted = 'Cash only'): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await unsureTick(page).check()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, { label: 'Food', amount: '1', when: 'Every day', first: DAY_1, permitted })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('CB1 Dana: one table of 21 cells, the lead, How long it lasts first, and the panel on the first short day once chosen', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  const table = calendar(page)
  await expect(table).toBeVisible()
  await expect(table.locator('tbody td')).toHaveCount(21)
  await expect(table.getByRole('button')).toHaveCount(14)
  await expect(rowOf(page, 'Money left at the end of Day 14, Mon Dec 14')).toContainText(`${MINUS}$37 short`)
  await expect(page.locator('[data-lead]')).toContainText('Fri Dec 11')
  await expect(page.locator('[data-lead]')).toContainText('Day 11, −$7 short')
  // No day is chosen when the picture opens, so the area shows How long it lasts and no day's panel.
  await expect(howLong(page)).toBeVisible()
  await expect(panel(page)).toHaveCount(0)
  await day(page, 'Day 11, Fri Dec 11').click()
  const open = panel(page)
  await expect(open.getByRole('heading', { name: 'Day 11, Fri Dec 11' })).toBeVisible()
  await expect(open.getByRole('heading', { name: 'Money left' })).toBeVisible()
  await expect(open).toContainText(`${MINUS}$7 short`)
  await expect(open.getByRole('heading', { name: 'Debits' })).toBeVisible()
  await expect(open.getByText('(Money leaving on this day)', { exact: true })).toBeVisible()
  await expect(open.getByText('Food −$6 (cash or card, not decided)', { exact: true })).toBeVisible()
  await expect(open.getByRole('button', { name: /Choose cash or card/ })).toHaveCount(1)
  await expect(open.getByText('Bus −$4 (cash)', { exact: true })).toBeVisible()
  await expect(page.getByText('Covers the costs you listed only.')).toBeVisible()
  await expect(page.getByText('Not an all-clear.')).toBeVisible()
  await a11y.check('picture/filled')
})

test('CB2 the keyboard: one Tab stop, arrows by day and week, Enter selects, Tab leaves', async ({ page, a11y }) => {
  a11y.notApplicable('CB2 is a keyboard walk of the picture that CB1 checks')
  await loadExample(page, 'Dana')
  const table = calendar(page)
  const stops = table.locator('button[tabindex="0"]')
  await expect(stops).toHaveCount(1)
  await page.getByRole('button', { name: 'Show as a list' }).focus()
  await page.keyboard.press('Tab')
  await expect(day(page, 'Day 11, Fri Dec 11')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(day(page, 'Day 12, Sat Dec 12')).toBeFocused()
  // Down from Dec 12 is Dec 19, which has no figure, so focus stops on the last day with one.
  await page.keyboard.press('ArrowDown')
  await expect(day(page, 'Day 14, Mon Dec 14')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(day(page, 'Day 7, Mon Dec 7')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(day(page, 'Day 5, Sat Dec 5')).toBeFocused()
  await page.keyboard.press('Home')
  await expect(day(page, 'Day 1, Tue Dec 1')).toBeFocused()
  await page.keyboard.press('End')
  await expect(day(page, 'Day 5, Sat Dec 5')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel(page).getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await expect(panel(page)).toContainText('$53')
  await expect(stops).toHaveCount(1)
  // Under 64em the choice puts focus on the panel's heading (ticket 12, fixes-A, row RA2); the walk is about leaving the grid,
  // so focus goes back to the day first.
  await day(page, 'Day 5, Sat Dec 5').focus()
  await page.keyboard.press('Tab')
  expect(
    await page.evaluate(() => document.activeElement?.closest('table:not([role="presentation"])') ?? null),
  ).toBeNull()
})

test('CB3 Show as a list: 15 rows, no aria-pressed, focus stays, and the way back keeps the day', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB3 repeats the picture, which CB1 and CB5 check')
  await loadExample(page, 'Dana')
  await day(page, 'Day 5, Sat Dec 5').click()
  const toggle = page.getByRole('button', { name: 'Show as a list' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  const after = page.getByRole('button', { name: 'Show as a calendar' })
  await expect(after).toBeVisible()
  await expect(after).toBeFocused()
  await expect(after).not.toHaveAttribute('aria-pressed', /.*/)
  await expect(list(page).getByRole('row')).toHaveCount(15)
  await expect(list(page).getByRole('row').nth(1)).toContainText('Day 1, Tue Dec 1')
  await expect(list(page).getByRole('row').nth(1)).toContainText('$153')
  await expect(list(page).getByRole('row').nth(11)).toContainText(
    `Day 11, Fri Dec 11${MINUS}$7 short`.replace('11', '11'),
  )
  await page.keyboard.press('Enter')
  await expect(calendar(page)).toBeVisible()
  await expect(panel(page).getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show as a list' })).toBeFocused()
})

test('CB4 Choose cash or card opens that cost, and the way back keeps the day and the figures', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB4 walks screens that CB1, CB6 and CB8 check')
  await loadExample(page, 'Dana')
  await day(page, 'Day 11, Fri Dec 11').click()
  await panel(page)
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  await expect(page).toHaveTitle(`Enter money and costs - ${name}`)
  const paidFrom = page.getByRole('radiogroup', { name: 'Paid from', exact: true })
  await expect(paidFrom.getByRole('radio', { name: 'Cash', exact: true })).toBeFocused()
  await expect(paidFrom.getByRole('radio', { name: 'Card', exact: true })).toBeEnabled()
  await expect(page.getByText('Editing Food.')).toBeVisible()
  await paidFrom.getByRole('radio', { name: 'Cash', exact: true }).check()
  await expect(page.getByText('Food will be paid from cash.')).toBeVisible()
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(panel(page).getByRole('heading', { name: 'Day 11, Fri Dec 11' })).toBeVisible()
  await expect(page.locator('[data-lead]')).toContainText('Fri Dec 11')
  await expect(page.locator('[data-lead]')).toContainText('Day 11, −$7 short')
  const pocket = rowOf(page, 'Cash runs short first: Day 9, Wed Dec 9')
  await expect(pocket).toContainText(`${MINUS}$10 short`)
  await expect(pocket).toContainText('does not include: Prepaid phone, not assigned to cash or card')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved).not.toContainText('Food')
  await expect(unresolved).toContainText('Prepaid phone')
  // The other way to the picture gives the same figures.
  const lead = await page.locator('main').innerText()
  await press(page, 'Change my money and costs')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // This way opens on How long it lasts, so the same day is chosen again to compare the same screen.
  await day(page, 'Day 11, Fri Dec 11').click()
  expect(await page.locator('main').innerText()).toBe(lead)
})

test('CB5 at 320 wide no cell is under 44 by 44, and at 200 percent text the list stands in', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await expect(calendar(page)).toBeVisible()
  const buttons = calendar(page).getByRole('button')
  for (let index = 0; index < (await buttons.count()); index += 1) {
    const box = await buttons.nth(index).boundingBox()
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
  }
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await expect(page.getByText('Showing as a list because the calendar does not fit at this text size.')).toBeVisible()
  await expect(list(page)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  await a11y.check('picture/filled')
})

test('CB6 session Y: the legend above the table, the double border, the note and the daggers', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [FOOD6])
  const legend = page.locator('[data-legend]').first()
  await expect(page.locator('main [data-legend]')).toHaveCount(2)
  await expect(legend).toContainText(CARD_LINE)
  expect(await legend.evaluate((element) => element.nextElementSibling?.querySelector('table') !== null)).toBe(true)
  // Session Y stays at 14 days, so Dec 17 is past the plan: no day is drawn there and nothing carries the mark.
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  await expect(page.getByRole('button', { name: /first short day/ })).toHaveCount(0)
  const how = page.getByRole('region', { name: 'How long it lasts', exact: true })
  await expect(how).toContainText('These figures leave something out.')
  await expect(how).toContainText('Covers your listed costs for 16 days.')
  await expect(how).toContainText('(Money runs short Thu Dec 17)')
  await expect(how).toContainText('Daily costs carry on past the plan end.')
  for (const button of await calendar(page).getByRole('button').all()) await expect(button).toContainText('†')
  await a11y.check('picture/partial')
})

test('CB7 session X: I cannot tell yet, no table, and Add a cost opens a new row', async ({ page, a11y }) => {
  await typeUnknownCard(page, [])
  await expect(page.getByText("I can't tell yet.", { exact: true })).toBeVisible()
  await expect(page.getByText('Add a cost to see when money runs short.', { exact: true })).toBeVisible()
  // The box says the plan's dates first, as the mockup's box does.
  await expect(
    page.getByText('Tue Dec 1 to Mon Dec 14. The days fill in once a cost is listed.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(page.getByText('Covers the costs you listed only.')).toHaveCount(0)
  await a11y.check('picture/empty')
  await press(page, 'Add a cost')
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
})

test('CB8 Enter at 320 wide: the strip is one line, opens, and does not cover a field at 200 percent', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await page.setViewportSize({ width: 320, height: 640 })
  const counter = entryCounter()
  await counter.fill(amountIn(page, 'Cash'), '100')
  const strip = page.getByRole('button', { name: /Show assets so far/ })
  await expect(strip).toContainText('Usable total $100† · 0 costs')
  const box = await strip.boundingBox()
  expect(box?.height ?? 99).toBeLessThan(60)
  await expect(page.getByRole('region', { name: 'Assets so far' })).toBeHidden()
  await strip.click()
  await expect(page.getByRole('button', { name: /Hide assets so far/ })).toBeVisible()
  const card = page.getByRole('region', { name: 'Assets so far' })
  await expect(card).toBeVisible()
  await expect(card).toContainText('Cash$100')
  await expect(card).toContainText('† does not include: card money, access not confirmed')
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await page.getByRole('button', { name: /Hide assets so far/ }).click()
  const field = amountIn(page, 'Money on my release card')
  await field.focus()
  const stripBox = await page.getByRole('button', { name: /Show assets so far/ }).boundingBox()
  const fieldBox = await field.boundingBox()
  expect((fieldBox?.y ?? 0) >= (stripBox?.y ?? 0) + (stripBox?.height ?? 0)).toBe(true)
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  await a11y.check('enter/partial')
})

test('CB9 the week sheet preview carries the calendar', async ({ page, a11y }) => {
  await loadExample(page, 'Dana')
  await press(page, 'My week sheet')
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

test('CB10 the day and the cost to open stay out of the address, the history state and storage', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB10 is a privacy row and repeats CB4, under the privacy guard')
  await loadExample(page, 'Dana')
  const address = page.url()
  const before = await entryState(page)
  await day(page, 'Day 5, Sat Dec 5').click()
  await day(page, 'Day 11, Fri Dec 11').click()
  await panel(page)
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  await expect(page.getByText('Editing Food.')).toBeVisible()
  expect(page.url()).toBe(address)
  const duringState = await entryState(page)
  expect(JSON.stringify(duringState)).not.toContain('2026-12-11')
  // The state holds a random hex load id, which can contain "c1" by chance, so the whole state is matched, not searched as text.
  expect(duringState).toEqual({ app: true, screen: 'enter', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  expect(JSON.stringify(before)).not.toContain('2026-12-11')
  await page
    .getByRole('radiogroup', { name: 'Paid from', exact: true })
    .getByRole('radio', { name: 'Cash', exact: true })
    .check()
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  expect(page.url()).toBe(address)
  expect(JSON.stringify(await entryState(page))).not.toContain('2026-12-11')
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
  // Ticket 56, row P35: "Add a cost on this day" hands the day over the same way, in memory only. Enter opens the added cost
  // with One day chosen and that day filled in, and nothing else is chosen.
  await day(page, 'Day 11, Fri Dec 11').click()
  await panel(page).getByRole('button', { name: 'Add a cost on this day', exact: true }).click()
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  const added = page
    .getByRole('region', { name: 'Costs I need to cover', exact: true })
    .getByRole('group', { name: 'Cost' })
  await expect(added.getByRole('radio', { name: 'One day', exact: true })).toBeChecked()
  await expect(added.getByLabel('Day', { exact: true })).toHaveValue(/2026-12-11$/)
  await expect(added.getByLabel('What it is', { exact: true })).toHaveValue('')
  expect(page.url()).toBe(address)
  expect(await entryState(page)).toEqual({ app: true, screen: 'enter', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  expect(JSON.stringify(await entryState(page))).not.toContain('2026-12-11')
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

test('CB11 a long figure never overflows a cell: the figures fit or the list shows', async ({ page, a11y }) => {
  a11y.notApplicable('CB11 measures overflow itself at 320 wide')
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '9999.99', null)
  await addCost(page, counter, { label: 'Rent', amount: '1234.50', day: DAY_1, permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  const showing = await calendar(page).isVisible()
  if (showing) {
    const crowded = await page.evaluate(
      () =>
        [...document.querySelectorAll('[data-cell-inner]')].filter(
          (element) => element.scrollWidth > element.clientWidth + 1,
        ).length,
    )
    expect(crowded).toBe(0)
  } else {
    await expect(page.getByText('Showing as a list because the calendar does not fit at this text size.')).toBeVisible()
  }
})

test('CB12 Enter holds no instruction paragraph and no nothing-is-saved line, and About holds the counting', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB12 reads wording on screens that CB8 checks')
  await loadExample(page, 'Dana')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const main = page.locator('main')
  await expect(main).not.toContainText('Type what I have now')
  await expect(main).not.toContainText('Nothing is saved')
  await expect(main).not.toContainText('Nothing is kept')
  await expect(
    main.getByText("Add the money I have now and the costs I need to cover. Not sure? Choose I don't know."),
  ).toBeVisible()
  await expect(main.getByText('Which days the calendar covers.', { exact: true })).toBeVisible()
  await expect(main.getByText('Cash and card are kept apart.', { exact: true })).toBeVisible()
  await expect(main.getByText('What must be paid in the plan.', { exact: true })).toBeVisible()
  await openAbout(page)
  await expect(page.getByRole('heading', { name: 'How days are counted' })).toBeVisible()
  await expect(page.getByText('A daily cost I entered through the plan end keeps going')).toBeVisible()
})

test('CB13 the states: unresolved, filled, partial, empty and short after the plan stays out of the calendar', async ({
  page,
  a11y,
}) => {
  // Dana: unresolved, and no dagger on any cell because her combined figures are complete.
  await loadExample(page, 'Dana')
  for (const button of await calendar(page).getByRole('button').all()) await expect(button).not.toContainText('†')
  await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toBeVisible()
  await a11y.check('picture/unresolved')

  // Renee: filled. Nothing is unresolved, no cell has a dagger and Dec 12 is the first short day.
  await loadExample(page, 'Renee')
  await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toHaveCount(0)
  for (const button of await calendar(page).getByRole('button').all()) await expect(button).not.toContainText('†')
  await expect(day(page, 'Day 12, Sat Dec 12')).toHaveAccessibleName(/first short day$/)
  await a11y.check('picture/filled')

  // Session Y: partial, a dagger on every figure, and the first short day after the plan.
  await typeUnknownCard(page, [FOOD6])
  for (const button of await calendar(page).getByRole('button').all()) await expect(button).toContainText('†')
  await expect(page.locator('[data-legend]').first()).toContainText(CARD_LINE)
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  await expect(page.getByRole('button', { name: /first short day/ })).toHaveCount(0)
  await a11y.check('picture/partial')

  // Session X: empty. No calendar, and the lead says it cannot tell.
  await typeUnknownCard(page, [])
  await expect(page.getByText("I can't tell yet.", { exact: true })).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  await a11y.check('picture/empty')
})

test('CB14 a day chosen for one trip does not follow a later one: the picture opens on How long it lasts with no day chosen', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB14 walks screens that CB1, CB4 and CB8 check')
  await loadExample(page, 'Dana')
  await day(page, 'Day 5, Sat Dec 5').click()
  await panel(page)
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  await page
    .getByRole('radiogroup', { name: 'Paid from', exact: true })
    .getByRole('radio', { name: 'Cash', exact: true })
    .check()
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(panel(page).getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await page.getByRole('button', { name: 'Change Bus', exact: true }).click()
  await page.getByRole('group', { name: 'Amount each day', exact: true }).getByLabel('Amount in dollars').fill('10')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // Bus at $10 a day makes Day 7 the first short day.
  await expect(page.locator('[data-lead]')).toContainText('Mon Dec 7')
  await expect(howLong(page)).toBeVisible()
  await expect(panel(page)).toHaveCount(0)
})

test('CB15 one Tab stop after arrows and a click, and no day is marked as the current date', async ({ page, a11y }) => {
  a11y.notApplicable('CB15 is a keyboard walk of the picture that CB1 checks')
  await loadExample(page, 'Dana')
  await expect(calendar(page).locator('[aria-current]')).toHaveCount(0)
  await day(page, 'Day 11, Fri Dec 11').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowUp')
  await expect(day(page, 'Day 5, Sat Dec 5')).toBeFocused()
  await day(page, 'Day 3, Thu Dec 3').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 3, Thu Dec 3' })).toBeVisible()
  await expect(calendar(page).locator('button[tabindex="0"]')).toHaveCount(1)
})

test('CB16 Dana on Dec 5: Money left holds money available, debits and money leftover as a description list', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await day(page, 'Day 5, Sat Dec 5').click()
  const open = panel(page)
  await expect(open.getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  const lines = open.locator('dl')
  await expect(lines).toHaveCount(1)
  await expect(lines.locator('dt')).toHaveText(['Money available', 'Debits', 'Money leftover'])
  await expect(lines.locator('dd')).toHaveText(['$123', `${MINUS}$70`, '$53'])
  // The itemized list keeps its own Debits heading and gloss.
  await expect(open.getByRole('heading', { name: 'Debits' })).toBeVisible()
  await expect(open.getByText('(Money leaving on this day)', { exact: true })).toBeVisible()
  await expect(open.getByText('Family contribution −$60 (cash)', { exact: true })).toBeVisible()
  await a11y.check('picture/filled')
})

test('CB17 switching days and back shows each day its own debit lines, with no console error', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB17 repeats the picture, which CB1 and CB16 check')
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await loadExample(page, 'Dana')
  const open = panel(page)
  const items = open.locator('ul').first().locator('li')
  await day(page, 'Day 5, Sat Dec 5').click()
  await expect(items).toHaveText([
    'Food −$6 (cash or card, not decided)Choose cash or card',
    'Bus −$4 (cash)',
    'Family contribution −$60 (cash)',
  ])
  await day(page, 'Day 11, Fri Dec 11').click()
  await expect(open.getByRole('heading', { name: 'Day 11, Fri Dec 11' })).toBeVisible()
  await expect(items).toHaveText(['Food −$6 (cash or card, not decided)Choose cash or card', 'Bus −$4 (cash)'])
  await day(page, 'Day 5, Sat Dec 5').click()
  await expect(open.getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await expect(items).toHaveCount(3)
  await expect(open.locator('dl dd')).toHaveText(['$123', `${MINUS}$70`, '$53'])
  expect(problems).toEqual([])
})

const ENDS = /plan ends|after the plan/i

test('CB18 plan chosen, money short on Day 17: 14 days drawn, the list holds 14, and How long it lasts still says Dec 17', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [FOOD6], '14 days')
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  await expect(calendar(page).getByRole('button').last()).toHaveAccessibleName(/^Day 14, Mon Dec 14/)
  await expect(page.getByRole('button', { name: /Dec 1[5-9]/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /first short day/ })).toHaveCount(0)
  await expect(page.getByText('First short day:')).toHaveCount(0)
  // The key has no line about pay, because no drawn day has expected pay.
  // No drawn day is short, has pay or lists a cost, so the key lists nothing and is not drawn.
  await expect(page.getByRole('list', { name: 'Key to the calendar' })).toHaveCount(0)
  const how = page.getByRole('region', { name: 'How long it lasts', exact: true })
  await expect(how).toContainText('Covers your listed costs for 16 days.')
  await expect(how).toContainText('(Money runs short Thu Dec 17)')
  // The day the calendar leaves out is told here, with its figure and its dagger.
  await expect(how).toContainText('First short day after the plan: Thu Dec 17, 2026')
  await expect(how).toContainText(`${MINUS}$2 short`)
  await expect(how).toContainText(CARD_LINE.slice(2))
  await page.getByRole('button', { name: 'Show as a list' }).click()
  const rows = list(page).locator('tbody tr')
  await expect(rows).toHaveCount(14)
  await expect(rows.last()).toContainText('Day 14, Mon Dec 14')
  await expect(list(page)).not.toContainText('Dec 17')
  await a11y.check('picture/partial')
})

test('CB19 plan chosen as 21 days: 21 days drawn and no more', async ({ page, a11y }) => {
  await typeUnknownCard(page, [FOOD6], '21 days')
  await expect(calendar(page).getByRole('button')).toHaveCount(21)
  // Dec 17 is Day 17 of this plan, so the first short day is inside it and is marked as ever.
  await expect(day(page, 'Day 17, Thu Dec 17')).toHaveAccessibleName(/first short day$/)
  await expect(page.getByRole('button', { name: /Dec 2[2-9]/ })).toHaveCount(0)
  await a11y.check('picture/partial')
})

test('CB20 not sure: Day 1 to the first short day, Dec 17, and nothing marks a plan end', async ({ page, a11y }) => {
  await typeUnknownCard(page, [FOOD6], UNSURE)
  const table = calendar(page)
  await expect(table.getByRole('button')).toHaveCount(17)
  // Every drawn day keeps its number past Day 14.
  for (const button of await table.getByRole('button').all()) await expect(button).toHaveAccessibleName(/^Day \d+, /)
  await expect(day(page, 'Day 17, Thu Dec 17')).toHaveAccessibleName(/first short day$/)
  await expect(page.getByRole('button', { name: ENDS })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')).toHaveText([
    'Short',
    'First short day',
  ])
  // The lead follows the 180-day count (Day 17, partial) with no Day 14 end balance or empty pockets section.
  const lead = page.locator('[data-lead]')
  await expect(lead).toContainText('First short day: Day 17, Thu Dec 17')
  await expect(lead).toContainText(`${MINUS}$2 short`)
  await expect(lead).toContainText(CARD_LINE.slice(2))
  await expect(page.getByText('Plan: from Day 1, Tue Dec 1 (no end date chosen).', { exact: true })).toBeVisible()
  await expect(page.getByText('Money left at the end of Day 14', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Cash and card', exact: true })).toHaveCount(0)
  await expect(panel(page)).toHaveCount(0)
  await day(page, 'Day 17, Thu Dec 17').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 17, Thu Dec 17' })).toBeVisible()
  await expect(panel(page)).not.toContainText(ENDS)
  await day(page, 'Day 14, Mon Dec 14').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 14, Mon Dec 14' })).toBeVisible()
  await expect(panel(page)).not.toContainText(ENDS)
  await page.getByRole('button', { name: 'Show as a list' }).click()
  const rows = list(page).locator('tbody tr')
  await expect(rows).toHaveCount(17)
  await expect(rows.last()).toContainText('Day 17, Thu Dec 17')
  await expect(rows.last()).toContainText(`${MINUS}$2 short`)
  await expect(list(page)).not.toContainText(ENDS)
  await a11y.check('picture/partial')
})

test('CB21 not sure with no short day in 180 days: the bar has six months, December shows, and opening each month draws all 180 days', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [{ label: 'Phone', amount: '20', day: DAY_1, permitted: 'Cash only' }], UNSURE)
  const table = calendar(page)
  await expect(table.getByRole('button')).toHaveCount(31)
  await expect(table.getByRole('button').first()).toHaveAccessibleName(/^Day 1, Tue Dec 1/)
  await expect(table.getByRole('button').last()).toHaveAccessibleName(/^Day 31, Thu Dec 31/)
  await expect(monthBar(page).getByRole('button')).toHaveText(BAR_MONTHS)
  await expect(page.locator('[data-month]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /first short day/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: ENDS })).toHaveCount(0)
  await expect(page.locator('[data-lead]')).toContainText('No short day shows yet. These figures leave something out.')
  await expect(page.getByText('Plan: from Day 1, Tue Dec 1 (no end date chosen).', { exact: true })).toBeVisible()
  await expect(page.getByText('Money left at the end of Day 14', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Cash and card', exact: true })).toHaveCount(0)
  await a11y.check('picture/partial')
  // Each later month, opened into its grid in turn, adds its own days: 31 + 31 + 28 + 31 + 30 + 29 is 180.
  let total = 31
  for (const [index, label] of LATER_BUTTONS.entries()) {
    await monthButton(page, label).click()
    await moreInfo(page, LATER_MONTHS[index] ?? '').click()
    const buttons = page.locator('[data-month-grid] button')
    total += await buttons.count()
  }
  expect(total).toBe(180)
  await expect(page.locator('[data-month-grid] button').last()).toHaveAccessibleName(/^Day 180, Sat May 29/)
  await a11y.check('picture/partial')
})

test('CB21b 180 days drawn: no sideways scroll at 320 wide in the calendar or the list, and the list holds 180 rows', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await typeUnknownCard(page, [{ label: 'Phone', amount: '20', day: DAY_1, permitted: 'Cash only' }], UNSURE)
  const sideways = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  // With the dagger in every figure the cells may not hold them at 320, and then the list stands in. Either way the list
  // holds all 180 days, and the calendar holds December under a bar with a button for each month.
  const asCalendar = calendar(page)
  await expect(asCalendar.or(list(page))).toBeVisible()
  expect(await sideways()).toBe(0)
  if (await asCalendar.isVisible()) {
    await expect(asCalendar.getByRole('button')).toHaveCount(31)
    await expect(monthBar(page).getByRole('button')).toHaveCount(6)
    expect(await sideways()).toBe(0)
    await page.getByRole('button', { name: 'Show as a list' }).click()
  }
  const rows = list(page).locator('tbody tr')
  await expect(rows).toHaveCount(180)
  await expect(rows.first()).toContainText('Day 1, Tue Dec 1')
  await expect(rows.last()).toContainText('Day 180, Sat May 29')
  expect(await sideways()).toBe(0)
  // The axe fixture runs this picture at 320, 1280 and 640 with 200 percent text, with a label from the closed list.
  await a11y.check('picture/partial')
})

test('CB21c 180 days drawn with no dagger: at 320 the calendar or the list holds all 180, and nothing scrolls sideways', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await typeNotSure(page, '180')
  const sideways = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const asCalendar = calendar(page)
  await expect(asCalendar.or(list(page))).toBeVisible()
  expect(await sideways()).toBe(0)
  if (await asCalendar.isVisible()) {
    await expect(asCalendar.getByRole('button')).toHaveCount(31)
    await expect(asCalendar.getByRole('button').last()).toHaveAccessibleName(/^Day 31, Thu Dec 31, money left \$149/)
    await monthButton(page, 'May 2027').click()
    await moreInfo(page, 'May 2027').click()
    expect(await sideways()).toBe(0)
    const every = page.locator('[data-month-grid] button')
    await expect(every).toHaveCount(29)
    await expect(every.last()).toHaveAccessibleName(/^Day 180, Sat May 29, money left \$0/)
    const crowded = await page.evaluate(
      () =>
        [...document.querySelectorAll('[data-cell-inner]')].filter(
          (element) => element.scrollWidth > element.clientWidth + 1,
        ).length,
    )
    expect(crowded).toBe(0)
    await page.getByRole('button', { name: 'Show as a list' }).click()
  }
  await expect(list(page).locator('tbody tr')).toHaveCount(180)
  expect(await sideways()).toBe(0)
  await a11y.check('picture/filled')
})

test('CB28 pay expected after the last drawn day: no pay cell, no extra row, the grid does not grow, the pay stays listed', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  // Dana's pay is expected on Tue Dec 15. Her plan ends on Mon Dec 14.
  const table = calendar(page)
  await expect(table.locator('tbody td')).toHaveCount(21)
  await expect(table.getByRole('button')).toHaveCount(14)
  await expect(table.getByText(/^Pay/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /pay expected/i })).toHaveCount(0)
  // Pay that falls on no drawn day has no line in the key either.
  await expect(page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')).toHaveText([
    'Short',
    'First short day',
    'One-off cost',
  ])
  await expect(page.getByText('Expected on: Tue Dec 15, 2026', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Show as a list' }).click()
  await expect(list(page).locator('tbody tr')).toHaveCount(14)
  await expect(list(page)).not.toContainText(/Dec 15|pay/i)
  await a11y.check('picture/filled')
})

test('CB29 pay expected on a drawn day is marked on that day only', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter, '2026-12-09')
  for (const spec of DANA_COSTS) await addCost(page, counter, spec)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  await expect(calendar(page).locator('[data-pay-chip]')).toHaveCount(1)
  await expect(day(page, 'Day 9, Wed Dec 9')).toHaveAccessibleName(/pay expected, not counted$/)
  await expect(page.getByRole('button', { name: /pay expected/i })).toHaveCount(1)
  await a11y.check('picture/filled')
})

/** The vertical order of a day cell: the date, each one-off label, the line, then the money figure. */
async function oneOffOrder(
  page: Page,
  dayName: string,
  label: string,
  figure: string,
): Promise<{ date: number; label: number; rule: number; figure: number; height: number; clipped: boolean }> {
  const button = day(page, dayName)
  const box = async (locator: ReturnType<typeof button.locator>) => {
    const found = await locator.boundingBox()
    if (found === null) throw new Error('a part of the cell is not on the page')
    return found
  }
  const inner = button.locator('[data-cell-inner]')
  const date = await box(inner.locator('[data-cell-date]'))
  // The label is its name and, beside it, its amount: the name may be cut short with an ellipsis, the amount stays.
  const text = await box(inner.getByText(label.replace(/ [−,].*$/, ''), { exact: true }))
  await expect(inner.getByText(label.replace(/^.* (?=−\$)/, ''), { exact: true })).toBeVisible()
  const rule = await box(inner.locator('[data-one-off-rule]'))
  const money = await box(inner.getByText(figure, { exact: true }))
  const cell = await box(button)
  const clipped = await inner.evaluate(
    (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
  )
  return { date: date.y, label: text.y, rule: rule.y, figure: money.y, height: cell.height, clipped }
}

for (const [width, height] of [
  [1280, 800],
  [390, 844],
  [360, 740],
] as const) {
  test(`CB30 Dana at ${width}: a one-off label sits under the date, then the line, then the figure, and cells keep their size`, async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width, height })
    await loadExample(page, 'Dana')
    await expect(calendar(page)).toBeVisible()
    for (const [dayName, label, figure] of [
      ['Day 1, Tue Dec 1', 'Prepaid phone −$15', '$153'],
      ['Day 5, Sat Dec 5', 'Family contribution −$60', '$53'],
    ] as const) {
      const at = await oneOffOrder(page, dayName, label, figure)
      expect(at.date).toBeLessThan(at.label)
      expect(at.label).toBeLessThan(at.rule)
      expect(at.rule).toBeLessThan(at.figure)
      expect(at.clipped).toBe(false)
      // The full text is in the button's name, so a label cut short with an ellipsis loses nothing.
      await expect(day(page, dayName)).toHaveAccessibleName(new RegExp(`one-off cost: ${label.replace('$', '\\$')}$`))
    }
    // Every day is a card of one height, whatever it holds: 98 pixels, or 56 pixels on a phone (the mockup's values).
    const sizes = await calendar(page)
      .locator('tbody td')
      .evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().height)))
    expect(sizes).toHaveLength(21)
    expect(new Set(sizes)).toEqual(new Set([width > 640 ? 98 : 56]))
    await expect(calendar(page).locator('[data-one-off-rule]')).toHaveCount(2)
    await a11y.check('picture/filled')
  })
}

for (const [width, height] of [
  [1280, 800],
  [390, 844],
  [360, 740],
] as const) {
  test(`CB31 Dana at ${width}: a plain day (no one-off, not short) centers its figure under the date row`, async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width, height })
    await loadExample(page, 'Dana')
    await expect(calendar(page)).toBeVisible()
    for (const [dayName, figure] of [
      ['Day 2, Wed Dec 2', '$143'],
      ['Day 3, Thu Dec 3', '$133'],
      ['Day 4, Fri Dec 4', '$123'],
      ['Day 7, Mon Dec 7', '$33'],
      ['Day 10, Thu Dec 10', '$3'],
    ] as const) {
      const button = day(page, dayName)
      const inner = button.locator('[data-cell-inner]')
      const date = await inner.locator('[data-cell-date]').boundingBox()
      const money = await inner.getByText(figure, { exact: true }).boundingBox()
      const body = await inner.boundingBox()
      if (date === null || money === null || body === null) throw new Error('a part of the cell is not on the page')
      // The space under the date row runs from the date's bottom edge to the cell's bottom edge.
      const bodyMiddle = (date.y + date.height + body.y + body.height) / 2
      expect(Math.abs(money.y + money.height / 2 - bodyMiddle)).toBeLessThanOrEqual(4)
      expect(Math.abs(money.x + money.width / 2 - (body.x + body.width / 2))).toBeLessThanOrEqual(3)
    }
    await a11y.check('picture/filled')
  })
}

test('CB32 Dana on open: no day is chosen, How long it lasts and the line to choose a day show, and the tray has no How long', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  // No day's panel, and no day's heading.
  await expect(panel(page)).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /^Day \d+, / })).toHaveCount(0)
  // The panel area has a heading and holds the answer, which is in one place only.
  const how = howLong(page)
  await expect(how).toHaveCount(1)
  await expect(how.getByRole('heading', { level: 2, name: HOW_LONG, exact: true })).toBeVisible()
  await expect(how.locator('p')).toHaveText(['Covers your listed costs for 10 days.', '(Money runs short Fri Dec 11)'])
  // The line that asks for a day is muted text, in the colour of Muted ink, and it is the only one on the screen.
  const ask = page.getByText(CHOOSE_A_DAY, { exact: true })
  await expect(ask).toHaveCount(1)
  await expect(ask).toBeVisible()
  await expect(ask).toHaveCSS('color', 'rgb(72, 81, 100)')
  const tray = page.getByRole('region', { name: 'Assets', exact: true })
  await expect(tray).toBeVisible()
  await expect(tray.getByText(HOW_LONG)).toHaveCount(0)
  await expect(tray.getByText('Covers your listed costs')).toHaveCount(0)
  await expect(tray.getByText('Total costs (', { exact: false })).toBeVisible()
  // One Tab stop sits on the first short day, which is a place to start and not a chosen day.
  await expect(calendar(page).locator('button[tabindex="0"]')).toHaveCount(1)
  await expect(day(page, 'Day 11, Fri Dec 11')).toHaveAttribute('tabindex', '0')
  await a11y.check('picture/fictional')
})

test('CB33 choosing a day shows its panel, and Back to how long it lasts returns with focus on the heading', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await day(page, 'Day 5, Sat Dec 5').click()
  const open = panel(page)
  await expect(open.getByRole('heading', { level: 2, name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await expect(open.locator('dl dd')).toHaveText(['$123', `${MINUS}$70`, '$53'])
  // The way back is the first thing in the panel, and the answer and the line to choose a day are gone.
  await expect(open.getByRole('button').first()).toHaveText(BACK)
  await expect(howLong(page)).toHaveCount(0)
  await expect(page.getByText(CHOOSE_A_DAY, { exact: true })).toHaveCount(0)
  // Choosing the same day again changes nothing.
  const before = await open.innerText()
  await day(page, 'Day 5, Sat Dec 5').click()
  expect(await open.innerText()).toBe(before)
  await a11y.check('picture/filled')
  // Enter and Space choose a day from the keyboard.
  await day(page, 'Day 7, Mon Dec 7').focus()
  await page.keyboard.press('Enter')
  await expect(open.getByRole('heading', { name: 'Day 7, Mon Dec 7' })).toBeVisible()
  await day(page, 'Day 8, Tue Dec 8').focus()
  await page.keyboard.press('Space')
  await expect(open.getByRole('heading', { name: 'Day 8, Tue Dec 8' })).toBeVisible()
  // The way back clears the choice and the area shows the answer. At 360 the answer is a screen below the grid, so focus goes
  // to the day that was chosen, and the heading of the answer is where it goes from 64em (review of 2026-12-08, F-02).
  await open.getByRole('button', { name: BACK, exact: true }).click()
  await expect(panel(page)).toHaveCount(0)
  await expect(howLong(page).getByRole('heading', { name: HOW_LONG, exact: true })).toBeVisible()
  await expect(day(page, 'Day 8, Tue Dec 8')).toBeFocused()
  await expect(page.getByText(CHOOSE_A_DAY, { exact: true })).toBeVisible()
  // The same day can be chosen again after the way back.
  await day(page, 'Day 5, Sat Dec 5').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
})

test('CB34 Choose cash or card from Dec 5 and Back to my money picture restores Dec 5, and a changed plan opens on How long it lasts', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB34 walks screens that CB1, CB32 and CB33 check')
  await loadExample(page, 'Dana')
  await day(page, 'Day 5, Sat Dec 5').click()
  await panel(page)
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  await expect(page.getByText('Editing Food.')).toBeVisible()
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(panel(page).getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await expect(howLong(page)).toHaveCount(0)
  // The way back from that day shows the answer again.
  await panel(page).getByRole('button', { name: BACK, exact: true }).click()
  await expect(howLong(page)).toBeVisible()
  // A day held for one trip does not outlive it: a visit to Enter and back opens on the answer.
  await day(page, 'Day 5, Sat Dec 5').click()
  await panel(page)
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  await press(page, 'Back to my money picture')
  await expect(panel(page).getByRole('heading', { name: 'Day 5, Sat Dec 5' })).toBeVisible()
  await press(page, 'Change my money and costs')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(howLong(page)).toBeVisible()
  await expect(panel(page)).toHaveCount(0)
})

test('CB22 not sure stays through a second Review, and a Review with 14 days ends it', async ({ page, a11y }) => {
  a11y.notApplicable('CB22 walks screens that CB18 to CB21 check')
  await typeUnknownCard(page, [FOOD6], UNSURE)
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(unsureTick(page)).toBeChecked()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await press(page, 'Change my money and costs')
  await chooseLength(page, '14 days')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
})

test('CB23 the week sheet draws the plan days only, even when the picture ran on after "not sure"', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [FOOD6], UNSURE)
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await press(page, 'My week sheet')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const table = page.getByRole('table', { name: new RegExp(`^${CAPTION}`) })
  await expect(table).toBeVisible()
  // The sheet knows no flag. Its calendar holds Day 1 to Day 14, so the $16 of Dec 14 is its last figure and Dec 17 is blank.
  await expect(table.locator('td', { hasText: 'Actual:' })).toHaveCount(14)
  await expect(table.locator('td', { hasText: `${MINUS}$2 short` })).toHaveCount(0)
  await expect(table).not.toContainText(ENDS)
  await a11y.check('week-sheet/partial')
})

test('CB24 not sure survives printing the week sheet: back on the picture the calendar still runs to Dec 17', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB24 walks screens that CB20 and CB23 check')
  await typeUnknownCard(page, [FOOD6], UNSURE)
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await press(page, 'My week sheet')
  await press(page, 'Print this sheet')
  expect(await page.evaluate(() => Reflect.get(window, 'printCalls'))).toBe(1)
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await expect(day(page, 'Day 17, Thu Dec 17')).toHaveAccessibleName(/first short day$/)
  await expect(page.getByRole('button', { name: ENDS })).toHaveCount(0)
})

test('CB22b not sure does not follow an example load: Renee loaded over a "not sure" Dana is a chosen plan', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB22b walks screens that CB1 and CB20 check')
  await loadExample(page, 'Dana')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await unsureTick(page).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // Dana is short on Dec 11. Under "not sure" the calendar runs through seven days after her pay expected Dec 15 (ticket 53).
  await expect(calendar(page).getByRole('button')).toHaveCount(22)
  await press(page, 'Back to start')
  await press(page, 'Try a fictional example')
  await press(page, "Load Renee's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // Renee is short on Dec 12. A chosen plan of 14 days draws all 14.
  await expect(calendar(page).getByRole('button')).toHaveCount(14)
  await press(page, 'Change my money and costs')
  await expect(endField(page)).toHaveValue('2026-12-14')
  await expect(unsureTick(page)).not.toBeChecked()
})

test('CB25 not sure survives print, then an edit, then Review: the calendar still runs to the first short day', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB25 walks screens that CB20 and CB24 check')
  await typeUnknownCard(page, [FOOD6], UNSURE)
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await press(page, 'My week sheet')
  await press(page, 'Print this sheet')
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  // The print fixed the plan dates, so Enter shows no plan choice. The session keeps "not sure" all the same.
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
  await amountIn(page, 'Cash').fill('90')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // $90 less $6 a day is short on Day 16.
  await expect(calendar(page).getByRole('button')).toHaveCount(16)
  await expect(day(page, 'Day 16, Wed Dec 16')).toHaveAccessibleName(/first short day$/)
})

test('CB26 not sure survives saving a record: back on the picture the calendar still runs to Dec 17', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB26 walks screens that CB20 and the record suite check')
  await typeUnknownCard(page, [FOOD6], UNSURE)
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await press(page, 'Record what happened')
  await expect(heading(page, 'Record what happened')).toBeFocused()
  await saveRecord(page, HELP_RECORD, 1)
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(calendar(page).getByRole('button')).toHaveCount(17)
  await expect(day(page, 'Day 17, Thu Dec 17')).toHaveAccessibleName(/first short day$/)
})

test('CB27 not sure survives saving a card bill request: back on the picture the calendar still runs to Dec 16', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB27 walks screens that CB20 and the card bill suite check')
  const card: CostSpec = {
    label: 'Credit card minimum',
    amount: '10',
    day: DAY_1,
    permitted: 'Cash only',
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
  }
  await typeUnknownCard(page, [FOOD6, card], UNSURE)
  // $100 less $10 and $6 a day is $0 on Day 15 and short on Day 16.
  await expect(calendar(page).getByRole('button')).toHaveCount(16)
  await press(page, 'Back to start')
  await openCardBill(page)
  await saveBillForm(page)
  await press(page, 'Keep my answers')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(calendar(page).getByRole('button')).toHaveCount(16)
  await expect(day(page, 'Day 16, Wed Dec 16')).toHaveAccessibleName(/first short day$/)
})

/** The figures a summary month shows, as typed: Money available, Debits, Money leftover. */
const figuresOf = async (page: Page, key: string): Promise<string[]> =>
  (await monthBlock(page, key).locator('dd').allInnerTexts()).map((text) => text.trim())

test('CB35 not sure, no short day: the bar picks the month, each later month shows its three lines, and More info opens one', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '180')
  // December is chosen, and it is the grid as it was.
  await expect(monthButton(page, 'Dec 2026')).toHaveAttribute('aria-pressed', 'true')
  await expect(calendar(page).getByRole('button')).toHaveCount(31)
  const keys = ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05']
  const expected = [
    ['$149', `${MINUS}$31`, '$118'],
    ['$118', `${MINUS}$28`, '$90'],
    ['$90', `${MINUS}$31`, '$59'],
    ['$59', `${MINUS}$30`, '$29'],
    ['$29', `${MINUS}$29`, '$0'],
  ]
  for (const [index, key] of keys.entries()) {
    await monthButton(page, LATER_BUTTONS[index] ?? '').click()
    await expect(page.locator('[data-month]')).toHaveCount(1)
    const block = monthBlock(page, key)
    await expect(block.locator('h3')).toHaveText(LATER_MONTHS[index] ?? '')
    await expect(block.locator('dt')).toHaveText(['Money available', 'Debits', 'Money leftover'])
    const figures = await figuresOf(page, key)
    expect(figures, key).toEqual(expected[index])
    // Available minus debits is leftover.
    const [available, debits, leftover] = figures.map(dollars)
    expect((available ?? 0) + (debits ?? 0), key).toBe(leftover)
    await expect(block.getByRole('button')).toHaveCount(1)
    await expect(block.getByRole('button')).toHaveText(/^More info/)
    await expect(block.getByRole('button')).toHaveAttribute('aria-expanded', 'false')
  }
  await a11y.check('picture/filled')

  // More info opens January in place, in the grid's own format, and the button now says Less info.
  await monthButton(page, 'Jan 2027').click()
  await expect(monthButton(page, 'Jan 2027')).toHaveAttribute('aria-pressed', 'true')
  await expect(monthButton(page, 'May 2027')).toHaveAttribute('aria-pressed', 'false')
  // Pressed with the keyboard, as Safari does not focus a button on a click. Focus stays on the button.
  await moreInfo(page, 'January 2027').focus()
  await page.keyboard.press('Enter')
  await expect(lessInfo(page, 'January 2027')).toBeFocused()
  await expect(lessInfo(page, 'January 2027')).toHaveText(/^Less info/)
  await expect(lessInfo(page, 'January 2027')).toHaveAttribute('aria-expanded', 'true')
  await expect(moreInfo(page, 'January 2027')).toHaveCount(0)
  const january = monthGrid(page, 'January 2027')
  await expect(january.getByRole('button')).toHaveCount(31)
  await expect(january.getByRole('button').first()).toHaveAccessibleName(/^Day 32, Fri Jan 1, money left \$148/)
  await expect(january.getByRole('button').last()).toHaveAccessibleName(/^Day 62, Sun Jan 31, money left \$118/)
  await expect(monthBlock(page, '2027-01').locator('dl')).toHaveCount(0)
  // A day in the opened month opens its panel, and one Tab stop sits in the grid.
  await day(page, 'Day 40, Sat Jan 9').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 40, Sat Jan 9' })).toBeVisible()
  await expect(panel(page).locator('dl dd')).toHaveText(['$141', `${MINUS}$1`, '$140'])
  await expect(january.locator('button[tabindex="0"]')).toHaveCount(1)
  await expect(january.locator('button[tabindex="0"]')).toHaveAccessibleName(/^Day 40, Sat Jan 9/)
  await a11y.check('picture/filled')

  // Less info closes it again. The chosen day was in that month, so the choice is cleared: the panel area is back on How
  // long it lasts, and focus is on the button that was pressed.
  await lessInfo(page, 'January 2027').focus()
  await page.keyboard.press('Enter')
  await expect(moreInfo(page, 'January 2027')).toBeFocused()
  await expect(monthGrid(page, 'January 2027')).toHaveCount(0)
  await expect(monthBlock(page, '2027-01').locator('dd')).toHaveCount(3)
  await expect(moreInfo(page, 'January 2027')).toHaveAttribute('aria-expanded', 'false')
  await expect(panel(page)).toHaveCount(0)
  await expect(howLong(page)).toBeVisible()
})

test('CB36 not sure, short in March: December shows first, January and February are summaries, and March is a grid with no button', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '100')
  await expect(monthBar(page).getByRole('button')).toHaveText(['Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027'])
  await expect(calendar(page).getByRole('button')).toHaveCount(31)
  await expect(page.locator('[data-month]')).toHaveCount(1)
  // The months between are summaries, with figures that carry on from one to the next.
  for (const [label, key, figures] of [
    ['Jan 2027', '2027-01', ['$69', `${MINUS}$31`, '$38']],
    ['Feb 2027', '2027-02', ['$38', `${MINUS}$28`, '$10']],
  ] as const) {
    await monthButton(page, label).click()
    expect(await figuresOf(page, key)).toEqual(figures)
    await expect(monthBlock(page, key).getByRole('button')).toHaveText(/^More info/)
  }
  // The month that holds the first short day is the grid, with no More info and no Less info.
  await monthButton(page, 'Mar 2027').click()
  const march = monthBlock(page, '2027-03')
  await expect(march.locator('h3')).toHaveText('March 2027')
  await expect(march.locator('dl')).toHaveCount(0)
  await expect(march.getByRole('button', { name: /More info|Less info/ })).toHaveCount(0)
  const grid = monthGrid(page, 'March 2027')
  await expect(grid.getByRole('button')).toHaveCount(11)
  await expect(grid.getByRole('button').last()).toHaveAccessibleName(
    new RegExp(`^Day 101, Thu Mar 11, money left ${MINUS}\\$1 short, first short day$`),
  )
  await expect(grid.locator('button[tabindex="0"]')).toHaveAccessibleName(/^Day 101, Thu Mar 11/)
  await day(page, 'Day 101, Thu Mar 11').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 101, Thu Mar 11' })).toBeVisible()
  await expect(panel(page).locator('dl dd')).toHaveText(['$0', `${MINUS}$1`, `${MINUS}$1 short`])
  // The keys move inside the grid they are in.
  await day(page, 'Day 101, Thu Mar 11').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(day(page, 'Day 100, Wed Mar 10')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(day(page, 'Day 93, Wed Mar 3')).toBeFocused()
  await page.keyboard.press('Home')
  await expect(day(page, 'Day 91, Mon Mar 1')).toBeFocused()
  await a11y.check('picture/filled')
})

test('CB37 the range line says Assets can cover and the months, centred, with an arrow that is drawn and a to that is read', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '180')
  const line = rangeLine(page)
  await expect(line).toBeVisible()
  // The arrow is drawn and hidden from assistive technology. The word to is read and not drawn.
  await expect(line.locator('[aria-hidden="true"]')).toHaveText('→')
  const words = await line.evaluate((element) => {
    const drawn: string[] = []
    const read: string[] = []
    const walk = (node: Node, hidden: boolean, clipped: boolean): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent ?? ''
        if (!clipped) drawn.push(text)
        if (!hidden) read.push(text)
        return
      }
      if (!(node instanceof HTMLElement)) return
      const off = getComputedStyle(node).position === 'absolute' && node.getBoundingClientRect().width <= 1
      for (const child of node.childNodes)
        walk(child, hidden || node.getAttribute('aria-hidden') === 'true', clipped || off)
    }
    walk(element, false, false)
    return {
      drawn: drawn.join('').replaceAll(/\s+/g, ' ').trim(),
      read: read.join('').replaceAll(/\s+/g, ' ').trim(),
    }
  })
  expect(words.drawn).toBe('Assets can cover December 2026 → May 2027')
  expect(words.read).toBe('Assets can cover December 2026 to May 2027')
  // Centred, with a rule under it, above the bar, the month's heading and its grid.
  const look = await line.evaluate((element) => {
    const style = getComputedStyle(element)
    return { align: style.textAlign, rule: style.borderBottomWidth, style: style.borderBottomStyle }
  })
  // The rule is the redesign mockup's 2 pixels (ticket 55).
  expect(look).toEqual({ align: 'center', rule: '2px', style: 'solid' })
  await expect(page.locator('[data-month] h3')).toHaveText('December 2026')
  await expect(calendar(page)).toBeVisible()
  await expect(page.getByRole('table', { name: /→| to |Assets/ })).toHaveCount(0)
  const order = await page.evaluate(() => {
    const [range, bar, title, table] = ['[data-range]', '[data-month-bar]', '[data-month] h3', '[data-month-grid]'].map(
      (selector) => document.querySelector(selector)?.getBoundingClientRect(),
    )
    if (range === undefined || bar === undefined || title === undefined || table === undefined) return false
    return range.bottom <= bar.top && bar.bottom <= title.top && title.top <= table.top
  })
  expect(order).toBe(true)
  // The list view keeps its caption as it was.
  await page.getByRole('button', { name: 'Show as a list' }).click()
  await expect(list(page)).toBeVisible()
  await page.getByRole('button', { name: 'Show as a calendar' }).click()
  await a11y.check('picture/filled')
})

test('CB37b one month: the caption is as it was, with no range line, no bar and no month heading', async ({
  page,
  a11y,
}) => {
  await loadExample(page, 'Dana')
  await expect(calendar(page)).toBeVisible()
  await expect(calendar(page).locator('caption [aria-hidden="true"]')).toHaveCount(0)
  await expect(rangeLine(page)).toHaveCount(0)
  await expect(monthBar(page)).toHaveCount(0)
  await expect(page.locator('[data-month]')).toHaveCount(0)
  // A month heading ends in its year. The food help section's own level 3 headings do not.
  await expect(page.getByRole('heading', { level: 3, name: /\d{4}$/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /More info|Less info/ })).toHaveCount(0)
  await a11y.check('picture/fictional')
})

test('CB38 a day held for one trip in a month that is a summary brings that month back, opened', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CB38 walks screens that CB35 and CB36 check')
  // Food can be paid by cash or card with no card, so every day has a Choose cash or card line.
  await typeNotSure(page, '180', 'Cash or card')
  await monthButton(page, 'Jan 2027').click()
  await moreInfo(page, 'January 2027').click()
  await day(page, 'Day 40, Sat Jan 9').click()
  await panel(page)
    .getByRole('button', { name: /Choose cash or card/ })
    .click()
  await expect(page.getByText('Editing Food.')).toBeVisible()
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  // The bar is on January, opened, with the day chosen.
  await expect(panel(page).getByRole('heading', { name: 'Day 40, Sat Jan 9' })).toBeVisible()
  await expect(monthButton(page, 'Jan 2027')).toHaveAttribute('aria-pressed', 'true')
  await expect(monthButton(page, 'Dec 2026')).toHaveAttribute('aria-pressed', 'false')
  await expect(monthGrid(page, 'January 2027')).toBeVisible()
  await expect(lessInfo(page, 'January 2027')).toBeVisible()
  await expect(page.locator('[data-month]')).toHaveCount(1)
})

test('CB39 at 320 wide the bar wraps, every month shows without sideways scroll, and every button is 44 by 44', async ({
  page,
  a11y,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await typeNotSure(page, '180')
  const sideways = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  // $149 and its neighbours fit seven cells at 320, so the calendar shows and not the list.
  await expect(calendar(page)).toBeVisible()
  await expect(monthBar(page).getByRole('button')).toHaveCount(6)
  expect(await sideways()).toBe(0)
  const tooSmall = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll('[data-month-bar] button, [data-month] button, [data-month-grid] button')]
          .map((element) => element.getBoundingClientRect())
          .filter((box) => box.width < 44 || box.height < 44).length,
    )
  expect(await tooSmall()).toBe(0)
  // The bar wraps to more than one row at 320 and stays inside the screen.
  const rows = await page.evaluate(
    () =>
      new Set([...document.querySelectorAll('[data-month-bar] button')].map((b) => b.getBoundingClientRect().top)).size,
  )
  expect(rows).toBeGreaterThan(1)
  await a11y.check('picture/filled')
  for (const [index, label] of LATER_BUTTONS.entries()) {
    await monthButton(page, label).click()
    await expect(page.locator('[data-month] dl')).toHaveCount(1)
    expect(await sideways(), label).toBe(0)
    expect(await tooSmall(), label).toBe(0)
    await moreInfo(page, LATER_MONTHS[index] ?? '').click()
    await expect(page.locator('[data-month] dl')).toHaveCount(0)
    expect(await sideways(), label).toBe(0)
    expect(await tooSmall(), label).toBe(0)
  }
  await a11y.check('picture/filled')
})

test('CB40 a later month that begins already short is a grid with no summary and no button', async ({ page, a11y }) => {
  // Today is Sun Dec 20, so a 21-day plan runs to Sat Jan 9. $100 and Food at $10 a day is short on Day 11, Dec 30, and
  // short on every day of January.
  await page.clock.setFixedTime(new Date('2026-12-20T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(monthBar(page).getByRole('button')).toHaveText(['Dec 2026', 'Jan 2027'])
  await expect(calendar(page).getByRole('button')).toHaveCount(12)
  await expect(day(page, 'Day 11, Wed Dec 30')).toHaveAccessibleName(/first short day$/)
  // January begins short, so it is the grid, with no three lines and no More info.
  await monthButton(page, 'Jan 2027').click()
  const january = monthBlock(page, '2027-01')
  await expect(january.locator('h3')).toHaveText('January 2027')
  await expect(january.locator('dl')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /More info|Less info/ })).toHaveCount(0)
  await expect(monthGrid(page, 'January 2027').getByRole('button')).toHaveCount(9)
  await expect(day(page, 'Day 13, Fri Jan 1')).toHaveAccessibleName(
    new RegExp(`^Day 13, Fri Jan 1, money left ${MINUS}\\$30 short$`),
  )
  await a11y.check('picture/partial')
})

test('CB41 choosing the last day of a month marks one cell, and choosing another month clears the day', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '180')
  await day(page, 'Day 31, Thu Dec 31').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 31, Thu Dec 31' })).toBeVisible()
  // The week of Dec 27 holds blank cells for Jan 1 and 2 under the grid. Only the chosen day is marked.
  await expect(page.locator('td[class*="selected"]')).toHaveCount(1)
  // January shows its own grid, with a blank Dec 31 in its first week: the day chosen is in December, so it is cleared.
  await monthButton(page, 'Jan 2027').click()
  await expect(panel(page)).toHaveCount(0)
  await expect(howLong(page)).toBeVisible()
  await moreInfo(page, 'January 2027').click()
  await expect(page.locator('td[class*="selected"]')).toHaveCount(0)
  await day(page, 'Day 32, Fri Jan 1').click()
  await expect(page.locator('td[class*="selected"]')).toHaveCount(1)
  a11y.notApplicable('CB41 walks the picture that CB35 checks')
})

test('CB43 opening or choosing a month whose figures carry a dagger does not change whether the calendar fits, and a change of fit moves focus to the line', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await unsureTick(page).check()
  await typeBalances(page, counter, '300', null)
  // Rent has no amount and falls on Jan 10: from that day, every figure carries the dagger.
  await addCost(page, counter, { label: 'Rent', amount: 'unknown', after: '2027-01-10', permitted: 'Cash only' })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const doesNotFit = page.getByText('Showing as a list because the calendar does not fit at this text size.')
  await expect(calendar(page)).toBeVisible()
  // The months that do not show are laid out off screen too, so the fit is decided for every month at once.
  await expect(page.locator('[data-measure-grid]')).toHaveCount(5)
  await expect(page.locator('[data-measure-grid] [data-cell-inner]').first()).toBeAttached()
  await monthButton(page, 'Jan 2027').click()
  await expect(page.locator('[data-month] dl')).toHaveCount(1)
  await expect(page.locator('[data-measure-grid]')).toHaveCount(6)
  await moreInfo(page, 'January 2027').focus()
  await page.keyboard.press('Enter')
  await expect(monthGrid(page, 'January 2027')).toBeVisible()
  await expect(page.locator('[data-measure-grid]')).toHaveCount(5)
  await expect(monthBar(page)).toBeVisible()
  await expect(doesNotFit).toHaveCount(0)
  // A change of fit with focus in the calendar moves focus to the line that says why the list stands in.
  await monthButton(page, 'Dec 2026').click()
  await day(page, 'Day 5, Sat Dec 5').click()
  // Under 64em, choosing a day brings its panel up and puts focus on the panel's heading (ticket 12, fixes-A, row RA2). The test is
  // about focus in the calendar, so focus goes back to the day.
  await day(page, 'Day 5, Sat Dec 5').focus()
  await page.setViewportSize({ width: 640, height: 800 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await expect(doesNotFit).toBeVisible()
  await expect(doesNotFit).toBeFocused()
  await page.evaluate(() => (document.documentElement.style.fontSize = ''))
  await a11y.check('picture/partial')
})

test('CB44 the bar has one button for each month with December chosen, and a click on February shows February alone', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '180')
  await expect(monthBar(page).getByRole('button')).toHaveText(BAR_MONTHS)
  await expect(monthBar(page).getByRole('group')).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Months the calendar covers' })).toBeVisible()
  await expect(monthButton(page, 'Dec 2026')).toHaveAttribute('aria-pressed', 'true')
  for (const label of LATER_BUTTONS) await expect(monthButton(page, label)).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-month] h3')).toHaveText('December 2026')
  await expect(calendar(page)).toBeVisible()
  await monthButton(page, 'Feb 2027').click()
  await expect(monthButton(page, 'Feb 2027')).toHaveAttribute('aria-pressed', 'true')
  await expect(monthButton(page, 'Dec 2026')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-month]')).toHaveCount(1)
  await expect(page.locator('[data-month] h3')).toHaveText('February 2027')
  await expect(calendar(page)).toHaveCount(0)
  expect(await figuresOf(page, '2027-02')).toEqual(['$118', `${MINUS}$28`, '$90'])
  await expect(page.locator('[data-month-grid]')).toHaveCount(0)
  // The chosen month is marked by more than colour: a thick border and an underline.
  const marks = await monthButton(page, 'Feb 2027').evaluate((element) => {
    const style = getComputedStyle(element)
    return { width: style.borderTopWidth, line: style.textDecorationLine }
  })
  expect(marks).toEqual({ width: '3px', line: 'underline' })
  await a11y.check('picture/filled')
})

test('CB45 a month with a short day shows as a grid when chosen, and a month without one shows its summary', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '100')
  await monthButton(page, 'Mar 2027').click()
  await expect(monthGrid(page, 'March 2027')).toBeVisible()
  await expect(page.locator('[data-month] dl')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /More info|Less info/ })).toHaveCount(0)
  await monthButton(page, 'Jan 2027').click()
  await expect(monthGrid(page, 'January 2027')).toHaveCount(0)
  await expect(page.locator('[data-month] dl')).toHaveCount(1)
  await expect(moreInfo(page, 'January 2027')).toBeVisible()
  await monthButton(page, 'Dec 2026').click()
  await expect(calendar(page)).toBeVisible()
  await a11y.check('picture/filled')
})

test('CB46 choosing a day opens its month, and choosing another month clears the day and returns to How long it lasts', async ({
  page,
  a11y,
}) => {
  await typeNotSure(page, '180')
  await monthButton(page, 'Feb 2027').click()
  await moreInfo(page, 'February 2027').click()
  await day(page, 'Day 71, Tue Feb 9').click()
  await expect(panel(page).getByRole('heading', { name: 'Day 71, Tue Feb 9' })).toBeVisible()
  await expect(monthButton(page, 'Feb 2027')).toHaveAttribute('aria-pressed', 'true')
  // A click on the bar is a click on a button: focus stays on it, and the day in February is no longer in view.
  await monthButton(page, 'Mar 2027').focus()
  await page.keyboard.press('Enter')
  await expect(monthButton(page, 'Mar 2027')).toBeFocused()
  await expect(panel(page)).toHaveCount(0)
  await expect(howLong(page)).toBeVisible()
  // Back in February the grid is still open, and no day is chosen.
  await monthButton(page, 'Feb 2027').click()
  await expect(monthGrid(page, 'February 2027')).toBeVisible()
  await expect(page.locator('td[class*="selected"]')).toHaveCount(0)
  a11y.notApplicable('CB46 walks the picture that CB35 checks')
})

const PAY_DAY_PLAN = 'Day 9, Wed Dec 9'

test('CB47 no expected pay: no pay text in a day, no pay line in the key and no dashed day', async ({ page, a11y }) => {
  await loadExample(page, 'Dana')
  await expect(calendar(page).getByText(/^Pay/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /pay expected/i })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')).toHaveText([
    'Short',
    'First short day',
    'One-off cost',
  ])
  const dashed = await page.evaluate(
    () =>
      [...document.querySelectorAll('table td')].filter((td) => getComputedStyle(td).borderTopStyle === 'dashed')
        .length,
  )
  expect(dashed).toBe(0)
  await a11y.check('picture/fictional')
})

test('CB48 expected pay on a drawn day: a dashed border, the Pay tag, the name suffix and a key line with a dashed swatch', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter, '2026-12-09')
  for (const spec of DANA_COSTS) await addCost(page, counter, spec)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const payDay = day(page, PAY_DAY_PLAN)
  await expect(payDay).toHaveAccessibleName(/pay expected, not counted$/)
  // The chip reads "Pay expected, not counted", and on a phone (640 pixels or less) "Pay, not counted".
  const chip = (page.viewportSize()?.width ?? 0) > 640 ? 'Pay expected, not counted' : 'Pay, not counted'
  await expect(payDay.locator('[data-pay-chip]').getByText(chip, { exact: true })).toBeVisible()
  // The border of the cell is dashed, 2 pixels, and the other days' borders are not.
  const borders = await page.evaluate(() =>
    [...document.querySelectorAll('[data-month-grid] td, table td')]
      .filter((td) => getComputedStyle(td).borderTopStyle === 'dashed')
      .map((td) => ({ width: getComputedStyle(td).borderTopWidth, text: (td.textContent ?? '').includes('Pay') })),
  )
  expect(borders).toEqual([{ width: '2px', text: true }])
  // The key has the line, with a swatch that shows the same dashed border.
  const key = page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')
  await expect(key).toHaveText(['Short', 'First short day', 'Pay expected, not counted', 'One-off cost'])
  const swatch = await key
    .filter({ hasText: 'Pay expected, not counted' })
    .locator('span')
    .evaluate((element) => ({
      style: getComputedStyle(element).borderTopStyle,
      width: getComputedStyle(element).borderTopWidth,
    }))
  expect(swatch.style).toBe('dashed')
  // 1.5 pixels, which the browser draws as 1 pixel on a screen of one dot to the pixel.
  expect(Number.parseFloat(swatch.width)).toBeGreaterThanOrEqual(1)
  expect(Number.parseFloat(swatch.width)).toBeLessThanOrEqual(1.5)
  await a11y.check('picture/filled')
})
