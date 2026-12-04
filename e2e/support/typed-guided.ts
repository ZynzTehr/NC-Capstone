// e2e/support/typed-guided.ts
// Types the guided start through the screen, by role and name. The labels are the ones the screen shows and the closed
// list of e2e/accessibility-fixture.ts needs no new entry: a box is a checkbox, a question is a radio group, a day is a list.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { DAY_1, press } from './typed-dana.ts'

export { DAY_1 }
export const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })
export const stepHeading = (page: Page, text: string) => page.getByRole('heading', { level: 2, name: text })
export const progress = (page: Page) => page.locator('main output').first()
export const group = (page: Page, name: string) => page.getByRole('group', { name, exact: true })
export const box = (page: Page, label: string) => page.getByRole('checkbox', { name: label, exact: true })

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
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Work on my money')
  await expect(heading(page, 'A few questions first')).toBeFocused()
  await expect(progress(page)).toHaveText('Step 1 of 6')
}

export const next = (page: Page) => press(page, 'Next')
export const back = (page: Page) => press(page, 'Back')

/** Presses Next from step 1 to the step with this heading. */
export async function toStep(page: Page, n: number, title: string): Promise<void> {
  for (let at = 1; at < n; at += 1) await next(page)
  await expect(stepHeading(page, title)).toBeFocused()
}

/** Types an amount into the money box of a group: the group of a box's own legend, or the legend of the field. */
export async function typeAmount(page: Page, legend: string, value: string): Promise<void> {
  await group(page, legend).getByLabel('Amount in dollars').fill(value)
}

/** Fills the cost fields a chosen box opens. `way` is the option of "Can be paid by". */
export async function fillCost(
  page: Page,
  legend: string,
  spec: { amount?: string; unknown?: boolean; when?: string; day?: string; first?: string; way?: string },
): Promise<void> {
  const fields = group(page, legend)
  const money = fields.getByRole('group', { name: /^Amount( each day)?$/ })
  if (spec.unknown === true) await money.getByRole('checkbox', { name: "I don't know" }).check()
  else if (spec.amount !== undefined) await money.getByLabel('Amount in dollars').fill(spec.amount)
  if (spec.when !== undefined) {
    await fields
      .getByRole('radiogroup', { name: 'When', exact: true })
      .getByRole('radio', { name: spec.when, exact: true })
      .check()
  }
  if (spec.day !== undefined) await fields.getByLabel('Day', { exact: true }).selectOption({ label: spec.day })
  if (spec.first !== undefined)
    await fields.getByLabel('First day', { exact: true }).selectOption({ label: spec.first })
  if (spec.way !== undefined) {
    await fields
      .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
      .getByRole('radio', { name: spec.way, exact: true })
      .check()
  }
}

/** Fills the Pay I expect fields a chosen income box opens. */
export async function fillIncome(
  page: Page,
  legend: string,
  spec: { expected?: string; amount?: string; usable?: string; how?: string },
): Promise<void> {
  const fields = group(page, legend)
  if (spec.expected !== undefined)
    await fields.getByLabel('Day I expect it', { exact: true }).selectOption({ label: spec.expected })
  if (spec.amount !== undefined)
    await fields.getByRole('group', { name: 'Amount', exact: true }).getByLabel('Amount in dollars').fill(spec.amount)
  if (spec.usable !== undefined)
    await fields.getByLabel('Day I can use it', { exact: true }).selectOption({ label: spec.usable })
  if (spec.how !== undefined) {
    await fields
      .getByRole('radiogroup', { name: 'How it will be paid', exact: true })
      .getByRole('radio', { name: spec.how, exact: true })
      .check()
  }
}

/** The Dana-like answers of row GB1, up to step 6. Cash $40, a release card of $140 that is available, Food $6 and Bus or
 *  transport $4 every day from Day 1. */
export async function answerDanaLike(page: Page): Promise<void> {
  await next(page)
  await expect(stepHeading(page, 'What I have')).toBeFocused()
  await box(page, 'Cash').check()
  await typeAmount(page, 'Cash', '40')
  await box(page, 'Release card').check()
  await typeAmount(page, 'Money on my release card', '140')
  await page
    .getByRole('radiogroup', { name: 'Card access', exact: true })
    .getByRole('radio', { name: 'Available', exact: true })
    .check()
  await next(page)
  await expect(stepHeading(page, 'Everyday costs')).toBeFocused()
  await box(page, 'Food').check()
  await fillCost(page, 'Food', { amount: '6', when: 'Every day', first: DAY_1, way: 'Cash or card' })
  await box(page, 'Bus or transport').check()
  await fillCost(page, 'Bus or transport', { amount: '4', when: 'Every day', first: DAY_1, way: 'Cash only' })
  await next(page)
  await expect(stepHeading(page, 'Payments I owe')).toBeFocused()
  await next(page)
  await expect(stepHeading(page, 'Income')).toBeFocused()
  await next(page)
  await expect(stepHeading(page, 'Ready to check')).toBeFocused()
}
