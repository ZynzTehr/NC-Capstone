// src/ui/screens/week-sheet/section-options.ts
// The boxes of My week sheet. No React import, so a test can reach it.
import { balanceSectionHeading, bankSectionHeading } from '../../../packages/content/index'
import { calendarGrid, toForecastInput, type Session } from '../../../packages/domain'
import { hasRequest, type WeekSheetSection } from '../../../packages/sheets/index'

/** `description` is the line under a box's title: it says what the box prints, and it is not part of the box's name. */
export type SectionOption = { value: WeekSheetSection; label: string; description?: string }

/** R14 and R14d (stage D): the tick box of the code and the line under it. */
export const RESUME_OPTION_LABEL = 'Code to continue later'
export const RESUME_OPTION_LINE =
  'My words and a square, made from the same values as the return values. Leave them off a sheet meant for a helper.'

export const SECTION_OPTIONS: SectionOption[] = [
  { value: 'balances', label: 'Assets', description: 'Counted money, and the day it was counted.' },
  { value: 'costs', label: 'Costs and the calendar', description: 'Each day, with a line to write the real figure.' },
  { value: 'firstGap', label: 'First gap and payment restrictions' },
  {
    value: 'returnBlock',
    label: 'Return values, to continue on the website',
    description: 'Leave the return values off a sheet meant for a helper.',
  },
  {
    value: 'resumeCode',
    label: RESUME_OPTION_LABEL,
    description: RESUME_OPTION_LINE,
  },
  { value: 'handwriting', label: 'Handwriting space', description: 'Ruled lines for notes.' },
  { value: 'applicationSummary', label: 'Facts for an official application (money on hand, not income)' },
  { value: 'balanceReturnQuestions', label: balanceSectionHeading },
  { value: 'bankingQuestions', label: bankSectionHeading },
]
export const START_SECTIONS: WeekSheetSection[] = [
  'balances',
  'costs',
  'firstGap',
  'returnBlock',
  'resumeCode',
  'handwriting',
]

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
    return [...base.slice(0, at), { value: 'requests' as const, label: 'Requests and their terms' }, ...base.slice(at)]
  })()
  return session.actionRecords.length > 0 ? [...withRequest, ACTION_OPTION] : withRequest
}

/** The boxes ticked when no choice is held. A session with a request or a record starts with the code unticked: its sheet
 *  is longer, and the code would take it past the owner's page caps. Shared devices also start with the code unticked so
 *  the person explicitly chooses before printing a return code. */
export function startSectionsFor(session: Session, sharedDevice = false): WeekSheetSection[] {
  const omitCode = sharedDevice || hasRequest(session) || session.actionRecords.length > 0
  const start = omitCode ? START_SECTIONS.filter((section) => section !== 'resumeCode') : START_SECTIONS
  return hasRequest(session) ? [...start, 'requests'] : start
}

/** The most week rows a calendar prints without a notice. */
const SIX_WEEKS = 6

/** The notice of a calendar that prints more than six week rows, or null. It reads the days of the plan, as the sheet
 *  does. A session with no count has no calendar and no notice. */
export function planWeeksNotice(session: Session): string | null {
  const input = toForecastInput(session)
  if (input === null || session.plan === null) return null
  const grid = calendarGrid(input, null, (costId) => costId)
  if (grid === null) return null
  const weeks = grid.weeks.length
  if (weeks <= SIX_WEEKS) return null
  return `This plan is ${session.plan.lengthDays} days, so the calendar prints ${weeks} weeks. To print fewer pages, untick Costs and the calendar.`
}
