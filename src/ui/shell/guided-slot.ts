// src/ui/shell/guided-slot.ts
// The holder of the guided start's answers and the step the person is on. No React import, so a test can reach it. It
// follows update-slot.ts. It is memory only: it is dropped with every other holder and is never in a URL or in storage.
import { nothingAnswered, type GuidedAnswers } from '../screens/guided/guided-form'

/** The answers, and the step number from 1 the person was last on. */
export type GuidedSlot = { answers: GuidedAnswers; step: number }
export type GuidedHolder = {
  read: () => GuidedSlot | null
  write: (slot: GuidedSlot) => void
  drop: () => void
  /** True while a slot is held: `read() !== null`. */
  holds: () => boolean
}

export function createGuidedHolder(onChange?: () => void): GuidedHolder {
  let slot: GuidedSlot | null = null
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

/** Holds the slot only when something has been answered. An interview with nothing answered is dropped, so the Clear
 *  screen never offers to clear it. */
export function holdGuided(holder: GuidedHolder, slot: GuidedSlot): void {
  if (nothingAnswered(slot.answers)) holder.drop()
  else holder.write(slot)
}
