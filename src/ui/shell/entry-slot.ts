// src/ui/shell/entry-slot.ts
// The one slot that holds the Enter money and costs draft. No React import, so a test can reach it.
import type { Session } from '../../packages/domain'
import type { EntryDraft } from '../screens/enter/entry-form'

/** The draft, the session object it was built from, and the count of unsaved withdrawals added to it. */
export type EntryDraftSlot = { draft: EntryDraft; session: Session; added: number }

export type EntryDraftHolder = {
  read: () => EntryDraftSlot | null
  write: (slot: EntryDraftSlot) => void
  /** dropEntryDraft: sets the slot to null. */
  drop: () => void
}

export function createEntryHolder(onChange?: () => void): EntryDraftHolder {
  let slot: EntryDraftSlot | null = null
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
  }
}
