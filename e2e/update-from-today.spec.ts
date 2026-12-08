// e2e/update-from-today.spec.ts
// Browser suite update-from-today: rows V0 to V21 of ticket 28, at 360 by 740 under the privacy guard and the
// accessibility fixture. The clock is set by the helpers in support/update-dana.ts and window.print is stubbed.
import { mkdirSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { timingRequestWords } from '../src/packages/content/index.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { press } from './support/typed-dana.ts'
import { agreeDana37, count, openDana, openUpdate, pressUpdate, setDay } from './support/update-dana.ts'
import { openEnter } from './support/open-enter.ts'
import { extendPlanTo } from './support/plan-end.ts'
import { openNoteDown } from './support/note-down.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const DAY_1 = 'Day 1, Tue Dec 1'
const DAY_7 = 'Day 7, Mon Dec 7'
const DAY_14 = 'Day 14, Mon Dec 14'
const DAY_21 = 'Day 21, Mon Dec 21'
const LIMIT = 'Day 180, Sat May 29, 2027'
const CONTACT = 'Contact, $15, due Day 1, Tue Dec 1'
const FAMILY_60 = 'Family contribution, $60, due Day 5, Sat Dec 5'
const FAMILY_23 = 'Family contribution, $23, due Day 5, Sat Dec 5'
const TODAYS = "Which of today's costs are paid?"
const REPLACE_DAY_1 = `Replace my count from ${DAY_1} with these numbers`
const REPLACE_DAY_7 = `Replace my count from ${DAY_7} with these numbers`
const ONE_THING = '1 thing to fix. Nothing was saved yet.'
const END_14 = `Money left at the end of ${DAY_14}`
const END_21 = `Money left at the end of ${DAY_21}`
const NO_SHORT_DAY = 'No short day in this plan for the costs listed.'
const FAMILY_37_OWED = 'Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.'
/** Dana's agreed case runs short on Tue Dec 15, the day the $37 owed later falls on. The list stops at the plan end, so
 *  only the "How long it lasts" block beside the calendar names that day, in its line and in its figure row. */
const RUNS_SHORT_DEC_15 = '(Money runs short Tue Dec 15)'
const WEEKDAYS = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon']

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const main = (page: Page) => page.locator('main')
const tray = (page: Page) => page.locator('section[aria-labelledby="money-assets"]')
const usableRow = (page: Page) => tray(page).getByText('Usable total', { exact: true }).locator('..')
const rowOf = (page: Page, label: string) => main(page).getByText(label, { exact: true }).locator('..').first()
const group = (page: Page, legend: string) => page.getByRole('group', { name: legend, exact: true })
const radios = (page: Page, legend: string) => page.getByRole('radiogroup', { name: legend, exact: true })
const radio = (page: Page, legend: string, label: string) =>
  radios(page, legend).getByRole('radio', { name: label, exact: true })
const summary = (page: Page) => page.locator('main output')
const dayBox = (page: Page) => page.getByLabel('Day I counted this money', { exact: true })
const amountIn = (page: Page, legend: string) => group(page, legend).getByLabel('Amount in dollars')

/** `Day 7, Mon Dec 7` for 7. Plan days 1 to 21 start on Tue Dec 1. */
const dayText = (n: number) => `Day ${n}, ${WEEKDAYS[(n - 1) % 7]} Dec ${n}`

/** The text of the rows of the day list, after `Show as a list`: the day label and the money left. */
async function dayRows(page: Page): Promise<string[]> {
  const toggle = page.getByRole('button', { name: 'Show as a list', exact: true })
  if ((await toggle.count()) > 0) await toggle.click()
  const table = page.getByRole('table', { name: 'Money left at the end of each day', exact: true })
  const rows = await table.locator('tbody tr').allInnerTexts()
  return rows.map((row) => row.replaceAll(/\s+/g, ' ').trim())
}

/** A day row without the `does not include` line that follows its figure. */
const figureOf = (row: string): string => row.replace(/ does not include:.*$/, '')

/** The rows from Day `first`, each as `<day label> <figure>`, in plan order. A short day reads `−$10 short`. */
const expectedRows = (first: number, figures: string[]): string[] =>
  figures.map((figure, index) => `${dayText(first + index)} ${figure}`)

/** Every row of the list: the plan days from `first` to the plan end, and no row after it. */
async function expectDays(page: Page, first: number, figures: string[]): Promise<void> {
  const rows = await dayRows(page)
  expect(rows.map(figureOf)).toEqual(expectedRows(first, figures))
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
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page, day: string): Promise<void> {
  await stubPrint(page)
  await openDana(page, day)
}

async function loadRenee(page: Page, day: string): Promise<void> {
  await openStart(page, day)
  await press(page, 'Try a fictional example')
  await press(page, "Load Renee's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Start, Work on my money, cash, card and access on the entry screen, and Review. */
async function enterBalances(page: Page, cash: string, card: string, access: string): Promise<void> {
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await amountIn(page, 'Cash').fill(cash)
  await amountIn(page, 'Money on my release card').fill(card)
  await page.getByRole('radio', { name: access, exact: true }).check()
}

async function review(page: Page): Promise<void> {
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function past(page: Page, legend: string, answer: string): Promise<void> {
  await radio(page, legend, answer).check()
}

async function tick(page: Page, labels: string[]): Promise<void> {
  for (const label of labels) await group(page, TODAYS).getByRole('checkbox', { name: label, exact: true }).check()
}

/** Dana on Day 7 counted as V1 counts her: cash and card typed, access Available, both past costs Paid, today's costs ticked. */
async function fillDay7(page: Page, input: { cash: string; family: string; costs: string[] }): Promise<void> {
  await count(page, { cash: input.cash, card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, input.family, 'Paid')
  await tick(page, input.costs)
}

async function expectEnd(page: Page, label: string, figure: string): Promise<void> {
  await expect(rowOf(page, label)).toContainText(figure)
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

/** The stops of Tab from the heading to About and limits, each named by `labels[0]` for an input or a select. */
async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 instanceof HTMLElement) h1.focus()
  })
  const stops: string[] = []
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    const found = await page.evaluate(() => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || active === document.body) return null
      let text = (active.textContent ?? '').trim()
      if (active instanceof HTMLInputElement || active instanceof HTMLSelectElement)
        text = (active.labels?.[0]?.textContent ?? '').trim()
      const style = getComputedStyle(active)
      // The ring is the focus outline itself: a shadow alone never counts, since a primary button carries one at rest.
      const ring =
        style.outlineStyle === 'solid' && style.outlineWidth === '3px' && style.outlineColor === 'rgb(29, 78, 216)'
      return { text, ring }
    })
    if (found === null) break
    expect(found.ring, `${found.text} has a focus ring`).toBe(true)
    stops.push(found.text)
    if (found.text === 'About and limits') break
  }
  return stops
}

/** Writes the Letter PDF of the open page in Chromium, the only browser with page.pdf. Null elsewhere. */
async function writePdf(page: Page, path: string): Promise<{ pages: string[]; count: number } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/update-from-today', { recursive: true })
  writeFileSync(path, pdf)
  const total = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${total}` })
  return { pages: pdfPageTexts(pdf).map(squash), count: total }
}

/** Waits for the sheet beside the ticks and writes its PDF in Chromium. */
async function writeSheet(page: Page, path: string): Promise<{ pages: string[]; count: number } | null> {
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  return writePdf(page, path)
}

/** The preview shows the count of Day 7 and a calendar of the 8 days from the day of the count. */
async function expectCountedSheet(page: Page): Promise<void> {
  const sheet = page.locator('[data-sheet-strip]').locator('..')
  expect(await sheet.innerText()).toMatch(/Counted on\s+Day 7, Mon Dec 7/)
  const calendar = sheet.locator('table', { hasText: 'Sun' }).first()
  // Eight plan days from the day of the count, each with its figure and its write-in line. The cell of the day
  // after the plan ends that follows them is the calendar's own, as on the money picture.
  const text = (await calendar.innerText()).replaceAll(/\s+/g, ' ')
  const cells = [7, 8, 9, 10, 11, 12, 13, 14].map((n) => `${n} $${(14 - n) * 10} Actual:`)
  expect(text).toContain(cells.join(' '))
}

const notDisplayed = async (locator: ReturnType<Page['locator']>): Promise<boolean> =>
  locator.evaluate((element) => getComputedStyle(element).display === 'none')

// ----- V0 to V21

test('V0 the button is on every picture and not on Start, and it opens the screen', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await expect(page.getByRole('button', { name: 'Update from today', exact: true })).toHaveCount(0)
  // Dana's picture.
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const button = page.getByRole('button', { name: 'Update from today', exact: true })
  await expect(button).toBeVisible()
  // The button comes directly after Print a blank week sheet, among the ways on at the foot of the picture.
  const ways = await page.locator('[data-picture-actions] button').allTextContents()
  expect(ways[ways.indexOf('Print a blank week sheet') + 1]).toBe('Update from today')
  await button.click()
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(page).toHaveTitle(`Update from today - ${name}`)
  await a11y.check('update/fictional')
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
  // Renee's picture.
  await press(page, 'Back to start')
  await press(page, 'Try a fictional example')
  await press(page, "Load Renee's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(page).toHaveTitle(`Update from today - ${name}`)
  // A picture of typed balances.
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await enterBalances(page, '40', '10', 'Available')
  await review(page)
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
})

test('V1 Dana agreed $37: $70 on Day 7 reaches $0 on Day 14, with the plan end unchanged', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  await expect(dayBox(page).locator('option:checked')).toHaveText(DAY_7)
  await expect(amountIn(page, 'Cash')).toHaveValue('')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await expect(radios(page, FAMILY_23).getByRole('radio', { name: 'Take it off my list' })).toHaveCount(0)
  await past(page, FAMILY_23, 'Paid')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await expect(radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`)).toBeChecked()
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(tray(page)).toContainText(`Counted on ${DAY_7}`)
  await expect(usableRow(page)).toContainText('$70')
  await expect(page.getByText(`Plan: ${DAY_1} to ${DAY_14}.`, { exact: true })).toBeVisible()
  await expectEnd(page, END_14, '$0')
  await expect(page.getByText(NO_SHORT_DAY, { exact: true })).toBeVisible()
  await expect(page.getByText(FAMILY_37_OWED, { exact: true })).toBeVisible()
  await expectDays(page, 7, ['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
  await expect(page.getByRole('region', { name: 'How long it lasts', exact: true })).toContainText(RUNS_SHORT_DEC_15)
  await expect(page.getByRole('region', { name: 'How long it lasts', exact: true })).toContainText(
    `First short day after the plan: Tue Dec 15, 2026${MINUS}$47 short`,
  )
  await expect(page.getByText(timingRequestWords.zeroInEffect, { exact: true })).toBeVisible()
  await expect(main(page).getByText('Fictional example, counted after')).toHaveCount(0)
  // The second visit opens blank, with the stored marks ticked.
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(dayBox(page).locator('option:checked')).toHaveText(DAY_7)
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
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '36', family: FAMILY_23, costs: ['Food, $6'] })
  await pressUpdate(page)
  await expect(usableRow(page)).toContainText('$74')
  await expectDays(page, 7, ['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
  await expectEnd(page, END_14, '$0')
})

test('V3 extending the plan to a date says the days it adds', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '32', family: FAMILY_23, costs: ['Food, $6', 'Bus, $4'] })
  await extendPlanTo(page, '2026-12-21')
  await expect(
    page.getByText('This adds 7 days, Day 15, Tue Dec 15 to Day 21, Mon Dec 21.', { exact: true }),
  ).toBeVisible()
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.getByText(`Plan: ${DAY_1} to ${DAY_21}.`, { exact: true })).toBeVisible()
  await expectEnd(page, END_21, `${MINUS}$107 short`)
  await expect(page.locator('[data-lead]')).toContainText(dayText(15).replace(/^Day \d+, /, ''))
  await expect(page.locator('[data-lead]')).toContainText(`Day 15, ${MINUS}$47 short`)
  // Each day after Day 14 is $10 lower than the one before it, from the $47 short of Day 15.
  const short = (n: number): string => `${MINUS}$${47 + 10 * (n - 15)} short`
  const days = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]
  const figures = days.map((n) => (n <= 14 ? `$${(14 - n) * 10}` : short(n)))
  await expectDays(page, 7, figures)
  await expect(page.getByRole('heading', { name: 'Owed later', exact: true })).toHaveCount(0)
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
  const onDay = page.getByLabel('Day it counts for Family contribution', { exact: true })
  await onDay.selectOption({ label: dayText(18) })
  await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
  // The day is not in the 14 day plan, so the list shows no day. The day stays in the form and Review asks for it again.
  await expect(onDay.locator('option:checked')).toHaveText('Choose a day')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  await expect(page.getByText('Choose the day it counts.', { exact: true })).toBeVisible()
  await expect(onDay).toBeFocused()
  await a11y.check('update/error')
  // A day inside both plans survives the same change.
  await onDay.selectOption({ label: dayText(10) })
  await extendPlanTo(page, '2026-12-21')
  await expect(onDay.locator('option:checked')).toHaveText(dayText(10))
  await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
  await expect(onDay.locator('option:checked')).toHaveText(dayText(10))
})

test('V4 declining the extension keeps the plan end and lists the $37 as owed later', async ({ page, a11y }) => {
  a11y.notApplicable('V4 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-01')
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '32', family: FAMILY_23, costs: ['Food, $6', 'Bus, $4'] })
  await extendPlanTo(page, '2026-12-21')
  await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
  await pressUpdate(page)
  await expect(page.getByText(`Plan: ${DAY_1} to ${DAY_14}.`, { exact: true })).toBeVisible()
  await expectEnd(page, END_14, '$0')
  await expect(page.getByText(FAMILY_37_OWED, { exact: true })).toBeVisible()
  await expectDays(page, 7, ['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
})

test('V5 $0 with $50 on an unavailable card, then $50 once a count replaces it', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await enterBalances(page, '0', '50', 'Not available')
  await review(page)
  await expect(usableRow(page)).toContainText('$0')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await expect(dayBox(page).locator('option:checked')).toHaveText(DAY_1)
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
  await expect(usableRow(page)).toContainText('$50')
  await expect(tray(page)).not.toContainText('does not include')
  await expectEnd(page, END_14, '$50')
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
  await expect(usableRow(page)).toContainText('$32')
  await expect(tray(page)).toContainText('does not include: card money, access not confirmed')
  await expectDays(page, 7, [
    '$32',
    '$22',
    '$12',
    '$2',
    `${MINUS}$8 short`,
    `${MINUS}$18 short`,
    `${MINUS}$28 short`,
    `${MINUS}$38 short`,
  ])
  await expectEnd(page, END_14, `${MINUS}$38 short`)
  await expect(rowOf(page, END_14)).toContainText('does not include: card money, access not confirmed')
  // A figure that leaves something out keeps the end figure first, with the first short day under it.
  await expect(rowOf(page, 'First short day: Day 11, Fri Dec 11')).toContainText('−$8 short')
  await expect(tray(page)).toContainText("Card access: I don't know")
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
  await expect(usableRow(page)).toContainText('$70')
  await expectEnd(page, END_14, '$0')
  const line =
    'does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed'
  await expect(rowOf(page, END_14)).toContainText(line)
  await tray(page).locator('summary').click()
  await expect(tray(page).locator('details')).toContainText('Contact')
  await expect(tray(page).locator('details')).toContainText('Family contribution')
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
  await expectDays(page, 7, ['$10', '$0', ...[10, 20, 30, 40, 50, 60].map((n) => `${MINUS}$${n} short`)])
  await expect(page.locator('[data-lead]')).toContainText(dayText(9).replace(/^Day \d+, /, ''))
  await expect(page.locator('[data-lead]')).toContainText(`Day 9, ${MINUS}$10 short`)
  await expect(tray(page)).not.toContainText('does not include')
})

test('V9 a still-owed cost counts on another plan day', async ({ page, a11y }) => {
  a11y.notApplicable('V9 repeats the screens that V7 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  await page.getByLabel('Day it counts for Family contribution', { exact: true }).selectOption({ label: dayText(10) })
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await expectDays(page, 7, [
    '$70',
    '$60',
    '$50',
    `${MINUS}$20 short`,
    `${MINUS}$30 short`,
    `${MINUS}$40 short`,
    `${MINUS}$50 short`,
    `${MINUS}$60 short`,
  ])
  await expect(page.locator('[data-lead]')).toContainText(dayText(10).replace(/^Day \d+, /, ''))
  await expect(page.locator('[data-lead]')).toContainText(`Day 10, ${MINUS}$20 short`)
})

test('V10 a still-owed cost counts on a day after the plan ends', async ({ page, a11y }) => {
  a11y.notApplicable('V10 repeats the screens that V7 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await count(page, { cash: '32', card: '38', access: 'Available' })
  await past(page, CONTACT, 'Paid')
  await past(page, FAMILY_60, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  await page
    .getByLabel('Day it counts for Family contribution', { exact: true })
    .selectOption({ label: 'A day after the plan ends' })
  await page.getByLabel('Date it counts for Family contribution', { exact: true }).fill('2026-12-20')
  await tick(page, ['Food, $6', 'Bus, $4'])
  await pressUpdate(page)
  await expectDays(page, 7, ['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
  await expect(page.getByRole('region', { name: 'How long it lasts', exact: true })).toContainText(RUNS_SHORT_DEC_15)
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
  await tray(page).locator('summary').click()
  await expect(tray(page).locator('details')).not.toContainText('Contact')
  await expectEnd(page, END_14, '$0')
})

test('V11 a cost that is part of a request cannot be taken off the list', async ({ page, a11y }) => {
  a11y.notApplicable('V11 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-01')
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  const labels = await radios(page, FAMILY_23).locator('label').allInnerTexts()
  expect(labels).toEqual(['Paid', 'Still owed', 'Not sure yet'])
  await expect(page.getByText('This payment is part of a request, so it cannot be taken off my list.')).toBeVisible()
})

test('V12 a withdrawal dated the day of the count is asked about every time', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await enterBalances(page, '40', '140', 'Available')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: DAY_1 })
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
  await review(page)
  await expect(usableRow(page)).toContainText('$180')
  await expectEnd(page, END_14, '$178')
  const withdrawal = 'Do the balances above already include the withdrawal of $100 on Day 1, Tue Dec 1?'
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
  await expect(usableRow(page)).toContainText('$178')
  await expectEnd(page, END_14, '$176')
  await press(page, 'Update from today')
  await tickReplace()
  await count(page, { cash: '140', card: '38', access: 'Available' })
  await expect(radios(page, withdrawal).getByRole('radio', { checked: true })).toHaveCount(0)
  await radio(page, withdrawal, 'Yes, already included').check()
  await pressUpdate(page)
  await expect(usableRow(page)).toContainText('$178')
  await expectEnd(page, END_14, '$178')
})

test('V13 a later withdrawal the new card line stops counting must be answered', async ({ page, a11y }) => {
  await openStart(page, '2026-12-01')
  await enterBalances(page, '40', '140', 'Available')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'Day 3, Thu Dec 3' })
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await review(page)
  await expect(usableRow(page)).toContainText('$180')
  await expectEnd(page, END_14, '$178')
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
  await expect(usableRow(page)).toContainText('$30')
  await expectEnd(page, END_14, '$30')
  await expect(tray(page)).toContainText(hint)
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
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'Day 3, Thu Dec 3' })
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await review(page)
  await openUpdate(page, '2026-12-02')
  await count(page, { cash: '30', card: '20', access: 'Not available' })
  const legend = 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?'
  await expect(radios(page, legend)).toBeVisible()
  await radio(page, legend, 'Take it off my list').check()
  // Choosing Available removes the group, and No card shows it again with nothing chosen.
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
  await expect(usableRow(page)).toContainText('$30')
  await expect(tray(page)).not.toContainText('Withdrawal on Day 3, Thu Dec 3 not counted')
})

test('V14 a day outside the plan: before the last count, after the end, and 21 days', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await dayBox(page).selectOption({ label: 'Another date' })
  await page.getByLabel('Date I counted this money', { exact: true }).fill('2026-11-30')
  await press(page, 'Update my money picture')
  await expect(summary(page)).toHaveText(ONE_THING)
  const before = `That day is before my last count, ${DAY_1}. Choose that day or a later one.`
  await expect(page.getByText(before, { exact: true })).toBeVisible()
  await expect(dayBox(page)).toBeFocused()
  await expect(main(page)).not.toContainText('2026-11-30')
  await page.getByLabel('Date I counted this money', { exact: true }).fill('2026-12-16')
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
  await expect(page.getByText(`Plan: ${DAY_1} to ${DAY_21}.`, { exact: true })).toBeVisible()
  await expect(tray(page)).toContainText(`Counted on ${dayText(16)}`)
  await expectDays(page, 16, ['$50', '$40', '$30', '$20', '$10', '$0'])
  await expect(page.getByRole('region', { name: 'How long it lasts', exact: true })).toContainText(
    '(Money runs short Tue Dec 22)',
  )
  await expectEnd(page, END_21, '$0')
  // Another day, past the longest plan.
  await press(page, 'Update from today')
  await dayBox(page).selectOption({ label: 'Another date' })
  await page.getByLabel('Date I counted this money', { exact: true }).fill('2027-05-30')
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
    'A next step: ask my employer how I will be paid and the first day I can use the money. A pay from before the day I count again is not added again. If a pay did not come, choose Change my costs, then under Pay I expect choose Remove expected pay or change its day.'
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
  await press(page, 'Back to start')
  await press(page, 'Try a fictional example')
  await press(page, "Load Renee's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Update from today')
  await expect(page.getByText(step, { exact: true })).toBeVisible()
  await expect(page.getByText('No expected pay is recorded.', { exact: true })).toBeVisible()
})

test('V16 the keyboard reaches every control in order, each with a focus ring', async ({ page, a11y }) => {
  a11y.notApplicable('V16 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  expect(await tabStops(page)).toEqual([
    'Day I counted this money',
    'Time I counted it (optional)',
    `No, keep my plan ending ${DAY_14}`,
    'Amount in dollars',
    "I don't know",
    'Amount in dollars',
    "I don't know",
    'No card',
    'Available',
    'Amount in dollars',
    "I don't know",
    'Count this money toward my plan',
    'Amount in dollars',
    "I don't know",
    'Count this money toward my plan',
    'Not sure yet',
    'Not sure yet',
    'Food, $6',
    'Bus, $4',
    'Update my money picture',
    'Change my costs',
    'Back to my money picture',
    'About and limits',
  ])
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('main button')].find(
      (element) => element.textContent === 'Update my money picture',
    )
    if (button instanceof HTMLElement) button.focus()
  })
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(usableRow(page)).toContainText('no figure yet')
})

test('V17 unreviewed typing survives Back and Forward and is gone after an update', async ({ page, a11y }) => {
  a11y.notApplicable('V17 repeats the screens that V1 checks')
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await amountIn(page, 'Cash').fill('32')
  await past(page, CONTACT, 'Paid')
  await page.goBack()
  await expect(heading(page, 'Will my money last?')).toBeVisible()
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
  await expect(tray(page)).toContainText(`Counted on ${dayText(9)}`)
  await expect(usableRow(page)).toContainText('$20')
  await expectDays(page, 9, ['$20', '$10', '$0', `${MINUS}$10 short`, `${MINUS}$20 short`, `${MINUS}$30 short`])
  await expect(page.locator('[data-lead]')).toContainText(dayText(12).replace(/^Day \d+, /, ''))
  await expect(page.locator('[data-lead]')).toContainText(`Day 12, ${MINUS}$10 short`)
})

/** Row V19's two prints: Dana updated as V1 updates her, without a request and with the agreed request. The page counts
 *  are null outside Chromium, the only browser with page.pdf. */
async function printAfterUpdate(page: Page): Promise<{ plain: number | null; agreed: number | null }> {
  await loadDana(page, '2026-12-07')
  await press(page, 'Update from today')
  await fillDay7(page, { cash: '32', family: FAMILY_60, costs: ['Food, $6', 'Bus, $4'] })
  await pressUpdate(page)
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  const plain = await writeSheet(page, 'artifacts/update-from-today/v19-no-request.pdf')
  await expectCountedSheet(page)
  if (plain !== null) expect(plain.pages.join(' ')).toContain(squash(`Counted on${DAY_7}`))
  // With the agreed request, and its box ticked as it starts.
  await loadDana(page, '2026-12-01')
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  await fillDay7(page, { cash: '32', family: FAMILY_23, costs: ['Food, $6', 'Bus, $4'] })
  await pressUpdate(page)
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  const boxes = page.getByRole('group', { name: 'What prints on my sheet' })
  await expect(boxes.getByRole('checkbox', { name: 'Requests and their terms', exact: true })).toBeChecked()
  await expect(
    boxes.getByRole('checkbox', { name: 'Facts for an official application (money on hand, not income)', exact: true }),
  ).not.toBeChecked()
  // Ticket 60: a session with a request starts with the code box unticked, so the cap holds for the sheet as it starts.
  await expect(boxes.getByRole('checkbox', { name: 'Code to continue later', exact: true })).not.toBeChecked()
  const agreed = await writeSheet(page, 'artifacts/update-from-today/v19-agreed.pdf')
  await expectCountedSheet(page)
  if (agreed !== null) expect(agreed.pages.join(' ')).toContain(squash(`Counted on${DAY_7}`))
  return { plain: plain?.count ?? null, agreed: agreed?.count ?? null }
}

// The owner accepted these caps on 2026-12-04: Dana's sheet after an update is at most 5 pages, and 6 with the agreed
// request. Each sheet shows the count of Day 7 and the 8 plan days, checked in printAfterUpdate.
test('V19 a sheet printed after an update keeps its page caps of 5 and 6', async ({ page, a11y }) => {
  a11y.notApplicable('V19 prints a sheet, which the week sheet suite checks on screen')
  const counts = await printAfterUpdate(page)
  if (counts.plain !== null) expect(counts.plain).toBeLessThanOrEqual(5)
  if (counts.agreed !== null) expect(counts.agreed).toBeLessThanOrEqual(6)
})

test('V20 no sideways scrolling in any state of the screen', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  await agreeDana37(page)
  await openUpdate(page, '2026-12-07')
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await extendPlanTo(page, '2026-12-21')
  expect(await overflow()).toBeLessThanOrEqual(0)
  await past(page, FAMILY_23, 'Still owed')
  await radio(page, 'When does Family contribution count?', 'On another day').check()
  expect(await overflow()).toBeLessThanOrEqual(0)
  await a11y.check('update/filled')
})

test('V21 the button is hidden in print and the picture keeps its 3 pages', async ({ page, a11y }) => {
  await loadDana(page, '2026-12-01')
  const button = page.getByRole('button', { name: 'Update from today', exact: true })
  await expect(button).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  // A hidden control has no role, so it is found by its text.
  expect(await notDisplayed(page.locator('button', { hasText: 'Update from today' }))).toBe(true)
  const written = await writePdf(page, 'artifacts/update-from-today/v21-picture.pdf')
  if (written !== null) expect(written.count).toBeLessThanOrEqual(3)
  await page.emulateMedia({ media: 'screen' })
  a11y.notApplicable('V21 measures print, and adds no screen state')
})
