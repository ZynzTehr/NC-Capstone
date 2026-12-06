// src/packages/domain/back-on-track.ts
// The one calendar day where expected income, if it arrived, would carry the money back to zero or above for every drawn
// day that follows. A what-if beside the figures: it reads the series the calendar already draws, adds no income to it and
// changes no figure.
import {
  bankCountedIn,
  calendarDays,
  lookAheadDays,
  payReachDates,
  type CalendarDay,
  type CalendarDays,
  type CalendarThrough,
} from './calendar-days'
import { addDays } from './dates'
import { LOOK_AHEAD_DAYS } from './how-long'
import { incomeList, payments } from './income'
import type { Cents, ForecastInput, IncomeExpectation, LocalDate, Projected } from './types'

export type BackOnTrack = {
  day: number
  /** The day to mark. */
  date: LocalDate
  /** The ring's pay day: the day of the first counted payment on or after the first short day. A payment's day is the
   *  later of its known pay and usable days inside the 180 counted. */
  payOn: LocalDate
  /** The day's combined money with every counted payment whose day is on or before it added once. Partial, with the
   *  day's own lines, when the day leaves something out, and partial too when `amountNotKnown` is true: the lines are then
   *  the day's own, which may be none, and the payment left out is named by the flag, never by an engine line. */
  whatIf: Projected
  /** The number of counted payments the what-if adds, when it is more than one. The key is absent for one, so the ring
   *  of one income reads as it always has. */
  added?: number
  /** True when a payment whose day is on or before the ring day was left out because its amount is not known. The key
   *  is absent otherwise. */
  amountNotKnown?: true
}

/** The what-if of one drawn day: its combined money with every counted payment whose day is on or before it added.
 *  `cents` is null when the day has no figure. */
export type WhatIfDay = {
  date: LocalDate
  cents: Cents | null
  added: number
  /** A payment on or before the day, and on or after the first drawn day, was left out for its unknown amount. */
  amountNotKnown: boolean
}

function centsOf(day: CalendarDay): Cents | null {
  return day.combined.kind === 'complete' || day.combined.kind === 'partial' ? day.combined.cents : null
}

type Paid = { day: LocalDate; cents: Cents | null }

/** The payments the what-if can add, by their day. A payment is counted when its amount is known and, for direct
 *  deposit, a bank account is counted toward the plan: bank money is in no figure otherwise, so it carries nothing back
 *  to zero. One whose amount is not known is listed with no cents. Payments whose day is before the first drawn day are
 *  never added: that money is in the balance the person typed or it is not. */
function paidOf(days: CalendarDays, incomes: readonly IncomeExpectation[], bankCounted: boolean): Paid[] {
  const first = days[0]
  if (first === undefined) return []
  // The days start on the day the money was last counted, which is after Day 1 once it has been counted again. Each
  // payment's day is measured from Day 1, as the calendar's reach is, so the ring and the reach share one day.
  const dayOne = addDays(first.date, 1 - first.day)
  return incomes.flatMap((income) => {
    if (income.method === 'directDeposit' && !bankCounted) return []
    const cents = income.amount.kind === 'known' ? income.amount.cents : null
    return payments(income, dayOne)
      .filter((payment) => payment.day >= first.date)
      .map((payment) => ({ day: payment.day, cents }))
  })
}

/** The what-if of every drawn day. A reading beside the figures: it changes no figure. */
export function whatIfSeries(
  days: CalendarDays,
  income: IncomeExpectation | readonly IncomeExpectation[] | null,
  bankCounted: boolean = false,
): WhatIfDay[] {
  const paid = paidOf(days, incomeList(income), bankCounted)
  return days.map((day) => {
    const due = paid.filter((p) => p.day <= day.date)
    const known = due.flatMap((p) => (p.cents === null ? [] : [p.cents]))
    const cents = centsOf(day)
    return {
      date: day.date,
      cents: cents === null ? null : known.reduce((sum, value) => sum + value, cents),
      added: known.length,
      amountNotKnown: known.length < due.length,
    }
  })
}

/** The day to mark, or null. The ring's pay day is the first counted payment's day on or after the first short day.
 *  The marked day is the first drawn day on or after it whose what-if, and the what-if of every later drawn day, is zero
 *  or above. For one income this is the rule of ticket 43. */
export function backOnTrack(
  days: CalendarDays,
  income: IncomeExpectation | readonly IncomeExpectation[] | null,
  bankCounted: boolean = false,
): BackOnTrack | null {
  const firstShort = days.find((day) => {
    const cents = centsOf(day)
    return cents !== null && cents < 0
  })
  if (firstShort === undefined) return null
  const counted = paidOf(days, incomeList(income), bankCounted).filter(
    (p) => p.cents !== null && p.day >= firstShort.date,
  )
  if (counted.length === 0) return null
  const payOn = counted.map((p) => p.day).reduce((a, b) => (a <= b ? a : b))
  const series = whatIfSeries(days, income, bankCounted)

  // The suffix of days whose what-if is zero or above, from the last day back.
  let from = days.length
  for (let i = series.length - 1; i >= 0; i--) {
    const cents = series[i]?.cents ?? null
    if (cents === null || cents < 0) break
    from = i
  }
  const index = days.findIndex((day, i) => day.date >= payOn && i >= from)
  const marked = days[index]
  const whatIf = series[index]
  if (marked === undefined || whatIf === undefined || whatIf.cents === null) return null
  const { combined } = marked
  const extra = {
    ...(whatIf.added > 1 ? { added: whatIf.added } : {}),
    ...(whatIf.amountNotKnown ? { amountNotKnown: true as const } : {}),
  }
  const base = { day: marked.day, date: marked.date, payOn }
  if (combined.kind === 'complete' && !whatIf.amountNotKnown)
    return { ...base, whatIf: { kind: 'complete', cents: whatIf.cents }, ...extra }
  if (combined.kind === 'complete' || combined.kind === 'partial') {
    const missing = combined.kind === 'partial' ? combined.missing : []
    return { ...base, whatIf: { kind: 'partial', cents: whatIf.cents, missing }, ...extra }
  }
  return null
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
  if (incomeList(income).length === 0) return null
  if (through === 'plan') {
    const days = calendarDays(input, 'plan')
    return days === null ? null : backOnTrack(days, income, bankCountedIn(input))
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
  return backOnTrack(
    all.filter((day) => day.day <= horizon),
    income,
    bankCountedIn(input),
  )
}
