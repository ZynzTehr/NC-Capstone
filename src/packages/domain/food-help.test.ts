// src/packages/domain/food-help.test.ts
// Unit suite food-help: rows FH1 to FH13 of ticket 51. The figures are the CalFresh limits for one person, in cents.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, reneeExampleSession } from './fixtures'
import {
  foodComesFirst,
  foodHelpHint,
  incomeThisMonth,
  moneyOnHand,
  rentThisMonth,
  type FoodHelpGate,
  type FoodHelpHint,
  type FoodHelpLimits,
} from './food-help'
import type { Amount, BankFunds, CardFunds, DatedCost, DateValue, IncomeExpectation, PayRepeat, Session } from './types'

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

const rentCost = (label: string, amount: Amount, id = 'c9'): DatedCost => ({
  ...rent,
  id,
  label,
  amount,
  schedule: { kind: 'once', on: { kind: 'unknown' } },
})
const pay = (dollars: number, date = '2026-12-09') => ({ amount: known(dollars * 100), on: day(date) })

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

  // Ticket 52: the rent rule for help within 3 days, rows RR1 to RR21.
  test('RR1 cash $40, income $120 on Day 9, "Rent or housing" $600: S8a, then S14a with $600 and $160', () => {
    const s = session({ income: pay(120), costs: [rentCost('Rent or housing', known(60_000))] })
    expect(hint(s)).toEqual({
      calfresh: 'underLimit',
      threeDays: 'incomeUnder',
      shortOn: null,
      rent: { kind: 'withIncome', rentCents: 60_000, cents: 16_000 },
    })
  })

  test('RR2 cash $400, income $120, Rent $600: S14a with $600 and $520, and no S8a', () => {
    const s = session({ cash: known(40_000), income: pay(120), costs: [rentCost('Rent', known(60_000))] })
    expect(hint(s)).toEqual({
      calfresh: 'underLimit',
      threeDays: null,
      shortOn: null,
      rent: { kind: 'withIncome', rentCents: 60_000, cents: 52_000 },
    })
  })

  test('RR3 cash $400, no income, Rent $600: S14b with $600 and $400, and no S8b', () => {
    const s = session({ cash: known(40_000), costs: [rentCost('Rent', known(60_000))] })
    expect(hint(s)).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: null,
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 40_000 },
    })
  })

  test('RR4 cash $40, no income, Rent $600: S8b, then S14b with $600 and $40', () => {
    const s = session({ costs: [rentCost('Rent', known(60_000))] })
    expect(hint(s)).toEqual({
      calfresh: 'limitOnly',
      threeDays: 'incomeUnknown',
      shortOn: null,
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 4000 },
    })
  })

  test('RR5 cash $700, income $120, Rent $600: no 3 day part', () => {
    const s = session({ cash: known(70_000), income: pay(120), costs: [rentCost('Rent', known(60_000))] })
    expect(hint(s)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
  })

  test('RR6 cash $400 and income $200 make exactly $600 against Rent $600: not less than, no S14a', () => {
    const s = session({ cash: known(40_000), income: pay(200), costs: [rentCost('Rent', known(60_000))] })
    expect(hint(s)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
    const over = session({ cash: known(40_000), income: pay(201), costs: [rentCost('Rent', known(60_000))] })
    expect(hint(over)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
    const under = session({ cash: known(40_000), income: pay(199), costs: [rentCost('Rent', known(60_000))] })
    expect(hint(under)).toEqual({
      calfresh: 'underLimit',
      threeDays: null,
      shortOn: null,
      rent: { kind: 'withIncome', rentCents: 60_000, cents: 59_900 },
    })
  })

  test('RR6 money on hand exactly equal to the rent is not less, with no income', () => {
    expect(hint(session({ cash: known(60_000), costs: [rentCost('Rent', known(60_000))] }))).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: null,
    })
    expect(hint(session({ cash: known(59_999), costs: [rentCost('Rent', known(60_000))] }))).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: null,
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 59_999 },
    })
  })

  test('RR7 Rent amount "I don\'t know": no S14 line, and the rent is not known, never zero', () => {
    const s = session({ cash: known(40_000), income: pay(120), costs: [rentCost('Rent', unknown)] })
    expect(rentThisMonth(s)).toEqual({ kind: 'unknown' })
    expect(hint(s)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
  })

  test('RR8 cash "I don\'t know", Rent $600: no S14 line, with or without income', () => {
    const costs = [rentCost('Rent', known(60_000))]
    expect(hint(session({ cash: unknown, costs }))).toEqual({ calfresh: 'limitOnly', threeDays: null, shortOn: null })
    expect(hint(session({ cash: unknown, income: pay(120), costs }))).toEqual({
      calfresh: 'underLimit',
      threeDays: null,
      shortOn: null,
    })
  })

  test('RR9 a cost named "Car rental" is not rent', () => {
    const s = session({ cash: known(40_000), income: pay(120), costs: [rentCost('Car rental', known(60_000))] })
    expect(rentThisMonth(s)).toBeNull()
    expect(hint(s)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
    for (const label of ['Rent share', 'Rental', 'Housing cost', 'Mortgage payment', 'Rent or housing 2', '']) {
      expect(rentThisMonth(session({ costs: [rentCost(label, known(60_000))] })), label).toBeNull()
    }
  })

  test('RR10 costs "Rent" $400 and "Mortgage" $300 add to $700: S14a with $700 and $520', () => {
    const costs = [rentCost('Rent', known(40_000), 'c1'), rentCost('Mortgage', known(30_000), 'c2')]
    const s = session({ cash: known(40_000), income: pay(120), costs })
    expect(rentThisMonth(s)).toEqual(known(70_000))
    expect(hint(s)).toEqual({
      calfresh: 'underLimit',
      threeDays: null,
      shortOn: null,
      rent: { kind: 'withIncome', rentCents: 70_000, cents: 52_000 },
    })
  })

  test('RR10 one matching cost that is not known makes the sum not known', () => {
    const costs = [rentCost('Rent', known(40_000), 'c1'), rentCost('Mortgage', unknown, 'c2')]
    expect(rentThisMonth(session({ costs }))).toEqual({ kind: 'unknown' })
    expect(hint(session({ cash: known(40_000), costs }))).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: null,
    })
  })

  test('RR11 cash $400 and a release card $300 are $700 on hand: no S14 line against Rent $600', () => {
    const s = session({
      cash: known(40_000),
      card: { amount: known(30_000), access: 'unavailable' },
      income: pay(120),
      costs: [rentCost('Rent', known(60_000))],
    })
    expect(moneyOnHand(s)).toBe(70_000)
    expect(hint(s)).toEqual({ calfresh: 'underLimit', threeDays: null, shortOn: null })
  })

  test('RR12 cash $400, income $3,000, Rent $4,000: no CalFresh part and no 3 day part', () => {
    const s = session({ cash: known(40_000), income: pay(3000), costs: [rentCost('Rent', known(400_000))] })
    expect(foodHelpHint(s, CURRENT)).toBeNull()
  })

  test('RR13 the record stale or withdrawn: no 3 day part, so no S14 line', () => {
    const s = session({ cash: known(40_000), income: pay(120), costs: [rentCost('Rent', known(60_000))] })
    expect(foodHelpHint(s, { kind: 'stale' })).toEqual({ calfresh: 'stale', threeDays: null, shortOn: null })
    expect(foodHelpHint(s, { kind: 'withdrawn' })).toBeNull()
  })

  test('RR14 the name " RENT  " with spaces and capitals counts as rent', () => {
    for (const label of [' RENT  ', 'Rent', 'rent or housing', 'Housing', 'MORTGAGE', ' Rent Or Mortgage ']) {
      expect(rentThisMonth(session({ costs: [rentCost(label, known(60_000))] })), label).toEqual(known(60_000))
    }
  })

  test('Dana and Renee hold no cost named as rent, so the section shows no S14 line for either', () => {
    for (const example of [danaExampleSession, reneeExampleSession]) {
      expect(rentThisMonth(example)).toBeNull()
      expect(foodHelpHint(example, CURRENT)?.rent).toBeUndefined()
    }
  })

  // Which rent counts is a month's rent: Day 1 is the plan's first day, and the income counts the same days.
  const rentOnce = (on: string, label = 'Rent', amount: Amount = known(60_000), id = 'c9'): DatedCost => ({
    ...rentCost(label, amount, id),
    schedule: { kind: 'once', on: day(on) },
  })
  const rentMonthly = (label = 'Rent', amount: Amount = known(60_000), id = 'c8'): DatedCost => ({
    ...rentCost(label, amount, id),
    schedule: { kind: 'monthly', dayOfMonth: 5, first: '2026-12-05' },
  })
  const rentDaily = (amount: Amount = known(4000), id = 'c7'): DatedCost => ({
    ...rentCost('Rent', amount, id),
    schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  })

  test('RR15 a cost paid every day is never a month\'s rent: cash $30, no income, "Rent" $40 a day shows no S14 line', () => {
    const s = session({ cash: known(3000), costs: [rentDaily()] })
    expect(rentThisMonth(s)).toBeNull()
    expect(hint(s)).toEqual({ calfresh: 'limitOnly', threeDays: 'incomeUnknown', shortOn: '2026-12-01' })
  })

  test('RR16 "Rent" $600 once on Day 1 and again on Day 32: this month\'s rent is $600, not $1,200', () => {
    const costs = [
      rentOnce('2026-12-01', 'Rent', known(60_000), 'c1'),
      rentOnce('2027-01-01', 'Rent', known(60_000), 'c2'),
    ]
    const s = session({ cash: known(70_000), costs })
    expect(rentThisMonth(s)).toEqual(known(60_000))
    expect(hint(s)).toEqual({ calfresh: 'limitOnly', threeDays: null, shortOn: '2027-01-01' })
  })

  test('RR17 "Rent" $600 once on Day 30 counts: S14b with $600 and $400', () => {
    const s = session({ cash: known(40_000), costs: [rentOnce('2026-12-30')] })
    expect(rentThisMonth(s)).toEqual(known(60_000))
    expect(hint(s)).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: '2026-12-30',
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 40_000 },
    })
  })

  test('RR18 "Rent" $600 once on Day 31 does not count: no rent amount and no S14 line', () => {
    const s = session({ cash: known(40_000), costs: [rentOnce('2026-12-31')] })
    expect(rentThisMonth(s)).toBeNull()
    expect(hint(s)).toEqual({ calfresh: 'limitOnly', threeDays: null, shortOn: '2026-12-31' })
  })

  test('RR19 "Rent" $600 once with no date yet counts: S14b with $600 and $400', () => {
    const s = session({ cash: known(40_000), costs: [rentCost('Rent', known(60_000))] })
    expect(rentThisMonth(s)).toEqual(known(60_000))
    expect(hint(s)).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: null,
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 40_000 },
    })
  })

  test('RR20 "Rent" $600 every month and "Rent" $40 every day: only the monthly cost counts', () => {
    const s = session({ cash: known(40_000), costs: [rentMonthly(), rentDaily(known(4000), 'c7')] })
    expect(rentThisMonth(s)).toEqual(known(60_000))
    expect(hint(s)).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: '2026-12-05',
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 40_000 },
    })
  })

  test('RR21 cash $100 and a release card $300 marked not available count as $400: S14b with $600 and $400', () => {
    const s = session({
      cash: known(10_000),
      card: { amount: known(30_000), access: 'unavailable' },
      costs: [rentMonthly()],
    })
    expect(moneyOnHand(s)).toBe(40_000)
    expect(hint(s)).toEqual({
      calfresh: 'limitOnly',
      threeDays: null,
      shortOn: '2026-12-05',
      rent: { kind: 'handOnly', rentCents: 60_000, cents: 40_000 },
    })
  })

  test('a cost that does not count never makes the rent not known, and a counted one that is not known does', () => {
    expect(rentThisMonth(session({ costs: [rentOnce('2027-02-01', 'Rent', unknown), rentMonthly()] }))).toEqual(
      known(60_000),
    )
    expect(rentThisMonth(session({ costs: [rentDaily(unknown)] }))).toBeNull()
    expect(rentThisMonth(session({ costs: [rentOnce('2027-02-01', 'Rent', unknown)] }))).toBeNull()
    expect(rentThisMonth(session({ costs: [rentOnce('2026-12-10', 'Rent', unknown), rentMonthly()] }))).toEqual({
      kind: 'unknown',
    })
  })

  test('a monthly and a dated cost in Day 1 to 30 are added; the kind and whether it is paid do not matter', () => {
    const paid = { ...rentMonthly('Rent', known(60_000), 'c1'), kind: 'otherBill' as const, paid: ['2026-12-05'] }
    const costs = [
      paid,
      rentOnce('2026-12-20', 'Mortgage', known(10_000), 'c2'),
      rentOnce('2026-12-01', 'Rent', known(500), 'c3'),
    ]
    expect(rentThisMonth(session({ costs }))).toEqual(known(70_500))
  })

  test("Day 1 is the plan's first day, and a day before it does not count", () => {
    expect(rentThisMonth(session({ costs: [rentOnce('2026-12-01')] }))).toEqual(known(60_000))
    expect(rentThisMonth(session({ costs: [rentOnce('2026-11-30')] }))).toBeNull()
  })

  test('with no plan a cost entered once on a date cannot be placed and does not count; the others still do', () => {
    const base = session({})
    const noPlan = (costs: DatedCost[]): Session => ({ ...base, plan: null, costs })
    expect(rentThisMonth(noPlan([rentOnce('2026-12-10')]))).toBeNull()
    expect(rentThisMonth(noPlan([rentCost('Rent', known(60_000))]))).toEqual(known(60_000))
    expect(rentThisMonth(noPlan([rentMonthly()]))).toEqual(known(60_000))
  })

  test('RR1 the rent line does not need the other parts: Ticket 51 results are unchanged without a rent cost', () => {
    expect(rentThisMonth(session({}))).toBeNull()
    expect(hint(session({ cash: known(40_000) }))).toEqual({ calfresh: 'limitOnly', threeDays: null, shortOn: null })
  })
})

const expected = (cents: number | null, on: DateValue, repeats?: PayRepeat): IncomeExpectation => ({
  amount: cents === null ? unknown : known(cents),
  expectedOn: on,
  usableOn: { kind: 'unknown' },
  method: 'cash',
  confirmed: 'unknown',
  ...(repeats === undefined ? {} : { repeats }),
})
const withAll = (incomes: IncomeExpectation[]): Session => {
  const [first, ...more] = incomes
  const base = session({ income: null })
  return more.length === 0 ? { ...base, income: first ?? null } : { ...base, income: first ?? null, moreIncome: more }
}

describe('ticket 54: income this month over every income', () => {
  const weekly20 = expected(20000, day('2026-12-03'), 'weekly')

  test('IF1 one time, $300 on Day 15: $300, as today', () => {
    expect(incomeThisMonth(withAll([expected(30000, day('2026-12-15'))]))).toBe(30000)
  })
  test('IF2 $200 every week from Day 3: Days 3, 10, 17 and 24 make $800', () => {
    expect(incomeThisMonth(withAll([weekly20]))).toBe(80000)
  })
  test('IF3 $500 every 2 weeks from Day 5: Days 5 and 19 make $1,000', () => {
    expect(incomeThisMonth(withAll([expected(50000, day('2026-12-05'), 'everyTwoWeeks')]))).toBe(100000)
  })
  test('IF4 $900 every month from Day 1: Jan 1 is Day 32, so $900', () => {
    expect(incomeThisMonth(withAll([expected(90000, day('2026-12-01'), 'monthly')]))).toBe(90000)
  })
  test('IF5 IF2 and $120 once on Day 20: $920', () => {
    expect(incomeThisMonth(withAll([weekly20, expected(12000, day('2026-12-20'))]))).toBe(92000)
  })
  test('IF6 IF5 with the one-time amount not known: not known', () => {
    expect(incomeThisMonth(withAll([weekly20, expected(null, day('2026-12-20'))]))).toBeNull()
  })
  test('IF7 $500 once on Day 40 alone is not known; with IF2 added, $800', () => {
    const late = expected(50000, day('2027-01-09'))
    expect(incomeThisMonth(withAll([late]))).toBeNull()
    expect(incomeThisMonth(withAll([late, weekly20]))).toBe(80000)
  })
  test('IF8 IF2 and an income whose first pay day is not known: not known', () => {
    expect(incomeThisMonth(withAll([weekly20, expected(10000, { kind: 'unknown' }, 'weekly')]))).toBeNull()
  })
  test('IF9 $100 every week from Fri Nov 27: Days 4, 11, 18 and 25 make $400', () => {
    expect(incomeThisMonth(withAll([expected(10000, day('2026-11-27'), 'weekly')]))).toBe(40000)
  })
  test('IF10 $700 every week from Day 1: Days 1, 8, 15, 22 and 29 make $3,500, at or over the limit', () => {
    const s = withAll([expected(70000, day('2026-12-01'), 'weekly')])
    expect(incomeThisMonth(s)).toBe(350000)
    expect(foodHelpHint(s, CURRENT)?.calfresh ?? null).toBeNull()
    expect(foodHelpHint(withAll([expected(70000, day('2026-12-01'))]), CURRENT)?.calfresh).toBe('underLimit')
  })
  test('IF11 Dana and Renee: not known and not known', () => {
    expect(incomeThisMonth(danaExampleSession)).toBeNull()
    expect(incomeThisMonth(reneeExampleSession)).toBeNull()
  })
})

const hintOf = (calfresh: FoodHelpHint['calfresh'], over: Partial<FoodHelpHint> = {}): FoodHelpHint => ({
  calfresh,
  threeDays: null,
  shortOn: null,
  ...over,
})

describe('food comes first on the money picture (ticket 57, stage 4, rows FH1 to FH4)', () => {
  test('FH1 a CalFresh line that says the income is under the limit puts food first', () => {
    expect(foodComesFirst(hintOf('underLimit'))).toBe(true)
  })
  test('FH2 the limit alone, a stale limit, no CalFresh part and a short day alone leave the section in place', () => {
    expect(foodComesFirst(hintOf('limitOnly'))).toBe(false)
    expect(foodComesFirst(hintOf('stale'))).toBe(false)
    expect(foodComesFirst(hintOf(null))).toBe(false)
    expect(foodComesFirst(hintOf(null, { shortOn: '2026-12-11' }))).toBe(false)
    expect(foodComesFirst(hintOf('limitOnly', { shortOn: '2026-12-11' }))).toBe(false)
  })
  test('FH3 any help-within-3-days line, and a rent line, put food first', () => {
    expect(foodComesFirst(hintOf('limitOnly', { threeDays: 'incomeUnder' }))).toBe(true)
    expect(foodComesFirst(hintOf('limitOnly', { threeDays: 'incomeUnknown' }))).toBe(true)
    expect(foodComesFirst(hintOf('limitOnly', { rent: { kind: 'handOnly', rentCents: 60_000, cents: 40_000 } }))).toBe(
      true,
    )
    expect(foodComesFirst(hintOf(null, { threeDays: 'incomeUnder' }))).toBe(true)
  })
  test('FH4 no hint is no section, so nothing comes first', () => {
    expect(foodComesFirst(null)).toBe(false)
  })
  test('FH6 it reads the hint and nothing else: Dana and Renee keep their place, and the hint is what it was', () => {
    expect(foodComesFirst(hint(danaExampleSession))).toBe(false)
    expect(foodComesFirst(hint(reneeExampleSession))).toBe(false)
    expect(foodComesFirst(hint(session({})))).toBe(true)
    expect(foodComesFirst(hint(session({ income: pay(120) })))).toBe(true)
    expect(foodComesFirst(foodHelpHint(session({ cash: known(50_000), income: pay(3000) }), CURRENT))).toBe(false)
  })
})
