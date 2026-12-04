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

/** The boxes shown for the session. The box for requests comes directly after First gap, when there is a request. */
export function sectionOptionsFor(session: Session): SectionOption[] {
  if (!hasRequest(session)) return SECTION_OPTIONS
  const at = SECTION_OPTIONS.findIndex((option) => option.value === 'firstGap') + 1
  return [
    ...SECTION_OPTIONS.slice(0, at),
    { value: 'requests', label: timingRequestWords.weekOption },
    ...SECTION_OPTIONS.slice(at),
  ]
}

/** The boxes ticked when no choice is held. */
export function startSectionsFor(session: Session): WeekSheetSection[] {
  return hasRequest(session) ? [...START_SECTIONS, 'requests'] : START_SECTIONS
}
