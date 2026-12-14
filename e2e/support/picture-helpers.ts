// e2e/support/picture-helpers.ts
// Shared third-build Spending Plan (picture) navigation and inspection helpers for E2E suites.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { ENTER_HEADING, START_HEADING, expectPicture } from './a11y-states.ts'

/** Submits Enter ("See my spending plan") and waits for the Spending Plan heading. */
export async function submitEnter(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'See my spending plan', exact: true }).click()
  await expectPicture(page)
}

/** Opens Enter from the Spending Plan via "Update my plan" -> "Balances, costs & dates". */
export async function editFromPicture(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Update my plan', exact: true }).click()
  await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: ENTER_HEADING })).toBeFocused()
}

/** Opens My week sheet from the Spending Plan ("Save or print"). */
export async function openWeekSheet(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Save or print', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
}

/** Returns to Start from the Spending Plan ("All topics"). */
export async function backToStart(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'All topics', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
}

/** Expands the daily plan section on the Spending Plan if collapsed, optionally switching layout mode. */
export async function openDailyPlan(page: Page, mode?: 'list' | 'calendar'): Promise<void> {
  const toggle = page.getByRole('button', { name: 'See daily plan & calendar', exact: true })
  if ((await toggle.count()) > 0) await toggle.click()
  const section = page.locator('#full-daily-plan')
  await expect(section).toBeVisible()
  if (mode !== undefined) {
    await section.getByRole('button', { name: mode === 'list' ? 'List' : 'Calendar', exact: true }).click()
  }
}

/** List-view day row buttons visible on the current 7-day page inside `#full-daily-plan`. */
export const listDayButtons = (page: Page) =>
  page
    .locator('#full-daily-plan button[aria-pressed][aria-expanded]')
    .filter({ hasText: /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d+/ })

/** Normalizes "Fri Dec 11" -> "Fri, Dec 11" for List-view row headings. */
function normalizeListLabel(label: string): string {
  return label.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([A-Z][a-z]{2} \d+)/, '$1, $2')
}

/** Pages the 7-day List view until the row matching `label` (e.g. "Fri Dec 11" or "Fri, Dec 11") is visible. */
export async function findListDay(page: Page, label: string) {
  const needle = normalizeListLabel(label)
  const row = listDayButtons(page).filter({ hasText: needle })
  if ((await row.count()) > 0) return row.first()
  const prev = page.locator('#full-daily-plan').getByRole('button', { name: 'Previous seven days', exact: true })
  while (await prev.isEnabled()) {
    await prev.click()
    if ((await row.count()) > 0) return row.first()
  }
  const next = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
  while (await next.isEnabled()) {
    await next.click()
    if ((await row.count()) > 0) return row.first()
  }
  return row.first()
}

/** Pages to `label` in List view, ensures its inline day panel is expanded, and returns that panel locator. */
export async function expandListDay(page: Page, label: string) {
  const row = await findListDay(page, label)
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click()
  return page.locator('#full-daily-plan [data-day-panel]')
}

/** Walks every 7-day List page from first to last and returns the text of every day row across the full plan. */
export async function collectAllListDays(page: Page): Promise<string[]> {
  const prev = page.locator('#full-daily-plan').getByRole('button', { name: 'Previous seven days', exact: true })
  while (await prev.isEnabled()) await prev.click()
  const next = page.locator('#full-daily-plan').getByRole('button', { name: 'Next seven days', exact: true })
  const collected: string[] = []
  for (;;) {
    collected.push(...(await listDayButtons(page).allInnerTexts()))
    if (!(await next.isEnabled())) break
    await next.click()
  }
  return collected
}

/** Calendar-view day buttons inside `#full-daily-plan`. */
export const calendarDayButtons = (page: Page) =>
  page.locator('#full-daily-plan button[aria-pressed]').filter({ has: page.locator('strong', { hasText: /^\d+$/ }) })

/** Pages the monthly Calendar view until the day cell matching `label` (e.g. "Fri Dec 11" or "Dec 16") is visible. */
export async function findCalendarDay(page: Page, label: string | RegExp) {
  const cell = calendarDayButtons(page).filter({ hasText: label })
  if ((await cell.count()) > 0) return cell.first()
  const prev = page.locator('#full-daily-plan').getByRole('button', { name: 'Previous month', exact: true })
  while (await prev.isEnabled()) {
    await prev.click()
    if ((await cell.count()) > 0) return cell.first()
  }
  const next = page.locator('#full-daily-plan').getByRole('button', { name: 'Next month', exact: true })
  while (await next.isEnabled()) {
    await next.click()
    if ((await cell.count()) > 0) return cell.first()
  }
  return cell.first()
}

/** Opens "What can I spend?" breakdown modal on the Spending Plan. */
export async function openTodayBreakdown(page: Page) {
  await page.getByRole('button', { name: 'How is this added up?', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'What can I spend?', exact: true })
  await expect(dialog).toBeVisible()
  return dialog
}
