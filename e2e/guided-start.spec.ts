// e2e/guided-start.spec.ts
// Browser suite guided-start: rows QB1 to QB14 of ticket 44, and the rows of ticket 43 that it keeps (GB), the guided
// start in the style of a quiz card, before the money picture, and the back-on-track ring. The clock is 2026-12-01 noon.
// Every row runs under the privacy guard.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter } from './support/entry-count.ts'
import { openEnter } from './support/open-enter.ts'
import {
  DAY_1,
  answerDanaLike,
  amount,
  back,
  fillBill,
  fillCost,
  fillIncome,
  heading,
  next,
  openGuided,
  openOption,
  option,
  panel,
  progress,
  setClock,
  stepHeading,
  arrived,
  toStep,
  typeAmount,
} from './support/typed-guided.ts'
import { DANA_COSTS, addCost, amountIn, press } from './support/typed-dana.ts'
import { pressTab } from './support/keyboard.ts'
import { endField, setPlanEnd, UNSURE_LABEL, unsureTick } from './support/plan-end.ts'
import { expectCostLine } from './support/cost-line.ts'
import { openNoteDown } from './support/note-down.ts'

test.use({ viewport: { width: 360, height: 740 } })

const MINUS = '−'
const HEX16 = /^[0-9a-f]{16}$/
const NOTE = [
  "A release card can charge fees. Which fees, and how much, depends on the card's own terms.",
  'Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide.',
  'If you know of a fee, you can add it as a cost.',
]
const GREEN = 'rgb(31, 107, 74)'
const PAPER_2 = 'rgb(235, 228, 210)'
const day = (page: Page, label: string) => page.getByRole('button', { name: new RegExp(`^${label}`) })
const entryState = (page: Page) => page.evaluate(() => history.state as unknown)
const fill = (page: Page, label: string) => option(page, label).evaluate((el) => getComputedStyle(el).backgroundColor)
const answered = (page: Page, count: number) =>
  expect(page.getByText(`${count} answered`, { exact: true })).toBeVisible()
const ringOf = (page: Page, label: string) =>
  page
    .getByRole('button', { name: new RegExp(`^${label}`) })
    .locator('xpath=ancestor::td[1]')
    .evaluate((cell) => {
      const date = cell.querySelector('[data-cell-date]')
      if (date === null) throw new Error('the cell has no date')
      const style = getComputedStyle(date)
      return {
        width: style.borderTopWidth,
        style: style.borderTopStyle,
        colour: style.borderTopColor,
        round: Number.parseFloat(style.borderTopLeftRadius) >= date.getBoundingClientRect().height / 2,
        after: getComputedStyle(cell, '::after').content,
      }
    })
const key = (page: Page) => page.getByRole('list', { name: 'Key to the calendar' }).getByRole('listitem')

test('QB1 Dana-like answers reach the money picture, and Enter then adds the rest of Dana', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start and QB13 the picture')
  await openGuided(page)
  await answerDanaLike(page)
  const lines = page.getByRole('listitem')
  await expect(lines.filter({ hasText: /^Cash: \$40$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Release card: \$140, access Available$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Plan: 14 days$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Food: \$6; Every day from Day 1, Tue Dec 1 through plan end;/ })).toHaveCount(
    1,
  )
  await expect(lines.filter({ hasText: /^Bus or transport: \$4; Every day from Day 1/ })).toHaveCount(1)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName('Day 14, Mon Dec 14, money left $40, plan ends')
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('40')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('140')
  await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()
  const c = entryCounter()
  const contact = DANA_COSTS[2]
  const family = DANA_COSTS[3]
  if (contact === undefined || family === undefined)
    throw new Error('the Dana costs lack Contact or Family contribution')
  await addCost(page, c, contact)
  await addCost(page, c, family)
  await openNoteDown(page)
  await press(page, 'Add a withdrawal')
  await page.getByLabel('Day I took the cash out', { exact: true }).selectOption({ label: DAY_1 })
  await amountIn(page, 'Cash I received').fill('100')
  await amountIn(page, 'Fee').fill('2')
  await page.getByRole('radio', { name: 'No, not yet', exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 7, Mon Dec 7')).toHaveAccessibleName('Day 7, Mon Dec 7, money left $33')
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(
    `Day 14, Mon Dec 14, money left ${MINUS}$37 short, plan ends`,
  )
  await expect(page.locator('[data-lead]')).toContainText('Fri Dec 11')
  await expect(page.locator('[data-lead]')).toContainText('Day 11, −$7 short')
})

test('QB2 the options sit in one row, one panel opens at a time, and the advisory comes first', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await page.setViewportSize({ width: 1280, height: 800 })
  await openGuided(page)
  await next(page)
  const labels = ['Release card', 'Cash', 'Bank account']
  const tops = async () =>
    Promise.all(labels.map(async (label) => Math.round((await option(page, label).boundingBox())?.y ?? -1)))
  expect(new Set(await tops()).size).toBe(1)
  await page.setViewportSize({ width: 320, height: 640 })
  expect(new Set(await tops()).size).toBeGreaterThan(1)
  // The step arrives with its first option open and the others closed.
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'true')
  for (const label of ['Cash', 'Bank account']) {
    await expect(option(page, label)).toHaveAttribute('aria-expanded', 'false')
  }
  await expect(page.locator('fieldset[id^="g:panel:"]')).toHaveCount(1)
  // WebKit does not focus a button on a click, so the button is focused first and pressed with the keyboard.
  await option(page, 'Release card').focus()
  await page.keyboard.press('Enter')
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('fieldset[id^="g:panel:"]')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'true')
  await expect(option(page, 'Release card')).toBeFocused()
  const controlled = await option(page, 'Release card').getAttribute('aria-controls')
  await expect(page.locator(`fieldset[id="${controlled}"]`)).toHaveCount(1)
  const first = panel(page, 'Release card').locator(':scope > :first-child > :first-child')
  await expect(first.locator('p')).toHaveText(NOTE)
  await expect(page.locator('main a')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText(/\(\d{3}\)|\d{3}-\d{4}/)
  await option(page, 'Cash').click()
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'false')
  await expect(option(page, 'Cash')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('fieldset[id^="g:panel:"]')).toHaveCount(1)
  await option(page, 'Cash').click()
  await expect(page.locator('fieldset[id^="g:panel:"]')).toHaveCount(0)
})

test('QB3 an option with information turns green with a check mark, and the others share one colour for hover and pressed', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Release card')
  await typeAmount(page, 'Money on my release card', '140')
  await openOption(page, 'Cash')
  await expect(option(page, 'Release card')).toHaveAccessibleName('Release card has answers')
  expect(await fill(page, 'Release card')).toBe(GREEN)
  await expect(option(page, 'Release card')).toContainText('✓')
  await expect(option(page, 'Release card').locator('[aria-hidden="true"]')).toHaveText('✓')
  // Cash is open with nothing typed: it is not an answer, and it is not green.
  await expect(option(page, 'Cash')).toHaveAccessibleName('Cash')
  expect(await fill(page, 'Cash')).not.toBe(GREEN)
  await next(page)
  await openOption(page, 'Food')
  expect(await fill(page, 'Food')).not.toBe(GREEN)
  await expect(option(page, 'Food')).toHaveAccessibleName('Food')
  await back(page)
  await option(page, 'Cash').click()
  await typeAmount(page, 'Cash', '40')
  expect(await fill(page, 'Cash')).toBe(GREEN)
  // Hover and pressed on an option that holds nothing share one colour.
  await option(page, 'Bank account').hover()
  expect(await fill(page, 'Bank account')).toBe(PAPER_2)
  await page.mouse.down()
  expect(await fill(page, 'Bank account')).toBe(PAPER_2)
  await page.mouse.up()
  // An answered option stays green under hover and pressed, and while its panel is open.
  await option(page, 'Release card').hover()
  expect(await fill(page, 'Release card')).toBe(GREEN)
  await page.mouse.down()
  expect(await fill(page, 'Release card')).toBe(GREEN)
  await page.mouse.up()
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'true')
  expect(await fill(page, 'Release card')).toBe(GREEN)
  // It stays green after Next and Back.
  await next(page)
  await back(page)
  expect(await fill(page, 'Release card')).toBe(GREEN)
  expect(await fill(page, 'Cash')).toBe(GREEN)
})

test('QB4 Remove clears an option, closes its panel and returns focus to its button', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await answered(page, 0)
  await openOption(page, 'Release card')
  await typeAmount(page, 'Money on my release card', '140')
  await press(page, 'Add a card fee')
  await answered(page, 1)
  await page.getByRole('button', { name: 'Remove Release card', exact: true }).click()
  await expect(page.locator('fieldset[id^="g:panel:"]')).toHaveCount(0)
  await expect(option(page, 'Release card')).toBeFocused()
  await expect(option(page, 'Release card')).toHaveAccessibleName('Release card')
  expect(await fill(page, 'Release card')).not.toBe(GREEN)
  await answered(page, 0)
  await option(page, 'Release card').click()
  await expect(amount(page, 'Money on my release card')).toHaveValue('')
  await expect(page.getByRole('group', { name: /^Release card fee/ })).toHaveCount(0)
  // Remove on an option that holds nothing does the same and changes nothing.
  await option(page, 'Bank account').click()
  await page.getByRole('button', { name: 'Remove Bank account', exact: true }).click()
  await expect(option(page, 'Bank account')).toBeFocused()
  await answered(page, 0)
})

test('QB5 "Add a card fee" adds a fee any number of times, and the fees reach Enter as card-only costs', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Release card')
  await press(page, 'Add a card fee')
  const fees = page.getByRole('group', { name: /^Release card fee/ })
  await expect(fees).toHaveCount(1)
  await expect(fees.first()).toHaveAccessibleName('Release card fee')
  await expect(fees.first().getByRole('group', { name: 'Amount', exact: true })).toBeVisible()
  await expect(fees.first().getByRole('radiogroup', { name: 'How often', exact: true })).toBeVisible()
  await expect(fees.first().getByRole('button', { name: 'Remove this fee', exact: true })).toBeVisible()
  await expect(fees.first().getByLabel('Amount in dollars')).toBeFocused()
  await press(page, 'Add a card fee')
  await expect(page.getByRole('group', { name: 'Release card fee, 1 of 2', exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Release card fee, 2 of 2', exact: true })).toBeVisible()
  await fillCost(page.getByRole('group', { name: 'Release card fee, 1 of 2', exact: true }), {
    unknown: true,
    often: 'Once, on a date',
    date: '2026-12-02',
  })
  await fillCost(page.getByRole('group', { name: 'Release card fee, 2 of 2', exact: true }), {
    amount: '3',
    often: 'Every month',
    date: '2026-12-20',
  })
  await page
    .getByRole('group', { name: 'Release card fee, 1 of 2', exact: true })
    .getByRole('button', {
      name: 'Remove this fee',
      exact: true,
    })
    .click()
  await expect(fees).toHaveCount(1)
  await expect(fees.first()).toHaveAccessibleName('Release card fee')
  await expect(page.getByRole('button', { name: 'Add a card fee', exact: true })).toBeFocused()
  await press(page, 'Add a card fee')
  await expect(fees).toHaveCount(2)
  await fillCost(page.getByRole('group', { name: 'Release card fee, 2 of 2', exact: true }), {
    amount: '2',
    often: 'Every day',
    first: 'Day 3, Thu Dec 3',
  })
  for (let at = 0; at < 4; at += 1) await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(page.getByRole('button', { name: /^Remove Release card fee/ })).toHaveCount(2)
  await expectCostLine(page, /^\$3; Every month on the 20th, from Sun Dec 20, 2026;.*Can be paid by: Card only/)
  await expectCostLine(page, /^\$2; Every day from Day 3, Thu Dec 3 through plan end;.*Can be paid by: Card only/)
})

test('QB6 Add another cost takes a name, and can be added more than once', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await openOption(page, 'Add another cost')
  await fillCost(panel(page, 'Add another cost').getByRole('group', { name: 'Cost', exact: true }), {
    name: 'Laundry',
    amount: '5',
    often: 'Every day',
    first: DAY_1,
    way: 'Cash only',
  })
  await press(page, 'Add one more cost')
  const second = page.getByRole('group', { name: 'Cost, 2 of 2', exact: true })
  await expect(page.getByRole('group', { name: 'Cost, 1 of 2', exact: true })).toBeVisible()
  await expect(second.getByLabel('What it is', { exact: true })).toBeFocused()
  await fillCost(second, {
    name: 'Transit pass',
    amount: '20',
    often: 'Every month',
    date: '2026-12-15',
    way: 'Cash only',
  })
  await expect(option(page, 'Add another cost')).toHaveAccessibleName('Add another cost has answers')
  for (let at = 0; at < 3; at += 1) await next(page)
  await expect(
    page.getByRole('listitem').filter({ hasText: /^Laundry: \$5; Every day from Day 1, Tue Dec 1 through plan end;/ }),
  ).toHaveCount(1)
  await expect(
    page
      .getByRole('listitem')
      .filter({ hasText: /^Transit pass: \$20; Every month on the 15th, from Tue Dec 15, 2026;/ }),
  ).toHaveCount(1)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expectCostLine(page, /^\$5; Every day from Day 1, Tue Dec 1 through plan end;/)
  await expectCostLine(page, /^\$20; Every month on the 15th, from Tue Dec 15, 2026;/)
})

test('QO11 and QO12 Remove this cost blanks the last item and drops one of two, with focus on the Add button', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await toStep(page, 3, 'Everyday costs')
  await openOption(page, 'Add another cost')
  const cost = page.getByRole('group', { name: 'Cost', exact: true })
  await fillCost(cost, { name: 'Laundry' })
  await expect(option(page, 'Add another cost')).toHaveAccessibleName('Add another cost has answers')
  await cost.getByRole('button', { name: 'Remove this cost', exact: true }).click()
  await expect(cost.getByLabel('What it is', { exact: true })).toHaveValue('')
  await expect(option(page, 'Add another cost')).toHaveAccessibleName('Add another cost')
  await answered(page, 0)
  await press(page, 'Add one more cost')
  await fillCost(page.getByRole('group', { name: 'Cost, 1 of 2', exact: true }), { name: 'First' })
  await fillCost(page.getByRole('group', { name: 'Cost, 2 of 2', exact: true }), { name: 'Second' })
  await page
    .getByRole('group', { name: 'Cost, 1 of 2', exact: true })
    .getByRole('button', { name: 'Remove this cost', exact: true })
    .click()
  await expect(
    page.getByRole('group', { name: 'Cost', exact: true }).getByLabel('What it is', { exact: true }),
  ).toHaveValue('Second')
  await expect(page.getByRole('button', { name: 'Add one more cost', exact: true })).toBeFocused()
})

test('QO13 the income options open one at a time and Remove clears one', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await toStep(page, 5, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), { amount: '70' })
  await expect(option(page, 'Pay from a job')).toHaveAccessibleName('Pay from a job has answers')
  await option(page, 'Unemployment').click()
  await expect(option(page, 'Pay from a job')).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('fieldset[id^="g:panel:"]')).toHaveCount(1)
  await option(page, 'Pay from a job').click()
  await page.getByRole('button', { name: 'Remove Pay from a job', exact: true }).click()
  await expect(option(page, 'Pay from a job')).toBeFocused()
  await expect(option(page, 'Pay from a job')).toHaveAccessibleName('Pay from a job')
  await answered(page, 0)
})

test('QF4 a fee with only an amount is refused at Next on step 2, with focus on How often', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start and its error')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Release card')
  await press(page, 'Add a card fee')
  await fillCost(page.getByRole('group', { name: 'Release card fee', exact: true }), { amount: '2' })
  await next(page)
  await expect(page.getByText('Choose how often.', { exact: true })).toBeVisible()
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.', { exact: true })).toBeVisible()
  await expect(progress(page)).toHaveText('Step 2 of 6')
  await expect(
    page.getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await fillCost(page.getByRole('group', { name: 'Release card fee', exact: true }), {
    often: 'Once, on a date',
  })
  await next(page)
  await expect(page.getByText('Choose the date.', { exact: true })).toBeVisible()
})

test('QB15 an option whose panel is closed says it needs a change, and the marker goes when the field is fixed', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start and its error')
  await openGuided(page)
  await toStep(page, 3, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '6' })
  await openOption(page, 'Bus or transport')
  await fillCost(panel(page, 'Bus or transport'), { amount: '4' })
  await next(page)
  await expect(page.getByText('4 things to fix. Nothing is kept yet.', { exact: true })).toBeVisible()
  // The first error's panel opens. The other option is closed and says it needs a change, in words and in its name.
  await expect(option(page, 'Food')).toHaveAttribute('aria-expanded', 'true')
  await expect(option(page, 'Bus or transport')).toHaveAttribute('aria-expanded', 'false')
  await expect(option(page, 'Bus or transport')).toContainText('Needs a change')
  await expect(option(page, 'Bus or transport')).toHaveAccessibleName(/^Bus or transport.*Needs a change$/)
  await expect(option(page, 'Food')).toContainText('Needs a change')
  await fillCost(panel(page, 'Food'), { often: 'Every day', first: DAY_1, way: 'Cash only' })
  await expect(option(page, 'Food')).not.toContainText('Needs a change')
  await expect(option(page, 'Bus or transport')).toContainText('Needs a change')
  await option(page, 'Bus or transport').click()
  await fillCost(panel(page, 'Bus or transport'), { often: 'Every day', first: DAY_1, way: 'Cash only' })
  await expect(option(page, 'Bus or transport')).not.toContainText('Needs a change')
  await next(page)
  await arrived(page, 'Payments I owe')
})

test('QB7 bills ask for a due date and Repeats every month or Just once, and Phone and Rent are under Payments I owe', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '1000')
  await next(page)
  await expect(option(page, 'Phone')).toHaveCount(0)
  await expect(option(page, 'Rent or housing')).toHaveCount(0)
  await expect(option(page, 'Add another bill')).toHaveCount(0)
  await next(page)
  await arrived(page, 'Payments I owe')
  for (const label of [
    'Rent or housing',
    'Phone',
    'Child support',
    'Collection payment',
    'Credit card bill',
    'Add another bill',
  ])
    await expect(option(page, label)).toBeVisible()
  await openOption(page, 'Rent or housing')
  await expect(
    panel(page, 'Rent or housing').getByRole('radio', { name: 'Repeats every month', exact: true }),
  ).toBeChecked()
  await expect(panel(page, 'Rent or housing').getByLabel('Due date', { exact: true })).toHaveAttribute('type', 'date')
  await expect(panel(page, 'Rent or housing').getByText('Choose the next day it is due.')).toBeVisible()
  await fillBill(panel(page, 'Rent or housing'), { amount: '600', due: '2026-12-05', way: 'Cash only' })
  await openOption(page, 'Phone')
  await fillBill(panel(page, 'Phone'), { amount: '40', due: '2026-12-12', way: 'Cash only' })
  await openOption(page, 'Child support')
  await expect(panel(page, 'Child support').getByRole('radio', { name: 'Just once', exact: true })).toBeChecked()
  await fillBill(panel(page, 'Child support'), { amount: '50', due: '2026-12-05', way: 'Cash only' })
  await openOption(page, 'Add another bill')
  await fillBill(panel(page, 'Add another bill'), {
    name: 'Storage unit',
    amount: '35',
    due: '2026-12-20',
    repeats: 'Repeats every month',
    way: 'Cash only',
  })
  // The due date is kept across Next and Back.
  await next(page)
  await back(page)
  await openOption(page, 'Rent or housing')
  await expect(panel(page, 'Rent or housing').getByLabel('Due date', { exact: true })).toHaveValue('2026-12-05')
  await next(page)
  await next(page)
  const lines = page.getByRole('listitem')
  await expect(
    lines.filter({
      hasText:
        /^Rent or housing: \$600; Every month on the 5th, from Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill$/,
    }),
  ).toHaveCount(1)
  await expect(
    lines.filter({ hasText: /^Phone: \$40; Every month on the 12th, from Day 12, Sat Dec 12;/ }),
  ).toHaveCount(1)
  await expect(
    lines.filter({
      hasText:
        /^Child support: \$50; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Court-ordered payment$/,
    }),
  ).toHaveCount(1)
  await expect(
    lines.filter({ hasText: /^Storage unit: \$35; Every month on the 20th, from Sun Dec 20, 2026;/ }),
  ).toHaveCount(1)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await expectCostLine(page, /^\$50; One day: Day 5, Sat Dec 5;.*Kind: Court-ordered payment$/)
  // The calendar needs a wide page: at the width of a phone with this many costs the picture shows a list.
  await page.setViewportSize({ width: 1280, height: 900 })
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 5, Sat Dec 5')).toHaveAccessibleName(
    new RegExp(
      `^Day 5, Sat Dec 5, money left .*one-off cost: Child support ${MINUS}\\$50.*monthly cost: Rent or housing ${MINUS}\\$600`,
    ),
  )
  await expect(page.getByRole('button', { name: /Prepare a request for Child support/ })).toHaveCount(0)
})

test('QB8 Back and Next keep the answers, and put focus on the first option', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await next(page)
  await back(page)
  await back(page)
  await arrived(page, 'What I have')
  await expect(progress(page)).toHaveText('Step 2 of 6')
  expect(await fill(page, 'Cash')).toBe(GREEN)
  await answered(page, 1)
  await option(page, 'Cash').click()
  await expect(amount(page, 'Cash')).toHaveValue('40')
  await back(page)
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await expect(stepHeading(page, 'Taking stock')).toBeFocused()
  await expect(page.locator('main output')).toHaveCount(1)
  await expect(page.locator('main output')).not.toContainText('answered')
  await back(page)
  await expect(heading(page, 'What do you need today?')).toBeVisible()
})

test('GB3 Skip the questions and enter my money opens an empty Enter, and the browser Back returns to step 1', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start and B1 the entry screen')
  await openGuided(page)
  await press(page, 'Skip the questions and enter my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('')
  await page.goBack()
  await expect(heading(page, 'A few questions first')).toBeVisible()
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await expect(page.getByText('Looking at your money plainly is a good place to begin.')).toBeVisible()
})

test('GB4 I do not know answers are kept as unknown and never read as zero', async ({ page, a11y }) => {
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await panel(page, 'Cash').getByRole('checkbox', { name: "I don't know" }).check()
  await openOption(page, 'Release card')
  await panel(page, 'Release card')
    .getByRole('group', { name: 'Money on my release card', exact: true })
    .getByRole('checkbox', { name: "I don't know" })
    .check()
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { unknown: true, often: 'Once, on a date', date: '2026-12-02', way: 'Cash only' })
  await next(page)
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await a11y.check('guided/partial')
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.locator('main')).not.toContainText('$0')
  await press(page, 'Change my money and costs')
  await expect(amountIn(page, 'Cash')).toBeDisabled()
  await expect(amountIn(page, 'Money on my release card')).toBeDisabled()
  await expectCostLine(page, /^I don't know; One day: Day 2, Wed Dec 2;/)
})

test('QB13a Child support is a court-ordered payment and no request is offered for it', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await next(page)
  await openOption(page, 'Child support')
  await expect(
    page.getByText(
      'Child support is listed as a court-ordered payment. This site does not prepare a request to move it.',
      { exact: true },
    ),
  ).toBeVisible()
  await fillBill(panel(page, 'Child support'), { amount: '50', due: '2026-12-05', way: 'Cash only' })
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByRole('button', { name: /Prepare a request for Child support/ })).toHaveCount(0)
  await press(page, 'Change my money and costs')
  await expectCostLine(page, /^\$50; One day: Day 5, Sat Dec 5;.*Kind: Court-ordered payment$/)
  await expect(page.getByRole('button', { name: 'Remove Child support', exact: true })).toBeVisible()
})

test('QB9 under the privacy guard, nothing typed leaves the page, in any step', async ({ page, guard, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  const origin = page.url()
  const lengthAtStart = await page.evaluate(() => history.length)
  expect(await entryState(page)).toEqual({ app: true, screen: 'guided', load: expect.stringMatching(HEX16) })
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '731.19')
  await openOption(page, 'Release card')
  await typeAmount(page, 'Money on my release card', '268.43')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Available', exact: true })
    .check()
  await press(page, 'Add a card fee')
  await fillCost(page.getByRole('group', { name: 'Release card fee', exact: true }), {
    amount: '38.27',
    often: 'Once, on a date',
    date: '2026-12-09',
  })
  await guard.check()
  expect(page.url()).toBe(origin)
  await next(page)
  await openOption(page, 'Add another cost')
  await fillCost(panel(page, 'Add another cost').getByRole('group', { name: 'Cost', exact: true }), {
    name: 'Zq Locker',
    amount: '9',
    often: 'Once, on a date',
    date: '2027-02-03',
    way: 'Cash only',
  })
  await next(page)
  await openOption(page, 'Rent or housing')
  await fillBill(panel(page, 'Rent or housing'), { amount: '598.61', due: '2026-12-09', way: 'Cash only' })
  await next(page)
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), { amount: '412.77', how: 'Cash' })
  await guard.check()
  expect(page.url()).toBe(origin)
  expect(await page.evaluate(() => history.length)).toBe(lengthAtStart)
  expect(await entryState(page)).toEqual({ app: true, screen: 'guided', load: expect.stringMatching(HEX16) })
  await next(page)
  await expect(progress(page)).toHaveText('Step 6 of 6')
  expect(page.url()).toBe(origin)
  expect(await page.evaluate(() => history.length)).toBe(lengthAtStart)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  expect(page.url()).toBe(origin)
  expect(await page.evaluate(() => history.length)).toBe(lengthAtStart + 1)
  const state = await entryState(page)
  expect(state).toEqual({ app: true, screen: 'picture', load: expect.stringMatching(HEX16) })
  expect(await guard.problems()).toEqual([])
  await a11y.check('picture/filled')
})

test('QB10 the guided start passes axe empty, filled and with an error', async ({ page, a11y }) => {
  test.slow()
  await openGuided(page)
  await next(page)
  await openOption(page, 'Release card')
  await a11y.check('guided/empty')
  await typeAmount(page, 'Money on my release card', '140')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Available', exact: true })
    .check()
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '6', often: 'Every day', first: DAY_1, way: 'Cash or card' })
  await next(page)
  await openOption(page, 'Rent or housing')
  await fillBill(panel(page, 'Rent or housing'), { amount: '600', due: '2026-12-05', way: 'Cash only' })
  await openOption(page, 'Phone')
  await expect(option(page, 'Rent or housing')).toHaveAccessibleName('Rent or housing has answers')
  await a11y.check('guided/filled')
  await next(page)
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    expected: 'Day 13, Sun Dec 13',
    amount: '70',
    usable: 'Day 13, Sun Dec 13',
    how: 'Cash',
  })
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await a11y.check('guided/filled')
  await back(page)
  await back(page)
  await back(page)
  await back(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Release card')
  await press(page, 'Add a card fee')
  await fillCost(page.getByRole('group', { name: 'Release card fee', exact: true }), { amount: '2' })
  await next(page)
  await expect(page.getByText('Choose how often.', { exact: true })).toBeVisible()
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.', { exact: true })).toBeVisible()
  await a11y.check('guided/error')
})

test('QB11 Renee-like answers reach the PRD figures after No card', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start and QB13 the picture')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '150')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await openOption(page, 'Credit card bill')
  await expect(panel(page, 'Credit card bill').getByRole('radio', { name: 'Just once', exact: true })).toBeChecked()
  await fillBill(panel(page, 'Credit card bill'), { amount: '40', due: '2026-12-09', way: 'Cash only' })
  await expect(
    panel(page, 'Credit card bill').getByRole('group', { name: 'Minimum payment', exact: true }),
  ).toBeVisible()
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(day(page, 'Day 9, Wed Dec 9')).toHaveAccessibleName(
    /^Day 9, Wed Dec 9, money left \$20(, one-off cost: Credit card bill −\$40)?$/,
  )
  await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(`Day 13, Sun Dec 13, money left ${MINUS}$20 short`)
  await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(
    `Day 14, Mon Dec 14, money left ${MINUS}$30 short, plan ends`,
  )
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')
  await expect(page.locator('[data-lead]')).toContainText('Day 12, −$10 short')
})

test('QB12 by keyboard alone: an option opens with Space, the fields can be typed in, and Enter presses Next', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  // Step 1's Tab order is its page order: Day 1 "?", the plan end date (its segments are stops of their own), the tick, Back, Next.
  await pressTab(page)
  await expect(page.getByRole('button', { name: 'What does Day 1 mean?', exact: true })).toBeFocused()
  await pressTab(page)
  await expect(endField(page)).toBeFocused()
  for (
    let stops = 0;
    stops < 4 && !(await unsureTick(page).evaluate((el) => el === document.activeElement));
    stops += 1
  )
    await pressTab(page)
  await expect(unsureTick(page)).toBeFocused()
  await pressTab(page)
  await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeFocused()
  await pressTab(page)
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await arrived(page, 'What I have')
  await expect(option(page, 'Release card')).toBeFocused()
  const ring = await page.evaluate(() => {
    const style = getComputedStyle(document.activeElement ?? document.body)
    return { style: style.outlineStyle, width: style.outlineWidth }
  })
  expect(ring).toEqual({ style: 'solid', width: '3px' })
  // The step arrives with Release card open; Space twice closes and opens it again.
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Space')
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('Space')
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'true')
  await expect(option(page, 'Release card')).toBeFocused()
  // The panel opens below the whole row, so no option is pushed under it: Tab passes the other options, then enters it.
  const bottoms = await Promise.all(
    ['Release card', 'Cash', 'Bank account'].map(async (label) => {
      const box = await option(page, label).boundingBox()
      return box === null ? Number.POSITIVE_INFINITY : box.y + box.height
    }),
  )
  const panelTop = (await panel(page, 'Release card').boundingBox())?.y ?? 0
  expect(Math.max(...bottoms)).toBeLessThanOrEqual(panelTop)
  await pressTab(page)
  await expect(option(page, 'Cash')).toBeFocused()
  await pressTab(page)
  await expect(option(page, 'Bank account')).toBeFocused()
  await pressTab(page)
  await expect(amount(page, 'Money on my release card')).toBeFocused()
  await page.keyboard.type('140')
  await expect(amount(page, 'Money on my release card')).toHaveValue('140')
  await expect(option(page, 'Release card')).toHaveAccessibleName('Release card has answers')
})

test('QB12b every step fits 320 wide with every option answered, and no control is under 44 by 44', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await page.setViewportSize({ width: 320, height: 640 })
  await openGuided(page)
  const small = (): Promise<string[]> =>
    page.evaluate(() => {
      const wide = document.documentElement.scrollWidth > window.innerWidth
      const found: string[] = wide ? ['sideways scroll'] : []
      for (const element of document.querySelectorAll('button, input, select')) {
        if (element.getClientRects().length === 0) continue
        let target: Element = element
        if (element instanceof HTMLInputElement && (element.type === 'checkbox' || element.type === 'radio')) {
          target = element.labels?.[0] ?? element
        }
        const rect = target.getBoundingClientRect()
        if (rect.width < 44 || rect.height < 44)
          found.push(`${element.tagName} ${Math.round(rect.width)}x${Math.round(rect.height)}`)
      }
      const clipped = [...document.querySelectorAll('button')].filter((b) => b.scrollWidth > b.clientWidth + 1)
      if (clipped.length > 0) found.push(`clipped option: ${clipped[0]?.textContent ?? ''}`)
      return found
    })
  expect(await small()).toEqual([])
  const scope = (label: string) => panel(page, label)
  const bill = { amount: '5', due: '2026-12-05', way: 'Cash only' }
  const cost = { amount: '6', often: 'Every day', first: DAY_1, way: 'Cash only' }
  const measured = async (label: string): Promise<void> => {
    expect(await small(), label).toEqual([])
  }
  // Every option is answered before the page is measured, so the check mark and the open and answered borders are drawn.
  await next(page)
  await openOption(page, 'Release card')
  await typeAmount(page, 'Money on my release card', '140')
  await press(page, 'Add a card fee')
  await press(page, 'Add a card fee')
  await measured('release card')
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '1')
  await measured('cash')
  await openOption(page, 'Bank account')
  await typeAmount(page, 'Checking', '1')
  await scope('Bank account')
    .getByRole('checkbox', { name: 'Count this money toward my plan, checking', exact: true })
    .check()
  await typeAmount(page, 'Savings', '2')
  await measured('bank')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(scope('Food'), cost)
  await measured('food')
  await openOption(page, 'Bus or transport')
  await fillCost(scope('Bus or transport'), cost)
  await measured('transport')
  await openOption(page, 'Add another cost')
  await fillCost(page.getByRole('group', { name: 'Cost', exact: true }), { name: 'Laundry', ...cost })
  await press(page, 'Add one more cost')
  await measured('added cost')
  await next(page)
  for (const label of ['Rent or housing', 'Phone', 'Child support', 'Collection payment', 'Credit card bill']) {
    await openOption(page, label)
    await fillBill(scope(label), bill)
    await measured(label)
  }
  await openOption(page, 'Add another bill')
  await fillBill(page.getByRole('group', { name: 'Bill', exact: true }), { name: 'Locker', ...bill })
  await measured('added bill')
  await next(page)
  for (const label of ['Pay from a job', 'Social Security or disability', 'Unemployment', 'Other income']) {
    await openOption(page, label)
    await fillIncome(scope(label), { amount: '5' })
    await measured(label)
  }
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeVisible()
  expect(await small()).toEqual([])
})

test('QB14 the plan line is two lines on step 1, the second muted and at the size of a hint', async ({
  page,
  a11y,
}) => {
  await openGuided(page)
  for (const size of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size)
    const lead = page.getByText('Day 1 is today, the day you count this money.', { exact: true })
    const hint = page.getByText('You can change it afterwards with Change my money and costs.', { exact: true })
    await expect(lead).toBeVisible()
    await expect(hint).toBeVisible()
    const [leadBox, hintBox] = [await lead.boundingBox(), await hint.boundingBox()]
    expect((hintBox?.y ?? 0) > (leadBox?.y ?? 0) + (leadBox?.height ?? 0) - 1).toBe(true)
    const colours = await Promise.all([lead, hint].map((p) => p.evaluate((el) => getComputedStyle(el).color)))
    expect(colours).toEqual(['rgb(27, 36, 51)', 'rgb(72, 81, 100)'])
    expect(await lead.evaluate((el) => el.tagName)).toBe('P')
    expect(await hint.evaluate((el) => el.tagName)).toBe('P')
    expect(await hint.evaluate((el) => el.closest('output, [aria-live]') === null)).toBe(true)
    expect(await lead.evaluate((el) => el.closest('output, [aria-live]') === null)).toBe(true)
    const sizes = await Promise.all([hint].map((p) => p.evaluate((el) => getComputedStyle(el).fontSize)))
    expect(sizes).toEqual(['16px'])
  }
  await a11y.check('guided/empty')
})

test('GB10 Next and Back put focus on the first option, and the progress line is the one live region', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await arrived(page, 'What I have')
  await expect(progress(page)).toHaveText('Step 2 of 6')
  await back(page)
  await expect(stepHeading(page, 'Taking stock')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 1 of 6')
  expect(await progress(page).evaluate((element) => element.tagName.toLowerCase())).toBe('output')
  await expect(page.locator('main output')).toHaveCount(1)
  for (let step = 2; step <= 6; step += 1) {
    await next(page)
    await expect(progress(page)).toHaveText(`Step ${step} of 6`)
    await arrived(page, STEP_TITLES[step - 2] ?? '')
  }
})

/** The headings of steps 2 to 6, in order. Steps 2 to 5 put focus on their first option, and step 6 on its heading. */
const STEP_TITLES = ['What I have', 'Everyday costs', 'Payments I owe', 'Income', 'Ready to check']
const FIRST_OPTIONS = ['Release card', 'Food', 'Rent or housing', 'Pay from a job']

test('QB20 Next puts focus on the first option of steps 2 to 5, and on the heading of step 6', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  for (const [at, first] of FIRST_OPTIONS.entries()) {
    await next(page)
    await expect(progress(page)).toHaveText(`Step ${at + 2} of 6`)
    await expect(option(page, first)).toBeFocused()
    // It arrives open, with its fields showing, and it is not answered until a field holds information.
    await expect(option(page, first)).toHaveAttribute('aria-expanded', 'true')
    await expect(panel(page, first)).toBeVisible()
    await expect(option(page, first)).toHaveAccessibleName(first)
    await expect(stepHeading(page, STEP_TITLES[at] ?? '')).not.toBeFocused()
    // The option is the first stop of its step, so Tab goes on to the second.
    expect(await option(page, first).evaluate((el) => el.closest('fieldset')?.querySelector('button') === el)).toBe(
      true,
    )
  }
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
})

test('QB24 after a mouse press on Next or Back the first option is open and focused, marked by its open border alone', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  const look = (label: string) =>
    option(page, label).evaluate((el) => {
      const style = getComputedStyle(el)
      return { outline: style.outlineStyle, border: `${style.borderTopStyle} ${style.borderTopWidth}` }
    })
  await next(page) // a mouse click
  await expect(option(page, 'Release card')).toBeFocused()
  await expect(option(page, 'Release card')).toHaveAttribute('aria-expanded', 'true')
  expect(await look('Release card')).toEqual({ outline: 'none', border: 'solid 3px' })
  await next(page)
  await expect(option(page, 'Food')).toBeFocused()
  expect(await look('Food')).toEqual({ outline: 'none', border: 'solid 3px' })
  await back(page)
  await expect(option(page, 'Release card')).toBeFocused()
  expect(await look('Release card')).toEqual({ outline: 'none', border: 'solid 3px' })
})

test('QB21 Back puts focus on the first option of steps 5 to 2, and on the heading of step 1', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  for (let step = 1; step < 6; step += 1) await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  for (const at of [3, 2, 1, 0]) {
    await back(page)
    await expect(progress(page)).toHaveText(`Step ${at + 2} of 6`)
    await expect(option(page, FIRST_OPTIONS[at] ?? '')).toBeFocused()
  }
  await back(page)
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await expect(stepHeading(page, 'Taking stock')).toBeFocused()
})

test('QB23 step 5 describes its option group by the line above it, which no step before it has', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  for (let step = 1; step < 5; step += 1) await next(page)
  await arrived(page, 'Income')
  const group = page.getByRole('group', { name: 'Income Money I expect to receive', exact: true })
  // Ticket 61, stage 3b (U4 B): the line is a lead, two items and the calendar sentence, and the group is described by all four.
  await expect(group).toHaveAccessibleDescription(
    /^Expected income counts in the figures from the day I can use it, when both are true:\s*its amount and day are known\s*it is cash, or a direct deposit into a bank account I count\s*If a day runs short, the calendar can mark the day it brings the money back to \$0 or above\.$/,
  )
  await back(page)
  await arrived(page, 'Payments I owe')
  await expect(
    page.getByRole('group', { name: 'Payments I owe Pick each one that applies, then fill it in.', exact: true }),
  ).not.toHaveAccessibleDescription(/./)
})

test('QB22 a refused Next still puts focus on the first field in error, and the option row is named by its step', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', 'abc')
  await next(page)
  await expect(progress(page)).toHaveText('Step 2 of 6')
  await expect(amount(page, 'Cash')).toBeFocused()
  await typeAmount(page, 'Cash', '40')
  // Each of steps 2 to 5 names its option group by the step heading and then its legend, joined as the browser joins two labels, with no new words.
  const names = [
    'What I have Pick each one that applies, then fill it in.',
    'Everyday costs Pick each one that applies, then fill it in.',
    'Payments I owe Pick each one that applies, then fill it in.',
    'Income Money I expect to receive',
  ]
  for (const [at, name] of names.entries()) {
    const group = page.getByRole('group', { name, exact: true })
    await expect(group).toHaveCount(1)
    if (at > 0) await expect(group.getByRole('button', { name: FIRST_OPTIONS[at] ?? '', exact: true })).toBeFocused()
    if (at < names.length - 1) await next(page)
  }
})

test('GB11 with work in the session, Work on my money opens Enter and not the guided start', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await setClock(page)
  await page.goto('/')
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await typeDanaThroughEnter(page)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
})

async function typeDanaThroughEnter(page: Page): Promise<void> {
  await amountIn(page, 'Cash').fill('140')
  await amountIn(page, 'Money on my release card').fill('38')
  await page.getByRole('radio', { name: 'Available', exact: true }).check()
  await addCost(page, entryCounter(), {
    label: 'Food',
    amount: '6',
    when: 'Every day',
    first: DAY_1,
    permitted: 'Cash or card',
  })
}

test("QB13 an unanswered cost stops Next on its own step, with Enter's words, and answering it lets it go on", async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start and its error')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '6' })
  await next(page)
  await expect(stepHeading(page, 'Everyday costs')).toBeVisible()
  await expect(page.getByText('Choose how often.', { exact: true })).toBeVisible()
  await expect(page.getByText('Choose how this can be paid.', { exact: true })).toBeVisible()
  await expect(page.getByText('2 things to fix. Nothing is kept yet.', { exact: true })).toBeVisible()
  await expect(progress(page)).toHaveText('Step 3 of 6')
  await expect(
    panel(page, 'Food').getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio').first(),
  ).toBeFocused()
  await fillCost(panel(page, 'Food'), { often: 'Once, on a date', dateUnknown: true, way: 'Cash only' })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
})

test('QE5 a due date before Day 1 is refused at the finish, on its own step, beside Due date', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start and its error')
  await openGuided(page)
  await toStep(page, 4, 'Payments I owe')
  await openOption(page, 'Rent or housing')
  await fillBill(panel(page, 'Rent or housing'), { amount: '600', due: '2026-11-30', way: 'Cash only' })
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'A few questions first')).toBeVisible()
  await expect(stepHeading(page, 'Payments I owe')).toBeVisible()
  await expect(
    page.getByText('Step 4 needs a change before your money picture can show.', { exact: true }),
  ).toBeVisible()
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.', { exact: true })).toBeVisible()
  await expect(page.getByText('This date is before Day 1. Choose Day 1 or later.', { exact: true })).toBeVisible()
  await expect(option(page, 'Rent or housing')).toHaveAttribute('aria-expanded', 'true')
  await expect(panel(page, 'Rent or housing').getByLabel('Due date', { exact: true })).toBeFocused()
})

test('GB14 a draft left in Enter is dropped when the guided start creates the session', async ({ page, a11y }) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await press(page, 'Skip the questions and enter my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await amountIn(page, 'Cash').fill('55')
  await page.goBack()
  await expect(heading(page, 'A few questions first')).toBeVisible()
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await next(page)
  await next(page)
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await press(page, 'Change my money and costs')
  await expect(amountIn(page, 'Cash')).toHaveValue('40')
})

test('GB16 two income options: both are kept and both are on step 6, with no Not counted line', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await toStep(page, 5, 'Income')
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), {
    expected: 'Day 13, Sun Dec 13',
    amount: '70',
    often: 'Every 2 weeks',
  })
  // The line that said one income was kept is gone, with two answered or with one.
  const gone = page.getByText(
    'This site keeps one expected income, the one expected first. The others are not counted.',
  )
  await expect(gone).toHaveCount(0)
  await openOption(page, 'Social Security or disability')
  await fillIncome(panel(page, 'Social Security or disability'), {
    expected: 'Day 8, Tue Dec 8',
    amount: '120',
    often: 'Every week',
  })
  await expect(gone).toHaveCount(0)
  await next(page)
  const items = page.getByRole('listitem')
  await expect(
    items.filter({ hasText: /^Pay from a job: every 2 weeks from Day 13, Sun Dec 13, amount each payment \$70$/ }),
  ).toHaveCount(1)
  await expect(
    items.filter({
      hasText: /^Social Security or disability: every week from Day 8, Tue Dec 8, amount each payment \$120$/,
    }),
  ).toHaveCount(1)
  await expect(items.filter({ hasText: /^Not counted/ })).toHaveCount(0)
})

/** Row GB17's journey: $100 cash, Food $10 every day from Day 1, and an income option expected and usable on a day. */
async function answerRing(
  page: Page,
  income: { legend: string; amount: string | null; expected: string; typedDate?: string },
): Promise<void> {
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await next(page)
  const { legend, amount: paid, expected, typedDate } = income
  await openOption(page, legend)
  await fillIncome(panel(page, legend), {
    expected,
    amount: paid ?? undefined,
    usable: typedDate === undefined ? expected : undefined,
    how: 'Cash',
  })
  if (typedDate !== undefined) await panel(page, legend).getByLabel('Date I expect it', { exact: true }).fill(typedDate)
  if (paid === null) {
    await panel(page, legend)
      .getByRole('group', { name: 'Amount', exact: true })
      .getByRole('checkbox', { name: "I don't know" })
      .check()
  }
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const JOB = 'Pay from a job'
const DAY_13 = 'Day 13, Sun Dec 13'

test('GB17 the green circle: Day 13 only, its key, its panel sentence, and the $50 counted in its figure', async ({
  page,
  a11y,
}) => {
  test.slow()
  await answerRing(page, { legend: JOB, amount: '50', expected: DAY_13 })
  // The release card is not answered, so each figure leaves the card out and the name says so.
  await expect(day(page, 'Day 11, Fri Dec 11')).toHaveAccessibleName(
    new RegExp(`^Day 11, Fri Dec 11, money left ${MINUS}\\$10 short.*, first short day$`),
  )
  await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(
    new RegExp(
      '^Day 13, Sun Dec 13, money left \\$20.*, pay expected, counted \\+\\$50, back at \\$0 or above if the pay I expect comes$',
    ),
  )
  await expect(
    page.locator('main').getByRole('button', { name: /back at \$0 or above if the pay I expect comes$/ }),
  ).toHaveCount(1)
  await expect(key(page)).toHaveText([
    'Short',
    'First short day',
    'Pay expected, counted',
    'Back at $0 or above if the pay I expect comes',
    'Green bar: figure counts the expected pay',
  ])
  expect(await ringOf(page, 'Day 13, Sun Dec 13')).toEqual({
    width: '3px',
    style: 'solid',
    colour: GREEN,
    round: true,
    // The only ::after of the cell is the green bar under a day that counts the pay (ticket 64); the date's ring is its border.
    after: '""',
  })
  expect((await ringOf(page, 'Day 14, Mon Dec 14')).width).toBe('0px')
  await day(page, 'Day 13, Sun Dec 13').click()
  const open = page.locator('[data-day-panel]')
  await expect(open).toContainText('Back at $0 or above on this day if the pay I expect comes.')
  await expect(open).toContainText('Pay counted')
  await expect(open).toContainText('+$50')
  await expect(open).toContainText(`${MINUS}$20 short`)
  await expect(open).toContainText('$20')
  // The circled date takes no room from the figure: no cell clips its content at 360 or at 320.
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 740 })
    const clipped = await page.evaluate(
      () =>
        // The pencil ring spills past the cell by design, so what is read is the text: the date, the figure, the word short
        // and the Pay chip stay inside the day.
        [...document.querySelectorAll('[data-cell-inner]')].filter((cell) => {
          const box = cell.getBoundingClientRect()
          return [...cell.querySelectorAll('[data-fit]')].some((part) => {
            const rect = part.getBoundingClientRect()
            return rect.right > box.right + 1 || rect.left < box.left - 1 || rect.bottom > box.bottom + 1
          })
        }).length,
    )
    expect(clipped, `${width} wide`).toBe(0)
  }
  await a11y.check('picture/filled')
  const lead = await page.locator('main').innerText()
  expect(lead).toContain(`Money left at the end of Day 14, Mon Dec 14`)
  await expect(day(page, 'Day 14, Mon Dec 14')).not.toHaveAccessibleName(/back at \$0 or above/)
})

const NO_RING: [string, string, Parameters<typeof answerRing>[1], [string, string]][] = [
  [
    'GB18a',
    'an amount of $20, which does not carry the money back to zero',
    { legend: JOB, amount: '20', expected: DAY_13 },
    [`${MINUS}$10 short`, `${MINUS}$20 short`],
  ],
  [
    'GB18b',
    "an amount I don't know",
    { legend: JOB, amount: null, expected: DAY_13 },
    [`${MINUS}$30 short`, `${MINUS}$40 short`],
  ],
  [
    'GB18c',
    'Social Security expected on a date after the plan',
    { legend: 'Social Security or disability', amount: '50', expected: 'Another date', typedDate: '2026-12-20' },
    [`${MINUS}$30 short`, `${MINUS}$40 short`],
  ],
]
for (const [row, fault, income, [day13, day14]] of NO_RING) {
  test(`${row} ${fault}: no circle, no key entry, no circle sentence in the panel`, async ({ page, a11y }) => {
    a11y.notApplicable('GB17 checks the picture with the circle')
    await answerRing(page, income)
    await expect(page.locator('main').getByRole('button', { name: /back at \$0 or above/ })).toHaveCount(0)
    await expect(key(page)).not.toContainText(['Back at $0 or above if the pay I expect comes'])
    await day(page, 'Day 13, Sun Dec 13').click()
    await expect(page.locator('[data-day-panel]')).not.toContainText('Back at $0 or above on this day')
    await expect(day(page, 'Day 14, Mon Dec 14')).toHaveAccessibleName(
      new RegExp(`^Day 14, Mon Dec 14, money left ${day14.replace('$', '\\$')}`),
    )
    await expect(day(page, 'Day 13, Sun Dec 13')).toHaveAccessibleName(
      new RegExp(`^Day 13, Sun Dec 13, money left ${day13.replace('$', '\\$')}`),
    )
  })
}

test('GB19 a cost that needs a bank or another way is listed on step 6 as unresolved, even with bank money counted', async ({
  page,
  a11y,
}) => {
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '100')
  await openOption(page, 'Bank account')
  await typeAmount(page, 'Checking', '200')
  await panel(page, 'Bank account')
    .getByRole('checkbox', { name: 'Count this money toward my plan, checking', exact: true })
    .check()
  await expect(option(page, 'Bank account')).toHaveAccessibleName('Bank account has answers')
  await next(page)
  await next(page)
  await openOption(page, 'Rent or housing')
  await fillBill(panel(page, 'Rent or housing'), {
    amount: '20',
    due: '2026-12-03',
    repeats: 'Just once',
    way: 'Needs a bank or another way',
  })
  await expect(page.getByRole('radio', { name: 'Bank only', exact: true })).toBeVisible()
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await expect(page.getByRole('listitem').filter({ hasText: /^Checking: \$200, counted$/ })).toHaveCount(1)
  await expect(
    page.getByRole('listitem').filter({
      hasText: /^Rent or housing: \$20; One day: Day 3, Thu Dec 3; Can be paid by: Needs a bank or another way/,
    }),
  ).toHaveCount(1)
  await a11y.check('guided/unresolved')
})

test('GB20 an Enter draft that was typed and not reviewed opens Enter again, not the guided start', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await press(page, 'Skip the questions and enter my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await amountIn(page, 'Cash').fill('55')
  await page.goBack()
  await page.goBack()
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Work on my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(amountIn(page, 'Cash')).toHaveValue('55')
})

test('GB21 after the finish nothing stays in the guided start: an emptied session opens it empty', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB10 checks the guided start')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await next(page)
  await next(page)
  await openOption(page, 'Pay from a job')
  await fillIncome(panel(page, 'Pay from a job'), { amount: '412.77' })
  await next(page)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await press(page, 'Work on my money')
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await next(page)
  await expect(option(page, 'Cash')).toHaveAccessibleName('Cash')
  await answered(page, 0)
  await next(page)
  await next(page)
  await next(page)
  await openOption(page, 'Pay from a job')
  await expect(
    panel(page, 'Pay from a job').getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars'),
  ).toHaveValue('')
})

const SURE_MUTED = 'Show me how long my money will last'

test('QB15 the plan question is on step 1 after the welcome lines, and step 2 holds only its three options', async ({
  page,
  a11y,
}) => {
  await openGuided(page)
  const order = await page.evaluate(() =>
    [...document.querySelectorAll('main h2, main p, main label, main button')]
      .map((element) => (element.textContent ?? '').replaceAll(/\s+/g, ' ').trim())
      .filter((text) => text !== ''),
  )
  const at = (text: string) => order.findIndex((entry) => entry.startsWith(text))
  const welcome = at('Looking at your money plainly')
  expect(welcome, JSON.stringify(order)).toBeGreaterThanOrEqual(0)
  expect(at('Day 1 is today')).toBeGreaterThan(welcome)
  expect(at('When does this plan end?')).toBeGreaterThan(at('Day 1 is today'))
  expect(at("I'm not sure.")).toBeGreaterThan(at('When does this plan end?'))
  expect(at('Next')).toBeGreaterThan(at("I'm not sure."))
  await a11y.check('guided/empty')
  await next(page)
  await arrived(page, 'What I have')
  await expect(page.getByText('Day 1 is today, the day you count this money.', { exact: true })).toHaveCount(0)
  await expect(endField(page)).toHaveCount(0)
  await expect(unsureTick(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^(Release card|Cash|Bank account)/ })).toHaveCount(3)
})

test('QB16 the tick keeps its accessible name, and "Show me how long my money will last" is muted on its own line', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB15 checks the guided start with its plan question')
  await openGuided(page)
  const tick = page.getByRole('checkbox', { name: UNSURE_LABEL, exact: true })
  await expect(tick).toHaveCount(1)
  await expect(tick).toHaveAccessibleName("I'm not sure. Show me how long my money will last")
  const first = page.getByText("I'm not sure.", { exact: true })
  const muted = page.getByText(SURE_MUTED, { exact: true })
  const hint = page.getByText('You can change it afterwards with Change my money and costs.', { exact: true })
  for (const size of [
    { width: 320, height: 640 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size)
    const [firstBox, mutedBox] = [await first.boundingBox(), await muted.boundingBox()]
    expect((mutedBox?.y ?? 0) > (firstBox?.y ?? 0) + (firstBox?.height ?? 0) - 1).toBe(true)
    const [mutedColour, hintColour, firstColour] = await Promise.all(
      [muted, hint, first].map((line) => line.evaluate((element) => getComputedStyle(element).color)),
    )
    expect(mutedColour).toBe('rgb(72, 81, 100)')
    expect(mutedColour).toBe(hintColour)
    expect(firstColour).toBe('rgb(27, 36, 51)')
    expect(await muted.evaluate((element) => getComputedStyle(element).fontSize)).toBe('16px')
  }
  // The label is the tick's only name: pressing the muted line ticks it.
  await muted.click()
  await expect(tick).toBeChecked()
})

test('QB17 a bad plan end date is refused at Next on step 1, with its words and focus on the date', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB15 checks the guided start with its plan question')
  await openGuided(page)
  await setPlanEnd(page, '2027-05-30')
  await next(page)
  await expect(progress(page)).toHaveText('Step 1 of 6')
  await expect(page.getByText('A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier.')).toBeVisible()
  await expect(endField(page)).toBeFocused()
  await expect(endField(page)).toHaveAttribute('aria-invalid', 'true')
  await setPlanEnd(page, '2026-11-30')
  await expect(page.getByText('A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier.')).toHaveCount(0)
  await next(page)
  await expect(page.getByText('This date is before Day 1. Choose Day 1 or later.')).toBeVisible()
  await setPlanEnd(page, '')
  await next(page)
  await expect(page.getByText("Choose the plan end date, or choose I'm not sure.")).toBeVisible()
  // The tick answers the question: Next goes on.
  await unsureTick(page).check()
  await next(page)
  await arrived(page, 'What I have')
})

test('QB18 the plan question counts on step 1: a date or the tick makes "1 answered", and step 2 adds its own', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB15 checks the guided start with its plan question')
  await openGuided(page)
  await answered(page, 0)
  await setPlanEnd(page, '2026-12-21')
  await answered(page, 1)
  await setPlanEnd(page, '2026-12-14')
  await answered(page, 0)
  await unsureTick(page).check()
  await answered(page, 1)
  await next(page)
  await answered(page, 1)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await answered(page, 2)
  await back(page)
  await expect(unsureTick(page)).toBeChecked()
  await answered(page, 2)
})

test('QB19 Skip the questions and enter my money on step 1 skips without checking the plan end date', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('QB15 checks the guided start with its plan question')
  await openGuided(page)
  await setPlanEnd(page, '2027-05-30')
  await press(page, 'Skip the questions and enter my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
})

// Rows PD1, PD2, PD8 and PD9 of ticket 53: under "I'm not sure" the pay day is always on the calendar.
type PayDayAnswers = {
  cash: string
  bank?: { checking?: [string, boolean]; savings?: [string, boolean] }
  releaseCard?: string
  food: string
  bus?: string
  bills?: { legend: string; amount: string; due: string; repeats: 'Repeats every month' | 'Just once'; way: string }[]
  amount: string
  expected: string
  usable: string
  how: string
}
async function answerPayDay(page: Page, a: PayDayAnswers): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 900 })
  await openGuided(page)
  await unsureTick(page).check()
  await next(page)
  await arrived(page, 'What I have')
  if (a.releaseCard !== undefined) {
    await openOption(page, 'Release card')
    await typeAmount(page, 'Money on my release card', a.releaseCard)
    await page
      .getByRole('radiogroup', { name: 'Card access', exact: true })
      .getByRole('radio', { name: 'Not available', exact: true })
      .check()
  }
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', a.cash)
  if (a.bank !== undefined) {
    await openOption(page, 'Bank account')
    for (const [name, label] of [
      ['checking', 'Checking'],
      ['savings', 'Savings'],
    ] as const) {
      const account = a.bank[name]
      if (account === undefined) continue
      await typeAmount(page, label, account[0])
      const box = panel(page, 'Bank account').getByRole('checkbox', {
        name: `Count this money toward my plan, ${name}`,
        exact: true,
      })
      if (account[1]) await box.check()
    }
  }
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: a.food, often: 'Every day', first: DAY_1, way: 'Cash only' })
  if (a.bus !== undefined) {
    await openOption(page, 'Bus or transport')
    await fillCost(panel(page, 'Bus or transport'), {
      amount: a.bus,
      often: 'Every day',
      first: DAY_1,
      way: 'Cash only',
    })
  }
  await next(page)
  await arrived(page, 'Payments I owe')
  for (const bill of a.bills ?? []) {
    await openOption(page, bill.legend)
    await fillBill(panel(page, bill.legend), {
      amount: bill.amount,
      due: bill.due,
      repeats: bill.repeats,
      way: bill.way,
    })
  }
  await next(page)
  await arrived(page, 'Income')
  await openOption(page, 'Pay from a job')
  const job = panel(page, 'Pay from a job')
  await fillIncome(job, { expected: 'Another date', amount: a.amount, usable: 'Another date', how: a.how })
  await job.getByLabel('Date I expect it', { exact: true }).fill(a.expected)
  await job.getByLabel('Date I can use it', { exact: true }).fill(a.usable)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

const PD1: PayDayAnswers = {
  cash: '550',
  food: '10',
  amount: '600',
  expected: '2027-01-26',
  usable: '2027-01-27',
  how: 'Cash',
}
const JAN_26 = 'Day 57, Tue Jan 26'
const JAN_27 = 'Day 58, Wed Jan 27'
const FEB_3 = 'Day 65, Wed Feb 3'
const monthTab = (page: Page, label: string) =>
  page.locator('[data-month-bar]').getByRole('button', { name: label, exact: true })
/** The heading above the month bar, as drawn (with the arrow) and as read (with the word to). */
async function rangeWords(page: Page): Promise<{ drawn: string; read: string }> {
  return page.locator('[data-range]').evaluate((element) => {
    // The arrow is hidden from assistive technology; the word to is clipped away from the page. Everything else is both.
    const parts = Array.from(element.childNodes).map((node) => ({
      text: node.textContent ?? '',
      arrow: node instanceof HTMLElement && node.getAttribute('aria-hidden') === 'true',
      to: node instanceof HTMLElement && node.getAttribute('aria-hidden') !== 'true',
    }))
    const drawn = parts.filter((part) => !part.to).map((part) => part.text)
    const read = parts.filter((part) => !part.arrow).map((part) => part.text)
    return {
      drawn: drawn.join('').replaceAll(/\s+/g, ' ').trim(),
      read: read.join('').replaceAll(/\s+/g, ' ').trim(),
    }
  })
}
const DEC_TO_JAN = {
  drawn: 'Assets can cover December 2026 → January 2027',
  read: 'Assets can cover December 2026 to January 2027',
}
const ringCells = (page: Page) =>
  page.locator('main').getByRole('button', { name: /back at \$0 or above if the pay I expect comes$/ })

test('PD1 not sure: short Jan 25, the pay counted and marked on Jan 27 with the green circle, drawn through Feb 3', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('GB17 checks the picture with the ring')
  await answerPayDay(page, PD1)
  await expect(page.locator('main')).toContainText('Money runs short Mon Jan 25')
  // The heading ends at the month of the first short day; the month bar lists every drawn month, February too.
  expect(await rangeWords(page)).toEqual(DEC_TO_JAN)
  await expect(page.locator('[data-month-bar]').getByRole('button')).toHaveText(['Dec 2026', 'Jan 2027', 'Feb 2027'])
  await monthTab(page, 'Jan 2027').click()
  await expect(day(page, JAN_26)).not.toHaveAccessibleName(/pay expected/)
  await expect(day(page, JAN_27)).toHaveAccessibleName(
    /, pay expected, counted \+\$600, back at \$0 or above if the pay I expect comes$/,
  )
  await expect(ringCells(page)).toHaveCount(1)
  await expect(page.getByRole('list', { name: 'Key to the calendar' })).toContainText('Pay expected, counted')
  await expect(page.getByRole('list', { name: 'Key to the calendar' })).toContainText(
    'Back at $0 or above if the pay I expect comes',
  )
  // February has no short day and no pay mark now, so it is a summary until it is opened.
  await monthTab(page, 'Feb 2027').click()
  await page.getByRole('button', { name: 'More info about February 2027', exact: true }).click()
  await expect(day(page, FEB_3)).toBeVisible()
  await expect(day(page, 'Day 66, Thu Feb 4')).toHaveCount(0)
})

test('PD2 not sure, a $700 cost on Feb 2: the pay counted on Jan 27 and no circle, still drawn through Feb 3', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('PD9 checks the picture with the pay mark and no ring')
  await answerPayDay(page, {
    ...PD1,
    bills: [
      {
        legend: 'Rent or housing',
        amount: '700',
        due: '2027-02-02',
        repeats: 'Just once',
        way: 'Cash only',
      },
    ],
  })
  expect(await rangeWords(page)).toEqual(DEC_TO_JAN)
  await monthTab(page, 'Jan 2027').click()
  await expect(day(page, JAN_27)).toHaveAccessibleName(/, pay expected, counted \+\$600$/)
  await expect(ringCells(page)).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Key to the calendar' })).not.toContainText(
    'Back at $0 or above if the pay I expect comes',
  )
  await monthTab(page, 'Feb 2027').click()
  await expect(day(page, FEB_3)).toBeVisible()
  await expect(day(page, 'Day 66, Thu Feb 4')).toHaveCount(0)
})

test('PD8 not sure, direct deposit with no counted bank account: no ring, the pay mark on Jan 26, drawn through Feb 3', async ({
  page,
  a11y,
}) => {
  test.slow()
  a11y.notApplicable('PD9 checks the picture with the pay mark and no ring')
  for (const bank of [undefined, { checking: ['0', false] as [string, boolean] }]) {
    await answerPayDay(page, { ...PD1, how: 'Direct deposit', ...(bank === undefined ? {} : { bank }) })
    expect(await rangeWords(page)).toEqual(DEC_TO_JAN)
    await monthTab(page, 'Jan 2027').click()
    await expect(day(page, JAN_26)).toHaveAccessibleName(/, pay expected, not counted$/)
    await expect(ringCells(page)).toHaveCount(0)
    await monthTab(page, 'Feb 2027').click()
    await expect(day(page, FEB_3)).toBeVisible()
    await expect(day(page, 'Day 66, Thu Feb 4')).toHaveCount(0)
  }
})

const ownerBill = (legend: string, cents: string) => ({
  legend,
  amount: cents,
  due: '2027-01-02',
  repeats: 'Repeats every month' as const,
  way: 'Needs a bank or another way',
})

test('PD9 the owner entries: usable $5,300, short Mon Feb 15 with the deposit counted from Jan 27, January a grid with the pay mark, no circle', async ({
  page,
  a11y,
}) => {
  test.slow()
  await answerPayDay(page, {
    releaseCard: '200',
    cash: '4000',
    bank: { checking: ['1000', true], savings: ['300', true] },
    food: '40',
    bus: '20',
    bills: [ownerBill('Rent or housing', '600'), ownerBill('Phone', '50')],
    amount: '600',
    expected: '2027-01-26',
    usable: '2027-01-27',
    how: 'Direct deposit',
  })
  await expect(page.locator('main')).toContainText('Card access: Not available')
  await expect(page.getByText('Usable total', { exact: true }).locator('..')).toContainText('$5,300')
  await expect(page.locator('main')).toContainText('(Money runs short Mon Feb 15)')
  await monthTab(page, 'Jan 2027').click()
  await expect(page.getByRole('button', { name: 'More info about January 2027', exact: true })).toHaveCount(0)
  await expect(
    page.getByRole('table', { name: 'Money left at the end of each day, January 2027', exact: true }),
  ).toBeVisible()
  await expect(day(page, JAN_27)).toHaveAccessibleName(/, pay expected, counted \+\$600$/)
  await expect(ringCells(page)).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Key to the calendar' })).toContainText('Pay expected, counted')
  await expect(page.getByRole('list', { name: 'Key to the calendar' })).not.toContainText(
    'Back at $0 or above if the pay I expect comes',
  )
  await a11y.check('picture/filled')
})
