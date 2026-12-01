// src/ui/screens/start/start-entries.ts
import type { Subject } from '../../shell/memory'
import type { Registry, ScreenId } from '../../shell/screens'

export type StartEntry = { id: string; label: string; description: string; to: ScreenId; subject?: Partial<Subject> }

/** Rows 1 to 5 of the table. Tickets 10 and 09 add `example` and `blank-sheet` at their own places in the list. */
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
    description: 'Choose an official online or paper route. Money questions are optional.',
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
]

/** The entries whose screen is registered, in list order. A dead button is never shown. */
export function visibleEntries(entries: StartEntry[], registry: Registry): StartEntry[] {
  return entries.filter((entry) => registry[entry.to] !== undefined)
}
