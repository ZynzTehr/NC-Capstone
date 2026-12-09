// e2e/support/note-down.ts
// Enter's "Also add" fold (ticket 55, stage D) holds the time counted, the expected pay and the withdrawals. It is
// shut on arrival unless one of them holds an answer. A suite that reaches one of those fields by mouse opens it here
// first; a keyboard suite opens it with the keyboard instead.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export const NOTE_DOWN = 'Also add (optional): time I counted, pay I expect, cash I took out'

export const noteDownFold = (page: Page) =>
  page.locator('main details').filter({ has: page.locator('summary', { hasText: 'Also add' }) })

/** Opens "Also add" when it is shut. Leaves it as it is when it is already open. */
export async function openNoteDown(page: Page): Promise<void> {
  const fold = noteDownFold(page)
  await expect(fold).toHaveCount(1)
  if ((await fold.getAttribute('open')) === null) await fold.locator('summary').click()
  await expect(fold).toHaveAttribute('open', '')
}
