// e2e/support/typed-card-bill.ts
// Helpers for typing the bill form and terms on Ask about my card bill, by role and label.
import { name } from '../../app.config.ts'
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
import { dateControl, pickDate, pickOption, selectControl } from './entry-count.ts'
import { amountIn, press } from './typed-dana.ts'

export type BillEntry = {
  kind: string
  issuer?: string
  amount: string
  dueDate?: string // typed YYYY-MM-DD (no plan)
  dueDay?: string // DayPicker option label (with plan)
  permitted: string
  assigned?: string
}

export async function openCardBill(page: Page): Promise<void> {
  await page.locator('main nav[aria-label="Choose a topic"] button').nth(3).click()
  await expect(page).toHaveTitle(`Ask about my card bill - ${name}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
}

export async function openBillDetails(page: Page): Promise<void> {
  const summary = page.locator('main summary', { hasText: 'Check bill details or another kind of bill' })
  if ((await summary.count()) > 0) {
    const details = summary.locator('..')
    if ((await details.getAttribute('open')) === null) await summary.click()
  }
}

export async function fillBill(page: Page, spec: BillEntry): Promise<void> {
  await openBillDetails(page)
  await page
    .getByRole('radiogroup', { name: 'What kind of bill is it?', exact: true })
    .getByRole('radio', { name: spec.kind, exact: true })
    .check()
  if (spec.issuer !== undefined) {
    await page
      .getByRole('radiogroup', { name: 'Who the bill is from', exact: true })
      .getByRole('radio', { name: spec.issuer, exact: true })
      .check()
  }
  const amountLegend = spec.kind === 'Credit card minimum' ? 'Minimum payment due' : 'Amount due'
  if (spec.amount === 'unknown') {
    await page
      .getByRole('group', { name: amountLegend, exact: true })
      .getByRole('checkbox', { name: "I don't know", exact: true })
      .check()
  } else {
    await amountIn(page, amountLegend).fill(spec.amount)
  }
  if (spec.dueDate !== undefined) {
    await pickDate(dateControl(page, 'Date it is due'), spec.dueDate)
  }
  if (spec.dueDay !== undefined) {
    await pickOption(selectControl(page, 'Day it is due'), spec.dueDay)
  }
  await page
    .getByRole('radiogroup', { name: 'Can be paid by', exact: true })
    .getByRole('radio', { name: spec.permitted, exact: true })
    .check()
  if (spec.assigned !== undefined) {
    await page
      .getByRole('radiogroup', { name: 'Paid from', exact: true })
      .getByRole('radio', { name: spec.assigned, exact: true })
      .check()
  }
}

export async function saveBillForm(page: Page): Promise<void> {
  await press(page, 'Keep this bill')
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
}

export async function chooseStatus(page: Page, label: string): Promise<void> {
  const checkReply = page.getByRole('button', { name: 'Check or record their reply', exact: true })
  if (await checkReply.isVisible()) await checkReply.click()
  const recordReply = page.getByRole('button', { name: 'Record their reply', exact: true })
  if ((await recordReply.isVisible()) && (await recordReply.getAttribute('aria-expanded')) !== 'true') {
    await recordReply.click()
  }
  await page
    .getByRole('radiogroup', { name: 'Where this request stands', exact: true })
    .getByRole('radio', { name: label, exact: true })
    .check()
}

export async function saveTermsForm(page: Page): Promise<void> {
  await press(page, 'Keep my answers')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
}
