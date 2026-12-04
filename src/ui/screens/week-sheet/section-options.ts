// src/ui/screens/week-sheet/section-options.ts
// The boxes of My week sheet. No React import, so a test can reach it.
import { timingRequestWords } from '../../../packages/content/index'
import type { Session } from '../../../packages/domain'
import { hasRequest, type WeekSheetSection } from '../../../packages/sheets/index'

export type SectionOption = { value: WeekSheetSection; label: string }

export const SECTION_OPTIONS: SectionOption[] = [
  { value: 'balances', label: 'Assets' },
  { value: 'costs', label: 'Costs and the calendar' },
  { value: 'firstGap', label: 'First gap and payment restrictions' },
  { value: 'returnBlock', label: 'Return values, to continue on the website' },
  { value: 'handwriting', label: 'Handwriting space' },
  { value: 'applicationSummary', label: 'Facts for an official application (money on hand, not income)' },
]
export const START_SECTIONS: WeekSheetSection[] = ['balances', 'costs', 'firstGap', 'returnBlock', 'handwriting']

export const ACTION_OPTION: SectionOption = {
  value: 'actionSummaries',
  label: 'Action summaries (what I wrote down on Record what happened)',
}

/** The boxes shown for the session. The box for requests comes directly after First gap, when there is a request.
 *  The box for action summaries is last, when the session holds a record. */
export function sectionOptionsFor(session: Session): SectionOption[] {
  const base = SECTION_OPTIONS
  const withRequest = (() => {
    if (!hasRequest(session)) return base
    const at = base.findIndex((option) => option.value === 'firstGap') + 1
    return [
      ...base.slice(0, at),
      { value: 'requests' as const, label: timingRequestWords.weekOption },
      ...base.slice(at),
    ]
  })()
  return session.actionRecords.length > 0 ? [...withRequest, ACTION_OPTION] : withRequest
}

/** The boxes ticked when no choice is held. */
export function startSectionsFor(session: Session): WeekSheetSection[] {
  return hasRequest(session) ? [...START_SECTIONS, 'requests'] : START_SECTIONS
}
