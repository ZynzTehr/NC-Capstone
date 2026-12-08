// e2e/support/wren.ts
// Wren, the helper in the corner (ticket 58), as a person uses it: the dock, the panel, the question box, the chips, "Show me"
// and the spotlight's ring and card. Roles and names, with the few marks the page carries (`data-wren`, `data-help`).
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export const DOCK_NAME = 'Ask Wren, stuck on this screen?'

export const dock = (page: Page) => page.getByRole('button', { name: DOCK_NAME, exact: true })
export const panel = (page: Page) => page.getByRole('dialog', { name: 'Wren', exact: true })
export const wrenHeading = (page: Page) => panel(page).getByRole('heading', { name: 'Wren', exact: true })
export const log = (page: Page) => panel(page).getByRole('log')
export const box = (page: Page) => panel(page).getByRole('textbox', { name: 'Ask Wren a question about this screen' })
export const closeButton = (page: Page) => panel(page).getByRole('button', { name: 'Close Wren', exact: true })
export const chipButton = (page: Page, text: string) => panel(page).getByRole('button', { name: text, exact: true })
export const showMe = (page: Page) => panel(page).getByRole('button', { name: 'Show me', exact: true })
export const veil = (page: Page) => page.locator('[data-wren="veil"]')
export const ring = (page: Page) => page.locator('[data-wren="ring"]')
export const card = (page: Page) => page.getByRole('group', { name: 'Wren is pointing at something on this screen' })
export const gotIt = (page: Page) => card(page).getByRole('button', { name: 'Got it', exact: true })
export const keepLit = (page: Page) => card(page).getByRole('button', { name: 'Keep it lit', exact: true })
/** The element Wren points at, by its mark. */
export const target = (page: Page, id: string) => page.locator(`[data-help="${id}"]`)
/** The pose of the drawing in the panel's head. */
export const poseOf = (page: Page) => panel(page).locator('svg[data-pose]').first().getAttribute('data-pose')

/** Opens the panel with the dock and waits for it. */
export async function openWren(page: Page): Promise<void> {
  await dock(page).click()
  await expect(panel(page)).toBeVisible()
}

/** Types a question into the box and presses Ask. */
export async function askWren(page: Page, text: string): Promise<void> {
  await box(page).fill(text)
  await panel(page).getByRole('button', { name: 'Ask', exact: true }).click()
}

/** The text of the log, one entry for each bubble. */
export const bubbles = (page: Page) => log(page).locator('p')

/** The box of an element, or a failure. */
export async function boxOf(
  page: Page,
  selector: string,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const found = await page.locator(selector).first().boundingBox()
  if (found === null) throw new Error(`${selector} has no box`)
  return found
}
