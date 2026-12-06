// src/packages/domain/food-help.test.ts
// Unit suite food-help: rows FH1 to FH13 of ticket 51. The figures are the CalFresh limits for one person, in cents.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, reneeExampleSession } from './fixtures'
import {
  foodHelpHint,
  incomeThisMonth,
  moneyOnHand,
  type FoodHelpGate,
  type FoodHelpHint,
  type FoodHelpLimits,
} from './food-help'
import type { Amount, BankFunds, CardFunds, DatedCost, DateValue, Session } from './types'

const LIMITS: FoodHelpLimits = {
  incomeUnderCents: 266_000,
  expeditedIncomeUnderCents: 15_000,
  expeditedMoneyAtMostCents: 10_000,
}

const CURRENT: FoodHelpGate = { kind: 'current', limits: LIMITS }

const known = (cents: number): Amount => ({ kind: 'known', cents })
const unknown: Amount = { kind: 'unknown' }
const noCard = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const
const day = (date: string): DateValue => ({ kind: 'known', date })

/** A session with Day 1 on 2026-12-01 and no cost, so no day is short unless a test adds one. */
function session(over: {
  cash?: Amount
  card?: CardFunds
  bank?: BankFunds
  income?: { amount: Amount; on: DateValue } | null
  costs?: DatedCost[]
}): Session {
  const income = over.income ?? null
  return {
    fictional: null,
    plan: { start: '2026-12-01', lengthDays: 14 },
    dayOneLocked: false,
    planLengthUnsure: false,
    snapshot: {
      asOf: '2026-12-01',
      time: null,
      cash: over.cash ?? known(4000),
      card: over.card ?? noCard,
      ...(over.bank === undefined ? {} : { bank: over.bank }),
    },
    costs: over.costs ?? [],
    withdrawals: [],
    income:
      income === null
        ? null
        : {
            amount: income.amount,
            expectedOn: income.on,
            usableOn: { kind: 'unknown' },
            method: 'unknown',
            confirmed: 'no',
          },
    timingRequests: [],
    hardshipRequest: null,
    actionRecords: [],
    nextId: 1,
  }
}

const rent: DatedCost = {
  id: 'c1',
  label: 'Rent share',
  amount: known(10_000),
  schedule: { kind: 'once', on: day('2026-12-05') },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}

const incomeOn = (date: string) => incomeThisMonth(session({ income: { amount: known(50_000), on: day(date) } }))

const hint = (s: Session): FoodHelpHint => {
  const found = foodHelpHint(s, CURRENT)
  if (found === null) throw new Error('no hint')
  return found
}

describe('food help hint', () => {
  test('FH1 cash $40, nothing else: the limit alone, S6 and the way to apply, and the 3 day part for no known income', () => {
    expect(hint(session({}))).toEqual({
      calfresh: 'limitOnly',
      threeDays: 'incomeUnknown',
      shortOn: null,
    })
  })

  test('FH2 cash $40, income $120 on Day 9: the comparison and the 3 day part for an income under $150', () => {
    const found = hint(session({ income: { amount: known(12_000), on: day('2026-12-09') } }))
    expect(found).toEqual({ calfresh: 'underLimit', threeDays: 'incomeUnder', shortOn: null })
  })

  test('FH3 cash $40, income $1,200 on Day 15: the comparison and no 3 day part', () => {
    const found = hint(session({ income: { amount: known(120_000), on: day('2026-12-15') } }))
    expect(found).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
  })

  test('FH4 cash $40, income $3,000 on Day 15: no CalFresh part, no 3 day part, and no section without a short day', () => {
    const none = session({ income: { amount: known(300_000), on: day('2026-12-15') } })
    expect(foodHelpHint(none, CURRENT)).toBeNull()
    const short = session({ income: { amount: known(300_000), on: day('2026-12-15') }, costs: [rent] })
    expect(hint(short)).toEqual({ calfresh: null, threeDays: null, shortOn: '2026-12-05' })
  })

  test('FH5 income $500 on Day 40 is outside 30 days: the income is not known', () => {
    const s = session({ income: { amount: known(50_000), on: day('2027-01-09') } })
    expect(incomeThisMonth(s)).toBeNull()
    expect(hint(s)).toEqual({ calfresh: 'limitOnly', threeDays: 'incomeUnknown', shortOn: null })
  })

  test('FH5 the first and last days of the 30 count, Day 31 and the days before Day 1 do not', () => {
    expect(incomeOn('2026-12-01')).toBe(50_000)
    expect(incomeOn('2026-12-30')).toBe(50_000)
    expect(incomeOn('2026-12-31')).toBeNull()
    expect(incomeOn('2026-11-30')).toBeNull()
  })

  test('FH6 cash "I don\'t know": the CalFresh part follows the income, and there is no 3 day part', () => {
    const noIncome = session({ cash: unknown })
    expect(moneyOnHand(noIncome)).toBeNull()
    expect(hint(noIncome)).toEqual({ calfresh: 'limitOnly', threeDays: null, shortOn: null })
    const withIncome = session({ cash: unknown, income: { amount: known(12_000), on: day('2026-12-09') } })
    expect(hint(withIncome)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
  })

  test('FH7 cash $40 and a release card with $140: $180 on hand, no 3 day part', () => {
    const s = session({ card: { amount: known(14_000), access: 'unavailable' } })
    expect(moneyOnHand(s)).toBe(18_000)
    expect(hint(s).threeDays).toBeNull()
  })

  test('FH7 the card counts whatever its access, and "No card" adds nothing', () => {
    for (const access of ['available', 'unavailable', 'unknown'] as const) {
      expect(moneyOnHand(session({ card: { amount: known(1000), access } }))).toBe(5000)
    }
    expect(moneyOnHand(session({}))).toBe(4000)
  })

  test('FH7 a card amount that is not known makes the money on hand not known', () => {
    expect(moneyOnHand(session({ card: { amount: unknown, access: 'unknown' } }))).toBeNull()
    expect(moneyOnHand(session({ card: { amount: { kind: 'notEntered' }, access: 'unknown' } }))).toBeNull()
  })

  test('FH8 cash $40 and savings $500 not counted toward the plan: $540 on hand, no 3 day part', () => {
    const s = session({ bank: { savings: { amount: known(50_000), counted: false } } })
    expect(moneyOnHand(s)).toBe(54_000)
    expect(hint(s).threeDays).toBeNull()
  })

  test('FH9 cash $40 and checking "I don\'t know": the money on hand is not known, no 3 day part', () => {
    const s = session({ bank: { checking: { amount: unknown, counted: true } } })
    expect(moneyOnHand(s)).toBeNull()
    expect(hint(s).threeDays).toBeNull()
  })

  test('FH9 every bank account that was entered adds, counted or not', () => {
    const s = session({
      bank: { checking: { amount: known(2000), counted: true }, savings: { amount: known(3000), counted: false } },
    })
    expect(moneyOnHand(s)).toBe(9000)
  })

  test('FH10 Dana: income amount not known, $178 on hand, the first short day is Fri Dec 11', () => {
    expect(moneyOnHand(danaExampleSession)).toBe(17_800)
    expect(hint(danaExampleSession)).toEqual({ calfresh: 'limitOnly', threeDays: null, shortOn: '2026-12-11' })
  })

  test('FH10 Renee has no income and $150 on hand: the limit alone and no 3 day part', () => {
    const found = hint(reneeExampleSession)
    expect(found.calfresh).toBe('limitOnly')
    expect(found.threeDays).toBeNull()
  })

  test('FH11 income amount "I don\'t know" on Day 9: the income is not known', () => {
    const s = session({ income: { amount: unknown, on: day('2026-12-09') } })
    expect(incomeThisMonth(s)).toBeNull()
    expect(hint(s)).toEqual({ calfresh: 'limitOnly', threeDays: 'incomeUnknown', shortOn: null })
  })

  test('FH11 a known amount on a day not known is not known either', () => {
    const s = session({ income: { amount: known(12_000), on: { kind: 'unknown' } } })
    expect(incomeThisMonth(s)).toBeNull()
  })

  test('FH12 exactly $100 on hand and income exactly $150: the money condition holds, the income is not under $150', () => {
    const edge = session({ cash: known(10_000), income: { amount: known(15_000), on: day('2026-12-09') } })
    expect(hint(edge)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
    const under = session({ cash: known(10_000), income: { amount: known(14_999), on: day('2026-12-09') } })
    expect(hint(under).threeDays).toBe('incomeUnder')
    const over = session({ cash: known(10_001) })
    expect(hint(over).threeDays).toBeNull()
  })

  test('FH13 income exactly $2,660: no CalFresh part, and $2,659.99 is under the limit', () => {
    const at = session({ income: { amount: known(266_000), on: day('2026-12-09') } })
    expect(foodHelpHint(at, CURRENT)).toBeNull()
    const under = session({ income: { amount: known(265_999), on: day('2026-12-09') } })
    expect(hint(under).calfresh).toBe('underLimit')
  })

  test('a short day shows with the parts that apply, and without a short day it is absent', () => {
    const found = hint(session({ costs: [rent] }))
    expect(found.shortOn).toBe('2026-12-05')
    expect(hint(session({})).shortOn).toBeNull()
  })

  test('a known income of $0 is a known amount, under both limits', () => {
    const s = session({ income: { amount: known(0), on: day('2026-12-09') } })
    expect(incomeThisMonth(s)).toBe(0)
    expect(hint(s)).toEqual({ calfresh: 'underLimit', threeDays: 'incomeUnder', shortOn: null })
  })

  test('with no count the money on hand is not known, and with no plan the income is not known', () => {
    expect(moneyOnHand({ ...session({}), snapshot: null })).toBeNull()
    expect(
      incomeThisMonth({
        ...session({}),
        plan: null,
        income: session({ income: { amount: known(1), on: day('2026-12-09') } }).income,
      }),
    ).toBeNull()
  })

  // The gate: what the limits record allows today (fresh, stale, expired and withdrawn are the content view's rows).
  const STALE: FoodHelpGate = { kind: 'stale' }
  const WITHDRAWN: FoodHelpGate = { kind: 'withdrawn' }
  const poor = session({ income: { amount: known(12_000), on: day('2026-12-09') } })

  test('a stale record shows the CalFresh part with no comparison and no 3 day part, whatever was entered', () => {
    expect(foodHelpHint(poor, STALE)).toEqual({ calfresh: 'stale', threeDays: null, shortOn: null })
    const rich = session({ income: { amount: known(300_000), on: day('2026-12-15') } })
    expect(foodHelpHint(rich, STALE)).toEqual({ calfresh: 'stale', threeDays: null, shortOn: null })
  })

  test('a withdrawn record shows nothing from it: no CalFresh part and no 3 day part', () => {
    expect(foodHelpHint(poor, WITHDRAWN)).toBeNull()
  })

  test('the short day part does not depend on the record, stale or withdrawn', () => {
    const short = session({ costs: [rent] })
    expect(foodHelpHint(short, STALE)).toEqual({ calfresh: 'stale', threeDays: null, shortOn: '2026-12-05' })
    expect(foodHelpHint(short, WITHDRAWN)).toEqual({ calfresh: null, threeDays: null, shortOn: '2026-12-05' })
  })
})
