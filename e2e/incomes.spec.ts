// e2e/incomes.spec.ts
// Browser suite incomes: rows IB1, IB4 to IB7, IB8a, IB9a, IB10 and IB13 (Enter and Continue) of ticket 54, stage 2, and
// IB2, IB3, IB8b, IB9b, IB11 and IB13 (the guided start) of stage 3. Several expected incomes, each with a kind and How
// often, on the guided start, Enter and Continue my work, under the privacy guard and the accessibility fixture, with the
// clock at 2026-12-01 noon. IB12 is rows GL1 and GL16 of e2e/guided-layout.spec.ts.
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { domStops, walkStops } from './support/keyboard.ts'
import { openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { unsureTick } from './support/plan-end.ts'
import { payBox, chooseIncomeKind } from './support/typed-income.ts'
import { DAY_1, press, typeBalances, typeDana, addCost, type CostSpec } from './support/typed-dana.ts'
import { pdfPageTexts, squash } from './support/pdf-text.ts'
import { openContinue, returnLinesOf, typeReturn } from './support/typed-continue.ts'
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

const MINUS = '−'
const DAY_4 = 'Day 4, Fri Dec 4'
const FOOD: CostSpec = { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Cash only' }

const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })

type Income = {
  kind: string
  often: string
  expected?: string
  amount?: string
  usable?: string
  method?: string
  confirmed?: string
}

/** Fills the income at `place` of `of`. Fill the first before the second is added: the legends change with the count. */
async function fillAt(page: Page, place: number, of: number, spec: Income): Promise<void> {
  const box = payBox(page, place, of)
  await chooseIncomeKind(box, spec.kind, spec.often)
  if (spec.expected !== undefined)
    await box.getByLabel('Day I expect it', { exact: true }).selectOption({ label: spec.expected })
  if (spec.amount !== undefined)
    await box
      .getByRole('group', { name: /^Amount( each payment)?$/ })
      .getByLabel('Amount in dollars')
      .fill(spec.amount)
  if (spec.usable !== undefined)
    await box.getByLabel('Day I can use it', { exact: true }).selectOption({ label: spec.usable })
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

/** Adds an income on Continue my work and types the second seed into its amount. */
async function typeContinueSeed(page: Page): Promise<void> {
  await press(page, 'Add pay I expect')
  await payBox(page).getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('538.61')
}

/** The seeds that are still on the page: in the text of any element or in the value of any box. */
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
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openEnter(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Enter money and costs' })).toBeVisible()
}

/** Cash $550, no card, one cost of $10 a day, and the two incomes that pay on Day 4. */
async function enterTwoOnOneDay(page: Page): Promise<void> {
  const c = entryCounter()
  await openBlankEnter(page)
  await typeBalances(page, c, '550', null)
  await addCost(page, c, FOOD)
  await openNoteDown(page)
  await press(page, 'Add pay I expect')
  await fillAt(page, 1, 1, {
    kind: 'Pay from a job',
    often: 'Just once',
    expected: DAY_4,
    amount: '120',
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
}

/** The guided start with "I'm not sure", cash $550 and Food $10 every day, on step 5 with Pay from a job answered: $50 every
 *  week from Day 4, usable Day 4, paid in cash. Counted on every pay day, the money never runs short. */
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

test('IB1 guided: a weekly job income of $50 in cash is counted on every pay day: the money never runs short, so no circle', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('GB17 checks the picture with the circle')
  await weeklyJobAtStepFive(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.locator('main')).toContainText('$550')
  await expect(page.locator('main')).not.toContainText('Money runs short')
  await expect(page.locator('main')).toContainText(
    'These figures count the pay I expect, from Fri Dec 4. Without that pay, money runs short on Day 56, Mon Jan 25 (−$10 short) (does not include: card money, access not confirmed).',
  )
  // The calendar is one month at a time: December holds four pay days as a grid. January and February are summaries with the
  // credit row and their counted pay days, and open into the same grid.
  const marked = page.getByRole('button', { name: /pay expected/i })
  await expect(marked).toHaveCount(4)
  await page.getByRole('button', { name: /^Jan 2027/ }).click()
  await expect(page.locator('main')).toContainText(
    'Pay expected, counted: Fri Jan 1, Fri Jan 8, Fri Jan 15, Fri Jan 22, Fri Jan 29',
  )
  await expect(page.locator('main')).toContainText('+$250')
  await page.getByRole('button', { name: 'More info about January 2027', exact: true }).click()
  await expect(marked).toHaveCount(5)
  for (const date of ['Fri Jan 1', 'Fri Jan 8', 'Fri Jan 15', 'Fri Jan 22', 'Fri Jan 29']) {
    await expect(day(page, `Day \\d+, ${date},`)).toHaveAccessibleName(/pay expected, counted \+\$50/)
  }
  await page.getByRole('button', { name: /^Feb 2027/ }).click()
  await expect(page.locator('main')).toContainText(
    'Pay expected, counted: Fri Feb 5, Fri Feb 12, Fri Feb 19, Fri Feb 26',
  )
  await page.getByRole('button', { name: /^Jan 2027/ }).click()
  await expect(page.locator('main').getByRole('button', { name: /back at \$0 or above/ })).toHaveCount(0)
  await day(page, 'Day 60, Fri Jan 29').click()
  const open = page.locator('[data-day-panel]')
  await expect(open).toContainText('Pay counted')
  await expect(open).toContainText('+$50')
})

test('IB4 Enter: two incomes on one day, each answered in full, make one marked day that names both', async ({
  page,
  a11y,
}) => {
  test.slow()
  await enterTwoOnOneDay(page)
  await expect(payBox(page, 1, 2)).toBeVisible()
  await expect(payBox(page, 2, 2)).toBeVisible()
  await a11y.check('enter/filled')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const pay = day(page, 'Day 4, Fri Dec 4')
  await expect(pay).toHaveAccessibleName(/pay expected from 2 incomes, 1 counted/)
  await pay.click()
  const open = page.locator('[data-day-panel]')
  await expect(open.getByRole('heading', { name: 'Pay from a job', exact: true })).toBeVisible()
  await expect(open.getByRole('heading', { name: 'Unemployment', exact: true })).toBeVisible()
  await expect(open).toContainText('Amount each payment: $80')
  // One income counts and the other, paid by pay card, does not: each has its own tag, and the one left out its sentence.
  await expect(open.getByText('Pay expected, counted.', { exact: true })).toHaveCount(1)
  await expect(open.getByText('Pay expected, not counted.', { exact: true })).toHaveCount(1)
  await expect(open.getByText('This pay is not in any figure.', { exact: true })).toHaveCount(1)
  await expect(day(page, 'Day 11, Fri Dec 11')).toHaveAccessibleName(/, pay expected, not counted/)
})

test('IB5 the week sheet prints two line 8s, and Continue my work rebuilds the same picture and Check line', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('IB4 checks Enter and the picture; K1 checks Continue')
  await enterTwoOnOneDay(page)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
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

  // A new document with new memory: the app keeps nothing, so the lines are typed from the sheet.
  page.on('dialog', (dialog) => void dialog.accept())
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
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
  await expect(day(page, 'Day 4, Fri Dec 4')).toHaveAccessibleName(/pay expected from 2 incomes, 1 counted/)
  await press(page, 'My week sheet')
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.locator('main')).toContainText(`${MINUS}$37 short`)
  await expect(day(page, 'Day 11, Fri Dec 11')).toHaveAccessibleName(/first short day/)
  await press(page, 'Change my money and costs')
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
  // The second seed goes into an added item (stage 3 of ticket 54), where a second box stood before.
  await openOption(page, 'Add another income')
  await fillIncomeItem(incomeItem(page), { kind: 'Unemployment', amount: '538.61', often: 'Every month' })
  await guard.check()
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  expect(page.url()).toBe(origin)
  expect(await state()).toEqual({ app: true, screen: 'picture', load: expect.stringMatching(/^[0-9a-f]{16}$/) })
  await press(page, 'Change my money and costs')
  await expect(payBox(page, 2, 2)).toBeVisible()
  await guard.check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  expect(await guard.problems()).toEqual([])
  // Clear my work (dropWork) empties the guided answers, Enter's boxes and the session. The foot offers it while the
  // session holds work; Continue's own holder is emptied by the same call (memory.test.ts DW5).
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
  // Continue my work holds its own draft in memory: type a seed there, reload, and look in Continue and in Enter.
  await typeContinueSeed(page)
  await guard.check()
  await page.reload()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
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
  await openNoteDown(page)
  await press(page, 'Add pay I expect')
  const box = payBox(page)
  const text = (hint: string) => box.getByText(hint, { exact: true })
  const legend = (name: string) => box.getByRole('radiogroup', { name, exact: true })
  const often = (name: string) =>
    box.getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio', { name, exact: true })
  const kind = (name: string) =>
    box.getByRole('radiogroup', { name: 'What kind of income', exact: true }).getByRole('radio', { name, exact: true })
  const amount = (name: string) => box.getByRole('group', { name, exact: true })

  // Nothing is chosen: no hint, the amount is Amount, and the kind is not chosen so the legend is the general one.
  for (const hint of [HINT_FIRST_PAY_DAY, HINT_FIRST_USABLE, HINT_EVERY_MONTH]) await expect(text(hint)).toHaveCount(0)
  await expect(amount('Amount')).toHaveCount(1)
  await expect(legend('Has it been confirmed?')).toHaveCount(1)
  await expect(legend('Has the employer confirmed it?')).toHaveCount(0)

  await often('Just once').check()
  for (const hint of [HINT_FIRST_PAY_DAY, HINT_FIRST_USABLE, HINT_EVERY_MONTH]) await expect(text(hint)).toHaveCount(0)
  await expect(amount('Amount')).toHaveCount(1)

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

  // The legend of the confirmation follows the kind: the employer only for Pay from a job.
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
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
  await openNoteDown(page)
  const webkit = page.context().browser()?.browserType().name() === 'webkit'
  const key = webkit ? 'Alt+Tab' : 'Tab'
  const add = page.getByRole('button', { name: 'Add pay I expect', exact: true })
  await add.focus()
  await page.keyboard.press('Enter')
  const kind = payBox(page).getByRole('radiogroup', { name: 'What kind of income', exact: true }).getByRole('radio')
  await expect(kind.first()).toBeFocused()
  // Page order is Tab order: the kind, How often, then Day I expect it.
  await page.keyboard.press('Space')
  await page.keyboard.press(key)
  await expect(
    payBox(page).getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press(key)
  await expect(payBox(page).getByLabel('Day I expect it', { exact: true })).toBeFocused()
  // Page order is Tab order for the whole screen with the income open, and every stop shows its focus ring.
  const stops = await walkStops(page)
  expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
  expect(stops.filter((stop) => !stop.ring)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  await page.getByRole('button', { name: 'Remove expected pay', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(payBox(page)).toHaveCount(0)
  await expect(add).toBeFocused()
})

test('IB10 food help: weekly pay of $200 from Day 3 with $40 cash shows the income line, under the limit', async ({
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
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.locator('main')).toContainText(
    'your expected income this month is under the CalFresh limit for one person',
  )
})

test('IB13 six incomes on Enter and on Continue: no add button, the cap line, and removing one brings the button back', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('IB8a checks both screens')
  const CAP = 'This site keeps up to 6 incomes. Remove one to add another.'
  await openBlankEnter(page)
  await openNoteDown(page)
  for (let place = 1; place <= 6; place += 1) await press(page, 'Add pay I expect')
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

/** The ring day of IB2 and the picture, with the calendar on January. */
const section = (page: Page, name: string) =>
  page.locator('main section').filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
const CAP = 'This site keeps up to 6 incomes. Remove one to add another.'

/** IB1's answers, and an added Unemployment income of $600, paid once on Thu Jan 28 (Another date), in cash. */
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
  await item.getByLabel('Date I expect it', { exact: true }).fill('2027-01-28')
}

test('IB2 guided: an added Unemployment income lists under its kind and is counted on Jan 28 with its $600', async ({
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
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  const pay = section(page, 'Expected pay')
  await expect(pay.getByRole('heading', { level: 3 })).toHaveText(['Pay from a job', 'Unemployment'])
  await expect(pay).toContainText('Amount each payment: $50')
  await expect(pay).toContainText('Amount: $600')
  await expect(pay).toContainText('In the figures: counted from the day it can be used')
  await page.getByRole('button', { name: /^Jan 2027/ }).click()
  const counted = day(page, 'Day 59, Thu Jan 28')
  await expect(counted).toHaveAccessibleName(/pay expected, counted \+\$600/)
  await counted.click()
  const open = page.locator('[data-day-panel]')
  await expect(open).toContainText('Pay counted')
  await expect(open).toContainText('+$600')
})

/** A choice of an income's box is checked. */
const checked = (box: ReturnType<typeof payBox>, group: string, name: string) =>
  expect(
    box.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name, exact: true }),
  ).toBeChecked()

test('IB3 Change my money and costs holds both incomes, with their kinds and How often as the guided start chose them', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('IB4 and IB8a check Enter with two incomes')
  await weeklyJobAtStepFive(page)
  await addUnemploymentJan28(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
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
  await expect(second.getByLabel('Date I expect it', { exact: true })).toHaveValue('2027-01-28')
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
  // Focus moves to the new item's first field, the kind.
  const kind = incomeItem(page, 2, 2)
    .getByRole('radiogroup', { name: 'What kind of income', exact: true })
    .getByRole('radio')
  await expect(kind.first()).toBeFocused()
  // Page order is Tab order: the kind, How often, then Day I expect it.
  await page.keyboard.press('Space')
  await page.keyboard.press(key)
  await expect(
    incomeItem(page, 2, 2).getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press(key)
  await expect(incomeItem(page, 2, 2).getByLabel('Day I expect it', { exact: true })).toBeFocused()
  const stops = await walkStops(page)
  expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
  expect(stops.filter((stop) => !stop.ring)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  // Remove the second item: focus goes to Add one more income, and one item is left.
  await page.getByRole('button', { name: 'Remove this income, 2 of 2', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(incomeItem(page)).toHaveCount(1)
  await expect(add).toBeFocused()
  // Removing the only item leaves one blank item and focus on the add button.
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
  // A box with no answer, opened at six, shows the cap line in place of its fields.
  await openOption(page, 'Unemployment')
  await expect(page.getByText(CAP, { exact: true })).toBeVisible()
  await expect(panel(page, 'Unemployment').getByRole('radiogroup')).toHaveCount(0)
  await expect(panel(page, 'Unemployment').getByRole('button')).toHaveCount(0)
  // Removing one item brings back the button, and the box's fields.
  await openOption(page, 'Add another income')
  await page.getByRole('button', { name: 'Remove this income, 5 of 5', exact: true }).click()
  await expect(page.getByText(CAP, { exact: true })).toHaveCount(0)
  await expect(addButton).toBeFocused()
  await openOption(page, 'Unemployment')
  await expect(panel(page, 'Unemployment').getByRole('radiogroup', { name: 'How often', exact: true })).toHaveCount(1)
})

/**
 * The six incomes of IB11, each written at full length: an amount with cents, both days known, paid by direct deposit, and a
 * kind that prints (Pay from a job and Other income print less than the two kinds the row names).
 */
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
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'My week sheet')
  await expect(heading(page, 'My week sheet')).toBeFocused()
  await expect(page.locator('[data-sheet-strip]')).toBeVisible()
  const lines = (await returnLinesOf(page)).filter((line) => line.number === '8')
  expect(lines).toHaveLength(6)
  for (const line of lines) expect(line.label).toBe('Expected pay')
  expect(lines.map((line) => line.value).join('\n')).toContain(
    'How often: Every month; Kind: Social Security or disability',
  )
  // Each line 8 is at full length: it holds How often and one of the two longest kinds.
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
  // Every line 8 is whole on one page: its whole value is in the text of one page.
  for (const line of lines) {
    expect(
      pages.some((text) => text.includes(squash(line.value))),
      `line 8 is split or missing: ${line.value}`,
    ).toBe(true)
  }
})
