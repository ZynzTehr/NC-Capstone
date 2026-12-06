// src/packages/domain/back-on-track.ts
// The one calendar day where expected income, if it arrived, would carry the money back to zero or above for every drawn
// day that follows. A what-if beside the figures: it reads the series the calendar already draws, adds no income to it and
// changes no figure.
import {
  bankCountedIn,
  calendarDays,
  lookAheadDays,
  payReachDate,
  type CalendarDay,
  type CalendarDays,
  type CalendarThrough,
} from './calendar-days'
import { addDays } from './dates'
import { LOOK_AHEAD_DAYS } from './how-long'
import type { Cents, ForecastInput, IncomeExpectation, LocalDate, Projected } from './types'

export type BackOnTrack = {
  day: number
  /** The day to mark. */
  date: LocalDate
  /** The day the income is counted from: the later of its known expected and usable days inside the 180 counted. */
  payOn: LocalDate
  /** The day's combined money with the income added once. Partial, with the day's own lines, when the day leaves something out. */
  whatIf: Projected
}

function centsOf(day: CalendarDay): Cents | null {
  return day.combined.kind === 'complete' || day.combined.kind === 'partial' ? day.combined.cents : null
}

/** The day to mark, or null. The marked day is the first drawn day on or after the pay day whose what-if, and the what-if
 *  of every later drawn day, is zero or above, provided the first short day is on or before it. */
export function backOnTrack(
  days: CalendarDays,
  income: IncomeExpectation | null,
  bankCounted: boolean = false,
): BackOnTrack | null {
  if (income === null || income.amount.kind !== 'known') return null
  // Money paid into a bank joins the combined figure only when the person counts a bank account toward the plan. With
  // none counted, bank money is in no figure, so it carries nothing back to zero.
  if (income.method === 'directDeposit' && !bankCounted) return null
  const paid = income.amount.cents
  const first = days[0]
  // The days start on the day the money was last counted, which is after Day 1 once it has been counted again. The pay
  // day is measured from Day 1, as the calendar's reach is, so the ring and the reach always share one pay day.
  const payOn = first === undefined ? null : payReachDate(income, addDays(first.date, 1 - first.day))
  if (payOn === null || !days.some((day) => day.date === payOn)) return null
  const firstShort = days.find((day) => {
    const cents = centsOf(day)
    return cents !== null && cents < 0
  })
  if (firstShort === undefined) return null

  // The suffix of days whose what-if is zero or above, from the last day back.
  let from = days.length
  for (let i = days.length - 1; i >= 0; i--) {
    const day = days[i]
    const cents = day === undefined ? null : centsOf(day)
    if (cents === null || cents + paid < 0) break
    from = i
  }
  const marked = days.find((day, i) => day.date >= payOn && i >= from)
  if (marked === undefined || marked.date < firstShort.date) return null
  const { combined } = marked
  if (combined.kind === 'complete')
    return { day: marked.day, date: marked.date, payOn, whatIf: { kind: 'complete', cents: combined.cents + paid } }
  if (combined.kind === 'partial') {
    return {
      day: marked.day,
      date: marked.date,
      payOn,
      whatIf: { kind: 'partial', cents: combined.cents + paid, missing: combined.missing },
    }
  }
  return null
}

/** The days judged after the pay day, the later of the known expected and usable days, under "I'm not sure". */
export const AFTER_PAY_DAYS = 7 // calendar-days.ts draws the same seven days (AFTER_MARK_DAYS)

/** The mark for a session's income. A plan length the person chose is judged on its own days. Under "I'm not sure" the
 *  calendar has no fixed end, so the days judged are the days through seven days after the pay day, at most the 180
 *  counted: daily costs run on past the plan, so no pay could cover them all. The calendar is then drawn through the
 *  same days. */
export function backOnTrackOf(
  input: ForecastInput,
  through: CalendarThrough,
  income: IncomeExpectation | null,
): BackOnTrack | null {
  if (income === null) return null
  if (through === 'plan') {
    const days = calendarDays(input, 'plan')
    return days === null ? null : backOnTrack(days, income, bankCountedIn(input))
  }
  const all = lookAheadDays(input)
  // The days judged are the days the calendar draws: seven days after the later of the known expected and usable days.
  const reach = payReachDate(income, input.window.start)
  if (all === null || reach === null) return null
  const pay = all.find((day) => day.date === reach)
  if (pay === undefined) return null
  const horizon = Math.min(LOOK_AHEAD_DAYS, pay.day + AFTER_PAY_DAYS)
  return backOnTrack(
    all.filter((day) => day.day <= horizon),
    income,
    bankCountedIn(input),
  )
}
