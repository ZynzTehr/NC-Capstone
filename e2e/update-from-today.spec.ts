// e2e/update-from-today.spec.ts
// Browser suite update-from-today: rows V0 to V21 of ticket 28, at 360 by 740 under the privacy guard and the
// accessibility fixture. The clock is set by the helpers in support/update-dana.ts and window.print is stubbed.
import { mkdirSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, pickDate, pickOption, selectControl } from './support/entry-count.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  backToStart,
  listDayButtons,
  openDailyPlan,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { extendPlanTo } from './support/plan-end.ts'
import { openCardBill } from './support/typed-card-bill.ts'
import { ensureCheck, press } from './support/typed-dana.ts'
import { count, openDana, openUpdate, pressUpdate, setDay } from './support/update-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const DAY_1 = 'Day 1, Tue Dec 1'
const DAY_7 = 'Day 7, Mon Dec 7'
const DAY_14 = 'Day 14, Mon Dec 14'
const DAY_21 = 'Day 21, Mon Dec 21'
const LIMIT = 'Day 180, Sat May 29, 2027'
const CONTACT = 'Prepaid phone, $15, due Day 1, Tue Dec 1'
const FAMILY_60 = 'Family contribution, $60, due Day 5, Sat Dec 5'
const TODAYS = "Which of today's costs are paid?"
const REPLACE_DAY_1 = `Replace my count from ${DAY_1} with these numbers`
const REPLACE_DAY_7 = `Replace my count from ${DAY_7} with these numbers`
const ONE_THING = '1 thing to fix. Nothing is kept yet.'
const WEEKDAYS = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon']

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const group = (page: Page, legend: string) => page.getByRole('group', { name: legend, exact: true })
const radios = (page: Page, legend: string) => page.getByRole('radiogroup', { name: legend, exact: true })
const radio = (page: Page, legend: string, label: string) =>
  radios(page, legend).getByRole('radio', { name: label, exact: true })
const summary = (page: Page) => page.locator('main output')
const dayBox = (page: Page) => selectControl(page, 'Day I counted this money')
const amountIn = (page: Page, legend: string) => group(page, legend).getByLabel('Amount in dollars')

const dayText = (n: number) => `Day ${n}, ${WEEKDAYS[(n - 1) % 7]} Dec ${n}`
const shortDay = (n: number) => `${WEEKDAYS[(n - 1) % 7]} Dec ${n}`

/** List-view day balances on the Spending Plan, normalized as `<weekday Dec N> <figure>` (e.g. `Mon Dec 7 $70 left`). */
async function expectDays(page: Page, first: number, figures: string[]): Promise<void> {
  await openDailyPlan(page, 'list')
  const buttons = listDayButtons(page)
  await expect(buttons).toHaveCount(figures.length)
  const actual = await buttons.evaluateAll((els) =>
    els.map((el) => (el.textContent ?? '').replaceAll(/\s+/g, ' ').trim()),
  )
  for (const [index, figure] of figures.entries()) {
    expect(actual[index], `day ${first + index}`).toContain(shortDay(first + index))
    expect(actual[index], `day ${first + index}`).toContain(figure)
  }
}

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.print = () => undefined
  })
}

async function openStart(page: Page, day: string): Promise<void> {
  await setDay(page, day)
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadDana(page: Page, day: string): Promise<void> {
  await stubPrint(page)
  await openDana(page, day)
}

async function loadRenee(page: Page, day: string): Promise<void> {
  await openStart(page, day)
  await press(page, 'Try an example')
  await press(page, "Load Renee's example")
  await expectPicture(page)
}

async function enterBalances(page: Page, cash: string, card: string, access: string): Promise<void> {
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill(cash)
  await ensureCheck(page, 'chk-card')
  await amountIn(page, 'Money on my release card').fill(card)
  await page.getByRole('radio', { name: access, exact: true }).check()
}

async function past(page: Page, legend: string, answer: string): Promise<void> {
  await radio(page, legend, answer).check()
}

async function tick(page: Page, labels: string[]): Promise<void> {
  for (const label of labels) await group(page, TODAYS).getByRole('checkbox', { name: label, exact: true }).check()
}

async function fillDay7(page: Page, input: { cash: string; family: string; costs: string[] }): Promise<void> {
  await count(page, { cash: input.cash, card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, input.family, 'Paid')
  await tick(page, input.costs)
}

async function createPendingCardRequest(page: Page): Promise<void> {
  await backToStart(page)
  await openCardBill(page)
  await press(page, 'Show me what to say')
  await press(page, 'I asked — track their reply')
  await press(page, 'Review my plan')
  await expectPicture(page)
}

async function writePdf(page: Page, path: string): Promise<{ pages: string[]; count: number } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/update-from-today', { recursive: true })
  writeFileSync(path, pdf)
  const total = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${total}` })
  return { pages: pdfPageTexts(pdf).map(squash), count: total }
}

async function writeSheet(page: Page, path: string): Promise<{ pages: string[]; count: number } | null> {
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  return writePdf(page, path)
}

async function expectCountedSheet(page: Page): Promise<void> {
  const sheet = page.locator('[data-sheet-strip]').locator('..')
  expect(await sheet.innerText()).toMatch(/Counted on\s+Day 7, Mon Dec 7/)
  const calendar = sheet.locator('table', { hasText: 'Sun' }).first()
  const text = (await calendar.innerText()).replaceAll(/\s+/g, ' ')
  const cells = [7, 8, 9, 10, 11, 12, 13, 14].map((n) => `${n} $${(14 - n) * 10} Actual:`)
  expect(text).toContain(cells.join(' '))
}

// ----- V0 to V21

test('V0 the button is on every picture and not on Start, and it opens the screen', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await expect(page.getByRole('button', { name: 'Update from today', exact: true })).toHaveCount(0)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  const button = page.getByRole('button', { name: 'Update from today', exact: true })
  await expect(button).toBeVisible()
  await button.click()
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(page).toHaveTitle(`Update from today - ${name}`)
  await a11y.check('update/fictional')
  await page.goBack()
  await expect(page.getByText(/Money on hand/)).toBeVisible()
  await backToStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Renee's example")
  await expectPicture(page)
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(page).toHaveTitle(`Update from today - ${name}`)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await enterBalances(page, '40', '10', 'Available')
  await submitEnter(page)
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await page.goBack()
  await expect(page.getByText(/Money on hand/)).toBeVisible()
})

test('V1 Day 7 update: $70 on Day 7 reaches $0 on Day 14, with the plan end unchanged', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  await openUpdate(page, '2026-12-07')
  await expect(dayBox(page)).toContainText(DAY_7)
  await expect(amountIn(page, 'Cash')).toHaveValue('')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Paid')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await expect(radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`)).toBeChecked()
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$70')
  await expect(page.locator('main')).toContainText('Dec 7 · Money on hand')
  await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
  await expectDays(page, 7, [
    '$70 left',
    '$60 left',
    '$50 left',
    '$40 left',
    '$30 left',
    '$20 left',
    '$10 left',
    '$0 left',
  ])
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(dayBox(page)).toContainText(DAY_7)
  await expect(amountIn(page, 'Cash')).toHaveValue('')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(group(page, TODAYS).getByRole('checkbox', { name: 'Food, $6' })).toBeChecked()
  await expect(group(page, TODAYS).getByRole('checkbox', { name: 'Bus, $4' })).toBeChecked()
  await expect(
    group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_7 }),
  ).not.toBeChecked()
})

test('V2 mid Day 7: $74 with the bus unpaid, and $4 less at the end of the day', async ({ page, a11y }) => {
  a11y.notApplicable('V2 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-01')
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '36', family: FAMILY_60, costs: ['Food, $6'] })
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$74')
  await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
  await expectDays(page, 7, [
    '$70 left',
    '$60 left',
    '$50 left',
    '$40 left',
    '$30 left',
    '$20 left',
    '$10 left',
    '$0 left',
  ])
})

test('V3 extending the plan to a date says the days it adds', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '32', family: FAMILY_60, costs: ['Food, $6', 'Bus, $4'] })
  await extendPlanTo(page, '2026-12-21')
  await expect(
    page.getByText('This adds 7 days, Day 15, Tue Dec 15 to Day 21, Mon Dec 21.', { exact: true }),
  ).toBeVisible()
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('Dec 15 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$10 short')
  const days = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]
  const figures = days.map((n) => (n <= 14 ? `$${(14 - n) * 10} left` : `$${10 + 10 * (n - 15)} short`))
  await expectDays(page, 7, figures)
  await expect(page.getByRole('region', { name: 'Owed later', exact: true })).toHaveCount(0)
})

test('V3b declining the extension leaves a still-owed day that only 21 days hold unshown, and Review asks for it', async ({
  page,
  a11y,
}) => {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await extendPlanTo(page, '2026-12-21')
  await past(page, FAMILY_60, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  const onDay = selectControl(page, 'Day it counts for Family contribution')
  await pickOption(onDay, dayText(18))
  await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
  await expect(onDay).toContainText('Choose a day')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  await expect(page.getByText('Choose the day it counts.', { exact: true })).toBeVisible()
  await expect(onDay).toBeFocused()
  await a11y.check('update/error')
  await pickOption(onDay, dayText(10))
  await extendPlanTo(page, '2026-12-21')
  await expect(onDay).toContainText(dayText(10))
  await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
  await expect(onDay).toContainText(dayText(10))
})

test('V4 declining the extension keeps the plan end', async ({ page, a11y }) => {
  a11y.notApplicable('V4 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-01')
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '32', family: FAMILY_60, costs: ['Food, $6', 'Bus, $4'] })
  await extendPlanTo(page, '2026-12-21')
  await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
  await expectDays(page, 7, [
    '$70 left',
    '$60 left',
    '$50 left',
    '$40 left',
    '$30 left',
    '$20 left',
    '$10 left',
    '$0 left',
  ])
})

test('V5 $0 with $50 on an unavailable card, then $50 once a count replaces it', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await enterBalances(page, '0', '50', 'Not available')
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('$0')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(dayBox(page)).toContainText(DAY_1)
  await expect(group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 })).toBeVisible()
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  await expect(
    page.getByText(`Tick the box to replace my count from ${DAY_1}, or choose another day.`, { exact: true }),
  ).toBeVisible()
  await expect(group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 })).toBeFocused()
  await a11y.check('update/error')
  await group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 }).check()
  await count(page, { cash: '50', card: '0', access: 'Available' })
  await expect(page.getByRole('heading', { name: 'Costs due before this day', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: "Today's costs", exact: true })).toHaveCount(0)
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$50')
  await expect(page.locator('main aside')).toContainText('$50 left on Dec 14')
})

test('V6 card access left unanswered leaves the card out and says so', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await count(page, { cash: '32', card: '38', access: null })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Paid')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
  await a11y.check('update/partial')
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('Up to $32')
  await expect(page.locator('main')).toContainText('does not include: card money, access not confirmed')
  await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$8 short')
  await expectDays(page, 7, [
    'Up to $32 left',
    'Up to $22 left',
    'Up to $12 left',
    'Up to $2 left',
    'At least $8 short',
    'At least $18 short',
    'At least $28 short',
    'At least $38 short',
  ])
  const dlg = await openTodayBreakdown(page)
  await expect(dlg).toContainText('Left out until usable')
})

test('V7 a cost left at Not sure yet stays listed and the figures say they leave it out', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await expect(radio(page, CONTACT, 'Not sure yet')).toBeChecked()
  await expect(radio(page, FAMILY_60, 'Not sure yet')).toBeChecked()
  await tick(page, ['Food, $6', 'Bus, $4'])
  await a11y.check('update/partial')
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$70')
  await expect(page.locator('main aside')).toContainText('Up to $0 left on Dec 14')
  const line =
    'does not include: Prepaid phone, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed'
  await expect(page.locator('main aside')).toContainText(line)
})

test('V8 a still-owed cost counts on the day of the count', async ({ page, a11y }) => {
  a11y.notApplicable('V8 repeats the screens that V7 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Still owed')
  await expect(radio(page, 'When does Family contribution count?', `On the day of this count, ${DAY_7}`)).toBeChecked()
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('Dec 9 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$10 short')
  await expectDays(page, 7, [
    '$10 left',
    '$0 left',
    '$10 short',
    '$20 short',
    '$30 short',
    '$40 short',
    '$50 short',
    '$60 short',
  ])
})

test('V9 a still-owed cost counts on another plan day', async ({ page, a11y }) => {
  a11y.notApplicable('V9 repeats the screens that V7 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  await pickOption(selectControl(page, 'Day it counts for Family contribution'), dayText(10))
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('Dec 10 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$20 short')
  await expectDays(page, 7, [
    '$70 left',
    '$60 left',
    '$50 left',
    '$20 short',
    '$30 short',
    '$40 short',
    '$50 short',
    '$60 short',
  ])
})

test('V10 a still-owed cost counts on a day after the plan ends', async ({ page, a11y }) => {
  a11y.notApplicable('V10 repeats the screens that V7 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  await pickOption(selectControl(page, 'Day it counts for Family contribution'), 'A day after the plan ends')
  await pickDate(dateControl(page, 'Date it counts for Family contribution'), '2026-12-20')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await expectDays(page, 7, [
    '$70 left',
    '$60 left',
    '$50 left',
    '$40 left',
    '$30 left',
    '$20 left',
    '$10 left',
    '$0 left',
  ])
  await expect(
    page.getByText('Family contribution: $60 on Sun Dec 20, 2026. Owed later, and not in the end figure.', {
      exact: true,
    }),
  ).toBeVisible()
})

test('V11 a cost can be taken off the list, except one that is part of a request', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  const options = await radios(page, CONTACT).locator('label').allInnerTexts()
  expect(options).toEqual(['Paid', 'Still owed', 'Take it off my list', 'Not sure yet'])
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await tick(page, ['Food, $6', 'Bus, $4'])
  await past(page, CONTACT, 'Take it off my list')
  await past(page, FAMILY_60, 'Paid')
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
  await expect(page.locator('main')).not.toContainText('Prepaid phone')
})

test('V11 a card bill that is part of a request cannot be taken off the list', async ({ page, a11y }) => {
  a11y.notApplicable('V11 repeats the screens that V1 checks')
  await loadRenee(page, '2026-12-01')
  await createPendingCardRequest(page)
  await openUpdate(page, '2026-12-10')
  const labels = await radios(page, 'Credit card minimum, $40, due Day 9, Wed Dec 9').locator('label').allInnerTexts()
  expect(labels).toEqual(['Paid', 'Still owed', 'Not sure yet'])
  await expect(page.getByText('This payment is part of a request, so it cannot be taken off my list.')).toBeVisible()
})

test('V12 a withdrawal dated the day of the count is asked about every time', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await enterBalances(page, '40', '140', 'Available')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), DAY_1)
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('$180')
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  const withdrawal = 'Do my cash and card amounts above already include the withdrawal of $100 on Day 1, Tue Dec 1?'
  const tickReplace = () =>
    group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 }).check()
  await press(page, 'Update from today')
  await tickReplace()
  await count(page, { cash: '140', card: '38', access: 'Available' })
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  await expect(
    page.getByText('Say whether the balances already include this withdrawal.', { exact: true }),
  ).toBeVisible()
  await expect(radios(page, withdrawal).getByRole('radio', { name: 'Yes, already included' })).toBeFocused()
  await a11y.check('update/error')
  await radio(page, withdrawal, 'No, not yet').check()
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$178')
  await expect(page.locator('main aside')).toContainText('$176 left on Dec 14')
  await press(page, 'Update from today')
  await tickReplace()
  await count(page, { cash: '140', card: '38', access: 'Available' })
  await expect(radios(page, withdrawal).getByRole('radio', { checked: true })).toHaveCount(0)
  await radio(page, withdrawal, 'Yes, already included').check()
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$178')
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
})

test('V13 a later withdrawal the new card line stops counting must be answered', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await enterBalances(page, '40', '140', 'Available')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 3, Thu Dec 3')
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('$180')
  await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  await openUpdate(page, '2026-12-02')
  await amountIn(page, 'Cash').fill('30')
  await group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
  const legend = 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?'
  const hint = 'Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used'
  await expect(radios(page, legend)).toBeVisible()
  await expect(page.getByText(hint, { exact: true })).toBeVisible()
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  await expect(page.getByText('Choose what to do with this withdrawal.', { exact: true })).toBeVisible()
  await expect(radios(page, legend).getByRole('radio', { name: 'Keep it listed, not counted' })).toBeFocused()
  await a11y.check('update/error')
  await radio(page, legend, 'Keep it listed, not counted').check()
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$30')
  await expect(page.locator('main aside')).toContainText('$30 left on Dec 14')
})

test('V13 a card that is not available also asks, and the withdrawal can be taken off the list', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('V13 repeats the screens that the first V13 checks')
  await openStart(page, '2026-12-01')
  await enterBalances(page, '40', '140', 'Available')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 3, Thu Dec 3')
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await submitEnter(page)
  await openUpdate(page, '2026-12-02')
  await count(page, { cash: '30', card: '20', access: 'Not available' })
  const legend = 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?'
  await expect(radios(page, legend)).toBeVisible()
  await radio(page, legend, 'Take it off my list').check()
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await expect(radios(page, legend)).toHaveCount(0)
  const noCard = group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' })
  await noCard.check()
  await expect(radios(page, legend)).toBeVisible()
  await expect(radios(page, legend).getByRole('radio', { checked: true })).toHaveCount(0)
  await noCard.uncheck()
  await expect(radios(page, legend)).toHaveCount(0)
  await page.getByRole('radio', { name: 'Not available', exact: true }).check()
  await expect(radios(page, legend).getByRole('radio', { checked: true })).toHaveCount(0)
  await radio(page, legend, 'Take it off my list').check()
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$30')
})

test('V14 a day outside the plan: before the last count, after the end, and 21 days', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await pickOption(dayBox(page), 'Another date')
  await pickDate(dateControl(page, 'Date I counted this money'), '2026-11-30')
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  const before = `That day is before my last count, ${DAY_1}. Choose that day or a later one.`
  await expect(page.getByText(before, { exact: true })).toBeVisible()
  await expect(dayBox(page)).toBeFocused()
  await pickDate(dateControl(page, 'Date I counted this money'), '2026-12-16')
  await expect(
    page.getByText(
      `This day is after my plan ends on ${DAY_14}. I can extend the plan below, up to ${LIMIT}, or start a new plan.`,
      { exact: true },
    ),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start a new plan', exact: true })).toBeVisible()
  await press(page, 'Update my money picture')
  await expect(
    page.getByText('This day is after the plan ends. Choose Yes to extend the plan, or start a new plan.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`)).toBeFocused()
  await extendPlanTo(page, '2026-12-21')
  await count(page, { cash: '50', card: '0', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Paid')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await expect(page.locator('main')).toContainText('Dec 16 · Money on hand')
  await expect(page.locator('main aside')).toContainText('$0 left on Dec 21')
  await expectDays(page, 16, ['$50 left', '$40 left', '$30 left', '$20 left', '$10 left', '$0 left'])
  await press(page, 'Update from today')
  await pickOption(dayBox(page), 'Another date')
  await pickDate(dateControl(page, 'Date I counted this money'), '2027-05-30')
  await expect(
    page.getByText(
      `This day is after my plan ends on ${DAY_21}, and a plan can run only up to ${LIMIT}. I can start a new plan.`,
      { exact: true },
    ),
  ).toBeVisible()
  await press(page, 'Update my money picture')
  await expect(
    page.getByText(`This day is after the plan ends, and a plan can run only up to ${LIMIT}. Start a new plan.`, {
      exact: true,
    }),
  ).toBeVisible()
  await a11y.check('update/error')
  await press(page, 'Start a new plan')
  await expect(heading(page, 'Clear my work')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Clear my work now', exact: true })).toBeVisible()
})

test('V15 the pay step is shown, with the recorded pay words, and changes no figure', async ({ page, a11y }) => {
  a11y.notApplicable('V15 repeats the screens that V1 checks')
  const step =
    'Ask my employer how I will be paid and the first day I can use the money. Pay from before this count is not added again. If pay did not come, choose Change my costs, then under Pay I expect choose Remove expected pay or change its day.'
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(page.getByRole('heading', { name: 'Before my pay arrives', exact: true })).toBeVisible()
  await expect(page.getByText(step, { exact: true })).toBeVisible()
  await expect(
    page.getByText(
      "Expected pay: Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No",
      { exact: true },
    ),
  ).toBeVisible()
  await press(page, 'Back to my money picture')
  await backToStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Renee's example")
  await expectPicture(page)
  await press(page, 'Update from today')
  await expect(page.getByText(step, { exact: true })).toBeVisible()
  await expect(page.getByText('No expected pay is recorded.', { exact: true })).toBeVisible()
})

test('V16 the keyboard reaches every control in order, each with a focus ring', async ({ page, a11y }) => {
  a11y.notApplicable('V16 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  const stops = await walkStops(page)
  expect(stops.map((s) => s.name)).toEqual(await domStops(page))
  expect(stops.filter((s) => !s.ring)).toEqual([])
  await page.getByRole('button', { name: 'Update my money picture', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expectPicture(page)
  await expect(page.locator('main h1')).toHaveText('no figure yet')
})

test('V17 unreviewed typing survives Back and Forward and is gone after an update', async ({ page, a11y }) => {
  a11y.notApplicable('V17 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await amountIn(page, 'Cash').fill('32')
  await past(page, CONTACT, 'Paid')
  await page.goBack()
  await expect(page.getByText(/Money on hand/)).toBeVisible()
  await page.goForward()
  await expect(heading(page, 'Update from today')).toBeVisible()
  await expect(amountIn(page, 'Cash')).toHaveValue('32')
  await expect(radio(page, CONTACT, 'Paid')).toBeChecked()
  await past(page, FAMILY_60, 'Paid')
  await group(page, 'Money on my release card').getByLabel('Amount in dollars').fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('')
  await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
})

test('V18 Renee counted on Day 9 with no card gives the PRD figures', async ({ page, a11y }) => {
  await loadRenee(page, '2026-12-09')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await amountIn(page, 'Cash').fill('20')
  await group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
  await expect(radios(page, 'Card access')).toHaveCount(0)
  await tick(page, ['Essentials, $10', 'Credit card minimum, $40'])
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.locator('main h1')).toHaveText('$20')
  await expect(page.locator('main')).toContainText('Dec 9 · Money on hand')
  await expect(page.locator('main aside')).toContainText('Dec 12 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$10 short')
  await expectDays(page, 9, ['$20 left', '$10 left', '$0 left', '$10 short', '$20 short', '$30 short'])
})

async function printAfterUpdate(page: Page): Promise<{ plain: number | null; cardBill: number | null }> {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await fillDay7(page, { cash: '32', family: FAMILY_60, costs: ['Food, $6', 'Bus, $4'] })
  await pressUpdate(page)
  await openWeekSheet(page)
  const plain = await writeSheet(page, 'artifacts/update-from-today/v19-no-request.pdf')
  await expectCountedSheet(page)
  if (plain !== null) expect(plain.pages.join(' ')).toContain(squash(`Counted on${DAY_7}`))
  await loadRenee(page, '2026-12-01')
  await createPendingCardRequest(page)
  await openUpdate(page, '2026-12-09')
  await amountIn(page, 'Cash').fill('55')
  await group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
  await tick(page, ['Essentials, $10'])
  await pressUpdate(page)
  await openWeekSheet(page)
  const boxes = page.getByRole('group', { name: 'What prints on my sheet' })
  await expect(boxes.getByRole('checkbox', { name: 'Requests and their terms', exact: true })).toBeChecked()
  await expect(
    boxes.getByRole('checkbox', { name: 'Facts for an official application (money on hand, not income)', exact: true }),
  ).not.toBeChecked()
  await expect(boxes.getByRole('checkbox', { name: 'Code to continue later', exact: true })).not.toBeChecked()
  const cardBill = await writeSheet(page, 'artifacts/update-from-today/v19-card-bill.pdf')
  if (cardBill !== null) expect(cardBill.pages.join(' ')).toContain(squash(`Counted on${dayText(9)}`))
  return { plain: plain?.count ?? null, cardBill: cardBill?.count ?? null }
}

test('V19 a sheet printed after an update keeps its page caps of 5 and 6', async ({ page, a11y }) => {
  a11y.notApplicable('V19 prints a sheet, which the week sheet suite checks on screen')
  const counts = await printAfterUpdate(page)
  if (counts.plain !== null) expect(counts.plain).toBeLessThanOrEqual(5)
  if (counts.cardBill !== null) expect(counts.cardBill).toBeLessThanOrEqual(6)
})

test('V20 no sideways scrolling in any state of the screen', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  await openUpdate(page, '2026-12-07')
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await extendPlanTo(page, '2026-12-21')
  expect(await overflow()).toBeLessThanOrEqual(0)
  await past(page, FAMILY_60, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  expect(await overflow()).toBeLessThanOrEqual(0)
  await a11y.check('update/filled')
})

test('V21 the button is hidden in print and the picture keeps its 3 pages', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  const button = page.getByRole('button', { name: 'Update from today', exact: true })
  await expect(button).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(button).toBeHidden()
  const written = await writePdf(page, 'artifacts/update-from-today/v21-picture.pdf')
  if (written !== null) expect(written.count).toBeLessThanOrEqual(3)
  await page.emulateMedia({ media: 'screen' })
  a11y.notApplicable('V21 measures print, and adds no screen state')
})
