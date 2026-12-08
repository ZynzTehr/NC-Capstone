// src/ui/wren/answers/types.ts
import type { TargetId, WrenScreen } from '../targets'

/** One written answer (ticket 58, decision 3). Words and ids only: an entry holds no figure, no date and no outside rule. */
export type Entry = {
  /** `W01` to `W58`. */
  id: string
  /** The screens the answer is for, or every screen. */
  screens: readonly WrenScreen[] | 'any'
  /** The question a person can tap. */
  chip: string
  /** One to three short lines, each its own paragraph. */
  answer: readonly string[]
  /** The one line shown beside the ring, or none. */
  callout: string | null
  /** The thing the answer points at: one id for every screen the entry lists, an id for each screen, or none. */
  target: TargetId | Partial<Record<WrenScreen, TargetId>> | null
  /** The word a "?" mark beside it opens this entry on. */
  term?: string
  /** The phrases the matcher looks for. */
  keywords: readonly string[]
  /** The labels the answer names that are on the entry's own screens, so a test can find each there. */
  names: readonly string[]
}
