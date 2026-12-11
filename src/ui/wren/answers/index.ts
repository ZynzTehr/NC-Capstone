// src/ui/wren/answers/index.ts
// Every written answer, in id order, and the suggested questions of each screen. No React and no CSS import.
import { targetOnScreen, type TargetId, type WrenScreen } from '../targets'
import { ANY_ENTRIES } from './any'
import { answerLinesFor, CREDIT_ENTRIES, CREDIT_WORD_IDS } from './credit'
import { HELP_ENTRIES } from './help'
import { MONEY_ENTRIES } from './money'
import { PAPER_ENTRIES } from './paper'
import { START_ENTRIES } from './start'
import type { Entry } from './types'

export { answerLinesFor, CREDIT_WORD_IDS }
export type { Entry }

export const ENTRIES: readonly Entry[] = [
  ...ANY_ENTRIES,
  ...START_ENTRIES,
  ...MONEY_ENTRIES,
  ...HELP_ENTRIES,
  ...PAPER_ENTRIES,
  ...CREDIT_ENTRIES,
].toSorted((a, b) => a.id.localeCompare(b.id))

export function entryById(id: string): Entry | undefined {
  return ENTRIES.find((entry) => entry.id === id)
}

/** The screens an entry is for: its own list, or `any`. */
export function isOnScreen(entry: Entry, screen: WrenScreen): boolean {
  return entry.screens !== 'any' && entry.screens.includes(screen)
}

/** The element an entry points at on `screen`, or none. A single id counts on each screen that holds it. */
export function targetFor(entry: Entry, screen: WrenScreen): TargetId | null {
  const { target } = entry
  if (target === null) return null
  if (typeof target === 'string') return targetOnScreen(target, screen) ? target : null
  return Object.hasOwn(target, screen) ? (target[screen] ?? null) : null
}

/** The screens an entry points at something on, in the order the entry lists them. */
export function pointedScreens(entry: Entry): WrenScreen[] {
  if (entry.screens === 'any') return []
  return entry.screens.filter((screen) => targetFor(entry, screen) !== null)
}

/** The "any" entries that fill a screen's four suggested questions, in this order. */
const FILL = ['W02', 'W03', 'W05', 'W01']

/** A screen's own suggested questions, in order (the table of ticket 58). A screen not listed has none of its own. */
const OWN: Partial<Record<WrenScreen, readonly string[]>> = {
  start: ['W06', 'W07', 'W08', 'W02'],
  guided: ['W11', 'W12', 'W14', 'W15'],
  enter: ['W18', 'W14', 'W23', 'W22'],
  picture: ['W26', 'W28', 'W30', 'W34'],
  update: ['W39', 'W40', 'W14', 'W02'],
  record: ['W41', 'W42', 'W02', 'W03'],
  request: ['W43', 'W44', 'W02', 'W05'],
  'week-sheet': ['W45', 'W46', 'W47', 'W02'],
  sheet: ['W48', 'W46', 'W47', 'W02'],
  copy: ['W49', 'W47', 'W02', 'W05'],
  continue: ['W50', 'W51', 'W47', 'W02'],
  clear: ['W52', 'W02', 'W47', 'W05'],
  examples: ['W09', 'W02', 'W06', 'W05'],
  routes: ['W53', 'W54', 'W56', 'W02'],
  food: ['W55', 'W54', 'W56', 'W02'],
  about: ['W57', 'W58', 'W02', 'W01'],
  credit: ['W67', 'W61', 'W65', 'W66'],
  'credit-route': ['W67', 'W61', 'W65', 'W66'],
}

/** The entries that carry a "?" word mark on `screen`, in id order: guided W13; enter W13, W18, W21, W22; picture W27, W29,
 *  W30; credit-route W61 to W66 (ticket 58, Suggested chips). */
export function termsOf(screen: WrenScreen): string[] {
  return ENTRIES.filter((entry) => entry.term !== undefined && targetFor(entry, screen) !== null).map(
    (entry) => entry.id,
  )
}

/** The four questions a screen suggests: its own, filled from the "any" entries when it has fewer than four. */
export function suggestedFor(screen: WrenScreen): string[] {
  const chosen = Object.hasOwn(OWN, screen) ? [...(OWN[screen] ?? [])] : []
  for (const id of FILL) if (chosen.length < 4 && !chosen.includes(id)) chosen.push(id)
  return chosen
}

/** Every question a screen offers under "More questions": the screen's own entries, then the "any" entries. */
export function chipsOf(screen: WrenScreen): string[] {
  const own = ENTRIES.filter((entry) => isOnScreen(entry, screen)).map((entry) => entry.id)
  const everywhere = ENTRIES.filter((entry) => entry.screens === 'any').map((entry) => entry.id)
  return [...new Set([...suggestedFor(screen), ...own, ...everywhere])]
}
