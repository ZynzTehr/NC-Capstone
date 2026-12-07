// e2e/support/motion.ts
// The Motion setting (ticket 62) as a person uses it: the foot's button opens a dialog, a radio chooses the level and
// Close shuts it. `pinMotion` is for the suites that run with `reducedMotion: 'no-preference'` and read an animation:
// they choose Full first, so the level never depends on what the machine they run on reports.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export type MotionChoice = 'Automatic' | 'Full' | 'Light' | 'Still'

export const motionDialog = (page: Page) => page.getByRole('dialog', { name: 'Motion', exact: true })
/** The foot's button. Its text is `Motion: ` and the level in force. */
export const motionButton = (page: Page) => page.locator('footer').getByRole('button', { name: /^Motion: /u })
export const motionChoice = (page: Page, label: MotionChoice) =>
  motionDialog(page).getByRole('radio', { name: label, exact: true })
/** The level on the page's root element: `full`, `light` or `still`. */
export const levelOf = (page: Page): Promise<string | undefined> =>
  page.evaluate(() => document.documentElement.dataset['motion'])

/** Opens the dialog from the foot and waits for it. */
export async function openMotion(page: Page): Promise<void> {
  await motionButton(page).click()
  await expect(motionDialog(page)).toBeVisible()
}

/** Closes it with its Close button and waits for it to go and for focus to be back on the foot's button. */
export async function closeMotion(page: Page): Promise<void> {
  await motionDialog(page).getByRole('button', { name: 'Close', exact: true }).click()
  await expect(motionDialog(page)).toBeHidden()
  await expect(motionButton(page)).toBeFocused()
}

/** Opens the dialog, chooses, and closes it. */
export async function chooseMotion(page: Page, label: MotionChoice): Promise<void> {
  await openMotion(page)
  await motionChoice(page, label).check()
  await closeMotion(page)
}

/** Chooses Full in the dialog and checks that the page is at Full. For a suite that opens with no-preference motion. */
export async function pinMotion(page: Page, level: 'full'): Promise<void> {
  await chooseMotion(page, 'Full')
  await expect(page.locator('html')).toHaveAttribute('data-motion', level)
}
