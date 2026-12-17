// e2e/11-privacy-security-and-a11y.spec.ts

import { name as appName, name as penInjection_name } from '../app.config.ts'
import {
  assetProblems,
  buildCommitOf,
  documentProblems,
  type Fetched,
  notFoundProblems,
} from '../scripts/deployed-checks.ts'
import { firstLoadAssets } from '../scripts/export-checks.ts'
import { headersForPath, readHeaderRules } from '../scripts/header-file.ts'
import {
  commonProblems,
  corsProblems,
  deploymentProblems,
  documentCacheProblems,
  hstsProblems,
  httpRedirectProblems,
  listingProblems,
  LIVE_GAP_MS,
  MAX_LIVE_REQUESTS,
  ODD_PATHS,
  oddPathProblems,
  policyHeaderProblems,
  SENSITIVE_PATHS,
  sensitivePathProblems,
  type Target,
  type TlsFacts,
  tlsProblems,
  vercelJsonProblems,
} from '../scripts/pen-host-checks.ts'
import { CONTENT_SECURITY_POLICY } from '../scripts/policy.ts'
import { SCREEN_IDS } from '../src/app/screen-ids.ts'
import { zipTableSource } from '../src/content/california.ts'
import { longDate } from '../src/content/dates.ts'
import { linkNotWorking } from '../src/content/index.ts'
import { californiaRecord as california } from '../src/content/records/california.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from '../src/content/register-dates.ts'
import { register } from '../src/content/register.ts'
import { shippedRegister } from '../src/content/shipped-register.ts'
import type { OfficialLink } from '../src/content/types.ts'
import { type A11y, expect, missingCallFailures, test } from './accessibility-fixture.ts'
import { autoCheckFailures, type Page, seedFormsIn, stateTextForSeeds } from './privacy-guard.ts'
import { seedForms, seeds, seedSearchForms } from './seeds.ts'
import {
  heading as accessibility_heading,
  heading as auditDefects_heading,
  breakScreen,
  ENTER_HEADING,
  expectPicture,
  FOOD_DAY,
  heading as guestReviewFixes_heading,
  openAt,
  printCalls,
  heading as securityAuditBatchA_heading,
  setClock,
  sheetOf,
  heading as staleAndWithdrawn_heading,
  START_HEADING,
  titleOf,
  z0,
  z1,
  z2,
  z3,
  z4,
  z5,
  z6,
} from './support/a11y-states.ts'
import { aboutButton, aboutDialog, closeAbout, openAbout } from './support/about-dialog.ts'
import { type Audit, watchAudit } from './support/audit-watch.ts'
import { dateControl, entryCounter, pickOption, selectControl } from './support/entry-count.ts'
import { openAppStart, openEnterScreen, PLACES } from './support/injection-places.ts'
import {
  chooseRadio,
  domStops,
  enterTo,
  pressTab as guestReviewFixes_pressTab,
  pressBack,
  stopOf,
  tabTo,
  typeAt,
  walkStops,
} from './support/keyboard.ts'
import { MODEL_HOSTS } from './support/model-hosts.ts'
import { pinMotion } from './support/motion.ts'
import { openNoteDown } from './support/note-down.ts'
import {
  openEnter as accessibility_openEnter,
  openEnter as auditDefects_openEnter,
  openEnter as guestReviewFixes_openEnter,
  openEnter as openFromStart,
  openEnter as penPolicy_openEnter,
  openEnter as securityAuditBatchA_openEnter,
} from './support/open-enter.ts'
import {
  CORE,
  fitTo,
  LONG_DIGITS,
  LONG_LINES,
  LONG_TEXT,
  MULTILINE,
  payloadById,
  PAYLOADS,
} from './support/payloads.ts'
import { pdfPageTexts, squash as penInjection_squash, squash as privacyAudit_squash } from './support/pdf-text.ts'
import {
  checkView,
  domProblems,
  FORBIDDEN_POSITIONS,
  logRequests,
  payloadForms,
  positionsOf,
  sentinelProblems,
  surfaceProblems,
} from './support/pen-checks.ts'
import {
  backToStart,
  calendarDayButtons,
  collectAllListDays,
  editFromPicture,
  expandListDay,
  findListDay,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { readPng } from './support/png-pixels.ts'
import {
  type Attack,
  ATTACKS,
  installViolationRecorder,
  loosenDirective,
  matchesRefusal,
  policyProblems,
  runAttack,
  withPolicy,
} from './support/policy-attacks.ts'
import { E2E_BASE_URL, E2E_ORIGIN, E2E_PORT, E2E_WITHDRAWN_ORIGIN, E2E_WITHDRAWN_URL } from './support/ports.ts'
import { registerAddresses } from './support/register-addresses.ts'
import { seededJourney } from './support/seeded-journey.ts'
import {
  openCardBill as accessibility_openCardBill,
  fillBill,
  openBillDetails,
  openCardBill as privacyAudit_openCardBill,
  saveBillForm,
} from './support/typed-card-bill.ts'
import {
  addCost,
  amountIn,
  ensureCheck,
  DAY_1 as FIRST_DAY,
  press,
  typeBalances,
  typeDana,
} from './support/typed-dana.ts'
import { chooseIncomeKind } from './support/typed-income.ts'
import { HELP_RECORD, saveRecord } from './support/typed-record.ts'
import {
  askWren,
  closeButton,
  dock,
  DOCK_NAME,
  openWren,
  panel,
  log as securityAuditBatchA_log,
  wrenHeading,
} from './support/wren.ts'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { connect as tlsConnect } from 'node:tls'

// --- accessibility ---

async function accessibility_openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
}

async function accessibility_openRoutes(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(accessibility_heading(page, 'Help with essentials.')).toBeFocused()
}

async function openCalifornia(page: Page): Promise<void> {
  const calFold = page.locator('main details').filter({ has: page.locator('summary', { hasText: 'In California?' }) })
  if ((await calFold.getAttribute('open')) === null) await calFold.locator('summary').click()
  await press(page, 'California · CalFresh')
  await expect(accessibility_heading(page, 'Start food assistance.')).toBeFocused()
}

async function openEnterFromPicture(page: Page): Promise<void> {
  await press(page, 'Update my plan')
  await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
  await expect(accessibility_heading(page, ENTER_HEADING)).toBeFocused()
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

const FIXED = { position: 'fixed', bottom: '0', left: '0' }

/** Runs the fixture on the open screen and expects the same control to have focus afterwards (row J4). */
async function accessibility_checked(
  page: Page,
  a11y: A11y,
  label: string,
  options?: { textSpacing?: boolean },
): Promise<void> {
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

type CostKeys = {
  label: string
  amount: string
  daily: boolean
  day: number
  access: 'Cash only' | 'Cash or card'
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
  await tabTo(page, 'Close this cost')
  await page.keyboard.press('Enter')
}

const DANA_KEYS: CostKeys[] = [
  { label: 'Food', amount: '6', daily: true, day: 1, access: 'Cash or card' },
  { label: 'Bus', amount: '4', daily: true, day: 1, access: 'Cash only' },
  { label: 'Contact', amount: '15', daily: false, day: 1, access: 'Cash or card' },
  { label: 'Family contribution', amount: '60', daily: false, day: 5, access: 'Cash only' },
]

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
      await press(page, 'Save or print')
    },
  },
  {
    screen: 'sheet',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Blank worksheet')
    },
  },
  {
    screen: 'copy',
    reach: async (page) => {
      await z1(page)
      await press(page, 'Save or print')
      await press(page, 'Copy by hand instead')
    },
  },
  {
    screen: 'clear',
    reach: async (page) => {
      await z1(page)
      await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
    },
  },
  {
    screen: 'examples',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Try an example')
    },
  },
  {
    screen: 'routes',
    reach: async (page) => {
      await z0(page)
      await accessibility_openRoutes(page)
    },
  },
  {
    screen: 'food',
    reach: async (page) => {
      await z0(page)
      await accessibility_openRoutes(page)
      await openCalifornia(page)
    },
  },
  {
    screen: 'record',
    reach: async (page) => {
      await z0(page)
      await accessibility_openRoutes(page)
      await openCalifornia(page)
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
      await press(page, 'Open a saved plan')
    },
  },
]

/** Presses a button, then expects the screen's level 1 heading to hold focus and the title to be set. A null heading
 *  is a sheet, whose heading is its own title. */
async function accessibility_go(page: Page, button: string, screen: string | null, title: string): Promise<void> {
  await press(page, button)
  if (screen === null) await expect(page.locator('main h1')).toBeFocused()
  else await expect(accessibility_heading(page, screen)).toBeFocused()
  await expect(page).toHaveTitle(titleOf(title))
}

type Guard = { check(): Promise<void> }

/** Runs the fixture on the open screen, then the privacy guard (row T3). */
async function visit(page: Page, a11y: A11y, privacy: Guard, label: string): Promise<void> {
  await accessibility_checked(page, a11y, label)
  await privacy.check()
}

async function startOf(page: Page): Promise<void> {
  const allTopics = page.getByRole('button', { name: 'All topics', exact: true })
  if ((await allTopics.count()) > 0 && (await allTopics.first().isVisible())) await allTopics.first().click()
  else await press(page, 'Back to start')
  await expect(accessibility_heading(page, START_HEADING)).toBeFocused()
  await expect(page).toHaveTitle(titleOf('Start'))
}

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
  await accessibility_openEnter(page)
  await ensureCheck(page, 'chk-cash')
  await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('140')
  await ensureCheck(page, 'chk-card')
  await page
    .getByRole('group', { name: 'Money on my release card', exact: true })
    .getByLabel('Amount in dollars')
    .fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
  await page.getByRole('group', { name: 'Cash I received', exact: true }).getByLabel('Amount in dollars').fill('100')
  await page.getByRole('group', { name: 'Fee', exact: true }).getByLabel('Amount in dollars').fill('2')
}

const L4: { screen: string; reach: (page: Page) => Promise<void>; press: string }[] = [
  {
    screen: 'record',
    reach: async (page) => {
      await z0(page)
      await accessibility_openRoutes(page)
      await openCalifornia(page)
      await press(page, 'Record what happened')
    },
    press: 'Write this record down',
  },
  {
    screen: 'continue',
    reach: async (page) => {
      await z0(page)
      await press(page, 'Open a saved plan')
    },
    press: 'Rebuild my figures',
  },
]

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('accessibility', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    for (const { row, fault, html, styles, text } of FAULTS) {
      test(`${row} the fixture fails on ${fault}`, async ({ page, a11y }) => {
        await accessibility_openStart(page)
        await plant(page, html, styles)
        await expect(a11y.check('start/empty')).rejects.toThrow(text)
      })
    }

    test('FX1 a fixed element fails the fixed-element guard', async ({ page, a11y }) => {
      await accessibility_openStart(page)
      await plant(page, '<div id="planted">Planted</div>', FIXED)
      await expect(a11y.check('start/empty')).rejects.toThrow(/fixed or sticky element: div/)
    })

    test('FX3 a level 1 heading inside an inert layer is not counted, and a second live one fails', async ({
      page,
      a11y,
    }) => {
      await accessibility_openStart(page)
      await plant(page, '<div inert><h1>Second, in the inert layer</h1></div>')
      await a11y.check('start/empty')
      await plant(page, '<h1>Second, live</h1>')
      await expect(a11y.check('start/empty')).rejects.toThrow(/2 level 1 headings, not 1/)
    })

    test('J1 Start to food help by keyboard @fast', async ({ page, a11y, context }) => {
      await z0(page)
      await expect(accessibility_heading(page, START_HEADING)).toBeVisible()
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
      await accessibility_checked(page, a11y, 'start/empty')
      await tabTo(page, /Food & financial help/)
      await enterTo(page, 'Help with essentials.', 'Choose my assistance route')
      await accessibility_checked(page, a11y, 'routes/empty')
      await tabTo(page, /In California\? Search by ZIP or county/)
      await page.keyboard.press('Enter')
      await tabTo(page, 'California · CalFresh')
      await enterTo(page, 'Start food assistance.', 'Start food assistance')
      await expect(page.getByLabel('ZIP code', { exact: true })).toHaveValue('')
      await accessibility_checked(page, a11y, 'food/empty')
      // A step that needs a card types 94401 after the chooser (spec, Revised Plan, 2026-12-03).
      await typeAt(page, 'ZIP code', '94401')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeFocused()
      const link = 'Open BenefitsCal (opens the official site in a new tab)'
      await tabTo(page, link)
      const anchor = page.getByRole('link', { name: link, exact: true })
      await expect(anchor).toHaveAttribute('target', '_blank')
      expect(await anchor.getAttribute('href')).toMatch(/^https:\/\//)
      await expect(page.locator('main').getByText(linkNotWorking, { exact: true })).toHaveCount(1)
      const history = await page.evaluate(() => ({
        length: window.history.length,
        state: window.history.state as unknown,
      }))
      const opened = context.waitForEvent('page')
      await page.keyboard.press('Enter')
      await (await opened).close()
      await expect(accessibility_heading(page, 'Start food assistance.')).toBeVisible()
      await expect(anchor).toBeFocused()
      expect(
        await page.evaluate(() => ({ length: window.history.length, state: window.history.state as unknown })),
      ).toEqual(history)
      expect(page.url()).toBe(E2E_ORIGIN)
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
      await accessibility_checked(page, a11y, 'sheet/after-print')
    })

    test('J2 typed 14-day plan to a printed week sheet @fast', async ({ page, a11y }) => {
      await openAt(page, '2026-12-01')
      await tabTo(page, /Plan my money/)
      await enterTo(page, ENTER_HEADING, 'Enter money and costs')
      await accessibility_checked(page, a11y, 'enter/empty')
      await tabTo(page, 'Cash')
      await page.keyboard.press('Space')
      await tabTo(page, 'Release card')
      await page.keyboard.press('Space')
      await typeAt(page, 'Amount in dollars', '140')
      await typeAt(page, 'Amount in dollars', '38')
      await tabTo(page, 'Available')
      await page.keyboard.press('Space')
      await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
      await tabTo(page, /Bills & other expenses/)
      await page.keyboard.press('Space')
      for (const spec of DANA_KEYS) await keyCost(page, spec)
      await accessibility_checked(page, a11y, 'enter/filled')
      await tabTo(page, 'See my spending plan')
      await page.keyboard.press('Enter')
      await expectPicture(page)
      await expect(page.locator('main h1')).toHaveText('$178')
      await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
      await expect(page.locator('main aside')).toContainText('$7 short')
      await accessibility_checked(page, a11y, 'picture/unresolved')
      await tabTo(page, 'Save or print')
      await enterTo(page, 'My week sheet', 'My week sheet')
      await expect(sheetOf(page).locator('section[aria-labelledby="sheet-balances"]')).toContainText('$178')
      await expect(sheetOf(page).locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
        'Day 11, Fri Dec 11, −$7 short',
      )
      await accessibility_checked(page, a11y, 'week-sheet/filled')
      await expect(page).toHaveTitle(titleOf('My week sheet'))
      await printPoint(page)
      await tabTo(page, 'Print this sheet')
      await page.keyboard.press('Enter')
      expect(await printCalls(page)).toBe(1)
      await expect(page.getByRole('status')).toHaveText(
        'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.',
      )
      await accessibility_checked(page, a11y, 'week-sheet/after-print')
    })

    test('J3 paper values typed through Continue my work, then Update from today', async ({ page, a11y }) => {
      await openAt(page, '2026-12-01')
      await tabTo(page, 'Open a saved plan')
      await enterTo(page, 'Continue my work', 'Continue my work')
      await accessibility_checked(page, a11y, 'continue/empty')
      await typeAt(page, 'Line 1: Plan start, Day 1', '12/01/2026')
      await typeAt(page, 'Line 3: Balances counted on', 'Day 1,')
      await typeAt(page, 'Amount in dollars', '140')
      await typeAt(page, 'Amount in dollars', '38')
      await tabTo(page, 'Available')
      await page.keyboard.press('Space')
      for (const spec of DANA_KEYS) await keyCost(page, spec)
      await tabTo(page, 'Rebuild my figures')
      await page.keyboard.press('Enter')
      await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
      await expect(page.getByRole('status')).toHaveText('My figures are rebuilt from my sheet.')
      await expect(page.locator('main dl > div').nth(0)).toContainText('$178')
      await expect(page.locator('main dl > div').nth(1)).toContainText('End of plan, Day 14, Mon Dec 14')
      await expect(page.locator('main dl > div').nth(1)).toContainText('−$37 short')
      await expect(page.locator('main dl > div').nth(2)).toContainText('Day 11, Fri Dec 11, −$7 short')
      await accessibility_checked(page, a11y, 'continue/filled')
      await tabTo(page, 'Show my money picture')
      await page.keyboard.press('Enter')
      await expectPicture(page)
      await accessibility_checked(page, a11y, 'picture/filled')
      await setClock(page, '2026-12-07')
      await tabTo(page, 'Update from today')
      await enterTo(page, 'Update from today', 'Update from today')
      await expect(selectControl(page, 'Day I counted this money')).toContainText('Day 7, Mon Dec 7')
      await typeAt(page, 'Amount in dollars', '32')
      await typeAt(page, 'Amount in dollars', '38')
      await tabTo(page, 'Available')
      await page.keyboard.press('Space')
      await chooseRadio(page, 'Contact, $15, due Day 1, Tue Dec 1', 'Paid')
      await chooseRadio(page, 'Family contribution, $60, due Day 5, Sat Dec 5', 'Paid')
      await tabTo(page, 'Food, $6')
      await page.keyboard.press('Space')
      await tabTo(page, 'Bus, $4')
      await page.keyboard.press('Space')
      await accessibility_checked(page, a11y, 'update/filled')
      await tabTo(page, 'Update my money picture')
      await page.keyboard.press('Enter')
      await expectPicture(page)
      await expect(page.locator('main h1')).toHaveText('$70')
      await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
      await accessibility_checked(page, a11y, 'picture/filled')
      await openDailyPlan(page, 'list')
      const dayTexts = await collectAllListDays(page)
      expect(dayTexts).toHaveLength(8)
      const figures = dayTexts.map((text) => {
        const match = /\$\d+/.exec(text)
        return match?.[0] ?? ''
      })
      expect(figures).toEqual(['$70', '$60', '$50', '$40', '$30', '$20', '$10', '$0'])
    })

    test('K1 the entry screen with one withdrawal walks its stops in document order, each with a ring', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('K1 walks the entry screen, which J2 and the sweeps check')
      await z6(page)
      await accessibility_openEnter(page)
      await openNoteDown(page)
      await press(page, 'Add a withdrawal')
      await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
      const stops = await walkStops(page)
      const names = stops.map((stop) => stop.name)
      expect(names).toEqual(await domStops(page))
      expect(names).toContain('Cash')
      expect(names).toContain('Release card')
      expect(names).toContain('Day I took the cash out')
      expect(names).toContain('Remove this withdrawal')
      expect(names).toContain('Add a withdrawal')
      expect(names).toContain('See my spending plan')
      expect(names).toContain('About and limits')
      expect(names).toContain('Clear my work')
      expect(names).toContain('Motion: Still')
      expect(stops.filter((stop) => !stop.ring)).toEqual([])
    })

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

    test('K2b from the top of the page the walk passes the guide header, Ask Wren, then the screen, then the foot, in document order', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('K2b walks the stops, and the sweeps check the cells')
      await z1(page)
      const walked = await walkStops(page, { from: 'top' })
      const names = walked.map((stop) => stop.name)
      expect(names).toEqual(await domStops(page, { from: 'top' }))
      expect(names.slice(0, 4)).toEqual([
        `${appName} home`,
        'Clear entries',
        'Ask Wren, stuck on this screen?',
        'All topics',
      ])
      expect(names.slice(4)).toEqual(await domStops(page))
      expect(walked.filter((stop) => !stop.ring)).toEqual([])
      expect(walked.at(-1)?.name).toBe(await lastFootControl(page))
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

    test('T-A the empty route chooser, food screen and the About dialog', async ({ page, a11y, guard }) => {
      test.slow()
      await z0(page)
      await accessibility_openRoutes(page)
      await visit(page, a11y, guard, 'routes/empty')
      await openCalifornia(page)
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
      await accessibility_openRoutes(page)
      await visit(page, a11y, guard, 'routes/filled')
      await setClock(page, FOOD_DAY)
      await openCalifornia(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await press(page, 'Show the ways to apply')
      await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeFocused()
      await expect(
        page
          .getByText('Before I open this link: print or copy my work. This page can lose it while I am away.')
          .first(),
      ).toBeVisible()
      await visit(page, a11y, guard, 'food/filled')
      await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
      await expect(accessibility_heading(page, 'Clear my work')).toBeFocused()
      await visit(page, a11y, guard, 'clear/filled')
      await press(page, 'Keep my work')
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
      await openAbout(page)
      await visit(page, a11y, guard, 'about/filled')
      await closeAbout(page)
      await accessibility_go(page, 'Choose a different place', 'Help with essentials.', 'Choose my assistance route')
      await startOf(page)
      await accessibility_go(page, 'Try an example', 'Try a fictional example', 'Try a fictional example')
      await expect(
        page.getByText('Loading an example replaces the work on this page. Clear my work first.'),
      ).toBeVisible()
      await visit(page, a11y, guard, 'examples/filled')
    })

    test('T-C a card bill sheet, the week sheet and the copy view with a cost that has no known amount', async ({
      page,
      a11y,
      guard,
    }) => {
      test.slow()
      await z2(page)
      await startOf(page)
      await accessibility_openCardBill(page)
      await openBillDetails(page)
      await fillBill(page, {
        kind: 'Credit card minimum',
        issuer: "The card's issuer",
        amount: '40',
        dueDay: 'Day 9, Wed Dec 9',
        permitted: 'Cash only',
      })
      await saveBillForm(page)
      await press(page, 'Show me what to say')
      await press(page, 'I asked — track their reply')
      await accessibility_go(page, 'Print call notes', null, 'Sheet preview')
      expect(await printPoint(page)).toContain('does not include: Phone, amount not known')
      await visit(page, a11y, guard, 'sheet/partial')
      await startOf(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expectPicture(page)
      await accessibility_go(page, 'Save or print', 'My week sheet', 'My week sheet')
      await expect(page).toHaveTitle(titleOf('My week sheet'))
      expect(await printPoint(page)).toContain('does not include: Phone, amount not known')
      await visit(page, a11y, guard, 'week-sheet/partial')
      await accessibility_go(page, 'Copy by hand instead', 'Copy by hand', 'Copy by hand')
      await visit(page, a11y, guard, 'copy/partial')
    })

    test('T-D a sheet with a payment method unresolved', async ({ page, a11y, guard }) => {
      test.slow()
      await z3(page)
      await accessibility_go(page, 'Save or print', 'My week sheet', 'My week sheet')
      await expect(page).toHaveTitle(titleOf('My week sheet'))
      await expect(sheetOf(page)).toContainText('Payment method unresolved')
      await printPoint(page)
      await visit(page, a11y, guard, 'week-sheet/unresolved')
    })

    test('T-E the entry, sheet and copy screens of the fictional examples', async ({ page, a11y, guard }) => {
      test.slow()
      await z4(page)
      await openEnterFromPicture(page)
      await visit(page, a11y, guard, 'enter/fictional')
      await press(page, 'See my spending plan')
      await expectPicture(page)
      await accessibility_go(page, 'Save or print', 'My week sheet', 'My week sheet')
      for (const box of await page
        .getByRole('group', { name: 'What prints on my sheet' })
        .getByRole('checkbox')
        .all()) {
        await box.check()
      }
      await expect(page).toHaveTitle(titleOf('My week sheet'))
      await printPoint(page)
      await visit(page, a11y, guard, 'week-sheet/fictional')
      await accessibility_go(page, 'Copy by hand instead', 'Copy by hand', 'Copy by hand')
      await visit(page, a11y, guard, 'copy/fictional')
      // Renee's fictional card bill request opens Sheet preview with the fictional marker.
      await z5(page)
      await startOf(page)
      await accessibility_openCardBill(page)
      await openBillDetails(page)
      await saveBillForm(page)
      await press(page, 'Show me what to say')
      await press(page, 'I asked — track their reply')
      await accessibility_go(page, 'Print call notes', null, 'Sheet preview')
      await visit(page, a11y, guard, 'sheet/fictional')
    })

    test('T-F the screens that open from Start with the fictional example loaded', async ({ page, a11y, guard }) => {
      test.slow()
      await z4(page)
      await startOf(page)
      await visit(page, a11y, guard, 'start/fictional')
      await accessibility_openRoutes(page)
      await visit(page, a11y, guard, 'routes/fictional')
      await setClock(page, FOOD_DAY)
      await openCalifornia(page)
      await visit(page, a11y, guard, 'food/fictional')
      await openAbout(page)
      await visit(page, a11y, guard, 'about/fictional')
      await closeAbout(page)
      await accessibility_go(page, 'Choose a different place', 'Help with essentials.', 'Choose my assistance route')
      await startOf(page)
      await accessibility_go(page, 'Try an example', 'Try a fictional example', 'Try a fictional example')
      await visit(page, a11y, guard, 'examples/fictional')
    })

    test('T-G the record screen of the fictional example', async ({ page, a11y, guard }) => {
      test.slow()
      await z4(page)
      await accessibility_go(page, 'Record what happened', 'Record what happened', 'Record what happened')
      await visit(page, a11y, guard, 'record/fictional')
    })

    test('T-I the entry screen after a sheet was printed', async ({ page, a11y, guard }) => {
      test.slow()
      await z1(page)
      await accessibility_go(page, 'Save or print', 'My week sheet', 'My week sheet')
      await press(page, 'Print this sheet')
      expect(await printCalls(page)).toBe(1)
      await startOf(page)
      await accessibility_openEnter(page)
      await expect(accessibility_heading(page, ENTER_HEADING)).toBeFocused()
      await expect(page).toHaveTitle(titleOf('Enter money and costs'))
      await openPlanDates(page)
      await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
      await visit(page, a11y, guard, 'enter/after-print')
    })

    test('T-J the entry screen with a withdrawal whose fee is not known', async ({ page, a11y, guard }) => {
      test.slow()
      await z6(page)
      await accessibility_openEnter(page)
      await expect(accessibility_heading(page, ENTER_HEADING)).toBeFocused()
      await expect(page).toHaveTitle(titleOf('Enter money and costs'))
      await ensureCheck(page, 'chk-cash')
      await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('20')
      await ensureCheck(page, 'chk-card')
      await page
        .getByRole('group', { name: 'Money on my release card', exact: true })
        .getByLabel('Amount in dollars')
        .fill('140')
      await page.getByRole('radio', { name: 'Available', exact: true }).check()
      await openNoteDown(page)
      await press(page, 'Add a withdrawal')
      await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
      await page
        .getByRole('group', { name: 'Cash I received', exact: true })
        .getByLabel('Amount in dollars')
        .fill('100')
      await page
        .getByRole('group', { name: 'Fee', exact: true })
        .getByRole('checkbox', { name: "I don't know" })
        .check()
      await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
      await expect(page.getByText('After this transfer: cash $120, card $40.')).toBeVisible()
      await expect(page.locator('main')).toContainText('does not include: a withdrawal fee, amount not known')
      await visit(page, a11y, guard, 'enter/partial')
    })

    test('T-K a saved record with a submitted day that is not known', async ({ page, a11y, guard }) => {
      test.slow()
      await z1(page)
      await accessibility_go(page, 'Record what happened', 'Record what happened', 'Record what happened')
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

    test('T-N the error screen of the fictional example shows the tag over its heading', async ({
      page,
      a11y,
      guard,
    }) => {
      test.slow()
      await z4(page)
      await breakScreen(page)
      await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
      await expect(page.locator('header')).not.toContainText('FICTIONAL')
      await visit(page, a11y, guard, 'error-screen/fictional')
    })

    test('N1 a money box and its box to tick say which field they belong to', async ({ page, a11y }) => {
      a11y.notApplicable('N1 repeats the entry screen, which J2 and the sweeps check')
      await z6(page)
      await accessibility_openEnter(page)
      await ensureCheck(page, 'chk-cash')
      await ensureCheck(page, 'chk-card')
      await ensureCheck(page, 'chk-checking')
      await ensureCheck(page, 'chk-savings')
      await expect(page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })).toHaveCount(1)
      await expect(
        page.getByRole('textbox', { name: 'Money on my release card: Amount in dollars', exact: true }),
      ).toHaveCount(1)
      await expect(page.getByRole('checkbox', { name: "Cash: I don't know", exact: true })).toHaveCount(1)
      await expect(
        page.getByRole('checkbox', { name: "Money on my release card: I don't know", exact: true }),
      ).toHaveCount(1)
      await expect(page.getByRole('checkbox', { name: 'No card', exact: true })).toHaveCount(1)
      // The words a person sees are the same.
      await expect(page.locator('label', { hasText: /^Amount in dollars$/ })).toHaveCount(4)
      await expect(page.locator('label:has(input[type="checkbox"])', { hasText: /^I don't know$/ })).toHaveCount(4)
      // The two accounts add a box and a box to tick each, named for the account.
      await expect(page.getByRole('textbox', { name: 'Checking account: Amount in dollars', exact: true })).toHaveCount(
        1,
      )
      await expect(page.getByRole('textbox', { name: 'Savings account: Amount in dollars', exact: true })).toHaveCount(
        1,
      )
      await expect(page.getByRole('checkbox', { name: "Checking account: I don't know", exact: true })).toHaveCount(1)
      await expect(page.getByRole('checkbox', { name: "Savings account: I don't know", exact: true })).toHaveCount(1)
    })

    test('N2 two closed rows with one name are told apart, and a unique name is left alone', async ({ page, a11y }) => {
      await z6(page)
      await accessibility_openEnter(page)
      await ensureCheck(page, 'chk-bills')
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
      await accessibility_openEnter(page)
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
      await accessibility_openEnter(page)
      await ensureCheck(page, 'chk-bills')
      await press(page, 'Add a cost')
      await expect(page.getByRole('group', { name: 'Cost', exact: true })).toHaveCount(1)
      await press(page, 'Add a cost')
      await press(page, 'See my spending plan')
      await expect(page.getByRole('group', { name: 'Cost, 1 of 2', exact: true })).toHaveCount(1)
      await expect(page.getByRole('group', { name: 'Cost, 2 of 2', exact: true })).toHaveCount(1)
      await a11y.check('enter/error')
    })

    test('N5 repeated blocks on Continue my work are told apart', async ({ page, a11y }) => {
      await z0(page)
      await press(page, 'Open a saved plan')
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
      await press(page, 'See my spending plan')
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
      await press(page, 'Save or print')
      const list = page.getByRole('group', { name: 'What prints on my sheet' })
      await expect(list.getByRole('checkbox').first()).toBeVisible()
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
      await accessibility_openEnter(page)
      await ensureCheck(page, 'chk-bills')
      await press(page, 'Add a cost')
      const described = await page
        .getByRole('radiogroup', { name: 'Can be paid by' })
        .getByRole('radio')
        .evaluateAll((radios) => radios.map((radio) => radio.getAttribute('aria-describedby')))
      expect(described.length).toBeGreaterThan(0)
      expect(described.every((value) => value === null)).toBe(true)
    })

    test('L1 the entry summary is one polite element that is on the page before it is written', async ({
      page,
      a11y,
    }) => {
      // The row types nothing, but the built screen accepts an empty entry (the money picture says "no figure yet"), so
      // the one error that this screen can show is used instead.
      await enterWithOpenQuestion(page)
      await markStatus(page)
      await press(page, 'See my spending plan')
      await expect(page.getByRole('status')).toHaveText(SUMMARY)
      expect(await sameStatus(page)).toBe(true)
      await a11y.check('enter/error')
    })

    test('L2 a week sheet with nothing ticked answers in the same status element', async ({ page, a11y }) => {
      await z1(page)
      await press(page, 'Save or print')
      const boxes = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
      await expect(boxes.first()).toBeVisible()
      for (const box of await boxes.all()) {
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
      await press(page, 'Save or print')
      await markStatus(page)
      await press(page, 'Print this sheet')
      await expect(page.getByRole('status')).toHaveText(
        'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.',
      )
      expect(await sameStatus(page)).toBe(true)
      await a11y.check('week-sheet/after-print')
    })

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
      await openEnterFromPicture(page)
      await a11y.check('enter/filled', { textSpacing: true })
      await press(page, 'See my spending plan')
      await expectPicture(page)
      await a11y.check('picture/filled', { textSpacing: true })
      await press(page, 'Save or print')
      await a11y.check('week-sheet/filled', { textSpacing: true })
    })

    test('P1 P2 the blank week sheet and a county route card print black on white with bracketed statuses', async ({
      page,
      a11y,
    }) => {
      test.slow()
      await z0(page)
      await press(page, 'Blank worksheet')
      await expect(page).toHaveTitle(titleOf('Sheet preview'))
      await printPoint(page)
      await accessibility_checked(page, a11y, 'sheet/empty')
      await z0(page)
      await accessibility_openRoutes(page)
      await openCalifornia(page)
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
      await press(page, 'Open a saved plan')
      await press(page, 'Add a card bill request')
      const add = page.getByRole('button', { name: 'Add a card bill request', exact: true })
      await expect(page.locator('#h\\:add-error')).toBeVisible()
      await expect(add).toHaveAttribute('aria-describedby', 'h:add-error')
      await a11y.check('continue/partial')
    })

    test('N8 the foot and a blocked screen both offer Clear my work, and the repeat is named', async ({
      page,
      a11y,
    }) => {
      await z1(page)
      await startOf(page)
      await accessibility_go(page, 'Try an example', 'Try a fictional example', 'Try a fictional example')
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
      await startOf(page)
      await accessibility_openRoutes(page)
      await openCalifornia(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await press(page, 'Show the ways to apply')
      const buttons = page.locator('main button', { hasText: /^Print or copy my work first$/ })
      const count = await buttons.count()
      expect(count).toBeGreaterThan(1)
      const labels = await buttons.evaluateAll((all) => all.map((button) => button.getAttribute('aria-label')))
      expect(labels).toEqual(
        Array.from({ length: count }, (_, at) => `Print or copy my work first, ${at + 1} of ${count}`),
      )
      a11y.notApplicable('N8b repeats the food screen, which T-B checks')
    })

    test('N9 the boxes to tick of a money box in error are read with the error', async ({ page, a11y }) => {
      await z6(page)
      await accessibility_openEnter(page)
      await ensureCheck(page, 'chk-cash')
      await page.getByRole('group', { name: 'Cash', exact: true }).getByLabel('Amount in dollars').fill('abc')
      await ensureCheck(page, 'chk-card')
      await page
        .getByRole('group', { name: 'Money on my release card', exact: true })
        .getByLabel('Amount in dollars')
        .fill('abc')
      await press(page, 'See my spending plan')
      for (const [group, box] of [
        ['Cash', "Cash: I don't know"],
        ['Money on my release card', "Money on my release card: I don't know"],
        ['Money on my release card', 'No card'],
      ] as const) {
        const fieldset = page.getByRole('group', { name: group, exact: true })
        const errorId = await fieldset.locator('p[id$="-error"]').getAttribute('id')
        expect(errorId).not.toBeNull()
        const described = await fieldset
          .getByRole('checkbox', { name: box, exact: true })
          .getAttribute('aria-describedby')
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
        .getByRole('radiogroup', { name: 'State ID and copies, $45, due Day 2, Wed Dec 2' })
        .getByRole('radio', { name: 'Still owed' })
        .check()
      await page
        .getByRole('radiogroup', { name: 'When does State ID and copies count?' })
        .getByRole('radio', { name: 'On another day' })
        .check()
      await markStatus(page)
      await press(page, 'Update my money picture')
      await expect(page.getByRole('status')).toHaveText(SUMMARY)
      expect(await sameStatus(page)).toBe(true)
      await expect(page.getByText('Choose the day it counts.', { exact: true })).toBeVisible()
      expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
    })
  })
}

// --- audit-defects ---

const JOHN =
  'bedroll moss oregano lodge bloom wildcat aviary juniper brush croquet banana goat briskly swallow drawer axle agate kernel bagel monocle kiln cookie arctic saddle local doorway sieve banana abalone elixir'

/** Dana's values with no fictional mark: a person's own numbers that equal Dana's. */
const OWN =
  'basalt acacia oregano lodge bloom bundle aviary juniper brush croquet banana curious barley oxbow bayou cradle marigold towpath'

const auditDefects_DAY_1 = '2026-12-01'

const linesOf = (text: string): string[] => {
  const each = text.split(' ')
  const lines: string[] = []
  for (let at = 0; at < each.length; at += 6) lines.push(each.slice(at, at + 6).join(' '))
  return lines
}

const auditDefects_tag = (page: Page) => page.locator('[data-fictional-tag]')

const auditDefects_wordBox = (page: Page) => page.getByLabel('Line 1, word 1', { exact: true })

const cardLines = (page: Page) => page.locator('[data-sheet-code] li, [data-code-words] li')

const dockDrawn = (page: Page) => page.locator('[data-wren="dock"]')

const barControl = (page: Page) => page.locator('[data-wren="bar"]')

async function cardWords(page: Page): Promise<string[]> {
  return (await cardLines(page).allInnerTexts()).map((line) =>
    line
      .replace(/^\d+\s+/, '')
      .trim()
      .split(/\s+/)
      .join(' '),
  )
}

/** Start, then Open a saved plan, the words typed and read, and the picture shown: a person rebuilt from a code. */
async function rebuiltFromCode(page: Page, words: string): Promise<void> {
  await openAt(page, auditDefects_DAY_1)
  await press(page, 'Open a saved plan')
  await expect(auditDefects_heading(page, 'Continue my work')).toBeFocused()
  await auditDefects_wordBox(page).fill(linesOf(words).join('\n'))
  await press(page, 'Read my code')
  await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expectPicture(page)
}

async function auditDefects_loadDana(page: Page): Promise<void> {
  await openAt(page, auditDefects_DAY_1)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
}

// ----------------------------------------------------------------------------------------------------------------- D5

/** The sideways scroll in pixels: how far the page is wider than its window. */
const sideways = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** The words of the screen that wrap inside the word, as a list: a word whose letters do not stay on one line. A hyphen, a
 *  slash or a middle dot is a place a browser may break at, so the word is read between them. */
async function brokenWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    const root = document.querySelector('main')
    if (root === null) return found
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const parent = node.parentElement
      if (parent === null || parent.getClientRects().length === 0) continue
      const text = node.textContent ?? ''
      // A web address has no place to break and breaks inside itself: it is not a word.
      if (/(?:https?:|www\.|\.(?:com|gov|org|net)\b)/.test(text)) continue
      for (const match of text.matchAll(/[^\s\-–—/·]+/g)) {
        const range = document.createRange()
        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)
        // The boxes of one word are on one line unless their centres are more than half a line apart.
        const boxes = [...range.getClientRects()].filter((r) => r.width > 0)
        const first = boxes[0]
        if (
          first !== undefined &&
          boxes.some((r) => Math.abs((r.top + r.bottom) / 2 - (first.top + first.bottom) / 2) > 0.6 * first.height)
        )
          found.push(match[0])
      }
    }
    return found
  })
}

async function narrowAndLarge(page: Page): Promise<void> {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await page.waitForTimeout(150)
}

async function noSidewaysNoBrokenWords(page: Page, where: string): Promise<void> {
  await narrowAndLarge(page)
  expect(await sideways(page), `${where}: sideways scroll`).toBeLessThanOrEqual(0)
  expect(await brokenWords(page), `${where}: words that break inside the word`).toEqual([])
}

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('audit-defects', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    // ----------------------------------------------------------------------------------------------------------------- D1

    test.describe('D1 the mark of an example carried by its code', () => {
      test.use({ viewport: { width: 1280, height: 900 } })

      test("BD1-D1c a person rebuilt from John's code has John's eyebrow tag and the PRD figures", async ({
        page,
        a11y,
      }) => {
        await rebuiltFromCode(page, JOHN)
        await expect(auditDefects_tag(page)).toHaveCount(1)
        await expect(auditDefects_tag(page)).toHaveText('FICTIONAL: JOHN')
        await expect(page.locator('h1').first()).toContainText('$178')
        await a11y.check('picture/fictional')
      })

      test("BD1-D1d the same person's week sheet carries the stamp, and the sheet's words are still John's", async ({
        page,
        a11y,
      }) => {
        await rebuiltFromCode(page, JOHN)
        await openWeekSheet(page)
        expect(await cardWords(page)).toEqual(linesOf(JOHN))
        await expect(page.getByText('FICTIONAL: JOHN', { exact: true }).first()).toBeVisible()
        a11y.notApplicable('the week sheet of an example is checked by the resume-code suite')
      })

      test('BD1-D1f a code with no mark gives no tag and no note', async ({ page, a11y }) => {
        await rebuiltFromCode(page, OWN)
        await expect(auditDefects_tag(page)).toHaveCount(0)
        await expect(page.getByText(/^Fictional example, counted after/)).toHaveCount(0)
        a11y.notApplicable('the picture of a person with their own figures is checked by the accessibility suite')
      })
    })

    // ----------------------------------------------------------------------------------------------------------------- D2

    test.describe('D2 the ZIP error takes focus to the ZIP box', () => {
      test('BD2-D2b four digits and Show the ways to apply: the box has focus, is invalid and describes the error', async ({
        page,
        a11y,
      }) => {
        await openAt(page, FOOD_DAY)
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
        await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
        await press(page, 'California · CalFresh')
        await expect(auditDefects_heading(page, 'Start food assistance.')).toBeVisible()
        const zip = page.getByLabel('ZIP code', { exact: true })
        await zip.pressSequentially('9440')
        await press(page, 'Show the ways to apply')
        await expect(zip).toBeFocused()
        await expect(zip).toHaveAttribute('aria-invalid', 'true')
        await expect(zip).toHaveAccessibleDescription(/Enter the 5 digits of your ZIP code\./)
        await a11y.check('food/error')
      })
    })

    // ----------------------------------------------------------------------------------------------------------------- D3

    test.describe('D3 Ask Wren in the top bar on a phone and desktop', () => {
      test('BD3-D3a one Ask Wren button sits in the top bar above the screen heading and no corner dock is drawn', async ({
        page,
        a11y,
      }) => {
        await openAt(page, auditDefects_DAY_1)
        const control = dock(page)
        await expect(control).toHaveCount(1)
        await expect(control).toBeVisible()
        await expect(control).toContainText('Ask Wren')
        await expect(dockDrawn(page)).toHaveCount(0)
        const at = (await control.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        expect(at.width).toBeGreaterThanOrEqual(44)
        expect(at.height).toBeGreaterThanOrEqual(44)
        const h1 = (await page.locator('h1').first().boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        expect(at.y + at.height, 'in the top bar, above the screen').toBeLessThanOrEqual(h1.y + 4)
        await a11y.check('start/wren-dock')
        // On a PaperPage screen with GuideHeader, Ask Wren follows the header brand and precedes main.
        await press(page, 'Try an example')
        const order = await page.evaluate(() => {
          const header = document.querySelector('[data-guide-header] header')
          const button = document.querySelector('[data-wren="bar"]')
          const main = document.querySelector('main')
          if (header === null || button === null || main === null) return null
          return {
            afterHeader: Boolean(header.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING),
            beforeMain: Boolean(button.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING),
          }
        })
        expect(order).toEqual({ afterHeader: true, beforeMain: true })
      })

      test('BD3-D3b it opens the panel with focus on its heading, and Escape puts focus back on it', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BD3-D3a checks the control; the panel is checked by the wren suite')
        await openAt(page, auditDefects_DAY_1)
        await dock(page).click()
        await expect(panel(page)).toBeVisible()
        await expect(wrenHeading(page)).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(panel(page)).toBeHidden()
        await expect(dock(page)).toBeFocused()
      })

      test("BD3-D3c Dana's daily plan: the centre of Dec 5 and Dec 12 is that day's button and nothing covers the corner", async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('the picture is checked by the example-people suite')
        await auditDefects_loadDana(page)
        await openDailyPlan(page, 'list')
        for (const label of ['Sat Dec 5', 'Sat Dec 12']) {
          const day = await findListDay(page, label)
          await day.scrollIntoViewIfNeeded()
          const hit = await day.evaluate((el) => {
            const box = el.getBoundingClientRect()
            const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
            return top === el || el.contains(top)
          })
          expect(hit, label).toBe(true)
        }
        await page.evaluate(() => scrollTo(0, 0))
        const corner = await page.evaluate(() => {
          const at = document.elementFromPoint(innerWidth - 40, innerHeight - 44)
          return at?.closest('[data-wren]')?.getAttribute('data-wren') ?? null
        })
        expect(corner).toBeNull()
      })

      test('BD3-D3d at 640 by 800 at 200 percent text every day button is hit-tested and no corner dock exists', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BD3-D3a checks the control; the picture is checked by the example-people suite')
        await page.setViewportSize({ width: 640, height: 800 })
        await auditDefects_loadDana(page)
        await openDailyPlan(page, 'list')
        await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
        await page.waitForTimeout(150)
        await expect(dockDrawn(page)).toHaveCount(0)
        await expect(dock(page)).toBeVisible()
        const bar = (await dock(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        expect(bar.y + bar.height, 'the control is in the top bar').toBeLessThan(400)
        const days = page
          .locator('#full-daily-plan button[aria-pressed]')
          .filter({ hasText: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) / })
        for (let each = 0; each < (await days.count()); each += 1) {
          const day = days.nth(each)
          await day.scrollIntoViewIfNeeded()
          const hit = await day.evaluate((el) => {
            const box = el.getBoundingClientRect()
            const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
            return top === el || el.contains(top)
          })
          expect(hit, `day ${each + 1}`).toBe(true)
        }
        await page.evaluate(() => scrollTo(0, 0))
        const corner = await page.evaluate(() => {
          const at = document.elementFromPoint(innerWidth - 40, innerHeight - 44)
          return at?.closest('[data-wren]')?.getAttribute('data-wren') ?? null
        })
        expect(corner).toBeNull()
      })

      test('BD3-D3e at 1280 Ask Wren stays in the top bar and nothing covers the end of Start', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BD3-D3a checks the control; the wren suite checks Wren')
        await page.setViewportSize({ width: 1280, height: 800 })
        await openAt(page, auditDefects_DAY_1)
        await expect(barControl(page)).toBeVisible()
        await expect(dockDrawn(page)).toHaveCount(0)
        const pill = (await barControl(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        expect(pill.width).toBeGreaterThan(pill.height)
        const blank = page.getByRole('button', { name: 'Blank worksheet', exact: true })
        const box = (await blank.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        const overlap =
          box.x < pill.x + pill.width &&
          box.x + box.width > pill.x &&
          box.y < pill.y + pill.height &&
          box.y + box.height > pill.y
        expect(overlap, 'Blank worksheet is clear of Ask Wren').toBe(false)
      })

      test('BD3-D3g closing Wren with the pointer leaves the page where Wren left it, and with the keyboard shows the control', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BD3-D3b checks the control and the panel is checked by the wren suite')
        await auditDefects_loadDana(page)
        await openDailyPlan(page, 'list')
        await page.evaluate(() => scrollTo(0, 0))
        await dock(page).click()
        await expect(wrenHeading(page)).toBeFocused()
        await page.evaluate(() => scrollTo(0, 1200))
        const placed = await page.evaluate(() => scrollY)
        expect(placed, 'the page is scrolled well down').toBeGreaterThan(400)
        await closeButton(page).click()
        await expect(panel(page)).toBeHidden()
        await expect(dock(page)).toBeFocused()
        expect(await page.evaluate(() => scrollY), 'a pointer close keeps the page where it was').toBe(placed)
        await page.evaluate(() => scrollTo(0, 0))
        await dock(page).focus()
        await page.keyboard.press('Enter')
        await expect(wrenHeading(page)).toBeFocused()
        await page.evaluate(() => scrollTo(0, 1200))
        await page.keyboard.press('Escape')
        await expect(panel(page)).toBeHidden()
        await expect(dock(page)).toBeFocused()
        const at = (await dock(page).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
        expect(at.y, 'a keyboard close brings the control into view').toBeGreaterThanOrEqual(0)
        expect(at.y + at.height).toBeLessThanOrEqual(844)
      })

      test('BD3-D3f with About open on a phone, Wren is inside the dialog and works', async ({ page, a11y }) => {
        a11y.notApplicable('ticket 58 rows AB1 to AB5 check About with Wren')
        await openAt(page, auditDefects_DAY_1)
        await openAbout(page)
        const inside = aboutDialog(page).getByRole('button', { name: DOCK_NAME, exact: true })
        await expect(inside).toBeVisible()
        await inside.click()
        await expect(aboutDialog(page).getByRole('dialog', { name: 'Wren', exact: true })).toBeVisible()
      })
    })

    // ----------------------------------------------------------------------------------------------------------------- D4

    test.describe('D4 the keyboard stays clear of the open panel', () => {
      test('BD4-D4 with the panel open, Shift+Tab from its heading lands on a control that is not under the panel', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('the panel is checked by the wren suite')
        await openAt(page, auditDefects_DAY_1)
        await dock(page).click()
        await expect(wrenHeading(page)).toBeFocused()
        for (let back = 0; back < 3; back += 1) {
          await pressBack(page)
          await page.waitForTimeout(350)
          const read = await page.evaluate(() => {
            const active = document.activeElement
            if (active === null) return null
            const box = active.getBoundingClientRect()
            const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
            return {
              name: (active.getAttribute('aria-label') ?? active.textContent ?? '').trim().slice(0, 40),
              clear: top === active || active.contains(top),
              fits: box.height <= innerHeight * 0.3 - 16,
            }
          })
          expect(read, 'a control has focus').not.toBeNull()
          if (read !== null && read.fits) expect(read.clear, `${read.name} is not under the panel`).toBe(true)
        }
      })
    })

    test.describe('D5 320 wide with 200 percent text', () => {
      test('BD5-D5a Start and Start with work held', async ({ page, a11y }) => {
        a11y.notApplicable(
          'BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions',
        )
        await openAt(page, auditDefects_DAY_1)
        await noSidewaysNoBrokenWords(page, 'Start')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        await press(page, 'Try an example')
        await press(page, "Load Dana's example")
        await expectPicture(page)
        await backToStart(page)
        await noSidewaysNoBrokenWords(page, 'Start with work held')
      })

      test('BD5-D5a the route chooser, the credit question and the credit route', async ({ page, a11y }) => {
        a11y.notApplicable(
          'BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions',
        )
        await openAt(page, FOOD_DAY)
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
        await expect(auditDefects_heading(page, 'Help with essentials.')).toBeVisible()
        await noSidewaysNoBrokenWords(page, 'the route chooser')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        await openAt(page, FOOD_DAY)
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
        await expect(auditDefects_heading(page, 'Credit & identity.')).toBeVisible()
        await noSidewaysNoBrokenWords(page, 'the credit question')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        await press(page, 'Get my free credit reports')
        await noSidewaysNoBrokenWords(page, "the credit route's first step")
      })

      test("BD5-D5a Enter with Dana loaded, the week sheet, Alma's week sheet and the week sheet with every box ticked", async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable(
          'BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions',
        )
        await auditDefects_loadDana(page)
        await editFromPicture(page)
        await noSidewaysNoBrokenWords(page, 'Enter with Dana')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        await press(page, 'Cancel')
        await expectPicture(page)
        await openWeekSheet(page)
        await noSidewaysNoBrokenWords(page, 'the week sheet')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        const ticks = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
        const count = await ticks.count()
        for (let at = 0; at < count; at += 1) if (!(await ticks.nth(at).isChecked())) await ticks.nth(at).check()
        await noSidewaysNoBrokenWords(page, 'the week sheet with every box ticked')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        await openAt(page, auditDefects_DAY_1)
        await press(page, 'Try an example')
        await press(page, "Load Alma's example")
        await expectPicture(page)
        await openWeekSheet(page)
        await noSidewaysNoBrokenWords(page, "Alma's week sheet")
      })

      test('BD5-D5a Enter with Dana typed by hand and Enter with two incomes', async ({ page, a11y }) => {
        a11y.notApplicable(
          'BD5-D5a reads boxes; the accessibility suite checks the same states at its three conditions',
        )
        await openAt(page, auditDefects_DAY_1)
        await auditDefects_openEnter(page)
        await expect(auditDefects_heading(page, ENTER_HEADING)).toBeFocused()
        await typeDana(page, entryCounter())
        await noSidewaysNoBrokenWords(page, 'Enter with Dana typed by hand')
        await page.setViewportSize({ width: 390, height: 844 })
        await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
        await openAt(page, auditDefects_DAY_1)
        await auditDefects_openEnter(page)
        const c = entryCounter()
        await typeBalances(page, c, '550', null)
        await openNoteDown(page)
        await page.locator('#chk-pay').check({ force: true })
        await press(page, '+ Add expected pay')
        await page
          .getByRole('dialog', { name: 'Add expected pay' })
          .getByRole('button', { name: 'Add expected pay' })
          .click()
        await press(page, '+ Add expected pay')
        await page
          .getByRole('dialog', { name: 'Add expected pay' })
          .getByRole('button', { name: 'Add expected pay' })
          .click()
        const first = page.getByRole('group', { name: 'Pay I expect, 1 of 2', exact: true })
        const second = page.getByRole('group', { name: 'Pay I expect, 2 of 2', exact: true })
        await chooseIncomeKind(first, 'Pay from a job', 'Just once')
        await chooseIncomeKind(second, 'Unemployment', 'Every week')
        await noSidewaysNoBrokenWords(page, 'Enter with two incomes')
      })
    })

    test.describe('D5 headings grow with the text size', () => {
      test('BD5-D5d at 390 by 844 every heading is larger at 200 percent text than at 100, and larger than the text under it', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('BD5-D5d reads computed sizes; the accessibility suite checks the same states')
        const read = (): Promise<{ sizes: number[]; body: number; names: string[] }> =>
          page.evaluate(() => {
            const found = [...document.querySelectorAll('h1, main h2, main h3')].filter(
              (el) => el.getClientRects().length > 0,
            )
            return {
              sizes: found.map((el) => parseFloat(getComputedStyle(el).fontSize)),
              body: parseFloat(getComputedStyle(document.body).fontSize),
              names: found.map((el) => (el.textContent ?? '').trim().slice(0, 30)),
            }
          })
        const states: Array<[string, () => Promise<void>]> = [
          ['Start', async () => {}],
          [
            'the route chooser',
            async () => {
              await openAt(page, FOOD_DAY)
              await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
              await expect(auditDefects_heading(page, 'Help with essentials.')).toBeVisible()
            },
          ],
          [
            'the credit question',
            async () => {
              await openAt(page, FOOD_DAY)
              await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
              await expect(auditDefects_heading(page, 'Credit & identity.')).toBeVisible()
            },
          ],
          [
            'Enter with Dana',
            async () => {
              await auditDefects_loadDana(page)
              await editFromPicture(page)
            },
          ],
        ]
        for (const [where, go] of states) {
          await openAt(page, auditDefects_DAY_1)
          await go()
          await page.evaluate(() => (document.documentElement.style.fontSize = '100%'))
          const small = await read()
          await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
          await page.waitForTimeout(100)
          const large = await read()
          expect(large.sizes.length, `${where}: the same headings`).toBe(small.sizes.length)
          large.sizes.forEach((size, at) => {
            expect(size, `${where}: "${large.names[at]}" is larger at 200 percent text`).toBeGreaterThan(
              small.sizes[at] ?? 0,
            )
            // A field group's heading is set in the body's own size by design: only a heading that is larger than the text at 100 percent.
            if ((small.sizes[at] ?? 0) > small.body)
              expect(size, `${where}: "${large.names[at]}" is larger than the text under it`).toBeGreaterThan(
                large.body,
              )
          })
        }
      })
    })

    test.describe('D5 About and limits at a phone width', () => {
      for (const width of [320, 360, 390]) {
        test(`D5f About's Close keeps its one word on one line beside the heading, at ${width} wide`, async ({
          page,
          a11y,
        }) => {
          await page.setViewportSize({ width, height: 844 })
          await openAt(page, auditDefects_DAY_1)
          await openAbout(page)
          const close = aboutDialog(page).getByRole('button', { name: 'Close', exact: true })
          const lines = await close.evaluate((button) => {
            const range = document.createRange()
            range.selectNodeContents(button)
            const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
            return tops.size
          })
          expect(lines).toBe(1)
          const box = await close.boundingBox()
          expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
          expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width)
          a11y.notApplicable('About is checked by the accessibility suite; this row measures one button')
        })
      }
    })
  })
}

// --- guest-review-fixes ---

const guestReviewFixes_DAY_1 = '2026-12-01'

async function guestReviewFixes_loadDana(page: Page): Promise<void> {
  await openAt(page, guestReviewFixes_DAY_1)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

/** Sets the root text size, as the review walk did, so 200 percent text is read at any viewport. */
const setTextSize = (page: Page, percent: number) =>
  page.evaluate((size) => {
    document.documentElement.style.fontSize = `${size}%`
  }, percent)

const noSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

// ----------------------------------------------------------------------------------------------------------------- RA3

/** Types a balance and one cost on the Enter screen and opens the picture: the day figures run to four and five digits. */
async function typeBigFigures(page: Page, cash: string, cost: Parameters<typeof addCost>[2]): Promise<void> {
  await openAt(page, guestReviewFixes_DAY_1)
  await guestReviewFixes_openEnter(page)
  await expect(guestReviewFixes_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, cost)
  await submitEnter(page)
}

const rent = (amount: string) => ({ label: 'Rent', amount, day: 'Day 3, Thu Dec 3', permitted: 'Cash only' }) as const

// ----------------------------------------------------------------------------------------------------------------- RA4

/** The mean brightness (0 to 255) of a 2 pixel wide strip of a screenshot of one box, `inset` pixels in from its left or right edge. */
async function stripBrightness(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
  at: 'left' | 'right',
  inset: number,
): Promise<number> {
  const clip = {
    x: at === 'left' ? box.x + inset : box.x + box.width - inset - 2,
    y: box.y,
    width: 2,
    height: box.height,
  }
  const pixels = readPng(await page.screenshot({ clip }))
  let total = 0
  let count = 0
  for (let y = 0; y < pixels.height; y += 1) {
    for (let x = 0; x < pixels.width; x += 1) {
      const [r, g, b] = pixels.at(x, y)
      total += (r + g + b) / 3
      count += 1
    }
  }
  return total / count
}

// ----------------------------------------------------------------------------------------------------------------- RA5

type Box = { left: number; right: number; top: number; bottom: number }

/** The box of the open panel, or of the dock when the panel is shut, or null. */
async function guestReviewFixes_wrenBox(page: Page): Promise<Box | null> {
  return page.evaluate(() => {
    const open = document.querySelector('[data-wren="panel"]')
    const corner = document.querySelector('[data-wren="dock"]')
    const drawn =
      open instanceof HTMLElement && !open.hidden
        ? open
        : corner instanceof HTMLElement && !corner.hidden
          ? corner
          : null
    if (drawn === null) return null
    const rect = drawn.getBoundingClientRect()
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
  })
}

/** The focused element's box and name, and whether it is one of Wren's own parts. */
async function focusedBox(page: Page): Promise<(Box & { name: string; inWren: boolean }) | null> {
  return page.evaluate(() => {
    const at = document.activeElement
    if (at === null || at === document.body) return null
    const rect = at.getBoundingClientRect()
    return {
      name: at.getAttribute('aria-label') ?? (at.textContent ?? '').trim().slice(0, 30),
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
      inWren: at.closest('[data-wren]') !== null,
    }
  })
}

const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('guest-review-fixes', () => {
    // ----------------------------------------------------------------------------------------------------------------- RA1

    test.describe('RA1 review-12 F-01: About and limits at 320 by 640 with 200 percent text', () => {
      test.use({ viewport: { width: 320, height: 640 } })

      test('RA1a the title is on lines of whole words above Close, Close is at least 44 by 44, and the text shows and scrolls', async ({
        page,
        a11y,
      }) => {
        await openAt(page, guestReviewFixes_DAY_1)
        await setTextSize(page, 200)
        await openAbout(page)
        const dialog = aboutDialog(page)
        const close = dialog.getByRole('button', { name: 'Close', exact: true })
        const read = await page.evaluate(() => {
          const h2 = document.querySelector('dialog[open] h2')
          const button = [...document.querySelectorAll('dialog[open] button')].find((b) => b.textContent === 'Close')
          const text = document.querySelector('dialog[open] section[aria-label="About and limits, the text"]')
          if (h2 === null || button === undefined || text === null) throw new Error('the dialog parts are missing')
          const range = document.createRange()
          range.selectNodeContents(h2)
          const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
          const words = (h2.textContent ?? '').split(' ').length
          const box = h2.getBoundingClientRect()
          return {
            lines,
            words,
            titleWidth: box.width,
            titleBottom: box.bottom,
            closeTop: button.getBoundingClientRect().top,
            bodyHeight: text.getBoundingClientRect().height,
            scrolls: text.scrollHeight > text.clientHeight,
            windowHeight: innerHeight,
          }
        })
        // Whole words: no more lines than the title has words, and a line is wide enough for a word of the title.
        expect(read.lines, 'lines of the title').toBeLessThanOrEqual(read.words)
        expect(read.titleWidth, 'width of the title').toBeGreaterThanOrEqual(150)
        // Title above Close.
        expect(read.closeTop, 'Close sits under the title').toBeGreaterThanOrEqual(read.titleBottom - 1)
        const closeBox = await close.boundingBox()
        expect(closeBox?.width ?? 0).toBeGreaterThanOrEqual(44)
        expect(closeBox?.height ?? 0).toBeGreaterThanOrEqual(44)
        // The text has room: a third of the window or more, and it scrolls.
        expect(read.bodyHeight, 'the text shows').toBeGreaterThanOrEqual(read.windowHeight / 3)
        expect(read.scrolls).toBe(true)
        expect(await noSideways(page)).toBe(0)
        a11y.notApplicable('RA1a measures the head and the body of the dialog that the accessibility suite checks')
      })

      test('RA1b at 100 percent text and 390 wide the head still has the title and Close on one row', async ({
        page,
        a11y,
      }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await openAt(page, guestReviewFixes_DAY_1)
        await openAbout(page)
        const dialog = aboutDialog(page)
        const title = await dialog.getByRole('heading', { name: 'About and limits', exact: true }).boundingBox()
        const close = await dialog.getByRole('button', { name: 'Close', exact: true }).boundingBox()
        expect(close?.y ?? 0, 'Close beside the title').toBeLessThan((title?.y ?? 0) + (title?.height ?? 0))
        a11y.notApplicable('RA1b reads two boxes')
      })
    })

    // ----------------------------------------------------------------------------------------------------------------- RA2

    test.describe('RA2 review-12 F-02: choosing a day in the daily plan shows its full breakdown receipt', () => {
      for (const [width, height] of [
        [390, 844],
        [320, 640],
        [768, 1024],
        [1280, 900],
      ] as const) {
        test(`RA2a at ${width}: choosing Sat Dec 5 updates the day receipt cleanly with zero sideways scroll`, async ({
          page,
          a11y,
        }) => {
          await page.setViewportSize({ width, height })
          await guestReviewFixes_loadDana(page)
          await openDailyPlan(page, width < 768 ? 'list' : 'calendar')
          if (width < 768) {
            const dayPanel = await expandListDay(page, 'Sat Dec 5')
            await expect(dayPanel).toBeVisible()
            await expect(dayPanel).toContainText('Family contribution')
            await expect(dayPanel).toContainText('$53 left')
          } else {
            await calendarDayButtons(page)
              .filter({ hasText: /^Sat Dec 5\b/ })
              .click()
            const receipt = page.locator('[data-day-panel]')
            await expect(receipt).toBeVisible()
            await expect(receipt).toContainText('Saturday, Dec 5')
            await expect(receipt).toContainText('Family contribution')
            await expect(receipt).toContainText('$53 left')
          }
          expect(await noSideways(page)).toBe(0)
          a11y.notApplicable('RA2a reads the day receipt that the accessibility suite checks')
        })
      }
    })

    test.describe('RA3 four and five digit figures stay legible with zero sideways scroll on phones', () => {
      for (const width of [390, 320]) {
        test(`RA3d at ${width}: $1,000+, five-digit balances, and large shortfalls stay inside the screen with no overflow`, async ({
          page,
          a11y,
        }) => {
          await page.setViewportSize({ width, height: 844 })
          const food = {
            label: 'Food',
            amount: '10',
            when: 'Every day',
            first: FIRST_DAY,
            permitted: 'Cash only',
          } as const
          for (const { name, cash, cost } of [
            { name: '$1,000 and more', cash: '1250', cost: food },
            { name: 'five digits', cash: '12400', cost: food },
            { name: 'four digit negative', cash: '100', cost: rent('1200') },
            { name: 'three digit negative', cash: '100', cost: rent('700') },
          ]) {
            await typeBigFigures(page, cash, cost)
            await openDailyPlan(page, 'list')
            await expect(page.locator('#full-daily-plan')).toContainText('Dec 14')
            expect(await noSideways(page), name).toBe(0)
            await page.goto('about:blank')
          }
          a11y.notApplicable('RA3d measures the boxes of the picture that the accessibility suite checks')
        })
      }
    })

    test.describe('RA4 review-12 F-05, review-24 F1: the week sheet preview on a phone shows that its wide parts scroll', () => {
      test.use({ viewport: { width: 390, height: 844 } })

      test('RA4a the calendar and the lines to copy are named regions a keyboard can reach, shaded at the edge that has more behind it', async ({
        page,
        a11y,
      }, info) => {
        // A screenshot in WebKit makes the browser report a stylesheet message to the guard (the walk found the same), so the pixels are
        // read in Chromium; RA4c reads the shade's style in both.
        test.skip(
          info.project.name === 'webkit',
          'a WebKit screenshot trips the privacy guard with a stylesheet message',
        )
        await guestReviewFixes_loadDana(page)
        await openWeekSheet(page)
        for (const name of ['Money left at the end of each day', 'To continue on the website, the lines to copy']) {
          const region = page.getByRole('region', { name })
          await region.evaluate((element) => element.scrollIntoView({ block: 'start' }))
          expect(await region.getAttribute('tabindex'), `${name} is a tab stop`).toBe('0')
          const wide = await region.evaluate((element) => element.scrollWidth - element.clientWidth)
          expect(wide, `${name} scrolls sideways here`).toBeGreaterThan(40)
          const box = await region.boundingBox()
          if (box === null) throw new Error('no box')
          // A strip along the top of the region: the caption row has no text at its right end.
          const band = { x: box.x, y: box.y + 1, width: box.width, height: 8 }
          // Not scrolled: more to the right, nothing to the left.
          const rightAtStart = await stripBrightness(page, band, 'right', 1)
          const rightInside = await stripBrightness(page, band, 'right', 40)
          expect(rightInside - rightAtStart, `${name}: the right edge is shaded at the start`).toBeGreaterThan(6)
          const leftAtStart = await stripBrightness(page, band, 'left', 1)
          expect(leftAtStart, `${name}: the left edge is not shaded at the start`).toBeGreaterThan(rightAtStart + 6)
          // Scrolled to the end: the shade is at the left edge.
          await region.evaluate((element) => {
            element.scrollLeft = element.scrollWidth
          })
          const leftAtEnd = await stripBrightness(page, band, 'left', 1)
          const leftInside = await stripBrightness(page, band, 'left', 40)
          expect(leftInside - leftAtEnd, `${name}: the left edge is shaded at the end`).toBeGreaterThan(6)
          const rightAtEnd = await stripBrightness(page, band, 'right', 1)
          expect(rightAtEnd, `${name}: the right edge is not shaded at the end`).toBeGreaterThan(leftAtEnd + 6)
        }
        a11y.notApplicable('RA4a reads pixels at the edge of a region')
      })

      test('RA4c in both browsers the two wide parts carry the shade, and a part that does not scroll is covered', async ({
        page,
        a11y,
      }) => {
        await guestReviewFixes_loadDana(page)
        await openWeekSheet(page)
        for (const name of ['Money left at the end of each day', 'To continue on the website, the lines to copy']) {
          const region = page.getByRole('region', { name })
          const image = await region.evaluate((element) => getComputedStyle(element).backgroundImage)
          expect(image.match(/gradient/g)?.length, `${name}: shade and covers`).toBe(4)
        }
        a11y.notApplicable('RA4c reads a style')
      })

      test('RA4b the printed paper is not changed: no shade in print and no scroll box', async ({ page, a11y }) => {
        await guestReviewFixes_loadDana(page)
        await openWeekSheet(page)
        await page.emulateMedia({ media: 'print' })
        const found = await page.evaluate(() =>
          [...document.querySelectorAll('[data-sheet-strip]')]
            .map((strip) => strip.parentElement)
            .flatMap((sheet) => [...(sheet?.querySelectorAll('section[tabindex="0"]') ?? [])])
            .map((region) => {
              const style = getComputedStyle(region)
              return { overflowX: style.overflowX, image: style.backgroundImage }
            }),
        )
        expect(found.length).toBeGreaterThan(0)
        for (const region of found) {
          expect(region.overflowX).toBe('visible')
          expect(region.image).toBe('none')
        }
        a11y.notApplicable('RA4b reads the print style')
      })
    })

    test.describe('RA5 review-12 F-06, review-24 F7: Wren is never over the control that has focus, and Escape closes the panel', () => {
      for (const [width, height] of [
        [1024, 768],
        [1280, 800],
        [1366, 768],
      ] as const) {
        test(`RA5a at ${width} by ${height}: with the dock drawn, no control that takes focus from the keyboard is under it`, async ({
          page,
          a11y,
        }, info) => {
          test.skip(info.project.name === 'webkit', 'WebKit moves focus between fields only')
          await page.setViewportSize({ width, height })
          await guestReviewFixes_loadDana(page)
          await expect(dock(page)).toBeVisible()
          for (let step = 0; step < 50; step += 1) {
            await guestReviewFixes_pressTab(page)
            await page.waitForTimeout(300)
            const at = await focusedBox(page)
            const near = await guestReviewFixes_wrenBox(page)
            if (at === null || near === null || at.inWren) continue
            expect(overlaps(at, near), `Tab ${step + 1} (${at.name}) is under the dock`).toBe(false)
          }
          a11y.notApplicable('RA5a walks the focus order that the accessibility suite checks')
        })
      }

      test('RA5b at 1280 by 800 with the panel open, no control that takes focus from the keyboard is under it', async ({
        page,
        a11y,
      }, info) => {
        test.skip(info.project.name === 'webkit', 'WebKit moves focus between fields only')
        await page.setViewportSize({ width: 1280, height: 800 })
        await guestReviewFixes_loadDana(page)
        await dock(page).focus()
        await page.keyboard.press('Enter')
        await expect(panel(page)).toBeVisible()
        for (let step = 0; step < 50; step += 1) {
          await guestReviewFixes_pressTab(page)
          await page.waitForTimeout(300)
          const at = await focusedBox(page)
          const near = await guestReviewFixes_wrenBox(page)
          if (at === null || near === null || at.inWren) continue
          expect(overlaps(at, near), `Tab ${step + 1} (${at.name}) is under the open panel`).toBe(false)
        }
        a11y.notApplicable('RA5b walks the focus order')
      })

      test('RA5c Escape closes the open panel wherever focus is on the page, and leaves focus where it was', async ({
        page,
        a11y,
      }) => {
        await page.setViewportSize({ width: 1280, height: 800 })
        await guestReviewFixes_loadDana(page)
        await dock(page).click()
        await expect(panel(page)).toBeVisible()
        const where = page.getByRole('button', { name: 'Save or print', exact: true })
        await where.focus()
        await expect(where).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(panel(page)).toBeHidden()
        await expect(where).toBeFocused()
        await expect(dock(page)).toBeVisible()
        a11y.notApplicable('RA5c presses one key')
      })

      test('RA5d Escape in the Motion dialog closes that dialog and leaves the panel open', async ({ page, a11y }) => {
        await page.setViewportSize({ width: 1280, height: 800 })
        await guestReviewFixes_loadDana(page)
        await dock(page).click()
        await expect(panel(page)).toBeVisible()
        const motionBtn = page.locator('footer').getByRole('button', { name: /^Motion: / })
        await motionBtn.focus()
        await page.keyboard.press('Enter')
        const motion = page.getByRole('dialog', { name: 'Motion', exact: true })
        await expect(motion).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(motion).toBeHidden()
        await expect(panel(page)).toBeVisible()
        a11y.notApplicable('RA5d presses one key')
      })

      test("RA5e the dock's name is unchanged", async ({ page, a11y }) => {
        await page.setViewportSize({ width: 1280, height: 800 })
        await guestReviewFixes_loadDana(page)
        await expect(page.getByRole('button', { name: DOCK_NAME, exact: true })).toBeVisible()
        a11y.notApplicable('RA5e reads a name')
      })
    })

    // ----------------------------------------------------------------------------------------------------------------- RA6

    test.describe('RA6 review-24 F2: the phone header', () => {
      for (const width of [320, 360, 390, 430]) {
        test(`RA6a at ${width}: GuideHeader controls and Ask Wren stay compact, 44 by 44 or more, with no sideways scroll`, async ({
          page,
          a11y,
        }) => {
          await page.setViewportSize({ width, height: 844 })
          await guestReviewFixes_loadDana(page)
          await openWeekSheet(page)
          const read = await page.evaluate(() => {
            const controls = [...document.querySelectorAll('[data-guide-header] button, [data-wren="bar"]')].filter(
              (el) => el.getBoundingClientRect().width > 0,
            )
            const boxes = controls.map((control) => {
              const rect = control.getBoundingClientRect()
              return {
                name: control.getAttribute('aria-label') ?? (control.textContent ?? '').trim(),
                top: Math.round(rect.top),
                width: rect.width,
                height: rect.height,
              }
            })
            const header = document.querySelector('[data-guide-header]')
            return { boxes, headerBottom: header?.getBoundingClientRect().bottom ?? 0 }
          })
          expect(read.boxes.length).toBeGreaterThanOrEqual(2)
          const rows = new Set(read.boxes.map((box) => box.top))
          expect(rows.size, `rows of controls: ${JSON.stringify(read.boxes)}`).toBeLessThanOrEqual(2)
          for (const box of read.boxes) {
            expect(box.width, `${box.name} wide`).toBeGreaterThanOrEqual(44)
            expect(box.height, `${box.name} tall`).toBeGreaterThanOrEqual(44)
          }
          expect(read.headerBottom, 'the header').toBeLessThanOrEqual(160)
          expect(await noSideways(page)).toBe(0)
          a11y.notApplicable('RA6a measures boxes')
        })
      }

      test('RA6b the page order is the Tab order: GuideHeader controls, then Ask Wren last', async ({ page, a11y }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await guestReviewFixes_loadDana(page)
        await openWeekSheet(page)
        const names = await page.evaluate(() =>
          [...document.querySelectorAll('[data-guide-header] button, [data-wren="bar"]')]
            .filter((el) => el.getBoundingClientRect().width > 0)
            .map((control) => control.getAttribute('aria-label') ?? (control.textContent ?? '').trim()),
        )
        expect(names.at(-1)).toBe(DOCK_NAME)
        expect(names.length).toBeGreaterThanOrEqual(2)
        a11y.notApplicable('RA6b reads the order of the page')
      })
    })
  })
}

// --- privacy-guard ---

const has = (list: string[], code: string) => list.some((entry) => entry.startsWith(`${code}:`))

const privacyGuard_state = (extra: object, load: string) =>
  JSON.stringify({ app: true, screen: 'start', load, ...extra })

const OPEN_POLICY = 'default-src *; connect-src *'

/** Serves the start page with changed headers, so the planted request or response is not stopped by the policy. */
async function changeDocument(page: Page, change: (headers: Record<string, string>) => Record<string, string>) {
  await page.route(E2E_ORIGIN, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, headers: change(response.headers()) })
  })
}

const permissive = (headers: Record<string, string>) => ({ ...headers, 'content-security-policy': OPEN_POLICY })

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('privacy-guard', () => {
    test('seeded journey', async ({ page, guard, a11y, baseURL }) => {
      test.setTimeout(180_000)
      await seededJourney(page, guard, a11y, `${new URL(baseURL ?? E2E_BASE_URL).origin}/`)
    })

    test('reload keeps every storage surface empty @fast', async ({ page, guard, a11y }) => {
      await page.goto('/')
      await page.reload()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await guard.problems()).toEqual([]) // G2
      await a11y.check('start/empty')
    })

    test.describe('self-tests', () => {
      test.use({ autoCheck: false })
      test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

      const pageCases: [string, string, string][] = [
        ['G3', 'local', 'storage-local'],
        ['G4', 'session', 'storage-session'],
        ['G5', 'cookie', 'storage-cookie'],
        ['G6', 'indexeddb', 'storage-indexeddb'],
        ['G7', 'cache', 'storage-cache'],
        ['G8', 'name', 'storage-window-name'],
        ['G9', 'opfs', 'storage-opfs'],
        ['G11', 'extra-key', 'history-state'],
        ['G12', 'bad-screen', 'history-state'],
      ]
      for (const [id, action, expected] of pageCases) {
        test(`${id} ${expected}`, async ({ page, guard, browserName }) => {
          test.fail(browserName === 'webkit' && id === 'G9', 'WebKit refuses the storage API on a local address')
          await page.goto('/')
          await page.evaluate(async (what) => {
            if (what === 'local') localStorage.setItem('k', 'v')
            else if (what === 'session') sessionStorage.setItem('k', 'v')
            else if (what === 'cookie') document.cookie = 'k=v'
            else if (what === 'indexeddb') {
              await new Promise<void>((resolve) => {
                const request = indexedDB.open('k')
                request.addEventListener('success', () => resolve())
                request.addEventListener('error', () => resolve())
              })
            } else if (what === 'cache') await caches.open('k')
            else if (what === 'name') window.name = 'k'
            else if (what === 'opfs') {
              const root = await navigator.storage.getDirectory()
              await root.getFileHandle('k', { create: true })
            } else if (what === 'extra-key') {
              history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
            } else history.pushState({ app: true, screen: 'Start Screen', load: 'abcdefgh' }, '')
          }, action)
          await expect.poll(async () => has(await guard.problems(), expected)).toBe(true)
        })
      }

      test('G10 an allowed history state is not a problem', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'aabbccddeeff0011' }, ''))
        expect(await guard.problems()).toEqual([])
      })

      test('G49 the page own load id is blanked, a planted one holding a seed form is not', async ({ page, guard }) => {
        await page.goto('/')
        const own = await page.evaluate(() => String(Reflect.get(Object(history.state), 'load')))
        await page.evaluate((load) => history.pushState({ app: true, screen: 'start', load }, ''), own)
        expect(await guard.problems()).toEqual([])
        await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'a361000417070000' }, ''))
        expect(has(await guard.problems(), 'seed')).toBe(true)
      })

      for (const address of ['/a', '#a', '?a=1']) {
        test(`G13 pushState with ${address} is a url problem`, async ({ page, guard }) => {
          await page.goto('/')
          await page.evaluate((a) => history.pushState(null, '', a), address)
          expect(has(await guard.problems(), 'url')).toBe(true)
        })
      }

      test('G14 a query string is a request-query problem', async ({ page, guard }) => {
        await page.goto('/?x=1')
        expect(has(await guard.problems(), 'request-query')).toBe(true)
      })

      test('G15 a form post is blocked by the policy', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          const form = document.createElement('form')
          form.method = 'post'
          form.action = '/'
          document.body.append(form)
          form.submit()
        })
        await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
      })

      test('G16 fetch is blocked by the policy', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => fetch('/').catch(() => undefined))
        await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
      })

      test('G17 an image from another host is blocked by the policy', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          const img = document.createElement('img')
          img.src = 'https://other.invalid/p.png'
          document.body.append(img)
        })
        await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
      })

      test('G18 navigating the app page to another host is a problem', async ({ page, guard }) => {
        await page.goto('/')
        await page.goto('https://other.invalid/').catch(() => undefined)
        expect(has(await guard.problems(), 'request-other-host')).toBe(true)
      })

      test('G19 a popup to another host is aborted and not a problem', async ({
        page,
        guard,
        context,
        browserName,
      }) => {
        test.fail(browserName === 'webkit', 'WebKit sends a Referer on a scripted popup navigation')
        await page.goto('/')
        const failed = context.waitForEvent('requestfailed', {
          predicate: (r) => r.url().startsWith('https://other.invalid/'),
        })
        await page.evaluate(() => {
          open('https://other.invalid/a', '_blank', 'noopener,noreferrer')
        })
        await failed
        const found = await guard.problems()
        expect(has(found, 'request-other-host')).toBe(false)
        expect(has(found, 'request-referer')).toBe(false)
        expect(has(found, 'request-path')).toBe(false)
      })

      test('G20 a missing path is a request-path and response-status problem', async ({ page, guard }) => {
        await page.goto('/no-such-page')
        const found = await guard.problems()
        expect(has(found, 'request-path')).toBe(true)
        expect(has(found, 'response-status')).toBe(true)
      })

      test.describe('with the path listed', () => {
        test.use({ extraPaths: ['/no-such-page'] })
        test('G21 a listed missing path is no problem', async ({ page, guard }) => {
          await page.goto('/no-such-page')
          expect(await guard.problems()).toEqual([])
        })
      })

      for (const method of ['error', 'warn'] as const) {
        test(`G22 console.${method} is a console problem`, async ({ page, guard }) => {
          await page.goto('/')
          await page.evaluate((m) => console[m]('x'), method)
          await expect.poll(async () => has(await guard.problems(), 'console')).toBe(true)
        })
      }

      test('G23 an uncaught error is a page-error problem', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          setTimeout(() => {
            throw new Error('boom')
          }, 0)
        })
        await expect.poll(async () => has(await guard.problems(), 'page-error')).toBe(true)
      })

      test('G24 a seed in storage is a storage-session and seed problem', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => sessionStorage.setItem('k', 'SEED-LABEL-KQ7'))
        const found = await guard.problems()
        expect(has(found, 'storage-session')).toBe(true)
        expect(has(found, 'seed')).toBe(true)
      })

      test('G25 a base64 seed in history.state is a seed problem', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'NzMxLjE5' }, ''))
        expect(has(await guard.problems(), 'seed')).toBe(true)
      })

      test('G26 integer cents in the title is a seed problem', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          document.title = 'Cost 73119'
        })
        expect(has(await guard.problems(), 'seed')).toBe(true)
      })

      test('G27 a seed in the query is a request-query and seed problem', async ({ page, guard }) => {
        await page.goto('/?q=SEED-LABEL-KQ7')
        const found = await guard.problems()
        expect(has(found, 'request-query')).toBe(true)
        expect(has(found, 'seed')).toBe(true)
      })

      test('G28 seedForms lists the forms', () => {
        expect(seeds.map((seed) => seedForms(seed))).toEqual([
          ['731.19', 'NzMxLjE5', '73119'],
          ['268.43', 'MjY4LjQz', '26843'],
          ['SEED-LABEL-KQ7', 'U0VFRC1MQUJFTC1LUTc='],
          ['SEED-TIME-R4', 'U0VFRC1USU1FLVI0'],
          ['417.07', 'NDE3LjA3', '41707'],
          ['113.61', 'MTEzLjYx', '11361'],
          ['592.83', 'NTkyLjgz', '59283'],
          ['186.57', 'MTg2LjU3', '18657'],
          ['SEED-NOTE-W9', 'U0VFRC1OT1RFLVc5'],
          ['905.31', 'OTA1LjMx', '90531'],
          ['614.28', 'NjE0LjI4', '61428'],
          ['473.19', 'NDczLjE5', '47319'],
          ['106.43', 'MTA2LjQz', '10643'],
          ['781.56', 'NzgxLjU2', '78156'],
          ['SEED-LABEL-ZM3', 'U0VFRC1MQUJFTC1aTTM='],
          ['429.74', 'NDI5Ljc0', '42974'],
          ['SEED-LABEL-ZN8', 'U0VFRC1MQUJFTC1aTjg='],
          ['345.67', 'MzQ1LjY3', '34567'],
          ['352.64', 'MzUyLjY0', '35264'],
          ['149.82', 'MTQ5Ljgy', '14982'],
          ['412.77', 'NDEyLjc3', '41277'],
          ['538.61', 'NTM4LjYx', '53861'],
          ['SEED-TIME-U9', 'U0VFRC1USU1FLVU5'],
          ['94401', 'OTQ0MDE='],
          ['318.24', 'MzE4LjI0', '31824'],
          ['142.65', 'MTQyLjY1', '14265'],
          ['227.18', 'MjI3LjE4', '22718'],
          ['605.37', 'NjA1LjM3', '60537'],
          ['SEED-BILL-V6', 'U0VFRC1CSUxMLVY2'],
          ['SEED-ASK-M9', 'U0VFRC1BU0stTTk='],
        ])
      })
    })

    test.describe('G50 and G51 the model hosts are blocked and counted', () => {
      test.use({ autoCheck: false })
      test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

      for (const host of MODEL_HOSTS) {
        test(`G50 a page that goes to ${host} is blocked, counted and reported`, async ({ page, guard }) => {
          const audit = await watchAudit(page)
          await page.goto('/')
          await expect(page.goto(`https://${host}/v1/models`)).rejects.toThrow()
          expect(audit.attempts).toEqual([`https://${host}/v1/models`])
          expect(has(await guard.problems(), 'request-other-host')).toBe(true)
        })

        test(`G51 a POST to ${host} with a seed is stopped by the policy, counted and not reported as a body`, async ({
          page,
          guard,
        }) => {
          const audit = await watchAudit(page)
          await page.goto('/')
          await page.evaluate(
            (address) => fetch(address, { method: 'POST', body: 'SEED-LABEL-KQ7' }).catch(() => undefined),
            `https://${host}/v1/chat`,
          )
          await expect.poll(async () => has(await guard.problems(), 'policy-violation')).toBe(true)
          await expect.poll(() => audit.attempts).toContain(`https://${host}/v1/chat`)
          const found = await guard.problems()
          expect(has(found, 'seed')).toBe(false)
          expect(has(found, 'request-body')).toBe(false)
        })
      }
    })

    test('G47 a seed form glued to letters or digits is found', ({ a11y }) => {
      a11y.notApplicable('G47 reads text and opens no page')
      for (const text of ['a73119', 'id41707', '4170700', '%3A41707', 'x113.61y']) {
        expect(seedFormsIn(text).length, text).toBeGreaterThan(0)
      }
    })

    test('G48 only the page own load id is blanked from a history state before the scan', ({ a11y }) => {
      a11y.notApplicable('G48 reads text and opens no page')
      const own = new Set(['a361000417070000', '4170736100000000', '0123456789abcdef', 'a3610000000000bb'])
      expect(seedFormsIn(stateTextForSeeds(privacyGuard_state({}, 'a361000417070000'), own))).toEqual([])
      expect(seedFormsIn(stateTextForSeeds(privacyGuard_state({}, '4170736100000000'), own))).toEqual([])
      expect(
        seedFormsIn(stateTextForSeeds(privacyGuard_state({ extra: '73119' }, '0123456789abcdef'), own)).length,
      ).toBeGreaterThan(0)
      expect(seedFormsIn(stateTextForSeeds(privacyGuard_state({}, 'NzMxLjE5ZmZmZmZm'), own)).length).toBeGreaterThan(0)
      expect(seedFormsIn(stateTextForSeeds(privacyGuard_state({}, 'a3610000000000bb'), own))).toEqual([])
      // A 16 hex value the page did not write is scanned as it is.
      expect(
        seedFormsIn(stateTextForSeeds(privacyGuard_state({}, 'a361000417070000'), new Set())).length,
      ).toBeGreaterThan(0)
      expect(
        seedFormsIn(stateTextForSeeds(privacyGuard_state({}, 'a361000417070000'), new Set(['0000000000000000'])))
          .length,
      ).toBeGreaterThan(0)
    })

    test.describe('an automatic check', () => {
      test.describe.configure({ mode: 'serial' })
      test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))
      test('G29 fails the test in teardown when the body plants a violation', async ({ page }) => {
        test.fail()
        await page.goto('/')
        await page.evaluate(() => localStorage.setItem('k', 'v'))
      })
      test('G29 the failure came from the fixture teardown and names the surface', () => {
        const named = autoCheckFailures.filter(
          (message) => message.startsWith('privacy guard found') && message.includes('storage-local'),
        )
        expect(named).toHaveLength(1)
      })
    })

    test.describe('the accessibility fixture', () => {
      test.describe.configure({ mode: 'serial' })
      test('a test that calls neither check nor notApplicable fails in teardown', async ({ page }) => {
        test.fail()
        await page.goto('/')
      })
      test('the failure is the fixture message', ({ a11y }) => {
        a11y.notApplicable('reads the failures of the test before it')
        expect(missingCallFailures).toEqual(['this test called neither a11y.check nor a11y.notApplicable'])
      })
    })

    test.describe('review fixes: every code can fail', () => {
      test.use({ autoCheck: false })
      test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

      test('G31 request-referer and request-cookie', async ({ page, guard }) => {
        await page.setExtraHTTPHeaders({ referer: `${E2E_BASE_URL}/earlier`, cookie: 'a=b' })
        await page.goto('/')
        const found = await guard.problems()
        expect(has(found, 'request-referer')).toBe(true)
        expect(has(found, 'request-cookie')).toBe(true)
      })

      test('G32 request-method and request-body', async ({ page, guard }) => {
        await changeDocument(page, permissive)
        await page.goto('/')
        await page.evaluate(() => fetch('/', { method: 'POST', body: 'a' }).catch(() => undefined))
        await expect.poll(async () => has(await guard.problems(), 'request-body')).toBe(true)
        expect(has(await guard.problems(), 'request-method')).toBe(true)
      })

      test('G33 response-policy', async ({ page, guard }) => {
        await changeDocument(page, permissive)
        await page.goto('/')
        expect(has(await guard.problems(), 'response-policy')).toBe(true)
      })

      test('G34 response-referrer-policy', async ({ page, guard }) => {
        await changeDocument(page, (headers) =>
          Object.fromEntries(Object.entries(headers).filter(([key]) => key !== 'referrer-policy')),
        )
        await page.goto('/')
        expect(has(await guard.problems(), 'response-referrer-policy')).toBe(true)
      })

      test('G34b response-permissions-policy', async ({ page, guard }) => {
        await changeDocument(page, (headers) =>
          Object.fromEntries(Object.entries(headers).filter(([key]) => key !== 'permissions-policy')),
        )
        await page.goto('/')
        expect(has(await guard.problems(), 'response-permissions-policy')).toBe(true)
      })

      test.describe('a host that sets a cookie', () => {
        test.use({ baseURL: 'http://127.0.0.1:4392' })
        let host: Server | undefined
        test.beforeAll(async () => {
          host = createServer((_request, response) => {
            response.writeHead(200, {
              'content-type': 'text/html',
              'content-security-policy': CONTENT_SECURITY_POLICY,
              'referrer-policy': 'no-referrer',
              'set-cookie': 'a=b',
            })
            response.end('<h1>x</h1>')
          })
          await new Promise<void>((done) => host?.listen(4392, '127.0.0.1', done))
        })
        test.afterAll(() => {
          host?.close()
        })
        test('G35 response-set-cookie', async ({ page, guard }) => {
          await page.goto('/')
          expect(has(await guard.problems(), 'response-set-cookie')).toBe(true)
        })
      })

      test('G36 websocket', async ({ page, guard }) => {
        await changeDocument(page, permissive)
        await page.goto('/')
        await page.evaluate((port) => {
          const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`)
          socket.addEventListener('error', () => undefined)
        }, E2E_PORT)
        await expect.poll(async () => has(await guard.problems(), 'websocket')).toBe(true)
      })

      test('G37 download', async ({ page, guard }) => {
        await page.goto('/')
        const asset = readdirSync('out/assets').find((name) => name.endsWith('.js')) ?? ''
        const started = page.waitForEvent('download')
        await page.evaluate((file) => {
          const link = document.createElement('a')
          link.href = `/assets/${file}`
          link.download = 'x.js'
          document.body.append(link)
          link.click()
        }, asset)
        await started
        expect(has(await guard.problems(), 'download')).toBe(true)
      })

      test('G38 worker-src none refuses service-worker registration under the site policy (PS-04)', async ({
        page,
        context,
      }) => {
        await context.route('**/zz-sw.js', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'text/javascript',
            body: 'self.addEventListener("fetch", () => undefined)',
          }),
        )
        await page.goto('/')
        const outcome = await page.evaluate(async () => {
          try {
            await navigator.serviceWorker.register('/zz-sw.js')
            return { rejected: false, count: (await navigator.serviceWorker.getRegistrations()).length }
          } catch {
            return { rejected: true, count: (await navigator.serviceWorker.getRegistrations()).length }
          }
        })
        expect(outcome).toEqual({ rejected: true, count: 0 })
      })

      test('G38b storage-service-worker is reported when the policy is opened', async ({ page, guard, context }) => {
        await changeDocument(page, permissive)
        await context.route('**/zz-sw.js', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'text/javascript',
            body: 'self.addEventListener("fetch", () => undefined)',
          }),
        )
        await page.goto('/')
        await page.evaluate(async () => {
          await navigator.serviceWorker.register('/zz-sw.js')
          await navigator.serviceWorker.ready
        })
        expect(has(await guard.problems(), 'storage-service-worker')).toBe(true)
      })

      test('G39 storage-cookie from the context alone', async ({ page, guard, context }) => {
        await page.goto('/')
        await context.addCookies([{ name: 'k', value: 'v', url: E2E_BASE_URL, httpOnly: true }])
        expect(await page.evaluate(() => document.cookie)).toBe('')
        expect(has(await guard.problems(), 'storage-cookie')).toBe(true)
      })

      test('G40 wrapped and URL-safe seed forms are found', async ({ page, guard }) => {
        await page.goto('/')
        const loads = ['amount', 'label', 'padded'] as const
        for (const kind of loads) {
          await page.evaluate((what) => {
            const text =
              what === 'amount'
                ? btoa(JSON.stringify({ amount: 731.19 })).replaceAll('=', '')
                : what === 'label'
                  ? btoa('SEED-LABEL-KQ7').replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_')
                  : btoa('xxSEED-LABEL-KQ7xx').replaceAll('=', '')
            history.pushState({ app: true, screen: 'start', load: text }, '')
          }, kind)
          expect(has(await guard.problems(), 'seed')).toBe(true)
        }
      })

      test('G41 seedSearchForms finds each wrapped form', () => {
        const wrapped = [
          Buffer.from('{"amount":731.19}').toString('base64').replace(/=+$/, ''),
          Buffer.from('SEED-LABEL-KQ7').toString('base64url'),
          Buffer.from('xSEED-LABEL-KQ7 x').toString('base64url'),
          Buffer.from('xxSEED-LABEL-KQ7xx').toString('base64'),
        ]
        for (const text of wrapped) {
          expect(seeds.some((seed) => seedSearchForms(seed).some((form) => text.includes(form)))).toBe(true)
        }
      })

      test('G42 a seeded address that is covered by a clean one is still reported', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          history.pushState(null, '', '/?q=731.19')
          history.pushState(null, '', '/')
        })
        expect(page.url()).toBe(E2E_ORIGIN)
        const found = await guard.problems()
        expect(has(found, 'url')).toBe(true)
        expect(has(found, 'seed')).toBe(true)
      })

      test('G43 a bad history state that is covered by a clean one is still reported', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
          history.replaceState(null, '')
        })
        expect(await page.evaluate(() => history.state as unknown)).toBeNull()
        expect(has(await guard.problems(), 'history-state')).toBe(true)
      })

      test('G44 a window the app opens is watched too', async ({ page, guard }) => {
        await page.goto('/')
        const [popup] = await Promise.all([
          page.waitForEvent('popup'),
          page.evaluate(() => {
            open('/')
          }),
        ])
        await popup.waitForLoadState()
        await popup.evaluate(() => {
          window.name = 'k'
          console.error('x')
        })
        const found = await guard.problems()
        expect(has(found, 'storage-window-name')).toBe(true)
        expect(has(found, 'console')).toBe(true)
      })

      test('G45 a second page of the context is watched too', async ({ page, guard, context }) => {
        await page.goto('/')
        const second = await context.newPage()
        await second.goto('/')
        await second.evaluate(() => {
          console.warn('x')
          history.pushState({ app: true, screen: 'start', load: 'abcdefgh', cash: 1 }, '')
        })
        const found = await guard.problems()
        expect(has(found, 'console')).toBe(true)
        expect(has(found, 'history-state')).toBe(true)
      })

      test('G46 checks that need no headers still run when the window closes at once', async ({
        page,
        guard,
        browserName,
      }) => {
        test.fail(browserName === 'webkit', 'the window closes before the request is seen')
        await page.goto('/')
        await page.evaluate(() => {
          const opened = open('https://other.invalid/SEED-LABEL-KQ7')
          opened?.close()
        })
        await expect.poll(async () => has(await guard.problems(), 'seed')).toBe(true)
      })

      test('PS-19 loading /?x=1#y strips the inbound query and hash on boot so location.href ends in /', async ({
        page,
      }) => {
        await page.goto('/?x=1#y')
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect.poll(() => page.evaluate(() => location.href)).toMatch(/\/$/)
        expect(await page.evaluate(() => ({ search: location.search, hash: location.hash }))).toEqual({
          search: '',
          hash: '',
        })
      })

      test('PS-06 console.log/info fail the guard and message.args() objects are scanned for seeds', async ({
        page,
        guard,
      }) => {
        await page.goto('/')
        await page.evaluate(() => {
          console.info('plain info')
          console.log({ cash: 73119 })
        })
        await expect.poll(async () => has(await guard.problems(), 'seed')).toBe(true)
        const found = await guard.problems()
        expect(found.some((entry) => entry.startsWith('console: info:'))).toBe(true)
        expect(found.some((entry) => entry.startsWith('console: log:'))).toBe(true)
      })

      test('PS-06 state.load requires 16 lowercase hex chars and seedSearchForms matches integer cents base64/hex and uppercase hex', async ({
        page,
        guard,
      }) => {
        await page.goto('/')
        await page.evaluate(() => history.pushState({ app: true, screen: 'start', load: 'abcdefgh' }, ''))
        expect(has(await guard.problems(), 'history-state')).toBe(true)
        const samples = [
          Buffer.from(JSON.stringify({ cash: 73119 })).toString('base64'),
          Buffer.from('73119').toString('base64'),
          Buffer.from('73119').toString('hex'),
          Buffer.from('73119').toString('hex').toUpperCase(),
          Buffer.from('SEED-LABEL-KQ7').toString('hex').toUpperCase(),
        ]
        for (const sample of samples) {
          expect(seedFormsIn(sample).length, sample).toBeGreaterThan(0)
        }
      })

      test('PS-19b storage reads and throwing attempts are observed on default tests', async ({ page, guard }) => {
        await page.goto('/')
        await page.evaluate(() => {
          void localStorage.getItem('plan_vault_v1')
        })
        await expect.poll(async () => has(await guard.problems(), 'storage-read')).toBe(true)
        expect(
          guard.storageOps().some((op) => op.area === 'local' && op.method === 'getItem' && op.key === 'plan_vault_v1'),
        ).toBe(true)
      })
    })

    test.describe('allowEncryptedSave self-tests', () => {
      test.use({ autoCheck: false, allowEncryptedSave: true })
      test.beforeEach(({ a11y }) => a11y.notApplicable('guard self-test'))

      test('ES1 permits only opaque plan_vault_v1 and still catches extra keys, sessionStorage, clear, and plaintext seeds', async ({
        page,
        guard,
      }) => {
        await page.goto('/')
        await page.evaluate(() => {
          localStorage.setItem(
            'plan_vault_v1',
            JSON.stringify({ v: 1, s: 'AAAAAAAAAAAAAAAAAAAAAA', i: 'AAAAAAAAAAAAAAAA', c: 'AAAAAAAAAAAAAAAAAAAAAA' }),
          )
        })
        expect(await guard.problems()).toEqual([])

        // Plaintext seed inside plan_vault_v1 MUST still fail seed check.
        await page.evaluate(() => {
          localStorage.setItem('plan_vault_v1', JSON.stringify({ v: 1, leak: 'SEED-LABEL-KQ7' }))
        })
        expect(has(await guard.problems(), 'seed')).toBe(true)

        // Any second key in localStorage MUST fail storage-local.
        await page.evaluate(() => {
          localStorage.setItem('other_key', 'x')
        })
        expect(has(await guard.problems(), 'storage-local')).toBe(true)

        // Any sessionStorage access MUST fail storage-session.
        await page.evaluate(() => {
          sessionStorage.setItem('s', 'x')
        })
        expect(has(await guard.problems(), 'storage-session')).toBe(true)

        // localStorage.clear() MUST fail storage-clear.
        await page.evaluate(() => {
          localStorage.clear()
        })
        expect(has(await guard.problems(), 'storage-clear')).toBe(true)
      })
    })
  })
}

// --- privacy-audit ---

const FIXED_CLOCK = new Date('2026-12-01T12:00:00')

const RELOAD_LINE = 'We keep your plan in this tab unless you choose to save an encrypted copy on your own device.'

const CLEAR_REACH =
  'Printed copies, pages waiting in a printer queue, downloads, browser history and any encrypted copy you chose to save on your own device are separate from this tab. Clearing this tab does not remove them.'

const BEFORE_LINK = 'Before I open this link: print or copy my work. This page can lose it while I am away.'

const CA_APPLY = california.links.find((link) => link.id === 'benefitscal')?.url ?? ''

// The browser writes an address that is a bare origin with a closing slash, so a request to it is read as `href`.
const CA_APPLY_HREF = new URL(CA_APPLY).href

const CA_PLACE = 'California · CalFresh'

const CA_ZIP = '94401'

const privacyAudit_target = process.env['PRIVACY_AUDIT_URL'] === undefined ? 'export' : 'live'

/** Screens of the closed list whose tickets are deferred: none left once ticket 20 builds card-guide and bank. */
const DEFERRED_SCREENS: string[] = []

type Field = ReturnType<Page['locator']>

const privacyAudit_heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

const foot = (page: Page) => page.locator('footer')

/** Every amount and text value this file types goes through here, so a value that is not a seed is named. */
async function typeSeed(field: Field, value: string): Promise<void> {
  expect(
    seeds.some((seed) => seed.typed === value),
    `${value} is not the typed form of a seed in e2e/seeds.ts`,
  ).toBe(true)
  await field.fill(value)
}

async function privacyAudit_openEnter(page: Page): Promise<void> {
  await page.goto('/')
  await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
  await openFromStart(page)
  await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeFocused()
}

async function typeCashAndCard(page: Page): Promise<void> {
  await ensureCheck(page, 'chk-cash')
  await typeSeed(amountIn(page, 'Cash'), '731.19')
  await ensureCheck(page, 'chk-card')
  await typeSeed(amountIn(page, 'Money on my release card'), '268.43')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
}

async function review(page: Page): Promise<void> {
  await press(page, 'See my spending plan')
  await expectPicture(page)
}

/** The text a person or a screen reader meets: the text of the page, the `aria-label` and `title` of every element and the
 *  title of the document. With `boxes`, the value of every box too. With `skipCard`, the live tally aside is left out. */
async function pageText(page: Page, options: { boxes: boolean; skipCard: boolean }): Promise<string> {
  return page.evaluate((chosen) => {
    const root = document.body.cloneNode(true)
    if (!(root instanceof HTMLElement)) return ''
    if (chosen.skipCard) {
      root.querySelector('aside[aria-label="Live available money tally"]')?.remove()
    }
    const attributes = [...root.querySelectorAll('[aria-label], [title]')].flatMap((element) => [
      element.getAttribute('aria-label') ?? '',
      element.getAttribute('title') ?? '',
    ])
    const values = chosen.boxes
      ? [...document.querySelectorAll('input, textarea, select')].map((element) =>
          element instanceof HTMLInputElement ||
          element instanceof HTMLTextAreaElement ||
          element instanceof HTMLSelectElement
            ? element.value
            : '',
        )
      : []
    return [root.textContent ?? '', ...attributes, ...values, document.title].join('\n')
  }, options)
}

const seedsIn = (text: string): string[] => seeds.filter((seed) => text.includes(seed.typed)).map((seed) => seed.typed)

/** The typed value of each seed that the text of the page, its attributes, its boxes or its title holds, in file order. */
const seedsOnPage = async (page: Page): Promise<string[]> =>
  seedsIn(await pageText(page, { boxes: true, skipCard: false }))

/** The same, without the boxes, so a value typed into a box does not count. */
const seedsInText = async (page: Page, skipCard = false): Promise<string[]> =>
  seedsIn(await pageText(page, { boxes: false, skipCard }))

async function browserIdentity(page: Page): Promise<string> {
  return page.evaluate(() => {
    const brandsOf = JSON.stringify(Reflect.get(Object(Reflect.get(navigator, 'userAgentData')), 'brands') ?? [])
    return JSON.stringify({
      userAgent: navigator.userAgent,
      appVersion: navigator.appVersion,
      language: navigator.language,
      languages: navigator.languages,
      brands: brandsOf,
    })
  })
}

/** Presses an outside link and returns what the one request and the new tab showed. */
async function handoff(page: Page, address: string) {
  const context = page.context()
  const seen: { url: string; method: string; referer: string | undefined }[] = []
  const pending: Promise<void>[] = []
  context.on('request', (request) => {
    if (request.url().split('?')[0] !== new URL(address).href.split('?')[0]) return
    pending.push(
      request.allHeaders().then((headers) => {
        seen.push({ url: request.url(), method: request.method(), referer: headers['referer'] })
      }),
    )
  })
  const opened = context.waitForEvent('page')
  await page.locator('main').locator(`a[href="${address}"]`).first().click()
  const popup = await opened
  await expect.poll(() => seen.length).toBeGreaterThan(0)
  await Promise.all(pending)
  const opener = await popup.evaluate(() => window.opener as unknown)
  await popup.close()
  await page.bringToFront()
  return { seen, opener }
}

async function writeEvidence(page: Page, audit: Audit, browserName: string, origin: string): Promise<void> {
  mkdirSync('artifacts/privacy-audit', { recursive: true })
  const record = {
    target: privacyAudit_target,
    browser: browserName,
    origin,
    buildCommit: await page.locator('meta[name="build-commit"]').getAttribute('content'),
    time: new Date().toISOString(),
    screens: audit.screens,
    typed: [...new Set(audit.typed)].toSorted(),
    requestCount: audit.requests.length,
    requests: audit.requests,
    modelHostAttempts: audit.attempts,
  }
  writeFileSync(`artifacts/privacy-audit/${privacyAudit_target}-${browserName}.json`, JSON.stringify(record, null, 2))
}

/** The next write to document.title throws once. The title effect then throws inside the boundary. */
const armTitleThrow = (page: Page) =>
  page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
    let armed = true
    Object.defineProperty(document, 'title', {
      configurable: true,
      get: () => String(original?.get?.call(document)),
      set: (value: string) => {
        if (armed) {
          armed = false
          throw new Error('planted title failure')
        }
        original?.set?.call(document, value)
      },
    })
  })

/** The pagehide and the restoring pageshow of a page that is shown again from the browser's stored copy. */
const leaveAndReturn = (page: Page) =>
  page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })

/** Start, the food chooser, California, the ZIP box typed, and the card it shows. */
async function openCaliforniaWithZip(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await expect(privacyAudit_heading(page, 'Help with essentials.')).toBeFocused()
  await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
  await press(page, CA_PLACE)
  await expect(privacyAudit_heading(page, 'Start food assistance.')).toBeFocused()
  await typeSeed(page.getByLabel('ZIP code', { exact: true }), CA_ZIP)
  await press(page, 'Show the ways to apply')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true })).toBeVisible()
}

/** Every place a typed ZIP could be, read from the page. Each value is text, so one search covers it. */
async function placesOfTheZip(page: Page): Promise<Record<string, string>> {
  return page.evaluate(async () => {
    let databases = '[]'
    if ('databases' in indexedDB) databases = JSON.stringify(await indexedDB.databases())
    return {
      href: location.href,
      state: JSON.stringify(history.state),
      title: document.title,
      cookie: document.cookie,
      local: JSON.stringify(Object.entries(localStorage)),
      session: JSON.stringify(Object.entries(sessionStorage)),
      databases,
    }
  })
}

test.describe('privacy-audit @live-audit', () => {
  test.beforeEach(async ({ page, a11y }) => {
    a11y.notApplicable('the accessibility suite and privacy-guard check these states')
    await page.clock.setFixedTime(FIXED_CLOCK)
    await page.addInitScript(() => {
      window.print = () => undefined
    })
  })

  test('K1 the model hosts are the eight of the ticket, in order', () => {
    expect([...MODEL_HOSTS]).toEqual([
      'api.openai.com',
      'api.anthropic.com',
      'generativelanguage.googleapis.com',
      'api.mistral.ai',
      'api.cohere.com',
      'api.groq.com',
      'openrouter.ai',
      'api-inference.huggingface.co',
    ])
  })

  test('U1 a browser build number holds no seed form, and one that does would be seen', async ({ page }) => {
    await page.goto('/')
    expect(seedFormsIn(await browserIdentity(page))).toEqual([])
    expect(seedFormsIn('Chrome/147.0.11361.5').length).toBeGreaterThan(0)
  })

  test('W1 a typed value that is not a seed is named, and every seed is untyped', async ({ page }) => {
    const audit = await watchAudit(page)
    await privacyAudit_openEnter(page)
    await ensureCheck(page, 'chk-cash')
    await amountIn(page, 'Cash').fill('12345')
    await expect.poll(() => audit.unknownTyped(), { timeout: 5_000 }).toEqual(['12345'])
    expect(audit.untypedSeeds()).toHaveLength(seeds.length)
  })

  test('W2 a run that opens only Enter names every other screen as missing', async ({ page }) => {
    const audit = await watchAudit(page)
    await privacyAudit_openEnter(page)
    await expect
      .poll(() => audit.missingScreens(), { timeout: 5_000 })
      .toEqual(SCREEN_IDS.filter((id) => id !== 'start' && id !== 'enter'))
  })

  test('J7 a seed typed into a money box shows an error and no message holds it', async ({ page, guard }) => {
    const audit = await watchAudit(page)
    await privacyAudit_openEnter(page)
    await ensureCheck(page, 'chk-cash')
    await typeSeed(amountIn(page, 'Cash'), 'SEED-LABEL-KQ7')
    await press(page, 'See my spending plan')
    await expect(page.getByText(/^\d+ things? to fix\. Nothing is kept yet\.$/)).toBeVisible()
    expect(await seedsInText(page, true)).toEqual([])
    expect(await guard.problems()).toEqual([])
    expect(audit.attempts).toEqual([])
  })

  test.describe('the leave rules and the draft slot', () => {
    test('D1 unreviewed typing survives Back and Forward', async ({ page }) => {
      await privacyAudit_openEnter(page)
      await typeCashAndCard(page)
      await page.goBack()
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      await page.goForward()
      await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeVisible()
      await expect(amountIn(page, 'Cash')).toHaveValue('731.19')
      await expect(amountIn(page, 'Money on my release card')).toHaveValue('268.43')
      await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
    })

    test('D2 a reload does not ask about an unreviewed draft and does ask about reviewed work', async ({ page }) => {
      const dialogs: string[] = []
      page.on('dialog', (dialog) => {
        dialogs.push(dialog.type())
        void dialog.accept()
      })
      await privacyAudit_openEnter(page)
      await typeCashAndCard(page)
      await page.reload()
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      expect(dialogs).toEqual([])
      await openFromStart(page)
      await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeFocused()
      await ensureCheck(page, 'chk-cash')
      await expect(amountIn(page, 'Cash')).toHaveValue('')
      await typeCashAndCard(page)
      await review(page)
      await page.reload()
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      expect(dialogs).toEqual(['beforeunload'])
    })

    test('D3 pagehide and a restoring pageshow drop the session and the draft', async ({ page }) => {
      await privacyAudit_openEnter(page)
      await typeCashAndCard(page)
      await review(page)
      await press(page, 'Update my plan')
      await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
      await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeFocused()
      await ensureCheck(page, 'chk-cash')
      await typeSeed(amountIn(page, 'Cash'), '417.07')
      await leaveAndReturn(page)
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      await expect(page.getByRole('button', { name: /^See my spending plan/ })).toHaveCount(0)
      expect(await seedsOnPage(page)).toEqual([])
      await openFromStart(page)
      await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeFocused()
      await ensureCheck(page, 'chk-cash')
      await ensureCheck(page, 'chk-card')
      await expect(amountIn(page, 'Cash')).toHaveValue('')
      await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
    })

    test('D4 an accepted Clear my work drops the draft', async ({ page }) => {
      await privacyAudit_openEnter(page)
      await typeCashAndCard(page)
      await review(page)
      await press(page, 'Update my plan')
      await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
      await ensureCheck(page, 'chk-cash')
      await typeSeed(amountIn(page, 'Cash'), '417.07')
      await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
      await press(page, 'Clear my work now')
      await expect(privacyAudit_heading(page, 'No work is held on this page')).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
      await press(page, 'Back to start')
      await openFromStart(page)
      await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeFocused()
      await ensureCheck(page, 'chk-cash')
      await ensureCheck(page, 'chk-card')
      await expect(amountIn(page, 'Cash')).toHaveValue('')
      await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
    })

    // D5 is deferred with ticket 20: the screen `Check release-card terms` and its field `My question for my card company`
    // do not exist. D5b proves the same leave rule for the one other holder of typed lines that is built, Continue my work.
    test('D5b typed lines on Continue my work are dropped by the same leave rule', async ({ page }) => {
      await page.goto('/')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      await press(page, 'Open a saved plan')
      await expect(privacyAudit_heading(page, 'Continue my work')).toBeFocused()
      await typeSeed(amountIn(page, 'Line 4: Cash'), '905.31')
      await leaveAndReturn(page)
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
      await press(page, 'Open a saved plan')
      await expect(privacyAudit_heading(page, 'Continue my work')).toBeFocused()
      await expect(amountIn(page, 'Line 4: Cash')).toHaveValue('')
    })
  })

  test.describe('more holders of typed text', () => {
    test('D6 a typed note on Record what happened is dropped by the same leave rule', async ({ page }) => {
      await privacyAudit_openEnter(page)
      await typeCashAndCard(page)
      await review(page)
      await press(page, 'Record what happened')
      await expect(privacyAudit_heading(page, 'Record what happened')).toBeFocused()
      const choose = (legend: string, label: string) =>
        page
          .getByRole('radiogroup', { name: legend, exact: true })
          .getByRole('radio', { name: label, exact: true })
          .check()
      await choose('What is this about?', 'Applying for help from an agency')
      await choose('Which place?', 'Somewhere else')
      await choose('How did I do it?', "Find my state's agency")
      await typeSeed(page.getByLabel('Note (optional)', { exact: true }), 'SEED-NOTE-W9')
      expect(await seedsOnPage(page)).toEqual(['SEED-NOTE-W9'])
      await leaveAndReturn(page)
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
    })

    test('D7 a typed ZIP code is dropped by the same leave rule', async ({ page }) => {
      await page.goto('/')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await press(page, CA_PLACE)
      await expect(privacyAudit_heading(page, 'Start food assistance.')).toBeFocused()
      await typeSeed(page.getByLabel('ZIP code', { exact: true }), CA_ZIP)
      expect(await seedsOnPage(page)).toEqual([CA_ZIP])
      await leaveAndReturn(page)
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await press(page, CA_PLACE)
      await expect(page.getByLabel('ZIP code', { exact: true })).toHaveValue('')
    })
  })

  test('W3 a write that is undone within one tick is still seen', async ({ page }) => {
    const audit = await watchAudit(page)
    await page.goto('/')
    await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
    await page.evaluate(async () => {
      const kept = document.title
      document.title = '731.19'
      document.title = kept
      sessionStorage.setItem('k', '731.19')
      sessionStorage.removeItem('k')
      localStorage.setItem('k', '731.19')
      localStorage.removeItem('k')
      document.cookie = 'k=731.19'
      document.cookie = 'k=; Max-Age=0'
      window.name = '731.19'
      window.name = ''
      await new Promise<void>((done) => {
        const request = indexedDB.open('731.19')
        request.addEventListener('success', () => {
          request.result.close()
          indexedDB.deleteDatabase('731.19').addEventListener('success', () => done())
        })
        request.addEventListener('error', () => done())
      })
      await caches.open('731.19')
      await caches.delete('731.19')
    })
    for (const surface of ['title', 'storage', 'cookie', 'window.name', 'indexedDB', 'cache']) {
      await expect
        .poll(() => audit.writes.some((write) => write.startsWith(`${surface}: `) && write.includes('731.19')), {
          message: `${surface} write seen`,
          timeout: 5_000,
        })
        .toBe(true)
    }
    expect(seedFormsIn(audit.writes.join('\n')).length).toBeGreaterThan(0)
  })

  test.describe('a typed ZIP code', () => {
    test('ZS1 is in no address, state, title, cookie, storage, message or request', async ({ page, guard }) => {
      const audit = await watchAudit(page)
      const messages: string[] = []
      page.on('console', (message) => messages.push(message.text()))
      await page.goto('/')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      await openCaliforniaWithZip(page)
      const places = await placesOfTheZip(page)
      expect(places['href']).toBe(new URL(page.url()).origin + '/')
      for (const [name, value] of Object.entries(places)) expect(value, name).not.toContain(CA_ZIP)
      expect(places['local']).toBe('[]')
      expect(places['session']).toBe('[]')
      expect(messages.join('\n')).not.toContain(CA_ZIP)
      for (const request of audit.requests) {
        expect(request.url, request.url).not.toContain(CA_ZIP)
        expect(new URL(request.url).search, request.url).toBe('')
      }
      expect(await guard.problems()).toEqual([])
    })

    test('ZS2 is on no sheet, no copy text and no PDF of the county card', async ({ page, browserName }) => {
      await page.goto('/')
      await openCaliforniaWithZip(page)
      await press(page, 'Print this route card')
      await expect(
        privacyAudit_heading(page, 'Food assistance route: San Mateo County, California · CalFresh'),
      ).toBeFocused()
      expect((await page.locator('main').textContent()) ?? '').not.toContain(CA_ZIP)
      expect((await page.locator('[data-sheet-strip]').locator('..').textContent()) ?? '').not.toContain(CA_ZIP)
      // The county card has no copy-by-hand text: a route sheet has no section that is copied by hand.
      await expect(page.getByRole('button', { name: 'Copy by hand instead', exact: true })).toHaveCount(0)
      if (browserName === 'chromium') {
        const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
        const text = privacyAudit_squash(pdfPageTexts(pdf).join(' '))
        expect(text.length).toBeGreaterThan(0)
        expect(text).not.toContain(CA_ZIP)
      }
    })

    test('ZS3 is gone after Clear my work, and it arms no leave-page prompt', async ({ page, guard }) => {
      const dialogs: string[] = []
      page.on('dialog', (dialog) => {
        dialogs.push(dialog.type())
        void dialog.accept()
      })
      await page.goto('/')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      await openCaliforniaWithZip(page)
      await page.reload()
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      expect(dialogs).toEqual([])
      await openFromStart(page)
      await typeCashAndCard(page)
      await review(page)
      await press(page, 'All topics')
      await openCaliforniaWithZip(page)
      await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
      await press(page, 'Clear my work now')
      await expect(privacyAudit_heading(page, 'No work is held on this page')).toBeFocused()
      await press(page, 'Back to start')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await press(page, CA_PLACE)
      await expect(page.getByLabel('ZIP code', { exact: true })).toHaveValue('')
      const places = await placesOfTheZip(page)
      for (const [name, value] of Object.entries(places)) expect(value, name).not.toContain(CA_ZIP)
      expect(await guard.problems()).toEqual([])
    })

    test('ZS4 is in no record of the register', () => {
      // The page body is not searched for the ZIP, because a county's own text may hold five digits that equal it.
      // No record holds it, so a hit anywhere else is the typed ZIP.
      expect(JSON.stringify(register).includes(CA_ZIP)).toBe(false)
      expect(JSON.stringify(california).includes(CA_ZIP)).toBe(false)
    })
  })

  test('J1 the seeded journey over every built screen, then the steps that leave and reload', async ({
    page,
    guard,
    baseURL,
    browserName,
  }) => {
    test.setTimeout(180_000)
    const audit = await watchAudit(page)
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    const origin = `${new URL(baseURL ?? E2E_BASE_URL).origin}/`

    await seededJourney(page, guard, { check: async () => undefined }, origin)

    await guard.step('the journey left work in memory', async () => {
      await expect(foot(page).getByRole('button', { name: 'Clear my work', exact: true })).toBeVisible()
    })

    await guard.step('clear the work', async () => {
      await foot(page).getByRole('button', { name: 'Clear my work', exact: true }).click()
      await expect(privacyAudit_heading(page, 'Clear my work')).toBeFocused()
      await press(page, 'Clear my work now')
      await expect(privacyAudit_heading(page, 'No work is held on this page')).toBeFocused()
      await expect(page.getByText(CLEAR_REACH)).toBeVisible()
      expect(await seedsOnPage(page)).toEqual([])
      await expect(foot(page).getByRole('button', { name: 'Clear my work', exact: true })).toHaveCount(0)
      await press(page, 'Back to start')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      // Visit examples cleanly while empty so the screen is audited and holds no seeds.
      await press(page, 'Try an example')
      await expect(privacyAudit_heading(page, 'Try a fictional example')).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
      await press(page, 'Back to start')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      // Card bill, release-card guide, and Continue open empty after Clear.
      await privacyAudit_openCardBill(page)
      expect(await seedsOnPage(page)).toEqual([])
      await press(page, 'All topics')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      await page.locator('main nav[aria-label="Choose a topic"] button').first().click()
      expect(await seedsOnPage(page)).toEqual([])
      await page.locator('main summary', { hasText: 'Questions to ask & printable sheet' }).click()
      await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
        'How can I get my entire remaining balance without issuer fees?',
      )
      await press(page, 'All topics')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      await press(page, 'Open a saved plan')
      await expect(privacyAudit_heading(page, 'Continue my work')).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
      await press(page, 'Back to start')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
    })

    await guard.step('open About and limits', async () => {
      await foot(page).getByRole('button', { name: 'About and limits', exact: true }).click()
      await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog', { name: 'About and limits', exact: true })).toBeHidden()
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
    })

    await guard.step('type seeded work again', async () => {
      await privacyAudit_openEnter(page)
      await typeCashAndCard(page)
      await review(page)
    })

    await guard.step('an unexpected error keeps the session', async () => {
      await armTitleThrow(page)
      await press(page, 'Update from today')
      await expect(privacyAudit_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
      await expect(page.getByText('Your work is still in this tab.')).toBeVisible()
      expect(seedFormsIn(await page.title())).toEqual([])
      await press(page, 'Go back to Start')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
      await expect(page.getByRole('button', { name: /^See my spending plan/ })).toBeVisible()
    })

    await guard.step('Try an example blocks replacement while work is held', async () => {
      await press(page, 'Try an example')
      await expect(privacyAudit_heading(page, 'Try a fictional example')).toBeFocused()
      await expect(
        page.getByText('Loading an example replaces the work on this page. Clear my work first.'),
      ).toBeVisible()
      expect(await seedsOnPage(page)).toEqual([])
      await press(page, 'Back to start')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
    })

    await guard.step('the credit section, with work held, holds and sends nothing', async () => {
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
      await expect(privacyAudit_heading(page, 'Credit & identity.')).toBeFocused()
      await press(page, 'Get my free credit reports')
      await expect(
        page.getByRole('heading', { level: 2, name: 'Use the one official site', exact: true }),
      ).toBeFocused()
      expect(await seedsOnPage(page)).toEqual([])
      expect(page.url()).toBe(origin)
      await page.getByRole('button', { name: /Change my answer$/ }).click()
      await expect(privacyAudit_heading(page, 'Credit & identity.')).toBeFocused()
      await press(page, 'All topics')
      await expect(privacyAudit_heading(page, START_HEADING)).toBeFocused()
    })

    let handed: Awaited<ReturnType<typeof handoff>> | undefined
    await guard.step('open an outside link from seeded work', async () => {
      await openCaliforniaWithZip(page)
      const link = page.locator('main').locator(`a[href="${CA_APPLY}"]`).first()
      await expect(link.locator('xpath=preceding-sibling::p[1]')).toHaveText(BEFORE_LINK)
      await expect(link.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
      await expect(link).toHaveAttribute('target', '_blank')
      expect(((await link.getAttribute('rel')) ?? '').split(/\s+/).toSorted()).toEqual(['noopener', 'noreferrer'])
      handed = await handoff(page, CA_APPLY)
      await expect(privacyAudit_heading(page, 'Start food assistance.')).toBeVisible()
    })
    expect(handed?.seen).toHaveLength(1)
    expect(handed?.seen[0]?.url).toBe(CA_APPLY_HREF)
    expect(handed?.seen[0]?.method).toBe('GET')
    expect(handed?.seen[0]?.referer).toBeUndefined()
    expect(handed?.opener).toBeNull()

    await guard.step('no record was made', async () => {
      await press(page, 'Record what happened')
      await expect(privacyAudit_heading(page, 'Record what happened')).toBeFocused()
      await expect(page.getByText('None yet.', { exact: true })).toBeVisible()
    })

    const before = dialogs.length
    await guard.step('reload with work in memory', async () => {
      await page.reload()
      await expect(privacyAudit_heading(page, START_HEADING)).toBeVisible()
      await expect(page.getByText(RELOAD_LINE)).toBeVisible()
      await expect(page.getByRole('button', { name: /^See my spending plan/ })).toHaveCount(0)
      expect(page.url()).toBe(origin)
      const state = await page.evaluate(() => history.state as unknown)
      expect(state).toEqual({ app: true, screen: 'start', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
      await openFromStart(page)
      await expect(privacyAudit_heading(page, ENTER_HEADING)).toBeFocused()
      await ensureCheck(page, 'chk-cash')
      await expect(amountIn(page, 'Cash')).toHaveValue('')
      expect(await seedsOnPage(page)).toEqual([])
    })
    expect(dialogs.slice(before)).toEqual(['beforeunload'])

    expect(await guard.problems()).toEqual([])
    expect(audit.attempts, 'a model host was reached').toEqual([])
    expect(
      audit.missingScreens(),
      'a screen of the closed list was never visited. Only the deferred ones may be missing',
    ).toEqual(DEFERRED_SCREENS)
    expect(seedFormsIn(audit.writes.join('\n')), 'a seed in a write to a title, storage, cookie or name').toEqual([])
    expect(audit.unknownTyped(), 'a typed value that is not a seed').toEqual([])
    expect(audit.untypedSeeds(), 'a seed that was never typed').toEqual([])
    for (const request of audit.requests) {
      expect(request.method, request.url).toBe('GET')
      const address = new URL(request.url)
      if (address.origin === new URL(origin).origin) expect(address.search, request.url).toBe('')
    }
    expect(
      audit.requests.filter((request) => new URL(request.url).origin !== new URL(origin).origin),
      'J4: the only request outside the site',
    ).toEqual([{ method: 'GET', url: CA_APPLY_HREF }])

    await writeEvidence(page, audit, browserName, origin)
    const written: unknown = JSON.parse(
      readFileSync(`artifacts/privacy-audit/${privacyAudit_target}-${browserName}.json`, 'utf8'),
    )
    expect(Object.keys(Object(written))).toEqual([
      'target',
      'browser',
      'origin',
      'buildCommit',
      'time',
      'screens',
      'typed',
      'requestCount',
      'requests',
      'modelHostAttempts',
    ])
    expect(Reflect.get(Object(written), 'screens')).toEqual(audit.screens)
    expect(audit.screens).toHaveLength(SCREEN_IDS.length - DEFERRED_SCREENS.length)
    expect(Reflect.get(Object(written), 'modelHostAttempts')).toEqual([])
    const listed: unknown = Reflect.get(Object(written), 'requests')
    expect(Reflect.get(Object(written), 'requestCount')).toBe(Array.isArray(listed) ? listed.length : -1)
  })
})

// --- pen-host ---

const penHost_target: Target = process.env['PRIVACY_AUDIT_URL'] === undefined ? 'export' : 'live'

const requestLog: { method: string; url: string; status: number }[] = []

const responses = new Map<string, Fetched>()

const assetResponses: { path: string; res: Fetched }[] = []

const servers = new Set<string>()

let requestCount = 0

function headersMap(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {}
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value
  })
  return out
}

async function sendOnce(url: string, init: RequestInit = {}, logLabel?: string): Promise<Fetched> {
  requestCount += 1
  if (penHost_target === 'live' && requestCount > MAX_LIVE_REQUESTS) {
    throw new Error(`pen-host: live request budget exceeded (${MAX_LIVE_REQUESTS})`)
  }
  if (penHost_target === 'live' && requestCount > 1) {
    await new Promise((resolve) => setTimeout(resolve, LIVE_GAP_MS))
  }
  const method = (init.method ?? 'GET').toUpperCase()
  const res = await fetch(url, { ...init, method, redirect: 'manual', credentials: 'omit' })
  const body = method === 'HEAD' ? '' : await res.text()
  const headers = headersMap(res.headers)
  if (headers['server'] !== undefined) servers.add(headers['server'])
  requestLog.push({ method, url: logLabel ?? url, status: res.status })
  return { url, status: res.status, headers, body }
}

function readTls(host: string): Promise<TlsFacts> {
  return new Promise((resolve, reject) => {
    const socket = tlsConnect({ host, port: 443, servername: host, rejectUnauthorized: false }, () => {
      const cert = socket.getPeerCertificate()
      const san = typeof cert.subjectaltname === 'string' ? cert.subjectaltname : ''
      const names = san
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.startsWith('DNS:'))
        .map((part) => part.slice(4))
      if (typeof cert.subject?.CN === 'string') names.push(cert.subject.CN)
      const validToMs = Date.parse(cert.valid_to ?? '')
      const facts: TlsFacts = {
        protocol: socket.getProtocol(),
        authorized: socket.authorized,
        validToMs: Number.isNaN(validToMs) ? 0 : validToMs,
        names,
      }
      socket.end()
      resolve(facts)
    })
    socket.on('error', reject)
  })
}

const committedVercelJson = readFileSync('public/vercel.json', 'utf8')

type BuiltExport = { outHtml: string; expectedCommit: string; firstAssets: string[]; assetNames: string[] }

let cachedExport: BuiltExport | null = null

function builtExport(): BuiltExport {
  if (cachedExport === null) {
    const outHtml = readFileSync('out/index.html', 'utf8')
    cachedExport = {
      outHtml,
      expectedCommit: buildCommitOf(outHtml) ?? '',
      firstAssets: firstLoadAssets(outHtml),
      assetNames: readdirSync('out/assets'),
    }
  }
  return cachedExport
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

test.describe('pen-host @pen-live', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeEach(({ a11y, browserName }) => {
    a11y.notApplicable('the host rows inspect HTTP responses and read no screen')
    test.skip(browserName !== 'chromium', 'host checks run once in Chromium')
  })

  test.afterAll(({ browserName }) => {
    if (browserName !== 'chromium' || requestLog.length === 0) return
    mkdirSync('artifacts/pen-test', { recursive: true })
    writeFileSync(
      `artifacts/pen-test/host-requests-${penHost_target}.json`,
      JSON.stringify(
        { penHost_target, count: requestLog.length, servers: [...servers], requests: requestLog },
        null,
        2,
      ),
    )
  })

  test('H1 GET / serves exact headers, policy, build-commit and no cookie or version leak', async ({ baseURL }) => {
    const origin = baseURL ?? E2E_BASE_URL
    const doc = await sendOnce(`${origin}/`)
    responses.set('/', doc)
    expect(documentProblems(doc, builtExport().expectedCommit)).toEqual([])
    expect(policyHeaderProblems(doc)).toEqual([])
    expect(commonProblems(doc)).toEqual([])
  })

  test('H2 GET first-load assets carry exact headers, MIME types and no cookie', async ({ baseURL }) => {
    const origin = baseURL ?? E2E_BASE_URL
    assetResponses.length = 0
    for (const asset of builtExport().firstAssets) {
      const res = await sendOnce(`${origin}${asset}`)
      assetResponses.push({ path: asset, res })
      expect(assetProblems(res), asset).toEqual([])
      expect(commonProblems(res), asset).toEqual([])
      const ct = (res.headers['content-type'] ?? '').toLowerCase()
      if (asset.endsWith('.js')) expect(ct, asset).toMatch(/^(text|application)\/javascript/)
      if (asset.endsWith('.css')) expect(ct, asset).toMatch(/^text\/css/)
    }
  })

  test('H3 GET /no-such-page-pen-test returns static 404 with headers and does not reflect the path', async ({
    baseURL,
  }) => {
    const origin = baseURL ?? E2E_BASE_URL
    const res = await sendOnce(`${origin}/no-such-page-pen-test`)
    responses.set('/no-such-page-pen-test', res)
    expect(notFoundProblems(res)).toEqual([])
    expect(commonProblems(res)).toEqual([])
    expect(res.body).not.toContain('no-such-page-pen-test')
  })

  test('H4 GET eight odd paths returns no 5xx, no off-origin redirect, no reflection and clean headers', async ({
    baseURL,
  }) => {
    const origin = baseURL ?? E2E_BASE_URL
    for (const path of ODD_PATHS) {
      const res = await sendOnce(`${origin}${path}`)
      expect(oddPathProblems(path, res, origin), path).toEqual([])
    }
  })

  test('H5 GET sensitive paths and script .map path all return 404 with no sensitive content', async ({ baseURL }) => {
    const origin = baseURL ?? E2E_BASE_URL
    const firstScript = builtExport().firstAssets.find((a) => a.endsWith('.js'))
    const paths = [...SENSITIVE_PATHS, ...(firstScript === undefined ? [] : [`${firstScript}.map`])]
    for (const path of paths) {
      const res = await sendOnce(`${origin}${path}`)
      expect(sensitivePathProblems(path, res), path).toEqual([])
    }
  })

  test('H6 GET /vercel.json and /VERCEL.JSON are blocked on export and match committed policy if served live', async ({
    baseURL,
  }) => {
    const origin = baseURL ?? E2E_BASE_URL
    const lower = await sendOnce(`${origin}/vercel.json`)
    const upper = await sendOnce(`${origin}/VERCEL.JSON`)
    if (penHost_target === 'export') {
      expect(lower.status).toBe(404)
      expect(upper.status).toBe(404)
    }
    expect(vercelJsonProblems(lower, committedVercelJson)).toEqual([])
    expect(vercelJsonProblems(upper, committedVercelJson)).toEqual([])
  })

  test('H7 GET /assets/ and /assets do not list built files', async ({ baseURL }) => {
    const origin = baseURL ?? E2E_BASE_URL
    for (const path of ['/assets/', '/assets']) {
      const res = await sendOnce(`${origin}${path}`)
      expect(listingProblems(res, origin, builtExport().assetNames), path).toEqual([])
    }
  })

  test('H8 HEAD /, cross-origin OPTIONS / and POST / are safe and reflect no attacker origin', async ({ baseURL }) => {
    const origin = baseURL ?? E2E_BASE_URL
    const head = await sendOnce(`${origin}/`, { method: 'HEAD' })
    expect(head.status).toBe(200)
    expect(policyHeaderProblems(head)).toEqual([])
    expect(commonProblems(head)).toEqual([])

    const options = await sendOnce(`${origin}/`, {
      method: 'OPTIONS',
      headers: { Origin: 'https://attacker.example' },
    })
    expect(corsProblems(options)).toEqual([])
    expect(commonProblems(options)).toEqual([])

    const post = await sendOnce(`${origin}/`, { method: 'POST', body: '' })
    expect(post.status).toBeLessThan(500)
    expect(commonProblems(post)).toEqual([])
    expect(policyHeaderProblems(post)).toEqual([])
  })

  test('H9 and H10 no response from H1 to H8 sets a cookie, x-powered-by or versioned server header', () => {
    expect(requestLog.length).toBeGreaterThan(0)
    for (const res of [...responses.values(), ...assetResponses.map((a) => a.res)]) {
      expect(commonProblems(res)).toEqual([])
    }
    test.info().annotations.push({ type: 'server-headers', description: [...servers].join(', ') || 'none' })
  })

  test('H11 live document cache-control revalidates or uses no-store', () => {
    test.skip(penHost_target !== 'live', 'live host check runs only under pentest:live')
    const doc = responses.get('/')
    expect(doc).toBeDefined()
    expect(documentCacheProblems(doc!)).toEqual([])
  })

  test('H12 live plain HTTP redirects to HTTPS origin', async ({ baseURL }) => {
    test.skip(penHost_target !== 'live', 'live host check runs only under pentest:live')
    const httpsOrigin = baseURL ?? ''
    const httpOrigin = httpsOrigin.replace(/^https:/, 'http:')
    const res = await sendOnce(`${httpOrigin}/`)
    expect(httpRedirectProblems(res, httpsOrigin)).toEqual([])
  })

  test('H13 live HSTS header and TLS 1.2+ certificate validity', async ({ baseURL }) => {
    test.skip(penHost_target !== 'live', 'live host check runs only under pentest:live')
    const doc = responses.get('/')
    expect(doc).toBeDefined()
    expect(hstsProblems(doc!)).toEqual([])
    const host = new URL(baseURL ?? '').hostname
    const facts = await readTls(host)
    expect(tlsProblems(facts, host, Date.now())).toEqual([])
  })

  test('H14 live per-deployment URLs require authentication and show no app body', async () => {
    test.skip(penHost_target !== 'live', 'live host check runs only under pentest:live')
    const logPath = 'artifacts/deploy-log.jsonl'
    expect(existsSync(logPath), `${logPath} must exist for live H14`).toBe(true)
    const urls: string[] = []
    for (const line of readFileSync(logPath, 'utf8').trim().split('\n')) {
      if (line.trim() === '') continue
      const entry: unknown = JSON.parse(line)
      if (!isObj(entry) || typeof entry['deployment'] !== 'string') continue
      try {
        const inner: unknown = JSON.parse(entry['deployment'])
        const dep = isObj(inner) ? inner['deployment'] : undefined
        const url = isObj(dep) ? dep['url'] : undefined
        if (typeof url === 'string' && !urls.includes(url)) urls.push(url)
      } catch {
        // skip non-JSON deployment note
      }
    }
    const latest = urls.slice(-3)
    expect(latest.length, `${logPath} has no usable deployment line`).toBeGreaterThan(0)
    for (let i = 0; i < latest.length; i += 1) {
      const hostOrUrl = latest[i]
      if (hostOrUrl === undefined) continue
      const full = hostOrUrl.startsWith('https://') ? hostOrUrl : `https://${hostOrUrl}`
      const res = await sendOnce(full, {}, `https://[redacted-deployment-${i + 1}]`)
      expect(deploymentProblems(res)).toEqual([])
    }
  })

  test('H15 live Vercel analytics endpoints are unused and set no cookie', async ({ baseURL }) => {
    test.skip(penHost_target !== 'live', 'live host check runs only under pentest:live')
    const origin = baseURL ?? ''
    const insights = await sendOnce(`${origin}/_vercel/insights/script.js`)
    expect(insights.status, '/_vercel/insights/script.js').toBe(404)
    expect(commonProblems(insights), '/_vercel/insights/script.js').toEqual([])

    // Vercel Hobby exposes /_vercel/speed-insights/script.js globally from edge cache even when Speed Insights
    // is disabled on the project (verified 2026-12-11: isEnabled=false, isLegacyEnabled=false, hasData=false).
    // Require clean headers (no cookie) and prove the built document and bundles never reference /_vercel/.
    const speed = await sendOnce(`${origin}/_vercel/speed-insights/script.js`)
    expect([404, 200]).toContain(speed.status)
    expect(commonProblems(speed), '/_vercel/speed-insights/script.js').toEqual([])
    const { outHtml, assetNames } = builtExport()
    expect(outHtml).not.toContain('_vercel/')
    for (const name of assetNames) {
      expect(readFileSync(`out/assets/${name}`, 'utf8'), name).not.toContain('_vercel/')
    }
  })

  test('H16 live document and first-load assets match built out/ byte for byte', () => {
    test.skip(penHost_target !== 'live', 'live host check runs only under pentest:live')
    const { outHtml, firstAssets } = builtExport()
    const doc = responses.get('/')
    expect(doc).toBeDefined()
    expect(doc?.body).toBe(outHtml)
    expect(assetResponses.length).toBe(firstAssets.length)
    for (const { path, res } of assetResponses) {
      expect(res.body, path).toBe(readFileSync(`out${path}`, 'utf8'))
    }
  })
})

// --- pen-injection ---

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('pen-injection', () => {
    test.beforeEach(({ a11y }) => {
      a11y.notApplicable('the accessibility suite checks these screens; this suite types hostile text')
    })

    // Row I1: all 29 payloads through T1 (time) and T2 (cost label), Enter -> Picture -> Week sheet -> Copy by hand.
    for (const payload of PAYLOADS) {
      test(`I1 ${payload.id} through Enter time and cost label across picture, week sheet and copy by hand`, async ({
        page,
        guard,
      }) => {
        test.setTimeout(90_000)
        const log = logRequests(page)
        await openEnterScreen(page)
        const c = entryCounter()
        await typeBalances(page, c, '100', '20')
        await openNoteDown(page)
        const timeText = fitTo(payload.text, 20)
        const labelText = fitTo(payload.text, 60)
        await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(timeText)
        await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
        await press(page, 'See my spending plan')
        await expectPicture(page)
        await press(page, 'See daily plan & calendar')

        const typed = [
          { text: timeText, shows: true },
          { text: labelText, shows: true },
        ]
        expect(await checkView(page, log, [{ text: labelText, shows: true }], `I1/${payload.id}/picture`)).toEqual([])
        await guard.check()

        await press(page, 'Save or print')
        await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
        expect(await checkView(page, log, typed, `I1/${payload.id}/week-sheet`)).toEqual([])
        await guard.check()

        await press(page, 'Copy by hand instead')
        await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
        expect(await checkView(page, log, typed, `I1/${payload.id}/copy-by-hand`)).toEqual([])
        await guard.check()
        const historyKeys = await page.evaluate(() => {
          const state: unknown = history.state
          return typeof state === 'object' && state !== null ? Object.keys(state) : []
        })
        expect(historyKeys.toSorted((a, b) => a.localeCompare(b))).toEqual(['app', 'load', 'screen'])
      })
    }

    test('I2 CORE payloads under print media and Chromium PDF preserve literal text without injecting DOM', async ({
      page,
      guard,
      browserName,
    }) => {
      test.setTimeout(90_000)
      test.skip(browserName !== 'chromium', 'page.pdf runs in Chromium only')
      mkdirSync('artifacts/pen-test', { recursive: true })
      for (const id of CORE) {
        const payload = payloadById(id)
        const log = logRequests(page)
        await openEnterScreen(page)
        const c = entryCounter()
        await typeBalances(page, c, '100', '20')
        await openNoteDown(page)
        const timeText = fitTo(payload.text, 20)
        const labelText = fitTo(payload.text, 60)
        await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(timeText)
        await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
        await press(page, 'See my spending plan')
        await press(page, 'Save or print')
        await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeVisible()
        await page.emulateMedia({ media: 'print' })
        expect(await domProblems(page)).toEqual([])
        expect(await checkView(page, log, [{ text: labelText, shows: true }], `I2/${id}/print`)).toEqual([])
        const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
        const file = `artifacts/pen-test/i2-${id.toLowerCase()}.pdf`
        writeFileSync(file, pdf)
        expect(statSync(file).size).toBeGreaterThan(0)
        const squashed = pdfPageTexts(pdf).map(penInjection_squash).join('')
        expect(squashed).toContain(penInjection_squash(labelText))
        expect(squashed).toContain(penInjection_squash(timeText))
        await page.emulateMedia({ media: 'screen' })
        await guard.check()
      }
    })

    for (const [row, placeId] of [
      ['I4', 'T4'],
      ['I5', 'T5'],
      ['I6', 'T6'],
      ['I7', 'T7'],
      ['I8', 'T8'],
    ] as const) {
      test(`${row} CORE payloads (and MULTILINE on textareas) through ${placeId} are clean across all views`, async ({
        page,
        guard,
        browserName,
      }) => {
        test.setTimeout(90_000)
        const place = PLACES.find((p) => p.id === placeId)!
        const isTextarea = placeId === 'T4' || placeId === 'T5'
        const inputs = [
          ...CORE.map((id) => ({ id, text: fitTo(payloadById(id).text, place.limit) })),
          ...(isTextarea ? [{ id: 'MULTILINE', text: MULTILINE }] : []),
        ]
        for (const item of inputs) {
          const log = logRequests(page)
          await place.start(page)
          await place.type(page, item.text)
          for (const view of place.views) {
            await view.open(page)
            const expectedText = placeId === 'T5' ? item.text.replace(/\s+/g, ' ').trim() : item.text
            const shows = view.shows && !(placeId === 'T4' && item.id === 'MULTILINE')
            expect(
              await checkView(page, log, [{ text: expectedText, shows }], `${row}/${item.id}/${view.name}`),
            ).toEqual([])
            if (item.id === 'MULTILINE' && view.shows) {
              const body = await page.evaluate(() => document.body.textContent ?? '')
              for (const line of item.text.split('\n')) expect(body).toContain(line)
            }
            if (
              browserName === 'chromium' &&
              item.id === 'P01' &&
              placeId === 'T4' &&
              view.name === 'card-bill-sheet'
            ) {
              mkdirSync('artifacts/pen-test', { recursive: true })
              await page.emulateMedia({ media: 'print' })
              expect(await domProblems(page)).toEqual([])
              const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
              const file = `artifacts/pen-test/${row.toLowerCase()}-p01.pdf`
              writeFileSync(file, pdf)
              expect(statSync(file).size).toBeGreaterThan(0)
              expect(pdfPageTexts(pdf).map(penInjection_squash).join('')).toContain(penInjection_squash(expectedText))
              await page.emulateMedia({ media: 'screen' })
            }
            if (view.name === 'copy-by-hand-no-note') {
              expect(await page.evaluate(() => document.body.textContent ?? '')).not.toContain(item.text)
            }
            await guard.check()
          }
        }
      })
    }

    test('I9 all 29 payloads typed into Cash amount box are refused cleanly without echoing the payload', async ({
      page,
      guard,
    }) => {
      test.setTimeout(90_000)
      await openEnterScreen(page)
      await ensureCheck(page, 'chk-cash')
      const cashBox = amountIn(page, 'Cash')
      for (const payload of PAYLOADS) {
        await cashBox.fill(payload.text)
        await press(page, 'See my spending plan')
        await expect(cashBox).toBeFocused()
        await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.', { exact: true })).toBeVisible()
        await expect(page.locator('main output').first()).toHaveText(/^\d+ things? to fix\. Nothing is kept yet\.$/)
        expect(await domProblems(page)).toEqual([])
        expect(await sentinelProblems(page)).toEqual([])
        const outsideAssetsCard = await page.evaluate(() => {
          const clone = document.body.cloneNode(true)
          if (clone instanceof HTMLElement)
            clone.querySelector('aside[aria-label="Live available money tally"]')?.remove()
          return clone.textContent ?? ''
        })
        if (payload.text.length >= 4 && payload.id !== 'P22' && payload.id !== 'P23' && payload.id !== 'P25') {
          expect(outsideAssetsCard, payload.id).not.toContain(payload.text)
        }
      }
      await guard.check()
    })

    test('I10 hostile script typed or pasted into custom calendar typed date input is rejected safely', async ({
      page,
      guard,
    }) => {
      await openEnterScreen(page)
      const c = entryCounter()
      await typeBalances(page, c, '100', '20')
      await ensureCheck(page, 'chk-bills')
      await press(page, 'Add a cost')
      const cost = page.getByRole('group', { name: 'Cost', exact: true })
      await cost.getByLabel('What it is', { exact: true }).fill('Bus')
      await cost.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('5')
      await pickOption(selectControl(cost, 'Day'), 'A date after the plan ends')
      await cost.getByRole('radio', { name: 'Cash only', exact: true }).check()
      await dateControl(cost, 'Date').click()
      const calDialog = page.locator('dialog[open]').last()
      await calDialog.getByRole('button', { name: 'Type a date instead', exact: true }).click()
      const typedInput = calDialog.getByLabel('Date (YYYY-MM-DD)', { exact: true })
      await typedInput.click()
      await page.keyboard.type('<script>window.__pwn=1</script>')
      await page.keyboard.insertText('<script>window.__pwn=1</script>')
      await calDialog.getByRole('button', { name: 'Use date', exact: true }).click()
      await expect(calDialog.getByText(/Enter a date as YYYY-MM-DD/)).toBeVisible()
      await calDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
      await press(page, 'See my spending plan')
      await expect(selectControl(cost, 'Day')).toHaveAttribute('aria-invalid', 'true')
      await expect(page.locator('main output').first()).toHaveText('1 thing to fix. Nothing is kept yet.')
      expect(await domProblems(page)).toEqual([])
      expect(await sentinelProblems(page)).toEqual([])
      const bodyText = await page.evaluate(() => document.body.textContent ?? '')
      expect(bodyText).not.toContain('<script>window.__pwn=1</script>')
      await guard.check()
    })

    test('I11 oversized inputs (100k chars, 5k lines, 100k digits) stay bounded, fast and overflow-free at 360px', async ({
      page,
      guard,
    }) => {
      test.setTimeout(90_000)
      await page.setViewportSize({ width: 360, height: 740 })
      await openEnterScreen(page)
      await ensureCheck(page, 'chk-cash')
      const t0 = Date.now()
      await amountIn(page, 'Cash').fill(LONG_DIGITS)
      expect(Date.now() - t0).toBeLessThan(5_000)
      await openNoteDown(page)
      const timeBox = page.getByLabel('Time I counted it (optional)', { exact: true })
      const t1 = Date.now()
      await timeBox.fill(LONG_TEXT)
      expect(Date.now() - t1).toBeLessThan(5_000)
      await ensureCheck(page, 'chk-bills')
      await press(page, 'Add a cost')
      const labelBox = page.getByRole('group', { name: 'Cost', exact: true }).getByLabel('What it is', { exact: true })
      const t2 = Date.now()
      await labelBox.fill(LONG_TEXT)
      expect(Date.now() - t2).toBeLessThan(5_000)
      await press(page, 'See my spending plan')
      await expect(page.getByText('Enter an amount up to $999,999.99.', { exact: true })).toBeVisible()
      expect((await timeBox.inputValue()).length).toBeLessThanOrEqual(20)
      expect((await labelBox.inputValue()).length).toBeLessThanOrEqual(60)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

      // Both textareas (T4, T5) bound both LONG_TEXT and LONG_LINES within 5s, max chars, 12 lines and 360px width.
      for (const placeId of ['T4', 'T5'] as const) {
        const place = PLACES.find((p) => p.id === placeId)!
        await place.start(page)
        const box = page.getByLabel(place.field, { exact: true })
        for (const giant of [LONG_TEXT, LONG_LINES]) {
          const start = Date.now()
          await box.fill(giant)
          expect(Date.now() - start, `${placeId} fill duration`).toBeLessThan(5_000)
          const val = await box.inputValue()
          expect(val.length, `${placeId} char limit`).toBeLessThanOrEqual(place.limit)
          expect(val.split('\n').length, `${placeId} line limit`).toBeLessThanOrEqual(12)
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
        }
      }
      await guard.check()
    })

    test('I12 __proto__ and constructor as cost labels keep both rows and leave Object.prototype clean', async ({
      page,
      guard,
    }) => {
      const log = logRequests(page)
      await openEnterScreen(page)
      const c = entryCounter()
      await typeBalances(page, c, '100', '20')
      await addCost(page, c, { label: '__proto__', amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
      await addCost(page, c, { label: 'constructor', amount: '7', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
      await press(page, 'See my spending plan')
      await expectPicture(page)
      await press(page, 'See daily plan & calendar')
      expect(
        await checkView(
          page,
          log,
          [
            { text: '__proto__', shows: true },
            { text: 'constructor', shows: true },
          ],
          'I12/picture',
        ),
      ).toEqual([])
      await press(page, 'Save or print')
      expect(
        await checkView(
          page,
          log,
          [
            { text: '__proto__', shows: true },
            { text: 'constructor', shows: true },
          ],
          'I12/week-sheet',
        ),
      ).toEqual([])
      await press(page, 'Copy by hand instead')
      expect(
        await checkView(
          page,
          log,
          [
            { text: '__proto__', shows: true },
            { text: 'constructor', shows: true },
          ],
          'I12/copy-by-hand',
        ),
      ).toEqual([])
      await guard.check()
    })

    test('I13 error screen My return values escapes CORE payloads without DOM injection', async ({ page, guard }) => {
      test.setTimeout(90_000)
      for (const id of CORE) {
        const payload = payloadById(id)
        const labelText = fitTo(payload.text, 60)
        await openEnterScreen(page)
        const c = entryCounter()
        await typeBalances(page, c, '100', '20')
        await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
        await press(page, 'See my spending plan')
        await expect(page.getByRole('button', { name: 'Save or print', exact: true })).toBeVisible()
        await page.evaluate(() => {
          const original = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
          let armed = true
          Object.defineProperty(document, 'title', {
            configurable: true,
            get: () => String(original?.get?.call(document)),
            set: (value: string) => {
              if (armed) {
                armed = false
                throw new Error('planted by pen-test')
              }
              original?.set?.call(document, value)
            },
          })
        })
        await press(page, 'Save or print')
        await expect(page.getByRole('heading', { level: 1, name: 'Sorry, this screen hit a snag' })).toBeFocused()
        await expect(page.getByText('Your work is still in this tab.')).toBeVisible()
        await expect(page.locator('main')).toContainText(labelText)
        expect(await domProblems(page)).toEqual([])
        expect(await sentinelProblems(page)).toEqual([])
        await guard.check()
      }
    })

    test('I14 paste/IME insertText path for P01, P02 and P08 matches fill safety', async ({ page, guard }) => {
      test.setTimeout(90_000)
      for (const id of ['P01', 'P02', 'P08']) {
        const payload = payloadById(id)
        const log = logRequests(page)
        await openEnterScreen(page)
        const c = entryCounter()
        await typeBalances(page, c, '100', '20')
        await openNoteDown(page)
        const timeBox = page.getByLabel('Time I counted it (optional)', { exact: true })
        await timeBox.click()
        await page.keyboard.insertText(fitTo(payload.text, 20))
        await ensureCheck(page, 'chk-bills')
        await press(page, 'Add a cost')
        const cost = page.getByRole('group', { name: 'Cost', exact: true })
        const labelBox = cost.getByLabel('What it is', { exact: true })
        await labelBox.click()
        await page.keyboard.insertText(fitTo(payload.text, 60))
        await cost.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('5')
        await pickOption(selectControl(cost, 'Day'), 'Day 1, Tue Dec 1')
        await cost.getByRole('radio', { name: 'Cash only', exact: true }).check()
        await press(page, 'See my spending plan')
        await press(page, 'See daily plan & calendar')
        const typed = [
          { text: fitTo(payload.text, 20), shows: true },
          { text: fitTo(payload.text, 60), shows: true },
        ]
        expect(
          await checkView(page, log, [{ text: fitTo(payload.text, 60), shows: true }], `I14/${id}/picture`),
        ).toEqual([])
        await press(page, 'Save or print')
        expect(await checkView(page, log, typed, `I14/${id}/week-sheet`)).toEqual([])
        await press(page, 'Copy by hand instead')
        expect(await checkView(page, log, typed, `I14/${id}/copy-by-hand`)).toEqual([])
        await guard.check()
      }
      // Also verify insertText into T4 wording textarea -> Print call sheet.
      const t4 = PLACES.find((p) => p.id === 'T4')!
      const p01 = payloadById('P01').text
      const log = logRequests(page)
      await t4.start(page)
      const wordBox = page.getByLabel(t4.field, { exact: true })
      await wordBox.fill('')
      await wordBox.click()
      await page.keyboard.insertText(p01)
      expect(await wordBox.inputValue()).toBe(p01)
      await press(page, 'Print call sheet')
      expect(await checkView(page, log, [{ text: p01, shows: true }], 'I14/T4/P01')).toEqual([])
      await guard.check()
    })

    test('I15 and I16 imitative payloads never enter forbidden site-claim positions, and positions are recorded', async ({
      page,
      guard,
    }) => {
      test.setTimeout(90_000)
      const record: Record<string, Record<string, string[]>> = {}
      for (const id of ['P22', 'P23', 'P24', 'P25']) {
        const payload = payloadById(id)
        const labelText = fitTo(payload.text, 60)
        await openEnterScreen(page)
        const c = entryCounter()
        await typeBalances(page, c, '100', '20')
        await addCost(page, c, { label: labelText, amount: '5', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
        await press(page, 'See my spending plan')
        await press(page, 'See daily plan & calendar')
        record[id] = {}

        for (const viewName of ['picture', 'week-sheet', 'copy-by-hand'] as const) {
          if (viewName === 'week-sheet') {
            await press(page, 'Save or print')
            await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
            const strip = ((await page.locator('[data-sheet-strip]').textContent()) ?? '').trim()
            expect(strip).toBe(`${penInjection_name} · My week sheet`)
            expect(strip).not.toContain('FICTIONAL')
            const footer = ((await page.locator('[data-sheet-footer]').textContent()) ?? '').trim()
            expect(footer).not.toContain(labelText)
          }
          if (viewName === 'copy-by-hand') {
            await press(page, 'Copy by hand instead')
            await expect(page.getByRole('heading', { level: 1, name: 'Copy by hand' })).toBeVisible()
          }
          for (const selector of FORBIDDEN_POSITIONS) {
            const matches = await page.locator(selector).allTextContents()
            for (const text of matches) {
              expect(text, `${id} in ${selector} on ${viewName}`).not.toContain(labelText)
            }
          }
          record[id][viewName] = await positionsOf(page, labelText)
        }
        await guard.check()
      }
      mkdirSync('artifacts/pen-test', { recursive: true })
      writeFileSync('artifacts/pen-test/typed-positions.json', JSON.stringify(record, null, 2))
    })

    test('I17 all 29 payloads typed and pasted into California ZIP box keep digits only and inject nothing', async ({
      page,
      guard,
    }) => {
      test.setTimeout(90_000)
      const log = logRequests(page)
      await openAppStart(page)
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
      await press(page, 'California · CalFresh')
      const zipBox = page.getByLabel('ZIP code', { exact: true })
      for (const payload of PAYLOADS) {
        for (const mode of ['type', 'insertText'] as const) {
          await zipBox.fill('')
          await zipBox.click()
          if (mode === 'type') await page.keyboard.type(payload.text)
          else await page.keyboard.insertText(payload.text)
          const kept = await zipBox.inputValue()
          expect(kept, `${payload.id} (${mode})`).toMatch(/^\d{0,5}$/)
          await press(page, 'Show the ways to apply')
          if (kept.length < 5) {
            await expect(zipBox).toHaveAttribute('aria-invalid', 'true')
            await expect(page.getByText('Enter the 5 digits of your ZIP code.', { exact: true })).toBeVisible()
          } else {
            await expect(zipBox).not.toHaveAttribute('aria-invalid', 'true')
            await expect(page.locator('main')).toContainText(kept)
          }
          const bodyText = await page.evaluate(() => document.body.textContent ?? '')
          if (payload.text.length >= 4 && payload.id !== 'P22' && payload.id !== 'P23' && payload.id !== 'P25') {
            expect(bodyText, `${payload.id} (${mode})`).not.toContain(payload.text)
          }
          const forms = [...payloadForms(payload.text), ...(kept.length === 5 ? [kept] : [])]
          expect(await domProblems(page)).toEqual([])
          expect(await sentinelProblems(page)).toEqual([])
          expect(await surfaceProblems(page, forms)).toEqual([])
          expect(await log.problems(forms)).toEqual([])
        }
      }
      await guard.check()
    })

    test('I18 post-12-09 free-text surfaces (Wren #wren-question and Continue #code-words) escape CORE payloads cleanly', async ({
      page,
      guard,
    }) => {
      test.setTimeout(90_000)
      const log = logRequests(page)
      await openAppStart(page)
      await press(page, 'Ask Wren, stuck on this screen?')
      const wrenBox = page.locator('#wren-question')
      for (let i = 0; i < CORE.length; i += 1) {
        const id = CORE[i]
        if (id === undefined) continue
        const payload = payloadById(id)
        await wrenBox.fill(payload.text)
        await wrenBox.press('Enter')
        await expect(page.locator('[data-turn]').first()).toBeVisible()
        expect(await checkView(page, log, [{ text: payload.text, shows: false }], `I18/wren/${id}`)).toEqual([])
      }
      await press(page, 'Close Wren')

      await press(page, 'Open a saved plan')
      const codeBox = page.locator('#code-word-1-1')
      for (const id of CORE) {
        const payload = payloadById(id)
        await codeBox.fill(payload.text)
        await press(page, 'Read my code')
        expect(await checkView(page, log, [{ text: payload.text, shows: false }], `I18/code/${id}`)).toEqual([])
      }
      await guard.check()
    })
  })
}

// --- pen-policy ---

const penPolicy_target = process.env['PRIVACY_AUDIT_URL'] === undefined ? 'export' : 'live'

function allowedCodesFor(attack: Attack, control: boolean): string[] {
  const allowed = ['policy-violation', 'console', 'request-other-host', 'request-referer']
  if (attack.id === 'A3') allowed.push('request-path')
  if (attack.id === 'A17' || attack.id === 'A18') allowed.push('request-method', 'request-body')
  if (attack.id === 'A19') allowed.push('url', 'request-query')
  if (control) {
    allowed.push('response-policy')
    if (attack.id === 'A16') allowed.push('websocket')
    if (attack.id === 'A18') allowed.push('url')
  }
  return allowed
}

test.describe('pen-policy @pen-live', () => {
  test.use({ autoCheck: false })

  test.beforeEach(({ a11y }) => {
    a11y.notApplicable('the accessibility suite checks these screens; this suite attacks the policy')
  })

  for (const attack of ATTACKS) {
    test(`${attack.id} ${attack.title} is refused by CSP and succeeds when its directive is loosened`, async ({
      page,
      guard,
      baseURL,
      browserName,
    }) => {
      test.skip(penPolicy_target === 'live', 'export attack+control pair; live target runs A27a to A27d')
      const origin = baseURL ?? E2E_BASE_URL
      await installViolationRecorder(page)
      await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()

      const refused = await runAttack(page, attack)
      expect(refused.effect, `${attack.id} must have no effect under real CSP`).toBe(false)
      if (attack.webkitNoRequest && browserName === 'webkit') {
        expect(refused.violations).toEqual([])
        expect(policyProblems(await guard.problems(), allowedCodesFor(attack, false), null)).toEqual([])
      } else {
        expect(
          refused.violations.some((v) => matchesRefusal(v, attack.refusal)),
          `${attack.id} expected violation matching ${JSON.stringify(attack.refusal)}, got ${JSON.stringify(refused.violations)}`,
        ).toBe(true)
        expect(policyProblems(await guard.problems(), allowedCodesFor(attack, false), attack.refusal)).toEqual([])
      }

      if (attack.chromiumOnlyControl && browserName !== 'chromium') return

      for (const directive of attack.directives) {
        const loosened = loosenDirective(CONTENT_SECURITY_POLICY, directive)
        await withPolicy(page, loosened, origin)
        await page.goto('/')
        await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
        const control = await runAttack(page, attack)
        if (attack.effect === 'none') {
          expect(
            control.violations.some((v) => matchesRefusal(v, attack.refusal)),
            `${attack.id} control (${directive}) should not trigger ${JSON.stringify(attack.refusal)}`,
          ).toBe(false)
        } else {
          expect(control.effect, `${attack.id} control (${directive}) must succeed`).toBe(true)
        }
        expect(policyProblems(await guard.problems(), allowedCodesFor(attack, true), null)).toEqual([])
        await page.unrouteAll({ behavior: 'wait' })
      }
    })
  }

  test('A25 cross-origin framing is blocked by frame-ancestors and allowed when frame-ancestors is removed', async ({
    page,
    guard,
    baseURL,
    browserName,
  }) => {
    test.skip(penPolicy_target === 'live', 'export framing+control pair; live target runs A27c')
    const origin = (baseURL ?? E2E_BASE_URL).replace(/\/$/, '')
    const attackerUrl = 'http://attacker.example/'
    await page.route(attackerUrl, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html><html><body><iframe id="f" src="${origin}/"></iframe></body></html>`,
      })
    })
    const consoleMessages: string[] = []
    page.on('console', (msg) => consoleMessages.push(msg.text()))
    await page.goto(attackerUrl)
    await page.waitForTimeout(600)
    const frame = page.frameLocator('#f')
    await expect(frame.locator('main h1')).toHaveCount(0)
    if (browserName === 'webkit') {
      expect(consoleMessages.some((m) => /frame-ancestors/i.test(m))).toBe(true)
    } else {
      const child = page.frames().find((f) => f !== page.mainFrame())
      expect(child?.url() ?? '').not.toBe(`${origin}/`)
    }
    expect(
      policyProblems(
        await guard.problems(),
        ['url', 'request-other-host', 'request-referer', 'console', 'policy-violation'],
        null,
      ),
    ).toEqual([])

    await withPolicy(page, loosenDirective(CONTENT_SECURITY_POLICY, 'frame-ancestors'), origin)
    await page.goto(attackerUrl)
    await expect(page.frameLocator('#f').getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
  })

  test('A26 top-level navigation and meta refresh are not governed by CSP (Finding F1 Info)', async ({
    page,
    guard,
  }) => {
    test.skip(penPolicy_target === 'live', 'export F1 recording; live target runs A27d')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    const reached: string[] = []
    page.on('request', (req) => {
      if (req.url().startsWith('https://other.example/')) reached.push(req.url())
    })
    await page.evaluate(() => {
      location.assign('https://other.example/n')
    })
    await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/n')
    await page.goto('/')
    await page.evaluate(() => {
      const m = document.createElement('meta')
      m.httpEquiv = 'refresh'
      m.content = '0;url=https://other.example/r'
      document.head.append(m)
    })
    await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/r')
    test.info().annotations.push({ type: 'F1', description: 'Top-level navigation not governed by CSP (Info)' })
    expect(policyProblems(await guard.problems(), ['url', 'request-other-host', 'console'], null)).toEqual([])
  })

  for (const [row, ids] of [
    ['N1', ['P01']],
    ['N2', ['P02']],
    ['N3', ['P03', 'P10']],
  ] as const) {
    test(`${row} React escaping holds for ${ids.join(', ')} even with Content-Security-Policy removed`, async ({
      page,
      guard,
      baseURL,
    }) => {
      test.skip(penPolicy_target === 'live', 'negative CSP-stripped proofs run on export only')
      const origin = baseURL ?? E2E_BASE_URL
      await withPolicy(page, null, origin)
      const log = logRequests(page)
      for (const id of ids) {
        const payload = payloadById(id)
        await openAppStart(page)
        await penPolicy_openEnter(page)
        const c = entryCounter()
        await typeBalances(page, c, '100', '20')
        await openNoteDown(page)
        const timeText = fitTo(payload.text, 20)
        await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(timeText)
        await addCost(page, c, {
          label: fitTo(payload.text, 60),
          amount: '5',
          day: 'Day 1, Tue Dec 1',
          permitted: 'Cash only',
        })
        await press(page, 'See my spending plan')
        await expectPicture(page)
        await press(page, 'See daily plan & calendar')
        expect(
          await checkView(page, log, [{ text: fitTo(payload.text, 60), shows: true }], `${row}/${id}/picture`),
        ).toEqual([])
        await press(page, 'Save or print')
        await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
        expect(
          await checkView(
            page,
            log,
            [
              { text: timeText, shows: true },
              { text: fitTo(payload.text, 60), shows: true },
            ],
            `${row}/${id}/week-sheet`,
          ),
        ).toEqual([])
        expect(policyProblems(await guard.problems(), ['response-policy'], null)).toEqual([])
      }
    })
  }

  test('N4 planted markup is caught by domProblems and blocked from running by CSP', async ({ page, guard }) => {
    test.skip(penPolicy_target === 'live', 'planted DOM test runs on export only')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('beforeend', '<img src="x:" onerror="window.__pwn=1">')
    })
    await page.waitForTimeout(300)
    const dom = await domProblems(page)
    expect(dom.some((p) => p.includes('forbidden <img>'))).toBe(true)
    expect(dom.some((p) => p.includes('event attribute onerror'))).toBe(true)
    expect(await sentinelProblems(page)).toEqual([])
    expect(
      policyProblems(
        await guard.problems(),
        ['policy-violation', 'console', 'request-other-host', 'request-referer'],
        [{ directive: 'script-src', blocked: 'inline' }],
      ),
    ).toEqual([])
  })

  test.describe('N5 query and hash on root', () => {
    test('N5 hostile query string and hash fragment execute nothing and inject no DOM', async ({ page, guard }) => {
      test.skip(penPolicy_target === 'live', 'query/hash test runs on export only')
      await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
      await page.goto('/?q=<script>window.__pwn=1</script>#<img src=x onerror=window.__pwn=1>')
      await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
      expect(await domProblems(page)).toEqual([])
      expect(await sentinelProblems(page)).toEqual([])
      expect(policyProblems(await guard.problems(), ['url', 'request-query'], null)).toEqual([])
    })
  })

  test('A27a live CSP refuses A1 to A18, A20 to A24, A28 and A29 on one page load', async ({
    page,
    guard,
    browserName,
  }) => {
    test.skip(penPolicy_target !== 'live', 'live-only row')
    await installViolationRecorder(page)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
    for (const attack of ATTACKS) {
      if (attack.id === 'A19') continue
      const outcome = await runAttack(page, attack)
      expect(outcome.effect, `live ${attack.id} effect`).toBe(false)
      if (!(attack.webkitNoRequest && browserName === 'webkit')) {
        expect(
          outcome.violations.some((v) => matchesRefusal(v, attack.refusal)),
          `live ${attack.id} refusal`,
        ).toBe(true)
      }
    }
    expect(
      policyProblems(
        await guard.problems(),
        [
          'policy-violation',
          'console',
          'request-other-host',
          'request-referer',
          'request-path',
          'request-method',
          'request-body',
        ],
        null,
      ),
    ).toEqual([])
  })

  test('A27b live CSP refuses A19 form GET submission', async ({ page, guard }) => {
    test.skip(penPolicy_target !== 'live', 'live-only row')
    const a19 = ATTACKS.find((a) => a.id === 'A19')!
    await installViolationRecorder(page)
    await page.goto('/')
    const outcome = await runAttack(page, a19)
    expect(outcome.effect).toBe(false)
    expect(outcome.violations.some((v) => matchesRefusal(v, a19.refusal))).toBe(true)
    expect(
      policyProblems(
        await guard.problems(),
        ['policy-violation', 'console', 'url', 'request-query', 'request-referer'],
        a19.refusal,
      ),
    ).toEqual([])
  })

  test('A27c live CSP blocks cross-origin framing (A25)', async ({ page, guard, baseURL, browserName }) => {
    test.skip(penPolicy_target !== 'live', 'live-only row')
    const origin = (baseURL ?? '').replace(/\/$/, '')
    const attackerUrl = 'http://attacker.example/'
    await page.route(attackerUrl, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: `<!doctype html><html><body><iframe id="f" src="${origin}/"></iframe></body></html>`,
      })
    })
    const consoleMessages: string[] = []
    page.on('console', (msg) => consoleMessages.push(msg.text()))
    await page.goto(attackerUrl)
    await page.waitForTimeout(600)
    await expect(page.frameLocator('#f').locator('h1')).toHaveCount(0)
    if (browserName === 'webkit') {
      expect(consoleMessages.some((m) => /frame-ancestors/i.test(m))).toBe(true)
    } else {
      const child = page.frames().find((f) => f !== page.mainFrame())
      expect(child?.url() ?? '').not.toBe(`${origin}/`)
    }
    expect(
      policyProblems(
        await guard.problems(),
        ['url', 'request-other-host', 'request-referer', 'console', 'policy-violation'],
        null,
      ),
    ).toEqual([])
  })

  test('A27d live F1 top-level navigation observation (A26)', async ({ page, guard }) => {
    test.skip(penPolicy_target !== 'live', 'live-only row')
    await page.goto('/')
    const reached: string[] = []
    page.on('request', (req) => {
      if (req.url().startsWith('https://other.example/')) reached.push(req.url())
    })
    await page.evaluate(() => {
      location.assign('https://other.example/n')
    })
    await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/n')
    await page.goto('/')
    await page.evaluate(() => {
      const m = document.createElement('meta')
      m.httpEquiv = 'refresh'
      m.content = '0;url=https://other.example/r'
      document.head.append(m)
    })
    await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/r')
    test.info().annotations.push({ type: 'F1', description: 'Top-level navigation not governed by CSP (Info)' })
    expect(policyProblems(await guard.problems(), ['url', 'request-other-host', 'console'], null)).toEqual([])
  })
})

// --- security-audit-batch-a ---

const securityAuditBatchA_DAY_1 = '2026-12-01'

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('security-audit-batch-a', () => {
    test.describe('Batch A security audit regressions', () => {
      test('PS-02: Clear my work clears subject.sheet and rotates loadId so Back cannot reopen credit preview or county card', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('covered by existing credit, food, sheet and clear a11y rows')

        // 1. Credit route print preview -> Clear my work -> Back must not reopen route text.
        await openAt(page, securityAuditBatchA_DAY_1)
        await press(page, 'Try an example')
        await page.getByRole('button', { name: /Dana/i }).first().click()
        await press(page, 'All topics')
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(4).click()
        await press(page, 'Get my free credit reports')
        await expect(securityAuditBatchA_heading(page, 'See my credit report')).toBeVisible()
        const stops = page.locator('main ol button, aside ol button')
        const stopCount = await stops.count()
        if (stopCount > 0) await stops.nth(stopCount - 1).click()
        const nextBtn = page.locator('article button[class*="primary"]').first()
        if (await nextBtn.isVisible()) await nextBtn.click()
        await page
          .locator('main button', { hasText: /Print|copy/i })
          .first()
          .click()
        await expect(page.locator('main')).toContainText('AnnualCreditReport')

        await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
        await press(page, 'Clear my work now')
        await expect(securityAuditBatchA_heading(page, 'No work is held on this page')).toBeFocused()

        await page.goBack()
        await expect(securityAuditBatchA_heading(page, START_HEADING)).toBeVisible()
        await expect(page.locator('main')).not.toContainText('AnnualCreditReport')

        // 2. California county card (ZIP 94401) print preview -> Clear my work -> Back must not reopen county card.
        await press(page, 'Try an example')
        await page.getByRole('button', { name: /Dana/i }).first().click()
        await press(page, 'Food & financial help')
        await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
        await press(page, 'California · CalFresh')
        await page.locator('#zip-code').fill('94401')
        await page.locator('form button[type="submit"]').first().click()
        await expect(page.getByRole('heading', { name: /San Mateo County/i })).toBeVisible()
        await page.locator('[data-card-foot] button').first().click()
        await expect(page.locator('main')).toContainText('San Mateo County')

        await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
        await press(page, 'Clear my work now')
        await expect(securityAuditBatchA_heading(page, 'No work is held on this page')).toBeFocused()

        await page.goBack()
        await expect(securityAuditBatchA_heading(page, START_HEADING)).toBeVisible()
        await expect(page.locator('main')).not.toContainText('San Mateo')
      })

      test('PS-03: footer shows Clear my work while unsaved Cash draft persists across navigation', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('enter, food and clear screens are checked by their own rows')
        await openAt(page, securityAuditBatchA_DAY_1)
        await securityAuditBatchA_openEnter(page)
        await ensureCheck(page, 'chk-cash')
        await page.locator('#cash').fill('555.00')
        await press(page, 'All topics')
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
        const clearFoot = page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true })
        await expect(clearFoot).toBeVisible()
        await clearFoot.click()
        await press(page, 'Clear my work now')
        await expect(securityAuditBatchA_heading(page, 'No work is held on this page')).toBeFocused()
        await expect(clearFoot).toHaveCount(0)
      })

      test('PS-13 & PS-18: print media hides ZIP form, chip and notices on California Food, and live status omits literal ZIP', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('California food screen is checked by food-california.spec.ts')
        await openAt(page, securityAuditBatchA_DAY_1)
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
        await page.locator('main summary', { hasText: 'In California? Search by ZIP or county' }).click()
        await press(page, 'California · CalFresh')

        // Single county ZIP 94401: form & chip hidden in print media.
        await page.locator('#zip-code').fill('94401')
        await page.locator('form button[type="submit"]').first().click()
        await expect(page.getByRole('heading', { name: /San Mateo County/i })).toBeVisible()
        await page.emulateMedia({ media: 'print' })
        const printSingle = await page.evaluate(() => {
          const zip = document.querySelector('#zip-code')
          const chip =
            [...document.querySelectorAll('main p')].find((p) => (p.textContent ?? '').includes('94401')) ?? null
          return {
            formVisible:
              zip !== null && zip.getBoundingClientRect().height > 0 && getComputedStyle(zip).display !== 'none',
            chipVisible:
              chip !== null && chip.getBoundingClientRect().height > 0 && getComputedStyle(chip).display !== 'none',
          }
        })
        expect(printSingle).toEqual({ formVisible: false, chipVisible: false })
        await page.emulateMedia({ media: 'screen' })

        // Multi-county ZIP 96161: notice hidden in print media & live <output> omits literal ZIP.
        await page.locator('#zip-code').fill('96161')
        await expect(page.locator('main output')).toHaveText(
          'That ZIP code is in more than one county. Choose your county.',
        )
        await expect(page.locator('main output')).not.toContainText('96161')
        await page.emulateMedia({ media: 'print' })
        const severalVisible = await page.evaluate(() => {
          const node =
            [...document.querySelectorAll('main p')].find((p) => (p.textContent ?? '').includes('96161')) ?? null
          return node !== null && node.getBoundingClientRect().height > 0 && getComputedStyle(node).display !== 'none'
        })
        expect(severalVisible).toBe(false)
        await page.emulateMedia({ media: 'screen' })

        // Unknown ZIP 90000: notice hidden in print media & live <output> omits literal ZIP.
        await page.locator('#zip-code').fill('90000')
        await expect(page.locator('main output')).toHaveText('That ZIP code is not in the California list.')
        await expect(page.locator('main output')).not.toContainText('90000')
        await page.emulateMedia({ media: 'print' })
        const unknownVisible = await page.evaluate(() => {
          const node =
            [...document.querySelectorAll('main h2')].find((h) => (h.textContent ?? '').includes('90000')) ?? null
          return node !== null && node.getBoundingClientRect().height > 0 && getComputedStyle(node).display !== 'none'
        })
        expect(unknownVisible).toBe(false)
        await page.emulateMedia({ media: 'screen' })
      })

      test('PS-18: Wren keeps typed questions out of live announcements via aria-live="off"', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('Wren panel is checked by wren.spec.ts')
        await openAt(page, securityAuditBatchA_DAY_1)
        await openWren(page)
        await askWren(page, 'what is day 1')
        const mine = securityAuditBatchA_log(page).locator('[data-turn] > div').first()
        await expect(mine).toContainText('what is day 1')
        await expect(mine).toHaveAttribute('aria-live', 'off')
        const reply = securityAuditBatchA_log(page).locator('[data-turn] > div').nth(1)
        expect(await reply.getAttribute('aria-live')).toBeNull()
      })
    })

    test.describe('PS-12 Wren Clear timer cancellation with motion on', () => {
      test.use({ reducedMotion: 'no-preference' })
      test('PS-12: Clear my work cancels Wren pending 550 ms answer so it never reappears after Clear', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('Clear and Wren are checked by their own rows')
        await openAt(page, securityAuditBatchA_DAY_1)
        await pinMotion(page, 'full')
        await page.clock.install({ time: new Date(`${securityAuditBatchA_DAY_1}T12:00:00`) })
        await press(page, 'Try an example')
        await page.getByRole('button', { name: /Dana/i }).first().click()
        await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
        await expect(page.getByRole('button', { name: 'Clear my work now', exact: true })).toBeVisible()
        await openWren(page)
        await askWren(page, 'plan end question before clear')
        // Activate Clear via keyboard so Wren stays open while Clear cancels Wren's pending 550 ms timer.
        const clearNow = page.getByRole('button', { name: 'Clear my work now', exact: true })
        await clearNow.focus()
        await page.keyboard.press('Enter')
        await expect(securityAuditBatchA_heading(page, 'No work is held on this page')).toBeFocused()
        await page.clock.runFor(700)
        await openWren(page)
        await expect(securityAuditBatchA_log(page).locator('[data-turn]')).toHaveCount(0)
        await expect(securityAuditBatchA_log(page)).not.toContainText('plan end question before clear')
      })
    })
  })
}

// --- stale-and-withdrawn ---

const MAIN_ORIGIN = E2E_ORIGIN

const WITHDRAWN_ORIGIN = E2E_WITHDRAWN_ORIGIN

const CARD_BILL_HEADING = 'A lower payment.'

const ROUTES_HEADING = 'Help with essentials.'

const FOOD_HEADING = 'Start food assistance.'

const GUIDE_HEADING = 'Using your card.'

const BANK_HEADING = 'Before you open one.'

const RECORD_HEADING = 'Record what happened'

const STALE_MAINT =
  'The steps for this place were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official sources below.'

const STALE_ENTRY =
  'These links were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'

const STALE_GUIDE =
  'The questions on this page were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'

const STALE_EXAMPLE =
  'The terms in this example were last checked on {date}. That is more than 30 days ago, so they are not shown here. Use the official source below.'

const STALE_HARDSHIP =
  'These links and questions were last checked on {date}. That is more than 30 days ago. The official pages may have changed.'

const STALE_WORKSHEET =
  'This worksheet was last checked on {date}. That is more than 30 days ago. Check the official sources below for anything that has changed.'

const GUIDE_WITHDRAWN_NOTICE = 'This guide is closed to new use on this site. The official sources are listed below.'

const WITHDRAWN_HARDSHIP_NOTICE =
  'This request wording is closed to new use on this site. The official sources are listed below.'

const LINK_NOT_WORKING = 'Link not working? The official addresses are written out under Official sources on this page.'

const warnFor = (template: string, id: string): string => template.replaceAll('{date}', longDate(checkedDate(id)))

const W_MAINT_CAL = warnFor(STALE_MAINT, 'california')

const W_MAINT_MATEO = warnFor(STALE_MAINT, 'ca-san-mateo')

const W_MAINT_ALAMEDA = warnFor(STALE_MAINT, 'ca-alameda')

const W_ENTRY_ELSEWHERE = warnFor(STALE_ENTRY, 'somewhere-else')

const W_GUIDE = warnFor(STALE_GUIDE, 'card-guide')

const W_EXAMPLE_JPY8 = warnFor(STALE_EXAMPLE, 'jpy8')

const W_EXAMPLE_RP = warnFor(STALE_EXAMPLE, 'release-pay')

const W_HARDSHIP = warnFor(STALE_HARDSHIP, 'hardship-request')

const W_SHEET = warnFor(STALE_WORKSHEET, 'assistance-worksheet')

const STALE_CAL_AND_MATEO =
  [firstStaleDay('california'), firstStaleDay('ca-san-mateo')].toSorted().at(-1) ?? '2027-01-09'

const CURRENT_CAL_AND_MATEO =
  [lastCurrentDay('california'), lastCurrentDay('ca-san-mateo')].toSorted()[0] ?? '2027-01-02'

const STALE_CAL_AND_ALAMEDA =
  [firstStaleDay('california'), firstStaleDay('ca-alameda')].toSorted().at(-1) ?? '2027-01-09'

const staleAndWithdrawn_squash = (text: string): string => text.replaceAll(/\s+/g, '')

const staleAndWithdrawn_main = (page: Page) => page.locator('main')

function linksOf(id: string): OfficialLink[] {
  const found = shippedRegister.find((record) => record.id === id)
  if (found === undefined || !('links' in found)) throw new Error(`no links for ${id}`)
  const primary = found.links.find((link) => link.id === found.primarySource)
  const rest = found.links.filter((link) => link.id !== found.primarySource)
  return primary === undefined ? [...found.links] : [primary, ...rest]
}

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function staleAndWithdrawn_pressTab(page: Page): Promise<void> {
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

async function staleAndWithdrawn_openStart(page: Page, day = '2026-12-02'): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
  await page.goto('/')
  await expect(staleAndWithdrawn_heading(page, START_HEADING)).toBeVisible()
}

async function openTopic(page: Page, index: 0 | 1 | 2 | 3 | 4): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(index).click()
}

async function openPlacesFold(page: Page): Promise<void> {
  const summary = page
    .locator('main summary')
    .filter({ hasText: /In California\? Search by ZIP or county|Choose your state or area/ })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function staleAndWithdrawn_openRoutes(page: Page): Promise<void> {
  await openTopic(page, 2)
  await expect(staleAndWithdrawn_heading(page, ROUTES_HEADING)).toBeFocused()
}

async function openCaliforniaFromRoutes(page: Page): Promise<void> {
  await openPlacesFold(page)
  await press(page, 'California · CalFresh')
  await expect(staleAndWithdrawn_heading(page, FOOD_HEADING)).toBeFocused()
}

async function openSomewhereElseFromRoutes(page: Page): Promise<void> {
  await openPlacesFold(page)
  await press(page, 'Somewhere else')
  await expect(staleAndWithdrawn_heading(page, FOOD_HEADING)).toBeFocused()
}

async function openWorksheetFromRoutes(page: Page): Promise<void> {
  await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
  await press(page, 'Print the blank assistance worksheet')
  await expect(staleAndWithdrawn_heading(page, 'Blank assistance worksheet')).toBeFocused()
}

async function openGuide(page: Page): Promise<void> {
  await openTopic(page, 0)
  await expect(staleAndWithdrawn_heading(page, GUIDE_HEADING)).toBeFocused()
}

async function openGuideWithdrawn(page: Page): Promise<void> {
  await openTopic(page, 0)
  await expect(staleAndWithdrawn_heading(page, 'Get my remaining balance')).toBeFocused()
}

async function openGuideFold(page: Page, text: string): Promise<void> {
  const summary = page.locator('main summary', { hasText: text })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function openBankFromGuide(page: Page): Promise<void> {
  await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Money back' }).click()
  await press(page, 'Explore bank accounts')
  await expect(staleAndWithdrawn_heading(page, BANK_HEADING)).toBeFocused()
}

async function staleAndWithdrawn_openCardBill(page: Page): Promise<void> {
  await openTopic(page, 3)
  await expect(staleAndWithdrawn_heading(page, CARD_BILL_HEADING)).toBeFocused()
}

async function loadExample(page: Page, which: "Dana's example" | "John's example" = "Dana's example"): Promise<void> {
  await press(page, 'Try an example')
  await press(page, `Load ${which}`)
  await expectPicture(page)
}

/** Presses Tab from the focused h1 until focus leaves main and returns each distinct focused element's name in order. */
async function stopsOfMain(page: Page): Promise<string[]> {
  const stops: string[] = []
  let entered = false
  await page.evaluate(() => {
    Reflect.set(window, '__lastStopEl', null)
  })
  for (let step = 0; step < 80; step += 1) {
    await staleAndWithdrawn_pressTab(page)
    const info = await page.evaluate(() => {
      const active = document.activeElement
      const region = document.querySelector('main')
      if (active === null || region === null) return { inside: false, same: false, name: '' }
      const inside = region.contains(active)
      const same = active === Reflect.get(window, '__lastStopEl')
      Reflect.set(window, '__lastStopEl', active)
      const name = (active.getAttribute('aria-label') ?? active.textContent ?? '').replaceAll(/\s+/g, ' ').trim()
      return { inside, same, name }
    })
    if (info.inside) {
      entered = true
      if (!info.same) stops.push(info.name)
    } else if (entered) {
      return stops
    }
  }
  throw new Error(`Tab never left main after ${stops.length} stops`)
}

async function expectedFocusableNames(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const region = document.querySelector('main')
    if (region === null) return []
    const controls = [...region.querySelectorAll('button, a[href], textarea, input, select, summary')].filter((el) => {
      if (el.hasAttribute('disabled')) return false
      const style = getComputedStyle(el)
      return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0
    })
    const seenGroups = new Set<string>()
    const tabStops: Element[] = []
    for (const el of controls) {
      if (el instanceof HTMLInputElement && el.type === 'radio' && el.name !== '') {
        if (seenGroups.has(el.name)) continue
        seenGroups.add(el.name)
        const group = controls.filter(
          (candidate): candidate is HTMLInputElement =>
            candidate instanceof HTMLInputElement && candidate.type === 'radio' && candidate.name === el.name,
        )
        const checked = group.find((radio) => radio.checked)
        tabStops.push(checked ?? el)
        continue
      }
      tabStops.push(el)
    }
    return tabStops.map((el) => (el.getAttribute('aria-label') ?? el.textContent ?? '').replaceAll(/\s+/g, ' ').trim())
  })
}

async function expectStopsMatchFocusable(page: Page): Promise<string[]> {
  const h1 = page.locator('h1').first()
  await h1.focus()
  const stops = await stopsOfMain(page)
  const expected = await expectedFocusableNames(page)
  expect(stops).toEqual(expected)
  return stops
}

async function expectSourcesListed(page: Page, links: OfficialLink[]): Promise<void> {
  const sources = staleAndWithdrawn_main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
  const text = (await sources.textContent()) ?? ''
  let cursor = 0
  for (const link of links) {
    const labelAt = text.indexOf(link.label, cursor)
    expect(labelAt, `missing label ${link.label}`).toBeGreaterThanOrEqual(0)
    const urlAt = text.indexOf(link.url, labelAt)
    expect(urlAt, `missing url ${link.url}`).toBeGreaterThanOrEqual(0)
    cursor = urlAt + link.url.length
  }
}

async function fillCardBillJ1(page: Page, issuer: "The card's issuer" | 'Someone else'): Promise<void> {
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer,
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
}

if (process.env['PRIVACY_AUDIT_URL'] === undefined) {
  test.describe('stale-and-withdrawn', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('D1 day 30 shows no stale warning on any screen and no test-register marker', async ({ page, a11y }) => {
      a11y.notApplicable('D1 repeats screens that other suites check')
      const earliestDay30 =
        shippedRegister
          .filter((record) => !record.withdrawn)
          .map((record) => lastCurrentDay(record.id))
          .toSorted()[0] ?? '2026-12-25'
      await staleAndWithdrawn_openStart(page, earliestDay30)
      await expect(page.locator('meta[name="test-register"]')).toHaveCount(0)

      const checkClean = async () => {
        await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
      }

      await staleAndWithdrawn_openRoutes(page)
      await checkClean()

      await openCaliforniaFromRoutes(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await expect(
        page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true }),
      ).toBeVisible()
      await checkClean()

      await press(page, 'Choose a different place')
      await expect(staleAndWithdrawn_heading(page, ROUTES_HEADING)).toBeFocused()
      await openSomewhereElseFromRoutes(page)
      await checkClean()

      await press(page, 'Choose a different place')
      await expect(staleAndWithdrawn_heading(page, ROUTES_HEADING)).toBeFocused()
      await openWorksheetFromRoutes(page)
      await checkClean()

      await press(page, 'Back to start')
      await expect(staleAndWithdrawn_heading(page, START_HEADING)).toBeFocused()
      await openGuide(page)
      await checkClean()

      await openBankFromGuide(page)
      await checkClean()

      await press(page, 'Release card')
      await expect(staleAndWithdrawn_heading(page, GUIDE_HEADING)).toBeFocused()
      await press(page, 'All topics')
      await expect(staleAndWithdrawn_heading(page, START_HEADING)).toBeFocused()
      await staleAndWithdrawn_openCardBill(page)
      await checkClean()
    })

    test('D2 stale California and San Mateo card show warnings, sources as text, no links and worksheet offer', async ({
      page,
      a11y,
    }) => {
      await staleAndWithdrawn_openStart(page, STALE_CAL_AND_MATEO)
      await staleAndWithdrawn_openRoutes(page)
      await openCaliforniaFromRoutes(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await expect(
        page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true }),
      ).toBeVisible()

      const expectedWarnings = [W_MAINT_MATEO, W_MAINT_CAL]
      for (const text of new Set(expectedWarnings)) {
        await expect(staleAndWithdrawn_main(page).getByText(text, { exact: true })).toHaveCount(
          expectedWarnings.filter((candidate) => candidate === text).length,
        )
      }
      await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toHaveCount(0)
      await expect(page.getByRole('heading', { name: 'Paper and other ways to apply' })).toHaveCount(0)
      await expect(staleAndWithdrawn_main(page).locator('summary')).toHaveCount(0)
      await expect(staleAndWithdrawn_main(page).locator('a')).toHaveCount(0)
      await expect(page.getByRole('heading', { name: 'Food needed before benefits arrive' })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Print the food checklist' })).toHaveCount(0)
      await expectSourcesListed(page, [...linksOf('ca-san-mateo'), ...linksOf('california')])

      await expect(page.getByRole('button', { name: 'Show the ways to apply', exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Print this route card', exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Not your county? Choose another', exact: true })).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Print the blank assistance worksheet', exact: true }),
      ).toBeVisible()
      await expect(page.getByRole('button', { name: 'Record what happened', exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Choose a different place', exact: true })).toBeVisible()
      await expectStopsMatchFocusable(page)
      await a11y.check('food/stale')
    })

    test('D3 stale California with Alameda County chosen from list shows both warnings and no ZIP chip', async ({
      page,
      a11y,
    }) => {
      await staleAndWithdrawn_openStart(page, STALE_CAL_AND_ALAMEDA)
      await staleAndWithdrawn_openRoutes(page)
      await openCaliforniaFromRoutes(page)
      await pickOption(selectControl(page, 'Choose my county instead'), 'Alameda County')
      await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
      await expect(staleAndWithdrawn_main(page).getByText(/^ZIP \d/)).toHaveCount(0)
      const expectedWarnings = [W_MAINT_ALAMEDA, W_MAINT_CAL]
      for (const text of new Set(expectedWarnings)) {
        await expect(staleAndWithdrawn_main(page).getByText(text, { exact: true })).toHaveCount(
          expectedWarnings.filter((candidate) => candidate === text).length,
        )
      }
      await expect(staleAndWithdrawn_main(page).locator('a')).toHaveCount(0)
      await expectSourcesListed(page, [...linksOf('ca-alameda'), ...linksOf('california')])
      await expectStopsMatchFocusable(page)
      await a11y.check('food/stale')
    })

    test('D4 stale Somewhere else keeps directory link and warns once', async ({ page, a11y }) => {
      await staleAndWithdrawn_openStart(page, firstStaleDay('somewhere-else'))
      await staleAndWithdrawn_openRoutes(page)
      await openSomewhereElseFromRoutes(page)

      await expect(staleAndWithdrawn_main(page).getByText(W_ENTRY_ELSEWHERE, { exact: true })).toHaveCount(1)
      await expect(page.getByRole('heading', { level: 3, name: 'Find the official starting point' })).toBeVisible()
      const directoryLink = staleAndWithdrawn_main(page).getByRole('link', {
        name: 'Open the official state agency directory (opens the official site in a new tab)',
      })
      const elsewhereLinks = linksOf('somewhere-else')
      await expect(directoryLink).toHaveAttribute('href', elsewhereLinks[0]?.url ?? '')
      await expect(staleAndWithdrawn_main(page).getByText(LINK_NOT_WORKING, { exact: true })).toHaveCount(1)
      await expectSourcesListed(page, elsewhereLinks)
      await expectStopsMatchFocusable(page)
      await a11y.check('food/stale')
    })

    test('D5 stale release-card guide keeps questions and replaces example terms with fallback warnings', async ({
      page,
      a11y,
    }) => {
      await staleAndWithdrawn_openStart(page, firstStaleDay('card-guide'))
      await openGuide(page)
      await expect(staleAndWithdrawn_main(page).getByText(W_GUIDE, { exact: true })).toHaveCount(1)

      await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
      await openGuideFold(page, 'Two examples, with their sources')
      const exampleWarnings = [W_EXAMPLE_JPY8, W_EXAMPLE_RP]
      for (const text of new Set(exampleWarnings)) {
        await expect(staleAndWithdrawn_main(page).getByText(text, { exact: true })).toHaveCount(
          exampleWarnings.filter((candidate) => candidate === text).length,
        )
      }
      const jpy8Heading = page.getByRole('heading', { level: 3, name: 'Example: JPY8' })
      const rpHeading = page.getByRole('heading', { level: 3, name: 'Example: Release Pay' })
      await expect(jpy8Heading).toBeVisible()
      await expect(rpHeading).toBeVisible()
      await expect(jpy8Heading.locator('..').locator('a')).toHaveCount(1)
      await expect(jpy8Heading.locator('..').locator('a')).toHaveAttribute('href', linksOf('jpy8')[0]?.url ?? '')
      await expect(rpHeading.locator('..').locator('a')).toHaveCount(1)
      await expect(rpHeading.locator('..').locator('a')).toHaveAttribute('href', linksOf('release-pay')[0]?.url ?? '')
      for (const absent of [
        'Before first use: declining the agreement',
        'After cancellation: the remaining balance',
        'Teller withdrawals',
        'How to ask for the balance',
        'Questions for this example',
      ]) {
        await expect(staleAndWithdrawn_main(page).getByText(absent)).toHaveCount(0)
      }
      await openGuideFold(page, 'Questions to ask & printable sheet')
      await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
        'How can I get my entire remaining balance without issuer fees?',
      )
      const asksHeading = page.getByRole('heading', { level: 3, name: 'Ask which of these apply' })
      await expect(asksHeading).toBeVisible()
      await expect(asksHeading.locator('xpath=following-sibling::ul[1]').locator('li')).toHaveCount(5)
      await a11y.check('card-guide/stale')
    })

    test('D6 stale bank screen keeps bank checklist and shows guide warning once', async ({ page, a11y }) => {
      await staleAndWithdrawn_openStart(page, firstStaleDay('card-guide'))
      await openGuide(page)
      await openBankFromGuide(page)

      await expect(staleAndWithdrawn_main(page).getByText(W_GUIDE, { exact: true })).toHaveCount(1)
      const aside = page.getByRole('complementary', { name: 'Questions to ask at the bank' })
      await expect(aside.getByRole('checkbox')).toHaveCount(6)
      await expect(aside.getByRole('button', { name: 'Print my checklist' })).toBeVisible()
      await a11y.check('bank/stale')
    })

    test('D7 stale card bill screen shows warning and keeps call prep and bill form', async ({ page, a11y }) => {
      await staleAndWithdrawn_openStart(page, firstStaleDay('hardship-request'))
      await staleAndWithdrawn_openCardBill(page)

      await expect(staleAndWithdrawn_main(page).getByText(W_HARDSHIP, { exact: true })).toHaveCount(1)
      await expect(page.getByRole('heading', { level: 2, name: 'Prepare my call' })).toBeVisible()
      await openBillDetails(page)
      await expect(page.getByRole('radiogroup', { name: 'What kind of bill is it?' })).toBeVisible()
      await a11y.check('card-bill/stale')
    })

    test('D8 stale assistance worksheet prepends warning inside About this worksheet and keeps all 12 sections', async ({
      page,
      a11y,
    }) => {
      await staleAndWithdrawn_openStart(page, lastCurrentDay('assistance-worksheet'))
      await staleAndWithdrawn_openRoutes(page)
      await openWorksheetFromRoutes(page)
      const day30Sections = (await page.locator('[data-sheet-section]').allTextContents()).map(staleAndWithdrawn_squash)

      await staleAndWithdrawn_openStart(page, firstStaleDay('assistance-worksheet'))
      await staleAndWithdrawn_openRoutes(page)
      await openWorksheetFromRoutes(page)
      const day31Sections = (await page.locator('[data-sheet-section]').allTextContents()).map(staleAndWithdrawn_squash)

      expect(day31Sections).toHaveLength(12)
      const aboutHeading = staleAndWithdrawn_squash('About this worksheet')
      const day30Body = (day30Sections[0] ?? '').slice(aboutHeading.length)
      expect(day31Sections[0]).toBe(`${aboutHeading}${staleAndWithdrawn_squash(W_SHEET)}${day30Body}`)
      expect(day31Sections.slice(1)).toEqual(day30Sections.slice(1))
      await a11y.check('sheet/stale')
    })

    test('D9 freshness is re-read when the food screen opens again after crossing day 31 without a reload', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('D9 repeats screens that K3 and D2 check')
      await staleAndWithdrawn_openStart(page, CURRENT_CAL_AND_MATEO)
      await staleAndWithdrawn_openRoutes(page)
      await openCaliforniaFromRoutes(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toBeVisible()
      await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)

      await page.clock.setFixedTime(new Date(`${STALE_CAL_AND_MATEO}T12:00:00`))
      await press(page, 'Choose a different place')
      await expect(staleAndWithdrawn_heading(page, ROUTES_HEADING)).toBeFocused()
      await openCaliforniaFromRoutes(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await expect(staleAndWithdrawn_main(page).getByText(W_MAINT_MATEO, { exact: true })).toHaveCount(1)
      await expect(page.getByRole('heading', { name: 'Apply on the official website' })).toHaveCount(0)
    })

    test('D12 stale card bill request sheet prints checked line, warning, Status and version footer', async ({
      page,
      a11y,
    }) => {
      await stubPrint(page)
      await staleAndWithdrawn_openStart(page, firstStaleDay('hardship-request'))
      await staleAndWithdrawn_openCardBill(page)
      await fillCardBillJ1(page, "The card's issuer")
      await press(page, 'Show me what to say')
      await press(page, 'Print call sheet')
      await expect(staleAndWithdrawn_heading(page, 'My card bill request')).toBeFocused()

      const first = staleAndWithdrawn_squash((await page.locator('[data-sheet-section]').first().textContent()) ?? '')
      const checkedPos = first.indexOf(
        staleAndWithdrawn_squash(`Official sources checked ${longDate(checkedDate('hardship-request'))}.`),
      )
      const warnPos = first.indexOf(staleAndWithdrawn_squash(W_HARDSHIP))
      const statusPos = first.indexOf(staleAndWithdrawn_squash('Status'))
      expect(checkedPos).toBeGreaterThanOrEqual(0)
      expect(warnPos).toBeGreaterThan(checkedPos)
      expect(statusPos).toBeGreaterThan(warnPos)
      await expect(page.locator('[data-sheet-footer]')).toContainText('Versions: hardship-request v1')
      await a11y.check('sheet/stale')
    })

    test('E6 pressing an outside link preserves session, history and John 14-day forecast figures', async ({
      page,
      context,
      a11y,
    }) => {
      await staleAndWithdrawn_openStart(page, '2026-12-02')
      await loadExample(page, "John's example")
      await backToStart(page)
      await staleAndWithdrawn_openRoutes(page)
      await openCaliforniaFromRoutes(page)
      await page.getByLabel('ZIP code', { exact: true }).fill('94401')
      await expect(
        page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true }),
      ).toBeVisible()

      const benefitsLink = staleAndWithdrawn_main(page).getByRole('link', {
        name: 'Open BenefitsCal (opens the official site in a new tab)',
      })
      const benefitsUrl = linksOf('california').find((link) => link.id === 'benefitscal')?.url ?? ''
      await expect(benefitsLink.locator('xpath=preceding-sibling::p[1]')).toHaveText(
        'Before I open this link: print or copy my work. This page can lose it while I am away.',
      )
      await expect(benefitsLink.locator('xpath=preceding-sibling::button[1]')).toHaveText('Print or copy my work first')
      const sources = staleAndWithdrawn_main(page).locator('h2', { hasText: 'Official sources' }).locator('..')
      await expect(sources).toContainText(LINK_NOT_WORKING)
      await expect(sources).toContainText(benefitsUrl)

      const beforeLen = await page.evaluate(() => history.length)
      const beforeState = await page.evaluate(() => history.state as unknown)
      const popupPromise = context.waitForEvent('page')
      await benefitsLink.click()
      const popup = await popupPromise
      await popup.close()
      await page.bringToFront()

      await expect(staleAndWithdrawn_heading(page, FOOD_HEADING)).toBeVisible()
      expect(await page.evaluate(() => history.length)).toBe(beforeLen)
      expect(await page.evaluate(() => history.state as unknown)).toEqual(beforeState)
      expect(page.url()).toBe(MAIN_ORIGIN)
      await a11y.check('food/outside-link')

      await page.goBack()
      await page.goBack()
      await page.goBack()
      await expectPicture(page)
      await expect(staleAndWithdrawn_main(page)).toContainText('$178')
      await expect(staleAndWithdrawn_main(page)).toContainText('Fri Dec 11')
      await openDailyPlan(page)
      await expect(staleAndWithdrawn_main(page)).toContainText('$7 short')
      await expect(staleAndWithdrawn_main(page)).toContainText('$37 short')
    })

    test('N2 choosing California or Somewhere else never alters the release-card guide examples', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('N2 repeats the guide screen that ticket 20 checks')
      await staleAndWithdrawn_openStart(page, '2026-12-02')
      await openGuide(page)
      await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
      await openGuideFold(page, 'Two examples, with their sources')
      await expect(page.getByRole('heading', { level: 3, name: /^Example:/ })).toHaveText([
        'Example: JPY8',
        'Example: Release Pay',
      ])
      const initial = (await staleAndWithdrawn_main(page).textContent()) ?? ''

      for (const place of ['california', 'elsewhere'] as const) {
        await press(page, 'All topics')
        await expect(staleAndWithdrawn_heading(page, START_HEADING)).toBeFocused()
        await staleAndWithdrawn_openRoutes(page)
        if (place === 'california') await openCaliforniaFromRoutes(page)
        else await openSomewhereElseFromRoutes(page)
        await press(page, 'Choose a different place')
        await expect(staleAndWithdrawn_heading(page, ROUTES_HEADING)).toBeFocused()
        await press(page, 'All topics')
        await expect(staleAndWithdrawn_heading(page, START_HEADING)).toBeFocused()
        await openGuide(page)
        await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
        await openGuideFold(page, 'Two examples, with their sources')
        expect((await staleAndWithdrawn_main(page).textContent()) ?? '').toBe(initial)
      }
    })

    test('L1 every outside link across food, guide, bank and card-bill screens has linkNotWorking, source text and registered href', async ({
      page,
      a11y,
    }) => {
      a11y.notApplicable('L1 repeats screens that other suites check')
      const allowed = new Set(registerAddresses())
      const checkScreenLinks = async (expectedCount: number, scopeUrls?: Set<string>, requireCensus = false) => {
        const anchors = staleAndWithdrawn_main(page).locator('a[href^="http"]')
        const count = await anchors.count()
        expect(count).toBe(expectedCount)
        await expect(staleAndWithdrawn_main(page).getByText(LINK_NOT_WORKING, { exact: true })).toHaveCount(1)
        const sourcesText =
          (await staleAndWithdrawn_main(page)
            .locator('h2', { hasText: 'Official sources' })
            .locator('..')
            .textContent()) ?? ''
        expect(sourcesText).toContain(LINK_NOT_WORKING)
        for (let i = 0; i < count; i += 1) {
          const link = anchors.nth(i)
          const href = (await link.getAttribute('href')) ?? ''
          expect(allowed.has(href), `unregistered href ${href}`).toBe(true)
          if (scopeUrls !== undefined) expect(scopeUrls.has(href), `unexpected href ${href}`).toBe(true)
          expect(sourcesText).toContain(href)
        }
        if (requireCensus) expect(sourcesText).toContain(zipTableSource.link.url)
      }

      await staleAndWithdrawn_openStart(page, '2026-12-02')
      await staleAndWithdrawn_openRoutes(page)
      await openCaliforniaFromRoutes(page)
      await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
      await expect(
        page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County', exact: true }),
      ).toBeVisible()
      await checkScreenLinks(
        5,
        new Set([...linksOf('ca-san-mateo'), ...linksOf('california')].map((link) => link.url)),
        true,
      )

      await pickOption(selectControl(page, 'Choose my county instead'), 'Alameda County')
      await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, Alameda County', exact: true })).toBeVisible()
      await checkScreenLinks(
        5,
        new Set([...linksOf('ca-alameda'), ...linksOf('california')].map((link) => link.url)),
        true,
      )

      await press(page, 'Choose a different place')
      await openSomewhereElseFromRoutes(page)
      await checkScreenLinks(2, new Set(linksOf('somewhere-else').map((link) => link.url)))

      await staleAndWithdrawn_openStart(page, '2026-12-02')
      await openGuide(page)
      await openGuideFold(page, 'Where’s my fee list?')
      await openGuideFold(page, 'Questions to ask & printable sheet')
      await checkScreenLinks(1)
      await page.getByRole('navigation', { name: 'Release card steps' }).getByRole('button', { name: 'Fees' }).click()
      await openGuideFold(page, 'Two examples, with their sources')
      await checkScreenLinks(2)

      await openBankFromGuide(page)
      await openGuideFold(page, 'What if they turned me down?')
      await openGuideFold(page, `Official sources checked ${longDate(checkedDate('card-guide'))}.`)
      await checkScreenLinks(2)

      await staleAndWithdrawn_openStart(page, '2026-12-02')
      await staleAndWithdrawn_openCardBill(page)
      await fillCardBillJ1(page, "The card's issuer")
      await checkScreenLinks(1)

      await staleAndWithdrawn_openStart(page, '2026-12-02')
      await staleAndWithdrawn_openCardBill(page)
      await fillCardBillJ1(page, 'Someone else')
      await expect(page.getByRole('heading', { level: 2, name: 'Official help with this bill' })).toBeVisible()
      await checkScreenLinks(2)
    })

    test.describe('withdrawn second export: rows V1 to V8', () => {
      test.use({ baseURL: E2E_WITHDRAWN_URL, siteFolder: 'artifacts/withdrawn-export' })

      test('V1 withdrawn document carries meta test-register and the same policy header as out/', async ({
        page,
        a11y,
      }) => {
        a11y.notApplicable('V1 reads the document, not a screen')
        const rules = readHeaderRules(readFileSync('public/vercel.json', 'utf8'))
        const expectedCsp = headersForPath(rules, '/')['Content-Security-Policy']
        expect(expectedCsp).toBeDefined()

        const response = await page.goto('/')
        expect(response?.headers()['content-security-policy']).toBe(expectedCsp)
        await expect(page.locator('meta[name="test-register"]')).toHaveAttribute('content', 'withdrawn')
      })

      test('V2 chooser omits withdrawn California and withdrawn worksheet offer', async ({ page, a11y }) => {
        await staleAndWithdrawn_openStart(page, '2026-12-02')
        await staleAndWithdrawn_openRoutes(page)
        await openPlacesFold(page)
        await expect(
          staleAndWithdrawn_main(page).getByRole('button', { name: 'Somewhere else', exact: true }),
        ).toBeVisible()
        await expect(staleAndWithdrawn_main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
        expect((await staleAndWithdrawn_main(page).textContent()) ?? '').not.toContain('CalFresh')
        await page.getByRole('tab', { name: 'Food benefits', exact: true }).click()
        await expect(
          staleAndWithdrawn_main(page).getByRole('button', { name: 'Print the blank assistance worksheet' }),
        ).toHaveCount(0)
        await expect(staleAndWithdrawn_main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
        await a11y.check('routes/withdrawn')
      })

      test('V3 Somewhere else stays current and omits the withdrawn worksheet offer', async ({ page, a11y }) => {
        a11y.notApplicable('V3 repeats screens that tickets 08 and 21 check')
        await staleAndWithdrawn_openStart(page, '2026-12-02')
        await staleAndWithdrawn_openRoutes(page)
        await openSomewhereElseFromRoutes(page)
        await expect(page.getByText(/more than 30 days ago/)).toHaveCount(0)
        await expect(
          staleAndWithdrawn_main(page).getByRole('link', {
            name: 'Open the official state agency directory (opens the official site in a new tab)',
          }),
        ).toBeVisible()
        await expect(staleAndWithdrawn_main(page).getByText(/worksheet/i)).toHaveCount(0)
        await expect(page.getByRole('button', { name: 'Print the blank assistance worksheet' })).toHaveCount(0)
        await expectStopsMatchFocusable(page)
      })

      test('V4 withdrawn release-card guide shows notice, 3 sources as text, All topics only', async ({
        page,
        a11y,
      }) => {
        await staleAndWithdrawn_openStart(page, '2026-12-02')
        await openGuideWithdrawn(page)
        await expect(
          staleAndWithdrawn_main(page).getByText(`Official sources checked ${longDate(checkedDate('card-guide'))}.`),
        ).toBeVisible()
        await expect(staleAndWithdrawn_main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
        await expectSourcesListed(page, linksOf('card-guide'))
        await expect(staleAndWithdrawn_main(page).locator('a, textarea, input, select')).toHaveCount(0)
        expect(await expectStopsMatchFocusable(page)).toEqual(['All topics'])
        await a11y.check('card-guide/withdrawn')
        await press(page, 'All topics')
        await expect(staleAndWithdrawn_heading(page, START_HEADING)).toBeFocused()
      })

      test('V5 withdrawn card bill screen shows notice, 2 sources as text, All topics only', async ({ page, a11y }) => {
        await staleAndWithdrawn_openStart(page, '2026-12-02')
        await staleAndWithdrawn_openCardBill(page)
        await expect(
          staleAndWithdrawn_main(page).getByText(
            `Official sources checked ${longDate(checkedDate('hardship-request'))}.`,
          ),
        ).toBeVisible()
        await expect(staleAndWithdrawn_main(page).getByText(WITHDRAWN_HARDSHIP_NOTICE, { exact: true })).toHaveCount(1)
        await expectSourcesListed(page, linksOf('hardship-request'))
        await expect(staleAndWithdrawn_main(page).locator('a, textarea, input, select')).toHaveCount(0)
        expect(await expectStopsMatchFocusable(page)).toEqual(['All topics'])
        await a11y.check('card-bill/withdrawn')
      })

      test('V6 withdrawn wins over stale on day 31 for guide, card bill and chooser', async ({ page, a11y }) => {
        a11y.notApplicable('V6 repeats screens that V2, V4 and V5 check')
        const staleAllDay =
          [firstStaleDay('card-guide'), firstStaleDay('hardship-request'), firstStaleDay('california')]
            .toSorted()
            .at(-1) ?? '2027-01-11'
        await staleAndWithdrawn_openStart(page, staleAllDay)
        await openGuideWithdrawn(page)
        await expect(staleAndWithdrawn_main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
        await expect(staleAndWithdrawn_main(page).getByText(W_GUIDE)).toHaveCount(0)

        await press(page, 'All topics')
        await staleAndWithdrawn_openCardBill(page)
        await expect(staleAndWithdrawn_main(page).getByText(WITHDRAWN_HARDSHIP_NOTICE, { exact: true })).toHaveCount(1)
        await expect(staleAndWithdrawn_main(page).getByText(W_HARDSHIP)).toHaveCount(0)

        await press(page, 'All topics')
        await staleAndWithdrawn_openRoutes(page)
        await openPlacesFold(page)
        await expect(staleAndWithdrawn_main(page).getByRole('button', { name: /California/ })).toHaveCount(0)
        expect((await staleAndWithdrawn_main(page).textContent()) ?? '').not.toContain('CalFresh')
      })

      test('V7 new action record place list omits withdrawn California', async ({ page, a11y }) => {
        a11y.notApplicable('V7 repeats the record screen that ticket 22 checks')
        await staleAndWithdrawn_openStart(page, '2026-12-02')
        await staleAndWithdrawn_openRoutes(page)
        await openSomewhereElseFromRoutes(page)
        await press(page, 'Record what happened')
        await expect(staleAndWithdrawn_heading(page, RECORD_HEADING)).toBeFocused()
        await page.getByRole('radio', { name: 'Applying for help from an agency', exact: true }).check()
        const placeGroup = page.getByRole('radiogroup', { name: 'Which place?', exact: true })
        await expect(placeGroup.getByRole('radio')).toHaveCount(1)
        await expect(placeGroup.getByRole('radio', { name: 'Somewhere else', exact: true })).toBeVisible()
      })

      test('V8 full withdrawn journey stays clean under guard and shows withdrawn notice on My week sheet', async ({
        page,
        guard,
        a11y,
      }) => {
        a11y.notApplicable('V8 repeats screens that V2 to V7 and week-sheet check')
        await staleAndWithdrawn_openStart(page, '2026-12-02')
        const assertClean = async () => {
          expect(page.url()).toBe(WITHDRAWN_ORIGIN)
          await guard.check()
        }
        await assertClean()

        await staleAndWithdrawn_openRoutes(page)
        await assertClean()

        await openSomewhereElseFromRoutes(page)
        await assertClean()

        await press(page, 'Record what happened')
        await expect(staleAndWithdrawn_heading(page, RECORD_HEADING)).toBeFocused()
        await page.getByRole('radio', { name: 'Applying for help from an agency', exact: true }).check()
        await assertClean()

        await press(page, 'Back to start')
        await openGuideWithdrawn(page)
        await assertClean()

        await press(page, 'All topics')
        await staleAndWithdrawn_openCardBill(page)
        await assertClean()

        await press(page, 'All topics')
        await loadExample(page, "Dana's example")
        await openWeekSheet(page)
        await page.getByRole('checkbox', { name: 'Questions about getting my card balance back' }).check()
        await expect(staleAndWithdrawn_main(page).getByText(GUIDE_WITHDRAWN_NOTICE, { exact: true })).toHaveCount(1)
        await assertClean()
      })
    })
  })
}
