// e2e/07-print-and-resume.spec.ts

import {
  name as blankPrint_name,
  name as paperReturn_name,
  name as resumeCode_name,
  siteUrl,
  name as weekSheet_name,
} from '../app.config.ts'
import { compactOf } from '../src/domain/resume-code.ts'
import { RESUME_WORDS } from '../src/domain/resume-words.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import {
  ENTER_HEADING,
  expectPicture,
  heading as printFixes_heading,
  openAt as printFixes_openAt,
  START_HEADING,
} from './support/a11y-states.ts'
import { closeAbout, openAbout } from './support/about-dialog.ts'
import {
  dateControl,
  entryCounter,
  pickDate,
  pickOption,
  selectControl,
  writeReturnCount,
} from './support/entry-count.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { backToStart, editFromPicture, openDailyPlan, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { readPng } from './support/png-pixels.ts'
import { E2E_ORIGIN } from './support/ports.ts'
import {
  openContinue as cameraPermissions_openContinue,
  E1,
  E11,
  E12,
  E2,
  E3,
  E4,
  E5,
  E6,
  E8,
  e9,
  openContinue as paperReturn_openContinue,
  Q1,
  returnLinesOf,
  type ReturnSpec,
  openContinue as screensLook_openContinue,
  typeReturn,
} from './support/typed-continue.ts'
import {
  addCost,
  amountIn,
  costBox,
  DANA_COSTS,
  ensureCheck,
  press,
  typeBalances,
  typeDana,
  typePay,
} from './support/typed-dana.ts'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'

// --- week-sheet ---

const weekSheet_MINUS = '−'

const weekSheet_AFTER_PRINT =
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

const CHECK_DANA = `End of plan, Day 14, Mon Dec 14: ${weekSheet_MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${weekSheet_MINUS}$7 short.`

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

const weekSheet_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const sheetOf = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

const returnNumbers = (page: Page) =>
  page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')

const weekSheet_printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

const weekSheet_list = (page: Page) => page.getByRole('group', { name: 'What prints on my sheet' })

async function weekSheet_stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function weekSheet_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await weekSheet_stubPrint(page)
  await page.goto('/')
  await expect(weekSheet_heading(page, START_HEADING)).toBeVisible()
}

async function weekSheet_loadDana(page: Page): Promise<void> {
  await weekSheet_openStart(page)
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
  await expect(page).toHaveTitle(`My week sheet - ${weekSheet_name}`)
}

/** The paper is on the screen beside the ticks (ticket 56, stage D): there is no step between them. */
async function weekSheet_openPreview(page: Page): Promise<void> {
  await expect(page).toHaveTitle(`My week sheet - ${weekSheet_name}`)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
}

/** Writes the Letter PDF of the open preview in Chromium, the only browser with page.pdf, and notes its page count. */
async function weekSheet_writePdf(page: Page, path: string): Promise<string[] | null> {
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

async function weekSheet_pressTab(page: Page): Promise<void> {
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
    await weekSheet_pressTab(page)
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
  await weekSheet_loadDana(page)
  await openSheetScreen(page)
  await weekSheet_list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).uncheck()
  await weekSheet_list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).check()
  const facts = page.getByRole('group', { name: 'Which facts print' })
  await facts.getByRole('checkbox', { name: 'Cash on hand', exact: true }).check()
  await weekSheet_openPreview(page)
}

const codeless = (all: string[]) => all.filter((text) => !text.startsWith('My code to continue later'))

const codeOf = (all: string[]) => all.find((text) => text.startsWith('My code to continue later')) ?? ''

const JOHN_CODE_LINES = [
  'bedroll moss oregano lodge bloom wildcat',
  'aviary juniper brush croquet banana goat',
  'briskly swallow drawer axle agate kernel',
  'bagel monocle kiln cookie arctic saddle',
  'local doorway sieve banana abalone elixir',
]

test.describe('week-sheet', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('K1 the Dana example opens as a filled sheet, marked FICTIONAL, and prints to a PDF @fast', async ({
    page,
    a11y,
  }) => {
    await weekSheet_loadDana(page)
    await expect(page.getByRole('button', { name: 'Save or print', exact: true })).toBeVisible()
    await openSheetScreen(page)
    // The lead card of the old tick screen is gone: the paper beside the ticks shows the same three facts.
    await expect(page.locator('[data-sheet-lead]')).toHaveCount(0)
    await expect(sheetOf(page).locator('section[aria-labelledby="sheet-balances"]')).toContainText('Usable total')
    await expect(sheetOf(page).locator('section[aria-labelledby="sheet-balances"]')).toContainText('$178')
    const gap = sheetOf(page).locator('section[aria-labelledby="sheet-firstGap"]')
    await expect(gap).toContainText('End of plan, Day 14, Mon Dec 14')
    await expect(gap).toContainText(`${weekSheet_MINUS}$37 short`)
    await expect(gap).toContainText(`Day 11, Fri Dec 11, ${weekSheet_MINUS}$7 short`)
    await a11y.check('week-sheet/fictional')
    await weekSheet_openPreview(page)
    await expect(page.locator('[data-sheet-strip]')).toHaveText(`${weekSheet_name} · My week sheet · FICTIONAL`)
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
    const pages = await weekSheet_writePdf(page, 'artifacts/week-sheet/k1-john-example.pdf')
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

  test('K2 John typed through the entry screen gives the same sheet, without FICTIONAL', async ({ page, a11y }) => {
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_openPreview(page)
    const example = await sectionTexts(page)
    await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await openEnter(page)
    await expect(weekSheet_heading(page, ENTER_HEADING)).toBeFocused()
    await typeJohn(page)
    await submitEnter(page)
    await expectPicture(page)
    await openSheetScreen(page)
    await a11y.check('week-sheet/filled')
    await weekSheet_openPreview(page)
    await expect(page.locator('[data-sheet-strip]')).toHaveText(`${weekSheet_name} · My week sheet`)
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
    const typedPages = await weekSheet_writePdf(page, 'artifacts/week-sheet/k2-dana-typed.pdf')
    if (typedPages !== null) expect(typedPages.length).toBeLessThanOrEqual(PAGES)
    await a11y.check('week-sheet/filled')
  })

  // The order of lockDayOne and the print call is a unit row (L1 in print-sheet.test.ts): nothing on the page shows it.
  test('K3 the first print fixes the plan dates and a print call leaves the work in place', async ({ page, a11y }) => {
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_openPreview(page)
    await page.getByRole('button', { name: 'Print this sheet' }).click()
    expect(await weekSheet_printCalls(page)).toBe(1)
    await expect(page.getByRole('status')).toHaveText(weekSheet_AFTER_PRINT)
    await page.getByRole('button', { name: 'Back to start' }).click()
    await openEnter(page)
    await expect(weekSheet_heading(page, ENTER_HEADING)).toBeFocused()
    await openPlanDates(page)
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
    await expect(page.getByRole('button', { name: /Day 1: the day I counted this money/ })).toHaveCount(0)
    await a11y.check('enter/after-print')
  })

  test('K4 leaving the return values off keeps them in the copy-by-hand view', async ({ page, a11y }) => {
    a11y.notApplicable('K4 repeats the screen and the preview, which K1 and K2 check')
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_list(page).getByRole('checkbox', { name: RETURN_LABEL, exact: true }).uncheck()
    await weekSheet_openPreview(page)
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
    await expect(weekSheet_heading(page, 'Copy by hand')).toBeFocused()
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

  test('RZ6 RZ7: the code is on the paper whole, under the FICTIONAL strip, and John prints 5 pages with it and 4 without', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K1 checks the screen and the preview')
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_openPreview(page)
    const withCode = await weekSheet_writePdf(page, 'artifacts/week-sheet/rz7-dana-with-code.pdf')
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
    await weekSheet_list(page).getByRole('checkbox', { name: RESUME_LABEL, exact: true }).uncheck()
    const without = await weekSheet_writePdf(page, 'artifacts/week-sheet/rz7-dana-without-code.pdf')
    if (without !== null) {
      expect(without).toHaveLength(PAGES_WITHOUT_CODE)
      for (const text of without) expect(text).toContain(squash('Self-prepared and user-reported'))
    }
  })

  test('K5 the application facts print only when chosen', async ({ page, a11y }) => {
    a11y.notApplicable('K5 repeats the screen and the preview, which K1 and K2 check')
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await expect(page.getByRole('group', { name: 'Which facts print' })).toHaveCount(0)
    await weekSheet_list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).check()
    const facts = page.getByRole('group', { name: 'Which facts print' })
    await expect(facts.getByRole('checkbox', { checked: true })).toHaveCount(0)
    await facts.getByRole('checkbox', { name: 'Cash on hand', exact: true }).check()
    await weekSheet_openPreview(page)
    const summary = page.locator('section[aria-labelledby="sheet-applicationSummary"]')
    await expect(summary).toContainText('Money on hand, not income')
    await expect(summary).toContainText('Cash on hand')
    await expect(summary).toContainText('$140')
    await expect(summary).not.toContainText('Card money')
  })

  test('K6 with nothing ticked the screen stays and says so beside the list', async ({ page, a11y }) => {
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    for (const label of SECTION_LABELS)
      await weekSheet_list(page).getByRole('checkbox', { name: label, exact: true }).uncheck()
    await press(page, 'Print this sheet')
    expect(await weekSheet_printCalls(page)).toBe(0)
    await expect(weekSheet_heading(page, 'My week sheet')).toBeVisible()
    await expect(page).toHaveTitle(`My week sheet - ${weekSheet_name}`)
    await expect(weekSheet_list(page).getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Choose at least one part to print.')
    // The polite line announces the error and is not a second visible copy.
    const status = await page.getByRole('status').boundingBox()
    expect(status?.width ?? Infinity).toBeLessThanOrEqual(1)
    expect(status?.height ?? Infinity).toBeLessThanOrEqual(1)
    await expect(weekSheet_list(page).getByRole('checkbox').first()).toBeFocused()
    await a11y.check('week-sheet/error')
    await weekSheet_list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).check()
    await expect(page.getByRole('status')).toHaveText('')
  })

  test('K7 a cost with no known amount keeps its line in the check line and the plain text', async ({ page, a11y }) => {
    await weekSheet_openStart(page)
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
    await weekSheet_openPreview(page)
    const line =
      'End of plan, Day 14, Mon Dec 14: $100 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.'
    await expect(page.getByText(line, { exact: true })).toBeVisible()
    await expect(
      page.locator('[data-sheet-row]').filter({ hasText: 'does not include: Phone, amount not known' }).first(),
    ).toBeVisible()
    const pages = await weekSheet_writePdf(page, 'artifacts/week-sheet/k7-partial.pdf')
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
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).uncheck()
    await weekSheet_openPreview(page)
    await page.getByRole('button', { name: 'Print this sheet' }).click()
    expect(await weekSheet_printCalls(page)).toBe(1)
    await page.getByRole('button', { name: 'Copy by hand instead' }).click()
    await expect(weekSheet_heading(page, 'Copy by hand')).toBeFocused()
    await page.getByRole('button', { name: 'Back to the sheet' }).click()
    await expect(weekSheet_heading(page, 'My week sheet')).toBeFocused()
    await expect(page).toHaveTitle(`My week sheet - ${weekSheet_name}`)
    for (const label of SECTION_LABELS) {
      const box = weekSheet_list(page).getByRole('checkbox', { name: label, exact: true })
      if (label === 'Handwriting space') await expect(box).not.toBeChecked()
      else await expect(box).toBeChecked()
    }
    await expect(weekSheet_list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true })).not.toBeChecked()
    await expect(page.locator('[data-sheet-section] > h2', { hasText: 'Notes by hand' })).toHaveCount(0)
  })

  test('K9 every outside link is preceded by the print-or-copy line while work is held', async ({ page, a11y }) => {
    await weekSheet_loadDana(page)
    await backToStart(page)
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await page.getByRole('button', { name: 'California · CalFresh' }).click()
    await expect(weekSheet_heading(page, 'Start food assistance.')).toBeFocused()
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
    await expect(weekSheet_heading(page, 'My week sheet')).toBeFocused()

    await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await page.getByRole('button', { name: 'California · CalFresh' }).click()
    await expect(weekSheet_heading(page, 'Start food assistance.')).toBeFocused()
    await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
    expect(await page.locator('main a[href^="http"]').count()).toBe(links)
    await expect(page.getByText(CHECK_LINE, { exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Print or copy my work first' })).toHaveCount(0)
  })

  test('K10 the error screen shows the return values while the clock is broken', async ({ page, a11y }) => {
    await weekSheet_loadDana(page)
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
    await expect(weekSheet_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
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
    await weekSheet_openStart(page)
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
    await expect(weekSheet_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
    await expect(page.getByText('There are no return values to copy yet.', { exact: true })).toBeVisible()
    await expect(page.locator('main pre')).toHaveCount(0)
  })

  test('K10c a typed session keeps the plain first line on the error screen', async ({ page, a11y }) => {
    a11y.notApplicable('K10c repeats the error screen, which K10 checks')
    await weekSheet_openStart(page)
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
    await expect(weekSheet_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
    const rows = ((await page.locator('main pre').textContent()) ?? '').split('\n')
    expect(rows.slice(0, 4)).toEqual(['My week sheet', PLAN_LINE, '', 'To continue on the website'])
  })

  test('K11 under print media at Letter size the strip, the footer and the rules are in place', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K11 repeats the preview, which K1 checks')
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_openPreview(page)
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
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    await weekSheet_openPreview(page)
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
      await weekSheet_openStart(page)
      await tabTo(page, 'Try an example')
      await page.keyboard.press('Enter')
      await expect(weekSheet_heading(page, 'Try a fictional example')).toBeFocused()
      await tabTo(page, "Load John's example")
      await page.keyboard.press('Enter')
      await expectPicture(page)
      await tabTo(page, 'Save or print')
      await page.keyboard.press('Enter')
      await expect(weekSheet_heading(page, 'My week sheet')).toBeFocused()
      await tabTo(page, 'Handwriting space')
      await page.keyboard.press('Space')
      await expect(
        weekSheet_list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }),
      ).not.toBeChecked()
      await tabTo(page, APPLICATION_LABEL)
      await page.keyboard.press('Space')
      await tabTo(page, 'Cash on hand')
      await page.keyboard.press('Space')
      // The paper beside the ticks follows them: it holds the facts at once and has no notes space.
      await expect(page).toHaveTitle(`My week sheet - ${weekSheet_name}`)
      await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
      await expect(sheetOf(page).locator('[data-sheet-section] > h2').last()).toHaveText('My code to continue later')
      await tabTo(page, 'Print this sheet')
      await page.keyboard.press('Enter')
      expect(await weekSheet_printCalls(page)).toBe(1)
      await expect(page.getByRole('status')).toHaveText(weekSheet_AFTER_PRINT)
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
    await expect(weekSheet_heading(page, 'Copy by hand')).toBeFocused()
    await page.getByRole('button', { name: 'Back to the sheet', exact: true }).click()
    await expect(weekSheet_heading(page, 'My week sheet')).toBeFocused()
    await expect(page).toHaveTitle(`My week sheet - ${weekSheet_name}`)
    for (const label of SECTION_LABELS) {
      const box = weekSheet_list(page).getByRole('checkbox', { name: label, exact: true })
      if (label === 'Handwriting space') await expect(box).not.toBeChecked()
      else await expect(box).toBeChecked()
    }
    await expect(weekSheet_list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true })).toBeChecked()
    const facts = page.getByRole('group', { name: 'Which facts print' })
    await expect(facts.getByRole('checkbox', { name: 'Cash on hand', exact: true })).toBeChecked()
    await expect(
      facts.getByRole('checkbox', { name: 'Card money, with access and the day counted', exact: true }),
    ).not.toBeChecked()
    await expect(
      facts.getByRole('checkbox', { name: 'Expected pay, marked not received', exact: true }),
    ).not.toBeChecked()
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(`${weekSheet_MINUS}$37 short`)
  })

  test('EU18 the paper follows the ticks as they change', async ({ page, a11y }) => {
    a11y.notApplicable('EU18 repeats the screen that EU17 checks')
    await openChosenPreview(page)
    const summary = page.locator('section[aria-labelledby="sheet-applicationSummary"]')
    await expect(summary).toContainText('Cash on hand')
    await expect(summary).toContainText('$140')
    await expect(page.locator('[data-sheet-section] > h2', { hasText: 'Notes by hand' })).toHaveCount(0)
    await weekSheet_list(page).getByRole('checkbox', { name: 'Handwriting space', exact: true }).check()
    await expect(page.locator('[data-sheet-section] > h2', { hasText: 'Notes by hand' })).toHaveCount(1)
    await weekSheet_list(page).getByRole('checkbox', { name: APPLICATION_LABEL, exact: true }).uncheck()
    await expect(summary).toHaveCount(0)
    await expect(page.getByText(CHECK_DANA, { exact: true })).toBeVisible()
  })

  test('EU25 each tick has its own words under its title, apart from its name', async ({ page, a11y }) => {
    a11y.notApplicable('EU25 repeats the screen that K1 checks')
    await weekSheet_loadDana(page)
    await openSheetScreen(page)
    const described = [
      ['Assets', 'Counted money, and the day it was counted.'],
      ['Costs and the calendar', 'Each day, with a line to write the real figure.'],
      [RETURN_LABEL, 'Leave the return values off a sheet meant for a helper.'],
      ['Handwriting space', 'Ruled lines for notes.'],
    ] as const
    for (const [label, words] of described) {
      const box = weekSheet_list(page).getByRole('checkbox', { name: label, exact: true })
      await expect(box).toHaveAccessibleDescription(words)
      await expect(weekSheet_list(page).getByText(words, { exact: true })).toBeVisible()
    }
    await expect(
      weekSheet_list(page).getByRole('checkbox', { name: 'First gap and payment restrictions', exact: true }),
    ).toHaveAccessibleDescription('')
  })
})

// --- blank-print ---

const blankPrint_AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'

const blankPrint_ORIGIN = E2E_ORIGIN

const HEADINGS = [
  'Balances and plan dates',
  'Costs and day by day',
  'First gap and payment limits',
  'Requests',
  'What happened',
  'Next official step',
  'To continue on the website',
  'Notes by hand',
]

const PDF_PATH = 'artifacts/blank-print/blank-week-sheet.pdf'

const entryState = (page: Page) => page.evaluate(() => history.state as unknown)

const blankPrint_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

/** Replaces window.print before any page script runs. The stub counts its calls, or throws. */
async function blankPrint_stubPrint(page: Page, throws = false): Promise<void> {
  await page.addInitScript((shouldThrow) => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
      if (shouldThrow) throw new Error('print is not available')
    }
  }, throws)
}

const blankPrint_printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function blankPrint_openStart(page: Page, options: { throws?: boolean } = {}): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await blankPrint_stubPrint(page, options.throws === true)
  await page.goto('/')
  await expect(blankPrint_heading(page, START_HEADING)).toBeVisible()
}

async function blankPrint_openPreview(page: Page, options: { throws?: boolean } = {}): Promise<void> {
  await blankPrint_openStart(page, options)
  await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
  await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
}

function shape(state: unknown): { keys: string[]; screen: unknown } {
  const record = state !== null && typeof state === 'object' ? Object.fromEntries(Object.entries(state)) : {}
  return { keys: Object.keys(record).toSorted(), screen: record['screen'] }
}

test.describe('blank-print', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('P1 Start offers the blank sheet and opens the preview with nothing typed', async ({ page, a11y }) => {
    a11y.notApplicable('P1 repeats Start, which S1 checks')
    await blankPrint_openStart(page)
    await expect(page.getByRole('button', { name: 'Blank worksheet', exact: true })).toBeVisible()
    // Start has its own row, so the foot leaves its link out here (ticket 61, stage 3b, U2 A).
    await expect(page.locator('footer').getByRole('button', { name: 'Blank sheet to print' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
    expect(page.url()).toBe(blankPrint_ORIGIN)
    await expect(page).toHaveTitle(`Sheet preview - ${blankPrint_name}`)
  })

  test('P1 the foot action opens the preview from a screen with no blank-sheet button of its own', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('P1 repeats the preview, which P10 checks')
    await blankPrint_openStart(page)
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await expect(blankPrint_heading(page, 'Try a fictional example')).toBeFocused()
    await page.locator('footer').getByRole('button', { name: 'Blank sheet to print' }).click()
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
  })

  test('P2 the preview shows the eight sections and the sixteen lines', async ({ page, a11y }) => {
    await blankPrint_openPreview(page)
    await expect(page.getByText('This is what the printer gets. The sheet prints whole.')).toBeVisible()
    await expect(page.locator('[data-sheet-section] > h2')).toHaveText(HEADINGS)
    const dayTable = page.locator('caption', { hasText: 'Day by day' }).locator('..')
    await expect(dayTable.locator('tbody tr')).toHaveCount(21)
    const numbers = page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
    await expect(numbers).toHaveText(Array.from({ length: 16 }, (_, index) => String(index + 1)))
    await expect(page.locator('main input, main select, main textarea')).toHaveCount(0)
    await expect(page.locator('main').getByRole('checkbox')).toHaveCount(0)
    await a11y.check('sheet/empty')
  })

  test('P3 under print media only the sheet is visible, with its strip and footer', async ({ page, a11y }) => {
    a11y.notApplicable('P3 repeats the preview, which P10 checks')
    await blankPrint_openPreview(page)
    await page.emulateMedia({ media: 'print' })
    const strip = page.locator('[data-sheet-strip]')
    await expect(strip).toBeVisible()
    await expect(strip).toHaveText(`${blankPrint_name} · Blank week sheet`)
    await expect(strip).not.toContainText('FICTIONAL')
    const footer = page.locator('[data-sheet-footer]')
    await expect(footer).toBeVisible()
    await expect(footer).toContainText(siteUrl)
    await expect(footer).toContainText('Print date: 2026-12-02')
    await expect(footer).toContainText('Self-prepared and user-reported')
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeHidden()
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeHidden()
    await expect(page.getByRole('status')).toBeHidden()
    await expect(page.locator('header').first()).toBeHidden()
    await expect(page.locator('footer').first()).toBeHidden()
    await expect(page.locator('#demonstration-notice')).toBeHidden()
  })

  test('P4 rows and sections do not split under print media', async ({ page, a11y }) => {
    a11y.notApplicable('P4 repeats the preview, which P10 checks')
    await blankPrint_openPreview(page)
    await page.emulateMedia({ media: 'print' })
    const values = await page.evaluate(() => ({
      // The day table and the return block are each taller than a page, so they may break between rows.
      sections: [...document.querySelectorAll('[data-sheet-section]')]
        .filter((el) => !['sheet-costs', 'sheet-returnBlock'].includes(el.getAttribute('aria-labelledby') ?? ''))
        .map((el) => getComputedStyle(el).breakInside),
      rows: [...document.querySelectorAll('[data-sheet-row]')].map((el) => getComputedStyle(el).breakInside),
    }))
    expect(values.sections).toHaveLength(6)
    expect(values.rows.length).toBeGreaterThan(80)
    expect(new Set([...values.sections, ...values.rows])).toEqual(new Set(['avoid']))
  })

  test('P5 the paper is black on white, plain and large enough', async ({ page, a11y }) => {
    a11y.notApplicable('P5 repeats the preview, which P10 checks')
    await blankPrint_openPreview(page)
    await page.emulateMedia({ media: 'print' })
    const found = await page.evaluate(() => {
      const strip = document.querySelector('[data-sheet-strip]')
      const sheet = strip?.parentElement
      if (sheet === null || sheet === undefined) return null
      const all = [sheet, ...sheet.querySelectorAll('*')]
      const colours = new Set<string>()
      const backgrounds = new Set<string>()
      const small: string[] = []
      for (const element of all) {
        const style = getComputedStyle(element)
        colours.add(style.color)
        backgrounds.add(style.backgroundColor)
        const ownText = [...element.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
        )
        if (ownText && parseFloat(style.fontSize) < 16) small.push(`${element.tagName} ${style.fontSize}`)
      }
      const heights = (selector: string) =>
        [...sheet.querySelectorAll(selector)].map((element) => element.getBoundingClientRect().height)
      return {
        colours: [...colours],
        backgrounds: [...backgrounds],
        small,
        media: sheet.querySelectorAll('img, svg, canvas, a').length,
        blanks: heights('[data-sheet-blank]'),
        ruled: heights('div[data-sheet-row]:empty'),
      }
    })
    expect(found).not.toBeNull()
    expect(found?.colours).toEqual(['rgb(0, 0, 0)'])
    expect(
      (found?.backgrounds ?? []).filter((value) => value !== 'rgba(0, 0, 0, 0)' && value !== 'rgb(255, 255, 255)'),
    ).toEqual([])
    expect(found?.small).toEqual([])
    expect(found?.media).toBe(0)
    expect(found?.blanks.length).toBeGreaterThan(100)
    expect(Math.min(...(found?.blanks ?? [0]))).toBeGreaterThanOrEqual(30)
    expect(found?.ruled.length).toBeGreaterThan(0)
    expect(Math.min(...(found?.ruled ?? [0]))).toBeGreaterThanOrEqual(30)
  })

  test('P6 Print this sheet calls print once and says only what is known', async ({ page, a11y }) => {
    await blankPrint_openPreview(page)
    await expect(page.getByRole('status')).toHaveText('')
    await page.getByRole('button', { name: 'Print this sheet' }).click()
    expect(await blankPrint_printCalls(page)).toBe(1)
    await expect(page.getByRole('status')).toHaveText(blankPrint_AFTER_PRINT)
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeVisible()
    await expect(page.getByText(/printed successfully|has been printed|was printed/i)).toHaveCount(0)
    await a11y.check('sheet/after-print')
  })

  test('P7 a print call that throws gives the same line and no error screen', async ({ page, a11y }) => {
    a11y.notApplicable('P7 repeats the after-print state, which P6 checks')
    await blankPrint_openPreview(page, { throws: true })
    await page.getByRole('button', { name: 'Print this sheet' }).click()
    expect(await blankPrint_printCalls(page)).toBe(1)
    await expect(page.getByRole('status')).toHaveText(blankPrint_AFTER_PRINT)
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: /something went wrong/i })).toHaveCount(0)
  })

  test('P8 Copy by hand instead shows the return block as large plain text', async ({ page, a11y }) => {
    await blankPrint_openPreview(page)
    await page.evaluate(() => {
      Reflect.set(window, 'mark', 'still here')
    })
    await page.getByRole('button', { name: 'Copy by hand instead' }).click()
    await expect(blankPrint_heading(page, 'Copy by hand')).toBeFocused()
    await expect(page).toHaveTitle(`Copy by hand - ${blankPrint_name}`)
    const text = page.locator('main pre')
    const content = (await text.textContent()) ?? ''
    expect(content.split('\n')[0]).toBe('To continue on the website')
    expect(content.split('\n')).toContain('1. Plan start, Day 1 (a date): ________')
    const size = await text.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
    expect(size).toBeGreaterThanOrEqual(24)
    await a11y.check('copy/empty')
    await page.getByRole('button', { name: 'Back to the sheet' }).click()
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
  })

  test('P9 the blank sheet prints to a PDF, and its pages are counted', async ({ page, browserName, a11y }) => {
    a11y.notApplicable('P9 repeats the preview, which P10 checks')
    test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')
    await blankPrint_openPreview(page)
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    mkdirSync('artifacts/blank-print', { recursive: true })
    writeFileSync(PDF_PATH, pdf)
    expect(statSync(PDF_PATH).size).toBeGreaterThan(0)
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
    test.info().annotations.push({ type: 'pdf-pages', description: String(pages) })
    // The default mechanism prints the blank sheet on 10 pages. A layout change that adds or drops one is noticed here.
    expect(pages).toBe(10)
  })

  test('P11 Back, Forward and a reload', async ({ page, a11y }) => {
    a11y.notApplicable('P11 repeats screens that P1 and P2 check')
    await blankPrint_openPreview(page)
    await page.evaluate(() => {
      Reflect.set(window, 'mark', 'still here')
    })
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await page.goBack()
    await expect(blankPrint_heading(page, START_HEADING)).toBeFocused()
    await page.goForward()
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
    expect(requests).toEqual([])
    await page.reload()
    await expect(blankPrint_heading(page, START_HEADING)).toBeVisible()
    await page.goForward()
    await expect(blankPrint_heading(page, START_HEADING)).toBeVisible()
  })

  test('P12 the entry holds only the marker, a screen id and the load id', async ({ page, a11y }) => {
    a11y.notApplicable('P12 repeats screens that P2 and P8 check')
    await blankPrint_openPreview(page)
    const read = () => entryState(page)
    expect(shape(await read())).toEqual({ keys: ['app', 'load', 'screen'], screen: 'sheet' })
    await page.getByRole('button', { name: 'Copy by hand instead' }).click()
    await expect(blankPrint_heading(page, 'Copy by hand')).toBeFocused()
    expect(shape(await read())).toEqual({ keys: ['app', 'load', 'screen'], screen: 'copy' })
    const stored = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)
    expect(stored).toBe(0)
  })

  test('P13 the foot action on the preview shows a fresh blank sheet', async ({ page, a11y }) => {
    a11y.notApplicable('P13 repeats the preview, which P2 checks')
    await blankPrint_openPreview(page)
    await page.getByRole('button', { name: 'Print this sheet' }).click()
    await expect(page.getByRole('status')).toHaveText(blankPrint_AFTER_PRINT)
    await page.locator('footer').getByRole('button', { name: 'Blank sheet to print' }).click()
    await expect(page.getByRole('status')).toHaveText('')
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
    await expect(page).toHaveTitle(`Sheet preview - ${blankPrint_name}`)
  })

  test('P14 no two regions on the preview share a name', async ({ page, a11y }) => {
    a11y.notApplicable('P14 repeats the preview, which P2 checks')
    await blankPrint_openPreview(page)
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('section[aria-label], section[aria-labelledby]')].map((el) => {
        const labelled = el.getAttribute('aria-labelledby')
        return (
          el.getAttribute('aria-label') ??
          (labelled === null ? '' : (document.getElementById(labelled)?.textContent ?? ''))
        )
      }),
    )
    expect(names.length).toBeGreaterThan(8)
    expect(new Set(names).size).toBe(names.length)
  })

  test('P15 the footer never cuts text, even with a long versions list', async ({ page, a11y }) => {
    a11y.notApplicable('P15 repeats the preview, which P2 checks')
    await blankPrint_openPreview(page)
    await page.emulateMedia({ media: 'print' })
    const longList = Array.from({ length: 30 }, (_, index) => `record${index} v${index}`).join(', ')
    expect(longList.length).toBeGreaterThanOrEqual(300)
    const found = await page.locator('[data-sheet-footer]').evaluate((footer, list) => {
      footer.textContent = `Versions: ${list} · Self-prepared and user-reported`
      const style = getComputedStyle(footer)
      return { overflow: style.overflow, clipped: footer.scrollHeight > footer.clientHeight }
    }, longList)
    expect(found).toEqual({ overflow: 'visible', clipped: false })
    await expect(page.locator('[data-sheet-footer]')).toContainText('Self-prepared and user-reported')
  })

  test('EU22 a blank week sheet preview gains no way back, with or without work in memory', async ({ page, a11y }) => {
    a11y.notApplicable('EU22 repeats the preview, which P2 checks')
    const buttons = ['Print this sheet', 'Copy by hand instead', 'Back to start']
    const expectNoWayBack = async () => {
      await expect(page.locator('main').getByRole('button')).toHaveText(buttons)
      for (const label of ['Change what prints', 'Back to food assistance']) {
        await expect(page.getByRole('button', { name: label })).toHaveCount(0)
      }
    }
    await blankPrint_openPreview(page)
    await expectNoWayBack()
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await expect(blankPrint_heading(page, START_HEADING)).toBeFocused()
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await page.getByRole('button', { name: "Load Dana's example", exact: true }).click()
    await expectPicture(page)
    await page.locator('[data-guide-header] header button').click()
    await expect(blankPrint_heading(page, START_HEADING)).toBeFocused()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(blankPrint_heading(page, 'Help with essentials.')).toBeFocused()
    await page.locator('footer').getByRole('button', { name: 'Blank sheet to print', exact: true }).click()
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
    await expectNoWayBack()
    // A filled week sheet is held, then the blank sheet takes its place from the week sheet's own button (the foot has no link there).
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await expect(blankPrint_heading(page, START_HEADING)).toBeFocused()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
    await expectPicture(page)
    await openWeekSheet(page)
    await expect(page.getByRole('button', { name: 'Print this sheet', exact: true })).toBeVisible()
    await page.locator('main').getByRole('button', { name: 'Use a blank handwriting sheet', exact: true }).click()
    await expect(blankPrint_heading(page, 'Blank week sheet')).toBeFocused()
    await expectNoWayBack()
  })
})

// --- paper-return ---

const paperReturn_MINUS = '−'

const SUMMARY_REBUILT = 'My figures are rebuilt from my sheet.'

const SUMMARY_UPDATED = 'My figures are updated.'

const PROMPT =
  "Compare these figures with the Check line on my sheet. If I typed the printed values unchanged, a difference means I mistyped a value. If I typed today's values, the figures can differ."

const NONE_INSIDE = 'none inside this plan'

const NONE_SHOWS = 'none shows yet, and these figures leave something out'

const CARD_LINE = 'does not include: card money, access not confirmed'

const E1_CHECK = `End of plan, Day 14, Mon Dec 14: $0. First short day: ${NONE_INSIDE}.`

const CONTACT = 'Prepaid phone, $15, due Day 1, Tue Dec 1'

const FAMILY_Q = 'Family contribution, $60, due Day 5, Sat Dec 5'

const paperReturn_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const result = (page: Page) => page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })

const paperReturn_summary = (page: Page) => page.locator('main output')

const paperReturn_figures = (page: Page) => page.locator('dl')

const paperReturn_group = (page: Page, legend: string) => page.getByRole('radiogroup', { name: legend, exact: true })

const pick = (page: Page, legend: string, option: string) =>
  paperReturn_group(page, legend).getByRole('radio', { name: option, exact: true }).check()

async function stub(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function paperReturn_openStart(page: Page): Promise<void> {
  await stub(page)
  await page.goto('/')
  await expect(paperReturn_heading(page, START_HEADING)).toBeVisible()
}

/** Types a sheet and presses Rebuild my figures. */
async function typeAndRebuild(page: Page, spec: ReturnSpec, counter = entryCounter()): Promise<void> {
  await paperReturn_openStart(page)
  await paperReturn_openContinue(page)
  await typeReturn(page, counter, spec)
  await press(page, 'Rebuild my figures')
  await expect(result(page)).toBeFocused()
}

type Rows = { usable: string; endLabel: string; end: string; first: string }

async function expectRows(page: Page, rows: Rows, lines: { usable?: string; end?: string } = {}): Promise<void> {
  const list = paperReturn_figures(page).locator('> div')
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

async function paperReturn_openPreview(page: Page): Promise<void> {
  await press(page, 'Show my money picture')
  await expectPicture(page)
  await openWeekSheet(page)
  await expect(page).toHaveTitle(`My week sheet - ${paperReturn_name}`)
}

const checkLineOf = (page: Page) =>
  page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)

const valueOf = (lines: { number: string; label: string; value: string }[], label: string): string | undefined =>
  lines.find((line) => line.label === label)?.value

async function paperReturn_writePdf(page: Page, path: string): Promise<{ count: number; texts: string[] } | null> {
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
  await expect(paperReturn_heading(page, START_HEADING)).toBeVisible()
}

const storageOf = (page: Page) =>
  page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookie: document.cookie,
    databases: (await indexedDB.databases()).length,
  }))

async function paperReturn_pressTab(page: Page): Promise<void> {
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
    await paperReturn_pressTab(page)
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
      const ring = style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2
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

// Renee's rows with the card bill request block (E3, E4, E5, E8 and Q10).
async function expectDayFigures(page: Page, days: [number, string][]): Promise<void> {
  const costs = await page.locator('[data-sheet-section]', { hasText: 'Money left at the end of each day' }).innerText()
  // A day's cell reads its date, then any one-off costs of the day (a label and an amount, a line each), then the figure.
  const oneOffs = `(?:[^\\n]+ ${paperReturn_MINUS}\\$[\\d,.]+\\n)*`
  for (const [dayNumber, figure] of days)
    expect(costs).toMatch(new RegExp(`(^|\\n)${dayNumber}\\n${oneOffs}${figure}\\n`))
}

// ---------------------------------------------------------------------------------------------- the costs asked about

const questionGroup = (page: Page, legend: string) => paperReturn_group(page, legend)

async function answer(page: Page, legend: string, option: string): Promise<void> {
  await pick(page, legend, option)
  await expect(paperReturn_summary(page)).toHaveText(SUMMARY_UPDATED)
}

const Q1_LINE =
  'does not include: Prepaid phone, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed'

const FAMILY_LINE_Q = 'does not include: Family contribution, due before the count, not marked paid or still owed'

async function answerQ1(page: Page, family: { option: string; on?: string; after?: string } | null): Promise<void> {
  await typeAndRebuild(page, Q1)
  await answer(page, CONTACT, 'Paid')
  if (family === null) return
  await answer(page, FAMILY_Q, family.option)
  if (family.on !== undefined) {
    await pickOption(selectControl(page, 'Counts on'), family.on)
    await expect(paperReturn_summary(page)).toHaveText(SUMMARY_UPDATED)
  }
  if (family.after !== undefined) {
    await pickOption(selectControl(page, 'Counts on'), 'A date after the plan ends')
    await pickDate(dateControl(page, 'Date it counts on'), family.after)
    await expect(paperReturn_summary(page)).toHaveText(SUMMARY_UPDATED)
  }
}

// ---------------------------------------------------------------------------------------------- errors and rules

const LINE1 = (page: Page) => dateControl(page, 'Line 1: Plan start, Day 1')

const LINE3 = (page: Page) => selectControl(page, 'Line 3: Balances counted on')

const FOUR = '4 things to fix. Nothing is kept yet.'

const MSG_CASH = "Enter the amount for line 4, or choose I don't know."

const MSG_CARD = "Enter the amount for line 5, or choose I don't know or No card."

const MSG_ACCESS = 'Choose what line 6 says.'

test.describe('paper-return', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  // ---------------------------------------------------------------------------------------------- the PRD states

  test('E1 Day 7 end, typed in a new context', async ({ page, a11y }) => {
    const counter = entryCounter()
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await typeReturn(page, counter, E1)
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    await expect(paperReturn_summary(page)).toHaveText(SUMMARY_REBUILT)
    await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
    await expect(page.getByText(PROMPT, { exact: true })).toBeVisible()
    expect(counter.count).toBeLessThanOrEqual(40)
    writeReturnCount(counter)
    await a11y.check('continue/filled')
  })

  test('E1b the picture, the sheet and the reprinted block', async ({ page, a11y }) => {
    a11y.notApplicable('E1b repeats the screens that E1, L1 and A1 check')
    await typeAndRebuild(page, E1)
    await press(page, 'Show my money picture')
    await expectPicture(page)
    await openDailyPlan(page)
    await expect(page.locator('main')).toContainText('$0')
    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-balances"]')).toContainText('$70')
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(NONE_INSIDE)
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(END_LABEL)
    const lines = await returnLinesOf(page)
    expect(lines.slice(2, 10).map((line) => `${line.number} ${line.label}`)).toEqual([
      '3 Balances counted on',
      '4 Cash',
      '5 Card',
      '6 Card access',
      '7 Withdrawal not yet in these balances',
      '8 Expected pay',
      '9 Food',
      '10 Bus',
    ])
    expect(valueOf(lines, 'Balances counted on')).toBe('Day 7, Mon Dec 7')
    expect(valueOf(lines, 'Cash')).toBe('$32')
    expect(valueOf(lines, 'Card')).toBe('$38')
    expect(valueOf(lines, 'Card access')).toBe('Available')
    expect(valueOf(lines, 'Withdrawal not yet in these balances')).toBe('None')
    await expect(checkLineOf(page)).toHaveText(E1_CHECK)
    const costs = await page
      .locator('[data-sheet-section]', { hasText: 'Money left at the end of each day' })
      .innerText()
    expect(costs).toMatch(/(^|\n)7\n\$70\n/)
    expect(costs).toMatch(/(^|\n)8\n\$60\n/)
    expect(costs).toMatch(/(^|\n)14\n\$0\n/)
  })

  test('E1c the printed block typed again after a new load gives the same rows and Check row', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('E1c repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, E1)
    await paperReturn_openPreview(page)
    const first = await returnLinesOf(page)
    const firstCheck = await checkLineOf(page).innerText()
    await freshLoad(page)
    expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
    await paperReturn_openContinue(page)
    await expect(LINE1(page)).toContainText('Choose a date')
    await typeReturn(page, entryCounter(), E1)
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
    await paperReturn_openPreview(page)
    expect(await returnLinesOf(page)).toEqual(first)
    expect(await checkLineOf(page).innerText()).toBe(firstCheck)
    expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
  })

  test('E2 mid-day Day 7 gives $74 and the same end', async ({ page, a11y }) => {
    a11y.notApplicable('E2 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, E2)
    await expectRows(page, { usable: '$74', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
    await paperReturn_openPreview(page)
    await expect(checkLineOf(page)).toHaveText(E1_CHECK)
    const costs = await page
      .locator('[data-sheet-section]', { hasText: 'Money left at the end of each day' })
      .innerText()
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
        end: `${paperReturn_MINUS}$38 short`,
        first: `Day 11, Fri Dec 11, ${paperReturn_MINUS}$8 short (does not include: ${CARD_LINE.replace('does not include: ', '')})`,
      },
      { usable: CARD_LINE, end: CARD_LINE },
    )
  })

  test('E7 nothing is stored, no file is read, and the forecast is rebuilt from typed values alone', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('E7 repeats the screens that E1 and A1 check')
    await paperReturn_openStart(page)
    expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
    await paperReturn_openContinue(page)
    await expect(page.locator('input[type="file"]')).toHaveCount(0)
    await typeReturn(page, entryCounter(), E1)
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    expect(await storageOf(page)).toEqual({ local: 0, session: 0, cookie: '', databases: 0 })
    await press(page, 'Change my values')
    await expect(LINE1(page)).toBeFocused()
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
      await paperReturn_openPreview(page)
      expect(valueOf(await returnLinesOf(page), 'Card access')).toBe(access)
    })
  }

  test('E10 today values after a new load count the card once', async ({ page, a11y }) => {
    a11y.notApplicable('E10 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, e9('Not available'))
    await expectRows(page, { usable: '$0', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
    await freshLoad(page)
    await paperReturn_openContinue(page)
    await typeReturn(page, entryCounter(), { ...e9('Available'), cash: '50', card: '0' })
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    await expectRows(page, { usable: '$50', endLabel: END_LABEL, end: '$50', first: NONE_INSIDE })
  })

  test('E11 a plan of 21 days shows its end', async ({ page, a11y }) => {
    a11y.notApplicable('E11 repeats the screens that E1 and A1 check')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await typeReturn(page, entryCounter(), E11)
    await expect(page.getByText('Plan end: Day 21, Mon Dec 21', { exact: true })).toBeVisible()
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    await expectRows(page, {
      usable: '$70',
      endLabel: 'End of plan, Day 21, Mon Dec 21',
      end: `${paperReturn_MINUS}$70 short`,
      first: `Day 15, Tue Dec 15, ${paperReturn_MINUS}$10 short`,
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

  test('E3 Renee confirmed $15 payment, Day 9 return, rebuilds and reprints with neither Day 9 minimum charged again', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('E3 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, E3)
    await expect(paperReturn_summary(page)).toHaveText(SUMMARY_REBUILT)
    await expectRows(page, {
      usable: '$45',
      endLabel: END_LABEL,
      end: `${paperReturn_MINUS}$5 short`,
      first: `Day 14, Mon Dec 14, ${paperReturn_MINUS}$5 short`,
    })
    await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toHaveCount(0)
    await paperReturn_openPreview(page)
    await expectDayFigures(page, [
      [10, '\\$35'],
      [11, '\\$25'],
      [12, '\\$15'],
      [13, '\\$5'],
      [14, `${paperReturn_MINUS}\\$5 short`],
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
      `End of plan, Day 14, Mon Dec 14: ${paperReturn_MINUS}$5 short. First short day: Day 14, Mon Dec 14, ${paperReturn_MINUS}$5 short.`,
    )
    // Row P1: E3's reprint with the Requests box ticked is at most 5 pages.
    await expect(page.getByRole('checkbox', { name: 'Requests and their terms', exact: true })).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Code to continue later', exact: true })).not.toBeChecked()
    const pdf = await paperReturn_writePdf(page, 'artifacts/paper-return/e3-renee-day9-reprint.pdf')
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
      end: `${paperReturn_MINUS}$30 short`,
      first: `Day 12, Sat Dec 12, ${paperReturn_MINUS}$10 short`,
    })
    await paperReturn_openPreview(page)
    await expectDayFigures(page, [
      [9, '\\$20'],
      [13, `${paperReturn_MINUS}\\$20 short`],
      [14, `${paperReturn_MINUS}\\$30 short`],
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
      end: `${paperReturn_MINUS}$5 short`,
      first: `Day 14, Mon Dec 14, ${paperReturn_MINUS}$5 short`,
    })
    await paperReturn_openPreview(page)
    await expectDayFigures(page, [
      [9, '\\$45'],
      [13, '\\$5'],
      [14, `${paperReturn_MINUS}\\$5 short`],
    ])
    const lines = await returnLinesOf(page)
    const cardLine = lines.find((line) => line.label === 'Card bill request for line 10, Credit card minimum')
    expect(cardLine?.number).toBe('11')
    expect(cardLine?.value).toContain('Status: [CONFIRMED]')
    expect(cardLine?.value).toContain('Confirmed payment, and paid or not: $15 (not paid)')
    await expect(checkLineOf(page)).toHaveText(
      `End of plan, Day 14, Mon Dec 14: ${paperReturn_MINUS}$5 short. First short day: Day 14, Mon Dec 14, ${paperReturn_MINUS}$5 short.`,
    )
  })

  test('E8 today values on Renee sheet differ from E4 and the prompt is the same', async ({ page, a11y }) => {
    a11y.notApplicable('E8 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, E8)
    await expectRows(page, {
      usable: '$55',
      endLabel: END_LABEL,
      end: `${paperReturn_MINUS}$35 short`,
      first: `Day 11, Fri Dec 11, ${paperReturn_MINUS}$5 short`,
    })
    await expect(page.getByText(PROMPT, { exact: true })).toBeVisible()
    await paperReturn_openPreview(page)
    await expectDayFigures(page, [
      [9, '\\$15'],
      [10, '\\$5'],
      [11, `${paperReturn_MINUS}\\$5 short`],
      [14, `${paperReturn_MINUS}\\$35 short`],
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
      end: `${paperReturn_MINUS}$35 short`,
      first: `Day 11, Fri Dec 11, ${paperReturn_MINUS}$5 short`,
    })
  })

  test('Q1 two costs from before the day I counted are asked about', async ({ page, a11y }) => {
    await typeAndRebuild(page, Q1)
    await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toBeVisible()
    for (const legend of [CONTACT, FAMILY_Q]) {
      const asked = questionGroup(page, legend)
      await expect(asked.getByRole('radio', { name: 'Paid', exact: true })).not.toBeChecked()
      await expect(asked.getByRole('radio', { name: 'Still owed', exact: true })).not.toBeChecked()
      await expect(asked.getByRole('radio', { name: 'Drop it from my plan', exact: true })).not.toBeChecked()
    }
    await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_SHOWS }, { end: Q1_LINE })
    await a11y.check('continue/partial')
  })

  test('Q2 both paid leaves no line and no short day', async ({ page, a11y }) => {
    a11y.notApplicable('Q2 repeats the screen that Q1 checks')
    await answerQ1(page, { option: 'Paid' })
    await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
    await paperReturn_openPreview(page)
    const lines = await returnLinesOf(page)
    expect(lines.slice(8).map((line) => line.label)).toEqual(['Food', 'Bus'])
  })

  test('Q3 still owed counts on the day I counted', async ({ page, a11y }) => {
    a11y.notApplicable('Q3 repeats the screen that Q1 checks')
    await answerQ1(page, { option: 'Still owed' })
    await expectRows(page, {
      usable: '$70',
      endLabel: END_LABEL,
      end: `${paperReturn_MINUS}$60 short`,
      first: `Day 9, Wed Dec 9, ${paperReturn_MINUS}$10 short`,
    })
    await paperReturn_openPreview(page)
    const family = valueOf(await returnLinesOf(page), 'Family contribution') ?? ''
    expect(family.endsWith('Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7')).toBe(true)
  })

  test('Q4 still owed from Day 10', async ({ page, a11y }) => {
    a11y.notApplicable('Q4 repeats the screen that Q1 checks')
    await answerQ1(page, { option: 'Still owed', on: 'Day 10, Thu Dec 10' })
    await expectRows(page, {
      usable: '$70',
      endLabel: END_LABEL,
      end: `${paperReturn_MINUS}$60 short`,
      first: `Day 10, Thu Dec 10, ${paperReturn_MINUS}$20 short`,
    })
  })

  test('Q5 still owed after the plan ends is not in the end figure', async ({ page, a11y }) => {
    a11y.notApplicable('Q5 repeats the screen that Q1 checks')
    await answerQ1(page, { option: 'Still owed', after: '2026-12-20' })
    await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_INSIDE })
    await paperReturn_openPreview(page)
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
    await paperReturn_openPreview(page)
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
      { end: Q1_LINE.replace('Prepaid phone, due before the count, not marked paid or still owed; ', '') },
    )
    await paperReturn_openPreview(page)
    await expect(checkLineOf(page)).toHaveText(
      `End of plan, Day 14, Mon Dec 14: $0 (${FAMILY_LINE_Q}). First short day: ${NONE_SHOWS}.`,
    )
  })

  test('R1 Rebuild on the empty form stores nothing and shows four errors', async ({ page, a11y }) => {
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await press(page, 'Rebuild my figures')
    for (const message of ['Enter the date for Day 1.', MSG_CASH, MSG_CARD, MSG_ACCESS]) {
      await expect(page.getByText(message, { exact: true })).toBeVisible()
    }
    await expect(page.getByText('Choose the day for line 3.', { exact: true })).toHaveCount(0)
    await expect(paperReturn_summary(page)).toHaveText(FOUR)
    await expect(LINE1(page)).toBeFocused()
    await expect(page.getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
    await a11y.check('continue/error')
  })

  test('R2 with Line 1 filled the Line 3 error shows and focus goes to the Line 3 box', async ({ page, a11y }) => {
    a11y.notApplicable('R2 repeats the screen that R1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await press(page, 'Rebuild my figures')
    await pickDate(LINE1(page), '2026-12-01')
    await press(page, 'Rebuild my figures')
    for (const message of ['Choose the day for line 3.', MSG_CASH, MSG_CARD, MSG_ACCESS]) {
      await expect(page.getByText(message, { exact: true })).toBeVisible()
    }
    await expect(page.getByText('Enter the date for Day 1.', { exact: true })).toHaveCount(0)
    await expect(paperReturn_summary(page)).toHaveText(FOUR)
    await expect(LINE3(page)).toBeFocused()
  })

  test('R3 the parse messages show beside their boxes', async ({ page, a11y }) => {
    a11y.notApplicable('R3 repeats the screen that R1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await pickDate(LINE1(page), '2026-12-01')
    await pickOption(LINE3(page), 'Day 7, Mon Dec 7')
    await amountIn(page, 'Line 4: Cash').fill('abc')
    await amountIn(page, 'Line 5: Card').fill('1.234')
    await pick(page, 'Line 6: Card access', 'Available')
    await press(page, 'Rebuild my figures')
    await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.', { exact: true })).toBeVisible()
    await expect(page.getByText('Use no more than two digits after the point.', { exact: true })).toBeVisible()
    await expect(paperReturn_summary(page)).toHaveText('2 things to fix. Nothing is kept yet.')
  })

  test('R7 card bill block errors, confirmed day visibility, blanking reset, extras cap and cost removal', async ({
    page,
    a11y,
  }) => {
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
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
    await expect(selectControl(block, 'Confirmed from day')).toHaveCount(0)
    await press(page, 'Rebuild my figures')
    await expect(block.getByText('Enter the confirmed payment for this status.', { exact: true })).toBeVisible()

    const paymentBox = block
      .getByRole('group', { name: 'Confirmed payment', exact: true })
      .getByLabel('Amount in dollars')
    await paymentBox.fill('15')
    const fromDay = selectControl(block, 'Confirmed from day')
    const throughDay = selectControl(block, 'Confirmed through day')
    const onDay = selectControl(block, 'Confirmed on')
    await expect(fromDay).toBeVisible()
    await expect(throughDay).toBeVisible()
    await expect(onDay).toBeVisible()
    await press(page, 'Rebuild my figures')
    await expect(block.getByText('Choose the day the confirmed payment starts.', { exact: true })).toBeVisible()

    await pickOption(fromDay, 'Day 10, Thu Dec 10')
    await pickOption(throughDay, 'Day 9, Wed Dec 9')
    await pickOption(onDay, 'Day 2, Wed Dec 2')
    await press(page, 'Rebuild my figures')
    await expect(block.getByText('The last day is before the first day.', { exact: true })).toBeVisible()

    // Blanking confirmed payment hides the three day boxes and resets them to Choose a day.
    await paymentBox.fill('')
    await expect(fromDay).toHaveCount(0)
    await paymentBox.fill('15')
    await expect(fromDay).toContainText('Choose a day')
    await expect(throughDay).toContainText('Choose a day')
    await expect(onDay).toContainText('Choose a day')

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
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await typeReturn(page, entryCounter(), {
      ...E1,
      costs: [
        ...E1.costs,
        { label: 'Family contribution', amount: '60', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' },
      ],
      owed: [{ cost: 'Line 11: Family contribution', due: 'Day 9, Wed Dec 9', after: '2026-12-06' }],
    })
    await press(page, 'Rebuild my figures')
    await expect(page.getByText('Choose a day before the day I counted.', { exact: true })).toBeVisible()
    await expect(page.getByText('Choose the day I counted, or a later day.', { exact: true })).toBeVisible()
    await expect(paperReturn_summary(page)).toHaveText('2 things to fix. Nothing is kept yet.')
  })

  test('R9 a withdrawal needs a card that can be used', async ({ page, a11y }) => {
    a11y.notApplicable('R9 repeats the screen that R1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await pickDate(LINE1(page), '2026-12-01')
    await pickOption(LINE3(page), 'Day 7, Mon Dec 7')
    await amountIn(page, 'Line 4: Cash').fill('32')
    await page
      .getByRole('group', { name: 'Line 5: Card', exact: true })
      .getByRole('checkbox', { name: 'No card' })
      .check()
    await press(page, 'Add a withdrawal')
    const row = page.getByRole('group', { name: 'Withdrawal', exact: true })
    await pickOption(selectControl(row, 'Day of the withdrawal'), 'Day 7, Mon Dec 7')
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
      row.getByText('A withdrawal needs a card that can be used. Card access is not marked Available.', {
        exact: true,
      }),
    ).toBeVisible()
  })

  test('R10 a new Day 1 clears the days that fall outside the plan and keeps a typed date', async ({ page, a11y }) => {
    a11y.notApplicable('R10 repeats the screen that R1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await pickDate(LINE1(page), '2026-12-01')
    await pickOption(LINE3(page), 'Day 9, Wed Dec 9')
    const counter = entryCounter()
    await addCost(page, counter, { label: 'Phone', amount: '10', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
    await addCost(page, counter, { label: 'Rent', amount: '20', after: '2026-12-30', permitted: 'Cash only' })
    await pickDate(LINE1(page), '2026-12-20')
    await expect(LINE3(page)).toContainText('Choose a day')
    await press(page, 'Change Phone')
    await expect(selectControl(page, 'Day')).toContainText('Choose a day')
    await press(page, 'Close this cost')
    await press(page, 'Change Rent')
    await expect(dateControl(page, 'Date')).toContainText('Dec 30, 2026')
  })

  // ---------------------------------------------------------------------------------------------- the draft, the store and the leave rules

  test('F1 typed values survive Back to start and return, and nothing was stored', async ({ page, a11y }) => {
    a11y.notApplicable('F1 repeats the screen that A1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await pickDate(LINE1(page), '2026-12-01')
    await amountIn(page, 'Line 4: Cash').fill('32')
    await addCost(page, entryCounter(), { label: 'Food', amount: '6', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
    await press(page, 'Back to start')
    // Security audit PS-03: an unsaved draft shows Clear my work in the foot, while no session has been stored.
    await expect(page.getByRole('button', { name: 'Clear my work' })).toHaveCount(1)
    await paperReturn_openContinue(page)
    await expect(LINE1(page)).toContainText('Dec 1, 2026')
    await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('32')
    await expect(page.getByText('Line 9: Food', { exact: true })).toBeVisible()
  })

  test('F2 a pagehide and a restoring pageshow drop the typing', async ({ page, a11y }) => {
    a11y.notApplicable('F2 repeats the screen that A1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await pickDate(LINE1(page), '2026-12-01')
    await amountIn(page, 'Line 4: Cash').fill('32')
    await press(page, 'Back to start')
    await page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    })
    await expect(paperReturn_heading(page, START_HEADING)).toBeVisible()
    await paperReturn_openContinue(page)
    await expect(LINE1(page)).toContainText('Choose a date')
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
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await typeReturn(page, entryCounter(), E1)
    expect(await prevented()).toBe(false)
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    expect(await prevented()).toBe(true)
  })

  test('F4 a loaded example blocks the screen until Clear my work', async ({ page, a11y }) => {
    await paperReturn_openStart(page)
    await press(page, 'Try an example')
    await press(page, "Load Dana's example")
    await expectPicture(page)
    await backToStart(page)
    await paperReturn_openContinue(page)
    await expect(
      page.getByText(
        'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
        {
          exact: true,
        },
      ),
    ).toBeVisible()
    await expect(page.locator('main').getByRole('button')).toHaveText([
      'Open an encrypted plan from this device',
      'Clear my work',
      'Back to start',
    ])
    await expect(LINE1(page)).toHaveCount(0)
    await a11y.check('continue/fictional')
    await page.locator('main').getByRole('button', { name: 'Clear my work' }).click()
    await expect(paperReturn_heading(page, 'Clear my work')).toBeFocused()
  })

  test('F5 a rebuilt sheet comes back as its draft, and a second Rebuild leaves one set of costs', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F5 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, E1)
    await press(page, 'Change my values')
    await press(page, 'Back to start')
    await paperReturn_openContinue(page)
    await expect(LINE1(page)).toContainText('Dec 1, 2026')
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    await paperReturn_openPreview(page)
    expect(await returnLinesOf(page)).toHaveLength(10)
  })

  test('F6 a session changed on the Enter screen blocks the screen', async ({ page, a11y }) => {
    a11y.notApplicable('F6 repeats the screen that F4 checks')
    await typeAndRebuild(page, E1)
    await press(page, 'Show my money picture')
    await expectPicture(page)
    await editFromPicture(page)
    await expect(paperReturn_heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-daily')
    await press(page, 'Change Food')
    await page.getByLabel('What it is', { exact: true }).fill('Groceries')
    await submitEnter(page)
    await expectPicture(page)
    await backToStart(page)
    await paperReturn_openContinue(page)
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
    await expect(LINE1(page)).toContainText('Dec 1, 2026')
    await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('32')
    await press(page, 'Rebuild my figures')
    await expect(result(page)).toBeFocused()
    await expect(paperReturn_group(page, CONTACT).getByRole('radio', { name: 'Paid', exact: true })).not.toBeChecked()
    await expectRows(page, { usable: '$70', endLabel: END_LABEL, end: '$0', first: NONE_SHOWS }, { end: Q1_LINE })
  })

  test('F9 clearing from the foot drops the held draft with the session', async ({ page, a11y }) => {
    a11y.notApplicable('F9 repeats the screens that E1 and A1 check')
    await typeAndRebuild(page, E1)
    await press(page, 'Change my values')
    await press(page, 'Clear my work')
    await press(page, 'Clear my work now')
    await expect(paperReturn_heading(page, 'No work is held on this page')).toBeFocused()
    await press(page, 'Back to start')
    await paperReturn_openContinue(page)
    await expect(LINE1(page)).toContainText('Choose a date')
    await expect(page.locator('main strong')).toHaveCount(0)
  })

  // ---------------------------------------------------------------------------------------------- keyboard, accessibility and print

  test('K1 the empty form has these stops', async ({ page, a11y }) => {
    a11y.notApplicable('K1 repeats the screen that A1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    expect(await tabStops(page)).toEqual([
      'Open from this device',
      'Line 1, word 1',
      'Line 1, word 2',
      'Line 1, word 3',
      'Line 1, word 4',
      'Line 1, word 5',
      'Line 1, word 6',
      'Add another line',
      'Read my code',
      'Clear the words',
      'Scan a code',
      'Choose a date',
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
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await a11y.check('continue/empty')
  })

  test('A2 every typed box has autocomplete and spellcheck off, and no box takes a file', async ({ page, a11y }) => {
    a11y.notApplicable('A2 repeats the screen that A1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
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
    await expectPicture(page)
    await editFromPicture(page)
    await expect(paperReturn_heading(page, ENTER_HEADING)).toBeFocused()
    await openPlanDates(page)
    await expect(
      page.getByText('These dates are fixed because a sheet was printed with them.', { exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /Day 1: the day I counted this money/ })).toHaveCount(0)
  })

  test('L2 closed cost rows read their line numbers and a card bill request offers its cost line', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('L2 repeats the screen that A1 checks')
    await paperReturn_openStart(page)
    await paperReturn_openContinue(page)
    await typeReturn(page, entryCounter(), E4)
    await press(page, 'Close this cost')
    await expect(page.locator('main strong')).toHaveText(['Line 9: Essentials', 'Line 10: Credit card minimum'])
    await expect(
      paperReturn_group(page, 'Which cost line is the card bill?').getByRole('radio', {
        name: 'Line 10: Credit card minimum',
        exact: true,
      }),
    ).toBeChecked()
  })

  for (const [row, id, spec] of [
    ['E1', 'e1-day7', E1],
    ['E2', 'e2-day7-mid', E2],
  ] as const) {
    test(`P1 the reprint of ${row} holds at most 5 pages without code and 6 with the resume code ticked`, async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('P1 repeats the screens that E1 and A1 check')
      await typeAndRebuild(page, spec)
      await paperReturn_openPreview(page)
      const code = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
      await expect(code).toBeChecked()
      const withCode = await paperReturn_writePdf(page, `artifacts/paper-return/${id}-reprint-with-code.pdf`)
      if (withCode !== null) {
        test.info().annotations.push({ type: 'pdf-pages-with-code', description: String(withCode.count) })
        expect(withCode.count).toBeLessThanOrEqual(6)
        for (const text of withCode.texts) expect(text).toContain(squash('Self-prepared and user-reported'))
      }
      await code.uncheck()
      const without = await paperReturn_writePdf(page, `artifacts/paper-return/${id}-reprint-no-code.pdf`)
      if (without !== null) expect(without.count).toBeLessThanOrEqual(5)
    })
  }
})

// --- resume-code ---

const DANA =
  'basalt balloon oregano lodge bloom kale aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'

const JOHN =
  'bedroll moss oregano lodge bloom wildcat aviary juniper brush croquet banana goat briskly swallow drawer axle agate kernel bagel monocle kiln cookie arctic saddle local doorway sieve banana abalone elixir'

const RENEE = 'barbell bucket oregano lovebird jonquil mesa castle dugout cobalt moth abalone jonquil'

const OWN =
  'basalt acacia oregano lodge bloom bundle aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'

const EARLIER =
  'alder balloon oregano lodge bloom dingo aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'

const DAY7_UNPAID =
  'beeswax balloon oriole hallway airy leek gust chowder secure anew pickle canvas drawer omelet marsh filbert aroma carrot bottle drawer lookout silk dogwood lintel valid sheep build kiln closet boot abalone gypsum'

const resumeCode_MINUS = '−'

const resumeCode_ORIGIN = E2E_ORIGIN

const SHEET_SECTION = 'section[aria-labelledby="sheet-resumeCode"]'

const linesOf = (text: string): string[] => {
  const each = text.split(' ')
  const lines: string[] = []
  for (let at = 0; at < each.length; at += 6) lines.push(each.slice(at, at + 6).join(' '))
  return lines
}

const resumeCode_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const wordBox = (page: Page) => page.getByLabel('Line 1, word 1', { exact: true })

const gridInputs = (page: Page) => page.locator('[data-code-grid] input')

const gridWords = async (page: Page): Promise<string> =>
  (
    await gridInputs(page).evaluateAll((all) =>
      all.map((el) => (el instanceof HTMLInputElement ? el.value.trim() : '')),
    )
  )
    .filter((word) => word !== '')
    .join(' ')

const resumeCode_figures = (page: Page) => page.locator('dl')

async function resumeCode_stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.print = () => undefined
  })
}

async function resumeCode_openStart(page: Page, clock = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(clock))
  await resumeCode_stubPrint(page)
  await page.goto('/')
  await expect(resumeCode_heading(page, START_HEADING)).toBeVisible()
}

async function resumeCode_loadExample(page: Page, who: 'Dana' | 'John' | 'Renee' = 'John'): Promise<void> {
  await resumeCode_openStart(page)
  await press(page, 'Try an example')
  await press(page, `Load ${who}'s example`)
  await expectPicture(page)
}

async function resumeCode_openContinue(page: Page): Promise<void> {
  await press(page, 'Open a saved plan')
  await expect(resumeCode_heading(page, 'Continue my work')).toBeFocused()
}

async function sheetWords(page: Page): Promise<string[]> {
  return (await page.locator(`${SHEET_SECTION} [data-sheet-code] li`).allInnerTexts()).map((line) =>
    line
      .replace(/^\d+\s+/, '')
      .trim()
      .split(/\s+/)
      .join(' '),
  )
}

async function shapeOf(
  page: Page,
  block: string,
): Promise<{ rows: number[]; labels: number; split: number; widest: number; narrowest: number }[]> {
  return page.locator(block).evaluate((list) =>
    [...list.querySelectorAll(':scope > li')].map((line) => {
      const spans = [...line.querySelectorAll(':scope > span')]
      const wordsOnly = spans.slice(1)
      const tops = new Map<number, number>()
      let split = 0
      let widest = 0
      let narrowest = Infinity
      for (const word of wordsOnly) {
        const box = word.getBoundingClientRect()
        tops.set(Math.round(box.top), (tops.get(Math.round(box.top)) ?? 0) + 1)
        const range = document.createRange()
        range.selectNodeContents(word)
        if (range.getClientRects().length > 1) split += 1
        widest = Math.max(widest, Math.max(...[...range.getClientRects()].map((rect) => rect.width)))
        narrowest = Math.min(narrowest, box.width)
      }
      return {
        rows: [...tops.entries()].toSorted((a, b) => a[0] - b[0]).map(([, count]) => count),
        labels: spans.length - wordsOnly.length,
        split,
        widest,
        narrowest,
      }
    }),
  )
}

const SERIFS = [
  "'Iowan Old Style'",
  "'Palatino Linotype'",
  'Palatino',
  "'Book Antiqua'",
  'Georgia',
  "'Times New Roman'",
  'serif',
]

const useSerif = async (page: Page, face: string): Promise<void> => {
  await page.evaluate((found) => document.documentElement.style.setProperty('--serif', found), face)
}

async function fillWidest(page: Page, block: string): Promise<string[]> {
  return page.locator(block).evaluate(
    (list, listed) => {
      const lines = [...list.querySelectorAll(':scope > li')]
      const sample = lines[0]?.querySelectorAll(':scope > span')[1]
      if (sample === undefined) return []
      const style = getComputedStyle(sample)
      const context = document.createElement('canvas').getContext('2d')
      if (context === null) return []
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const widest = listed
        .map((word) => ({ word, width: context.measureText(word).width }))
        .toSorted((a, b) => b.width - a.width)
        .slice(0, 6)
        .map((entry) => entry.word)
      for (const line of lines) {
        ;[...line.querySelectorAll(':scope > span')].slice(1).forEach((span, at) => {
          span.textContent = widest[at] ?? ''
        })
      }
      return widest
    },
    [...RESUME_WORDS],
  )
}

// ================================================================ stage D: the square and Scan a code

const COMPACT_DANA = compactOf(DANA.split(' '))

const SQUARE_NAME = 'A square code that holds the same numbers as the words'

const SQUARE_CAPTION = 'The same code as a square'

const NOT_A_CODE = 'ZZ-TEXT-OF-ANOTHER-SQUARE-9X'

type Square = { size: number; path: string }

const squares = (page: Page, scope: string) => page.locator(`${scope} svg[data-qr-square]`)

async function readSquare(page: Page, scope: string): Promise<Square> {
  return squares(page, scope)
    .first()
    .evaluate((svg) => ({
      size: Number((svg.getAttribute('viewBox') ?? '').split(' ')[2]),
      path: svg.querySelector('path')?.getAttribute('d') ?? '',
    }))
}

async function installCamera(
  page: Page,
  options: { square: Square | null; refuse: string | null; hold?: boolean },
): Promise<void> {
  await page.evaluate(({ square, refuse, hold }) => {
    const root = document.documentElement
    root.dataset['cameraAsks'] = '0'
    root.dataset['cameraTracks'] = ''
    root.dataset['cameraShow'] = hold === true ? 'no' : 'yes'
    const tracks: MediaStreamTrack[] = []
    const publish = (): void => {
      root.dataset['cameraTracks'] = tracks.map((track) => track.readyState).join(',')
    }
    MediaDevices.prototype.getUserMedia = (): Promise<MediaStream> => {
      root.dataset['cameraAsks'] = String(Number(root.dataset['cameraAsks']) + 1)
      if (refuse !== null) return Promise.reject(new DOMException('refused for the test', refuse))
      const scale = 8
      const canvas = document.createElement('canvas')
      canvas.width = (square?.size ?? 40) * scale
      canvas.height = (square?.size ?? 40) * scale
      const context = canvas.getContext('2d')
      let frame = 0
      const draw = (): void => {
        if (context === null) return
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.fillStyle = '#000000'
        if (root.dataset['cameraShow'] !== 'no') {
          for (const run of (square?.path ?? '').matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
            context.fillRect(Number(run[1]) * scale, Number(run[2]) * scale, Number(run[3]) * scale, scale)
          }
        }
        frame += 1
        context.fillRect(2 + (frame % 20), 2, 3, 3)
      }
      draw()
      const timer = setInterval(draw, 60)
      const stream = canvas.captureStream(15)
      for (const track of stream.getTracks()) {
        tracks.push(track)
        const stop = track.stop.bind(track)
        track.stop = () => {
          clearInterval(timer)
          stop()
          publish()
        }
      }
      publish()
      return Promise.resolve(stream)
    }
  }, options)
}

async function installDetector(page: Page, kind: 'none' | 'qr' | 'noqr', found = ''): Promise<void> {
  await page.evaluate(
    ({ kind: which, found: finds }) => {
      document.documentElement.dataset['detectText'] = finds
      if (which === 'none') {
        Reflect.deleteProperty(window, 'BarcodeDetector')
        return
      }
      const formats = which === 'qr' ? ['qr_code', 'aztec'] : ['ean_13']
      Reflect.set(
        window,
        'BarcodeDetector',
        class {
          static getSupportedFormats(): Promise<string[]> {
            return Promise.resolve(formats)
          }
          detect(): Promise<{ rawValue: string }[]> {
            const current = document.documentElement.dataset['detectText'] ?? ''
            if (current === 'throw') return Promise.reject(new Error('a frame that cannot be read'))
            return Promise.resolve(current === '' ? [] : [{ rawValue: current }])
          }
        },
      )
    },
    { kind, found },
  )
}

const cameraAsks = async (page: Page): Promise<number> =>
  Number(await page.locator('html').getAttribute('data-camera-asks'))

const trackStates = async (page: Page): Promise<string> =>
  (await page.locator('html').getAttribute('data-camera-tracks')) ?? ''

async function clearWork(page: Page): Promise<void> {
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
}

async function openScanning(
  page: Page,
  options: { refuse?: string; blank?: boolean; hold?: boolean; detector?: 'none' | 'qr' | 'noqr'; text?: string } = {},
): Promise<Square> {
  await resumeCode_loadExample(page)
  await openWeekSheet(page)
  const square = await readSquare(page, SHEET_SECTION)
  await clearWork(page)
  await resumeCode_openContinue(page)
  await installCamera(page, {
    square: options.blank === true ? null : square,
    refuse: options.refuse ?? null,
    hold: options.hold === true,
  })
  await installDetector(page, options.detector ?? 'none', options.text)
  return square
}

const scanButton = (page: Page) => page.getByRole('button', { name: 'Scan a code', exact: true })

const stopButton = (page: Page) => page.getByRole('button', { name: 'Stop the camera', exact: true })

const resumeCode_video = (page: Page) => page.locator('video[aria-label="Camera view for reading a code"]')

const resumeCode_status = (page: Page) => page.locator('[data-scan-panel] [data-scan-status]')

const CAMERA_NOTE =
  'The camera is only used to read the square. This page does not record or send what it sees. My browser will ask me first.'

const RESULT = (page: Page) => page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })

test.describe('resume-code', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  // ---------------------------------------------------------------- week sheet resume code

  test('RS1 RS2 RS7 RS9: John on My week sheet holds his 30 words in 5 lines, marked FICTIONAL, and toggles cleanly', async ({
    page,
    a11y,
  }) => {
    await resumeCode_loadExample(page, 'John')
    await openWeekSheet(page)
    await expect(page).toHaveTitle(`My week sheet - ${resumeCode_name}`)
    const box = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
    await expect(box).toBeChecked()
    await expect(
      page.getByText('My words and a square, made from the same values as the return values.', { exact: false }),
    ).toBeVisible()
    const section = page.locator(SHEET_SECTION)
    await expect(section.getByRole('heading', { level: 2, name: 'My code to continue later' })).toBeVisible()
    await expect(section).toContainText('30 words in 5 lines')
    expect(await sheetWords(page)).toEqual(linesOf(JOHN))
    await box.uncheck()
    await expect(section).toHaveCount(0)
    await box.check()
    await expect(section).toBeVisible()
    await a11y.check('week-sheet/fictional')
  })

  test("RS2: Renee's sheet holds her 12 words in 2 lines", async ({ page, a11y }) => {
    await resumeCode_loadExample(page, 'Renee')
    await openWeekSheet(page)
    const section = page.locator(SHEET_SECTION)
    await expect(section).toContainText('12 words in 2 lines')
    expect(await sheetWords(page)).toEqual(linesOf(RENEE))
    a11y.notApplicable('the sheet is checked on John')
  })

  test('RS3 RS7: a changed cost changes the words on My week sheet', async ({ page, a11y }) => {
    await resumeCode_openStart(page)
    await openEnter(page)
    await typeDana(page, entryCounter())
    await submitEnter(page)
    await expectPicture(page)
    await openWeekSheet(page)
    const first = await sheetWords(page)
    expect(first.length).toBeGreaterThanOrEqual(2)
    await a11y.check('week-sheet/filled')
    await press(page, 'Back to my money picture')
    await expectPicture(page)
    await editFromPicture(page)
    await expect(resumeCode_heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-daily')
    await press(page, 'Change Bus')
    await costBox(page)
      .getByRole('group', { name: /^Amount/ })
      .getByLabel('Amount in dollars')
      .fill('5')
    await press(page, 'Close this cost')
    await submitEnter(page)
    await expectPicture(page)
    await openWeekSheet(page)
    const second = await sheetWords(page)
    expect(second).not.toEqual(first)
  })

  test('RS4: About names the QR libraries behind the square', async ({ page, a11y }) => {
    await resumeCode_openStart(page)
    await openAbout(page)
    await expect(
      page.getByText(
        'Squares are drawn with qrcode and dijkstrajs (MIT licence) and read with jsQR (Apache 2.0 licence).',
        { exact: true },
      ),
    ).toBeVisible()
    await closeAbout(page)
    a11y.notApplicable('About dialog checked in smoke/accessibility')
  })

  test('RZ5: the copy-by-hand view holds the heading, the lines as Line n: words, and the three notes', async ({
    page,
    a11y,
  }) => {
    await resumeCode_loadExample(page)
    await openWeekSheet(page)
    await press(page, 'Copy by hand instead')
    await expect(resumeCode_heading(page, 'Copy by hand')).toBeFocused()
    const text = (await page.locator('main pre').textContent()) ?? ''
    const rows = text.split('\n')
    const at = rows.indexOf('My code to continue later')
    expect(at).toBeGreaterThan(0)
    expect(rows.slice(at, at + 7)).toEqual([
      'My code to continue later',
      '30 words in 5 lines',
      ...linesOf(JOHN).map((line, index) => `Line ${index + 1}: ${line}`),
    ])
    expect(rows[at + 7]).toBe(
      'To continue, go to the website address at the foot of this page, choose Continue my work, and type these words. Capital letters, spaces and the line numbers do not matter.',
    )
    expect(rows[at + 9]).toBe('Keep this sheet private. Anyone who sees these words can read the numbers in them.')
    expect(rows.slice(at).join('\n')).not.toMatch(/square|camera|scan/i)
    expect(text).not.toContain(compactOf(DANA.split(' ')))
    expect(text).not.toContain('The same code as a square')
    await a11y.check('copy/fictional')
  })

  test.describe('the shape of a line of six words', () => {
    test.describe('on a phone', () => {
      test.use({ viewport: { width: 390, height: 844 } })
      test('RL2: the sheet on a phone has three rows of two, with its number once, and no word splits', async ({
        page,
        a11y,
      }) => {
        await resumeCode_loadExample(page)
        await openWeekSheet(page)
        for (const face of SERIFS) {
          await useSerif(page, face)
          expect(await fillWidest(page, '[data-sheet-code]'), face).toHaveLength(6)
          for (const line of await shapeOf(page, '[data-sheet-code]')) {
            expect(line.rows, face).toEqual([2, 2, 2])
            expect(line.labels, face).toBe(1)
            expect(line.split, face).toBe(0)
          }
        }
        a11y.notApplicable('K1 checks the sheet screen')
      })
    })

    test.describe('on paper', () => {
      test.use({ viewport: { width: 1280, height: 800 } })
      test('RL4: on paper a line of the sheet is one row of six words and none splits', async ({ page, a11y }) => {
        await resumeCode_loadExample(page)
        await openWeekSheet(page)
        await page.emulateMedia({ media: 'print' })
        await page.setViewportSize({ width: 720, height: 960 })
        expect(await fillWidest(page, '[data-sheet-code]')).toHaveLength(6)
        const lines = await shapeOf(page, '[data-sheet-code]')
        expect(lines).toHaveLength(5)
        for (const line of lines) {
          expect(line.rows).toEqual([6])
          expect(line.split).toBe(0)
        }
        a11y.notApplicable('K1 checks the sheet screen')
      })
    })
  })

  // ---------------------------------------------------------------- Continue

  test('RN1 RN14 RN16: Dana’s words give the PRD figures, then the picture, then Continue is open again', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    await expect(page.getByRole('heading', { level: 2, name: 'Use my code' })).toBeVisible()
    await expect(wordBox(page)).toHaveValue('')
    await a11y.check('continue/empty')
    await wordBox(page).fill(linesOf(DANA).join('\n'))
    await expect(page.getByText('18 words so far', { exact: true })).toBeVisible()
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await expect(page.getByText('My code was read.', { exact: true })).toBeVisible()
    await expect(
      page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
    ).toBeVisible()
    await expect(page.locator('#continue-result + p')).toHaveText(
      "Fictional example: these figures come from an example's code.",
    )
    await expect(
      page.getByText(
        'Compare these figures with the Check line on my sheet. If they differ, this code may be from a different day than my sheet.',
        { exact: true },
      ),
    ).toBeVisible()
    const rows = resumeCode_figures(page).locator('> div')
    await expect(rows.nth(0)).toContainText('Usable total')
    await expect(rows.nth(0)).toContainText('$178')
    await expect(rows.nth(1)).toContainText('End of plan, Day 14, Mon Dec 14')
    await expect(rows.nth(1)).toContainText(`${resumeCode_MINUS}$37 short`)
    await expect(rows.nth(2)).toContainText('First short day')
    await expect(rows.nth(2)).toContainText(`Day 11, Fri Dec 11, ${resumeCode_MINUS}$7 short`)
    await a11y.check('continue/filled')
    await press(page, 'Use a different code')
    await expect(wordBox(page)).toBeFocused()
    expect(await gridWords(page)).toBe(DANA)
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await press(page, 'Show my money picture')
    await expectPicture(page)
    await expect(page.getByText('$178').first()).toBeVisible()
    await backToStart(page)
    await resumeCode_openContinue(page)
    expect(await gridWords(page)).toBe('')
    await expect(gridInputs(page)).toHaveCount(6)
    await expect(dateControl(page, 'Line 1: Plan start, Day 1')).toBeVisible()
    await expect(page.getByText('Continuing from paper or a code replaces', { exact: false })).toHaveCount(0)
  })

  test('RN2: Renee’s words give the PRD row', async ({ page, a11y }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    await wordBox(page).fill(RENEE)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    const rows = resumeCode_figures(page).locator('> div')
    await expect(rows.nth(0)).toContainText('$150')
    await expect(rows.nth(1)).toContainText(`${resumeCode_MINUS}$30 short`)
    await expect(rows.nth(2)).toContainText(`Day 12, Sat Dec 12, ${resumeCode_MINUS}$10 short`)
    a11y.notApplicable('the result is checked on Dana’s code')
  })

  test('RN10: after a rebuild from a code, Clear my work leaves no word of it in the box or on the page', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    await wordBox(page).fill(DANA)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await press(page, 'Clear my work now')
    await press(page, 'Back to start')
    await resumeCode_openContinue(page)
    expect(await gridWords(page)).toBe('')
    const body = await page.locator('body').innerText()
    for (const word of new Set(['basalt', 'balloon', 'oregano', 'lodge', 'towpath', 'marigold', 'juniper', 'aviary']))
      expect(body).not.toContain(word)
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
    a11y.notApplicable('Continue with the part is checked on the empty state')
  })

  test('RP12 RN3: a whole pasted page is marked once, gives no buttons for the words, and stays quick', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    const pasted = Array.from({ length: 40 }, (_, at) => `Line ${at}: plumek${at}q zzzzzz${at}`).join('\n')
    await wordBox(page).fill(`${DANA}\n${pasted}`)
    await press(page, 'Read my code')
    await expect(page.getByText(/^\d+ words are not code words\./)).toBeFocused()
    await expect(page.getByText('Did you mean', { exact: true })).toHaveCount(0)
    await expect(page.getByText('No code word is close to it.')).toHaveCount(0)
    await expect(page.getByText('not a code word', { exact: true }).first()).toBeVisible()
    await a11y.check('continue/error')
  })

  test('RN3: a typo is pointed at, the box keeps its words, and a suggestion fixes it', async ({ page, a11y }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    const lines = linesOf(DANA)
    lines[1] = 'aviary juniper brusk croquet banana curious'
    await wordBox(page).fill(lines.join('\n'))
    await press(page, 'Read my code')
    const message = page.getByText('Line 2, word 3 is not one of the code words. Check that word on my sheet.', {
      exact: true,
    })
    await expect(message).toBeFocused()
    expect(await gridWords(page)).toBe(lines.join(' '))
    await expect(page.getByText('not a code word', { exact: true })).toBeVisible()
    await expect(page.getByText('Did you mean', { exact: true })).toBeVisible()
    const chips = page.locator('[data-chip-state]')
    await expect(chips).toHaveCount(3)
    await expect(chips.nth(1)).toHaveAttribute('data-chip-state', 'open')
    await expect(chips.nth(0)).toContainText('Line 1 matches')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toHaveCount(0)
    await a11y.check('continue/error')
    await page.getByRole('button', { name: 'Use brush for line 2, word 3', exact: true }).click()
    await expect(page.getByLabel('Line 2, word 3', { exact: true })).toBeFocused()
    expect(await gridWords(page)).toBe(DANA)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  })

  test('word grid: starts with 6 boxes, Space advances, Backspace steps back, Add another line adds a row, and Line 1 auto-expands', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    await expect(gridInputs(page)).toHaveCount(6)
    await press(page, 'Add another line')
    await expect(gridInputs(page)).toHaveCount(12)
    await expect(page.getByLabel('Line 2, word 1', { exact: true })).toBeFocused()
    await page.keyboard.press('Backspace')
    await expect(page.getByLabel('Line 1, word 6', { exact: true })).toBeFocused()
    await wordBox(page).focus()
    for (const word of DANA.split(' ').slice(0, 6)) {
      await page.keyboard.type(`${word} `)
    }
    await expect(gridInputs(page)).toHaveCount(18)
    await expect(page.getByLabel('Line 2, word 1', { exact: true })).toBeFocused()
    await expect(page.locator('[data-chip-state]').first()).toContainText('Line 1 matches')
    await press(page, 'Clear the words')
    await expect(gridInputs(page)).toHaveCount(6)
    await expect(wordBox(page)).toBeFocused()
    expect(await gridWords(page)).toBe('')
    a11y.notApplicable('Continue empty and error states are checked by RN1 and RN3')
  })

  test('RN4 RN5 RN6: a wrong word in line 2, the last line left off, and an earlier version', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    const lines = linesOf(DANA)
    const wrong = [...lines]
    wrong[1] = 'croquet shiny frame tonic dustpan fern'
    await wordBox(page).fill(wrong.join('\n'))
    await press(page, 'Read my code')
    await expect(
      page.getByText('Line 2 does not match. Read line 2 again, one word at a time. The other lines match.', {
        exact: true,
      }),
    ).toBeFocused()
    const chips = page.locator('[data-chip-state]')
    await expect(chips.nth(1)).toHaveAttribute('data-chip-state', 'check')
    await expect(chips.nth(1)).toContainText('Line 2: check it')
    for (const at of [0, 2]) {
      await expect(chips.nth(at)).toHaveAttribute('data-chip-state', 'matches')
      await expect(chips.nth(at)).toContainText(`Line ${at + 1} matches`)
    }
    await wordBox(page).fill(lines.slice(0, 2).join('\n'))
    await press(page, 'Read my code')
    await expect(
      page.getByText('My code has 3 lines and I have 2. Check my sheet from line 3 on: a line may be missing there.', {
        exact: true,
      }),
    ).toBeFocused()
    await wordBox(page).fill(EARLIER)
    await press(page, 'Read my code')
    await expect(
      page.getByText(
        'This code was made by an earlier version of this site and cannot be read here. My printed sheet still has my numbers: I can type its values instead.',
        { exact: true },
      ),
    ).toBeFocused()
    await expect(dateControl(page, 'Line 1: Plan start, Day 1')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Rebuild my figures', exact: true })).toBeVisible()
    a11y.notApplicable('the error state is checked on the typo')
  })

  test('RN7: with work in memory Continue says so, with no code part and no boxes', async ({ page, a11y }) => {
    await resumeCode_loadExample(page)
    await backToStart(page)
    await resumeCode_openContinue(page)
    await expect(
      page.getByText(
        'Continuing from paper or a code replaces the work on this page. To keep that work, print my week sheet first. Then clear my work.',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Use my code' })).toHaveCount(0)
    await expect(dateControl(page, 'Line 1: Plan start, Day 1')).toHaveCount(0)
    a11y.notApplicable('the blocked state is checked by the paper return suite')
  })

  test('RN8: a code made on Day 7 with costs unpaid asks the same questions and shows no request note', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    await wordBox(page).fill(DAY7_UNPAID)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'Costs from before the day I counted' })).toBeVisible()
    await expect(page.getByText('Contact, $15, due Day 1, Tue Dec 1', { exact: false })).toBeVisible()
    await expect(page.getByText('Family contribution, $23, due Day 5, Sat Dec 5', { exact: false })).toBeVisible()
    await expect(page.getByText('If my sheet has a line that starts', { exact: false })).toHaveCount(0)
    await a11y.check('continue/partial')
  })

  test('RN11 RN15: the box turns off autofill, and only an example code carries the example note', async ({
    page,
    a11y,
  }) => {
    await resumeCode_openStart(page)
    await resumeCode_openContinue(page)
    const box = wordBox(page)
    await expect(box).toHaveAttribute('autocomplete', 'off')
    await expect(box).toHaveAttribute('autocapitalize', 'off')
    await expect(box).toHaveAttribute('autocorrect', 'off')
    await expect(box).toHaveAttribute('spellcheck', 'false')
    await box.fill(OWN)
    await press(page, 'Read my code')
    await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
    await expect(page.getByText("Fictional example: these figures come from an example's code.")).toHaveCount(0)
    a11y.notApplicable('the result is checked on Dana’s code')
  })

  // ---------------------------------------------------------------- privacy

  test('RB1 to RB4: the code never reaches an address, a title, the history state, storage, a request or the console, and a reload clears it', async ({
    page,
    guard,
    a11y,
  }) => {
    const needles = [...new Set(DANA.split(' ').filter((entry) => entry.length >= 5))]
    const seen: string[] = []
    const requests: { method: string; url: string; body: string | null }[] = []
    const logged: string[] = []
    page.on('dialog', (dialog) => void dialog.accept())
    page.on('request', (request) =>
      requests.push({ method: request.method(), url: request.url(), body: request.postData() }),
    )
    page.on('console', (message) => logged.push(message.text()))
    const marker = async (): Promise<void> => {
      expect(page.url()).toBe(resumeCode_ORIGIN)
      const state = await page.evaluate(() => history.state as unknown)
      expect(state).toEqual({
        app: true,
        screen: expect.stringMatching(/^[a-z-]+$/),
        load: expect.stringMatching(/^[0-9a-f]{16}$/),
      })
      const title = await page.title()
      expect(title.endsWith(` - ${resumeCode_name}`) || title === resumeCode_name).toBe(true)
      const held = await page.evaluate(() => ({
        local: Object.entries(localStorage),
        session: Object.entries(sessionStorage),
        cookie: document.cookie,
        windowName: window.name,
      }))
      expect(held).toEqual({ local: [], session: [], cookie: '', windowName: '' })
      seen.push(page.url(), JSON.stringify(state), title, JSON.stringify(held))
    }
    await guard.step('open the example and week sheet', async () => {
      await resumeCode_loadExample(page)
      await openWeekSheet(page)
      await expect(page.locator(SHEET_SECTION)).toBeVisible()
      await marker()
    })
    await guard.step('go to Continue my work in a fresh load, paste and rebuild', async () => {
      await page.reload()
      await expect(resumeCode_heading(page, START_HEADING)).toBeVisible()
      await marker()
      await resumeCode_openContinue(page)
      await wordBox(page).fill(DANA)
      await press(page, 'Read my code')
      await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
      await marker()
    })
    await guard.step('leave', async () => {
      await press(page, 'Show my money picture')
      await expectPicture(page)
      await marker()
    })
    for (const request of requests) {
      expect(request.method, request.url).toBe('GET')
      const address = new URL(request.url)
      expect(address.origin, request.url).toBe(new URL(resumeCode_ORIGIN).origin)
      expect(address.search, request.url).toBe('')
      expect(request.body, request.url).toBeNull()
      seen.push(decodeURIComponent(request.url))
    }
    expect(logged).toEqual([])
    const everything = seen.join('\n').toLowerCase()
    expect(needles.filter((word) => everything.includes(word))).toEqual([])
    await page.reload()
    await expect(resumeCode_heading(page, START_HEADING)).toBeVisible()
    expect(await page.evaluate(() => document.body.innerText)).not.toContain('basalt balloon')
    a11y.notApplicable('the accessibility suite checks these states')
  })

  test.describe('the square', () => {
    test('RQ3 RQ5 RZ2: on the sheet the square is a named svg, is at least 40 mm in print, and is ink on white', async ({
      page,
      a11y,
    }) => {
      await resumeCode_loadExample(page)
      await openWeekSheet(page)
      const section = page.locator(SHEET_SECTION)
      const drawing = squares(page, SHEET_SECTION)
      await expect(drawing).toHaveCount(1)
      await expect(drawing).toHaveAttribute('role', 'img')
      await expect(section.getByRole('img', { name: SQUARE_NAME, exact: true })).toBeVisible()
      await expect(drawing.locator('title')).toHaveText(SQUARE_NAME)
      await expect(section.locator('img, image, picture, canvas, object, embed')).toHaveCount(0)
      const markup = await drawing.evaluate((svg) => svg.outerHTML)
      expect(markup).not.toMatch(/data:|https?:|href|src=|url\(/i)
      expect(markup).toContain('<path')
      const lines = (await section.innerText())
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '')
      const at = (text: string): number => lines.findIndex((line) => line.startsWith(text))
      const indexes = [
        at('My code to continue later'),
        at('30 words in 5 lines'),
        at('To continue, go to the website address'),
        at('The last word of each line checks that line.'),
        at('Keep this sheet private.'),
      ]
      expect(indexes.every((index) => index >= 0)).toBe(true)
      expect(indexes).toEqual(indexes.toSorted((a, b) => a - b))
      const caption = at(SQUARE_CAPTION)
      expect(caption).toBeGreaterThan(indexes[1] ?? 0)
      expect(caption).toBeLessThan(indexes[2] ?? 0)
      expect(lines[at('To continue, go to the website address')]).toContain(
        'Scan a code and hold this square to the camera',
      )
      expect(lines[at('Keep this sheet private.')]).toBe(
        'Keep this sheet private. Anyone who sees these words or this square can read the numbers in them.',
      )
      await page.emulateMedia({ media: 'print' })
      const printed = await drawing.evaluate((svg) => {
        const rect = svg.getBoundingClientRect()
        return {
          widthMm: (rect.width / 96) * 25.4,
          heightMm: (rect.height / 96) * 25.4,
          modules: getComputedStyle(svg.querySelector('path') ?? svg).fill,
          paper: getComputedStyle(svg.querySelector('rect') ?? svg).fill,
        }
      })
      expect(printed.widthMm).toBeGreaterThanOrEqual(40)
      expect(printed.heightMm).toBeGreaterThanOrEqual(40)
      expect(printed.modules).toBe('rgb(16, 42, 69)')
      expect(printed.paper).toBe('rgb(255, 255, 255)')
      await page.emulateMedia({ media: 'screen' })
      await a11y.check('week-sheet/fictional')
    })

    test('RQ5: a large square prints at 64 mm on the sheet, not held to the width of the first column', async ({
      page,
      a11y,
    }) => {
      await resumeCode_loadExample(page)
      await openWeekSheet(page)
      await page.emulateMedia({ media: 'print' })
      const printed = await squares(page, SHEET_SECTION).evaluate((svg) => {
        const names = new Set<string>()
        const visit = (rules: CSSRuleList): void => {
          for (const rule of Array.from(rules)) {
            if (rule instanceof CSSStyleRule && rule.style.width === '64mm') {
              for (const match of rule.selectorText.matchAll(/\.([\w-]+)/g)) names.add(match[1] ?? '')
            } else if (rule instanceof CSSGroupingRule) visit(rule.cssRules)
          }
        }
        for (const sheet of Array.from(document.styleSheets)) visit(sheet.cssRules)
        for (const className of names) svg.classList.add(className)
        const rect = svg.getBoundingClientRect()
        return { found: names.size, widthMm: (rect.width / 96) * 25.4, heightMm: (rect.height / 96) * 25.4 }
      })
      expect(printed.found).toBe(1)
      expect(printed.widthMm).toBeGreaterThan(60)
      expect(printed.heightMm).toBeGreaterThan(60)
      await page.emulateMedia({ media: 'screen' })
      a11y.notApplicable('the sheet is checked on the example')
    })

    test('RZ8 RQ3: the sheet that cannot be coded has no square', async ({ page, a11y }) => {
      await resumeCode_openStart(page, '2025-12-31T12:00:00')
      await openEnter(page)
      await typeBalances(page, entryCounter(), '50', '20')
      await submitEnter(page)
      await expectPicture(page)
      await openWeekSheet(page)
      await expect(squares(page, 'main')).toHaveCount(0)
      a11y.notApplicable('the sheet is checked on the example')
    })
  })

  test.describe('Scan a code', () => {
    test('RM1 RB3: a square on the camera is read within 5 seconds; the note comes first, the camera is off after, and the figures are John’s', async ({
      page,
      a11y,
    }) => {
      const requests: { method: string; url: string }[] = []
      page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }))
      await openScanning(page, { hold: true })
      await expect(page.getByText(CAMERA_NOTE, { exact: true })).toBeVisible()
      await expect(scanButton(page)).toBeVisible()
      expect(await cameraAsks(page)).toBe(0)
      expect(requests.filter((request) => request.url.includes('/assets/jsQR-'))).toHaveLength(0)
      await expect(page.getByText('or choose Scan a code to read the square.', { exact: false })).toBeVisible()
      await scanButton(page).click()
      await expect(resumeCode_video(page)).toBeVisible()
      await expect(
        page.getByText('Point the camera at the square on my sheet or screen. Hold it still.', { exact: true }),
      ).toBeVisible()
      await expect(stopButton(page)).toBeFocused()
      await expect(resumeCode_video(page)).toHaveJSProperty('muted', true)
      await expect(resumeCode_video(page)).toHaveAttribute('playsinline', '')
      expect(await cameraAsks(page)).toBe(1)
      await page.evaluate(() => {
        document.documentElement.dataset['cameraShow'] = 'yes'
      })
      await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
      await expect(page.getByText('Code read. The camera is off.', { exact: true })).toBeVisible()
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      await expect(resumeCode_video(page)).toHaveCount(0)
      const rows = resumeCode_figures(page).locator('> div')
      await expect(rows.nth(0)).toContainText('$178')
      await expect(rows.nth(1)).toContainText(`${resumeCode_MINUS}$37 short`)
      await expect(rows.nth(2)).toContainText(`Day 11, Fri Dec 11, ${resumeCode_MINUS}$7 short`)
      await expect(
        page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
      ).toBeVisible()
      const reader = requests.filter((request) => request.url.includes('/assets/jsQR-'))
      expect(reader).toHaveLength(1)
      for (const request of requests) {
        expect(request.method, request.url).toBe('GET')
        const address = new URL(request.url)
        expect(address.origin, request.url).toBe(new URL(resumeCode_ORIGIN).origin)
        expect(address.search, request.url).toBe('')
      }
      expect(requests.filter((request) => /qrcode|qr-square/i.test(request.url))).toHaveLength(0)
      await press(page, 'Use a different code')
      await expect(wordBox(page)).toBeFocused()
      expect(await gridWords(page)).toBe(JOHN)
      a11y.notApplicable('the result and the scanning view are checked in their own rows')
    })

    test('RM7: a browser reader that lists qr_code reads the square and the library is never fetched', async ({
      page,
      a11y,
    }) => {
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      await openScanning(page, { detector: 'qr', text: COMPACT_DANA })
      await scanButton(page).click()
      await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
      expect(requests.filter((url) => url.includes('/assets/jsQR-'))).toHaveLength(0)
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      a11y.notApplicable('the result is checked on Dana’s code')
    })

    test('RM7: a browser reader without qr_code sends the page to the library, fetched once', async ({
      page,
      a11y,
    }) => {
      const requests: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      await openScanning(page, { detector: 'noqr', text: COMPACT_DANA })
      await scanButton(page).click()
      await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
      expect(requests.filter((url) => url.includes('/assets/jsQR-'))).toHaveLength(1)
      a11y.notApplicable('the result is checked on Dana’s code')
    })

    test('RM2: a camera that is refused, missing or busy says one thing, leaves the words box as it was, and can be tried again', async ({
      page,
      a11y,
    }) => {
      const first = await openScanning(page, { refuse: 'NotAllowedError' })
      expect(first.size).toBeGreaterThan(20)
      await wordBox(page).fill('basalt balloon')
      for (const refusal of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
        await installCamera(page, { square: null, refuse: refusal })
        await scanButton(page).click()
        await expect(resumeCode_status(page)).toHaveText(
          'The camera did not open. It may be blocked for this site, or this device may have none. I can type my words instead.',
          { timeout: 5000 },
        )
        await expect(scanButton(page)).toBeFocused()
        await expect(resumeCode_video(page)).toHaveCount(0)
        expect(await gridWords(page)).toBe('basalt balloon')
        await wordBox(page).fill(`basalt balloon ${refusal.length}`)
        await wordBox(page).fill('basalt balloon')
      }
      await wordBox(page).fill(DANA)
      await press(page, 'Read my code')
      await expect(RESULT(page)).toBeFocused()
      a11y.notApplicable('the refusal is checked below')
    })

    test('RM2 RM11: the refusal is a polite status in words and passes axe at the three sizes', async ({
      page,
      a11y,
    }) => {
      await openScanning(page, { refuse: 'NotAllowedError' })
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toContainText('The camera did not open.', { timeout: 5000 })
      await a11y.check('continue/error')
    })

    test('RM3: a page with no media devices says so on the press, and nothing is thrown', async ({ page, a11y }) => {
      await openScanning(page)
      await page.evaluate(() => {
        Object.defineProperty(Navigator.prototype, 'mediaDevices', { get: () => undefined, configurable: true })
      })
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toHaveText('This browser cannot scan here. I can type my words instead.')
      await expect(scanButton(page)).toBeFocused()
      await expect(wordBox(page)).toBeEditable()
      a11y.notApplicable('the message is the same status line as the refusal')
    })

    test('RM4 RM9: a square that is not a code is dropped unseen and the camera goes on; a frame that fails is skipped; then the code is read', async ({
      page,
      guard,
      a11y,
    }) => {
      await openScanning(page, { detector: 'qr', text: NOT_A_CODE })
      await guard.step('scan a square that is another thing', async () => {
        await scanButton(page).click()
        await expect(resumeCode_status(page)).toHaveText(
          'That square is not a code from this site. Point the camera at the square on my sheet.',
          { timeout: 5000 },
        )
        await expect(stopButton(page)).toBeVisible()
        expect(await trackStates(page)).toMatch(/^live(,live)*$/)
        const body = await page.locator('body').innerText()
        expect(body).not.toContain(NOT_A_CODE)
        expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('ZZ-TEXT-OF-ANOTHER')
        expect(await gridWords(page)).toBe('')
      })
      await guard.step('a frame the reader cannot parse', async () => {
        await installDetector(page, 'qr', 'throw')
        await page.waitForTimeout(600)
        await expect(stopButton(page)).toBeVisible()
        expect(await trackStates(page)).toMatch(/^live(,live)*$/)
      })
      await guard.step('a real code arrives', async () => {
        await installDetector(page, 'qr', COMPACT_DANA)
        await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
      })
      a11y.notApplicable('the scanning view is checked in its own row')
    })

    test('RM4: a square that is a code of this site but damaged is not read either, and nothing of it is shown', async ({
      page,
      a11y,
    }) => {
      const damaged = `${COMPACT_DANA.slice(0, -2)}00`
      await openScanning(page, { detector: 'qr', text: damaged })
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toHaveText(
        'That square is not a code from this site. Point the camera at the square on my sheet.',
        { timeout: 5000 },
      )
      expect(await page.locator('body').innerText()).not.toContain(damaged)
      await stopButton(page).click()
      a11y.notApplicable('the status is checked in the other rows')
    })

    test('RM5: Stop the camera, leaving Continue and the page being hidden each stop every track and clear the picture', async ({
      page,
      a11y,
    }) => {
      await openScanning(page, { blank: true })
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
      expect(await trackStates(page)).toMatch(/^live(,live)*$/)
      await stopButton(page).click()
      await expect(resumeCode_status(page)).toHaveText('The camera is off.')
      await expect(scanButton(page)).toBeFocused()
      await expect(resumeCode_video(page)).toHaveCount(0)
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      await installCamera(page, { square: null, refuse: null })
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
      expect(await trackStates(page)).toMatch(/^live(,live)*$/)
      await press(page, 'Back to start')
      await expect(resumeCode_heading(page, START_HEADING)).toBeVisible()
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      await resumeCode_openContinue(page)
      await installCamera(page, { square: null, refuse: null })
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
      expect(await trackStates(page)).toMatch(/^live(,live)*$/)
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      await expect(resumeCode_status(page)).toHaveText('The camera is off.')
      await expect(resumeCode_video(page)).toHaveCount(0)
      a11y.notApplicable('the scanning view is checked in its own row')
    })

    test('RM8: two presses in the same moment open one camera', async ({ page, a11y }) => {
      await openScanning(page, { blank: true })
      await scanButton(page).evaluate((button) => {
        if (button instanceof HTMLButtonElement) {
          button.click()
          button.click()
        }
      })
      await expect(resumeCode_video(page)).toBeVisible()
      await page.waitForTimeout(400)
      expect(await cameraAsks(page)).toBe(1)
      expect((await trackStates(page)).split(',').length).toBeGreaterThan(0)
      await stopButton(page).click()
      a11y.notApplicable('the scanning view is checked in its own row')
    })

    test('RM11: while the camera looks, the screen passes axe at the three sizes, the video is named and muted, and the status is polite', async ({
      page,
      a11y,
    }) => {
      await openScanning(page, { blank: true })
      await expect(resumeCode_status(page)).toHaveText('')
      await expect(resumeCode_status(page)).toHaveAttribute('aria-live', 'polite')
      expect(await resumeCode_status(page).evaluate((element) => getComputedStyle(element).display)).not.toBe('none')
      expect(await resumeCode_status(page).evaluate((element) => getComputedStyle(element).visibility)).toBe('visible')
      expect(
        await resumeCode_status(page).evaluate((element) => element.closest('[hidden], [aria-hidden="true"], [inert]')),
      ).toBeNull()
      await scanButton(page).click()
      await expect(resumeCode_status(page)).toHaveText('Looking for a code.', { timeout: 5000 })
      await expect(resumeCode_video(page)).toBeVisible()
      await expect(resumeCode_video(page)).toHaveJSProperty('muted', true)
      await expect(resumeCode_video(page)).toHaveAttribute('playsinline', '')
      await expect(resumeCode_video(page)).not.toHaveAttribute('controls', /.*/)
      await expect(resumeCode_video(page)).not.toHaveAttribute('autoplay', /.*/)
      await expect(resumeCode_status(page)).toHaveAttribute('aria-live', 'polite')
      await expect(page.locator('main output')).toHaveCount(1)
      await expect(page.locator('[role="alert"], [aria-live="assertive"]')).toHaveCount(0)
      await page.getByLabel('Line 1, word 6', { exact: true }).focus()
      await expect(page.getByLabel('Line 1, word 6', { exact: true })).toBeFocused()
      const tab = page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab'
      for (const label of ['Add another line', 'Read my code', 'Clear the words', 'Stop the camera']) {
        await page.keyboard.press(tab)
        await expect(page.getByRole('button', { name: label, exact: true })).toBeFocused()
      }
      await a11y.check('continue/empty')
      await stopButton(page).click()
    })

    test('PS-11: Escape stops an active camera and returns focus to Scan a code; opening About or Motion stops the camera too', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('the scanning view and both dialogs are checked by their own rows')
      await openScanning(page, { blank: true })
      await scanButton(page).click()
      await expect(resumeCode_video(page)).toBeVisible()
      await expect(stopButton(page)).toBeFocused()
      expect(await trackStates(page)).toMatch(/^live(,live)*$/)

      await page.keyboard.press('Escape')
      await expect(resumeCode_video(page)).toHaveCount(0)
      await expect(scanButton(page)).toBeFocused()
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)

      await scanButton(page).click()
      await expect(resumeCode_video(page)).toBeVisible()
      await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
      await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeVisible()
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toHaveCount(0)

      await scanButton(page).click()
      await expect(resumeCode_video(page)).toBeVisible()
      await page
        .getByRole('contentinfo')
        .getByRole('button', { name: /^Motion:/ })
        .click()
      await expect(page.getByRole('dialog', { name: 'Motion', exact: true })).toBeVisible()
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
      await page.keyboard.press('Escape')

      await scanButton(page).click()
      await expect(resumeCode_video(page)).toBeVisible()
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
      await expect(resumeCode_video(page)).toHaveCount(0)
      expect(await trackStates(page)).toMatch(/^ended(,ended)*$/)
    })

    test('PS-14: Use a different code clears the applied session while leaving the words in the box', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('continue states are checked by RN1 and RN16')
      await resumeCode_openStart(page)
      await resumeCode_openContinue(page)
      await wordBox(page).fill(DANA)
      await press(page, 'Read my code')
      await expect(RESULT(page)).toBeFocused()
      await expect(
        page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }),
      ).toBeVisible()
      await press(page, 'Use a different code')
      await expect(wordBox(page)).toBeFocused()
      expect(await gridWords(page)).toBe(DANA)
      await expect(
        page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }),
      ).toHaveCount(0)
    })
  })

  test.describe('the privacy rows with the square', () => {
    test('RB1 RB2 RB4: the compact text and the words reach no address, title, state, storage, request or console, in a full pass with the camera', async ({
      page,
      guard,
      a11y,
    }) => {
      const needles = [
        ...new Set(DANA.split(' ').filter((entry) => entry.length >= 5)),
        COMPACT_DANA.toLowerCase(),
        COMPACT_DANA.slice(0, 12).toLowerCase(),
      ]
      const seen: string[] = []
      const requests: string[] = []
      const logged: string[] = []
      page.on('request', (request) => requests.push(request.url()))
      page.on('console', (message) => logged.push(message.text()))
      const sweep = async (): Promise<void> => {
        expect(page.url()).toBe(resumeCode_ORIGIN)
        const state = await page.evaluate(() => history.state as unknown)
        const held = await page.evaluate(() => ({
          local: Object.entries(localStorage),
          session: Object.entries(sessionStorage),
          cookie: document.cookie,
          windowName: window.name,
        }))
        expect(held).toEqual({ local: [], session: [], cookie: '', windowName: '' })
        seen.push(page.url(), JSON.stringify(state), await page.title(), JSON.stringify(held))
      }
      await guard.step('the sheet draws the square', async () => {
        await resumeCode_loadExample(page)
        await openWeekSheet(page)
        await expect(squares(page, SHEET_SECTION)).toHaveCount(1)
        await sweep()
      })
      await guard.step('scan it in Continue', async () => {
        await page.reload()
        await expect(resumeCode_heading(page, START_HEADING)).toBeVisible()
        await resumeCode_loadExample(page)
        await openWeekSheet(page)
        const square = await readSquare(page, SHEET_SECTION)
        await clearWork(page)
        await resumeCode_openContinue(page)
        await installCamera(page, { square, refuse: null })
        await installDetector(page, 'none')
        await scanButton(page).click()
        await expect(RESULT(page)).toBeFocused({ timeout: 5000 })
        await sweep()
      })
      for (const url of requests) {
        const address = new URL(url)
        expect(address.origin, url).toBe(new URL(resumeCode_ORIGIN).origin)
        expect(address.search, url).toBe('')
        seen.push(decodeURIComponent(url))
      }
      expect(logged).toEqual([])
      const everything = seen.join('\n').toLowerCase()
      expect(needles.filter((word) => everything.includes(word))).toEqual([])
      await page.reload()
      await expect(resumeCode_heading(page, START_HEADING)).toBeVisible()
      expect(await page.evaluate(() => document.body.innerHTML)).not.toContain('<svg role="img"')
      a11y.notApplicable('the accessibility suite checks these states')
    })
  })
})

// --- camera-permissions ---

test.describe('camera-permissions', () => {
  test('RM13: the served header allows the camera for the site and for nothing else, and Scan a code opens the browser camera and stops it @fast', async ({
    page,
    browserName,
    a11y,
  }) => {
    test.skip(browserName !== 'chromium', 'a fake camera device is a Chromium switch')
    a11y.notApplicable('the scanning view is checked by RM11 of e2e/resume-code.spec.ts')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await cameraPermissions_openContinue(page)
    const allowed = await page.evaluate(() => {
      const policy: unknown = Reflect.get(document, 'featurePolicy')
      const allows = (feature: string): boolean =>
        typeof policy === 'object' &&
        policy !== null &&
        Reflect.apply(Reflect.get(policy, 'allowsFeature'), policy, [feature]) === true
      return Object.fromEntries(
        ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'display-capture'].map((feature) => [
          feature,
          allows(feature),
        ]),
      )
    })
    expect(allowed).toEqual({
      camera: true,
      microphone: false,
      geolocation: false,
      payment: false,
      usb: false,
      'display-capture': false,
    })
    await press(page, 'Scan a code')
    const video = page.locator('video[aria-label="Camera view for reading a code"]')
    await expect(video).toBeVisible()
    await expect(page.getByRole('button', { name: 'Stop the camera', exact: true })).toBeFocused()
    await expect
      .poll(() =>
        page.evaluate(() => {
          const stream = document.querySelector('video')?.srcObject
          return stream instanceof MediaStream ? stream.getVideoTracks().map((track) => track.readyState) : []
        }),
      )
      .toEqual(['live'])
    await press(page, 'Stop the camera')
    await expect(video).toHaveCount(0)
  })
})

// --- sheet-layout ---

type Locator = ReturnType<Page['locator']>

const sheetLayout_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const desk = (page: Page) => page.locator('[data-desk]')

const paper = (page: Page) => page.locator('[data-sheet-strip]').locator('..')

const controls = (page: Page) => page.locator('[data-sheet-controls]')

async function sheetLayout_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(sheetLayout_heading(page, START_HEADING)).toBeVisible()
}

async function openDanaPreview(page: Page): Promise<void> {
  await sheetLayout_openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  await openWeekSheet(page)
}

async function boxOf(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

const sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** The parts of the sheet that must show whole: each column head of the calendar or of the blank sheet's day table, and
 *  each short day's cell, measured against the white paper, with the scroll area's own sideways overflow. */
const fitOf = (page: Page) =>
  page.evaluate(() => {
    const strip = document.querySelector('[data-sheet-strip]')
    const white = strip?.parentElement?.parentElement
    if (white === null || white === undefined) throw new Error('no paper')
    const edge = white.getBoundingClientRect()
    const scrollers = [...document.querySelectorAll('main section[aria-label][tabindex="0"]')].filter((element) =>
      /^(Money left at the end of each day|Day by day)/.test(element.getAttribute('aria-label') ?? ''),
    )
    const outside: string[] = []
    for (const scroller of scrollers) {
      for (const part of scroller.querySelectorAll('th, td[data-cell-short]')) {
        const { left, right } = part.getBoundingClientRect()
        if (left < edge.left - 0.5 || right > edge.right + 0.5)
          outside.push(`${(part.textContent ?? '').trim().slice(0, 20)} ${left.toFixed(1)}-${right.toFixed(1)}`)
      }
    }
    return {
      scrollers: scrollers.length,
      heads: scrollers.reduce((count, scroller) => count + scroller.querySelectorAll('th').length, 0),
      shortCells: scrollers.reduce(
        (count, scroller) => count + scroller.querySelectorAll('td[data-cell-short]').length,
        0,
      ),
      overflow: scrollers.map((scroller) => scroller.scrollWidth - scroller.clientWidth),
      outside,
    }
  })

test.describe('sheet-layout', () => {
  test('SL1 from 64em the controls are a column beside the desk, under the heading, and the paper is white on the desk', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await openDanaPreview(page)
    for (const width of [1440, 1280, 1024]) {
      await page.setViewportSize({ width, height: 800 })
      const [title, column, table, sheet] = await Promise.all(
        [sheetLayout_heading(page, 'My week sheet'), controls(page), desk(page), paper(page)].map(boxOf),
      )
      if (title === undefined || column === undefined || table === undefined || sheet === undefined)
        throw new Error('a part is missing')
      expect(column.y, `${width}: the controls are under the heading`).toBeGreaterThan(title.y + title.height - 1)
      expect(Math.abs(column.y - table.y), `${width}: the desk starts level with the controls`).toBeLessThanOrEqual(1)
      expect(table.x, `${width}: the desk is right of the controls`).toBeGreaterThanOrEqual(
        column.x + column.width + 32,
      )
      expect(Math.abs(column.width - 300), `${width}: the controls are 18.75rem`).toBeLessThanOrEqual(1)
      // The sheet sits inside the desk with room on both sides. (The paper's own 47.5rem cap is never reached inside the
      // 72rem column, so it is not asserted here.)
      expect(sheet.x).toBeGreaterThan(table.x)
      expect(sheet.x + sheet.width).toBeLessThan(table.x + table.width)
      expect(await sideways(page)).toBe(0)
    }
    const look = await paper(page).evaluate((element) => {
      const table = element.closest('[data-desk]')
      // The white paper is the box that holds the sheet, inside the desk.
      const style = getComputedStyle(element.parentElement ?? element)
      return {
        paper: style.backgroundColor,
        shadow: style.boxShadow,
        desk: table === null ? '' : getComputedStyle(table).backgroundColor,
      }
    })
    expect(look.paper).toBe('rgb(255, 255, 255)')
    expect(look.desk).toBe('rgb(217, 211, 194)')
    expect(look.shadow).not.toBe('none')
    await a11y.check('week-sheet/fictional')
  })

  test('SL2 below 64em the controls come first and the desk under them, with no sideways scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL2 measures the layout; SL1 checks the preview')
    await page.setViewportSize({ width: 390, height: 844 })
    await openDanaPreview(page)
    for (const width of [1023, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const [column, table, sheet] = await Promise.all([controls(page), desk(page), paper(page)].map(boxOf))
      if (column === undefined || table === undefined || sheet === undefined) throw new Error('a part is missing')
      expect(table.y, `${width}: the desk is under the controls`).toBeGreaterThan(column.y + column.height - 1)
      expect(Math.abs(table.x - column.x), `${width}: one column`).toBeLessThanOrEqual(1)
      expect(sheet.x).toBeGreaterThan(table.x)
      expect(await sideways(page), `${width}: no sideways scroll`).toBe(0)
    }
  })

  test('SL3 the Tab order is the page order at 1280 and 390: the controls, then the parts of the paper that scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL3 walks the stops; SL1 checks the preview')
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 })
      await openDanaPreview(page)
      const walked = (await walkStops(page)).map((stop) => stop.name)
      expect(walked, `${width}`).toEqual(await domStops(page))
      // The six ticks come first, then the buttons beside the paper in the order of the screen.
      const at = walked.indexOf('Print this sheet')
      expect(at, `${width}: the ticks come before Print`).toBeGreaterThanOrEqual(5)
      expect(walked.slice(at, at + 8), `${width}`).toEqual([
        'Print this sheet',
        'Save options',
        'Back to my money picture',
        'Change my money and costs',
        'Use a blank handwriting sheet',
        'Record what happened',
        'Copy by hand instead',
        'Back to start',
      ])
    }
  })

  test('SL4 on paper there is no desk, no shadow and no white box round the sheet, and the controls are gone', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL4 reads print media; SL1 checks the preview')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openDanaPreview(page)
    await page.emulateMedia({ media: 'print' })
    const look = await paper(page).evaluate((element) => {
      const table = element.closest('[data-desk]')
      const holder = element.parentElement
      const d = table === null ? null : getComputedStyle(table)
      const h = holder === null ? null : getComputedStyle(holder)
      return {
        deskFill: d?.backgroundColor,
        deskImage: d?.backgroundImage,
        deskPadding: d?.paddingLeft,
        holderShadow: h?.boxShadow,
        holderPadding: h?.paddingLeft,
        holderFill: h?.backgroundColor,
        sheetShadow: getComputedStyle(element).boxShadow,
      }
    })
    expect(['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)']).toContain(look.deskFill)
    expect(look.deskImage).toBe('none')
    expect(look.deskPadding).toBe('0px')
    expect(look.holderShadow).toBe('none')
    expect(look.holderPadding).toBe('0px')
    expect(['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)']).toContain(look.holderFill)
    expect(look.sheetShadow).toBe('none')
    await expect(controls(page)).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toBeHidden()
  })

  test('SL5 the blank sheet takes the same desk and column, and the sheet stays the parent of its strip', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL5 measures the layout; the blank sheet is checked in blank-print')
    await page.setViewportSize({ width: 1280, height: 800 })
    await sheetLayout_openStart(page)
    await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
    await expect(sheetLayout_heading(page, 'Blank week sheet')).toBeFocused()
    const [column, table] = await Promise.all([controls(page), desk(page)].map(boxOf))
    if (column === undefined || table === undefined) throw new Error('a part is missing')
    expect(table.x).toBeGreaterThanOrEqual(column.x + column.width + 32)
    await expect(desk(page).locator('[data-sheet-strip]')).toHaveCount(1)
    expect(await sideways(page)).toBe(0)
  })

  test('SL6 the controls keep one line each, in page order, and the print button fills the column from 64em', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL6 measures the controls; SL1 checks the preview')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openDanaPreview(page)
    const column = await boxOf(controls(page))
    const print = await boxOf(page.getByRole('button', { name: 'Print this sheet', exact: true }))
    expect(Math.abs(print.width - column.width)).toBeLessThanOrEqual(1)
    const boxes = await controls(page)
      .getByRole('button')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom, height } = element.getBoundingClientRect()
          return { top, bottom, height }
        }),
      )
    for (const [index, box] of boxes.entries()) {
      const next = boxes[index + 1]
      if (next !== undefined) expect(next.top).toBeGreaterThanOrEqual(box.bottom)
      expect(box.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('SL7 from 64em to 80em the controls are beside the desk, one per line, and the desk holds a paper a week wide', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL7 measures the layout; SL1 checks the preview')
    await page.setViewportSize({ width: 1024, height: 800 })
    await openDanaPreview(page)
    for (const width of [1024, 1279]) {
      await page.setViewportSize({ width, height: 800 })
      const [column, table] = await Promise.all([controls(page), desk(page)].map(boxOf))
      if (column === undefined || table === undefined) throw new Error('a part is missing')
      expect(table.x, `${width}: the desk is right of the controls`).toBeGreaterThanOrEqual(
        column.x + column.width + 32,
      )
      expect(Math.abs(table.y - column.y), `${width}: level`).toBeLessThanOrEqual(1)
      const boxes = await controls(page)
        .getByRole('button')
        .evaluateAll((elements) =>
          elements.map((element) => {
            const { top, bottom } = element.getBoundingClientRect()
            return { top, bottom }
          }),
        )
      for (const [index, box] of boxes.entries()) {
        const next = boxes[index + 1]
        if (next !== undefined) expect(next.top, `${width}: one control a line`).toBeGreaterThanOrEqual(box.bottom)
      }
      expect(await sideways(page), `${width}`).toBe(0)
    }
  })

  test('SL8 from 64em a whole week shows on the paper, for Dana and the blank sheet, and below 64em the week scrolls @fast', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL8 measures the paper; SL1 checks the preview and blank-print the blank sheet')
    await page.setViewportSize({ width: 1280, height: 800 })
    await openDanaPreview(page)
    for (const sheet of ['Dana', 'blank']) {
      if (sheet === 'blank') {
        await page.setViewportSize({ width: 1280, height: 800 })
        await page.getByRole('button', { name: 'Use a blank handwriting sheet', exact: true }).click()
        await expect(sheetLayout_heading(page, 'Blank week sheet')).toBeFocused()
      }
      for (const width of [1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        const fit = await fitOf(page)
        expect(fit.scrollers, `${sheet} at ${width}`).toBe(1)
        expect(fit.heads, `${sheet} at ${width}: the column heads`).toBeGreaterThanOrEqual(sheet === 'Dana' ? 7 : 5)
        if (sheet === 'Dana') expect(fit.shortCells, `${sheet} at ${width}: the short days`).toBe(14)
        expect(fit.outside, `${sheet} at ${width}: parts outside the paper`).toEqual([])
        expect(fit.overflow, `${sheet} at ${width}: the week does not scroll`).toEqual([0])
      }
      await page.setViewportSize({ width: 360, height: 800 })
      const narrow = await fitOf(page)
      expect(narrow.overflow[0] ?? 0, `${sheet} at 360: the week scrolls in its own area`).toBeGreaterThan(0)
    }
  })

  test('SL9 each tick is a bold title over a 15 pixel soft description tied to its box, and the side column sticks only while it fits', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL9 measures the ticks; SL1 checks the screen')
    await page.setViewportSize({ width: 1280, height: 900 })
    await openDanaPreview(page)
    const group = page.getByRole('group', { name: 'What prints on my sheet' })
    const title = group.getByText('Assets', { exact: true })
    expect(await title.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
    const words = group.getByText('Counted money, and the day it was counted.', { exact: true })
    const look = await words.evaluate((element) => {
      const style = getComputedStyle(element)
      return { size: style.fontSize, color: style.color }
    })
    expect(look.size).toBe('15px')
    expect(look.color).toBe('rgb(65, 82, 102)')
    // The description describes the box and is no part of its name.
    const box = group.getByRole('checkbox', { name: 'Assets', exact: true })
    await expect(box).toHaveAccessibleDescription('Counted money, and the day it was counted.')
    // A row is padded 12 pixels, and a description never starts above the bottom of its title, wrapped or not.
    const row = group.locator('small').first().locator('..')
    expect(await row.evaluate((element) => getComputedStyle(element).paddingTop)).toBe('12px')
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const clash = await group.evaluate((element) =>
        [...element.querySelectorAll('small')].flatMap((description) => {
          const label = description.previousElementSibling
          if (label === null) return []
          const gap = description.getBoundingClientRect().top - label.getBoundingClientRect().bottom
          return gap < 0 ? [`${description.textContent}: ${gap}`] : []
        }),
      )
      expect(clash, `${width}: a description starts inside its title`).toEqual([])
    }
    await page.setViewportSize({ width: 1280, height: 900 })
    // The side column is marked, and it is sticky only while it is no taller than the window.
    const column = page.locator('[data-side-column]')
    await expect(column).toHaveCount(1)
    const fits = await column.evaluate((element) => element.getBoundingClientRect().height <= window.innerHeight)
    const position = await column.evaluate((element) => getComputedStyle(element).position)
    expect(position).toBe(fits ? 'sticky' : 'relative')
    const tallHeight = await column.evaluate((element) =>
      Math.max(1700, Math.ceil(element.getBoundingClientRect().height) + 260),
    )
    await page.setViewportSize({ width: 1280, height: tallHeight })
    await expect(column).toHaveCSS('position', 'sticky')
    // Below 64em the ticks come first and are not sticky.
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(column).toHaveCSS('position', 'static')
  })

  test('SL10 the fictional stamp sits on the paper on screen at 1280, 1024 and 390, clear of the words of the strip, and is not on paper', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SL10 measures the stamp; K1 of week-sheet checks the words')
    await page.setViewportSize({ width: 1280, height: 900 })
    await openDanaPreview(page)
    for (const width of [1280, 1024, 390]) {
      await page.setViewportSize({ width, height: 900 })
      const stamp = page.locator('[data-paper-stamp]')
      await expect(stamp).toBeVisible()
      await expect(stamp).toHaveText('FICTIONAL: DANA')
      await expect(stamp).toHaveAttribute('aria-hidden', 'true')
      const [mark, sheet] = await Promise.all([boxOf(stamp), boxOf(paper(page))])
      expect(mark.x + mark.width, `${width}: inside the paper`).toBeLessThanOrEqual(sheet.x + sheet.width + 2)
      // The stamp and the words of the strip do not overlap. The strip is a full-width block, so its words are measured
      // with a range over its text and not the block's own box.
      const covered = await page.locator('[data-sheet-strip]').evaluate((strip, box) => {
        const range = document.createRange()
        range.selectNodeContents(strip)
        return [...range.getClientRects()].some(
          (line) =>
            box.y < line.bottom && box.y + box.height > line.top && box.x < line.right && box.x + box.width > line.left,
        )
      }, mark)
      expect(covered, `${width}: the stamp covers the strip's words`).toBe(false)
    }
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-paper-stamp]')).toBeHidden()
  })
})

// --- screens-look ---

const screensLook_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const PENCIL_EDGE = '2px rgb(150, 50, 28)'

const ERROR_FILL = 'rgb(255, 241, 236)'

const WIDTHS = [320, 768, 1280, 1440]

async function screensLook_openAt(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(screensLook_heading(page, START_HEADING)).toBeVisible()
}

async function screensLook_loadDana(page: Page): Promise<void> {
  await screensLook_openAt(page, '2026-12-01')
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
}

const foot = (page: Page, name: string) =>
  page.getByRole('contentinfo').getByRole('button', { name, exact: true }).click()

type Problems = { overflow: number; small: string[]; serif: boolean; mainWidth: number }

/** What the pass looks for on the screen as it is: sideways scroll, a control in main under 44 by 44, the main heading
 *  not in the serif, and the width of main. */
const problemsOf = (page: Page): Promise<Problems> =>
  page.evaluate(() => {
    const small: string[] = []
    for (const element of document.querySelectorAll('main a, main button, main input, main select, main summary')) {
      if (element.getClientRects().length === 0) continue
      if (element instanceof HTMLInputElement && (element.type === 'radio' || element.type === 'checkbox')) continue
      const { width, height } = element.getBoundingClientRect()
      if (width < 44 || height < 44) small.push(`${element.tagName} ${(element.textContent ?? '').trim().slice(0, 30)}`)
    }
    const h1 = document.querySelector('h1')
    const family = h1 === null ? '' : getComputedStyle(h1).fontFamily
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      small,
      serif: family.includes('Iowan Old Style') || family.includes('Fraunces') || family.includes('serif'),
      mainWidth: document.querySelector('main')?.getBoundingClientRect().width ?? 0,
    }
  })

async function expectPass(page: Page, screen: string, single: boolean): Promise<void> {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 })
    const found = await problemsOf(page)
    expect(found.overflow, `${screen} at ${width}: sideways scroll`).toBeLessThanOrEqual(0)
    expect(found.small, `${screen} at ${width}: controls under 44 by 44`).toEqual([])
    expect(found.serif, `${screen} at ${width}: the main heading is in the serif`).toBe(true)
    if (single) expect(found.mainWidth, `${screen} at ${width}: the 36rem measure`).toBeLessThanOrEqual(576.5)
  }
}

test.describe('screens-look', () => {
  test('SC1 My week sheet: the ticks ruled in a column beside the paper, the lead card gone', async ({
    page,
    a11y,
  }) => {
    await screensLook_loadDana(page)
    await openWeekSheet(page)
    await expect(page.locator('[data-sheet-lead]')).toHaveCount(0)
    const group = page.getByRole('group', { name: 'What prints on my sheet' })
    const rows = group.locator('input[type="checkbox"]').locator('xpath=..')
    const rules = await rows.evaluateAll((items) => items.map((item) => getComputedStyle(item).borderBottomStyle))
    expect(rules.length).toBeGreaterThan(3)
    expect(rules.every((rule) => rule === 'solid')).toBe(true)
    const legend = await group.locator('legend').evaluate((element) => getComputedStyle(element).fontFamily)
    expect(legend).toContain('Newsreader')
    await expectPass(page, 'week-sheet', false)
    await a11y.check('week-sheet/fictional')
  })

  test('SC2 About and limits: a dialog of radius 18 with a sticky head, a body that scrolls, and no sideways scroll', async ({
    page,
    a11y,
  }) => {
    await screensLook_openAt(page, '2026-12-01')
    for (const [width, height] of [
      [1280, 900],
      [390, 844],
      [320, 640],
    ] as const) {
      await page.setViewportSize({ width, height })
      await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
      const dialog = page.getByRole('dialog', { name: 'About and limits', exact: true })
      await expect(dialog).toBeVisible()
      const look = await dialog.evaluate((element) => {
        const style = getComputedStyle(element)
        const body = element.querySelector('section')
        const head = element.querySelector('h2')?.parentElement
        return {
          radius: style.borderTopLeftRadius,
          shadow: style.boxShadow,
          width: element.getBoundingClientRect().width,
          edge: `${style.borderTopWidth} ${style.borderTopColor}`,
          bodyMax: body === null ? '' : getComputedStyle(body).maxHeight,
          bodyHeight: body?.getBoundingClientRect().height ?? 0,
          headFlex:
            head === null || head === undefined
              ? ''
              : getComputedStyle(head).flexGrow === '0' && getComputedStyle(head).flexShrink === '0'
                ? 'none'
                : 'grows',
          scrolls: body === null ? false : body.scrollHeight > body.clientHeight,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        }
      })
      expect(look.radius, `${width}`).toBe('18px')
      expect(look.shadow, `${width}`).toContain('10px 10px')
      expect(look.width, `${width}`).toBeLessThanOrEqual(640.5)
      expect(look.edge, `${width}`).toBe('2px rgb(16, 42, 69)')
      expect(look.headFlex, `${width}: the head is a box above the scrolling body`).toBe('none')
      expect(look.bodyHeight, `${width}: the body is at most 70 percent of the window`).toBeLessThanOrEqual(
        height * 0.7 + 1,
      )
      expect(look.scrolls, `${width}: the body scrolls`).toBe(true)
      expect(look.sideways, `${width}`).toBe(0)
      if (width === 1280) await a11y.check('about/empty')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
    // 200 percent text: the dialog still fits the window and the Close button is in reach.
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    await page.getByRole('contentinfo').getByRole('button', { name: 'About and limits', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'About and limits', exact: true })
    const box = await dialog.boundingBox()
    expect(box?.y ?? -1).toBeGreaterThanOrEqual(0)
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(900.5)
    await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeInViewport()
  })

  test('SC3 Continue my work: the summary takes the pencil look while it counts errors, and the plain look after a rebuild', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SC3 reads the summary; paper-return checks Continue my work')
    await screensLook_openAt(page, '2026-12-01')
    await screensLook_openContinue(page)
    const summary = page.locator('main output').last()
    const lookOf = () =>
      summary.evaluate((element) => {
        const style = getComputedStyle(element)
        return { edge: `${style.borderTopWidth} ${style.borderTopColor}`, fill: style.backgroundColor }
      })
    // Empty, it draws nothing.
    expect((await lookOf()).edge).not.toBe(PENCIL_EDGE)
    await press(page, 'Rebuild my figures')
    await expect(summary).toContainText('to fix')
    expect(await lookOf()).toEqual({ edge: PENCIL_EDGE, fill: ERROR_FILL })
    // Continue uses the wide frame for the 6-box word grid while keeping the numbered-values form below at 36rem.
    await expectPass(page, 'continue with errors', false)
    // A rebuilt sheet's line is good news, in the plain look.
    await page.goto('/')
    await expect(screensLook_heading(page, START_HEADING)).toBeVisible()
    await screensLook_openContinue(page)
    await typeReturn(page, entryCounter(), E1)
    await press(page, 'Rebuild my figures')
    const done = page.getByText('My figures are rebuilt from my sheet.', { exact: true })
    await expect(done).toBeVisible()
    const plain = await done.evaluate((element) => {
      const style = getComputedStyle(element)
      return { edge: style.borderTopStyle, fill: style.backgroundColor }
    })
    expect(plain.edge).toBe('none')
    expect(plain.fill).not.toBe(ERROR_FILL)
  })

  test('SC4 the pass over the sheet screens and the food pages at 320, 768, 1280 and 1440', async ({ page, a11y }) => {
    a11y.notApplicable('SC4 measures the screens; each is checked by its own suite')
    await screensLook_loadDana(page)
    await openWeekSheet(page)
    await expectPass(page, 'week-sheet', false)
    await press(page, 'Copy by hand instead')
    await expect(screensLook_heading(page, 'Copy by hand')).toBeFocused()
    await expectPass(page, 'copy', true)
    await page.setViewportSize({ width: 1280, height: 800 })
    await foot(page, 'Blank sheet to print')
    await expect(screensLook_heading(page, 'Blank week sheet')).toBeFocused()
    await expectPass(page, 'blank sheet', false)
    await page.setViewportSize({ width: 1280, height: 800 })
    await foot(page, 'Clear my work')
    await expect(screensLook_heading(page, 'Clear my work')).toBeFocused()
    await expectPass(page, 'clear', true)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.getByRole('button', { name: 'All topics', exact: true }).click()
    await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
    await expect(screensLook_heading(page, 'Help with essentials.')).toBeFocused()
    await expectPass(page, 'routes', false)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
    await press(page, 'Somewhere else')
    await expect(screensLook_heading(page, 'Start food assistance.')).toBeFocused()
    await expectPass(page, 'somewhere else', false)
  })

  test('SC5 the pass over the less-used screens at 320, 768, 1280 and 1440, each in its single column', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SC5 measures the screens; each is checked by its own suite')
    await screensLook_loadDana(page)
    await press(page, 'Update from today')
    await expect(screensLook_heading(page, 'Update from today')).toBeFocused()
    await expectPass(page, 'update', true)
    // The two text buttons at the foot keep a line each, as on the other screens, at the widest width.
    const [costs, back] = await Promise.all(
      ['Change my costs', 'Back to my money picture'].map((name) =>
        page.getByRole('button', { name, exact: true }).boundingBox(),
      ),
    )
    expect(back?.y ?? 0).toBeGreaterThanOrEqual((costs?.y ?? 0) + (costs?.height ?? 0))
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goBack()
    await expectPicture(page)
    await openWeekSheet(page)
    await press(page, 'Record what happened')
    await expect(screensLook_heading(page, 'Record what happened')).toBeFocused()
    await expectPass(page, 'record', true)
    await page.setViewportSize({ width: 1280, height: 800 })
    await screensLook_openAt(page, '2026-12-01')
    await press(page, 'Try an example')
    await expect(screensLook_heading(page, 'Try a fictional example')).toBeFocused()
    await expectPass(page, 'examples', true)
  })

  test('SC6 on narrow screens PaperPage GuideHeader keeps 44px controls with no sideways scroll', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('SC6 measures the unified header on narrow screens')
    await screensLook_loadDana(page)
    await openWeekSheet(page)
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 800 })
      for (const btn of await page.locator('[data-guide-header] button').all()) {
        if (!(await btn.isVisible())) continue
        const box = await btn.boundingBox()
        expect(box?.height ?? 0, `${width}`).toBeGreaterThanOrEqual(44)
        expect(box?.width ?? 0, `${width}`).toBeGreaterThanOrEqual(44)
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        `${width}`,
      ).toBe(0)
    }
  })
})

// --- print-fixes ---

const DAY_1 = '2026-12-01'

const FOOD_DAY = '2026-12-03'

async function printFixes_loadExample(page: Page, button: string): Promise<void> {
  await printFixes_openAt(page, DAY_1)
  await press(page, 'Try an example')
  await press(page, button)
  await expectPicture(page)
}

async function openCalifornia(page: Page): Promise<void> {
  await printFixes_openAt(page, FOOD_DAY)
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, 'California · CalFresh')
  await expect(printFixes_heading(page, 'Start food assistance.')).toBeFocused()
}

const letterPdf = (page: Page) => page.pdf({ format: 'Letter', preferCSSPageSize: true })

const WEEKDAYS = squash('Sun Mon Tue Wed Thu Fri Sat')

// ----------------------------------------------------------------------------------------------------------------- PF2

async function inkBehindWords(page: Page, rows: string): Promise<{ box: string; ink: number }[]> {
  await page.setViewportSize({ width: 720, height: 1000 })
  await page.emulateMedia({ media: 'print' })
  const boxes = await page.evaluate((selector) => {
    const found: { text: string; x: number; y: number; width: number; height: number }[] = []
    for (const row of document.querySelectorAll(selector)) {
      const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = (node.textContent ?? '').trim()
        const parent = node.parentElement
        if (text === '' || parent === null) continue
        let hidden = false
        for (let at: Element | null = parent; at !== null; at = at.parentElement) {
          const style = getComputedStyle(at)
          if (style.clipPath !== 'none' || style.display === 'none' || style.visibility === 'hidden') hidden = true
        }
        if (hidden) continue
        if (getComputedStyle(parent).color === 'rgb(255, 255, 255)') continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const rect of range.getClientRects()) {
          if (rect.width < 2 || rect.height < 2) continue
          found.push({
            text,
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: rect.width,
            height: rect.height,
          })
        }
      }
    }
    return found
  }, rows)
  expect(boxes.length, 'boxes of text found').toBeGreaterThan(0)
  await page.evaluate(() => {
    for (const element of document.querySelectorAll<HTMLElement>('*')) {
      element.style.setProperty('color', 'transparent', 'important')
      element.style.setProperty('-webkit-text-fill-color', 'transparent', 'important')
      element.style.setProperty('text-shadow', 'none', 'important')
    }
    for (const loop of document.querySelectorAll<SVGElement>('svg'))
      loop.style.setProperty('display', 'none', 'important')
  })
  const pixels = readPng(await page.screenshot({ fullPage: true }))
  return boxes.map((box) => {
    let dark = 0
    let all = 0
    for (let y = Math.ceil(box.y); y < Math.floor(box.y + box.height); y += 1) {
      for (let x = Math.ceil(box.x); x < Math.floor(box.x + box.width); x += 1) {
        const [r, g, b] = pixels.at(x, y)
        all += 1
        if (0.299 * r + 0.587 * g + 0.114 * b < 150) dark += 1
      }
    }
    return { box: box.text, ink: all === 0 ? 0 : dark / all }
  })
}

test.describe('print-fixes', () => {
  // ----------------------------------------------------------------------------------------------------------------- PF1

  test.describe('PF1 the printed spending plan and week sheet stay readable and omit screen-only chrome', () => {
    for (const [person, button] of [
      ['John', "Load John's example"],
      ['Renee', "Load Renee's example"],
    ] as const) {
      test(`PF1a ${person}: week sheet keeps weekday row and calendar intact on paper`, async ({
        page,
        browserName,
        a11y,
      }) => {
        a11y.notApplicable('PF1a is about paper')
        test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
        await printFixes_loadExample(page, button)
        await openWeekSheet(page)
        const pages = pdfPageTexts(await letterPdf(page)).map(squash)
        expect(pages.length, 'pages').toBeLessThanOrEqual(5)
        const withWeekdays = pages.filter((text) => text.includes(WEEKDAYS))
        expect(withWeekdays.length, 'pages that show the weekday row').toBeGreaterThanOrEqual(1)
      })
    }

    test('PF1b John: spending plan prints core figures cleanly without screen controls', async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('PF1b is about paper')
      test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
      await printFixes_loadExample(page, "Load John's example")
      await openDailyPlan(page)
      const pages = pdfPageTexts(await letterPdf(page)).map(squash)
      expect(pages.length, 'pages').toBeLessThanOrEqual(4)
      const joined = pages.join('')
      expect(joined).toContain(squash('$178'))
      expect(joined).toContain(squash('Dec 11'))
      expect(joined).toContain(squash('$7 short'))
      for (const control of ['Update my plan', 'What if I buy it?', 'All topics', 'You’re not alone']) {
        expect(joined, control).not.toContain(squash(control))
      }
    })

    test('PF1c Food help section stays screen-only when printing the spending plan', async ({
      page,
      browserName,
      a11y,
    }) => {
      a11y.notApplicable('PF1c is about paper')
      test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
      await printFixes_loadExample(page, "Load John's example")
      const text = pdfPageTexts(await letterPdf(page))
        .map(squash)
        .join('')
      expect(text).not.toContain(squash('Food help you can ask for'))
      expect(text).not.toContain(squash('Find food near you'))
    })

    test('PF1e John: expected pay stays visible on the printed spending plan', async ({ page, browserName, a11y }) => {
      a11y.notApplicable('PF1e is about paper')
      test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
      await printFixes_loadExample(page, "Load John's example")
      const pages = pdfPageTexts(await letterPdf(page)).map(squash)
      expect(pages.length, 'pages').toBeLessThanOrEqual(4)
      const joined = pages.join('')
      expect(joined).toContain(squash('Pay expected'))
      expect(joined).toContain(squash('Dec 15'))
    })
  })

  test('PF2 week sheet calendar prints with clear ink behind short-day words on paper', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF2 is about paper')
    test.skip(
      browserName !== 'chromium',
      "the probe paints the words clear through the CSSOM, which WebKit's policy check refuses",
    )
    await page.setViewportSize({ width: 1280, height: 900 })
    await printFixes_loadExample(page, "Load John's example")
    await openWeekSheet(page)
    const found = await inkBehindWords(page, 'section[aria-label="Money left at the end of each day"] td')
    const worst = found.filter((entry) => entry.ink > 0.01)
    expect(worst, 'words with ink behind them').toEqual([])
  })

  // ----------------------------------------------------------------------------------------------------------------- PF3

  test('PF3 review-12 F-10: the Inyo route card starts its ways to apply on page 1', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF3 is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    await openCalifornia(page)
    await pickOption(selectControl(page, 'Choose my county instead'), 'Inyo County')
    await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Inyo County', exact: true })).toBeVisible()
    await press(page, 'Print this route card')
    await expect(printFixes_heading(page, 'Food assistance route: Inyo County, California · CalFresh')).toBeFocused()
    const pages = pdfPageTexts(await letterPdf(page)).map(squash)
    expect(pages[0] ?? '', 'page 1').toContain(squash('Ways to apply'))
    expect(pages[0] ?? '', 'page 1').toContain(squash('BenefitsCal'))
    expect(pages.length, 'pages').toBeLessThanOrEqual(4)
    await page.emulateMedia({ media: 'print' })
    const loose = await page.evaluate(() => {
      const names = [...document.querySelectorAll('[data-sheet-section] h3')]
      return names.filter((name) => getComputedStyle(name).breakAfter !== 'avoid').map((name) => name.textContent)
    })
    expect(loose, 'headings that may end a page').toEqual([])
  })

  test('PF3b review-12 F-10: a way to apply keeps its name, its lines and its address on one page', async ({
    page,
    browserName,
    a11y,
  }) => {
    a11y.notApplicable('PF3b is about paper')
    test.skip(browserName !== 'chromium', 'only Chromium has page.pdf')
    for (const county of ['Inyo County', 'Sonoma County']) {
      await openCalifornia(page)
      await pickOption(selectControl(page, 'Choose my county instead'), county)
      await press(page, 'Print this route card')
      await expect(printFixes_heading(page, `Food assistance route: ${county}, California · CalFresh`)).toBeFocused()
      const ways = await page.evaluate(() => {
        const groups: { first: string; last: string; grouped: boolean }[] = []
        for (const name of document.querySelectorAll('[aria-labelledby="sheet-ways"] h3')) {
          const group = name.closest('[data-sheet-way]')
          const text = (group?.textContent ?? name.textContent ?? '').trim()
          groups.push({ first: text.slice(0, 50), last: text.slice(-30), grouped: group !== null })
        }
        return groups
      })
      expect(ways.length, `${county}: ways`).toBeGreaterThan(0)
      expect(
        ways.filter((way) => !way.grouped).map((way) => way.first),
        `${county}: names with no group`,
      ).toEqual([])
      const pages = pdfPageTexts(await letterPdf(page)).map(squash)
      for (const way of ways) {
        const first = pages.findIndex((text) => text.includes(squash(way.first)))
        expect(first, `${county}: ${way.first} is printed`).toBeGreaterThanOrEqual(0)
        expect(pages[first] ?? '', `${county}: ${way.first} ends where it starts`).toContain(squash(way.last))
      }
    }
  })
})
