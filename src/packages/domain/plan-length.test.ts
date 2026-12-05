import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { calendarDays } from './calendar-days'
import { forecast } from './forecast'
import { LOOK_AHEAD_DAYS, howLong } from './how-long'
import { MAX_PLAN_DAYS, dayOf, planWindow } from './plan-window'
import { updateDayState } from './return-update'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type { Command, CostInput, DayBalances, ForecastInput, Rejection, Session, SnapshotInput } from './types'
import { planLengthText } from './words'

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const rejected = (session: Session, command: Command): Rejection => {
  const result = apply(session, command)
  if (result.ok) throw new Error('expected a rejection')
  expect(result.session).toBe(session)
  return result.rejection
}
const snapshot = (cents: number): SnapshotInput => ({
  time: null,
  cash: { kind: 'known', cents },
  card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
})
const food = (first: string): CostInput => ({
  label: 'Food',
  amount: { kind: 'known', cents: 1000 },
  schedule: { kind: 'daily', first, last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
})
/** A session counted on Day 1 with Food through plan end. */
function foodPlan(start: string, lengthDays: number, cash: number): Session {
  return run(
    emptySession,
    { type: 'setPlan', start, lengthDays },
    { type: 'setSnapshot', snapshot: snapshot(cash) },
    { type: 'addCost', cost: food(start) },
  )
}
const inputOf = (session: Session): ForecastInput => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no input')
  return input
}
const dayRow = (days: DayBalances[], n: number): DayBalances => {
  const found = days.find((d) => d.day === n)
  if (found === undefined) throw new Error(`no day ${n}`)
  return found
}
const planOn = (lengthDays: number) => ({ start: '2026-12-01', lengthDays })
const dayAt = (n: number): string => new Date(Date.UTC(2026, 11, 1 + n - 1)).toISOString().slice(0, 10)

describe('the plan window (rows EA1, EA2)', () => {
  it('MAX_PLAN_DAYS equals the look-ahead', () => {
    expect(MAX_PLAN_DAYS).toBe(180)
    expect(MAX_PLAN_DAYS).toBe(LOOK_AHEAD_DAYS)
  })

  it('EA1 a 10 day plan', () => {
    const session = run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 10 })
    const planned = planWindow(session.plan!)
    expect(planned.end).toBe('2026-12-10')
    expect(planned.lengthDays).toBe(10)
    expect(planned.days).toHaveLength(10)
    expect(dayOf(session.plan!, '2026-12-10')).toBe(10)
    expect(dayOf(session.plan!, '2026-12-11')).toBeNull()
  })

  it('EA2 accepts 1 and 180, refuses the rest', () => {
    const one = run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 1 })
    expect(one.plan).toEqual({ start: '2026-12-01', lengthDays: 1 })
    const long = run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 180 })
    expect(planWindow(long.plan!).end).toBe('2027-05-29')
    for (const bad of [0, 181, 14.5, -1, Number.NaN]) {
      expect(rejected(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: bad })).toEqual({
        kind: 'planLengthOutOfRange',
      })
    }
  })
})

describe('shortening a plan (row EA3)', () => {
  it('refuses a count after the new end, then accepts a later end', () => {
    const base = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 30 },
      { type: 'setSnapshot', snapshot: snapshot(5000) },
    )
    const counted = run(base, { type: 'replaceSnapshot', asOf: '2026-12-25', snapshot: snapshot(4000) })
    expect(rejected(counted, { type: 'setPlan', start: '2026-12-01', lengthDays: 20 })).toEqual({
      kind: 'planLengthInUse',
    })
    expect(run(counted, { type: 'setPlan', start: '2026-12-01', lengthDays: 25 }).plan?.lengthDays).toBe(25)
  })

  it('refuses a daily cost that runs past the new end', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 30 },
      { type: 'setSnapshot', snapshot: snapshot(5000) },
      {
        type: 'addCost',
        cost: {
          ...food('2026-12-01'),
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-22' } },
        },
      },
    )
    expect(rejected(session, { type: 'setPlan', start: '2026-12-01', lengthDays: 20 })).toEqual({
      kind: 'planLengthInUse',
    })
  })

  it('accepts a one-time cost after the new end, listed as owed later', () => {
    const session = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 30 },
      { type: 'setSnapshot', snapshot: snapshot(5000) },
      {
        type: 'addCost',
        cost: { ...food('2026-12-01'), schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-25' } } },
      },
    )
    const shorter = run(session, { type: 'setPlan', start: '2026-12-01', lengthDays: 20 })
    expect(shorter.plan?.lengthDays).toBe(20)
    expect(forecast(inputOf(shorter)).owedLater.map((o) => o.on)).toEqual(['2026-12-25'])
  })
})

describe('extendPlan with a length (rows EA4 to EA6)', () => {
  it('EA4 14 to 21 gives what the old command gave', () => {
    const before: Session = {
      ...run(
        emptySession,
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true },
        { type: 'setSnapshot', snapshot: snapshot(5000) },
        { type: 'addCost', cost: food('2026-12-01') },
      ),
    }
    expect(before.planLengthUnsure).toBe(true)
    const after = run(before, { type: 'extendPlan', lengthDays: 21 })
    expect(after).toEqual({ ...before, plan: { start: '2026-12-01', lengthDays: 21 }, planLengthUnsure: false })
  })

  it('EA5 accepts a longer plan, refuses the rest', () => {
    const ten = run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 10 })
    expect(run(ten, { type: 'extendPlan', lengthDays: 12 }).plan?.lengthDays).toBe(12)
    const twentyOne = run(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 21 })
    for (const same of [10, 9, 21]) {
      expect(rejected(twentyOne, { type: 'extendPlan', lengthDays: same })).toEqual({ kind: 'planAlreadyLong' })
    }
    expect(rejected(twentyOne, { type: 'extendPlan', lengthDays: 181 })).toEqual({ kind: 'planLengthOutOfRange' })
    expect(rejected(emptySession, { type: 'extendPlan', lengthDays: 21 })).toEqual({ kind: 'noPlan' })
  })

  it('EA6 the day state after the end', () => {
    expect(updateDayState(planOn(14), '2026-12-01', dayAt(17))).toBe('afterEndCanExtend')
    expect(updateDayState(planOn(14), '2026-12-01', dayAt(180))).toBe('afterEndCanExtend')
    expect(updateDayState(planOn(14), '2026-12-01', dayAt(181))).toBe('afterEnd')
    expect(updateDayState(planOn(180), '2026-12-01', dayAt(181))).toBe('afterEnd')
    expect(updateDayState(planOn(10), '2026-12-01', dayAt(12))).toBe('afterEndCanExtend')
  })
})

describe('the forecast on any plan length (rows EF1 to EF6, EF8)', () => {
  it('EF1 10 days', () => {
    const r = forecast(inputOf(foodPlan('2026-12-01', 10, 10000)))
    expect(r.window).toEqual({ start: '2026-12-01', end: '2026-12-10', lengthDays: 10 })
    expect(r.days).toHaveLength(10)
    expect(r.days[0]?.day).toBe(1)
    expect(r.days[9]?.day).toBe(10)
    expect(dayRow(r.days, 1).combined).toEqual({ kind: 'complete', cents: 9000 })
    expect(dayRow(r.days, 10).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.endBalance).toEqual({ kind: 'complete', cents: 0 })
    expect(r.gapCents).toBe(0)
    expect(r.firstShortDay).toBeNull()
  })

  it('EF2 10 days, 5 dollars short', () => {
    const r = forecast(inputOf(foodPlan('2026-12-01', 10, 9500)))
    expect(dayRow(r.days, 9).combined).toEqual({ kind: 'complete', cents: 500 })
    expect(dayRow(r.days, 10).combined).toEqual({ kind: 'complete', cents: -500 })
    expect(r.firstShortDay).toEqual({ day: 10, date: '2026-12-10', cents: -500 })
    expect(r.gapCents).toBe(500)
  })

  it('EF3 30 days across a month end', () => {
    const r = forecast(inputOf(foodPlan('2026-12-20', 30, 30000)))
    expect(r.window.end).toBe('2027-01-18')
    expect(r.days).toHaveLength(30)
    expect(dayRow(r.days, 12).date).toBe('2026-12-31')
    expect(dayRow(r.days, 13).date).toBe('2027-01-01')
    expect(dayRow(r.days, 30).date).toBe('2027-01-18')
    expect(dayRow(r.days, 30).combined).toEqual({ kind: 'complete', cents: 0 })
    const short = forecast(inputOf(foodPlan('2026-12-20', 30, 29500)))
    expect(dayRow(short.days, 29).combined).toEqual({ kind: 'complete', cents: 500 })
    expect(dayRow(short.days, 30).combined).toEqual({ kind: 'complete', cents: -500 })
    expect(short.firstShortDay).toEqual({ day: 30, date: '2027-01-18', cents: -500 })
  })

  it('EF4 180 days', () => {
    const r = forecast(inputOf(foodPlan('2026-12-01', 180, 180000)))
    expect(r.window.end).toBe('2027-05-29')
    expect(r.days).toHaveLength(180)
    expect(dayRow(r.days, 31).date).toBe('2026-12-31')
    expect(dayRow(r.days, 62).date).toBe('2027-01-31')
    expect(dayRow(r.days, 90).date).toBe('2027-02-28')
    expect(dayRow(r.days, 180).date).toBe('2027-05-29')
    expect(dayRow(r.days, 180).combined).toEqual({ kind: 'complete', cents: 0 })
    const short = forecast(inputOf(foodPlan('2026-12-01', 180, 179500)))
    expect(short.firstShortDay).toEqual({ day: 180, date: '2027-05-29', cents: -500 })
  })

  it('EF5 1 day', () => {
    const r = forecast(inputOf(foodPlan('2026-12-01', 1, 1000)))
    expect(r.window.end).toBe('2026-12-01')
    expect(r.days).toHaveLength(1)
    expect(r.endBalance).toEqual({ kind: 'complete', cents: 0 })
  })

  it('EF6 a leap year', () => {
    const r = forecast(inputOf(foodPlan('2027-12-01', 91, 91000)))
    expect(r.window.end).toBe('2028-02-29')
    expect(dayRow(r.days, 90).date).toBe('2028-02-28')
    expect(dayRow(r.days, 91).date).toBe('2028-02-29')
  })

  it('EF8 how long the 10 day plan lasts', () => {
    const h = howLong(inputOf(foodPlan('2026-12-01', 10, 10000)))
    expect(h).not.toBeNull()
    expect(h?.lookAheadEnd).toBe('2027-05-29')
    expect(h?.carried).toEqual([{ costId: 'c1', amount: { kind: 'known', cents: 1000 }, through: '2027-05-29' }])
    expect(h?.outcome.kind).toBe('short')
    if (h?.outcome.kind === 'short') {
      expect(h.outcome.lastCovered).toEqual({ day: 10, date: '2026-12-10' })
      expect(h.outcome.firstShort).toEqual({ day: 11, date: '2026-12-11', cents: -1000 })
    }
  })

  it("draws a chosen plan's own days and no more", () => {
    const days = calendarDays(inputOf(foodPlan('2026-12-01', 10, 10000)), 'plan')
    expect(days).toHaveLength(10)
  })
})

describe('the length in words (row EW1)', () => {
  it('reads 1 day and n days', () => {
    expect([1, 10, 14, 21, 30, 180].map(planLengthText)).toEqual([
      '1 day',
      '10 days',
      '14 days',
      '21 days',
      '30 days',
      '180 days',
    ])
  })
})
