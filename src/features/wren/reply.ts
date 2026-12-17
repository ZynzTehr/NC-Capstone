// src/features/wren/reply.ts
// What Wren does about an answer: point at the thing on this screen, offer a hop to the screen that has it, or say that screen
// cannot open (ticket 58, decision 13). It reads two facts it is given, whether an element is on the page and whether a screen
// can open, so a test can stand in for both. No React and no CSS import.
import { entryById, isOnScreen, pointedScreens, targetFor } from './knowledge'
import type { Match } from './match'
import { SCREEN_IDS, type ScreenId } from '../../app/screen-ids'
import { MARKED_SCREENS, type TargetId, type WrenScreen } from '../../design/primitives/targets'
import type { Point, RefusalId, Reply } from '../../app/wren-holder'

export type Facts = {
  /** True when the element with this target id is on the page, has a size above zero and is not hidden. */
  present: (id: TargetId) => boolean
  /** True when the screen can open now. */
  canShow: (to: ScreenId) => boolean
  /** True when a person who arrives at the screen finds the element drawn, with no earlier step and no work of theirs first. */
  arrives: (id: TargetId) => boolean
}

const isScreenId = (screen: WrenScreen): screen is ScreenId => SCREEN_IDS.some((id) => id === screen)

/** What an entry can do about the thing it names, from the screen the person is on. An entry for this screen, or for every
 *  screen, points here when the thing is on the page. An entry for another screen offers a hop to the first screen it
 *  names a thing on that can open, has its marks placed and draws the thing on arrival, says the screen cannot open when
 *  none of them can, and offers nothing when one can open but none of those holds. An entry that names no thing says nothing
 *  about a screen. */
export function pointFor(entryId: string, screen: WrenScreen, facts: Facts): Point | null {
  const entry = entryById(entryId)
  if (entry === undefined) return null
  if (entry.screens === 'any' || isOnScreen(entry, screen)) {
    const target = targetFor(entry, screen)
    return target !== null && facts.present(target) ? { kind: 'here', target } : null
  }
  // Wren sets no subject, so it never hops to credit-route (decision 21).
  const there = pointedScreens(entry).filter((to): to is ScreenId => isScreenId(to) && to !== 'credit-route')
  if (there.length === 0) return null
  const open = there.filter((to) => facts.canShow(to))
  // No screen the entry names can open: say so, whether or not its marks are placed (CX3, CX6, CX7).
  if (open.length === 0) return { kind: 'closed' }
  // One can open, but only a screen whose marks are placed and whose thing is drawn on arrival can be pointed at: otherwise
  // Wren answers in words and offers no button it could not keep, and the next screen the entry names gets its turn.
  for (const to of open) {
    const target = MARKED_SCREENS.includes(to) ? targetFor(entry, to) : null
    if (target !== null && facts.arrives(target)) return { kind: 'hop', to, target }
  }
  return null
}

/** Stage F: OO3 points at Credit and identity (`credit-questions`) on that screen, and hops there when it can open. Every
 *  other refusal carries no button. */
export function refusalPoint(id: RefusalId, screen: WrenScreen, facts: Facts): Point | null {
  if (id !== 'OO3') return null
  if (screen === 'credit') {
    return facts.present('credit-questions') ? { kind: 'here', target: 'credit-questions' } : null
  }
  if (!facts.canShow('credit')) return null
  return MARKED_SCREENS.includes('credit') && facts.arrives('credit-questions')
    ? { kind: 'hop', to: 'credit', target: 'credit-questions' }
    : null
}

/** The reply to a match, for a text typed on `screen`. */
export function replyFor(found: Match, screen: WrenScreen, facts: Facts): Reply {
  if (found.kind === 'refusal') {
    const point = refusalPoint(found.id, screen, facts)
    return point === null ? { kind: 'refusal', id: found.id } : { kind: 'refusal', id: found.id, point }
  }
  if (found.kind === 'none') return { kind: 'none' }
  return { kind: 'entry', id: found.id, point: pointFor(found.id, screen, facts), alt: found.alt }
}

/** The reply to a chip, which is a fixed entry: no matcher, no guard and no second guess. */
export function replyForChip(entryId: string, screen: WrenScreen, facts: Facts): Reply {
  return { kind: 'entry', id: entryId, point: pointFor(entryId, screen, facts), alt: null }
}
