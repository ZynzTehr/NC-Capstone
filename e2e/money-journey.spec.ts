// e2e/money-journey.spec.ts
// Browser suite money-journey (ticket 24): the second core path, from typing the money to a filled week sheet, on the
// built out/ folder, under the privacy guard and the accessibility fixture, with the clock fixed at 2026-12-01 noon and
// window.print stubbed. Rows D1 to D14 (Dana) and R1 to R10 (Renee) run at 360 by 740 and at 1280 by 800; every other
// test runs at 360 by 740. Each step is a guard.step named by its row id.
//
// Covers all legs and combined states: Dana (D1–D14), Renee (R1–R10), Both (B1–B7), Paper (P1–P6), Page caps (K1–K8),
// and Combined states (N1–N9), including card bill requests and card guide boxes (tickets 18–21).
import { name, siteUrl } from '../app.config.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { squash } from './support/pdf-text.ts'
import { openEnter } from './support/open-enter.ts'
import {
  FAMILY,
  MINUS,
  REQUESTS_BOX,
  addTwoRecords,
  arrived,
  boxLabels,
  expectSquareCheckBites,
  moneyTokens,
  openStart,
  previewText,
  printCalls,
  printMediaProblems,
  reviewTyped,
  shotOfPrintMedia,
  sameFigures,
  tickBox,
  typeBoth,
  typeRenee,
  writePdf,
  type Pdf,
} from './support/money-journey.ts'
import { addCost, press, typeDana } from './support/typed-dana.ts'
import { DANA_ORIGINAL_LINE, brokenWords, chooseAnswer, openRequest, typeSplit } from './support/typed-request.ts'

const PICTURE = 'Will my money last?'
const ENTER = 'Enter money and costs'
const SHEET_PREVIEW = 'Sheet preview'
const WEEK = 'My week sheet'
const END_LABEL = 'Money left at the end of Day 14, Mon Dec 14'
const NONE_INSIDE = 'none inside this plan'
const NO_SHORT_DAY = 'No short day in this plan for the costs listed.'
const AFTER_PRINT_REQUEST = 'If nothing printed, your work is still here.'
const AFTER_PRINT_WEEK =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const FIXED = 'These dates are fixed because a sheet was printed with them.'
const DAY_ONE_FIELD = 'Day 1: the day I counted this money'
const LOCKED =
  'This cost has a request, so its amount, day and kind stay as they are. To change them, remove the request first.'
const CARD_LOCKED =
  'This bill has a card bill request, so it cannot be removed here, and its amount, date, kind and issuer are fixed.'
const CARD_BILL_TITLE = 'Ask about my card bill'
const CARD_GUIDE_TITLE = 'Get my remaining balance'
const STATUS_DRAFTED = '[DRAFTED] I prepared the questions. Nothing has been sent.'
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
const KEPT = 'The original terms stay in place and my work is kept. Help is not guaranteed.'
const ZERO_IF_AGREED =
  'If this is agreed, the plan ends with $0 left. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.'
const ZERO_IN_EFFECT =
  'The agreed terms leave $0 at the end of the plan. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.'
const CLOSING = 'A request changes nothing until someone agrees. Money moved to a later day is still owed.'
const SUGGESTED =
  'Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $23 on Sat Dec 5, 2026 and the remaining $37 on Tue Dec 15, 2026? The total stays the same. Thank you.'
const OUTSIDE_LINE = 'Before I open this link: print or copy my work. This page can lose it while I am away.'
const NOT_SHORT_YET = 'none shows yet, and these figures leave something out'
const FOOTER_TAIL = 'Self-prepared and user-reported'
const REQUEST_FOOTER = `${siteUrl} · Print date: 2026-12-01 · Versions: timing-request v1 · ${FOOTER_TAIL}`
const CARD_REQUEST_FOOTER = `${siteUrl} · Print date: 2026-12-01 · Versions: hardship-request v1 · ${FOOTER_TAIL}`
const WEEK_FOOTER = `${siteUrl} · Print date: 2026-12-01 · ${FOOTER_TAIL}`

const check = (end: string, first: string): string =>
  `End of plan, Day 14, Mon Dec 14: ${end}. First short day: ${first}.`
const CHECK_PART = check(`${MINUS}$17 short`, `Day 13, Sun Dec 13, ${MINUS}$7 short`)
const CHECK_FULL = check('$0', NONE_INSIDE)
const EFFECT_FULL = '$23 on Day 5, Sat Dec 5 (not paid); $37 on Tue Dec 15, 2026 (not paid)'
const EFFECT_PART = '$40 on Day 5, Sat Dec 5 (not paid); $20 on Tue Dec 15, 2026 (not paid)'
const LINE_13_FULL = `Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: ${EFFECT_FULL}`
const LINE_13_PART = `Status: [AGREED TO SOMETHING DIFFERENT]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: ${EFFECT_PART}`

const SIZES = [
  { width: 360, height: 740 },
  { width: 1280, height: 800 },
] as const

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text, exact: true })
const wording = (page: Page) => page.getByLabel('My request, in my own words', { exact: true })
const summary = (page: Page) => page.locator('main output')
const section = (page: Page, id: string) => page.locator(`section[aria-labelledby="sheet-${id}"]`)
const flat = async (locator: ReturnType<Page['locator']>): Promise<string> =>
  (await locator.innerText()).replace(/\s+/g, ' ').trim()
const endRow = (page: Page) => page.getByText(END_LABEL, { exact: true }).locator('..')
const amountOf = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')

/** The figure of one day of the money picture, read from the list form. */
async function pictureDay(page: Page, label: string): Promise<string> {
  const toggle = page.getByRole('button', { name: 'Show as a list', exact: true })
  if (await toggle.isVisible()) await toggle.click()
  const row = page
    .getByRole('table', { name: 'Money left at the end of each day', exact: true })
    .getByRole('row', { name: new RegExp(`^${label}`) })
  return (await row.getByRole('cell').innerText()).trim()
}

/** The figures of the days of the plan as the paper's calendar prints them, keyed by day of December (Day n is Dec n). */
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

async function expectDays(page: Page, wanted: Record<string, string>): Promise<void> {
  for (const [label, figure] of Object.entries(wanted)) expect(await pictureDay(page, label), label).toBe(figure)
}

type Picture = {
  end: string
  first: string | null
  days: Record<string, string>
  owed: string | null
  tag: string | null
  zeroInEffect: boolean
}

/** Every figure of the money picture the rows list. */
async function expectPicture(page: Page, want: Picture): Promise<void> {
  await expect(endRow(page)).toContainText(want.end)
  if (want.first === null) await expect(page.getByText(NO_SHORT_DAY, { exact: true })).toBeVisible()
  else await expect(page.locator('[data-lead]')).toContainText(want.first)
  await expectDays(page, want.days)
  const owedLine = (text: string) => page.getByText(text, { exact: true })
  if (want.owed === null) await expect(page.getByText(/Owed later/)).toHaveCount(0)
  else await expect(owedLine(`${FAMILY}: ${want.owed}. Owed later, and not in the end figure.`)).toBeVisible()
  if (want.tag !== null) await expect(page.getByText(`${FAMILY} [${want.tag}]`, { exact: true })).toBeVisible()
  else await expect(page.getByText(new RegExp(`^${FAMILY} \\[`))).toHaveCount(0)
  if (want.zeroInEffect) await expect(page.getByText(ZERO_IN_EFFECT, { exact: true })).toBeVisible()
  else await expect(page.getByText(ZERO_IN_EFFECT, { exact: true })).toHaveCount(0)
  await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$178')
}

const DANA_NONE: Picture = {
  end: `${MINUS}$37 short`,
  first: `Fri Dec 11Day 11, ${MINUS}$7 short`,
  days: {
    'Day 5, Sat Dec 5': '$53',
    'Day 7, Mon Dec 7': '$33',
    'Day 10, Thu Dec 10': '$3',
    'Day 14, Mon Dec 14': `${MINUS}$37 short`,
  },
  owed: null,
  tag: null,
  zeroInEffect: false,
}
const DANA_PART: Picture = {
  end: `${MINUS}$17 short`,
  first: `Sun Dec 13Day 13, ${MINUS}$7 short`,
  days: {
    'Day 5, Sat Dec 5': '$73',
    'Day 7, Mon Dec 7': '$53',
    'Day 10, Thu Dec 10': '$23',
    'Day 13, Sun Dec 13': `${MINUS}$7 short`,
    'Day 14, Mon Dec 14': `${MINUS}$17 short`,
  },
  owed: '$20 on Tue Dec 15, 2026',
  tag: 'AGREED TO SOMETHING DIFFERENT',
  zeroInEffect: false,
}
const DANA_FULL: Picture = {
  end: '$0',
  first: null,
  days: {
    'Day 5, Sat Dec 5': '$90',
    'Day 7, Mon Dec 7': '$70',
    'Day 10, Thu Dec 10': '$40',
    'Day 13, Sun Dec 13': '$10',
    'Day 14, Mon Dec 14': '$0',
  },
  owed: '$37 on Tue Dec 15, 2026',
  tag: 'AGREED IN FULL',
  zeroInEffect: true,
}

async function saveWithoutPrinting(page: Page): Promise<void> {
  await press(page, 'Save without printing')
  await expect(summary(page)).toHaveText('Saved.')
}

async function backToPicture(page: Page): Promise<void> {
  await press(page, 'Back to my money picture')
  await arrived(page, PICTURE, PICTURE)
}

async function openCardBillScreen(page: Page): Promise<void> {
  await press(page, 'Ask about a card bill')
  await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
}

async function keepCardBill(page: Page): Promise<void> {
  await press(page, 'Keep this bill')
  await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
}

async function chooseCardStatus(page: Page, label: string): Promise<void> {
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
  await press(page, 'Show my money picture')
  await arrived(page, PICTURE, PICTURE)
}

async function confirmCardDay9(page: Page): Promise<void> {
  await chooseCardStatus(page, STATUS_CONFIRMED)
  await amountOf(page, 'Confirmed payment').fill('15')
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await keepCardAnswers(page)
}

/** Opens a locked cost row on Enter and verifies amount, schedule/date, kind, issuer and remove controls are absent
 *  while the label and payment-method controls remain editable (rule S5). */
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
  await expect(open.getByLabel(/^(Day|Date|First day|Last day|First due date|Last due date)$/)).toHaveCount(0)
  await expect(open.getByRole('radiogroup', { name: 'What kind of cost', exact: true })).toHaveCount(0)
  await expect(open.getByRole('radiogroup', { name: 'Who the bill is from', exact: true })).toHaveCount(0)
  return open
}

/** The paper's own lines of rule P1: the strip and the footer's tail on every page, the print date on every page, and the
 *  same footer versions on every page. Returns the count so the caller asserts its cap. */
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

/** The PDF of the open page, or null in WebKit: the test then carries the annotation `pdf-not-checked`, so a pass there never
 *  reads as a pass of the page count, the figures in the PDF or the paper's lines. */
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

/** P2 to P4 for the sheet that is open: the same figures on screen, under print media and in the PDF, black on white, and no
 *  word split. `pdf` is null outside Chromium, which cannot write one. */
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
    // With the code ticked the square is on the paper, so the one drawing allowed is really read, black on white.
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
// The Dana leg, rows D1 to D14.
// ---------------------------------------------------------------------------------------------------------------------

for (const size of SIZES) {
  test.describe(`Dana leg at ${size.width} by ${size.height}`, () => {
    test.use({ viewport: size })
    const suffix = size.width === 360 ? '' : `-${size.width}`

    test(`D1 to D14 Dana types her money, asks for a payment to move, records every answer and prints a week sheet at ${size.width} (the PDF checks run in Chromium only, WebKit has no page.pdf)`, async ({
      page,
      a11y,
      guard,
    }) => {
      test.setTimeout(180_000)
      const counter = entryCounter()

      await guard.step('D1 open Start', async () => {
        await openStart(page)
        await expect(heading(page, 'What do you need today?')).toBeVisible()
        expect(page.url()).toBe('http://127.0.0.1:4173/')
        await a11y.check('start/empty')
      })

      await guard.step('D2 type Dana and review the picture', async () => {
        await openEnter(page)
        await expect(heading(page, ENTER)).toBeFocused()
        await typeDana(page, counter)
        await a11y.check('enter/filled')
        await press(page, 'Review my money picture')
        await arrived(page, PICTURE, PICTURE)
        await expectPicture(page, DANA_NONE)
        const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
        await expect(unresolved).toContainText('Food: not assigned to cash or card.')
        await expect(unresolved).toContainText('Contact: not assigned to cash or card.')
        const asks = page.getByRole('region', { name: 'Ask to move or split a payment', exact: true })
        await expect(asks.getByText(FAMILY, { exact: true })).toBeVisible()
        await expect(asks.getByRole('button')).toHaveCount(1)
        await expect(asks.getByRole('button', { name: `Prepare a request for ${FAMILY}`, exact: true })).toBeVisible()
        await expect(asks).not.toContainText('[')
        await expect(page.locator('main')).not.toContainText('FICTIONAL')
        await a11y.check('picture/unresolved')
      })

      await guard.step('D3 open the request', async () => {
        await openRequest(page, FAMILY)
        await arrived(page, 'Prepare my request', 'Prepare my request')
        await expect(page.getByText(DANA_ORIGINAL_LINE, { exact: true })).toBeVisible()
        await expect(page.getByRole('textbox')).toHaveCount(1)
        await expect(page.getByRole('textbox', { name: 'My request, in my own words', exact: true })).toBeVisible()
        await a11y.check('request/empty')
      })

      await guard.step('D4 type the split', async () => {
        await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
        await expect(
          page.getByText('I am asking to pay: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026.', { exact: true }),
        ).toBeVisible()
        await expect(
          page.getByText(check(`${MINUS}$37 short`, `Day 11, Fri Dec 11, ${MINUS}$7 short`), { exact: true }),
        ).toBeVisible()
        await expect(page.getByText(check('$0', NONE_INSIDE), { exact: true })).toBeVisible()
        await expect(page.getByText(ZERO_IF_AGREED, { exact: true })).toHaveCount(1)
        await expect(wording(page)).toHaveValue(SUGGESTED)
        await a11y.check('request/filled')
      })

      await guard.step('D5 print the request', async () => {
        await press(page, 'Print my request')
        await arrived(page, 'My request', SHEET_PREVIEW)
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My request`)
        const text = await flat(page.locator('main'))
        for (const part of [
          'Who I am asking A family member',
          'Original $60 on Sat Dec 5, 2026',
          'What I am asking for $23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026',
          'Status [DRAFTED]',
          'In effect now $60 on Sat Dec 5, 2026 (not paid)',
          `If nothing changes End of plan, Mon Dec 14, 2026: ${MINUS}$37 short. First short day: Fri Dec 11, 2026, ${MINUS}$7 short.`,
          'If this is agreed in full End of plan, Mon Dec 14, 2026: $0. First short day: none inside this plan.',
          ZERO_IF_AGREED,
        ])
          expect(text).toContain(part)
        expect(text).not.toMatch(/Day \d+, (Mon|Tue|Wed|Thu|Fri|Sat|Sun) Dec \d+: /)
        await expect(page.locator('[data-sheet-footer]')).toHaveText(REQUEST_FOOTER)
        const pdf = await pdfOf(page, `dana-request${suffix}.pdf`)
        if (pdf !== null) {
          recordPages(pdf, `dana-request${suffix}.pdf`)
          expect(pdf.count).toBeLessThanOrEqual(2)
          expectPaper(pdf, { fictional: false, versions: 'Versions:timing-requestv1' })
        }
        await expectSheetFigures(
          page,
          pdf,
          `End of plan, Mon Dec 14, 2026: ${MINUS}$37 short. First short day: Fri Dec 11, 2026, ${MINUS}$7 short.`,
        )
        await a11y.check('sheet/filled')
      })

      await guard.step('D6 print the request, then Back', async () => {
        await press(page, 'Print this sheet')
        expect(await printCalls(page)).toBe(1)
        await expect(page.getByText(AFTER_PRINT_REQUEST, { exact: true })).toBeVisible()
        await a11y.check('sheet/after-print')
        await page.goBack()
        await expect(heading(page, 'Prepare my request')).toBeVisible()
        await expect(page.getByRole('radio', { name: 'A family member', exact: true })).toBeChecked()
        await expect(amountOf(page, 'Part I can pay on the original day')).toHaveValue('23')
        await expect(page.getByLabel('Date I can pay', { exact: true })).toHaveValue('2026-12-15')
        await expect(wording(page)).toHaveValue(SUGGESTED)
        await expect(page.getByText('Status: [DRAFTED]', { exact: true })).toBeVisible()
      })

      await guard.step('D7 a request sheet fixes no date, and its cost is locked', async () => {
        await backToPicture(page)
        await press(page, 'Change my money and costs')
        await arrived(page, ENTER, ENTER)
        await expect(page.getByLabel(DAY_ONE_FIELD, { exact: true })).toHaveCount(1)
        await expect(page.getByText(FIXED, { exact: true })).toHaveCount(0)
        await expect(page.getByText(LOCKED, { exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: `Change ${FAMILY}`, exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: `Open my request for ${FAMILY}`, exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: `Remove ${FAMILY}`, exact: true })).toHaveCount(0)
        await press(page, 'Review my money picture')
        await arrived(page, PICTURE, PICTURE)
      })

      await guard.step('D8 asked, no answer yet', async () => {
        await openRequest(page, FAMILY)
        await chooseAnswer(page, 'I asked and have no answer yet')
        await saveWithoutPrinting(page)
        await expect(page.getByText('Status: [WAITING FOR AN ANSWER]', { exact: true })).toBeVisible()
        await backToPicture(page)
        await expectPicture(page, { ...DANA_NONE, tag: 'WAITING FOR AN ANSWER' })
      })

      await guard.step('D9 refused', async () => {
        await openRequest(page, FAMILY)
        await chooseAnswer(page, 'They said no')
        await expect(page.getByRole('heading', { level: 3, name: 'A refusal keeps my work' })).toBeVisible()
        await expect(page.getByText(KEPT, { exact: true })).toBeVisible()
        await saveWithoutPrinting(page)
        await backToPicture(page)
        await expectPicture(page, { ...DANA_NONE, tag: 'REFUSED' })
        await press(page, 'Open food help')
        await arrived(page, 'Choose my assistance route', 'Choose my assistance route')
        await page.goBack()
        await arrived(page, PICTURE, PICTURE)
        await expect(page.getByText(`${FAMILY} [REFUSED]`, { exact: true })).toBeVisible()
      })

      await guard.step('D10 agreed to something different', async () => {
        await openRequest(page, FAMILY)
        await chooseAnswer(page, 'They agreed to something different')
        await page
          .getByRole('radio', { name: 'They agreed to part now and the rest on a later day', exact: true })
          .check()
        await amountOf(page, 'Part they agreed to on the original day').fill('40')
        await page
          .getByLabel('Day they agreed to for the rest', { exact: true })
          .selectOption({ label: 'A date after the plan ends' })
        await page.getByLabel('Date they agreed to', { exact: true }).fill('2026-12-15')
        await saveWithoutPrinting(page)
        await backToPicture(page)
        await expectPicture(page, DANA_PART)
        await expect(page.getByText('In the figures: not counted, the amount is not known')).toBeVisible()
      })

      await guard.step('D11 My week sheet, agreed to something different', async () => {
        await press(page, 'My week sheet')
        await arrived(page, WEEK, WEEK)
        const balances = section(page, 'balances')
        await expect(balances).toContainText('Usable total')
        await expect(balances).toContainText('$178')
        const gap = await flat(section(page, 'firstGap'))
        expect(gap).toContain(`End of plan, Day 14, Mon Dec 14 ${MINUS}$17 short`)
        expect(gap).toContain(`First short day Day 13, Sun Dec 13, ${MINUS}$7 short`)
        expect(await boxLabels(page)).toEqual([
          'Assets',
          'Costs and the calendar',
          'First gap and payment restrictions',
          REQUESTS_BOX,
          'Return values, to continue on the website',
          'Code to continue later',
          'Handwriting space',
          'Facts for an official application (money on hand, not income)',
          'Questions about getting my card balance back',
          'Questions about bank accounts',
        ])
        const ticked = await page
          .getByRole('group', { name: 'What prints on my sheet' })
          .getByRole('checkbox')
          .evaluateAll((all) => all.map((box) => box instanceof HTMLInputElement && box.checked))
        expect(ticked).toEqual([true, true, true, true, true, false, true, false, false, false])
        await a11y.check('week-sheet/filled')
      })

      await guard.step('D12 the week sheet, agreed to something different', async () => {
        expect(await sectionHeadings(page)).toEqual([
          WEEK,
          'Assets',
          'Costs and calendar',
          'First gap and payment limits',
          'Requests',
          'To continue on the website',
          'Notes by hand',
        ])
        await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet`)
        await expect(page.getByText(CHECK_PART, { exact: true })).toBeVisible()
        const requests = await flat(section(page, 'requests'))
        expect(requests).toContain(
          `${FAMILY} Original $60 on Day 5, Sat Dec 5 Proposed $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026 Agreed $40 on Day 5, Sat Dec 5; $20 on Tue Dec 15, 2026 In effect ${EFFECT_PART} Status [AGREED TO SOMETHING DIFFERENT]`,
        )
        expect(requests).not.toContain(ZERO_IN_EFFECT)
        const gap = await flat(section(page, 'firstGap'))
        expect(gap).toContain(`Owed after the plan ends ${FAMILY} $20 on Tue Dec 15, 2026`)
        const days = await sheetDays(page)
        expect([days[5], days[7], days[13], days[14]]).toEqual(['$73', '$53', `${MINUS}$7 short`, `${MINUS}$17 short`])
        const lines = section(page, 'returnBlock')
        await expect(lines.locator('tr[data-sheet-row]').nth(11)).toContainText(`12${FAMILY}`)
        await expect(lines.locator('tr[data-sheet-row]').nth(11)).toContainText('$60; One day: Day 5, Sat Dec 5')
        await expect(lines.locator('tr[data-sheet-row]').nth(12)).toContainText(`13Request for line 12, ${FAMILY}`)
        await expect(lines.locator('tr[data-sheet-row]').nth(12)).toContainText(LINE_13_PART)
        await expect(lines).toContainText('None used on this sheet')
        await expect(page.locator('[data-sheet-footer]')).toHaveText(WEEK_FOOTER)
        // The default boxes: the cap of 5 of this row. The owner's answer of 2026-12-08 names K1, K2 and D13 with the resume code
        // ticked and not D12, so the count with the code ticked is recorded and not asserted (a question for the owner).
        const pdf = await pdfOf(page, `dana-week-sheet-agreed-20${suffix}.pdf`)
        if (pdf !== null) {
          recordPages(pdf, `dana-week-sheet-agreed-20${suffix}.pdf`)
          expect(pdf.count).toBeLessThanOrEqual(5)
          expectPaper(pdf, { fictional: false, versions: null })
        }
        await expectSheetFigures(page, pdf, CHECK_PART)
        expect(await printCalls(page)).toBe(1)
        await tickBox(page, 'Code to continue later', true)
        const withCode = await pdfOf(page, `dana-week-sheet-agreed-20-code${suffix}.pdf`)
        if (withCode !== null) {
          recordPages(withCode, `dana-week-sheet-agreed-20-code${suffix}.pdf`)
          expectPaper(withCode, { fictional: false, versions: null })
        }
        await expectSheetFigures(page, withCode, CHECK_PART, { square: true })
        await tickBox(page, 'Code to continue later', false)
      })

      await guard.step('D13 the same sheet, agreed in full', async () => {
        await backToPicture(page)
        await openRequest(page, FAMILY)
        await chooseAnswer(page, 'They agreed to what I asked')
        await saveWithoutPrinting(page)
        await backToPicture(page)
        await expectPicture(page, DANA_FULL)
        await press(page, 'My week sheet')
        await arrived(page, WEEK, WEEK)
        await expect(
          page
            .getByRole('group', { name: 'What prints on my sheet' })
            .getByRole('checkbox', { name: REQUESTS_BOX, exact: true }),
        ).toBeChecked()
        await expect(page.getByText(CHECK_FULL, { exact: true })).toBeVisible()
        const requests = await flat(section(page, 'requests'))
        expect(requests).not.toContain('Agreed $')
        expect(requests).toContain(`In effect ${EFFECT_FULL} Status [AGREED IN FULL]`)
        expect(requests).toContain(ZERO_IN_EFFECT)
        expect(requests).toContain(CLOSING)
        const days = await sheetDays(page)
        expect([days[5], days[7], days[14]]).toEqual(['$90', '$70', '$0'])
        const gap = await flat(section(page, 'firstGap'))
        expect(gap).toContain('End of plan, Day 14, Mon Dec 14 $0')
        expect(gap).toContain('Gap through Day 14, Mon Dec 14 $0')
        expect(gap).toContain(`First short day ${NONE_INSIDE}`)
        expect(gap).toContain(`Owed after the plan ends ${FAMILY} $37 on Tue Dec 15, 2026`)
        await expect(section(page, 'returnBlock').locator('tr[data-sheet-row]').nth(12)).toContainText(LINE_13_FULL)
        await expect(section(page, 'returnBlock')).toContainText('None used on this sheet')
        await expect(page.locator('[data-sheet-footer]')).toHaveText(WEEK_FOOTER)
        await expect(page.locator('[data-sheet-strip]')).not.toContainText('FICTIONAL')
        // The boxes as the app starts them: a session with a request starts with the resume code unticked, to hold the owner's
        // page caps of 2026-12-08 (D13 is 6 pages without the code). On 2026-12-09 the owner accepted 7 pages for D13 with the
        // resume code ticked.
        const pdf = await pdfOf(page, `dana-week-sheet-agreed-37${suffix}.pdf`)
        if (pdf !== null) {
          recordPages(pdf, `dana-week-sheet-agreed-37${suffix}.pdf`)
          expect(pdf.count).toBeLessThanOrEqual(6)
          expectPaper(pdf, { fictional: false, versions: null })
        }
        await expectSheetFigures(page, pdf, CHECK_FULL)
        // One picture, named for the paper's width: both sizes would write the same file.
        if (size.width === 360) await shotOfPrintMedia(page, 'week-sheet-print-816.png')
        await tickBox(page, 'Code to continue later', true)
        const withCode = await pdfOf(page, `dana-week-sheet-agreed-37-code${suffix}.pdf`)
        if (withCode !== null) {
          recordPages(withCode, `dana-week-sheet-agreed-37-code${suffix}.pdf`)
          expect(withCode.count).toBeLessThanOrEqual(7)
          expectPaper(withCode, { fictional: false, versions: null })
        }
        await expectSheetFigures(page, withCode, CHECK_FULL, { square: true })
        await tickBox(page, 'Code to continue later', false)
        await a11y.check('week-sheet/filled')
      })

      await guard.step('D14 print the week sheet, copy it by hand, and the dates are fixed', async () => {
        await press(page, 'Print this sheet')
        expect(await printCalls(page)).toBe(2)
        await expect(page.getByText(AFTER_PRINT_WEEK, { exact: true })).toBeVisible()
        await a11y.check('week-sheet/after-print')
        // P6: the copy-by-hand view holds the return block and the Check line, and none of the other headings.
        await press(page, 'Copy by hand instead')
        await arrived(page, 'Copy by hand', 'Copy by hand')
        const copy = await flat(page.locator('main'))
        expect(copy).toContain(`13. Request for line 12, ${FAMILY}: ${LINE_13_FULL}`)
        expect(copy).toContain(`Check: ${CHECK_FULL}`)
        expect(copy).toContain('Source versions: None used on this sheet')
        for (const absent of ['Requests ', 'Assets ', 'Notes by hand', 'What this does to my plan'])
          expect(copy).not.toContain(absent)
        await press(page, 'Back to the sheet')
        await expect(heading(page, WEEK)).toBeFocused()
        await press(page, 'Back to start')
        await arrived(page, 'What do you need today?', 'Start')
        await press(page, 'Work on my money')
        await arrived(page, ENTER, ENTER)
        await expect(page.getByText(FIXED, { exact: true })).toBeVisible()
        await expect(page.getByLabel(DAY_ONE_FIELD, { exact: true })).toHaveCount(0)
        await a11y.check('enter/after-print')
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
        await press(page, 'Review my money picture')
        await arrived(page, PICTURE, PICTURE)
        await expect(endRow(page)).toContainText(`${MINUS}$30 short`)
        await expect(page.locator('[data-lead]')).toContainText(`Sat Dec 12Day 12, ${MINUS}$10 short`)
        await expectDays(page, {
          'Day 8, Tue Dec 8': '$70',
          'Day 9, Wed Dec 9': '$20',
          'Day 11, Fri Dec 11': '$0',
          'Day 13, Sun Dec 13': `${MINUS}$20 short`,
          'Day 14, Mon Dec 14': `${MINUS}$30 short`,
        })
        await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$150')
        await expect(page.getByText('Card', { exact: true }).locator('..').first()).toContainText('No card')
        await expect(page.getByRole('region', { name: 'Ask to move or split a payment', exact: true })).toHaveCount(0)
        await a11y.check('picture/filled')
      })

      await guard.step('R2 open Ask about my card bill from Start with Renee bill prefilled', async () => {
        await press(page, 'Back to start')
        await arrived(page, 'What do you need today?', 'Start')
        await openCardBillScreen(page)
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
        await expect(page.getByLabel('Day it is due', { exact: true })).toHaveValue('day:2026-12-09')
        await expect(
          page
            .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
            .getByRole('radio', { name: 'Cash only', exact: true }),
        ).toBeChecked()
        await expect(page.getByRole('button', { name: 'Keep this bill', exact: true })).toBeVisible()
      })

      await guard.step('R3 keep this bill to enter request state', async () => {
        await keepCardBill(page)
        await expect(page.getByText(CARD_BILL_LABEL, { exact: true })).toBeVisible()
        await expect(page.getByText('Minimum payment due: $40', { exact: true })).toBeVisible()
        await expect(page.getByText('Due: Day 9, Wed Dec 9', { exact: true })).toBeVisible()
        await expect(page.getByRole('radio', { name: STATUS_DRAFTED, exact: true })).toBeChecked()
        await expect(page.getByRole('heading', { level: 2, name: 'An offer is not effective relief' })).toBeVisible()
        await expect(page.getByText(CARD_DEBT_OWED, { exact: true })).toBeVisible()
        const effect = page.getByRole('region', { name: 'What this does to my money picture', exact: true })
        await expect(effect).toContainText('With the original minimum')
        await expect(effect).toContainText(`${MINUS}$30 short`)
        await expect(effect).toContainText(`First short day: Day 12, Sat Dec 12, ${MINUS}$10 short`)
        await expect(effect).not.toContainText('If the issuer confirms my proposed payment')
        await a11y.check('card-bill/filled')
      })

      await guard.step('R4 propose $15 and mark pending; picture stays original', async () => {
        await amountOf(page, 'Payment I will ask for').fill('15')
        await chooseCardStatus(page, STATUS_PENDING)
        await keepCardAnswers(page)
        const effect = page.getByRole('region', { name: 'What this does to my money picture', exact: true })
        await expect(effect).toContainText('With the original minimum')
        await expect(effect).toContainText(`${MINUS}$30 short`)
        await expect(effect).toContainText(`First short day: Day 12, Sat Dec 12, ${MINUS}$10 short`)
        await expect(effect).toContainText('If the issuer confirms my proposed payment')
        await expect(effect).toContainText(`${MINUS}$5 short`)
        await expect(effect).toContainText(`First short day: Day 14, Mon Dec 14, ${MINUS}$5 short`)
        await expect(page.getByText(CARD_ZERO_LINE, { exact: true })).toHaveCount(0)
        await showPictureFromCardBill(page)
        await expect(endRow(page)).toContainText(`${MINUS}$30 short`)
        await expect(page.locator('[data-lead]')).toContainText(`Sat Dec 12Day 12, ${MINUS}$10 short`)
        await expectDays(page, { 'Day 9, Wed Dec 9': '$20' })
      })

      await guard.step('R5 My week sheet while pending', async () => {
        await openWeek(page)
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
        await arrived(page, 'What do you need today?', 'Start')
        await openCardBillScreen(page)
        await expect(page.getByRole('radio', { name: STATUS_PENDING, exact: true })).toBeChecked()
        await press(page, 'Print questions and terms')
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
        await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
        await showPictureFromCardBill(page)
        await press(page, 'Change my money and costs')
        await arrived(page, ENTER, ENTER)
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
        await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
        await confirmCardDay9(page)
        const effect = page.getByRole('region', { name: 'What this does to my money picture', exact: true })
        await expect(effect).toContainText('With the confirmed payment')
        await expect(effect).toContainText(`${MINUS}$5 short`)
        await expect(effect).toContainText(`First short day: Day 14, Mon Dec 14, ${MINUS}$5 short`)
        await expect(effect).not.toContainText('With the original minimum')
        await expect(page.getByText(CARD_DEBT_OWED, { exact: true })).toBeVisible()
        await showPictureFromCardBill(page)
        await expect(endRow(page)).toContainText(`${MINUS}$5 short`)
        await expect(page.locator('[data-lead]')).toContainText(`Mon Dec 14Day 14, ${MINUS}$5 short`)
        await expectDays(page, {
          'Day 9, Wed Dec 9': '$45',
          'Day 11, Fri Dec 11': '$25',
          'Day 13, Sun Dec 13': '$5',
          'Day 14, Mon Dec 14': `${MINUS}$5 short`,
        })
        await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$150')
      })

      await guard.step('R8 refuse then confirm again without retyping; stored terms return', async () => {
        await press(page, 'Back to start')
        await arrived(page, 'What do you need today?', 'Start')
        await openCardBillScreen(page)
        await chooseCardStatus(page, STATUS_REFUSED)
        await keepCardAnswers(page)
        await expect(page.getByText(CARD_FOOD_HELP, { exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Start food assistance', exact: true })).toBeVisible()
        await showPictureFromCardBill(page)
        await expect(endRow(page)).toContainText(`${MINUS}$30 short`)
        await expectDays(page, { 'Day 9, Wed Dec 9': '$20' })

        await press(page, 'Back to start')
        await arrived(page, 'What do you need today?', 'Start')
        await openCardBillScreen(page)
        await chooseCardStatus(page, STATUS_CONFIRMED)
        await expect(amountOf(page, 'Confirmed payment')).toHaveValue('$15')
        await expect(page.getByLabel('Starting on', { exact: true })).toHaveValue('day:2026-12-09')
        await expect(page.getByLabel('Through', { exact: true })).toHaveValue('day:2026-12-09')
        await keepCardAnswers(page)
        await showPictureFromCardBill(page)
        await expect(endRow(page)).toContainText(`${MINUS}$5 short`)
        await expectDays(page, { 'Day 9, Wed Dec 9': '$45' })
      })

      await guard.step('R9 My week sheet while confirmed', async () => {
        await openWeek(page)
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
        // P6: record any difference between printed sheet's and copy view's Source versions rows for the owner.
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
// The Both leg, rows B1 to B7, at 360 by 740.
// ---------------------------------------------------------------------------------------------------------------------

test.describe('Both leg at 360 by 740', () => {
  test.use({ viewport: SIZES[0] })

  test('B1 to B7 one person with a household payment and a card minimum asks about both and sees the effects add up (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)

    await guard.step('B1 type Both and review the picture', async () => {
      await openStart(page)
      await reviewTyped(page, typeBoth, entryCounter())
      await press(page, 'Review my money picture')
      await arrived(page, PICTURE, PICTURE)
      await expect(endRow(page)).toContainText(`${MINUS}$40 short`)
      await expect(page.locator('[data-lead]')).toContainText(`Fri Dec 11Day 11, ${MINUS}$10 short`)
      await expectDays(page, {
        'Day 5, Sat Dec 5': '$90',
        'Day 9, Wed Dec 9': '$10',
        'Day 10, Thu Dec 10': '$0',
      })
      const asks = page.getByRole('region', { name: 'Ask to move or split a payment', exact: true })
      await expect(asks.getByRole('button')).toHaveCount(1)
      await expect(asks.getByRole('button', { name: `Prepare a request for ${FAMILY}`, exact: true })).toBeVisible()
      await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$200')
    })

    await guard.step('B2 the household payment is agreed in full', async () => {
      await openRequest(page, FAMILY)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await chooseAnswer(page, 'They agreed to what I asked')
      await saveWithoutPrinting(page)
      await backToPicture(page)
      await expect(endRow(page)).toContainText(`${MINUS}$3 short`)
      await expect(page.locator('[data-lead]')).toContainText(`Mon Dec 14Day 14, ${MINUS}$3 short`)
      await expectDays(page, {
        'Day 5, Sat Dec 5': '$127',
        'Day 9, Wed Dec 9': '$47',
        'Day 13, Sun Dec 13': '$7',
      })
      await expect(
        page.getByText(`${FAMILY}: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.`, { exact: true }),
      ).toBeVisible()
      await expect(page.getByText(`${FAMILY} [AGREED IN FULL]`, { exact: true })).toBeVisible()
    })

    await guard.step(
      'B3 open Ask about a card bill; skips held voluntary cost, pending computes on top of timing',
      async () => {
        await press(page, 'Back to start')
        await arrived(page, 'What do you need today?', 'Start')
        await openCardBillScreen(page)
        await expect(
          page
            .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
            .getByRole('radio', { name: CARD_BILL_LABEL, exact: true }),
        ).toBeChecked()
        await expect(amountOf(page, 'Minimum payment due')).toHaveValue('$40')
        await keepCardBill(page)
        await amountOf(page, 'Payment I will ask for').fill('15')
        await chooseCardStatus(page, STATUS_PENDING)
        await keepCardAnswers(page)
        const effect = page.getByRole('region', { name: 'What this does to my money picture', exact: true })
        await expect(effect).toContainText('With the original minimum')
        await expect(effect).toContainText(`${MINUS}$3 short`)
        await expect(effect).toContainText(`First short day: Day 14, Mon Dec 14, ${MINUS}$3 short`)
        await expect(effect).toContainText('If the issuer confirms my proposed payment')
        await expect(effect).toContainText('$22')
        await expect(effect).toContainText(`First short day: ${NONE_INSIDE}`)
        await expect(page.getByText(CARD_ZERO_LINE, { exact: true })).toHaveCount(0)
      },
    )

    await guard.step('B4 confirm $15 for Day 9; both effects add up to $22 with no short day', async () => {
      await confirmCardDay9(page)
      await showPictureFromCardBill(page)
      await expect(endRow(page)).toContainText('$22')
      await expect(page.getByText(NO_SHORT_DAY, { exact: true })).toBeVisible()
      await expectDays(page, {
        'Day 5, Sat Dec 5': '$127',
        'Day 9, Wed Dec 9': '$72',
        'Day 12, Sat Dec 12': '$42',
        'Day 14, Mon Dec 14': '$22',
      })
      await expect(
        page.getByText(`${FAMILY}: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.`, { exact: true }),
      ).toBeVisible()
      await expect(page.getByText(ZERO_IN_EFFECT, { exact: true })).toHaveCount(0)
      await expect(page.getByText(CARD_ZERO_LINE, { exact: true })).toHaveCount(0)
      await expect(page.getByText(`${FAMILY} [AGREED IN FULL]`, { exact: true })).toBeVisible()
      await expect(page.getByRole('region', { name: 'Ask to move or split a payment', exact: true })).not.toContainText(
        CARD_BILL_LABEL,
      )
    })

    await guard.step('B5 and B6 the week sheet with both requests in effect', async () => {
      await openWeek(page)
      expect(await sectionHeadings(page)).toEqual([
        WEEK,
        'Assets',
        'Costs and calendar',
        'First gap and payment limits',
        'Requests',
        'To continue on the website',
        'Notes by hand',
      ])
      expect((await boxLabels(page)).filter((label) => label === REQUESTS_BOX)).toHaveLength(1)
      const checkBoth = check('$22', NONE_INSIDE)
      await expect(page.getByText(checkBoth, { exact: true })).toBeVisible()
      const numbers = section(page, 'returnBlock').locator('tr[data-sheet-row] > td:first-child')
      await expect(numbers).toHaveText(Array.from({ length: 13 }, (_, index) => String(index + 1)))
      const rows = section(page, 'returnBlock').locator('tr[data-sheet-row]')
      await expect(rows.nth(8)).toContainText('Essentials')
      await expect(rows.nth(9)).toContainText(FAMILY)
      await expect(rows.nth(10)).toContainText(CARD_BILL_LABEL)
      await expect(rows.nth(11)).toContainText(`Request for line 10, ${FAMILY}`)
      await expect(rows.nth(12)).toContainText(`Card bill request for line 11, ${CARD_BILL_LABEL}`)
      await expect(rows.nth(12)).toContainText(CARD_CONFIRMED_RETURN)
      await expect(page.locator('[data-sheet-footer]')).toHaveText(CARD_REQUEST_FOOTER)

      // B6: timing block, closing line once BEFORE card bill blocks, then card bill blocks.
      const requestsText = await flat(section(page, 'requests'))
      const familyAt = requestsText.indexOf(FAMILY)
      const closingAt = requestsText.indexOf(CLOSING)
      const cardAt = requestsText.indexOf('Card bill request')
      expect(familyAt).toBeGreaterThanOrEqual(0)
      expect(closingAt).toBeGreaterThan(familyAt)
      expect(cardAt).toBeGreaterThan(closingAt)
      expect(requestsText.split(CLOSING)).toHaveLength(2)
      for (const part of [
        `${FAMILY} Original $60 on Day 5, Sat Dec 5 Proposed $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026 In effect ${EFFECT_FULL} Status [AGREED IN FULL]`,
        'Status [CONFIRMED]',
        `Bill ${CARD_BILL_LABEL}`,
        'Minimum due $40',
        'Due on Day 9, Wed Dec 9',
        'Proposed payment $15',
        'Confirmed payment $15',
        'Confirmed from Day 9, Wed Dec 9',
        'Confirmed through Day 9, Wed Dec 9',
        "Confirmed on I don't know",
        CARD_DEBT_OWED,
        `With the confirmed payment End of plan, Day 14, Mon Dec 14 $22 First short day ${NONE_INSIDE}`,
      ])
        expect(requestsText).toContain(part)
      expect(requestsText).not.toContain(ZERO_IN_EFFECT)
      expect(requestsText).not.toContain(CARD_ZERO_LINE)
      expect(requestsText.split(CARD_DEBT_OWED)).toHaveLength(2)

      const pdf = await pdfOf(page, 'both-week-sheet.pdf')
      if (pdf !== null) {
        test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'both-week-sheet.pdf: 6' })
        recordPages(pdf, 'both-week-sheet.pdf')
        expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
      }
      await expectSheetFigures(page, pdf, checkBoth)
      await a11y.check('week-sheet/filled')
    })

    await guard.step(
      'B7 both the household payment and the card bill are locked, Essentials stays unlocked',
      async () => {
        await backToPicture(page)
        await press(page, 'Change my money and costs')
        await arrived(page, ENTER, ENTER)
        await expect(page.getByText(LOCKED, { exact: true })).toHaveCount(1)
        await expect(page.getByText(CARD_LOCKED, { exact: true })).toHaveCount(1)
        await expect(page.getByRole('button', { name: `Change ${FAMILY}`, exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: `Open my request for ${FAMILY}`, exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: `Remove ${FAMILY}`, exact: true })).toHaveCount(0)
        await expect(page.getByRole('button', { name: `Change ${CARD_BILL_LABEL}`, exact: true })).toBeVisible()
        await expect(
          page.getByRole('button', { name: `Open Ask about my card bill for ${CARD_BILL_LABEL}`, exact: true }),
        ).toBeVisible()
        await expect(page.getByRole('button', { name: `Remove ${CARD_BILL_LABEL}`, exact: true })).toHaveCount(0)
        await expect(page.getByRole('button', { name: 'Change Essentials', exact: true })).toBeVisible()
        await expect(page.getByRole('button', { name: 'Remove Essentials', exact: true })).toBeVisible()

        const lockedFamily = await expectLockedControlsAbsent(page, FAMILY, `Open my request for ${FAMILY}`)
        await lockedFamily.getByRole('button', { name: `Open my request for ${FAMILY}`, exact: true }).click()
        await arrived(page, 'Prepare my request', 'Prepare my request')
        await expect(page.getByText('Original: $60 due Day 5, Sat Dec 5.', { exact: false })).toBeVisible()
        await page.goBack()
        await arrived(page, ENTER, ENTER)

        const lockedCard = await expectLockedControlsAbsent(
          page,
          CARD_BILL_LABEL,
          `Open Ask about my card bill for ${CARD_BILL_LABEL}`,
        )
        await lockedCard
          .getByRole('button', { name: `Open Ask about my card bill for ${CARD_BILL_LABEL}`, exact: true })
          .click()
        await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
        await expect(page.getByRole('radio', { name: STATUS_CONFIRMED, exact: true })).toBeChecked()
        await page.goBack()
        await arrived(page, ENTER, ENTER)
        await a11y.check('enter/filled')
      },
    )
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Page caps, rows K1 to K8, in Chromium only (PDFs skipped in WebKit). K1 (5), K2 (6) and K6 (5) assert approved caps.
// K3 (sum 6), K4 (sum 8), K5 (sum 9), K7 (sum 6) and K8 (sum 10) measure combined sections with no cap asserted.
// ---------------------------------------------------------------------------------------------------------------------

/** The Dana example with the timing request agreed in full, left on the money picture. */
async function loadDanaAgreed(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await arrived(page, PICTURE, PICTURE)
  await openRequest(page, FAMILY)
  await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
  await chooseAnswer(page, 'They agreed to what I asked')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await expect(endRow(page)).toContainText('$0')
}

/** From Start: the food route to the San Mateo County CalFresh card, where the outside links are. */
async function openSanMateo(page: Page): Promise<void> {
  await press(page, 'Start food assistance')
  await page.getByRole('button', { name: /^California/ }).click()
  await expect(heading(page, 'Start food assistance')).toBeFocused()
  await page.getByLabel('Choose my county instead', { exact: true }).selectOption({ label: 'San Mateo County' })
  await expect(page.getByRole('heading', { level: 2, name: 'CalFresh, San Mateo County' })).toBeVisible()
}

async function openWeek(page: Page): Promise<void> {
  await press(page, 'My week sheet')
  await arrived(page, WEEK, WEEK)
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

  test('K1 to K5 the Dana example with requests, records and guide boxes (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await guard.step('K1 the request box unticked, the default boxes', async () => {
      await loadDanaAgreed(page)
      await openWeek(page)
      await tickBox(page, REQUESTS_BOX, false)
      await expect(page.locator('[data-sheet-strip]')).toHaveText(`${name} · My week sheet · FICTIONAL`)
      expect(await sectionHeadings(page)).not.toContain('Requests')
      const pdf = await pdfOf(page, 'cap-k1.pdf')
      if (pdf !== null) {
        recordPages(pdf, 'cap-k1.pdf')
        expect(pdf.count).toBeLessThanOrEqual(5)
        expectPaper(pdf, { fictional: true, versions: null })
      }
      await expectSheetFigures(page, pdf, CHECK_FULL)
      await a11y.check('week-sheet/fictional')
    })

    await guard.step('K2 the request box ticked', async () => {
      await tickBox(page, REQUESTS_BOX, true)
      expect(await sectionHeadings(page)).toContain('Requests')
      const pdf = await pdfOf(page, 'cap-k2.pdf')
      if (pdf !== null) {
        recordPages(pdf, 'cap-k2.pdf')
        expect(pdf.count).toBeLessThanOrEqual(6)
        expectPaper(pdf, { fictional: true, versions: null })
      }
      await expectSheetFigures(page, pdf, CHECK_FULL)
    })

    await guard.step('K4 K2 with both guide boxes ticked and no action summaries', async () => {
      await tickBox(page, GUIDE_BALANCE_BOX, true)
      await tickBox(page, GUIDE_BANK_BOX, true)
      const pdf = await pdfOf(page, 'cap-k4.pdf')
      if (pdf !== null) {
        test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k4.pdf: 8' })
        recordPages(pdf, 'cap-k4.pdf')
        expectPaper(pdf, { fictional: true, versions: 'Versions:card-guidev1' })
      }
      await expectSheetFigures(page, pdf, CHECK_FULL)
      await tickBox(page, GUIDE_BALANCE_BOX, false)
      await tickBox(page, GUIDE_BANK_BOX, false)
    })

    await guard.step('K3 K2 with the two records, action summaries and both records ticked', async () => {
      await backToPicture(page)
      await addTwoRecords(page)
      await openWeek(page)
      await tickBothRecords(page)
      const pdf = await pdfOf(page, 'cap-k3.pdf')
      if (pdf !== null) {
        test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k3.pdf: 6' })
        recordPages(pdf, 'cap-k3.pdf')
        expectPaper(pdf, { fictional: true, versions: 'Versions:californiav2' })
      }
      await expectSheetFigures(page, pdf, CHECK_FULL)
      // P6: compare printed sheet and copy view Source versions rows.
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

    await guard.step('K5 K2 with action summaries, both records and both guide boxes ticked', async () => {
      await tickBox(page, GUIDE_BALANCE_BOX, true)
      await tickBox(page, GUIDE_BANK_BOX, true)
      const pdf = await pdfOf(page, 'cap-k5.pdf')
      if (pdf !== null) {
        test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k5.pdf: 9' })
        recordPages(pdf, 'cap-k5.pdf')
        expectPaper(pdf, { fictional: true, versions: 'Versions:card-guidev1,californiav2' })
      }
      await expectSheetFigures(page, pdf, CHECK_FULL)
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
      await press(page, 'Try a fictional example')
      await press(page, "Load Renee's example")
      await arrived(page, PICTURE, PICTURE)
      await press(page, 'Back to start')
      await openCardBillScreen(page)
      await keepCardBill(page)
      await amountOf(page, 'Payment I will ask for').fill('15')
      await chooseCardStatus(page, STATUS_PENDING)
      await keepCardAnswers(page)
      await showPictureFromCardBill(page)
      await openWeek(page)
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

  test('K7 and K8 the Both person with both requests, then with records and both guide boxes ticked (PDF checks run in Chromium only, WebKit has no page.pdf)', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    const checkBoth = check('$22', NONE_INSIDE)
    await guard.step('K7 Both person with both requests confirmed/agreed', async () => {
      await openStart(page)
      await reviewTyped(page, typeBoth, entryCounter())
      await press(page, 'Review my money picture')
      await arrived(page, PICTURE, PICTURE)
      await openRequest(page, FAMILY)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await chooseAnswer(page, 'They agreed to what I asked')
      await saveWithoutPrinting(page)
      await backToPicture(page)
      await press(page, 'Back to start')
      await openCardBillScreen(page)
      await keepCardBill(page)
      await amountOf(page, 'Payment I will ask for').fill('15')
      await confirmCardDay9(page)
      await showPictureFromCardBill(page)
      await openWeek(page)
      const pdf = await pdfOf(page, 'cap-k7.pdf')
      if (pdf !== null) {
        test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k7.pdf: 6' })
        recordPages(pdf, 'cap-k7.pdf')
        expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1' })
      }
      await expectSheetFigures(page, pdf, checkBoth)
    })

    await guard.step('K8 K7 with two records, action summaries and both guide boxes ticked', async () => {
      await backToPicture(page)
      await addTwoRecords(page)
      await openWeek(page)
      await tickBothRecords(page)
      await tickBox(page, GUIDE_BALANCE_BOX, true)
      await tickBox(page, GUIDE_BANK_BOX, true)
      const pdf = await pdfOf(page, 'cap-k8.pdf')
      if (pdf !== null) {
        test.info().annotations.push({ type: 'sum-of-approved-caps', description: 'cap-k8.pdf: 10' })
        recordPages(pdf, 'cap-k8.pdf')
        expectPaper(pdf, { fictional: false, versions: 'Versions:hardship-requestv1,card-guidev1,californiav2' })
      }
      await expectSheetFigures(page, pdf, checkBoth)
      await a11y.check('week-sheet/filled')
    })
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Combined states in the browser, rows N1 to N9, at 360.
// ---------------------------------------------------------------------------------------------------------------------

test.describe('Combined states at 360 by 740', () => {
  test.use({ viewport: SIZES[0] })

  test('N1 and N2 held costId across Back and Forward: request screen falls back to Start for non-voluntary cost, card bill keeps its bill', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    a11y.notApplicable('N1 and N2 repeat screens checked in the Both and Renee legs')
    await guard.step(
      'N1 setup Both with both requests saved, navigate to card bill, then Back three times',
      async () => {
        await openStart(page)
        await reviewTyped(page, typeBoth, entryCounter())
        await press(page, 'Review my money picture')
        await arrived(page, PICTURE, PICTURE)
        await openRequest(page, FAMILY)
        await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
        await chooseAnswer(page, 'They agreed to what I asked')
        await saveWithoutPrinting(page)
        await backToPicture(page)
        await press(page, 'Back to start')
        await openCardBillScreen(page)
        await keepCardBill(page)
        await amountOf(page, 'Payment I will ask for').fill('15')
        await confirmCardDay9(page)
        await showPictureFromCardBill(page)

        // History from here: picture -> request -> picture -> entry -> card bill.
        await openRequest(page, FAMILY)
        await backToPicture(page)
        await press(page, 'Change my money and costs')
        await arrived(page, ENTER, ENTER)
        await press(page, `Open Ask about my card bill for ${CARD_BILL_LABEL}`)
        await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)

        await page.goBack()
        await arrived(page, ENTER, ENTER)
        await page.goBack()
        await arrived(page, PICTURE, PICTURE)
        // Third Back would open request, but held costId is Credit card minimum -> Start opens with session kept.
        await page.goBack()
        await arrived(page, 'What do you need today?', 'Start')
        await expect(page.getByRole('button', { name: 'Back to my money picture', exact: true })).toBeVisible()
        // Forward then Back never shows request for the wrong cost.
        await page.goForward()
        await arrived(page, PICTURE, PICTURE)
        await page.goBack()
        await arrived(page, 'What do you need today?', 'Start')
      },
    )

    await guard.step(
      'N2 held costId is Family contribution, Back to card bill still shows Credit card minimum request',
      async () => {
        await press(page, 'Back to my money picture')
        await arrived(page, PICTURE, PICTURE)
        await press(page, 'Change my money and costs')
        await arrived(page, ENTER, ENTER)
        await press(page, `Open Ask about my card bill for ${CARD_BILL_LABEL}`)
        await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
        await press(page, 'Back to start')
        await arrived(page, 'What do you need today?', 'Start')
        await press(page, 'Back to my money picture')
        await arrived(page, PICTURE, PICTURE)
        await openRequest(page, FAMILY)

        // History: entry -> card bill -> start -> picture -> request. Three Backs land on card bill.
        await page.goBack()
        await arrived(page, PICTURE, PICTURE)
        await page.goBack()
        await arrived(page, 'What do you need today?', 'Start')
        await page.goBack()
        await arrived(page, CARD_BILL_TITLE, CARD_BILL_TITLE)
        await expect(page.getByText(CARD_BILL_LABEL, { exact: true })).toBeVisible()
        await expect(page.getByRole('radio', { name: STATUS_CONFIRMED, exact: true })).toBeChecked()
        await expect(page.locator('main')).not.toContainText(FAMILY)
      },
    )
  })

  test('N3 and N4 Clear my work, pagehide and restoring pageshow empty request wording, card bill wording and guide question', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)

    const typeThreeDrafts = async (): Promise<void> => {
      await openRequest(page, FAMILY)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await wording(page).fill('Words typed by the test')
      await backToPicture(page)
      await press(page, 'Back to start')
      await openCardBillScreen(page)
      await page
        .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
        .getByRole('radio', { name: CARD_BILL_LABEL, exact: true })
        .check()
      await page
        .getByRole('radiogroup', { name: 'Who the bill is from', exact: true })
        .getByRole('radio', { name: "The card's issuer", exact: true })
        .check()
      await amountOf(page, 'Minimum payment due').fill('40')
      await page.getByLabel('Day it is due', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
      await page
        .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
        .getByRole('radio', { name: 'Cash only', exact: true })
        .check()
      await keepCardBill(page)
      await page.getByLabel('What I will say or write', { exact: true }).fill('Card words typed by the test')
      await press(page, 'Back to start')
      await press(page, 'Check release-card terms')
      await arrived(page, CARD_GUIDE_TITLE, CARD_GUIDE_TITLE)
      await page.getByLabel('My question for my card company', { exact: true }).fill('Question typed by the test')
    }

    const expectAllThreeReset = async (): Promise<void> => {
      await press(page, 'Try a fictional example')
      await press(page, "Load Dana's example")
      await arrived(page, PICTURE, PICTURE)
      await openRequest(page, FAMILY)
      await expect(
        page.getByRole('radiogroup', { name: 'Who I am asking', exact: true }).getByRole('radio', { checked: true }),
      ).toHaveCount(0)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await expect(wording(page)).toHaveValue(SUGGESTED)
      await expect(page.getByText('Words typed by the test')).toHaveCount(0)
      await backToPicture(page)
      await press(page, 'Back to start')
      await openCardBillScreen(page)
      await expect(
        page
          .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
          .getByRole('radio', { checked: true }),
      ).toHaveCount(0)
      await page
        .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
        .getByRole('radio', { name: CARD_BILL_LABEL, exact: true })
        .check()
      await page
        .getByRole('radiogroup', { name: 'Who the bill is from', exact: true })
        .getByRole('radio', { name: "The card's issuer", exact: true })
        .check()
      await amountOf(page, 'Minimum payment due').fill('40')
      await page.getByLabel('Day it is due', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
      await page
        .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
        .getByRole('radio', { name: 'Cash only', exact: true })
        .check()
      await keepCardBill(page)
      await expect(page.getByLabel('What I will say or write', { exact: true })).toHaveValue(
        /I am contacting you about my credit card account\./,
      )
      await expect(page.getByLabel('What I will say or write', { exact: true })).not.toHaveValue(
        'Card words typed by the test',
      )
      await press(page, 'Back to start')
      await press(page, 'Check release-card terms')
      await arrived(page, CARD_GUIDE_TITLE, CARD_GUIDE_TITLE)
      await expect(page.getByLabel('My question for my card company', { exact: true })).toHaveValue(
        DEFAULT_GUIDE_QUESTION,
      )
    }

    await guard.step('N3 typed wording across request, card bill and guide is gone after Clear my work', async () => {
      await openStart(page)
      await press(page, 'Try a fictional example')
      await press(page, "Load Dana's example")
      await arrived(page, PICTURE, PICTURE)
      await typeThreeDrafts()
      await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
      await expect(heading(page, 'Clear my work')).toBeFocused()
      await expect(page.getByRole('button', { name: 'Clear my work now', exact: true })).toBeVisible()
      await a11y.check('clear/filled')
      await press(page, 'Clear my work now')
      await press(page, 'Back to start')
      await expectAllThreeReset()
    })

    await guard.step('N4 a pagehide and a restoring pageshow empty the session and all three holders', async () => {
      await press(page, 'Back to start')
      await press(page, 'Back to my money picture')
      await arrived(page, PICTURE, PICTURE)
      await openRequest(page, FAMILY)
      await wording(page).fill('Words typed by the test')
      await backToPicture(page)
      await press(page, 'Back to start')
      await openCardBillScreen(page)
      await page.getByLabel('What I will say or write', { exact: true }).fill('Card words typed by the test')
      await press(page, 'Back to start')
      await press(page, 'Check release-card terms')
      await page.getByLabel('My question for my card company', { exact: true }).fill('Question typed by the test')
      await page.evaluate(() => {
        window.dispatchEvent(new Event('pagehide'))
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      })
      await expect(heading(page, 'What do you need today?')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Back to my money picture', exact: true })).toHaveCount(0)
      await expectAllThreeReset()
    })
  })

  test('N5 the print-or-copy line comes before every outside link while a plan and balances are held (including card bill request), and on no screen without them (including card bill help)', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await guard.step(
      'N5 with a plan and balances, on the card bill request, money picture and food route',
      async () => {
        await openStart(page)
        await reviewTyped(page, typeBoth, entryCounter())
        await press(page, 'Review my money picture')
        await arrived(page, PICTURE, PICTURE)
        // Card bill request state with a plan: one outside link preceded by the line and button, which opens My week sheet.
        await press(page, 'Back to start')
        await openCardBillScreen(page)
        await keepCardBill(page)
        await expect(page.locator('main a')).toHaveCount(1)
        await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(1)
        await expect(page.getByRole('button', { name: 'Print or copy my work first', exact: true })).toHaveCount(1)
        await expect(page.locator('main a').first().locator('xpath=preceding-sibling::button[1]')).toHaveText(
          'Print or copy my work first',
        )
        await page.getByRole('button', { name: 'Print or copy my work first', exact: true }).first().click()
        await arrived(page, WEEK, WEEK)
        // The same plan on the food route: the line and button come before each outside link too.
        await press(page, 'Back to start')
        await openSanMateo(page)
        const foodLinks = await page.locator('main a').count()
        expect(foodLinks).toBeGreaterThan(0)
        await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(foodLinks)
        await expect(page.locator('main button', { hasText: 'Print or copy my work first' })).toHaveCount(foodLinks)
        await expect(page.locator('main a').first().locator('xpath=preceding-sibling::button[1]')).toHaveText(
          'Print or copy my work first',
        )
      },
    )

    await guard.step('N5 with no plan on card bill help state and food route, no line and no button', async () => {
      await page.locator('footer').getByRole('button', { name: 'Clear my work' }).click()
      await press(page, 'Clear my work now')
      await press(page, 'Back to start')
      await openCardBillScreen(page)
      await page
        .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
        .getByRole('radio', { name: 'Debt with a collector', exact: true })
        .check()
      await amountOf(page, 'Amount due').fill('10')
      await page
        .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
        .getByRole('radio', { name: 'Cash only', exact: true })
        .check()
      await keepCardBill(page)
      expect(await page.locator('main a').count()).toBeGreaterThan(0)
      await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Print or copy my work first', exact: true })).toHaveCount(0)
      await press(page, 'Back to start')
      await openSanMateo(page)
      expect(await page.locator('main a').count()).toBeGreaterThan(0)
      await expect(page.getByText(OUTSIDE_LINE, { exact: true })).toHaveCount(0)
      await expect(page.getByRole('button', { name: 'Print or copy my work first', exact: true })).toHaveCount(0)
      await a11y.check('food/outside-link')
    })
  })

  test('N6 a print that does nothing, or throws, keeps the session on the request sheet and on the week sheet', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await loadDanaAgreed(page)
    const nothingSaid = async (): Promise<void> => {
      const text = (await flat(page.locator('main'))).replace(AFTER_PRINT_REQUEST, '').replace(AFTER_PRINT_WEEK, '')
      expect(text).not.toMatch(/\b(was|been|were) (printed|sent|filed)\b/i)
      expect(text).not.toMatch(/\b(is|are) (sent|filed)\b/i)
    }
    for (const [label, throws] of [
      ['does nothing', false],
      ['throws', true],
    ] as const) {
      await guard.step(`N6 the request sheet, print ${label}`, async () => {
        await openRequest(page, FAMILY)
        await press(page, 'Print my request')
        await arrived(page, 'My request', SHEET_PREVIEW)
        await page.evaluate((fails) => {
          window.print = () => {
            if (fails) throw new Error('planted by test')
          }
        }, throws)
        await press(page, 'Print this sheet')
        await expect(page.getByText(AFTER_PRINT_REQUEST, { exact: true })).toBeVisible()
        await nothingSaid()
        await page.goBack()
        await expect(heading(page, 'Prepare my request')).toBeVisible()
        await backToPicture(page)
        await expectPicture(page, DANA_FULL)
      })
      await guard.step(`N6 the week sheet, print ${label}`, async () => {
        await openWeek(page)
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
        expect(copy).toContain(`13. Request for line 12, ${FAMILY}: ${LINE_13_FULL}`)
        await press(page, 'Back to the sheet')
        await press(page, 'Back to my money picture')
        await arrived(page, PICTURE, PICTURE)
        await expect(endRow(page)).toContainText('$0')
        await press(page, 'Change my money and costs')
        await arrived(page, ENTER, ENTER)
        await expect(page.getByText(FIXED, { exact: true })).toBeVisible()
        await press(page, 'Review my money picture')
        await arrived(page, PICTURE, PICTURE)
      })
    }
    a11y.notApplicable('N6 repeats screens that D6, D14 and the Dana leg check')
  })
})

test.describe('Combined states, the error screen, the held choice and a partial figure at 360 by 740', () => {
  test.use({ viewport: SIZES[0] })

  test('N7 the error screen shows the return values with the request line and the Check line', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await guard.step('N7 Dana with the request agreed in full, and a clock that throws', async () => {
      await openStart(page)
      await reviewTyped(page, typeDana, entryCounter())
      await press(page, 'Review my money picture')
      await arrived(page, PICTURE, PICTURE)
      await openRequest(page, FAMILY)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await chooseAnswer(page, 'They agreed to what I asked')
      await saveWithoutPrinting(page)
      await backToPicture(page)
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
      await press(page, 'Print a blank week sheet')
      await expect(heading(page, 'Sorry, this screen hit a snag')).toBeFocused()
      await expect(page.getByRole('heading', { level: 2, name: 'My return values' })).toBeVisible()
      const rows = ((await page.locator('main pre').textContent()) ?? '').split('\n')
      expect(rows).toContain(`13. Request for line 12, ${FAMILY}: ${LINE_13_FULL}`)
      expect(rows).toContain(`Check: ${CHECK_FULL}`)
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
      await press(page, 'Back to my money picture')
      await expectPicture(page, { ...DANA_FULL, zeroInEffect: true })
    })
  })

  test('N8 a request made after an earlier preview shows its box unticked, and ticking it adds the section', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    await guard.step('N8 preview with no request, then agree one', async () => {
      await openStart(page)
      await press(page, 'Try a fictional example')
      await press(page, "Load Dana's example")
      await arrived(page, PICTURE, PICTURE)
      await openWeek(page)
      expect(await boxLabels(page)).not.toContain(REQUESTS_BOX)
      await backToPicture(page)
      await openRequest(page, FAMILY)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await chooseAnswer(page, 'They agreed to what I asked')
      await saveWithoutPrinting(page)
      await backToPicture(page)
      await openWeek(page)
      const box = page
        .getByRole('group', { name: 'What prints on my sheet' })
        .getByRole('checkbox', { name: REQUESTS_BOX, exact: true })
      await expect(box).not.toBeChecked()
      expect(await sectionHeadings(page)).not.toContain('Requests')
      await expect(page.getByText(CHECK_FULL, { exact: true })).toBeVisible()
      await box.check()
      expect(await sectionHeadings(page)).toContain('Requests')
      await a11y.check('week-sheet/fictional')
    })
  })

  test('N9 a cost with no amount keeps its missing line beside every figure, with a request in the way', async ({
    page,
    a11y,
    guard,
  }) => {
    test.setTimeout(180_000)
    const MISSING = 'does not include: Phone, amount not known'
    await guard.step('N9 type Dana and a Phone with no amount, then ask', async () => {
      await openStart(page)
      const counter = entryCounter()
      await openEnter(page)
      await typeDana(page, counter)
      await addCost(page, counter, {
        label: 'Phone',
        amount: 'unknown',
        day: 'Day 3, Thu Dec 3',
        permitted: 'Cash only',
      })
      await press(page, 'Review my money picture')
      await arrived(page, PICTURE, PICTURE)
      await expect(endRow(page)).toContainText(`${MINUS}$37 short`)
      await expect(endRow(page)).toContainText(MISSING)
      await a11y.check('picture/partial')
      await openRequest(page, FAMILY)
      await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
      await chooseAnswer(page, 'I asked and have no answer yet')
      await expect(
        page.getByText(
          `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short (${MISSING}). First short day: Day 11, Fri Dec 11, ${MINUS}$7 short (${MISSING}).`,
          { exact: true },
        ),
      ).toBeVisible()
      await expect(
        page.getByText(`End of plan, Day 14, Mon Dec 14: $0 (${MISSING}). First short day: ${NOT_SHORT_YET}.`, {
          exact: true,
        }),
      ).toBeVisible()
      await expect(page.getByText(ZERO_IF_AGREED, { exact: true })).toBeVisible()
      await saveWithoutPrinting(page)
      await backToPicture(page)
      await openWeek(page)
      await a11y.check('week-sheet/partial')
      const gap = await flat(section(page, 'firstGap'))
      // The end figure's cell carries its missing line right after the figure (the next label is Gap through).
      expect(gap).toContain(`End of plan, Day 14, Mon Dec 14 ${MINUS}$37 short ${MISSING} Gap through`)
      const requests = await flat(section(page, 'requests'))
      expect(requests).toContain(
        `If nothing changes End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short (${MISSING}). First short day: Day 11, Fri Dec 11, ${MINUS}$7 short (${MISSING}).`,
      )
      expect(requests).toContain(
        `If this is agreed in full End of plan, Day 14, Mon Dec 14: $0 (${MISSING}). First short day: ${NOT_SHORT_YET}.`,
      )
      expect(requests).toContain(ZERO_IF_AGREED)
      // The Check row of the return block reads the first of the two sentences.
      expect(await previewText(page)).toContain(
        `Check\nEnd of plan, Day 14, Mon Dec 14: ${MINUS}$37 short (${MISSING}). First short day: Day 11, Fri Dec 11, ${MINUS}$7 short (${MISSING}).`,
      )
    })
  })
})
