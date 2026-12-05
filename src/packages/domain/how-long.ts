// src/packages/domain/how-long.ts
// How long the money lasts: the entered costs carried up to 180 days from Day 1.
// It runs the same ledger arithmetic as the forecast; see stepLedgers in ./forecast.
import { scanShortfalls, stepLedgers } from './forecast'
import type { Amount, CostId, DayBalances, ForecastInput, LocalDate, Projected, ShortDay } from './types'

export const LOOK_AHEAD_DAYS = 180

export type HowLongDay = { day: number; date: LocalDate }
/** A daily or monthly cost carried past the plan end. `every` is 'month' for a monthly cost; a daily entry has no key. */
export type CarriedCost = { costId: CostId; amount: Amount; through: LocalDate; every?: 'month' }
export type HowLongPocket = {
  pocket: 'cash' | 'card' | 'bank'
  day: number
  date: LocalDate
  projected: Projected
}
export type HowLongOutcome =
  | { kind: 'short'; lastCovered: HowLongDay | null; firstShort: ShortDay; projected: Projected }
  | { kind: 'notShort'; projected: Projected }
export type HowLong = {
  lookAheadEnd: LocalDate
  /** The day number of the day the money was counted. The run starts on it. */
  asOfDay: number
  outcome: HowLongOutcome
  /** The earliest single-pocket shortfall in the run, when it comes before the combined first short day or the
   *  combined figure is never short. */
  pocketFirst: HowLongPocket | null
  pocketAfterPlan: HowLongPocket | null
  carried: CarriedCost[]
}

function pocketOf(entry: DayBalances, pocket: HowLongPocket['pocket']): Projected {
  if (pocket === 'cash') return entry.cash
  if (pocket === 'card') return entry.card
  if (entry.bank === undefined) throw new RangeError('forecast: the bank pocket has no figure on its short day')
  return entry.bank
}

/** Null when the combined starting figure is unavailable, as in the forecast. */
export function howLong(input: ForecastInput): HowLong | null {
  const run = stepLedgers(input, LOOK_AHEAD_DAYS)
  if (run.usableTotal.kind === 'unavailable') return null
  const last = run.days.at(-1)
  if (last === undefined) throw new RangeError('forecast: the plan has no days')
  const scan = scanShortfalls(run.days)

  let outcome: HowLongOutcome
  const short = scan.firstShortDay
  if (short !== null) {
    const at = run.days.findIndex((d) => d.day === short.day)
    const entry = run.days[at]
    const before = at > 0 ? run.days[at - 1] : undefined
    if (entry === undefined) throw new RangeError('forecast: the first short day is not in the run')
    outcome = {
      kind: 'short',
      lastCovered: before === undefined ? null : { day: before.day, date: before.date },
      firstShort: short,
      projected: entry.combined,
    }
  } else {
    outcome = { kind: 'notShort', projected: last.combined }
  }

  let pocketFirst: HowLongPocket | null = null
  const pocket = scan.pocketShortfall
  if (pocket !== null && (outcome.kind === 'notShort' || pocket.day < outcome.firstShort.day)) {
    const entry = run.days.find((d) => d.day === pocket.day)
    if (entry === undefined) throw new RangeError('forecast: the pocket short day is not in the run')
    pocketFirst = {
      pocket: pocket.pocket,
      day: pocket.day,
      date: pocket.date,
      projected: pocketOf(entry, pocket.pocket),
    }
  }
  const pocketAfterPlan = pocketFirst !== null && pocketFirst.day > input.window.lengthDays ? pocketFirst : null

  return { lookAheadEnd: last.date, asOfDay: run.asOfDay, outcome, pocketFirst, pocketAfterPlan, carried: run.pastPlan }
}
