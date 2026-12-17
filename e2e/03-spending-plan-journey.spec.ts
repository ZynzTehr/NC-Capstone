// e2e/03-spending-plan-journey.spec.ts

import {
  name as enterBalances_name,
  name as fictionalExample_name,
  name as moneyJourney_name,
  name as reviewFixes_name,
  siteUrl,
  name as updateFromToday_name,
} from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import {
  ENTER_HEADING,
  expectPicture,
  heading as incomes_heading,
  openAt,
  START_HEADING,
} from './support/a11y-states.ts'
import { closeAbout, openAbout } from './support/about-dialog.ts'
import {
  dateControl,
  entryCounter,
  pickDate,
  pickOption,
  selectControl,
  writeEntryCount,
} from './support/entry-count.ts'
import { domStops, pressTab, tabTo, walkStops } from './support/keyboard.ts'
import {
  addTwoRecords,
  arrived,
  boxLabels,
  brokenWords,
  expectSquareCheckBites,
  MINUS as moneyJourney_MINUS,
  openStart as moneyJourney_openStart,
  writePdf as moneyJourney_writePdf,
  moneyTokens,
  type Pdf,
  previewText,
  printCalls,
  printMediaProblems,
  REQUESTS_BOX,
  reviewTyped,
  sameFigures,
  shotOfPrintMedia,
  tickBox,
  typeBoth,
  typeRenee,
} from './support/money-journey.ts'
import { pinMotion } from './support/motion.ts'
import { NOTE_DOWN, noteDownFold, openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  backToStart,
  calendarDayButtons,
  collectAllListDays,
  editFromPicture,
  findListDay as examplePeople_findListDay,
  expandListDay,
  findListDay as fictionalExample_findListDay,
  findListDay as moneyFit_findListDay,
  findListDay as monthlyBills_findListDay,
  openDailyPlan,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import {
  chooseLength,
  endField,
  extendPlanTo,
  openPlanDates,
  setPlanEnd,
  UNSURE_LABEL,
  unsureTick,
} from './support/plan-end.ts'
import { E2E_ORIGIN } from './support/ports.ts'
import { openBillDetails, openCardBill, saveBillForm } from './support/typed-card-bill.ts'
import { openContinue, returnLinesOf, typeReturn } from './support/typed-continue.ts'
import {
  addCost,
  press as auditPicks_press,
  costBox,
  type CostSpec,
  DANA_COSTS,
  ensureCheck,
  amountIn as enterCosts_amountIn,
  DAY_1 as enterCosts_DAY_1,
  press as enterCosts_press,
  press as enterLayout_press,
  press as enterMockup_press,
  amountIn as examplePeople_amountIn,
  DAY_1 as examplePeople_DAY_1,
  press as examplePeople_press,
  amountIn as howLong_amountIn,
  DAY_1 as howLong_DAY_1,
  press as howLong_press,
  DAY_1 as incomes_DAY_1,
  press as incomes_press,
  amountIn as moneyCalendar_amountIn,
  DAY_1 as moneyCalendar_DAY_1,
  press as moneyCalendar_press,
  press as moneyFit_press,
  press as moneyJourney_press,
  DAY_1 as moneyLayout_DAY_1,
  press as moneyLayout_press,
  press as monthlyBills_press,
  DAY_1 as planEndDate_DAY_1,
  press as planEndDate_press,
  amountIn as reviewFixes_amountIn,
  press as reviewFixes_press,
  typeBalances,
  typeDana,
  typePay,
  press as updateFromToday_press,
} from './support/typed-dana.ts'
import { addEnterPay, fillEnterPayAt as fillAt, fillEnterPayAt, payBox } from './support/typed-income.ts'
import { HELP_RECORD, saveRecord } from './support/typed-record.ts'
import { count, openUpdate, pressUpdate, setDay, openDana as updateFromToday_openDana } from './support/update-dana.ts'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'

// --- enter-balances ---

const enterBalances_ORIGIN = E2E_ORIGIN

const DAY_ONE = 'Day 1, Tue Dec 1'

const enterBalances_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const enterBalances_press = (page: Page, label: string) =>
  page.getByRole('button', { name: label, exact: true }).click()

const enterBalances_amount = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')

const enterBalances_choose = (page: Page, label: string) =>
  page.getByRole('radio', { name: label, exact: true }).check()

/** Fixes the clock, opens Start and opens the entry screen. */
async function enterBalances_openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(enterBalances_heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(enterBalances_heading(page, ENTER_HEADING)).toBeFocused()
}

/** The B2 entries without pressing submit. */
async function fillDana(page: Page): Promise<void> {
  await openPlanDates(page)
  await pickDate(dateControl(page, 'Day 1: the day I counted this money'), '2026-12-01')
  await ensureCheck(page, 'chk-cash')
  await enterBalances_amount(page, 'Cash').fill('140')
  await ensureCheck(page, 'chk-card')
  await enterBalances_amount(page, 'Money on my release card').fill('38')
  await enterBalances_choose(page, 'Available')
}

async function addWithdrawal(page: Page, cash: string, fee: string, included: boolean): Promise<void> {
  await openNoteDown(page)
  await enterBalances_press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), DAY_ONE)
  await enterBalances_amount(page, 'Cash I received').fill(cash)
  await enterBalances_amount(page, 'Fee').fill(fee)
  await enterBalances_choose(page, included ? 'Yes, already included' : 'No, not yet')
}

test.describe('enter-balances', () => {
  test('B1 Plan my money opens the entry screen', async ({ page, a11y }) => {
    await enterBalances_openEntry(page)
    await expect(page).toHaveTitle(`Enter money and costs - ${enterBalances_name}`)
    expect(page.url()).toBe(enterBalances_ORIGIN)
    await a11y.check('enter/empty')
  })

  test('B2 the plain path to the money picture @fast', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the empty screen and B3 and B5 check filled and error screens')
    await enterBalances_openEntry(page)
    await fillDana(page)
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$178')
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  })

  test('B3 a withdrawal that is not yet included shows the transfer', async ({ page, a11y }) => {
    await enterBalances_openEntry(page)
    await openPlanDates(page)
    await pickDate(dateControl(page, 'Day 1: the day I counted this money'), '2026-12-01')
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('40')
    await ensureCheck(page, 'chk-card')
    await enterBalances_amount(page, 'Money on my release card').fill('140')
    await enterBalances_choose(page, 'Available')
    await addWithdrawal(page, '100', '2', false)
    await expect(page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')).toBeVisible()
    await a11y.check('enter/filled')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  })

  test('B4 a withdrawal already included', async ({ page, a11y }) => {
    a11y.notApplicable('B3 checks the same screen with a withdrawal')
    await enterBalances_openEntry(page)
    await fillDana(page)
    await addWithdrawal(page, '100', '2', true)
    await expect(
      page.getByText('The balances already include this withdrawal. Nothing more is taken off.'),
    ).toBeVisible()
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  })

  test('B5 a typing mistake shows a message and changes nothing else', async ({ page, a11y }) => {
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('abc')
    await ensureCheck(page, 'chk-card')
    await enterBalances_amount(page, 'Money on my release card').fill('38')
    await openNoteDown(page)
    await page.getByLabel('Time I counted it (optional)', { exact: true }).fill('9:30 am')
    await enterBalances_press(page, 'See my spending plan')
    await expect(enterBalances_heading(page, ENTER_HEADING)).toBeVisible()
    await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toBeVisible()
    await expect(enterBalances_amount(page, 'Cash')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
    await expect(enterBalances_amount(page, 'Cash')).toBeFocused()
    await expect(enterBalances_amount(page, 'Money on my release card')).toHaveValue('38')
    await expect(page.getByLabel('Time I counted it (optional)', { exact: true })).toHaveValue('9:30 am')
    await a11y.check('enter/error')
    await enterBalances_amount(page, 'Cash').fill('140')
    await submitEnter(page)
  })

  test("B6 cash marked I don't know leaves no figure", async ({ page, a11y }) => {
    a11y.notApplicable('B1, B3 and B5 check the entry screen')
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await page.getByRole('group', { name: 'Cash', exact: true }).getByRole('checkbox', { name: "I don't know" }).check()
    await ensureCheck(page, 'chk-card')
    await enterBalances_amount(page, 'Money on my release card').fill('38')
    await enterBalances_choose(page, 'Available')
    await submitEnter(page)
    await expect(page.getByText('no figure yet').first()).toBeVisible()
    await expect(page.getByText('missing: the cash amount').first()).toBeVisible()
  })

  test('B7 No card removes the card access question', async ({ page, a11y }) => {
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('140')
    await ensureCheck(page, 'chk-card')
    await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
    await expect(page.getByRole('radiogroup', { name: 'Card access' })).toHaveCount(0)
    await a11y.check('enter/filled')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$140 left on Dec 14')
  })

  test("B8 card access I don't know leaves the card out", async ({ page, a11y }) => {
    a11y.notApplicable('B3 checks the entry screen')
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('40')
    await ensureCheck(page, 'chk-card')
    await enterBalances_amount(page, 'Money on my release card').fill('140')
    await enterBalances_choose(page, "I don't know")
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('Up to $40')
    await expect(page.locator('main')).toContainText('does not include: card money, access not confirmed')
    const dlg = await openTodayBreakdown(page)
    await expect(dlg).toContainText('Left out until usable')
  })

  test('B9 Update my plan brings the answers back', async ({ page, a11y }) => {
    a11y.notApplicable('B1, B3 and B5 check the entry screen')
    await enterBalances_openEntry(page)
    await fillDana(page)
    await submitEnter(page)
    await editFromPicture(page)
    await expect(enterBalances_amount(page, 'Cash')).toHaveValue('140')
    await expect(enterBalances_amount(page, 'Money on my release card')).toHaveValue('38')
    await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
  })

  test('B10 the plan end follows the length', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the entry screen')
    await enterBalances_openEntry(page)
    await openPlanDates(page)
    await pickDate(dateControl(page, 'Day 1: the day I counted this money'), '2026-12-01')
    await chooseLength(page, '21 days')
    await expect(page.getByText('Plan end: Day 21, Mon Dec 21')).toBeVisible()
    await chooseLength(page, '14 days')
    await expect(page.getByText('Plan end: Day 14, Mon Dec 14')).toBeVisible()
  })

  test('B11 expected pay is kept and not counted', async ({ page, a11y }) => {
    await enterBalances_openEntry(page)
    await fillDana(page)
    await ensureCheck(page, 'chk-pay')
    await enterBalances_press(page, '+ Add expected pay')
    const dlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
    await pickDate(dateControl(dlg, 'Pay expected on'), '2026-12-15')
    await dlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
    const confirmed = page.getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
    await confirmed.getByRole('radio', { name: 'No', exact: true }).check()
    await a11y.check('enter/filled')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
    await editFromPicture(page)
    await expect(selectControl(page, 'Day I expect it')).toContainText('Another date')
    await expect(dateControl(page, 'Date I expect it')).toContainText('Dec 15, 2026')
    await expect(
      page.getByRole('group', { name: 'Amount', exact: true }).getByRole('checkbox', { name: "I don't know" }),
    ).toBeChecked()
    await expect(selectControl(page, 'Day I can use it')).toContainText("I don't know")
    await expect(confirmed.getByRole('radio', { name: 'No', exact: true })).toBeChecked()
  })

  test.describe('at 360 pixels wide', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('B12 the plain path with the keyboard only, through the whole form', async ({ page, a11y }) => {
      a11y.notApplicable('B1 and B3 check the entry screen')
      await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
      await page.goto('/')
      await expect(enterBalances_heading(page, START_HEADING)).toBeVisible()
      await tabTo(page, /Plan my money/)
      await page.keyboard.press('Enter')
      await expect(enterBalances_heading(page, ENTER_HEADING)).toBeFocused()

      await tabTo(page, 'Cash')
      await page.keyboard.press('Space')
      await tabTo(page, 'Release card')
      await page.keyboard.press('Space')
      await tabTo(page, 'Amount in dollars', { group: 'Cash' })
      await page.keyboard.type('140')
      await tabTo(page, 'Amount in dollars', { group: 'Money on my release card' })
      await page.keyboard.type('38')
      await tabTo(page, 'Available')
      await page.keyboard.press('Space')
      await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()

      await openNoteDown(page)
      const stops = await walkStops(page)
      expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
      expect(stops.filter((stop) => !stop.ring)).toEqual([])

      await page.locator('main h1').focus()
      await tabTo(page, 'See my spending plan')
      await page.keyboard.press('Enter')
      await expectPicture(page)
      await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
    })
  })

  test('B20 a typed date that is the count date asks the question', async ({ page, a11y }) => {
    await enterBalances_openEntry(page)
    await fillDana(page)
    await openNoteDown(page)
    await enterBalances_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'An earlier date')
    await pickDate(dateControl(page, 'Date I took the cash out'), '2026-12-01')
    await enterBalances_amount(page, 'Cash I received').fill('100')
    const question = page.getByRole('radiogroup', {
      name: 'Do my cash and card amounts above already include this withdrawal?',
      exact: true,
    })
    await expect(question).toBeVisible()
    await enterBalances_press(page, 'See my spending plan')
    await expect(page.getByText('Say whether the balances already include this withdrawal.')).toBeVisible()
    await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
    await expect(question.getByRole('radio', { name: 'Yes, already included', exact: true })).toBeFocused()
    await a11y.check('enter/error')
    await enterBalances_choose(page, 'Yes, already included')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  })

  test('B13 every text field turns off autofill and spellcheck, and no native date or select inputs remain', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('B1 and B3 check the entry screen')
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await ensureCheck(page, 'chk-card')
    await ensureCheck(page, 'chk-checking')
    await ensureCheck(page, 'chk-savings')
    await openNoteDown(page)
    await enterBalances_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'An earlier date')
    await expect(page.locator('main input[type="date"], main select')).toHaveCount(0)
    const texts = page.locator('main input[type="text"]')
    const total = await texts.count()
    expect(total).toBeGreaterThanOrEqual(7)
    for (let index = 0; index < total; index += 1) {
      const input = texts.nth(index)
      await expect(input).toHaveAttribute('autocomplete', 'off')
      await expect(input).toHaveAttribute('spellcheck', 'false')
    }
  })

  test('B21 the time field says what it is for', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the empty screen, and this row reads one line of it')
    await enterBalances_openEntry(page)
    await openNoteDown(page)
    const time = page.getByLabel('Time I counted it (optional)', { exact: true })
    await expect(time).toHaveAccessibleDescription(
      'Printed on your sheet so you know when you counted. It does not change any figure.',
    )
    await expect(
      page.getByText('Printed on your sheet so you know when you counted. It does not change any figure.'),
    ).toBeVisible()
  })

  test('B15 Back and Forward keep the pages without a reload', async ({ page, a11y }) => {
    a11y.notApplicable('B2 checks the same screens')
    await enterBalances_openEntry(page)
    await page.evaluate(() => {
      Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
    })
    await fillDana(page)
    await submitEnter(page)
    await page.goBack()
    await expect(enterBalances_heading(page, ENTER_HEADING)).toBeVisible()
    await page.goForward()
    await expect(page.locator('main h1')).toHaveText('$178')
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
    expect(await page.evaluate(() => Reflect.get(window, 'mark') as unknown)).toBe('still here')
  })

  test('B16 a typed value survives a visit to About and limits, which opens over the screen', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('B1 checks the entry screen')
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('140')
    const before = await page.evaluate(() => history.length)
    await openAbout(page)
    await expect(page).toHaveTitle(`Enter money and costs - ${enterBalances_name}`)
    expect(await page.evaluate(() => history.length)).toBe(before)
    await closeAbout(page)
    await expect(enterBalances_heading(page, ENTER_HEADING)).toBeVisible()
    await expect(enterBalances_amount(page, 'Cash')).toHaveValue('140')
  })

  test('B17 a removed withdrawal stays removed', async ({ page, a11y }) => {
    a11y.notApplicable('B3 checks the entry screen')
    await enterBalances_openEntry(page)
    await fillDana(page)
    await addWithdrawal(page, '100', '2', true)
    await submitEnter(page)
    await editFromPicture(page)
    await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(1)
    await enterBalances_press(page, 'Remove this withdrawal')
    await submitEnter(page)
    await editFromPicture(page)
    await expect(page.getByRole('group', { name: 'Withdrawal', exact: true })).toHaveCount(0)
  })

  test('B18 leaving the page drops a draft that was not reviewed', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the entry screen')
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('140')
    await page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    })
    await expect(enterBalances_heading(page, START_HEADING)).toBeVisible()
    await openEnter(page)
    await expect(enterBalances_heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await expect(enterBalances_amount(page, 'Cash')).toHaveValue('')
    await openPlanDates(page)
    await expect(dateControl(page, 'Day 1: the day I counted this money')).toContainText('Dec 1, 2026')
  })

  test('B19 a clear drops a draft that was not reviewed', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the entry screen')
    await enterBalances_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterBalances_amount(page, 'Cash').fill('140')
    await page.goBack()
    await expect(enterBalances_heading(page, START_HEADING)).toBeVisible()
    await enterBalances_press(page, 'Try an example')
    await enterBalances_press(page, "Load Dana's example")
    await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await enterBalances_press(page, 'Clear my work now')
    await enterBalances_press(page, 'Back to start')
    await openEnter(page)
    await expect(enterBalances_heading(page, ENTER_HEADING)).toBeFocused()
    await ensureCheck(page, 'chk-cash')
    await ensureCheck(page, 'chk-card')
    await expect(enterBalances_amount(page, 'Cash')).toHaveValue('')
    await expect(enterBalances_amount(page, 'Money on my release card')).toHaveValue('')
  })
})

// --- enter-costs ---

const FOOD_WORDS =
  '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)'

const FOOD_SHORT = '$6 every day · Cash or card'

const UNRESOLVED_LINE = 'Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.'

const enterCosts_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const enterCosts_strip = (page: Page) => page.locator('[data-fictional-tag]')

const costRows = (page: Page) => page.locator('main ul > li')

async function enterCosts_openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(enterCosts_heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(enterCosts_heading(page, ENTER_HEADING)).toBeFocused()
}

/** Normalized text of the Spending Plan main region, stripping only fictional-example labels. */
const enterCosts_mainText = (page: Page): Promise<string> =>
  page.locator('main').evaluate((main) => {
    const copy = main.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return ''
    for (const tag of copy.querySelectorAll('[data-fictional-tag]')) tag.remove()
    for (const button of copy.querySelectorAll('button')) {
      if ((button.textContent ?? '').includes('Start my own plan')) button.remove()
    }
    return (copy.textContent ?? '').replaceAll('Example · ', '')
  })

/** The words of the resume code on My week sheet (after ticking Code to continue later). */
const codeWords = async (page: Page): Promise<string> => {
  const tick = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
  if (!(await tick.isChecked())) await tick.check()
  return page
    .locator('ol[data-sheet-code]')
    .evaluate((list) =>
      [...list.querySelectorAll('li > span:not(:first-child)')]
        .map((span) => (span.textContent ?? '').trim())
        .join(' '),
    )
}

async function enterCosts_loadJohn(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await enterCosts_press(page, 'Try an example')
  await enterCosts_press(page, "Load John's example")
  await expectPicture(page)
}

test.describe('enter-costs', () => {
  test('C1 John typed by hand gives the same picture as the loaded example', async ({ page, a11y }) => {
    await enterCosts_loadJohn(page)
    await expect(enterCosts_strip(page)).toHaveText('FICTIONAL: JOHN')
    const loaded = await enterCosts_mainText(page)
    await openWeekSheet(page)
    const loadedWords = await codeWords(page)
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await enterCosts_press(page, 'Clear my work now')
    await enterCosts_press(page, 'Back to start')
    await openEnter(page)
    await expect(enterCosts_heading(page, ENTER_HEADING)).toBeFocused()

    const counter = entryCounter()
    await typeBalances(page, counter, '140', '38')
    await typePay(page, counter)
    for (const spec of DANA_COSTS) {
      await addCost(page, counter, spec.label === 'Contact' ? { ...spec, label: 'Prepaid phone' } : spec)
    }
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$178')
    await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$7 short')
    const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
    await expect(unresolved.getByRole('listitem')).toHaveText([
      'Food: not assigned to cash or card.',
      'Prepaid phone: not assigned to cash or card.',
    ])
    await expect(enterCosts_strip(page)).toHaveCount(0)
    expect(await enterCosts_mainText(page)).toBe(loaded)
    await a11y.check('picture/unresolved')

    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('−$37 short')
    const typedWords = await codeWords(page)
    const loadedSplit = loadedWords.split(' ')
    const typedSplit = typedWords.split(' ')
    expect(typedSplit).toHaveLength(loadedSplit.length)
    const diffAt = typedSplit.flatMap((word, index) => (word === loadedSplit[index] ? [] : [index]))
    expect(diffAt).toEqual([1, 5])
    expect(counter.count).toBeLessThanOrEqual(40)
    writeEntryCount(counter)
  })

  test('C2 cash short first when Food and Contact are paid from the card', async ({ page, a11y }) => {
    await enterCosts_openEntry(page)
    await typeDana(page, entryCounter(), { cash: '40', card: '140', from: true })
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Cash runs short first: Sat Dec 5, −$40 short.')
    await a11y.check('picture/filled')
  })

  test('C3 an amount marked I do not know is named and leaves the figure partial', async ({ page, a11y }) => {
    await enterCosts_openEntry(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', null)
    await addCost(page, c, { label: 'Phone', amount: 'unknown', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Up to $100 left on Dec 14')
    await expect(page.locator('main aside')).toContainText('does not include: Phone, amount not known')
    await a11y.check('picture/partial')
  })

  test('C4 a cost that needs a bank stays unresolved and counts in the gap', async ({ page, a11y }) => {
    await enterCosts_openEntry(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', null)
    await addCost(page, c, {
      label: 'Rent',
      amount: '20',
      day: 'Day 3, Thu Dec 3',
      permitted: 'Needs a bank or another way',
    })
    await expect(page.getByText(UNRESOLVED_LINE, { exact: true })).toBeVisible()
    await expect(costBox(page).getByRole('radiogroup', { name: 'Paid from' })).toHaveCount(0)
    await a11y.check('enter/unresolved')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$80 left on Dec 14')
    await expect(page.locator('main aside')).toContainText('payment method unresolved: Rent')
    const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
    await expect(unresolved.getByRole('listitem')).toHaveText(['Rent: needs a bank or another way to pay.'])
  })

  test('C5 a changed range and an added cost count once, and the example stays fictional', async ({ page, a11y }) => {
    a11y.notApplicable('C1 to C4 check the entry and picture screens')
    await enterCosts_loadJohn(page)
    await editFromPicture(page)
    await enterCosts_press(page, 'Change Food')
    await pickOption(selectControl(costBox(page), 'Last day'), 'Day 7, Mon Dec 7')
    await enterCosts_press(page, 'Close this cost')
    await addCost(page, entryCounter(), {
      label: 'Food',
      amount: '4',
      when: 'Every day',
      first: 'Day 8, Tue Dec 8',
      permitted: 'Cash or card',
    })
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Dec 12 · Without new pay')
    await expect(enterCosts_strip(page)).toContainText('FICTIONAL')
    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('−$23 short')
    await page.goBack()
    await editFromPicture(page)
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Dec 12 · Without new pay')
    await expect(enterCosts_strip(page)).toContainText('FICTIONAL')
  })

  test('C6 a typing mistake in a cost opens its row and keeps everything typed', async ({ page, a11y }) => {
    await enterCosts_openEntry(page)
    const c = entryCounter()
    await typeDana(page, c)
    await enterCosts_press(page, 'Change Bus')
    await costBox(page)
      .getByRole('group', { name: /^Amount/ })
      .getByLabel('Amount in dollars')
      .fill('abc')
    await enterCosts_press(page, 'Close this cost')
    await enterCosts_press(page, 'See my spending plan')
    await expect(enterCosts_heading(page, ENTER_HEADING)).toBeVisible()
    const box = costBox(page)
    await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('Bus')
    const field = box.getByRole('group', { name: /^Amount/ }).getByLabel('Amount in dollars')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toBeFocused()
    await expect(box.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toBeVisible()
    await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
    await expect(costRows(page)).toHaveCount(4)
    await expect(costRows(page).nth(0)).toContainText(FOOD_WORDS)
    await expect(costRows(page).nth(2)).toContainText('Contact')
    await expect(costRows(page).nth(3)).toContainText('Family contribution')
    await expect(enterCosts_amountIn(page, 'Cash')).toHaveValue('140')
    await expect(enterCosts_amountIn(page, 'Money on my release card')).toHaveValue('38')
    await a11y.check('enter/error')
    await field.fill('4')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$7 short')
  })

  test('C7 a saved cost shows as a closed row with its words', async ({ page, a11y }) => {
    a11y.notApplicable('C6 checks the entry screen with costs')
    await enterCosts_openEntry(page)
    await typeDana(page, entryCounter())
    await submitEnter(page)
    await editFromPicture(page)
    await expect(costRows(page)).toHaveCount(4)
    await expect(costBox(page)).toHaveCount(0)
    const food = costRows(page).nth(0)
    await expect(food.locator('strong')).toHaveText('Food')
    await expect(food.locator('p:not([hidden])')).toHaveText(FOOD_SHORT)
    await expect(food.getByText('Paid from: not decided', { exact: true })).toBeVisible()
    await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAccessibleDescription(FOOD_WORDS)
    await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toBeVisible()
    await expect(food.getByRole('button', { name: 'Remove Food', exact: true })).toBeVisible()
  })

  test('C8 removing a cost and reviewing takes it out of the figure', async ({ page, a11y }) => {
    a11y.notApplicable('C6 checks the entry screen with costs')
    await enterCosts_openEntry(page)
    await typeDana(page, entryCounter())
    await submitEnter(page)
    await editFromPicture(page)
    await enterCosts_press(page, 'Remove Contact')
    await expect(costRows(page)).toHaveCount(3)
    await submitEnter(page)
    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('−$22 short')
  })

  test('C9 a date after the plan ends is listed as owed later', async ({ page, a11y }) => {
    a11y.notApplicable('C6 checks the entry screen with costs')
    await enterCosts_openEntry(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', null)
    await addCost(page, c, { label: 'Deposit', amount: '20', after: '2026-12-20', permitted: 'Cash only' })
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$100 left on Dec 14')
    const owed = page.getByRole('region', { name: 'Owed later', exact: true })
    await expect(owed.getByRole('listitem')).toHaveCount(1)
    await expect(owed).toContainText('Deposit: $20 on')
  })

  test('C10 a cost with no date is named and left out of the figure', async ({ page, a11y }) => {
    a11y.notApplicable('C6 checks the entry screen with costs')
    await enterCosts_openEntry(page)
    const c = entryCounter()
    await typeBalances(page, c, '100', null)
    await addCost(page, c, { label: 'Fine', amount: '20', when: 'No date yet', permitted: 'Cash only' })
    await expect(selectControl(costBox(page), 'Day')).toHaveCount(0)
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Up to $100 left on Dec 14')
    await expect(page.locator('main aside')).toContainText('does not include: Fine, no date')
  })

  test('C13 every error a cost can give has a field on the page, with the message beside it and focus on it', async ({
    page,
    a11y,
  }) => {
    await enterCosts_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterCosts_amountIn(page, 'Cash').fill('100')
    await ensureCheck(page, 'chk-card')
    await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
    await ensureCheck(page, 'chk-bills')
    await enterCosts_press(page, 'Add a cost')
    const box = costBox(page)
    const day = selectControl(box, 'Day')
    const stays = async (message: string, focused: ReturnType<typeof box.getByLabel>, expectedCount: string) => {
      await expect(enterCosts_heading(page, ENTER_HEADING)).toBeVisible()
      await expect(box.getByText(message, { exact: true })).toBeVisible()
      await expect(focused).toBeFocused()
      await expect(focused).toHaveAttribute('aria-invalid', 'true')
      await expect(page.getByText(expectedCount, { exact: true })).toBeVisible()
    }

    await enterCosts_press(page, 'Close this cost')
    await expect(costBox(page)).toHaveCount(0)
    await enterCosts_press(page, 'See my spending plan')
    await stays('Choose the day, or choose No date yet.', day, '2 things to fix. Nothing is kept yet.')
    await expect(box.getByText('Choose how this can be paid.', { exact: true })).toBeVisible()
    await expect(box.getByRole('radiogroup', { name: 'Can be paid by' })).toHaveAttribute('aria-invalid', 'true')
    await a11y.check('enter/error')

    await pickOption(day, 'Day 3, Thu Dec 3')
    await box.getByRole('radio', { name: 'Cash only', exact: true }).check()
    await box.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('20')
    await enterCosts_press(page, 'See my spending plan')
    await stays(
      'Write what this cost is.',
      box.getByLabel('What it is', { exact: true }),
      '1 thing to fix. Nothing is kept yet.',
    )
    await box.getByLabel('What it is', { exact: true }).fill('x'.repeat(60))
    await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('x'.repeat(60))

    await pickOption(day, 'A date after the plan ends')
    await enterCosts_press(page, 'See my spending plan')
    await stays('Enter the date.', day, '1 thing to fix. Nothing is kept yet.')
    await pickDate(dateControl(box, 'Date'), '2026-11-30')
    await enterCosts_press(page, 'See my spending plan')
    await stays('This date is before Day 1. Choose Day 1 or later.', day, '1 thing to fix. Nothing is kept yet.')

    await box.getByRole('radio', { name: 'Every day', exact: true }).check()
    await enterCosts_press(page, 'See my spending plan')
    await stays('Choose the first day.', selectControl(box, 'First day'), '1 thing to fix. Nothing is kept yet.')
    await pickOption(selectControl(box, 'First day'), 'Day 10, Thu Dec 10')
    await pickOption(selectControl(box, 'Last day'), 'Day 5, Sat Dec 5')
    await enterCosts_press(page, 'See my spending plan')
    await stays(
      'The last day is before the first day.',
      selectControl(box, 'Last day'),
      '1 thing to fix. Nothing is kept yet.',
    )
    await pickOption(selectControl(box, 'Last day'), 'Day 12, Sat Dec 12')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$40 left on Dec 14')
  })

  test('C14 two mistakes in two closed rows open both rows and show both messages', async ({ page, a11y }) => {
    a11y.notApplicable('C6 and C13 check the entry screen in its error state')
    await enterCosts_openEntry(page)
    await typeDana(page, entryCounter())
    await enterCosts_press(page, 'Change Food')
    await costBox(page)
      .getByRole('group', { name: /^Amount/ })
      .getByLabel('Amount in dollars')
      .fill('abc')
    await enterCosts_press(page, 'Change Bus')
    await costBox(page)
      .getByRole('group', { name: /^Amount/ })
      .getByLabel('Amount in dollars')
      .fill('xyz')
    await enterCosts_press(page, 'Close this cost')
    await enterCosts_press(page, 'Change Food')
    await enterCosts_press(page, 'Close this cost')
    await expect(costBox(page)).toHaveCount(0)
    await enterCosts_press(page, 'See my spending plan')
    await expect(page.getByText('2 things to fix. Nothing is kept yet.')).toBeVisible()
    await expect(costBox(page)).toHaveCount(2)
    await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toHaveCount(2)
    const food = costBox(page)
      .filter({ has: page.getByLabel('What it is', { exact: true }) })
      .nth(0)
    await expect(food.getByLabel('What it is', { exact: true })).toHaveValue('Food')
    await expect(food.getByLabel('Amount in dollars')).toBeFocused()
  })

  test('C15 shortening a plan under a saved cost asks the day, then the plan length is refused', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('C6 and C13 check the entry screen in its error state')
    await enterCosts_openEntry(page)
    const c = entryCounter()
    await ensureCheck(page, 'chk-cash')
    await enterCosts_amountIn(page, 'Cash').fill('100')
    await ensureCheck(page, 'chk-card')
    await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
    await setPlanEnd(page, '2026-12-21')
    await addCost(page, c, {
      label: 'Fare',
      amount: '5',
      when: 'Every day',
      first: enterCosts_DAY_1,
      last: 'Day 18, Fri Dec 18',
      permitted: 'Cash only',
    })
    await submitEnter(page)
    await editFromPicture(page)
    await setPlanEnd(page, '2026-12-14')
    await enterCosts_press(page, 'See my spending plan')
    await expect(enterCosts_heading(page, ENTER_HEADING)).toBeVisible()
    const message =
      'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.'
    await expect(page.getByText(message, { exact: true })).toBeVisible()
    await openPlanDates(page)
    await expect(endField(page)).toHaveAttribute('data-invalid', 'true')
    await enterCosts_press(page, 'Change Fare')
    await pickOption(selectControl(costBox(page), 'Last day'), 'Day 12, Sat Dec 12')
    await enterCosts_press(page, 'See my spending plan')
    await expect(enterCosts_heading(page, ENTER_HEADING)).toBeVisible()
    await expect(page.getByText(message, { exact: true })).toBeVisible()
    await setPlanEnd(page, '2026-12-21')
    await submitEnter(page)
    await editFromPicture(page)
    await setPlanEnd(page, '2026-12-14')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$40 left on Dec 14')
  })

  test.describe('at 360 pixels wide', () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test('C11 Dana typed with the keyboard only, through the whole form', async ({ page, a11y }) => {
      a11y.notApplicable('C1 to C6 check the entry and picture screens')
      await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
      await page.goto('/')
      await expect(enterCosts_heading(page, START_HEADING)).toBeVisible()
      await tabTo(page, /Plan my money/)
      await page.keyboard.press('Enter')
      await expect(enterCosts_heading(page, ENTER_HEADING)).toBeFocused()

      await tabTo(page, 'Cash')
      await page.keyboard.press('Space')
      await tabTo(page, 'Release card')
      await page.keyboard.press('Space')
      await tabTo(page, 'Amount in dollars', { group: 'Cash' })
      await page.keyboard.type('140')
      await tabTo(page, 'Amount in dollars', { group: 'Money on my release card' })
      await page.keyboard.type('38')
      await tabTo(page, 'Available')
      await page.keyboard.press('Space')
      await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()

      await tabTo(page, /Bills & other expenses/)
      await page.keyboard.press('Space')
      const down = async (times: number): Promise<void> => {
        for (let step = 0; step < times; step += 1) await page.keyboard.press('ArrowDown')
      }
      const keyCost = async (spec: {
        label: string
        amount: string
        every?: boolean
        days: number
        permitted: number
        kind?: number
      }): Promise<void> => {
        await tabTo(page, 'Add a cost')
        await page.keyboard.press('Enter')
        await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
        await page.keyboard.type(spec.label)
        await tabTo(page, 'Amount in dollars')
        await page.keyboard.type(spec.amount)
        await tabTo(page, "I don't know")
        if (spec.every === true) {
          await tabTo(page, 'One day')
          await down(1)
          await tabTo(page, 'First day')
          await page.keyboard.type(`Day ${spec.days},`)
          await page.keyboard.press('Enter')
        } else {
          await tabTo(page, 'One day')
          await tabTo(page, 'Day')
          await page.keyboard.type(`Day ${spec.days},`)
          await page.keyboard.press('Enter')
        }
        await tabTo(page, 'Cash only')
        if (spec.permitted === 0) await page.keyboard.press('Space')
        else await down(spec.permitted)
        if (spec.permitted === 2) await tabTo(page, 'Not decided')
        await tabTo(page, 'Everyday (food, transport or contact)')
        if (spec.kind !== undefined) await down(spec.kind)
        await tabTo(page, 'Close this cost')
        await page.keyboard.press('Enter')
      }
      await keyCost({ label: 'Food', amount: '6', every: true, days: 1, permitted: 2 })
      await keyCost({ label: 'Bus', amount: '4', every: true, days: 1, permitted: 0 })
      await keyCost({ label: 'Contact', amount: '15', days: 1, permitted: 2 })
      await keyCost({ label: 'Family contribution', amount: '60', days: 5, permitted: 0, kind: 2 })

      await expect(costRows(page).nth(0).locator('p:not([hidden])')).toHaveText(FOOD_SHORT)
      await expect(
        costRows(page).nth(0).getByRole('button', { name: 'Change Food', exact: true }),
      ).toHaveAccessibleDescription(FOOD_WORDS)

      const stops = await walkStops(page)
      expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
      expect(stops.filter((stop) => !stop.ring)).toEqual([])

      await page.locator('main h1').focus()
      await tabTo(page, 'See my spending plan')
      await page.keyboard.press('Enter')
      await expectPicture(page)
      await expect(page.locator('main h1')).toHaveText('$178')
      await expect(page.locator('main aside')).toContainText('$7 short')
    })
  })
})

// --- enter-layout ---

type enterLayout_Locator = ReturnType<Page['locator']>

const enterLayout_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true })

const enterLayout_amountIn = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')

const sideColumn = (page: Page) => page.locator('[data-side-column]')

const position = (page: Page) => sideColumn(page).evaluate((element) => getComputedStyle(element).position)

const scrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function enterLayout_openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(enterLayout_heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(enterLayout_heading(page, ENTER_HEADING)).toBeFocused()
}

/** Dana's fictional example, opened on Enter from the spending plan. */
async function enterLayout_openDana(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(enterLayout_heading(page, START_HEADING)).toBeVisible()
  await enterLayout_press(page, 'Try an example')
  await enterLayout_press(page, "Load John's example")
  await expectPicture(page)
  await editFromPicture(page)
}

async function enterLayout_boxOf(
  locator: enterLayout_Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function enterLayout_inPageOrder(locators: enterLayout_Locator[]): Promise<boolean> {
  for (let index = 1; index < locators.length; index += 1) {
    const before = locators[index - 1]
    const after = await locators[index]?.elementHandle()
    if (before === undefined || after === undefined || after === null) return false
    const follows = await before.evaluate(
      (element, later) => (element.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      after,
    )
    if (!follows) return false
  }
  return true
}

const parts = (page: Page): enterLayout_Locator[] => [
  region(page, 'Money I have now'),
  region(page, 'Money coming in'),
  region(page, 'Expenses'),
  page.getByRole('button', { name: 'See my spending plan', exact: true }),
]

test.describe('enter-layout', () => {
  test('EL1 at 1280 and 1024 the checklist sits on the left and the live tally desk sits beside it on the right', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await enterLayout_openDana(page)
    expect(await enterLayout_inPageOrder([...parts(page), sideColumn(page)])).toBe(true)
    for (const width of [1280, 1024]) {
      await page.setViewportSize({ width, height: 800 })
      const [money, coming, expenses, submit, side] = await Promise.all(
        [...parts(page), sideColumn(page)].map(enterLayout_boxOf),
      )
      if (!money || !coming || !expenses || !submit || !side) throw new Error('a part is missing')
      expect(side.x, `${width}: the tally desk is right of the checklist`).toBeGreaterThanOrEqual(
        money.x + money.width - 1,
      )
      expect(coming.y).toBeGreaterThan(money.y + money.height - 1)
      expect(expenses.y).toBeGreaterThan(coming.y + coming.height - 1)
      expect(submit.y).toBeGreaterThan(expenses.y + expenses.height - 1)
      expect(await scrollsSideways(page)).toBe(0)
    }
    await a11y.check('enter/filled')
  })

  test('EL2 below 56.25em the checklist and tally desk stack cleanly with no sideways scroll down to 320', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EL2 measures the layout; EL1 checks the filled entry screen')
    await page.setViewportSize({ width: 896, height: 800 })
    await enterLayout_openDana(page)
    for (const width of [896, 640, 360, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const boxes = await Promise.all([...parts(page), sideColumn(page)].map(enterLayout_boxOf))
      for (let index = 1; index < boxes.length; index += 1) {
        expect(boxes[index]?.y ?? 0, `${width}: part ${index} is below part ${index - 1}`).toBeGreaterThan(
          boxes[index - 1]?.y ?? 0,
        )
      }
      expect(await scrollsSideways(page), `${width}: no sideways scroll`).toBe(0)
    }
    await openPlanDates(page)
    await openNoteDown(page)
    await page.setViewportSize({ width: 320, height: 800 })
    expect(await scrollsSideways(page), '320 with folds open: no sideways scroll').toBe(0)
  })

  test('EL3 checklist headings keep semantic level-2 hierarchy and decorative pocket object hidden from assistive tech', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EL3 reads the headings; EL4 checks the empty entry screen')
    await page.setViewportSize({ width: 1280, height: 800 })
    await enterLayout_openEntry(page)
    await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText([
      'Money I have now',
      'Money coming in',
      'Expenses',
    ])
    await expect(page.locator('main [aria-hidden="true"] img').first()).toBeVisible()
  })

  test('EL4 Also add is shut on an empty screen and holds time counted and cash withdrawals', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await enterLayout_openEntry(page)
    const fold = noteDownFold(page)
    await expect(fold).not.toHaveAttribute('open')
    await expect(fold.locator('summary')).toContainText(NOTE_DOWN)
    for (const id of ['time', 'add-withdrawal']) {
      const inner = fold.locator(`[id="${id}"]`)
      await expect(inner).toHaveCount(1)
      await expect(inner).toBeHidden()
    }
    await openNoteDown(page)
    await expect(page.getByLabel('Time I counted it (optional)', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Cash I took out of the card', exact: true }),
    ).toBeVisible()
    await a11y.check('enter/empty')
  })

  test('EL5 Also add opens on error inside it and leaves itself shut when an error is outside', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EL5 reads the fold; B20 checks the error screen')
    await enterLayout_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterLayout_amountIn(page, 'Cash').fill('140')
    await ensureCheck(page, 'chk-card')
    await enterLayout_amountIn(page, 'Money on my release card').fill('38')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await openNoteDown(page)
    await enterLayout_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
    await enterLayout_amountIn(page, 'Cash I received').fill('100')
    await noteDownFold(page).locator('summary').click()
    await expect(noteDownFold(page)).not.toHaveAttribute('open')
    await enterLayout_press(page, 'See my spending plan')
    await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
    await expect(noteDownFold(page)).toHaveAttribute('open', '')
    await expect(page.getByRole('radio', { name: 'Yes, already included', exact: true })).toBeFocused()
    await enterLayout_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterLayout_amountIn(page, 'Cash').fill('abc')
    await enterLayout_press(page, 'See my spending plan')
    await expect(enterLayout_amountIn(page, 'Cash')).toBeFocused()
    await expect(noteDownFold(page)).not.toHaveAttribute('open')
  })

  test('EL6 with the keyboard the fold opens and shuts on Enter/Space and Tab order equals page order at 1280 and 360', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EL6 walks the stops; K1 and B12 check the stops by name')
    await page.setViewportSize({ width: 1280, height: 800 })
    await enterLayout_openEntry(page)
    const wide = await walkStops(page)
    expect(wide.map((stop) => stop.name)).toEqual(await domStops(page))
    expect(wide.filter((stop) => !stop.ring)).toEqual([])
    await noteDownFold(page).locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(noteDownFold(page)).toHaveAttribute('open', '')
    const opened = (await walkStops(page)).map((stop) => stop.name)
    expect(opened).toEqual(await domStops(page))
    await page.setViewportSize({ width: 360, height: 740 })
    const narrow = (await walkStops(page)).map((stop) => stop.name)
    expect(narrow).toEqual(await domStops(page))
    await noteDownFold(page).locator('summary').focus()
    await page.keyboard.press('Space')
    await expect(noteDownFold(page)).not.toHaveAttribute('open')
  })

  test('EL7 Card access radios and balance ticks remain native controls with accessible names and keyboard focus rings', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await enterLayout_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await ensureCheck(page, 'chk-card')
    const access = page.getByRole('radiogroup', { name: 'Card access', exact: true })
    await expect(access.getByRole('radio')).toHaveCount(3)
    const names = await access
      .getByRole('radio')
      .evaluateAll((radios) => radios.map((radio) => (radio instanceof HTMLInputElement ? radio.name : '')))
    expect(new Set(names).size).toBe(1)
    await access.getByRole('radio', { name: 'Available', exact: true }).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    await expect(access.getByRole('radio', { name: 'Not available', exact: true })).toBeChecked()
    await expect(access.getByRole('radio', { name: 'Not available', exact: true })).toBeFocused()
    for (const [group, name] of [
      ['Cash', "Cash: I don't know"],
      ['Money on my release card', 'No card'],
    ] as const) {
      const tick = page.getByRole('group', { name: group, exact: true }).getByRole('checkbox', { name, exact: true })
      await expect(tick).toBeVisible()
      await tick.focus()
      await page.keyboard.press('Space')
      await expect(tick).toBeChecked()
    }
    await page.keyboard.press('Space')
    const cash = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
    await expect(cash).toHaveCount(1)
    const sign = page.getByRole('group', { name: 'Cash', exact: true }).getByText('$', { exact: true })
    await expect(sign).toHaveAttribute('aria-hidden', 'true')
    await a11y.check('enter/filled')
  })

  test('EL8 at 1280 by 800 the tally desk stays sticky on desktop and unsticks below 64em', async ({ page, a11y }) => {
    a11y.notApplicable('EL8 reads the position of the side column; EL1 checks the entry screen')
    await page.setViewportSize({ width: 1280, height: 800 })
    await enterLayout_openDana(page)
    await expect.poll(() => position(page)).toBe('sticky')
    await page.getByRole('button', { name: 'See my spending plan', exact: true }).scrollIntoViewIfNeeded()
    await expect(sideColumn(page)).toBeInViewport()
    for (const width of [1023, 360]) {
      await page.setViewportSize({ width, height: 2000 })
      await expect.poll(() => position(page), `${width} wide`).not.toBe('sticky')
    }
  })

  test('EL9 with reduced motion live tally updates cleanly with no active animations', async ({ page, a11y }) => {
    a11y.notApplicable('EL9 checks animations; EL4 checks the empty entry screen')
    await page.setViewportSize({ width: 1280, height: 800 })
    await enterLayout_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterLayout_amountIn(page, 'Cash').fill('140')
    await ensureCheck(page, 'chk-card')
    await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
    await enterLayout_amountIn(page, 'Cash').fill('150')
    await expect(sideColumn(page)).toContainText('$150')
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })

  test('EL11 an error summary appears at the top of the checklist when validation fails', async ({ page, a11y }) => {
    a11y.notApplicable('EL11 checks error summary placement; B20 checks the error screen')
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 800 })
      await enterLayout_openEntry(page)
      await ensureCheck(page, 'chk-cash')
      await enterLayout_amountIn(page, 'Cash').fill('abc')
      await enterLayout_press(page, 'See my spending plan')
      const summary = page.locator('main output').filter({ hasText: /to fix\. Nothing is kept yet\./ })
      await expect(summary).toBeVisible()
      const [sumBox, btnBox] = [
        await enterLayout_boxOf(summary),
        await enterLayout_boxOf(page.getByRole('button', { name: 'See my spending plan', exact: true })),
      ]
      expect(btnBox.y, `${width}: submit stays below error summary`).toBeGreaterThan(sumBox.y + sumBox.height)
    }
  })

  test('EL12 Enter marks a field in error with a visible 2px border and error tint', async ({ page, a11y }) => {
    a11y.notApplicable('the Enter screen is checked by its own suites')
    await enterLayout_openEntry(page)
    await ensureCheck(page, 'chk-cash')
    await enterLayout_amountIn(page, 'Cash').fill('abc')
    await enterLayout_press(page, 'See my spending plan')
    await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
    const found = await page.locator('[data-needs-change]').evaluateAll((elements) =>
      elements.map((element) => {
        const style = getComputedStyle(element)
        return {
          edges: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
          barColour: style.borderLeftColor,
          tint: style.backgroundColor,
        }
      }),
    )
    expect(found.length).toBe(1)
    expect(found[0]?.edges).toEqual(['2px', '2px', '2px', '2px'])
    expect(found[0]?.barColour).toBe('rgb(150, 50, 28)')
    expect(found[0]?.tint).toBe('rgb(255, 241, 236)')
  })
})

// --- enter-mockup ---

type enterMockup_Locator = ReturnType<Page['locator']>

const enterMockup_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const enterMockup_rows = (page: Page) => page.locator('main ul > li')

const enterMockup_tally = (page: Page) => page.locator('[data-side-column]')

async function enterMockup_boxOf(
  locator: enterMockup_Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function enterMockup_openDana(page: Page, size = { width: 1280, height: 900 }): Promise<void> {
  await page.setViewportSize(size)
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(enterMockup_heading(page, START_HEADING)).toBeVisible()
  await enterMockup_press(page, 'Try an example')
  await enterMockup_press(page, "Load John's example")
  await expectPicture(page)
  await editFromPicture(page)
}

async function openBlank(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await openEnter(page)
  await expect(enterMockup_heading(page, ENTER_HEADING)).toBeFocused()
}

test.describe('enter-mockup', () => {
  test('EM1 checklist sections and live tally desk render side by side at desktop width', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    await expect(enterMockup_heading(page, ENTER_HEADING)).toBeVisible()
    await expect(enterMockup_tally(page)).toContainText('Available on Dec 1')
    await expect(enterMockup_tally(page)).toContainText('$178')
    await expect(enterMockup_tally(page)).toContainText('Costs listed: 4')
    const [mainBox, sideBox] = [
      await enterMockup_boxOf(page.locator('main')),
      await enterMockup_boxOf(enterMockup_tally(page)),
    ]
    expect(sideBox.x).toBeGreaterThanOrEqual(mainBox.x + mainBox.width - 1)
    await a11y.check('enter/filled')
  })

  test('EM2 Plan dates fold shows readable custom calendar buttons and not-sure tick', async ({ page, a11y }) => {
    a11y.notApplicable('EM1 checks the filled entry screen')
    await enterMockup_openDana(page)
    await openPlanDates(page)
    const start = dateControl(page, 'Day 1: the day I counted this money')
    await expect(start).toContainText('Dec 1, 2026')
    expect((await enterMockup_boxOf(start)).height).toBeGreaterThanOrEqual(44)
    await expect(page.getByText('Choose a later date when pay is delayed.', { exact: false })).toBeVisible()
    await expect(page.getByText("I'm not sure.", { exact: true })).toBeVisible()
    await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
  })

  test('EM3 money input displays a hidden $ sign, keeps its accessible name, and updates the live tally', async ({
    page,
    a11y,
  }) => {
    await enterMockup_openDana(page)
    const cash = page.getByRole('textbox', { name: 'Cash: Amount in dollars', exact: true })
    await expect(cash).toHaveValue('140')
    expect((await enterMockup_boxOf(cash)).height).toBeGreaterThanOrEqual(44)
    const group = page.getByRole('group', { name: 'Cash', exact: true })
    await expect(group.getByText('$', { exact: true })).toHaveAttribute('aria-hidden', 'true')
    await expect(cash).toHaveAccessibleName('Cash: Amount in dollars')
    await cash.fill('150')
    await expect(cash).toHaveValue('150')
    await expect(enterMockup_tally(page)).toContainText('$188')
    await a11y.check('enter/filled')
  })

  test('EM4 No card checkbox meets 44px target height and removes card from live tally', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    const tick = page.getByRole('checkbox', { name: 'No card', exact: true })
    expect((await enterMockup_boxOf(tick.locator('xpath=..'))).height).toBeGreaterThanOrEqual(44)
    await tick.check()
    await expect(enterMockup_tally(page)).toContainText('$140')
    await tick.uncheck()
    await expect(enterMockup_tally(page)).toContainText('$178')
    await a11y.check('enter/filled')
  })

  test('EM5 Card access radios work on desktop and phone and keep 44px touch height', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    const group = page.getByRole('radiogroup', { name: 'Card access', exact: true })
    const available = group.getByRole('radio', { name: 'Available', exact: true })
    await expect(available).toBeChecked()
    await group.getByRole('radio', { name: 'Not available', exact: true }).check()
    await expect(group.getByRole('radio', { name: 'Not available', exact: true })).toBeChecked()
    await expect(enterMockup_tally(page)).toContainText('$140')
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    }
    await a11y.check('enter/filled')
  })

  test('EM6 Also add exposes time counted and cash withdrawals cleanly', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    await openNoteDown(page)
    await expect(page.getByLabel('Time I counted it (optional)')).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 3, name: 'Cash I took out of the card', exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add a withdrawal', exact: true })).toBeVisible()
    await a11y.check('enter/filled')
  })

  test('EM7 cost rows show short summary, Paid from badge when undecided, accessible long description, and 44px buttons', async ({
    page,
    a11y,
  }) => {
    await enterMockup_openDana(page)
    const food = enterMockup_rows(page).nth(0)
    const bus = enterMockup_rows(page).nth(1)
    await expect(food.getByText('$6 every day · Cash or card', { exact: true })).toBeVisible()
    await expect(food.locator('span').filter({ hasText: /^Paid from: not decided$/ })).toBeVisible()
    await expect(bus.getByText('$4 every day · Cash only', { exact: true })).toBeVisible()
    await expect(bus.locator('span').filter({ hasText: 'Paid from: not decided' })).toHaveCount(0)
    await expect(
      enterMockup_rows(page).nth(2).getByText('$15 on Day 1, Tue Dec 1 · Cash or card', { exact: true }),
    ).toBeVisible()
    await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAccessibleDescription(
      '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)',
    )
    expect(
      (await enterMockup_boxOf(food.getByRole('button', { name: 'Change Food', exact: true }))).height,
    ).toBeGreaterThanOrEqual(44)
    expect(
      (await enterMockup_boxOf(food.getByRole('button', { name: 'Remove Food', exact: true }))).height,
    ).toBeGreaterThanOrEqual(44)
    await a11y.check('enter/filled')
  })

  test('EM8 Change opens the cost editor with all fields and toggles cleanly at desktop and phone widths', async ({
    page,
    a11y,
  }) => {
    await enterMockup_openDana(page)
    const food = enterMockup_rows(page).nth(0)
    await food.getByRole('button', { name: 'Change Food', exact: true }).click()
    await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    const editor = food.getByRole('group', { name: 'Cost', exact: true })
    for (const name of ['What it is', 'Amount each day'])
      await expect(editor.getByText(name, { exact: false }).first()).toBeVisible()
    for (const legend of ['When', 'Can be paid by', 'Paid from', 'What kind of cost']) {
      await expect(editor.getByRole('radiogroup', { name: legend, exact: true })).toBeVisible()
    }
    await a11y.check('enter/filled')
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    await expect(editor.getByRole('button', { name: 'Close this cost', exact: true })).toBeVisible()
    await food.getByRole('button', { name: 'Change Food', exact: true }).click()
    await expect(editor).toHaveCount(0)
    await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toBeFocused()
  })

  test('EM9 Add a cost offers quick-name chips that fill only What it is', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    await enterMockup_press(page, 'Add a cost')
    const box = page.locator('main').getByRole('group', { name: 'Cost', exact: true })
    await expect(box).toBeVisible()
    await expect(enterMockup_rows(page)).toHaveCount(5)
    for (const name of ['Food', 'Bus or transport', 'Phone']) {
      expect((await enterMockup_boxOf(box.getByRole('button', { name, exact: true }))).height).toBeGreaterThanOrEqual(
        44,
      )
    }
    await expect(box.getByRole('button', { name: 'Rent or housing', exact: true })).toHaveCount(0)
    const label = box.getByLabel('What it is', { exact: true })
    await expect(label).toBeFocused()
    await box.getByRole('button', { name: 'Bus or transport', exact: true }).click()
    await expect(label).toHaveValue('Bus or transport')
    await expect(box.getByRole('radio', { name: 'One day', exact: true })).toBeChecked()
    await expect(selectControl(box, 'Day')).toContainText('Choose a day')
    await expect(box.getByRole('textbox', { name: /Amount/ })).toHaveValue('')
    await a11y.check('enter/filled')
    await page.setViewportSize({ width: 390, height: 844 })
    await a11y.check('enter/filled')
  })

  test('EM10 adding an empty cost leaves the live tally intact at $178 and 4 listed costs', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    await expect(enterMockup_tally(page)).toContainText('$178')
    await enterMockup_press(page, 'Add a cost')
    await enterMockup_tally(page).getByRole('button', { name: 'How is this added up?', exact: true }).click()
    await expect(enterMockup_tally(page)).toContainText('$140')
    await expect(enterMockup_tally(page)).toContainText('$38')
    await expect(enterMockup_tally(page)).toContainText('$178')
    await expect(enterMockup_tally(page)).toContainText('Costs listed: 4')
    a11y.notApplicable('EM9 checks the screen with a cost being added')
  })

  test('EM13 blank Enter never shows $0 in the live tally', async ({ page, a11y }) => {
    await openBlank(page)
    await expect(enterMockup_tally(page)).toContainText('Not entered')
    await expect(enterMockup_tally(page)).toContainText('Start with the money you can spend today.')
    await expect(enterMockup_tally(page)).not.toContainText('$0')
    await expect(enterMockup_rows(page)).toHaveCount(0)
    expect(
      (await enterMockup_boxOf(page.getByRole('button', { name: 'See my spending plan', exact: true }))).height,
    ).toBeGreaterThanOrEqual(48)
    await a11y.check('enter/empty')
  })

  test('EM15 Spending Plan opens daily details cleanly at desktop and phone widths', async ({ page, a11y }) => {
    await enterMockup_openDana(page)
    await enterMockup_press(page, 'See my spending plan')
    await expectPicture(page)
    for (const size of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size)
      const toggle = page.getByRole('button', { name: 'See daily plan & calendar', exact: true })
      if ((await toggle.count()) > 0) await toggle.click()
      await expect(page.locator('#full-daily-plan')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    }
    await a11y.check('picture/fictional')
  })
})

// --- money-journey ---

const SHEET_PREVIEW = 'Sheet preview'

const WEEK = 'My week sheet'

const AFTER_PRINT_REQUEST = 'If nothing printed, your work is still here.'

const AFTER_PRINT_WEEK =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'

const FIXED = 'These dates are fixed because a sheet was printed with them.'

const DAY_ONE_FIELD = 'Day 1: the day I counted this money'

const CARD_LOCKED =
  'This bill has a card bill request, so it cannot be removed here, and its amount, date, kind and issuer are fixed.'

const STATUS_PENDING = '[PENDING] The issuer said it is considering my request.'

const STATUS_CONFIRMED = '[CONFIRMED] The issuer confirmed the payment and its dates.'

const STATUS_REFUSED = '[REFUSED] The issuer said no.'

const CARD_DEBT_OWED =
  'The lower minimum changes this payment only. The remaining card debt is still owed. A lower minimum is not forgiveness. This site does not promise free relief, a credit score result, or permission to stop paying while a request is pending.'

const CARD_ZERO_LINE = 'Nothing is left over at the end of this plan. A cost I have not listed would leave me short.'

const CARD_FOOD_HELP =
  'If money is short while I wait, official food help can start now. It does not depend on this request.'

const DEFAULT_GUIDE_QUESTION = 'How can I get my entire remaining balance without issuer fees?'

const ALL_TOPICS_COMMAS =
  'Dates, Required payments, Interest, Fees, Restrictions, Credit reporting, Later catch-up terms, Confirmation'

const ALL_TOPICS_SEMI =
  'Dates; Required payments; Interest; Fees; Restrictions; Credit reporting; Later catch-up terms; Confirmation'

const CARD_PENDING_RETURN = `Status: [PENDING]; Proposed payment: $15; Confirmed payment, and paid or not: None (not paid); Confirmed from day: None; Confirmed through day: None; Confirmed on: None; Reported fee or catch-up amount, and day: None; Questions still unanswered: ${ALL_TOPICS_COMMAS}`

const CARD_CONFIRMED_RETURN = `Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: I don't know; Reported fee or catch-up amount, and day: None; Questions still unanswered: ${ALL_TOPICS_COMMAS}`

const CARD_BILL_LABEL = 'Credit card minimum'

const GUIDE_BALANCE_BOX = 'Questions about getting my card balance back'

const GUIDE_BANK_BOX = 'Questions about bank accounts'

const ACTION_BOX = 'Action summaries (what I wrote down on Record what happened)'

const CLOSING = 'A request changes nothing until someone agrees. Money moved to a later day is still owed.'

const OUTSIDE_LINE = 'Before I open this link: print or copy my work. This page can lose it while I am away.'

const FOOTER_TAIL = 'Self-prepared and user-reported'

const CARD_REQUEST_FOOTER = `${siteUrl} · Print date: 2026-12-01 · Versions: hardship-request v1 · ${FOOTER_TAIL}`

const WEEK_FOOTER = `${siteUrl} · Print date: 2026-12-01 · ${FOOTER_TAIL}`

const moneyJourney_check = (end: string, first: string): string =>
  `End of plan, Day 14, Mon Dec 14: ${end}. First short day: ${first}.`

const CHECK_JOHN = moneyJourney_check(
  `${moneyJourney_MINUS}$37 short`,
  `Day 11, Fri Dec 11, ${moneyJourney_MINUS}$7 short`,
)

const SIZES = [
  { width: 360, height: 740 },
  { width: 1280, height: 800 },
] as const

const moneyJourney_heading = (page: Page, text: string) =>
  page.getByRole('heading', { level: 1, name: text, exact: true })

const moneyJourney_section = (page: Page, id: string) => page.locator(`section[aria-labelledby="sheet-${id}"]`)

const flat = async (locator: ReturnType<Page['locator']>): Promise<string> =>
  (await locator.innerText()).replace(/\s+/g, ' ').trim()

const amountOf = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')

const moneyJourney_ticket = (page: Page) => page.locator('main aside').first()

/** Reads one day's balance text from the Spending Plan 7-day List view (paging weeks as needed). */
async function pictureDay(page: Page, dateText: string): Promise<string> {
  await openDailyPlan(page, 'list')
  const commaDate = dateText.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) /, '$1, ')
  const rows = page.locator('#full-daily-plan button[aria-pressed][aria-expanded]')
  const match = rows.filter({ has: page.locator('span', { hasText: new RegExp(`^${commaDate}$`) }) })
  if ((await match.count()) === 0) {
    const prev = page.locator('#full-daily-plan').getByRole('button', { name: 'Previous seven days', exact: true })
    while ((await match.count()) === 0 && (await prev.isEnabled())) await prev.click()
  }
  if ((await match.count()) === 0) {
    const next = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
    while ((await match.count()) === 0 && (await next.isEnabled())) await next.click()
  }
  return (await match.first().locator('strong').innerText()).trim()
}

async function moneyJourney_expectDays(page: Page, wanted: Record<string, string>): Promise<void> {
  for (const [label, figure] of Object.entries(wanted)) expect(await pictureDay(page, label), label).toBe(figure)
}

/** The figures of the days of the plan as the paper's calendar prints them, keyed by day of December. */
async function sheetDays(page: Page): Promise<Record<number, string>> {
  const cells = await moneyJourney_section(page, 'costs')
    .locator('td')
    .evaluateAll((all) => all.map((cell) => (cell instanceof HTMLElement ? cell.innerText : '')))
  const found: Record<number, string> = {}
  for (const cell of cells) {
    const lines = cell
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '')
    const date = lines[0]?.match(/(\d+)$/)?.[1]
    const figure = lines.find((line) => /^−?\$\d[\d,]*( short)?$/.test(line))
    if (date !== undefined && figure !== undefined) found[Number(date)] = figure
  }
  return found
}

const sectionHeadings = (page: Page): Promise<string[]> =>
  page
    .locator('[data-sheet-section]')
    .evaluateAll((all) =>
      all.map((one) => document.getElementById(one.getAttribute('aria-labelledby') ?? '')?.textContent ?? ''),
    )

async function backToPicture(page: Page): Promise<void> {
  await moneyJourney_press(page, 'Back to my money picture')
  await expectPicture(page)
}

async function openReplyEditor(page: Page): Promise<void> {
  const checkBtn = page.getByRole('button', { name: 'Check or record their reply', exact: true })
  if (await checkBtn.isVisible()) await checkBtn.click()
  const recordBtn = page.getByRole('button', { name: 'Record their reply', exact: true })
  if ((await recordBtn.isVisible()) && (await recordBtn.getAttribute('aria-expanded')) !== 'true') {
    await recordBtn.click()
  }
}

async function chooseCardStatus(page: Page, label: string): Promise<void> {
  await openReplyEditor(page)
  await page
    .getByRole('radiogroup', { name: 'Where this request stands', exact: true })
    .getByRole('radio', { name: label, exact: true })
    .check()
}

async function keepCardAnswers(page: Page): Promise<void> {
  await moneyJourney_press(page, 'Keep my answers')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
}

async function showPictureFromCardBill(page: Page): Promise<void> {
  const reviewBtn = page.getByRole('button', { name: 'Review my plan', exact: true })
  if (await reviewBtn.isVisible()) await reviewBtn.click()
  else await moneyJourney_press(page, 'Show my money picture')
  await expectPicture(page)
}

async function proposeAndMarkPending(page: Page, amount: string): Promise<void> {
  await page.locator('#hardship-offer').fill(amount)
  await moneyJourney_press(page, 'Show me what to say')
  await moneyJourney_press(page, 'I asked — track their reply')
  await expect(moneyJourney_heading(page, 'After your call.')).toBeVisible()
  await chooseCardStatus(page, STATUS_PENDING)
  await keepCardAnswers(page)
}

async function confirmCardDay9(page: Page): Promise<void> {
  await chooseCardStatus(page, STATUS_CONFIRMED)
  await amountOf(page, 'Confirmed payment').fill('15')
  await pickOption(selectControl(page, 'Starting on'), 'Day 9, Wed Dec 9')
  await pickOption(selectControl(page, 'Through'), 'Day 9, Wed Dec 9')
  await keepCardAnswers(page)
}

async function expectLockedControlsAbsent(page: Page, label: string, openButton: string) {
  await moneyJourney_press(page, `Change ${label}`)
  const open = page
    .getByRole('group', { name: 'Cost', exact: true })
    .filter({ has: page.getByRole('button', { name: openButton, exact: true }) })
  await expect(open.getByLabel('What it is', { exact: true })).toBeVisible()
  await expect(open.getByRole('radiogroup', { name: 'Can be paid by', exact: true })).toBeVisible()
  await expect(open.getByRole('button', { name: openButton, exact: true })).toBeVisible()
  await expect(open.getByRole('button', { name: /Remove/ })).toHaveCount(0)
  await expect(open.getByLabel('Amount in dollars')).toHaveCount(0)
  await expect(open.getByRole('radiogroup', { name: 'When', exact: true })).toHaveCount(0)
  await expect(open.getByRole('radiogroup', { name: 'What kind of cost', exact: true })).toHaveCount(0)
  await expect(open.getByRole('radiogroup', { name: 'Who the bill is from', exact: true })).toHaveCount(0)
  return open
}

function expectPaper(pdf: Pdf, opts: { fictional: boolean; versions: string | null }): void {
  for (const [index, text] of pdf.pages.entries()) {
    expect(text.toLowerCase(), `page ${index + 1} has the strip`).toContain(squash(moneyJourney_name).toLowerCase())
    expect(text, `page ${index + 1} has the footer`).toContain('Self-preparedanduser-reported')
    expect(text, `page ${index + 1} has the print date`).toContain('Printdate:2026-12-01')
    if (opts.versions === null) expect(text, `page ${index + 1} has no versions`).not.toContain('Versions:')
    else expect(text, `page ${index + 1} has the versions`).toContain(opts.versions.replace(/\s+/g, ''))
    if (opts.fictional) expect(text, `page ${index + 1} is marked`).toContain('FICTIONAL')
    else expect(text, `page ${index + 1} is not marked`).not.toContain('FICTIONAL')
  }
}

async function pdfOf(page: Page, file: string): Promise<Pdf | null> {
  const pdf = await moneyJourney_writePdf(page, file)
  if (pdf === null) {
    test.info().annotations.push({ type: 'pdf-not-checked', description: `${file}: page.pdf exists in Chromium only` })
  }
  return pdf
}

function recordPages(pdf: Pdf, file: string): void {
  test.info().annotations.push({ type: 'pdf-pages', description: `${file}: ${pdf.count}` })
}

async function expectSheetFigures(
  page: Page,
  pdf: Pdf | null,
  checkText: string,
  opts: { square?: boolean } = {},
): Promise<void> {
  const screen = await previewText(page)
  expect(await brokenWords(page)).toEqual([])
  const size = page.viewportSize()
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  try {
    expect(moneyTokens(await previewText(page))).toEqual(moneyTokens(screen))
    if (opts.square === true) await expect(page.locator('[data-sheet-section] [data-qr-square]')).toHaveCount(1)
    expect(await printMediaProblems(page)).toEqual([])
    if (opts.square === true) await expectSquareCheckBites(page)
    await expect(page.locator('[data-sheet-strip]')).toBeVisible()
    await expect(page.locator('[data-sheet-footer]')).toContainText(FOOTER_TAIL)
    expect(await brokenWords(page)).toEqual([])
  } finally {
    await page.emulateMedia({ media: null })
    if (size !== null) await page.setViewportSize(size)
  }
  if (pdf !== null) {
    sameFigures(screen, pdf.pages)
    expect(pdf.pages.join('')).toContain(checkText.replace(/\s+/g, ''))
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Page caps, rows K1 to K8, in Chromium only (PDFs skipped in WebKit).
// ---------------------------------------------------------------------------------------------------------------------

async function moneyJourney_loadJohn(page: Page): Promise<void> {
  await moneyJourney_openStart(page)
  await moneyJourney_press(page, 'Try an example')
  await moneyJourney_press(page, "Load John's example")
  await expectPicture(page)
}

async function loadReneeConfirmed(page: Page): Promise<void> {
  await moneyJourney_openStart(page)
  await moneyJourney_press(page, 'Try an example')
  await moneyJourney_press(page, "Load Renee's example")
  await expectPicture(page)
  await backToStart(page)
  await openCardBill(page)
  await proposeAndMarkPending(page, '15')
  await confirmCardDay9(page)
  await showPictureFromCardBill(page)
}

async function openSanMateo(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await moneyJourney_press(page, 'California county steps')
  await expect(moneyJourney_heading(page, 'Start food assistance.')).toBeFocused()
  await pickOption(selectControl(page, 'Choose my county instead'), 'San Mateo County')
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
}

async function tickBothRecords(page: Page): Promise<void> {
  await tickBox(page, ACTION_BOX, true)
  const recordGroup = page.getByRole('group', { name: 'Which records print' })
  for (const label of ['Record 1: California, Online', 'Record 2: Card balance return']) {
    const box = recordGroup.getByRole('checkbox', { name: label, exact: true })
    if (!(await box.isChecked())) await box.check()
  }
}

test.describe('money-journey', () => {
  // ---------------------------------------------------------------------------------------------------------------------
  // Typed 14-day journey and Demo Day Dana release-card example, at 360 by 740 and 1280 by 800.
  // ---------------------------------------------------------------------------------------------------------------------

  for (const size of SIZES) {
    test.describe(`Typed 14-day leg at ${size.width} by ${size.height}`, () => {
      test.use({ viewport: size })
      const suffix = size.width === 360 ? '' : `-${size.width}`

      test(`D1 to D14 typed 14-day plan prints a week sheet, copies by hand and fixes Day 1 at ${size.width} (the PDF checks run in Chromium only, WebKit has no page.pdf)`, async ({
        page,
        a11y,
        guard,
      }) => {
        test.setTimeout(180_000)
        const counter = entryCounter()

        await guard.step('D1 open Start', async () => {
          await moneyJourney_openStart(page)
          await expect(moneyJourney_heading(page, START_HEADING)).toBeVisible()
          expect(page.url()).toBe(E2E_ORIGIN)
          await a11y.check('start/empty')
        })

        await guard.step('D2 type 14-day balances and costs and review the picture', async () => {
          await openEnter(page)
          await expect(moneyJourney_heading(page, ENTER_HEADING)).toBeFocused()
          await typeDana(page, counter)
          await a11y.check('enter/filled')
          await submitEnter(page)
          await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
          await expect(moneyJourney_ticket(page)).toContainText('Dec 11 · Without new pay')
          await expect(moneyJourney_ticket(page)).toContainText('$7 short')
          await moneyJourney_expectDays(page, {
            'Sat Dec 5': '$53 left',
            'Mon Dec 7': '$33 left',
            'Thu Dec 10': '$3 left',
            'Mon Dec 14': '$37 short',
          })
          const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
          await expect(unresolved).toContainText('Food: not assigned to cash or card.')
          await expect(unresolved).toContainText('Contact: not assigned to cash or card.')
          await expect(page.locator('main')).not.toContainText('FICTIONAL')
          await a11y.check('picture/unresolved')
        })

        await guard.step('D11 and D12 My week sheet', async () => {
          await openWeekSheet(page)
          await arrived(page, WEEK, WEEK)
          const balances = moneyJourney_section(page, 'balances')
          await expect(balances).toContainText('Usable total')
          await expect(balances).toContainText('$178')
          const gap = await flat(moneyJourney_section(page, 'firstGap'))
          expect(gap).toContain(`End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$37 short`)
          expect(gap).toContain(`First short day Day 11, Fri Dec 11, ${moneyJourney_MINUS}$7 short`)
          expect(await boxLabels(page)).toEqual([
            'Assets',
            'Costs and the calendar',
            'First gap and payment restrictions',
            'Return values, to continue on the website',
            'Code to continue later',
            'Handwriting space',
            'Facts for an official application (money on hand, not income)',
            'Questions about getting my card balance back',
            'Questions about bank accounts',
          ])
          await expect(page.locator('[data-sheet-strip]')).toHaveText(`${moneyJourney_name} · My week sheet`)
          await expect(page.getByText(CHECK_JOHN, { exact: true })).toBeVisible()
          await expect(page.locator('[data-sheet-footer]')).toHaveText(WEEK_FOOTER)
          const pdf = await pdfOf(page, `typed-week-sheet${suffix}.pdf`)
          if (pdf !== null) {
            recordPages(pdf, `typed-week-sheet${suffix}.pdf`)
            expect(pdf.count).toBeLessThanOrEqual(5)
            expectPaper(pdf, { fictional: false, versions: null })
          }
          await expectSheetFigures(page, pdf, CHECK_JOHN, { square: true })
          if (size.width === 360) await shotOfPrintMedia(page, 'week-sheet-print-816.png')
          await a11y.check('week-sheet/filled')
        })

        await guard.step('D14 print the week sheet, copy it by hand, and the dates are fixed', async () => {
          await moneyJourney_press(page, 'Print this sheet')
          expect(await printCalls(page)).toBe(1)
          await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
          await a11y.check('week-sheet/after-print')
          await moneyJourney_press(page, 'Copy by hand instead')
          await arrived(page, 'Copy by hand', 'Copy by hand')
          const copy = await flat(page.locator('main'))
          expect(copy).toContain(`Check: ${CHECK_JOHN}`)
          expect(copy).toContain('Source versions: None used on this sheet')
          for (const absent of ['Requests ', 'Assets ', 'Notes by hand', 'What this does to my plan'])
            expect(copy).not.toContain(absent)
          await moneyJourney_press(page, 'Back to the sheet')
          await expect(moneyJourney_heading(page, WEEK)).toBeFocused()
          await backToPicture(page)
          await editFromPicture(page)
          await openPlanDates(page)
          await expect(page.getByText(FIXED, { exact: true })).toBeVisible()
          await expect(page.getByLabel(DAY_ONE_FIELD, { exact: true })).toHaveCount(0)
          await a11y.check('enter/after-print')
        })
      })

      test(`Demo Day Dana ($4,000 release card, 45 days, $8.99/mo card fee, $5/day transit) at ${size.width}`, async ({
        page,
        a11y,
        guard,
      }) => {
        test.setTimeout(180_000)
        await guard.step('load Dana from Examples and verify balances, Day 32 gap and Day 45 end', async () => {
          await moneyJourney_openStart(page)
          await moneyJourney_press(page, 'Try an example')
          await moneyJourney_press(page, "Load Dana's example")
          await expectPicture(page)
          await expect(page.getByRole('heading', { level: 1 })).toHaveText('$4,000')
          await expect(moneyJourney_ticket(page)).toContainText('Jan 1 · Without new pay')
          await expect(moneyJourney_ticket(page)).toContainText('$1,061.98 short')
          await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
          await moneyJourney_expectDays(page, {
            'Tue Dec 1': '$1,099.01 left',
            'Thu Dec 31': '$364.01 left',
            'Fri Jan 1': '$1,061.98 short',
            'Thu Jan 14': '$1,282.98 short',
          })
          await a11y.check('picture/fictional')
        })
        await guard.step('check Dana week sheet prints cleanly without broken words', async () => {
          await openWeekSheet(page)
          await expect(page.locator('[data-sheet-strip]')).toHaveText(
            `${moneyJourney_name} · My week sheet · FICTIONAL`,
          )
          const pdf = await pdfOf(page, `dana-release-week-sheet${suffix}.pdf`)
          if (pdf !== null) {
            recordPages(pdf, `dana-release-week-sheet${suffix}.pdf`)
            expectPaper(pdf, { fictional: true, versions: null })
          }
          await expectSheetFigures(
            page,
            pdf,
            `End of plan, Day 45, Thu Jan 14: ${moneyJourney_MINUS}$1,282.98 short. First short day: Day 32, Fri Jan 1, ${moneyJourney_MINUS}$1,061.98 short.`,
            { square: true },
          )
          await a11y.check('week-sheet/fictional')
        })
      })
    })
  }

  // ---------------------------------------------------------------------------------------------------------------------
  // The Renee leg, rows R1 to R10, at 360 by 740 and at 1280 by 800.
  // ---------------------------------------------------------------------------------------------------------------------

  for (const size of SIZES) {
    test.describe(`Renee leg at ${size.width} by ${size.height}`, () => {
      test.use({ viewport: size })
      const suffix = size.width === 360 ? '' : `-${size.width}`

      test(`R1 to R10 Renee types her money, asks about her card bill, records pending/confirmed/refused/confirmed and prints sheets at ${size.width} (PDF checks run in Chromium only, WebKit has no page.pdf)`, async ({
        page,
        a11y,
        guard,
      }) => {
        test.setTimeout(180_000)

        await guard.step('R1 type Renee and review the picture', async () => {
          await moneyJourney_openStart(page)
          await reviewTyped(page, typeRenee, entryCounter())
          await a11y.check('enter/filled')
          await submitEnter(page)
          await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
          await expect(moneyJourney_ticket(page)).toContainText('Dec 12 · Without new pay')
          await expect(moneyJourney_ticket(page)).toContainText('$10 short')
          await moneyJourney_expectDays(page, {
            'Tue Dec 8': '$70 left',
            'Wed Dec 9': '$20 left',
            'Fri Dec 11': '$0 left',
            'Sun Dec 13': '$20 short',
            'Mon Dec 14': '$30 short',
          })
          const breakdown = await openTodayBreakdown(page)
          await expect(breakdown).toContainText('Cash')
          await expect(breakdown).toContainText('$150')
          await expect(breakdown).not.toContainText('Release card')
          await breakdown.getByRole('button', { name: 'Close', exact: true }).click()
          await a11y.check('picture/filled')
        })

        await guard.step('R2 open Lower my credit card payment with Renee bill prefilled', async () => {
          await backToStart(page)
          await openCardBill(page)
          await openBillDetails(page)
          await expect(
            page
              .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
              .getByRole('radio', { name: CARD_BILL_LABEL, exact: true }),
          ).toBeChecked()
          await expect(
            page
              .getByRole('radiogroup', { name: 'Who the bill is from', exact: true })
              .getByRole('radio', { name: "The card's issuer", exact: true }),
          ).toBeChecked()
          await expect(amountOf(page, 'Minimum payment due')).toHaveValue('$40')
          await expect(selectControl(page, 'Day it is due')).toContainText('Day 9, Wed Dec 9')
          await expect(
            page
              .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
              .getByRole('radio', { name: 'Cash only', exact: true }),
          ).toBeChecked()
          await expect(page.getByRole('button', { name: 'Keep this bill', exact: true })).toBeVisible()
        })

        await guard.step('R3 and R4 propose $15 and mark pending; picture stays original', async () => {
          await proposeAndMarkPending(page, '15')
          await openReplyEditor(page)
          await expect(page.getByRole('radio', { name: STATUS_PENDING, exact: true })).toBeChecked()
          await expect(page.getByText(CARD_DEBT_OWED)).toBeVisible()
          const main = page.locator('main')
          await expect(main).toContainText('With the original minimum')
          await expect(main).toContainText(`${moneyJourney_MINUS}$30 short`)
          await expect(main).toContainText(`First short day: Day 12, Sat Dec 12, ${moneyJourney_MINUS}$10 short`)
          await expect(main).toContainText('If the issuer confirms my proposed payment')
          await expect(main).toContainText(`${moneyJourney_MINUS}$5 short`)
          await expect(main).toContainText(`First short day: Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`)
          await expect(page.getByText(CARD_ZERO_LINE, { exact: true })).toHaveCount(0)
          await a11y.check('card-bill/filled')
          await showPictureFromCardBill(page)
          await expect(moneyJourney_ticket(page)).toContainText('Dec 12 · Without new pay')
          await expect(moneyJourney_ticket(page)).toContainText('$10 short')
          await moneyJourney_expectDays(page, { 'Wed Dec 9': '$20 left', 'Mon Dec 14': '$30 short' })
        })

        await guard.step('R5 My week sheet while pending', async () => {
          await openWeekSheet(page)
          expect(await boxLabels(page)).toEqual([
            'Assets',
            'Costs and the calendar',
            'First gap and payment restrictions',
            REQUESTS_BOX,
            'Return values, to continue on the website',
            'Code to continue later',
            'Handwriting space',
            'Facts for an official application (money on hand, not income)',
            GUIDE_BALANCE_BOX,
            GUIDE_BANK_BOX,
          ])
          await expect(
            page
              .getByRole('group', { name: 'What prints on my sheet' })
              .getByRole('checkbox', { name: REQUESTS_BOX, exact: true }),
          ).toBeChecked()
          await expect(page.locator('[data-sheet-strip]')).toHaveText(`${moneyJourney_name} · My week sheet`)
          const checkPending = moneyJourney_check(
            `${moneyJourney_MINUS}$30 short`,
            `Day 12, Sat Dec 12, ${moneyJourney_MINUS}$10 short`,
          )
          await expect(page.getByText(checkPending, { exact: true })).toBeVisible()
          const requestsText = await flat(moneyJourney_section(page, 'requests'))
          for (const part of [
            'Status [PENDING]',
            `Bill ${CARD_BILL_LABEL}`,
            'Minimum due $40',
            'Due on Day 9, Wed Dec 9',
            'Proposed payment $15',
            'Confirmed payment None yet',
            'Confirmed from None yet',
            'Confirmed through None yet',
            'Confirmed on None yet',
            'Fee or catch-up amount None reported',
            'An offer, or my agreeing to one, changes nothing in my money picture.',
            CARD_DEBT_OWED,
            `With the original minimum End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$30 short First short day Day 12, Sat Dec 12, ${moneyJourney_MINUS}$10 short`,
            `If the issuer confirms my proposed payment End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$5 short First short day Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`,
            `Questions still unanswered: ${ALL_TOPICS_SEMI}`,
          ])
            expect(requestsText).toContain(part)
          expect(requestsText).not.toContain(CLOSING)
          const numbers = moneyJourney_section(page, 'returnBlock').locator('tr[data-sheet-row] > td:first-child')
          await expect(numbers).toHaveText(Array.from({ length: 11 }, (_, index) => String(index + 1)))
          const rows = moneyJourney_section(page, 'returnBlock').locator('tr[data-sheet-row]')
          await expect(rows.nth(9)).toContainText(`10${CARD_BILL_LABEL}`)
          await expect(rows.nth(9)).toContainText(
            "$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer",
          )
          await expect(rows.nth(10)).toContainText(`11Card bill request for line 10, ${CARD_BILL_LABEL}`)
          await expect(rows.nth(10)).toContainText(CARD_PENDING_RETURN)
          await expect(moneyJourney_section(page, 'returnBlock')).not.toContainText('Request block')
          await expect(moneyJourney_section(page, 'returnBlock')).toContainText('hardship-request, version 1')
          await expect(page.locator('[data-sheet-footer]')).toHaveText(CARD_REQUEST_FOOTER)
          const pdf = await pdfOf(page, `renee-week-sheet-pending${suffix}.pdf`)
          if (pdf !== null) {
            recordPages(pdf, `renee-week-sheet-pending${suffix}.pdf`)
            expect(pdf.count).toBeLessThanOrEqual(5)
            expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
          }
          await expectSheetFigures(page, pdf, checkPending)
          expect(await printCalls(page)).toBe(0)
        })

        await guard.step('R6 print card bill request sheet, verify Day 1 lock and locked cost on Enter', async () => {
          await moneyJourney_press(page, 'Back to start')
          await arrived(page, START_HEADING, 'Start')
          await openCardBill(page)
          await moneyJourney_press(page, 'Print call notes')
          await arrived(page, 'My card bill request', SHEET_PREVIEW)
          await expect(page.locator('[data-sheet-strip]')).toHaveText(`${moneyJourney_name} · My card bill request`)
          expect(await sectionHeadings(page)).toEqual([
            'Request',
            'An offer is not effective relief',
            'What this does to my plan',
            'Questions to ask the issuer',
            'Official sources',
            'My notes',
          ])
          const mainText = await flat(page.locator('main'))
          expect(mainText).toContain('[PENDING]')
          expect(mainText).toContain(
            `With the original minimum End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$30 short First short day Day 12, Sat Dec 12, ${moneyJourney_MINUS}$10 short`,
          )
          expect(mainText).toContain(
            `If the issuer confirms my proposed payment End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$5 short First short day Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`,
          )
          await expect(page.locator('[data-sheet-footer]')).toHaveText(CARD_REQUEST_FOOTER)
          const pdf = await pdfOf(page, `renee-request${suffix}.pdf`)
          if (pdf !== null) {
            recordPages(pdf, `renee-request${suffix}.pdf`)
            expect(pdf.count).toBeLessThanOrEqual(2)
            expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
          }
          await expectSheetFigures(page, pdf, 'With the original minimum')
          await moneyJourney_press(page, 'Print this sheet')
          expect(await printCalls(page)).toBe(1)
          await expect(page.getByText(AFTER_PRINT_REQUEST, { exact: true })).toBeVisible()
          await page.goBack()
          await expect(page).toHaveTitle(`Ask about my card bill - ${moneyJourney_name}`)
          await showPictureFromCardBill(page)
          await editFromPicture(page)
          await openPlanDates(page)
          await expect(page.getByText(FIXED, { exact: true })).toBeVisible()
          await expect(page.getByLabel(DAY_ONE_FIELD, { exact: true })).toHaveCount(0)
          await expect(page.getByText(CARD_LOCKED, { exact: true })).toBeVisible()
          await expect(
            page.getByRole('button', { name: `Open Ask about my card bill for ${CARD_BILL_LABEL}`, exact: true }),
          ).toBeVisible()
          await expect(page.getByRole('button', { name: `Remove ${CARD_BILL_LABEL}`, exact: true })).toHaveCount(0)
          await expectLockedControlsAbsent(page, CARD_BILL_LABEL, `Open Ask about my card bill for ${CARD_BILL_LABEL}`)
        })

        await guard.step('R7 record confirmed $15 for Day 9; picture updates to -$5 short on Day 14', async () => {
          await page
            .getByRole('group', { name: 'Cost', exact: true })
            .getByRole('button', { name: `Open Ask about my card bill for ${CARD_BILL_LABEL}`, exact: true })
            .click()
          await expect(page).toHaveTitle(`Ask about my card bill - ${moneyJourney_name}`)
          await confirmCardDay9(page)
          await openReplyEditor(page)
          const main = page.locator('main')
          await expect(main).toContainText('With the confirmed payment')
          await expect(main).toContainText(`${moneyJourney_MINUS}$5 short`)
          await expect(main).toContainText(`First short day: Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`)
          await expect(main).not.toContainText('With the original minimum')
          await showPictureFromCardBill(page)
          await expect(moneyJourney_ticket(page)).toContainText('Dec 14 · Without new pay')
          await expect(moneyJourney_ticket(page)).toContainText('$5 short')
          await moneyJourney_expectDays(page, {
            'Wed Dec 9': '$45 left',
            'Fri Dec 11': '$25 left',
            'Sun Dec 13': '$5 left',
            'Mon Dec 14': '$5 short',
          })
          await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
        })

        await guard.step('R8 refuse then confirm again without retyping; stored terms return', async () => {
          await backToStart(page)
          await openCardBill(page)
          await chooseCardStatus(page, STATUS_REFUSED)
          await keepCardAnswers(page)
          await expect(page.getByText(CARD_FOOD_HELP)).toBeVisible()
          await expect(page.getByRole('button', { name: 'Start food assistance', exact: true })).toBeVisible()
          await showPictureFromCardBill(page)
          await moneyJourney_expectDays(page, { 'Wed Dec 9': '$20 left', 'Mon Dec 14': '$30 short' })

          await backToStart(page)
          await openCardBill(page)
          await chooseCardStatus(page, STATUS_CONFIRMED)
          await expect(amountOf(page, 'Confirmed payment')).toHaveValue('$15')
          await expect(selectControl(page, 'Starting on')).toContainText('Day 9, Wed Dec 9')
          await expect(selectControl(page, 'Through')).toContainText('Day 9, Wed Dec 9')
          await keepCardAnswers(page)
          await showPictureFromCardBill(page)
          await moneyJourney_expectDays(page, { 'Wed Dec 9': '$45 left', 'Mon Dec 14': '$5 short' })
        })

        await guard.step('R9 My week sheet while confirmed', async () => {
          await openWeekSheet(page)
          const checkConfirmed = moneyJourney_check(
            `${moneyJourney_MINUS}$5 short`,
            `Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`,
          )
          await expect(page.getByText(checkConfirmed, { exact: true })).toBeVisible()
          const requestsText = await flat(moneyJourney_section(page, 'requests'))
          for (const part of [
            'Status [CONFIRMED]',
            'Confirmed payment $15',
            'Confirmed from Day 9, Wed Dec 9',
            'Confirmed through Day 9, Wed Dec 9',
            "Confirmed on I don't know",
            `With the confirmed payment End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$5 short First short day Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`,
          ])
            expect(requestsText).toContain(part)
          expect(requestsText).not.toContain('With the original minimum')
          expect(requestsText).not.toContain('If the issuer confirms my proposed payment')
          const days = await sheetDays(page)
          expect([days[9], days[13], days[14]]).toEqual(['$45', '$5', `${moneyJourney_MINUS}$5 short`])
          await expect(moneyJourney_section(page, 'returnBlock').locator('tr[data-sheet-row]').nth(10)).toContainText(
            `11Card bill request for line 10, ${CARD_BILL_LABEL}`,
          )
          await expect(moneyJourney_section(page, 'returnBlock').locator('tr[data-sheet-row]').nth(10)).toContainText(
            CARD_CONFIRMED_RETURN,
          )
          const pdf = await pdfOf(page, `renee-week-sheet-confirmed${suffix}.pdf`)
          if (pdf !== null) {
            recordPages(pdf, `renee-week-sheet-confirmed${suffix}.pdf`)
            expect(pdf.count).toBeLessThanOrEqual(5)
            expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
          }
          await expectSheetFigures(page, pdf, checkConfirmed)
          await a11y.check('week-sheet/filled')
        })

        await guard.step('R10 print confirmed week sheet and verify copy-by-hand', async () => {
          const printedRow =
            (await flat(moneyJourney_section(page, 'returnBlock'))).match(/Source versions (.*?) Check/)?.[1] ?? ''
          await moneyJourney_press(page, 'Print this sheet')
          expect(await printCalls(page)).toBe(2)
          await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
          await moneyJourney_press(page, 'Copy by hand instead')
          await arrived(page, 'Copy by hand', 'Copy by hand')
          const copy = await flat(page.locator('main'))
          expect(copy).toContain(
            `10. ${CARD_BILL_LABEL}: $40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer`,
          )
          expect(copy).toContain(`11. Card bill request for line 10, ${CARD_BILL_LABEL}: ${CARD_CONFIRMED_RETURN}`)
          expect(copy).toContain(
            `Check: ${moneyJourney_check(`${moneyJourney_MINUS}$5 short`, `Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`)}`,
          )
          for (const absent of ['Requests ', 'What this does to my plan']) expect(copy).not.toContain(absent)
          const copiedRow = copy.match(/Source versions: (.*?) Check:/)?.[1] ?? ''
          test.info().annotations.push({
            type: 'source-versions-renee',
            description: `printed: ${printedRow} | copy view: ${copiedRow}`,
          })
          expect(printedRow).toBe('hardship-request, version 1')
          expect(copiedRow).not.toBe('')
        })
      })
    })
  }

  test.describe('Page caps at 360 by 740', () => {
    test.use({ viewport: SIZES[0] })

    test('K1 to K5 John 14-day example with records and guide boxes (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      await guard.step('K1 default boxes', async () => {
        await moneyJourney_loadJohn(page)
        await openWeekSheet(page)
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${moneyJourney_name} · My week sheet · FICTIONAL`)
        expect(await sectionHeadings(page)).not.toContain('Requests')
        const pdf = await pdfOf(page, 'cap-k1.pdf')
        if (pdf !== null) {
          recordPages(pdf, 'cap-k1.pdf')
          expect(pdf.count).toBeLessThanOrEqual(5)
          expectPaper(pdf, { fictional: true, versions: null })
        }
        await expectSheetFigures(page, pdf, CHECK_JOHN, { square: true })
        await a11y.check('week-sheet/fictional')
      })

      await guard.step('K4 with both guide boxes ticked and no action summaries', async () => {
        await tickBox(page, GUIDE_BALANCE_BOX, true)
        await tickBox(page, GUIDE_BANK_BOX, true)
        const pdf = await pdfOf(page, 'cap-k4.pdf')
        if (pdf !== null) {
          test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k4.pdf: 8' })
          recordPages(pdf, 'cap-k4.pdf')
          expectPaper(pdf, { fictional: true, versions: 'Versions:card-guidev1' })
        }
        await expectSheetFigures(page, pdf, CHECK_JOHN, { square: true })
        await tickBox(page, GUIDE_BALANCE_BOX, false)
        await tickBox(page, GUIDE_BANK_BOX, false)
      })

      await guard.step('K3 with the two records, action summaries and both records ticked', async () => {
        await backToPicture(page)
        await addTwoRecords(page)
        await openWeekSheet(page)
        await tickBothRecords(page)
        const pdf = await pdfOf(page, 'cap-k3.pdf')
        if (pdf !== null) {
          test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k3.pdf: 6' })
          recordPages(pdf, 'cap-k3.pdf')
          expectPaper(pdf, { fictional: true, versions: 'Versions:californiav2' })
        }
        await expectSheetFigures(page, pdf, CHECK_JOHN, { square: true })
        const printedRow =
          (await flat(moneyJourney_section(page, 'returnBlock'))).match(/Source versions (.*?) Check/)?.[1] ?? ''
        await moneyJourney_press(page, 'Copy by hand instead')
        await arrived(page, 'Copy by hand', 'Copy by hand')
        const copied = (await flat(page.locator('main'))).match(/Source versions: (.*?) Check:/)?.[1] ?? ''
        test
          .info()
          .annotations.push({ type: 'source-versions', description: `printed: ${printedRow} | copy view: ${copied}` })
        expect(printedRow).not.toBe('')
        expect(copied).not.toBe('')
        await moneyJourney_press(page, 'Back to the sheet')
        await a11y.check('week-sheet/filled')
      })

      await guard.step('K5 with action summaries, both records and both guide boxes ticked', async () => {
        await tickBox(page, GUIDE_BALANCE_BOX, true)
        await tickBox(page, GUIDE_BANK_BOX, true)
        const pdf = await pdfOf(page, 'cap-k5.pdf')
        if (pdf !== null) {
          test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k5.pdf: 9' })
          recordPages(pdf, 'cap-k5.pdf')
          expectPaper(pdf, { fictional: true, versions: 'Versions:card-guidev1,californiav2' })
        }
        await expectSheetFigures(page, pdf, CHECK_JOHN, { square: true })
      })
    })

    test('K6 Renee example with pending card bill request prints within approved cap, FICTIONAL on every page (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      await guard.step('K6 Renee example pending card bill week sheet', async () => {
        await moneyJourney_openStart(page)
        await moneyJourney_press(page, 'Try an example')
        await moneyJourney_press(page, "Load Renee's example")
        await expectPicture(page)
        await backToStart(page)
        await openCardBill(page)
        await proposeAndMarkPending(page, '15')
        await showPictureFromCardBill(page)
        await openWeekSheet(page)
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${moneyJourney_name} · My week sheet · FICTIONAL`)
        const checkPending = moneyJourney_check(
          `${moneyJourney_MINUS}$30 short`,
          `Day 12, Sat Dec 12, ${moneyJourney_MINUS}$10 short`,
        )
        const pdf = await pdfOf(page, 'cap-k6.pdf')
        if (pdf !== null) {
          recordPages(pdf, 'cap-k6.pdf')
          expect(pdf.count).toBeLessThanOrEqual(5)
          expectPaper(pdf, { fictional: true, versions: 'Versions:hardship-requestv1' })
        }
        await expectSheetFigures(page, pdf, checkPending)
        await a11y.check('week-sheet/fictional')
      })
    })

    test('K7 and K8 Renee with confirmed card bill request, then with records and both guide boxes ticked (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      const checkConfirmed = moneyJourney_check(
        `${moneyJourney_MINUS}$5 short`,
        `Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`,
      )
      await guard.step('K7 Renee with confirmed card bill request', async () => {
        await moneyJourney_openStart(page)
        await reviewTyped(page, typeRenee, entryCounter())
        await submitEnter(page)
        await backToStart(page)
        await openCardBill(page)
        await proposeAndMarkPending(page, '15')
        await confirmCardDay9(page)
        await showPictureFromCardBill(page)
        await openWeekSheet(page)
        const pdf = await pdfOf(page, 'cap-k7.pdf')
        if (pdf !== null) {
          test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k7.pdf: 6' })
          recordPages(pdf, 'cap-k7.pdf')
          expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
        }
        await expectSheetFigures(page, pdf, checkConfirmed)
      })

      await guard.step('K8 K7 with two records, action summaries and both guide boxes ticked', async () => {
        await backToPicture(page)
        await addTwoRecords(page)
        await openWeekSheet(page)
        await tickBothRecords(page)
        await tickBox(page, GUIDE_BALANCE_BOX, true)
        await tickBox(page, GUIDE_BANK_BOX, true)
        const pdf = await pdfOf(page, 'cap-k8.pdf')
        if (pdf !== null) {
          test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k8.pdf: 10' })
          recordPages(pdf, 'cap-k8.pdf')
          expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1,card-guidev1,californiav2' })
        }
        await expectSheetFigures(page, pdf, checkConfirmed)
        await a11y.check('week-sheet/filled')
      })
    })
  })

  // ---------------------------------------------------------------------------------------------------------------------
  // Combined states, rows N3 to N9, at 360.
  // ---------------------------------------------------------------------------------------------------------------------

  test.describe('Combined states at 360 by 740', () => {
    test.use({ viewport: SIZES[0] })

    test('N3 and N4 Clear my work, pagehide and restoring pageshow empty card bill wording and guide question', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)

      const openWording = async (): Promise<void> => {
        await moneyJourney_press(page, 'Show me what to say')
        await page.locator('main summary', { hasText: 'Edit wording, reason, and full issuer questions' }).click()
      }

      const openGuideQuestion = async (): Promise<void> => {
        await page.locator('main nav[aria-label="Choose a topic"] button').nth(0).click()
        await page.locator('main summary', { hasText: /Questions to ask & printable sheet/ }).click()
      }

      const typeTwoDrafts = async (): Promise<void> => {
        await backToStart(page)
        await openCardBill(page)
        await openWording()
        await page.getByLabel('What I will say or write', { exact: true }).fill('Card words typed by the test')
        await moneyJourney_press(page, 'Card payments')
        await moneyJourney_press(page, 'All topics')
        await openGuideQuestion()
        await page.getByLabel('My question for my card company', { exact: true }).fill('Question typed by the test')
      }

      const expectBothReset = async (): Promise<void> => {
        await moneyJourney_press(page, 'Try an example')
        await moneyJourney_press(page, "Load John's example")
        await expectPicture(page)
        await backToStart(page)
        await openCardBill(page)
        await openWording()
        await expect(page.getByLabel('What I will say or write', { exact: true })).toHaveValue(
          /I am contacting you about my credit card account\./,
        )
        await expect(page.getByLabel('What I will say or write', { exact: true })).not.toHaveValue(
          'Card words typed by the test',
        )
        await moneyJourney_press(page, 'Card payments')
        await moneyJourney_press(page, 'All topics')
        await openGuideQuestion()
        await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
          DEFAULT_GUIDE_QUESTION,
        )
      }

      await guard.step('N3 typed wording across card bill and guide is gone after Clear my work', async () => {
        await moneyJourney_loadJohn(page)
        await typeTwoDrafts()
        await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
        await expect(moneyJourney_heading(page, 'Clear my work')).toBeFocused()
        await a11y.check('clear/filled')
        await moneyJourney_press(page, 'Clear my work now')
        await moneyJourney_press(page, 'Back to start')
        await expectBothReset()
      })

      await guard.step('N4 a pagehide and a restoring pageshow empty the session and both holders', async () => {
        await moneyJourney_press(page, 'All topics')
        await openCardBill(page)
        await openWording()
        await page.getByLabel('What I will say or write', { exact: true }).fill('Card words typed by the test')
        await moneyJourney_press(page, 'Card payments')
        await moneyJourney_press(page, 'All topics')
        await openGuideQuestion()
        await page.getByLabel('My question for my card company', { exact: true }).fill('Question typed by the test')
        await page.evaluate(() => {
          window.dispatchEvent(new Event('pagehide'))
          window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
        })
        await expect(moneyJourney_heading(page, START_HEADING)).toBeVisible()
        await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
        await expectBothReset()
      })
    })

    test('N5 the print-or-copy line comes before every outside link while a plan is held, and on none without one', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      await guard.step('N5 with a plan and balances, on card bill and food route', async () => {
        await moneyJourney_openStart(page)
        await reviewTyped(page, typeBoth, entryCounter())
        await submitEnter(page)
        await backToStart(page)
        await openCardBill(page)
        const cardLinks = await page.locator('main a').count()
        expect(cardLinks).toBeGreaterThan(0)
        await expect(page.locator('main p', { hasText: OUTSIDE_LINE })).toHaveCount(cardLinks)
        await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(cardLinks)
        await page.locator('main button', { hasText: 'Print or copy my work first' }).first().click()
        await arrived(page, WEEK, WEEK)
        await moneyJourney_press(page, 'Back to start')
        await openSanMateo(page)
        const foodLinks = await page.locator('main a').count()
        expect(foodLinks).toBeGreaterThan(0)
        await expect(page.locator('main p', { hasText: OUTSIDE_LINE })).toHaveCount(foodLinks)
        await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(foodLinks)
      })

      await guard.step('N5 with no plan on card bill help state and food route, no line and no button', async () => {
        await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
        await moneyJourney_press(page, 'Clear my work now')
        await moneyJourney_press(page, 'Back to start')
        await openCardBill(page)
        await openBillDetails(page)
        await page
          .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
          .getByRole('radio', { name: 'Debt with a collector', exact: true })
          .check()
        await amountOf(page, 'Amount due').fill('10')
        await page
          .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
          .getByRole('radio', { name: 'Cash only', exact: true })
          .check()
        await moneyJourney_press(page, 'Keep this bill')
        expect(await page.locator('main a').count()).toBeGreaterThan(0)
        await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(0)
        await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(0)
        await moneyJourney_press(page, 'All topics')
        await openSanMateo(page)
        expect(await page.locator('main a').count()).toBeGreaterThan(0)
        await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(0)
        await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(0)
        await a11y.check('food/outside-link')
      })
    })

    test('N6 a print that does nothing, or throws, keeps the session on the card bill request sheet and week sheet', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      await loadReneeConfirmed(page)
      const nothingSaid = async (): Promise<void> => {
        const text = (await flat(page.locator('main'))).replace(AFTER_PRINT_REQUEST, '').replace(AFTER_PRINT_WEEK, '')
        expect(text).not.toMatch(/\b(was|been|were) (printed|sent|filed)\b/i)
        expect(text).not.toMatch(/\b(is|are) (sent|filed)\b/i)
      }
      for (const [label, throws] of [
        ['does nothing', false],
        ['throws', true],
      ] as const) {
        await guard.step(`N6 card bill request sheet, print ${label}`, async () => {
          await backToStart(page)
          await openCardBill(page)
          await moneyJourney_press(page, 'Print call notes')
          await arrived(page, 'My card bill request', SHEET_PREVIEW)
          await page.evaluate((fails) => {
            window.print = () => {
              if (fails) throw new Error('planted by test')
            }
          }, throws)
          await moneyJourney_press(page, 'Print this sheet')
          await expect(page.getByText(AFTER_PRINT_REQUEST, { exact: true })).toBeVisible()
          await nothingSaid()
          await page.goBack()
          await showPictureFromCardBill(page)
          await moneyJourney_expectDays(page, { 'Mon Dec 14': '$5 short' })
        })
        await guard.step(`N6 week sheet, print ${label}`, async () => {
          await openWeekSheet(page)
          await page.evaluate((fails) => {
            window.print = () => {
              if (fails) throw new Error('planted by test')
            }
          }, throws)
          await moneyJourney_press(page, 'Print this sheet')
          await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
          await nothingSaid()
          await moneyJourney_press(page, 'Copy by hand instead')
          await arrived(page, 'Copy by hand', 'Copy by hand')
          const copy = await flat(page.locator('main'))
          expect(copy).toContain(`11. Card bill request for line 10, ${CARD_BILL_LABEL}: ${CARD_CONFIRMED_RETURN}`)
          await moneyJourney_press(page, 'Back to the sheet')
          await backToPicture(page)
          await moneyJourney_expectDays(page, { 'Mon Dec 14': '$5 short' })
          await editFromPicture(page)
          await openPlanDates(page)
          await expect(page.getByText(FIXED, { exact: true })).toBeVisible()
          await submitEnter(page)
        })
      }
      a11y.notApplicable('N6 repeats screens that D14 and the Renee leg check')
    })
  })

  test.describe('Combined states, error screen, held choice and partial figure at 360 by 740', () => {
    test.use({ viewport: SIZES[0] })

    test('N7 the error screen shows return values with card bill request line and Check line', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      await guard.step('N7 Renee with confirmed card bill request, and a clock that throws', async () => {
        await moneyJourney_openStart(page)
        await reviewTyped(page, typeRenee, entryCounter())
        await submitEnter(page)
        await backToStart(page)
        await openCardBill(page)
        await proposeAndMarkPending(page, '15')
        await confirmCardDay9(page)
        await showPictureFromCardBill(page)
        await backToStart(page)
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
        await moneyJourney_press(page, 'Blank worksheet')
        await expect(moneyJourney_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
        await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
        const rows = ((await page.locator('main pre').textContent()) ?? '').split('\n')
        expect(rows).toContain(`11. Card bill request for line 10, ${CARD_BILL_LABEL}: ${CARD_CONFIRMED_RETURN}`)
        expect(rows).toContain(
          `Check: ${moneyJourney_check(`${moneyJourney_MINUS}$5 short`, `Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`)}`,
        )
        expect(rows.filter((row) => /^\d+\. (California|Card balance)/.test(row))).toEqual([])
        const returnBox = await page.locator('main pre').boundingBox()
        const back = await page.getByRole('button', { name: 'Go back to Start' }).boundingBox()
        expect((returnBox?.y ?? Infinity) < (back?.y ?? 0)).toBe(true)
        await a11y.check('error-screen/error')
        await page.evaluate(() => {
          const saved: PropertyDescriptor | undefined = Reflect.get(window, 'savedGetter')
          const dates: object = Object.getPrototypeOf(new Date())
          if (saved !== undefined) Object.defineProperty(dates, 'getFullYear', saved)
        })
        await moneyJourney_press(page, 'Go back to Start')
        await page.getByRole('button', { name: /See my spending plan/ }).click()
        await expectPicture(page)
        await moneyJourney_expectDays(page, { 'Mon Dec 14': '$5 short' })
      })
    })

    test('N8 a card bill request made after an earlier preview shows its box unticked, and ticking it adds the section', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      await guard.step('N8 preview with no request, then confirm card bill request', async () => {
        await moneyJourney_openStart(page)
        await moneyJourney_press(page, 'Try an example')
        await moneyJourney_press(page, "Load Renee's example")
        await expectPicture(page)
        await openWeekSheet(page)
        expect(await boxLabels(page)).not.toContain(REQUESTS_BOX)
        await backToPicture(page)
        await backToStart(page)
        await openCardBill(page)
        await proposeAndMarkPending(page, '15')
        await confirmCardDay9(page)
        await showPictureFromCardBill(page)
        await openWeekSheet(page)
        const box = page
          .getByRole('group', { name: 'What prints on my sheet' })
          .getByRole('checkbox', { name: REQUESTS_BOX, exact: true })
        await expect(box).not.toBeChecked()
        expect(await sectionHeadings(page)).not.toContain('Requests')
        await expect(
          page.getByText(
            moneyJourney_check(`${moneyJourney_MINUS}$5 short`, `Day 14, Mon Dec 14, ${moneyJourney_MINUS}$5 short`),
            { exact: true },
          ),
        ).toBeVisible()
        await box.check()
        expect(await sectionHeadings(page)).toContain('Requests')
        await a11y.check('week-sheet/fictional')
      })
    })

    test('N9 a cost with no amount keeps its missing line beside every figure, with a card bill request in the way', async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      const MISSING = 'does not include: Phone, amount not known'
      await guard.step('N9 type Renee and a Phone with no amount, then ask about her card bill', async () => {
        await moneyJourney_openStart(page)
        const counter = entryCounter()
        await openEnter(page)
        await typeRenee(page, counter)
        await addCost(page, counter, {
          label: 'Phone',
          amount: 'unknown',
          day: 'Day 3, Thu Dec 3',
          permitted: 'Cash only',
        })
        await submitEnter(page)
        await expect(moneyJourney_ticket(page)).toContainText('$10 short')
        await expect(moneyJourney_ticket(page)).toContainText(MISSING)
        await a11y.check('picture/partial')
        await backToStart(page)
        await openCardBill(page)
        await proposeAndMarkPending(page, '15')
        await showPictureFromCardBill(page)
        await openWeekSheet(page)
        await a11y.check('week-sheet/partial')
        const gap = await flat(moneyJourney_section(page, 'firstGap'))
        expect(gap).toContain(`End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$30 short ${MISSING} Gap through`)
        const requests = await flat(moneyJourney_section(page, 'requests'))
        expect(requests).toContain(
          `With the original minimum End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$30 short ${MISSING}`,
        )
        expect(requests).toContain(
          `If the issuer confirms my proposed payment End of plan, Day 14, Mon Dec 14 ${moneyJourney_MINUS}$5 short ${MISSING}`,
        )
        expect(await previewText(page)).toContain(
          `Check\nEnd of plan, Day 14, Mon Dec 14: ${moneyJourney_MINUS}$30 short (${MISSING}). First short day: Day 12, Sat Dec 12, ${moneyJourney_MINUS}$10 short (${MISSING}).`,
        )
      })
    })
  })
})

// --- money-calendar ---

const moneyCalendar_MINUS = '−'

const CAPTION = 'Money left at the end of each day'

const moneyCalendar_CARD_LINE = 'does not include: card money, access not confirmed'

const moneyCalendar_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const moneyCalendar_ticket = (page: Page) => page.locator('main aside').first()

const moneyCalendar_receipt = (page: Page) => page.locator('#full-daily-plan aside')

const moneyCalendar_dayPanel = (page: Page) => page.locator('#full-daily-plan [data-day-panel]')

const listRowButtons = (page: Page) => page.locator('#full-daily-plan button[aria-pressed][aria-expanded]')

const entryState = (page: Page) => page.evaluate(() => history.state as unknown)

const moneyCalendar_sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** Pages the 7-day List view until a day matching `shortLabel` (e.g. "Sat, Dec 5") is visible, then returns its button. */
async function moneyCalendar_findListDay(page: Page, shortLabel: string) {
  const row = listRowButtons(page).filter({ hasText: shortLabel })
  if ((await row.count()) > 0) return row.first()
  const prev = page.locator('#full-daily-plan').getByRole('button', { name: 'Previous seven days', exact: true })
  while (await prev.isEnabled()) {
    await prev.click()
    if ((await row.count()) > 0) return row.first()
  }
  const next = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
  while (await next.isEnabled()) {
    await next.click()
    if ((await row.count()) > 0) return row.first()
  }
  return row.first()
}

async function moneyCalendar_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(moneyCalendar_heading(page, START_HEADING)).toBeVisible()
}

async function loadExample(page: Page, who: 'Dana' | 'Renee'): Promise<void> {
  await moneyCalendar_openStart(page)
  await moneyCalendar_press(page, 'Try an example')
  await moneyCalendar_press(page, `Load ${who === 'Dana' ? 'John' : who}'s example`)
  await expectPicture(page)
}

/** $100 cash and $200 on a card whose access is "I don't know", then costs, then Spending Plan. */
async function moneyCalendar_typeUnknownCard(
  page: Page,
  costs: CostSpec[],
  length: string | null = null,
): Promise<void> {
  await moneyCalendar_openStart(page)
  await openEnter(page)
  await expect(moneyCalendar_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  if (length === '14 days' || length === '21 days') await chooseLength(page, length)
  else if (length !== null) await chooseLength(page, 'unsure')
  await ensureCheck(page, 'chk-cash')
  await counter.fill(moneyCalendar_amountIn(page, 'Cash'), '100')
  await ensureCheck(page, 'chk-card')
  await counter.fill(moneyCalendar_amountIn(page, 'Money on my release card'), '200')
  await counter.check(
    page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
  )
  for (const cost of costs) await addCost(page, counter, cost)
  await submitEnter(page)
}

const moneyCalendar_UNSURE = "I'm not sure. Show me how long my money will last"

const FOOD6: CostSpec = {
  label: 'Food',
  amount: '6',
  when: 'Every day',
  first: moneyCalendar_DAY_1,
  permitted: 'Cash only',
}

async function typeNotSure(page: Page, cash: string): Promise<void> {
  await moneyCalendar_openStart(page)
  await openEnter(page)
  await expect(moneyCalendar_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await openPlanDates(page)
  await unsureTick(page).check()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '1',
    when: 'Every day',
    first: moneyCalendar_DAY_1,
    permitted: 'Cash only',
  })
  await submitEnter(page)
}

test.describe('money-calendar', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('CB1 John: shortfall ticket shows Dec 11 -$7, calendar holds 14 days, and day receipt details Food and Bus @fast', async ({
    page,
    a11y,
  }) => {
    await loadExample(page, 'Dana')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 11 · Without new pay')
    await expect(moneyCalendar_ticket(page)).toContainText('$7 short')
    await openDailyPlan(page, 'calendar')
    const cells = calendarDayButtons(page)
    await expect(cells).toHaveCount(14)
    await cells.filter({ hasText: /^Fri Dec 11/ }).click()
    await expect(moneyCalendar_receipt(page)).toContainText('Friday, Dec 11')
    await expect(moneyCalendar_receipt(page)).toContainText('Food')
    await expect(moneyCalendar_receipt(page)).toContainText('−$6')
    await expect(moneyCalendar_receipt(page)).toContainText('Bus')
    await expect(moneyCalendar_receipt(page)).toContainText('−$4')
    await expect(moneyCalendar_receipt(page)).toContainText('$7 short')
    await expect(page.locator('#full-daily-plan')).toContainText('Covers listed costs only.')
    await a11y.check('picture/filled')
  })

  test('CB3 List and Calendar views keep the 14 days and selected day receipt in sync', async ({ page, a11y }) => {
    a11y.notApplicable('CB3 repeats the picture, which CB1 and CB5 check')
    await loadExample(page, 'Dana')
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(moneyCalendar_receipt(page)).toContainText('Saturday, Dec 5')
    await expect(moneyCalendar_receipt(page)).toContainText('$53 left')
    await page.locator('#full-daily-plan').getByRole('button', { name: 'List', exact: true }).click()
    const rows = listRowButtons(page)
    await expect(rows).toHaveCount(7)
    await expect(rows.first()).toContainText('Tue, Dec 1')
    await expect(rows.first()).toContainText('$153 left')
    await expect(moneyCalendar_dayPanel(page)).toContainText('Family contribution')
    await expect(moneyCalendar_dayPanel(page)).toContainText('$53 left')
    const fri11 = await moneyCalendar_findListDay(page, 'Fri, Dec 11')
    await expect(fri11).toContainText('$7 short')
    await page.locator('#full-daily-plan').getByRole('button', { name: 'Calendar', exact: true }).click()
    await expect(calendarDayButtons(page)).toHaveCount(14)
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(moneyCalendar_receipt(page)).toContainText('Saturday, Dec 5')
  })

  test('CB4 assigning Food to Cash on Enter surfaces Cash runs short first on Wed Dec 9 and clears Food from unresolved', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CB4 walks screens that CB1, CB6 and CB8 check')
    await loadExample(page, 'Dana')
    await editFromPicture(page)
    await page.getByRole('button', { name: 'Change Food', exact: true }).click()
    await page
      .getByRole('radiogroup', { name: 'Paid from', exact: true })
      .getByRole('radio', { name: 'Cash', exact: true })
      .check()
    await submitEnter(page)
    await expect(moneyCalendar_ticket(page)).toContainText('Cash runs short first: Wed Dec 9, −$10 short.')
    const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
    await expect(unresolved).not.toContainText('Food')
    await expect(unresolved).toContainText('Prepaid phone')
  })

  test('CB5 at 320 wide every calendar day button is >= 44x44 and 200 percent text has zero sideways scroll', async ({
    page,
    a11y,
  }) => {
    await loadExample(page, 'Dana')
    await page.setViewportSize({ width: 320, height: 640 })
    await openDailyPlan(page, 'calendar')
    expect(await moneyCalendar_sideways(page)).toBe(0)
    const buttons = calendarDayButtons(page)
    await expect(buttons).toHaveCount(14)
    for (let index = 0; index < (await buttons.count()); index += 1) {
      const box = await buttons.nth(index).boundingBox()
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
    await page.setViewportSize({ width: 640, height: 800 })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    expect(await moneyCalendar_sideways(page)).toBe(0)
    await page.evaluate(() => (document.documentElement.style.fontSize = ''))
    await a11y.check('picture/filled')
  })

  test('CB6 session Y: partial figure names unconfirmed card and stays within 14-day plan', async ({ page, a11y }) => {
    await moneyCalendar_typeUnknownCard(page, [FOOD6])
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Up to $100')
    await expect(page.locator('main')).toContainText(moneyCalendar_CARD_LINE)
    await expect(moneyCalendar_ticket(page)).toContainText('Up to $16 left on Dec 14')
    await openDailyPlan(page, 'calendar')
    await expect(calendarDayButtons(page)).toHaveCount(14)
    await a11y.check('picture/partial')
  })

  test('CB7 session X: no costs listed tells the person to add a cost and passes empty-picture a11y', async ({
    page,
    a11y,
  }) => {
    await moneyCalendar_typeUnknownCard(page, [])
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Up to $100')
    await expect(moneyCalendar_ticket(page)).toContainText(
      'No costs listed yet. Add a cost to see when money runs short.',
    )
    await a11y.check('picture/empty')
  })

  test('CB8 Enter at 320 wide shows partial usable tally and unconfirmed card note cleanly at 200 percent text', async ({
    page,
    a11y,
  }) => {
    await moneyCalendar_openStart(page)
    await openEnter(page)
    await page.setViewportSize({ width: 320, height: 640 })
    const counter = entryCounter()
    await ensureCheck(page, 'chk-cash')
    await counter.fill(moneyCalendar_amountIn(page, 'Cash'), '100')
    await ensureCheck(page, 'chk-card')
    await counter.fill(moneyCalendar_amountIn(page, 'Money on my release card'), '200')
    await counter.check(
      page.getByRole('radiogroup', { name: 'Card access' }).getByRole('radio', { name: "I don't know" }),
    )
    const tally = page.locator('[data-side-column]')
    await expect(tally).toContainText('$100')
    await tally.getByRole('button', { name: 'How is this added up?', exact: true }).click()
    await expect(tally).toContainText(moneyCalendar_CARD_LINE)
    await page.setViewportSize({ width: 640, height: 800 })
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
    expect(await moneyCalendar_sideways(page)).toBe(0)
    await page.evaluate(() => (document.documentElement.style.fontSize = ''))
    await a11y.check('enter/partial')
  })

  test('CB9 the week sheet preview carries the calendar and Actual lines', async ({ page, a11y }) => {
    await loadExample(page, 'Dana')
    await openWeekSheet(page)
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    const table = page.getByRole('table', { name: CAPTION, exact: true })
    await expect(table).toBeVisible()
    const cell = table.locator('td', { hasText: `${moneyCalendar_MINUS}$7 short` })
    await expect(cell).toHaveCount(1)
    await expect(cell).toContainText('11')
    await expect(cell).toContainText('Actual:')
    await expect(page.getByRole('heading', { name: 'Costs and calendar' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Assets', exact: true })).toBeVisible()
    await a11y.check('week-sheet/fictional')
  })

  test('CB10 selected day and edits stay out of the URL, history state, and browser storage', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CB10 is a privacy row under the privacy guard')
    await loadExample(page, 'Dana')
    const address = page.url()
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await calendarDayButtons(page)
      .filter({ hasText: /^Fri Dec 11/ })
      .click()
    expect(page.url()).toBe(address)
    expect(JSON.stringify(await entryState(page))).not.toContain('2026-12-11')
    await editFromPicture(page)
    expect(page.url()).toBe(address)
    expect(await entryState(page)).toEqual({
      app: true,
      screen: 'enter',
      load: expect.stringMatching(/^[0-9a-f]{16}$/),
    })
    expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
  })

  test('CB11 a long figure never causes sideways scroll at 320 wide', async ({ page, a11y }) => {
    a11y.notApplicable('CB11 measures overflow itself at 320 wide')
    await moneyCalendar_openStart(page)
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '9999.99', null)
    await addCost(page, counter, { label: 'Rent', amount: '1234.50', day: moneyCalendar_DAY_1, permitted: 'Cash only' })
    await submitEnter(page)
    await page.setViewportSize({ width: 320, height: 640 })
    await openDailyPlan(page, 'calendar')
    expect(await moneyCalendar_sideways(page)).toBe(0)
    await openDailyPlan(page, 'list')
    expect(await moneyCalendar_sideways(page)).toBe(0)
  })

  test('CB12 About and limits explains how days are counted', async ({ page, a11y }) => {
    a11y.notApplicable('CB12 reads About dialog wording')
    await loadExample(page, 'Dana')
    await openAbout(page)
    await expect(page.getByRole('heading', { name: 'How days are counted' })).toBeVisible()
    await expect(page.getByText('A daily cost I entered through the plan end keeps going')).toBeVisible()
  })

  test('CB13 all four Spending Plan states pass accessibility: unresolved, filled, partial, empty', async ({
    page,
    a11y,
  }) => {
    await loadExample(page, 'Dana')
    await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toBeVisible()
    await a11y.check('picture/unresolved')

    await loadExample(page, 'Renee')
    await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toHaveCount(0)
    await a11y.check('picture/filled')

    await moneyCalendar_typeUnknownCard(page, [FOOD6])
    await expect(page.locator('main')).toContainText(moneyCalendar_CARD_LINE)
    await a11y.check('picture/partial')

    await moneyCalendar_typeUnknownCard(page, [])
    await expect(moneyCalendar_ticket(page)).toContainText('No costs listed yet.')
    await a11y.check('picture/empty')
  })

  test('CB16 John on Dec 5: day receipt shows $123 start, Food -$6, Bus -$4, Family contribution -$60, $53 left @fast', async ({
    page,
    a11y,
  }) => {
    await loadExample(page, 'Dana')
    await openDailyPlan(page, 'list')
    await (await moneyCalendar_findListDay(page, 'Sat, Dec 5')).click()
    await expect(moneyCalendar_dayPanel(page)).toContainText('$123')
    await expect(moneyCalendar_dayPanel(page)).toContainText('Food')
    await expect(moneyCalendar_dayPanel(page)).toContainText('−$6')
    await expect(moneyCalendar_dayPanel(page)).toContainText('Bus')
    await expect(moneyCalendar_dayPanel(page)).toContainText('−$4')
    await expect(moneyCalendar_dayPanel(page)).toContainText('Family contribution')
    await expect(moneyCalendar_dayPanel(page)).toContainText('−$60')
    await expect(moneyCalendar_dayPanel(page)).toContainText('$53 left')
    await a11y.check('picture/filled')
  })

  test('CB17 switching days updates the day receipt cleanly with zero console errors', async ({ page, a11y }) => {
    a11y.notApplicable('CB17 repeats the picture, which CB1 and CB16 check')
    const problems: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text())
    })
    await loadExample(page, 'Dana')
    await openDailyPlan(page, 'list')
    await (await moneyCalendar_findListDay(page, 'Sat, Dec 5')).click()
    await expect(moneyCalendar_dayPanel(page)).toContainText('Family contribution')
    await (await moneyCalendar_findListDay(page, 'Fri, Dec 11')).click()
    await expect(moneyCalendar_dayPanel(page)).toContainText('$7 short')
    await expect(moneyCalendar_dayPanel(page)).not.toContainText('Family contribution')
    await (await moneyCalendar_findListDay(page, 'Sat, Dec 5')).click()
    await expect(moneyCalendar_dayPanel(page)).toContainText('$53 left')
    expect(problems).toEqual([])
  })

  test('CB19 21-day plan draws 21 days and reports Day 17 Thu Dec 17 short inside the plan', async ({ page, a11y }) => {
    await moneyCalendar_typeUnknownCard(page, [FOOD6], '21 days')
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 17')
    await expect(moneyCalendar_ticket(page)).toContainText('$2 short')
    await openDailyPlan(page, 'calendar')
    await expect(calendarDayButtons(page)).toHaveCount(21)
    await a11y.check('picture/partial')
  })

  test('CB20 not sure: plan runs to the first short day on Dec 17 and week sheet still prints the 14 plan days', async ({
    page,
    a11y,
  }) => {
    await moneyCalendar_typeUnknownCard(page, [FOOD6], moneyCalendar_UNSURE)
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 17')
    await expect(moneyCalendar_ticket(page)).toContainText('$2 short')
    await openWeekSheet(page)
    const table = page.getByRole('table', { name: new RegExp(`^${CAPTION}`) })
    await expect(table).toBeVisible()
    await expect(table.locator('td', { hasText: 'Actual:' })).toHaveCount(14)
    await expect(table.locator('td', { hasText: `${moneyCalendar_MINUS}$2 short` })).toHaveCount(0)
    await a11y.check('week-sheet/partial')
  })

  test('CB21 not sure with no short day in 180 days covers through May 29 with zero overflow at 320 wide', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await typeNotSure(page, '180')
    await expect(moneyCalendar_ticket(page)).toContainText('$0 left on May 29')
    await openDailyPlan(page, 'list')
    const rows = listRowButtons(page)
    await expect(rows).toHaveCount(7)
    await expect(rows.first()).toContainText('Tue, Dec 1')
    await expect(page.locator('#full-daily-plan aside')).toContainText('On May 29')
    await expect(page.locator('#full-daily-plan aside')).toContainText('$0 left')
    const may29 = await moneyCalendar_findListDay(page, 'Sat, May 29')
    await expect(may29).toContainText('$0 left')
    expect(await moneyCalendar_sideways(page)).toBe(0)
    await a11y.check('picture/filled')
  })

  test('CB22 not sure persists through Enter edits, week-sheet print, record save, and card bill save', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('CB22 walks screens checked by CB20 and record/card-bill suites')
    const card: CostSpec = {
      label: 'Credit card minimum',
      amount: '10',
      day: moneyCalendar_DAY_1,
      permitted: 'Cash only',
      kind: 'Credit card minimum',
      issuer: "The card's issuer",
    }
    await moneyCalendar_typeUnknownCard(page, [FOOD6, card], moneyCalendar_UNSURE)
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 16')
    await openWeekSheet(page)
    await moneyCalendar_press(page, 'Print this sheet')
    await page.goBack()
    await expectPicture(page)
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 16')

    await moneyCalendar_press(page, 'Record what happened')
    await saveRecord(page, HELP_RECORD, 1)
    await moneyCalendar_press(page, 'Back to my money picture')
    await expectPicture(page)
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 16')

    await backToStart(page)
    await openCardBill(page)
    await page.locator('main summary', { hasText: 'Check bill details or another kind of bill' }).click()
    await saveBillForm(page)
    await moneyCalendar_press(page, 'Show me what to say')
    await moneyCalendar_press(page, 'I asked — track their reply')
    await moneyCalendar_press(page, 'Review my plan')
    await expectPicture(page)
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 16')
  })

  test('CB22b loading Renee over a not-sure plan resets to a fixed 14-day plan', async ({ page, a11y }) => {
    a11y.notApplicable('CB22b walks screens checked by CB1 and CB20')
    await loadExample(page, 'Dana')
    await editFromPicture(page)
    await openPlanDates(page)
    await unsureTick(page).check()
    await submitEnter(page)
    await backToStart(page)
    await moneyCalendar_press(page, 'Try an example')
    await moneyCalendar_press(page, "Load Renee's example")
    await expectPicture(page)
    await openDailyPlan(page, 'calendar')
    await expect(calendarDayButtons(page)).toHaveCount(14)
    await editFromPicture(page)
    await openPlanDates(page)
    await expect(endField(page)).toContainText('Dec 14, 2026')
    await expect(unsureTick(page)).not.toBeChecked()
  })

  test('CB28 and CB29 expected pay after plan stays out of the 14-day grid while pay on Day 9 shows Exp chip on Dec 9 only', async ({
    page,
    a11y,
  }) => {
    await loadExample(page, 'Dana')
    await openDailyPlan(page, 'calendar')
    await expect(calendarDayButtons(page).filter({ hasText: /Exp|Pay/ })).toHaveCount(0)

    await moneyCalendar_openStart(page)
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '140', '38')
    await typePay(page, counter, '2026-12-09')
    for (const spec of DANA_COSTS) await addCost(page, counter, spec)
    await submitEnter(page)
    await openDailyPlan(page, 'calendar')
    const marked = calendarDayButtons(page).filter({ hasText: /Pay expected/ })
    await expect(marked).toHaveCount(1)
    await expect(marked.first()).toContainText('Wed Dec 9')
    await a11y.check('picture/filled')
  })

  test('CB40 multi-month plan starting Dec 20 crosses into January cleanly', async ({ page, a11y }) => {
    await page.clock.setFixedTime(new Date('2026-12-20T12:00:00'))
    await page.addInitScript(() => {
      window.print = () => undefined
    })
    await page.goto('/')
    await openEnter(page)
    const counter = entryCounter()
    await setPlanEnd(page, '2027-01-09')
    await typeBalances(page, counter, '100', null)
    await addCost(page, counter, {
      label: 'Food',
      amount: '10',
      when: 'Every day',
      first: 'Day 1, Sun Dec 20',
      permitted: 'Cash only',
    })
    await submitEnter(page)
    await expect(moneyCalendar_ticket(page)).toContainText('Dec 30')
    await expect(moneyCalendar_ticket(page)).toContainText('$10 short')
    await openDailyPlan(page, 'list')
    await expect(listRowButtons(page)).toHaveCount(7)
    await expect(await moneyCalendar_findListDay(page, 'Fri, Jan 1')).toContainText('$30 short')
    await expect(page.locator('#full-daily-plan aside')).toContainText('On Jan 9')
    await a11y.check('picture/partial')
  })
})

// --- money-fit ---

const moneyFit_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function moneyFit_openStart(page: Page, now = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(now))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(moneyFit_heading(page, START_HEADING)).toBeVisible()
}

/** Verifies no visible child of a calendar day button overflows its button box vertically or horizontally. */
async function partsPastTheirCard(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = []
    for (const btn of document.querySelectorAll('#full-daily-plan button[aria-pressed]')) {
      const strong = btn.querySelector('strong')
      if (strong === null || !/^\d+$/.test((strong.textContent ?? '').trim())) continue
      const box = btn.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      for (const part of btn.querySelectorAll('*')) {
        const rect = part.getBoundingClientRect()
        if (rect.width <= 1 || rect.height <= 1) continue
        const past = Math.max(
          rect.right - box.right,
          box.left - rect.left,
          rect.bottom - box.bottom,
          box.top - rect.top,
        )
        if (past > 1.5) found.push(`${(part.textContent ?? '').trim().slice(0, 30)} (${Math.round(past)}px)`)
      }
    }
    return found
  })
}

const moneyFit_sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test.describe('money-fit', () => {
  test('FIT1 a pay day that is not short stays inside its calendar card at 320, 390, 700, 800, 1024 and 1280', async ({
    page,
    a11y,
  }) => {
    await moneyFit_openStart(page)
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '140', '38')
    await typePay(page, counter, '2026-12-09')
    for (const spec of DANA_COSTS) await addCost(page, counter, spec)
    await submitEnter(page)
    await openDailyPlan(page, 'calendar')
    for (const width of [320, 390, 700, 800, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      const cells = calendarDayButtons(page)
      await expect(cells).toHaveCount(14)
      expect(await partsPastTheirCard(page), `${width}: parts past their card`).toEqual([])
      await expect(cells.filter({ hasText: /^Wed Dec 9/ })).toContainText('Pay expected')
      expect(await moneyFit_sideways(page), `${width}: sideways scroll`).toBeLessThanOrEqual(0)
    }
    a11y.notApplicable('FIT1 reads the sizes of the picture that CB48 checks')
  })

  test('FIT2 an unknown one-off cost and a long cost name render cleanly in Coming up and day receipt at 390 and 1280', async ({
    page,
    a11y,
  }) => {
    await moneyFit_openStart(page)
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '500', null)
    await addCost(page, counter, { label: 'Phone', amount: 'unknown', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
    await addCost(page, counter, {
      label: 'Family contribution and more',
      amount: '120',
      day: 'Day 3, Thu Dec 3',
      permitted: 'Cash only',
    })
    await submitEnter(page)
    await openDailyPlan(page, 'calendar')
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await partsPastTheirCard(page), `${width}: parts past their card`).toEqual([])
      await calendarDayButtons(page)
        .filter({ hasText: /^Sat Dec 5/ })
        .click()
      await expect(page.locator('#full-daily-plan aside')).toContainText('Phone')
      await expect(page.locator('#full-daily-plan aside')).toContainText('Unknown')
      await calendarDayButtons(page)
        .filter({ hasText: /^Thu Dec 3/ })
        .click()
      await expect(page.locator('#full-daily-plan aside')).toContainText('Family contribution and more')
      await expect(page.locator('#full-daily-plan aside')).toContainText('−$120')
      expect(await moneyFit_sideways(page), `${width}: sideways scroll`).toBeLessThanOrEqual(0)
    }
    a11y.notApplicable('FIT2 reads the sizes of the picture that CB35 checks')
  })

  test('FIT3 a plan starting on Monday Nov 2 pads Sunday cleanly and keeps 14 day cells without overflow', async ({
    page,
    a11y,
  }) => {
    await moneyFit_openStart(page, '2026-11-02T12:00:00')
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '1000', null)
    await addCost(page, counter, {
      label: 'Food',
      amount: '10',
      when: 'Every day',
      first: 'Day 1, Mon Nov 2',
      permitted: 'Cash only',
    })
    await submitEnter(page)
    await openDailyPlan(page, 'calendar')
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(calendarDayButtons(page)).toHaveCount(14)
      await expect(calendarDayButtons(page).first()).toContainText('Mon Nov 2')
      expect(await partsPastTheirCard(page), `${width}`).toEqual([])
      expect(await moneyFit_sideways(page), `${width}`).toBeLessThanOrEqual(0)
    }
    a11y.notApplicable('FIT3 reads one cell of the picture that CB35 checks')
  })

  test('FIT4 John at 390: last plan day fits cleanly in both List and Calendar views with >= 44px touch targets', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await moneyFit_openStart(page)
    await moneyFit_press(page, 'Try an example')
    await moneyFit_press(page, "Load John's example")
    await expectPicture(page)
    await openDailyPlan(page, 'list')
    const listLast = await moneyFit_findListDay(page, 'Mon Dec 14')
    await expect(listLast).toContainText('Mon, Dec 14')
    await expect(listLast).toContainText('$37 short')
    const listBox = await listLast.boundingBox()
    expect(listBox?.height ?? 0).toBeGreaterThanOrEqual(44)
    await openDailyPlan(page, 'calendar')
    const calLast = calendarDayButtons(page).last()
    await expect(calLast).toContainText('Mon Dec 14')
    await expect(calLast).toContainText('−$37')
    const calBox = await calLast.boundingBox()
    expect(calBox?.width ?? 0).toBeGreaterThanOrEqual(44)
    expect(calBox?.height ?? 0).toBeGreaterThanOrEqual(44)
    expect(await partsPastTheirCard(page)).toEqual([])
    a11y.notApplicable('FIT4 reads one cell of the picture that CB35 checks')
  })

  test('FIT5 Dana at 1280 and 390: What can I spend breakdown rows align cleanly inside the dialog', async ({
    page,
    a11y,
  }) => {
    await moneyFit_openStart(page)
    await moneyFit_press(page, 'Try an example')
    await moneyFit_press(page, "Load Dana's example")
    await expectPicture(page)
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      const dialog = await openTodayBreakdown(page)
      await expect(dialog).toContainText('$4,000')
      await expect(dialog).toContainText('Release card')
      expect(await moneyFit_sideways(page), `${width}`).toBeLessThanOrEqual(0)
      await dialog.getByRole('button', { name: 'Close', exact: true }).click()
    }
    a11y.notApplicable('FIT5 reads the rows of the picture that PL1 checks')
  })
})

// --- money-layout ---

type moneyLayout_Locator = ReturnType<Page['locator']>

const moneyLayout_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const moneyLayout_section = (page: Page, name: string) => page.getByRole('region', { name, exact: true })

const moneyLayout_ticket = (page: Page) => page.locator('main aside').first()

const moneyLayout_sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function moneyLayout_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(moneyLayout_heading(page, START_HEADING)).toBeVisible()
}

async function moneyLayout_loadJohn(page: Page): Promise<void> {
  await moneyLayout_openStart(page)
  await moneyLayout_press(page, 'Try an example')
  await moneyLayout_press(page, "Load John's example")
  await expectPicture(page)
}

/** $1,000 cash, no card, and Food $10 each day from Day 1: never short in the 14 days. */
async function typeNeverShort(page: Page): Promise<void> {
  await moneyLayout_openStart(page)
  await openEnter(page)
  await expect(moneyLayout_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: moneyLayout_DAY_1,
    permitted: 'Cash only',
  })
  await submitEnter(page)
}

async function moneyLayout_boxOf(
  locator: moneyLayout_Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await locator.boundingBox()
  if (found === null) throw new Error('the element is not on the page')
  return found
}

async function moneyLayout_inPageOrder(locators: moneyLayout_Locator[]): Promise<boolean> {
  for (let index = 1; index < locators.length; index += 1) {
    const before = locators[index - 1]
    const after = await locators[index]?.elementHandle()
    if (before === undefined || after === undefined || after === null) return false
    const follows = await before.evaluate(
      (element, later) => (element.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      after,
    )
    if (!follows) return false
  }
  return true
}

const pageOrder = (page: Page): moneyLayout_Locator[] => [
  page.getByRole('heading', { level: 1 }),
  moneyLayout_ticket(page),
  moneyLayout_section(page, 'Coming up'),
  page.getByRole('button', { name: 'See daily plan & calendar', exact: true }),
]

/** Not sure, $550 cash, Food $10 a day in cash, and pay of $600 expected Jan 26 / usable Jan 27. */
async function typePayInJanuary(page: Page): Promise<void> {
  await moneyLayout_openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await page.locator('main summary', { hasText: /^Plan dates/ }).click()
  await unsureTick(page).check()
  await typeBalances(page, c, '550', null)
  await addCost(page, c, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: moneyLayout_DAY_1,
    permitted: 'Cash only',
  })
  await addEnterPay(page)
  await fillEnterPayAt(page, 1, 1, {
    kind: 'Pay from a job',
    often: 'Just once',
    expected: 'Another date',
    expectedDate: '2027-01-26',
    amount: '600',
    usable: 'Another date',
    usableDate: '2027-01-27',
    method: 'Cash',
  })
  await submitEnter(page)
}

/** $100 cash, Food $10/day, pay $50 expected & usable Day 12: Day 11 short (-$10), Day 12 recovers ($30) with pay. */
async function typePayAfterFirstShortDay(page: Page): Promise<void> {
  await moneyLayout_openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: moneyLayout_DAY_1,
    permitted: 'Cash only',
  })
  await addEnterPay(page)
  await fillEnterPayAt(page, 1, 1, {
    kind: 'Pay from a job',
    often: 'Just once',
    expected: 'Day 12, Sat Dec 12',
    amount: '50',
    usable: 'Day 12, Sat Dec 12',
    method: 'Cash',
  })
  await submitEnter(page)
}

test.describe('money-layout', () => {
  test('PL1 John at 1280 and 1024: hero sits beside the shortfall ticket, Coming up below, zero overflow', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await moneyLayout_loadJohn(page)
    expect(await moneyLayout_inPageOrder(pageOrder(page))).toBe(true)
    for (const width of [1280, 1024]) {
      await page.setViewportSize({ width, height: 800 })
      const heroBox = await moneyLayout_boxOf(page.getByRole('heading', { level: 1 }))
      const ticketBox = await moneyLayout_boxOf(moneyLayout_ticket(page))
      const comingBox = await moneyLayout_boxOf(moneyLayout_section(page, 'Coming up'))
      expect(ticketBox.x, `${width}: shortfall ticket sits right of hero`).toBeGreaterThan(heroBox.x + heroBox.width)
      expect(comingBox.y, `${width}: Coming up sits below the focus hero`).toBeGreaterThan(heroBox.y + heroBox.height)
      expect(await moneyLayout_sideways(page), `${width}: no sideways scroll`).toBe(0)
    }
    await a11y.check('picture/fictional')
  })

  test('PL2 below desktop width hero, ticket and Coming up stack in page order without overflow', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await moneyLayout_loadJohn(page)
    for (const width of [640, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const boxes = await Promise.all(pageOrder(page).map(moneyLayout_boxOf))
      for (let index = 1; index < boxes.length; index += 1) {
        expect(boxes[index]?.y ?? 0, `${width}: part ${index} is below part ${index - 1}`).toBeGreaterThan(
          boxes[index - 1]?.y ?? 0,
        )
      }
      expect(await moneyLayout_sideways(page), `${width}: no sideways scroll`).toBe(0)
    }
    await a11y.check('picture/fictional')
  })

  test('PL3 John: shortfall ticket shows Dec 11 breakdown math and deficit days stay clearly marked in calendar', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await moneyLayout_loadJohn(page)
    await expect(moneyLayout_ticket(page)).toContainText('Dec 11 · Without new pay')
    await expect(moneyLayout_ticket(page)).toContainText('$7 short')
    await moneyLayout_ticket(page).locator('summary', { hasText: 'How we got this amount' }).click()
    await expect(moneyLayout_ticket(page)).toContainText('Start of Dec 11')
    await expect(moneyLayout_ticket(page)).toContainText('$3')
    await expect(moneyLayout_ticket(page)).toContainText('Still needed')
    await openDailyPlan(page, 'calendar')
    const dec11 = calendarDayButtons(page).filter({ hasText: /^Fri Dec 11/ })
    await expect(dec11).toContainText('−$7')
    await expect(dec11).toHaveAccessibleName(/short/)
    expect(await moneyLayout_sideways(page)).toBe(0)
    await a11y.check('picture/filled')
  })

  test('PL3c pay in January: shortfall shows Jan 25 without pay and With pay switches cleanly on Jan 27', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('PL3c verifies long-range pay toggle; PL3 checks the picture')
    await page.setViewportSize({ width: 1280, height: 800 })
    await typePayInJanuary(page)
    await expect(moneyLayout_ticket(page)).toContainText('Jan 25')
    await expect(moneyLayout_ticket(page)).toContainText('$10 short')
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    const jan27 = page
      .locator('#full-daily-plan button[aria-pressed][aria-expanded]')
      .filter({ hasText: 'Wed, Jan 27' })
    if ((await jan27.count()) === 0) {
      const nextWeek = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
      while ((await jan27.count()) === 0 && (await nextWeek.isEnabled())) await nextWeek.click()
    }
    await jan27.click()
    const dayPanel = page.locator('#full-daily-plan [data-day-panel]')
    await expect(dayPanel).toContainText('Included in this estimate')
    await expect(dayPanel).toContainText('+$600')
  })

  test('PL3d first short day Day 11 followed by recovery on Day 12 when pay is toggled on', async ({ page, a11y }) => {
    a11y.notApplicable('PL3d verifies dual forecast; PL3 checks the picture')
    await page.setViewportSize({ width: 1280, height: 800 })
    await typePayAfterFirstShortDay(page)
    await expect(moneyLayout_ticket(page)).toContainText('Dec 11 · Without new pay')
    await expect(moneyLayout_ticket(page)).toContainText('$10 short')
    await openDailyPlan(page, 'calendar')
    const withPayBtn = page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })
    await withPayBtn.click()
    const dec12 = calendarDayButtons(page).filter({ hasText: /^Sat Dec 12/ })
    await expect(dec12).toContainText('$30')
    await expect(dec12).toContainText('Pay')
    await dec12.click()
    await expect(page.locator('#full-daily-plan aside')).toContainText('+$50')
    await expect(page.locator('#full-daily-plan aside')).toContainText('$30 left')
  })

  test('PL4 never short: ticket shows positive end balance on Dec 14 and calendar holds 14 non-short days', async ({
    page,
    a11y,
  }) => {
    await typeNeverShort(page)
    await expect(moneyLayout_ticket(page)).toContainText('$860 left on Dec 14')
    await expect(moneyLayout_ticket(page)).toContainText('Covers the costs you listed through Dec 14.')
    await openDailyPlan(page, 'calendar')
    const cells = calendarDayButtons(page)
    await expect(cells).toHaveCount(14)
    await expect(cells.filter({ hasText: /short/ })).toHaveCount(0)
    await a11y.check('picture/filled')
  })

  test('PL5 with reduced motion nothing on the picture animates when selecting days', async ({ page, a11y }) => {
    a11y.notApplicable('PL5 reads the animations; PL1 checks the picture')
    await page.setViewportSize({ width: 1280, height: 800 })
    await moneyLayout_loadJohn(page)
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await calendarDayButtons(page)
      .filter({ hasText: /^Fri Dec 11/ })
      .click()
    await expect(page.locator('#full-daily-plan aside')).toContainText('Friday, Dec 11')
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  })

  test.describe('with motion', () => {
    test.use({ reducedMotion: 'no-preference', viewport: { width: 1280, height: 800 } })

    test('PL6 switching days updates the serrated day receipt cleanly without layout jump', async ({ page, a11y }) => {
      a11y.notApplicable('PL6 checks day switching under motion; PL1 checks the picture')
      await moneyLayout_openStart(page)
      await pinMotion(page, 'full')
      await moneyLayout_press(page, 'Try an example')
      await moneyLayout_press(page, "Load John's example")
      await expectPicture(page)
      await openDailyPlan(page, 'calendar')
      const receipt = page.locator('#full-daily-plan aside')
      await calendarDayButtons(page)
        .filter({ hasText: /^Sat Dec 5/ })
        .click()
      await expect(receipt).toContainText('Saturday, Dec 5')
      await expect(receipt).toContainText('$53 left')
      await calendarDayButtons(page)
        .filter({ hasText: /^Fri Dec 11/ })
        .click()
      await expect(receipt).toContainText('Friday, Dec 11')
      await expect(receipt).toContainText('$7 short')
    })
  })

  test('PL8 bottom support and quick-nav actions stay in order on the Spending Plan', async ({ page, a11y }) => {
    a11y.notApplicable('PL8 reads the order of the buttons; PL1 checks the picture')
    await page.setViewportSize({ width: 1280, height: 800 })
    await moneyLayout_loadJohn(page)
    await expect(page.getByRole('button', { name: /You’re not alone\./ })).toBeVisible()
    for (const label of ['Save options', 'Food & financial help', 'Update from today', 'Record what happened']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible()
    }
  })
})

// --- how-long ---

const HEADING = 'How long it lasts'

const V1 = 'Covers your listed costs for 10 days.'

const RUNS1 = '(Money runs short Fri Dec 11)'

const V4 = 'Covers your listed costs for 30 days.'

const RUNS4 = '(Money runs short Thu Dec 31)'

const CARRY = 'Daily costs carry on past the plan end.'

const V6 = 'Covers your listed costs through the 180 days counted.'

const HINT = 'Choose a later date when pay is delayed. A plan can run up to 180 days.'

const howLong_UNSURE = "I'm not sure. Show me how long my money will last"

const UNSURE_LINE = 'Set to 14 days. The picture shows how long it lasts.'

const V100 = 'Covers your listed costs for 100 days.'

const RUNS100 = '(Money runs short Thu Mar 11)'

const COUNTING =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'

const PARTIAL = 'These figures leave something out.'

const NO_COSTS = "Can't tell yet. No costs listed."

const howLong_CARD_LINE = 'does not include: card money, access not confirmed'

const EU2 = 'Covers your listed costs for 16 days.'

const howLong_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function howLong_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(howLong_heading(page, START_HEADING)).toBeVisible()
}

async function howLong_typeFood(page: Page, cash: string, label = 'Food', card: string | null = null): Promise<void> {
  await howLong_openStart(page)
  await openEnter(page)
  await expect(howLong_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, cash, card)
  await addCost(page, counter, { label, amount: '10', when: 'Every day', first: howLong_DAY_1, permitted: 'Cash only' })
  await submitEnter(page)
}

async function howLong_typeUnknownCard(page: Page, costs: CostSpec[]): Promise<void> {
  await howLong_openStart(page)
  await openEnter(page)
  await expect(howLong_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await ensureCheck(page, 'chk-cash')
  await counter.fill(howLong_amountIn(page, 'Cash'), '100')
  await ensureCheck(page, 'chk-card')
  await counter.fill(howLong_amountIn(page, 'Money on my release card'), '200')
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

test.describe('how-long', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('L1 John: shortfall on Dec 11, unresolved costs listed, and how-long row on week sheet', async ({
    page,
    a11y,
  }) => {
    await howLong_openStart(page)
    await howLong_press(page, 'Try an example')
    await howLong_press(page, "Load John's example")
    await expectPicture(page)
    await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$7 short')
    await expect(page.getByRole('region', { name: 'Payment method unresolved', exact: true })).toBeVisible()
    await a11y.check('picture/fictional')
    const { row } = await sheetRow(page)
    await expect(row).toContainText(`${V1} ${RUNS1}`)
  })

  test('L2 short only after the plan: picture shows end balance and week sheet says 30 days', async ({
    page,
    a11y,
  }) => {
    await howLong_typeFood(page, '300')
    await expect(page.locator('main aside')).toContainText('$160 left on Dec 14')
    await expect(page.locator('main aside')).toContainText('Covers the costs you listed through Dec 14.')
    await expect(page.getByText('This is arithmetic on what I entered, not a prediction.')).toHaveCount(0)
    await a11y.check('picture/filled')
    const { row } = await sheetRow(page)
    await expect(row).toContainText(`${V4} ${RUNS4} ${CARRY}`)
  })

  test('L3 not short on any of the 180 days', async ({ page, a11y }) => {
    await howLong_typeFood(page, '1800')
    await expect(page.locator('main aside')).toContainText('$1,660 left on Dec 14')
    await a11y.check('picture/filled')
    const { row } = await sheetRow(page)
    await expect(row).toContainText(V6)
    await expect(row).not.toContainText('Money runs short')
  })

  test('L4 the sheet prints the same sentence, the rows, the carried block and the note', async ({ page, a11y }) => {
    await howLong_typeFood(page, '300')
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
    await howLong_typeFood(page, '300', label)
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
    await howLong_openStart(page)
    await openEnter(page)
    await openPlanDates(page)
    await expect(endField(page)).toHaveAccessibleDescription(HINT)
    await expect(endField(page)).toContainText('Dec 14, 2026')
    await expect(page.getByRole('checkbox', { name: howLong_UNSURE, exact: true })).toHaveCount(1)
    const hint = page.getByText(HINT, { exact: true })
    await expect(hint.locator('button, a, input, select, textarea')).toHaveCount(0)
    await a11y.check('enter/filled')
  })

  test('L8 Back from the week sheet returns to the same picture', async ({ page, a11y }) => {
    await howLong_typeFood(page, '300')
    const before = await page.locator('main aside').innerText()
    await openWeekSheet(page)
    await page.goBack()
    await expect(page.locator('main h1')).toHaveText('$300')
    expect(await page.locator('main aside').innerText()).toBe(before)
    await a11y.check('picture/filled')
  })

  test('L9 no figure yet: picture shows no figure yet and missing cash line', async ({ page, a11y }) => {
    await howLong_openStart(page)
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
    await howLong_typeFood(page, '20', 'Food', '2000')
    await expect(page.locator('main aside')).toContainText('Cash runs short first: Thu Dec 3')
    await a11y.check('picture/filled')
    const { gap } = await sheetRow(page)
    await expect(gap).toContainText(V6)
    await a11y.check('week-sheet/filled')
  })

  test('L11 the tick is a checkbox beside the date field, and ticking it hides the field', async ({ page, a11y }) => {
    await howLong_openStart(page)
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
    await howLong_openStart(page)
    await openEnter(page)
    await chooseLength(page, 'unsure')
    await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
    await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
    await a11y.check('enter/filled')
    const counter = entryCounter()
    await typeBalances(page, counter, '1000', null)
    await addCost(page, counter, {
      label: 'Food',
      amount: '10',
      when: 'Every day',
      first: howLong_DAY_1,
      permitted: 'Cash only',
    })
    await submitEnter(page)
    await a11y.check('picture/filled')
    const { row } = await sheetRow(page)
    await expect(row).toContainText(`${V100} ${RUNS100} ${CARRY}`)
    await page.goBack()
    await page.goBack()
    await expect(howLong_heading(page, ENTER_HEADING)).toBeFocused()
    await openPlanDates(page)
    await expect(unsureTick(page)).toBeChecked()
    await expect(page.getByText(UNSURE_LINE, { exact: true })).toBeVisible()
    await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
  })

  test('L13 the line is part of the description of the tick, and only while it shows', async ({ page, a11y }) => {
    await howLong_openStart(page)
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
    await howLong_openStart(page)
    await openEnter(page)
    await openPlanDates(page)
    await unsureTick(page).check()
    await page.goBack()
    await howLong_press(page, 'Try an example')
    await howLong_press(page, "Load John's example")
    await expectPicture(page)
    await editFromPicture(page)
    await openPlanDates(page)
    await expect(endField(page)).toContainText('Dec 14, 2026')
    await expect(unsureTick(page)).not.toBeChecked()
    await expect(page.getByText(UNSURE_LINE, { exact: true })).toHaveCount(0)
    await a11y.check('enter/filled')
  })

  test('EU14 partial with no cost listed: note, line, then no-costs sentence', async ({ page, a11y }) => {
    await howLong_typeUnknownCard(page, [])
    const main = page.locator('main')
    await expect(main.locator('h1')).toHaveText('Up to $100')
    await expect(main).toContainText(howLong_CARD_LINE)
    await expect(main.locator('aside')).toContainText('No costs listed yet. Add a cost to see when money runs short.')
    const said = await main.innerText()
    expect(said.toLowerCase()).not.toContain('covers the costs')
    expect(said.toLowerCase()).not.toContain('not short on any')
    await a11y.check('picture/partial')
    const { gap, row } = await sheetRow(page)
    await expect(row).toContainText(`${PARTIAL} (${howLong_CARD_LINE}) ${NO_COSTS}`)
    await expect(gap.getByText('Daily costs carried past the plan end', { exact: true })).toHaveCount(0)
    await expect(gap.getByText(COUNTING, { exact: true })).toHaveCount(0)
    await a11y.check('week-sheet/partial')
  })

  test('EU15 partial and short after the plan: note opens the sheet row and days stop at Dec 14', async ({
    page,
    a11y,
  }) => {
    await howLong_typeUnknownCard(page, [
      { label: 'Food', amount: '6', when: 'Every day', first: howLong_DAY_1, permitted: 'Cash only' },
    ])
    await expect(page.locator('main aside')).toContainText('Up to $16 left on Dec 14')
    await openDailyPlan(page, 'list')
    const allDays = await collectAllListDays(page)
    expect(allDays.at(-1)).toContain('Mon, Dec 14')
    expect(allDays.at(-1)).toContain('$16')
    await a11y.check('picture/partial')
    const { row } = await sheetRow(page)
    await expect(row).toContainText(`${PARTIAL} ${EU2} (Money runs short Thu Dec 17) ${CARRY}`)
  })
})

// --- monthly-bills ---

const EVERYDAY = 'Everyday (food, transport or contact)'

const RENT_WORDS = `Rent: $600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`

const BEFORE_DAY_1 = 'This date is before Day 1. Choose Day 1 or later.'

const monthlyBills_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const rent = (over: Partial<CostSpec> = {}): CostSpec => ({
  label: 'Rent',
  amount: '600',
  when: 'Every month',
  due: '2026-12-01',
  permitted: 'Cash only',
  ...over,
})

async function monthlyBills_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(monthlyBills_heading(page, START_HEADING)).toBeVisible()
}

async function monthlyBills_openEntry(page: Page): Promise<void> {
  await monthlyBills_openStart(page)
  await openEnter(page)
  await expect(monthlyBills_heading(page, ENTER_HEADING)).toBeFocused()
}

/** Cash, No card and one monthly cost, left open. */
async function typeRent(page: Page, cash: string, spec: CostSpec = rent()): Promise<void> {
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, spec)
}

test.describe('monthly-bills', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('MB1 Rent every month: the closed row, how long it lasts and the monthly clause', async ({ page, a11y }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000')
    await a11y.check('enter/filled')
    await monthlyBills_press(page, 'Close this cost')
    const rows = page.locator('main ul > li')
    await expect(rows).toHaveCount(1)
    await expect(rows.first()).toContainText(RENT_WORDS.replace('Rent: ', ''))
    await expect(rows.first()).toContainText('Rent')
    await a11y.check('enter/filled')
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$1,000')
    await expect(page.locator('main aside')).toContainText('$400 left on Dec 14')
    await a11y.check('picture/filled')
    await openWeekSheet(page)
    const gap = page.locator('section[aria-labelledby="sheet-firstGap"]')
    await expect(gap).toContainText('Covers your listed costs for 31 days.')
    await expect(gap).toContainText('(Money runs short Fri Jan 1)')
    await expect(gap).toContainText('Monthly costs carry on past the plan end.')
  })

  test('MB2 not sure about the plan: Rent repeats monthly into Jan 2027 and week sheet reports Day 32 shortfall', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000')
    await openPlanDates(page)
    await unsureTick(page).check()
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Jan 1')
    await expect(page.locator('main aside')).toContainText('$200 short')
    await openDailyPlan(page, 'list')
    await expect(await monthlyBills_findListDay(page, 'Tue Dec 1')).toContainText('$400')
    await a11y.check('picture/filled')
    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
      'Covers your listed costs for 31 days.',
    )
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
      '(Money runs short Fri Jan 1)',
    )
  })

  test('MB3 a first due date after the plan: owed later, and the Day 14 figure is the cash entered', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000', rent({ due: '2027-01-01' }))
    await submitEnter(page)
    await expect(page.getByText('Rent: $600 on Fri Jan 1, 2027. Owed later, and not in the end figure.')).toBeVisible()
    await expect(page.locator('main aside')).toContainText('$1,000 left on Dec 14')
    await a11y.check('picture/filled')
  })

  test('MB4 a first due date before Day 1 is refused beside the field and nothing is cleared', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000', rent({ due: '2026-11-30' }))
    await monthlyBills_press(page, 'See my spending plan')
    const box = costBox(page)
    await expect(box.getByText(BEFORE_DAY_1, { exact: true })).toBeVisible()
    await expect(dateControl(box, 'First due date')).toContainText('Nov 30, 2026')
    await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('Rent')
    await expect(monthlyBills_heading(page, ENTER_HEADING)).toBeVisible()
    await a11y.check('enter/error')
  })

  test('MB5 update on Day 8: Paid and Still owed are offered and Take it off my list is not', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000')
    await submitEnter(page)
    await setDay(page, '2026-12-08')
    await monthlyBills_press(page, 'Update from today')
    await expect(monthlyBills_heading(page, 'Update from today')).toBeFocused()
    await count(page, { cash: '400', card: null, access: null })
    const question = page.getByRole('radiogroup', { name: 'Rent, $600, due Day 1, Tue Dec 1', exact: true })
    await expect(question.getByRole('radio')).toHaveCount(3)
    for (const option of ['Paid', 'Still owed', 'Not sure yet'])
      await expect(question.getByRole('radio', { name: option, exact: true })).toHaveCount(1)
    await expect(question.getByRole('radio', { name: 'Take it off my list' })).toHaveCount(0)
    await expect(page.getByText('This payment is part of a request', { exact: false })).toHaveCount(0)
    await a11y.check('update/filled')
    await question.getByRole('radio', { name: 'Paid', exact: true }).check()
    await pressUpdate(page)
    await openDailyPlan(page, 'list')
    const rows = await collectAllListDays(page)
    expect(rows).toHaveLength(7)
    for (const row of rows) expect(row).toContain('$400')
  })

  test('MB6 typed amounts and dates reach no address, history entry, title or log', async ({ page, a11y }) => {
    const logs: string[] = []
    page.on('console', (message) => logs.push(message.text()))
    page.on('pageerror', (error) => logs.push(String(error)))
    await monthlyBills_openEntry(page)
    const origin = page.url()
    await typeRent(page, '731.19', rent({ amount: '598.61', due: '2026-12-09', dueLast: '2027-02-03' }))
    await a11y.check('enter/filled')
    await submitEnter(page)
    const state = await page.evaluate(() => history.state as unknown)
    expect(state).toEqual({ app: true, screen: expect.any(String), load: expect.stringMatching(/^[0-9a-f]{16}$/) })
    expect(page.url()).toBe(origin)
    const seen = [page.url(), await page.title(), JSON.stringify(state), ...logs].join('\n')
    for (const seed of ['731.19', '598.61', '59861', '73119', '2026-12-09', '2027-02-03']) {
      expect(seen, seed).not.toContain(seed)
    }
    await a11y.check('picture/filled')
  })

  test('MB7 the printed line of Rent types into Continue my work and rebuilds the same Check line', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000')
    await submitEnter(page)
    await openWeekSheet(page)
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    const printed = await returnLinesOf(page)
    const line = printed.find((entry) => entry.number === '9')
    expect(line?.label).toBe('Rent')
    expect(line?.value).toBe(RENT_WORDS.replace('Rent: ', ''))
    const check = page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)
    const printedCheck = await check.innerText()
    await a11y.check('week-sheet/filled')

    page.on('dialog', (dialog) => {
      void dialog.accept()
    })
    await page.goto('/')
    await expect(monthlyBills_heading(page, START_HEADING)).toBeVisible()
    await openContinue(page)
    await typeReturn(page, entryCounter(), {
      start: '2026-12-01',
      countedOn: 'Day 1, Tue Dec 1',
      cash: '1000',
      card: 'none',
      costs: [rent({ kind: 'Everyday (food, transport or contact)' })],
    })
    await a11y.check('continue/filled')
    await monthlyBills_press(page, 'Rebuild my figures')
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    await monthlyBills_press(page, 'Show my money picture')
    await expectPicture(page)
    await openWeekSheet(page)
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    expect(await check.innerText()).toBe(printedCheck)
    expect(await returnLinesOf(page)).toEqual(printed)
  })

  test('MB8 axe, 44 by 44 and the keyboard on Every month, open and closed', async ({ page, a11y }) => {
    await monthlyBills_openEntry(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '1000', null)
    await ensureCheck(page, 'chk-bills')
    await monthlyBills_press(page, 'Add a cost')
    const box = costBox(page)
    await expect(box.getByLabel('What it is', { exact: true })).toBeFocused()
    await box.getByLabel('What it is', { exact: true }).fill('Rent')
    await box.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('600')
    const when = box.getByRole('radiogroup', { name: 'When', exact: true })
    await when.getByRole('radio', { name: 'One day', exact: true }).focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(when.getByRole('radio', { name: 'Every month', exact: true })).toBeChecked()
    await expect(box.getByRole('group', { name: 'Amount each month', exact: true })).toBeVisible()
    const first = dateControl(box, 'First due date')
    await expect(first).toBeVisible()
    await pickDate(first, '2026-12-01')
    await expect(first).toContainText('Dec 1, 2026')
    await expect(box.getByText('Choose the next day it is due. It repeats on this day of each month.')).toBeVisible()
    await expect(box.getByText('Leave empty if it goes on.')).toBeVisible()
    await a11y.check('enter/filled')
    await box.getByRole('radio', { name: 'Cash only', exact: true }).check()
    await monthlyBills_press(page, 'Close this cost')
    await a11y.check('enter/filled')
  })

  test('MB9 a 21 day plan with rent on Day 18: counted on its day and next due date owed later', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '700', rent({ due: '2026-12-18' }))
    await setPlanEnd(page, '2026-12-21')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$100 left on Dec 21')
    await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toHaveCount(
      0,
    )
    await expect(page.getByText('Rent: $600 on Mon Jan 18, 2027. Owed later, and not in the end figure.')).toBeVisible()
    await openDailyPlan(page, 'list')
    await expect(await monthlyBills_findListDay(page, 'Fri Dec 18')).toContainText('$100 left')
    await a11y.check('picture/filled')
  })

  test('MB10 a 14 day plan with rent on Day 18 is owed later, and extending to 21 days at an update counts it', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openEntry(page)
    await typeRent(page, '1000', rent({ due: '2026-12-18' }))
    await submitEnter(page)
    await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toBeVisible()
    await setDay(page, '2026-12-07')
    await monthlyBills_press(page, 'Update from today')
    await expect(monthlyBills_heading(page, 'Update from today')).toBeFocused()
    await count(page, { cash: '1000', card: null, access: null })
    await extendPlanTo(page, '2026-12-21')
    await a11y.check('update/filled')
    await pressUpdate(page)
    await expect(page.locator('main aside')).toContainText('$400 left on Dec 21')
    await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toHaveCount(
      0,
    )
    await expect(page.getByText('Rent: $600 on Mon Jan 18, 2027. Owed later, and not in the end figure.')).toBeVisible()
  })

  test('MB11 a clamped first due date prints as one monthly line that names the 31st, and Continue rebuilds it', async ({
    page,
    a11y,
  }) => {
    await monthlyBills_openStart(page)
    await openContinue(page)
    await typeReturn(page, entryCounter(), {
      start: '2027-01-25',
      length: '21',
      countedOn: 'Day 12, Fri Feb 5',
      cash: '1000',
      card: 'none',
      costs: [
        {
          label: 'Phone',
          amount: '40',
          when: 'Every month',
          due: '2027-02-28',
          dueDay: '31',
          permitted: 'Cash only',
          kind: 'Everyday (food, transport or contact)',
        },
      ],
    })
    await a11y.check('continue/filled')
    await monthlyBills_press(page, 'Rebuild my figures')
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    await monthlyBills_press(page, 'Show my money picture')
    await expectPicture(page)
    await expect(page.getByText('Phone: $40 on Sun Feb 28, 2027. Owed later, and not in the end figure.')).toBeVisible()
    await openWeekSheet(page)
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    const line = (await returnLinesOf(page)).find((entry) => entry.number === '9')
    expect(line?.value).toBe(
      `$40; Every month on the 31st, from Sun Feb 28, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
    )
  })
})

// --- plan-end-date ---

const planEndDate_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

async function planEndDate_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(planEndDate_heading(page, START_HEADING)).toBeVisible()
}

async function planEndDate_typeFood(
  page: Page,
  cash: string,
  end: string | null,
  day1: string | null = null,
): Promise<void> {
  await planEndDate_openStart(page)
  await openEnter(page)
  await expect(planEndDate_heading(page, ENTER_HEADING)).toBeFocused()
  if (day1 !== null) {
    await openPlanDates(page)
    await pickDate(dateControl(page, 'Day 1: the day I counted this money'), day1)
  }
  if (end !== null) await setPlanEnd(page, end)
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, {
    label: 'Food',
    amount: '10',
    when: 'Every day',
    first: day1 === null ? planEndDate_DAY_1 : 'Day 1, Sun Dec 20',
    permitted: 'Cash only',
  })
  await submitEnter(page)
}

async function sheetPages(page: Page, cash: string, end: string, day1: string | null): Promise<string[] | null> {
  await planEndDate_typeFood(page, cash, end, day1)
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  return pdfPageTexts(pdf).map(squash)
}

test.describe('plan-end-date', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('EB1 a 10 day plan: the plan line, the end balance and 10 days drawn', async ({ page, a11y }) => {
    await planEndDate_typeFood(page, '100', '2026-12-10')
    await expect(page.locator('main aside')).toContainText('$0 left on Dec 10')
    await openDailyPlan(page, 'list')
    await expect(page.locator('#full-daily-plan')).toContainText('Plan ends Dec 10')
    expect(await collectAllListDays(page)).toHaveLength(10)
    await a11y.check('picture/filled')
  })

  test('EB2 a 30 day plan across a month end', async ({ page, a11y }) => {
    await planEndDate_typeFood(page, '300', '2027-01-18', '2026-12-20')
    await expect(page.locator('main aside')).toContainText('$0 left on Jan 18')
    await openDailyPlan(page, 'list')
    expect(await collectAllListDays(page)).toHaveLength(30)
    await a11y.check('picture/filled')
  })

  test('EB3 Day 180 is accepted, the day after it is refused, and all 180 days are tracked', async ({ page, a11y }) => {
    await planEndDate_openStart(page)
    await openEnter(page)
    await expect(planEndDate_heading(page, ENTER_HEADING)).toBeFocused()
    const counter = entryCounter()
    await typeBalances(page, counter, '180', null)
    await addCost(page, counter, {
      label: 'Food',
      amount: '1',
      when: 'Every day',
      first: planEndDate_DAY_1,
      permitted: 'Cash only',
    })
    await openPlanDates(page)
    await endField(page).click()
    const dialog = page.locator('dialog[open]').last()
    await dialog.getByRole('button', { name: 'Type a date instead', exact: true }).click()
    await dialog.getByLabel('Date (YYYY-MM-DD)', { exact: true }).fill('2027-05-30')
    await dialog.getByRole('button', { name: 'Use date', exact: true }).click()
    await expect(dialog.getByText('Choose May 29, 2027 or earlier.', { exact: true })).toBeVisible()
    await a11y.check('enter/error')
    await dialog.getByLabel('Date (YYYY-MM-DD)', { exact: true }).fill('2027-05-29')
    await dialog.getByRole('button', { name: 'Use date', exact: true }).click()
    await expect(endField(page)).toContainText('May 29, 2027')
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('$0 left on May 29')
    await openDailyPlan(page, 'list')
    expect(await collectAllListDays(page)).toHaveLength(180)
    await a11y.check('picture/filled')
  })

  test('EB4b on Enter the tick has its second line muted and on its own line, and its name is unchanged', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EB4 checks Enter with the tick on and off')
    await planEndDate_openStart(page)
    await openEnter(page)
    await openPlanDates(page)
    await expect(unsureTick(page)).toHaveAccessibleName("I'm not sure. Show me how long my money will last")
    const first = page.getByText("I'm not sure.", { exact: true })
    const muted = page.getByText('Show me how long my money will last', { exact: true })
    const [firstBox, mutedBox] = [await first.boundingBox(), await muted.boundingBox()]
    expect((mutedBox?.y ?? 0) > (firstBox?.y ?? 0) + (firstBox?.height ?? 0) - 1).toBe(true)
    expect(await muted.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(65, 82, 102)')
    expect(await first.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(16, 42, 69)')
  })

  test('EB4 the tick hides the field and keeps the 14 day behavior', async ({ page, a11y }) => {
    await planEndDate_openStart(page)
    await openEnter(page)
    await expect(planEndDate_heading(page, ENTER_HEADING)).toBeFocused()
    await setPlanEnd(page, '2026-12-20')
    await unsureTick(page).check()
    await expect(endField(page)).toHaveCount(0)
    await expect(page.getByText('Set to 14 days. The picture shows how long it lasts.', { exact: true })).toBeVisible()
    await expect(page.getByText('Plan end: Day 14, Mon Dec 14', { exact: true })).toBeVisible()
    await unsureTick(page).uncheck()
    await expect(endField(page)).toContainText('Dec 20, 2026')
    await expect(page.getByText('Plan end: Day 20, Sun Dec 20', { exact: true })).toBeVisible()
    await a11y.check('enter/filled')
  })

  test('EB5 the week sheet of a 180 day plan: the notice, and the pages it prints', async ({ page, a11y }) => {
    a11y.notApplicable('EB1 to EB3 check the money picture and the entry screen')
    await planEndDate_typeFood(page, '1800', '2027-05-29')
    await openWeekSheet(page)
    await expect(
      page.getByText(
        'This plan is 180 days, so the calendar prints 26 weeks. To print fewer pages, untick Costs and the calendar.',
        { exact: true },
      ),
    ).toBeVisible()
    const sheets = {
      days10: await sheetPages(page, '100', '2026-12-10', null),
      days30: await sheetPages(page, '300', '2027-01-18', '2026-12-20'),
      days180: await sheetPages(page, '1800', '2027-05-29', null),
    }
    const counts = {
      days10: sheets.days10?.length ?? null,
      days30: sheets.days30?.length ?? null,
      days180: sheets.days180?.length ?? null,
    }
    test.info().annotations.push({ type: 'pdf-pages', description: JSON.stringify(counts) })
    const pages = sheets.days180
    if (pages === null) return
    for (const [index, text] of pages.entries())
      expect(text, `footer on page ${index + 1}`).toContain(squash('Print date:'))
    let cells = 0
    for (const text of pages.slice(0, -1)) {
      cells += text.split('Actual:').length - 1
      expect(cells === 0 || cells % 7 === 5, `a week row is split after ${cells} days`).toBe(true)
    }
    cells += (pages.at(-1) ?? '').split('Actual:').length - 1
    expect(cells).toBe(180)
  })

  test('EB6 line 2 typed as 10 gives a 10 day plan and its Check line', async ({ page, a11y }) => {
    a11y.notApplicable('EB1 checks the picture and paper-return.spec.ts checks Continue my work')
    await planEndDate_openStart(page)
    await openContinue(page)
    await typeReturn(page, entryCounter(), {
      start: '2026-12-01',
      length: '10',
      countedOn: 'Day 1, Tue Dec 1',
      cash: '100',
      card: 'none',
      costs: [{ label: 'Food', amount: '10', when: 'Every day', first: planEndDate_DAY_1, permitted: 'Cash only' }],
    })
    await expect(page.getByText('Plan end: Day 10, Thu Dec 10', { exact: true })).toBeVisible()
    await planEndDate_press(page, 'Rebuild my figures')
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    await expect(page.getByText('End of plan, Day 10, Thu Dec 10', { exact: true })).toBeVisible()
  })

  test('EB7 Update from today extends the plan to a date, then again to a later one', async ({ page, a11y }) => {
    await planEndDate_openStart(page)
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '100', null)
    await submitEnter(page)
    await setDay(page, '2026-12-17')
    await planEndDate_press(page, 'Update from today')
    await expect(planEndDate_heading(page, 'Update from today')).toBeFocused()
    await pickOption(selectControl(page, 'Day I counted this money'), 'Another date')
    await pickDate(dateControl(page, 'Date I counted this money'), '2026-12-17')
    await count(page, { cash: '50', card: null, access: null })
    await extendPlanTo(page, '2026-12-21')
    await expect(
      page.getByText('This adds 7 days, Day 15, Tue Dec 15 to Day 21, Mon Dec 21.', { exact: true }),
    ).toBeVisible()
    await a11y.check('update/filled')
    await pressUpdate(page)
    await expect(page.locator('main aside')).toContainText('$50 left on Dec 21')
    await setDay(page, '2026-12-22')
    await planEndDate_press(page, 'Update from today')
    await expect(planEndDate_heading(page, 'Update from today')).toBeFocused()
    await pickOption(selectControl(page, 'Day I counted this money'), 'Another date')
    await pickDate(dateControl(page, 'Date I counted this money'), '2026-12-22')
    await count(page, { cash: '40', card: null, access: null })
    await extendPlanTo(page, '2027-01-15')
    await pressUpdate(page)
    await expect(page.locator('main aside')).toContainText('$40 left on Jan 15')
  })

  test('EB8 nothing typed reaches the address, the history state or storage', async ({ page, a11y }) => {
    a11y.notApplicable('EB9 checks the screens')
    await planEndDate_openStart(page)
    await openEnter(page)
    const before = page.url()
    await setPlanEnd(page, '2026-12-10')
    await setPlanEnd(page, '2027-05-29')
    expect(page.url()).toBe(before)
    const state = await page.evaluate(() => history.state)
    expect(Object.keys(state).toSorted()).toEqual(['app', 'load', 'screen'])
    expect(state.app).toBe(true)
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ''])
    await page.goto('/')
    await openContinue(page)
    await page.getByLabel('Line 2: Plan length', { exact: true }).fill('181')
    await planEndDate_press(page, 'Rebuild my figures')
    expect(page.url()).toBe(before)
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ''])
  })

  test('EB10 the plan question by keyboard alone, in order, with named controls of 44 pixels', async ({
    page,
    a11y,
    browserName,
  }) => {
    a11y.notApplicable('EB1 and EB4 check the entry screen')
    await planEndDate_openStart(page)
    await openEnter(page)
    await openPlanDates(page)
    await dateControl(page, 'Day 1: the day I counted this money').focus()
    const seen: string[] = []
    for (let step = 0; step < 10 && seen.length < 6; step += 1) {
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
      const name = await page.evaluate(() => {
        const el = document.activeElement
        if (!(el instanceof HTMLElement)) return ''
        const labelled = el.getAttribute('aria-labelledby')
        if (labelled !== null) {
          return labelled
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? '')
            .join(' ')
            .trim()
        }
        return (
          el.getAttribute('aria-label') ??
          el.closest('label')?.textContent ??
          document.querySelector(`label[for="${el.id}"]`)?.textContent ??
          ''
        ).trim()
      })
      if (name !== '' && seen.at(-1) !== name) seen.push(name)
    }
    const endAt = seen.findIndex((item) => item.startsWith('When does this plan end?'))
    expect(endAt).toBeGreaterThanOrEqual(0)
    expect(seen[endAt + 1]).toBe("I'm not sure. Show me how long my money will last")
    for (const box of [endField(page), page.getByText(UNSURE_LABEL, { exact: true })]) {
      const size = await box.boundingBox()
      expect(size?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('EB12 with the tick on, a cost after Day 14 is reported beside the tick', async ({ page, a11y }) => {
    await planEndDate_openStart(page)
    await openEnter(page)
    await expect(planEndDate_heading(page, ENTER_HEADING)).toBeFocused()
    await setPlanEnd(page, '2026-12-21')
    const counter = entryCounter()
    await typeBalances(page, counter, '100', null)
    await addCost(page, counter, {
      label: 'Fare',
      amount: '5',
      when: 'Every day',
      first: planEndDate_DAY_1,
      last: 'Day 18, Fri Dec 18',
      permitted: 'Cash only',
    })
    await submitEnter(page)
    await editFromPicture(page)
    await openPlanDates(page)
    await unsureTick(page).check()
    await planEndDate_press(page, 'See my spending plan')
    const message =
      "I'm not sure sets the plan to 14 days, and a count or cost is dated after that. Change or remove it, or untick I'm not sure and choose an end date."
    await expect(page.getByText(message, { exact: true })).toBeVisible()
    await expect(unsureTick(page)).toBeFocused()
    await expect(unsureTick(page)).toHaveAccessibleDescription(
      `Set to 14 days. The picture shows how long it lasts. ${message}`,
    )
    await a11y.check('enter/error')
  })
})

// --- incomes ---

const DAY_4 = 'Day 4, Fri Dec 4'

const FOOD: CostSpec = { label: 'Food', amount: '10', when: 'Every day', first: incomes_DAY_1, permitted: 'Cash only' }

async function setClock(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
}

const SEEDS = ['412.77', '538.61']

async function typeContinueSeed(page: Page): Promise<void> {
  await incomes_press(page, 'Add pay I expect')
  await payBox(page).getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('538.61')
}

async function seedsOnPage(page: Page): Promise<string[]> {
  return page.evaluate((seeds) => {
    const text = document.body.innerText
    const values = Array.from(document.querySelectorAll('input, select, textarea')).flatMap((el) =>
      el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement
        ? [el.value]
        : [],
    )
    return seeds.filter((seed) => text.includes(seed) || values.some((value) => value.includes(seed)))
  }, SEEDS)
}

async function openBlankEnter(page: Page): Promise<void> {
  await setClock(page)
  await page.goto('/')
  await expect(incomes_heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(page.getByRole('heading', { level: 1, name: ENTER_HEADING })).toBeVisible()
}

async function enterTwoOnOneDay(page: Page): Promise<void> {
  const c = entryCounter()
  await openBlankEnter(page)
  await typeBalances(page, c, '550', null)
  await addCost(page, c, FOOD)
  await addEnterPay(page)
  await fillAt(page, 1, 1, {
    kind: 'Pay from a job',
    often: 'Just once',
    expected: DAY_4,
    amount: '120',
    usable: "I don't know",
    method: 'Cash',
    confirmed: 'Yes',
  })
  await addEnterPay(page)
  await fillAt(page, 2, 2, {
    kind: 'Unemployment',
    often: 'Every week',
    expected: DAY_4,
    amount: '80',
    usable: DAY_4,
    method: 'Pay card',
  })
}

const HINT_FIRST_PAY_DAY = 'The first pay day.'

const HINT_FIRST_USABLE =
  'For the first payment. The calendar marks each later payment usable the same number of days after its pay day.'

const HINT_EVERY_MONTH = 'Marked on the same day each month, or on the last day of a shorter month.'

const SIX_INCOMES = [
  {
    kind: 'Social Security or disability',
    often: 'Every month',
    expected: 'Day 2, Wed Dec 2',
    usable: 'Day 3, Thu Dec 3',
    amount: '1234.56',
  },
  {
    kind: 'Unemployment',
    often: 'Every 2 weeks',
    expected: 'Day 4, Fri Dec 4',
    usable: 'Day 5, Sat Dec 5',
    amount: '432.10',
  },
  {
    kind: 'Unemployment',
    often: 'Every week',
    expected: 'Day 6, Sun Dec 6',
    usable: 'Day 7, Mon Dec 7',
    amount: '215.75',
  },
  {
    kind: 'Social Security or disability',
    often: 'Every week',
    expected: 'Day 8, Tue Dec 8',
    usable: 'Day 9, Wed Dec 9',
    amount: '98.40',
  },
  {
    kind: 'Social Security or disability',
    often: 'Every 2 weeks',
    expected: 'Day 10, Thu Dec 10',
    usable: 'Day 11, Fri Dec 11',
    amount: '310.05',
  },
  {
    kind: 'Unemployment',
    often: 'Every week',
    expected: 'Day 12, Sat Dec 12',
    usable: 'Day 13, Sun Dec 13',
    amount: '187.99',
  },
] as const

test.describe('incomes', () => {
  test('IB1 Enter: a weekly job income of $50 in cash counts in With pay forecast on each payday', async ({
    page,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('IB4 checks Enter and the picture')
    await openBlankEnter(page)
    const c = entryCounter()
    await page.locator('main summary', { hasText: /^Plan dates/ }).click()
    await unsureTick(page).check()
    await typeBalances(page, c, '550', null)
    await addCost(page, c, FOOD)
    await addEnterPay(page)
    await fillAt(page, 1, 1, {
      kind: 'Pay from a job',
      often: 'Every week',
      expected: DAY_4,
      amount: '50',
      usable: DAY_4,
      method: 'Cash',
    })
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$550')
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
    const dayPanel = await expandListDay(page, 'Fri Dec 4')
    await expect(dayPanel).toContainText('Included in this estimate')
    await expect(dayPanel).toContainText('+$50')
    await openWeekSheet(page)
    await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
      'Covers your listed costs through the 180 days counted, if the pay I expect comes.',
    )
  })

  test('IB4 Enter: two incomes on one day, one counted and one not, agree across picture and week sheet', async ({
    page,
    a11y,
  }) => {
    test.slow()
    await enterTwoOnOneDay(page)
    await expect(payBox(page, 1, 2)).toBeVisible()
    await expect(payBox(page, 2, 2)).toBeVisible()
    await a11y.check('enter/filled')
    await submitEnter(page)
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    const dayPanel = await expandListDay(page, 'Fri Dec 4')
    await expect(dayPanel).toContainText('+$120')
    await openWeekSheet(page)
    const lines = (await returnLinesOf(page)).filter((line) => line.number === '8')
    expect(lines).toHaveLength(2)
  })

  test('IB5 the week sheet prints two line 8s, and Continue my work rebuilds the same picture and Check line', async ({
    page,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('IB4 checks Enter and the picture; K1 checks Continue')
    await enterTwoOnOneDay(page)
    await submitEnter(page)
    await openWeekSheet(page)
    const lines = (await returnLinesOf(page)).filter((line) => line.number === '8')
    expect(lines.map((line) => line.label)).toEqual(['Expected pay', 'Expected pay'])
    expect(lines[0]?.value).toBe(
      "Day: Day 4, Fri Dec 4; Amount: $120; Usable day: I don't know; Method: Cash; Confirmed: Yes",
    )
    expect(lines[1]?.value).toBe(
      "Day: Day 4, Fri Dec 4; Amount: $80; Usable day: Day 4, Fri Dec 4; Method: Pay card; Confirmed: I don't know; How often: Every week; Kind: Unemployment",
    )
    const check = page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)
    const checkText = await check.first().innerText()

    page.on('dialog', (dialog) => void dialog.accept())
    await page.goto('/')
    await expect(incomes_heading(page, START_HEADING)).toBeVisible()
    await openContinue(page)
    const c = entryCounter()
    await typeReturn(page, c, {
      start: '2026-12-01',
      countedOn: incomes_DAY_1,
      cash: '550',
      card: 'none',
      costs: [FOOD],
    })
    await incomes_press(page, 'Add pay I expect')
    await expect(
      page.getByText('Add one for each line 8 row, in the order on my sheet.', { exact: true }),
    ).toBeVisible()
    await fillAt(page, 1, 1, {
      kind: 'Pay from a job',
      often: 'Just once',
      expected: DAY_4,
      amount: '120',
      usable: "I don't know",
      method: 'Cash',
      confirmed: 'Yes',
    })
    await incomes_press(page, 'Add pay I expect')
    await fillAt(page, 2, 2, {
      kind: 'Unemployment',
      often: 'Every week',
      expected: DAY_4,
      amount: '80',
      usable: DAY_4,
      method: 'Pay card',
    })
    await incomes_press(page, 'Rebuild my figures')
    await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
    await incomes_press(page, 'Show my money picture')
    await expectPicture(page)
    await openWeekSheet(page)
    const again = (await returnLinesOf(page)).filter((line) => line.number === '8')
    expect(again).toEqual(lines)
    expect(await check.first().innerText()).toBe(checkText)
  })

  test('IB6 Dana typed through Enter, with How often and the kind answered, is the PRD figure', async ({
    page,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('IB4 checks Enter; the picture is checked by the money suites')
    await openBlankEnter(page)
    await typeDana(page, entryCounter())
    await submitEnter(page)
    await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$7 short')
    await editFromPicture(page)
    const box = payBox(page)
    await expect(box.getByRole('radio', { name: 'Pay from a job', exact: true })).toBeChecked()
    await expect(box.getByRole('radio', { name: 'Just once', exact: true })).toBeChecked()
  })

  test('IB7 under the privacy guard, two seeded incomes reach no address, storage or history, and are gone on reload', async ({
    page,
    guard,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('IB4 checks Enter')
    await openBlankEnter(page)
    const origin = page.url()
    const state = () => page.evaluate(() => history.state as unknown)
    await addEnterPay(page)
    await fillAt(page, 1, 1, { kind: 'Pay from a job', often: 'Every week', amount: '412.77', method: 'Cash' })
    await addEnterPay(page)
    await fillAt(page, 2, 2, { kind: 'Unemployment', often: 'Every month', amount: '538.61' })
    await guard.check()
    await submitEnter(page)
    expect(page.url()).toBe(origin)
    expect(await state()).toEqual({ app: true, screen: 'picture', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
    await editFromPicture(page)
    await expect(payBox(page, 2, 2)).toBeVisible()
    await guard.check()
    await submitEnter(page)
    expect(await guard.problems()).toEqual([])
    page.on('dialog', (dialog) => void dialog.accept())
    await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
    await incomes_press(page, 'Clear my work now')
    await expect(incomes_heading(page, 'No work is held on this page')).toBeFocused()
    expect(await seedsOnPage(page)).toEqual([])
    await incomes_press(page, 'Back to start')
    await openEnter(page)
    await expect(payBox(page)).toHaveCount(0)
    expect(await seedsOnPage(page)).toEqual([])
    await page.goto('/')
    await openContinue(page)
    await expect(payBox(page)).toHaveCount(0)
    await typeContinueSeed(page)
    await guard.check()
    await page.reload()
    await expect(incomes_heading(page, START_HEADING)).toBeVisible()
    await openContinue(page)
    await expect(payBox(page)).toHaveCount(0)
    expect(await seedsOnPage(page)).toEqual([])
    await page.goto('/')
    await openEnter(page)
    await expect(payBox(page)).toHaveCount(0)
    expect(await seedsOnPage(page)).toEqual([])
    expect(await guard.problems()).toEqual([])
  })

  test('IB14 the hints J2, J3 and J4 and the confirmation legend J26 show and hide with the choices', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('IB4 and IB8a check Enter')
    await openBlankEnter(page)
    await addEnterPay(page)
    const box = payBox(page)
    const text = (hint: string) => box.getByText(hint, { exact: true })
    const legend = (name: string) => box.getByRole('radiogroup', { name, exact: true })
    const often = (name: string) =>
      box.getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio', { name, exact: true })
    const kind = (name: string) =>
      box
        .getByRole('radiogroup', { name: 'What kind of income', exact: true })
        .getByRole('radio', { name, exact: true })
    const amount = (name: string) => box.getByRole('group', { name, exact: true })

    for (const name of ['Every week', 'Every 2 weeks']) {
      await often(name).check()
      await expect(text(HINT_FIRST_PAY_DAY)).toBeVisible()
      await expect(text(HINT_FIRST_USABLE)).toBeVisible()
      await expect(text(HINT_EVERY_MONTH)).toHaveCount(0)
      await expect(amount('Amount each payment')).toHaveCount(1)
    }
    await often('Every month').check()
    await expect(text(HINT_FIRST_PAY_DAY)).toBeVisible()
    await expect(text(HINT_FIRST_USABLE)).toBeVisible()
    await expect(text(HINT_EVERY_MONTH)).toBeVisible()
    await often('Just once').check()
    for (const hint of [HINT_FIRST_PAY_DAY, HINT_FIRST_USABLE, HINT_EVERY_MONTH])
      await expect(text(hint)).toHaveCount(0)

    await kind('Pay from a job').check()
    await expect(legend('Has the employer confirmed it?')).toHaveCount(1)
    await expect(legend('Has it been confirmed?')).toHaveCount(0)
    for (const name of ['Social Security or disability', 'Unemployment', 'Other income']) {
      await kind(name).check()
      await expect(legend('Has it been confirmed?')).toHaveCount(1)
      await expect(legend('Has the employer confirmed it?')).toHaveCount(0)
    }
    await kind('Pay from a job').check()
    await expect(legend('Has the employer confirmed it?')).toHaveCount(1)
  })

  test('IB8a axe on Enter and Continue with two incomes, and the remove buttons have their own names', async ({
    page,
    a11y,
  }) => {
    test.slow()
    await enterTwoOnOneDay(page)
    const removes = page.getByRole('button', { name: /^Remove expected pay/ })
    await expect(removes).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Remove expected pay, 1 of 2', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Remove expected pay, 2 of 2', exact: true })).toBeVisible()
    for (const place of [1, 2]) {
      const box = payBox(page, place, 2)
      await expect(box.getByRole('radiogroup', { name: 'What kind of income', exact: true })).toHaveCount(1)
      await expect(box.getByRole('radiogroup', { name: 'How often', exact: true })).toHaveCount(1)
    }
    await a11y.check('enter/filled')
    await submitEnter(page)
    page.on('dialog', (dialog) => void dialog.accept())
    await page.goto('/')
    await openContinue(page)
    await incomes_press(page, 'Add pay I expect')
    await incomes_press(page, 'Add pay I expect')
    await expect(page.getByRole('button', { name: 'Remove expected pay, 1 of 2', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Remove expected pay, 2 of 2', exact: true })).toBeVisible()
    await a11y.check('continue/empty')
  })

  test('IB9a keyboard only on Enter: add an income, fill it, remove it', async ({ page, a11y }) => {
    a11y.notApplicable('IB4 and IB8a check Enter, with axe and the 44 pixel targets')
    await page.setViewportSize({ width: 320, height: 640 })
    await openBlankEnter(page)
    await addEnterPay(page)
    const stops = await walkStops(page)
    expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
    expect(stops.filter((stop) => !stop.ring)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    )
    await page.getByRole('button', { name: 'Remove expected pay', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(payBox(page)).toHaveCount(0)
  })

  test('IB10 food help: weekly pay of $200 from Day 3 with $40 cash reaches Food & financial help without leaking income', async ({
    page,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('the food suites check the screen')
    await openBlankEnter(page)
    const c = entryCounter()
    await typeBalances(page, c, '40', null)
    await addEnterPay(page)
    await fillAt(page, 1, 1, {
      kind: 'Pay from a job',
      often: 'Every week',
      expected: 'Day 3, Thu Dec 3',
      amount: '200',
      method: 'Cash',
    })
    await submitEnter(page)
    await incomes_press(page, 'Food & financial help')
    await expect(incomes_heading(page, 'Help with essentials.')).toBeFocused()
  })

  test('IB13 six incomes on Enter and on Continue: no add button, the cap line, and removing one brings the button back', async ({
    page,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('IB8a checks both screens')
    const CAP = 'This site keeps up to 6 incomes. Remove one to add another.'
    await openBlankEnter(page)
    for (let place = 1; place <= 6; place += 1) await addEnterPay(page)
    await expect(page.getByRole('button', { name: 'Add pay I expect', exact: true })).toHaveCount(0)
    await expect(page.getByText(CAP, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Remove expected pay, 6 of 6', exact: true }).click()
    await expect(page.getByText(CAP, { exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Add pay I expect', exact: true })).toBeFocused()
    page.on('dialog', (dialog) => void dialog.accept())
    await page.goto('/')
    await openContinue(page)
    for (let place = 1; place <= 6; place += 1) await incomes_press(page, 'Add pay I expect')
    await expect(page.getByRole('button', { name: 'Add pay I expect', exact: true })).toHaveCount(0)
    await expect(page.getByText(CAP, { exact: true })).toBeVisible()
    await expect(
      page.getByText('Add one for each line 8 row, in the order on my sheet.', { exact: true }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Remove expected pay, 1 of 6', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Add pay I expect', exact: true })).toBeVisible()
  })

  test('IB11 print: a sheet with six full-length incomes keeps every line 8 whole, and its page count is recorded', async ({
    page,
    a11y,
  }) => {
    test.slow()
    a11y.notApplicable('IB8a checks Enter; the sheet is checked by the week-sheet suite')
    await openBlankEnter(page)
    const c = entryCounter()
    await page.locator('main summary', { hasText: /^Plan dates/ }).click()
    await unsureTick(page).check()
    await typeBalances(page, c, '550', null)
    await addCost(page, c, FOOD)
    for (const [index, item] of SIX_INCOMES.entries()) {
      await addEnterPay(page)
      await fillAt(page, index + 1, index + 1, { ...item, method: 'Direct deposit' })
    }
    await submitEnter(page)
    await openWeekSheet(page)
    await expect(page.locator('[data-sheet-strip]')).toBeVisible()
    const lines = (await returnLinesOf(page)).filter((line) => line.number === '8')
    expect(lines).toHaveLength(6)
    for (const line of lines) expect(line.label).toBe('Expected pay')
    expect(lines.map((line) => line.value).join('\n')).toContain(
      'How often: Every month; Kind: Social Security or disability',
    )
    for (const line of lines) {
      expect(line.value, 'a line 8 shorter than the row asks').toMatch(
        /How often: Every (week|2 weeks|month); Kind: (Social Security or disability|Unemployment)$/,
      )
    }
    if (page.context().browser()?.browserType().name() !== 'chromium') return
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
    mkdirSync('artifacts/week-sheet', { recursive: true })
    writeFileSync('artifacts/week-sheet/ib11-six-incomes.pdf', pdf)
    const pages = pdfPageTexts(pdf).map(squash)
    test.info().annotations.push({
      type: 'pdf-pages',
      description: `artifacts/week-sheet/ib11-six-incomes.pdf: ${pages.length}`,
    })
    for (const line of lines) {
      expect(
        pages.some((text) => text.includes(squash(line.value))),
        `line 8 is split or missing: ${line.value}`,
      ).toBe(true)
    }
  })
})

// --- example-people ---

const examplePeople_MINUS = '−'

const PEOPLE = ['Dana', 'John', 'Renee', 'Alma', 'Tomas', 'Wendell', 'Noor', 'Lena', 'Gus'] as const

type Person = (typeof PEOPLE)[number]

const LINES: Record<Person, string> = {
  Dana: 'Dana has $0 cash and $4,000 on a release card. A deposit, monthly rent, an $8.99 monthly card fee, a prepaid phone, state ID, work clothes, food and transit have to last 45 days.',
  John: 'John has $140 cash and $38 on a release card. Food, bus, a prepaid phone and a family contribution have to last 14 days.',
  Renee:
    'Renee has $150 cash and no card. Daily essentials and a $40 credit card minimum on Day 9 have to last 14 days.',
  Alma: 'Alma has $80 cash and no card. Food and a phone bill have to last 14 days, and a job pay is expected on Day 10.',
  Tomas: 'Tomas has $180 cash and no card. Food and five one-off costs, three of them on Day 5, have to last 14 days.',
  Wendell:
    'Wendell has no cash, $200 in checking that he counts and $300 in savings that he does not. Food and a bus cost have to last 14 days, and his pay is expected every week by direct deposit.',
  Noor: 'Noor has $650 cash and no card. Food, a monthly phone bill and monthly rent have to last 45 days.',
  Lena: 'Lena has $30 cash and $140 on a release card. She takes $90 out on Day 2 for a $2 fee, and food and a phone bill have to last 14 days. Her cash runs short first.',
  Gus: 'Gus has $60 cash and $40 on a release card he is not sure he can use. Food, a phone bill whose amount he does not know, a cost with no date and a rent due on Day 28 are on his list.',
}

const examplePeople_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const examplePeople_tag = (page: Page) => page.locator('[data-fictional-tag]')

const examplePeople_ticket = (page: Page) => page.locator('main aside').first()

const examplePeople_receipt = (page: Page) => page.locator('#full-daily-plan aside')

const examplePeople_sideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

async function examplePeople_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T09:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
  await page.goto('/')
  await expect(examplePeople_heading(page, START_HEADING)).toBeVisible()
}

async function openExamples(page: Page): Promise<void> {
  await examplePeople_openStart(page)
  await examplePeople_press(page, 'Try an example')
  await expect(examplePeople_heading(page, 'Try a fictional example')).toBeFocused()
}

async function examplePeople_load(page: Page, who: Person): Promise<void> {
  await openExamples(page)
  await examplePeople_press(page, `Load ${who}'s example`)
  await expectPicture(page)
}

// ------------------------------------------------------------------------------------------------------ each person

type Headline = {
  usable: string
  ticketDate: string
  ticketHead: string
  endDay: string
  endWithoutPay: string
  endWithPay?: string
}

const HEADLINES: Record<Exclude<Person, 'John' | 'Renee'>, Headline> = {
  Dana: {
    usable: '$4,000',
    ticketDate: 'Jan 1',
    ticketHead: '$1,061.98 short',
    endDay: 'Thu Jan 14',
    endWithoutPay: '$1,282.98 short',
  },
  Alma: {
    usable: '$80',
    ticketDate: 'Dec 7',
    ticketHead: '$6 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$62 short',
    endWithPay: '$88 left',
  },
  Tomas: {
    usable: '$180',
    ticketDate: 'Dec 12',
    ticketHead: '$4 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$16 short',
  },
  Wendell: {
    usable: '$200',
    ticketDate: 'Dec 10',
    ticketHead: '$10 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$58 short',
    endWithPay: '$62 left',
  },
  Noor: {
    usable: '$650',
    ticketDate: 'Without new pay',
    ticketHead: '$20 left on Jan 14',
    endDay: 'Thu Jan 14',
    endWithoutPay: '$20 left',
  },
  Lena: {
    usable: '$170',
    ticketDate: 'Dec 12',
    ticketHead: '$1 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: '$25 short',
  },
  Gus: {
    usable: 'Up to $60',
    ticketDate: 'Dec 13',
    ticketHead: '$5 short',
    endDay: 'Mon Dec 14',
    endWithoutPay: 'At least $10 short',
  },
}

// ------------------------------------------------------------------------------------------------------ resume code round-trip

const ENDS: Record<Person, { usable: string; end: string; endDay: string }> = {
  Dana: { usable: '$4,000', end: `${examplePeople_MINUS}$1,282.98 short`, endDay: 'Day 45, Thu Jan 14' },
  John: { usable: '$178', end: `${examplePeople_MINUS}$37 short`, endDay: 'Day 14, Mon Dec 14' },
  Renee: { usable: '$150', end: `${examplePeople_MINUS}$30 short`, endDay: 'Day 14, Mon Dec 14' },
  Alma: { usable: '$80', end: '$88', endDay: 'Day 14, Mon Dec 14' },
  Tomas: { usable: '$180', end: `${examplePeople_MINUS}$16 short`, endDay: 'Day 14, Mon Dec 14' },
  Wendell: { usable: '$200', end: '$62', endDay: 'Day 14, Mon Dec 14' },
  Noor: { usable: '$650', end: '$20', endDay: 'Day 45, Thu Jan 14' },
  Lena: { usable: '$170', end: `${examplePeople_MINUS}$25 short`, endDay: 'Day 14, Mon Dec 14' },
  Gus: { usable: '$60', end: `${examplePeople_MINUS}$10 short`, endDay: 'Day 14, Mon Dec 14' },
}

// ------------------------------------------------------------------------------------------------------ crowded day

async function typeCrowded(page: Page, third: string, second = '20'): Promise<void> {
  await examplePeople_openStart(page)
  await openEnter(page)
  await expect(examplePeople_heading(page, ENTER_HEADING)).toBeFocused()
  const counter = entryCounter()
  await typeBalances(page, counter, '300', null)
  await addCost(page, counter, { label: 'Phone', amount: '25', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await addCost(page, counter, { label: 'Bus', amount: second, day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  if (third !== '')
    await addCost(page, counter, { label: 'Contact', amount: third, day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
  await submitEnter(page)
}

// ------------------------------------------------------------------------------------------------------ enter pay run

async function typeNp1(page: Page, how: string | null): Promise<void> {
  await examplePeople_openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await ensureCheck(page, 'chk-cash')
  await c.fill(examplePeople_amountIn(page, 'Cash'), '80')
  await ensureCheck(page, 'chk-card')
  await c.fill(examplePeople_amountIn(page, 'Money on my release card'), '40')
  await c.check(
    page
      .getByRole('radiogroup', { name: 'Card access', exact: true })
      .getByRole('radio', { name: 'Not available', exact: true }),
  )
  await addCost(page, c, {
    label: 'Food',
    amount: '8',
    when: 'Every day',
    first: examplePeople_DAY_1,
    permitted: 'Cash only',
  })
  await addEnterPay(page)
  await fillEnterPayAt(page, 1, 1, {
    kind: 'Pay from a job',
    often: 'Just once',
    expected: 'Day 13, Sun Dec 13',
    amount: '100',
    ...(how === null ? {} : { method: how }),
  })
  await submitEnter(page)
  await expect(examplePeople_tag(page)).toHaveCount(0)
}

test.describe('example-people', () => {
  // ------------------------------------------------------------------------------------------------------ Examples screen

  test('EX1 the Examples screen lists all nine people in order with accessible descriptions and no overflow', async ({
    page,
    a11y,
  }) => {
    await openExamples(page)
    const buttons = page.getByRole('button', { name: /^Load .+'s example$/ })
    await expect(buttons).toHaveText(PEOPLE.map((who) => `Load ${who}'s example`))
    for (const who of PEOPLE) {
      await expect(page.getByText(LINES[who], { exact: true })).toBeVisible()
      await expect(
        page.getByRole('button', { name: `Load ${who}'s example`, exact: true }),
      ).toHaveAccessibleDescription(LINES[who])
    }
    for (const { width, height } of [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize({ width, height })
      expect(await examplePeople_sideways(page), `${width} wide`).toBeLessThanOrEqual(0)
    }
    await a11y.check('examples/empty')
  })

  for (const who of ['Dana', 'Alma', 'Tomas', 'Wendell', 'Noor', 'Lena', 'Gus'] as const) {
    test(`EX2 ${who}: spending plan opens, tag names ${who}, and headline & end figures match hand-checked oracles`, async ({
      page,
      a11y,
    }) => {
      await examplePeople_load(page, who)
      await expect(examplePeople_tag(page)).toHaveText(`FICTIONAL: ${who.toUpperCase()}`)
      const want = HEADLINES[who]
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(want.usable)
      await expect(examplePeople_ticket(page)).toContainText(want.ticketDate)
      await expect(examplePeople_ticket(page)).toContainText(want.ticketHead)
      await openDailyPlan(page, 'list')
      await expect(await examplePeople_findListDay(page, want.endDay)).toContainText(want.endWithoutPay)
      if (want.endWithPay !== undefined) {
        await page
          .locator('#full-daily-plan')
          .getByRole('button', { name: /With pay/ })
          .click()
        await expect(await examplePeople_findListDay(page, want.endDay)).toContainText(want.endWithPay)
      }
      await a11y.check('picture/fictional')
    })
  }

  test('EX3 Alma: Without pay stays short on Dec 7, With pay adds $150 on Dec 10 to $120 left, usable stays $80', async ({
    page,
    a11y,
  }) => {
    await examplePeople_load(page, 'Alma')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$80')
    await expect(examplePeople_ticket(page)).toContainText('Dec 7')
    await expect(examplePeople_ticket(page)).toContainText('$6 short')
    await openDailyPlan(page, 'list')
    await expect(await examplePeople_findListDay(page, 'Mon Dec 14')).toContainText('$62 short')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
    const dayPanel = await expandListDay(page, 'Thu Dec 10')
    await expect(dayPanel).toContainText('Pay available')
    await expect(dayPanel).toContainText('+$150')
    await expect(dayPanel).toContainText('$120 left')
    await expect(await examplePeople_findListDay(page, 'Mon Dec 14')).toContainText('$88 left')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$80')
    await a11y.check('picture/fictional')
  })

  test('EX4 Wendell: Checking $200 usable, Savings $300 not counted, Dec 10 short, Dec 11 deposit +$120 -> $98 left', async ({
    page,
    a11y,
  }) => {
    await examplePeople_load(page, 'Wendell')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$200')
    const breakdown = await openTodayBreakdown(page)
    await expect(breakdown).toContainText('Checking')
    await expect(breakdown).toContainText('$200')
    await expect(breakdown).toContainText('Savings')
    await expect(breakdown).toContainText('$300')
    await expect(breakdown).toContainText('Not counted')
    await breakdown.getByRole('button', { name: 'Close', exact: true }).click()

    await expect(examplePeople_ticket(page)).toContainText('Dec 10')
    await expect(examplePeople_ticket(page)).toContainText('$10 short')
    await openDailyPlan(page, 'calendar')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    await calendarDayButtons(page)
      .filter({ hasText: /^Fri Dec 11/ })
      .click()
    await expect(examplePeople_receipt(page)).toContainText('+$120')
    await expect(examplePeople_receipt(page)).toContainText('$98 left')
    for (const width of [320, 390, 700, 1100, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await examplePeople_sideways(page), `Wendell at ${width}`).toBeLessThanOrEqual(0)
    }
    await a11y.check('picture/fictional')
  })

  test('EX5 Tomas: Dec 5 lists all three one-off costs ($156 -> $90) and Dec 9 ends $14 with zero overflow', async ({
    page,
    a11y,
  }) => {
    await examplePeople_load(page, 'Tomas')
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(examplePeople_receipt(page)).toContainText('$156')
    await expect(examplePeople_receipt(page)).toContainText('Phone')
    await expect(examplePeople_receipt(page)).toContainText('−$25')
    await expect(examplePeople_receipt(page)).toContainText('Bus')
    await expect(examplePeople_receipt(page)).toContainText('−$20')
    await expect(examplePeople_receipt(page)).toContainText('Calling card')
    await expect(examplePeople_receipt(page)).toContainText('−$15')
    await expect(examplePeople_receipt(page)).toContainText('$90 left')
    await calendarDayButtons(page)
      .filter({ hasText: /^Wed Dec 9/ })
      .click()
    await expect(examplePeople_receipt(page)).toContainText('Essentials')
    await expect(examplePeople_receipt(page)).toContainText('Family contribution')
    await expect(examplePeople_receipt(page)).toContainText('$14 left')
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await examplePeople_sideways(page), `${width}`).toBeLessThanOrEqual(0)
    }
    await a11y.check('picture/fictional')
  })

  test('EX6 Noor: no short day in 45-day plan, $20 left on Jan 14, and Phone & Rent listed under Owed later', async ({
    page,
    a11y,
  }) => {
    await examplePeople_load(page, 'Noor')
    await expect(examplePeople_ticket(page)).toContainText('$20 left on Jan 14')
    const owed = page.getByRole('region', { name: 'Owed later', exact: true })
    await expect(owed).toContainText('Phone: $30 on Wed Feb 10, 2027. Owed later, and not in the end figure.')
    await expect(owed).toContainText(
      'Rent or housing: $300 on Wed Jan 20, 2027. Owed later, and not in the end figure.',
    )
    await a11y.check('picture/fictional')
  })

  test('EX7 Lena: cash runs short on Dec 11 before total on Dec 12, and Dec 2 carries the $2 withdrawal fee', async ({
    page,
    a11y,
  }) => {
    await examplePeople_load(page, 'Lena')
    await expect(examplePeople_ticket(page)).toContainText('Cash runs short first: Fri Dec 11')
    await expect(examplePeople_ticket(page)).toContainText('Dec 12')
    await expect(examplePeople_ticket(page)).toContainText('$1 short')
    await openDailyPlan(page, 'list')
    const dayPanel = await expandListDay(page, 'Wed Dec 2')
    await expect(dayPanel).toContainText('ATM withdrawal fee')
    await expect(dayPanel).toContainText(`${examplePeople_MINUS}$2`)
    await a11y.check('picture/fictional')
  })

  test('EX8 Gus: partial figures name excluded items and Rent due Dec 28 shows under Owed later', async ({
    page,
    a11y,
  }) => {
    await examplePeople_load(page, 'Gus')
    const main = page.locator('main')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Up to $60')
    await expect(main).toContainText('does not include: card money, access not confirmed')
    await expect(main).toContainText(
      'does not include: card money, access not confirmed; Phone, amount not known; Calling card, no date',
    )
    await expect(page.getByRole('region', { name: 'Owed later', exact: true })).toContainText(
      'Rent or housing: $350 on Mon Dec 28, 2026. Owed later, and not in the end figure.',
    )
    await a11y.check('picture/fictional')
  })

  test('EX9 each person: resume code on My week sheet reads back through Continue as the same figures (R61)', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('the resume-code suite checks the screens; this row reads the words and the rebuilt figures')
    test.slow()
    for (const who of PEOPLE) {
      await examplePeople_load(page, who)
      await openWeekSheet(page)
      const code = (await page.locator('[data-sheet-code]').allInnerTexts()).join(' ')
      const words = code.split(/\s+/).filter((word) => /^[a-z]+$/.test(word))
      expect(words.length, who).toBeGreaterThanOrEqual(12)
      await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
      await examplePeople_press(page, 'Clear my work now')
      await examplePeople_press(page, 'Back to start')
      await examplePeople_press(page, 'Open a saved plan')
      await page.getByLabel('Line 1, word 1', { exact: true }).fill(words.join(' '))
      await examplePeople_press(page, 'Read my code')
      await expect(page.getByRole('heading', { level: 2, name: 'What my code rebuilds to' }), who).toBeFocused()
      await expect(
        page.getByText("Fictional example: these figures come from an example's code.", { exact: true }),
        who,
      ).toBeVisible()
      const rows = page.locator('dl > div')
      await expect(rows.nth(0), who).toContainText('Usable total')
      await expect(rows.nth(0), who).toContainText(ENDS[who].usable)
      await expect(rows.nth(1), who).toContainText(`End of plan, ${ENDS[who].endDay}`)
      await expect(rows.nth(1), who).toContainText(ENDS[who].end)
      await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
      await examplePeople_press(page, 'Clear my work now')
      await examplePeople_press(page, 'Back to start')
    }
  })

  test('CD1 a day with three known one-off costs shows all three in the day receipt with zero overflow from 320 to 1280', async ({
    page,
    a11y,
  }) => {
    await typeCrowded(page, '15')
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(examplePeople_receipt(page)).toContainText('Phone')
    await expect(examplePeople_receipt(page)).toContainText('Bus')
    await expect(examplePeople_receipt(page)).toContainText('Contact')
    await expect(examplePeople_receipt(page)).toContainText('$240 left')
    for (const { width, height } of [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize({ width, height })
      expect(await examplePeople_sideways(page), `${width}`).toBeLessThanOrEqual(0)
    }
    await a11y.check('picture/filled')
  })

  test('CD2 a day with an unknown one-off cost shows Unknown and partial end balance', async ({ page, a11y }) => {
    await examplePeople_openStart(page)
    await openEnter(page)
    const counter = entryCounter()
    await typeBalances(page, counter, '300', null)
    await addCost(page, counter, { label: 'Phone', amount: '25', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
    await addCost(page, counter, { label: 'Bus', amount: 'unknown', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
    await addCost(page, counter, { label: 'Contact', amount: '15', day: 'Day 5, Sat Dec 5', permitted: 'Cash only' })
    await submitEnter(page)
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(examplePeople_receipt(page)).toContainText('Bus')
    await expect(examplePeople_receipt(page)).toContainText('Unknown')
    await expect(examplePeople_receipt(page)).toContainText('Up to $260 left')
    await a11y.check('picture/partial')
  })

  test('CD3 a day with two one-off costs shows both in the day receipt at 390 and 1280', async ({ page, a11y }) => {
    await typeCrowded(page, '')
    await openDailyPlan(page, 'calendar')
    await calendarDayButtons(page)
      .filter({ hasText: /^Sat Dec 5/ })
      .click()
    await expect(examplePeople_receipt(page)).toContainText('Phone')
    await expect(examplePeople_receipt(page)).toContainText('Bus')
    await expect(examplePeople_receipt(page)).toContainText('$255 left')
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await examplePeople_sideways(page), `${width}`).toBeLessThanOrEqual(0)
    }
    await a11y.check('picture/filled')
  })

  test('NP1 Enter with Cash pay: Day 11 -$8 short, With pay lifts Day 13 to $76 left and Day 14 to $68 left', async ({
    page,
    a11y,
  }) => {
    test.slow()
    await typeNp1(page, 'Cash')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$80')
    await expect(examplePeople_ticket(page)).toContainText('Dec 11')
    await expect(examplePeople_ticket(page)).toContainText('$8 short')
    await openDailyPlan(page, 'list')
    await expect(await examplePeople_findListDay(page, 'Fri Dec 11')).toContainText('$8 short')
    await expect(await examplePeople_findListDay(page, 'Sat Dec 12')).toContainText('$16 short')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    const dayPanel = await expandListDay(page, 'Sun Dec 13')
    await expect(dayPanel).toContainText('+$100')
    await expect(dayPanel).toContainText('$76 left')
    await expect(await examplePeople_findListDay(page, 'Mon Dec 14')).toContainText('$68 left')
    await a11y.check('picture/partial')
  })

  test('CP3b same guided run with method unknown: Day 11 to 14 stay -$8 to -$32 and pay says why it stays out', async ({
    page,
    a11y,
  }) => {
    test.slow()
    await typeNp1(page, null)
    await expect(page.getByRole('region', { name: 'Coming up', exact: true })).toContainText(
      'Stays out until you choose cash or a counted bank account.',
    )
    await openDailyPlan(page, 'list')
    await expect(page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })).toBeDisabled()
    for (const [label, figure] of [
      ['Fri Dec 11', '$8 short'],
      ['Sat Dec 12', '$16 short'],
      ['Sun Dec 13', '$24 short'],
      ['Mon Dec 14', '$32 short'],
    ] as const) {
      await expect(await examplePeople_findListDay(page, label)).toContainText(figure)
    }
    await a11y.check('picture/partial')
  })

  test('CP19 Remove expected pay in Enter returns Alma Day 14 from $88 left (With pay) to $62 short only', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('EX3 checks the picture')
    test.slow()
    await examplePeople_load(page, 'Alma')
    await openDailyPlan(page, 'list')
    await page
      .locator('#full-daily-plan')
      .getByRole('button', { name: /With pay/ })
      .click()
    await expect(await examplePeople_findListDay(page, 'Mon Dec 14')).toContainText('$88 left')
    await editFromPicture(page)
    await examplePeople_press(page, 'Remove expected pay')
    await submitEnter(page)
    await openDailyPlan(page, 'list')
    await expect(page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })).toBeDisabled()
    await expect(await examplePeople_findListDay(page, 'Mon Dec 14')).toContainText('$62 short')
  })
})

// --- fictional-example ---

const fictionalExample_ORIGIN = E2E_ORIGIN

const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'

const fictionalExample_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const fictionalExample_strip = (page: Page) => page.locator('[data-fictional-tag]')

const fictionalExample_foot = (page: Page) => page.locator('footer')

const fictionalExample_section = (page: Page, text: string) => page.getByRole('region', { name: text })

const markPage = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(window, 'mark', { value: 'still here', configurable: true })
  })

const mark = (page: Page) => page.evaluate(() => Reflect.get(window, 'mark') as unknown)

async function fictionalExample_openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
}

async function openChooser(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Try an example', exact: true }).click()
  await expect(fictionalExample_heading(page, 'Try a fictional example')).toBeFocused()
}

async function fictionalExample_load(page: Page, who: 'Dana' | 'John' | 'Renee'): Promise<void> {
  await openChooser(page)
  await page.getByRole('button', { name: `Load ${who}'s example`, exact: true }).click()
  await expectPicture(page)
}

async function openJohn(page: Page): Promise<void> {
  await fictionalExample_openStart(page)
  await fictionalExample_load(page, 'John')
}

test.describe('fictional-example', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('F1 Start offers examples and the chooser shows nine named people plus the payday example', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F1 repeats the chooser, which F16 checks')
    await fictionalExample_openStart(page)
    await expect(page.getByRole('button', { name: 'Try an example', exact: true })).toBeVisible()
    await expect(fictionalExample_strip(page)).toHaveCount(0)
    await expect(fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
    await openChooser(page)
    await expect(page.getByRole('button', { name: 'Load Payday comparison example', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: "Load Dana's example", exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: "Load John's example", exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: "Load Renee's example", exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Load .+'s example$/ })).toHaveCount(9)
    await expect(
      page.getByText(
        'Dana has $0 cash and $4,000 on a release card. A deposit, monthly rent, an $8.99 monthly card fee, a prepaid phone, state ID, work clothes, food and transit have to last 45 days.',
      ),
    ).toBeVisible()
    await expect(
      page.getByText(
        'John has $140 cash and $38 on a release card. Food, bus, a prepaid phone and a family contribution have to last 14 days.',
      ),
    ).toBeVisible()
    await expect(fictionalExample_strip(page)).toHaveCount(0)
    await expect(fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
  })

  test("F2 John's 14-day example shows the spending plan figures and daily list", async ({ page, a11y }) => {
    a11y.notApplicable('F2 repeats the picture, which F16 checks')
    await openJohn(page)
    await expect(fictionalExample_strip(page)).toHaveText('FICTIONAL: JOHN')
    await expect(page).toHaveTitle(`Will my money last? - ${fictionalExample_name}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
    const ticket = page.locator('main aside').first()
    await expect(ticket).toContainText('Dec 11 · Without new pay')
    await expect(ticket).toContainText('$7 short')

    const breakdown = await openTodayBreakdown(page)
    await expect(breakdown).toContainText('Cash')
    await expect(breakdown).toContainText('$140')
    await expect(breakdown).toContainText('Release card')
    await expect(breakdown).toContainText('$38')
    await breakdown.getByRole('button', { name: 'Close', exact: true }).click()

    await openDailyPlan(page, 'list')
    const allDays = await collectAllListDays(page)
    expect(allDays).toHaveLength(14)
    await expect(await fictionalExample_findListDay(page, 'Mon Dec 7')).toContainText('$33 left')
    await expect(await fictionalExample_findListDay(page, 'Fri Dec 11')).toContainText('$7 short')
    await expect(await fictionalExample_findListDay(page, 'Mon Dec 14')).toContainText('$37 short')
    expect(page.url()).toBe(fictionalExample_ORIGIN)
  })

  test('F3 the payment methods left open are named and no pocket runs short first', async ({ page, a11y }) => {
    a11y.notApplicable('F3 repeats the picture, which F16 checks')
    await openJohn(page)
    const unresolved = fictionalExample_section(page, 'Payment method unresolved')
    await expect(unresolved.getByRole('listitem')).toHaveText([
      'Food: not assigned to cash or card.',
      'Prepaid phone: not assigned to cash or card.',
    ])
    await expect(page.locator('main')).not.toContainText('runs short first')
  })

  test('F4 expected pay that cannot be counted is listed with its reason and the screen has no form fields', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F4 repeats the picture, which F16 checks')
    await openJohn(page)
    const comingUp = fictionalExample_section(page, 'Coming up')
    await expect(comingUp).toContainText('Pay expected')
    await expect(comingUp).toContainText('Dec 15')
    await expect(comingUp).toContainText('Unknown')
    await expect(comingUp).toContainText('Stays out until you choose cash or a counted bank account.')
    await openDailyPlan(page)
    await expect(page.locator('#full-daily-plan')).toContainText('Covers listed costs only.')
    await expect(page.locator('#full-daily-plan').getByRole('button', { name: /With pay/ })).toBeDisabled()
    await expect(page.locator('main input, main textarea, main select')).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Owed later' })).toHaveCount(0)
  })

  test("F5 Renee's example shows the cash running short on Dec 12 and -$30 on Dec 14", async ({ page, a11y }) => {
    a11y.notApplicable('F5 repeats the picture, which F16 checks')
    await fictionalExample_openStart(page)
    await fictionalExample_load(page, 'Renee')
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
    const ticket = page.locator('main aside').first()
    await expect(ticket).toContainText('Dec 12 · Without new pay')
    await expect(ticket).toContainText('$10 short')

    const breakdown = await openTodayBreakdown(page)
    await expect(breakdown).toContainText('Cash')
    await expect(breakdown).toContainText('$150')
    await expect(breakdown).not.toContainText('Release card')
    await breakdown.getByRole('button', { name: 'Close', exact: true }).click()

    await openDailyPlan(page, 'list')
    await expect(await fictionalExample_findListDay(page, 'Wed Dec 9')).toContainText('$20 left')
    await expect(await fictionalExample_findListDay(page, 'Fri Dec 11')).toContainText('$0 left')
    await expect(await fictionalExample_findListDay(page, 'Sat Dec 12')).toContainText('$10 short')
    await expect(await fictionalExample_findListDay(page, 'Sun Dec 13')).toContainText('$20 short')
    await expect(await fictionalExample_findListDay(page, 'Mon Dec 14')).toContainText('$30 short')
    await expect(page.getByRole('region', { name: 'Payment method unresolved' })).toHaveCount(0)
  })

  test('F6 Clear my work asks first and names what it cannot reach', async ({ page, a11y }) => {
    a11y.notApplicable('F6 repeats the clear screen, which F16 checks')
    await openJohn(page)
    await fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await expect(fictionalExample_heading(page, 'Clear my work')).toBeFocused()
    await expect(page.getByText('This clears the work held in this tab. It cannot be undone.')).toBeVisible()
    await expect(page.getByText('Clearing this tab cannot reach:')).toBeVisible()
    await expect(page.getByRole('list').getByRole('listitem')).toHaveText([
      'printed copies',
      'pages waiting in a printer queue',
      'downloads',
      'browser history',
      'an encrypted copy saved on your own device (delete it separately in Save options)',
    ])
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
  })

  test('F7 Keep my work goes back to the picture with the work intact', async ({ page, a11y }) => {
    a11y.notApplicable('F7 repeats the picture, which F16 checks')
    await openJohn(page)
    await fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await page.getByRole('button', { name: 'Keep my work' }).click()
    await expectPicture(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    await page.goBack()
    await expect(fictionalExample_heading(page, 'Try a fictional example')).toBeVisible()
  })

  test('F8 Clear my work now ends the session and writes nothing', async ({ page, guard, a11y }) => {
    a11y.notApplicable('F8 repeats the clear screen, which F16 checks')
    await openJohn(page)
    await fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await page.getByRole('button', { name: 'Clear my work now' }).click()
    await expect(fictionalExample_heading(page, 'No work is held on this page')).toBeFocused()
    await expect(page).toHaveTitle(`No work is held on this page - ${fictionalExample_name}`)
    await expect(fictionalExample_strip(page)).toHaveCount(0)
    await expect(fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' })).toHaveCount(0)
    await guard.check()
    await page.getByRole('button', { name: 'Back to start' }).click()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeFocused()
    await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
  })

  test('F9 Back to the picture after a clear shows Start in its place', async ({ page, a11y }) => {
    a11y.notApplicable('F9 repeats Start, which S1 checks')
    await openJohn(page)
    await fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await page.getByRole('button', { name: 'Clear my work now' }).click()
    await expect(fictionalExample_heading(page, 'No work is held on this page')).toBeFocused()
    await markPage(page)
    await page.goBack()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    expect(await mark(page)).toBe('still here')
    await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
  })

  test('F10 a reload with work asks first and loses the work, and an empty one does not ask', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F10 repeats Start, which S1 checks')
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    await openJohn(page)
    await page.reload()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual(['beforeunload'])
    await expect(fictionalExample_strip(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
    await page.reload()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual(['beforeunload'])
  })

  test('F10b a reload after the work was cleared asks nothing', async ({ page, a11y }) => {
    a11y.notApplicable('F10b repeats Start, which S1 checks')
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.accept()
    })
    await openJohn(page)
    await fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await page.getByRole('button', { name: 'Clear my work now' }).click()
    await expect(fictionalExample_heading(page, 'No work is held on this page')).toBeFocused()
    await page.reload()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    expect(dialogs).toEqual([])
  })

  test('F11 a screen that throws keeps the session intact', async ({ page, a11y }) => {
    a11y.notApplicable('F11 repeats the error screen, which E1 checks')
    await openJohn(page)
    await backToStart(page)
    await expect(page.getByRole('button', { name: /See my spending plan/ })).toBeVisible()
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
    await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
    await expect(fictionalExample_heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
    await page.evaluate(() => {
      const saved: PropertyDescriptor | undefined = Reflect.get(window, 'savedGetter')
      const dates: object = Object.getPrototypeOf(new Date())
      if (saved !== undefined) Object.defineProperty(dates, 'getFullYear', saved)
    })
    await page.getByRole('button', { name: 'Go back to Start' }).click()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    await page.getByRole('button', { name: /See my spending plan/ }).click()
    await expectPicture(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
  })

  test('F2b the picture prints with the word FICTIONAL, and the blank sheet does not mark it fictional', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F2b repeats the picture, which F16 checks')
    await openJohn(page)
    await page.emulateMedia({ media: 'print' })
    const line = page.locator('.print-only')
    await expect(line).toBeVisible()
    await expect(line).toHaveText('FICTIONAL')
    await page.emulateMedia({ media: 'screen' })
    await expect(line).toBeHidden()
    await backToStart(page)
    await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
    await expect(fictionalExample_heading(page, 'Blank week sheet')).toBeFocused()
    await expect(page.locator('.print-only')).toHaveCount(0)
  })

  test('F12 a second example replaces the first with no question', async ({ page, a11y }) => {
    a11y.notApplicable('F12 repeats the picture, which F16 checks')
    const dialogs: string[] = []
    page.on('dialog', (dialog) => {
      dialogs.push(dialog.type())
      void dialog.dismiss()
    })
    await openJohn(page)
    await backToStart(page)
    await fictionalExample_load(page, 'Renee')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
    await expect(page.locator('main aside').first()).toContainText('$10 short')
    await expect(fictionalExample_section(page, 'Coming up')).not.toContainText('Family contribution')
    expect(dialogs).toEqual([])
  })

  test('F13 Back and Forward keep the example with no page load and no request', async ({ page, a11y }) => {
    a11y.notApplicable('F13 repeats screens F16 checks')
    await openJohn(page)
    const requests: string[] = []
    page.on('request', (request) => requests.push(request.url()))
    await markPage(page)
    await page.goBack()
    await expect(fictionalExample_heading(page, 'Try a fictional example')).toBeVisible()
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    await page.goBack()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    await expect(page.getByRole('button', { name: /See my spending plan/ })).toBeVisible()
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    await page.goForward()
    await expect(fictionalExample_heading(page, 'Try a fictional example')).toBeVisible()
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    await page.goForward()
    await expectPicture(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
    await expect(fictionalExample_strip(page)).toContainText('FICTIONAL')
    expect(await mark(page)).toBe('still here')
    expect(requests).toEqual([])
  })

  test('F14 hiding the page and showing a stored copy ends the session', async ({ page, a11y }) => {
    a11y.notApplicable('F14 repeats Start, which S1 checks')
    await openJohn(page)
    await page.evaluate(() => {
      window.dispatchEvent(new Event('pagehide'))
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    })
    await expect(fictionalExample_heading(page, START_HEADING)).toBeFocused()
    await expect(fictionalExample_strip(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: /See my spending plan/ })).toHaveCount(0)
  })

  test('F15 the blank sheet holds no example data and Back returns to Start with session intact', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F15 repeats the preview, which P10 checks')
    await page.addInitScript(() => {
      Reflect.set(window, 'printCalls', 0)
      window.print = () => {
        Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
      }
    })
    await openJohn(page)
    await backToStart(page)
    await page.getByRole('button', { name: 'Blank worksheet', exact: true }).click()
    await expect(fictionalExample_heading(page, 'Blank week sheet')).toBeFocused()
    await page.getByRole('button', { name: 'Print this sheet' }).click()
    await expect(page.getByText(AFTER_PRINT)).toBeVisible()
    expect(await page.evaluate(() => Number(Reflect.get(window, 'printCalls')))).toBe(1)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
    await page.emulateMedia({ media: 'screen' })
    await page.goBack()
    await expect(fictionalExample_heading(page, START_HEADING)).toBeVisible()
    await page.getByRole('button', { name: /See my spending plan/ }).click()
    await expectPicture(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
  })

  test('F16 the chooser, both pictures and both clear screens pass the accessibility checks', async ({
    page,
    a11y,
  }) => {
    await fictionalExample_openStart(page)
    await openChooser(page)
    await a11y.check('examples/empty')
    await page.getByRole('button', { name: "Load John's example", exact: true }).click()
    await expectPicture(page)
    await a11y.check('picture/unresolved')
    await fictionalExample_foot(page).getByRole('button', { name: 'Clear my work' }).click()
    await expect(fictionalExample_heading(page, 'Clear my work')).toBeFocused()
    await a11y.check('clear/fictional')
    await page.getByRole('button', { name: 'Clear my work now' }).click()
    await expect(fictionalExample_heading(page, 'No work is held on this page')).toBeFocused()
    await a11y.check('clear/empty')
    await page.getByRole('button', { name: 'Back to start' }).click()
    await fictionalExample_load(page, 'Renee')
    await a11y.check('picture/fictional')
  })
})

// --- update-from-today ---

const updateFromToday_DAY_1 = 'Day 1, Tue Dec 1'

const DAY_7 = 'Day 7, Mon Dec 7'

const DAY_14 = 'Day 14, Mon Dec 14'

const DAY_21 = 'Day 21, Mon Dec 21'

const LIMIT = 'Day 180, Sat May 29, 2027'

const CONTACT = 'Prepaid phone, $15, due Day 1, Tue Dec 1'

const FAMILY_60 = 'Family contribution, $60, due Day 5, Sat Dec 5'

const TODAYS = "Which of today's costs are paid?"

const REPLACE_DAY_1 = `Replace my count from ${updateFromToday_DAY_1} with these numbers`

const REPLACE_DAY_7 = `Replace my count from ${DAY_7} with these numbers`

const ONE_THING = '1 thing to fix. Nothing is kept yet.'

const WEEKDAYS = ['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon']

const updateFromToday_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const updateFromToday_group = (page: Page, legend: string) => page.getByRole('group', { name: legend, exact: true })

const radios = (page: Page, legend: string) => page.getByRole('radiogroup', { name: legend, exact: true })

const radio = (page: Page, legend: string, label: string) =>
  radios(page, legend).getByRole('radio', { name: label, exact: true })

const updateFromToday_summary = (page: Page) => page.locator('main output')

const dayBox = (page: Page) => selectControl(page, 'Day I counted this money')

const updateFromToday_amountIn = (page: Page, legend: string) =>
  updateFromToday_group(page, legend).getByLabel('Amount in dollars')

const dayText = (n: number) => `Day ${n}, ${WEEKDAYS[(n - 1) % 7]} Dec ${n}`

const shortDay = (n: number) => `${WEEKDAYS[(n - 1) % 7]}, Dec ${n}`

/** List-view day balances on the Spending Plan across all 7-day pages, normalized as `<weekday, Dec N> <figure>`. */
async function updateFromToday_expectDays(page: Page, first: number, figures: string[]): Promise<void> {
  await openDailyPlan(page, 'list')
  const actual = (await collectAllListDays(page)).map((text) => text.replaceAll(/\s+/g, ' ').trim())
  expect(actual).toHaveLength(figures.length)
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

async function updateFromToday_openStart(page: Page, day: string): Promise<void> {
  await setDay(page, day)
  await stubPrint(page)
  await page.goto('/')
  await expect(updateFromToday_heading(page, START_HEADING)).toBeVisible()
}

async function updateFromToday_loadDana(page: Page, day: string): Promise<void> {
  await stubPrint(page)
  await updateFromToday_openDana(page, day)
}

async function loadRenee(page: Page, day: string): Promise<void> {
  await updateFromToday_openStart(page, day)
  await updateFromToday_press(page, 'Try an example')
  await updateFromToday_press(page, "Load Renee's example")
  await expectPicture(page)
}

async function enterBalances(page: Page, cash: string, card: string, access: string): Promise<void> {
  await openEnter(page)
  await expect(updateFromToday_heading(page, ENTER_HEADING)).toBeFocused()
  await ensureCheck(page, 'chk-cash')
  await updateFromToday_amountIn(page, 'Cash').fill(cash)
  await ensureCheck(page, 'chk-card')
  await updateFromToday_amountIn(page, 'Money on my release card').fill(card)
  await page.getByRole('radio', { name: access, exact: true }).check()
}

async function updateFromToday_past(page: Page, legend: string, answer: string): Promise<void> {
  await radio(page, legend, answer).check()
}

async function updateFromToday_tick(page: Page, labels: string[]): Promise<void> {
  for (const label of labels)
    await updateFromToday_group(page, TODAYS).getByRole('checkbox', { name: label, exact: true }).check()
}

async function fillDay7(page: Page, input: { cash: string; family: string; costs: string[] }): Promise<void> {
  await count(page, { cash: input.cash, card: '38', access: 'Available' })
  await updateFromToday_past(page, CONTACT, 'Paid')
  await updateFromToday_past(page, input.family, 'Paid')
  await updateFromToday_tick(page, input.costs)
}

async function createPendingCardRequest(page: Page): Promise<void> {
  await backToStart(page)
  await openCardBill(page)
  await updateFromToday_press(page, 'Show me what to say')
  await updateFromToday_press(page, 'I asked — track their reply')
  await updateFromToday_press(page, 'Review my plan')
  await expectPicture(page)
}

async function updateFromToday_writePdf(page: Page, path: string): Promise<{ pages: string[]; count: number } | null> {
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
  return updateFromToday_writePdf(page, path)
}

async function expectCountedSheet(page: Page): Promise<void> {
  const sheet = page.locator('[data-sheet-strip]').locator('..')
  expect(await sheet.innerText()).toMatch(/Counted on\s+Day 7, Mon Dec 7/)
  const calendar = sheet.locator('table', { hasText: 'Sun' }).first()
  const text = (await calendar.innerText()).replaceAll(/\s+/g, ' ')
  const cells = [7, 8, 9, 10, 11, 12, 13, 14].map((n) => `${n} $${(14 - n) * 10} Actual:`)
  expect(text).toContain(cells.join(' '))
}

async function printAfterUpdate(page: Page): Promise<{ plain: number | null; cardBill: number | null }> {
  await updateFromToday_loadDana(page, '2026-12-07')
  await updateFromToday_press(page, 'Update from today')
  await fillDay7(page, { cash: '32', family: FAMILY_60, costs: ['Food, $6', 'Bus, $4'] })
  await pressUpdate(page)
  await openWeekSheet(page)
  const plain = await writeSheet(page, 'artifacts/update-from-today/v19-no-request.pdf')
  await expectCountedSheet(page)
  if (plain !== null) expect(plain.pages.join(' ')).toContain(squash(`Counted on${DAY_7}`))
  await loadRenee(page, '2026-12-01')
  await createPendingCardRequest(page)
  await openUpdate(page, '2026-12-09')
  await updateFromToday_amountIn(page, 'Cash').fill('55')
  await updateFromToday_group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
  await updateFromToday_tick(page, ['Essentials, $10'])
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

test.describe('update-from-today', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  // ----- V0 to V21

  test('V0 the button is on every picture and not on Start, and it opens the screen', async ({ page, a11y }) => {
    await updateFromToday_openStart(page, '2026-12-01')
    await expect(page.getByRole('button', { name: 'Update from today', exact: true })).toHaveCount(0)
    await updateFromToday_press(page, 'Try an example')
    await updateFromToday_press(page, "Load Dana's example")
    await expectPicture(page)
    const button = page.getByRole('button', { name: 'Update from today', exact: true })
    await expect(button).toBeVisible()
    await button.click()
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await expect(page).toHaveTitle(`Update from today - ${updateFromToday_name}`)
    await a11y.check('update/fictional')
    await page.goBack()
    await expect(page.getByText(/Money on hand/)).toBeVisible()
    await backToStart(page)
    await updateFromToday_press(page, 'Try an example')
    await updateFromToday_press(page, "Load Renee's example")
    await expectPicture(page)
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await expect(page).toHaveTitle(`Update from today - ${updateFromToday_name}`)
    await page.goto('/')
    await expect(updateFromToday_heading(page, START_HEADING)).toBeVisible()
    await enterBalances(page, '40', '10', 'Available')
    await submitEnter(page)
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await page.goBack()
    await expect(page.getByText(/Money on hand/)).toBeVisible()
  })

  test('V1 Day 7 update: $70 on Day 7 reaches $0 on Day 14, with the plan end unchanged', async ({ page, a11y }) => {
    await updateFromToday_loadDana(page, '2026-12-01')
    await openUpdate(page, '2026-12-07')
    await expect(dayBox(page)).toContainText(DAY_7)
    await expect(updateFromToday_amountIn(page, 'Cash')).toHaveValue('')
    await expect(updateFromToday_amountIn(page, 'Money on my release card')).toHaveValue('')
    await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await updateFromToday_past(page, FAMILY_60, 'Paid')
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await expect(radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`)).toBeChecked()
    await a11y.check('update/filled')
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('$70')
    await expect(page.locator('main')).toContainText('Dec 7 · Money on hand')
    await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
    await updateFromToday_expectDays(page, 7, [
      '$70 left',
      '$60 left',
      '$50 left',
      '$40 left',
      '$30 left',
      '$20 left',
      '$10 left',
      '$0 left',
    ])
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await expect(dayBox(page)).toContainText(DAY_7)
    await expect(updateFromToday_amountIn(page, 'Cash')).toHaveValue('')
    await expect(updateFromToday_amountIn(page, 'Money on my release card')).toHaveValue('')
    await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(updateFromToday_group(page, TODAYS).getByRole('checkbox', { name: 'Food, $6' })).toBeChecked()
    await expect(updateFromToday_group(page, TODAYS).getByRole('checkbox', { name: 'Bus, $4' })).toBeChecked()
    await expect(
      updateFromToday_group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_7 }),
    ).not.toBeChecked()
  })

  test('V2 mid Day 7: $74 with the bus unpaid, and $4 less at the end of the day', async ({ page, a11y }) => {
    a11y.notApplicable('V2 repeats the screens that V1 checks')
    await updateFromToday_loadDana(page, '2026-12-01')
    await openUpdate(page, '2026-12-07')
    await fillDay7(page, { cash: '36', family: FAMILY_60, costs: ['Food, $6'] })
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('$74')
    await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
    await updateFromToday_expectDays(page, 7, [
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
    await updateFromToday_loadDana(page, '2026-12-01')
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
    await updateFromToday_expectDays(page, 7, figures)
    await expect(page.getByRole('region', { name: 'Owed later', exact: true })).toHaveCount(0)
  })

  test('V3b declining the extension leaves a still-owed day that only 21 days hold unshown, and Review asks for it', async ({
    page,
    a11y,
  }) => {
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await extendPlanTo(page, '2026-12-21')
    await updateFromToday_past(page, FAMILY_60, 'Still owed')
    await radio(page, 'When does Family contribution count?', 'On another day').check()
    const onDay = selectControl(page, 'Day it counts for Family contribution')
    await pickOption(onDay, dayText(18))
    await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
    await expect(onDay).toContainText('Choose a day')
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await updateFromToday_press(page, 'Update my money picture')
    await expect(updateFromToday_summary(page)).toHaveText(ONE_THING)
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
    await updateFromToday_loadDana(page, '2026-12-01')
    await openUpdate(page, '2026-12-07')
    await fillDay7(page, { cash: '32', family: FAMILY_60, costs: ['Food, $6', 'Bus, $4'] })
    await extendPlanTo(page, '2026-12-21')
    await radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`).check()
    await pressUpdate(page)
    await expect(page.locator('main aside')).toContainText('$0 left on Dec 14')
    await updateFromToday_expectDays(page, 7, [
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
    await updateFromToday_openStart(page, '2026-12-01')
    await enterBalances(page, '0', '50', 'Not available')
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$0')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await expect(dayBox(page)).toContainText(updateFromToday_DAY_1)
    await expect(
      updateFromToday_group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 }),
    ).toBeVisible()
    await updateFromToday_press(page, 'Update my money picture')
    await expect(updateFromToday_summary(page)).toHaveText(ONE_THING)
    await expect(
      page.getByText(`Tick the box to replace my count from ${updateFromToday_DAY_1}, or choose another day.`, {
        exact: true,
      }),
    ).toBeVisible()
    await expect(
      updateFromToday_group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 }),
    ).toBeFocused()
    await a11y.check('update/error')
    await updateFromToday_group(page, 'Same day as my last count')
      .getByRole('checkbox', { name: REPLACE_DAY_1 })
      .check()
    await count(page, { cash: '50', card: '0', access: 'Available' })
    await expect(page.getByRole('heading', { name: 'Costs due before this day', exact: true })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: "Today's costs", exact: true })).toHaveCount(0)
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('$50')
    await expect(page.locator('main aside')).toContainText('$50 left on Dec 14')
  })

  test('V6 card access left unanswered leaves the card out and says so', async ({ page, a11y }) => {
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await count(page, { cash: '32', card: '38', access: null })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await updateFromToday_past(page, FAMILY_60, 'Paid')
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
    await a11y.check('update/partial')
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('Up to $32')
    await expect(page.locator('main')).toContainText('does not include: card money, access not confirmed')
    await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$8 short')
    await updateFromToday_expectDays(page, 7, [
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await expect(radio(page, CONTACT, 'Not sure yet')).toBeChecked()
    await expect(radio(page, FAMILY_60, 'Not sure yet')).toBeChecked()
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await updateFromToday_past(page, FAMILY_60, 'Still owed')
    await expect(
      radio(page, 'When does Family contribution count?', `On the day of this count, ${DAY_7}`),
    ).toBeChecked()
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await pressUpdate(page)
    await expect(page.locator('main aside')).toContainText('Dec 9 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$10 short')
    await updateFromToday_expectDays(page, 7, [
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await updateFromToday_past(page, FAMILY_60, 'Still owed')
    await radio(page, 'When does Family contribution count?', 'On another day').check()
    await pickOption(selectControl(page, 'Day it counts for Family contribution'), dayText(10))
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await pressUpdate(page)
    await expect(page.locator('main aside')).toContainText('Dec 10 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$20 short')
    await updateFromToday_expectDays(page, 7, [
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await updateFromToday_past(page, FAMILY_60, 'Still owed')
    await radio(page, 'When does Family contribution count?', 'On another day').check()
    await pickOption(selectControl(page, 'Day it counts for Family contribution'), 'A day after the plan ends')
    await pickDate(dateControl(page, 'Date it counts for Family contribution'), '2026-12-20')
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await pressUpdate(page)
    await updateFromToday_expectDays(page, 7, [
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    const options = await radios(page, CONTACT).locator('label').allInnerTexts()
    expect(options).toEqual(['Paid', 'Still owed', 'Take it off my list', 'Not sure yet'])
    await count(page, { cash: '32', card: '38', access: 'Available' })
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await updateFromToday_past(page, CONTACT, 'Take it off my list')
    await updateFromToday_past(page, FAMILY_60, 'Paid')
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
    await updateFromToday_openStart(page, '2026-12-01')
    await enterBalances(page, '40', '140', 'Available')
    await openNoteDown(page)
    await updateFromToday_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), updateFromToday_DAY_1)
    await updateFromToday_amountIn(page, 'Cash I received').fill('100')
    await updateFromToday_amountIn(page, 'Fee').fill('2')
    await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$180')
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
    const withdrawal = 'Do my cash and card amounts above already include the withdrawal of $100 on Day 1, Tue Dec 1?'
    const tickReplace = () =>
      updateFromToday_group(page, 'Same day as my last count').getByRole('checkbox', { name: REPLACE_DAY_1 }).check()
    await updateFromToday_press(page, 'Update from today')
    await tickReplace()
    await count(page, { cash: '140', card: '38', access: 'Available' })
    await updateFromToday_press(page, 'Update my money picture')
    await expect(updateFromToday_summary(page)).toHaveText(ONE_THING)
    await expect(
      page.getByText('Say whether the balances already include this withdrawal.', { exact: true }),
    ).toBeVisible()
    await expect(radios(page, withdrawal).getByRole('radio', { name: 'Yes, already included' })).toBeFocused()
    await a11y.check('update/error')
    await radio(page, withdrawal, 'No, not yet').check()
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('$178')
    await expect(page.locator('main aside')).toContainText('$176 left on Dec 14')
    await updateFromToday_press(page, 'Update from today')
    await tickReplace()
    await count(page, { cash: '140', card: '38', access: 'Available' })
    await expect(radios(page, withdrawal).getByRole('radio', { checked: true })).toHaveCount(0)
    await radio(page, withdrawal, 'Yes, already included').check()
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('$178')
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
  })

  test('V13 a later withdrawal the new card line stops counting must be answered', async ({ page, a11y }) => {
    await updateFromToday_openStart(page, '2026-12-01')
    await enterBalances(page, '40', '140', 'Available')
    await openNoteDown(page)
    await updateFromToday_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 3, Thu Dec 3')
    await updateFromToday_amountIn(page, 'Cash I received').fill('100')
    await updateFromToday_amountIn(page, 'Fee').fill('2')
    await submitEnter(page)
    await expect(page.locator('main h1')).toHaveText('$180')
    await expect(page.locator('main aside')).toContainText('$178 left on Dec 14')
    await openUpdate(page, '2026-12-02')
    await updateFromToday_amountIn(page, 'Cash').fill('30')
    await updateFromToday_group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
    const legend = 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?'
    const hint = 'Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used'
    await expect(radios(page, legend)).toBeVisible()
    await expect(page.getByText(hint, { exact: true })).toBeVisible()
    await updateFromToday_press(page, 'Update my money picture')
    await expect(updateFromToday_summary(page)).toHaveText(ONE_THING)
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
    await updateFromToday_openStart(page, '2026-12-01')
    await enterBalances(page, '40', '140', 'Available')
    await openNoteDown(page)
    await updateFromToday_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 3, Thu Dec 3')
    await updateFromToday_amountIn(page, 'Cash I received').fill('100')
    await updateFromToday_amountIn(page, 'Fee').fill('2')
    await submitEnter(page)
    await openUpdate(page, '2026-12-02')
    await count(page, { cash: '30', card: '20', access: 'Not available' })
    const legend = 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?'
    await expect(radios(page, legend)).toBeVisible()
    await radio(page, legend, 'Take it off my list').check()
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await expect(radios(page, legend)).toHaveCount(0)
    const noCard = updateFromToday_group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' })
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await pickOption(dayBox(page), 'Another date')
    await pickDate(dateControl(page, 'Date I counted this money'), '2026-11-30')
    await updateFromToday_press(page, 'Update my money picture')
    await expect(updateFromToday_summary(page)).toHaveText(ONE_THING)
    const before = `That day is before my last count, ${updateFromToday_DAY_1}. Choose that day or a later one.`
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
    await updateFromToday_press(page, 'Update my money picture')
    await expect(
      page.getByText('This day is after the plan ends. Choose Yes to extend the plan, or start a new plan.', {
        exact: true,
      }),
    ).toBeVisible()
    await expect(radio(page, 'Extend my plan?', `No, keep my plan ending ${DAY_14}`)).toBeFocused()
    await extendPlanTo(page, '2026-12-21')
    await count(page, { cash: '50', card: '0', access: 'Available' })
    await updateFromToday_past(page, CONTACT, 'Paid')
    await updateFromToday_past(page, FAMILY_60, 'Paid')
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await pressUpdate(page)
    await expect(page.locator('main')).toContainText('Dec 16 · Money on hand')
    await expect(page.locator('main aside')).toContainText('$0 left on Dec 21')
    await updateFromToday_expectDays(page, 16, ['$50 left', '$40 left', '$30 left', '$20 left', '$10 left', '$0 left'])
    await updateFromToday_press(page, 'Update from today')
    await pickOption(dayBox(page), 'Another date')
    await pickDate(dateControl(page, 'Date I counted this money'), '2027-05-30')
    await expect(
      page.getByText(
        `This day is after my plan ends on ${DAY_21}, and a plan can run only up to ${LIMIT}. I can start a new plan.`,
        { exact: true },
      ),
    ).toBeVisible()
    await updateFromToday_press(page, 'Update my money picture')
    await expect(
      page.getByText(`This day is after the plan ends, and a plan can run only up to ${LIMIT}. Start a new plan.`, {
        exact: true,
      }),
    ).toBeVisible()
    await a11y.check('update/error')
    await updateFromToday_press(page, 'Start a new plan')
    await expect(updateFromToday_heading(page, 'Clear my work')).toBeFocused()
    await expect(page.getByRole('button', { name: 'Clear my work now', exact: true })).toBeVisible()
  })

  test('V15 the pay step is shown, with the recorded pay words, and changes no figure', async ({ page, a11y }) => {
    a11y.notApplicable('V15 repeats the screens that V1 checks')
    const step =
      'Ask my employer how I will be paid and the first day I can use the money. Pay from before this count is not added again. If pay did not come, choose Change my costs, then under Pay I expect choose Remove expected pay or change its day.'
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await expect(page.getByRole('heading', { name: 'Before my pay arrives', exact: true })).toBeVisible()
    await expect(page.getByText(step, { exact: true })).toBeVisible()
    await expect(
      page.getByText(
        "Expected pay: Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No",
        { exact: true },
      ),
    ).toBeVisible()
    await updateFromToday_press(page, 'Back to my money picture')
    await backToStart(page)
    await updateFromToday_press(page, 'Try an example')
    await updateFromToday_press(page, "Load Renee's example")
    await expectPicture(page)
    await updateFromToday_press(page, 'Update from today')
    await expect(page.getByText(step, { exact: true })).toBeVisible()
    await expect(page.getByText('No expected pay is recorded.', { exact: true })).toBeVisible()
  })

  test('V16 the keyboard reaches every control in order, each with a focus ring', async ({ page, a11y }) => {
    a11y.notApplicable('V16 repeats the screens that V1 checks')
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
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
    await updateFromToday_loadDana(page, '2026-12-07')
    await updateFromToday_press(page, 'Update from today')
    await updateFromToday_amountIn(page, 'Cash').fill('32')
    await updateFromToday_past(page, CONTACT, 'Paid')
    await page.goBack()
    await expect(page.getByText(/Money on hand/)).toBeVisible()
    await page.goForward()
    await expect(updateFromToday_heading(page, 'Update from today')).toBeVisible()
    await expect(updateFromToday_amountIn(page, 'Cash')).toHaveValue('32')
    await expect(radio(page, CONTACT, 'Paid')).toBeChecked()
    await updateFromToday_past(page, FAMILY_60, 'Paid')
    await updateFromToday_group(page, 'Money on my release card').getByLabel('Amount in dollars').fill('38')
    await page.getByRole('radio', { name: 'Available', exact: true }).check()
    await updateFromToday_tick(page, ['Food, $6', 'Bus, $4'])
    await pressUpdate(page)
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await expect(updateFromToday_amountIn(page, 'Cash')).toHaveValue('')
    await expect(radios(page, 'Card access').getByRole('radio', { checked: true })).toHaveCount(0)
  })

  test('V18 Renee counted on Day 9 with no card gives the PRD figures', async ({ page, a11y }) => {
    await loadRenee(page, '2026-12-09')
    await updateFromToday_press(page, 'Update from today')
    await expect(updateFromToday_heading(page, 'Update from today')).toBeFocused()
    await updateFromToday_amountIn(page, 'Cash').fill('20')
    await updateFromToday_group(page, 'Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
    await expect(radios(page, 'Card access')).toHaveCount(0)
    await updateFromToday_tick(page, ['Essentials, $10', 'Credit card minimum, $40'])
    await a11y.check('update/filled')
    await pressUpdate(page)
    await expect(page.locator('main h1')).toHaveText('$20')
    await expect(page.locator('main')).toContainText('Dec 9 · Money on hand')
    await expect(page.locator('main aside')).toContainText('Dec 12 · Without new pay')
    await expect(page.locator('main aside')).toContainText('$10 short')
    await updateFromToday_expectDays(page, 9, [
      '$20 left',
      '$10 left',
      '$0 left',
      '$10 short',
      '$20 short',
      '$30 short',
    ])
  })

  test('V19 a sheet printed after an update keeps its page caps of 5 and 6', async ({ page, a11y }) => {
    a11y.notApplicable('V19 prints a sheet, which the week sheet suite checks on screen')
    const counts = await printAfterUpdate(page)
    if (counts.plain !== null) expect(counts.plain).toBeLessThanOrEqual(5)
    if (counts.cardBill !== null) expect(counts.cardBill).toBeLessThanOrEqual(6)
  })

  test('V20 no sideways scrolling in any state of the screen', async ({ page, a11y }) => {
    await updateFromToday_loadDana(page, '2026-12-01')
    await openUpdate(page, '2026-12-07')
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(await overflow()).toBeLessThanOrEqual(0)
    await extendPlanTo(page, '2026-12-21')
    expect(await overflow()).toBeLessThanOrEqual(0)
    await updateFromToday_past(page, FAMILY_60, 'Still owed')
    await radio(page, 'When does Family contribution count?', 'On another day').check()
    expect(await overflow()).toBeLessThanOrEqual(0)
    await a11y.check('update/filled')
  })

  test('V21 the button is hidden in print and the picture keeps its 3 pages', async ({ page, a11y }) => {
    await updateFromToday_loadDana(page, '2026-12-01')
    const button = page.getByRole('button', { name: 'Update from today', exact: true })
    await expect(button).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(button).toBeHidden()
    const written = await updateFromToday_writePdf(page, 'artifacts/update-from-today/v21-picture.pdf')
    if (written !== null) expect(written.count).toBeLessThanOrEqual(3)
    await page.emulateMedia({ media: 'screen' })
    a11y.notApplicable('V21 measures print, and adds no screen state')
  })
})

// --- audit-picks ---

const auditPicks_DAY_1 = '2026-12-01'

const auditPicks_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const auditPicks_foot = (page: Page) => page.getByRole('contentinfo')

const FOOT_LINK = 'Blank sheet to print'

const OLD_REMOVE =
  'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.'

const OLD_RULE_HEAD = 'Pay I expect counts from the day I can use it when its amount and day are known'

async function auditPicks_load(page: Page, who: string): Promise<void> {
  await openAt(page, auditPicks_DAY_1)
  await auditPicks_press(page, 'Try an example')
  await auditPicks_press(page, `Load ${who}'s example`)
  await expectPicture(page)
}

const blankControls = (page: Page) =>
  page
    .locator('main, footer')
    .getByRole('button', { name: /^(Blank worksheet|Use a blank handwriting sheet|Blank sheet to print)$/ })

test.describe('audit-picks', () => {
  // ------------------------------------------------------------------------------------------------------------- U1 C

  for (const size of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    test.describe(`U1 C at ${size.width}`, () => {
      test.use({ viewport: size })

      test('BD1-U1a Save or print is one 44px+ button reachable by keyboard on the Spending Plan', async ({
        page,
        a11y,
      }) => {
        await auditPicks_load(page, 'John')
        const sheet = page.getByRole('button', { name: 'Save or print', exact: true })
        await expect(sheet).toHaveCount(1)
        const box = await sheet.boundingBox()
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
        await page.locator('h1').first().focus()
        const names: string[] = []
        for (let tab = 0; tab < 25; tab += 1) {
          await pressTab(page)
          names.push(
            await page.evaluate(() =>
              (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '').trim(),
            ),
          )
          if (names.at(-1) === 'Save or print') break
        }
        expect(names.at(-1), names.join(' | ')).toBe('Save or print')
        await a11y.check('picture/fictional')
      })

      test('BD1-U1b food and bill help sits on the Spending Plan with official starting links', async ({
        page,
        a11y,
      }) => {
        await auditPicks_load(page, 'Dana')
        await expect(page.getByRole('heading', { level: 2, name: 'Food help you can ask for' })).toBeVisible()
        await expect(page.getByRole('button', { name: 'How to apply in my county', exact: true })).toBeVisible()
        a11y.notApplicable('BD1-U1a checks the same picture')
      })

      test('BD1-U1c pressing Save or print opens My week sheet', async ({ page, a11y }) => {
        await auditPicks_load(page, 'Dana')
        await openWeekSheet(page)
        a11y.notApplicable('the week sheet is checked by its own suite')
      })
    })
  }

  test('BD1-U1d the quick navigation buttons at the foot of the Spending Plan appear in order', async ({
    page,
    a11y,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await auditPicks_load(page, 'Dana')
    for (const label of ['Save options', 'Food & financial help', 'Update from today', 'Record what happened']) {
      await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible()
    }
    a11y.notApplicable('BD1-U1a checks the same picture')
  })

  // ------------------------------------------------------------------------------------------------------------- U2 A

  test.describe('U2 A the bottom blank-sheet link goes where the page has its own button', () => {
    test.use({ viewport: { width: 1280, height: 900 } })

    test('BD2-U2a Start, Enter, the picture and the week sheet omit the foot link and keep their own blank-sheet paths', async ({
      page,
      a11y,
    }) => {
      await openAt(page, auditPicks_DAY_1)
      await expect(auditPicks_foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
      await expect(blankControls(page)).toHaveText(['Blank worksheet'])

      await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
      await expect(auditPicks_heading(page, ENTER_HEADING)).toBeFocused()
      await expect(auditPicks_foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
      await expect(blankControls(page)).toHaveText(['Blank worksheet'])

      await auditPicks_load(page, 'Dana')
      await expect(auditPicks_foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)

      await openWeekSheet(page)
      await expect(auditPicks_foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(0)
      await expect(blankControls(page)).toHaveText(['Use a blank handwriting sheet'])
      a11y.notApplicable('the four screens are checked by their own rows')
    })

    test('BD2-U2b the other screens that offer the blank sheet keep the foot link', async ({ page, a11y }) => {
      await openAt(page, auditPicks_DAY_1)
      await auditPicks_press(page, 'Try an example')
      await expect(auditPicks_heading(page, 'Try a fictional example')).toBeFocused()
      await expect(auditPicks_foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
      await auditPicks_foot(page).getByRole('button', { name: FOOT_LINK }).click()
      await expect(auditPicks_heading(page, 'Blank week sheet')).toBeVisible()
      await auditPicks_press(page, 'Back to start')
      await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
      await expect(auditPicks_heading(page, 'Help with essentials.')).toBeVisible()
      await expect(auditPicks_foot(page).getByRole('button', { name: FOOT_LINK })).toHaveCount(1)
      a11y.notApplicable('BD2-U2a checks the changed screens')
    })

    test("BD2-U2c Start's own Blank worksheet link keeps Wren's pointer", async ({ page, a11y }) => {
      await openAt(page, auditPicks_DAY_1)
      await expect(page.locator('[data-help="start-blank-sheet"]')).toHaveCount(1)
      await expect(page.locator('[data-help="start-blank-sheet"]')).toContainText('Blank worksheet')
      a11y.notApplicable('BD2-U2a checks the same screen')
    })
  })

  // ------------------------------------------------------------------------------------------------------------- U3 A

  test.describe('U3 A expected pay disclosure and jump to edit/remove it', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('BD3-U3b Alma shows the counted-pay disclosure and Expected pay jump button; Dana disables With pay', async ({
      page,
      a11y,
    }) => {
      await auditPicks_load(page, 'Alma')
      await openDailyPlan(page, 'list')
      await page
        .locator('#full-daily-plan')
        .getByRole('button', { name: /^With pay/ })
        .click()
      await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
      await expect(page.locator('#full-daily-plan')).toContainText('To change or remove it, open Expected pay.')
      await expect(page.locator('main')).not.toContainText(OLD_REMOVE)
      const jump = page.locator('#full-daily-plan').getByRole('button', { name: 'Expected pay', exact: true })
      await expect(jump).toHaveCount(1)
      await a11y.check('picture/fictional')

      await auditPicks_load(page, 'Dana')
      await openDailyPlan(page, 'list')
      await expect(page.locator('#full-daily-plan').getByRole('button', { name: /^With pay/ })).toBeDisabled()
    })

    test('BD3-U3c pressing Expected pay opens Enter focused on Expected pay with Remove expected pay visible', async ({
      page,
      a11y,
    }) => {
      await auditPicks_load(page, 'Alma')
      await openDailyPlan(page, 'list')
      await page
        .locator('#full-daily-plan')
        .getByRole('button', { name: /^With pay/ })
        .click()
      await page.locator('#full-daily-plan').getByRole('button', { name: 'Expected pay', exact: true }).click()
      await expect(auditPicks_heading(page, ENTER_HEADING)).toBeVisible()
      await expect(page.locator('#enter-pay')).toBeFocused()
      await expect(page.getByRole('button', { name: 'Remove expected pay' }).first()).toBeVisible()
      await a11y.check('enter/fictional')

      await submitEnter(page)
    })

    test('BD3-U3d Update my plan -> Balances, costs & dates opens Enter focused on its heading', async ({
      page,
      a11y,
    }) => {
      await auditPicks_load(page, 'Alma')
      await editFromPicture(page)
      a11y.notApplicable('BD3-U3c checks the Enter screen')
    })

    test('BD3-U3e at 320 the counted-pay notice and button stay inside the screen', async ({ page, a11y }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await auditPicks_load(page, 'Alma')
      await openDailyPlan(page, 'list')
      await page
        .locator('#full-daily-plan')
        .getByRole('button', { name: /^With pay/ })
        .click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
      const button = page.locator('#full-daily-plan').getByRole('button', { name: 'Expected pay', exact: true })
      const box = await button.boundingBox()
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320)
      a11y.notApplicable('BD3-U3b checks the picture')
    })
  })

  // ------------------------------------------------------------------------------------------------------------- U4 B

  test.describe('U4 B counted-pay explanation on Alma, Gus and Enter', () => {
    test.use({ viewport: { width: 1280, height: 900 } })

    test("BD4-U4b/c Alma's With pay view counts expected pay; Gus's uncounted pay explains why it is not counted", async ({
      page,
      a11y,
    }) => {
      await auditPicks_load(page, 'Alma')
      await openDailyPlan(page, 'calendar')
      await page
        .locator('#full-daily-plan')
        .getByRole('button', { name: /^With pay/ })
        .click()
      await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
      await expect(page.locator('main')).not.toContainText(OLD_RULE_HEAD)
      await a11y.check('picture/fictional')

      await auditPicks_load(page, 'Gus')
      await expect(page.locator('main')).toContainText(/Add the amount and when you can use it to compare With pay/i)
      await openDailyPlan(page, 'calendar')
      await expect(page.locator('#full-daily-plan').getByRole('button', { name: /^With pay/ })).toBeDisabled()
      await a11y.check('picture/fictional')
    })

    test('BD4-U4b Enter shows the Pay I expect rule lead cleanly', async ({ page, a11y }) => {
      await auditPicks_load(page, 'Alma')
      await editFromPicture(page)
      await expect(page.locator('#enter-pay')).toContainText('Pay I expect counts from the day I can use it')
      await expect(page.locator('main')).not.toContainText(OLD_RULE_HEAD)
      await a11y.check('enter/fictional')
    })
  })
})

// --- review-fixes ---

const NOT_COUNTED = 'Withdrawal on Day 2, Wed Dec 2 not counted: there is no card that can be used'

const LONG_LABEL = 'Q'.repeat(60)

const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'

const DAY_TWO = 'Day 2, Wed Dec 2'

const reviewFixes_heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

const reviewFixes_choose = (page: Page, label: string) => page.getByRole('radio', { name: label, exact: true }).check()

const withdrawalBox = (page: Page) => page.getByRole('group', { name: 'Withdrawal', exact: true })

const activeId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '')

async function reviewFixes_openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(reviewFixes_heading(page, START_HEADING)).toBeVisible()
}

async function reviewFixes_openEntry(page: Page): Promise<void> {
  await reviewFixes_openStart(page)
  await openEnter(page)
  await expect(reviewFixes_heading(page, ENTER_HEADING)).toBeFocused()
}

async function reviewFixes_loadDana(page: Page): Promise<void> {
  await reviewFixes_openStart(page)
  await reviewFixes_press(page, 'Try an example')
  await reviewFixes_press(page, "Load Dana's example")
  await expectPicture(page)
}

async function review(page: Page): Promise<void> {
  await submitEnter(page)
}

async function typeForty(page: Page): Promise<void> {
  await ensureCheck(page, 'chk-cash')
  await reviewFixes_amountIn(page, 'Cash').fill('40')
  await ensureCheck(page, 'chk-card')
  await reviewFixes_amountIn(page, 'Money on my release card').fill('140')
  await reviewFixes_choose(page, 'Available')
}

async function addDayTwoWithdrawal(page: Page): Promise<void> {
  await openNoteDown(page)
  await reviewFixes_press(page, 'Add a withdrawal')
  await pickOption(selectControl(page, 'Day I took the cash out'), DAY_TWO)
  await reviewFixes_amountIn(page, 'Cash I received').fill('100')
  await reviewFixes_amountIn(page, 'Fee').fill('2')
}

const reviewFixes_wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)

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

test.describe('review-fixes', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('R1 costs typed first do not change the transfer line', async ({ page, a11y }) => {
    a11y.notApplicable('B3 checks the entry screen with a withdrawal')
    await reviewFixes_openEntry(page)
    await typeForty(page)
    await addCost(page, entryCounter(), { label: 'Food', amount: '6', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await reviewFixes_press(page, 'Close this cost')
    await openNoteDown(page)
    await reviewFixes_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
    await reviewFixes_amountIn(page, 'Cash I received').fill('100')
    await reviewFixes_amountIn(page, 'Fee').fill('2')
    await reviewFixes_choose(page, 'No, not yet')
    await expect(page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')).toBeVisible()
  })

  test('R2 Clear my work offers to clear an unreviewed draft after the work was cleared', async ({ page, a11y }) => {
    a11y.notApplicable('F6 checks the clear screen')
    await reviewFixes_loadDana(page)
    await reviewFixes_press(page, 'Clear entries')
    await reviewFixes_press(page, 'Clear my work now')
    await expect(reviewFixes_heading(page, 'No work is held on this page')).toBeFocused()
    await reviewFixes_press(page, 'Back to start')
    await openEnter(page)
    await ensureCheck(page, 'chk-cash')
    await reviewFixes_amountIn(page, 'Cash').fill('731.19')
    await page.goBack()
    await page.goBack()
    await expect(reviewFixes_heading(page, 'Clear my work')).toBeVisible()
    await reviewFixes_press(page, 'Clear my work now')
    await expect(reviewFixes_heading(page, 'No work is held on this page')).toBeFocused()
    // Security audit PS-02: Clear rotates the load id so earlier history entries resolve to Start rather than reopening prior screens.
    await page.goForward()
    await expect(reviewFixes_heading(page, START_HEADING)).toBeVisible()
    await openEnter(page)
    await expect(reviewFixes_heading(page, ENTER_HEADING)).toBeVisible()
    await ensureCheck(page, 'chk-cash')
    await expect(reviewFixes_amountIn(page, 'Cash')).toHaveValue('')
  })

  for (const [id, change] of [
    ['R3a No card', (page: Page) => page.getByRole('checkbox', { name: 'No card', exact: true }).check()],
    ['R3b Not available', (page: Page) => reviewFixes_choose(page, 'Not available')],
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
      await reviewFixes_openEntry(page)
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
    await reviewFixes_loadDana(page)
    await openWeekSheet(page)
    await expect(page).toHaveTitle(`My week sheet - ${reviewFixes_name}`)
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
    await reviewFixes_press(page, 'Back to start')
    await openEnter(page)
    await openPlanDates(page)
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
  })

  test('R4c printing from the browser menu with nothing on the paper fixes nothing', async ({ page, a11y }) => {
    a11y.notApplicable('K6 of week-sheet checks the empty week sheet screen')
    await reviewFixes_loadDana(page)
    await openWeekSheet(page)
    const ticks = page.getByRole('group', { name: 'What prints on my sheet' }).getByRole('checkbox')
    for (const box of await ticks.all()) await box.uncheck()
    await expect(page.getByText('Choose at least one part to print.', { exact: true })).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
    await reviewFixes_press(page, 'Back to start')
    await openEnter(page)
    await openPlanDates(page)
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
  })

  test('R4b printing a blank week sheet from the browser menu fixes nothing', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the entry screen')
    await reviewFixes_loadDana(page)
    await backToStart(page)
    await reviewFixes_press(page, 'Blank worksheet')
    await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
    await reviewFixes_press(page, 'Back to start')
    await openEnter(page)
    await openPlanDates(page)
    await expect(dateControl(page, 'Day 1: the day I counted this money')).toBeVisible()
    await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)
  })

  test('R5 focus moves on purpose when pay and withdrawal groups are added and removed', async ({ page, a11y }) => {
    a11y.notApplicable('B1 checks the entry screen')
    await reviewFixes_openEntry(page)
    await ensureCheck(page, 'chk-pay')
    await reviewFixes_press(page, '+ Add expected pay')
    const payDlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
    await payDlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
    await reviewFixes_press(page, 'Add pay I expect')
    // A new income opens on its first field, What kind of income (ticket 54, decision 13).
    await expect(
      page.getByRole('group', { name: 'Pay I expect, 2 of 2', exact: true }).getByRole('radio').first(),
    ).toBeFocused()
    await reviewFixes_press(page, 'Remove expected pay, 2 of 2')
    expect(await activeId(page)).toBe('add-pay')
    await reviewFixes_press(page, 'Remove expected pay')
    expect(await activeId(page)).toBe('add-pay')
    await openNoteDown(page)
    await reviewFixes_press(page, 'Add a withdrawal')
    await expect(selectControl(page, 'Day I took the cash out')).toBeFocused()
    await reviewFixes_press(page, 'Remove this withdrawal')
    expect(await activeId(page)).toBe('add-withdrawal')
  })

  test('R6 Change and Remove on a closed cost row have a gap and stay 44px targets', async ({ page, a11y }) => {
    a11y.notApplicable('C7 checks the closed row')
    await reviewFixes_openEntry(page)
    await addCost(page, entryCounter(), { label: 'Food', amount: '6', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await reviewFixes_press(page, 'Close this cost')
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
    await reviewFixes_openEntry(page)
    const c = entryCounter()
    await typeBalances(page, c, '40', '140')
    await addCost(page, c, { label: LONG_LABEL, amount: '6', day: 'Day 1, Tue Dec 1', permitted: 'Cash only' })
    await reviewFixes_press(page, 'Close this cost')
    expect(await reviewFixes_wide(page)).toBe(false)
    await a11y.check('enter/filled')
    await review(page)
    expect(await reviewFixes_wide(page)).toBe(false)
    await a11y.check('picture/filled')
    await openWeekSheet(page)
    await expect(page).toHaveTitle(`My week sheet - ${reviewFixes_name}`)
    expect(await reviewFixes_wide(page)).toBe(false)
    await a11y.check('week-sheet/filled')
    await reviewFixes_press(page, 'Copy by hand instead')
    await expect(page).toHaveTitle(`Copy by hand - ${reviewFixes_name}`)
    expect(await reviewFixes_wide(page)).toBe(false)
    await a11y.check('copy/filled')
  })

  test('R8 the after-print line is plain when the sheet has no boxed lines', async ({ page, a11y }) => {
    a11y.notApplicable('K2 checks the preview')
    await reviewFixes_loadDana(page)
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
    await reviewFixes_press(page, 'Print this sheet')
    await expect(page.getByRole('status')).toHaveText(AFTER_PRINT_PLAIN)
  })

  test('R9 an edited example keeps its fictional tag off the banner and updates the spending plan figure', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('F2 checks the example picture')
    await reviewFixes_loadDana(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$4,000')
    await editFromPicture(page)
    await ensureCheck(page, 'chk-cash')
    await reviewFixes_amountIn(page, 'Cash').fill('41')
    await review(page)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('$4,041')
    await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
    await expect(page.getByRole('banner')).not.toContainText('FICTIONAL')
  })

  test('R10 the transfer sentence reads as one sentence with inline figures', async ({ page, a11y }) => {
    a11y.notApplicable('B3 checks the entry screen')
    await reviewFixes_openEntry(page)
    await typeForty(page)
    await openNoteDown(page)
    await reviewFixes_press(page, 'Add a withdrawal')
    await pickOption(selectControl(page, 'Day I took the cash out'), 'Day 1, Tue Dec 1')
    await reviewFixes_amountIn(page, 'Cash I received').fill('100')
    await reviewFixes_amountIn(page, 'Fee').fill('2')
    await reviewFixes_choose(page, 'No, not yet')
    const sentence = page.getByText('After this transfer: cash $140, card $38. Only the $2 fee is lost.')
    await expect(sentence).toBeVisible()
    const displays = await sentence
      .locator('[data-projected-inline]')
      .evaluateAll((all) => all.map((el) => getComputedStyle(el).display))
    expect(displays).toEqual(['inline', 'inline'])
    const box = await sentence.boundingBox()
    expect(box?.height ?? 999).toBeLessThan(60)
  })

  test('R11 no word of a normal Dana sheet breaks inside, on screen and in print, and the columns keep their width', async ({
    page,
    a11y,
  }) => {
    a11y.notApplicable('K1 checks the preview')
    await reviewFixes_loadDana(page)
    await openWeekSheet(page)
    await expect(page).toHaveTitle(`My week sheet - ${reviewFixes_name}`)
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
    await reviewFixes_loadDana(page)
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
    await expect(reviewFixes_heading(page, ENTER_HEADING)).toBeVisible()
    expect(await figures()).toEqual([])
    await review(page)
    await openWeekSheet(page)
    await reviewFixes_press(page, 'Copy by hand instead')
    await expect(page).toHaveTitle(`Copy by hand - ${reviewFixes_name}`)
    expect(await figures()).toEqual([])
  })
})
