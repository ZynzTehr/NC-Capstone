import { describe, expect, it } from 'vite-plus/test'
import {
  danaAgreed20,
  danaAgreed37,
  danaAgreed37Delay21,
  danaOriginal,
  danaPreWithdrawal,
  danaPreWithdrawalCardFood,
  danaReturnDay7End,
  reneeOriginal,
} from './fixtures'
import { forecast, scanShortfalls, stepLedgers } from './forecast'
import { LOOK_AHEAD_DAYS, howLong } from './how-long'
import type { Amount, DatedCost, ForecastInput, LocalDate, Withdrawal } from './types'

const cash = (cents: number): Amount => ({ kind: 'known', cents })
const complete = (cents: number) => ({ kind: 'complete', cents }) as const

function plain(o: {
  cash: Amount
  card?: ForecastInput['snapshot']['card']
  lengthDays?: 14 | 21
  asOf?: LocalDate
  costs?: DatedCost[]
  withdrawals?: Withdrawal[]
}): ForecastInput {
  return {
    window: { start: '2026-12-01', lengthDays: o.lengthDays ?? 14 },
    snapshot: {
      asOf: o.asOf ?? '2026-12-01',
      cash: o.cash,
      card: o.card ?? { amount: { kind: 'notApplicable' }, access: 'unknown' },
    },
    costs: o.costs ?? [],
    withdrawals: o.withdrawals ?? [],
    effectiveInstallments: [],
    confirmedTerms: [],
  }
}
const food10: DatedCost = {
  id: 'c1',
  label: 'Food',
  amount: cash(1000),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}
const other = (over: Partial<DatedCost>): DatedCost => ({ ...food10, id: 'c2', ...over })
const once = (on: LocalDate) => ({ kind: 'once', on: { kind: 'known', date: on } }) as const

const combinedOn = (input: ForecastInput, n: number) => stepLedgers(input, 180).days.find((d) => d.day === n)?.combined
const need = <T>(value: T | null): T => {
  if (value === null) throw new Error('howLong gave null')
  return value
}
const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}
const phoneOn = (date: LocalDate) =>
  plain({ cash: cash(10000), costs: [other({ label: 'Phone', amount: cash(20000), schedule: once(date) })] })
const carriedFood = { costId: 'c1', amount: cash(1000), through: '2027-05-29' }

describe('howLong with the fixtures', () => {
  it('H1 Dana original: short on Day 11, the same as the forecast', () => {
    expect(combinedOn(danaOriginal, 4)).toEqual(complete(12300))
    expect(combinedOn(danaOriginal, 5)).toEqual(complete(5300))
    expect(combinedOn(danaOriginal, 10)).toEqual(complete(300))
    expect(combinedOn(danaOriginal, 11)).toEqual(complete(-700))
    expect(howLong(danaOriginal)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 10, date: '2026-12-10' },
        firstShort: { day: 11, date: '2026-12-11', cents: -700 },
        projected: complete(-700),
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [
        { costId: 'c1', amount: cash(600), through: '2027-05-29' },
        { costId: 'c2', amount: cash(400), through: '2027-05-29' },
      ],
    })
    expect(forecast(danaOriginal).firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })

  it('H2 Renee original: $0 on Day 11 is covered, short on Day 12', () => {
    expect(combinedOn(reneeOriginal, 8)).toEqual(complete(7000))
    expect(combinedOn(reneeOriginal, 9)).toEqual(complete(2000))
    expect(combinedOn(reneeOriginal, 10)).toEqual(complete(1000))
    expect(combinedOn(reneeOriginal, 11)).toEqual(complete(0))
    expect(combinedOn(reneeOriginal, 12)).toEqual(complete(-1000))
    expect(howLong(reneeOriginal)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 11, date: '2026-12-11' },
        firstShort: { day: 12, date: '2026-12-12', cents: -1000 },
        projected: complete(-1000),
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [{ costId: 'c1', amount: cash(1000), through: '2027-05-29' }],
    })
    expect(forecast(reneeOriginal).firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
  })

  it('H4 Agreed $37: Day 14 is exactly $0, Day 15 is -$47, Day 21 is -$107', () => {
    expect(combinedOn(danaAgreed37, 14)).toEqual(complete(0))
    expect(combinedOn(danaAgreed37, 15)).toEqual(complete(-4700))
    expect(combinedOn(danaAgreed37, 21)).toEqual(complete(-10700))
    expect(forecast(danaAgreed37Delay21).days[20]?.combined).toEqual(complete(-10700))
    const how = need(howLong(danaAgreed37))
    expect(how.outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 14, date: '2026-12-14' },
      firstShort: { day: 15, date: '2026-12-15', cents: -4700 },
      projected: complete(-4700),
    })
    expect(how.pocketAfterPlan).toBeNull()
  })

  it('H5 Agreed $20: Day 12 is $3, Day 13 is -$7', () => {
    expect(combinedOn(danaAgreed20, 12)).toEqual(complete(300))
    expect(combinedOn(danaAgreed20, 13)).toEqual(complete(-700))
    const how = need(howLong(danaAgreed20))
    expect(how.outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 12, date: '2026-12-12' },
      firstShort: { day: 13, date: '2026-12-13', cents: -700 },
      projected: complete(-700),
    })
    expect(forecast(danaAgreed20).firstShortDay).toEqual({ day: 13, date: '2026-12-13', cents: -700 })
  })

  it('H6 Return on Day 7: counted on Day 7, $0 on Day 14, -$47 on Day 15', () => {
    expect(stepLedgers(danaReturnDay7End, 180).asOfDay).toBe(7)
    expect(combinedOn(danaReturnDay7End, 7)).toEqual(complete(7000))
    expect(combinedOn(danaReturnDay7End, 14)).toEqual(complete(0))
    expect(combinedOn(danaReturnDay7End, 15)).toEqual(complete(-4700))
    const how = need(howLong(danaReturnDay7End))
    expect(how.outcome).toMatchObject({
      kind: 'short',
      lastCovered: { day: 14, date: '2026-12-14' },
      firstShort: { day: 15, date: '2026-12-15', cents: -4700 },
    })
  })
})

const same = (input: ForecastInput) => {
  const f = forecast(input)
  const long = stepLedgers(input, 180)
  expect(long.days).toHaveLength(180 - (long.asOfDay - 1))
  expect(long.days.slice(0, f.days.length)).toEqual(f.days)
  const plan = stepLedgers(input, input.window.lengthDays)
  expect(plan.usableTotal).toEqual(f.usableTotal)
  expect(plan.unresolved).toEqual(f.unresolved)
  expect(plan.unscheduled).toEqual(f.unscheduled)
  expect(plan.owedLater).toEqual(f.owedLater)
  expect(plan.withdrawalsNotApplied).toEqual(f.withdrawalsNotApplied)
  expect(plan.pastPlan).toEqual([])
  expect(scanShortfalls(plan.days)).toEqual({
    firstShortDay: f.firstShortDay,
    pocketShortfall: f.pocketShortfall,
  })
  if (f.firstShortDay !== null) {
    const outcome = need(howLong(input)).outcome
    expect(outcome.kind).toBe('short')
    if (outcome.kind === 'short') expect(outcome.firstShort).toEqual(f.firstShortDay)
  }
}

describe('howLong shares the forecast arithmetic', () => {
  const p1: ForecastInput = {
    ...danaOriginal,
    costs: danaOriginal.costs.map((c) => (c.id === 'c2' ? { ...c, amount: { kind: 'unknown' } } : c)),
  }
  const p2: ForecastInput = {
    ...danaOriginal,
    snapshot: { ...danaOriginal.snapshot, card: { amount: cash(3800), access: 'unknown' } },
  }
  const p3: ForecastInput = {
    ...danaPreWithdrawal,
    withdrawals: danaPreWithdrawal.withdrawals.map((w) => ({ ...w, fee: { kind: 'unknown' } })),
  }
  const p4 = plain({
    cash: cash(10000),
    costs: [food10, other({ label: 'Fine', amount: cash(2000), schedule: { kind: 'once', on: { kind: 'unknown' } } })],
  })

  it('H3a the four fixtures', () => {
    for (const input of [danaOriginal, reneeOriginal, danaPreWithdrawal, danaPreWithdrawalCardFood]) same(input)
  })
  it('H3b P1, an unknown amount', () => {
    expect(p1.costs.find((c) => c.id === 'c2')?.amount).toEqual({ kind: 'unknown' })
    same(p1)
  })
  it('H3c P2 unknown card access and P3 unknown fee', () => {
    same(p2)
    same(p3)
  })
  it('H3d P4, an undated cost', () => {
    same(p4)
  })
})

describe('howLong boundaries', () => {
  it('H7 short on the day the money was counted', () => {
    const input = plain({
      cash: cash(500),
      asOf: '2026-12-07',
      costs: [{ ...food10, schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } } }],
    })
    expect(forecast(input).firstShortDay).toEqual({ day: 7, date: '2026-12-07', cents: -500 })
    const outcome = need(howLong(input)).outcome
    expect(outcome).toEqual({
      kind: 'short',
      lastCovered: null,
      firstShort: { day: 7, date: '2026-12-07', cents: -500 },
      projected: complete(-500),
    })
  })

  it('H8 exactly $0 after the plan is covered', () => {
    const input = plain({ cash: cash(30000), costs: [food10] })
    expect(combinedOn(input, 14)).toEqual(complete(16000))
    expect(combinedOn(input, 30)).toEqual(complete(0))
    expect(combinedOn(input, 31)).toEqual(complete(-1000))
    const f = forecast(input)
    expect(f.firstShortDay).toBeNull()
    expect(f.endBalance).toEqual(complete(16000))
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 30, date: '2026-12-30' },
        firstShort: { day: 31, date: '2026-12-31', cents: -1000 },
        projected: complete(-1000),
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('H9 a year boundary', () => {
    const input = plain({ cash: cash(31000), costs: [food10] })
    const outcome = need(howLong(input)).outcome
    expect(outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 31, date: '2026-12-31' },
      firstShort: { day: 32, date: '2027-01-01', cents: -1000 },
      projected: complete(-1000),
    })
  })

  it('H10 the first short day is the day after the plan end', () => {
    const input = plain({ cash: cash(14000), costs: [food10] })
    const f = forecast(input)
    expect(f.firstShortDay).toBeNull()
    expect(f.endBalance).toEqual(complete(0))
    expect(f.gapCents).toBe(0)
    const outcome = need(howLong(input)).outcome
    expect(outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 14, date: '2026-12-14' },
      firstShort: { day: 15, date: '2026-12-15', cents: -1000 },
      projected: complete(-1000),
    })
  })

  it('H11 a 21-day plan', () => {
    const input = plain({ cash: cash(22500), lengthDays: 21, costs: [food10] })
    expect(combinedOn(input, 21)).toEqual(complete(1500))
    expect(combinedOn(input, 22)).toEqual(complete(500))
    expect(combinedOn(input, 23)).toEqual(complete(-500))
    const how = need(howLong(input))
    expect(how.lookAheadEnd).toBe('2027-05-29')
    expect(how.outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 22, date: '2026-12-22' },
      firstShort: { day: 23, date: '2026-12-23', cents: -500 },
      projected: complete(-500),
    })
  })

  it('H12 the first short day is Day 180', () => {
    const input = plain({ cash: cash(179000), costs: [food10] })
    expect(combinedOn(input, 179)).toEqual(complete(0))
    expect(combinedOn(input, 180)).toEqual(complete(-1000))
    const outcome = need(howLong(input)).outcome
    expect(outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 179, date: '2027-05-28' },
      firstShort: { day: 180, date: '2027-05-29', cents: -1000 },
      projected: complete(-1000),
    })
  })

  it('H13 not short at Day 180', () => {
    const input = plain({ cash: cash(180000), costs: [food10] })
    expect(combinedOn(input, 180)).toEqual(complete(0))
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: { kind: 'notShort', projected: complete(0) },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
    expect(stepLedgers(input, 180).days.at(-1)?.day).toBe(180)
  })
})

describe('howLong one-time and bounded costs', () => {
  it('H14 a one-time cost dated after the plan causes the shortfall', () => {
    const phone = other({ label: 'Phone', amount: cash(12000), schedule: once('2026-12-20') })
    const input = plain({ cash: cash(10000), costs: [phone] })
    const f = forecast(input)
    expect(f.firstShortDay).toBeNull()
    expect(f.endBalance).toEqual(complete(10000))
    expect(f.owedLater).toEqual([{ costId: 'c2', on: '2026-12-20', amount: cash(12000) }])
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 19, date: '2026-12-19' },
        firstShort: { day: 20, date: '2026-12-20', cents: -2000 },
        projected: complete(-2000),
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [],
    })
  })

  it('H15 a one-time cost at the edge of the look-ahead', () => {
    expect(need(howLong(phoneOn('2027-05-29'))).outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 179, date: '2027-05-28' },
      firstShort: { day: 180, date: '2027-05-29', cents: -10000 },
      projected: complete(-10000),
    })
    expect(need(howLong(phoneOn('2027-05-30'))).outcome).toEqual({ kind: 'notShort', projected: complete(10000) })
  })

  it('H16 a daily cost with its own last day stops on it', () => {
    const food = {
      ...food10,
      schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-10' } },
    } as const
    const input = plain({ cash: cash(10000), costs: [food] })
    expect(combinedOn(input, 10)).toEqual(complete(0))
    const f = forecast(input)
    expect(f.firstShortDay).toBeNull()
    expect(f.endBalance).toEqual(complete(0))
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: { kind: 'notShort', projected: complete(0) },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [],
    })
  })

  it('H17 a last day after the plan end is carried to that day', () => {
    const food = {
      ...food10,
      schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-20' } },
    } as const
    const input = plain({ cash: cash(20000), costs: [food] })
    expect(combinedOn(input, 20)).toEqual(complete(0))
    const how = need(howLong(input))
    expect(how.outcome).toEqual({ kind: 'notShort', projected: complete(0) })
    expect(how.carried).toEqual([{ costId: 'c1', amount: cash(1000), through: '2026-12-20' }])
  })
})

describe('howLong pockets', () => {
  it('H18 a withdrawal, and the cash pocket short first', () => {
    const input = plain({
      cash: cash(4000),
      card: { amount: cash(14000), access: 'available' },
      withdrawals: [{ id: 'w1', on: '2026-12-01', cashReceived: 10000, fee: cash(200), reflected: false }],
      costs: [food10],
    })
    expect(combinedOn(input, 17)).toEqual(complete(800))
    expect(combinedOn(input, 18)).toEqual(complete(-200))
    expect(forecast(input).pocketShortfall).toBeNull()
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 17, date: '2026-12-17' },
        firstShort: { day: 18, date: '2026-12-18', cents: -200 },
        projected: complete(-200),
      },
      pocketFirst: { pocket: 'cash', day: 15, date: '2026-12-15', projected: complete(-1000) },
      pocketAfterPlan: { pocket: 'cash', day: 15, date: '2026-12-15', projected: complete(-1000) },
      carried: [carriedFood],
    })
  })

  const days = {
    lastCovered: { day: 20, date: '2026-12-20' },
    firstShort: { day: 21, date: '2026-12-21', cents: -1000 },
  }

  it('H19 no card', () => {
    const input = plain({ cash: cash(20000), costs: [food10] })
    expect(combinedOn(input, 20)).toEqual(complete(0))
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: { kind: 'short', ...days, projected: complete(-1000) },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('H20 card money that cannot be used is not counted', () => {
    const input = plain({
      cash: cash(20000),
      card: { amount: cash(50000), access: 'unavailable' },
      costs: [food10],
    })
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: { kind: 'short', ...days, projected: complete(-1000) },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('H21 unknown card access makes the result partial', () => {
    const input = plain({ cash: cash(20000), card: { amount: cash(50000), access: 'unknown' }, costs: [food10] })
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        ...days,
        projected: { kind: 'partial', cents: -1000, missing: [{ reason: 'cardAccessUnconfirmed' }] },
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('H22 a cost that needs a bank stays unresolved', () => {
    const rent = other({
      label: 'Rent',
      amount: cash(5000),
      schedule: once('2026-12-03'),
      permitted: 'otherOrBank',
      assigned: 'unassigned',
    })
    const input = plain({ cash: cash(20000), costs: [food10, rent] })
    expect(combinedOn(input, 2)).toEqual(complete(18000))
    expect(combinedOn(input, 3)).toEqual({
      kind: 'partial',
      cents: 12000,
      missing: [{ reason: 'methodUnresolved', costId: 'c2' }],
    })
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 15, date: '2026-12-15' },
        firstShort: { day: 16, date: '2026-12-16', cents: -1000 },
        projected: {
          kind: 'partial',
          cents: -1000,
          missing: [{ reason: 'methodUnresolved', costId: 'c2' }],
        },
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })
})

describe('howLong partial inputs and guards', () => {
  it('H23 an unknown amount makes the result partial and is carried as unknown', () => {
    const p1: ForecastInput = {
      ...danaOriginal,
      costs: danaOriginal.costs.map((c) => (c.id === 'c2' ? { ...c, amount: { kind: 'unknown' } } : c)),
    }
    expect(combinedOn(p1, 14)).toMatchObject({ kind: 'partial', cents: 1900 })
    expect(combinedOn(p1, 17)).toMatchObject({ kind: 'partial', cents: 100 })
    expect(combinedOn(p1, 18)).toMatchObject({ kind: 'partial', cents: -500 })
    expect(howLong(p1)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 17, date: '2026-12-17' },
        firstShort: { day: 18, date: '2026-12-18', cents: -500 },
        projected: {
          kind: 'partial',
          cents: -500,
          missing: [{ reason: 'costAmountMissing', costId: 'c2' }],
        },
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [
        { costId: 'c1', amount: cash(600), through: '2027-05-29' },
        { costId: 'c2', amount: { kind: 'unknown' }, through: '2027-05-29' },
      ],
    })
  })

  it('H24 no starting figure gives null', () => {
    for (const start of [{ kind: 'unknown' }, { kind: 'notEntered' }] as const) {
      const input = plain({ cash: start, costs: [food10] })
      expect(howLong(input)).toBeNull()
      expect(forecast(input).usableTotal.kind).toBe('unavailable')
    }
  })

  it('H25 pure: a deep-frozen input, twice', () => {
    const input = deepFreeze(plain({ cash: cash(30000), costs: [food10] }))
    const before = structuredClone(input)
    const a = howLong(input)
    const b = howLong(input)
    expect(a).toEqual(b)
    expect(input).toEqual(before)
    expect(JSON.parse(JSON.stringify(a))).toEqual(a)
  })

  it('H26 the look-ahead is 180 days from Day 1 for both plan lengths', () => {
    expect(LOOK_AHEAD_DAYS).toBe(180)
    for (const lengthDays of [14, 21] as const)
      expect(need(howLong(plain({ cash: cash(10000), lengthDays }))).lookAheadEnd).toBe('2027-05-29')
  })

  it('H27 a run shorter than the plan, or not whole, throws', () => {
    for (const n of [13, 14.5]) {
      expect(() => stepLedgers(danaOriginal, n)).toThrow(RangeError)
      expect(() => stepLedgers(danaOriginal, n)).toThrow('forecast: the run is shorter than the plan')
    }
  })

  it('H28 an undated cost makes the result partial', () => {
    const fine = other({ label: 'Fine', amount: cash(2000), schedule: { kind: 'once', on: { kind: 'unknown' } } })
    const input = plain({ cash: cash(10000), costs: [food10, fine] })
    expect(combinedOn(input, 10)).toMatchObject({ cents: 0 })
    expect(combinedOn(input, 11)).toMatchObject({ cents: -1000 })
    expect(forecast(input).firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -1000 })
    expect(need(howLong(input)).outcome).toEqual({
      kind: 'short',
      lastCovered: { day: 10, date: '2026-12-10' },
      firstShort: { day: 11, date: '2026-12-11', cents: -1000 },
      projected: {
        kind: 'partial',
        cents: -1000,
        missing: [{ reason: 'costDateMissing', costId: 'c2' }],
      },
    })
  })
})

// The pocket first case. Start 2026-12-01, 14 days, counted on Day 1, Food $10 a day cash only unless a row says.
const avail = (cents: number) => ({ amount: cash(cents), access: 'available' }) as const
describe('howLong when one pocket runs short before the combined figure', () => {
  it('P1 cash $20, card $2,000: cash is short on Day 3, combined never is', () => {
    // Cash after N days: 2,000 - 1,000N cents. Day 2 = $0 (covered), Day 3 = -$10.
    // Combined: 202,000 - 1,000N cents. Day 180 = $220.
    const input = plain({ cash: cash(2000), card: avail(200000), costs: [food10] })
    expect(combinedOn(input, 180)).toEqual(complete(22000))
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: { kind: 'notShort', projected: complete(22000) },
      pocketFirst: { pocket: 'cash', day: 3, date: '2026-12-03', projected: complete(-1000) },
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('P2 card $400: combined is $0 on Day 42 and short on Day 43; cash is short on Day 3', () => {
    // Combined: 42,000 - 1,000N cents. Day 42 = Mon Jan 11, 2027 = $0. Day 43 = Tue Jan 12 = -$10.
    const input = plain({ cash: cash(2000), card: avail(40000), costs: [food10] })
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 42, date: '2027-01-11' },
        firstShort: { day: 43, date: '2027-01-12', cents: -1000 },
        projected: complete(-1000),
      },
      pocketFirst: { pocket: 'cash', day: 3, date: '2026-12-03', projected: complete(-1000) },
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('P3 cash is short on Day 21, after the plan and before the combined Day 61', () => {
    // Cash $200, card $400. Cash after N days: 20,000 - 1,000N cents. Day 20 = $0, Day 21 = Mon Dec 21 = -$10.
    // Combined: 60,000 - 1,000N cents. Day 60 = Fri Jan 29, 2027 = $0. Day 61 = Sat Jan 30 = -$10.
    const input = plain({ cash: cash(20000), card: avail(40000), costs: [food10] })
    const pocket = { pocket: 'cash', day: 21, date: '2026-12-21', projected: complete(-1000) } as const
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: { day: 60, date: '2027-01-29' },
        firstShort: { day: 61, date: '2027-01-30', cents: -1000 },
        projected: complete(-1000),
      },
      pocketFirst: pocket,
      pocketAfterPlan: pocket,
      carried: [carriedFood],
    })
  })

  it('P4 the card runs short first', () => {
    // Cash $2,000 and a card-only Food on a $20 card. Card after N days: 2,000 - 1,000N cents: Day 3 = -$10.
    // Cash is never spent. Combined: 202,000 - 1,000N cents, Day 180 = $220.
    const cardFood = { ...food10, permitted: 'card', assigned: 'card' } as const
    const input = plain({ cash: cash(200000), card: avail(2000), costs: [cardFood] })
    expect(howLong(input)).toEqual({
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: { kind: 'notShort', projected: complete(22000) },
      pocketFirst: { pocket: 'card', day: 3, date: '2026-12-03', projected: complete(-1000) },
      pocketAfterPlan: null,
      carried: [carriedFood],
    })
  })

  it('P5 a pocket short on the same day as the combined figure is not pocket first', () => {
    // Cash $200 and a $0 card: both ledgers are 20,000 - 1,000N cents, short on Day 21 together.
    const input = plain({ cash: cash(20000), card: avail(0), costs: [food10] })
    const how = need(howLong(input))
    expect(how.outcome).toMatchObject({ kind: 'short', firstShort: { day: 21, cents: -1000 } })
    expect(how.pocketFirst).toBeNull()
    expect(how.pocketAfterPlan).toBeNull()
  })

  it('P6 Dana and Renee are not pocket first', () => {
    // Dana: Food and Contact are unassigned, so only Bus and the contribution leave cash: 14,000 - 400N - 6,000
    // from Day 5, short on Day 21, after the combined Day 11. The card is never spent. Renee: cash short on Day 12
    // with the combined figure.
    expect(need(howLong(danaOriginal)).pocketFirst).toBeNull()
    expect(need(howLong(reneeOriginal)).pocketFirst).toBeNull()
  })

  it('P7 no figure gives no result at all', () => {
    expect(howLong(plain({ cash: { kind: 'unknown' }, card: avail(200000), costs: [food10] }))).toBeNull()
  })
})

describe('howLong carries the day the money was counted', () => {
  it('D4 counted on Day 3: asOfDay is 3 and the last covered day is Day 7', () => {
    // $50 cash counted 2026-12-03, Food $10 a day from Day 1. Costs dated before the count day are skipped and the
    // count day's own cost applies: Day 3 = $40, Day 4 = $30, Day 5 = $20, Day 6 = $10, Day 7 = $0, Day 8 = -$10.
    const how = need(howLong(plain({ cash: cash(5000), asOf: '2026-12-03', costs: [food10] })))
    expect(how.asOfDay).toBe(3)
    expect(how.outcome).toMatchObject({ kind: 'short', lastCovered: { day: 7, date: '2026-12-07' } })
  })
})
