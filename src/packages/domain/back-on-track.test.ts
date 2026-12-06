// Unit suite back-on-track: rows BT1 to BT14 of ticket 43. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { backOnTrack, backOnTrackOf } from './back-on-track'
import { calendarDays, type CalendarDays } from './calendar-days'
import { danaExampleSession, danaOriginal, reneeExampleSession, reneeOriginal } from './fixtures'
import { forecast } from './forecast'
import { howLong } from './how-long'
import { toForecastInput } from './to-forecast-input'
import { describeHowLong } from './words'
import type { Amount, DatedCost, DateValue, ForecastInput, IncomeExpectation, Session } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const on = (date: string): DateValue => ({ kind: 'known', date })
const unknownDay: DateValue = { kind: 'unknown' }
function income(amount: Amount, expectedOn: DateValue, usableOn: DateValue): IncomeExpectation {
  return { amount, expectedOn, usableOn, method: 'cash', confirmed: 'unknown' }
}
function need(input: ForecastInput): CalendarDays {
  const days = calendarDays(input)
  if (days === null) throw new Error('calendarDays gave null')
  return days
}
const idOf = (id: string): string => id
const dana = need(danaOriginal)
const renee = need(reneeOriginal)
const cents = (days: CalendarDays, day: number): number => {
  const entry = days.find((d) => d.day === day)
  if (entry === undefined || (entry.combined.kind !== 'complete' && entry.combined.kind !== 'partial')) {
    throw new Error('no figure')
  }
  return entry.combined.cents
}

describe('backOnTrack', () => {
  test('BT1 usable and expected on Day 13: the mark is Day 13 and the cover lasts to Day 14', () => {
    const mark = backOnTrack(dana, income(known(7000), on('2026-12-13'), on('2026-12-13')))
    expect(mark).toEqual({
      day: 13,
      date: '2026-12-13',
      payOn: '2026-12-13',
      whatIf: { kind: 'complete', cents: 4300 },
    })
    // Day 14: -$37 plus $70 is $33, still zero or above.
    expect(cents(dana, 14) + 7000).toBe(3300)
  })

  test('BT2 usable day unknown: the expected day is used', () => {
    expect(backOnTrack(dana, income(known(7000), on('2026-12-13'), unknownDay))).toEqual({
      day: 13,
      date: '2026-12-13',
      payOn: '2026-12-13',
      whatIf: { kind: 'complete', cents: 4300 },
    })
  })

  test('BT3 the usable day wins over an earlier expected day', () => {
    expect(backOnTrack(dana, income(known(7000), on('2026-12-12'), on('2026-12-13')))).toEqual({
      day: 13,
      date: '2026-12-13',
      payOn: '2026-12-13',
      whatIf: { kind: 'complete', cents: 4300 },
    })
  })

  test('BT4 pay on the first short day itself: the mark is that day', () => {
    expect(backOnTrack(dana, income(known(7000), on('2026-12-11'), on('2026-12-11')))).toEqual({
      day: 11,
      date: '2026-12-11',
      payOn: '2026-12-11',
      whatIf: { kind: 'complete', cents: 6300 },
    })
    expect(cents(dana, 14) + 7000).toBe(3300)
  })

  test('BT5 an amount that is unknown, not entered or not applicable gives no mark', () => {
    expect(backOnTrack(dana, income({ kind: 'unknown' }, on('2026-12-13'), on('2026-12-13')))).toBeNull()
    expect(backOnTrack(dana, income({ kind: 'notEntered' }, on('2026-12-13'), on('2026-12-13')))).toBeNull()
    expect(backOnTrack(dana, income({ kind: 'notApplicable' }, on('2026-12-13'), on('2026-12-13')))).toBeNull()
  })

  test('BT6 a pay that does not carry the money back to zero gives no mark', () => {
    expect(backOnTrack(dana, income(known(1000), on('2026-12-13'), on('2026-12-13')))).toBeNull()
  })

  test('BT7 a pay that covers Day 13 and is used up by Day 14 gives no mark', () => {
    expect(backOnTrack(dana, income(known(3000), on('2026-12-13'), on('2026-12-13')))).toBeNull()
  })

  test('BT8 a what-if of exactly zero is a mark', () => {
    expect(backOnTrack(dana, income(known(3700), on('2026-12-14'), on('2026-12-14')))).toEqual({
      day: 14,
      date: '2026-12-14',
      payOn: '2026-12-14',
      whatIf: { kind: 'complete', cents: 0 },
    })
  })

  test('BT9 a pay day before the first short day gives no mark', () => {
    expect(backOnTrack(dana, income(known(7000), on('2026-12-05'), on('2026-12-05')))).toBeNull()
  })

  test('BT10 a pay day after the last drawn day, or before the first, gives no mark', () => {
    expect(backOnTrack(dana, income(known(7000), on('2026-12-16'), on('2026-12-16')))).toBeNull()
    expect(backOnTrack(dana, income(known(7000), on('2026-11-30'), on('2026-11-30')))).toBeNull()
  })

  test('BT11 Renee: short from Day 12, pay of $40 on Day 13 marks Day 13', () => {
    expect(backOnTrack(renee, income(known(4000), on('2026-12-13'), on('2026-12-13')))).toEqual({
      day: 13,
      date: '2026-12-13',
      payOn: '2026-12-13',
      whatIf: { kind: 'complete', cents: 2000 },
    })
    expect(cents(renee, 14) + 4000).toBe(1000)
  })

  test('BT12 no income, and no known day, give no mark', () => {
    expect(backOnTrack(dana, null)).toBeNull()
    expect(backOnTrack(dana, income(known(7000), unknownDay, unknownDay))).toBeNull()
  })

  test("BT13 a day that leaves something out gives a partial what-if with the day's own lines", () => {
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
    const days = need({ ...danaOriginal, costs: [...danaOriginal.costs, phone] })
    const mark = backOnTrack(days, income(known(7000), on('2026-12-13'), on('2026-12-13')))
    const day13 = days.find((d) => d.day === 13)
    if (mark === null || day13 === undefined || day13.combined.kind !== 'partial') throw new Error('no partial mark')
    expect(mark.whatIf.kind).toBe('partial')
    if (mark.whatIf.kind !== 'partial') throw new Error('not partial')
    expect(mark.whatIf.missing).toEqual(day13.combined.missing)
    expect(mark.whatIf.cents).toBe(day13.combined.cents + 7000)
  })

  test('BT14 expected pay changes no figure of the forecast, how long it lasts or the calendar', () => {
    const pay = income(known(7000), on('2026-12-13'), on('2026-12-13'))
    for (const example of [danaExampleSession, reneeExampleSession]) {
      const withPay: Session = { ...example, income: pay }
      const without: Session = { ...example, income: null }
      const a = toForecastInput(withPay)
      const b = toForecastInput(without)
      if (a === null || b === null) throw new Error('no forecast input')
      expect(forecast(a)).toEqual(forecast(b))
      expect(howLong(a)).toEqual(howLong(b))
      expect(calendarDays(a)).toEqual(calendarDays(b))
      const plan = { start: '2026-12-01', lengthDays: 14 } as const
      expect(describeHowLong(howLong(a), plan, idOf, 4)).toEqual(describeHowLong(howLong(b), plan, idOf, 4))
    }
    // The Dana and Renee table values, unchanged.
    expect(dana.map((d) => cents(dana, d.day))).toEqual([
      15300, 14300, 13300, 12300, 5300, 4300, 3300, 2300, 1300, 300, -700, -1700, -2700, -3700,
    ])
    expect(renee.map((d) => cents(renee, d.day)).slice(8)).toEqual([2000, 1000, 0, -1000, -2000, -3000])
  })

  test('BT15 income paid into a bank, with no bank account counted, is not counted, and cash, card, a check, other and unknown still are', () => {
    const base = income(known(7000), on('2026-12-13'), on('2026-12-13'))
    expect(backOnTrack(dana, { ...base, method: 'directDeposit' })).toBeNull()
    for (const method of ['cash', 'payCard', 'check', 'other', 'unknown'] as const) {
      expect(backOnTrack(dana, { ...base, method })?.date, method).toBe('2026-12-13')
    }
    expect(backOnTrackOf(danaOriginal, 'plan', { ...base, method: 'directDeposit' })).toBeNull()
    expect(
      backOnTrackOf(danaOriginal, 'firstShort', { ...base, amount: known(12000), method: 'directDeposit' }),
    ).toBeNull()
  })

  test('BT16 income paid into a bank rings when a bank account is counted toward the plan', () => {
    const base = { ...income(known(7000), on('2026-12-13'), on('2026-12-13')), method: 'directDeposit' as const }
    expect(backOnTrack(dana, base, true)?.date).toBe('2026-12-13')
    expect(backOnTrack(dana, base, false)).toBeNull()
    expect(backOnTrack(dana, base)).toBeNull()
  })

  test('BT17 the pay day is the later of the expected and usable days: the mark is never before the pay-expected day', () => {
    // $70 on its own marks Day 13 (BT1). Expected Dec 14 with usable Dec 12 is counted from Dec 14, the later day.
    const early = backOnTrack(dana, income(known(7000), on('2026-12-14'), on('2026-12-12')))
    expect(early).toMatchObject({ date: '2026-12-14', payOn: '2026-12-14' })
    // Usable after expected is the pay day, as before.
    expect(backOnTrack(dana, income(known(7000), on('2026-12-12'), on('2026-12-14')))).toMatchObject({
      date: '2026-12-14',
      payOn: '2026-12-14',
    })
  })
})

describe('ticket 54: income is in no figure', () => {
  test('IR9 no income, one income and six repeating incomes give the same forecast, count and calendar days', () => {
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
      for (const input of rest) {
        expect(input).toEqual(none)
        expect(forecast(input)).toEqual(forecast(none))
        expect(howLong(input)).toEqual(howLong(none))
        expect(calendarDays(input)).toEqual(calendarDays(none))
        expect(calendarDays(input, 'firstShort')).toEqual(calendarDays(none, 'firstShort'))
      }
    }
  })
})
