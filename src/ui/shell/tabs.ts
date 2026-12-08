// src/ui/shell/tabs.ts
// The top bar's tabs. No React and no CSS import, so a unit test can reach it.
import { creditStartWords } from '../../packages/content/index'
import type { Session } from '../../packages/domain'
import { startEntries, targetOf } from '../screens/start/start-entries'
import type { Memory } from './memory'
import type { Registry, ScreenId } from './screens'

export type TabId = 'enter' | 'calendar' | 'week-sheet' | 'food' | 'credit'
export type Tab = { id: TabId; label: string }

/** The five tabs: the four of the mockup in its order and words, then Credit and ID (ticket 57, T1). */
export const TABS: readonly Tab[] = [
  { id: 'enter', label: 'Enter' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'week-sheet', label: 'Week sheet' },
  { id: 'food', label: 'Food' },
  { id: 'credit', label: creditStartWords.tab },
]

const TARGET: Record<Exclude<TabId, 'enter'>, ScreenId> = {
  calendar: 'picture',
  'week-sheet': 'week-sheet',
  food: 'routes',
  credit: 'credit',
}

const money = startEntries.find((entry) => entry.id === 'money')

/** Where a tab opens. Enter goes where "Work on my money" goes, and Food opens the route chooser, as Start's food entry
 *  does, because the food screen needs a route. `from` is the screen the person is on: when it is already under the
 *  Enter tab (Enter itself, or the guided start), the Enter tab keeps them there, so it never sends a person who skipped
 *  the questions back to them. */
export function tabTarget(
  tab: TabId,
  session: Session,
  registry: Registry,
  enterDraftHeld: boolean,
  from?: ScreenId,
): ScreenId {
  if (tab !== 'enter') return TARGET[tab]
  if (from !== undefined && PARENT[from] === 'enter') return from
  return money === undefined ? 'enter' : targetOf(money, session, registry, enterDraftHeld)
}

/** The tabs whose screen is registered and can show now, in order. A tab that would go nowhere is not shown. */
export function visibleTabs(memory: Memory, registry: Registry, enterDraftHeld: boolean): Tab[] {
  return TABS.filter((tab) => {
    const def = registry[tabTarget(tab.id, memory.session, registry, enterDraftHeld)]
    return def !== undefined && def.canShow(memory)
  })
}

/** The tab each screen sits under. A screen with no entry is under no tab. */
const PARENT: Partial<Record<ScreenId, TabId>> = {
  enter: 'enter',
  guided: 'enter',
  picture: 'calendar',
  update: 'calendar',
  record: 'calendar',
  request: 'calendar',
  'week-sheet': 'week-sheet',
  sheet: 'week-sheet',
  copy: 'week-sheet',
  routes: 'food',
  food: 'food',
  credit: 'credit',
  'credit-route': 'credit',
}

export function currentTab(screen: ScreenId): TabId | null {
  return PARENT[screen] ?? null
}
