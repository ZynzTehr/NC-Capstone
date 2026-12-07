// e2e/support/typed-income.ts
// The two answers every typed income now gives (ticket 54, decision 19): What kind of income and How often. A journey that
// types one income chooses Pay from a job and Just once, so no expected value changes.
import type { Page } from '../privacy-guard.ts'
import type { EntryCounter } from './entry-count.ts'

type Locator = ReturnType<Page['locator']>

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

/** Chooses only How often inside `scope`, for a guided box whose kind is the box. */
export async function chooseHowOften(scope: Page | Locator, often = 'Just once'): Promise<void> {
  await scope
    .getByRole('radiogroup', { name: 'How often', exact: true })
    .getByRole('radio', { name: often, exact: true })
    .check()
}
