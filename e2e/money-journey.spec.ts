// e2e/money-journey.spec.ts
// Browser suite money-journey (ticket 24): end-to-end Dana, Demo Day Dana, Renee, page caps (K1–K8),
// and combined states (N3–N9) on built out/, under privacy guard and accessibility fixture.
import { name, siteUrl } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { entryCounter, pickOption, selectControl } from './support/entry-count.ts'
import {
  MINUS,
  REQUESTS_BOX,
  addTwoRecords,
  arrived,
  boxLabels,
  brokenWords,
  expectSquareCheckBites,
  moneyTokens,
  openStart,
  previewText,
  printCalls,
  printMediaProblems,
  reviewTyped,
  sameFigures,
  shotOfPrintMedia,
  tickBox,
  typeBoth,
  typeRenee,
  writePdf,
  type Pdf,
} from './support/money-journey.ts'
import { openEnter } from './support/open-enter.ts'
import {
  backToStart,
  editFromPicture,
  openDailyPlan,
  openTodayBreakdown,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { openBillDetails, openCardBill } from './support/typed-card-bill.ts'
import { addCost, press, typeDana } from './support/typed-dana.ts'
import { squash } from './support/pdf-text.ts'
import { E2E_ORIGIN } from './support/ports.ts'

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

const check = (end: string, first: string): string =>
  `End of plan, Day 14, Mon Dec 14: ${end}. First short day: ${first}.`
const CHECK_JOHN = check(`${MINUS}$37 short`, `Day 11, Fri Dec 11, ${MINUS}$7 short`)

const SIZES = [
  { width: 360, height: 740 },
  { width: 1280, height: 800 },
] as const

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text, exact: true })
const section = (page: Page, id: string) => page.locator(`section[aria-labelledby="sheet-${id}"]`)
const flat = async (locator: ReturnType<Page['locator']>): Promise<string> =>
  (await locator.innerText()).replace(/\s+/g, ' ').trim()
const amountOf = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')
const ticket = (page: Page) => page.locator('main aside').first()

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

async function expectDays(page: Page, wanted: Record<string, string>): Promise<void> {
  for (const [label, figure] of Object.entries(wanted)) expect(await pictureDay(page, label), label).toBe(figure)
}

/** The figures of the days of the plan as the paper's calendar prints them, keyed by day of December. */
async function sheetDays(page: Page): Promise<Record<number, string>> {
  const cells = await section(page, 'costs')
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
  await press(page, 'Back to my money picture')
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
  await press(page, 'Keep my answers')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
}

async function showPictureFromCardBill(page: Page): Promise<void> {
  const reviewBtn = page.getByRole('button', { name: 'Review my plan', exact: true })
  if (await reviewBtn.isVisible()) await reviewBtn.click()
  else await press(page, 'Show my money picture')
  await expectPicture(page)
}

async function proposeAndMarkPending(page: Page, amount: string): Promise<void> {
  await page.locator('#hardship-offer').fill(amount)
  await press(page, 'Show me what to say')
  await press(page, 'I asked — track their reply')
  await expect(heading(page, 'After your call.')).toBeVisible()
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
  await press(page, `Change ${label}`)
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
    expect(text.toLowerCase(), `page ${index + 1} has the strip`).toContain(squash(name).toLowerCase())
    expect(text, `page ${index + 1} has the footer`).toContain('Self-preparedanduser-reported')
    expect(text, `page ${index + 1} has the print date`).toContain('Printdate:2026-12-01')
    if (opts.versions === null) expect(text, `page ${index + 1} has no versions`).not.toContain('Versions:')
    else expect(text, `page ${index + 1} has the versions`).toContain(opts.versions.replace(/\s+/g, ''))
    if (opts.fictional) expect(text, `page ${index + 1} is marked`).toContain('FICTIONAL')
    else expect(text, `page ${index + 1} is not marked`).not.toContain('FICTIONAL')
  }
}

async function pdfOf(page: Page, file: string): Promise<Pdf | null> {
  const pdf = await writePdf(page, file)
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
        await openStart(page)
        await expect(heading(page, START_HEADING)).toBeVisible()
        expect(page.url()).toBe(E2E_ORIGIN)
        await a11y.check('start/empty')
      })

      await guard.step('D2 type 14-day balances and costs and review the picture', async () => {
        await openEnter(page)
        await expect(heading(page, ENTER_HEADING)).toBeFocused()
        await typeDana(page, counter)
        await a11y.check('enter/filled')
        await submitEnter(page)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('$178')
        await expect(ticket(page)).toContainText('Dec 11 · Without new pay')
        await expect(ticket(page)).toContainText('$7 short')
        await expectDays(page, {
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
        const balances = section(page, 'balances')
        await expect(balances).toContainText('Usable total')
        await expect(balances).toContainText('$178')
        const gap = await flat(section(page, 'firstGap'))
        expect(gap).toContain(`End of plan, Day 14, Mon Dec 14 ${MINUS}$37 short`)
        expect(gap).toContain(`First short day Day 11, Fri Dec 11, ${MINUS}$7 short`)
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
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet`)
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
        await press(page, 'Print this sheet')
        expect(await printCalls(page)).toBe(1)
        await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
        await a11y.check('week-sheet/after-print')
        await press(page, 'Copy by hand instead')
        await arrived(page, 'Copy by hand', 'Copy by hand')
        const copy = await flat(page.locator('main'))
        expect(copy).toContain(`Check: ${CHECK_JOHN}`)
        expect(copy).toContain('Source versions: None used on this sheet')
        for (const absent of ['Requests ', 'Assets ', 'Notes by hand', 'What this does to my plan'])
          expect(copy).not.toContain(absent)
        await press(page, 'Back to the sheet')
        await expect(heading(page, WEEK)).toBeFocused()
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
        await openStart(page)
        await press(page, 'Try an example')
        await press(page, "Load Dana's example")
        await expectPicture(page)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('$4,000')
        await expect(ticket(page)).toContainText('Jan 1 · Without new pay')
        await expect(ticket(page)).toContainText('$1,061.98 short')
        await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: DANA')
        await expectDays(page, {
          'Tue Dec 1': '$1,099.01 left',
          'Thu Dec 31': '$364.01 left',
          'Fri Jan 1': '$1,061.98 short',
          'Thu Jan 14': '$1,282.98 short',
        })
        await a11y.check('picture/fictional')
      })
      await guard.step('check Dana week sheet prints cleanly without broken words', async () => {
        await openWeekSheet(page)
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet · FICTIONAL`)
        const pdf = await pdfOf(page, `dana-release-week-sheet${suffix}.pdf`)
        if (pdf !== null) {
          recordPages(pdf, `dana-release-week-sheet${suffix}.pdf`)
          expectPaper(pdf, { fictional: true, versions: null })
        }
        await expectSheetFigures(
          page,
          pdf,
          `End of plan, Day 45, Thu Jan 14: ${MINUS}$1,282.98 short. First short day: Day 32, Fri Jan 1, ${MINUS}$1,061.98 short.`,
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
        await openStart(page)
        await reviewTyped(page, typeRenee, entryCounter())
        await a11y.check('enter/filled')
        await submitEnter(page)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('$150')
        await expect(ticket(page)).toContainText('Dec 12 · Without new pay')
        await expect(ticket(page)).toContainText('$10 short')
        await expectDays(page, {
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
        await expect(main).toContainText(`${MINUS}$30 short`)
        await expect(main).toContainText(`First short day: Day 12, Sat Dec 12, ${MINUS}$10 short`)
        await expect(main).toContainText('If the issuer confirms my proposed payment')
        await expect(main).toContainText(`${MINUS}$5 short`)
        await expect(main).toContainText(`First short day: Day 14, Mon Dec 14, ${MINUS}$5 short`)
        await expect(page.getByText(CARD_ZERO_LINE, { exact: true })).toHaveCount(0)
        await a11y.check('card-bill/filled')
        await showPictureFromCardBill(page)
        await expect(ticket(page)).toContainText('Dec 12 · Without new pay')
        await expect(ticket(page)).toContainText('$10 short')
        await expectDays(page, { 'Wed Dec 9': '$20 left', 'Mon Dec 14': '$30 short' })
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
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet`)
        const checkPending = check(`${MINUS}$30 short`, `Day 12, Sat Dec 12, ${MINUS}$10 short`)
        await expect(page.getByText(checkPending, { exact: true })).toBeVisible()
        const requestsText = await flat(section(page, 'requests'))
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
          `With the original minimum End of plan, Day 14, Mon Dec 14 ${MINUS}$30 short First short day Day 12, Sat Dec 12, ${MINUS}$10 short`,
          `If the issuer confirms my proposed payment End of plan, Day 14, Mon Dec 14 ${MINUS}$5 short First short day Day 14, Mon Dec 14, ${MINUS}$5 short`,
          `Questions still unanswered: ${ALL_TOPICS_SEMI}`,
        ])
          expect(requestsText).toContain(part)
        expect(requestsText).not.toContain(CLOSING)
        const numbers = section(page, 'returnBlock').locator('tr[data-sheet-row] > td:first-child')
        await expect(numbers).toHaveText(Array.from({ length: 11 }, (_, index) => String(index + 1)))
        const rows = section(page, 'returnBlock').locator('tr[data-sheet-row]')
        await expect(rows.nth(9)).toContainText(`10${CARD_BILL_LABEL}`)
        await expect(rows.nth(9)).toContainText(
          "$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer",
        )
        await expect(rows.nth(10)).toContainText(`11Card bill request for line 10, ${CARD_BILL_LABEL}`)
        await expect(rows.nth(10)).toContainText(CARD_PENDING_RETURN)
        await expect(section(page, 'returnBlock')).not.toContainText('Request block')
        await expect(section(page, 'returnBlock')).toContainText('hardship-request, version 1')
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
        await press(page, 'Back to start')
        await arrived(page, START_HEADING, 'Start')
        await openCardBill(page)
        await press(page, 'Print call notes')
        await arrived(page, 'My card bill request', SHEET_PREVIEW)
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My card bill request`)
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
          `With the original minimum End of plan, Day 14, Mon Dec 14 ${MINUS}$30 short First short day Day 12, Sat Dec 12, ${MINUS}$10 short`,
        )
        expect(mainText).toContain(
          `If the issuer confirms my proposed payment End of plan, Day 14, Mon Dec 14 ${MINUS}$5 short First short day Day 14, Mon Dec 14, ${MINUS}$5 short`,
        )
        await expect(page.locator('[data-sheet-footer]')).toHaveText(CARD_REQUEST_FOOTER)
        const pdf = await pdfOf(page, `renee-request${suffix}.pdf`)
        if (pdf !== null) {
          recordPages(pdf, `renee-request${suffix}.pdf`)
          expect(pdf.count).toBeLessThanOrEqual(2)
          expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
        }
        await expectSheetFigures(page, pdf, 'With the original minimum')
        await press(page, 'Print this sheet')
        expect(await printCalls(page)).toBe(1)
        await expect(page.getByText(AFTER_PRINT_REQUEST, { exact: true })).toBeVisible()
        await page.goBack()
        await expect(page).toHaveTitle(`Ask about my card bill - ${name}`)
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
        await expect(page).toHaveTitle(`Ask about my card bill - ${name}`)
        await confirmCardDay9(page)
        await openReplyEditor(page)
        const main = page.locator('main')
        await expect(main).toContainText('With the confirmed payment')
        await expect(main).toContainText(`${MINUS}$5 short`)
        await expect(main).toContainText(`First short day: Day 14, Mon Dec 14, ${MINUS}$5 short`)
        await expect(main).not.toContainText('With the original minimum')
        await showPictureFromCardBill(page)
        await expect(ticket(page)).toContainText('Dec 14 · Without new pay')
        await expect(ticket(page)).toContainText('$5 short')
        await expectDays(page, {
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
        await expectDays(page, { 'Wed Dec 9': '$20 left', 'Mon Dec 14': '$30 short' })

        await backToStart(page)
        await openCardBill(page)
        await chooseCardStatus(page, STATUS_CONFIRMED)
        await expect(amountOf(page, 'Confirmed payment')).toHaveValue('$15')
        await expect(selectControl(page, 'Starting on')).toContainText('Day 9, Wed Dec 9')
        await expect(selectControl(page, 'Through')).toContainText('Day 9, Wed Dec 9')
        await keepCardAnswers(page)
        await showPictureFromCardBill(page)
        await expectDays(page, { 'Wed Dec 9': '$45 left', 'Mon Dec 14': '$5 short' })
      })

      await guard.step('R9 My week sheet while confirmed', async () => {
        await openWeekSheet(page)
        const checkConfirmed = check(`${MINUS}$5 short`, `Day 14, Mon Dec 14, ${MINUS}$5 short`)
        await expect(page.getByText(checkConfirmed, { exact: true })).toBeVisible()
        const requestsText = await flat(section(page, 'requests'))
        for (const part of [
          'Status [CONFIRMED]',
          'Confirmed payment $15',
          'Confirmed from Day 9, Wed Dec 9',
          'Confirmed through Day 9, Wed Dec 9',
          "Confirmed on I don't know",
          `With the confirmed payment End of plan, Day 14, Mon Dec 14 ${MINUS}$5 short First short day Day 14, Mon Dec 14, ${MINUS}$5 short`,
        ])
          expect(requestsText).toContain(part)
        expect(requestsText).not.toContain('With the original minimum')
        expect(requestsText).not.toContain('If the issuer confirms my proposed payment')
        const days = await sheetDays(page)
        expect([days[9], days[13], days[14]]).toEqual(['$45', '$5', `${MINUS}$5 short`])
        await expect(section(page, 'returnBlock').locator('tr[data-sheet-row]').nth(10)).toContainText(
          `11Card bill request for line 10, ${CARD_BILL_LABEL}`,
        )
        await expect(section(page, 'returnBlock').locator('tr[data-sheet-row]').nth(10)).toContainText(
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
        const printedRow = (await flat(section(page, 'returnBlock'))).match(/Source versions (.*?) Check/)?.[1] ?? ''
        await press(page, 'Print this sheet')
        expect(await printCalls(page)).toBe(2)
        await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
        await press(page, 'Copy by hand instead')
        await arrived(page, 'Copy by hand', 'Copy by hand')
        const copy = await flat(page.locator('main'))
        expect(copy).toContain(
          `10. ${CARD_BILL_LABEL}: $40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer`,
        )
        expect(copy).toContain(`11. Card bill request for line 10, ${CARD_BILL_LABEL}: ${CARD_CONFIRMED_RETURN}`)
        expect(copy).toContain(`Check: ${check(`${MINUS}$5 short`, `Day 14, Mon Dec 14, ${MINUS}$5 short`)}`)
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

// ---------------------------------------------------------------------------------------------------------------------
// Page caps, rows K1 to K8, in Chromium only (PDFs skipped in WebKit).
// ---------------------------------------------------------------------------------------------------------------------

async function loadJohn(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

async function loadReneeConfirmed(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Renee's example")
  await expectPicture(page)
  await backToStart(page)
  await openCardBill(page)
  await proposeAndMarkPending(page, '15')
  await confirmCardDay9(page)
  await showPictureFromCardBill(page)
}

async function openSanMateo(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(2).click()
  await press(page, 'California county steps')
  await expect(heading(page, 'Start food assistance.')).toBeFocused()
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

test.describe('Page caps at 360 by 740', () => {
  test.use({ viewport: SIZES[0] })

  test('K1 to K5 John 14-day example with records and guide boxes (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await guard.step('K1 default boxes', async () => {
      await loadJohn(page)
      await openWeekSheet(page)
      await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet · FICTIONAL`)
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
      const printedRow = (await flat(section(page, 'returnBlock'))).match(/Source versions (.*?) Check/)?.[1] ?? ''
      await press(page, 'Copy by hand instead')
      await arrived(page, 'Copy by hand', 'Copy by hand')
      const copied = (await flat(page.locator('main'))).match(/Source versions: (.*?) Check:/)?.[1] ?? ''
      test
        .info()
        .annotations.push({ type: 'source-versions', description: `printed: ${printedRow} | copy view: ${copied}` })
      expect(printedRow).not.toBe('')
      expect(copied).not.toBe('')
      await press(page, 'Back to the sheet')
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
      await openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load Renee's example")
      await expectPicture(page)
      await backToStart(page)
      await openCardBill(page)
      await proposeAndMarkPending(page, '15')
      await showPictureFromCardBill(page)
      await openWeekSheet(page)
      await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet · FICTIONAL`)
      const checkPending = check(`${MINUS}$30 short`, `Day 12, Sat Dec 12, ${MINUS}$10 short`)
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
    const checkConfirmed = check(`${MINUS}$5 short`, `Day 14, Mon Dec 14, ${MINUS}$5 short`)
    await guard.step('K7 Renee with confirmed card bill request', async () => {
      await openStart(page)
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
      await press(page, 'Show me what to say')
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
      await press(page, 'Card payments')
      await press(page, 'All topics')
      await openGuideQuestion()
      await page.getByLabel('My question for my card company', { exact: true }).fill('Question typed by the test')
    }

    const expectBothReset = async (): Promise<void> => {
      await press(page, 'Try an example')
      await press(page, "Load John's example")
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
      await press(page, 'Card payments')
      await press(page, 'All topics')
      await openGuideQuestion()
      await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
        DEFAULT_GUIDE_QUESTION,
      )
    }

    await guard.step('N3 typed wording across card bill and guide is gone after Clear my work', async () => {
      await loadJohn(page)
      await typeTwoDrafts()
      await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
      await expect(heading(page, 'Clear my work')).toBeFocused()
      await a11y.check('clear/filled')
      await press(page, 'Clear my work now')
      await press(page, 'Back to start')
      await expectBothReset()
    })

    await guard.step('N4 a pagehide and a restoring pageshow empty the session and both holders', async () => {
      await press(page, 'All topics')
      await openCardBill(page)
      await openWording()
      await page.getByLabel('What I will say or write', { exact: true }).fill('Card words typed by the test')
      await press(page, 'Card payments')
      await press(page, 'All topics')
      await openGuideQuestion()
      await page.getByLabel('My question for my card company', { exact: true }).fill('Question typed by the test')
      await page.evaluate(() => {
        window.dispatchEvent(new Event('pagehide'))
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      })
      await expect(heading(page, START_HEADING)).toBeVisible()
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
      await openStart(page)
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
      await press(page, 'Back to start')
      await openSanMateo(page)
      const foodLinks = await page.locator('main a').count()
      expect(foodLinks).toBeGreaterThan(0)
      await expect(page.locator('main p', { hasText: OUTSIDE_LINE })).toHaveCount(foodLinks)
      await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(foodLinks)
    })

    await guard.step('N5 with no plan on card bill help state and food route, no line and no button', async () => {
      await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
      await press(page, 'Clear my work now')
      await press(page, 'Back to start')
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
      await press(page, 'Keep this bill')
      expect(await page.locator('main a').count()).toBeGreaterThan(0)
      await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(0)
      await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(0)
      await press(page, 'All topics')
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
        await press(page, 'Print call notes')
        await arrived(page, 'My card bill request', SHEET_PREVIEW)
        await page.evaluate((fails) => {
          window.print = () => {
            if (fails) throw new Error('planted by test')
          }
        }, throws)
        await press(page, 'Print this sheet')
        await expect(page.getByText(AFTER_PRINT_REQUEST, { exact: true })).toBeVisible()
        await nothingSaid()
        await page.goBack()
        await showPictureFromCardBill(page)
        await expectDays(page, { 'Mon Dec 14': '$5 short' })
      })
      await guard.step(`N6 week sheet, print ${label}`, async () => {
        await openWeekSheet(page)
        await page.evaluate((fails) => {
          window.print = () => {
            if (fails) throw new Error('planted by test')
          }
        }, throws)
        await press(page, 'Print this sheet')
        await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
        await nothingSaid()
        await press(page, 'Copy by hand instead')
        await arrived(page, 'Copy by hand', 'Copy by hand')
        const copy = await flat(page.locator('main'))
        expect(copy).toContain(`11. Card bill request for line 10, ${CARD_BILL_LABEL}: ${CARD_CONFIRMED_RETURN}`)
        await press(page, 'Back to the sheet')
        await backToPicture(page)
        await expectDays(page, { 'Mon Dec 14': '$5 short' })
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
      await openStart(page)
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
      await press(page, 'Blank worksheet')
      await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
      await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
      const rows = ((await page.locator('main pre').textContent()) ?? '').split('\n')
      expect(rows).toContain(`11. Card bill request for line 10, ${CARD_BILL_LABEL}: ${CARD_CONFIRMED_RETURN}`)
      expect(rows).toContain(`Check: ${check(`${MINUS}$5 short`, `Day 14, Mon Dec 14, ${MINUS}$5 short`)}`)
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
      await press(page, 'Go back to Start')
      await page.getByRole('button', { name: /See my spending plan/ }).click()
      await expectPicture(page)
      await expectDays(page, { 'Mon Dec 14': '$5 short' })
    })
  })

  test('N8 a card bill request made after an earlier preview shows its box unticked, and ticking it adds the section', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await guard.step('N8 preview with no request, then confirm card bill request', async () => {
      await openStart(page)
      await press(page, 'Try an example')
      await press(page, "Load Renee's example")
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
        page.getByText(check(`${MINUS}$5 short`, `Day 14, Mon Dec 14, ${MINUS}$5 short`), { exact: true }),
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
      await openStart(page)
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
      await expect(ticket(page)).toContainText('$10 short')
      await expect(ticket(page)).toContainText(MISSING)
      await a11y.check('picture/partial')
      await backToStart(page)
      await openCardBill(page)
      await proposeAndMarkPending(page, '15')
      await showPictureFromCardBill(page)
      await openWeekSheet(page)
      await a11y.check('week-sheet/partial')
      const gap = await flat(section(page, 'firstGap'))
      expect(gap).toContain(`End of plan, Day 14, Mon Dec 14 ${MINUS}$30 short ${MISSING} Gap through`)
      const requests = await flat(section(page, 'requests'))
      expect(requests).toContain(
        `With the original minimum End of plan, Day 14, Mon Dec 14 ${MINUS}$30 short ${MISSING}`,
      )
      expect(requests).toContain(
        `If the issuer confirms my proposed payment End of plan, Day 14, Mon Dec 14 ${MINUS}$5 short ${MISSING}`,
      )
      expect(await previewText(page)).toContain(
        `Check\nEnd of plan, Day 14, Mon Dec 14: ${MINUS}$30 short (${MISSING}). First short day: Day 12, Sat Dec 12, ${MINUS}$10 short (${MISSING}).`,
      )
    })
  })
})
