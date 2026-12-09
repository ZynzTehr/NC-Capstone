// e2e/timing-journey.spec.ts
// Browser suite timing-journey: rows J1 to J24, K1, K2, N1, N2, Y1, Y2, P1 to P4 and A1 to A7 of ticket 17, at 360 by 740
// under the privacy guard and the accessibility fixture, with the clock fixed at 2026-12-01 noon and window.print stubbed.
// The money picture shows the calendar of ticket 42, so a day's figure is read from its list form.
import { mkdirSync, writeFileSync } from 'node:fs'
import { name } from '../app.config.ts'
import { longDate } from '../src/packages/content/dates.ts'
import { checkedDate, firstStaleDay } from '../src/packages/content/register-dates.ts'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { addCost, press } from './support/typed-dana.ts'
import { DANA_ORIGINAL_LINE, brokenWords, chooseAnswer, openRequest, typeSplit } from './support/typed-request.ts'
import { openEnter } from './support/open-enter.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const FAMILY = 'Family contribution'
const PREPARE = 'Prepare my request'
const ZERO_IF_AGREED =
  'If this is agreed, the plan ends with $0 left. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.'
const ZERO_IN_EFFECT =
  'The agreed terms leave $0 at the end of the plan. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.'
const E1_ORIGINAL = `End of plan, Day 14, Mon Dec 14: ${MINUS}$37 short. First short day: Day 11, Fri Dec 11, ${MINUS}$7 short.`
const E1_PROPOSED = 'End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.'
const E7_LINE = 'End of plan, Day 14, Mon Dec 14: $23. First short day: none inside this plan.'
const E8_LINE = E1_ORIGINAL
const H1_TEXT =
  'Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $23 on Sat Dec 5, 2026 and the remaining $37 on Tue Dec 15, 2026? The total stays the same. Thank you.'
const ANSWER_HINT =
  'Until they answer, your plan keeps the original terms. An agreed change still leaves the money owed.'
const SHEET_CLOSING =
  'Nothing changes until someone agrees. When they answer, open this request on the website and choose their answer.'
const AFTER_PRINT = 'If nothing printed, your work is still here.'
const KEPT = 'The original terms stay in place and my work is kept. Help is not guaranteed.'
const AGREED_TERMS = 'These terms were agreed. Choose another answer to change them.'
const LOCKED =
  'This cost has a request, so its amount, day and kind stay as they are. To change them, remove the request first.'
const DAILY_LINE =
  'This cost repeats every day, so it cannot be moved or split here. Its dates and amount stay as they are.'
const COURT_NOTE =
  'A court-ordered payment, or one I am not sure about, keeps its date and amount. A request here does not change it.'
const STALE_WARNING = `The suggested words on this page were last checked on ${longDate(checkedDate('timing-request'))}. That is more than 30 days ago. Read them again before you use them.`
const FIXED = 'These dates are fixed because a sheet was printed with them.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const printCalls = (page: Page) => page.evaluate(() => Number(Reflect.get(window, 'printCalls')))
const state = (page: Page): Promise<Record<string, unknown> | null> => page.evaluate(() => history.state)
const wording = (page: Page) => page.getByLabel('My request, in my own words', { exact: true })
const answers = (page: Page) => page.getByRole('radiogroup', { name: 'What answer did I receive?', exact: true })
const summary = (page: Page) => page.locator('main output')
const roleRadio = (page: Page, label: string) => page.getByRole('radio', { name: label, exact: true })
const amountOf = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')

async function openStart(page: Page, clock = '2026-12-01T12:00:00'): Promise<void> {
  await page.clock.setFixedTime(new Date(clock))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function loadDana(page: Page, clock?: string): Promise<void> {
  await openStart(page, clock)
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Dana, then the request screen of Family contribution. */
async function openDanaRequest(page: Page): Promise<void> {
  await loadDana(page)
  await openRequest(page, FAMILY)
}

/** The split of $37 as the PRD asks for it, typed on the open request screen. */
const typeSplit37 = (page: Page) => typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })

/** Types the agreed part: the shape, the amount and the later day. */
async function typeAgreedSplit(page: Page, first: string): Promise<void> {
  await page.getByRole('radio', { name: 'They agreed to part now and the rest on a later day', exact: true }).check()
  await amountOf(page, 'Part they agreed to on the original day').fill(first)
  await page
    .getByLabel('Day they agreed to for the rest', { exact: true })
    .selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date they agreed to', { exact: true }).fill('2026-12-15')
}

/** The figure of one day, read from the list form of the money picture. */
async function dayFigure(page: Page, label: string): Promise<string> {
  const toggle = page.getByRole('button', { name: 'Show as a list', exact: true })
  if (await toggle.isVisible()) await toggle.click()
  const row = page
    .getByRole('table', { name: 'Money left at the end of each day', exact: true })
    .getByRole('row', { name: new RegExp(`^${label}`) })
  return (await row.getByRole('cell').innerText()).trim()
}

async function expectPicture(page: Page): Promise<void> {
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

async function saveWithoutPrinting(page: Page): Promise<void> {
  await press(page, 'Save without printing')
  await expect(summary(page)).toHaveText('Saved.')
}

async function backToPicture(page: Page): Promise<void> {
  await press(page, 'Back to my money picture')
  await expectPicture(page)
}

async function pressTab(page: Page): Promise<void> {
  // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  await page.keyboard.press(webkit ? 'Alt+Tab' : 'Tab')
}

/** The stops of Tab from the heading to the last control of the page, each with a visible focus ring. */
async function tabStops(page: Page): Promise<string[]> {
  await page.evaluate(() => {
    const h1 = document.querySelector('main h1')
    if (h1 instanceof HTMLElement) h1.focus()
  })
  const stops: string[] = []
  for (let step = 0; step < 40; step += 1) {
    await pressTab(page)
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
      const ring =
        style.outlineStyle === 'solid' && style.outlineWidth === '3px' && style.outlineColor === 'rgb(29, 78, 216)'
      const date = active instanceof HTMLInputElement && active.type === 'date'
      return { text: (labelled ?? '').trim(), ring, date }
    })
    if (found === null) break
    expect(found.ring, `${found.text} has a focus ring`).toBe(true)
    // A date box has a stop for its month, day and year parts, and counts as one stop.
    if (stops.at(-1) !== found.text || !found.date) stops.push(found.text)
    if (found.text === 'About and limits') break
  }
  return stops
}

/** The state of row K2: a saved request, the answer in part, and every control open. */
async function reachK2(page: Page): Promise<void> {
  await openDanaRequest(page)
  await typeSplit37(page)
  await chooseAnswer(page, 'I asked and have no answer yet')
  await saveWithoutPrinting(page)
  await chooseAnswer(page, 'They agreed to something different')
  await typeAgreedSplit(page, '40')
}

async function writePdf(page: Page, path: string): Promise<{ count: number; texts: string[] } | null> {
  if (page.context().browser()?.browserType().name() !== 'chromium') return null
  const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true })
  mkdirSync('artifacts/timing-journey', { recursive: true })
  writeFileSync(path, pdf)
  const count = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)?.length ?? 0
  return { count, texts: pdfPageTexts(pdf).map(squash) }
}

test('J1 the first request, from the money picture to an agreement', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await loadDana(page)
  await expect(
    page
      .getByRole('region', { name: 'Ask to move or split a payment', exact: true })
      .getByText('Family contribution', { exact: true }),
  ).toBeVisible()
  await openRequest(page, FAMILY)
  await expect(page).toHaveTitle(`${PREPARE} - ${name}`)
  await expect(page.getByText(DANA_ORIGINAL_LINE, { exact: true })).toBeVisible()
  await typeSplit37(page)
  await expect(
    page.getByText('I am asking to pay: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText(E1_ORIGINAL, { exact: true })).toBeVisible()
  await expect(page.getByText(E1_PROPOSED, { exact: true })).toBeVisible()
  await expect(page.getByText(ZERO_IF_AGREED, { exact: true })).toBeVisible()
  await expect(wording(page)).toHaveValue(H1_TEXT)
  // Review-24 F6: the hint under the answers and the answer that is not the one asked for.
  await expect(page.getByText(ANSWER_HINT, { exact: true })).toBeVisible()
  await expect(
    answers(page).getByRole('radio', { name: 'They agreed to something different', exact: true }),
  ).toBeVisible()
  await expect(page.getByText('They agreed to part of it', { exact: true })).toHaveCount(0)

  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  await expect(page).toHaveTitle(`Sheet preview - ${name}`)
  // Review-24 F4: the sheet's last line says how to bring the answer back, and its checklist uses the same answer.
  await expect(page.getByText(SHEET_CLOSING, { exact: true })).toBeVisible()
  await expect(page.getByText('They agreed to something different', { exact: true })).toBeVisible()
  await expect(page.locator('main').getByText('[DRAFTED]', { exact: true })).toBeVisible()
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await expect(page.getByText(AFTER_PRINT, { exact: true })).toBeVisible()

  await page.goBack()
  await expect(heading(page, PREPARE)).toBeVisible()
  await expect(roleRadio(page, 'A family member')).toBeChecked()
  await expect(amountOf(page, 'Part I can pay on the original day')).toHaveValue('23')
  await expect(answers(page).getByRole('radio', { name: 'I have not asked yet', exact: true })).toBeChecked()
  await expect(page.getByText('Status: [DRAFTED]', { exact: true })).toBeVisible()

  await chooseAnswer(page, 'I asked and have no answer yet')
  await saveWithoutPrinting(page)
  await expect(page.getByText('Status: [WAITING FOR AN ANSWER]', { exact: true })).toBeVisible()
  await backToPicture(page)
  await expect(page.getByText(`${FAMILY} [WAITING FOR AN ANSWER]`, { exact: true })).toBeVisible()
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText(`${MINUS}$37 short`)
  expect(await dayFigure(page, 'Day 7, Mon Dec 7')).toBe('$33')

  await openRequest(page, FAMILY)
  await chooseAnswer(page, 'They agreed to what I asked')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  expect(await dayFigure(page, 'Day 7, Mon Dec 7')).toBe('$70')
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText('$0')
  await expect(page.getByText('No short day in this plan for the costs listed.', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(page.getByText(`${FAMILY} [AGREED IN FULL]`, { exact: true })).toBeVisible()
  await expect(page.getByText(ZERO_IN_EFFECT, { exact: true })).toBeVisible()
  await expect(page.getByText(/^Fictional example, counted/)).toHaveCount(0)
  expect(page.url()).toBe('http://127.0.0.1:4173/')
  const entry = await state(page)
  expect(Object.keys(entry ?? {}).toSorted()).toEqual(['app', 'load', 'screen'])
})

test('J2 an agreement in part with the PRD figures', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await chooseAnswer(page, 'I asked and have no answer yet')
  await saveWithoutPrinting(page)
  await chooseAnswer(page, 'They agreed to something different')
  await typeAgreedSplit(page, '40')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  expect(await dayFigure(page, 'Day 7, Mon Dec 7')).toBe('$53')
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText(`${MINUS}$17 short`)
  await expect(page.locator('[data-lead]')).toContainText(`Sun Dec 13Day 13, ${MINUS}$7 short`)
  await expect(
    page.getByText('Family contribution: $20 on Tue Dec 15, 2026. Owed later, and not in the end figure.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(page.getByText(`${FAMILY} [AGREED TO SOMETHING DIFFERENT]`, { exact: true })).toBeVisible()
  await expect(page.getByText(ZERO_IN_EFFECT, { exact: true })).toHaveCount(0)

  await openRequest(page, FAMILY)
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  await expect(page.getByText('$40 on Sat Dec 5, 2026 (not paid); $20 on Tue Dec 15, 2026 (not paid)')).toBeVisible()
  await expect(page.getByText('$23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026').first()).toBeVisible()
})

test('J3 one save creates the request as agreed', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit(page, { role: 'A family member', first: '40', laterDate: '2026-12-15' })
  await chooseAnswer(page, 'They agreed to what I asked')
  await saveWithoutPrinting(page)
  await expect(page.getByText('Status: [AGREED IN FULL]', { exact: true })).toBeVisible()
  await expect(page.getByText(AGREED_TERMS, { exact: true })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Pay part now and the rest on a later day' })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Part I can pay on the original day' })).toHaveCount(0)
  await expect(page.getByLabel('Day I can pay the rest')).toHaveCount(0)
  await backToPicture(page)
  expect(await dayFigure(page, 'Day 7, Mon Dec 7')).toBe('$53')
  await expect(page.getByText(`${FAMILY} [AGREED IN FULL]`, { exact: true })).toBeVisible()
})

async function reachRefusal(page: Page, answer: string): Promise<void> {
  await openDanaRequest(page)
  await typeSplit37(page)
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  await page.goBack()
  await expect(heading(page, PREPARE)).toBeVisible()
  await chooseAnswer(page, answer)
}

test('J4 a refusal keeps every term and offers food help', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await reachRefusal(page, 'They said no')
  await expect(page.getByRole('heading', { level: 3, name: 'A refusal keeps my work' })).toBeVisible()
  await expect(page.getByText(KEPT, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open food help', exact: true })).toBeVisible()
  await saveWithoutPrinting(page)
  await backToPicture(page)
  expect(await dayFigure(page, 'Day 7, Mon Dec 7')).toBe('$33')
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText(`${MINUS}$37 short`)
  await expect(page.locator('[data-lead]')).toContainText(`Fri Dec 11Day 11, ${MINUS}$7 short`)
  await expect(page.getByText(`${FAMILY} [REFUSED]`, { exact: true })).toBeVisible()
  await press(page, 'Open food help')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  await page.goBack()
  await page.goBack()
  await expect(heading(page, PREPARE)).toBeVisible()
  await expect(roleRadio(page, 'A family member')).toBeChecked()
  await expect(amountOf(page, 'Part I can pay on the original day')).toHaveValue('23')
  await expect(wording(page)).toHaveValue(H1_TEXT)
})

test('J5 no answer keeps every term and offers food help', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await reachRefusal(page, 'I have stopped waiting for an answer')
  await expect(page.getByRole('heading', { level: 3, name: 'No answer keeps my work' })).toBeVisible()
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await expect(page.getByText(`${FAMILY} [NO ANSWER]`, { exact: true })).toBeVisible()
  expect(await dayFigure(page, 'Day 7, Mon Dec 7')).toBe('$33')
  await expect(page.getByRole('button', { name: 'Open food help', exact: true })).toBeVisible()
})

test('J6 changing the shape clears the amount and keeps the day', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await page.getByRole('radio', { name: 'Pay all of it on a later day', exact: true }).check()
  await expect(page.getByRole('group', { name: 'Part I can pay on the original day' })).toHaveCount(0)
  await expect(page.getByText('I am asking to pay: $60 on Tue Dec 15, 2026.', { exact: true })).toBeVisible()
  await expect(page.getByText(E7_LINE, { exact: true })).toBeVisible()
  await expect(page.getByText(ZERO_IF_AGREED, { exact: true })).toHaveCount(0)
  await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
  await expect(amountOf(page, 'Part I can pay on the original day')).toHaveValue('')
})

test('J7 a full move agreed', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await roleRadio(page, 'A family member').check()
  await page.getByRole('radio', { name: 'Pay all of it on a later day', exact: true }).check()
  await page
    .getByLabel('Day I can pay all of it', { exact: true })
    .selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date I can pay', { exact: true }).fill('2026-12-15')
  await chooseAnswer(page, 'They agreed to what I asked')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText('$23')
  await expect(
    page.getByText('Family contribution: $60 on Tue Dec 15, 2026. Owed later, and not in the end figure.', {
      exact: true,
    }),
  ).toBeVisible()
  await expect(page.getByText(ZERO_IN_EFFECT, { exact: true })).toHaveCount(0)
  expect(await dayFigure(page, 'Day 5, Sat Dec 5')).toBe('$113')
})

test('J8 a move inside the plan changes no figure, and the list starts after the original day', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await page.getByRole('radio', { name: 'Pay all of it on a later day', exact: true }).check()
  const later = page.getByLabel('Day I can pay all of it', { exact: true })
  await later.selectOption({ label: 'Day 10, Thu Dec 10' })
  await expect(page.getByText(E8_LINE, { exact: true }).first()).toBeVisible()
  const options = await later.locator('option').allInnerTexts()
  expect(options[0]).toBe('Choose a day')
  expect(options.slice(1, -1)).toEqual([
    'Day 6, Sun Dec 6',
    'Day 7, Mon Dec 7',
    'Day 8, Tue Dec 8',
    'Day 9, Wed Dec 9',
    'Day 10, Thu Dec 10',
    'Day 11, Fri Dec 11',
    'Day 12, Sat Dec 12',
    'Day 13, Sun Dec 13',
    'Day 14, Mon Dec 14',
  ])
  expect(options.at(-1)).toBe('A date after the plan ends')
})

test('J9 the checks say what to fix, beside the field, and nothing is saved', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await press(page, 'Print my request')
  await expect(summary(page)).toHaveText('2 things to fix. Nothing was saved yet.')
  await expect(page.getByText('Choose who I am asking.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose how I would pay.', { exact: true })).toBeVisible()
  for (const legend of ['Who I am asking', 'How I would pay']) {
    const group = page.getByRole('radiogroup', { name: legend, exact: true })
    await expect(group).toHaveAttribute('aria-invalid', 'true')
  }
  await expect(roleRadio(page, 'A family member')).toBeFocused()
  await a11y.check('request/error')

  await roleRadio(page, 'A family member').check()
  await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
  await press(page, 'Print my request')
  await expect(page.getByText('Enter the part I can pay on the original day.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the day.', { exact: true })).toBeVisible()
  await expect(amountOf(page, 'Part I can pay on the original day')).toBeFocused()

  await amountOf(page, 'Part I can pay on the original day').fill('60')
  await press(page, 'Print my request')
  await expect(page.getByText('Enter an amount above $0 and below the original amount.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose the day.', { exact: true })).toBeVisible()
  await amountOf(page, 'Part I can pay on the original day').fill('23')
  await expect(page.getByText('Enter an amount above $0 and below the original amount.', { exact: true })).toHaveCount(
    0,
  )
  await backToPicture(page)
  await expect(page.getByText(`${FAMILY} [`)).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Prepare a request for Family contribution', exact: true }),
  ).toBeVisible()
})

async function addCostFromPicture(page: Page, spec: Parameters<typeof addCost>[2]): Promise<void> {
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await addCost(page, entryCounter(), spec)
  await press(page, 'Review my money picture')
  await expectPicture(page)
}

test('J10 a daily household cost opens the screen as a refusal', async ({ page, a11y }) => {
  await loadDana(page)
  await addCostFromPicture(page, {
    label: 'Lunch',
    amount: '6',
    when: 'Every day',
    first: 'Day 1, Tue Dec 1',
    last: 'Through plan end',
    permitted: 'Cash only',
    kind: 'Household payment I choose to make',
  })
  await press(page, 'Prepare a request for Lunch')
  await expect(heading(page, PREPARE)).toBeFocused()
  await expect(page.getByText('Lunch', { exact: true })).toBeVisible()
  await expect(page.getByText(DAILY_LINE, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Change my money and costs', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back to my money picture', exact: true })).toBeVisible()
  await expect(page.getByRole('radiogroup')).toHaveCount(0)
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByRole('combobox')).toHaveCount(0)
  await a11y.check('request/error')
  await press(page, 'Change my money and costs')
  await expect(page.getByRole('button', { name: 'Remove Lunch', exact: true })).toBeVisible()
})

test('J11 a court-ordered or uncertain cost cannot open the screen', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await loadDana(page)
  await addCostFromPicture(page, {
    label: 'Fine',
    amount: '60',
    day: 'Day 5, Sat Dec 5',
    permitted: 'Cash only',
    kind: 'Court-ordered payment',
  })
  await expect(
    page.getByRole('button', { name: 'Prepare a request for Family contribution', exact: true }),
  ).toBeVisible()
  await expect(page.getByText(COURT_NOTE, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Prepare a request for Fine/ })).toHaveCount(0)
  await addCostFromPicture(page, {
    label: 'Maybe',
    amount: '30',
    day: 'Day 6, Sun Dec 6',
    permitted: 'Cash only',
    kind: 'Not sure',
  })
  await expect(page.getByRole('button', { name: /^Prepare a request for Maybe/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Open my request for (Fine|Maybe)/ })).toHaveCount(0)
})

test('J12 a print that does nothing keeps the request', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  await page.evaluate(() => {
    window.print = () => {
      throw new Error('no printer')
    }
  })
  await press(page, 'Print this sheet')
  await expect(page.getByText(AFTER_PRINT, { exact: true })).toBeVisible()
  await press(page, 'Back to my request')
  await expect(page.getByText('Status: [DRAFTED]', { exact: true })).toBeVisible()
})

test('J13 a cost that has a request is locked on the Enter screen', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await saveWithoutPrinting(page)
  await press(page, 'Back to my money picture')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(page.getByText(LOCKED, { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Change Family contribution', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open my request for Family contribution', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Family contribution', exact: true })).toHaveCount(0)
  await press(page, 'Change Family contribution')
  const box = page.getByRole('group', { name: 'Cost', exact: true })
  await expect(box.getByLabel('What it is', { exact: true })).toBeVisible()
  await expect(box.getByText(LOCKED, { exact: true })).toBeVisible()
  await expect(box.getByRole('button', { name: 'Open my request for Family contribution', exact: true })).toBeVisible()
  await expect(box.getByRole('radiogroup', { name: 'Can be paid by', exact: true })).toBeVisible()
  await expect(box.getByRole('button', { name: 'Close this cost', exact: true })).toBeVisible()
  for (const field of ['Amount', 'When', 'Day', 'What kind of cost']) {
    await expect(box.getByRole('group', { name: field, exact: true })).toHaveCount(0)
    await expect(box.getByRole('radiogroup', { name: field, exact: true })).toHaveCount(0)
    await expect(box.getByLabel(field, { exact: true })).toHaveCount(0)
  }
  await box.getByRole('button', { name: 'Open my request for Family contribution', exact: true }).click()
  await expect(heading(page, PREPARE)).toBeFocused()
  await press(page, 'Remove this request')
  await page.goBack()
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Family contribution', exact: true })).toBeVisible()
  await press(page, 'Change Family contribution')
  await expect(page.getByRole('group', { name: 'Cost', exact: true }).getByLabel('Day', { exact: true })).toBeVisible()
})

test('J14 My week sheet offers the Requests box and prints the request lines', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A6')
  await loadDana(page)
  await press(page, 'My week sheet')
  const boxes = page.getByRole('group', { name: 'What prints on my sheet' })
  await expect(boxes.getByRole('checkbox', { name: 'Requests and their terms', exact: true })).toHaveCount(0)
  await page.goBack()
  await openRequest(page, FAMILY)
  await typeSplit37(page)
  await chooseAnswer(page, 'I asked and have no answer yet')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await press(page, 'My week sheet')
  const labels = await boxes
    .getByRole('checkbox')
    .evaluateAll((all) =>
      all.map((box) => (box instanceof HTMLInputElement ? (box.labels?.[0]?.textContent ?? '').trim() : '')),
    )
  expect(labels.slice(0, 7)).toEqual([
    'Assets',
    'Costs and the calendar',
    'First gap and payment restrictions',
    'Requests and their terms',
    'Return values, to continue on the website',
    'Code to continue later',
    'Handwriting space',
  ])
  await expect(boxes.getByRole('checkbox', { name: 'Requests and their terms', exact: true })).toBeChecked()
  await expect(page.getByRole('heading', { level: 2, name: 'Requests', exact: true })).toBeVisible()
  const section = page.locator('section[aria-labelledby="sheet-requests"]')
  await expect(section).toContainText('$60 on Day 5, Sat Dec 5')
  await expect(section).toContainText('$23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026')
  await expect(section).toContainText('[WAITING FOR AN ANSWER]')
  await expect(section).toContainText(E1_ORIGINAL)
  await expect(section).toContainText(E1_PROPOSED)
  await expect(section).toContainText(ZERO_IF_AGREED)
  const numbers = page.locator('section[aria-labelledby="sheet-returnBlock"] tr[data-sheet-row] > td:first-child')
  await expect(numbers).toHaveText(Array.from({ length: 13 }, (_, index) => String(index + 1)))
  await expect(page.locator('section[aria-labelledby="sheet-returnBlock"]')).toContainText(
    'Request for line 12, Family contribution',
  )
  await press(page, 'Print this sheet')
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(page.getByText(FIXED, { exact: true })).toBeVisible()
})

test('J15 a person with no request goes from Start to food assistance with no request step', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openStart(page)
  await press(page, 'Start food assistance')
  await expect(heading(page, 'Choose my assistance route')).toBeFocused()
  expect((await state(page))?.screen).toBe('routes')
  await expect(page.getByRole('heading', { name: PREPARE })).toHaveCount(0)
  await expect(page.getByRole('textbox')).toHaveCount(0)
})

test('J16 every field is private and the names are the closed list', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A3')
  await reachK2(page)
  const fields = await page.locator('main').evaluate((main) => {
    const result: { type: string; auto: string | null; spell: string | null; name: string }[] = []
    for (const field of main.querySelectorAll('input, select, textarea')) {
      if (
        !(
          field instanceof HTMLInputElement ||
          field instanceof HTMLSelectElement ||
          field instanceof HTMLTextAreaElement
        )
      )
        continue
      result.push({
        type: field instanceof HTMLInputElement ? field.type : field.tagName.toLowerCase(),
        auto: field.getAttribute('autocomplete'),
        spell: field.getAttribute('spellcheck'),
        name: (field.labels?.[0]?.textContent ?? '').trim(),
      })
    }
    return result
  })
  for (const field of fields.filter((entry) => ['text', 'date', 'textarea'].includes(entry.type))) {
    expect(field.auto, field.name).toBe('off')
    expect(field.spell, field.name).toBe('false')
  }
  expect(fields.map((field) => field.name)).toEqual([
    'A family member',
    'Someone I live with',
    'A friend',
    'Someone else',
    'Pay part now and the rest on a later day',
    'Pay all of it on a later day',
    'Amount in dollars',
    'Day I can pay the rest',
    'Date I can pay',
    'My request, in my own words',
    'I have not asked yet',
    'I asked and have no answer yet',
    'They agreed to what I asked',
    'They agreed to something different',
    'They said no',
    'I have stopped waiting for an answer',
    'They agreed to part now and the rest on a later day',
    'They agreed to all of it on a later day',
    'Amount in dollars',
    'Day they agreed to for the rest',
    'Date they agreed to',
  ])
})

test('J17 the label of a cost is in the page text and nowhere else', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await loadDana(page)
  await addCostFromPicture(page, {
    label: 'SEED-LABEL-KQ7',
    amount: '186.57',
    day: 'Day 6, Sun Dec 6',
    permitted: 'Cash only',
    kind: 'Household payment I choose to make',
  })
  await openRequest(page, 'SEED-LABEL-KQ7')
  await expect(page.getByText('Original: $186.57 due Day 6, Sun Dec 6.', { exact: false })).toBeVisible()
  expect(await page.title()).not.toContain('SEED-LABEL-KQ7')
  expect(JSON.stringify(await state(page))).not.toContain('SEED-LABEL-KQ7')
  expect(page.url()).not.toContain('SEED-LABEL-KQ7')
})

test('J18 the preview leads back to the request and to Start', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A5')
  await openDanaRequest(page)
  await typeSplit37(page)
  await press(page, 'Print my request')
  await press(page, 'Back to my request')
  await expect(heading(page, PREPARE)).toBeFocused()
  await expect(page.getByText(DANA_ORIGINAL_LINE, { exact: true })).toBeVisible()
  await press(page, 'Print my request')
  await press(page, 'Back to start')
  await expect(heading(page, 'What do you need today?')).toBeFocused()
})

test('J19 the request screen at 200 percent text keeps every control reachable', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await typeSplit37(page)
  await a11y.check('request/filled')
})

test('J20 the suggested wording and a removed request', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await wording(page).fill('My own words')
  await expect(
    page.getByText('This is my own wording. If I change the amounts or days above, I read it again.'),
  ).toBeVisible()
  await press(page, 'Use the suggested wording again')
  await expect(wording(page)).toHaveValue(H1_TEXT)
  await expect(wording(page)).toBeFocused()
  await expect(page.getByText('This is my own wording.', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Use the suggested wording again', exact: true })).toHaveCount(0)
  await saveWithoutPrinting(page)
  await press(page, 'Remove this request')
  await expect(summary(page)).toHaveText('The request was removed. The original terms are in place.')
  await expect(
    page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }),
  ).not.toBeChecked()
  await expect(answers(page).getByRole('radio', { name: 'I have not asked yet', exact: true })).toBeChecked()
  // The choices of the removed request leave the screen with it, and focus goes to the message (review-24 F5, row PF4a).
  await expect(roleRadio(page, 'A family member')).not.toBeChecked()
  await expect(summary(page)).toBeFocused()
})

test('J21 the agreed part has its own errors, and a change of answer clears them', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await chooseAnswer(page, 'They agreed to something different')
  await press(page, 'Save without printing')
  const shape = page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true })
  await expect(page.getByText('Choose how I would pay.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose what they agreed to.', { exact: true })).toBeVisible()
  await expect(shape).toBeFocused()
  await chooseAnswer(page, 'They said no')
  await expect(page.getByText('Choose what they agreed to.', { exact: true })).toHaveCount(0)
  await chooseAnswer(page, 'They agreed to something different')
  await expect(page.getByText('Choose what they agreed to.', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Choose how I would pay.', { exact: true })).toBeVisible()
})

test('J22 printing the request fixes no plan date', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await press(page, 'Print my request')
  await press(page, 'Print this sheet')
  expect(await printCalls(page)).toBe(1)
  await press(page, 'Back to my request')
  await backToPicture(page)
  await press(page, 'Change my money and costs')
  await expect(page.getByText(FIXED, { exact: true })).toHaveCount(0)
})

test('J23 the wording box cuts at 12 lines and 600 characters with no message', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await wording(page).fill(Array.from({ length: 13 }, () => 'line').join('\n'))
  expect((await wording(page).inputValue()).split('\n')).toHaveLength(12)
  await wording(page).fill('a'.repeat(700))
  expect(await wording(page).inputValue()).toHaveLength(600)
  await expect(wording(page)).toBeFocused()
  await expect(summary(page)).toHaveText('')
  await expect(page.getByText('This is my own wording.', { exact: false })).toBeVisible()
  await wording(page).fill('one\n\ntwo\nthree')
  await typeSplit37(page)
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  const words = page.locator('section[aria-labelledby="sheet-wording"] p')
  await expect(words).toHaveText(['one', 'two', 'three'])
})

test('J24 a stale record keeps its words and shows the warning once', async ({ page, a11y }) => {
  await loadDana(page, `${firstStaleDay('timing-request')}T12:00:00`)
  await openRequest(page, FAMILY)
  const warning = page.getByText(STALE_WARNING, { exact: true })
  await expect(warning).toHaveCount(1)
  expect(await warning.evaluate((element) => getComputedStyle(element).fontWeight)).toBe('700')
  const afterHeading = await page.locator('main h1').evaluate((h1) => h1.nextElementSibling?.textContent ?? '')
  expect(afterHeading).toBe(STALE_WARNING)
  await typeSplit37(page)
  await expect(wording(page)).toHaveValue(H1_TEXT)
  await expect(page.getByRole('button', { name: 'Print my request', exact: true })).toBeVisible()
  await a11y.check('request/stale')
})

test('K1 Tab walks the request screen with nothing chosen', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1')
  await openDanaRequest(page)
  expect(await tabStops(page)).toEqual([
    'A family member',
    'Pay part now and the rest on a later day',
    'My request, in my own words',
    'Print my request',
    'I have not asked yet',
    'Save without printing',
    'Back to my money picture',
    'About and limits',
  ])
})

test('K2 Tab walks the request screen with every control open', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A3')
  await reachK2(page)
  expect(await tabStops(page)).toEqual([
    'A family member',
    'Pay part now and the rest on a later day',
    'Amount in dollars',
    'Day I can pay the rest',
    'Date I can pay',
    'My request, in my own words',
    'Print my request',
    'They agreed to something different',
    'They agreed to part now and the rest on a later day',
    'Amount in dollars',
    'Day they agreed to for the rest',
    'Date they agreed to',
    'Save without printing',
    'Remove this request',
    'Back to my money picture',
    'About and limits',
  ])
})

/** Dana with a second household payment `Help` of $30 on Day 6. */
async function addHelp(page: Page): Promise<void> {
  await addCostFromPicture(page, {
    label: 'Help',
    amount: '30',
    day: 'Day 6, Sun Dec 6',
    permitted: 'Cash only',
    kind: 'Household payment I choose to make',
  })
}

test('N1 the request shown is the cost held now, after Back', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await loadDana(page)
  await addHelp(page)
  await expect(page.getByRole('button', { name: 'Prepare a request for Help', exact: true })).toBeVisible()
  await openRequest(page, FAMILY)
  await expect(page.getByText('Original: $60 due Day 5, Sat Dec 5.', { exact: false })).toBeVisible()
  await backToPicture(page)
  await openRequest(page, 'Help')
  await expect(page.getByText('Original: $30 due Day 6, Sun Dec 6.', { exact: false })).toBeVisible()
  await page.goBack()
  await page.goBack()
  await expect(heading(page, PREPARE)).toBeVisible()
  await expect(page.getByText('Original: $30 due Day 6, Sun Dec 6.', { exact: false })).toBeVisible()
  await expect(page.getByText('Original: $60', { exact: false })).toHaveCount(0)
})

test('N2 the cost held changes with each navigation and never with history', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await loadDana(page)
  await addHelp(page)
  await openRequest(page, FAMILY)
  await backToPicture(page)
  await openRequest(page, 'Help')
  await page.goBack()
  await page.goBack()
  await backToPicture(page)
  await openRequest(page, FAMILY)
  await expect(page.getByText('Original: $60 due Day 5, Sat Dec 5.', { exact: false })).toBeVisible()
})

async function reachSaved(page: Page): Promise<void> {
  await openDanaRequest(page)
  await typeSplit37(page)
  await wording(page).fill('SEED-WORDS-V2')
  await saveWithoutPrinting(page)
}

test('Y1 Clear my work empties the request holder', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await reachSaved(page)
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeVisible()
  await press(page, 'Back to start')
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await openRequest(page, FAMILY)
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(1)
  await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
  await amountOf(page, 'Part I can pay on the original day').fill('23')
  await page.getByLabel('Day I can pay the rest', { exact: true }).selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date I can pay', { exact: true }).fill('2026-12-15')
  await expect(wording(page)).toHaveValue(H1_TEXT)
  await expect(roleRadio(page, 'A family member')).not.toBeChecked()
})

test('Y2 a stored copy of the page shown again empties the request holder', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await reachSaved(page)
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await expect(heading(page, 'What do you need today?')).toBeFocused()
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await openRequest(page, FAMILY)
  await expect(roleRadio(page, 'A family member')).not.toBeChecked()
  await page.getByRole('radio', { name: 'Pay all of it on a later day', exact: true }).check()
  await page
    .getByLabel('Day I can pay all of it', { exact: true })
    .selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date I can pay', { exact: true }).fill('2026-12-15')
  await expect(wording(page)).not.toHaveValue('SEED-WORDS-V2')
})

async function previewPdf(page: Page, path: string) {
  return writePdf(page, `artifacts/timing-journey/${path}`)
}

test('P1 the request sheet, asked and waiting for an answer, prints on one page with its footer', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('checked by A5')
  await openDanaRequest(page)
  await typeSplit37(page)
  await chooseAnswer(page, 'I asked and have no answer yet')
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  const pdf = await previewPdf(page, 'request.pdf')
  if (pdf === null) return
  test.info().annotations.push({ type: 'pdf-pages', description: String(pdf.count) })
  // Ticket 24's ruling of 2026-12-08: the longer closing line had moved "The answer I received" to a second page; a print-only
  // spacing change (ticket 61, stage 3d) brings it back, so the asked state is one page again, as the cap before the words was.
  expect(pdf.count).toBe(1)
  const text = pdf.texts.join(' ')
  expect(text).toContain(squash('Versions: timing-request v1'))
  expect(text).toContain(squash('Self-prepared and user-reported'))
})

test('P2 Dana with a request and the Requests box prints on five pages or fewer', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A6')
  await openDanaRequest(page)
  await typeSplit37(page)
  await chooseAnswer(page, 'I asked and have no answer yet')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await press(page, 'My week sheet')
  // Ticket 60: a session with a request starts with the code box unticked, so the cap holds for the sheet as it starts.
  await expect(
    page
      .getByRole('group', { name: 'What prints on my sheet' })
      .getByRole('checkbox', { name: 'Code to continue later', exact: true }),
  ).not.toBeChecked()
  const pdf = await previewPdf(page, 'week-sheet-with-request.pdf')
  if (pdf === null) return
  test.info().annotations.push({ type: 'pdf-pages', description: String(pdf.count) })
  expect(pdf.count).toBeLessThanOrEqual(5)
})

test('P3 the longest allowed wording still prints on two pages or fewer', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A5')
  await openDanaRequest(page)
  await typeSplit37(page)
  const line = `${'abcdef '.repeat(6)}abcdefg`
  expect(line).toHaveLength(49)
  await wording(page).fill(Array.from({ length: 12 }, () => line).join('\n'))
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  const pdf = await previewPdf(page, 'request-long.pdf')
  if (pdf === null) return
  test.info().annotations.push({ type: 'pdf-pages-long', description: String(pdf.count) })
  expect(pdf.count).toBeLessThanOrEqual(2)
})

test('P4 no word of the request sheet or the week sheet breaks inside a cell', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A5')
  await openDanaRequest(page)
  await typeSplit37(page)
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  expect(await brokenWords(page)).toEqual([])
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  expect(await brokenWords(page)).toEqual([])
  await page.emulateMedia({ media: 'screen' })
  await page.setViewportSize({ width: 360, height: 740 })
  await press(page, 'Back to my request')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await press(page, 'My week sheet')
  expect(await brokenWords(page)).toEqual([])
  await page.setViewportSize({ width: 816, height: 1056 })
  await page.emulateMedia({ media: 'print' })
  expect(await brokenWords(page)).toEqual([])
})

test('A1 the empty request screen', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await a11y.check('request/empty')
})

test('A2 the request screen with errors, and its refusal', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await press(page, 'Print my request')
  await expect(summary(page)).toHaveText('2 things to fix. Nothing was saved yet.')
  await a11y.check('request/error')
})

test('A3 the request screen in the state of K2', async ({ page, a11y }) => {
  await reachK2(page)
  await a11y.check('request/filled')
})

test('A4 the money picture with the section and an agreed request', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await typeSplit37(page)
  await chooseAnswer(page, 'They agreed to what I asked')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await expect(page.getByText(`${FAMILY} [AGREED IN FULL]`, { exact: true })).toBeVisible()
  await a11y.check('picture/filled')
})

test('A5 the request preview, and after Print', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await typeSplit37(page)
  await press(page, 'Print my request')
  await expect(heading(page, 'My request')).toBeFocused()
  await a11y.check('sheet/filled')
  await press(page, 'Print this sheet')
  await expect(page.getByText(AFTER_PRINT, { exact: true })).toBeVisible()
  await a11y.check('sheet/after-print')
})

test('A6 My week sheet with the Requests box', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await typeSplit37(page)
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await press(page, 'My week sheet')
  await expect(
    page
      .getByRole('group', { name: 'What prints on my sheet' })
      .getByRole('checkbox', { name: 'Requests and their terms', exact: true }),
  ).toBeChecked()
  await a11y.check('week-sheet/filled')
})

test('A7 the Enter screen with the locked row open', async ({ page, a11y }) => {
  await openDanaRequest(page)
  await typeSplit37(page)
  await saveWithoutPrinting(page)
  await backToPicture(page)
  await press(page, 'Change my money and costs')
  await press(page, 'Change Family contribution')
  await expect(page.getByRole('group', { name: 'Cost', exact: true }).getByText(LOCKED, { exact: true })).toBeVisible()
  await a11y.check('enter/filled')
})

test('RM10 the section of the money picture and its buttons are not printed', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A4')
  await loadDana(page)
  const example = await previewPdf(page, 'picture-example.pdf')
  await openRequest(page, FAMILY)
  await typeSplit37(page)
  await chooseAnswer(page, 'I asked and have no answer yet')
  await saveWithoutPrinting(page)
  await backToPicture(page)
  const asked = await previewPdf(page, 'picture-asked.pdf')
  if (example === null || asked === null) return
  test.info().annotations.push({ type: 'pdf-pages', description: `example ${example.count}, asked ${asked.count}` })
  expect(example.count).toBe(3)
  expect(asked.count).toBe(3)
  expect(asked.texts.join(' ')).not.toContain(squash('Ask to move or split a payment'))
})

test('J25 the saved line goes when the person edits a field', async ({ page, a11y }) => {
  a11y.notApplicable('checked by A1 to A7')
  await openDanaRequest(page)
  await typeSplit37(page)
  await saveWithoutPrinting(page)
  await amountOf(page, 'Part I can pay on the original day').fill('24')
  await expect(summary(page)).toHaveText('')
})
