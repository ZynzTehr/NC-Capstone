// e2e/week-sheet.spec.ts
// Browser suite week-sheet: rows K1 to K12, at 360 by 740 unless a row says otherwise, with the clock fixed at
// 2026-12-01 noon and window.print stubbed. Row K2 ends on a filled preview built from typed input. Rows EU17, EU18
// and EU25 of ticket 38 follow them: the preview's own way back to the choices of the sheet.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { entryCounter, pickOption, selectControl } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { backToStart, openDailyPlan, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { DANA_COSTS, addCost, press, typeBalances, typePay } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const PLAN_LINE = 'Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)'
/** The printed page count of Dana's sheet, measured: 4 before ticket 42 and 4 after it. The owner's hope was 2. With the code
 *  ticked, as it starts, the sheet printed 5 pages in the Chromium PDF in ticket 60, stage C (the code's section is a whole box
 *  and moved to a page of its own). The shorter code of 2026-12-07 (3 lines, not 9) and a tighter print layout of its section
 *  bring it back to 4, the same as with the box unticked (row RZ7). */
const PAGES_WITHOUT_CODE = 4
/** Ticket 60, stage D: with the code ticked, as it starts, Dana's sheet prints 5 pages again. The wording of the printed how-to now
 *  mentions the camera and the square (R16d, a line longer), which alone takes the one spare line of page 4 (4 pages with the old
 *  wording and no square, 5 with the new wording and none), and the square itself (40 mm across, beside the three notes) takes more.
 *  Only "Notes by hand" moves, to page 5. The brief was to report it and not to shrink other parts, so the owner decides (ticket 60,
 *  Question 8). Without the code it is 4, as it was. */
const PAGES = 5
const RESUME_LABEL = 'Code to continue later'
const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`
const CHECK_LINE = 'Before I open this link: print or copy my work. This page can lose it while I am away.'
const RETURN_LABEL = 'Return values, to continue on the website'
const APPLICATION_LABEL = 'Facts for an official application (money on hand, not income)'
const SECTION_LABELS = [
  'Assets',
  'Costs and the calendar',
  'First gap and payment restrictions',
  RETURN_LABEL,
  RESUME_LABEL,
  'Handwriting space',
]
const FAMILY_LINE =
  '12. Family contribution: $60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Everyday (food, transport or contact)'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')
const returnNumbers = (page: Page) =>
  page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))
const list = (page: Page) => page.getByRole('group', { name: 'What prints on my sheet' })

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

async function typeJohn(page: Page): Promise<void> {
  const c = entryCounter()
  await typeBalances(page, c, '140', '38')
  await typePay(page, c)
  for (const spec of DANA_COSTS) {
    await addCost(page, c, spec.label === 'Contact' ? { ...spec, label: 'Prepaid phone' } : spec)
  }
}

async function openSheetScreen(page: Page): Promise<void> {
  await openWeekSheet(page)
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
}

/** The paper is on the screen beside the ticks (ticket 56, stage D): there is no step between them. */
async function openPreview(page: Page): Promise<void> {
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
}

/** Writes the Letter PDF of the open preview in Chromium, the only browser with page.pdf, and notes its page count. */
async function writePdf(page: Page, path: string): Promise<string[] | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/week-sheet', { recursive: true })
  writeFileSync(path, pdf)
  expect(statSync(path).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${pages}` })
  return pdfPageTexts(pdf).map(squash)
}

/** The first or last page, counted from 0, of a PDF that holds the text. */
function pageOf(pages: string[], text: string, last = false): number {
  const found = pages.flatMap((page, index) => (page.includes(squash(text)) ? [index] : []))
  const index = last ? found.at(-1) : found[0]
  if (index === undefined) throw new Error(`no page holds ${text}`)
  return index
}

/** Every sheet section as page text, for a comparison of two sheets. */
const sectionTexts = (page: Page) =>
  page
    .locator('[data-sheet-section]')
    .evaluateAll((all) => all.map((el) => (el instanceof HTMLElement ? el.innerText : '')))

/** The preview's own words: the plan line, the check line and the return block, as page text. */
async function expectFilledSheet(page: Page): Promise<void> {
  await expect(page.getByText(PLAN_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
  await expect(returnNumbers(page)).toHaveText(Array.from({ length: 12 }, (_, index) => String(index + 1)))
  const block = page.locator('section[aria-labelledby="sheet-returnBlock"]')
  await expect(block).toContainText('Family contribution')
  await expect(block).toContainText('Day: Tue Dec 15, 2026; Amount: I don')
  await expect(block).toContainText('None used on this sheet')
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

/** Each button above the sheet sits on a line of its own, below the one before it, in a narrow and a wide window. */
async function expectOwnLines(page: Page): Promise<void> {
  const size = page.viewportSize()
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    const boxes = await page
      .locator('main')
      .getByRole('button')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom } = element.getBoundingClientRect()
          return { top, bottom }
        }),
      )
    expect(boxes.length).toBeGreaterThanOrEqual(3)
    for (const [index, box] of boxes.entries()) {
      const next = boxes[index + 1]
      if (next !== undefined) expect(next.top).toBeGreaterThanOrEqual(box.bottom)
    }
  }
  if (size !== null) await page.setViewportSize(size)
}

async function tabTo(page: Page, label: string): Promise<void> {
  for (let step = 0; step < 80; step += 1) {
    await pressTab(page)
    const text = await page.evaluate(() => {
      const active = document.activeElement
      const named = active instanceof HTMLInputElement ? active.labels?.[0]?.textContent : active?.textContent
      return (named ?? '').trim()
    })
    if (text === label) return
  }
  throw new Error(`Tab never reached ${label}`)
}

/** Dana's sheet on the preview, with the handwriting space left off and one application fact chosen. */
async function openChosenPreview(page: Page): Promise<void> {
  await loadDana(page)
  await openSheetScreen(page)
  await list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).uncheck()
  await list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).check()
  const facts = page.getByRole('group', { name: 'Which facts print' })
  await facts.getByRole('checkbox', { name: 'Cash on hand', exact: true }).check()
  await openPreview(page)
}

test('K1 the Dana example opens as a filled sheet, marked FICTIONAL, and prints to a PDF', async ({ page, a11y }) => {
  await loadDana(page)
  await expect(page.getByRole('button', { name: 'Save or print', exact: true })).toBeVisible()
  await openSheetScreen(page)
  // The lead card of the old tick screen is gone: the paper beside the ticks shows the same three facts.
  await expect(page.locator('[data-sheet-lead]')).toHaveCount(0)
  await expect(sheetOf(page).locator('section[aria-labelledby="sheet-balances"]')).toContainText('Usable total')
  await expect(sheetOf(page).locator('section[aria-labelledby="sheet-balances"]')).toContainText('$178')
  const gap = sheetOf(page).locator('section[aria-labelledby="sheet-firstGap"]')
  await expect(gap).toContainText('End of plan, Day 14, Mon Dec 14')
  await expect(gap).toContainText(`${MINUS}$37 short`)
  await expect(gap).toContainText(`Day 11, Fri Dec 11, ${MINUS}$7 short`)
  await a11y.check('week-sheet/fictional')
  await openPreview(page)
  await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet · FICTIONAL`)
  await expect(page.getByText('This is what the printer gets.', { exact: true })).toBeVisible()
  // The rotated stamp is on the screen's paper and not on paper.
  const stamp = page.locator('[data-paper-stamp]')
  await expect(stamp).toHaveText('FICTIONAL: JOHN')
  expect(await stamp.evaluate((element) => getComputedStyle(element).transform)).not.toBe('none')
  await page.emulateMedia({ media: 'print' })
  await expect(stamp).toBeHidden()
  await page.emulateMedia({ media: null })
  await expectFilledSheet(page)
  // A one-off cost prints under the date, with a line between its label and the figure.
  const dec1 = page.locator('[data-cal-one-off]', { hasText: 'Prepaid phone −$15' }).locator('xpath=..')
  const box = async (locator: ReturnType<typeof dec1.locator>) => {
    const found = await locator.boundingBox()
    if (found === null) throw new Error('a part of the printed cell is not on the page')
    return found
  }
  const date = await box(dec1.getByText('Dec 1', { exact: true }))
  const text = await box(dec1.getByText('Prepaid phone −$15', { exact: true }))
  const one = await box(dec1.locator('[data-cal-one-off]'))
  const figure = await box(dec1.getByText('$153', { exact: true }))
  expect(date.y + date.height).toBeLessThanOrEqual(text.y)
  // The line is the bottom edge of the one-off block, which holds the label and ends above the figure.
  expect(text.y + text.height).toBeLessThanOrEqual(one.y + one.height)
  expect(one.y + one.height).toBeLessThanOrEqual(figure.y)
  const pages = await writePdf(page, 'artifacts/week-sheet/k1-john-example.pdf')
  if (pages !== null) {
    // The calendar's caption stays with its first week, and every day has its write-in line.
    const caption = 'Money left at the end of each day'
    const first = pageOf(pages, caption)
    expect(pages[first]).toContain(squash('SunMonTueWedThuFriSat'))
    expect(pages[first]).toContain(squash('Actual:'))
    // Page count (CS5): the sheet printed 4 pages before ticket 42 and 4 after it; with the code ticked it is 5 since stage D of ticket 60 (row RZ7).
    expect(pages.length).toBeLessThanOrEqual(PAGES)
    // The return block is taller than a page here. No Check line is left without value rows above it.
    expect(pageOf(pages, 'To continue on the website')).toBeLessThan(pageOf(pages, 'compare the Check line'))
    const check = pageOf(pages, 'compare the Check line')
    // The return table keeps its words and numbers whole: no header word and no line number breaks across lines.
    const returned = pages.slice(pageOf(pages, 'To continue on the website')).join(' ')
    expect(returned).toContain(squash('LineWhat to writeValueNew value'))
    for (const [number, label] of [
      ['10', 'Bus'],
      ['11', 'Prepaid'],
      ['12', 'Family'],
    ])
      expect(returned).toContain(squash(`${number}${label}`))
    expect(pageOf(pages, 'Source versions', true)).toBe(check)
    expect(pageOf(pages, 'Family contribution', true)).toBe(check)
  }
})

const codeless = (all: string[]) => all.filter((text) => !text.startsWith('My code to continue later'))
const codeOf = (all: string[]) => all.find((text) => text.startsWith('My code to continue later')) ?? ''

test('K2 John typed through the entry screen gives the same sheet, without FICTIONAL', async ({ page, a11y }) => {
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  const example = await sectionTexts(page)
  await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await typeJohn(page)
  await submitEnter(page)
  await expectPicture(page)
  await openSheetScreen(page)
  await a11y.check('week-sheet/filled')
  await openPreview(page)
  await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet`)
  await expectFilledSheet(page)
  // The whole sheet: balances, cost lines, day-by-day figures, first gap, return block and notes, word for word.
  const typed = await sectionTexts(page)
  expect(typed).toHaveLength(7)
  // The code carries the fictional mark of the example, so it differs from the typed sheet's code in the words that hold the
  // mark and the check; every other part is the same, word for word.
  expect(codeless(typed)).toEqual(codeless(example))
  expect(codeOf(example)).not.toEqual(codeOf(typed))
  expect(codeOf(example)).not.toContain('acacia')
  expect(codeOf(typed)).toContain('acacia')
  const typedPages = await writePdf(page, 'artifacts/week-sheet/k2-dana-typed.pdf')
  if (typedPages !== null) expect(typedPages.length).toBeLessThanOrEqual(PAGES)
  await a11y.check('week-sheet/filled')
})

// The order of lockDayOne and the print call is a unit row (L1 in print-sheet.test.ts): nothing on the page shows it.
test('K3 the first print fixes the plan dates and a print call leaves the work in place', async ({ page, a11y }) => {
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
  await page.getByRole('button', { name: 'Back to start' }).click()
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
  await openPlanDates(page)
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Day 1: the day I counted this money/ })).toHaveCount(0)
  await a11y.check('enter/after-print')
})

test('K4 leaving the return values off keeps them in the copy-by-hand view', async ({ page, a11y }) => {
  a11y.notApplicable('K4 repeats the screen and the preview, which K1 and K2 check')
  await loadDana(page)
  await openSheetScreen(page)
  await list(page).getByRole('checkbox', { name: RETURN_LABEL, exact: true }).uncheck()
  await openPreview(page)
  await expect(page.locator('[data-sheet-section] > h2')).toHaveText([
    'My week sheet',
    'Assets',
    'Costs and calendar',
    'First gap and payment limits',
    'My code to continue later',
    'Notes by hand',
  ])
  await expect(page.locator('[data-sheet-section] > h2', { hasText: 'To continue on the website' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  const text = (await page.locator('main pre').textContent()) ?? ''
  expect(text.split('\n').slice(0, 3)).toEqual(['FICTIONAL', 'My week sheet', PLAN_LINE])
  expect(text.split('\n')).toContain('1. Plan start, Day 1: Tue Dec 1, 2026')
  expect(text.split('\n')).toContain(FAMILY_LINE)
  // On paper the word repeats at the top of every page.
  await page.emulateMedia({ media: 'print' })
  const head = page.locator('main thead')
  await expect(head).toHaveText('FICTIONAL')
  expect(await head.evaluate((el) => getComputedStyle(el).display)).toBe('table-header-group')
  expect(text.split('\n')).toContain(`Check: ${CHECK_DANA}`)
})

const JOHN_CODE_LINES = [
  'bedroll moss oregano lodge bloom wildcat',
  'aviary juniper brush croquet banana goat',
  'briskly swallow drawer axle agate kernel',
  'bagel monocle kiln cookie arctic saddle',
  'local doorway sieve banana abalone elixir',
]

test('RZ6 RZ7: the code is on the paper whole, under the FICTIONAL strip, and John prints 5 pages with it and 4 without', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K1 checks the screen and the preview')
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  const withCode = await writePdf(page, 'artifacts/week-sheet/rz7-dana-with-code.pdf')
  if (withCode !== null) {
    expect(withCode).toHaveLength(PAGES)
    const at = pageOf(withCode, 'My code to continue later')
    // No line of words is split across a page, and the strip is on the page that holds them.
    // Printed word boxes carry slot numbers 1 to 6 via CSS counters, which Chromium writes before each word in the PDF text.
    for (const line of JOHN_CODE_LINES) {
      const boxed = line
        .split(' ')
        .map((word, place) => `${place + 1} ${word}`)
        .join(' ')
      expect(pageOf(withCode, boxed)).toBe(at)
    }
    expect(withCode[at]).toContain(squash('FICTIONAL'))
    expect(withCode[at]).toContain(squash('30 words in 5 lines'))
    // Stage D: the square and its caption are in the section on the same page as the words.
    expect(withCode[at]).toContain(squash('The same code as a square'))
  }
  await list(page).getByRole('checkbox', { name: RESUME_LABEL, exact: true }).uncheck()
  const without = await writePdf(page, 'artifacts/week-sheet/rz7-dana-without-code.pdf')
  if (without !== null) {
    expect(without).toHaveLength(PAGES_WITHOUT_CODE)
    for (const text of without) expect(text).toContain(squash('Self-prepared and user-reported'))
  }
})

test('K5 the application facts print only when chosen', async ({ page, a11y }) => {
  a11y.notApplicable('K5 repeats the screen and the preview, which K1 and K2 check')
  await loadDana(page)
  await openSheetScreen(page)
  await expect(page.getByRole('group', { name: 'Which facts print' })).toHaveCount(0)
  await list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).check()
  const facts = page.getByRole('group', { name: 'Which facts print' })
  await expect(facts.getByRole('checkbox', { checked: true })).toHaveCount(0)
  await facts.getByRole('checkbox', { name: 'Cash on hand', exact: true }).check()
  await openPreview(page)
  const summary = page.locator('section[aria-labelledby="sheet-applicationSummary"]')
  await expect(summary).toContainText('Money on hand, not income')
  await expect(summary).toContainText('Cash on hand')
  await expect(summary).toContainText('$140')
  await expect(summary).not.toContainText('Card money')
})

test('K6 with nothing ticked the screen stays and says so beside the list', async ({ page, a11y }) => {
  await loadDana(page)
  await openSheetScreen(page)
  for (const label of SECTION_LABELS) await list(page).getByRole('checkbox', { name: label, exact: true }).uncheck()
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(0)
  await expect(heading(page, 'My week sheet')).toBeVisible()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  await expect(list(page).getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('Choose at least one part to print.')
  // The polite line announces the error and is not a second visible copy.
  const status = await page.getByRole('status').boundingBox()
  expect(status?.width ?? Infinity).toBeLessThanOrEqual(1)
  expect(status?.height ?? Infinity).toBeLessThanOrEqual(1)
  await expect(list(page).getByRole('checkbox').first()).toBeFocused()
  await a11y.check('week-sheet/error')
  await list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).check()
  await expect(page.getByRole('status')).toHaveText('')
})

test('K7 a cost with no known amount keeps its line in the check line and the plain text', async ({ page, a11y }) => {
  await openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, {
    label: 'Phone',
    amount: 'unknown',
    day: 'Day 3, Thu Dec 3',
    permitted: 'Cash only',
  })
  await submitEnter(page)
  await expectPicture(page)
  await openSheetScreen(page)
  await a11y.check('week-sheet/partial')
  await openPreview(page)
  const line =
    'End of plan, Day 14, Mon Dec 14: $100 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.'
  await expect(page.getByText(line, { exact: true })).toBeVisible()
  await expect(
    page.locator('[data-sheet-row]').filter({ hasText: 'does not include: Phone, amount not known' }).first(),
  ).toBeVisible()
  const pages = await writePdf(page, 'artifacts/week-sheet/k7-partial.pdf')
  if (pages !== null) {
    // A block that fits on a page is whole on one page, from its heading to its closing line.
    const block = pageOf(pages, 'To continue on the website')
    expect(pageOf(pages, 'Plan start, Day 1')).toBe(block)
    expect(pageOf(pages, 'Source versions')).toBe(block)
    expect(pageOf(pages, 'compare the Check line')).toBe(block)
    expect(pageOf(pages, 'Phone, amount not known', true)).toBe(block)
    // Four pages is the least this sheet reaches: its return block does not fit beside the table's last rows,
    // and the notes do not fit beneath the return block.
    expect(pages.length).toBeLessThanOrEqual(4)
  }
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  const text = (await page.locator('main pre').textContent()) ?? ''
  expect(text.split('\n').slice(0, 2)).toEqual(['My week sheet', PLAN_LINE])
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('main thead')).toHaveCount(0)
  expect(text).toContain('does not include: Phone, amount not known')
  expect(text.split('\n')).toContain(`Check: ${line}`)
})

test('K8 Back from Copy by hand keeps the session and the ticked parts', async ({ page, a11y }) => {
  a11y.notApplicable('K8 repeats the screen, which K1 checks')
  await loadDana(page)
  await openSheetScreen(page)
  await list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).uncheck()
  await openPreview(page)
  await page.getByRole('button', { name: 'Print this sheet' }).click()
  expect(await printCalls(page)).toBe(1)
  await page.getByRole('button', { name: 'Copy by hand instead' }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await page.getByRole('button', { name: 'Back to the sheet' }).click()
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  for (const label of SECTION_LABELS) {
    const box = list(page).getByRole('checkbox', { name: label, exact: true })
    if (label === 'Handwriting space') await expect(box).not.toBeChecked()
    else await expect(box).toBeChecked()
  }
  await expect(list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true })).not.toBeChecked()
  await expect(page.locator('[data-sheet-section] > h2', { hasText: 'Notes by hand' })).toHaveCount(0)
})

test('K9 every outside link is preceded by the print-or-copy line while work is held', async ({ page, a11y }) => {
  await loadDana(page)
  await backToStart(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await page.getByRole('button', { name: 'California · CalFresh' }).click()
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
  await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
  const links = await page.locator('main a[href^="http"]').count()
  expect(links).toBeGreaterThan(0)
  await expect(page.getByText(CHECK_LINE, { exact: true })).toHaveCount(links)
  await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(links)
  const first = page.locator('main a[href^="http"]').first()
  await expect(first.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
  await a11y.check('food/outside-link')
  await page.getByRole('button', { name: 'Print or copy my work first' }).first().click()
  await expect(heading(page, 'My week sheet')).toBeFocused()

  await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await page.getByRole('button', { name: 'California · CalFresh' }).click()
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
  await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
  expect(await page.locator('main a[href^="http"]').count()).toBe(links)
  await expect(page.getByText(CHECK_LINE, { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(0)
})

test('K10 the error screen shows the return values while the clock is broken', async ({ page, a11y }) => {
  await loadDana(page)
  await backToStart(page)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await page.evaluate(() => {
    const dates: object = Object.getPrototypeOf(new Date())
    Reflect.set(window, 'savedGetter', Object.getOwnPropertyDescriptor(dates, 'getFullYear'))
    Object.defineProperty(dates, 'getFullYear', {
      configurable: true,
      value: () => {
        throw new Error('planted by test')
      },
    })
  })
  await press(page, 'Save or print')
  await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
  const text = (await page.locator('main pre').textContent()) ?? ''
  const rows = text.split('\n')
  expect(rows.slice(0, 5)).toEqual(['FICTIONAL', 'My week sheet', PLAN_LINE, '', 'To continue on the website'])
  expect(rows).toContain('4. Cash: $140')
  expect(rows).toContain(`Check: ${CHECK_DANA}`)
  const returnBox = await page.locator('main pre').boundingBox()
  const back = await page.getByRole('button', { name: 'Go back to Start' }).boundingBox()
  expect((returnBox?.y ?? Infinity) < (back?.y ?? 0)).toBe(true)
  await a11y.check('error-screen/error')
  await page.evaluate(() => {
    const saved: PropertyDescriptor | undefined = Reflect.get(window, 'savedGetter')
    const dates: object = Object.getPrototypeOf(new Date())
    if (saved !== undefined) Object.defineProperty(dates, 'getFullYear', saved)
  })
  await page.getByRole('button', { name: 'Go back to Start' }).click()
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await openDailyPlan(page)
  await expect(page.locator('main')).toContainText('$37 short')
})

test('K10b with no return values the error screen says so', async ({ page, a11y }) => {
  a11y.notApplicable('K10b repeats the error screen, which K10 checks')
  await openStart(page)
  await page.evaluate(() => {
    const dates: object = Object.getPrototypeOf(new Date())
    Reflect.set(window, 'savedGetter', Object.getOwnPropertyDescriptor(dates, 'getFullYear'))
    Object.defineProperty(dates, 'getFullYear', {
      configurable: true,
      value: () => {
        throw new Error('planted by test')
      },
    })
  })
  await press(page, 'Blank worksheet')
  await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
  await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
  await expect(page.getByText('There are no return values to copy yet.', { exact: true })).toBeVisible()
  await expect(page.locator('main pre')).toHaveCount(0)
})

test('K10c a typed session keeps the plain first line on the error screen', async ({ page, a11y }) => {
  a11y.notApplicable('K10c repeats the error screen, which K10 checks')
  await openStart(page)
  await openEnter(page)
  await typeBalances(page, entryCounter(), '100', null)
  await submitEnter(page)
  await expectPicture(page)
  await page.evaluate(() => {
    const dates: object = Object.getPrototypeOf(new Date())
    Object.defineProperty(dates, 'getFullYear', {
      configurable: true,
      value: () => {
        throw new Error('planted by test')
      },
    })
  })
  await press(page, 'Save or print')
  await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
  const rows = ((await page.locator('main pre').textContent()) ?? '').split('\n')
  expect(rows.slice(0, 4)).toEqual(['My week sheet', PLAN_LINE, '', 'To continue on the website'])
})

test('K11 under print media at Letter size the strip, the footer and the rules are in place', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K11 repeats the preview, which K1 checks')
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
  await expect(page.locator('[data-sheet-strip]')).toContainText('FICTIONAL')
  await expect(page.locator('[data-sheet-footer]')).toBeVisible()
  await expect(page.locator('[data-sheet-footer]')).toContainText('Self-prepared and user-reported')
  const found = await page.evaluate(() => {
    const sheet = document.querySelector('[data-sheet-strip]')?.parentElement
    if (sheet === null || sheet === undefined) return null
    const colours = new Set<string>()
    const backgrounds = new Set<string>()
    const small: string[] = []
    for (const element of [sheet, ...sheet.querySelectorAll('*')]) {
      const style = getComputedStyle(element)
      colours.add(style.color)
      backgrounds.add(style.backgroundColor)
      const own = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
      )
      if (own && parseFloat(style.fontSize) < 16) small.push(`${element.tagName} ${style.fontSize}`)
    }
    return {
      colours: [...colours],
      backgrounds: [...backgrounds],
      small,
      rows: [...document.querySelectorAll('[data-sheet-row]')].map((el) => getComputedStyle(el).breakInside),
      header: getComputedStyle(
        document.querySelector('section[aria-label="Money left at the end of each day"] thead') ?? sheet,
      ).display,
      caption: getComputedStyle(
        document.querySelector('section[aria-label="Money left at the end of each day"] caption') ?? sheet,
      ).breakAfter,
      sections: [...document.querySelectorAll('[data-sheet-section]')]
        .filter((el) => el.getAttribute('aria-labelledby') !== 'sheet-costs')
        .map((el) => getComputedStyle(el).breakInside),
    }
  })
  expect(found?.rows.length).toBeGreaterThan(30)
  expect(new Set([...(found?.rows ?? []), ...(found?.sections ?? [])])).toEqual(new Set(['avoid']))
  expect(found?.header).toBe('table-header-group')
  expect(found?.caption).toBe('avoid')
  expect(found?.colours).toEqual(['rgb(0, 0, 0)'])
  expect(
    (found?.backgrounds ?? []).filter((value) => value !== 'rgba(0, 0, 0, 0)' && value !== 'rgb(255, 255, 255)'),
  ).toEqual([])
  expect(found?.small).toEqual([])
})

test('CS6 under print media a short day has a 2 pixel border and no fill, and no week splits', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('CS6 repeats the preview, which K1 checks')
  await loadDana(page)
  await openSheetScreen(page)
  await openPreview(page)
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  const found = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('[data-cell-short]')]
    const lines = [...document.querySelectorAll('[data-sheet-section] td [data-sheet-blank]')]
    return {
      shortCells: cells.length,
      fills: cells.map((cell) => getComputedStyle(cell).backgroundColor),
      borders: cells.map((cell) => getComputedStyle(cell).borderTopWidth),
      weeks: [...document.querySelectorAll('tr[data-sheet-row]')]
        .filter(
          (row) =>
            row.querySelector('td[data-cell-short], td') !== null &&
            row.closest('table')?.querySelector('caption')?.textContent?.startsWith('Money left') === true,
        )
        .map((row) => getComputedStyle(row).breakInside),
      lineHeights: lines.map((line) => line.getBoundingClientRect().height),
    }
  })
  expect(found.shortCells).toBe(4)
  for (const fill of found.fills) expect(['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)']).toContain(fill)
  for (const width of found.borders) expect(['2px', '4px']).toContain(width)
  expect(found.weeks).toEqual(['avoid', 'avoid', 'avoid'])
  // 8mm is 30.2 CSS pixels: each write-in line is a block at least that tall.
  for (const height of found.lineHeights) expect(height).toBeGreaterThanOrEqual(30)
})

for (const width of [360, 1280]) {
  test(`K12 the Dana example to a filled preview with the keyboard only, at ${width}px`, async ({ page, a11y }) => {
    a11y.notApplicable('K12 repeats screens that K1 checks')
    await page.setViewportSize({ width, height: 740 })
    await openStart(page)
    await tabTo(page, 'Try an example')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Try a fictional example')).toBeFocused()
    await tabTo(page, "Load John's example")
    await page.keyboard.press('Enter')
    await expectPicture(page)
    await tabTo(page, 'Save or print')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await tabTo(page, 'Handwriting space')
    await page.keyboard.press('Space')
    await expect(list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true })).not.toBeChecked()
    await tabTo(page, APPLICATION_LABEL)
    await page.keyboard.press('Space')
    await tabTo(page, 'Cash on hand')
    await page.keyboard.press('Space')
    // The paper beside the ticks follows them: it holds the facts at once and has no notes space.
    await expect(page).toHaveTitle(`My week sheet - ${name}`)
    await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
    await expect(sheetOf(page).locator('[data-sheet-section] > h2').last()).toHaveText('My code to continue later')
    await tabTo(page, 'Print this sheet')
    await page.keyboard.press('Enter')
    expect(await printCalls(page)).toBe(1)
    await expect(page.getByRole('status')).toHaveText(AFTER_PRINT)
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(wide).toBe(false)
  })
}

test('EU17 the buttons beside the paper keep their order, and Copy by hand and back keep the same boxes ticked', async ({
  page,
  a11y,
}) => {
  await openChosenPreview(page)
  await expect(page.locator('main').getByRole('button')).toHaveText([
    'Print this sheet',
    'Save options',
    'Back to my money picture',
    'Change my money and costs',
    'Use a blank handwriting sheet',
    'Record what happened',
    'Copy by hand instead',
    'Back to start',
  ])
  await expectOwnLines(page)
  await a11y.check('week-sheet/fictional')
  await page.getByRole('button', { name: 'Copy by hand instead', exact: true }).click()
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await page.getByRole('button', { name: 'Back to the sheet', exact: true }).click()
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  for (const label of SECTION_LABELS) {
    const box = list(page).getByRole('checkbox', { name: label, exact: true })
    if (label === 'Handwriting space') await expect(box).not.toBeChecked()
    else await expect(box).toBeChecked()
  }
  await expect(list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true })).toBeChecked()
  const facts = page.getByRole('group', { name: 'Which facts print' })
  await expect(facts.getByRole('checkbox', { name: 'Cash on hand', exact: true })).toBeChecked()
  await expect(
    facts.getByRole('checkbox', { name: 'Card money, with access and the day counted', exact: true }),
  ).not.toBeChecked()
  await expect(
    facts.getByRole('checkbox', { name: 'Expected pay, marked not received', exact: true }),
  ).not.toBeChecked()
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(`${MINUS}$37 short`)
})

test('EU18 the paper follows the ticks as they change', async ({ page, a11y }) => {
  a11y.notApplicable('EU18 repeats the screen that EU17 checks')
  await openChosenPreview(page)
  const summary = page.locator('section[aria-labelledby="sheet-applicationSummary"]')
  await expect(summary).toContainText('Cash on hand')
  await expect(summary).toContainText('$140')
  await expect(page.locator('[data-sheet-section] > h2', { hasText: 'Notes by hand' })).toHaveCount(0)
  await list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).check()
  await expect(page.locator('[data-sheet-section] > h2', { hasText: 'Notes by hand' })).toHaveCount(1)
  await list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).uncheck()
  await expect(summary).toHaveCount(0)
  await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
})

test('EU25 each tick has its own words under its title, apart from its name', async ({ page, a11y }) => {
  a11y.notApplicable('EU25 repeats the screen that K1 checks')
  await loadDana(page)
  await openSheetScreen(page)
  const described = [
    ['Assets', 'Counted money, and the day it was counted.'],
    ['Costs and the calendar', 'Each day, with a line to write the real figure.'],
    [RETURN_LABEL, 'Leave the return values off a sheet meant for a helper.'],
    ['Handwriting space', 'Ruled lines for notes.'],
  ] as const
  for (const [label, words] of described) {
    const box = list(page).getByRole('checkbox', { name: label, exact: true })
    await expect(box).toHaveAccessibleDescription(words)
    await expect(list(page).getByText(words, { exact: true })).toBeVisible()
  }
  await expect(
    list(page).getByRole('checkbox', { name: 'First gap and payment restrictions', exact: true }),
  ).toHaveAccessibleDescription('')
})
