// src/ui/parts/not-counted.ts
// The line for a saved withdrawal that no longer counts. The words come from the week sheet's own function.
import type { PlanWindow, Session } from '../../packages/domain'
import { withdrawalNotCounted } from '../../packages/sheets/index'

/** One line per id that names a saved withdrawal, keyed by that id, in the sheet's wording. */
export function notCountedLines(session: Session, plan: PlanWindow, ids: readonly string[]): Map<string, string> {
  const lines = new Map<string, string>()
  for (const id of ids) {
    const found = session.withdrawals.find((w) => w.id === id)
    if (found === undefined) continue
    const line = withdrawalNotCounted(plan, found.on)
    lines.set(id, `${line.label}: ${line.value}`)
  }
  return lines
}
