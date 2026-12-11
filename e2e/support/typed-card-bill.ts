// e2e/support/typed-card-bill.ts
// Helpers for typing the bill form and terms on Ask about my card bill, by role and label.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'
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
  await press(page, 'Ask about a card bill')
  await expect(page.getByRole('heading', { level: 1, name: 'Ask about my card bill' })).toBeFocused()
}

export async function fillBill(page: Page, spec: BillEntry): Promise<void> {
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
    await page.getByLabel('Date it is due', { exact: true }).fill(spec.dueDate)
  }
  if (spec.dueDay !== undefined) {
    await page.getByLabel('Day it is due', { exact: true }).selectOption({ label: spec.dueDay })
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
  await expect(page.getByRole('heading', { level: 1, name: 'Ask about my card bill' })).toBeFocused()
}

export async function chooseStatus(page: Page, label: string): Promise<void> {
  await page
    .getByRole('radiogroup', { name: 'Where this request stands', exact: true })
    .getByRole('radio', { name: label, exact: true })
    .check()
}

export async function saveTermsForm(page: Page): Promise<void> {
  await press(page, 'Keep my answers')
  await expect(page.locator('main output').last()).toHaveText('Saved.')
}
