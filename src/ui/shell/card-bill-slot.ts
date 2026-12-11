// src/ui/shell/card-bill-slot.ts
// The holder of the Ask about my card bill screen's draft and wording. No React import.
import type { Session } from '../../packages/domain'
import type { HardshipWording } from '../../packages/sheets/index'
import type { CardBillDraft } from '../screens/card-bill/card-bill-form'

export type CardBillSlot = { draft: CardBillDraft; session: Session }

export type CardBillHolder = {
  readDraft: () => CardBillSlot | null
  writeDraft: (slot: CardBillSlot) => void
  readWording: () => HardshipWording | null
  writeWording: (wording: HardshipWording) => void
  /** Empties the wording alone. */
  dropWording: () => void
  /** True when a draft or wording is held. */
  holds: () => boolean
  /** Empties both the draft and the wording. */
  drop: () => void
}

export function createCardBillHolder(onChange?: () => void): CardBillHolder {
  let heldDraft: CardBillSlot | null = null
  let heldWording: HardshipWording | null = null
  const holds = (): boolean => heldDraft !== null || heldWording !== null
  return {
    readDraft: () => heldDraft,
    writeDraft: (slot) => {
      const had = holds()
      heldDraft = slot
      if (!had) onChange?.()
    },
    readWording: () => heldWording,
    writeWording: (wording) => {
      const had = holds()
      heldWording = wording
      if (!had) onChange?.()
    },
    dropWording: () => {
      if (heldWording === null) return
      heldWording = null
      if (!holds()) onChange?.()
    },
    holds,
    drop: () => {
      if (!holds()) return
      heldDraft = null
      heldWording = null
      onChange?.()
    },
  }
}
