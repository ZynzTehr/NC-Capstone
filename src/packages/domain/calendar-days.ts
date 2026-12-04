// src/packages/domain/calendar-days.ts
// The day-by-day series the money picture draws as a calendar. Every figure comes from stepLedgers, the same code the
// forecast and "how long it lasts" run, so no figure is worked out a second way.
import { scanShortfalls, stepLedgers } from './forecast'
import { LOOK_AHEAD_DAYS } from './how-long'
import { addDays } from './dates'
import type { Amount, CostId, DatedCost, ForecastInput, LocalDate, Projected } from './types'

export type CalendarDay = {
  day: number
  date: LocalDate
  combined: Projected
  cash: Projected
  card: Projected
  /** Costs with a single known date that falls on this day and counts. */
  oneOff: CostId[]
  /** Every cost that comes due on this day and counts, in the order the costs were listed. */
  debits: CalendarDebit[]
}
export type CalendarDebit = { costId: CostId; amount: Amount }
export type CalendarDays = CalendarDay[]

/** The amount a cost takes on a date it counts on, or null when it does not count on that date. This only says which
 *  costs are due on a day. Every balance still comes from stepLedgers. */
function debitOn(input: ForecastInput, cost: DatedCost, date: LocalDate, lastDate: LocalDate): CalendarDebit | null {
  if (cost.paid.includes(date) || date < input.snapshot.asOf) return null
  const { schedule } = cost
  let amount: Amount | null = null
  if (schedule.kind === 'once') {
    const installments = input.effectiveInstallments.find((e) => e.costId === cost.id)
    if (installments !== undefined) {
      const hit = installments.installments.find((i) => i.on === date)
      if (hit !== undefined) amount = { kind: 'known', cents: hit.cents }
    } else if (schedule.on.kind === 'known' && schedule.on.date === date) amount = cost.amount
  } else {
    const last = schedule.last.kind === 'date' && schedule.last.date < lastDate ? schedule.last.date : lastDate
    if (date >= schedule.first && date <= last) amount = cost.amount
  }
  if (amount === null) return null
  const terms = input.confirmedTerms.find((t) => t.costId === cost.id)
  if (terms !== undefined && terms.through.kind === 'known' && date >= terms.from && date <= terms.through.date)
    amount = { kind: 'known', cents: terms.payment }
  return { costId: cost.id, amount }
}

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

/** One entry per day from the day the money was counted through the later of the plan end and the first combined
 *  short day, never past Day 180. Null when the combined starting figure is unavailable, as in howLong. */
export function calendarDays(input: ForecastInput): CalendarDays | null {
  const run = stepLedgers(input, LOOK_AHEAD_DAYS)
  if (run.usableTotal.kind === 'unavailable') return null
  const short = scanShortfalls(run.days).firstShortDay
  const lastDay = Math.min(LOOK_AHEAD_DAYS, Math.max(input.window.lengthDays, short?.day ?? 0))
  const runEnd = addDays(run.window.start, LOOK_AHEAD_DAYS - 1)
  return run.days
    .filter((d) => d.day <= lastDay)
    .map((d) => ({
      day: d.day,
      date: d.date,
      combined: d.combined,
      cash: d.cash,
      card: d.card,
      oneOff: input.costs.filter((cost) => oneOffDates(input, cost).includes(d.date)).map((cost) => cost.id),
      debits: input.costs.flatMap((cost) => debitOn(input, cost, d.date, runEnd) ?? []),
    }))
}
