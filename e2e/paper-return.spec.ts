// e2e/paper-return.spec.ts
// Browser suite paper-return: rows E, Q, R, F, K, A, L, B and P of ticket 27, including Renee's card bill rows
// (E3, E4, E5, E8, Q10 and R7), at 360 by 740 under the privacy guard and the accessibility fixture, with the clock
// fixed at 2026-12-01 noon and window.print stubbed.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter, writeReturnCount } from './support/entry-count.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { addCost, amountIn, press } from './support/typed-dana.ts'
import {
  E1,
  E11,
  E12,
  E2,
  E3,
  E4,
  E5,
  E8,
  E6,
  Q1,
  Q8,
  E1_NO_REQUEST,
  e9,
  openContinue,
  returnLinesOf,
  typeReturn,
  type ReturnSpec,
} from './support/typed-continue.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const SUMMARY_REBUILT = 'My figures are rebuilt from my sheet.'
const SUMMARY_UPDATED = 'My figures are updated.'
const PROMPT =
  "Compare these figures with the Check line on my sheet. If I typed the printed values unchanged, a difference means I mistyped a value. If I typed today's values, the figures can differ."
const NONE_INSIDE = 'none inside this plan'
const NONE_SHOWS = 'none shows yet, and these figures leave something out'
const CARD_LINE = 'does not include: card money, access not confirmed'
const E1_CHECK = `End of plan, Day 14, Mon Dec 14: $0. First short day: ${NONE_INSIDE}.`
const E1_REQUEST_VALUE =
  'Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)'
const CONTACT = 'Contact, $15, due Day 1, Tue Dec 1'
const FAMILY_Q = 'Family contribution, $60, due Day 5, Sat Dec 5'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const result = (page: Page) => page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })
const summary = (page: Page) => page.locator('main output')
const figures = (page: Page) => page.locator('dl')
const group = (page: Page, legend: string) => page.getByRole('radiogroup', { name: legend, exact: true })
const pick = (page: Page, legend: string, option: string) =>
  group(page, legend).getByRole('radio', { name: option, exact: true }).check()

async function stub(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function openStart(page: Page): Promise<void> {
  await stub(page)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

/** Types a sheet and presses Rebuild my figures. */
async function typeAndRebuild(page: Page, spec: ReturnSpec, counter = entryCounter()): Promise<void> {
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, counter, spec)
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
}

type Rows = { usable: string; endLabel: string; end: string; first: string }
async function expectRows(page: Page, rows: Rows, lines: { usable?: string; end?: string } = {}): Promise<void> {
  const list = figures(page).locator('> div')
  await expect(list.nth(0)).toContainText('Usable total')
  await expect(list.nth(0)).toContainText(rows.usable)
  await expect(list.nth(1)).toContainText(rows.endLabel)
  await expect(list.nth(1)).toContainText(rows.end)
  await expect(list.nth(2)).toContainText('First short day')
  await expect(list.nth(2)).toContainText(rows.first)
  if (lines.usable === undefined) await expect(list.nth(0)).not.toContainText('does not include')
  else await expect(list.nth(0)).toContainText(lines.usable)
  if (lines.end === undefined) await expect(list.nth(1)).not.toContainText('does not include')
  else await expect(list.nth(1)).toContainText(lines.end)
}

const END_LABEL = 'End of plan, Day 14, Mon Dec 14'

async function openPreview(page: Page): Promise<void> {
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
}

const checkLineOf = (page: Page) =>
  page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)
const valueOf = (lines: { number: string; label: string; value: string }[], label: string): string | undefined =>
  lines.find((line) => line.label === label)?.value

async function writePdf(page: Page, path: string): Promise<{ count: number; texts: string[] } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/paper-return', { recursive: true })
  writeFileSync(path, pdf)
  expect(statSync(path).size).toBeGreaterThan(0)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${count}` })
  return { count, texts: pdfPageTexts(pdf).map(squash) }
}

const withDialogs = new WeakSet<Page>()

/** A new document with new memory. The source bans (T4) allow no second browser context, so the page is loaded again:
 *  a leave prompt is accepted, and the app starts from nothing because it keeps nothing. */
async function freshLoad(page: Page): Promise<void> {
  if (!withDialogs.has(page)) {
    withDialogs.add(page)
    page.on('dialog', (dialog) => {
      void dialog.accept()
    })
  }
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

const storageOf = (page: Page) =>
  page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookie: document.cookie,
    databases: (await indexedDB.databases()).length,
  }))

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

/** The stops of Tab from the heading to About and limits, each with a visible focus ring. */
async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 instanceof HTMLElement) h1.focus()
  })
  const stops: string[] = []
  for (let step = 0; step < 60; step += 1) {
    await pressTab(page)
    const found = await page.evaluate(() => {
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || active === document.body) return null
      const labelled =
        active instanceof HTMLInputElement ||
        active instanceof HTMLSelectElement ||
        active instanceof HTMLTextAreaElement
          ? active.labels?.[0]?.textContent
          : active.textContent
      const style = getComputedStyle(active)
      // The ring is the focus outline itself: a shadow alone never counts, since a primary button carries one at rest.
      const ring =
        style.outlineStyle === 'solid' && style.outlineWidth === '3px' && style.outlineColor === 'rgb(29, 78, 216)'
      const date = active instanceof HTMLInputElement && active.type === 'date'
      return { text: (labelled ?? '').trim(), ring, date }
    })
    if (found === null) break
    expect(found.ring, `${found.text} has a focus ring`).toBe(true)
    // A date box has a stop for its month, day and year parts, and counts as one stop.
    if (stops.at(-1) !== found.text || !found.date) stops.push(found.text)
    if (found.text === 'Blank sheet to print') break
  }
  return stops
}

// ---------------------------------------------------------------------------------------------- the PRD states

test('E1 Dana agreed $37, Day 7 end, typed in a new context', async ({ page, a11y }) => {
  const counter = entryCounter()
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, counter, E1)
  await expect(page.getByText('The rest, $37, is paid on the later day.')).toBeVisible()
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expect(summary(page)).toHaveText(SUMMARY_REBUILT)
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await expect(page.getByText(PROMPT, { exact: true })).toBeVisible()
  // 32 field entries as ticket 27 measured, plus What kind of income and How often, which ticket 54 made required.
  expect(counter.count).toBe(34)
  expect(counter.count).toBeLessThanOrEqual(40)
  writeReturnCount(counter)
  await a11y.check('continue/filled')
})

test('E1b the picture, the sheet and the reprinted block', async ({ page, a11y }) => {
  a11y.notApplicable('E1b repeats the screens that E1, L1 and A1 check')
  await typeAndRebuild(page, E1)
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText('$0')
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page.locator('section[aria-labelledby="sheet-balances"]')).toContainText('$70')
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(NONE_INSIDE)
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(END_LABEL)
  const lines = await returnLinesOf(page)
  expect(lines.slice(2, 12).map((line) => `${line.number} ${line.label}`)).toEqual([
    '3 Balances counted on',
    '4 Cash',
    '5 Card',
    '6 Card access',
    '7 Withdrawal not yet in these balances',
    '8 Expected pay',
    '9 Food',
    '10 Bus',
    '11 Family contribution',
    '12 Request for line 11, Family contribution',
  ])
  expect(valueOf(lines, 'Balances counted on')).toBe('Day 7, Mon Dec 7')
  expect(valueOf(lines, 'Cash')).toBe('$32')
  expect(valueOf(lines, 'Card')).toBe('$38')
  expect(valueOf(lines, 'Card access')).toBe('Available')
  expect(valueOf(lines, 'Withdrawal not yet in these balances')).toBe('None')
  expect(valueOf(lines, 'Request for line 11, Family contribution')).toBe(E1_REQUEST_VALUE)
  await expect(checkLineOf(page)).toHaveText(E1_CHECK)
  const owed = page.locator('[data-sheet-section]', { hasText: 'Owed after the plan ends' })
  await expect(owed).toContainText('Family contribution')
  await expect(owed).toContainText('$37 on Tue Dec 15, 2026')
  const costs = await page.locator('[data-sheet-section]', { hasText: 'Money left at the end of each day' }).innerText()
  expect(costs).toMatch(/(^|\n)7\n\$70\n/)
  expect(costs).toMatch(/(^|\n)8\n\$60\n/)
  expect(costs).toMatch(/(^|\n)14\n\$0\n/)
})

test('E1c the printed block typed again after a new load gives the same rows and Check row', async ({ page, a11y }) => {
  a11y.notApplicable('E1c repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E1)
  await openPreview(page)
  const first = await returnLinesOf(page)
  const firstCheck = await checkLineOf(page).innerText()
  await freshLoad(page)
  expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
  await openContinue(page)
  await expect(LINE1(page)).toHaveValue('')
  await typeReturn(page, entryCounter(), E1)
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await openPreview(page)
  expect(await returnLinesOf(page)).toEqual(first)
  expect(await checkLineOf(page).innerText()).toBe(firstCheck)
  expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
})

test('E2 mid-day Day 7 gives $74 and the same end', async ({ page, a11y }) => {
  a11y.notApplicable('E2 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E2)
  await expectRows(page, { usable: '$74', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await openPreview(page)
  await expect(checkLineOf(page)).toHaveText(E1_CHECK)
  const costs = await page.locator('[data-sheet-section]', { hasText: 'Money left at the end of each day' }).innerText()
  expect(costs).toMatch(/(^|\n)7\n\$70\n/)
  expect(costs).toMatch(/(^|\n)8\n\$60\n/)
  expect(costs).toMatch(/(^|\n)14\n\$0\n/)
})

test('E6 card access I do not know leaves card money out', async ({ page, a11y }) => {
  a11y.notApplicable('E6 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E6)
  await expectRows(
    page,
    {
      usable: '$32',
      endLabel: END_LABEL,
      end: `${MINUS}$38 short`,
      first: `Day 11, Fri Dec 11, ${MINUS}$8 short (does not include: ${CARD_LINE.replace('does not include: ', '')})`,
    },
    { usable: CARD_LINE, end: CARD_LINE },
  )
})

test('E7 nothing is stored, no file is read, and the forecast is rebuilt from typed values alone', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('E7 repeats the screens that E1 and A1 check')
  await openStart(page)
  expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
  await openContinue(page)
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  await typeReturn(page, entryCounter(), E1)
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
  await press(page, 'Change my values')
  await expect(page.getByLabel('Line 1: Plan start, Day 1', { exact: true })).toBeFocused()
  await amountIn(page, 'Line 4: Cash').fill('33')
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expectRows(page, { usable: '$71', endLabel: END_LABEL, end: '$1', first: NONE_INSIDE })
})

for (const [access, expected] of [
  ['Available', { usable: '$50', end: '$50', first: NONE_INSIDE, lines: false }],
  ['Not available', { usable: '$0', end: '$0', first: NONE_INSIDE, lines: false }],
  ["I don't know", { usable: '$0', end: '$0', first: NONE_SHOWS, lines: true }],
] as const) {
  test(`E9 card access ${access} is kept as typed`, async ({ page, a11y }) => {
    a11y.notApplicable('E9 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, e9(access))
    const endLabel = 'End of plan, Day 14, Mon Dec 14'
    await expectRows(
      page,
      { usable: expected.usable, endLabel, end: expected.end, first: expected.first },
      expected.lines ? { usable: CARD_LINE, end: CARD_LINE } : {},
    )
    await openPreview(page)
    expect(valueOf(await returnLinesOf(page), 'Card access')).toBe(access)
  })
}

test('E10 today values after a new load count the card once', async ({ page, a11y }) => {
  a11y.notApplicable('E10 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, e9('Not available'))
  await expectRows(page, { usable: '$0', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await freshLoad(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), { ...e9('Available'), cash: '50', card: '0' })
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expectRows(page, { usable: '$50', endLabel: END_LABEL, end: '$50', first: NONE_INSIDE })
})

test('E11 a plan of 21 days shows its end and the later day from the list', async ({ page, a11y }) => {
  a11y.notApplicable('E11 repeats the screens that E1 and A1 check')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), E11)
  await expect(page.getByText('Plan end: Day 21, Mon Dec 21', { exact: true })).toBeVisible()
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expectRows(page, {
    usable: '$70',
    endLabel: 'End of plan, Day 21, Mon Dec 21',
    end: `${MINUS}$107 short`,
    first: `Day 15, Tue Dec 15, ${MINUS}$47 short`,
  })
})

test('E12 a Food line split at a paid day is partial and the note says so', async ({ page, a11y }) => {
  a11y.notApplicable('E12 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E12)
  await expectRows(
    page,
    { usable: '$100', endLabel: END_LABEL, end: '$100', first: NONE_SHOWS },
    { end: 'does not include: Food, amount not known; Food, amount not known' },
  )
  await expect(
    page.getByText(
      'My sheet has more than one line named Food. A name repeated in a "does not include" line can be one cost that my sheet split at a day it was paid.',
      { exact: true },
    ),
  ).toBeVisible()
})

// Renee's rows with the card bill request block (E3, E4, E5, E8 and Q10).
async function expectDayFigures(page: Page, days: [number, string][]): Promise<void> {
  const costs = await page.locator('[data-sheet-section]', { hasText: 'Money left at the end of each day' }).innerText()
  // A day's cell reads its date, then any one-off costs of the day (a label and an amount, a line each), then the figure.
  const oneOffs = `(?:[^\\n]+ ${MINUS}\\$[\\d,.]+\\n)*`
  for (const [dayNumber, figure] of days)
    expect(costs).toMatch(new RegExp(`(^|\\n)${dayNumber}\\n${oneOffs}${figure}\\n`))
}

test('E3 Renee confirmed $15 payment, Day 9 return, rebuilds and reprints with neither Day 9 minimum charged again', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('E3 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E3)
  await expect(summary(page)).toHaveText(SUMMARY_REBUILT)
  await expectRows(page, {
    usable: '$45',
    endLabel: END_LABEL,
    end: `${MINUS}$5 short`,
    first: `Day 14, Mon Dec 14, ${MINUS}$5 short`,
  })
  await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toHaveCount(0)
  await openPreview(page)
  await expectDayFigures(page, [
    [10, '\\$35'],
    [11, '\\$25'],
    [12, '\\$15'],
    [13, '\\$5'],
    [14, `${MINUS}\\$5 short`],
  ])
  const lines = await returnLinesOf(page)
  const cardLine = lines.find((line) => line.label === 'Card bill request for line 10, Credit card minimum')
  expect(cardLine?.number).toBe('11')
  expect(cardLine?.value).toContain('Status: [CONFIRMED]')
  expect(cardLine?.value).toContain('Confirmed payment, and paid or not: $15 (paid)')
  expect(cardLine?.value).toContain('Confirmed from day: Day 9, Wed Dec 9')
  expect(cardLine?.value).toContain('Confirmed through day: Day 9, Wed Dec 9')
  expect(cardLine?.value).toContain('Confirmed on: Day 2, Wed Dec 2')
  await expect(checkLineOf(page)).toHaveText(
    `End of plan, Day 14, Mon Dec 14: ${MINUS}$5 short. First short day: Day 14, Mon Dec 14, ${MINUS}$5 short.`,
  )
  // Row P1: E3's reprint with the Requests box ticked is at most 5 pages.
  await expect(page.getByRole('checkbox', { name: 'Requests and their terms', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Code to continue later', exact: true })).not.toBeChecked()
  const pdf = await writePdf(page, 'artifacts/paper-return/e3-renee-day9-reprint.pdf')
  if (pdf !== null) {
    expect(pdf.count).toBeLessThanOrEqual(5)
    expect(pdf.texts.join('')).toContain(squash('Card bill request for line 10, Credit card minimum'))
  }
})

test('E4 Renee pending sheet typed unchanged from Day 1 preserves pending card bill line and Day 9 $20', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('E4 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E4)
  await expectRows(page, {
    usable: '$150',
    endLabel: END_LABEL,
    end: `${MINUS}$30 short`,
    first: `Day 12, Sat Dec 12, ${MINUS}$10 short`,
  })
  await openPreview(page)
  await expectDayFigures(page, [
    [9, '\\$20'],
    [13, `${MINUS}\\$20 short`],
    [14, `${MINUS}\\$30 short`],
  ])
  const lines = await returnLinesOf(page)
  const cardLine = lines.find((line) => line.label === 'Card bill request for line 10, Credit card minimum')
  expect(cardLine?.number).toBe('11')
  expect(cardLine?.value).toContain('Status: [PENDING]')
  expect(cardLine?.value).toContain('Confirmed payment, and paid or not: None (not paid)')
  expect(cardLine?.value).not.toContain('[CONFIRMED]')
})

test('E5 Renee confirmed sheet typed unchanged from Day 1 gives Day 9 $45, Day 13 $5 and Day 14 -$5 short', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('E5 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E5)
  await expectRows(page, {
    usable: '$150',
    endLabel: END_LABEL,
    end: `${MINUS}$5 short`,
    first: `Day 14, Mon Dec 14, ${MINUS}$5 short`,
  })
  await openPreview(page)
  await expectDayFigures(page, [
    [9, '\\$45'],
    [13, '\\$5'],
    [14, `${MINUS}\\$5 short`],
  ])
  const lines = await returnLinesOf(page)
  const cardLine = lines.find((line) => line.label === 'Card bill request for line 10, Credit card minimum')
  expect(cardLine?.number).toBe('11')
  expect(cardLine?.value).toContain('Status: [CONFIRMED]')
  expect(cardLine?.value).toContain('Confirmed payment, and paid or not: $15 (not paid)')
  await expect(checkLineOf(page)).toHaveText(
    `End of plan, Day 14, Mon Dec 14: ${MINUS}$5 short. First short day: Day 14, Mon Dec 14, ${MINUS}$5 short.`,
  )
})

test('E8 today values on Renee sheet differ from E4 and the prompt is the same', async ({ page, a11y }) => {
  a11y.notApplicable('E8 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E8)
  await expectRows(page, {
    usable: '$55',
    endLabel: END_LABEL,
    end: `${MINUS}$35 short`,
    first: `Day 11, Fri Dec 11, ${MINUS}$5 short`,
  })
  await expect(page.getByText(PROMPT, { exact: true })).toBeVisible()
  await openPreview(page)
  await expectDayFigures(page, [
    [9, '\\$15'],
    [10, '\\$5'],
    [11, `${MINUS}\\$5 short`],
    [14, `${MINUS}\\$35 short`],
  ])
})

test('Q10 a cost on the counted-on day gets no question and applies on that day', async ({ page, a11y }) => {
  a11y.notApplicable('Q10 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E8)
  await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toHaveCount(0)
  await expect(page.getByRole('radiogroup')).toHaveCount(0)
  await expectRows(page, {
    usable: '$55',
    endLabel: END_LABEL,
    end: `${MINUS}$35 short`,
    first: `Day 11, Fri Dec 11, ${MINUS}$5 short`,
  })
})

// ---------------------------------------------------------------------------------------------- the costs asked about

const questionGroup = (page: Page, legend: string) => group(page, legend)

async function answer(page: Page, legend: string, option: string): Promise<void> {
  await pick(page, legend, option)
  await expect(summary(page)).toHaveText(SUMMARY_UPDATED)
}

const Q1_LINE =
  'does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed'
const FAMILY_LINE_Q = 'does not include: Family contribution, due before the count, not marked paid or still owed'

test('Q1 two costs from before the day I counted are asked about', async ({ page, a11y }) => {
  await typeAndRebuild(page, Q1)
  await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toBeVisible()
  for (const legend of [CONTACT, FAMILY_Q]) {
    const asked = questionGroup(page, legend)
    await expect(asked.getByRole('radio', { name: 'Paid', exact: true })).not.toBeChecked()
    await expect(asked.getByRole('radio', { name: 'Still owed', exact: true })).not.toBeChecked()
    await expect(asked.getByRole('radio', { name: 'Drop it from my plan', exact: true })).not.toBeChecked()
  }
  // A cost that could carry a request, with no request block on the sheet, is asked about.
  await expect(questionGroup(page, FAMILY_Q)).toContainText('Request for line 12')
  await expect(questionGroup(page, CONTACT)).toContainText('Request for line 11')
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_SHOWS }, { end: Q1_LINE })
  await a11y.check('continue/partial')
})

async function answerQ1(page: Page, family: { option: string; on?: string; after?: string } | null): Promise<void> {
  await typeAndRebuild(page, Q1)
  await answer(page, CONTACT, 'Paid')
  if (family === null) return
  await answer(page, FAMILY_Q, family.option)
  if (family.on !== undefined) {
    await page.getByLabel('Counts on', { exact: true }).selectOption({ label: family.on })
    await expect(summary(page)).toHaveText(SUMMARY_UPDATED)
  }
  if (family.after !== undefined) {
    await page.getByLabel('Counts on', { exact: true }).selectOption({ label: 'A date after the plan ends' })
    await page.getByLabel('Date it counts on', { exact: true }).fill(family.after)
    await expect(summary(page)).toHaveText(SUMMARY_UPDATED)
  }
}

test('Q1b a request left off the paper is asked about even when Family contribution was retyped as Everyday', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('Q1b repeats the screen that Q1 checks')
  await typeAndRebuild(page, E1_NO_REQUEST)
  const asked = questionGroup(page, FAMILY_Q)
  await expect(asked).toContainText('Request for line 11')
  await expect(asked.getByRole('radio', { name: 'Drop it from my plan', exact: true })).toBeVisible()
})

test('Q2 both paid leaves no line and no short day', async ({ page, a11y }) => {
  a11y.notApplicable('Q2 repeats the screen that Q1 checks')
  await answerQ1(page, { option: 'Paid' })
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await openPreview(page)
  const lines = await returnLinesOf(page)
  expect(lines.slice(8).map((line) => line.label)).toEqual(['Food', 'Bus'])
})

test('Q3 still owed counts on the day I counted', async ({ page, a11y }) => {
  a11y.notApplicable('Q3 repeats the screen that Q1 checks')
  await answerQ1(page, { option: 'Still owed' })
  await expectRows(page, {
    usable: '$70',
    endLabel: END_LABEL,
    end: `${MINUS}$60 short`,
    first: `Day 9, Wed Dec 9, ${MINUS}$10 short`,
  })
  await openPreview(page)
  const family = valueOf(await returnLinesOf(page), 'Family contribution') ?? ''
  expect(family.endsWith('Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7')).toBe(true)
})

test('Q4 still owed from Day 10', async ({ page, a11y }) => {
  a11y.notApplicable('Q4 repeats the screen that Q1 checks')
  await answerQ1(page, { option: 'Still owed', on: 'Day 10, Thu Dec 10' })
  await expectRows(page, {
    usable: '$70',
    endLabel: END_LABEL,
    end: `${MINUS}$60 short`,
    first: `Day 10, Thu Dec 10, ${MINUS}$20 short`,
  })
})

test('Q5 still owed after the plan ends is not in the end figure', async ({ page, a11y }) => {
  a11y.notApplicable('Q5 repeats the screen that Q1 checks')
  await answerQ1(page, { option: 'Still owed', after: '2026-12-20' })
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await openPreview(page)
  const owed = page.locator('[data-sheet-section]', { hasText: 'Owed after the plan ends' })
  await expect(owed).toContainText('Family contribution')
  await expect(owed).toContainText('$60 on Sun Dec 20, 2026')
})

test('Q6 Drop removes the cost, and the answers rebuild the session each time', async ({ page, a11y }) => {
  a11y.notApplicable('Q6 repeats the screen that Q1 checks')
  await answerQ1(page, { option: 'Paid' })
  await answer(page, FAMILY_Q, 'Drop it from my plan')
  await answer(page, FAMILY_Q, 'Paid')
  await answer(page, FAMILY_Q, 'Drop it from my plan')
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
  await openPreview(page)
  expect((await returnLinesOf(page)).slice(8).map((line) => line.label)).toEqual(['Food', 'Bus'])
})

test('Q7 an unanswered cost stays out of the figures with its line, and the Check row says so', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('Q7 repeats the screen that Q1 checks')
  await answerQ1(page, null)
  await expectRows(
    page,
    { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_SHOWS },
    { end: Q1_LINE.replace('Contact, due before the count, not marked paid or still owed; ', '') },
  )
  await openPreview(page)
  await expect(checkLineOf(page)).toHaveText(
    `End of plan, Day 14, Mon Dec 14: $0 (${FAMILY_LINE_Q}). First short day: ${NONE_SHOWS}.`,
  )
})

test('Q8 a request with its first part not paid asks, and Drop is not offered', async ({ page, a11y }) => {
  a11y.notApplicable('Q8 repeats the screen that Q1 checks')
  await typeAndRebuild(page, Q8)
  const legend = 'Family contribution, $23, due Day 5, Sat Dec 5'
  const asked = questionGroup(page, legend)
  await expect(asked.getByRole('radio', { name: 'Paid', exact: true })).toBeVisible()
  await expect(asked.getByRole('radio', { name: 'Still owed', exact: true })).toBeVisible()
  await expect(asked.getByRole('radio', { name: 'Drop it from my plan', exact: true })).toHaveCount(0)
  await expect(asked).not.toContainText('Request for line')
  await answer(page, legend, 'Still owed')
  await expectRows(page, {
    usable: '$70',
    endLabel: END_LABEL,
    end: `${MINUS}$23 short`,
    first: `Day 12, Sat Dec 12, ${MINUS}$3 short`,
  })
  await openPreview(page)
  const owed = page.locator('[data-sheet-section]', { hasText: 'Owed after the plan ends' })
  await expect(owed).toContainText('$37 on Tue Dec 15, 2026')
})

test('Q9 the same request answered Paid gives the end figure of E1', async ({ page, a11y }) => {
  a11y.notApplicable('Q9 repeats the screen that Q1 checks')
  await typeAndRebuild(page, Q8)
  await answer(page, 'Family contribution, $23, due Day 5, Sat Dec 5', 'Paid')
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
})

// ---------------------------------------------------------------------------------------------- errors and rules

const LINE1 = (page: Page) => page.getByLabel('Line 1: Plan start, Day 1', { exact: true })
const LINE3 = (page: Page) => page.getByLabel('Line 3: Balances counted on', { exact: true })
const FOUR = '4 things to fix. Nothing is kept yet.'
const MSG_CASH = "Enter the amount for line 4, or choose I don't know."
const MSG_CARD = "Enter the amount for line 5, or choose I don't know or No card."
const MSG_ACCESS = 'Choose what line 6 says.'

test('R1 Rebuild on the empty form stores nothing and shows four errors', async ({ page, a11y }) => {
  await openStart(page)
  await openContinue(page)
  await press(page, 'Rebuild my figures')
  for (const message of ['Enter the date for Day 1.', MSG_CASH, MSG_CARD, MSG_ACCESS]) {
    await expect(page.getByText(message, { exact: true })).toBeVisible()
  }
  await expect(page.getByText('Choose the day for line 3.', { exact: true })).toHaveCount(0)
  await expect(summary(page)).toHaveText(FOUR)
  await expect(LINE1(page)).toBeFocused()
  await expect(page.getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
  await a11y.check('continue/error')
})

test('R2 with Line 1 filled the Line 3 error shows and focus goes to the Line 3 box', async ({ page, a11y }) => {
  a11y.notApplicable('R2 repeats the screen that R1 checks')
  await openStart(page)
  await openContinue(page)
  await press(page, 'Rebuild my figures')
  await LINE1(page).fill('2026-12-01')
  await press(page, 'Rebuild my figures')
  for (const message of ['Choose the day for line 3.', MSG_CASH, MSG_CARD, MSG_ACCESS]) {
    await expect(page.getByText(message, { exact: true })).toBeVisible()
  }
  await expect(page.getByText('Enter the date for Day 1.', { exact: true })).toHaveCount(0)
  await expect(summary(page)).toHaveText(FOUR)
  await expect(LINE3(page)).toBeFocused()
})

test('R3 the parse messages show beside their boxes', async ({ page, a11y }) => {
  a11y.notApplicable('R3 repeats the screen that R1 checks')
  await openStart(page)
  await openContinue(page)
  await LINE1(page).fill('2026-12-01')
  await LINE3(page).selectOption({ label: 'Day 7, Mon Dec 7' })
  await amountIn(page, 'Line 4: Cash').fill('abc')
  await amountIn(page, 'Line 5: Card').fill('1.234')
  await pick(page, 'Line 6: Card access', 'Available')
  await press(page, 'Rebuild my figures')
  await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.', { exact: true })).toBeVisible()
  await expect(page.getByText('Use no more than two digits after the point.', { exact: true })).toBeVisible()
  await expect(summary(page)).toHaveText('2 things to fix. Nothing is kept yet.')
})

test('R4 a request whose cost row was removed stays, and Rebuild works again once the cost is back', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('R4 repeats the screens that R1 and E1 check')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), E1)
  await press(page, 'Close this cost')
  await press(page, 'Remove Family contribution')
  await press(page, 'Rebuild my figures')
  const block = page.getByRole('group', { name: 'Request to move a payment', exact: true })
  await expect(block).toBeVisible()
  await expect(block.getByText('Choose the cost line for this request.', { exact: true })).toBeVisible()
  await expect(block.getByText(/^No cost line can have this request yet/)).toBeVisible()
  await expect(block.getByRole('button', { name: 'Remove this request', exact: true })).toBeFocused()
  await addCost(page, entryCounter(), {
    label: 'Family contribution',
    amount: '60',
    day: 'Day 5, Sat Dec 5',
    permitted: 'Cash only',
    kind: 'Household payment I choose to make',
  })
  await pick(page, 'Which cost line is it for?', 'Line 11: Family contribution')
  await pick(page, 'How was it proposed?', 'Part on the original day, the rest later')
  await amountIn(page, 'Amount paid on the original day').fill('23')
  await block.getByLabel('Later day', { exact: true }).selectOption({ label: 'A date after the plan ends' })
  await block.getByLabel('Date of the later payment', { exact: true }).fill('2026-12-15')
  await group(page, 'Paid or not: $23 on Day 5, Sat Dec 5').getByRole('radio', { name: 'Paid', exact: true }).check()
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
})

test('R5 a request block reports only the boxes it shows', async ({ page, a11y }) => {
  a11y.notApplicable('R5 repeats the screen that R1 checks')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), { ...E1, timing: [] })
  await press(page, 'Add a request to move a payment')
  await press(page, 'Rebuild my figures')
  await expect(page.getByText('Choose the cost line for this request.', { exact: true })).toBeVisible()
  await expect(summary(page)).toHaveText('1 thing to fix. Nothing is kept yet.')
  await expect(page.getByText('Choose the status on my sheet.', { exact: true })).toHaveCount(0)
  await pick(page, 'Which cost line is it for?', 'Line 11: Family contribution')
  await press(page, 'Rebuild my figures')
  await expect(page.getByText('Choose the status on my sheet.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose how it was proposed.', { exact: true })).toBeVisible()
  await expect(summary(page)).toHaveText('2 things to fix. Nothing is kept yet.')
  await pick(page, 'Status on my sheet', '[AGREED TO SOMETHING DIFFERENT] They agreed to something different')
  await pick(page, 'How was it proposed?', 'Part on the original day, the rest later')
  await press(page, 'Rebuild my figures')
  for (const message of [
    'Enter the amount paid on the original day.',
    'Choose the later day.',
    'Choose how part of it was agreed.',
  ]) {
    await expect(page.getByText(message, { exact: true })).toBeVisible()
  }
  await expect(summary(page)).toHaveText('3 things to fix. Nothing is kept yet.')
  await pick(page, 'How was part of it agreed?', 'Part on the original day, the rest later')
  await press(page, 'Rebuild my figures')
  for (const message of ['Enter the agreed amount paid on the original day.', 'Choose the agreed later day.']) {
    await expect(page.getByText(message, { exact: true })).toBeVisible()
  }
  await expect(summary(page)).toHaveText('4 things to fix. Nothing is kept yet.')
})

test('R7 card bill block errors, confirmed day visibility, blanking reset, extras cap and cost removal', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  // No eligible cost yet: Add a card bill request shows its line and focuses it.
  await press(page, 'Add a card bill request')
  const noCardMsg = page.getByText(
    "No cost line can have this request yet. It needs a cost of kind Credit card minimum, from the card's issuer, on one day.",
    { exact: true },
  )
  await expect(noCardMsg).toBeVisible()
  await expect(noCardMsg).toBeFocused()

  await typeReturn(page, entryCounter(), { ...E4, hardship: undefined })
  await press(page, 'Add a card bill request')
  // Hidden while a block exists.
  await expect(page.getByRole('button', { name: 'Add a card bill request', exact: true })).toHaveCount(0)
  const block = page.getByRole('group', { name: 'Card bill request', exact: true })
  await block
    .getByRole('radiogroup', { name: 'Which cost line is the card bill?', exact: true })
    .getByRole('radio', { name: 'Line 10: Credit card minimum', exact: true })
    .check()
  await block
    .getByRole('radiogroup', { name: 'Status on my sheet', exact: true })
    .getByRole('radio', { name: '[CONFIRMED] The issuer confirmed the payment and its dates.', exact: true })
    .check()
  await block.getByRole('group', { name: 'Proposed payment', exact: true }).getByLabel('Amount in dollars').fill('15')
  await expect(block.getByLabel('Confirmed from day', { exact: true })).toHaveCount(0)
  await press(page, 'Rebuild my figures')
  await expect(block.getByText('Enter the confirmed payment for this status.', { exact: true })).toBeVisible()

  const paymentBox = block
    .getByRole('group', { name: 'Confirmed payment', exact: true })
    .getByLabel('Amount in dollars')
  await paymentBox.fill('15')
  const fromDay = block.getByLabel('Confirmed from day', { exact: true })
  const throughDay = block.getByLabel('Confirmed through day', { exact: true })
  const onDay = block.getByLabel('Confirmed on', { exact: true })
  await expect(fromDay).toBeVisible()
  await expect(throughDay).toBeVisible()
  await expect(onDay).toBeVisible()
  await press(page, 'Rebuild my figures')
  await expect(block.getByText('Choose the day the confirmed payment starts.', { exact: true })).toBeVisible()

  await fromDay.selectOption({ label: 'Day 10, Thu Dec 10' })
  await throughDay.selectOption({ label: 'Day 9, Wed Dec 9' })
  await onDay.selectOption({ label: 'Day 2, Wed Dec 2' })
  await press(page, 'Rebuild my figures')
  await expect(block.getByText('The last day is before the first day.', { exact: true })).toBeVisible()

  // Blanking confirmed payment hides the three day boxes and resets them to Choose a day.
  await paymentBox.fill('')
  await expect(fromDay).toHaveCount(0)
  await paymentBox.fill('15')
  await expect(fromDay).toHaveValue('none')
  await expect(throughDay).toHaveValue('none')
  await expect(onDay).toHaveValue('none')

  // Extras cap at 2 and removing one brings the add button back.
  await press(page, 'Add a fee or catch-up amount')
  await press(page, 'Add a fee or catch-up amount')
  await expect(block.getByRole('button', { name: 'Add a fee or catch-up amount', exact: true })).toHaveCount(0)
  await press(page, 'Rebuild my figures')
  await a11y.check('continue/error')
  await block.getByRole('button', { name: 'Remove this fee or catch-up amount, 2 of 2', exact: true }).click()
  await expect(block.getByRole('button', { name: 'Add a fee or catch-up amount', exact: true })).toBeVisible()

  // Removing the card minimum keeps the block and moves focus to Remove this request on Rebuild.
  await press(page, 'Close this cost')
  await press(page, 'Remove Credit card minimum')
  await press(page, 'Rebuild my figures')
  await expect(block.getByText('Choose the cost line for this request.', { exact: true })).toBeVisible()
  await expect(block.getByRole('button', { name: 'Remove this request', exact: true })).toBeFocused()
})

test('R8 a still owed day before the count and a counts on day before it', async ({ page, a11y }) => {
  a11y.notApplicable('R8 repeats the screen that R1 checks')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), {
    ...E1,
    timing: [],
    owed: [{ cost: 'Line 11: Family contribution', due: 'Day 9, Wed Dec 9', after: '2026-12-06' }],
  })
  await press(page, 'Rebuild my figures')
  await expect(page.getByText('Choose a day before the day I counted.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the day I counted, or a later day.', { exact: true })).toBeVisible()
  await expect(summary(page)).toHaveText('2 things to fix. Nothing is kept yet.')
})

test('R9 a withdrawal needs a card that can be used', async ({ page, a11y }) => {
  a11y.notApplicable('R9 repeats the screen that R1 checks')
  await openStart(page)
  await openContinue(page)
  await LINE1(page).fill('2026-12-01')
  await LINE3(page).selectOption({ label: 'Day 7, Mon Dec 7' })
  await amountIn(page, 'Line 4: Cash').fill('32')
  await page
    .getByRole('group', { name: 'Line 5: Card', exact: true })
    .getByRole('checkbox', { name: 'No card' })
    .check()
  await press(page, 'Add a withdrawal')
  const row = page.getByRole('group', { name: 'Withdrawal', exact: true })
  await row.getByLabel('Day of the withdrawal', { exact: true }).selectOption({ label: 'Day 7, Mon Dec 7' })
  await amountIn(page, 'Cash I received').fill('20')
  await amountIn(page, 'Fee').fill('2')
  await press(page, 'Rebuild my figures')
  await expect(row.getByText('A withdrawal needs a card. The card line says No card.', { exact: true })).toBeVisible()
  await page
    .getByRole('group', { name: 'Line 5: Card', exact: true })
    .getByRole('checkbox', { name: 'No card' })
    .uncheck()
  await amountIn(page, 'Line 5: Card').fill('38')
  await pick(page, 'Line 6: Card access', 'Not available')
  await press(page, 'Rebuild my figures')
  await expect(
    row.getByText('A withdrawal needs a card that can be used. Card access is not marked Available.', { exact: true }),
  ).toBeVisible()
})

test('R10 a new Day 1 clears the days that fall outside the plan and keeps a typed date', async ({ page, a11y }) => {
  a11y.notApplicable('R10 repeats the screen that R1 checks')
  await openStart(page)
  await openContinue(page)
  await LINE1(page).fill('2026-12-01')
  await LINE3(page).selectOption({ label: 'Day 9, Wed Dec 9' })
  const counter = entryCounter()
  await addCost(page, counter, { label: 'Phone', amount: '10', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Rent', amount: '20', after: '2026-12-30', permitted: 'Cash only' })
  await LINE1(page).fill('2026-12-20')
  await expect(LINE3(page)).toHaveValue('none')
  await press(page, 'Change Phone')
  await expect(page.getByLabel('Day', { exact: true })).toHaveValue('none')
  await press(page, 'Close this cost')
  await press(page, 'Change Rent')
  await expect(page.getByLabel('Date', { exact: true })).toHaveValue('2026-12-30')
})

// ---------------------------------------------------------------------------------------------- the draft, the store and the leave rules

test('F1 typed values survive Back to start and return, and nothing was stored', async ({ page, a11y }) => {
  a11y.notApplicable('F1 repeats the screen that A1 checks')
  await openStart(page)
  await openContinue(page)
  await LINE1(page).fill('2026-12-01')
  await amountIn(page, 'Line 4: Cash').fill('32')
  await addCost(page, entryCounter(), { label: 'Food', amount: '6', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
  await press(page, 'Back to start')
  // Security audit PS-03: an unsaved draft shows Clear my work in the foot, while no session has been stored (no Calendar tab).
  await expect(page.getByRole('button', { name: 'Clear my work' })).toHaveCount(1)
  await expect(
    page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Calendar', exact: true }),
  ).toHaveCount(0)
  await openContinue(page)
  await expect(LINE1(page)).toHaveValue('2026-12-01')
  await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('32')
  await expect(page.getByText('Line 9: Food', { exact: true })).toBeVisible()
})

test('F2 a pagehide and a restoring pageshow drop the typing', async ({ page, a11y }) => {
  a11y.notApplicable('F2 repeats the screen that A1 checks')
  await openStart(page)
  await openContinue(page)
  await LINE1(page).fill('2026-12-01')
  await amountIn(page, 'Line 4: Cash').fill('32')
  await press(page, 'Back to start')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openContinue(page)
  await expect(LINE1(page)).toHaveValue('')
  await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('')
})

test('F3 the leave prompt stays off for typing and comes on after a rebuild', async ({ page, a11y }) => {
  a11y.notApplicable('F3 repeats the screen that A1 checks')
  const prevented = () =>
    page.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    })
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), E1)
  expect(await prevented()).toBe(false)
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  expect(await prevented()).toBe(true)
})

test('F4 a loaded example blocks the screen until Clear my work', async ({ page, a11y }) => {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Back to start')
  await openContinue(page)
  await expect(
    page.getByText(
      'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await expect(page.locator('main').getByRole('button')).toHaveText(['Clear my work', 'Back to start'])
  await expect(LINE1(page)).toHaveCount(0)
  await a11y.check('continue/fictional')
  await page.locator('main').getByRole('button', { name: 'Clear my work' }).click()
  await expect(heading(page, 'Clear my work')).toBeFocused()
})

test('F5 a rebuilt sheet comes back as its draft, and a second Rebuild leaves one set of costs', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F5 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E1)
  await press(page, 'Change my values')
  await press(page, 'Back to start')
  await openContinue(page)
  await expect(LINE1(page)).toHaveValue('2026-12-01')
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await openPreview(page)
  expect(await returnLinesOf(page)).toHaveLength(12)
})

test('F6 a session changed on the Enter screen blocks the screen', async ({ page, a11y }) => {
  a11y.notApplicable('F6 repeats the screen that F4 checks')
  await typeAndRebuild(page, E1)
  await press(page, 'Show my money picture')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await press(page, 'Change Food')
  await page.getByLabel('What it is', { exact: true }).fill('Groceries')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Back to start')
  await openContinue(page)
  await expect(
    page.getByText(
      'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await expect(LINE1(page)).toHaveCount(0)
})

test('F7 Change my values brings the typed values back and a new Rebuild asks the questions again', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F7 repeats the screen that Q1 checks')
  await typeAndRebuild(page, Q1)
  await answer(page, CONTACT, 'Paid')
  await press(page, 'Change my values')
  await expect(LINE1(page)).toHaveValue('2026-12-01')
  await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('32')
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
  await expect(group(page, CONTACT).getByRole('radio', { name: 'Paid', exact: true })).not.toBeChecked()
  await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_SHOWS }, { end: Q1_LINE })
})

test('F9 clearing from the foot drops the held draft with the session', async ({ page, a11y }) => {
  a11y.notApplicable('F9 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E1)
  await press(page, 'Change my values')
  await press(page, 'Clear my work')
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await press(page, 'Back to start')
  await openContinue(page)
  await expect(LINE1(page)).toHaveValue('')
  await expect(page.locator('main strong')).toHaveCount(0)
})

// ---------------------------------------------------------------------------------------------- keyboard, accessibility and print

test('K1 the empty form has these stops', async ({ page, a11y }) => {
  a11y.notApplicable('K1 repeats the screen that A1 checks')
  await openStart(page)
  await openContinue(page)
  expect(await tabStops(page)).toEqual([
    'My words',
    'Read my code',
    'Clear the words',
    'Scan a code',
    'Line 1: Plan start, Day 1',
    'Line 2: Plan length',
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
    'Add a withdrawal',
    'Add pay I expect',
    'Add a cost',
    'Add a still owed day',
    'Add a request to move a payment',
    'Add a card bill request',
    'Add an action summary',
    'Rebuild my figures',
    'Back to start',
    'About and limits',
    'Blank sheet to print',
  ])
})

test('K2 the result of E1 has these stops', async ({ page, a11y }) => {
  a11y.notApplicable('K2 repeats the screen that A1 checks')
  await typeAndRebuild(page, E1)
  expect(await tabStops(page)).toEqual([
    'Show my money picture',
    'Change my values',
    'About and limits',
    'Clear my work',
    'Blank sheet to print',
  ])
})

test('K3 the result of Q1 has these stops', async ({ page, a11y }) => {
  a11y.notApplicable('K3 repeats the screen that A1 checks')
  await typeAndRebuild(page, Q1)
  expect(await tabStops(page)).toEqual([
    'Paid',
    'Paid',
    'Show my money picture',
    'Change my values',
    'About and limits',
    'Clear my work',
    'Blank sheet to print',
  ])
})

test('A1 the empty form passes the accessibility fixture', async ({ page, a11y }) => {
  await openStart(page)
  await openContinue(page)
  await a11y.check('continue/empty')
})

test('A2 every typed box has autocomplete and spellcheck off, and no box takes a file', async ({ page, a11y }) => {
  a11y.notApplicable('A2 repeats the screen that A1 checks')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), E1)
  const boxes = await page.evaluate(() =>
    [...document.querySelectorAll('main input')].flatMap((input) =>
      input instanceof HTMLInputElement && (input.type === 'text' || input.type === 'date')
        ? [
            {
              type: input.type,
              autocomplete: input.autocomplete,
              spellcheck: input.spellcheck,
              mode: input.inputMode,
              money: input.labels?.[0]?.textContent === 'Amount in dollars',
            },
          ]
        : [],
    ),
  )
  expect(boxes.length).toBeGreaterThanOrEqual(5)
  for (const box of boxes) {
    expect(box.autocomplete).toBe('off')
    expect(box.spellcheck).toBe(false)
    if (box.money) expect(box.mode).toBe('decimal')
  }
  expect(boxes.filter((box) => box.money).length).toBeGreaterThanOrEqual(5)
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
})

test('L1 after a rebuild the plan dates are fixed on the Enter screen', async ({ page, a11y }) => {
  a11y.notApplicable('L1 repeats the screens that E1 and A1 check')
  await typeAndRebuild(page, E1)
  await press(page, 'Show my money picture')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(
    page.getByText('These dates are fixed because a sheet was printed with them.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel('Day 1: the day I counted this money', { exact: true })).toHaveCount(0)
})

test('L2 closed cost rows read their line numbers and a request offers its cost line', async ({ page, a11y }) => {
  a11y.notApplicable('L2 repeats the screen that A1 checks')
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), E1)
  await press(page, 'Close this cost')
  await expect(page.locator('main strong')).toHaveText(['Line 9: Food', 'Line 10: Bus', 'Line 11: Family contribution'])
  await expect(
    group(page, 'Which cost line is it for?').getByRole('radio', { name: 'Line 11: Family contribution', exact: true }),
  ).toBeChecked()
})

// Row P1: the owner accepted 6 pages with the Requests box ticked and 5 with it unticked ("Accept 6 and 5 for now"),
// and on 2026-12-09 accepted 7 pages for the with-code reprint, with the resume code ticked.
for (const [row, id, spec] of [
  ['E1', 'e1-dana-day7', E1],
  ['E2', 'e2-dana-day7-mid', E2],
] as const) {
  test(`P1 the reprint of ${row} holds at most 6 pages, 5 with Requests and their terms unticked, and 7 with the resume code ticked`, async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('P1 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, spec)
    await openPreview(page)
    // Ticket 60: a session with a request starts with the code box unticked, so the caps hold for the sheet as it starts.
    const code = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
    await expect(code).not.toBeChecked()
    const withRequests = await writePdf(page, `artifacts/paper-return/${id}-reprint.pdf`)
    if (withRequests !== null) {
      expect(withRequests.count).toBeLessThanOrEqual(6)
      expect(withRequests.texts.join('')).toContain(squash('Request for line 11, Family contribution'))
    }
    await page.getByRole('checkbox', { name: 'Requests and their terms', exact: true }).uncheck()
    const without = await writePdf(page, `artifacts/paper-return/${id}-reprint-no-requests.pdf`)
    if (without !== null) expect(without.count).toBeLessThanOrEqual(5)
    // Owner's word of 2026-12-09: 7 pages accepted for the with-code reprint, with the resume code ticked.
    await page.getByRole('checkbox', { name: 'Requests and their terms', exact: true }).check()
    await code.check()
    const withCode = await writePdf(page, `artifacts/paper-return/${id}-reprint-with-code.pdf`)
    if (withCode !== null) {
      test.info().annotations.push({ type: 'pdf-pages-with-code', description: String(withCode.count) })
      expect(withCode.count).toBeLessThanOrEqual(7)
      for (const text of withCode.texts) expect(text).toContain(squash('Self-prepared and user-reported'))
    }
  })
}
