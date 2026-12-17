// e2e/support/typed-income.ts
// Helpers for entering expected incomes on Enter and Continue my work.
import type { Page } from '../privacy-guard.ts'
import { dateControl, pickDate, pickOption, selectControl, type EntryCounter } from './entry-count.ts'
import { ensureCheck, press } from './typed-dana.ts'

type Locator = ReturnType<Page['locator']>

export type EnterIncomeSpec = {
  kind?: string
  often?: string
  expected?: string
  expectedDate?: string
  amount?: string
  usable?: string
  usableDate?: string
  method?: string
  confirmed?: string
}

/** The box of the income at `place` (1 for the first), whatever the number of incomes: `Pay I expect` for one,
 *  `Pay I expect, 2 of 3` for the second of three. */
export function payBox(page: Page, place = 1, of = 1): Locator {
  return page.getByRole('group', {
    name: of === 1 ? 'Pay I expect' : `Pay I expect, ${place} of ${of}`,
    exact: true,
  })
}

/** Chooses What kind of income and How often inside `scope` (a page, or one income's box). A journey that counts field
 *  entries passes its counter, so the two answers are counted as a person makes them. */
export async function chooseIncomeKind(
  scope: Page | Locator,
  kind = 'Pay from a job',
  often = 'Just once',
  counter?: EntryCounter,
): Promise<void> {
  const choose = (field: Locator) => (counter === undefined ? field.check() : counter.check(field))
  await choose(
    scope
      .getByRole('radiogroup', { name: 'What kind of income', exact: true })
      .getByRole('radio', { name: kind, exact: true }),
  )
  await choose(
    scope.getByRole('radiogroup', { name: 'How often', exact: true }).getByRole('radio', { name: often, exact: true }),
  )
}

/** Adds one expected-pay slot on Enter (using AddPayDialog for the 1st and PaySection for 2nd..6th). */
export async function addEnterPay(page: Page): Promise<void> {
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

/** Fills the income at `place` of `of` on Enter or Continue. */
export async function fillEnterPayAt(page: Page, place: number, of: number, spec: EnterIncomeSpec): Promise<void> {
  const box = payBox(page, place, of)
  await chooseIncomeKind(box, spec.kind ?? 'Pay from a job', spec.often ?? 'Just once')
  if (spec.expected !== undefined) await pickOption(selectControl(box, 'Day I expect it'), spec.expected)
  if (spec.expectedDate !== undefined) await pickDate(dateControl(box, 'Date I expect it'), spec.expectedDate)
  if (spec.amount !== undefined) {
    const amountGroup = box.getByRole('group', { name: /^Amount( each payment)?$/ })
    const unknown = amountGroup.getByRole('checkbox', { name: "I don't know" })
    if ((await unknown.count()) > 0 && (await unknown.isChecked())) await unknown.uncheck()
    await amountGroup.getByLabel('Amount in dollars').fill(spec.amount)
  }
  if (spec.usable !== undefined) await pickOption(selectControl(box, 'Day I can use it'), spec.usable)
  if (spec.usableDate !== undefined) await pickDate(dateControl(box, 'Date I can use it'), spec.usableDate)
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
