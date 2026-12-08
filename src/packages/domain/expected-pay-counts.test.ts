// Unit suite expected-pay-counts: the domain rows of ticket 64 (CP5 to CP15, CP19, CP20, CP21, CP22, CP23). The expected
// pay counts in the day figures from the day it can be used, never in the usable total. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { backOnTrack } from './back-on-track'
import { calendarDays, monthTotals, type CalendarDays } from './calendar-days'
import { danaExampleSession, danaOriginal, reneeExampleSession, reneeOriginal } from './fixtures'
import { forecast } from './forecast'
import { howLong } from './how-long'
import { canBeCounted, countedPayments, countsInFigures, livePay, payments } from './income'
import { toForecastInput } from './to-forecast-input'
import type { Amount, DateValue, ForecastInput, IncomeExpectation, PayMethod, Session } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const on = (date: string): DateValue => ({ kind: 'known', date })
const unknownDay: DateValue = { kind: 'unknown' }
const FIRST = '2026-12-01'
function income(over: Partial<IncomeExpectation> = {}): IncomeExpectation {
  return {
    amount: known(7000),
    expectedOn: on('2026-12-13'),
    usableOn: on('2026-12-13'),
    method: 'cash',
    confirmed: 'unknown',
    ...over,
  }
}
/** Dana's input with the payments these incomes count, as `toForecastInput` builds them. */
function inputWith(incomes: IncomeExpectation[], bankCounted: boolean = false): ForecastInput {
  const pay = countedPayments(incomes, FIRST, bankCounted)
  return {
    ...danaOriginal,
    snapshot: {
      ...danaOriginal.snapshot,
      ...(bankCounted ? { bank: { checking: { amount: known(0), counted: true } } } : {}),
    },
    ...(pay.length === 0 ? {} : { pay }),
  }
}
function daysOf(input: ForecastInput): CalendarDays {
  const days = calendarDays(input)
  if (days === null) throw new Error('no days')
  return days
}
const centsOf = (days: CalendarDays, day: number): number => {
  const entry = days.find((d) => d.day === day)
  if (entry === undefined || (entry.combined.kind !== 'complete' && entry.combined.kind !== 'partial')) {
    throw new Error('no figure')
  }
  return entry.combined.cents
}
const figures = (days: CalendarDays): number[] => days.map((d) => centsOf(days, d.day))
const DANA = [15300, 14300, 13300, 12300, 5300, 4300, 3300, 2300, 1300, 300, -700, -1700, -2700, -3700]

describe('which pay counts (CP5, CP22, CP23)', () => {
  test('CP23 only cash, and direct deposit into a counted bank account, count; check, pay card, other and unknown are listed', () => {
    const methods: [PayMethod, boolean, boolean][] = [
      ['cash', false, true],
      ['cash', true, true],
      ['directDeposit', false, false],
      ['directDeposit', true, true],
      ['check', true, false],
      ['payCard', true, false],
      ['other', true, false],
      ['unknown', true, false],
    ]
    for (const [method, bankCounted, counts] of methods) {
      const one = income({ method })
      expect(countsInFigures(one, bankCounted), `${method} ${bankCounted}`).toBe(counts)
      expect(countedPayments([one], FIRST, bankCounted).length > 0, `${method} ${bankCounted}`).toBe(counts)
    }
    // Cash goes into the cash pocket and a direct deposit into the bank pocket.
    expect(countedPayments([income()], FIRST, false)).toEqual([{ on: '2026-12-13', cents: 7000, pocket: 'cash' }])
    expect(countedPayments([income({ method: 'directDeposit' })], FIRST, true)).toEqual([
      { on: '2026-12-13', cents: 7000, pocket: 'bank' },
    ])
  })

  test('CP5 an amount not known, not entered or not applicable is not counted, never as zero, and no figure moves', () => {
    for (const amount of [{ kind: 'unknown' }, { kind: 'notEntered' }, { kind: 'notApplicable' }] as const) {
      const input = inputWith([income({ amount })])
      expect(input.pay).toBeUndefined()
      expect(figures(daysOf(input))).toEqual(DANA)
    }
  })

  test('CP5 no known day, a usable day past Day 180 and a day before the count day are not counted and move no figure', () => {
    expect(inputWith([income({ expectedOn: unknownDay, usableOn: unknownDay })]).pay).toBeUndefined()
    // Usable on Day 182 (2027-05-31): the money cannot be used inside the days counted, so it is not counted on its pay day.
    const far = income({ expectedOn: on('2026-12-13'), usableOn: on('2027-05-31') })
    expect(payments(far, FIRST).every((p) => !canBeCounted(p, FIRST))).toBe(true)
    expect(inputWith([far]).pay).toBeUndefined()
    expect(figures(daysOf(inputWith([far])))).toEqual(DANA)
    // Before the count day: dated Nov 30, with the money counted on Day 1, it is not inside the days counted at all.
    expect(inputWith([income({ expectedOn: on('2026-11-30'), usableOn: on('2026-11-30') })]).pay).toBeUndefined()
  })

  test('CP22 a pay marked Confirmed: No or I do not know still counts: nothing reads confirmed', () => {
    for (const confirmed of ['no', 'unknown', 'yes'] as const) {
      expect(countedPayments([income({ confirmed })], FIRST, false), confirmed).toEqual([
        { on: '2026-12-13', cents: 7000, pocket: 'cash' },
      ])
    }
  })
})

describe('when it counts (CP6, CP7, CP8, CP9, CP10, CP11, CP12, CP13)', () => {
  test('CP6 a pay usable later than its pay day is credited on the usable day', () => {
    const input = inputWith([income({ expectedOn: on('2026-12-11'), usableOn: on('2026-12-13') })])
    expect(input.pay).toEqual([{ on: '2026-12-13', cents: 7000, pocket: 'cash' }])
    const days = daysOf(input)
    expect(figures(days).slice(10, 13)).toEqual([-700, -1700, 4300])
    expect(backOnTrack(days)).toMatchObject({ day: 13, date: '2026-12-13' })
    // A pay day that comes later than the usable day is its own day.
    expect(inputWith([income({ expectedOn: on('2026-12-13'), usableOn: on('2026-12-11') })]).pay?.[0]?.on).toBe(
      '2026-12-13',
    )
  })

  test('CP7 a weekly pay counts each payment once', () => {
    const weekly = income({
      amount: known(3000),
      expectedOn: on('2026-12-04'),
      usableOn: on('2026-12-04'),
      repeats: 'weekly',
    })
    const input = inputWith([weekly])
    expect(input.pay?.map((p) => p.on)).toEqual(
      Array.from({ length: 26 }, (_, i) => new Date(Date.UTC(2026, 11, 4 + 7 * i)).toISOString().slice(0, 10)),
    )
    const days = daysOf({ ...input, window: { ...input.window, lengthDays: 28 } })
    expect(days.filter((d) => d.credits > 0).map((d) => d.date)).toEqual([
      '2026-12-04',
      '2026-12-11',
      '2026-12-18',
      '2026-12-25',
    ])
    expect(days.reduce((sum, d) => sum + d.credits, 0)).toBe(12000)
  })

  test('CP8 a pay and a cost on one day leave no short day, so no circle', () => {
    // Day 11 is −$7 without pay; $70 on Day 11 makes it $63.
    const days = daysOf(inputWith([income({ expectedOn: on('2026-12-11'), usableOn: on('2026-12-11') })]))
    expect(centsOf(days, 11)).toBe(6300)
    expect(days.every((d) => centsOf(days, d.day) >= 0)).toBe(true)
    expect(backOnTrack(days)).toBeNull()
  })

  test('CP9 a pay too small to reach $0 lowers the figures, leaves them short, and gives no circle', () => {
    const days = daysOf(inputWith([income({ amount: known(1000) })]))
    expect(figures(days).slice(10)).toEqual([-700, -1700, -1700, -2700])
    expect(backOnTrack(days)).toBeNull()
  })

  test('CP10 money short again after the pay stays short, with no second circle, and none when it never recovers', () => {
    // $70 on Day 13 gives $43 and $33, then an $80 cost on Day 14 puts Day 14 at −$47 again.
    const input = inputWith([income()])
    const withCost: ForecastInput = {
      ...input,
      costs: [
        ...input.costs,
        {
          id: 'c9',
          label: 'Repair',
          amount: known(8000),
          schedule: { kind: 'once', on: on('2026-12-14') },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
          paid: [],
        },
      ],
    }
    const days = daysOf(withCost)
    expect(centsOf(days, 13)).toBe(4300)
    expect(centsOf(days, 14)).toBe(-4700)
    expect(backOnTrack(days)).toBeNull()
  })

  test('CP11 two incomes on one day, one counted: the credits are summed and only the counted one is in the figure', () => {
    const input = inputWith([income({ amount: known(7000) }), income({ amount: known(5000), method: 'check' })])
    expect(input.pay).toEqual([{ on: '2026-12-13', cents: 7000, pocket: 'cash' }])
    // The check income adds nothing to the day: the credit is the counted $70 alone.
    expect(daysOf(input).find((d) => d.day === 13)?.credits).toBe(7000)
    expect(centsOf(daysOf(input), 13)).toBe(4300)
    // Two that count, a cash pay and a direct deposit into a counted bank account, are summed on the day.
    const both = inputWith(
      [income({ amount: known(7000) }), income({ amount: known(5000), method: 'directDeposit' })],
      true,
    )
    expect(both.pay).toEqual([
      { on: '2026-12-13', cents: 7000, pocket: 'cash' },
      { on: '2026-12-13', cents: 5000, pocket: 'bank' },
    ])
    expect(daysOf(both).find((d) => d.day === 13)?.credits).toBe(12000)
    expect(centsOf(daysOf(both), 13)).toBe(9300)
  })

  test('CP12 a pay after the last day drawn moves no drawn figure, and is counted in how long it lasts', () => {
    // Dana with $50 more cash is short from Day 16, after the plan end. $100 on Day 15 is in the days after the plan end.
    const richer: ForecastInput = {
      ...danaOriginal,
      snapshot: {
        ...danaOriginal.snapshot,
        cash: known(danaOriginal.snapshot.cash.kind === 'known' ? danaOriginal.snapshot.cash.cents + 5000 : 0),
      },
    }
    const pay = countedPayments(
      [income({ amount: known(10000), expectedOn: on('2026-12-15'), usableOn: on('2026-12-15') })],
      FIRST,
      false,
    )
    const withPay: ForecastInput = { ...richer, pay }
    expect(figures(daysOf(withPay))).toEqual(figures(daysOf(richer)))
    expect(forecast(richer).firstShortDay).toBeNull()
    const before = howLong(richer)
    const after = howLong(withPay)
    expect(before?.outcome.kind === 'short' ? before.outcome.firstShort.day : null).toBe(16)
    expect(after?.outcome.kind === 'short' ? after.outcome.firstShort.day : null).toBe(26)
  })

  test('CP13 a pay dated on the count day is not added, since the typed balance is the truth for that day', () => {
    const onDay = income({ expectedOn: on('2026-12-01'), usableOn: on('2026-12-01') })
    expect(countedPayments([onDay], FIRST, false)).toEqual([{ on: '2026-12-01', cents: 7000, pocket: 'cash' }])
    const input = inputWith([onDay])
    expect(livePay(input)).toEqual([])
    expect(figures(daysOf(input))).toEqual(DANA)
    // The day after the count day is added.
    expect(centsOf(daysOf(inputWith([income({ expectedOn: on('2026-12-02'), usableOn: on('2026-12-02') })])), 2)).toBe(
      21300,
    )
  })
})

describe('what it never touches (CP14, CP15, CP19, CP20, CP21)', () => {
  test('CP14 the usable total is received money only: no pay is ever in it', () => {
    for (const method of ['cash', 'directDeposit', 'check'] as const) {
      const input = inputWith([income({ method })], true)
      expect(forecast(input).usableTotal).toEqual(forecast({ ...input, pay: [] }).usableTotal)
    }
    const heavy = inputWith([income({ amount: known(900000) })])
    expect(forecast(heavy).usableTotal).toEqual(forecast(danaOriginal).usableTotal)
  })

  test('CP15 available plus credits minus debits is the day figure on every day, and the month summary the same', () => {
    const input = inputWith([
      income({ amount: known(3000), expectedOn: on('2026-12-04'), usableOn: on('2026-12-05'), repeats: 'weekly' }),
    ])
    const days = daysOf(input)
    for (const day of days) {
      if (day.available.kind === 'unavailable' || day.available.kind === 'none') continue
      if (day.debitTotal.kind === 'unavailable' || day.debitTotal.kind === 'none') continue
      if (day.combined.kind === 'unavailable' || day.combined.kind === 'none') continue
      expect(day.available.cents + day.credits - day.debitTotal.cents, `Day ${day.day}`).toBe(day.combined.cents)
    }
    expect(days.filter((d) => d.credits > 0).map((d) => d.date)).toEqual(['2026-12-05', '2026-12-12'])
    for (const month of monthTotals(days, input)) {
      if (month.available.kind === 'unavailable' || month.available.kind === 'none') continue
      if (month.debits.kind === 'unavailable' || month.debits.kind === 'none') continue
      if (month.leftover.kind === 'unavailable' || month.leftover.kind === 'none') continue
      expect(month.available.cents + month.credits - month.debits.cents, month.key).toBe(month.leftover.cents)
    }
  })

  test('CP19 removing the expected pay returns every figure to the figures without it', () => {
    const withPay: Session = { ...danaExampleSession, income: income({ amount: known(7000) }) }
    const removed: Session = { ...withPay, income: null }
    const a = toForecastInput(removed)
    const b = toForecastInput(danaExampleSession)
    expect(a).not.toBeNull()
    expect(figures(daysOf(a ?? danaOriginal))).toEqual(figures(daysOf(b ?? danaOriginal)))
    expect(a?.pay).toBeUndefined()
  })

  test('CP20 the payments in the input hold numbers and a date only: no label, name or typed text', () => {
    const input = inputWith([income({ source: 'unemployment', repeats: 'weekly' })])
    for (const entry of input.pay ?? []) expect(Object.keys(entry).toSorted()).toEqual(['cents', 'on', 'pocket'])
    expect(JSON.stringify(input.pay)).not.toMatch(/unemployment|weekly|confirmed|method/)
  })

  test('CP21 Dana and Renee count no pay, so their input has no pay key and every figure is the oracle', () => {
    // Dana's session has an income whose amount and way of being paid are not known, so it counts nothing.
    expect(danaExampleSession.income).not.toBeNull()
    const dana = toForecastInput(danaExampleSession)
    const renee = toForecastInput(reneeExampleSession)
    expect(dana).not.toBeNull()
    expect(renee).not.toBeNull()
    expect(dana?.pay).toBeUndefined()
    expect(renee?.pay).toBeUndefined()
    expect(figures(daysOf(dana ?? danaOriginal))).toEqual(DANA)
    expect(figures(daysOf(renee ?? reneeOriginal)).slice(8)).toEqual([2000, 1000, 0, -1000, -2000, -3000])
    expect(figures(daysOf(reneeOriginal)).slice(8)).toEqual([2000, 1000, 0, -1000, -2000, -3000])
    expect(figures(daysOf(danaOriginal))).toEqual(DANA)
  })
})
