// e2e/money-calendar.spec.ts
// Browser suite money-calendar: rows CB1 to CB13 of ticket 42, the calendar of the money picture. Every row runs at
// 360 by 740 unless it says otherwise, with the clock fixed at 2026-12-01 noon and window.print stubbed.
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { DAY_1, addCost, amountIn, press, typeBalances } from './support/typed-dana.ts'
import type { CostSpec } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const CAPTION = 'Money left at the end of each day'
const CARD_LINE = '† does not include: card money, access not confirmed'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const calendar = (page: Page) => page.getByRole('table', { name: `${CAPTION}, December 2026`, exact: true })
const list = (page: Page) => page.getByRole('table', { name: CAPTION, exact: true })
const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const panel = (page: Page) => page.locator('[data-day-panel]')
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
  await press(page, `Load ${who}'s example`)
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** $100 cash and $200 on a card whose access is "I don't know", then the costs, then the money picture. */
async function typeUnknownCard(page: Page, costs: CostSpec[]): Promise<void> {
  await openStart(page)
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const counter = entryCounter()
  await counter.fill(amountIn(page, 'Cash'), '100')
  await counter.fill(amountIn(page, 'Money on my release card'), '200')
  await counter.check(
    page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
  )
  for (const cost of costs) await addCost(page, counter, cost)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const FOOD6: CostSpec = {
  label: 'Food',
  amount: '6',
  when: 'Every day',
  first: DAY_1,
  permitted: 'Cash only',
}

test('CB1 Dana: one table of 21 cells, the lead, and the panel open on the first short day', async ({ page, a11y }) => {
  await loadExample(page, 'Dana')
  const table = calendar(page)
  await expect(table).toBeVisible()
  await expect(table.locator('tbody td')).toHaveCount(21)
  await expect(table.getByRole('button')).toHaveCount(14)
  await expect(rowOf(page, 'Money left at the end of Day 14, Mon Dec 14')).toContainText(`${MINUS}$37 short`)
  await expect(rowOf(page, 'First short day: Day 11, Fri Dec 11')).toContainText(`${MINUS}$7 short`)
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
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.activeElement?.closest('table') ?? null)).toBeNull()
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
  await expect(rowOf(page, 'First short day: Day 11, Fri Dec 11')).toContainText(`${MINUS}$7 short`)
  const pocket = rowOf(page, 'Cash runs short first: Day 9, Wed Dec 9')
  await expect(pocket).toContainText(`${MINUS}$10 short`)
  await expect(pocket).toContainText('does not include: Contact, not assigned to cash or card')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved).not.toContainText('Food')
  await expect(unresolved).toContainText('Contact')
  // The other way to the picture gives the same figures.
  const lead = await page.locator('main').innerText()
  await press(page, 'Change my money and costs')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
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
  await expect(day(page, 'Thu Dec 17, 2026')).toHaveAccessibleName(/first short day, after the plan ends$/)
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
  await expect(page.getByText('The days fill in once a cost is listed.', { exact: true })).toBeVisible()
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
  await press(page, 'Work on my money')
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
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const table = page.getByRole('table', { name: CAPTION, exact: true })
  await expect(table).toBeVisible()
  const cell = table.locator('td', { hasText: `${MINUS}$7 short` })
  await expect(cell).toHaveCount(1)
  await expect(cell).toContainText('11')
  await expect(cell).toContainText('Actual:')
  await expect(page.getByRole('heading', { name: 'Costs and calendar' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Assets', exact: true })).toBeVisible()
  await a11y.check('sheet/fictional')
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
})

test('CB11 a long figure never overflows a cell: the figures fit or the list shows', async ({ page, a11y }) => {
  a11y.notApplicable('CB11 measures overflow itself at 320 wide')
  await openStart(page)
  await press(page, 'Work on my money')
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
  await expect(main.getByText("What you have now and what you must pay. Not sure? Choose I don't know.")).toBeVisible()
  await expect(main.getByText('Which days the calendar covers.', { exact: true })).toBeVisible()
  await expect(main.getByText('Cash and card are kept apart.', { exact: true })).toBeVisible()
  await expect(main.getByText('What must be paid in the plan.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'About and limits' }).click()
  await expect(heading(page, 'About and limits')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'How days are counted' })).toBeVisible()
  await expect(page.getByText('A daily cost I entered through the plan end keeps going')).toBeVisible()
})

test('CB13 the states: unresolved, filled, partial, empty and short after the plan', async ({ page, a11y }) => {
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
  await expect(day(page, 'Thu Dec 17, 2026')).toHaveAccessibleName(/first short day, after the plan ends$/)
  await a11y.check('picture/partial')

  // Session X: empty. No calendar, and the lead says it cannot tell.
  await typeUnknownCard(page, [])
  await expect(page.getByText("I can't tell yet.", { exact: true })).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  await a11y.check('picture/empty')
})

test('CB14 a day chosen for one trip does not follow a later one: the picture opens on the new first short day', async ({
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
  await expect(rowOf(page, 'First short day: Day 7, Mon Dec 7')).toBeVisible()
  await expect(panel(page).getByRole('heading', { name: 'Day 7, Mon Dec 7' })).toBeVisible()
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
