// src/ui/screens/start/start-entries.ts
import { isEmptySession, type Session } from '../../../packages/domain'
import type { Subject } from '../../shell/memory'
import type { Registry, ScreenId } from '../../shell/screens'

export type StartEntry = { id: string; label: string; description: string; to: ScreenId; subject?: Partial<Subject> }

/** Rows 1 to 7 of the table. */
export const startEntries: StartEntry[] = [
  {
    id: 'money',
    label: 'Work on my money',
    description: 'See what can be used and what needs to last.',
    to: 'enter',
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
    description: 'Re-enter the return values from my paper sheet. No stored session is needed.',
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
    description: 'Two made-up people with made-up money. Nothing to type.',
    to: 'examples',
  },
  {
    id: 'blank-sheet',
    label: 'Print a blank week sheet',
    description: 'Fill it in by hand. Nothing is typed.',
    to: 'sheet',
    subject: { sheet: { kind: 'blankWeekSheet', ref: null } },
  },
]

/** The entries whose screen is registered, in list order. A dead button is never shown. */
export function visibleEntries(entries: StartEntry[], registry: Registry): StartEntry[] {
  return entries.filter((entry) => registry[entry.to] !== undefined)
}

/** Where an entry opens. "Work on my money" opens the guided start while the session is empty, no Enter draft is held
 *  and the screen is registered, and Enter otherwise, so the guided start never sits over work already typed. */
export function targetOf(entry: StartEntry, session: Session, registry: Registry, enterDraftHeld: boolean): ScreenId {
  return entry.id === 'money' && isEmptySession(session) && !enterDraftHeld && registry.guided !== undefined
    ? 'guided'
    : entry.to
}
