// e2e/support/about-dialog.ts
// About and limits is a dialog over the screen the person is on (ticket 56, stage D). These open and close it by its
// own controls, the way a person does, and name the parts the suites check.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export const aboutDialog = (page: Page) => page.getByRole('dialog', { name: 'About and limits', exact: true })
export const aboutButton = (page: Page) =>
  page.locator('footer').getByRole('button', { name: 'About and limits', exact: true })

/** Opens About from the foot and waits for the dialog. */
export async function openAbout(page: Page): Promise<void> {
  await aboutButton(page).click()
  await expect(aboutDialog(page)).toBeVisible()
}

/** Closes it with its Close button and waits for it to go and for focus to be back on the button that opened it. */
export async function closeAbout(page: Page): Promise<void> {
  await aboutDialog(page).getByRole('button', { name: 'Close', exact: true }).click()
  await expect(aboutDialog(page)).toBeHidden()
  await expect(aboutButton(page)).toBeFocused()
}
