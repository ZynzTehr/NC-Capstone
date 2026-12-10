// src/ui/shell/update-slot.ts
// The holder of the Update from today draft. No React import, so a test can reach it. It follows continue-slot.ts.
import type { Session } from '../../packages/domain'
import type { UpdateDraft } from '../screens/update/update-form'

/** The draft, and the session object it was built from. */
export type UpdateDraftSlot = { draft: UpdateDraft; session: Session }
export type UpdateDraftHolder = {
  read: () => UpdateDraftSlot | null
  write: (slot: UpdateDraftSlot) => void
  drop: () => void
  /** True while a slot is held: `read() !== null`. */
  holds: () => boolean
}

export function createUpdateHolder(onChange?: () => void): UpdateDraftHolder {
  let slot: UpdateDraftSlot | null = null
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

/** `held` when it is not null and `held.session === session`, else a new slot `{ draft: build(), session }`.
 *  It writes nothing. A draft built from an earlier session object is never reused. */
export function draftFor(held: UpdateDraftSlot | null, session: Session, build: () => UpdateDraft): UpdateDraftSlot {
  return held !== null && held.session === session ? held : { draft: build(), session }
}
