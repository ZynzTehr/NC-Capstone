// src/features/wren/knowledge/types.ts
// Unified Wren topic record (ADR 0005 Decision 7). Replaces the two competing stores (answers/ and wren-guide-knowledge.ts).
import type { TargetId, WrenScreen } from '../../../design/primitives/targets'

export type WrenCategory = 'general' | 'money' | 'card' | 'food' | 'credit' | 'paper'

/** Quick action codes offered beneath an answer. */
export type WrenActionCode = 'cg' | 'cb' | 'bk' | 'rt' | 'cr' | 'en' | 'cl' | 'cn' | 'rc' | 'pl' | 'ws' | '211'

export type Entry = {
  /** Stable id (`W01`–`W74` for original screen/word topics, or semantic keys like `C-ATM-FEES`). */
  id: string
  category: WrenCategory
  /** The screens the topic belongs to, or every screen. */
  screens: readonly WrenScreen[] | 'any'
  /** Short question or topic title shown on chips and instant topic filter (<= 60 chars). */
  chip: string
  /** One to three short plain-language paragraphs. */
  answer: readonly string[]
  /** One-line spotlight callout beside the ring, or null. */
  callout: string | null
  /** Spotlight target on the screen(s), or null. */
  target: TargetId | Partial<Record<WrenScreen, TargetId>> | null
  /** Inline "?" glossary word, when this topic explains a term on screen. */
  term?: string
  /** High-precision phrases and keywords for scoring and topic filtering. */
  keywords: readonly string[]
  /** Optional broad fallback phrases (weighted below exact phrases). */
  broad?: readonly string[]
  /** Optional quick action buttons (e.g. open Find help / navigate to a guide screen). */
  actions?: readonly WrenActionCode[]
  /** Exact UI labels named in the answer (checked against the screen by tests). */
  names: readonly string[]
}
