// e2e/review-fixes.spec.ts
// Browser suite review-fixes: rows R1 to R10, the gate 2 review fixes, at 360 by 740 with the clock fixed at
// 2026-12-01 noon and window.print stubbed.
import { name } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickOption, selectControl } from './support/entry-count.ts'
import { addCost, amountIn, ensureCheck, press, typeBalances } from './support/typed-dana.ts'
import { openEnter } from './support/open-enter.ts'
import { openNoteDown } from './support/note-down.ts'
import {
  backToStart,
  editFromPicture,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'

test.use({ viewport: { width: 360, height: 740 } })

const NOT_COUNTED = 'Withdrawal on Day 2, Wed Dec 2 not counted: there is no card that can be used'
const LONG_LABEL = 'Q'.repeat(60)
const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'
const DAY_TWO = 'Day 2, Wed Dec 2'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const choose = (page: Page, label: string) => page.getByRole('radio', { name: label, exact: true }).check()
const withdrawalBox = (page: Page) => page.getByRole('group', { name: 'Withdrawal', exact: true })
const activeId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '')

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

async function openEntry(page: Page): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

async function loadDana(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
}

async function review(page: Page): Promise<void> {
  await submitEnter(page)
}

async function typeForty(page: Page): Promise<void> {
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('40')
  await ensureCheck(page, 'chk-card')
  await amountIn(page, 'Money on my release card').fill('140')
  await choose(page, 'Available')
}

async function addDayTwoWithdrawal(page: Page): Promise<void> {
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), DAY_TWO)
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
}

const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)

test('R1 costs typed first do not change the transfer line', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the entry screen with a withdrawal')
  await openEntry(page)
  await typeForty(page)
  await addCost(page, entryCounter(), { label: 'Food', amount: '6', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
  await press(page, 'Close this cost')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await choose(page, 'No, not yet')
  await expect(page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')).toBeVisible()
})

test('R2 Clear my work offers to clear an unreviewed draft after the work was cleared', async ({ page, a11y }) => {
  a11y.notApplicable('F6 checks the clear screen')
  await loadDana(page)
  await press(page, 'Clear entries')
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  await press(page, 'Back to start')
  await openEnter(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('731.19')
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'Clear my work')).toBeVisible()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  // Security audit PS-02: Clear rotates the load id so earlier history entries resolve to Start rather than reopening prior screens.
  await page.goForward()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await ensureCheck(page, 'chk-cash')
  await expect(amountIn(page, 'Cash')).toHaveValue('')
})

for (const [id, change] of [
  ['R3a No card', (page: Page) => page.getByRole('checkbox', { name: 'No card', exact: true }).check()],
  ['R3b Not available', (page: Page) => choose(page, 'Not available')],
  [
    "R3c I don't know access",
    (page: Page) =>
      page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }).check(),
  ],
] as const) {
  test(`${id}: a saved withdrawal that stops counting is named on the picture and the entry screen`, async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('the picture and entry screens are checked by other rows')
    await openEntry(page)
    await typeForty(page)
    await addDayTwoWithdrawal(page)
    await review(page)
    const before = await openTodayBreakdown(page)
    await expect(before.getByText(NOT_COUNTED, { exact: true })).toHaveCount(0)
    await before.getByRole('button', { name: 'Back to plan', exact: true }).click()
    await editFromPicture(page)
    await change(page)
    await review(page)
    const after = await openTodayBreakdown(page)
    await expect(after).toContainText(NOT_COUNTED)
    await after.getByRole('button', { name: 'Back to plan', exact: true }).click()
    await editFromPicture(page)
    await expect(withdrawalBox(page)).toContainText(NOT_COUNTED)
  })
}

test('R4a printing from the browser menu fixes the plan dates of a filled week sheet', async ({ page, a11y }) => {
  a11y.notApplicable('K1 checks the week sheet screens')
  await loadDana(page)
  await openWeekSheet(page)
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await press(page, 'Back to start')
  await openEnter(page)
  await openPlanDates(page)
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
})

test('R4c printing from the browser menu with nothing on the paper fixes nothing', async ({ page, a11y }) => {
  a11y.notApplicable('K6 of week-sheet checks the empty week sheet screen')
  await loadDana(page)
  await openWeekSheet(page)
  const ticks = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
  for (const box of await ticks.all()) await box.uncheck()
  await expect(page.getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await press(page, 'Back to start')
  await openEnter(page)
  await openPlanDates(page)
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
})

test('R4b printing a blank week sheet from the browser menu fixes nothing', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await loadDana(page)
  await backToStart(page)
  await press(page, 'Blank worksheet')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  await press(page, 'Back to start')
  await openEnter(page)
  await openPlanDates(page)
  await expect(dateControl(page, 'Day 1: the day I counted this money')).toBeVisible()
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
})

test('R5 focus moves on purpose when pay and withdrawal groups are added and removed', async ({ page, a11y }) => {
  a11y.notApplicable('B1 checks the entry screen')
  await openEntry(page)
  await ensureCheck(page, 'chk-pay')
  await press(page, '+ Add expected pay')
  const payDlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
  await payDlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
  await press(page, 'Add pay I expect')
  // A new income opens on its first field, What kind of income (ticket 54, decision 13).
  await expect(
    page.getByRole('group', { name: 'Pay I expect, 2 of 2', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await press(page, 'Remove expected pay, 2 of 2')
  expect(await activeId(page)).toBe('add-pay')
  await press(page, 'Remove expected pay')
  expect(await activeId(page)).toBe('add-pay')
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await expect(selectControl(page, 'Day I took the cash out')).toBeFocused()
  await press(page, 'Remove this withdrawal')
  expect(await activeId(page)).toBe('add-withdrawal')
})

test('R6 Change and Remove on a closed cost row have a gap and stay 44px targets', async ({ page, a11y }) => {
  a11y.notApplicable('C7 checks the closed row')
  await openEntry(page)
  await addCost(page, entryCounter(), { label: 'Food', amount: '6', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
  await press(page, 'Close this cost')
  const change = await page.getByRole('button', { name: 'Change Food', exact: true }).boundingBox()
  const remove = await page.getByRole('button', { name: 'Remove Food', exact: true }).boundingBox()
  if (change === null || remove === null) throw new Error('the buttons are not on the page')
  expect(remove.x - (change.x + change.width)).toBeGreaterThanOrEqual(8)
  for (const box of [change, remove]) {
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
})

test('R7 a 60 character label with no spaces causes no sideways scroll on four screens', async ({ page, a11y }) => {
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '40', '140')
  await addCost(page, c, { label: LONG_LABEL, amount: '6', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
  await press(page, 'Close this cost')
  expect(await wide(page)).toBe(false)
  await a11y.check('enter/filled')
  await review(page)
  expect(await wide(page)).toBe(false)
  await a11y.check('picture/filled')
  await openWeekSheet(page)
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  expect(await wide(page)).toBe(false)
  await a11y.check('week-sheet/filled')
  await press(page, 'Copy by hand instead')
  await expect(page).toHaveTitle(`Copy by hand - ${name}`)
  expect(await wide(page)).toBe(false)
  await a11y.check('copy/filled')
})

test('R8 the after-print line is plain when the sheet has no boxed lines', async ({ page, a11y }) => {
  a11y.notApplicable('K2 checks the preview')
  await loadDana(page)
  await openWeekSheet(page)
  await page
    .getByRole('group', { name: 'What prints on my sheet' })
    .getByRole('checkbox', { name: 'Return values, to continue on the website', exact: true })
    .uncheck()
  // The code section is boxed too (ticket 60), so it comes off for a sheet with no boxed lines.
  await page
    .getByRole('group', { name: 'What prints on my sheet' })
    .getByRole('checkbox', { name: 'Code to continue later', exact: true })
    .uncheck()
  await press(page, 'Print this sheet')
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT_PLAIN)
})

test('R9 an edited example keeps its fictional tag off the banner and updates the spending plan figure', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('F2 checks the example picture')
  await loadDana(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$4,000')
  await editFromPicture(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('41')
  await review(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('$4,041')
  await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
  await expect(page.getByRole('banner')).not.toContainText('FICTIONAL')
})

test('R10 the transfer sentence reads as one sentence with inline figures', async ({ page, a11y }) => {
  a11y.notApplicable('B3 checks the entry screen')
  await openEntry(page)
  await typeForty(page)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await choose(page, 'No, not yet')
  const sentence = page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')
  await expect(sentence).toBeVisible()
  const displays = await sentence
    .locator('[data-projected-inline]')
    .evaluateAll((all) => all.map((el) => getComputedStyle(el).display))
  expect(displays).toEqual(['inline', 'inline'])
  const box = await sentence.boundingBox()
  expect(box?.height ?? 999).toBeLessThan(60)
})

/** The words of the sheet that a line break splits in two, and the widths of the first two return columns. */
const measureSheet = (page: Page) =>
  page.evaluate(() => {
    const broken: string[] = []
    for (const cell of document.querySelectorAll('[data-sheet-section] td, [data-sheet-section] th')) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = node.textContent ?? ''
        for (const match of text.matchAll(/\S+/g)) {
          const range = document.createRange()
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
          if (tops.size > 1) broken.push(match[0])
        }
      }
    }
    const heads = [...document.querySelectorAll('section[aria-labelledby="sheet-returnBlock"] thead th')].map((th) =>
      Math.round(th.getBoundingClientRect().width),
    )
    return { broken, widths: heads.slice(0, 2) }
  })

test('R11 no word of a normal Dana sheet breaks inside, on screen and in print, and the columns keep their width', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K1 checks the preview')
  await loadDana(page)
  await openWeekSheet(page)
  await expect(page).toHaveTitle(`My week sheet - ${name}`)
  const screen = await measureSheet(page)
  expect(screen.broken).toEqual([])
  expect(screen.widths[0]).toBeGreaterThanOrEqual(53)
  expect(screen.widths[1]).toBeGreaterThanOrEqual(123)
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  const print = await measureSheet(page)
  expect(print.broken).toEqual([])
  expect(print.widths[0]).toBeGreaterThanOrEqual(45)
})

test('R12 no figure splits in the middle of a number on the entry, picture and copy screens', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('R7 checks these screens')
  await loadDana(page)
  const figures = () =>
    page.evaluate(() => {
      const split: string[] = []
      const walker = document.createTreeWalker(document.querySelector('main') ?? document.body, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        for (const match of (node.textContent ?? '').matchAll(/[−-]?\$[\d,]+(\.\d+)?/g)) {
          const range = document.createRange()
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) split.push(match[0])
        }
      }
      return split
    })
  expect(await figures()).toEqual([])
  await editFromPicture(page)
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  expect(await figures()).toEqual([])
  await review(page)
  await openWeekSheet(page)
  await press(page, 'Copy by hand instead')
  await expect(page).toHaveTitle(`Copy by hand - ${name}`)
  expect(await figures()).toEqual([])
})
