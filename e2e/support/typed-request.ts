// e2e/support/typed-request.ts
// Helpers for the request screen: open it, type a split, choose an answer, and find the words a line break splits.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

export const DANA_ORIGINAL_LINE = 'Original: $60 due Day 5, Sat Dec 5. This is a household payment I choose to make.'

const heading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Prepare my request' })

/** Presses `Prepare a request for <label>` or `Open my request for <label>` and waits for the focused h1. */
export async function openRequest(page: Page, label: string): Promise<void> {
  const prepare = page.getByRole('button', { name: `Prepare a request for ${label}`, exact: true })
  const open = page.getByRole('button', { name: `Open my request for ${label}`, exact: true })
  await ((await prepare.count()) > 0 ? prepare : open).first().click()
  await expect(heading(page)).toBeFocused()
}

/** Chooses the role, the shape `Pay part now and the rest on a later day`, types the amount, chooses
 *  `A date after the plan ends` and fills `Date I can pay`. */
export async function typeSplit(page: Page, input: { role: string; first: string; laterDate: string }): Promise<void> {
  await page.getByRole('radio', { name: input.role, exact: true }).check()
  await page.getByRole('radio', { name: 'Pay part now and the rest on a later day', exact: true }).check()
  await page
    .getByRole('group', { name: 'Part I can pay on the original day', exact: true })
    .getByLabel('Amount in dollars')
    .fill(input.first)
  await page.getByLabel('Day I can pay the rest', { exact: true }).selectOption({ label: 'A date after the plan ends' })
  await page.getByLabel('Date I can pay', { exact: true }).fill(input.laterDate)
}

/** Chooses one of the six answers of `What answer did I receive?`. */
export async function chooseAnswer(page: Page, answer: string): Promise<void> {
  await page
    .getByRole('radiogroup', { name: 'What answer did I receive?', exact: true })
    .getByRole('radio', { name: answer, exact: true })
    .check()
}

/** The words of the td and th cells inside [data-sheet-section] that a line break splits inside a word. A hyphen, slash
 *  or middle dot is a valid browser wrap point (matching audit-defects.spec.ts), so each word piece is read between them. */
export async function brokenWords(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const broken: string[] = []
    for (const cell of document.querySelectorAll('[data-sheet-section] td, [data-sheet-section] th')) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const text = node.textContent ?? ''
        for (const match of text.matchAll(/[^\s\-–—/·]+/g)) {
          const start = match.index
          const range = document.createRange()
          range.setStart(node, start)
          range.setEnd(node, start + match[0].length)
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
          if (tops.size > 1) broken.push(match[0])
        }
      }
    }
    return broken
  })
}
