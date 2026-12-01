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

type Money = { text: string; choice: string }
const sameMoney = (a: Money, b: Money): boolean => a.text === b.text && a.choice === b.choice

type Held = {
  card: Money
  cardAccess: string | null
  withdrawals: { key: string; on: unknown; cashReceived: Money; fee: Money; reflected: boolean | null }[]
}

/** True while the draft's card amount, card access and this withdrawal still equal the saved ones, so the line
 *  that describes the saved withdrawal still describes what is on the screen. */
export function stillSaved(draft: Held, saved: Held, key: string): boolean {
  const now = draft.withdrawals.find((w) => w.key === key)
  const then = saved.withdrawals.find((w) => w.key === key)
  if (now === undefined || then === undefined) return false
  return (
    sameMoney(draft.card, saved.card) &&
    draft.cardAccess === saved.cardAccess &&
    JSON.stringify(now.on) === JSON.stringify(then.on) &&
    sameMoney(now.cashReceived, then.cashReceived) &&
    sameMoney(now.fee, then.fee) &&
    now.reflected === then.reflected
  )
}
