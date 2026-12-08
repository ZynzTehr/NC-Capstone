// src/packages/domain/back-on-track.ts
// The one calendar day where the counted expected pay carries the money back to zero or above for every drawn day that
// follows. The pay is already in the series the calendar draws, so the day's figure is the day's own and the mark adds
// nothing to it.
import {
  calendarDays,
  lookAheadDays,
  payReachDates,
  type CalendarDay,
  type CalendarDays,
  type CalendarThrough,
} from './calendar-days'
import { LOOK_AHEAD_DAYS } from './how-long'
import { incomeList, livePay } from './income'
import type { Cents, ForecastInput, IncomeExpectation, LocalDate, Projected } from './types'

export type BackOnTrack = {
  day: number
  /** The day to mark. */
  date: LocalDate
  /** The day's own money, with the counted pay in it. Partial, with the day's own lines, when the day leaves something out. */
  figure: Projected
}

function centsOf(day: CalendarDay): Cents | null {
  return day.combined.kind === 'complete' || day.combined.kind === 'partial' ? day.combined.cents : null
}

/** The day to mark, or null. It is the first day of the last run of drawn days at zero or above, when a drawn day before
 *  it is below zero. Costs only lower the money, so the first day of that run is a day pay was counted. A day with no
 *  figure ends the run. */
export function backOnTrack(days: CalendarDays): BackOnTrack | null {
  let from = days.length
  for (let i = days.length - 1; i >= 0; i--) {
    const cents = centsOf(days[i]!)
    if (cents === null || cents < 0) break
    from = i
  }
  if (from === 0 || from >= days.length) return null
  const marked = days[from]!
  if (!days.slice(0, from).some((day) => (centsOf(day) ?? 0) < 0)) return null
  return { day: marked.day, date: marked.date, figure: marked.combined }
}

/** The days judged after the pay day, the later of the known expected and usable days, under "I'm not sure". */
export const AFTER_PAY_DAYS = 7 // calendar-days.ts draws the same seven days (AFTER_MARK_DAYS)

/** The mark for a session's incomes. A plan length the person chose is judged on its own days. Under "I'm not sure" the
 *  calendar has no fixed end, so the days judged are the days through the later of the first short day and seven days
 *  after each income's reach payment (`payReachDates`), at most the 180 counted: daily costs run on past the plan, so no
 *  pay could cover them all. The calendar is then drawn through the same days. */
export function backOnTrackOf(
  input: ForecastInput,
  through: CalendarThrough,
  income: IncomeExpectation | readonly IncomeExpectation[] | null,
): BackOnTrack | null {
  if (incomeList(income).length === 0 || livePay(input).length === 0) return null
  if (through === 'plan') {
    const days = calendarDays(input, 'plan')
    return days === null ? null : backOnTrack(days)
  }
  const all = lookAheadDays(input)
  if (all === null) return null
  const short = all.find((day) => {
    const cents = centsOf(day)
    return cents !== null && cents < 0
  })
  if (short === undefined) return null
  let horizon = short.day
  for (const reach of payReachDates(input, income)) {
    const pay = all.find((day) => day.date === reach)
    if (pay !== undefined) horizon = Math.max(horizon, Math.min(LOOK_AHEAD_DAYS, pay.day + AFTER_PAY_DAYS))
  }
  return backOnTrack(all.filter((day) => day.day <= horizon))
}
