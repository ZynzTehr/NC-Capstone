// Unit suite back-on-track: rows BT1 to BT17 of ticket 43, rewritten for ticket 64 (expected pay counts in the day figures).
// Expected values are literals. A pay is in the days the circle reads, so each test builds the input with the pay in it.
import { describe, expect, test } from 'vite-plus/test'
import { backOnTrack, backOnTrackOf } from './back-on-track'
import { calendarDays, type CalendarDays } from './calendar-days'
import { danaExampleSession, danaOriginal, reneeExampleSession, reneeOriginal } from './fixtures'
import { forecast } from './forecast'
import { howLong } from './how-long'
import { countedPayments, livePay } from './income'
import { toForecastInput } from './to-forecast-input'
import { describeHowLong } from './words'
import type { Amount, DatedCost, DateValue, ForecastInput, IncomeExpectation, Session } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const on = (date: string): DateValue => ({ kind: 'known', date })
const unknownDay: DateValue = { kind: 'unknown' }
function income(amount: Amount, expectedOn: DateValue, usableOn: DateValue): IncomeExpectation {
  return { amount, expectedOn, usableOn, method: 'cash', confirmed: 'unknown' }
}
/** The input with the payments the incomes count in it, as `toForecastInput` builds them. */
function withPay(base: ForecastInput, incomes: IncomeExpectation[], bankCounted: boolean = false): ForecastInput {
  const pay = countedPayments(incomes, base.window.start, bankCounted)
  const bank = bankCounted ? { bank: { checking: { amount: known(0), counted: true } } } : {}
  return {
    ...base,
    snapshot: { ...base.snapshot, ...bank },
    ...(pay.length === 0 ? {} : { pay }),
  }
}
function days(input: ForecastInput): CalendarDays {
  const list = calendarDays(input)
  if (list === null) throw new Error('calendarDays gave null')
  return list
}
/** The circle of one income on the plan's days. */
function circle(one: IncomeExpectation, base: ForecastInput = danaOriginal, bankCounted: boolean = false) {
  return backOnTrack(days(withPay(base, [one], bankCounted)))
}
const idOf = (id: string): string => id
const dana = days(danaOriginal)
const renee = days(reneeOriginal)
const cents = (list: CalendarDays, day: number): number => {
  const entry = list.find((d) => d.day === day)
  if (entry === undefined || (entry.combined.kind !== 'complete' && entry.combined.kind !== 'partial')) {
    throw new Error('no figure')
  }
  return entry.combined.cents
}

describe('backOnTrack', () => {
  test('BT1 usable and expected on Day 13: the circle is Day 13 with its own figure, and Day 14 stays above zero', () => {
    const input = withPay(danaOriginal, [income(known(7000), on('2026-12-13'), on('2026-12-13'))])
    const list = days(input)
    expect(backOnTrack(list)).toEqual({ day: 13, date: '2026-12-13', figure: { kind: 'complete', cents: 4300 } })
    // Day 14: -$37 plus $70 is $33, still zero or above.
    expect(cents(list, 14)).toBe(3300)
    expect(cents(list, 12)).toBe(-1700)
  })

  test('BT2 usable day unknown: the expected day is used', () => {
    expect(circle(income(known(7000), on('2026-12-13'), unknownDay))).toEqual({
      day: 13,
      date: '2026-12-13',
      figure: { kind: 'complete', cents: 4300 },
    })
  })

  test('BT3 the usable day wins over an earlier expected day', () => {
    expect(circle(income(known(7000), on('2026-12-12'), on('2026-12-13')))).toEqual({
      day: 13,
      date: '2026-12-13',
      figure: { kind: 'complete', cents: 4300 },
    })
  })

  test('BT4 pay on the first short day itself: no day is short, so there is no circle (it flipped in ticket 64)', () => {
    const list = days(withPay(danaOriginal, [income(known(7000), on('2026-12-11'), on('2026-12-11'))]))
    expect(cents(list, 11)).toBe(6300)
    expect(list.every((d) => cents(list, d.day) >= 0)).toBe(true)
    expect(backOnTrack(list)).toBeNull()
  })

  test('BT5 an amount that is unknown, not entered or not applicable counts nothing and gives no circle', () => {
    for (const amount of [{ kind: 'unknown' }, { kind: 'notEntered' }, { kind: 'notApplicable' }] as const) {
      const one = income(amount, on('2026-12-13'), on('2026-12-13'))
      expect(countedPayments([one], '2026-12-01', true)).toEqual([])
      expect(circle(one)).toBeNull()
    }
  })

  test('BT6 a pay that does not carry the money back to zero gives no circle', () => {
    expect(circle(income(known(1000), on('2026-12-13'), on('2026-12-13')))).toBeNull()
  })

  test('BT7 a pay that covers Day 13 and is used up by Day 14 gives no circle', () => {
    expect(circle(income(known(3000), on('2026-12-13'), on('2026-12-13')))).toBeNull()
  })

  test('BT8 a day of exactly zero is a circle', () => {
    expect(circle(income(known(3700), on('2026-12-14'), on('2026-12-14')))).toEqual({
      day: 14,
      date: '2026-12-14',
      figure: { kind: 'complete', cents: 0 },
    })
  })

  test('BT9 a pay day before the first short day gives no circle: no day runs short at all', () => {
    expect(circle(income(known(7000), on('2026-12-05'), on('2026-12-05')))).toBeNull()
  })

  test('BT10 a pay day after the last drawn day, or before the first, gives no circle', () => {
    expect(circle(income(known(7000), on('2026-12-16'), on('2026-12-16')))).toBeNull()
    expect(circle(income(known(7000), on('2026-11-30'), on('2026-11-30')))).toBeNull()
  })

  test('BT11 Renee: short from Day 12, pay of $40 on Day 13 gives the circle on Day 13', () => {
    expect(circle(income(known(4000), on('2026-12-13'), on('2026-12-13')), reneeOriginal)).toEqual({
      day: 13,
      date: '2026-12-13',
      figure: { kind: 'complete', cents: 2000 },
    })
    const list = days(withPay(reneeOriginal, [income(known(4000), on('2026-12-13'), on('2026-12-13'))]))
    expect(cents(list, 14)).toBe(1000)
  })

  test('BT12 no income, and no known day, give no circle', () => {
    expect(backOnTrack(dana)).toBeNull()
    expect(circle(income(known(7000), unknownDay, unknownDay))).toBeNull()
  })

  test("BT13 a day that leaves something out gives a partial figure with the day's own lines", () => {
    const phone: DatedCost = {
      id: 'c9',
      label: 'Phone',
      amount: { kind: 'unknown' },
      schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'everyday',
      issuer: 'notApplicable',
      paid: [],
    }
    const list = days(
      withPay({ ...danaOriginal, costs: [...danaOriginal.costs, phone] }, [
        income(known(7000), on('2026-12-13'), on('2026-12-13')),
      ]),
    )
    const mark = backOnTrack(list)
    const day13 = list.find((d) => d.day === 13)
    if (mark === null || day13 === undefined || day13.combined.kind !== 'partial') throw new Error('no partial mark')
    expect(mark.figure).toEqual(day13.combined)
    expect(mark.figure.kind).toBe('partial')
    expect(day13.combined.cents).toBe(4300)
  })

  test('BT14 a counted pay changes the figures from its day only; the usable total and the days before it do not move', () => {
    const pay = income(known(7000), on('2026-12-13'), on('2026-12-13'))
    for (const example of [danaExampleSession, reneeExampleSession]) {
      const withIncome: Session = { ...example, income: pay }
      const without: Session = { ...example, income: null }
      const a = toForecastInput(withIncome)
      const b = toForecastInput(without)
      if (a === null || b === null) throw new Error('no forecast input')
      expect(a.pay).toEqual([{ on: '2026-12-13', cents: 7000, pocket: 'cash' }])
      expect(b.pay).toBeUndefined()
      expect(forecast(a).usableTotal).toEqual(forecast(b).usableTotal)
      const plan = { start: '2026-12-01', lengthDays: 14 } as const
      // The sentence that follows the figures reads the same pay: a short answer does not rest on it.
      expect(describeHowLong(howLong(a), plan, idOf, 4, livePay(a))).toEqual(describeHowLong(howLong(b), plan, idOf, 4))
      const [da, db] = [days(a), days(b)]
      expect(da.slice(0, 12)).toEqual(db.slice(0, 12))
      expect(da.find((d) => d.day === 13)?.credits).toBe(7000)
    }
    // The Dana and Renee table values without income, unchanged.
    expect(dana.map((d) => cents(dana, d.day))).toEqual([
      15300, 14300, 13300, 12300, 5300, 4300, 3300, 2300, 1300, 300, -700, -1700, -2700, -3700,
    ])
    expect(renee.map((d) => cents(renee, d.day)).slice(8)).toEqual([2000, 1000, 0, -1000, -2000, -3000])
  })

  test('BT15 only cash, and direct deposit into a counted bank account, count: check, pay card, other and unknown do not', () => {
    const base = income(known(7000), on('2026-12-13'), on('2026-12-13'))
    expect(circle({ ...base, method: 'cash' })?.date).toBe('2026-12-13')
    // No bank account is counted: a direct deposit is listed and not counted.
    expect(circle({ ...base, method: 'directDeposit' })).toBeNull()
    expect(countedPayments([{ ...base, method: 'directDeposit' }], '2026-12-01', false)).toEqual([])
    for (const method of ['payCard', 'check', 'other', 'unknown'] as const) {
      expect(countedPayments([{ ...base, method }], '2026-12-01', true), method).toEqual([])
      expect(circle({ ...base, method }, danaOriginal, true), method).toBeNull()
    }
    expect(backOnTrackOf(danaOriginal, 'plan', { ...base, method: 'directDeposit' })).toBeNull()
    expect(
      backOnTrackOf(danaOriginal, 'firstShort', { ...base, amount: known(12000), method: 'directDeposit' }),
    ).toBeNull()
  })

  test('BT16 income paid into a bank gets a circle when a bank account is counted toward the plan', () => {
    const base = { ...income(known(7000), on('2026-12-13'), on('2026-12-13')), method: 'directDeposit' as const }
    expect(circle(base, danaOriginal, true)?.date).toBe('2026-12-13')
    expect(circle(base, danaOriginal, false)).toBeNull()
    expect(countedPayments([base], '2026-12-01', true)).toEqual([{ on: '2026-12-13', cents: 7000, pocket: 'bank' }])
  })

  test('BT17 the pay day is the later of the expected and usable days: the circle is never before it', () => {
    // $70 on its own is the circle on Day 13 (BT1). Expected Dec 14 with usable Dec 12 is counted from Dec 14, the later day.
    expect(circle(income(known(7000), on('2026-12-14'), on('2026-12-12')))).toMatchObject({ date: '2026-12-14' })
    // Usable after expected is the pay day, as before.
    expect(circle(income(known(7000), on('2026-12-12'), on('2026-12-14')))).toMatchObject({ date: '2026-12-14' })
  })

  test('BT18 money short again after the pay: no second circle, and none when it never recovers', () => {
    // $70 on Day 13 then a cost of $80 on Day 14: Day 13 is back, Day 14 is short again, so the final run is empty.
    const bigCost: DatedCost = {
      id: 'c8',
      label: 'Repair',
      amount: known(8000),
      schedule: { kind: 'once', on: on('2026-12-14') },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'everyday',
      issuer: 'notApplicable',
      paid: [],
    }
    const list = days(
      withPay({ ...danaOriginal, costs: [...danaOriginal.costs, bigCost] }, [
        income(known(7000), on('2026-12-13'), on('2026-12-13')),
      ]),
    )
    expect(cents(list, 13)).toBe(4300)
    expect(cents(list, 14)).toBeLessThan(0)
    expect(backOnTrack(list)).toBeNull()
  })
})

describe('ticket 64: the income is in the figures only as counted pay', () => {
  test('IR9 no income gives no pay key; one and six repeating incomes give pay and move no figure before the first pay day', () => {
    const one: IncomeExpectation = income(known(7000), on('2026-12-13'), on('2026-12-13'))
    const repeats = ['weekly', 'everyTwoWeeks', 'monthly', 'weekly', 'everyTwoWeeks', 'monthly'] as const
    const six: IncomeExpectation[] = repeats.map((repeat, i) => ({
      ...income(known(5000 * (i + 1)), on(`2026-12-0${i + 2}`), on(`2026-12-0${i + 3}`)),
      repeats: repeat,
      source: i % 2 === 0 ? 'unemployment' : 'socialSecurity',
    }))
    for (const example of [danaExampleSession, reneeExampleSession]) {
      const sessions: Session[] = [
        { ...example, income: null },
        { ...example, income: one },
        { ...example, income: six[0] ?? null, moreIncome: six.slice(1) },
      ]
      const inputs = sessions.map((session) => {
        const input = toForecastInput(session)
        if (input === null) throw new Error('no forecast input')
        return input
      })
      const [none, ...rest] = inputs
      if (none === undefined) throw new Error('no input')
      expect('pay' in none).toBe(false)
      for (const input of rest) {
        const { pay, ...bare } = input
        expect(pay?.length).toBeGreaterThan(0)
        expect(bare).toEqual(none)
        // The usable total is money received: no pay is in it.
        expect(forecast(input).usableTotal).toEqual(forecast(none).usableTotal)
        // No pay is dated before Dec 3, so the days before it are the days without pay.
        expect(calendarDays(input)?.slice(0, 1)).toEqual(calendarDays(none)?.slice(0, 1))
      }
    }
  })
})
