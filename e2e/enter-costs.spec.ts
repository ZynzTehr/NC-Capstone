// e2e/enter-costs.spec.ts
// Browser suite enter-costs: rows C1 to C15. Row C12 is the seeded journey in privacy-guard.spec.ts.
// The clock is fixed at 2026-12-01 noon, and every row runs under the privacy guard.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './support/a11y-states.ts'
import {
  dateControl,
  entryCounter,
  pickDate,
  pickOption,
  selectControl,
  writeEntryCount,
} from './support/entry-count.ts'
import { domStops, tabTo, walkStops } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { editFromPicture, openWeekSheet, submitEnter } from './support/picture-helpers.ts'
import { endField, openPlanDates, setPlanEnd } from './support/plan-end.ts'
import {
  DANA_COSTS,
  DAY_1,
  addCost,
  amountIn,
  costBox,
  ensureCheck,
  press,
  typeBalances,
  typeDana,
  typePay,
} from './support/typed-dana.ts'

const FOOD_WORDS =
  '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)'
const FOOD_SHORT = '$6 every day · Cash or card'
const UNRESOLVED_LINE = 'Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const strip = (page: Page) => page.locator('[data-fictional-tag]')
const costRows = (page: Page) => page.locator('main ul > li')

async function openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()
}

/** Normalized text of the Spending Plan main region, stripping only fictional-example labels. */
const mainText = (page: Page): Promise<string> =>
  page.locator('main').evaluate((main) => {
    const copy = main.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return ''
    for (const tag of copy.querySelectorAll('[data-fictional-tag]')) tag.remove()
    for (const button of copy.querySelectorAll('button')) {
      if ((button.textContent ?? '').includes('Start my own plan')) button.remove()
    }
    return (copy.textContent ?? '').replaceAll('Example · ', '')
  })

/** The words of the resume code on My week sheet (after ticking Code to continue later). */
const codeWords = async (page: Page): Promise<string> => {
  const tick = page.getByRole('checkbox', { name: 'Code to continue later', exact: true })
  if (!(await tick.isChecked())) await tick.check()
  return page
    .locator('ol[data-sheet-code]')
    .evaluate((list) =>
      [...list.querySelectorAll('li > span:not(:first-child)')]
        .map((span) => (span.textContent ?? '').trim())
        .join(' '),
    )
}

async function loadJohn(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await press(page, 'Try an example')
  await press(page, "Load John's example")
  await expectPicture(page)
}

test('C1 John typed by hand gives the same picture as the loaded example', async ({ page, a11y }) => {
  await loadJohn(page)
  await expect(strip(page)).toHaveText('FICTIONAL: JOHN')
  const loaded = await mainText(page)
  await openWeekSheet(page)
  const loadedWords = await codeWords(page)
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(heading(page, ENTER_HEADING)).toBeFocused()

  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter)
  for (const spec of DANA_COSTS) {
    await addCost(page, counter, spec.label === 'Contact' ? { ...spec, label: 'Prepaid phone' } : spec)
  }
  await submitEnter(page)
  await expect(page.locator('main h1')).toHaveText('$178')
  await expect(page.locator('main aside')).toContainText('Dec 11 · Without new pay')
  await expect(page.locator('main aside')).toContainText('$7 short')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved.getByRole('listitem')).toHaveText([
    'Food: not assigned to cash or card.',
    'Prepaid phone: not assigned to cash or card.',
  ])
  await expect(strip(page)).toHaveCount(0)
  expect(await mainText(page)).toBe(loaded)
  await a11y.check('picture/unresolved')

  await openWeekSheet(page)
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('−$37 short')
  const typedWords = await codeWords(page)
  const loadedSplit = loadedWords.split(' ')
  const typedSplit = typedWords.split(' ')
  expect(typedSplit).toHaveLength(loadedSplit.length)
  const diffAt = typedSplit.flatMap((word, index) => (word === loadedSplit[index] ? [] : [index]))
  expect(diffAt).toEqual([1, 5])
  expect(counter.count).toBeLessThanOrEqual(40)
  writeEntryCount(counter)
})

test('C2 cash short first when Food and Contact are paid from the card', async ({ page, a11y }) => {
  await openEntry(page)
  await typeDana(page, entryCounter(), { cash: '40', card: '140', from: true })
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('Cash runs short first: Sat Dec 5, −$40 short.')
  await a11y.check('picture/filled')
})

test('C3 an amount marked I do not know is named and leaves the figure partial', async ({ page, a11y }) => {
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, { label: 'Phone', amount: 'unknown', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('Up to $100 left on Dec 14')
  await expect(page.locator('main aside')).toContainText('does not include: Phone, amount not known')
  await a11y.check('picture/partial')
})

test('C4 a cost that needs a bank stays unresolved and counts in the gap', async ({ page, a11y }) => {
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, {
    label: 'Rent',
    amount: '20',
    day: 'Day 3, Thu Dec 3',
    permitted: 'Needs a bank or another way',
  })
  await expect(page.getByText(UNRESOLVED_LINE, { exact: true })).toBeVisible()
  await expect(costBox(page).getByRole('radiogroup', { name: 'Paid from' })).toHaveCount(0)
  await a11y.check('enter/unresolved')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$80 left on Dec 14')
  await expect(page.locator('main aside')).toContainText('payment method unresolved: Rent')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved.getByRole('listitem')).toHaveText(['Rent: needs a bank or another way to pay.'])
})

test('C5 a changed range and an added cost count once, and the example stays fictional', async ({ page, a11y }) => {
  a11y.notApplicable('C1 to C4 check the entry and picture screens')
  await loadJohn(page)
  await editFromPicture(page)
  await press(page, 'Change Food')
  await pickOption(selectControl(costBox(page), 'Last day'), 'Day 7, Mon Dec 7')
  await press(page, 'Close this cost')
  await addCost(page, entryCounter(), {
    label: 'Food',
    amount: '4',
    when: 'Every day',
    first: 'Day 8, Tue Dec 8',
    permitted: 'Cash or card',
  })
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('Dec 12 · Without new pay')
  await expect(strip(page)).toContainText('FICTIONAL')
  await openWeekSheet(page)
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('−$23 short')
  await page.goBack()
  await editFromPicture(page)
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('Dec 12 · Without new pay')
  await expect(strip(page)).toContainText('FICTIONAL')
})

test('C6 a typing mistake in a cost opens its row and keeps everything typed', async ({ page, a11y }) => {
  await openEntry(page)
  const c = entryCounter()
  await typeDana(page, c)
  await press(page, 'Change Bus')
  await costBox(page)
    .getByRole('group', { name: /^Amount/ })
    .getByLabel('Amount in dollars')
    .fill('abc')
  await press(page, 'Close this cost')
  await press(page, 'See my spending plan')
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  const box = costBox(page)
  await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('Bus')
  const field = box.getByRole('group', { name: /^Amount/ }).getByLabel('Amount in dollars')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(field).toBeFocused()
  await expect(box.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toBeVisible()
  await expect(page.getByText('1 thing to fix. Nothing is kept yet.')).toBeVisible()
  await expect(costRows(page)).toHaveCount(4)
  await expect(costRows(page).nth(0)).toContainText(FOOD_WORDS)
  await expect(costRows(page).nth(2)).toContainText('Contact')
  await expect(costRows(page).nth(3)).toContainText('Family contribution')
  await expect(amountIn(page, 'Cash')).toHaveValue('140')
  await expect(amountIn(page, 'Money on my release card')).toHaveValue('38')
  await a11y.check('enter/error')
  await field.fill('4')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$7 short')
})

test('C7 a saved cost shows as a closed row with its words', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  await typeDana(page, entryCounter())
  await submitEnter(page)
  await editFromPicture(page)
  await expect(costRows(page)).toHaveCount(4)
  await expect(costBox(page)).toHaveCount(0)
  const food = costRows(page).nth(0)
  await expect(food.locator('strong')).toHaveText('Food')
  await expect(food.locator('p:not([hidden])')).toHaveText(FOOD_SHORT)
  await expect(food.getByText('Paid from: not decided', { exact: true })).toBeVisible()
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAccessibleDescription(FOOD_WORDS)
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toBeVisible()
  await expect(food.getByRole('button', { name: 'Remove Food', exact: true })).toBeVisible()
})

test('C8 removing a cost and reviewing takes it out of the figure', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  await typeDana(page, entryCounter())
  await submitEnter(page)
  await editFromPicture(page)
  await press(page, 'Remove Contact')
  await expect(costRows(page)).toHaveCount(3)
  await submitEnter(page)
  await openWeekSheet(page)
  await expect(page.locator('section[aria-labelledby="sheet-firstGap"]')).toContainText('−$22 short')
})

test('C9 a date after the plan ends is listed as owed later', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, { label: 'Deposit', amount: '20', after: '2026-12-20', permitted: 'Cash only' })
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$100 left on Dec 14')
  const owed = page.getByRole('region', { name: 'Owed later', exact: true })
  await expect(owed.getByRole('listitem')).toHaveCount(1)
  await expect(owed).toContainText('Deposit: $20 on')
})

test('C10 a cost with no date is named and left out of the figure', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, { label: 'Fine', amount: '20', when: 'No date yet', permitted: 'Cash only' })
  await expect(selectControl(costBox(page), 'Day')).toHaveCount(0)
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('Up to $100 left on Dec 14')
  await expect(page.locator('main aside')).toContainText('does not include: Fine, no date')
})

test('C13 every error a cost can give has a field on the page, with the message beside it and focus on it', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('100')
  await ensureCheck(page, 'chk-card')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Add a cost')
  const box = costBox(page)
  const day = selectControl(box, 'Day')
  const stays = async (message: string, focused: ReturnType<typeof box.getByLabel>, count: string) => {
    await expect(heading(page, ENTER_HEADING)).toBeVisible()
    await expect(box.getByText(message, { exact: true })).toBeVisible()
    await expect(focused).toBeFocused()
    await expect(focused).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText(count, { exact: true })).toBeVisible()
  }

  await press(page, 'Close this cost')
  await expect(costBox(page)).toHaveCount(0)
  await press(page, 'See my spending plan')
  await stays('Choose the day, or choose No date yet.', day, '2 things to fix. Nothing is kept yet.')
  await expect(box.getByText('Choose how this can be paid.', { exact: true })).toBeVisible()
  await expect(box.getByRole('radiogroup', { name: 'Can be paid by' })).toHaveAttribute('aria-invalid', 'true')
  await a11y.check('enter/error')

  await pickOption(day, 'Day 3, Thu Dec 3')
  await box.getByRole('radio', { name: 'Cash only', exact: true }).check()
  await box.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('20')
  await press(page, 'See my spending plan')
  await stays(
    'Write what this cost is.',
    box.getByLabel('What it is', { exact: true }),
    '1 thing to fix. Nothing is kept yet.',
  )
  await box.getByLabel('What it is', { exact: true }).fill('x'.repeat(60))
  await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('x'.repeat(60))

  await pickOption(day, 'A date after the plan ends')
  await press(page, 'See my spending plan')
  await stays('Enter the date.', day, '1 thing to fix. Nothing is kept yet.')
  await pickDate(dateControl(box, 'Date'), '2026-11-30')
  await press(page, 'See my spending plan')
  await stays('This date is before Day 1. Choose Day 1 or later.', day, '1 thing to fix. Nothing is kept yet.')

  await box.getByRole('radio', { name: 'Every day', exact: true }).check()
  await press(page, 'See my spending plan')
  await stays('Choose the first day.', selectControl(box, 'First day'), '1 thing to fix. Nothing is kept yet.')
  await pickOption(selectControl(box, 'First day'), 'Day 10, Thu Dec 10')
  await pickOption(selectControl(box, 'Last day'), 'Day 5, Sat Dec 5')
  await press(page, 'See my spending plan')
  await stays(
    'The last day is before the first day.',
    selectControl(box, 'Last day'),
    '1 thing to fix. Nothing is kept yet.',
  )
  await pickOption(selectControl(box, 'Last day'), 'Day 12, Sat Dec 12')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$40 left on Dec 14')
})

test('C14 two mistakes in two closed rows open both rows and show both messages', async ({ page, a11y }) => {
  a11y.notApplicable('C6 and C13 check the entry screen in its error state')
  await openEntry(page)
  await typeDana(page, entryCounter())
  await press(page, 'Change Food')
  await costBox(page)
    .getByRole('group', { name: /^Amount/ })
    .getByLabel('Amount in dollars')
    .fill('abc')
  await press(page, 'Change Bus')
  await costBox(page)
    .getByRole('group', { name: /^Amount/ })
    .getByLabel('Amount in dollars')
    .fill('xyz')
  await press(page, 'Close this cost')
  await press(page, 'Change Food')
  await press(page, 'Close this cost')
  await expect(costBox(page)).toHaveCount(0)
  await press(page, 'See my spending plan')
  await expect(page.getByText('2 things to fix. Nothing is kept yet.')).toBeVisible()
  await expect(costBox(page)).toHaveCount(2)
  await expect(page.getByText('Enter an amount in dollars, such as 12 or 12.50.')).toHaveCount(2)
  const food = costBox(page)
    .filter({ has: page.getByLabel('What it is', { exact: true }) })
    .nth(0)
  await expect(food.getByLabel('What it is', { exact: true })).toHaveValue('Food')
  await expect(food.getByLabel('Amount in dollars')).toBeFocused()
})

test('C15 shortening a plan under a saved cost asks the day, then the plan length is refused', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('C6 and C13 check the entry screen in its error state')
  await openEntry(page)
  const c = entryCounter()
  await ensureCheck(page, 'chk-cash')
  await amountIn(page, 'Cash').fill('100')
  await ensureCheck(page, 'chk-card')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await setPlanEnd(page, '2026-12-21')
  await addCost(page, c, {
    label: 'Fare',
    amount: '5',
    when: 'Every day',
    first: DAY_1,
    last: 'Day 18, Fri Dec 18',
    permitted: 'Cash only',
  })
  await submitEnter(page)
  await editFromPicture(page)
  await setPlanEnd(page, '2026-12-14')
  await press(page, 'See my spending plan')
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  const message =
    'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.'
  await expect(page.getByText(message, { exact: true })).toBeVisible()
  await openPlanDates(page)
  await expect(endField(page)).toHaveAttribute('data-invalid', 'true')
  await press(page, 'Change Fare')
  await pickOption(selectControl(costBox(page), 'Last day'), 'Day 12, Sat Dec 12')
  await press(page, 'See my spending plan')
  await expect(heading(page, ENTER_HEADING)).toBeVisible()
  await expect(page.getByText(message, { exact: true })).toBeVisible()
  await setPlanEnd(page, '2026-12-21')
  await submitEnter(page)
  await editFromPicture(page)
  await setPlanEnd(page, '2026-12-14')
  await submitEnter(page)
  await expect(page.locator('main aside')).toContainText('$40 left on Dec 14')
})

test.describe('at 360 pixels wide', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('C11 Dana typed with the keyboard only, through the whole form', async ({ page, a11y }) => {
    a11y.notApplicable('C1 to C6 check the entry and picture screens')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await expect(heading(page, START_HEADING)).toBeVisible()
    await tabTo(page, /Plan my money/)
    await page.keyboard.press('Enter')
    await expect(heading(page, ENTER_HEADING)).toBeFocused()

    await tabTo(page, 'Cash')
    await page.keyboard.press('Space')
    await tabTo(page, 'Release card')
    await page.keyboard.press('Space')
    await tabTo(page, 'Amount in dollars', { group: 'Cash' })
    await page.keyboard.type('140')
    await tabTo(page, 'Amount in dollars', { group: 'Money on my release card' })
    await page.keyboard.type('38')
    await tabTo(page, 'Available')
    await page.keyboard.press('Space')
    await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()

    await tabTo(page, /Bills & other expenses/)
    await page.keyboard.press('Space')
    const down = async (times: number): Promise<void> => {
      for (let step = 0; step < times; step += 1) await page.keyboard.press('ArrowDown')
    }
    const keyCost = async (spec: {
      label: string
      amount: string
      every?: boolean
      days: number
      permitted: number
      kind?: number
    }): Promise<void> => {
      await tabTo(page, 'Add a cost')
      await page.keyboard.press('Enter')
      await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
      await page.keyboard.type(spec.label)
      await tabTo(page, 'Amount in dollars')
      await page.keyboard.type(spec.amount)
      await tabTo(page, "I don't know")
      if (spec.every === true) {
        await tabTo(page, 'One day')
        await down(1)
        await tabTo(page, 'First day')
        await page.keyboard.type(`Day ${spec.days},`)
        await page.keyboard.press('Enter')
      } else {
        await tabTo(page, 'One day')
        await tabTo(page, 'Day')
        await page.keyboard.type(`Day ${spec.days},`)
        await page.keyboard.press('Enter')
      }
      await tabTo(page, 'Cash only')
      if (spec.permitted === 0) await page.keyboard.press('Space')
      else await down(spec.permitted)
      if (spec.permitted === 2) await tabTo(page, 'Not decided')
      await tabTo(page, 'Everyday (food, transport or contact)')
      if (spec.kind !== undefined) await down(spec.kind)
      await tabTo(page, 'Close this cost')
      await page.keyboard.press('Enter')
    }
    await keyCost({ label: 'Food', amount: '6', every: true, days: 1, permitted: 2 })
    await keyCost({ label: 'Bus', amount: '4', every: true, days: 1, permitted: 0 })
    await keyCost({ label: 'Contact', amount: '15', days: 1, permitted: 2 })
    await keyCost({ label: 'Family contribution', amount: '60', days: 5, permitted: 0, kind: 2 })

    await expect(costRows(page).nth(0).locator('p:not([hidden])')).toHaveText(FOOD_SHORT)
    await expect(
      costRows(page).nth(0).getByRole('button', { name: 'Change Food', exact: true }),
    ).toHaveAccessibleDescription(FOOD_WORDS)

    const stops = await walkStops(page)
    expect(stops.map((stop) => stop.name)).toEqual(await domStops(page))
    expect(stops.filter((stop) => !stop.ring)).toEqual([])

    await page.locator('main h1').focus()
    await tabTo(page, 'See my spending plan')
    await page.keyboard.press('Enter')
    await expectPicture(page)
    await expect(page.locator('main h1')).toHaveText('$178')
    await expect(page.locator('main aside')).toContainText('$7 short')
  })
})
