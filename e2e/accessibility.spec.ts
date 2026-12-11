// e2e/accessibility.spec.ts
// Browser suite accessibility: ticket 30. Rows F plant a fault and expect the shared fixture to fail with its text.
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { readFileSync } from 'node:fs'
import { linkNotWorking, longDate } from '../src/packages/content/index.ts'
import { checkedDate } from '../src/packages/content/register-dates.ts'
import { expect, test, type A11y } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import {
  breakScreen,
  FOOD_DAY,
  heading,
  openAt,
  printCalls,
  setClock,
  sheetOf,
  titleOf,
  z0,
  z1,
  z2,
  z3,
  z4,
  z6,
  z7,
} from './support/a11y-states.ts'
import { chooseRadio, domStops, enterTo, pressBack, stopOf, tabTo, typeAt, walkStops } from './support/keyboard.ts'
import { press } from './support/typed-dana.ts'
import { HELP_RECORD, saveRecord } from './support/typed-record.ts'
import { openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'

test.use({ viewport: { width: 360, height: 740 } })

async function openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'What do you need today?' })).toBeVisible()
}

/** Adds the markup to the end of the main element. The page's policy blocks a style attribute in markup, so styles are
 *  set on the element afterwards, through the style object. */
const plant = (page: Page, html: string, styles: Record<string, string> = {}) =>
  page.evaluate(
    ([markup, given]) => {
      document.querySelector('main')?.insertAdjacentHTML('beforeend', markup ?? '')
      const planted = document.querySelector('#planted')
      if (planted instanceof HTMLElement) Object.assign(planted.style, JSON.parse(given ?? '{}'))
    },
    [html, JSON.stringify(styles)],
  )

const FAULTS: { row: string; fault: string; html: string; styles?: Record<string, string>; text: RegExp }[] = [
  {
    row: 'F1',
    fault: 'two buttons with one name inside one group',
    html: '<fieldset><legend>Planted group</legend><button type="button">Remove</button><button type="button">Remove</button></fieldset>',
    text: /duplicate name: button 'Remove' in 'Planted group'/,
  },
  {
    row: 'F2',
    fault: 'an aria-label that does not hold the visible text',
    html: '<button type="button" aria-label="Open">Change</button>',
    text: /name does not contain its visible text: button 'Change' named 'Open'/,
  },
  {
    row: 'F3',
    fault: 'an error beside an input that does not list it',
    html: '<div><label for="x">Planted</label><input id="x" type="text"><p id="x-error">Say something.</p></div>',
    text: /error not tied to its field: x-error/,
  },
  {
    row: 'F4',
    fault: 'a fixed element',
    html: '<div id="planted">Planted</div>',
    styles: { position: 'fixed', bottom: '0', left: '0' },
    text: /fixed or sticky element: div/,
  },
  {
    row: 'F4b',
    fault: 'a sticky element that is not the marked side column',
    html: '<div id="planted">Planted</div>',
    styles: { position: 'sticky', top: '0' },
    text: /fixed or sticky element: div/,
  },
  {
    row: 'F4c',
    fault: 'a sticky side column taller than the window',
    html: '<div id="planted" data-side-column="">Planted</div>',
    styles: { position: 'sticky', top: '0', height: '200vh' },
    text: /at 1280x800: fixed or sticky element: div/,
  },
  {
    row: 'F4e',
    fault: 'a sticky side column over a control',
    html: '<div id="planted" data-side-column="">Planted</div>',
    styles: { position: 'sticky', top: '0', height: '60vh', marginTop: '-60vh' },
    text: /at 1280x800: fixed or sticky element: div/,
  },
  {
    row: 'F4d',
    fault: 'a fixed side column',
    html: '<div id="planted" data-side-column="">Planted</div>',
    styles: { position: 'fixed', top: '0', left: '0' },
    text: /fixed or sticky element: div/,
  },
  {
    row: 'F5',
    fault: 'clipped text',
    html: '<div id="planted">abcdefghijklmnopqrstuvwxyzabcdefghijklmn</div>',
    styles: { width: '20px', overflow: 'hidden', whiteSpace: 'nowrap' },
    text: /clipped text: div/,
  },
  {
    row: 'F6',
    fault: 'an alert region',
    html: '<div role="alert">Planted</div>',
    text: /assertive live region: div/,
  },
]

for (const { row, fault, html, styles, text } of FAULTS) {
  test(`${row} the fixture fails on ${fault}`, async ({ page, a11y }) => {
    await openStart(page)
    await plant(page, html, styles)
    await expect(a11y.check('start/empty')).rejects.toThrow(text)
  })
}

/** Rows FX1 to FX4 (ticket 59): the fixture's three narrow changes for the opening page, and what stays banned. */
const FIXED = { position: 'fixed', bottom: '0', left: '0' }
test('FX1 a fixed element with no chrome mark fails, as it always has', async ({ page, a11y }) => {
  await openStart(page)
  await plant(page, '<div data-landing-open></div><div id="planted">Planted</div>', FIXED)
  await expect(a11y.check('start/empty')).rejects.toThrow(/fixed or sticky element: div/)
})

test('FX2 a fixed chrome element passes while the opening page is open and fails when it is not', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await plant(page, '<div id="planted" data-landing-chrome>Planted</div>', FIXED)
  await expect(a11y.check('start/empty')).rejects.toThrow(/fixed or sticky element: div/)
  await page.evaluate(() =>
    document.querySelector('main')?.insertAdjacentHTML('beforeend', '<div data-landing-open></div>'),
  )
  await a11y.check('start/empty')
})

test('FX3 a level 1 heading inside an inert layer is not counted, and a second live one fails', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await plant(page, '<div inert><h1>Second, in the inert layer</h1></div>')
  await a11y.check('start/empty')
  await plant(page, '<h1>Second, live</h1>')
  await expect(a11y.check('start/empty')).rejects.toThrow(/2 level 1 headings, not 1/)
})

test('FX4 a chrome element over a focused button fails and names the button', async ({ page, a11y }) => {
  await openStart(page)
  await page.getByRole('button', { name: 'Start food assistance', exact: true }).focus()
  await plant(page, '<div data-landing-open></div><div id="planted" data-landing-chrome>Planted</div>', {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100vw',
    height: '100vh',
    // Like the page's own buttons the planted chrome has a z-index: the fixture judges what lies on top, not a box.
    zIndex: '50',
  })
  await expect(a11y.check('start/empty')).rejects.toThrow(
    /control covered by the opening page's chrome: button 'Start food assistance'/,
  )
  // The same element under the button, as the film's stage is, covers nothing.
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#planted')?.style.setProperty('z-index', '-1')
  })
  await a11y.check('start/empty')
})

test('FX4b a chrome element with no pointer events in front of a focused button fails; behind it, it passes', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await page.getByRole('button', { name: 'Start food assistance', exact: true }).focus()
  // Most of the opening page's own chrome has pointer events off, so a hit test would see straight through it.
  await plant(page, '<div data-landing-open></div><div id="planted" data-landing-chrome>Planted</div>', {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100vw',
    height: '100vh',
    zIndex: '50',
    pointerEvents: 'none',
  })
  await expect(a11y.check('start/empty')).rejects.toThrow(
    /control covered by the opening page's chrome: button 'Start food assistance'/,
  )
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('#planted')?.style.setProperty('z-index', '-1')
  })
  await a11y.check('start/empty')
})

/** Runs the fixture on the open screen and expects the same control to have focus afterwards (row J4). */
async function checked(page: Page, a11y: A11y, label: string, options?: { textSpacing?: boolean }): Promise<void> {
  const before = await stopOf(page)
  await a11y.check(label, options)
  expect(await stopOf(page)).toEqual(before)
}

/** The sheet element of a preview, then the black-on-white and no-colour checks of rows P1 and P2. */
const STATUS_WORDS = [
  'DRAFTED',
  'ASKED',
  'PENDING',
  'WAITING FOR AN ANSWER',
  'OFFERED',
  'ACCEPTED',
  'CONFIRMED',
  'REFUSED',
  'NO ANSWER',
  'AGREED IN FULL',
  'AGREED TO SOMETHING DIFFERENT',
]

async function expectPrintClean(page: Page): Promise<string> {
  await page.emulateMedia({ media: 'print' })
  try {
    const found = await page.evaluate(() => {
      const sheet = document.querySelector('[data-sheet-strip]')?.parentElement ?? null
      if (sheet === null) return { problems: ['no sheet element'], text: '' }
      const problems: string[] = []
      for (const element of [sheet, ...sheet.querySelectorAll('*')]) {
        const style = getComputedStyle(element)
        const tag = element.tagName.toLowerCase()
        // The one drawing a sheet may hold is the resume code's square (ticket 60, stage D): inline paths in the ink on white, never a
        // picture file. Its own elements are checked like any other, and any other img, svg or canvas is still a problem.
        const inSquare = element.closest('svg[data-qr-square]') !== null
        if (['img', 'svg', 'canvas'].includes(tag) && !inSquare) problems.push(`${tag} inside the sheet`)
        if (style.color !== 'rgb(0, 0, 0)') problems.push(`${tag} colour ${style.color}`)
        if (!['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'].includes(style.backgroundColor)) {
          problems.push(`${tag} background ${style.backgroundColor}`)
        }
        for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
          const width = Number.parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`))
          const colour = style.getPropertyValue(`border-${side.toLowerCase()}-color`)
          if (width > 0 && colour !== 'rgb(0, 0, 0)') problems.push(`${tag} border ${side} ${colour}`)
        }
      }
      return { problems, text: sheet instanceof HTMLElement ? sheet.innerText : '' }
    })
    expect(found.problems).toEqual([])
    return found.text
  } finally {
    await page.emulateMedia({ media: 'screen' })
  }
}

/** Row P2: with each bracketed status removed, no status word is left. */
function expectBracketedStatuses(text: string): void {
  const left = text.replaceAll(/\[[A-Z ]+\]/g, '')
  for (const word of STATUS_WORDS) expect(left, `the status ${word} is not in brackets`).not.toContain(word)
}

/** Points p1 to p11: the sheet is black on white, and every status is a bracketed tag. */
async function printPoint(page: Page): Promise<string> {
  const text = await expectPrintClean(page)
  expectBracketedStatuses(text)
  return text
}

test('J1 Start to food help by keyboard', async ({ page, a11y, context }) => {
  await z0(page)
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
  await checked(page, a11y, 'start/empty')
  await tabTo(page, 'Start food assistance')
  await enterTo(page, 'Choose my assistance route', 'Choose my assistance route')
  await checked(page, a11y, 'routes/empty')
  await tabTo(page, 'California · CalFresh')
  await enterTo(page, 'Start food assistance', 'Start food assistance')
  await expect(page.getByLabel('ZIP code', { exact: true })).toHaveValue('')
  await checked(page, a11y, 'food/empty')
  // A step that needs a card types 94401 after the chooser (spec, Revised Plan, 2026-12-03).
  await typeAt(page, 'ZIP code', '94401')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeFocused()
  const link = 'Open BenefitsCal (opens the official site in a new tab)'
  await tabTo(page, link)
  const anchor = page.getByRole('link', { name: link, exact: true })
  await expect(anchor).toHaveAttribute('target', '_blank')
  expect(await anchor.getAttribute('href')).toMatch(/^https:\/\//)
  await expect(anchor.locator('xpath=following-sibling::*[1]')).toHaveText(linkNotWorking)
  const history = await page.evaluate(() => ({ length: window.history.length, state: window.history.state as unknown }))
  const opened = context.waitForEvent('page')
  await page.keyboard.press('Enter')
  await (await opened).close()
  await expect(heading(page, 'Start food assistance')).toBeVisible()
  await expect(anchor).toBeFocused()
  expect(
    await page.evaluate(() => ({ length: window.history.length, state: window.history.state as unknown })),
  ).toEqual(history)
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  await tabTo(page, 'Print the food checklist')
  // Row J6: a button's focus ring also holds the white inner line.
  expect(await page.evaluate(() => getComputedStyle(document.activeElement ?? document.body).boxShadow)).toContain(
    'rgb(255, 255, 255)',
  )
  await page.keyboard.press('Enter')
  await expect(page.locator('main h1')).toBeFocused()
  await expect(page).toHaveTitle(titleOf('Sheet preview'))
  await printPoint(page)
  await tabTo(page, 'Print this sheet')
  await page.keyboard.press('Enter')
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText('If nothing printed, your work is still here.')
})

type CostKeys = {
  label: string
  amount: string
  daily: boolean
  day: number
  access: 'Cash only' | 'Cash or card'
  voluntary?: boolean
}

/** Adds one cost with the keyboard, row J2 step 3. Focus is on the `What it is` box after `Add a cost`. */
async function keyCost(page: Page, spec: CostKeys): Promise<void> {
  await tabTo(page, 'Add a cost')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
  await page.keyboard.type(spec.label)
  await typeAt(page, 'Amount in dollars', spec.amount)
  if (spec.daily) {
    await tabTo(page, 'One day')
    await page.keyboard.press('ArrowDown')
    await typeAt(page, 'First day', `Day ${spec.day},`)
  } else {
    await typeAt(page, 'Day', `Day ${spec.day},`)
  }
  await tabTo(page, 'Cash only')
  if (spec.access === 'Cash only') await page.keyboard.press('Space')
  else {
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await tabTo(page, 'Not decided')
  }
  await tabTo(page, 'Everyday (food, transport or contact)')
  if (spec.voluntary === true) await page.keyboard.press('ArrowDown')
  await tabTo(page, 'Close this cost')
  await page.keyboard.press('Enter')
}

const DANA_KEYS: CostKeys[] = [
  { label: 'Food', amount: '6', daily: true, day: 1, access: 'Cash or card' },
  { label: 'Bus', amount: '4', daily: true, day: 1, access: 'Cash only' },
  { label: 'Contact', amount: '15', daily: false, day: 1, access: 'Cash or card' },
  { label: 'Family contribution', amount: '60', daily: false, day: 5, access: 'Cash only', voluntary: true },
]

const figureRow = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')

test('J2 typed Dana, a request and its answer, to a printed week sheet', async ({ page, a11y }) => {
  await openAt(page, '2026-12-01')
  await tabTo(page, 'Work on my money')
  await enterTo(page, 'A few questions first', 'A few questions first')
  await tabTo(page, 'Skip the questions and enter my money')
  await enterTo(page, 'Enter money and costs', 'Enter money and costs')
  await checked(page, a11y, 'enter/empty')
  await typeAt(page, 'Amount in dollars', '140')
  await typeAt(page, 'Amount in dollars', '38')
  await tabTo(page, 'Available')
  await page.keyboard.press('Space')
  await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
  for (const spec of DANA_KEYS) await keyCost(page, spec)
  await checked(page, a11y, 'enter/filled')
  await tabTo(page, 'Review my money picture')
  await enterTo(page, 'Will my money last?', 'Will my money last?')
  await expect(figureRow(page, 'Usable total')).toContainText('$178')
  await expect(figureRow(page, 'Money left at the end of Day 14, Mon Dec 14')).toContainText('−$37 short')
  await expect(page.locator('[data-lead]')).toContainText('Day 11, −$7 short')
  await checked(page, a11y, 'picture/unresolved')
  await tabTo(page, 'Prepare a request for Family contribution')
  await enterTo(page, 'Prepare my request', 'Prepare my request')
  await checked(page, a11y, 'request/empty')
  await tabTo(page, 'A family member')
  await page.keyboard.press('Space')
  await tabTo(page, 'Pay part now and the rest on a later day')
  await page.keyboard.press('Space')
  await typeAt(page, 'Amount in dollars', '23')
  await typeAt(page, 'Day I can pay the rest', 'A date after')
  await typeAt(page, 'Date I can pay', '12/15/2026')
  await checked(page, a11y, 'request/filled')
  await tabTo(page, 'Print my request')
  await page.keyboard.press('Enter')
  await expect(page.locator('main h1')).toBeFocused()
  await expect(page).toHaveTitle(titleOf('Sheet preview'))
  expect(await printPoint(page)).toContain('[DRAFTED]')
  await tabTo(page, 'Print this sheet')
  await page.keyboard.press('Enter')
  expect(await printCalls(page)).toBe(1)
  await checked(page, a11y, 'sheet/after-print')
  await tabTo(page, 'Back to start')
  await enterTo(page, 'What do you need today?', 'Start')
  await tabTo(page, 'Back to my money picture')
  await enterTo(page, 'Will my money last?', 'Will my money last?')
  await tabTo(page, 'Open my request for Family contribution')
  await enterTo(page, 'Prepare my request', 'Prepare my request')
  await chooseRadio(page, 'What answer did I receive?', 'They agreed to what I asked')
  await tabTo(page, 'Save without printing')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText('Saved.')
  await tabTo(page, 'Back to my money picture')
  await enterTo(page, 'Will my money last?', 'Will my money last?')
  await expect(figureRow(page, 'Usable total')).toContainText('$178')
  await expect(page.getByRole('button', { name: /^Day 7, Mon Dec 7.*\$70(?!\d)/ })).toBeVisible()
  await expect(figureRow(page, 'Money left at the end of Day 14, Mon Dec 14')).toContainText('$0')
  await expect(page.getByText('No short day in this plan for the costs listed.')).toBeVisible()
  await expect(
    page.getByText('Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.'),
  ).toBeVisible()
  await checked(page, a11y, 'picture/filled')
  await tabTo(page, 'My week sheet')
  await enterTo(page, 'My week sheet', 'My week sheet')
  await expect(page.getByRole('checkbox', { name: 'Requests and their terms' })).toBeChecked()
  await expect(sheetOf(page).locator('section[aria-labelledby="sheet-balances"]')).toContainText('$178')
  await expect(sheetOf(page).locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
    'none inside this plan',
  )
  await expect(sheetOf(page).locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
    'End of plan, Day 14, Mon Dec 14$0',
  )
  await checked(page, a11y, 'week-sheet/filled')
  await expect(page).toHaveTitle(titleOf('My week sheet'))
  await printPoint(page)
  await tabTo(page, 'Print this sheet')
  await page.keyboard.press('Enter')
  expect(await printCalls(page)).toBe(2)
  await expect(page.getByRole('status')).toHaveText(
    'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.',
  )
  await checked(page, a11y, 'week-sheet/after-print')
})

test('J3 paper values typed through Continue my work, then Update from today', async ({ page, a11y }) => {
  await openAt(page, '2026-12-01')
  await tabTo(page, 'Continue my work')
  await enterTo(page, 'Continue my work', 'Continue my work')
  await checked(page, a11y, 'continue/empty')
  await typeAt(page, 'Line 1: Plan start, Day 1', '12/01/2026')
  await typeAt(page, 'Line 3: Balances counted on', 'Day 1,')
  await typeAt(page, 'Amount in dollars', '140')
  await typeAt(page, 'Amount in dollars', '38')
  await tabTo(page, 'Available')
  await page.keyboard.press('Space')
  for (const spec of DANA_KEYS) await keyCost(page, spec)
  await tabTo(page, 'Add a request to move a payment')
  await page.keyboard.press('Enter')
  await chooseRadio(page, 'Which cost line is it for?', 'Line 12: Family contribution')
  await chooseRadio(page, 'Status on my sheet', '[AGREED IN FULL] They agreed to what I asked')
  await chooseRadio(page, 'How was it proposed?', 'Part on the original day, the rest later')
  await typeAt(page, 'Amount in dollars', '23')
  await typeAt(page, 'Later day', 'A date after')
  await typeAt(page, 'Date of the later payment', '12/15/2026')
  await tabTo(page, 'Rebuild my figures')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('My figures are rebuilt from my sheet.')
  await expect(page.locator('main dl > div').nth(0)).toContainText('$178')
  await expect(page.locator('main dl > div').nth(1)).toContainText('End of plan, Day 14, Mon Dec 14')
  await expect(page.locator('main dl > div').nth(1)).toContainText('$0')
  await expect(page.locator('main dl > div').nth(2)).toContainText('none inside this plan')
  await checked(page, a11y, 'continue/filled')
  await tabTo(page, 'Show my money picture')
  await enterTo(page, 'Will my money last?', 'Will my money last?')
  await checked(page, a11y, 'picture/filled')
  await setClock(page, '2026-12-07')
  await tabTo(page, 'Update from today')
  await enterTo(page, 'Update from today', 'Update from today')
  await expect(page.getByLabel('Day I counted this money', { exact: true }).locator('option:checked')).toHaveText(
    'Day 7, Mon Dec 7',
  )
  await typeAt(page, 'Amount in dollars', '32')
  await typeAt(page, 'Amount in dollars', '38')
  await tabTo(page, 'Available')
  await page.keyboard.press('Space')
  await chooseRadio(page, 'Contact, $15, due Day 1, Tue Dec 1', 'Paid')
  await chooseRadio(page, 'Family contribution, $23, due Day 5, Sat Dec 5', 'Paid')
  await tabTo(page, 'Food, $6')
  await page.keyboard.press('Space')
  await tabTo(page, 'Bus, $4')
  await page.keyboard.press('Space')
  await checked(page, a11y, 'update/filled')
  await tabTo(page, 'Update my money picture')
  await enterTo(page, 'Will my money last?', 'Will my money last?')
  await expect(page.getByText('Counted on Day 7, Mon Dec 7')).toBeVisible()
  await expect(figureRow(page, 'Usable total')).toContainText(/\$70(?!\d)/)
  await expect(page.getByRole('button', { name: /^Day 7, Mon Dec 7.*\$70(?!\d)/ })).toBeVisible()
  await expect(figureRow(page, 'Money left at the end of Day 14, Mon Dec 14')).toContainText('$0')
  await checked(page, a11y, 'picture/filled')
  await page.getByRole('button', { name: 'Show as a list' }).click()
  // The eight days of the plan that remain, $70 down to $0, and no row after the plan end. The owed $37 of the request
  // falls on Tue Dec 15, which only the "How long it lasts" line names.
  const rows = page.getByRole('table', { name: 'Money left at the end of each day' }).getByRole('row')
  await expect(rows).toHaveCount(9)
  const figures = (await rows.allInnerTexts()).slice(1, 9).map((row) => row.split('\n').at(-1))
  expect(figures).toEqual(['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
  await expect(page.getByRole('region', { name: 'How long it lasts', exact: true })).toContainText(
    '(Money runs short Tue Dec 15)',
  )
})

test('K1 the entry screen with one withdrawal has its 37 stops in order, each with a ring', async ({ page, a11y }) => {
  a11y.notApplicable('K1 walks the entry screen, which J2 and the sweeps check')
  await z6(page)
  await openEnter(page)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'Day 1, Tue Dec 1' })
  const stops = await walkStops(page)
  // Ticket 42 put the assets strip first on the screen, after the list of ticket 30 was written.
  // Ticket 58 stage D placed the three visible "?" word marks beside Day 1, plan end and Card access.
  expect(stops.map((stop) => stop.name)).toEqual([
    'Assets so far: nothing counted yetShow, Show assets so far',
    'What does Day 1 mean?',
    'Day 1: the day I counted this money',
    'What does plan end mean?',
    'When does this plan end?',
    "I'm not sure. Show me how long my money will last",
    'Amount in dollars',
    "I don't know",
    'Amount in dollars',
    "I don't know",
    'No card',
    'What does card access mean?',
    'Available',
    'Amount in dollars',
    "I don't know",
    'Count this money toward my plan',
    'Amount in dollars',
    "I don't know",
    'Count this money toward my plan',
    // Ticket 55: the time, the expected pay and the withdrawals are in the "Also add" fold, in the mockup's order.
    'Also add (optional): time I counted, pay I expect, cash I took out',
    'Time I counted it (optional)',
    'Add pay I expect',
    'Day I took the cash out',
    'Amount in dollars',
    'Amount in dollars',
    "I don't know",
    'Yes, already included',
    'Remove this withdrawal',
    'Add a withdrawal',
    'Add a cost',
    'Review my money picture',
    'Print a blank week sheet',
    'About and limits',
    // Security audit PS-03: an unsaved draft shows Clear my work in the foot.
    'Clear my work',
    // Ticket 61, stage 3b, U2 A: Enter has its own Print a blank week sheet, so the foot has no Blank sheet to print here.
    // Ticket 62: the Motion button is last of the foot's links.
    'Motion: Still',
    // Ticket 61, stage 3a, D3: this walk is at 360 wide, below 40em, where the dock is not drawn and Ask Wren is in the top bar,
    // before the screen. Motion is the last stop; at 1280 the dock is (EL6).
  ])
  expect(stops.filter((stop) => !stop.ring)).toEqual([])
})

/** The name of the last stop of a screen, where a walk through the page ends: Wren's dock, which comes after the foot (ticket 58),
 *  or the foot's last link or button where no dock is drawn: the error screen, and every screen below 40em, where Ask Wren is in
 *  the top bar instead (ticket 61, stage 3a, D3). */
const lastFootControl = async (page: Page): Promise<string> => {
  const last = page.locator('footer a[href], footer button, [data-wren="dock"]').locator('visible=true').last()
  return ((await last.getAttribute('aria-label')) ?? (await last.innerText())).trim()
}

/** The screens of row K2 that are built, each with how it is reached. Mouse clicks may be used to arrive. */
const WALKS: { screen: string; reach: (page: Page) => Promise<void> }[] = [
  { screen: 'picture', reach: z1 },
  {
    screen: 'week-sheet',
    reach: async (page) => {
      await z1(page)
      await press(page, 'My week sheet')
    },
  },
  {
    screen: 'sheet',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Print a blank week sheet')
    },
  },
  {
    screen: 'copy',
    reach: async (page) => {
      await z1(page)
      await press(page, 'My week sheet')
      await press(page, 'Copy by hand instead')
    },
  },
  {
    screen: 'clear',
    reach: async (page) => {
      await z1(page)
      await press(page, 'Clear my work')
    },
  },
  {
    screen: 'examples',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Try a fictional example')
    },
  },
  {
    screen: 'routes',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Start food assistance')
    },
  },
  {
    screen: 'food',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Start food assistance')
      await press(page, 'California · CalFresh')
    },
  },
  {
    screen: 'request',
    reach: async (page) => {
      await z4(page)
      await press(page, 'Prepare a request for Family contribution')
    },
  },
  {
    screen: 'record',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Start food assistance')
      await press(page, 'California · CalFresh')
      await press(page, 'Record what happened')
    },
  },
  {
    screen: 'update',
    reach: async (page) => {
      await z4(page)
      await setClock(page, '2026-12-07')
      await press(page, 'Update from today')
    },
  },
  {
    screen: 'continue',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Continue my work')
    },
  },
]

for (const { screen, reach } of WALKS) {
  test(`K2 the walk of ${screen} equals its document order`, async ({ page, a11y }) => {
    a11y.notApplicable('K2 walks the stops, and the sweeps check the cells')
    await reach(page)
    const walked = await walkStops(page)
    expect(walked.map((stop) => stop.name)).toEqual(await domStops(page))
    expect(walked.filter((stop) => !stop.ring)).toEqual([])
    expect(walked.at(-1)?.name).toBe(await lastFootControl(page))
  })
}

test('K2 the About dialog has four stops, Close, its scrolling text, the licences link and Wren, and Tab stays inside it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K2 walks the stops, and T-A checks the cells')
  await z0(page)
  await openAbout(page)
  const dialog = aboutDialog(page)
  await expect(dialog.getByRole('button', { name: 'Close', exact: true })).toBeFocused()
  // The browser keeps focus out of the screen behind: it is in the dialog or has gone up to the browser's own controls.
  const inside = () =>
    page.evaluate(
      () =>
        document.activeElement === document.body ||
        document.querySelector('dialog[open]')?.contains(document.activeElement) === true,
    )
  const names: string[] = []
  for (let step = 0; step < 5; step += 1) {
    names.push(
      await page.evaluate(
        () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '',
      ),
    )
    await page.keyboard.press(page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab')
    expect(await inside()).toBe(true)
  }
  // Wren's dock is drawn inside the dialog as its own last stop (ticket 58, decision 16).
  // The licences link (ticket 60, R64) is the one link in the text, between the text's own stop and Wren.
  expect(names.slice(0, 4)).toEqual([
    'Close',
    'About and limits, the text',
    'The licences of the code and the type this site uses (opens in a new tab)',
    'Ask Wren, stuck on this screen?',
  ])
  // Escape closes it and focus is back on the button that opened it.
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(aboutButton(page)).toBeFocused()
})

test('K2 the walk of the error screen ends at the end of the document', async ({ page, a11y }) => {
  a11y.notApplicable('K2 walks the stops, and T-M checks the cell')
  await z1(page)
  await breakScreen(page)
  const walked = await walkStops(page)
  expect(walked.map((stop) => stop.name)).toEqual(await domStops(page))
  expect(walked.filter((stop) => !stop.ring)).toEqual([])
})

test('K2b from the top of the page the walk passes the five tabs, Ask Wren, then the screen, then the foot, in document order', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K2b walks the stops, and the sweeps check the cells')
  await z1(page)
  const walked = await walkStops(page, { from: 'top' })
  const names = walked.map((stop) => stop.name)
  expect(names).toEqual(await domStops(page, { from: 'top' }))
  // Ticket 61, stage 3a, D3: at 360 wide Ask Wren is the stop after the five tabs, in the top bar, and the dock is not drawn.
  expect(names.slice(0, 6)).toEqual([
    'Enter',
    'Calendar',
    'Week sheet',
    'Food',
    'Credit and ID',
    'Ask Wren, stuck on this screen?',
  ])
  expect(names.slice(6)).toEqual(await domStops(page))
  expect(walked.filter((stop) => !stop.ring)).toEqual([])
  expect(walked.at(-1)?.name).toBe(await lastFootControl(page))
  await expect(page.locator('nav [aria-current="page"]')).toHaveText('Calendar')
})

test('K2c the error screen has no tabs', async ({ page, a11y }) => {
  a11y.notApplicable('K2c reads the bar, and T-M checks the cell')
  await z1(page)
  await breakScreen(page)
  await expect(page.getByRole('navigation')).toHaveCount(0)
  expect(await domStops(page, { from: 'top' })).toEqual(await domStops(page))
})

test('K3 backwards on the picture is the forward list reversed, each stop with a ring', async ({ page, a11y }) => {
  a11y.notApplicable('K3 walks the picture, which J2 and the sweeps check')
  await z1(page)
  const forward = await walkStops(page)
  const names = forward.map((stop) => stop.name)
  const back: string[] = []
  for (let step = 0; step < names.length - 1; step += 1) {
    await pressBack(page)
    const stop = await stopOf(page)
    expect(stop.ring, `the stop '${stop.name}' shows no focus ring`).toBe(true)
    back.push(stop.name)
  }
  expect(back).toEqual(names.slice(0, -1).toReversed())
})

/** Presses a button, then expects the screen's level 1 heading to hold focus and the title to be set. A null heading
 *  is a sheet, whose heading is its own title. */
async function go(page: Page, button: string, screen: string | null, title: string): Promise<void> {
  await press(page, button)
  if (screen === null) await expect(page.locator('main h1')).toBeFocused()
  else await expect(heading(page, screen)).toBeFocused()
  await expect(page).toHaveTitle(titleOf(title))
}

type Guard = { check(): Promise<void> }
/** Runs the fixture on the open screen, then the privacy guard (row T3). */
async function visit(page: Page, a11y: A11y, privacy: Guard, label: string): Promise<void> {
  await checked(page, a11y, label)
  await privacy.check()
}

const startOf = (page: Page) => go(page, 'Back to start', 'What do you need today?', 'Start')

test('T-A the empty route chooser, food screen and the About dialog', async ({ page, a11y, guard }) => {
  test.slow()
  await z0(page)
  await go(page, 'Start food assistance', 'Choose my assistance route', 'Choose my assistance route')
  await visit(page, a11y, guard, 'routes/empty')
  await go(page, 'California · CalFresh', 'Start food assistance', 'Start food assistance')
  await visit(page, a11y, guard, 'food/empty')
  await openAbout(page)
  await visit(page, a11y, guard, 'about/empty')
  await closeAbout(page)
})

test('T-B the screens that hold work', async ({ page, a11y, guard }) => {
  test.slow()
  await z1(page)
  await startOf(page)
  await visit(page, a11y, guard, 'start/filled')
  await go(page, 'Start food assistance', 'Choose my assistance route', 'Choose my assistance route')
  await visit(page, a11y, guard, 'routes/filled')
  await setClock(page, FOOD_DAY)
  await go(page, 'California · CalFresh', 'Start food assistance', 'Start food assistance')
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await press(page, 'Show the ways to apply')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeFocused()
  await expect(
    page.getByText('Before I open this link: print or copy my work. This page can lose it while I am away.').first(),
  ).toBeVisible()
  await visit(page, a11y, guard, 'food/filled')
  await go(page, 'Clear my work', 'Clear my work', 'Clear my work')
  await visit(page, a11y, guard, 'clear/filled')
  await press(page, 'Keep my work')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await openAbout(page)
  await visit(page, a11y, guard, 'about/filled')
  await closeAbout(page)
  await go(page, 'Choose a different place', 'Choose my assistance route', 'Choose my assistance route')
  await startOf(page)
  await go(page, 'Try a fictional example', 'Try a fictional example', 'Try a fictional example')
  await expect(page.getByText('Loading an example replaces the work on this page. Clear my work first.')).toBeVisible()
  await visit(page, a11y, guard, 'examples/filled')
})

test('T-C a request, the sheet and the copy view with a cost that has no known amount', async ({
  page,
  a11y,
  guard,
}) => {
  test.slow()
  await z2(page)
  await go(page, 'Prepare a request for Family contribution', 'Prepare my request', 'Prepare my request')
  await page.getByRole('radio', { name: 'A family member', exact: true }).check()
  await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
  await page
    .getByRole('group', { name: 'Part I can pay on the original day', exact: true })
    .getByLabel('Amount in dollars')
    .fill('23')
  await page.getByLabel('Day I can pay the rest', { exact: true }).selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date I can pay', { exact: true }).fill('2026-12-15')
  await expect(page.locator('main')).toContainText('does not include: Phone, amount not known')
  await visit(page, a11y, guard, 'request/partial')
  // The preview of the request is the Sheet preview screen, and it leaves the same cost out.
  await go(page, 'Print my request', null, 'Sheet preview')
  expect(await printPoint(page)).toContain('does not include: Phone, amount not known')
  await visit(page, a11y, guard, 'sheet/partial')
  await go(page, 'Back to my request', 'Prepare my request', 'Prepare my request')
  await go(page, 'Back to my money picture', 'Will my money last?', 'Will my money last?')
  await go(page, 'My week sheet', 'My week sheet', 'My week sheet')
  await expect(page).toHaveTitle(titleOf('My week sheet'))
  expect(await printPoint(page)).toContain('does not include: Phone, amount not known')
  await visit(page, a11y, guard, 'week-sheet/partial')
  await go(page, 'Copy by hand instead', 'Copy by hand', 'Copy by hand')
  await visit(page, a11y, guard, 'copy/partial')
})

test('T-D a sheet with a payment method unresolved', async ({ page, a11y, guard }) => {
  test.slow()
  await z3(page)
  await go(page, 'My week sheet', 'My week sheet', 'My week sheet')
  await expect(page).toHaveTitle(titleOf('My week sheet'))
  await expect(sheetOf(page)).toContainText('Payment method unresolved')
  await printPoint(page)
  await visit(page, a11y, guard, 'week-sheet/unresolved')
})

test('T-E the entry, request, sheet and copy screens of the fictional example', async ({ page, a11y, guard }) => {
  test.slow()
  await z4(page)
  await go(page, 'Change my money and costs', 'Enter money and costs', 'Enter money and costs')
  await visit(page, a11y, guard, 'enter/fictional')
  await go(page, 'Review my money picture', 'Will my money last?', 'Will my money last?')
  await go(page, 'Prepare a request for Family contribution', 'Prepare my request', 'Prepare my request')
  await visit(page, a11y, guard, 'request/fictional')
  await page.getByRole('radio', { name: 'A family member', exact: true }).check()
  await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
  await page
    .getByRole('group', { name: 'Part I can pay on the original day', exact: true })
    .getByLabel('Amount in dollars')
    .fill('23')
  await page.getByLabel('Day I can pay the rest', { exact: true }).selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date I can pay', { exact: true }).fill('2026-12-15')
  await go(page, 'Print my request', null, 'Sheet preview')
  await visit(page, a11y, guard, 'sheet/fictional')
  await go(page, 'Back to my request', 'Prepare my request', 'Prepare my request')
  await go(page, 'Back to my money picture', 'Will my money last?', 'Will my money last?')
  await go(page, 'My week sheet', 'My week sheet', 'My week sheet')
  for (const box of await page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox').all()) {
    await box.check()
  }
  await expect(page).toHaveTitle(titleOf('My week sheet'))
  await printPoint(page)
  await visit(page, a11y, guard, 'week-sheet/fictional')
  await go(page, 'Copy by hand instead', 'Copy by hand', 'Copy by hand')
  await visit(page, a11y, guard, 'copy/fictional')
})

test('T-F the screens that open from Start with the fictional example loaded', async ({ page, a11y, guard }) => {
  test.slow()
  await z4(page)
  await startOf(page)
  await visit(page, a11y, guard, 'start/fictional')
  await go(page, 'Start food assistance', 'Choose my assistance route', 'Choose my assistance route')
  await visit(page, a11y, guard, 'routes/fictional')
  await setClock(page, FOOD_DAY)
  await go(page, 'California · CalFresh', 'Start food assistance', 'Start food assistance')
  await visit(page, a11y, guard, 'food/fictional')
  await openAbout(page)
  await visit(page, a11y, guard, 'about/fictional')
  await closeAbout(page)
  await go(page, 'Choose a different place', 'Choose my assistance route', 'Choose my assistance route')
  await startOf(page)
  await go(page, 'Try a fictional example', 'Try a fictional example', 'Try a fictional example')
  await visit(page, a11y, guard, 'examples/fictional')
})

test('T-G the record screen of the fictional example', async ({ page, a11y, guard }) => {
  test.slow()
  await z4(page)
  await go(page, 'Record what happened', 'Record what happened', 'Record what happened')
  await visit(page, a11y, guard, 'record/fictional')
})

test('T-I the entry screen after a sheet was printed', async ({ page, a11y, guard }) => {
  test.slow()
  await z1(page)
  await go(page, 'My week sheet', 'My week sheet', 'My week sheet')
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await startOf(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(page).toHaveTitle(titleOf('Enter money and costs'))
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
  await visit(page, a11y, guard, 'enter/after-print')
})

test('T-J the entry screen with a withdrawal whose fee is not known', async ({ page, a11y, guard }) => {
  test.slow()
  await z6(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(page).toHaveTitle(titleOf('Enter money and costs'))
  await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('20')
  await page
    .getByRole('group', { name: 'Money on my release card', exact: true })
    .getByLabel('Amount in dollars')
    .fill('140')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'Day 1, Tue Dec 1' })
  await page.getByRole('group', { name: 'Cash I received', exact: true }).getByLabel('Amount in dollars').fill('100')
  await page.getByRole('group', { name: 'Fee', exact: true }).getByRole('checkbox', { name: "I don't know" }).check()
  await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
  await expect(page.getByText('After this transfer: cash $120, card $40.')).toBeVisible()
  await expect(page.locator('main')).toContainText('does not include: a withdrawal fee, amount not known')
  await visit(page, a11y, guard, 'enter/partial')
})

test('T-K a saved record with a submitted day that is not known', async ({ page, a11y, guard }) => {
  test.slow()
  await z1(page)
  await go(page, 'Record what happened', 'Record what happened', 'Record what happened')
  await saveRecord(page, HELP_RECORD, 1)
  await expect(page.getByText('Reported submitted: Yes, date not known')).toBeVisible()
  await visit(page, a11y, guard, 'record/partial')
})

test('T-M the error screen with work held lists the return values', async ({ page, a11y, guard }) => {
  test.slow()
  await z1(page)
  await breakScreen(page)
  await expect(page.getByRole('heading', { name: 'My return values' })).toBeVisible()
  await visit(page, a11y, guard, 'error-screen/filled')
})

test('T-N the error screen of the fictional example shows the tag over its heading', async ({ page, a11y, guard }) => {
  test.slow()
  await z4(page)
  await breakScreen(page)
  await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
  await expect(page.locator('header')).not.toContainText('FICTIONAL')
  await visit(page, a11y, guard, 'error-screen/fictional')
})

test('T-O a stale request wording keeps its words and shows the warning', async ({ page, a11y, guard }) => {
  test.slow()
  await z7(page)
  await go(page, 'Prepare a request for Family contribution', 'Prepare my request', 'Prepare my request')
  await expect(
    page.getByText(
      `The suggested words on this page were last checked on ${longDate(checkedDate('timing-request'))}. That is more than 30 days ago. Read them again before you use them.`,
    ),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Print my request', exact: true })).toBeVisible()
  await visit(page, a11y, guard, 'request/stale')
})

test('N1 a money box and its box to tick say which field they belong to', async ({ page, a11y }) => {
  a11y.notApplicable('N1 repeats the entry screen, which J2 and the sweeps check')
  await z6(page)
  await openEnter(page)
  await expect(page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })).toHaveCount(1)
  await expect(
    page.getByRole('textbox', { name: 'Money on my release card: Amount in dollars', exact: true }),
  ).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: "Cash: I don't know", exact: true })).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: "Money on my release card: I don't know", exact: true })).toHaveCount(
    1,
  )
  await expect(page.getByRole('checkbox', { name: 'No card', exact: true })).toHaveCount(1)
  // The words a person sees are the same.
  await expect(page.locator('label', { hasText: /^Amount in dollars$/ })).toHaveCount(4)
  await expect(page.locator('label:has(input[type="checkbox"])', { hasText: /^I don't know$/ })).toHaveCount(4)
  // The two accounts add a box and a box to tick each, named for the account.
  await expect(page.getByRole('textbox', { name: 'Checking: Amount in dollars', exact: true })).toHaveCount(1)
  await expect(page.getByRole('textbox', { name: 'Savings: Amount in dollars', exact: true })).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: "Checking: I don't know", exact: true })).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: "Savings: I don't know", exact: true })).toHaveCount(1)
})

test('N2 two closed rows with one name are told apart, and a unique name is left alone', async ({ page, a11y }) => {
  await z6(page)
  await openEnter(page)
  for (let row = 0; row < 2; row += 1) {
    await press(page, 'Add a cost')
    await press(page, 'Close this cost')
  }
  const rows = [
    'Change New cost, 1 of 2',
    'Remove New cost, 1 of 2',
    'Change New cost, 2 of 2',
    'Remove New cost, 2 of 2',
  ]
  for (const row of rows) await expect(page.getByRole('button', { name: row, exact: true })).toHaveCount(1)
  await a11y.check('enter/filled')
  await press(page, 'Add a cost')
  await page.getByLabel('What it is', { exact: true }).fill('Bus')
  await press(page, 'Close this cost')
  await expect(page.getByRole('button', { name: 'Change Bus', exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Remove Bus', exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Change New cost, 1 of 2', exact: true })).toHaveCount(1)
})

test('N3 two withdrawals are told apart, and one is left alone', async ({ page, a11y }) => {
  a11y.notApplicable('N3 repeats the entry screen, which J2 and the sweeps check')
  await z6(page)
  await openEnter(page)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Remove this withdrawal', exact: true })).toHaveCount(1)
  await press(page, 'Add a withdrawal')
  for (const name of ['Withdrawal, 1 of 2', 'Withdrawal, 2 of 2']) {
    await expect(page.getByRole('group', { name, exact: true })).toHaveCount(1)
  }
  for (const name of ['Remove this withdrawal, 1 of 2', 'Remove this withdrawal, 2 of 2']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(1)
  }
})

test('N4 two open cost rows are told apart, and one is left alone', async ({ page, a11y }) => {
  await z6(page)
  await openEnter(page)
  await press(page, 'Add a cost')
  await expect(page.getByRole('group', { name: 'Cost', exact: true })).toHaveCount(1)
  await press(page, 'Add a cost')
  await press(page, 'Review my money picture')
  await expect(page.getByRole('group', { name: 'Cost, 1 of 2', exact: true })).toHaveCount(1)
  await expect(page.getByRole('group', { name: 'Cost, 2 of 2', exact: true })).toHaveCount(1)
  await a11y.check('enter/error')
})

test('N5 repeated blocks on Continue my work are told apart', async ({ page, a11y }) => {
  await z0(page)
  await press(page, 'Continue my work')
  await press(page, 'Add a withdrawal')
  await press(page, 'Add a withdrawal')
  await press(page, 'Add an action summary')
  await press(page, 'Add an action summary')
  for (const name of [
    'Remove this withdrawal, 1 of 2',
    'Remove this withdrawal, 2 of 2',
    'Remove this action summary, 1 of 2',
    'Remove this action summary, 2 of 2',
  ]) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(1)
  }
  await a11y.check('continue/partial')
})

test('R1 a choice group in error is read when focus lands on one of its radios', async ({ page, a11y }) => {
  await enterWithOpenQuestion(page)
  await press(page, 'Review my money picture')
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  const message = page.getByText('Say whether the balances already include this withdrawal.', { exact: true })
  await expect(message).toBeVisible()
  const group = page.getByRole('radiogroup', {
    name: 'Do my cash and card amounts above already include this withdrawal?',
  })
  await expect(group).toHaveAttribute('aria-invalid', 'true')
  const first = group.getByRole('radio', { name: 'Yes, already included', exact: true })
  await expect(first).toBeFocused()
  const errorId = await message.getAttribute('id')
  for (const radio of await group.getByRole('radio').all()) {
    await expect(radio).toHaveAttribute('aria-describedby', errorId ?? '')
  }
  await expect(first).toHaveAccessibleDescription('Say whether the balances already include this withdrawal.')
  await a11y.check('enter/error')
})

test('R2 a list of boxes in error is read when focus lands on one of its boxes', async ({ page, a11y }) => {
  await z1(page)
  await press(page, 'My week sheet')
  const list = page.getByRole('group', { name: 'What prints on my sheet' })
  for (const box of await list.getByRole('checkbox').all()) await box.uncheck()
  await press(page, 'Print this sheet')
  const message = page.locator('p', { hasText: /^Choose at least one part to print\.$/ })
  await expect(message).toBeVisible()
  const first = list.getByRole('checkbox').first()
  expect(((await first.getAttribute('aria-describedby')) ?? '').split(' ')).toContain(
    (await message.getAttribute('id')) ?? '',
  )
  await expect(first).toHaveAccessibleDescription(/Choose at least one part to print\./)
  await a11y.check('week-sheet/error')
})

test('R3 a choice group with no error leaves its radios without a description', async ({ page, a11y }) => {
  a11y.notApplicable('R3 repeats the entry screen, which J2 and the sweeps check')
  await z6(page)
  await openEnter(page)
  await press(page, 'Add a cost')
  const described = await page
    .getByRole('radiogroup', { name: 'Can be paid by' })
    .getByRole('radio')
    .evaluateAll((radios) => radios.map((radio) => radio.getAttribute('aria-describedby')))
  expect(described.length).toBeGreaterThan(0)
  expect(described.every((value) => value === null)).toBe(true)
})

/** The pattern of the summary line of an entry screen with errors. */
const SUMMARY = /^\d+ things? to fix\. Nothing is kept yet\.$/

async function markStatus(page: Page): Promise<void> {
  await expect(page.getByRole('status')).toHaveCount(1)
  await expect(page.getByRole('status')).toHaveText('')
  await page.getByRole('status').evaluate((element) => Reflect.set(element, '__marked', true))
}
const sameStatus = (page: Page) =>
  page.getByRole('status').evaluate((element) => Reflect.get(element, '__marked') === true)

/** The entry screen with a withdrawal on the count day and its question left unanswered: the one error an entry screen
 *  can show. Row L1 and row R1 use it (reading 20 of the ticket). */
async function enterWithOpenQuestion(page: Page): Promise<void> {
  await z6(page)
  await openEnter(page)
  await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('140')
  await page
    .getByRole('group', { name: 'Money on my release card', exact: true })
    .getByLabel('Amount in dollars')
    .fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: 'Day 1, Tue Dec 1' })
  await page.getByRole('group', { name: 'Cash I received', exact: true }).getByLabel('Amount in dollars').fill('100')
  await page.getByRole('group', { name: 'Fee', exact: true }).getByLabel('Amount in dollars').fill('2')
}

test('L1 the entry summary is one polite element that is on the page before it is written', async ({ page, a11y }) => {
  // The row types nothing, but the built screen accepts an empty entry (the money picture says "no figure yet"), so
  // the one error that this screen can show is used instead.
  await enterWithOpenQuestion(page)
  await markStatus(page)
  await press(page, 'Review my money picture')
  await expect(page.getByRole('status')).toHaveText(SUMMARY)
  expect(await sameStatus(page)).toBe(true)
  await a11y.check('enter/error')
})

test('L2 a week sheet with nothing ticked answers in the same status element', async ({ page, a11y }) => {
  await z1(page)
  await press(page, 'My week sheet')
  for (const box of await page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox').all()) {
    await box.uncheck()
  }
  await markStatus(page)
  await press(page, 'Print this sheet')
  await expect(page.getByRole('status')).toHaveText('Choose at least one part to print.')
  expect(await sameStatus(page)).toBe(true)
  await a11y.check('week-sheet/error')
})

test('L3 printing a sheet is announced in the same status element', async ({ page, a11y }) => {
  await z1(page)
  await press(page, 'My week sheet')
  await markStatus(page)
  await press(page, 'Print this sheet')
  await expect(page.getByRole('status')).toHaveText(
    'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.',
  )
  expect(await sameStatus(page)).toBe(true)
  await a11y.check('week-sheet/after-print')
})

const L4: { screen: string; reach: (page: Page) => Promise<void>; press: string }[] = [
  {
    screen: 'request',
    reach: async (page) => {
      await z4(page)
      await press(page, 'Prepare a request for Family contribution')
    },
    press: 'Print my request',
  },
  {
    screen: 'record',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Start food assistance')
      await press(page, 'California · CalFresh')
      await press(page, 'Record what happened')
    },
    press: 'Write this record down',
  },
  {
    screen: 'continue',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Continue my work')
    },
    press: 'Rebuild my figures',
  },
]

for (const { screen, reach, press: button } of L4) {
  test(`L4 ${screen} answers a press with nothing typed in its one status element`, async ({ page, a11y }) => {
    a11y.notApplicable('L4 repeats the error cell that the screen own suite checks')
    await reach(page)
    await markStatus(page)
    await press(page, button)
    await expect(page.getByRole('status')).toHaveText(SUMMARY)
    expect(await sameStatus(page)).toBe(true)
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
  })
}

test('S4 the four main states hold under the text spacing of WCAG 1.4.12', async ({ page, a11y }) => {
  test.slow()
  await z1(page)
  await press(page, 'Change my money and costs')
  await a11y.check('enter/filled', { textSpacing: true })
  await press(page, 'Review my money picture')
  await a11y.check('picture/filled', { textSpacing: true })
  await press(page, 'My week sheet')
  await a11y.check('week-sheet/filled', { textSpacing: true })
})

test('P1 P2 the blank week sheet and a county route card print black on white with bracketed statuses', async ({
  page,
  a11y,
}) => {
  test.slow()
  await z0(page)
  await press(page, 'Print a blank week sheet')
  await expect(page).toHaveTitle(titleOf('Sheet preview'))
  await printPoint(page)
  await checked(page, a11y, 'sheet/empty')
  await z0(page)
  await go(page, 'Start food assistance', 'Choose my assistance route', 'Choose my assistance route')
  await go(page, 'California · CalFresh', 'Start food assistance', 'Start food assistance')
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await press(page, 'Show the ways to apply')
  await press(page, 'Print this route card')
  await expect(page).toHaveTitle(titleOf('Sheet preview'))
  await printPoint(page)
})

test('T5 a passed check is recorded, and a check that throws is not', async ({ page, a11y }, testInfo) => {
  await z0(page)
  const file = `artifacts/a11y-visited-${testInfo.project.name}.txt`
  await a11y.check('start/empty')
  expect(readFileSync(file, 'utf8').split('\n')).toContain('start/empty')
  await page.evaluate(() => {
    document.querySelector('main')?.insertAdjacentHTML('beforeend', '<div role="alert">Planted</div>')
  })
  await expect(a11y.check('start/stale')).rejects.toThrow(/assertive live region/)
  expect(readFileSync(file, 'utf8').split('\n')).not.toContain('start/stale')
})

test('N5b the line under an add button on Continue my work is tied to its button', async ({ page, a11y }) => {
  await z0(page)
  await press(page, 'Continue my work')
  await press(page, 'Add a request to move a payment')
  const add = page.getByRole('button', { name: 'Add a request to move a payment', exact: true })
  await expect(page.locator('#t\\:add-error')).toBeVisible()
  await expect(add).toHaveAttribute('aria-describedby', 't:add-error')
  await a11y.check('continue/partial')
})

test('N8 the foot and a blocked screen both offer Clear my work, and the repeat is named', async ({ page, a11y }) => {
  await z1(page)
  await press(page, 'Back to start')
  await go(page, 'Try a fictional example', 'Try a fictional example', 'Try a fictional example')
  for (const name of ['Clear my work, 1 of 2', 'Clear my work, 2 of 2']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(1)
  }
  await a11y.check('examples/filled')
  await press(page, 'Back to start')
  await expect(page.getByRole('button', { name: 'Clear my work', exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: /^Clear my work, \d of \d$/ })).toHaveCount(0)
})

test('N8b outside links each have a print-first button, and the repeats are numbered', async ({ page, a11y }) => {
  await z1(page)
  await setClock(page, FOOD_DAY)
  await press(page, 'Back to start')
  await press(page, 'Start food assistance')
  await press(page, 'California · CalFresh')
  await page.getByLabel('ZIP code', { exact: true }).fill('94401')
  await press(page, 'Show the ways to apply')
  const buttons = page.locator('main button', { hasText: /^Print or copy my work first$/ })
  const count = await buttons.count()
  expect(count).toBeGreaterThan(1)
  const labels = await buttons.evaluateAll((all) => all.map((button) => button.getAttribute('aria-label')))
  expect(labels).toEqual(Array.from({ length: count }, (_, at) => `Print or copy my work first, ${at + 1} of ${count}`))
  a11y.notApplicable('N8b repeats the food screen, which T-B checks')
})

test('N9 the boxes to tick of a money box in error are read with the error', async ({ page, a11y }) => {
  await z6(page)
  await openEnter(page)
  await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('abc')
  await page
    .getByRole('group', { name: 'Money on my release card', exact: true })
    .getByLabel('Amount in dollars')
    .fill('abc')
  await press(page, 'Review my money picture')
  for (const [group, box] of [
    ['Cash', "Cash: I don't know"],
    ['Money on my release card', "Money on my release card: I don't know"],
    ['Money on my release card', 'No card'],
  ] as const) {
    const fieldset = page.getByRole('group', { name: group, exact: true })
    const errorId = await fieldset.locator('p[id$="-error"]').getAttribute('id')
    expect(errorId).not.toBeNull()
    const described = await fieldset.getByRole('checkbox', { name: box, exact: true }).getAttribute('aria-describedby')
    expect((described ?? '').split(' ')).toContain(errorId ?? '')
  }
  await a11y.check('enter/error')
})

test('L4 update answers a real error in its one status element', async ({ page, a11y }) => {
  a11y.notApplicable('L4 repeats the error cell that the update suite checks')
  await z4(page)
  await setClock(page, '2026-12-07')
  await press(page, 'Update from today')
  await page
    .getByRole('radiogroup', { name: 'Family contribution, $60, due Day 5, Sat Dec 5' })
    .getByRole('radio', { name: 'Still owed' })
    .check()
  await page
    .getByRole('radiogroup', { name: 'When does Family contribution count?' })
    .getByRole('radio', { name: 'On another day' })
    .check()
  await markStatus(page)
  await press(page, 'Update my money picture')
  await expect(page.getByRole('status')).toHaveText(SUMMARY)
  expect(await sameStatus(page)).toBe(true)
  await expect(page.getByText('Choose the day it counts.', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})
