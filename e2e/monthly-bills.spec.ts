// e2e/monthly-bills.spec.ts
// Browser suite monthly-bills: rows MB1 to MB8 of ticket 45, at 360 by 740 under the privacy guard and the accessibility
// fixture. The clock is fixed at 2026-12-01 noon, and window.print is stubbed. Controls are found by role and name.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import { addCost, costBox, press, typeBalances, type CostSpec } from './support/typed-dana.ts'
import { openContinue, returnLinesOf, typeReturn } from './support/typed-continue.ts'
import { count, pressUpdate, setDay } from './support/update-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const EVERYDAY = 'Everyday (food, transport or contact)'
const RENT_WORDS = `Rent: $600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`
const UNSURE = "I'm not sure. Show me how long my money will last"
const BEFORE_DAY_1 = 'This date is before Day 1. Choose Day 1 or later.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const region = (page: Page) => page.getByRole('region', { name: 'How long it lasts', exact: true })
const rent = (over: Partial<CostSpec> = {}): CostSpec => ({
  label: 'Rent',
  amount: '600',
  when: 'Every month',
  due: '2026-12-01',
  permitted: 'Cash only',
  ...over,
})

async function openStart(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

async function openEntry(page: Page): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

/** Cash, No card and one monthly cost, left open. */
async function typeRent(page: Page, cash: string, spec: CostSpec = rent()): Promise<void> {
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, spec)
}

async function review(page: Page): Promise<void> {
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('MB1 Rent every month: the closed row, how long it lasts and the monthly clause', async ({ page, a11y }) => {
  await openEntry(page)
  await typeRent(page, '1000')
  await a11y.check('enter/filled')
  await press(page, 'Close this cost')
  const rows = page.getByRole('region', { name: 'Costs I need to cover', exact: true }).getByRole('listitem')
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText(RENT_WORDS.replace('Rent: ', ''))
  await expect(rows.first()).toContainText('Rent')
  await a11y.check('enter/filled')
  await review(page)
  const how = region(page)
  await expect(how.locator('p')).toHaveText([
    'Covers your listed costs for 31 days.',
    '(Money runs short Fri Jan 1)',
    'Monthly costs carry on past the plan end.',
  ])
  await a11y.check('picture/filled')
})

test('MB2 not sure about the plan: the calendar draws Day 1 to Day 32 with the rent in the cell names', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '1000')
  await page
    .getByRole('radiogroup', { name: 'How long is this plan?' })
    .getByRole('radio', { name: UNSURE, exact: true })
    .check()
  await review(page)
  const day1 = page.getByRole('button', { name: /^Day 1, Tue Dec 1, money left \$400, monthly cost: Rent −\$600$/ })
  await expect(day1).toBeVisible()
  await page.getByRole('button', { name: 'Jan 2027', exact: true }).click()
  const day32 = page.getByRole('button', {
    name: /^Day 32, Fri Jan 1, money left −\$200.*first short day.*monthly cost: Rent −\$600$/,
  })
  await expect(day32).toBeVisible()
  await expect(page.getByRole('button', { name: /^Day 33, / })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Key to the calendar', exact: true })).toHaveText(
    /First short day.*Short.*Cost due that day/s,
  )
  await a11y.check('picture/filled')
})

test('MB3 a first due date after the plan: owed later, and the Day 14 figure is the cash entered', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '1000', rent({ due: '2027-01-01' }))
  await review(page)
  await expect(page.getByText('Rent: $600 on Fri Jan 1, 2027. Owed later, and not in the end figure.')).toBeVisible()
  await expect(
    page.getByText('Money left at the end of Day 14, Mon Dec 14', { exact: true }).locator('..'),
  ).toContainText('$1,000')
  await a11y.check('picture/filled')
})

test('MB4 a first due date before Day 1 is refused beside the field and nothing is cleared', async ({ page, a11y }) => {
  await openEntry(page)
  await typeRent(page, '1000', rent({ due: '2026-11-30' }))
  await press(page, 'Review my money picture')
  const box = costBox(page)
  await expect(box.getByText(BEFORE_DAY_1, { exact: true })).toBeVisible()
  await expect(box.getByLabel('First due date', { exact: true })).toHaveValue('2026-11-30')
  await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('Rent')
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await a11y.check('enter/error')
})

test('MB5 update on Day 8: Paid and Still owed are offered and Take it off my list is not', async ({ page, a11y }) => {
  await openEntry(page)
  await typeRent(page, '1000')
  await review(page)
  await setDay(page, '2026-12-08')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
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
  await page.getByRole('button', { name: 'Show as a list', exact: true }).click()
  const table = page.getByRole('table', { name: 'Money left at the end of each day', exact: true })
  const rows = (await table.locator('tbody tr').allInnerTexts()).map((row) => row.replaceAll(/\s+/g, ' ').trim())
  expect(rows).toHaveLength(7)
  for (const row of rows) expect(row).toContain('$400')
})

test('MB6 typed amounts and dates reach no address, history entry, title or log', async ({ page, a11y }) => {
  const logs: string[] = []
  page.on('console', (message) => logs.push(message.text()))
  page.on('pageerror', (error) => logs.push(String(error)))
  await openEntry(page)
  const origin = page.url()
  await typeRent(page, '731.19', rent({ amount: '598.61', due: '2026-12-09', dueLast: '2027-02-03' }))
  await a11y.check('enter/filled')
  await review(page)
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
  await openEntry(page)
  await typeRent(page, '1000')
  await review(page)
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const printed = await returnLinesOf(page)
  const line = printed.find((entry) => entry.number === '9')
  expect(line?.label).toBe('Rent')
  expect(line?.value).toBe(RENT_WORDS.replace('Rent: ', ''))
  const check = page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)
  const printedCheck = await check.innerText()
  await a11y.check('sheet/filled')

  page.on('dialog', (dialog) => {
    void dialog.accept()
  })
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openContinue(page)
  await typeReturn(page, entryCounter(), {
    start: '2026-12-01',
    countedOn: 'Day 1, Tue Dec 1',
    cash: '1000',
    card: 'none',
    costs: [rent({ kind: 'Everyday (food, transport or contact)' })],
  })
  await a11y.check('continue/filled')
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  expect(await check.innerText()).toBe(printedCheck)
  expect(await returnLinesOf(page)).toEqual(printed)
})

test('MB8 axe, 44 by 44 and the keyboard on Every month, open and closed', async ({ page, a11y }) => {
  await openEntry(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await press(page, 'Add a cost')
  const box = costBox(page)
  await expect(box.getByLabel('What it is', { exact: true })).toBeFocused()
  await box.getByLabel('What it is', { exact: true }).fill('Rent')
  await box.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('600')
  const when = box.getByRole('radiogroup', { name: 'When', exact: true })
  await when.getByRole('radio', { name: 'One day', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(when.getByRole('radio', { name: 'Every month', exact: true })).toBeChecked()
  await expect(box.getByRole('group', { name: 'Amount each month', exact: true })).toBeVisible()
  await page.keyboard.press('Tab')
  const first = box.getByLabel('First due date', { exact: true })
  await expect(first).toBeFocused()
  await first.fill('2026-12-01')
  await expect(first).toHaveValue('2026-12-01')
  await expect(box.getByText('Choose the next day it is due. It repeats on this day of each month.')).toBeVisible()
  await expect(box.getByText('Leave empty if it goes on.')).toBeVisible()
  await a11y.check('enter/filled')
  await box.getByRole('radio', { name: 'Cash only', exact: true }).check()
  await press(page, 'Close this cost')
  await a11y.check('enter/filled')
})

test('MB9 a 21 day plan with rent on Day 18: counted on its day, the next due date owed later, and the key says Cost due that day', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '700', rent({ due: '2026-12-18' }))
  await page
    .getByRole('radiogroup', { name: 'How long is this plan?' })
    .getByRole('radio', { name: '21 days', exact: true })
    .check()
  await review(page)
  await expect(
    page.getByText('Money left at the end of Day 21, Mon Dec 21', { exact: true }).locator('..'),
  ).toContainText('$100')
  // Only the next due date after the plan is owed later, and it is not in the end figure.
  await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toHaveCount(0)
  await expect(page.getByText('Rent: $600 on Mon Jan 18, 2027. Owed later, and not in the end figure.')).toBeVisible()
  await expect(
    page.getByRole('button', { name: /^Day 18, Fri Dec 18, money left \$100, monthly cost: Rent −\$600$/ }),
  ).toBeVisible()
  await expect(page.getByRole('list', { name: 'Key to the calendar', exact: true })).toContainText('Cost due that day')
  await a11y.check('picture/filled')
})

test('MB10 a 14 day plan with rent on Day 18 is owed later, and extending to 21 days at an update counts it', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '1000', rent({ due: '2026-12-18' }))
  await review(page)
  await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toBeVisible()
  await setDay(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await count(page, { cash: '1000', card: null, access: null })
  await page
    .getByRole('radiogroup', { name: 'Extend my plan to 21 days?', exact: true })
    .getByRole('radio', { name: 'Yes, extend my plan to Day 21, Mon Dec 21', exact: true })
    .check()
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.getByText('Plan: Day 1, Tue Dec 1 to Day 21, Mon Dec 21.', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Money left at the end of Day 21, Mon Dec 21', { exact: true }).locator('..'),
  ).toContainText('$400')
  // Only the next due date after the plan is owed later, and it is not in the end figure.
  await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toHaveCount(0)
  await expect(page.getByText('Rent: $600 on Mon Jan 18, 2027. Owed later, and not in the end figure.')).toBeVisible()
})

test('MB11 a clamped first due date prints as one monthly line that names the 31st, and Continue rebuilds it', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openContinue(page)
  await typeReturn(page, entryCounter(), {
    start: '2027-01-25',
    length: '21 days',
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
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText('Phone: $40 on Sun Feb 28, 2027. Owed later, and not in the end figure.')).toBeVisible()
  await press(page, 'My week sheet')
  await press(page, 'Preview and print')
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const line = (await returnLinesOf(page)).find((entry) => entry.number === '9')
  expect(line?.value).toBe(
    `$40; Every month on the 31st, from Sun Feb 28, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
  )
})
