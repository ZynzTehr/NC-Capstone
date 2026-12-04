// src/ui/shell/request-slot.ts
// The holder of the request screen's drafts. No React import, so a test can reach it. It mirrors entry-slot.ts.
import type { CostId, Session } from '../../packages/domain'
import type { RequestDraft } from '../screens/request/request-form'

export type RequestDraftSlot = { draft: RequestDraft; session: Session }
export type RequestDraftHolder = {
  read: (costId: CostId) => RequestDraftSlot | null
  write: (costId: CostId, slot: RequestDraftSlot) => void
  /** True while any slot is written. */
  holds: () => boolean
  /** Empties every slot. */
  drop: () => void
}

export function createRequestHolder(): RequestDraftHolder {
  const slots = new Map<CostId, RequestDraftSlot>()
  return {
    read: (costId) => slots.get(costId) ?? null,
    write: (costId, slot) => {
      slots.set(costId, slot)
    },
    holds: () => slots.size > 0,
    drop: () => {
      slots.clear()
    },
  }
}
