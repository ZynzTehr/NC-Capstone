// e2e/how-long.spec.ts
// Browser suite how-long: rows L1 to L14 and EU14–EU15 of tickets 36 & 38, at 360 by 740 with clock fixed at 2026-12-01 noon.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { entryCounter, pickDate } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  collectAllListDays,
  editFromPicture,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { chooseLength, endField, openPlanDates, unsureTick } from './support/plan-end.ts'
import { DAY_1, addCost, amountIn, ensureCheck, press, typeBalances } from './support/typed-dana.ts'
import type { CostSpec } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const HEADING = 'How long it lasts'
const V1 = 'Covers your listed costs for 10 days.'
const RUNS1 = '(Money runs short Fri Dec 11)'
const V4 = 'Covers your listed costs for 30 days.'
const RUNS4 = '(Money runs short Thu Dec 31)'
const CARRY = 'Daily costs carry on past the plan end.'
const V6 = 'Covers your listed costs through the 180 days counted.'
const HINT = 'Choose a later date when pay is delayed. A plan can run up to 180 days.'
const UNSURE = "I'm not sure. Show me how long my money will last"
const UNSURE_LINE = 'Set to 14 days. The picture shows how long it lasts.'
const V100 = 'Covers your listed costs for 100 days.'
const RUNS100 = '(Money runs short Thu Mar 11)'
const COUNTING =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'
const PARTIAL = 'These figures leave something out.'
const NO_COSTS = "Can't tell yet. No costs listed."
const CARD_LINE = 'does not include: card money, access not confirmed'
const EU2 = 'Covers your listed costs for 16 days.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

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

async function typeFood(page: Page, cash: string, label = 'Food', card: string | null = null): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, cash, card)
  await addCost(page, counter, { label, amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await submitEnter(page)
}

async function typeUnknownCard(page: Page, costs: CostSpec[]): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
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

async function sheetRow(page: Page) {
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const gap = page.locator('section[aria-labelledby="sheet-firstGap"]')
  return { gap, row: gap.getByText(HEADING, { exact: true }).locator('xpath=ancestor::tr[1]') }
}

test('L1 John: shortfall on Dec 11, unresolved costs listed, and how-long row on week sheet', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
  await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$7 short')
  await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toBeVisible()
  await a11y.check('picture/fictional')
  const { row } = await sheetRow(page)
  await expect(row).toContainText(`${V1} ${RUNS1}`)
})

test('L2 short only after the plan: picture shows end balance and week sheet says 30 days', async ({ page, a11y }) => {
  await typeFood(page, '300')
  await expect(page.locator('main aside')).toContainText('$160 left on Dec 14')
  await expect(page.locator('main aside')).toContainText('Covers the costs you listed through Dec 14.')
  await expect(page.getByText('This is arithmetic on what I entered, not a prediction.')).toHaveCount(0)
  await a11y.check('picture/filled')
  const { row } = await sheetRow(page)
  await expect(row).toContainText(`${V4} ${RUNS4} ${CARRY}`)
})

test('L3 not short on any of the 180 days', async ({ page, a11y }) => {
  await typeFood(page, '1800')
  await expect(page.locator('main aside')).toContainText('$1,660 left on Dec 14')
  await a11y.check('picture/filled')
  const { row } = await sheetRow(page)
  await expect(row).toContainText(V6)
  await expect(row).not.toContainText('Money runs short')
})

test('L4 the sheet prints the same sentence, the rows, the carried block and the note', async ({ page, a11y }) => {
  await typeFood(page, '300')
  const { gap, row } = await sheetRow(page)
  await expect(row).toContainText(`${V4} ${RUNS4} ${CARRY}`)
  await expect(gap.getByText('Daily costs carried past the plan end', { exact: true })).toBeVisible()
  await expect(gap).toContainText('$10, each day through Sat May 29, 2027')
  await expect(gap.getByText(COUNTING, { exact: true })).toBeVisible()
  await a11y.check('week-sheet/filled')
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    const path = 'artifacts/how-long/l4-beyond-plan.pdf'
    mkdirSync('artifacts/how-long', { recursive: true })
    writeFileSync(path, pdf)
    expect(statSync(path).size).toBeGreaterThan(0)
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
    test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${pages}` })
    expect(pages).toBeLessThanOrEqual(5)
  }
})

test('L6 a long label wraps cleanly with no sideways overflow on picture and week sheet', async ({ page, a11y }) => {
  const label = 'Abcdefghij'.repeat(6)
  await typeFood(page, '300', label)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await a11y.check('picture/filled')
  const { gap } = await sheetRow(page)
  await expect(gap.getByText(label, { exact: true })).toBeVisible()
  await expect(gap.getByText('$10, each day through Sat May 29, 2027', { exact: true })).toBeVisible()
})

test('L7 the plan end hint is the accessible description of the date field', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await openPlanDates(page)
  await expect(endField(page)).toHaveAccessibleDescription(HINT)
  await expect(endField(page)).toContainText('Dec 14, 2026')
  await expect(page.getByRole('checkbox', { name: UNSURE, exact: true })).toHaveCount(1)
  const hint = page.getByText(HINT, { exact: true })
  await expect(hint.locator('button, a, input, select, textarea')).toHaveCount(0)
  await a11y.check('enter/filled')
})

test('L8 Back from the week sheet returns to the same picture', async ({ page, a11y }) => {
  await typeFood(page, '300')
  const before = await page.locator('main aside').innerText()
  await openWeekSheet(page)
  await page.goBack()
  await expect(page.locator('main h1')).toHaveText('$300')
  expect(await page.locator('main aside').innerText()).toBe(before)
  await a11y.check('picture/filled')
})

test('L9 no figure yet: picture shows no figure yet and missing cash line', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  const counter = entryCounter()
  await ensureCheck(page, 'chk-cash')
  await counter.check(
    page.getByRole('group', { name: 'Cash', exact: true }).getByRole('checkbox', { name: "I don't know" }),
  )
  await ensureCheck(page, 'chk-card')
  await counter.check(page.getByRole('checkbox', { name: 'No card', exact: true }))
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('no figure yet')
  await expect(page.locator('main')).toContainText('missing: the cash amount')
  await expect(page.locator('main aside')).toContainText('Enter the missing balance to see your plan by day.')
  expect(await page.locator('main').innerText()).not.toContain('Covers the costs')
  await a11y.check('picture/partial')
})

test('L10 cash runs short first: picture and sheet show both pocket and combined facts', async ({ page, a11y }) => {
  await typeFood(page, '20', 'Food', '2000')
  await expect(page.locator('main aside')).toContainText('Cash runs short first: Thu Dec 3')
  await a11y.check('picture/filled')
  const { gap } = await sheetRow(page)
  await expect(gap).toContainText(V6)
  await a11y.check('week-sheet/filled')
})

test('L11 the tick is a checkbox beside the date field, and ticking it hides the field', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await openPlanDates(page)
  await expect(unsureTick(page)).not.toBeChecked()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
  await pickDate(endField(page), '2026-12-21')
  await expect(page.getByText('Plan end: Day 21, Mon Dec 21', { exact: true })).toBeVisible()
  await unsureTick(page).focus()
  await page.keyboard.press('Space')
  await expect(unsureTick(page)).toBeChecked()
  await expect(endField(page)).toHaveCount(0)
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
  await page.keyboard.press('Space')
  await expect(unsureTick(page)).not.toBeChecked()
  await expect(endField(page)).toContainText('Dec 21, 2026')
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
  await a11y.check('enter/filled')
})

test('L12 the tick shows its line, the 14-day end and the answer in days', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await chooseLength(page, 'unsure')
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
  await a11y.check('enter/filled')
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' })
  await submitEnter(page)
  await a11y.check('picture/filled')
  const { row } = await sheetRow(page)
  await expect(row).toContainText(`${V100} ${RUNS100} ${CARRY}`)
  await page.goBack()
  await page.goBack()
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await openPlanDates(page)
  await expect(unsureTick(page)).toBeChecked()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
})

test('L13 the line is part of the description of the tick, and only while it shows', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await openPlanDates(page)
  await expect(endField(page)).toHaveAccessibleDescription(HINT)
  await unsureTick(page).check()
  await expect(unsureTick(page)).toHaveAccessibleDescription(UNSURE_LINE)
  await unsureTick(page).uncheck()
  await expect(unsureTick(page)).not.toHaveAccessibleDescription(UNSURE_LINE)
  await expect(endField(page)).toHaveAccessibleDescription(HINT)
  await a11y.check('enter/filled')
})

test('L14 the tick does not follow an example load', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  await openPlanDates(page)
  await unsureTick(page).check()
  await page.goBack()
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
  await editFromPicture(page)
  await openPlanDates(page)
  await expect(endField(page)).toContainText('Dec 14, 2026')
  await expect(unsureTick(page)).not.toBeChecked()
  await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
  await a11y.check('enter/filled')
})

test('EU14 partial with no cost listed: note, line, then no-costs sentence', async ({ page, a11y }) => {
  await typeUnknownCard(page, [])
  const main = page.locator('main')
  await expect(main.locator('h1')).toHaveText('Up to $100')
  await expect(main).toContainText(CARD_LINE)
  await expect(main.locator('aside')).toContainText('No costs listed yet. Add a cost to see when money runs short.')
  const said = await main.innerText()
  expect(said.toLowerCase()).not.toContain('covers the costs')
  expect(said.toLowerCase()).not.toContain('not short on any')
  await a11y.check('picture/partial')
  const { gap, row } = await sheetRow(page)
  await expect(row).toContainText(`${PARTIAL} (${CARD_LINE}) ${NO_COSTS}`)
  await expect(gap.getByText('Daily costs carried past the plan end', { exact: true })).toHaveCount(0)
  await expect(gap.getByText(COUNTING, { exact: true })).toHaveCount(0)
  await a11y.check('week-sheet/partial')
})

test('EU15 partial and short after the plan: note opens the sheet row and days stop at Dec 14', async ({
  page,
  a11y,
}) => {
  await typeUnknownCard(page, [{ label: 'Food', amount: '6', when: 'Every day', first: DAY_1, permitted: 'Cash only' }])
  await expect(page.locator('main aside')).toContainText('Up to $16 left on Dec 14')
  await openDailyPlan(page, 'list')
  const allDays = await collectAllListDays(page)
  expect(allDays.at(-1)).toContain('Mon, Dec 14')
  expect(allDays.at(-1)).toContain('$16')
  await a11y.check('picture/partial')
  const { row } = await sheetRow(page)
  await expect(row).toContainText(`${PARTIAL} ${EU2} (Money runs short Thu Dec 17) ${CARRY}`)
})
