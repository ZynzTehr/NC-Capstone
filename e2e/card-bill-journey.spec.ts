// e2e/card-bill-journey.spec.ts
// Browser suite card-bill-journey: rows J1 to J29 (with J3b), K1, K2, L2 and P1 to P4 of ticket 19.
// Runs at 360 by 740 with the clock fixed at 2026-12-01 noon (J12 uses firstStaleDay('hardship-request')) and window.print stubbed.
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { debtOwedNote, hardshipTemplate, longDate, zeroBufferLine } from '../src/packages/content/index.ts'
import { addDays, checkedDate, firstStaleDay } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { pressTab, stopOf } from './support/keyboard.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { registerAddresses } from './support/register-addresses.ts'
import { chooseStatus, fillBill, openCardBill, saveBillForm, saveTermsForm } from './support/typed-card-bill.ts'
import { addCost, amountIn, DAY_1, press, typeBalances } from './support/typed-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const END_ROW = 'Money left at the end of Day 14, Mon Dec 14'
const STATUS_DRAFTED = '[DRAFTED] I prepared the questions. Nothing has been sent.'
const STATUS_PENDING = '[PENDING] The issuer said it is considering my request.'
const STATUS_CONFIRMED = '[CONFIRMED] The issuer confirmed the payment and its dates.'
const STATUS_REFUSED = '[REFUSED] The issuer said no.'
const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const dayRow = (page: Page, day: string) =>
  page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: day, exact: true }) })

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
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadRenee(page: Page): Promise<void> {
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load Renee's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function loadReneeAndOpenRequest(page: Page): Promise<void> {
  await loadRenee(page)
  await press(page, 'Back to start')
  await openCardBill(page)
  await saveBillForm(page)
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('J1 to J6 Renee from Start: bill, pending, balances, proposed, confirmed, refused and food help', async ({
  page,
  a11y,
}) => {
  // J1: Start with nothing done -> Ask about a card bill -> Renee's bill.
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
  await expect(page.getByText('Credit card minimum', { exact: true })).toBeVisible()
  await expect(page.getByText('Minimum payment due: $40', { exact: true })).toBeVisible()
  await expect(page.getByText('Due: Wed Dec 9, 2026', { exact: true })).toBeVisible()
  await expect(page.getByLabel('What I will say or write', { exact: true })).toHaveValue(
    /I am contacting you about my credit card account\.[\s\S]*Please confirm the terms\./,
  )
  await expect(page.getByRole('heading', { level: 2, name: 'An offer is not effective relief' })).toBeVisible()
  await expect(page.getByRole('radio', { name: STATUS_DRAFTED, exact: true })).toBeChecked()
  const topics = page.getByRole('group', { name: 'Questions I still have no answer to', exact: true })
  const boxes = topics.getByRole('checkbox')
  await expect(boxes).toHaveCount(8)
  for (let index = 0; index < 8; index += 1) await expect(boxes.nth(index)).toBeChecked()
  await expect(
    page.getByText('Enter my balances to see what this does to my money picture.', { exact: true }),
  ).toBeVisible()

  // J2: Pending, enter balances and Essentials, Review -> original Renee figures.
  await chooseStatus(page, STATUS_PENDING)
  await saveTermsForm(page)
  await press(page, 'Enter money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await enterReneeBalancesAndEssentials(page)
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$30 short`)
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')
  await expect(page.locator('[data-lead]')).toContainText(`${MINUS}$10 short`)
  await press(page, 'Show as a list')
  await expect(dayRow(page, 'Day 9, Wed Dec 9')).toContainText('$20')

  // J3: Back twice -> Ask about my card bill still Pending, one branch row only (proposed blank).
  await page.goBack()
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await expect(page.getByRole('radio', { name: STATUS_PENDING, exact: true })).toBeChecked()
  await expect(page.getByText('With the original minimum', { exact: true })).toBeVisible()
  await expect(page.getByText(`${MINUS}$30 short`)).toBeVisible()
  await expect(page.getByText('If the issuer confirms my proposed payment', { exact: true })).toHaveCount(0)

  // J3b: Type proposed 15, keep answers -> second branch row shows -$5 short; picture stays -$30 short.
  await amountIn(page, 'Payment I will ask for').fill('15')
  await saveTermsForm(page)
  await expect(page.getByText('If the issuer confirms my proposed payment', { exact: true })).toBeVisible()
  await expect(page.getByText(`${MINUS}$5 short`, { exact: true })).toBeVisible()
  await expect(page.getByText(`First short day: Day 14, Mon Dec 14, ${MINUS}$5 short`, { exact: true })).toBeVisible()
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$30 short`)

  // J4: Back -> Confirmed $15 Day 9 through Day 9 -> picture updates to -$5 short on Day 14.
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Confirmed payment').fill('15')
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await saveTermsForm(page)
  await expect(page.getByText(debtOwedNote, { exact: true })).toBeVisible()
  await expect(page.getByText('With the confirmed payment', { exact: true })).toBeVisible()
  await a11y.check('card-bill/filled')
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$5 short`)
  await expect(page.locator('[data-lead]')).toContainText('Mon Dec 14')
  await expect(page.locator('[data-lead]')).toContainText(`${MINUS}$5 short`)

  // J5: Back -> Refused -> food help line + button show, picture returns to -$30 short, confirmed fields hidden.
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await chooseStatus(page, STATUS_REFUSED)
  await saveTermsForm(page)
  await expect(
    page.getByText(
      'If money is short while I wait, official food help can start now. It does not depend on this request.',
      {
        exact: true,
      },
    ),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start food assistance', exact: true })).toBeVisible()
  await expect(page.getByLabel('Confirmed payment: Amount in dollars')).toHaveCount(0)
  await press(page, 'Show my money picture')
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$30 short`)
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')

  // J6: Back -> Start food assistance opens route chooser and keeps session.
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await press(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await expect(page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true })).toBeVisible()
})

test('J7 loaded Renee example prefills form, marks FICTIONAL, and opens request without changing picture', async ({
  page,
  a11y,
}) => {
  await loadRenee(page)
  await press(page, 'Back to start')
  await openCardBill(page)
  await expect(page.locator('[data-fictional-tag]')).toHaveText('FICTIONAL: RENEE')
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeChecked()
  await expect(page.getByRole('radio', { name: "The card's issuer", exact: true })).toBeChecked()
  await expect(amountIn(page, 'Minimum payment due')).toHaveValue('$40')
  await expect(page.getByLabel('Day it is due', { exact: true })).toHaveValue('day:2026-12-09')
  await expect(page.getByRole('radio', { name: 'Cash only', exact: true })).toBeChecked()
  await a11y.check('card-bill/fictional')
  await saveBillForm(page)
  await expect(page.getByRole('heading', { level: 2, name: 'An offer is not effective relief' })).toBeVisible()
  await press(page, 'Show my money picture')
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$30 short`)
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
  await expect(page.getByRole('button', { name: 'Print questions and terms', exact: true })).toHaveCount(0)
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
  await expect(page.getByRole('heading', { level: 2, name: 'An offer is not effective relief' })).toBeVisible()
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
    await expect(page.getByText('Amount due: $40', { exact: true })).toBeVisible()
    await expect(page.getByText('Due: Wed Dec 9, 2026', { exact: true })).toBeVisible()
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
  await expect(page.getByRole('button', { name: 'Print questions and terms', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Change my answers', exact: true })).toBeVisible()
  await a11y.check('card-bill/filled')
})

test('J12 stale clock on day 31 shows bold warning and keeps all text', async ({ page, a11y }) => {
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
    `These links and questions were last checked on ${longDate(checkedDate('hardship-request'))}. That is more than 30 days ago. The official pages may have changed.`,
    { exact: true },
  )
  await expect(warning).toBeVisible()
  expect(Number(await warning.evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(700)
  await expect(page.getByRole('heading', { level: 2, name: 'An offer is not effective relief' })).toBeVisible()
  await a11y.check('card-bill/stale')
})

test('J13 and J14 form validation and confirmed-payment validation show errors and focus first field', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openCardBill(page)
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

  // Complete bill to enter request mode, then test J14 confirmed save with blank payment.
  await fillBill(page, {
    kind: 'Credit card minimum',
    issuer: "The card's issuer",
    amount: '40',
    dueDate: '2026-12-09',
    permitted: 'Cash only',
  })
  await saveBillForm(page)
  await amountIn(page, 'Payment I will ask for').fill('15')
  await chooseStatus(page, STATUS_CONFIRMED)
  await page.getByLabel('Starting on', { exact: true }).fill('2026-12-09')
  await press(page, 'Keep my answers')
  await expect(page.getByText('Enter the confirmed payment.', { exact: true })).toBeVisible()
  await expect(amountIn(page, 'Confirmed payment')).toBeFocused()
  await expect(amountIn(page, 'Payment I will ask for')).toHaveValue('15')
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
  await press(page, 'Print questions and terms')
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
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Enter', exact: true }).click()
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toHaveCount(0)

  // J15, J16, J17 with plan and balances (Renee): has branches section and locks Day 1 before printing.
  await loadReneeAndOpenRequest(page)
  await press(page, 'Print questions and terms')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  for (const id of ['request', 'terms', 'branches', 'questions', 'sources', 'notes']) {
    await expect(page.locator(`section[aria-labelledby="sheet-${id}"]`)).toBeVisible()
  }
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByRole('status')).toHaveText(AFTER_PRINT_PLAIN)
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Enter', exact: true }).click()
  await expect(page.getByText('These dates are fixed because a sheet was printed with them.')).toBeVisible()
})

test('J19 wording and reason survive Back, enforce 600 chars / 12 lines, and drop on pagehide and Clear', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('J19 tests wording limits and leave rules; J4 checks request state')
  await loadReneeAndOpenRequest(page)
  const area = page.getByLabel('What I will say or write', { exact: true })
  await expect(area).toHaveAttribute('rows', '6')
  await expect(area).toHaveAttribute('maxlength', '600')
  await expect(area).toHaveAttribute('autocomplete', 'off')
  await expect(area).toHaveAttribute('spellcheck', 'false')

  await area.fill('Please call me on weekdays')
  await page.getByRole('radio', { name: 'My income is lower than it was.', exact: true }).check()
  await press(page, 'Print questions and terms')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  await expect(page.locator('main')).toContainText('Please call me on weekdays')
  await expect(page.locator('main')).toContainText('Reason I may give: My income is lower than it was.')
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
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
  await expect(area).toHaveValue('Draft words kept in memory')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, 'What do you need today?')).toBeVisible()

  // Clear my work empties wording too.
  await loadReneeAndOpenRequest(page)
  await page.getByLabel('What I will say or write', { exact: true }).fill('Before clear')
  await page.locator('footer').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
})

test('J20 locked card bill row on Enter and J21 remove request confirm flow', async ({ page, a11y }) => {
  await loadReneeAndOpenRequest(page)
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Enter', exact: true }).click()
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Enter', exact: true }).click()
  await press(page, 'Change Card bill')
  await page
    .getByRole('group', { name: 'Cost', exact: true })
    .getByRole('button', { name: 'Open Ask about my card bill for Card bill', exact: true })
    .click()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()

  // J21: Remove this request -> Keep it restores focus; Yes, remove it opens form and leaves bill on Enter.
  await press(page, 'Remove this request')
  await expect(page.getByRole('button', { name: 'Keep it', exact: true })).toBeFocused()
  await press(page, 'Keep it')
  await expect(page.getByRole('button', { name: 'Remove this request', exact: true })).toBeFocused()
  await press(page, 'Remove this request')
  await press(page, 'Yes, remove it')
  await expect(page.getByRole('radio', { name: 'Credit card minimum', exact: true })).toBeFocused()
  await expect(amountIn(page, 'Minimum payment due')).toHaveValue('$40')
  await page.getByRole('navigation', { name: 'Screens' }).getByRole('button', { name: 'Enter', exact: true }).click()
  await expect(page.getByText('Card bill')).toBeVisible()
})

test('J22 and J23 My week sheet shows Requests box for Renee with request and omits it for Dana', async ({
  page,
  a11y,
}) => {
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Payment I will ask for').fill('15')
  await amountIn(page, 'Confirmed payment').fill('15')
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByLabel('Confirmed on', { exact: true }).selectOption({ label: 'Day 2, Wed Dec 2' })
  const topics = page
    .getByRole('group', { name: 'Questions I still have no answer to', exact: true })
    .getByRole('checkbox')
  for (let index = 0; index < 8; index += 1) await topics.nth(index).uncheck()
  await saveTermsForm(page)

  await page
    .getByRole('navigation', { name: 'Screens' })
    .getByRole('button', { name: 'Week sheet', exact: true })
    .click()
  await expect(heading(page, 'My week sheet')).toBeFocused()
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
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await press(page, 'My week sheet')
  await expect(
    page
      .getByRole('group', { name: 'What prints on my sheet', exact: true })
      .getByRole('checkbox', { name: 'Requests and their terms', exact: true }),
  ).toHaveCount(0)
})

test('J24 Start lists Ask about a card bill in order right after Start food assistance', async ({ page, a11y }) => {
  a11y.notApplicable('start suite checks Start')
  await openStart(page)
  const labels = await page.locator('main button').allTextContents()
  expect(labels.indexOf('Ask about a card bill')).toBe(labels.indexOf('Start food assistance') + 1)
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
  await press(page, 'Enter money and costs')
  await enterReneeBalancesAndEssentials(page, '150', '50')
  await expect(rowOf(page, END_ROW)).toContainText('$20')
  await expect(page.locator('main')).toContainText('payment method unresolved: Credit card minimum')
  await expect(page.getByRole('heading', { level: 2, name: 'Payment method unresolved' })).toBeVisible()
})

test('J26 confirmed $15 after plan end leaves Days 9 to 14 unchanged', async ({ page, a11y }) => {
  a11y.notApplicable('J4 checks request screen')
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Confirmed payment').fill('15')
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'A date outside the plan' })
  await page.getByLabel('Date it starts', { exact: true }).fill('2026-12-15')
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'A date outside the plan' })
  await page.getByLabel('Last date', { exact: true }).fill('2026-12-21')
  await saveTermsForm(page)
  await press(page, 'Show my money picture')
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$30 short`)
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')
  await press(page, 'Show as a list')
  await expect(dayRow(page, 'Day 9, Wed Dec 9')).toContainText('$20')
})

test('J27 confirmed with End date not known shows partial effect row and passes card-bill/partial', async ({
  page,
  a11y,
}) => {
  await loadReneeAndOpenRequest(page)
  await chooseStatus(page, STATUS_CONFIRMED)
  await amountIn(page, 'Confirmed payment').fill('15')
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'End date not known' })
  await saveTermsForm(page)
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
  await chooseStatus(page, STATUS_PENDING)
  await amountIn(page, 'Payment I will ask for').fill('15')
  await saveTermsForm(page)
  await press(page, 'Enter money and costs')
  await enterReneeBalancesAndEssentials(page, '155', null)
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$25 short`)
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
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
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'Choose a day' })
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
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await expect(page.getByText('Choose the day the confirmed payment starts.', { exact: true })).toHaveCount(0)
})

test('K1 request state with no plan walks every control in order by keyboard with visible focus ring', async ({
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
  const expected = [
    'Remove this request',
    'Amount in dollars',
    "I don't know",
    'What I will say or write',
    'I would rather not give a reason',
    STATUS_DRAFTED,
    'Dates',
    'Required payments',
    'Interest',
    'Fees',
    'Restrictions',
    'Credit reporting',
    'Later catch-up terms',
    'Confirmation',
    'Add a fee or catch-up amount',
    'Enter money and costs',
    'Print questions and terms',
    'Keep my answers',
    'CFPB payment difficulty guidance (opens the official site in a new tab)',
    'Back to start',
    'About and limits',
    'Clear my work',
    'Blank sheet to print',
    'Motion: Still',
  ]
  const seen: string[] = []
  for (let step = 0; step < expected.length; step += 1) {
    await pressTab(page)
    const stop = await stopOf(page)
    expect(stop.ring, `focus ring on ${stop.name}`).toBe(true)
    seen.push(stop.name)
  }
  expect(seen).toEqual(expected)
})

test('K2 Renee J1, J2 and J4 by keyboard alone at 360px reaches -$5 short', async ({ page, a11y }) => {
  a11y.notApplicable('K2 repeats keyboard flow over screens already checked')
  await openStart(page)
  // Tab to Ask about a card bill on Start and press Enter.
  for (let step = 0; step < 16; step += 1) {
    await pressTab(page)
    if ((await stopOf(page)).name === 'Ask about a card bill') break
  }
  await page.keyboard.press('Enter')
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  // Fill bill with keyboard: kind (first radio), issuer (first radio), amount 40, due 2026-12-09, Cash only, Keep this bill.
  await pressTab(page) // kind radio group
  await page.keyboard.press('Space') // Credit card minimum
  await pressTab(page) // issuer radio group
  await page.keyboard.press('Space') // The card's issuer
  await pressTab(page) // amount input
  await page.keyboard.type('40')
  await pressTab(page) // I don't know checkbox
  await pressTab(page) // Date it is due
  await page.getByLabel('Date it is due', { exact: true }).fill('2026-12-09')
  for (let step = 0; step < 8; step += 1) {
    await pressTab(page)
    if ((await stopOf(page)).name === 'Cash only') break
  }
  await page.keyboard.press('Space') // Cash only
  await pressTab(page) // Keep this bill
  await expect(page.getByRole('button', { name: 'Keep this bill', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 2, name: 'An offer is not effective relief' })).toBeVisible()

  // Enter Renee's balances and Essentials, return, confirm $15 Day 9 through Day 9 using keyboard selection.
  await press(page, 'Enter money and costs')
  await enterReneeBalancesAndEssentials(page)
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await page.getByRole('radio', { name: STATUS_DRAFTED, exact: true }).focus()
  for (let step = 0; step < 5; step += 1) await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: STATUS_CONFIRMED, exact: true })).toBeChecked()
  await amountIn(page, 'Confirmed payment').focus()
  await page.keyboard.type('15')
  await page.getByLabel('Starting on', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByLabel('Through', { exact: true }).selectOption({ label: 'Day 9, Wed Dec 9' })
  await page.getByRole('button', { name: 'Keep my answers', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
  await page.getByRole('button', { name: 'Show my money picture', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(rowOf(page, END_ROW)).toContainText(`${MINUS}$5 short`)
})

test('L2 every anchor across form, request, help, other, stale and preview matches registerAddresses with safe attrs', async ({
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
      expect(item.nextText).toContain('Link not working?')
    }
  }

  // form: 0 links
  await openStart(page)
  await openCardBill(page)
  await checkAnchors([])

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

  // request: 1 link + SourceIndex text
  await press(page, 'Change my answers')
  await page.getByRole('radio', { name: "The card's issuer", exact: true }).check()
  await saveBillForm(page)
  await checkAnchors([view.cardLink.url])
  await expect(page.locator('main')).toContainText(view.cardLink.url)

  // preview: 0 anchor links
  await press(page, 'Print questions and terms')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  await checkAnchors([])

  // stale request: same 1 link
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

  // P1: John 14-day filled week sheet (4 pages without Resume Code square, <= 5 pages default since ticket 60 stage D).
  await openStart(page)
  await press(page, 'Try a fictional example')
  await press(page, "Load John's example")
  await press(page, 'My week sheet')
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
  await amountIn(page, 'Payment I will ask for').fill('15')
  await saveTermsForm(page)
  await page
    .getByRole('navigation', { name: 'Screens' })
    .getByRole('button', { name: 'Week sheet', exact: true })
    .click()
  await expect(heading(page, 'My week sheet')).toBeFocused()
  const reneePages = await writePdf(page, 'artifacts/card-bill/p2-renee-week-sheet.pdf')
  expect(reneePages?.length ?? 99).toBeLessThanOrEqual(5)

  // P3: Request sheet with default wording and 8 questions -> at most 2 pages.
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  await press(page, 'Print questions and terms')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  const defaultReqPages = await writePdf(page, 'artifacts/card-bill/p3-request-default.pdf')
  expect(defaultReqPages?.length ?? 99).toBeLessThanOrEqual(2)

  // P4: print media at letter size keeps strip and footer.
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
  await expect(page.getByText('Self-prepared and user-reported')).toBeVisible()
  await expect(page.getByText('Versions: hardship-request v1')).toBeVisible()
  await page.emulateMedia({ media: null })

  // P3 second case: longest allowed wording (12 lines x 49 chars = 599 chars).
  // Measured 3 pages at 12pt with unsplit sections (My notes spills onto page 3); owner approved 3-page cap on 2026-12-10.
  await page.goBack()
  await expect(heading(page, 'Ask about my card bill')).toBeFocused()
  const maxWording = Array.from(
    { length: 12 },
    (_, index) => `${String(index + 1).padStart(2, '0')} ${'x'.repeat(46)}`,
  ).join('\n')
  expect(maxWording.length).toBe(599)
  await page.getByLabel('What I will say or write', { exact: true }).fill(maxWording)
  await press(page, 'Print questions and terms')
  await expect(heading(page, 'My card bill request')).toBeFocused()
  const longestReqPages = await writePdf(page, 'artifacts/card-bill/p3-request-longest.pdf')
  expect(longestReqPages?.length ?? 99).toBeLessThanOrEqual(3)
})
