// e2e/support/cost-line.ts
// A closed cost row on Enter shows a short line (the amount, how often, what can pay it) and hands its long line to assistive
// technology as the description of its Change button (ticket 56, rows E19). These helpers read that long line.
import { expect } from '../privacy-guard.ts'
import type { Page } from '../privacy-guard.ts'

/** Waits until some row's Change button is described by a long line that matches `pattern`. */
export async function expectCostLine(page: Page, pattern: RegExp): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(
          ([source, flags]) => {
            const expected = new RegExp(source, flags)
            return [...document.querySelectorAll('button[aria-describedby]')].some((button) =>
              (button.getAttribute('aria-describedby') ?? '')
                .split(' ')
                .some((id) => expected.test((document.getElementById(id)?.textContent ?? '').trim())),
            )
          },
          [pattern.source, pattern.flags] as const,
        ),
      { message: `no cost row is described by ${String(pattern)}` },
    )
    .toBe(true)
}
