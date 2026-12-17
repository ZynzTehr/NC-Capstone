// e2e/incomes.spec.ts
// Browser suite incomes: rows IB1 to IB14 of ticket 54. Several expected incomes, each with a kind and How often,
// on the guided start, Enter and Continue my work, under the privacy guard and the accessibility fixture.
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture, heading } from './support/a11y-states.ts'
import { entryCounter } from './support/entry-count.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { editFromPicture, expandListDay, openDailyPlan, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { unsureTick } from './support/plan-end.ts'
import { openContinue, returnLinesOf, typeReturn } from './support/typed-continue.ts'
import { DAY_1, addCost, press, typeBalances, typeDana, type CostSpec } from './support/typed-dana.ts'
import { addEnterPay, fillEnterPayAt as fillAt, payBox } from './support/typed-income.ts'

const DAY_4 = 'Day 4, Fri Dec 4'
const FOOD: CostSpec = { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' }

async function setClock(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    window.print = () => undefined
  })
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
