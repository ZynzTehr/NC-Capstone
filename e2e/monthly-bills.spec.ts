// e2e/monthly-bills.spec.ts
// Browser suite monthly-bills: rows MB1 to MB11 of ticket 45, at 360 by 740 under the privacy guard and the accessibility
// fixture. The clock is fixed at 2026-12-01 noon, and window.print is stubbed. Controls are found by role and name.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickDate } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  collectAllListDays,
  findListDay,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { extendPlanTo, openPlanDates, setPlanEnd, unsureTick } from './support/plan-end.ts'
import { openContinue, returnLinesOf, typeReturn } from './support/typed-continue.ts'
import { addCost, costBox, ensureCheck, press, typeBalances, type CostSpec } from './support/typed-dana.ts'
import { count, pressUpdate, setDay } from './support/update-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const EVERYDAY = 'Everyday (food, transport or contact)'
const RENT_WORDS = `Rent: $600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`
const BEFORE_DAY_1 = 'This date is before Day 1. Choose Day 1 or later.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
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
  await expect(heading(page, START_HEADING)).toBeVisible()
}

async function openEntry(page: Page): Promise<void> {
  await openStart(page)
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

/** Cash, No card and one monthly cost, left open. */
async function typeRent(page: Page, cash: string, spec: CostSpec = rent()): Promise<void> {
  const counter = entryCounter()
  await typeBalances(page, counter, cash, null)
  await addCost(page, counter, spec)
}

test('MB1 Rent every month: the closed row, how long it lasts and the monthly clause', async ({ page, a11y }) => {
  await openEntry(page)
  await typeRent(page, '1000')
  await a11y.check('enter/filled')
  await press(page, 'Close this cost')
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
  await openEntry(page)
  await typeRent(page, '1000')
  await openPlanDates(page)
  await unsureTick(page).check()
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('Jan 1')
  await expect(page.locator('main aside')).toContainText('$200 short')
  await openDailyPlan(page, 'list')
  await expect(await findListDay(page, 'Tue Dec 1')).toContainText('$400')
  await a11y.check('picture/filled')
  await openWeekSheet(page)
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText(
    'Covers your listed costs for 31 days.',
  )
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('(Money runs short Fri Jan 1)')
})

test('MB3 a first due date after the plan: owed later, and the Day 14 figure is the cash entered', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '1000', rent({ due: '2027-01-01' }))
  await submitEnter(page)
  await expect(page.getByText('Rent: $600 on Fri Jan 1, 2027. Owed later, and not in the end figure.')).toBeVisible()
  await expect(page.locator('main aside')).toContainText('$1,000 left on Dec 14')
  await a11y.check('picture/filled')
})

test('MB4 a first due date before Day 1 is refused beside the field and nothing is cleared', async ({ page, a11y }) => {
  await openEntry(page)
  await typeRent(page, '1000', rent({ due: '2026-11-30' }))
  await press(page, 'See my spending plan')
  const box = costBox(page)
  await expect(box.getByText(BEFORE_DAY_1, { exact: true })).toBeVisible()
  await expect(dateControl(box, 'First due date')).toContainText('Nov 30, 2026')
  await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('Rent')
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await a11y.check('enter/error')
})

test('MB5 update on Day 8: Paid and Still owed are offered and Take it off my list is not', async ({ page, a11y }) => {
  await openEntry(page)
  await typeRent(page, '1000')
  await submitEnter(page)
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
  await openDailyPlan(page, 'list')
  const rows = await collectAllListDays(page)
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
  await openEntry(page)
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
  await expect(heading(page, START_HEADING)).toBeVisible()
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
  await expectPicture(page)
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  expect(await check.innerText()).toBe(printedCheck)
  expect(await returnLinesOf(page)).toEqual(printed)
})

test('MB8 axe, 44 by 44 and the keyboard on Every month, open and closed', async ({ page, a11y }) => {
  await openEntry(page)
  const counter = entryCounter()
  await typeBalances(page, counter, '1000', null)
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Add a cost')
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
  await press(page, 'Close this cost')
  await a11y.check('enter/filled')
})

test('MB9 a 21 day plan with rent on Day 18: counted on its day and next due date owed later', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '700', rent({ due: '2026-12-18' }))
  await setPlanEnd(page, '2026-12-21')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$100 left on Dec 21')
  await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toHaveCount(0)
  await expect(page.getByText('Rent: $600 on Mon Jan 18, 2027. Owed later, and not in the end figure.')).toBeVisible()
  await openDailyPlan(page, 'list')
  await expect(await findListDay(page, 'Fri Dec 18')).toContainText('$100 left')
  await a11y.check('picture/filled')
})

test('MB10 a 14 day plan with rent on Day 18 is owed later, and extending to 21 days at an update counts it', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await typeRent(page, '1000', rent({ due: '2026-12-18' }))
  await submitEnter(page)
  await expect(page.getByText('Rent: $600 on Fri Dec 18, 2026. Owed later, and not in the end figure.')).toBeVisible()
  await setDay(page, '2026-12-07')
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
  await count(page, { cash: '1000', card: null, access: null })
  await extendPlanTo(page, '2026-12-21')
  await a11y.check('update/filled')
  await pressUpdate(page)
  await expect(page.locator('main aside')).toContainText('$400 left on Dec 21')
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
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expectPicture(page)
  await expect(page.getByText('Phone: $40 on Sun Feb 28, 2027. Owed later, and not in the end figure.')).toBeVisible()
  await openWeekSheet(page)
  await expect(page.getByRole('button', { name: 'Print this sheet' })).toBeVisible()
  const line = (await returnLinesOf(page)).find((entry) => entry.number === '9')
  expect(line?.value).toBe(
    `$40; Every month on the 31st, from Sun Feb 28, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
  )
})
