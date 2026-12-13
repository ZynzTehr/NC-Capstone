// e2e/support/plan-end.ts
// The plan end question of Enter and the guided start: a date field and the "I'm not sure" tick.
import type { Page } from '../privacy-guard.ts'
import { dateControl, pickDate } from './entry-count.ts'

export const PLAN_END_LABEL = 'When does this plan end?'
export const UNSURE_LABEL = "I'm not sure. Show me how long my money will last"

/** Ensures the "Plan dates" fold on Enter is open when present. */
export async function openPlanDates(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'Plan dates' })
  if ((await summary.count()) > 0) {
    const details = summary.locator('..')
    if ((await details.getAttribute('open')) === null) await summary.click()
  }
}

export const endField = (page: Page) => dateControl(page, PLAN_END_LABEL)
export const unsureTick = (page: Page) => page.getByRole('checkbox', { name: UNSURE_LABEL, exact: true })

/** Types a plan end date, 'YYYY-MM-DD'. */
export async function setPlanEnd(page: Page, date: string): Promise<void> {
  await openPlanDates(page)
  await pickDate(endField(page), date)
}

/** The old choices, as dates from Day 1 `2026-12-01`: 14 days, 21 days, and "I'm not sure". */
export async function chooseLength(page: Page, choice: '14 days' | '21 days' | 'unsure'): Promise<void> {
  await openPlanDates(page)
  if (choice === 'unsure') {
    await unsureTick(page).check()
    return
  }
  if (await unsureTick(page).isChecked()) await unsureTick(page).uncheck()
  await setPlanEnd(page, choice === '21 days' ? '2026-12-21' : '2026-12-14')
}

export const EXTEND_LEGEND = 'Extend my plan?'

/** Update from today: chooses "Yes, extend my plan" and types the date of "Extend my plan to". */
export async function extendPlanTo(page: Page, date: string): Promise<void> {
  await page
    .getByRole('radiogroup', { name: EXTEND_LEGEND, exact: true })
    .getByRole('radio', { name: 'Yes, extend my plan', exact: true })
    .check()
  await pickDate(dateControl(page, 'Extend my plan to'), date)
}

/** Update from today: chooses "No, keep my plan ending ...". */
export const keepPlan = (page: Page, endLabel: string) =>
  page
    .getByRole('radiogroup', { name: EXTEND_LEGEND, exact: true })
    .getByRole('radio', { name: `No, keep my plan ending ${endLabel}`, exact: true })
    .check()
