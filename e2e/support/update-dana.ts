// e2e/support/update-dana.ts
// Helpers for the Update from today screen: open Dana on a day, agree her $37 request, open the update screen, type a
// count and press Update. Controls are found by role and name.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { press } from './typed-dana.ts'
import { chooseAnswer, openRequest, typeSplit } from './typed-request.ts'

const heading = (page: Page, text: string) => page.getByRole('heading', { level: 1, name: text })

/** Fixes the clock at noon on `day` (a date such as '2026-12-01'). */
export async function setDay(page: Page, day: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${day}T12:00:00`))
}

/** Sets the clock, opens `/`, loads Dana's example and waits for the focused picture heading. */
export async function openDana(page: Page, day: string): Promise<void> {
  await setDay(page, day)
  await page.goto('/')
  await expect(heading(page, 'What do you need today?')).toBeVisible()
  await press(page, 'Try a fictional example')
  await press(page, "Load Dana's example")
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** From Dana's picture: prepares the family contribution split, chooses the answer `They agreed to what I asked`, saves
 *  and comes back to the picture. */
export async function agreeDana37(page: Page): Promise<void> {
  await openRequest(page, 'Family contribution')
  await typeSplit(page, { role: 'A family member', first: '23', laterDate: '2026-12-15' })
  await chooseAnswer(page, 'They agreed to what I asked')
  await press(page, 'Save without printing')
  await press(page, 'Back to my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}

/** Sets the clock to `day`, presses Update from today on the picture and waits for the focused heading. */
export async function openUpdate(page: Page, day: string): Promise<void> {
  await setDay(page, day)
  await press(page, 'Update from today')
  await expect(heading(page, 'Update from today')).toBeFocused()
}

export type Count = {
  cash: string
  card: string | null
  access: 'Available' | 'Not available' | "I don't know" | null
}

/** Fills cash, and card or `No card`, and chooses the access radio named by `access` when it is not null. */
export async function count(page: Page, input: Count): Promise<void> {
  const group = (name: string) => page.getByRole('group', { name, exact: true })
  await group('Cash').getByLabel('Amount in dollars', { exact: true }).fill(input.cash)
  if (input.card === null) await group('Money on my release card').getByRole('checkbox', { name: 'No card' }).check()
  else await group('Money on my release card').getByLabel('Amount in dollars', { exact: true }).fill(input.card)
  if (input.access !== null) await page.getByRole('radio', { name: input.access, exact: true }).check()
}

/** Presses Update my money picture and returns when the picture is shown. */
export async function pressUpdate(page: Page): Promise<void> {
  await press(page, 'Update my money picture')
  await expect(heading(page, 'Will my money last?')).toBeFocused()
}
