// src/features/wren/knowledge/index.ts
// Single unified Wren knowledge store (ADR 0005 Decision 7). Replaces answers/ and wren-guide-knowledge.ts.
import { toForecastInput, type Session } from '../../../domain'
import type { ScreenId } from '../../../app/screen-ids'
import { targetOnScreen, type TargetId, type WrenScreen } from '../../../design/primitives/targets'
import type { ClarifyChoice } from '../../../app/wren-holder'
import { CARD_ENTRIES } from './card'
import { answerLinesFor, CREDIT_ENTRIES, CREDIT_WORD_IDS } from './credit'
import { FOOD_ENTRIES } from './food'
import { GENERAL_ENTRIES } from './general'
import { MONEY_ENTRIES } from './money'
import { PAPER_ENTRIES } from './paper'
import type { Entry, WrenActionCode, WrenCategory } from './types'

export { answerLinesFor, CREDIT_WORD_IDS }
export type { Entry, WrenActionCode, WrenCategory }

export const ENTRIES: readonly Entry[] = [
  ...GENERAL_ENTRIES,
  ...MONEY_ENTRIES,
  ...CARD_ENTRIES,
  ...FOOD_ENTRIES,
  ...CREDIT_ENTRIES,
  ...PAPER_ENTRIES,
].toSorted((a, b) => a.id.localeCompare(b.id))

const BY_ID = new Map<string, Entry>(ENTRIES.map((entry) => [entry.id, entry]))

export function entryById(id: string): Entry | undefined {
  return BY_ID.get(id)
}

/** True when `entry` belongs specifically to `screen` (not `'any'`). */
export function isOnScreen(entry: Entry, screen: WrenScreen): boolean {
  return entry.screens !== 'any' && entry.screens.includes(screen)
}

/** The element an entry points at on `screen`, or null. */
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

/** Fallback "any" entries if a screen lists fewer than four suggested chips. */
const FILL = ['W02', 'W03', 'W05', 'W01']

/** Each screen's four tailored suggested questions (including card-guide, bank, and card-bill). */
const OWN: Partial<Record<WrenScreen, readonly string[]>> = {
  start: ['W06', 'W07', 'W08', 'W02'],
  enter: ['W18', 'W14', 'W23', 'W22'],
  picture: ['W26', 'W28', 'W30', 'W34'],
  update: ['W39', 'W40', 'W14', 'W02'],
  record: ['W41', 'W42', 'W02', 'W03'],
  'week-sheet': ['W45', 'W46', 'W47', 'W02'],
  sheet: ['W48', 'W46', 'W47', 'W02'],
  copy: ['W49', 'W47', 'W02', 'W05'],
  continue: ['W73', 'W74', 'W50', 'W02'],
  clear: ['W52', 'W02', 'W47', 'W05'],
  examples: ['W09', 'W02', 'W06', 'W05'],
  routes: ['W53', 'W54', 'W56', 'W02'],
  food: ['W55', 'W54', 'W56', 'W02'],
  about: ['W57', 'W58', 'W02', 'W01'],
  credit: ['W67', 'W61', 'W65', 'W66'],
  'credit-route': ['W67', 'W61', 'W65', 'W66'],
  'card-guide': ['C-BALANCE', 'C-ATM-FEES', 'C-PAY-LESS', 'C-NOT-WORKING'],
  bank: ['B-NEED-BANK', 'B-AVAIL-BAL', 'B-TURNED-DOWN', 'B-NO-ADDRESS'],
  'card-bill': ['H-NO-CONTACT', 'H-PAUSE', 'H-WAITING', 'H-MIN-PAYMENT'],
}

/** The entries that carry an inline "?" word mark on `screen`, in id order. */
export function termsOf(screen: WrenScreen): string[] {
  return ENTRIES.filter((entry) => entry.term !== undefined && targetFor(entry, screen) !== null).map(
    (entry) => entry.id,
  )
}

/** The four suggested questions for `screen`. */
export function suggestedFor(screen: WrenScreen): string[] {
  const chosen = Object.hasOwn(OWN, screen) ? [...(OWN[screen] ?? [])] : []
  for (const id of FILL) if (chosen.length < 4 && !chosen.includes(id)) chosen.push(id)
  return chosen
}

/** Every question a screen offers under "More questions": its own entries, then general "any" entries. */
export function chipsOf(screen: WrenScreen): string[] {
  const own = ENTRIES.filter((entry) => isOnScreen(entry, screen)).map((entry) => entry.id)
  const everywhere = ENTRIES.filter((entry) => entry.screens === 'any').map((entry) => entry.id)
  return [...new Set([...suggestedFor(screen), ...own, ...everywhere])]
}

const ACTION_MAP: Readonly<Record<Exclude<WrenActionCode, '211' | 'pl' | 'ws'>, { label: string; to: ScreenId }>> = {
  cg: { label: 'Open Release Card guide', to: 'card-guide' },
  cb: { label: 'Lower my credit card payment', to: 'card-bill' },
  bk: { label: 'Explore bank accounts', to: 'bank' },
  rt: { label: 'Open Food & financial help', to: 'routes' },
  cr: { label: 'Open Credit & identity', to: 'credit' },
  en: { label: 'Enter money and costs', to: 'enter' },
  cl: { label: 'Clear my work', to: 'clear' },
  cn: { label: 'Continue my work', to: 'continue' },
  rc: { label: 'Record what happened', to: 'record' },
}

/** Resolves quick action buttons for an entry, omitting navigation to the screen already open. */
export function resolveActions(entry: Entry, screen: WrenScreen, session: Session): ClarifyChoice[] {
  if (entry.actions === undefined || entry.actions.length === 0) return []
  const hasPlan = toForecastInput(session) !== null
  const out: ClarifyChoice[] = []
  for (const code of entry.actions) {
    if (code === '211') {
      out.push({ label: 'Find help (211, legal aid & counseling)', action: { kind: 'openHumanHelp' } })
      continue
    }
    if (code === 'ws') {
      if (screen !== 'sheet') {
        out.push({
          label: 'Open blank worksheet',
          action: { kind: 'navigate', to: 'sheet', subject: { sheet: { kind: 'blankWeekSheet', ref: null } } },
        })
      }
      continue
    }
    if (code === 'pl') {
      const to: ScreenId = hasPlan ? 'picture' : 'enter'
      if (screen !== to) {
        out.push({ label: hasPlan ? 'Open my spending plan' : 'Enter my balances', action: { kind: 'navigate', to } })
      }
      continue
    }
    const target = ACTION_MAP[code]
    if (screen !== target.to) {
      out.push({ label: target.label, action: { kind: 'navigate', to: target.to } })
    }
  }
  return out
}
