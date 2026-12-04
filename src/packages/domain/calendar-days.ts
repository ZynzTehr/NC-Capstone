// src/packages/domain/calendar-days.ts
// The day-by-day series the money picture draws as a calendar. Every figure comes from stepLedgers, the same code the
// forecast and "how long it lasts" run, so no figure is worked out a second way.
import { scanShortfalls, stepLedgers } from './forecast'
import { LOOK_AHEAD_DAYS } from './how-long'
import type { Amount, CostId, DatedCost, ForecastInput, LocalDate, Projected, WithdrawalId } from './types'

export type CalendarDay = {
  day: number
  date: LocalDate
  combined: Projected
  /** The combined money at the start of the day: the day before's end, or the counted usable total on the first day. */
  available: Projected
  /** What the forecast deducted from the combined money on this day, with what that total leaves out. */
  debitTotal: Projected
  cash: Projected
  card: Projected
  /** Costs with a single known date that falls on this day and counts. */
  oneOff: CostId[]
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

/** Which days a calendar draws. 'plan' is a plan length the person chose, 14 or 21 days: the plan's own days and no
 *  more. 'firstShort' is "I'm not sure": every day to the first combined short day, or every one of the 180 days
 *  counted when no day is short within them. */
export type CalendarThrough = 'plan' | 'firstShort'

/** One entry per day from the day the money was counted through the last day `through` names. Null when the combined
 *  starting figure is unavailable, as in howLong. */
export function calendarDays(input: ForecastInput, through: CalendarThrough = 'plan'): CalendarDays | null {
  const run = stepLedgers(input, LOOK_AHEAD_DAYS)
  if (run.usableTotal.kind === 'unavailable') return null
  const short = scanShortfalls(run.days).firstShortDay
  const lastDay =
    through === 'plan'
      ? input.window.lengthDays
      : short !== null
        ? Math.min(LOOK_AHEAD_DAYS, short.day)
        : LOOK_AHEAD_DAYS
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
        cash: d.cash,
        card: d.card,
        oneOff: input.costs.filter((cost) => oneOffDates(input, cost).includes(d.date)).map((cost) => cost.id),
        debits: flow.costs,
        fees: flow.fees,
      }
    })
}
