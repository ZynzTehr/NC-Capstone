// Rows EP1, EP6, EP7 and EC4 of ticket 47: paper for a plan of any length, and ticket 45's monthly lines on a long plan.
import { describe, expect, it } from 'vite-plus/test'
import { forecast } from './forecast'
import { countedOn, known, monthly, rentInput, run, sessionOf } from './monthly-test-support'
import { danaExampleSession } from './fixtures'
import { replayReturnValues, toReturnValues } from './return-values'
import { toForecastInput } from './to-forecast-input'
import type { Session } from './types'

const valuesOf = (session: Session) => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no return values')
  return values
}
const rentLine = (line: number, schedule: unknown) => ({
  line,
  label: 'Rent',
  amount: known(60000),
  schedule,
  permitted: 'cash',
  assigned: 'cash',
  kind: 'otherBill',
  issuer: 'notApplicable',
})
/** Rent due on the 5th from 2026-12-05, on a 60 day plan from 2026-12-01 (end 2027-01-29). */
const rent5 = (): Session => sessionOf(500000, [rentInput({ schedule: monthly(5, '2026-12-05') })], { lengthDays: 60 })

describe('line 2 for any plan length (row EP1)', () => {
  it('keeps 14 and 21', () => {
    expect(valuesOf(danaExampleSession).planLength).toBe(14)
    expect(valuesOf(sessionOf(1000, [], { lengthDays: 21 })).planLength).toBe(21)
    expect(valuesOf(sessionOf(1000, [], { lengthDays: 10 })).planLength).toBe(10)
  })
})

describe('a monthly cost on a long plan (rows EP6, EP7)', () => {
  it('EP6 one open monthly line', () => {
    const values = valuesOf(rent5())
    expect(values.costs).toEqual([rentLine(9, { kind: 'monthly', first: '2026-12-05' })])
    const replayed = replayReturnValues(values)
    if (!replayed.result.ok) throw new Error('rejected')
    const result = forecast(
      (() => {
        const input = toForecastInput(replayed.result.session)
        if (input === null) throw new Error('no input')
        return input
      })(),
    )
    expect(result.owedLater.map((o) => o.on)).toEqual(['2027-02-05'])
  })

  it('EP7 a paid middle occurrence splits the line', () => {
    const paid = run(rent5(), { type: 'markPaid', costId: 'c1', on: '2027-01-05' })
    expect(valuesOf(paid).costs).toEqual([
      rentLine(9, { kind: 'monthly', first: '2026-12-05', last: '2026-12-05' }),
      rentLine(10, { kind: 'monthly', first: '2027-02-05' }),
    ])
  })

  it('EP7 counted on Day 40, two past occurrences are one-day lines', () => {
    const late = countedOn(rent5(), '2027-01-09', 400000)
    expect(valuesOf(late).costs).toEqual([
      rentLine(9, { kind: 'once', on: '2026-12-05' }),
      rentLine(10, { kind: 'once', on: '2027-01-05' }),
      rentLine(11, { kind: 'monthly', first: '2027-02-05' }),
    ])
  })
})

describe('line 2 out of range (row EC4)', () => {
  it('maps 181 to line 2', () => {
    const values = { ...valuesOf(sessionOf(1000, [], { lengthDays: 10 })), planLength: 181 }
    const replayed = replayReturnValues(values)
    expect(replayed.result).toEqual({ ok: false, errors: [{ line: 2, rejection: { kind: 'planLengthOutOfRange' } }] })
  })
})
