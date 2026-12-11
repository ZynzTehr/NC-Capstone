// src/ui/screens/card-bill/card-bill-state.ts
// Which bill and mode the Ask about my card bill screen shows, and which register links belong to each mode.
// No React import.
import type { HardshipView, OfficialLink } from '../../../packages/content/index'
import type { CostKind, DatedCost, Session } from '../../../packages/domain'
import { kindOptions } from './card-bill-words'

export type CardBillMode = 'form' | 'request' | 'help' | 'other'

const BILL_KINDS: ReadonlySet<CostKind> = new Set(kindOptions)

/** Picks the single bill the screen works on, following rules 1 to 5 in order. */
export function billOf(session: Session, subjectCostId: string | null): DatedCost | null {
  if (session.hardshipRequest !== null) {
    const named = session.costs.find((cost) => cost.id === session.hardshipRequest?.costId)
    if (named !== undefined) return named
  }
  if (subjectCostId !== null) {
    const chosen = session.costs.find(
      (cost) => cost.id === subjectCostId && BILL_KINDS.has(cost.kind) && cost.schedule.kind === 'once',
    )
    if (chosen !== undefined) return chosen
  }
  const originalCard = session.costs.find(
    (cost) => cost.kind === 'currentCardMinimum' && cost.issuer === 'original' && cost.schedule.kind === 'once',
  )
  if (originalCard !== undefined) return originalCard
  const anyCard = session.costs.find((cost) => cost.kind === 'currentCardMinimum' && cost.schedule.kind === 'once')
  if (anyCard !== undefined) return anyCard
  return null
}

/** The screen mode for the current session and chosen bill. */
export function modeOf(session: Session, bill: DatedCost | null): CardBillMode {
  if (session.hardshipRequest !== null) return 'request'
  if (bill === null) return 'form'
  if (bill.kind === 'otherBill') return 'other'
  if (bill.kind === 'currentCardMinimum' && bill.issuer === 'original') return 'form'
  return 'help'
}

/** The exact register link objects for this mode. No other function in the screen builds a link. */
export function linksFor(mode: CardBillMode, view: Extract<HardshipView, { view: 'ready' }>): OfficialLink[] {
  if (mode === 'request') return [view.cardLink]
  if (mode === 'help') return view.helpLinks
  return []
}
