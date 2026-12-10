// src/ui/shell/continue-slot.ts
// The holder of the Continue my work draft. No React import, so a test can reach it. It follows entry-slot.ts.
import type { Session } from '../../packages/domain'
import type { ContinueDraft } from '../screens/continue/continue-form'

export type ContinueDraftSlot = {
  draft: ContinueDraft
  /** The session object this screen last stored, or null when it has stored none. */
  stored: Session | null
}
export type ContinueDraftHolder = {
  read: () => ContinueDraftSlot | null
  write: (slot: ContinueDraftSlot) => void
  /** Sets the slot to null. */
  drop: () => void
  /** True when a slot is held. */
  holds: () => boolean
}

export function createContinueHolder(onChange?: () => void): ContinueDraftHolder {
  let slot: ContinueDraftSlot | null = null
  return {
    read: () => slot,
    write: (next) => {
      const had = slot !== null
      slot = next
      if (!had) onChange?.()
    },
    drop: () => {
      if (slot === null) return
      slot = null
      onChange?.()
    },
    holds: () => slot !== null,
  }
}
