// Unit suite income: rows ID1 to ID16 of ticket 54. Day 1 is Tue Dec 1, 2026; Day 30 is Dec 30 and Day 180 is
// Sat May 29, 2027. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, reneeExampleSession } from './fixtures'
import { incomesOf, payDays, payMarks, payments, repeatOf, sourceOf } from './income'
import type { DateValue, IncomeExpectation, PayRepeat } from './types'

const FIRST = '2026-12-01'
const DAY30 = '2026-12-30'
const DAY180 = '2027-05-29'
const on = (date: string): DateValue => ({ kind: 'known', date })
const unknownDay: DateValue = { kind: 'unknown' }

function pay(repeats: PayRepeat, expectedOn: DateValue, usableOn: DateValue = unknownDay): IncomeExpectation {
  const base: IncomeExpectation = {
    amount: { kind: 'known', cents: 5000 },
    expectedOn,
    usableOn,
    method: 'cash',
    confirmed: 'unknown',
  }
  return repeats === 'once' ? base : { ...base, repeats }
}

describe('the list of incomes', () => {
  test('incomesOf gives the first income, then the rest, and nothing for no income', () => {
    const a = pay('once', on('2026-12-15'))
    const b = { ...pay('weekly', on('2026-12-04')), source: 'unemployment' as const }
    expect(incomesOf({ income: null })).toEqual([])
    expect(incomesOf({ income: a })).toEqual([a])
    expect(incomesOf({ income: a, moreIncome: [b] })).toEqual([a, b])
    expect(incomesOf(danaExampleSession)).toEqual([danaExampleSession.income])
    expect(incomesOf(reneeExampleSession)).toEqual([])
  })

  test('an income with no kind is Pay from a job, and one with no How often is paid just once', () => {
    expect(sourceOf(pay('once', unknownDay))).toBe('job')
    expect(repeatOf(pay('once', unknownDay))).toBe('once')
    expect(sourceOf({ ...pay('once', unknownDay), source: 'other' })).toBe('other')
    expect(repeatOf(pay('monthly', unknownDay))).toBe('monthly')
  })
})

describe('pay days and payments', () => {
  test('ID1 one time on Dec 15, usable not known: one payment on Dec 15', () => {
    expect(payments(pay('once', on('2026-12-15')), FIRST)).toEqual([
      { payDay: '2026-12-15', usableDay: null, day: '2026-12-15' },
    ])
    expect(payDays(pay('once', on('2026-12-15')), DAY30)).toEqual(['2026-12-15'])
  })

  test('ID2 every week from Day 4: four pay days through Day 30, 26 payments through Day 180', () => {
    const weekly = pay('weekly', on('2026-12-04'))
    expect(payDays(weekly, DAY30)).toEqual(['2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25'])
    const list = payments(weekly, FIRST)
    expect(list).toHaveLength(26)
    expect(list.at(-1)).toEqual({ payDay: '2027-05-28', usableDay: null, day: '2027-05-28' })
    expect(list.every((p) => p.day === p.payDay)).toBe(true)
  })

  test('ID3 every 2 weeks from Day 4: 13 payments, the last on Day 172', () => {
    const list = payments(pay('everyTwoWeeks', on('2026-12-04')), FIRST)
    expect(list).toHaveLength(13)
    expect(list.slice(0, 3).map((p) => p.payDay)).toEqual(['2026-12-04', '2026-12-18', '2027-01-01'])
    expect(list.at(-1)?.payDay).toBe('2027-05-21')
  })

  test('ID4 every month from Dec 31: the 31st, or the last day of a shorter month, through Day 180', () => {
    const monthly = pay('monthly', on('2026-12-31'))
    const expected = ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']
    expect(payments(monthly, FIRST).map((p) => p.payDay)).toEqual(expected)
    expect(payDays(monthly, DAY180)).toEqual(expected)
  })

  test('ID5 every week with the first pay day not known: no pay day and no payment', () => {
    const weekly = pay('weekly', unknownDay, on('2026-12-06'))
    expect(payments(weekly, FIRST)).toEqual([])
    expect(payDays(weekly, DAY180)).toEqual([])
  })

  test('ID6 every week from Day 4, usable Day 5: each payment is usable a day after its pay day, and that is its day', () => {
    const list = payments(pay('weekly', on('2026-12-04'), on('2026-12-05')), FIRST)
    expect(list.slice(0, 4)).toEqual([
      { payDay: '2026-12-04', usableDay: '2026-12-05', day: '2026-12-05' },
      { payDay: '2026-12-11', usableDay: '2026-12-12', day: '2026-12-12' },
      { payDay: '2026-12-18', usableDay: '2026-12-19', day: '2026-12-19' },
      { payDay: '2026-12-25', usableDay: '2026-12-26', day: '2026-12-26' },
    ])
  })

  test('ID7 every week with the usable day not known: no payment has a usable day, and each day is its pay day', () => {
    const list = payments(pay('weekly', on('2026-12-04')), FIRST)
    expect(list.every((p) => p.usableDay === null && p.day === p.payDay)).toBe(true)
  })

  test('ID8 every week from Fri Nov 27: Nov 27 is a pay day but no payment, having no day inside the 180', () => {
    const weekly = pay('weekly', on('2026-11-27'))
    expect(payDays(weekly, DAY30)).toEqual(['2026-11-27', '2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25'])
    expect(payments(weekly, FIRST)[0]).toEqual({ payDay: '2026-12-04', usableDay: null, day: '2026-12-04' })
  })

  test('ID9 one time, usable Day 3, expected Day 5: the day is the later, Day 5', () => {
    expect(payments(pay('once', on('2026-12-05'), on('2026-12-03')), FIRST)).toEqual([
      { payDay: '2026-12-05', usableDay: '2026-12-03', day: '2026-12-05' },
    ])
  })

  test('ID10 one time with no pay day and usable Day 58: one payment on the usable day', () => {
    expect(payments(pay('once', unknownDay, on('2027-01-27')), FIRST)).toEqual([
      { payDay: null, usableDay: '2027-01-27', day: '2027-01-27' },
    ])
    expect(payDays(pay('once', unknownDay, on('2027-01-27')), DAY180)).toEqual([])
  })

  test('ID11 every week from Day 4, usable 3 days after: the last payment is usable after Day 180, so its day is its pay day', () => {
    const list = payments(pay('weekly', on('2026-12-04'), on('2026-12-07')), FIRST)
    expect(list).toHaveLength(26)
    expect(list.at(-1)).toEqual({ payDay: '2027-05-28', usableDay: '2027-05-31', day: '2027-05-28' })
    expect(list.at(-2)).toEqual({ payDay: '2027-05-21', usableDay: '2027-05-24', day: '2027-05-24' })
  })

  test('ID12 every week from Day 6, usable 2 days before: a pay day after Day 180 keeps its usable day inside', () => {
    const list = payments(pay('weekly', on('2026-12-06'), on('2026-12-04')), FIRST)
    expect(list[0]).toEqual({ payDay: '2026-12-06', usableDay: '2026-12-04', day: '2026-12-06' })
    expect(list.at(-1)).toEqual({ payDay: '2027-05-30', usableDay: '2027-05-28', day: '2027-05-28' })
  })

  test('ID13 every week from Nov 27, usable 5 days after: the payment of Nov 27 has its usable day, Dec 2, as its day', () => {
    const list = payments(pay('weekly', on('2026-11-27'), on('2026-12-02')), FIRST)
    expect(list.slice(0, 2)).toEqual([
      { payDay: '2026-11-27', usableDay: '2026-12-02', day: '2026-12-02' },
      { payDay: '2026-12-04', usableDay: '2026-12-09', day: '2026-12-09' },
    ])
  })

  test('ID14 every week from a Friday long ago: the weeks before Day 1 are skipped, and the pay days are the same', () => {
    // Fri Jan 5, 1900 and Fri Dec 2, 2016 are whole weeks before Fri Dec 4, 2026.
    for (const first of ['1900-01-05', '2016-12-02']) {
      const weekly = pay('weekly', on(first))
      expect(payDays(weekly, DAY30, FIRST)).toEqual(['2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25'])
      const list = payments(weekly, FIRST)
      expect(list).toHaveLength(26)
      expect(list[0]).toEqual({ payDay: '2026-12-04', usableDay: null, day: '2026-12-04' })
      expect(list.at(-1)).toEqual({ payDay: '2027-05-28', usableDay: null, day: '2027-05-28' })
    }
    expect(payDays(pay('everyTwoWeeks', on('2016-12-02')), DAY30, FIRST)).toEqual(['2026-12-04', '2026-12-18'])
    expect(payDays(pay('monthly', on('2016-01-31')), '2027-02-28', FIRST)).toEqual([
      '2026-12-31',
      '2027-01-31',
      '2027-02-28',
    ])
    expect(payDays(pay('once', on('2026-11-27')), DAY30, FIRST)).toEqual([])
    expect(payDays(pay('once', on('2026-12-01')), DAY30, FIRST)).toEqual(['2026-12-01'])
    // With no lower day given, every pay day from the first is listed, as ID8 reads them.
    expect(payDays(pay('weekly', on('2026-11-27')), DAY30)[0]).toBe('2026-11-27')
  })

  test('ID15 a pay day before Day 1 is kept only for a usable day inside: the lower day moves back by the gap', () => {
    // Usable 5 days after each pay day: Thu Nov 26 is usable on Day 1, and Wed Nov 25 on Nov 30, before it.
    expect(payments(pay('weekly', on('2026-11-26'), on('2026-12-01')), FIRST)[0]).toEqual({
      payDay: '2026-11-26',
      usableDay: '2026-12-01',
      day: '2026-12-01',
    })
    expect(payments(pay('weekly', on('2026-11-25'), on('2026-11-30')), FIRST)[0]).toEqual({
      payDay: '2026-12-02',
      usableDay: '2026-12-07',
      day: '2026-12-07',
    })
  })

  test("ID16 pay marks start on Day 1, and only an income's own first pay day is its first", () => {
    const marks = payMarks([pay('weekly', on('2026-11-27')), pay('everyTwoWeeks', on('2026-12-04'))], FIRST)
    // Cash pay with a known amount counts, so each mark carries the amount it adds (ticket 64).
    expect(marks.slice(0, 2)).toEqual([
      { date: '2026-12-04', first: false, cents: 5000 },
      { date: '2026-12-11', first: false, cents: 5000 },
    ])
    expect(marks.filter((mark) => mark.first)).toEqual([{ date: '2026-12-04', first: true, cents: 5000 }])
    expect(marks.every((mark) => mark.date >= FIRST && mark.date <= DAY180)).toBe(true)
    expect(marks).toHaveLength(26 + 13)
  })
})
