// src/packages/domain/back-on-track.ts
// The one calendar day where expected income, if it arrived, would carry the money back to zero or above for every drawn
// day that follows. A what-if beside the figures: it reads the series the calendar already draws, adds no income to it and
// changes no figure.
import { calendarDays, lookAheadDays, type CalendarDay, type CalendarDays, type CalendarThrough } from './calendar-days'
import { LOOK_AHEAD_DAYS } from './how-long'
import type { Cents, ForecastInput, IncomeExpectation, LocalDate, Projected } from './types'

export type BackOnTrack = {
  day: number
  /** The day to mark. */
  date: LocalDate
  /** The day the income is counted from: the day it can be used, else the day it is expected. */
  payOn: LocalDate
  /** The day's combined money with the income added once. Partial, with the day's own lines, when the day leaves something out. */
  whatIf: Projected
}

function centsOf(day: CalendarDay): Cents | null {
  return day.combined.kind === 'complete' || day.combined.kind === 'partial' ? day.combined.cents : null
}

function payDay(income: IncomeExpectation): LocalDate | null {
  if (income.usableOn.kind === 'known') return income.usableOn.date
  if (income.expectedOn.kind === 'known') return income.expectedOn.date
  return null
}

/** The day to mark, or null. The marked day is the first drawn day on or after the pay day whose what-if, and the what-if
 *  of every later drawn day, is zero or above, provided the first short day is on or before it. */
export function backOnTrack(days: CalendarDays, income: IncomeExpectation | null): BackOnTrack | null {
  if (income === null || income.amount.kind !== 'known') return null
  // Money paid into a bank is not counted: bank money is in no cash or card figure, so it carries nothing back to zero.
  if (income.method === 'directDeposit') return null
  const paid = income.amount.cents
  const payOn = payDay(income)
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

/** The days judged after the pay day under "I'm not sure". */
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
    return days === null ? null : backOnTrack(days, income)
  }
  const all = lookAheadDays(input)
  const payOn = payDay(income)
  if (all === null || payOn === null) return null
  const pay = all.find((day) => day.date === payOn)
  if (pay === undefined) return null
  const horizon = Math.min(LOOK_AHEAD_DAYS, pay.day + AFTER_PAY_DAYS)
  return backOnTrack(
    all.filter((day) => day.day <= horizon),
    income,
  )
}
