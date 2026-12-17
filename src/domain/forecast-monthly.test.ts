// Rows MF1 to MF8 of ticket 45, with the literals of the ticket. Row MF9 is the unedited fixture tests: forecast-fixtures,
// how-long, calendar-days, apply and return-values.
import { describe, expect, it } from 'vite-plus/test'
import { forecast, stepLedgers } from './forecast'
import { howLong } from './how-long'
import { foodInput, known, monthly, phoneInput, rentInput, sessionOf } from './monthly-test-support'
import { toForecastInput } from './to-forecast-input'
import type { ForecastInput, Session } from './types'

const inputOf = (session: Session): ForecastInput => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return input
}
const combinedAt = (input: ForecastInput, days: number[]) => {
  const run = stepLedgers(input, 180)
  return days.map((n) => run.days.find((d) => d.day === n)?.combined)
}
const complete = (cents: number) => ({ kind: 'complete', cents }) as const

const R = sessionOf(100000, [rentInput()], { unsure: true })
const S = sessionOf(400000, [rentInput()])
const C = sessionOf(100000, [phoneInput()])

describe('the forecast of a monthly cost', () => {
  it('MF1 Rent on a 14 day plan: $400 every day, and January rent owed later', () => {
    const result = forecast(inputOf(R))
    expect(result.days).toHaveLength(14)
    for (const day of result.days) expect(day.combined).toEqual(complete(40000))
    expect(result.endBalance).toEqual(complete(40000))
    expect(result.firstShortDay).toBeNull()
    expect(result.owedLater).toEqual([{ costId: 'c1', on: '2027-01-01', amount: known(60000) }])
  })

  it('MF2 the 180 days count every month of rent', () => {
    expect(combinedAt(inputOf(R), [31, 32, 63, 91, 122, 152, 180])).toEqual(
      [40000, -20000, -80000, -140000, -200000, -260000, -260000].map(complete),
    )
  })

  it('MF3 how long it lasts: short on Fri Jan 1, and rent carried through May 1', () => {
    const how = howLong(inputOf(R))
    expect(how?.outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 31, date: '2026-12-31' },
      firstShort: { day: 32, date: '2027-01-01', cents: -20000 },
      projected: complete(-20000),
    })
    expect(how?.pocketFirst).toBeNull()
    expect(how?.carried).toEqual([{ costId: 'c1', amount: known(60000), through: '2027-05-01', every: 'month' }])
  })

  it('MF4 with $4,000 the money lasts through the 180 days', () => {
    const input = inputOf(S)
    expect(combinedAt(input, [1, 32, 63, 91, 122, 152, 180])).toEqual(
      [340000, 280000, 220000, 160000, 100000, 40000, 40000].map(complete),
    )
    const how = howLong(input)
    expect(how?.outcome).toEqual({ kind: 'notShort', projected: complete(40000) })
    expect(how?.carried).toEqual([{ costId: 'c1', amount: known(60000), through: '2027-05-01', every: 'month' }])
  })

  it('MF5 a 31st falls on the last day of a shorter month and is the 31st again after it', () => {
    const input = inputOf(C)
    expect(combinedAt(input, [30, 31, 62, 90, 121, 151, 180])).toEqual(
      [100000, 90000, 80000, 70000, 60000, 50000, 50000].map(complete),
    )
    const run = stepLedgers(input, 180)
    const debitDates = run.days.filter((_, i) => (run.flows[i]?.costs.length ?? 0) > 0).map((d) => d.date)
    expect(debitDates).toEqual(['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
    const result = forecast(input)
    expect(result.owedLater).toEqual([{ costId: 'c1', on: '2026-12-31', amount: known(10000) }])
    expect(result.endBalance).toEqual(complete(100000))
  })

  it('MF6 an amount not known adds nothing and every figure says so', () => {
    const input = inputOf(sessionOf(100000, [rentInput({ amount: { kind: 'unknown' } })]))
    const missing = [{ reason: 'costAmountMissing', costId: 'c1' }]
    const run = stepLedgers(input, 180)
    for (const day of run.days) expect(day.combined).toEqual({ kind: 'partial', cents: 100000, missing })
    const how = howLong(input)
    expect(how?.outcome).toEqual({ kind: 'notShort', projected: { kind: 'partial', cents: 100000, missing } })
    expect(how?.carried[0]?.amount).toEqual({ kind: 'unknown' })
  })

  it('MF7 a route that needs a bank is subtracted from the combined figure and stays unresolved', () => {
    const input = inputOf(sessionOf(100000, [rentInput({ permitted: 'otherOrBank', assigned: 'unassigned' })]))
    const result = forecast(input)
    expect(result.days[0]?.combined).toEqual({
      kind: 'partial',
      cents: 40000,
      missing: [{ reason: 'methodUnresolved', costId: 'c1' }],
    })
    expect(result.days[0]?.cash).toEqual(complete(100000))
    expect(result.unresolved).toEqual([{ costId: 'c1', why: 'needsBankOrOther' }])
  })

  it('MF8 a last due date stops the rent and the carried list says where', () => {
    const input = inputOf(sessionOf(100000, [rentInput({ schedule: monthly(1, '2026-12-01', '2027-02-01') })]))
    expect(howLong(input)?.carried[0]?.through).toBe('2027-02-01')
    expect(combinedAt(input, [63, 91])).toEqual([complete(-80000), complete(-80000)])
  })

  it('a monthly cost whose only due date is inside the plan is not carried past it', () => {
    const input = inputOf(sessionOf(100000, [rentInput({ schedule: monthly(1, '2026-12-01', '2026-12-01') })]))
    expect(howLong(input)?.carried).toEqual([])
  })

  it('a daily cost beside it keeps its entry with no every key', () => {
    const input = inputOf(sessionOf(100000, [foodInput(), rentInput()]))
    const carried = howLong(input)?.carried ?? []
    expect(carried.map((c) => c.costId)).toEqual(['c1', 'c2'])
    expect('every' in (carried[0] ?? {})).toBe(false)
    expect(carried[1]?.every).toBe('month')
  })

  it('rent first due after the plan end is owed later and leaves the plan end balance alone', () => {
    const input = inputOf(sessionOf(100000, [rentInput({ schedule: monthly(1, '2027-01-01') })]))
    const result = forecast(input)
    expect(result.endBalance).toEqual(complete(100000))
    expect(result.owedLater).toEqual([{ costId: 'c1', on: '2027-01-01', amount: known(60000) }])
  })

  it('a day of the month that differs from the day of the first date is refused by the forecast', () => {
    const input = inputOf(R)
    const bad: ForecastInput = {
      ...input,
      costs: input.costs.map((c) => ({ ...c, schedule: { kind: 'monthly', dayOfMonth: 2, first: '2026-12-01' } })),
    }
    expect(() => forecast(bad)).toThrow(RangeError)
  })
})
