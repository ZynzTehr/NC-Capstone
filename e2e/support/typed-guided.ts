// e2e/support/typed-guided.ts
// Types the guided start through the screen, by role and name. The labels are the ones the screen shows and the closed
// list of e2e/accessibility-fixture.ts needs no new entry: an option is a button, a question is a radio group, a date is a
// date field, a day is a list.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { START_HEADING } from './a11y-states.ts'
import { dateControl, pickDate, pickOption, selectControl } from './entry-count.ts'
import { DAY_1, press } from './typed-dana.ts'
import { chooseHowOften } from './typed-income.ts'

export { DAY_1 }
type Locator = ReturnType<Page['locator']>
export const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
export const stepHeading = (page: Page, text: string) => page.getByRole('heading', { level: 2, name: text })
export const progress = (page: Page) => page.locator('main output').first()
/** The fields an option opens, named by the option. The first match: a money group inside it can share its name. */
export const panel = (page: Page, name: string): Locator => page.getByRole('group', { name, exact: true }).first()

const escape = (text: string): string => text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** The button of an option, whether or not it says it has answers. It is looked for in main, so the top bar's Food tab
 *  is not taken for the Food option. */
export const option = (page: Page, label: string): Locator =>
  page
    .locator('main')
    .getByRole('button', { name: new RegExp(`^${escape(label)}(\\s*has answers)?(\\s*Needs a change)?$`) })
/** Presses an option open. Pressing the one that is open would close it, so it is pressed only when it is closed. */
export async function openOption(page: Page, label: string): Promise<void> {
  if ((await option(page, label).getAttribute('aria-expanded')) !== 'true') await option(page, label).click()
  await expect(option(page, label)).toHaveAttribute('aria-expanded', 'true')
}
/** The fields of one item of Add another income, named by its legend: `Income` when it is the only one, and
 *  `Income, 2 of 3` for the second of three. The legends change with the count, so add every item before filling any. */
export const incomeItem = (page: Page, place = 1, of = 1): Locator =>
  page.getByRole('group', { name: of === 1 ? 'Income' : `Income, ${place} of ${of}`, exact: true })
/** The money box inside an open panel, by the legend of its group. */
export const amount = (page: Page, legend: string): Locator =>
  page.getByRole('textbox', { name: `${legend}: Amount in dollars`, exact: true })

export async function setClock(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.addInitScript(() => {
    Reflect.set(window, 'printCalls', 0)
    window.print = () => {
      Reflect.set(window, 'printCalls', Number(Reflect.get(window, 'printCalls')) + 1)
    }
  })
}

/** Start with the clock of Day 1, then the guided start's first step. */
export async function openGuided(page: Page): Promise<void> {
  await setClock(page)
  await page.goto('/')
  await expect(heading(page, START_HEADING)).toBeVisible()
  await press(page, 'Where do I start?')
  await press(page, 'Walk through step by step')
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 1 of 6')
}

export const next = (page: Page) => press(page, 'Next')
export const back = (page: Page) => press(page, 'Back')

/** The first option of each of steps 2 to 5, which takes focus when a step opens by Next or Back, by the step's heading. */
export const FIRST_OPTION: Record<string, string> = {
  'What I have': 'Release card',
  'Everyday costs': 'Food',
  'Payments I owe': 'Rent or housing',
  Income: 'Pay from a job',
}

/** A step has opened by Next or Back: its heading is on the page, and focus is on its first option (steps 2 to 5) or on
 *  its heading (steps 1 and 6). */
export async function arrived(page: Page, title: string): Promise<void> {
  await expect(stepHeading(page, title)).toBeVisible()
  const first = FIRST_OPTION[title]
  if (first === undefined) await expect(stepHeading(page, title)).toBeFocused()
  else await expect(option(page, first)).toBeFocused()
}

const STEP_TITLES = ['A few questions first', 'What I have', 'Everyday costs', 'Payments I owe', 'Income']

/** Presses Next from step 1 to the step with this heading. Each step on the way is waited for before the press that leaves it,
 *  because a press that lands while the step before it is still arriving can be lost (seen about once in 40 runs in WebKit). */
export async function toStep(page: Page, n: number, title: string): Promise<void> {
  for (let at = 1; at < n; at += 1) {
    await next(page)
    const passing = STEP_TITLES[at]
    if (at < n - 1 && passing !== undefined) await arrived(page, passing)
  }
  await arrived(page, title)
}

/** Types an amount into the money box of an open panel. */
export async function typeAmount(page: Page, legend: string, value: string): Promise<void> {
  await amount(page, legend).fill(value)
}

/** The fields of a cost, a fee or an added item, inside `scope`. `often` is the option of How often. */
export async function fillCost(
  scope: Locator,
  spec: {
    name?: string
    amount?: string
    unknown?: boolean
    often?: string
    first?: string
    date?: string
    dateUnknown?: boolean
    way?: string
  },
): Promise<void> {
  if (spec.name !== undefined) await scope.getByLabel('What it is', { exact: true }).fill(spec.name)
  if (spec.unknown === true) await scope.getByRole('checkbox', { name: /I don't know$/ }).check()
  else if (spec.amount !== undefined) await scope.getByLabel('Amount in dollars').fill(spec.amount)
  if (spec.often !== undefined) {
    await scope
      .getByRole('radiogroup', { name: 'How often', exact: true })
      .getByRole('radio', { name: spec.often, exact: true })
      .check()
  }
  if (spec.first !== undefined) await pickOption(selectControl(scope, 'First day'), spec.first)
  if (spec.date !== undefined) {
    await pickDate(dateControl(scope, spec.often === 'Every month' ? 'First due date' : 'Date'), spec.date)
  }
  if (spec.dateUnknown === true) await scope.getByRole('checkbox', { name: "I don't know the date" }).check()
  if (spec.way !== undefined) {
    await scope
      .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
      .getByRole('radio', { name: spec.way, exact: true })
      .check()
  }
}

/** The fields of a bill inside `scope`. `repeats` is the option of How often. */
export async function fillBill(
  scope: Locator,
  spec: {
    name?: string
    amount?: string
    unknown?: boolean
    due?: string
    dueUnknown?: boolean
    repeats?: string
    way?: string
  },
): Promise<void> {
  if (spec.name !== undefined) await scope.getByLabel('What it is', { exact: true }).fill(spec.name)
  if (spec.unknown === true) await scope.getByRole('checkbox', { name: /I don't know$/ }).check()
  else if (spec.amount !== undefined) await scope.getByLabel('Amount in dollars').fill(spec.amount)
  if (spec.due !== undefined) await pickDate(dateControl(scope, 'Due date'), spec.due)
  if (spec.dueUnknown === true) await scope.getByRole('checkbox', { name: "I don't know the date" }).check()
  if (spec.repeats !== undefined) {
    await scope
      .getByRole('radiogroup', { name: 'How often', exact: true })
      .getByRole('radio', { name: spec.repeats, exact: true })
      .check()
  }
  if (spec.way !== undefined) {
    await scope
      .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
      .getByRole('radio', { name: spec.way, exact: true })
      .check()
  }
}

/** Fills the Pay I expect fields an open income panel holds. */
export async function fillIncome(
  scope: Locator,
  spec: { expected?: string; amount?: string; usable?: string; how?: string; often?: string },
): Promise<void> {
  // Every income now answers How often (ticket 54, decision 19): a journey that says nothing chooses Just once.
  await chooseHowOften(scope, spec.often ?? 'Just once')
  if (spec.expected !== undefined) await pickOption(selectControl(scope, 'Day I expect it'), spec.expected)
  if (spec.amount !== undefined)
    await scope
      .getByRole('group', { name: /^Amount( each payment)?$/ })
      .getByLabel('Amount in dollars')
      .fill(spec.amount)
  if (spec.usable !== undefined) await pickOption(selectControl(scope, 'Day I can use it'), spec.usable)
  if (spec.how !== undefined) {
    await scope
      .getByRole('radiogroup', { name: 'How it will be paid', exact: true })
      .getByRole('radio', { name: spec.how, exact: true })
      .check()
  }
}

/** Fills one item of Add another income inside `scope`: What kind of income first, then the fields of an income box. */
export async function fillIncomeItem(
  scope: Locator,
  spec: { kind: string; expected?: string; amount?: string; usable?: string; how?: string; often?: string },
): Promise<void> {
  await scope
    .getByRole('radiogroup', { name: 'What kind of income', exact: true })
    .getByRole('radio', { name: spec.kind, exact: true })
    .check()
  await fillIncome(scope, spec)
}

/** The Dana-like answers of row QB1, up to step 6. Cash $40, a release card of $140 that is available, Food $6 and Bus or
 *  transport $4 every day from Day 1. */
export async function answerDanaLike(page: Page): Promise<void> {
  await next(page)
  await arrived(page, 'What I have')
  await openOption(page, 'Release card')
  await typeAmount(page, 'Money on my release card', '140')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Available', exact: true })
    .check()
  await openOption(page, 'Cash')
  await typeAmount(page, 'Cash', '40')
  await next(page)
  await arrived(page, 'Everyday costs')
  await openOption(page, 'Food')
  await fillCost(panel(page, 'Food'), { amount: '6', often: 'Every day', first: DAY_1, way: 'Cash or card' })
  await openOption(page, 'Bus or transport')
  await fillCost(panel(page, 'Bus or transport'), {
    amount: '4',
    often: 'Every day',
    first: DAY_1,
    way: 'Cash only',
  })
  await next(page)
  await arrived(page, 'Payments I owe')
  await next(page)
  await arrived(page, 'Income')
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
}
