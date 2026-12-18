// e2e/05-hardship-request.spec.ts
// Browser suite card-bill-journey: rows J1 to J29 (with J3b), K1, K2, L2 and P1 to P4 of ticket 19,
// migrated to the third-build 3-step Credit Card Payments chapter (prepare -> script -> pending).
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { debtOwedNote, hardshipTemplate, longDate, zeroBufferLine } from '../src/content/index.ts'
import { addDays, checkedDate, firstStaleDay } from '../src/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickDate, pickOption, selectControl } from './support/entry-count.ts'
import { pressTab, stopOf } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  backToStart,
  editFromPicture,
  findListDay,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { openPlanDates } from './support/plan-end.ts'
import { registerAddresses } from './support/register-addresses.ts'
import {
  chooseStatus,
  fillBill,
  openBillDetails,
  openCardBill,
  saveBillForm,
  saveTermsForm,
} from './support/typed-card-bill.ts'
import { addCost, amountIn, DAY_1, ensureCheck, press, typeBalances } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const STATUS_DRAFTED = '[DRAFTED] I prepared the questions. Nothing has been sent.'
const STATUS_PENDING = '[PENDING] The issuer said it is considering my request.'
const STATUS_CONFIRMED = '[CONFIRMED] The issuer confirmed the payment and its dates.'
const STATUS_REFUSED = '[REFUSED] The issuer said no.'
const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))

async function stubPrint(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

async function openStart(page: Page, clock = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(clock))
  await stubPrint(page)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function loadRenee(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Renee's example")
  await expectPicture(page)
}

async function advanceToPending(page: Page, offer = ''): Promise<void> {
  const showScript = page.getByRole('button', { name: 'Show me what to say', exact: true })
  if (await showScript.isVisible()) {
    if (offer !== '') await page.locator('#hardship-offer').fill(offer)
    await showScript.click()
    await expect(heading(page, 'What to say.')).toBeVisible()
  }
  const asked = page.getByRole('button', { name: 'I asked — track their reply', exact: true })
  if (await asked.isVisible()) {
    await asked.click()
    await expect(heading(page, 'After your call.')).toBeVisible()
  }
}

async function openReplyEditor(page: Page): Promise<void> {
  const checkReply = page.getByRole('button', { name: 'Check or record their reply', exact: true })
  if (await checkReply.isVisible()) await checkReply.click()
  const btn = page.getByRole('button', { name: 'Record their reply', exact: true })
  if ((await btn.isVisible()) && (await btn.getAttribute('aria-expanded')) !== 'true') {
    await btn.click()
  }
}

async function openWordingFold(page: Page): Promise<void> {
  const showScript = page.getByRole('button', { name: 'Show me what to say', exact: true })
  if (await showScript.isVisible()) await showScript.click()
  const summary = page.locator('main summary', { hasText: 'Edit wording, reason, and full issuer questions' })
  if ((await summary.locator('..').getAttribute('open')) === null) await summary.click()
}

async function loadReneeAndOpenRequest(page: Page): Promise<void> {
  await loadRenee(page)
  await backToStart(page)
  await openCardBill(page)
  await advanceToPending(page)
}

async function openEnterFromCardBill(page: Page): Promise<void> {
  await press(page, 'All topics')
  await openEnter(page)
}

async function showPictureFromCardBill(page: Page): Promise<void> {
  const reviewBtn = page.getByRole('button', { name: 'Review my plan', exact: true })
  if (await reviewBtn.isVisible()) {
    await reviewBtn.click()
  } else {
    await press(page, 'Show my money picture')
  }
  await expectPicture(page)
}

async function expectEndDayText(page: Page, dayText: string, expected: string): Promise<void> {
  await openDailyPlan(page, 'list')
  await expect(await findListDay(page, dayText)).toContainText(expected)
}

async function writePdf(page: Page, path: string): Promise<string[] | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/card-bill', { recursive: true })
  writeFileSync(path, pdf)
  expect(statSync(path).size).toBeGreaterThan(0)
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  test.info().annotations.push({ type: 'pdf-pages', description: `${path}: ${pages}` })
  return pdfPageTexts(pdf).map(squash)
}

async function enterReneeBalancesAndEssentials(page: Page, cash = '150', card: string | null = null): Promise<void> {
  const c = entryCounter()
  await typeBalances(page, c, cash, card)
  await addCost(page, c, {
    label: 'Essentials',
    amount: '10',
    when: 'Every day',
    first: DAY_1,
    permitted: 'Cash only',
  })
  await submitEnter(page)
}

test('J1 to J6 Renee from Start: bill, pending, balances, proposed, confirmed, refused and food help @fast', async ({
  page,
  a11y,
}) => {
  // J1: Start with nothing done -> Lower my credit card payment -> Renee's bill.
  await openStart(page)
  await openCardBill(page)
  await a11y.check('card-bill/empty')
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await openBillDetails(page)
  await expect(page.locator('main')).toContainText('Credit card minimum')
  await expect(page.locator('main')).toContainText('Minimum payment due: $40')
  await expect(page.locator('main')).toContainText('Due: Wed Dec 9, 2026')
  await openWordingFold(page)
  await expect(page.getByLabel('What I will say or write', { exact: true })).toHaveValue(
    /I am contacting you about my credit card account\.[\s\S]*Please confirm the terms\./,
  )
  await advanceToPending(page)
  await openReplyEditor(page)
  await expect(page.locator('main')).toContainText('An offer is not effective relief.')
  const topics = page.getByRole('group', { name: 'Questions I still have no answer to', exact: true })
  const boxes = topics.getByRole('checkbox')
  await expect(boxes).toHaveCount(8)
  for (let index = 0; index < 8; index += 1) await expect(boxes.nth(index)).toBeChecked()

  // J2: Pending, enter balances and Essentials, Review -> original Renee figures.
  await chooseStatus(page, STATUS_PENDING)
  await saveTermsForm(page)
  await openEnterFromCardBill(page)
  await enterReneeBalancesAndEssentials(page)
  await expect(page.locator('main')).toContainText('Dec 12')
  await expect(page.locator('main')).toContainText('$10 short')
  await expectEndDayText(page, 'Wed Dec 9', '$20')
  await expectEndDayText(page, 'Mon Dec 14', '$30 short')

  // J3: Return to Card Bill -> still Pending, one branch row only (proposed blank).
  await backToStart(page)
  await openCardBill(page)
  await openReplyEditor(page)
  await expect(page.getByRole('radio', { name: STATUS_PENDING, exact: true })).toBeChecked()
  await expect(page.getByText('With the original minimum', { exact: true })).toBeVisible()
  await expect(page.getByText(`${MINUS}$30 short`)).toBeVisible()
  await expect(page.getByText('If the issuer confirms my proposed payment', { exact: true })).toHaveCount(0)

  // J3b: Type proposed 15, keep answers -> second branch row shows -$5 short; picture stays -$30 short.
  await amountIn(page, 'Payment I will ask for').fill('15')
  await saveTermsForm(page)
  await openReplyEditor(page)
  await expect(page.getByText('If the issuer confirms my proposed payment', { exact: true })).toBeVisible()
  await expect(page.getByText(`${MINUS}$5 short`, { exact: true })).toBeVisible()
  await expect(page.getByText(`First short day: Day 14, Mon Dec 14, ${MINUS}$5 short`, { exact: true })).toBeVisible()
  await showPictureFromCardBill(page)
  await expectEndDayText(page, 'Mon Dec 14', '$30 short')

  // J4: Back -> Confirmed $15 Day 9 through Day 9 -> picture updates to -$5 short on Day 14.
  await page.goBack()
  await expect(heading(page, 'After your call.')).toBeFocused()
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Confirmed payment').fill('15')
  await pickOption(selectControl(page, 'Starting on'), 'Day 9, Wed Dec 9')
  await pickOption(selectControl(page, 'Through'), 'Day 9, Wed Dec 9')
  await saveTermsForm(page)
  await openReplyEditor(page)
  await expect(page.locator('main')).toContainText(debtOwedNote)
  await expect(page.getByText('With the confirmed payment', { exact: true })).toBeVisible()
  await a11y.check('card-bill/filled')
  await showPictureFromCardBill(page)
  await expect(page.locator('main')).toContainText('Dec 14')
  await expect(page.locator('main')).toContainText('$5 short')
  await expectEndDayText(page, 'Mon Dec 14', '$5 short')

  // J5: Back -> Refused -> food help line + button show, picture returns to -$30 short, confirmed fields hidden.
  await page.goBack()
  await expect(heading(page, 'After your call.')).toBeFocused()
  await chooseStatus(page, STATUS_REFUSED)
  await saveTermsForm(page)
  await expect(
    page
      .locator('main')
      .getByText(
        'If money is short while I wait, official food help can start now. It does not depend on this request.',
        { exact: false },
      ),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start food assistance', exact: true })).toBeVisible()
  await openReplyEditor(page)
  await expect(page.getByLabel('Confirmed payment: Amount in dollars')).toHaveCount(0)
  await showPictureFromCardBill(page)
  await expect(page.locator('main')).toContainText('Dec 12')
  await expectEndDayText(page, 'Mon Dec 14', '$30 short')

  // J6: Back -> Start food assistance opens Food & financial help and keeps session.
  await page.goBack()
  await expect(heading(page, 'After your call.')).toBeFocused()
  await press(page, 'Start food assistance')
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
  await expect(page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true })).toBeVisible()
})

test('J7 loaded Renee example prefills form, marks FICTIONAL, and opens request without changing picture', async ({
  page,
  a11y,
}) => {
  await loadRenee(page)
  await backToStart(page)
  await openCardBill(page)
  await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: RENEE')
  await openBillDetails(page)
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: "The card's issuer", exact: true })).toBeChecked()
  await expect(amountIn(page, 'Minimum payment due')).toHaveValue('$40')
  await expect(selectControl(page, 'Day it is due')).toContainText('Day 9, Wed Dec 9')
  await expect(page.getByRole('radio', { name: 'Cash only', exact: true })).toBeChecked()
  await a11y.check('card-bill/fictional')
  await advanceToPending(page)
  await showPictureFromCardBill(page)
  await expectEndDayText(page, 'Mon Dec 14', '$30 short')
})

test('J8 and J11 non-original card issuer opens help mode, and Change my answers edits the same bill into request mode', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: 'Someone else',
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await expect(page.getByText(/This bill is from someone else, or I do not know who it is from/)).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Official help with this bill' })).toBeVisible()
  await expect(
    page.getByRole('link', {
      name: 'CFPB payment difficulty guidance (opens the official site in a new tab)',
      exact: true,
    }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'CFPB debt collection help (opens the official site in a new tab)', exact: true }),
  ).toBeVisible()
  await expect(page.locator('textarea')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show me what to say', exact: true })).toHaveCount(0)
  await a11y.check('card-bill/outside-link')

  // Switch to I don't know -> still help mode.
  await press(page, 'Change my answers')
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()
  await page
    .getByRole('radiogroup', { name: 'Who the bill is from', exact: true })
    .getByRole('radio', { name: "I don't know", exact: true })
    .check()
  await saveBillForm(page)
  await expect(page.getByRole('heading', { level: 2, name: 'Official help with this bill' })).toBeVisible()

  // J11: Change my answers -> back to original issuer edits the same cost and opens request mode.
  await press(page, 'Change my answers')
  await page.getByRole('radio', { name: "The card's issuer", exact: true }).check()
  await saveBillForm(page)
  await expect(page.getByRole('button', { name: 'Show me what to say', exact: true })).toBeVisible()
})

test('J9 collector, court-ordered, old/dormant and uncertain bills open help mode with facts kept', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('J8 checks card-bill/outside-link for help mode')
  for (const kind of ['Debt with a collector', 'Court-ordered payment', 'Old or dormant debt', 'Not sure']) {
    await openStart(page)
    await openCardBill(page)
    await fillBill(page, {
      kind,
      amount: '40',
      dueDate: '2026-12-09',
      permitted: 'Cash only',
    })
    await saveBillForm(page)
    await expect(page.getByText(/The request wording on this page is for a current card bill/)).toBeVisible()
    await openBillDetails(page)
    await expect(page.locator('main')).toContainText('Amount due: $40')
    await expect(page.locator('main')).toContainText('Due: Wed Dec 9, 2026')
    await expect(page.locator('main a[href]')).toHaveCount(2)
    const body = await page.locator('main').innerText()
    expect(body).not.toMatch(/\b(acknowledge|admit|settle|pay off)\b/i)
  }
})

test('J10 another bill opens other mode with five general questions and no links', async ({ page, a11y }) => {
  await openStart(page)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Another bill',
    amount: '20',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await expect(page.getByRole('heading', { level: 2, name: 'Questions to ask about this bill' })).toBeVisible()
  await expect(page.locator('main ol li')).toHaveCount(5)
  await expect(page.locator('main a[href]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Show me what to say', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Change my answers', exact: true })).toBeVisible()
  await a11y.check('card-bill/filled')
})

test('J12 stale clock on day 91 shows bold warning and keeps all text', async ({ page, a11y }) => {
  const staleDay = firstStaleDay('hardship-request')
  await openStart(page, `${staleDay}T12:00:00`)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: addDays(staleDay, 2),
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  const warning = page.getByText(
    `These links and questions were last checked on ${longDate(checkedDate('hardship-request'))}. That is more than 90 days ago. The official pages may have changed.`,
    { exact: true },
  )
  await expect(warning).toBeVisible()
  expect(Number(await warning.evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(700)
  await expect(page.getByRole('button', { name: 'Show me what to say', exact: true })).toBeVisible()
  await a11y.check('card-bill/stale')
})

test('J13 and J14 form validation and confirmed-payment validation show errors and focus first field', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openCardBill(page)
  await openBillDetails(page)
  await press(page, 'Keep this bill')
  await expect(page.getByText('Choose what kind of bill this is.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose how this can be paid.', { exact: true })).toBeVisible()
  await expect(page.locator('main output').first()).toHaveText('2 things to fix. Nothing is kept yet.')
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()
  await a11y.check('card-bill/error')

  // Choose permitted only -> 1 thing to fix on kind.
  await page.getByRole('radio', { name: 'Cash only', exact: true }).check()
  await press(page, 'Keep this bill')
  await expect(page.locator('main output').first()).toHaveText('1 thing to fix. Nothing is kept yet.')
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()

  // Complete bill, advance to pending, then test J14 confirmed save with blank payment.
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await advanceToPending(page, '15')
  await chooseStatus(page, STATUS_CONFIRMED)
  await pickDate(dateControl(page, 'Starting on'), '2026-12-09')
  await press(page, 'Keep my answers')
  await expect(page.getByText('Enter the confirmed payment.', { exact: true })).toBeVisible()
  await expect(amountIn(page, 'Confirmed payment')).toBeFocused()
  await expect(amountIn(page, 'Payment I will ask for')).toHaveValue('$15')
  await a11y.check('card-bill/error')
})

test('J15, J16, J17 and J18 printing the request sheet, after-print line, Day 1 lock and no-plan date', async ({
  page,
  a11y,
}) => {
  // J18 + J17 no-plan part: request with no plan has no branches section, prints Wed Dec 9, 2026, locks nothing.
  await openStart(page)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await advanceToPending(page)
  await press(page, 'Print call notes')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  await expect(page.locator('section[aria-labelledby="sheet-branches"]')).toHaveCount(0)
  await expect(page.getByText('Wed Dec 9, 2026', { exact: true })).toBeVisible()
  await expect(page.getByText('Versions: hardship-request v1')).toBeVisible()
  await expect(page.getByText('Self-prepared and user-reported')).toBeVisible()
  await a11y.check('sheet/filled')
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT_PLAIN)
  await a11y.check('sheet/after-print')
  // No plan -> Day 1 not locked on Enter.
  await press(page, 'Back to start')
  await openEnter(page)
  await openPlanDates(page)
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)

  // J15, J16, J17 with plan and balances (Renee): has branches section and locks Day 1 before printing.
  await loadReneeAndOpenRequest(page)
  await press(page, 'Print call notes')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  for (const id of ['request', 'terms', 'branches', 'questions', 'sources', 'notes']) {
    await expect(page.locator(`section[aria-labelledby="sheet-${id}"]`)).toBeVisible()
  }
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT_PLAIN)
  await press(page, 'Back to start')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await editFromPicture(page)
  await openPlanDates(page)
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
})

test('J19 wording and reason survive Back, enforce 600 chars / 12 lines, and drop on pagehide and Clear', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('J19 tests wording limits and leave rules; J4 checks request state')
  await loadRenee(page)
  await backToStart(page)
  await openCardBill(page)
  await openWordingFold(page)
  const area = page.getByLabel('What I will say or write', { exact: true })
  await expect(area).toHaveAttribute('rows', '6')
  await expect(area).toHaveAttribute('maxlength', '600')
  await expect(area).toHaveAttribute('autocomplete', 'off')
  await expect(area).toHaveAttribute('spellcheck', 'false')

  await area.fill('Please call me on weekdays')
  await page.getByRole('radio', { name: 'My income is lower than it was.', exact: true }).check()
  await press(page, 'Print call sheet')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  await expect(page.locator('main')).toContainText('Please call me on weekdays')
  await expect(page.locator('main')).toContainText('Reason I may give: My income is lower than it was.')
  await page.goBack()
  await expect(heading(page, 'What if I paid less?')).toBeFocused()
  await openWordingFold(page)
  await expect(area).toHaveValue('Please call me on weekdays')
  await expect(page.getByRole('radio', { name: 'My income is lower than it was.', exact: true })).toBeChecked()

  // 601 chars -> keeps 600; 13 lines -> keeps 12, no error message.
  await area.fill('a'.repeat(601))
  expect((await area.inputValue()).length).toBe(600)
  await area.fill(Array.from({ length: 13 }, (_, index) => `line ${index + 1}`).join('\n'))
  expect((await area.inputValue()).split('\n')).toHaveLength(12)

  // Unsaved typing survives Back/Forward, gone after pagehide + restoring pageshow.
  await area.fill('Draft words kept in memory')
  await page.goBack()
  await page.goForward()
  await openWordingFold(page)
  await expect(area).toHaveValue('Draft words kept in memory')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, START_HEADING)).toBeVisible()

  // Clear my work empties wording too.
  await loadRenee(page)
  await backToStart(page)
  await openCardBill(page)
  await openWordingFold(page)
  await page.getByLabel('What I will say or write', { exact: true }).fill('Before clear')
  await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
})

test('J20 locked card bill row on Enter and J21 remove request confirm flow', async ({ page, a11y }) => {
  await loadReneeAndOpenRequest(page)
  await showPictureFromCardBill(page)
  await editFromPicture(page)
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Change Credit card minimum')
  const lockedRow = page.getByRole('group', { name: 'Cost', exact: true })
  await expect(
    lockedRow.getByText(
      'This bill has a card bill request, so it cannot be removed here, and its amount, date, kind and issuer are fixed.',
      { exact: true },
    ),
  ).toBeVisible()
  await expect(lockedRow.getByRole('button', { name: /Remove/ })).toHaveCount(0)
  await expect(lockedRow.getByLabel('Amount in dollars')).toHaveCount(0)
  const openBtn = lockedRow.getByRole('button', {
    name: 'Open Ask about my card bill for Credit card minimum',
    exact: true,
  })
  await expect(openBtn).toBeVisible()
  // Label and way to pay stay editable and save.
  await lockedRow.getByLabel('What it is', { exact: true }).fill('Card bill')
  await lockedRow.getByRole('radio', { name: 'Cash or card', exact: true }).check()
  await a11y.check('enter/filled')
  await submitEnter(page)
  await editFromPicture(page)
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Change Card bill')
  await page
    .getByRole('group', { name: 'Cost', exact: true })
    .getByRole('button', { name: 'Open Ask about my card bill for Card bill', exact: true })
    .click()
  await expect(heading(page, 'After your call.')).toBeFocused()

  // J21: Remove this request -> Keep it restores focus; Yes, remove it opens form and leaves bill on Enter.
  await openBillDetails(page)
  await press(page, 'Remove this request')
  await expect(page.getByRole('button', { name: 'Keep it', exact: true })).toBeFocused()
  await press(page, 'Keep it')
  await expect(page.getByRole('button', { name: 'Remove this request', exact: true })).toBeFocused()
  await press(page, 'Remove this request')
  await press(page, 'Yes, remove it')
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()
  await expect(amountIn(page, 'Minimum payment due')).toHaveValue('$40')
  await press(page, 'All topics')
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(1).click()
  await expectPicture(page)
  await editFromPicture(page)
  await ensureCheck(page, 'chk-bills')
  await expect(page.getByText('Card bill', { exact: true })).toBeVisible()
})

test('J22 and J23 My week sheet shows Requests box for Renee with request and omits it for Dana', async ({
  page,
  a11y,
}) => {
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Payment I will ask for').fill('15')
  await amountIn(page, 'Confirmed payment').fill('15')
  await pickOption(selectControl(page, 'Starting on'), 'Day 9, Wed Dec 9')
  await pickOption(selectControl(page, 'Through'), 'Day 9, Wed Dec 9')
  await pickOption(selectControl(page, 'Confirmed on'), 'Day 2, Wed Dec 2')
  const topics = page
    .getByRole('group', { name: 'Questions I still have no answer to', exact: true })
    .getByRole('checkbox')
  for (let index = 0; index < 8; index += 1) await topics.nth(index).uncheck()
  await saveTermsForm(page)

  await showPictureFromCardBill(page)
  await openWeekSheet(page)
  const group = page.getByRole('group', { name: 'What prints on my sheet', exact: true })
  const reqBox = group.getByRole('checkbox', { name: 'Requests and their terms', exact: true })
  await expect(reqBox).toBeChecked()
  const labels = await group.locator('label').allTextContents()
  expect(labels.indexOf('Requests and their terms')).toBe(labels.indexOf('First gap and payment restrictions') + 1)
  await expect(page.locator('section[aria-labelledby="sheet-requests"]')).toBeVisible()
  await a11y.check('week-sheet/filled')
  await press(page, 'Copy by hand instead')
  await expect(heading(page, 'Copy by hand')).toBeFocused()
  await expect(page.locator('main')).toContainText(
    '11. Card bill request for line 10, Credit card minimum: Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: Day 2, Wed Dec 2; Reported fee or catch-up amount, and day: None; Questions still unanswered: None',
  )

  // J23: Dana has no request -> box is not shown.
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load Dana's example")
  await expectPicture(page)
  await openWeekSheet(page)
  await expect(
    page
      .getByRole('group', { name: 'What prints on my sheet', exact: true })
      .getByRole('checkbox', { name: 'Requests and their terms', exact: true }),
  ).toHaveCount(0)
})

test('J24 Start lists Lower my credit card payment right after Food & financial help', async ({ page, a11y }) => {
  a11y.notApplicable('start suite checks Start')
  await openStart(page)
  const topics = await page.locator('main nav[aria-label="Choose a topic"] button').allTextContents()
  const foodIndex = topics.findIndex((text) => text.includes('Food & financial help'))
  const cardIndex = topics.findIndex((text) => text.includes('Lower my credit card payment'))
  expect(foodIndex).toBeGreaterThanOrEqual(0)
  expect(cardIndex).toBe(foodIndex + 1)
})

test('J25 Renee with $50 card and minimum Needs a bank or another way shows $20 end and unresolved method', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('money picture suite checks unresolved state')
  await openStart(page)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Needs a bank or another way',
  })
  await saveBillForm(page)
  await openEnterFromCardBill(page)
  await enterReneeBalancesAndEssentials(page, '150', '50')
  await expectEndDayText(page, 'Mon Dec 14', '$20')
  await expect(page.locator('main')).toContainText('Credit card minimum')
  await expect(page.getByRole('heading', { level: 3, name: 'Payment method unresolved' })).toBeVisible()
})

test('J26 confirmed $15 after plan end leaves Days 9 to 14 unchanged', async ({ page, a11y }) => {
  a11y.notApplicable('J4 checks request screen')
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Confirmed payment').fill('15')
  await pickOption(selectControl(page, 'Starting on'), 'A date outside the plan')
  await pickDate(dateControl(page, 'Date it starts'), '2026-12-15')
  await pickOption(selectControl(page, 'Through'), 'A date outside the plan')
  await pickDate(dateControl(page, 'Last date'), '2026-12-21')
  await saveTermsForm(page)
  await showPictureFromCardBill(page)
  await expect(page.locator('main')).toContainText('Dec 12')
  await expectEndDayText(page, 'Wed Dec 9', '$20')
  await expectEndDayText(page, 'Mon Dec 14', '$30 short')
})

test('J27 confirmed with End date not known shows partial effect row and passes card-bill/partial', async ({
  page,
  a11y,
}) => {
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Confirmed payment').fill('15')
  await pickOption(selectControl(page, 'Starting on'), 'Day 9, Wed Dec 9')
  await pickOption(selectControl(page, 'Through'), 'End date not known')
  await saveTermsForm(page)
  await openReplyEditor(page)
  const effect = page.locator('section[aria-labelledby="card-bill-effect"]')
  await expect(effect).toContainText('With the confirmed payment')
  await expect(effect).toContainText(`${MINUS}$5 short`)
  await expect(effect).toContainText('does not include: the end date of the confirmed payment for Credit card minimum')
  await a11y.check('card-bill/partial')
})

test('J28 Renee with $155 cash and pending proposed $15 shows zeroBufferLine on proposed branch only', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('J4 checks request screen')
  await openStart(page)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await advanceToPending(page, '15')
  await chooseStatus(page, STATUS_PENDING)
  await saveTermsForm(page)
  await openEnterFromCardBill(page)
  await enterReneeBalancesAndEssentials(page, '155', null)
  await expectEndDayText(page, 'Mon Dec 14', '$25 short')
  await backToStart(page)
  await openCardBill(page)
  await openReplyEditor(page)
  const effect = page.locator('section[aria-labelledby="card-bill-effect"]')
  await expect(effect).toContainText('With the original minimum')
  await expect(effect).toContainText(`${MINUS}$25 short`)
  await expect(effect).toContainText(`First short day: Day 12, Sat Dec 12, ${MINUS}$5 short`)
  await expect(effect).toContainText('If the issuer confirms my proposed payment')
  await expect(effect).toContainText('First short day: none inside this plan')
  await expect(effect.getByText(zeroBufferLine, { exact: true })).toHaveCount(1)
})

test('J29 five confirmed and extra errors appear in order, focus first, clear per field, and pass card-bill/error', async ({
  page,
  a11y,
}) => {
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await pickOption(selectControl(page, 'Through'), 'Choose a day')
  await press(page, 'Add a fee or catch-up amount')
  await press(page, 'Keep my answers')

  await expect(page.getByText('Enter the confirmed payment.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the day the confirmed payment starts.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the last day, or choose End date not known.', { exact: true })).toBeVisible()
  await expect(page.getByText("Enter the amount, or choose I don't know.", { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the day, or choose Date not known.', { exact: true })).toBeVisible()
  await expect(page.locator('main output').first()).toHaveText('5 things to fix. Nothing is kept yet.')
  await expect(amountIn(page, 'Confirmed payment')).toBeFocused()
  await a11y.check('card-bill/error')

  // Fixing each field clears its own error.
  await amountIn(page, 'Confirmed payment').fill('15')
  await expect(page.getByText('Enter the confirmed payment.', { exact: true })).toHaveCount(0)
  await pickOption(selectControl(page, 'Starting on'), 'Day 9, Wed Dec 9')
  await expect(page.getByText('Choose the day the confirmed payment starts.', { exact: true })).toHaveCount(0)
})

test('K1 pending reply editor controls are reachable in order by keyboard with visible focus rings', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('K1 walks keyboard stops on request state, which J4 checks')
  await openStart(page)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await advanceToPending(page)
  await openReplyEditor(page)
  await page.getByRole('heading', { level: 1 }).focus()
  const seen: string[] = []
  for (let step = 0; step < 40; step += 1) {
    await pressTab(page)
    const stop = await stopOf(page)
    expect(stop.ring, `focus ring on ${stop.name}`).toBe(true)
    seen.push(stop.name)
    if (stop.name === 'Keep my answers') break
  }
  expect(seen).toContain('Record their reply')
  expect(seen).toContain('Dates')
  expect(seen).toContain('Add a fee or catch-up amount')
  expect(seen).toContain('Keep my answers')
})

test('K2 Renee J1, J2 and J4 with keyboard controls at 360px reaches -$5 short', async ({ page, a11y }) => {
  a11y.notApplicable('K2 repeats keyboard flow over screens already checked')
  await openStart(page)
  // Tab to Lower my credit card payment on Start and press Enter.
  for (let step = 0; step < 20; step += 1) {
    await pressTab(page)
    if ((await stopOf(page)).name.includes('Lower my credit card payment')) break
  }
  await page.keyboard.press('Enter')
  await expect(heading(page, 'A lower payment.')).toBeFocused()
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await advanceToPending(page)
  await openEnterFromCardBill(page)
  await enterReneeBalancesAndEssentials(page)
  await backToStart(page)
  await openCardBill(page)
  await openReplyEditor(page)
  await page.getByRole('radio', { name: STATUS_DRAFTED, exact: true }).focus()
  await page.keyboard.press('ArrowDown')
  for (let step = 0; step < 4; step += 1) await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: STATUS_CONFIRMED, exact: true })).toBeChecked()
  await amountIn(page, 'Confirmed payment').focus()
  await page.keyboard.type('15')
  await pickOption(selectControl(page, 'Starting on'), 'Day 9, Wed Dec 9')
  await pickOption(selectControl(page, 'Through'), 'Day 9, Wed Dec 9')
  await page.getByRole('button', { name: 'Keep my answers', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
  await showPictureFromCardBill(page)
  await expectEndDayText(page, 'Mon Dec 14', '$5 short')
})

test('L2 every anchor across prepare, other, help, stale and preview matches registerAddresses with safe attrs', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('L2 inspects anchor attributes across states already checked')
  const allowed = new Set(registerAddresses())
  const view = hardshipTemplate('2026-12-01')
  if (view === null || !('reasons' in view)) throw new Error('expected ready hardship template')

  const checkAnchors = async (expectedHrefs: string[]) => {
    const found = await page.locator('main a[href]').evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        href: anchor.getAttribute('href') ?? '',
        target: anchor.getAttribute('target'),
        rel: anchor.getAttribute('rel'),
        nextText: anchor.nextElementSibling?.textContent?.trim() ?? '',
      })),
    )
    expect(found.map((item) => item.href)).toEqual(expectedHrefs)
    for (const item of found) {
      expect(allowed.has(item.href), item.href).toBe(true)
      expect(item.href.includes('?'), item.href).toBe(false)
      expect(item.target).toBe('_blank')
      expect(item.rel).toBe('noopener noreferrer')
    }
    if (expectedHrefs.length > 0) {
      await expect(page.locator('main').getByText(/^Link not working\?/)).toHaveCount(1)
    }
  }

  // prepare: 1 official card difficulty link
  await openStart(page)
  await openCardBill(page)
  await checkAnchors([view.cardLink.url])

  // other: 0 links
  await fillBill(page, { kind: 'Another bill', amount: '20', dueDate: '2026-12-09', permitted: 'Cash only' })
  await saveBillForm(page)
  await checkAnchors([])

  // help: 2 links + SourceIndex text
  await press(page, 'Change my answers')
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: 'Someone else',
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await checkAnchors(view.helpLinks.map((link) => link.url))
  for (const link of view.helpLinks) await expect(page.locator('main')).toContainText(link.url)

  // back to original issuer: 1 link + SourceIndex text
  await press(page, 'Change my answers')
  await page.getByRole('radio', { name: "The card's issuer", exact: true }).check()
  await saveBillForm(page)
  await checkAnchors([view.cardLink.url])
  await expect(page.locator('main')).toContainText(view.cardLink.url)

  // preview: 0 anchor links
  await advanceToPending(page)
  await press(page, 'Print call notes')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  await checkAnchors([])

  // stale prepare: same 1 link
  const staleDay = firstStaleDay('hardship-request')
  await openStart(page, `${staleDay}T12:00:00`)
  await openCardBill(page)
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: addDays(staleDay, 2),
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await checkAnchors([view.cardLink.url])
})

test('P1 to P4 printed page caps and print-media footer/strip checks', async ({ page, browserName, a11y }) => {
  a11y.notApplicable('P1 to P4 check printed PDFs and print media')
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only')

  // P1: John 14-day filled week sheet (4 pages without Resume Code square, <= 5 pages default).
  await openStart(page)
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
  await openWeekSheet(page)
  const danaDefault = await writePdf(page, 'artifacts/card-bill/p1-dana-default.pdf')
  expect(danaDefault?.length ?? 99).toBeLessThanOrEqual(5)
  await page
    .getByRole('group', { name: 'What prints on my sheet', exact: true })
    .getByRole('checkbox', { name: 'Code to continue later', exact: true })
    .uncheck()
  const danaNoCode = await writePdf(page, 'artifacts/card-bill/p1-dana-no-code.pdf')
  expect(danaNoCode?.length).toBe(4)

  // P2: Renee filled week sheet with Requests and their terms ticked -> at most 5 pages.
  await loadReneeAndOpenRequest(page)
  await openReplyEditor(page)
  await amountIn(page, 'Payment I will ask for').fill('15')
  await saveTermsForm(page)
  await showPictureFromCardBill(page)
  await openWeekSheet(page)
  const reneePages = await writePdf(page, 'artifacts/card-bill/p2-renee-week-sheet.pdf')
  expect(reneePages?.length ?? 99).toBeLessThanOrEqual(5)

  // P3: Request sheet with default wording and 8 questions -> at most 2 pages.
  await press(page, 'Back to my money picture')
  await backToStart(page)
  await openCardBill(page)
  await press(page, 'Print call notes')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  const defaultReqPages = await writePdf(page, 'artifacts/card-bill/p3-request-default.pdf')
  expect(defaultReqPages?.length ?? 99).toBeLessThanOrEqual(2)

  // P4: print media at letter size keeps strip and footer.
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
  await expect(page.getByText('Self-prepared and user-reported')).toBeVisible()
  await expect(page.getByText('Versions: hardship-request v1')).toBeVisible()
  await page.emulateMedia({ media: null })

  // P3 second case: longest allowed wording (12 lines x 49 chars = 599 chars, <= 3 pages).
  await page.goBack()
  await expect(heading(page, 'After your call.')).toBeFocused()
  await openBillDetails(page)
  await press(page, 'Remove this request')
  await press(page, 'Yes, remove it')
  await openWordingFold(page)
  const maxWording = Array.from(
    { length: 12 },
    (_, index) => `${String(index + 1).padStart(2, '0')} ${'x'.repeat(46)}`,
  ).join('\n')
  expect(maxWording.length).toBe(599)
  await page.getByLabel('What I will say or write', { exact: true }).fill(maxWording)
  await press(page, 'Print call sheet')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  const longestReqPages = await writePdf(page, 'artifacts/card-bill/p3-request-longest.pdf')
  expect(longestReqPages?.length ?? 99).toBeLessThanOrEqual(3)
})

test('J30 card-bill guards missing bill on track/print, clears blank proposed offer, and clears removed extra errors', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('card-bill/empty and card-bill/error are covered by J1 and J13')
  // Empty session: track/print without bill details returns to prepare with bill fold open and clear status.
  await openStart(page)
  await openCardBill(page)
  await press(page, 'Show me what to say')
  await press(page, 'I asked — track their reply')
  await expect(page.getByText('Add your credit card bill details below before tracking a reply.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()

  await press(page, 'Show me what to say')
  await press(page, 'Print call sheet')
  await expect(page.getByText('Add your credit card bill details below before printing a call sheet.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()

  // Add a bill, enter a proposed offer, then clear it -> ReplyEditor sees blank proposed offer, not stale value.
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await page.locator('#hardship-offer').fill('15')
  await press(page, 'Show me what to say')
  await press(page, 'Edit amount')
  await page.locator('#hardship-offer').fill('')
  await press(page, 'Show me what to say')
  await press(page, 'I asked — track their reply')
  await openReplyEditor(page)
  await expect(amountIn(page, 'Payment I will ask for')).toHaveValue('')

  // Add an extra row, trigger validation error, then remove the row -> error summary clears.
  await press(page, 'Add a fee or catch-up amount')
  await press(page, 'Keep my answers')
  await expect(page.locator('main output').first()).toContainText('thing to fix')
  await press(page, 'Remove this fee or catch-up amount')
  await expect(page.locator('main output').first()).toHaveText('')
})
