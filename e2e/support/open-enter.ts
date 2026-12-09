// e2e/support/open-enter.ts
// Opens Enter from Start. With an empty session "Work on my money" opens the guided start, and "Skip the questions and enter my money"
// goes on to Enter exactly as "Work on my money" did before the guided start. With work in the session "Work on my money"
// opens Enter itself, so there is nothing to skip.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { press } from './typed-dana.ts'

export async function openEnter(page: Page): Promise<void> {
  await press(page, 'Work on my money')
  // A door that grows into the window takes presses for its first 250 ms, so a double press does not also press the screen under
  // it. A person cannot read the next screen and press in that time; the helper waits for the growth to end as a person would.
  await page.waitForFunction(() => document.querySelector('body > canvas') === null)
  const skip = page.getByRole('button', { name: 'Skip the questions and enter my money', exact: true })
  await expect(skip.or(page.getByRole('heading', { level: 1, name: 'Enter money and costs' }))).toBeVisible()
  if (await skip.isVisible()) await skip.click()
}
