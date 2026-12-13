// e2e/support/typed-dana.ts
// Types a person's money and costs through the entry screen, by role and name. Shared by the suites that need typed input.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { dateControl, selectControl, type EntryCounter } from './entry-count.ts'
import { chooseIncomeKind } from './typed-income.ts'

export const DAY_1 = 'Day 1, Tue Dec 1'
export const press = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true }).click()
export const costBox = (page: Page) => page.getByRole('group', { name: /^Cost(, \d+ of \d+)?$/ })
export const amountIn = (page: Page, legend: string) =>
  page.getByRole('group', { name: legend, exact: true }).getByLabel('Amount in dollars')

/** Ensures an Enter checklist section (#chk-cash, #chk-card, #chk-bills, #chk-pay, etc.) is checked when present. */
export async function ensureCheck(page: Page, id: string): Promise<void> {
  const box = page.locator(`#${id}`)
  if ((await box.count()) > 0 && !(await box.isChecked())) await box.check({ force: true })
}

export type CostSpec = {
  label: string
  amount: string // dollars, or 'unknown' to tick I don't know
  when?: 'Every day' | 'Every month' | 'No date yet' // left out means One day
  day?: string // the option of the Day list
  after?: string // a typed date after the plan ends
  first?: string
  last?: string
  due?: string // the First due date of Every month, 'YYYY-MM-DD'
  dueLast?: string // the Last due date of Every month
  dueDay?: string // Continue only: the Day of the month on my sheet, for a first due date that is a clamped one
  permitted: string
  from?: 'Cash' | 'Card'
  kind?: string
  issuer?: string // the option of Who the bill is from, for kind Credit card minimum
}

export const DANA_COSTS: CostSpec[] = [
  { label: 'Food', amount: '6', when: 'Every day', first: DAY_1, permitted: 'Cash or card' },
  { label: 'Bus', amount: '4', when: 'Every day', first: DAY_1, permitted: 'Cash only' },
  { label: 'Contact', amount: '15', day: DAY_1, permitted: 'Cash or card' },
  {
    label: 'Family contribution',
    amount: '60',
    day: 'Day 5, Sat Dec 5',
    permitted: 'Cash only',
  },
]

export async function typeBalances(page: Page, c: EntryCounter, cash: string, card: string | null): Promise<void> {
  await ensureCheck(page, 'chk-cash')
  await c.fill(amountIn(page, 'Cash'), cash)
  await ensureCheck(page, 'chk-card')
  if (card === null) await c.check(page.getByRole('checkbox', { name: 'No card', exact: true }))
  else {
    await c.fill(amountIn(page, 'Money on my release card'), card)
    await c.check(page.getByRole('radio', { name: 'Available', exact: true }))
  }
}

export async function typePay(page: Page, c: EntryCounter, date = '2026-12-15'): Promise<void> {
  await ensureCheck(page, 'chk-pay')
  const addPayBtn = page.getByRole('button', { name: 'Add pay I expect', exact: true })
  if ((await addPayBtn.count()) > 0) {
    await addPayBtn.click()
    const pay = page.getByRole('group', { name: 'Pay I expect', exact: true })
    await chooseIncomeKind(pay, 'Pay from a job', 'Just once', c)
    await c.select(selectControl(page, 'Day I expect it'), 'Another date')
    await c.fill(dateControl(page, 'Date I expect it'), date)
    await c.check(
      pay.getByRole('group', { name: 'Amount', exact: true }).getByRole('checkbox', { name: "I don't know" }),
    )
    await c.select(selectControl(page, 'Day I can use it'), "I don't know")
    await c.check(
      page
        .getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
        .getByRole('radio', { name: 'No', exact: true }),
    )
    return
  }
  // Third-build Enter opens AddPayDialog when adding the first expected pay, then renders PaySection inline.
  await page.getByRole('button', { name: '+ Add expected pay', exact: true }).click()
  const dlg = page.getByRole('dialog', { name: 'Add expected pay', exact: true })
  await c.fill(dateControl(dlg, 'Pay expected on'), date)
  await dlg.getByRole('button', { name: 'Add expected pay', exact: true }).click()
  await c.check(
    page
      .getByRole('radiogroup', { name: 'Has the employer confirmed it?', exact: true })
      .getByRole('radio', { name: 'No', exact: true }),
  )
}

/** Adds one cost through the screen. The row it opens is the one filled, and it stays open. */
export async function addCost(page: Page, c: EntryCounter, spec: CostSpec): Promise<void> {
  await ensureCheck(page, 'chk-bills')
  await press(page, 'Add a cost')
  const box = costBox(page)
  await expect(box.getByLabel('What it is', { exact: true })).toBeFocused()
  await c.fill(box.getByLabel('What it is', { exact: true }), spec.label)
  const money = box.getByRole('group', { name: /^Amount( each (day|month))?$/ })
  if (spec.amount === 'unknown') await c.check(money.getByRole('checkbox', { name: "I don't know" }))
  else await c.fill(money.getByLabel('Amount in dollars'), spec.amount)
  if (spec.when !== undefined) {
    await c.check(box.getByRole('radiogroup', { name: 'When', exact: true }).getByRole('radio', { name: spec.when }))
  }
  if (spec.day !== undefined) await c.select(selectControl(box, 'Day'), spec.day)
  if (spec.after !== undefined) {
    await c.select(selectControl(box, 'Day'), 'A date after the plan ends')
    await c.fill(dateControl(box, 'Date'), spec.after)
  }
  if (spec.first !== undefined) await c.select(selectControl(box, 'First day'), spec.first)
  if (spec.last !== undefined) await c.select(selectControl(box, 'Last day'), spec.last)
  if (spec.due !== undefined) await c.fill(dateControl(box, 'First due date'), spec.due)
  if (spec.dueLast !== undefined) await c.fill(dateControl(box, 'Last due date'), spec.dueLast)
  if (spec.dueDay !== undefined)
    await c.fill(box.getByLabel('Day of the month on my sheet', { exact: true }), spec.dueDay)
  await c.check(
    box
      .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
      .getByRole('radio', { name: spec.permitted, exact: true }),
  )
  if (spec.from !== undefined) {
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Paid from', exact: true })
        .getByRole('radio', { name: spec.from, exact: true }),
    )
  }
  if (spec.kind !== undefined) {
    await c.check(
      box
        .getByRole('radiogroup', { name: 'What kind of cost', exact: true })
        .getByRole('radio', { name: spec.kind, exact: true }),
    )
  }
  if (spec.issuer !== undefined) {
    await c.check(
      box
        .getByRole('radiogroup', { name: 'Who the bill is from', exact: true })
        .getByRole('radio', { name: spec.issuer, exact: true }),
    )
  }
}

export async function typeDana(
  page: Page,
  c: EntryCounter,
  over?: { cash: string; card: string; from: boolean },
): Promise<void> {
  await typeBalances(page, c, over?.cash ?? '140', over?.card ?? '38')
  if (over === undefined) await typePay(page, c)
  for (const spec of DANA_COSTS) {
    const fromCard = over?.from === true && (spec.label === 'Food' || spec.label === 'Contact')
    await addCost(page, c, fromCard ? { ...spec, from: 'Card' } : spec)
  }
}
