// e2e/support/open-enter.ts
// Opens Enter from Start in the third build. On an empty session "Plan my money" opens Enter directly; with a held draft
// "Continue my plan" opens Enter; with a saved plan "See my spending plan" opens the Spending Plan and "Update my plan" ->
// "Balances, costs & dates" opens Enter.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export async function openEnter(page: Page): Promise<void> {
  const moneyTopic = page.locator('main nav[aria-label="Choose a topic"] button').nth(1)
  await moneyTopic.click()
  await page.waitForFunction(() => document.querySelector('body > canvas') === null)
  const enterHead = page.getByRole('heading', { level: 1, name: 'My spending plan.' })
  const updatePlan = page.getByRole('button', { name: 'Update my plan', exact: true })
  await expect(enterHead.or(updatePlan)).toBeVisible()
  if (await updatePlan.isVisible()) {
    await updatePlan.click()
    await page.getByRole('button', { name: /^Balances, costs & dates/ }).click()
  }
  await expect(enterHead).toBeVisible()
}
