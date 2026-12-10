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

export function createRequestHolder(onChange?: () => void): RequestDraftHolder {
  const slots = new Map<CostId, RequestDraftSlot>()
  return {
    read: (costId) => slots.get(costId) ?? null,
    write: (costId, slot) => {
      const had = slots.size > 0
      slots.set(costId, slot)
      if (!had) onChange?.()
    },
    holds: () => slots.size > 0,
    drop: () => {
      if (slots.size === 0) return
      slots.clear()
      onChange?.()
    },
  }
}
