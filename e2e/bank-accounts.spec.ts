// e2e/bank-accounts.spec.ts
// Browser suite bank-accounts: rows KB1 to KB10 of ticket 46, at 360 by 740 under the privacy guard and the accessibility
// fixture, with the clock fixed at 2026-12-01 noon. The accessibility labels come from the closed list of
// e2e/support/a11y-table.ts: Enter, the guided start and Update from today are checked as `filled`.
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'
import { entryCounter, type EntryCounter } from './support/entry-count.ts'
import { tabTo } from './support/keyboard.ts'
import { openEnter } from './support/open-enter.ts'
import { openContinue, returnLinesOf, typeReturn, type ReturnSpec } from './support/typed-continue.ts'
import { DAY_1, addCost, amountIn, press, typeBalances } from './support/typed-dana.ts'
import {
  fillCost,
  next,
  openGuided,
  openOption,
  option,
  panel,
  stepHeading,
  typeAmount,
} from './support/typed-guided.ts'
import { count, openUpdate, pressUpdate } from './support/update-dana.ts'

test.use({ viewport: { width: 360, height: 740 } })

const COUNT = 'Count this money toward my plan'
const FIXED_CLOCK = new Date('2026-12-01T12:00:00')
const GREEN = 'rgb(31, 107, 74)'
const NOT_COUNTED_NOTE = 'Not counted. This money is listed and is in no figure.'
const COST_NOTE = 'Bank money is not counted, so it cannot pay this yet.'
const UNRESOLVED_FOOD = 'Food: set to bank, and no bank money is counted.'
const HEX16 = /^[0-9a-f]{16}$/

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
const tick = (page: Page, account: 'checking' | 'savings') =>
  page.getByRole('checkbox', { name: `${COUNT}, ${account}`, exact: true })
const usable = (page: Page) => page.getByText('Usable total', { exact: true }).locator('..')
const rowOf = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('..')
const unresolvedHeading = (page: Page) => page.getByRole('heading', { level: 2, name: 'Payment method unresolved' })

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FIXED_CLOCK)
  await page.addInitScript(() => {
    window.print = () => undefined
  })
})

async function openStart(page: Page): Promise<void> {
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
}

type Account = { amount: string; counted: boolean }
/** Types the two accounts on Enter, Continue or Update. An amount of `unknown` ticks I don't know. */
async function typeBank(page: Page, c: EntryCounter, bank: { checking?: Account; savings?: Account }): Promise<void> {
  for (const account of ['checking', 'savings'] as const) {
    const typed = bank[account]
    if (typed === undefined) continue
    const legend = account === 'checking' ? 'Checking' : 'Savings'
    if (typed.amount === 'unknown') {
      await c.check(
        page.getByRole('group', { name: legend, exact: true }).getByRole('checkbox', { name: "I don't know" }),
      )
    } else await c.fill(amountIn(page, legend), typed.amount)
    if (typed.counted) await c.check(tick(page, account))
  }
}

const FOOD_BANK = { label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Bank only' } as const

/** Enter with cash $40, no card, the accounts given and Food $10 every day set to Bank only, reviewed. */
async function reviewed(page: Page, bank: { checking?: Account; savings?: Account }): Promise<void> {
  await openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '40', null)
  await typeBank(page, c, bank)
  await addCost(page, c, FOOD_BANK)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

test('KB1 the guided start takes both accounts, counts one, and the picture lists them', async ({ page, a11y }) => {
  a11y.notApplicable('KB8 checks the guided start with a bank account')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Bank account')
  await typeAmount(page, 'Checking', '200')
  await tick(page, 'checking').check()
  await typeAmount(page, 'Savings', '500')
  await expect(page.getByText(NOT_COUNTED_NOTE, { exact: true })).toHaveCount(1)
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '10', often: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await next(page)
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
  const lines = page.getByRole('listitem')
  await expect(lines.filter({ hasText: /^Checking: \$200, counted$/ })).toHaveCount(1)
  await expect(lines.filter({ hasText: /^Savings: \$500, not counted$/ })).toHaveCount(1)
  await press(page, 'See my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(usable(page)).toContainText('$240')
  await expect(page.getByText('Checking: $200, counted', { exact: true })).toBeVisible()
  await expect(page.getByText('Savings: $500, not counted', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Cash, card and bank' })).toBeVisible()
  await expect(rowOf(page, 'Bank at the end of Day 14, Mon Dec 14')).toContainText('$200')
  await expect(rowOf(page, 'Cash runs short first: Day 5, Sat Dec 5')).toBeVisible()
})

test('KB2 the Bank account option is green with has answers, and Remove Bank account clears it', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('KB8 checks the guided start with a bank account')
  await openGuided(page)
  await next(page)
  await expect(option(page, 'Bank account')).toHaveAccessibleName('Bank account')
  await openOption(page, 'Bank account')
  await tick(page, 'checking').check()
  await expect(option(page, 'Bank account')).toHaveAccessibleName('Bank account')
  await typeAmount(page, 'Checking', '200')
  await openOption(page, 'Cash')
  await expect(option(page, 'Bank account')).toHaveAccessibleName('Bank account has answers')
  const fill = (label: string) => option(page, label).evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(await fill('Bank account')).toBe(GREEN)
  await openOption(page, 'Bank account')
  await page.getByRole('button', { name: 'Remove Bank account', exact: true }).click()
  await expect(option(page, 'Bank account')).toBeFocused()
  await expect(option(page, 'Bank account')).toHaveAccessibleName('Bank account')
  await openOption(page, 'Bank account')
  await expect(page.getByRole('textbox', { name: 'Checking: Amount in dollars', exact: true })).toHaveValue('')
  await expect(tick(page, 'checking')).not.toBeChecked()
})

test('KB3 a cost set to Bank only is paid from counted checking', async ({ page, a11y }) => {
  a11y.notApplicable('KB8 checks Enter with a bank account')
  await reviewed(page, { checking: { amount: '200', counted: true } })
  await expect(rowOf(page, 'Bank at the end of Day 14, Mon Dec 14')).toContainText('$60')
  await expect(unresolvedHeading(page)).toHaveCount(0)
  await expect(usable(page)).toContainText('$240')
})

test('KB4 with the tick off the cost stays unresolved and the usable total is cash only', async ({ page, a11y }) => {
  a11y.notApplicable('KB8 checks Enter with a bank account')
  await openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '40', null)
  await typeBank(page, c, { checking: { amount: '200', counted: false } })
  await expect(page.getByText(NOT_COUNTED_NOTE, { exact: true })).toBeVisible()
  await addCost(page, c, FOOD_BANK)
  await expect(page.getByText(COST_NOTE, { exact: true })).toBeVisible()
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(usable(page)).toContainText('$40')
  await expect(usable(page)).not.toContainText('$240')
  await expect(unresolvedHeading(page)).toBeVisible()
  await expect(page.getByText(UNRESOLVED_FOOD, { exact: true })).toBeVisible()
  await expect(page.getByText('Checking: $200, not counted', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Cash and card' })).toBeVisible()
})

test('KB5 a counted account marked I do not know leaves the total partial and says so', async ({ page, a11y }) => {
  a11y.notApplicable('KB8 checks Enter with a bank account')
  await reviewed(page, { checking: { amount: 'unknown', counted: true } })
  await expect(usable(page)).toContainText('†')
  await expect(page.getByText('† does not include: the checking amount').first()).toBeVisible()
  await expect(page.getByText("Checking: I don't know, counted", { exact: true })).toBeVisible()
})

test('KB6 the printed lines of a bank session continue to the same figures and the same Check line', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('KB8 and the paper suites check these screens')
  page.on('dialog', (dialog) => {
    void dialog.accept()
  })
  await reviewed(page, {
    checking: { amount: '200', counted: true },
    savings: { amount: '500', counted: false },
  })
  const openPreview = async (): Promise<void> => {
    await press(page, 'My week sheet')
    await expect(heading(page, 'My week sheet')).toBeFocused()
    await press(page, 'Preview and print')
    await expect(page.locator('[data-sheet-strip]')).toBeVisible()
  }
  const checkLine = () =>
    page.locator('[data-sheet-section]').getByText(/^End of plan, Day \d+, .*First short day: .*\.$/)
  await openPreview()
  const printed = await returnLinesOf(page)
  expect(printed.slice(8).map((line) => `${line.number} ${line.label}`)).toEqual([
    '9 Food',
    '10 Checking',
    '11 Savings',
  ])
  expect(printed[9]?.value).toBe('$200, counted')
  expect(printed[10]?.value).toBe('$500, not counted')
  expect(printed[8]?.value).toContain('Can be paid by: Bank only')
  expect(printed[8]?.value).toContain('Paid from: Bank')
  const checkBefore = await checkLine().innerText()
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await openContinue(page)
  const spec: ReturnSpec = {
    start: '2026-12-01',
    countedOn: DAY_1,
    cash: '40',
    card: 'none',
    bank: { checking: { amount: '200', counted: true }, savings: { amount: '500', counted: false } },
    costs: [{ label: 'Food', amount: '10', when: 'Every day', first: DAY_1, permitted: 'Bank only' }],
  }
  await typeReturn(page, entryCounter(), spec)
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await press(page, 'Show my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(rowOf(page, 'Bank at the end of Day 14, Mon Dec 14')).toContainText('$60')
  await openPreview()
  expect(await returnLinesOf(page)).toEqual(printed)
  expect(await checkLine().innerText()).toBe(checkBefore)
})

const CHECKING_SEED = '731.19'
const SAVINGS_SEED = '268.43'

async function seedsOnPage(page: Page): Promise<string[]> {
  return page.evaluate(
    ([a, b]) => {
      const values = [...document.querySelectorAll('input, textarea, select')].map((element) =>
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
          ? element.value
          : '',
      )
      const text = [document.body.innerText, document.title, ...values].join('\n')
      return [a, b].filter((seed): seed is string => seed !== undefined && text.includes(seed))
    },
    [CHECKING_SEED, SAVINGS_SEED],
  )
}

async function expectQuiet(page: Page, watch: { problems(): Promise<string[]> }, origin: string): Promise<void> {
  expect(await watch.problems()).toEqual([])
  expect(page.url()).toBe(origin)
  const state = await page.evaluate(() => history.state as unknown)
  expect(state).toEqual({ app: true, screen: expect.any(String), load: expect.stringMatching(HEX16) })
}

test('KB7 the bank amounts and the choice live in memory only, through Enter, the guided start, Update and Continue', async ({
  page,
  a11y,
  guard,
  baseURL,
}) => {
  a11y.notApplicable('KB8 checks these screens')
  const origin = `${new URL(baseURL ?? 'http://127.0.0.1:4173').origin}/`
  // The guided start.
  await openGuided(page)
  await next(page)
  await openOption(page, 'Bank account')
  await typeAmount(page, 'Checking', CHECKING_SEED)
  await tick(page, 'checking').check()
  await typeAmount(page, 'Savings', SAVINGS_SEED)
  await expectQuiet(page, guard, origin)
  expect(await seedsOnPage(page)).toEqual([CHECKING_SEED, SAVINGS_SEED])
  // Enter, then Update from today.
  await press(page, 'Back')
  await press(page, 'Skip to entering my money')
  await expect(heading(page, 'Enter money and costs')).toBeFocused()
  const c = entryCounter()
  await typeBalances(page, c, '40', null)
  await typeBank(page, c, {
    checking: { amount: CHECKING_SEED, counted: true },
    savings: { amount: SAVINGS_SEED, counted: false },
  })
  await expectQuiet(page, guard, origin)
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await expect(page.getByText(`Checking: $${CHECKING_SEED}, counted`, { exact: true })).toBeVisible()
  await expectQuiet(page, guard, origin)
  await openUpdate(page, '2026-12-03')
  await count(page, { cash: '40', card: null, access: null })
  await amountIn(page, 'Checking').fill(CHECKING_SEED)
  await amountIn(page, 'Savings').fill(SAVINGS_SEED)
  await expectQuiet(page, guard, origin)
  await pressUpdate(page)
  await expectQuiet(page, guard, origin)
  // Clear my work drops the amounts and the choice.
  await page.getByRole('contentinfo').getByRole('button', { name: 'Clear my work', exact: true }).click()
  await press(page, 'Clear my work now')
  await expect(heading(page, 'No work is held on this page')).toBeFocused()
  expect(await seedsOnPage(page)).toEqual([])
  await press(page, 'Back to start')
  await openEnter(page)
  await expect(amountIn(page, 'Checking')).toHaveValue('')
  await expect(amountIn(page, 'Savings')).toHaveValue('')
  await expect(tick(page, 'checking')).not.toBeChecked()
  expect(await seedsOnPage(page)).toEqual([])
  await expectQuiet(page, guard, origin)
  // Continue my work, on a fresh load.
  await page.goto('/')
  await openContinue(page)
  await typeReturn(page, entryCounter(), {
    start: '2026-12-01',
    countedOn: DAY_1,
    cash: '40',
    card: 'none',
    bank: { checking: { amount: CHECKING_SEED, counted: true }, savings: { amount: SAVINGS_SEED, counted: false } },
    costs: [],
  })
  await expectQuiet(page, guard, origin)
  await press(page, 'Rebuild my figures')
  await expect(page.getByRole('heading', { level: 2, name: 'What my sheet rebuilds to' })).toBeFocused()
  await expectQuiet(page, guard, origin)
})

test('KB8 axe finds nothing on Enter, the guided start and Update with a bank account', async ({ page, a11y }) => {
  page.on('dialog', (dialog) => {
    void dialog.accept()
  })
  await openStart(page)
  await openEnter(page)
  const c = entryCounter()
  await typeBalances(page, c, '40', null)
  await typeBank(page, c, { checking: { amount: '200', counted: true }, savings: { amount: '500', counted: false } })
  await addCost(page, c, FOOD_BANK)
  await a11y.check('enter/filled')
  await press(page, 'Review my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
  await openUpdate(page, '2026-12-03')
  await count(page, { cash: '40', card: null, access: null })
  // A stored account must be re-counted on Update, so the N4 blank hint is not shown there.
  await expect(page.getByText('Leave this blank if I have no checking account.')).toHaveCount(0)
  await amountIn(page, 'Checking').fill('150')
  await tick(page, 'checking').check()
  await a11y.check('update/filled')
  await page.goto('/')
  await openGuided(page)
  await next(page)
  await openOption(page, 'Bank account')
  await typeAmount(page, 'Checking', '200')
  await tick(page, 'checking').check()
  await typeAmount(page, 'Savings', '500')
  await a11y.check('guided/filled')
})

test('KB9 the keyboard reaches both amounts and both ticks in page order, each ring visible, no sideways scroll', async ({
  page,
  a11y,
}) => {
  await openStart(page)
  await openEnter(page)
  await amountIn(page, 'Checking').focus()
  const order = [
    ['Amount in dollars', 'Checking'],
    ["I don't know", 'Checking'],
    [COUNT, undefined],
    ['Amount in dollars', 'Savings'],
    ["I don't know", 'Savings'],
    [COUNT, undefined],
  ] as const
  for (const [name, group] of order.slice(1)) {
    const stops = await tabTo(page, name, group === undefined ? {} : { group })
    expect(stops.at(-1)?.ring).toBe(true)
  }
  await page.keyboard.press('Space')
  await expect(tick(page, 'savings')).toBeChecked()
  await page.keyboard.press('Space')
  await expect(tick(page, 'savings')).not.toBeChecked()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  const names = await page
    .getByRole('checkbox', { name: new RegExp(`^${COUNT}`) })
    .evaluateAll((boxes) =>
      boxes.map((box) => box.getAttribute('aria-label') ?? box.closest('label')?.textContent ?? ''),
    )
  expect(names).toEqual([`${COUNT}, checking`, `${COUNT}, savings`])
  await a11y.check('enter/filled')
})

test('KB10 the fictional examples show no bank account and their pockets heading is as it was', async ({
  page,
  a11y,
}) => {
  a11y.notApplicable('the accessibility suite checks the examples')
  for (const who of ["Dana's example", "Renee's example"]) {
    await openStart(page)
    await press(page, 'Try a fictional example')
    await press(page, `Load ${who}`)
    await expect(heading(page, 'Will my money last?')).toBeFocused()
    await expect(page.getByRole('heading', { level: 2, name: 'Cash and card' })).toBeVisible()
    await expect(page.getByText('Checking', { exact: false })).toHaveCount(0)
    await expect(page.getByText('Savings', { exact: false })).toHaveCount(0)
  }
})
