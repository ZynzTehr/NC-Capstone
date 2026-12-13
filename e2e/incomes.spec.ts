// e2e/incomes.spec.ts
// Browser suite incomes: rows IB1 to IB14 of ticket 54. Several expected incomes, each with a kind and How often,
// on the guided start, Enter and Continue my work, under the privacy guard and the accessibility fixture.
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import { dateControl, entryCounter, pickDate, pickOption, selectControl } from './support/entry-count.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import {
  editFromPicture,
  listDayButtons,
  openDailyPlan,
  openWeekSheet,
  submitEnter,
} from './support/picture-helpers.ts'
import { unsureTick } from './support/plan-end.ts'
import { openContinue, returnLinesOf, typeReturn } from './support/typed-continue.ts'
import { DAY_1, addCost, ensureCheck, press, typeBalances, typeDana, type CostSpec } from './support/typed-dana.ts'
import {
  fillCost,
  fillIncome,
  fillIncomeItem,
  heading,
  incomeItem,
  next,
  openGuided,
  openOption,
  option,
  panel,
  setClock,
  stepHeading,
  toStep,
  typeAmount,
} from './support/typed-guided.ts'
import { chooseIncomeKind, payBox } from './support/typed-income.ts'

const DAY_4 = 'Day 4, Fri Dec 4'
const FOOD: CostSpec = { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' }

type Income = {
  kind: string
  often: string
  expected?: string
  amount?: string
  usable?: string
  method?: string
  confirmed?: string
}

/** Adds one expected-pay slot on third-build Enter (using AddPayDialog for the 1st and PaySection for 2nd..6th). */
async function addEnterPay(page: Page): Promise<void> {
  await ensureCheck(page, 'chk-pay')
  const inlineBtn = page.getByRole('button', { name: 'Add pay I expect', exact: true })
  if ((await inlineBtn.count()) > 0) {
    await inlineBtn.click()
    return
  }
  await press(page, '+ Add expected pay')
  const dlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
  await dlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
}

/** Fills the income at `place` of `of`. Fill the first before the second is added: the legends change with the count. */
async function fillAt(page: Page, place: number, of: number, spec: Income): Promise<void> {
  const box = payBox(page, place, of)
  await chooseIncomeKind(box, spec.kind, spec.often)
  if (spec.expected !== undefined) await pickOption(selectControl(box, 'Day I expect it'), spec.expected)
  if (spec.amount !== undefined) {
    const amountGroup = box.getByRole('group', { name: /^Amount( each payment)?$/ })
    const unknown = amountGroup.getByRole('checkbox', { name: "I don't know" })
    if ((await unknown.count()) > 0 && (await unknown.isChecked())) await unknown.uncheck()
    await amountGroup.getByLabel('Amount in dollars').fill(spec.amount)
  }
  if (spec.usable !== undefined) await pickOption(selectControl(box, 'Day I can use it'), spec.usable)
  if (spec.method !== undefined)
    await box
      .getByRole('radiogroup', { name: 'How it will be paid', exact: true })
      .getByRole('radio', { name: spec.method, exact: true })
      .check()
  if (spec.confirmed !== undefined)
    await box
      .getByRole('radiogroup', { name: /^Has (the employer|it been) confirmed( it)?\?$/ })
      .getByRole('radio', { name: spec.confirmed, exact: true })
      .check()
}

const SEEDS = ['412.77', '538.61']

async function typeContinueSeed(page: Page): Promise<void> {
  await press(page, 'Add pay I expect')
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
  await expect(heading(page, START_HEADING)).toBeVisible()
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

async function weeklyJobAtStepFive(page: Page): Promise<void> {
  await openGuided(page)
  await unsureTick(page).check()
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '550')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await next(page)
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    often: 'Every week',
    expected: DAY_4,
    amount: '50',
    usable: DAY_4,
    how: 'Cash',
  })
}

test('IB1 guided: a weekly job income of $50 in cash counts in With pay forecast on each payday', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('GB17 checks the picture with the circle')
  await weeklyJobAtStepFive(page)
  await next(page)
  await press(page, 'See my money picture')
  await expectPicture(page)
  await expect(page.locator('main h1')).toHaveText('Up to $550')
  await openDailyPlan(page, 'list')
  await page
    .locator('#full-daily-plan')
    .getByRole('button', { name: /With pay/ })
    .click()
  await expect(page.locator('#full-daily-plan')).toContainText('Includes expected pay from its usable day')
  await listDayButtons(page).filter({ hasText: 'Fri Dec 4' }).click()
  await expect(page.locator('#full-daily-plan aside')).toContainText('Expected pay usable')
  await expect(page.locator('#full-daily-plan aside')).toContainText('+$50')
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
  await listDayButtons(page).filter({ hasText: 'Fri Dec 4' }).click()
  await expect(page.locator('#full-daily-plan aside')).toContainText('+$120')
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
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openContinue(page)
  const c = entryCounter()
  await typeReturn(page, c, {
    start: '2026-12-01',
    countedOn: DAY_1,
    cash: '550',
    card: 'none',
    costs: [FOOD],
  })
  await press(page, 'Add pay I expect')
  await expect(page.getByText('Add one for each line 8 row, in the order on my sheet.', { exact: true })).toBeVisible()
  await fillAt(page, 1, 1, {
    kind: 'Pay from a job',
    often: 'Just once',
    expected: DAY_4,
    amount: '120',
    usable: "I don't know",
    method: 'Cash',
    confirmed: 'Yes',
  })
  await press(page, 'Add pay I expect')
  await fillAt(page, 2, 2, {
    kind: 'Unemployment',
    often: 'Every week',
    expected: DAY_4,
    amount: '80',
    usable: DAY_4,
    method: 'Pay card',
  })
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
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
  await openGuided(page)
  const origin = page.url()
  const state = () => page.evaluate(() => history.state as unknown)
  await next(page)
  await next(page)
  await next(page)
  await next(page)
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), { amount: '412.77', often: 'Every week', how: 'Cash' })
  await openOption(page, 'Add another income')
  await fillIncomeItem(incomeItem(page), { kind: 'Unemployment', amount: '538.61', often: 'Every month' })
  await guard.check()
  await next(page)
  await press(page, 'See my money picture')
  await expectPicture(page)
  expect(page.url()).toBe(origin)
  expect(await state()).toEqual({ app: true, screen: 'picture', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  await editFromPicture(page)
  await expect(payBox(page, 2, 2)).toBeVisible()
  await guard.check()
  await submitEnter(page)
  expect(await guard.problems()).toEqual([])
  page.on('dialog', (dialog) => void dialog.accept())
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  expect(await seedsOnPage(page)).toEqual([])
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(payBox(page)).toHaveCount(0)
  expect(await seedsOnPage(page)).toEqual([])
  await page.goto('/')
  await openContinue(page)
  await expect(payBox(page)).toHaveCount(0)
  await typeContinueSeed(page)
  await guard.check()
  await page.reload()
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openContinue(page)
  await expect(payBox(page)).toHaveCount(0)
  expect(await seedsOnPage(page)).toEqual([])
  await page.goto('/')
  await openEnter(page)
  await expect(payBox(page)).toHaveCount(0)
  expect(await seedsOnPage(page)).toEqual([])
  expect(await guard.problems()).toEqual([])
})

const HINT_FIRST_PAY_DAY = 'The first pay day.'
const HINT_FIRST_USABLE =
  'For the first payment. The calendar marks each later payment usable the same number of days after its pay day.'
const HINT_EVERY_MONTH = 'Marked on the same day each month, or on the last day of a shorter month.'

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
    box.getByRole('radiogroup', { name: 'What kind of income', exact: true }).getByRole('radio', { name, exact: true })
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
  for (const hint of [HINT_FIRST_PAY_DAY, HINT_FIRST_USABLE, HINT_EVERY_MONTH]) await expect(text(hint)).toHaveCount(0)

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
  await press(page, 'Add pay I expect')
  await press(page, 'Add pay I expect')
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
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
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await next(page)
  await next(page)
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    often: 'Every week',
    expected: 'Day 3, Thu Dec 3',
    amount: '200',
    how: 'Cash',
  })
  await next(page)
  await press(page, 'See my money picture')
  await expectPicture(page)
  await press(page, 'Food & financial help')
  await expect(heading(page, 'Help with essentials.')).toBeFocused()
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
  for (let place = 1; place <= 6; place += 1) await press(page, 'Add pay I expect')
  await expect(page.getByRole('button', { name: 'Add pay I expect', exact: true })).toHaveCount(0)
  await expect(page.getByText(CAP, { exact: true })).toBeVisible()
  await expect(page.getByText('Add one for each line 8 row, in the order on my sheet.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Remove expected pay, 1 of 6', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Add pay I expect', exact: true })).toBeVisible()
})

const CAP = 'This site keeps up to 6 incomes. Remove one to add another.'

async function addUnemploymentJan28(page: Page): Promise<void> {
  await openOption(page, 'Add another income')
  const item = incomeItem(page)
  await fillIncomeItem(item, {
    kind: 'Unemployment',
    often: 'Just once',
    expected: 'Another date',
    amount: '600',
    how: 'Cash',
  })
  await pickDate(dateControl(item, 'Date I expect it'), '2027-01-28')
}

test('IB2 guided: an added Unemployment income lists under its kind and round-trips to Enter and week sheet', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('GB17 checks the picture with the circle')
  await weeklyJobAtStepFive(page)
  await addUnemploymentJan28(page)
  await expect(option(page, 'Add another income')).toContainText('has answers')
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await expect(page.getByText('Unemployment: expected Thu Jan 28, 2027, $600', { exact: true })).toBeVisible()
  await press(page, 'See my money picture')
  await expectPicture(page)
  await openWeekSheet(page)
  const lines = (await returnLinesOf(page)).filter((line) => line.number === '8')
  expect(lines).toHaveLength(2)
  expect(lines.map((l) => l.value).join('\n')).toContain('Unemployment')
  expect(lines.map((l) => l.value).join('\n')).toContain('$600')
})

const checked = (box: ReturnType<typeof payBox>, group: string, name: string) =>
  expect(
    box.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name, exact: true }),
  ).toBeChecked()

test('IB3 Update my plan holds both incomes, with their kinds and How often as the guided start chose them', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('IB4 and IB8a check Enter with two incomes')
  await weeklyJobAtStepFive(page)
  await addUnemploymentJan28(page)
  await next(page)
  await press(page, 'See my money picture')
  await expectPicture(page)
  await editFromPicture(page)
  const first = payBox(page, 1, 2)
  const second = payBox(page, 2, 2)
  await expect(first).toBeVisible()
  await expect(second).toBeVisible()
  await checked(first, 'What kind of income', 'Pay from a job')
  await checked(first, 'How often', 'Every week')
  await checked(second, 'What kind of income', 'Unemployment')
  await checked(second, 'How often', 'Just once')
  await expect(
    first.getByRole('group', { name: 'Amount each payment', exact: true }).getByLabel('Amount in dollars'),
  ).toHaveValue('50')
  await expect(second.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars')).toHaveValue(
    '600',
  )
  await expect(dateControl(second, 'Date I expect it')).toContainText('Jan 28, 2027')
})

test('IB8b axe on guided step 5 with two added items, and the remove buttons have their own names', async ({
  page,
  a11y,
}) => {
  test.slow()
  await openGuided(page)
  await toStep(page, 5, 'Income')
  await openOption(page, 'Add another income')
  await press(page, 'Add one more income')
  await fillIncomeItem(incomeItem(page, 1, 2), {
    kind: 'Pay from a job',
    often: 'Every week',
    expected: DAY_4,
    amount: '50',
  })
  await fillIncomeItem(incomeItem(page, 2, 2), { kind: 'Other income', often: 'Just once', amount: '20', how: 'Cash' })
  await expect(page.getByRole('button', { name: /^Remove this income/ })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Remove this income, 1 of 2', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove this income, 2 of 2', exact: true })).toBeVisible()
  for (const place of [1, 2]) {
    const box = incomeItem(page, place, 2)
    await expect(box.getByRole('radiogroup', { name: 'What kind of income', exact: true })).toHaveCount(1)
    await expect(box.getByRole('radiogroup', { name: 'How often', exact: true })).toHaveCount(1)
  }
  await a11y.check('guided/filled')
})

test('IB9b keyboard only on guided step 5: add an item, fill it, remove it', async ({ page, a11y }) => {
  a11y.notApplicable('IB8b checks step 5 with axe and the 44 pixel targets')
  await page.setViewportSize({ width: 320, height: 640 })
  await openGuided(page)
  await toStep(page, 5, 'Income')
  const key = page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab'
  await option(page, 'Add another income').focus()
  await page.keyboard.press('Enter')
  await expect(option(page, 'Add another income')).toHaveAttribute('aria-expanded', 'true')
  const add = page.getByRole('button', { name: 'Add one more income', exact: true })
  await add.focus()
  await page.keyboard.press('Enter')
  const kind = incomeItem(page, 2, 2)
    .getByRole('radiogroup', { name: 'What kind of income', exact: true })
    .getByRole('radio')
  await expect(kind.first()).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press(key)
  await expect(
    incomeItem(page, 2, 2).getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press(key)
  await expect(selectControl(incomeItem(page, 2, 2), 'Day I expect it')).toBeFocused()
  const stops = await walkStops(page)
  expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
  expect(stops.filter((stop) => !stop.ring)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await page.getByRole('button', { name: 'Remove this income, 2 of 2', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(incomeItem(page)).toHaveCount(1)
  await expect(add).toBeFocused()
  await page.getByRole('button', { name: 'Remove this income', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(incomeItem(page)).toHaveCount(1)
  await expect(add).toBeFocused()
})

test('IB13 guided: six incomes (one box and five items) offer no add button, show the cap line, and removing one brings it back', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('IB8b checks step 5 with items')
  await openGuided(page)
  await toStep(page, 5, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), { amount: '10' })
  await openOption(page, 'Add another income')
  const addButton = page.getByRole('button', { name: 'Add one more income', exact: true })
  for (let more = 0; more < 4; more += 1) await addButton.click()
  await expect(page.getByRole('button', { name: /^Remove this income/ })).toHaveCount(5)
  await expect(addButton).toHaveCount(0)
  await expect(page.getByText(CAP, { exact: true })).toBeVisible()
  await openOption(page, 'Unemployment')
  await expect(page.getByText(CAP, { exact: true })).toBeVisible()
  await expect(panel(page, 'Unemployment').getByRole('radiogroup')).toHaveCount(0)
  await expect(panel(page, 'Unemployment').getByRole('button')).toHaveCount(0)
  await openOption(page, 'Add another income')
  await page.getByRole('button', { name: 'Remove this income, 5 of 5', exact: true }).click()
  await expect(page.getByText(CAP, { exact: true })).toHaveCount(0)
  await expect(addButton).toBeFocused()
  await openOption(page, 'Unemployment')
  await expect(panel(page, 'Unemployment').getByRole('radiogroup', { name: 'How often', exact: true })).toHaveCount(1)
})

const SIX_INCOMES = [
  {
    label: 'Social Security or disability',
    often: 'Every month',
    expected: 'Day 2, Wed Dec 2',
    usable: 'Day 3, Thu Dec 3',
    amount: '1234.56',
  },
  {
    label: 'Unemployment',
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

test('IB11 print: a sheet with six full-length incomes keeps every line 8 whole, and its page count is recorded', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('IB8b checks step 5; the sheet is checked by the week-sheet suite')
  await openGuided(page)
  await unsureTick(page).check()
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '550')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await next(page)
  const [socialSecurity, unemployment, ...items] = SIX_INCOMES
  for (const box of [socialSecurity, unemployment]) {
    await openOption(page, box.label)
    await fillIncome(panel(page, box.label), { ...box, how: 'Direct deposit' })
  }
  await openOption(page, 'Add another income')
  for (let more = 1; more < items.length; more += 1) await press(page, 'Add one more income')
  for (const [index, item] of items.entries()) {
    await fillIncomeItem(incomeItem(page, index + 1, items.length), { ...item, how: 'Direct deposit' })
  }
  await next(page)
  await press(page, 'See my money picture')
  await expectPicture(page)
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
  test
    .info()
    .annotations.push({ type: 'pdf-pages', description: `artifacts/week-sheet/ib11-six-incomes.pdf: ${pages.length}` })
  for (const line of lines) {
    expect(
      pages.some((text) => text.includes(squash(line.value))),
      `line 8 is split or missing: ${line.value}`,
    ).toBe(true)
  }
})
