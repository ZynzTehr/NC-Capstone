// src/packages/domain/calendar-days.ts
// The day-by-day series the money picture draws as a calendar. Every figure comes from stepLedgers, the same code the
// forecast and "how long it lasts" run, so no figure is worked out a second way.
import { addDays } from './dates'
import { orderKey, scanShortfalls, stepLedgers } from './forecast'
import { LOOK_AHEAD_DAYS } from './how-long'
import { incomeList, payments } from './income'
import { monthlyOn } from './monthly'
import type {
  Amount,
  Cents,
  CostId,
  DatedCost,
  ForecastInput,
  IncomeExpectation,
  LocalDate,
  Missing,
  Projected,
  WithdrawalId,
} from './types'

export type CalendarDay = {
  day: number
  date: LocalDate
  combined: Projected
  /** The combined money at the start of the day: the day before's end, or the counted usable total on the first day. */
  available: Projected
  /** What the forecast deducted from the combined money on this day, with what that total leaves out. */
  debitTotal: Projected
  /** The counted pay added to the combined money on this day, in cents. 0 on a day with none. */
  credits: Cents
  cash: Projected
  card: Projected
  /** Costs with a single known date that falls on this day and counts. */
  oneOff: CostId[]
  /** Monthly costs with an unpaid due date on this day, on or after the day the money was counted. */
  monthly: CostId[]
  /** Every cost that comes due on this day and counts, in the order the costs were listed. */
  debits: CalendarDebit[]
  /** The unreflected withdrawal fees deducted on this day. They are part of `debitTotal`. */
  fees: CalendarFee[]
}
/** A cost the forecast deducts on a day. `carriedFrom` is the day it was due when it was still owed at the count. */
export type CalendarDebit = { costId: CostId; amount: Amount; carriedFrom?: LocalDate }
/** A withdrawal fee the forecast deducts on a day. */
export type CalendarFee = { withdrawalId: WithdrawalId; amount: Amount }
export type CalendarDays = CalendarDay[]

function oneOffDates(input: ForecastInput, cost: DatedCost): LocalDate[] {
  if (cost.schedule.kind !== 'once') return []
  const installments = input.effectiveInstallments.find((e) => e.costId === cost.id)
  const dates =
    installments !== undefined
      ? installments.installments.map((i) => i.on)
      : cost.schedule.on.kind === 'known'
        ? [cost.schedule.on.date]
        : []
  return dates.filter((date) => !cost.paid.includes(date) && date >= input.snapshot.asOf)
}

function monthlyOnDay(input: ForecastInput, cost: DatedCost, date: LocalDate): boolean {
  const { schedule } = cost
  return (
    schedule.kind === 'monthly' && monthlyOn(schedule, date) && date >= input.snapshot.asOf && !cost.paid.includes(date)
  )
}

/** Which days a calendar draws. 'plan' is a plan length the person chose, 14 or 21 days: the plan's own days and no
 *  more. 'firstShort' is "I'm not sure": every day to the first combined short day, or every one of the 180 days
 *  counted when no day is short within them. */
export type CalendarThrough = 'plan' | 'firstShort'

/** The days drawn after a back-on-track day, or after the pay day, under "I'm not sure". It equals AFTER_PAY_DAYS in
 *  back-on-track.ts. */
const AFTER_MARK_DAYS = 7

/** The day an "I'm not sure" calendar must reach, and then run seven days past: the later of the kept income's known
 *  expected day and known usable day that lie inside the 180 days counted, or null when neither does. A day outside
 *  them is left out, so the later one inside still counts. `first` is Day 1. The income's amount is not read, so the calendar shows the
 *  "Pay expected" mark whether or not a back-on-track ring results. The ring is judged through the same seven days. */
export function payReachDate(income: IncomeExpectation | null, first: LocalDate): LocalDate | null {
  if (income === null) return null
  const last = addDays(first, LOOK_AHEAD_DAYS - 1)
  const inside = [income.expectedOn, income.usableOn].flatMap((value) =>
    value.kind === 'known' && value.date >= first && value.date <= last ? [value.date] : [],
  )
  return inside.length === 0 ? null : inside.reduce((a, b) => (a >= b ? a : b))
}

/** The days an "I'm not sure" calendar must reach, and then run seven days past: for each income, its reach payment's
 *  day. The reach payment is the income's first payment, by its day, on or after the first short day, or its latest
 *  payment's day when none is. With no short day there is none: the calendar already draws all 180 days. `first` is Day 1,
 *  the plan's start. The amounts are not read, and neither is whether a payment can ring. For one one-time income this
 *  is `payReachDate` whenever a day is short. */
export function payReachDates(
  input: ForecastInput,
  incomes: IncomeExpectation | readonly IncomeExpectation[] | null,
): LocalDate[] {
  const list = incomeList(incomes)
  if (list.length === 0) return []
  const run = counted(input)
  const short = run === null ? null : scanShortfalls(run.days).firstShortDay
  if (short === null) return []
  return list.flatMap((income) => {
    const days = payments(income, input.window.start).map((payment) => payment.day)
    const after = days.filter((day) => day >= short.date)
    if (days.length === 0) return []
    // The payments are in pay day order, and a usable gap can put their days out of it: read the days, not the place.
    if (after.length > 0) return [after.reduce((a, b) => (a <= b ? a : b))]
    return [days.reduce((a, b) => (a >= b ? a : b))]
  })
}

/** True when the person counts at least one bank account toward the plan. */
export function bankCountedIn(input: ForecastInput): boolean {
  const bank = input.snapshot.bank
  return bank?.checking?.counted === true || bank?.savings?.counted === true
}

type Run = NonNullable<ReturnType<typeof counted>>

function counted(input: ForecastInput) {
  const run = stepLedgers(input, LOOK_AHEAD_DAYS)
  return run.usableTotal.kind === 'unavailable' ? null : run
}

function daysThrough(input: ForecastInput, run: Run, lastDay: number): CalendarDays {
  return run.days
    .filter((d) => d.day <= lastDay)
    .map((d) => {
      const flow = run.flows.find((entry) => entry.day === d.day)
      if (flow === undefined) throw new RangeError('calendar: a day has no flow')
      return {
        day: d.day,
        date: d.date,
        combined: d.combined,
        available: flow.available,
        debitTotal: flow.debits,
        credits: flow.credits,
        cash: d.cash,
        card: d.card,
        oneOff: input.costs.filter((cost) => oneOffDates(input, cost).includes(d.date)).map((cost) => cost.id),
        monthly: input.costs.filter((cost) => monthlyOnDay(input, cost, d.date)).map((cost) => cost.id),
        debits: flow.costs,
        fees: flow.fees,
      }
    })
}

/** One entry per day from the day the money was counted through the last day `through` names. Null when the combined
 *  starting figure is unavailable, as in howLong. Under "I'm not sure" the days run through the later of the first
 *  short day and seven days after each `reachDate` (one income's pay day from `payReachDate`, or the list
 *  `payReachDates` gives), and also seven days after `markedDate`, a back-on-track day; never past the 180 days
 *  counted, and a date outside them adds nothing. A plan length the person chose draws its own days and no more,
 *  whatever the dates are. */
export function calendarDays(
  input: ForecastInput,
  through: CalendarThrough = 'plan',
  markedDate: LocalDate | null = null,
  reachDate: LocalDate | readonly LocalDate[] | null = null,
): CalendarDays | null {
  const run = counted(input)
  if (run === null) return null
  const short = scanShortfalls(run.days).firstShortDay
  let lastDay =
    through === 'plan'
      ? input.window.lengthDays
      : short !== null
        ? Math.min(LOOK_AHEAD_DAYS, short.day)
        : LOOK_AHEAD_DAYS
  if (through === 'firstShort') {
    // The days that justify the ring, and the days after the pay day, are drawn: seven days after each, at most the 180 counted.
    const reach = reachDate === null ? [] : typeof reachDate === 'string' ? [reachDate] : reachDate
    for (const date of [markedDate, ...reach]) {
      const found = date === null ? undefined : run.days.find((d) => d.date === date)
      if (found !== undefined) lastDay = Math.max(lastDay, Math.min(LOOK_AHEAD_DAYS, found.day + AFTER_MARK_DAYS))
    }
  }
  return daysThrough(input, run, lastDay)
}

/** Every day of the 180 counted, whatever the plan length. Read only to find a back-on-track day under "I'm not sure". */
export function lookAheadDays(input: ForecastInput): CalendarDays | null {
  const run = counted(input)
  return run === null ? null : daysThrough(input, run, LOOK_AHEAD_DAYS)
}

/** One calendar month of drawn days, in three figures: the money at the start of the month's first drawn day, what the
 *  forecast deducted over the month's drawn days, and the money at the end of its last drawn day. `available` is the
 *  day before's leftover, taken from the engine's own flows. `available` plus `credits` minus `debits` is `leftover`. */
export type MonthTotals = {
  /** The month as 'YYYY-MM'. */
  key: string
  firstDate: LocalDate
  lastDate: LocalDate
  available: Projected
  /** The counted pay the month's drawn days add, in cents. 0 when none. Available plus credits minus debits is leftover. */
  credits: Cents
  debits: Projected
  leftover: Projected
}

/** The total of a month's daily debits. An amount not known adds nothing and leaves its line in `missing`, as it does in
 *  the day; the total of a month never shows $0 for an unknown, because `formatDebits` handles the partial case. */
function sumDebits(list: Projected[], input: ForecastInput): Projected {
  let cents = 0
  const missing: Missing[] = []
  let unavailable = false
  for (const debit of list) {
    if (debit.kind === 'none') continue
    if (debit.kind === 'unavailable') unavailable = true
    else cents += debit.cents
    for (const m of debit.kind === 'complete' ? [] : debit.missing) {
      if (!missing.some((x) => JSON.stringify(x) === JSON.stringify(m))) missing.push(m)
    }
  }
  // The lines of a month are in the order of the engine's own list, as a day's are, and not in the order of the days.
  const ordered = missing
    .map((m) => ({ m, key: orderKey(input, m) }))
    .toSorted((a, b) => a.key[0]! - b.key[0]! || a.key[1]! - b.key[1]! || a.key[2]! - b.key[2]!)
    .map((x) => x.m)
  if (unavailable) return { kind: 'unavailable', missing: ordered }
  return ordered.length === 0 ? { kind: 'complete', cents } : { kind: 'partial', cents, missing: ordered }
}

/** The drawn days split by calendar month, in order. */
export function monthTotals(days: CalendarDays, input: ForecastInput): MonthTotals[] {
  const months: MonthTotals[] = []
  const groups = new Map<string, CalendarDays>()
  for (const day of days) {
    const key = day.date.slice(0, 7)
    const group = groups.get(key)
    if (group === undefined) groups.set(key, [day])
    else group.push(day)
  }
  for (const [key, group] of groups) {
    const first = group[0]
    const last = group[group.length - 1]
    if (first === undefined || last === undefined) continue
    months.push({
      key,
      firstDate: first.date,
      lastDate: last.date,
      available: first.available,
      credits: group.reduce((sum, d) => sum + d.credits, 0),
      debits: sumDebits(
        group.map((d) => d.debitTotal),
        input,
      ),
      leftover: last.combined,
    })
  }
  return months
}
