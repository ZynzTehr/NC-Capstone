// src/ui/screens/start/start-entries.ts
import { creditStartWords } from '../../../packages/content/index'
import { isEmptySession, type Session } from '../../../packages/domain'
import type { Memory, Subject } from '../../shell/memory'
import type { Registry, ScreenId } from '../../shell/screens'

export type StartEntry = { id: string; label: string; description: string; to: ScreenId; subject?: Partial<Subject> }

/** The eight entries: the two doors, then food and the quiet five (ticket 57, decision 7). */
export const startEntries: StartEntry[] = [
  {
    id: 'money',
    label: 'Work on my money',
    description: 'See what can be used and what needs to last.',
    to: 'enter',
  },
  {
    id: 'credit',
    label: creditStartWords.doorLabel,
    description: creditStartWords.doorNote,
    to: 'credit',
  },
  {
    id: 'food',
    label: 'Start food assistance',
    description: 'Choose an official online or paper route. No money questions are asked.',
    to: 'routes',
  },
  {
    id: 'card-bill',
    label: 'Ask about a card bill',
    description: 'Prepare a hardship request. No account link needed.',
    to: 'card-bill',
  },
  {
    id: 'continue',
    label: 'Continue my work',
    description: 'Re-enter from my paper sheet.',
    to: 'continue',
  },
  {
    id: 'card-terms',
    label: 'Check release-card terms',
    description: 'Balance-return options and bank-account questions.',
    to: 'card-guide',
  },
  {
    id: 'example',
    label: 'Try a fictional example',
    description: 'Two made-up people.',
    to: 'examples',
  },
  {
    id: 'blank-sheet',
    label: 'Print a blank week sheet',
    description: 'Fill it in by hand.',
    to: 'sheet',
    subject: { sheet: { kind: 'blankWeekSheet', ref: null } },
  },
]

/** The entries whose screen is registered, in list order. A dead button is never shown. With the memory, an entry whose
 *  screen cannot show what the entry would put in memory is left out too (the credit door, when every route is withdrawn). */
export function visibleEntries(entries: StartEntry[], registry: Registry, memory?: Memory): StartEntry[] {
  return entries.filter((entry) => {
    const def = registry[entry.to]
    if (def === undefined) return false
    return memory === undefined || def.canShow({ ...memory, subject: { ...memory.subject, ...entry.subject } })
  })
}

/** Where an entry opens. "Work on my money" opens the guided start while the session is empty, no Enter draft is held
 *  and the screen is registered, and Enter otherwise, so the guided start never sits over work already typed. */
export function targetOf(entry: StartEntry, session: Session, registry: Registry, enterDraftHeld: boolean): ScreenId {
  return entry.id === 'money' && isEmptySession(session) && !enterDraftHeld && registry.guided !== undefined
    ? 'guided'
    : entry.to
}
