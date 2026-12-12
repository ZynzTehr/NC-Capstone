// e2e/enter-costs.spec.ts
// Browser suite enter-costs: rows C1 to C11, and C13 for the error fields. Row C12 is the seeded journey in privacy-guard.spec.ts. The clock is
// fixed at 2026-12-01 noon, and every row runs under the privacy guard. Controls are found by role and name.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter, writeEntryCount } from './support/entry-count.ts'
import {
  amountIn,
  costBox,
  DANA_COSTS,
  DAY_1,
  press,
  typeBalances,
  typeDana,
  typePay,
  addCost,
} from './support/typed-dana.ts'
import { openEnter } from './support/open-enter.ts'
import { endField, setPlanEnd } from './support/plan-end.ts'

const END_LABEL = 'Money left at the end of Day 14, Mon Dec 14'
const FOOD_WORDS =
  '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)'
/** The short line of a closed row (ticket 56): the amount, how often and what can pay it. The long line above is the row's
 *  description, read from its Change button. */
const FOOD_SHORT = '$6 every day · Cash or card'
const UNRESOLVED_LINE = 'Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
/** The tag over a fictional example's screen: the word FICTIONAL, a colon and the example's name. It is not in the header. */
const strip = (page: Page) => page.locator('[data-fictional-tag]')
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const endFigure = (page: Page) => rowOf(page, END_LABEL)
const costRows = (page: Page) =>
  page.getByRole('region', { name: 'Costs I need to cover', exact: true }).getByRole('listitem')
/** Fixes the clock, opens Start and opens the entry screen. */
async function openEntry(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
}

async function review(page: Page): Promise<void> {
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** The text of the main part of the page, with the fictional note and the printed FICTIONAL line left out. */
const mainText = (page: Page): Promise<string> =>
  page.locator('main').evaluate((main) => {
    const copy = main.cloneNode(true)
    if (!(copy instanceof HTMLElement)) return ''
    for (const paragraph of copy.querySelectorAll('p')) {
      const text = paragraph.textContent ?? ''
      // The fictional note, and the line that marks a printed page as fictional.
      if (text.startsWith('Fictional example') || text === 'FICTIONAL') paragraph.remove()
    }
    // The tag over the heading, which only a fictional example carries.
    for (const tag of copy.querySelectorAll('[data-fictional-tag]')) tag.remove()
    // The words of the code (ticket 60) carry the fictional mark of an example in two of their words, so they are read apart.
    for (const words of copy.querySelectorAll('[data-code-words]')) words.remove()
    return copy.textContent
  })

/** The words of the resume code card as one line of text. */
const codeWords = (page: Page): Promise<string> =>
  page.locator('[data-code-words]').evaluate((list) => (list.textContent ?? '').replaceAll(/\s+/g, ' ').trim())

async function loadJohn(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await press(page, 'Try a fictional example')
  await press(page, "Load John's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('C1 John typed by hand gives the same picture as the loaded example', async ({ page, a11y }) => {
  await loadJohn(page)
  await expect(strip(page)).toHaveText('FICTIONAL: JOHN')
  const loaded = await mainText(page)
  const loadedWords = await codeWords(page)
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(heading(page, 'Enter money and costs')).toBeFocused()

  const counter = entryCounter()
  await typeBalances(page, counter, '140', '38')
  await typePay(page, counter)
  for (const spec of DANA_COSTS) {
    await addCost(page, counter, spec.label === 'Contact' ? { ...spec, label: 'Prepaid phone' } : spec)
  }
  await review(page)
  await expect(endFigure(page)).toContainText('−$37 short')
  await expect(page.locator('[data-lead]')).toContainText('Fri Dec 11')
  await expect(page.locator('[data-lead]')).toContainText('Day 11, −$7 short')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved.getByRole('listitem')).toHaveText([
    'Food: not assigned to cash or card.',
    'Prepaid phone: not assigned to cash or card.',
  ])
  await expect(strip(page)).toHaveCount(0)
  expect(await mainText(page)).toBe(loaded)
  // The code is the same except for the mark that says an example's numbers: two words of line 1 differ (the word that holds the
  // mark and the line's check word).
  const typedWords = await codeWords(page)
  const loadedSplit = loadedWords.split(' ')
  const typedSplit = typedWords.split(' ')
  expect(typedSplit).toHaveLength(loadedSplit.length)
  const diffAt = typedSplit.flatMap((word, index) => (word === loadedSplit[index] ? [] : [index]))
  expect(diffAt).toEqual([2, 6])
  await a11y.check('picture/unresolved')
  // 28 field entries (29 before voluntaryHousehold was removed so Family contribution keeps the default Everyday kind).
  expect(counter.count).toBe(28)
  expect(counter.count).toBeLessThanOrEqual(40)
  writeEntryCount(counter)
})

test('C2 cash short first when Food and Contact are paid from the card', async ({ page, a11y }) => {
  await openEntry(page)
  await typeDana(page, entryCounter(), { cash: '40', card: '140', from: true })
  await review(page)
  await expect(rowOf(page, 'Cash runs short first: Day 5, Sat Dec 5')).toContainText('−$40 short')
  await a11y.check('picture/filled')
})

test('C3 an amount marked I do not know is named and leaves the figure partial', async ({ page, a11y }) => {
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, { label: 'Phone', amount: 'unknown', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' })
  await review(page)
  await expect(endFigure(page)).toContainText('$100')
  await expect(endFigure(page)).toContainText('does not include: Phone, amount not known')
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
  await review(page)
  await expect(endFigure(page)).toContainText('$80')
  await expect(endFigure(page)).toContainText('payment method unresolved: Rent')
  const unresolved = page.getByRole('region', { name: 'Payment method unresolved', exact: true })
  await expect(unresolved.getByRole('listitem')).toHaveText(['Rent: needs a bank or another way to pay.'])
})

test('C5 a changed range and an added cost count once, and the example stays fictional', async ({ page, a11y }) => {
  a11y.notApplicable('C1 to C4 check the entry and picture screens')
  await loadJohn(page)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await press(page, 'Change Food')
  await costBox(page).getByLabel('Last day', { exact: true }).selectOption({ label: 'Day 7, Mon Dec 7' })
  await press(page, 'Close this cost')
  await addCost(page, entryCounter(), {
    label: 'Food',
    amount: '4',
    when: 'Every day',
    first: 'Day 8, Tue Dec 8',
    permitted: 'Cash or card',
  })
  await review(page)
  await expect(endFigure(page)).toContainText('−$23 short')
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')
  await expect(strip(page)).toContainText('FICTIONAL')
  await press(page, 'Change my money and costs')
  await review(page)
  await expect(endFigure(page)).toContainText('−$23 short')
  await expect(page.locator('[data-lead]')).toContainText('Sat Dec 12')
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
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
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
  await review(page)
  await expect(endFigure(page)).toContainText('−$37 short')
})

test('C7 a saved cost shows as a closed row with its words', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  await typeDana(page, entryCounter())
  await review(page)
  await press(page, 'Change my money and costs')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  await expect(costRows(page)).toHaveCount(4)
  await expect(costBox(page)).toHaveCount(0)
  const food = costRows(page).nth(0)
  await expect(food.locator('strong')).toHaveText('Food')
  await expect(food.locator('p:not([hidden])')).toHaveText(FOOD_SHORT)
  await expect(food.getByText('Paid from: not decided', { exact: true })).toBeVisible()
  // The short line drops the days, the pocket and the kind, so the long line stays as the row's description.
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toHaveAccessibleDescription(FOOD_WORDS)
  await expect(food.getByRole('button', { name: 'Change Food', exact: true })).toBeVisible()
  await expect(food.getByRole('button', { name: 'Remove Food', exact: true })).toBeVisible()
})

test('C8 removing a cost and reviewing takes it out of the figure', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  await typeDana(page, entryCounter())
  await review(page)
  await press(page, 'Change my money and costs')
  await press(page, 'Remove Contact')
  await expect(costRows(page)).toHaveCount(3)
  await review(page)
  await expect(endFigure(page)).toContainText('−$22 short')
})

test('C9 a date after the plan ends is listed as owed later', async ({ page, a11y }) => {
  a11y.notApplicable('C6 checks the entry screen with costs')
  await openEntry(page)
  const c = entryCounter()
  await typeBalances(page, c, '100', null)
  await addCost(page, c, { label: 'Deposit', amount: '20', after: '2026-12-20', permitted: 'Cash only' })
  await review(page)
  await expect(endFigure(page)).toContainText('$100')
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
  await expect(costBox(page).getByLabel('Day', { exact: true })).toHaveCount(0)
  await review(page)
  await expect(endFigure(page)).toContainText('$100')
  await expect(endFigure(page)).toContainText('does not include: Fine, no date')
})

test('C13 every error a cost can give has a field on the page, with the message beside it and focus on it', async ({
  page,
  a11y,
}) => {
  await openEntry(page)
  await amountIn(page, 'Cash').fill('100')
  await page.getByRole('checkbox', { name: 'No card', exact: true }).check()
  await press(page, 'Add a cost')
  const box = costBox(page)
  const day = box.getByLabel('Day', { exact: true })
  const stays = async (message: string, focused: ReturnType<typeof box.getByLabel>, count: string) => {
    await expect(heading(page, 'Enter money and costs')).toBeVisible()
    await expect(box.getByText(message, { exact: true })).toBeVisible()
    await expect(focused).toBeFocused()
    await expect(focused).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText(count, { exact: true })).toBeVisible()
  }

  // Nothing chosen: the day and the way to pay. The row is closed first, so Review has to open it.
  await press(page, 'Close this cost')
  await expect(costBox(page)).toHaveCount(0)
  await press(page, 'Review my money picture')
  await stays('Choose the day, or choose No date yet.', day, '2 things to fix. Nothing is kept yet.')
  await expect(box.getByText('Choose how this can be paid.', { exact: true })).toBeVisible()
  await expect(box.getByRole('radiogroup', { name: 'Can be paid by' })).toHaveAttribute('aria-invalid', 'true')
  await a11y.check('enter/error')

  // No label: apply says so, and the label field takes focus.
  await day.selectOption({ label: 'Day 3, Thu Dec 3' })
  await box.getByRole('radio', { name: 'Cash only', exact: true }).check()
  await box.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill('20')
  await press(page, 'Review my money picture')
  await stays(
    'Write what this cost is.',
    box.getByLabel('What it is', { exact: true }),
    '1 thing to fix. Nothing is kept yet.',
  )
  await box.getByLabel('What it is', { exact: true }).fill('x'.repeat(60))
  await expect(box.getByLabel('What it is', { exact: true })).toHaveValue('x'.repeat(60))

  // A typed date: empty, then before Day 1.
  await day.selectOption({ label: 'A date after the plan ends' })
  await press(page, 'Review my money picture')
  await stays('Enter the date.', day, '1 thing to fix. Nothing is kept yet.')
  await box.getByLabel('Date', { exact: true }).fill('2026-11-30')
  await press(page, 'Review my money picture')
  await stays('This date is before Day 1. Choose Day 1 or later.', day, '1 thing to fix. Nothing is kept yet.')

  // Every day: no first day, then a last day before the first.
  await box.getByRole('radio', { name: 'Every day', exact: true }).check()
  await press(page, 'Review my money picture')
  await stays(
    'Choose the first day.',
    box.getByLabel('First day', { exact: true }),
    '1 thing to fix. Nothing is kept yet.',
  )
  await box.getByLabel('First day', { exact: true }).selectOption({ label: 'Day 10, Thu Dec 10' })
  await box.getByLabel('Last day', { exact: true }).selectOption({ label: 'Day 5, Sat Dec 5' })
  await press(page, 'Review my money picture')
  await stays(
    'The last day is before the first day.',
    box.getByLabel('Last day', { exact: true }),
    '1 thing to fix. Nothing is kept yet.',
  )
  await box.getByLabel('Last day', { exact: true }).selectOption({ label: 'Day 12, Sat Dec 12' })
  await review(page)
  // $100 less $20 on each of Day 10, 11 and 12
  await expect(endFigure(page)).toContainText('$40')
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
  await press(page, 'Review my money picture')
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
  await amountIn(page, 'Cash').fill('100')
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
  await review(page)
  await press(page, 'Change my money and costs')
  await setPlanEnd(page, '2026-12-14')
  // The cost's last day is not changed by typing the end date: Review refuses the shorter plan at the end date.
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  const message =
    'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.'
  await expect(page.getByText(message, { exact: true })).toBeVisible()
  await expect(endField(page)).toHaveAttribute('aria-invalid', 'true')
  await press(page, 'Change Fare')
  await costBox(page).getByLabel('Last day', { exact: true }).selectOption({ label: 'Day 12, Sat Dec 12' })
  // The saved cost still ends on Day 18, so the shorter plan is refused again and nothing is saved.
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Enter money and costs')).toBeVisible()
  await expect(page.getByText(message, { exact: true })).toBeVisible()
  // The ticket's path: save the new day with 21 days, then shorten.
  await setPlanEnd(page, '2026-12-21')
  await review(page)
  await press(page, 'Change my money and costs')
  await setPlanEnd(page, '2026-12-14')
  await review(page)
  await expect(page.getByText('Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14.', { exact: true })).toBeVisible()
  // $100 less $5 on each of Day 1 to Day 12
  await expect(endFigure(page)).toContainText('$40')
})

test.describe('at 360 pixels wide', () => {
  test.use({ viewport: { width: 360, height: 740 } })

  test('C11 Dana typed with the keyboard only, through the whole form', async ({ page, a11y }) => {
    a11y.notApplicable('C1 to C6 check the entry and picture screens')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await expect(heading(page, 'What do you need today?')).toBeVisible()
    // WebKit on macOS moves plain Tab between form fields only. Alt+Tab reaches buttons and links.
    const webkit = page.context().browser()?.browserType().name() === 'webkit'
    const key = webkit ? 'Alt+Tab' : 'Tab'
    const stop = () =>
      page.evaluate(() => {
        const element = document.activeElement
        if (element === null) return { name: '', ring: 0 }
        const named =
          element instanceof HTMLInputElement || element instanceof HTMLSelectElement
            ? (element.labels?.[0]?.textContent ?? '')
            : (element.getAttribute('aria-label') ?? element.textContent ?? '')
        const style = getComputedStyle(element)
        return {
          name: named.trim(),
          ring: style.outlineStyle === 'none' ? 0 : Number.parseFloat(style.outlineWidth),
        }
      })
    // Moves to the next stop that has this name and checks that every stop on the way shows a ring.
    const tabTo = async (label: string, nth = 0): Promise<void> => {
      let found = 0
      for (let step = 0; step < 80; step += 1) {
        await page.keyboard.press(key)
        const here = await stop()
        expect(here.ring, `ring on ${here.name}`).toBeGreaterThan(0)
        if (here.name === label) {
          if (found === nth) return
          found += 1
        }
      }
      throw new Error(`Tab never reached ${label}`)
    }
    const down = async (times: number): Promise<void> => {
      for (let step = 0; step < times; step += 1) await page.keyboard.press('ArrowDown')
    }

    await tabTo('Work on my money')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'A few questions first')).toBeFocused()
    await tabTo('Skip the questions and enter my money')
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Enter money and costs')).toBeFocused()

    // Balances. The first Tab from the top of the screen goes to Day 1, which already holds 2026-12-01.
    await tabTo('Amount in dollars')
    await page.keyboard.type('140')
    await tabTo('Amount in dollars')
    await page.keyboard.type('38')
    await tabTo('Available')
    await page.keyboard.press('Space')
    await expect(page.getByRole('radio', { name: 'Available', exact: true })).toBeChecked()

    // Expected pay, in the "Also add" fold of ticket 55, opened with the Enter key.
    await tabTo('Also add (optional): time I counted, pay I expect, cash I took out')
    await page.keyboard.press('Enter')
    await tabTo('Add pay I expect')
    await page.keyboard.press('Enter')
    // Adding the pay group puts focus on its first field, the kind (ticket 54, decision 13). Space chooses it, and How often
    // is the next stop.
    await expect(
      page.getByRole('radiogroup', { name: 'What kind of income', exact: true }).getByRole('radio').first(),
    ).toBeFocused()
    await page.keyboard.press('Space')
    await tabTo('Just once')
    await page.keyboard.press('Space')
    await tabTo('Day I expect it')
    await page.keyboard.type('Another')
    await tabTo('Date I expect it')
    await page.keyboard.type('12/15/2026')
    await tabTo("I don't know")
    await page.keyboard.press('Space')
    await tabTo('Day I can use it')
    await page.keyboard.press('End')
    await tabTo("I don't know", 1) // the confirmed group lands on its checked I don't know
    await page.keyboard.press('ArrowUp')
    await expect(
      page
        .getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
        .getByRole('radio', { name: 'No', exact: true }),
    ).toBeChecked()
    await expect(page.getByLabel('Date I expect it', { exact: true })).toHaveValue('2026-12-15')

    // One cost at a time. A radio group is one stop, and an arrow key moves inside it.
    const cost = async (spec: {
      label: string
      amount: string
      every?: boolean
      days: number
      permitted: number
      kind?: number
    }): Promise<void> => {
      await tabTo('Add a cost')
      await page.keyboard.press('Enter')
      await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
      await page.keyboard.type(spec.label)
      await tabTo('Amount in dollars')
      await page.keyboard.type(spec.amount)
      await tabTo("I don't know")
      if (spec.every === true) {
        await tabTo('One day')
        await down(1)
        await tabTo('First day')
        await page.keyboard.type(`Day ${spec.days},`)
      } else {
        await tabTo('One day')
        await tabTo('Day')
        await page.keyboard.type(`Day ${spec.days},`)
      }
      await tabTo('Cash only')
      if (spec.permitted === 0) await page.keyboard.press('Space')
      else await down(spec.permitted)
      if (spec.permitted === 2) {
        // Paid from stays at Not decided.
        await tabTo('Not decided')
      }
      await tabTo('Everyday (food, transport or contact)')
      if (spec.kind !== undefined) await down(spec.kind)
      await tabTo('Close this cost')
      await page.keyboard.press('Enter')
    }
    await cost({ label: 'Food', amount: '6', every: true, days: 1, permitted: 2 })
    await cost({ label: 'Bus', amount: '4', every: true, days: 1, permitted: 0 })
    await cost({ label: 'Contact', amount: '15', days: 1, permitted: 2 })
    await cost({ label: 'Family contribution', amount: '60', days: 5, permitted: 0, kind: 2 })

    await expect(costRows(page).nth(0).locator('p:not([hidden])')).toHaveText(FOOD_SHORT)
    await expect(
      costRows(page).nth(0).getByRole('button', { name: 'Change Food', exact: true }),
    ).toHaveAccessibleDescription(FOOD_WORDS)

    // Open the last row again with the keyboard, then walk Tab through the whole screen from the top. Every stop
    // has a ring, and the stops are exactly these.
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('What it is', { exact: true })).toBeFocused()
    await page.evaluate(() => {
      const top = document.querySelector('h1')
      if (top instanceof HTMLElement) top.focus()
    })
    const expected = [
      'Usable total $178 · 4 costsShow, Show assets so far',
      'What does Day 1 mean?',
      'Day 1: the day I counted this money',
      'What does plan end mean?',
      'When does this plan end?',
      "I'm not sure. Show me how long my money will last",
      'Amount in dollars',
      "I don't know",
      'Amount in dollars',
      "I don't know",
      'No card',
      'What does card access mean?',
      'Available',
      'Amount in dollars',
      "I don't know",
      'Count this money toward my plan',
      'Amount in dollars',
      "I don't know",
      'Count this money toward my plan',
      'Also add (optional): time I counted, pay I expect, cash I took out',
      'Time I counted it (optional)',
      'Pay from a job',
      'Just once',
      'Day I expect it',
      'Date I expect it',
      "I don't know", // the amount box is off while I don't know is ticked
      'Day I can use it',
      "I don't know",
      'No',
      'Remove expected pay',
      'Add pay I expect', // the list ends with its add button, up to six incomes
      'Add a withdrawal',
      'Change Food',
      'Remove Food',
      'Change Bus',
      'Remove Bus',
      'Change Contact',
      'Remove Contact',
      // The open row keeps its head, so its two buttons come before its fields (ticket 56, rows E20).
      'Change Family contribution',
      'Remove Family contribution',
      'What it is',
      'Amount in dollars',
      "I don't know",
      'One day',
      'Day',
      'What does can be paid by mean?',
      'Cash only',
      'Another bill',
      'Close this cost',
      'Add a cost',
      'Review my money picture',
      'Print a blank week sheet',
      'About and limits',
    ]
    const dates = new Set(['Day 1: the day I counted this money', 'When does this plan end?', 'Date I expect it'])
    const seen: string[] = []
    for (let presses = 0; presses < 80 && seen.at(-1) !== 'About and limits'; presses += 1) {
      await page.keyboard.press(key)
      const here = await stop()
      expect(here.ring, `ring on ${here.name}`).toBeGreaterThan(0)
      // A date box has one stop for each of its parts in Chromium. They count as one.
      if (dates.has(here.name) && seen.at(-1) === here.name) continue
      seen.push(here.name)
    }
    expect(seen).toEqual(expected)

    // The walk ended at the first link of the foot. Go back to the button with Shift+Tab, then press it.
    for (let step = 0; step < 2; step += 1) await page.keyboard.press(webkit ? 'Alt+Shift+Tab' : 'Shift+Tab')
    await expect(page.getByRole('button', { name: 'Review my money picture', exact: true })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(endFigure(page)).toContainText('−$37 short')
  })
})
