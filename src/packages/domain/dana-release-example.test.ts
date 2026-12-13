// src/packages/domain/dana-release-example.test.ts
// Pins the owner's 2026-12-11 Demo Day Dana example ($4,000 release card, 45 days, $8.99/mo card fee, $5/day transit)
// and John's 14-day $140 cash / $38 card example with Prepaid phone.
import { describe, expect, test } from 'vite-plus/test'
import { apply } from './apply'
import {
  danaExampleSession,
  exampleSessions,
  johnExampleSession,
  tomasExampleSession,
  gusExampleSession,
} from './fixtures'
import { forecast } from './forecast'
import { decodeResume, encodeResume } from './resume-code'
import { toReturnValues } from './return-values'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'

describe('Dana ($4,000 release card, 45 days) and John ($140 cash / $38 card, 14 days)', () => {
  test('Dana example loads with $0 cash, $4,000 release card, $8.99/mo fee, $5/day transit and runs short Day 32', () => {
    const res = apply(emptySession, { type: 'loadExample', example: 'dana' })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.session).toEqual(danaExampleSession)
    expect(res.session.fictional).toBe('dana')
    expect(res.session.plan).toEqual({ start: '2026-12-01', lengthDays: 45 })
    expect(res.session.snapshot?.cash).toEqual({ kind: 'known', cents: 0 })
    expect(res.session.snapshot?.card).toEqual({ amount: { kind: 'known', cents: 400000 }, access: 'available' })
    expect(res.session.costs.map((cost) => cost.label)).toEqual([
      'Security deposit',
      'Rent or housing',
      'Release-card monthly fee',
      'Prepaid phone',
      'State ID and copies',
      'Work clothes and shoes',
      'Food',
      'Transit',
    ])
    expect(res.session.costs.some((cost) => cost.kind === 'voluntaryHousehold')).toBe(false)

    const input = toForecastInput(res.session)
    expect(input).not.toBeNull()
    if (input === null) return
    const out = forecast(input)
    expect(out.usableTotal).toEqual({ kind: 'complete', cents: 400000 })
    // Day 1: 400000 - 140000 - 140000 - 899 - 7500 - 1200 - 500 = 109901 ($1,099.01)
    expect(out.days[0]?.combined).toEqual({ kind: 'complete', cents: 109901 })
    // Day 31 (Dec 31): $364.01 left before month 2 rent + card fee hit on Jan 1
    expect(out.days[30]?.combined).toEqual({ kind: 'complete', cents: 36401 })
    // Day 32 (Jan 1): 36401 - 140000 - 899 - 1700 = -106198 (-$1,061.98)
    expect(out.firstShortDay).toEqual({ date: '2027-01-01', day: 32, cents: -106198 })
    // Day 45 (Jan 14): -106198 - 13 * 1700 = -128298 (-$1,282.98)
    expect(out.endBalance).toEqual({ kind: 'complete', cents: -128298 })
    expect(out.unresolved).toEqual([])
  })

  test('Dana resume code encodes and round-trips cleanly with fictional mark dana', () => {
    const values = toReturnValues(danaExampleSession)
    expect(values).not.toBeNull()
    if (values === null) return
    const encoded = encodeResume(values, 'dana')
    expect(encoded.ok).toBe(true)
    if (!encoded.ok) return
    const decoded = decodeResume(encoded.words)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.fictional).toBe('dana')
    expect(decoded.values).toEqual(values)
  })

  test('John example carries the 14-day $140 cash / $38 card plan with Prepaid phone and Day 11 -$7, Day 14 -$37', () => {
    const res = apply(emptySession, { type: 'loadExample', example: 'john' })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.session).toEqual(johnExampleSession)
    expect(res.session.fictional).toBe('john')
    expect(res.session.costs.map((cost) => cost.label)).toEqual(['Food', 'Bus', 'Prepaid phone', 'Family contribution'])
    expect(res.session.costs.some((cost) => cost.kind === 'voluntaryHousehold')).toBe(false)

    const input = toForecastInput(res.session)
    expect(input).not.toBeNull()
    if (input === null) return
    const out = forecast(input)
    expect(out.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
    expect(out.firstShortDay).toEqual({ date: '2026-12-11', day: 11, cents: -700 })
    expect(out.endBalance).toEqual({ kind: 'complete', cents: -3700 })

    const values = toReturnValues(johnExampleSession)
    expect(values).not.toBeNull()
    if (values === null) return
    const encoded = encodeResume(values, 'john')
    expect(encoded.ok).toBe(true)
    if (!encoded.ok) return
    const decoded = decodeResume(encoded.words)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.fictional).toBe('john')
    expect(decoded.values).toEqual(values)
  })

  test('no shipped example uses voluntaryHousehold or vague Contact labels', () => {
    expect(Object.keys(exampleSessions)).toEqual([
      'dana',
      'john',
      'renee',
      'alma',
      'tomas',
      'wendell',
      'noor',
      'lena',
      'gus',
      'payday',
    ])
    for (const session of Object.values(exampleSessions)) {
      expect(session.costs.some((cost) => cost.kind === 'voluntaryHousehold')).toBe(false)
      expect(session.costs.some((cost) => cost.label === 'Contact')).toBe(false)
    }
    expect(tomasExampleSession.costs.find((c) => c.id === 'c4')?.label).toBe('Calling card')
    expect(gusExampleSession.costs.find((c) => c.id === 'c3')?.label).toBe('Calling card')
  })
})
