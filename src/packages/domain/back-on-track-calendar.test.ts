// Unit suite back-on-track-calendar: rows CK1 to CK4 of ticket 43, and the coordinator's 2026-12-04 decision that an
// "I'm not sure" calendar draws through the green circle's day. Rewritten for ticket 64: the pay is in the figures, so
// each input carries it, the pay day is marked as counted, and the circle's words are the new ones. Expected values are
// literals.
import { describe, expect, test } from 'vite-plus/test'
import { backOnTrackOf } from './back-on-track'
import { calendarDays, payReachDate } from './calendar-days'
import { calendarGrid, type CalendarGrid, type GridCell } from './calendar-grid'
import { danaOriginal, reneeOriginal } from './fixtures'
import { countedPayments, payMarks } from './income'
import type { Amount, DateValue, ForecastInput, IncomeExpectation } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const on = (date: string): DateValue => ({ kind: 'known', date })
const pay = (cents: number, date: string): IncomeExpectation => ({
  amount: known(cents),
  expectedOn: on(date),
  usableOn: on(date),
  method: 'cash',
  confirmed: 'unknown',
})
const label = (id: string): string => id
function grid(base: ForecastInput, income: IncomeExpectation | null, through: 'plan' | 'firstShort'): CalendarGrid {
  const counted = income === null ? [] : countedPayments([income], base.window.start, false)
  const input: ForecastInput = counted.length === 0 ? base : { ...base, pay: counted }
  const mark = backOnTrackOf(input, through, income)
  const payOn = income === null ? null : payMarks([income], base.window.start, false)
  const built = calendarGrid(
    input,
    payOn,
    label,
    through,
    mark === null ? null : mark.date,
    payReachDate(income, input.window.start),
  )
  if (built === null) throw new Error('no grid')
  return built
}
/** The same input as the grid reads it, for the circle alone. */
function withPay(base: ForecastInput, income: IncomeExpectation): ForecastInput {
  return { ...base, pay: countedPayments([income], base.window.start, false) }
}
const cells = (g: CalendarGrid): GridCell[] => g.weeks.flat()
const cell = (g: CalendarGrid, date: string): GridCell => {
  const found = cells(g).find((c) => c.date === date)
  if (found === undefined) throw new Error(`no cell ${date}`)
  return found
}
const marked = (g: CalendarGrid): string[] =>
  cells(g)
    .filter((c) => c.backOnTrack)
    .map((c) => c.date)
const SUFFIX = ', back at $0 or above if the pay I expect comes'

describe('the calendar grid and the back-on-track mark', () => {
  test('CK1 Dana with $70 on Day 13: only Day 13 has the mark, and its name ends with the words', () => {
    const g = grid(danaOriginal, pay(7000, '2026-12-13'), 'plan')
    expect(marked(g)).toEqual(['2026-12-13'])
    expect(cell(g, '2026-12-13').name.endsWith(`, pay expected, counted +$70${SUFFIX}`)).toBe(true)
    expect(cell(g, '2026-12-13').payExpected).toBe(true)
    expect(cell(g, '2026-12-13').payCounted).toBe(true)
    expect(cells(g).filter((c) => c.name.includes('back at $0 or above'))).toHaveLength(1)
  })

  test('CK2 Dana with $70 on Day 11: the pay brings the first short day to $63, so no day is short and there is no circle', () => {
    // Ticket 43 drew the circle on the first short day. The pay is now in the figure, so the day is not short (BT4).
    const g = grid(danaOriginal, pay(7000, '2026-12-11'), 'plan')
    const dec11 = cell(g, '2026-12-11')
    expect(dec11.firstShort).toBe(false)
    expect(dec11.short).toBe(false)
    expect(dec11.backOnTrack).toBe(false)
    expect(dec11.name).toBe('Day 11, Fri Dec 11, money left $63, pay expected, counted +$70')
    expect(marked(g)).toEqual([])
  })

  test('CK3 no mark for an unknown amount, an amount too small, a pay used up, a pay before the short day or after the days', () => {
    const none: IncomeExpectation[] = [
      { ...pay(7000, '2026-12-13'), amount: { kind: 'unknown' } },
      { ...pay(7000, '2026-12-13'), amount: { kind: 'notEntered' } },
      pay(1000, '2026-12-13'),
      pay(3000, '2026-12-13'),
      pay(7000, '2026-12-05'),
      pay(7000, '2026-12-16'),
    ]
    for (const income of none) {
      const g = grid(danaOriginal, income, 'plan')
      expect(marked(g)).toEqual([])
      expect(cells(g).some((c) => c.name.includes('back at $0 or above'))).toBe(false)
    }
    expect(marked(grid(danaOriginal, null, 'plan'))).toEqual([])
  })

  test('CK4 not sure: the calendar stops at the first short day without an income, and runs to the marked day with one', () => {
    const without = grid(danaOriginal, null, 'firstShort')
    expect(
      without.weeks
        .flat()
        .filter((c) => c.kind === 'day')
        .map((c) => c.day)
        .at(-1),
    ).toBe(11)

    // $120 on Day 13 holds to Day 20, seven days after the pay, so the calendar is drawn through Day 20.
    const g = grid(danaOriginal, pay(12000, '2026-12-13'), 'firstShort')
    const drawn = cells(g).filter((c) => c.kind === 'day')
    expect(drawn.map((c) => c.day)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    expect(marked(g)).toEqual(['2026-12-13'])
    expect(cell(g, '2026-12-11').firstShort).toBe(true)
    expect(cell(g, '2026-12-13').name).toBe(`Day 13, Sun Dec 13, money left $93, pay expected, counted +$120${SUFFIX}`)
    expect(cell(g, '2026-12-20').kind).toBe('day')
    expect(cell(g, '2026-12-21').kind).toBe('after')
  })

  test('CK4b not sure, a pay that is not enough or comes before the short day: no circle, and the days run through the first short day or seven days after the pay day', () => {
    // Ticket 53: the pay mark shows whether or not a ring results, so the days reach seven days past the pay day.
    const cases: [IncomeExpectation, number][] = [
      [pay(1000, '2026-12-13'), 20],
      // The pay is in the figures: it moves the first short day from Day 11 to Day 18, and the days run through it.
      [pay(7000, '2026-12-05'), 18],
      [{ ...pay(7000, '2026-12-13'), amount: { kind: 'unknown' } }, 20],
    ]
    for (const [income, last] of cases) {
      const g = grid(danaOriginal, income, 'firstShort')
      expect(
        cells(g)
          .filter((c) => c.kind === 'day')
          .map((c) => c.day)
          .at(-1),
      ).toBe(last)
      expect(marked(g)).toEqual([])
    }
  })

  test('CK4c not sure, a pay on Day 20: judged and drawn through Day 27, seven days after it', () => {
    // Food and Bus go on after the plan's last day: −$97 on Day 20, −$167 on Day 27.
    const mark = backOnTrackOf(withPay(danaOriginal, pay(20000, '2026-12-20')), 'firstShort', pay(20000, '2026-12-20'))
    expect(mark?.date).toBe('2026-12-20')
    expect(mark?.figure).toEqual({ kind: 'complete', cents: 10300 })
    const g = grid(danaOriginal, pay(20000, '2026-12-20'), 'firstShort')
    expect(cell(g, '2026-12-20').backOnTrack).toBe(true)
    expect(cell(g, '2026-12-27').kind).toBe('day')
    expect(cell(g, '2026-12-28').kind).toBe('after')
    expect(cells(g).filter((c) => c.kind === 'day')).toHaveLength(27)
  })

  test('CK4e not sure, money that runs out within 7 days after the pay: no mark, and the days still run through seven days after the pay day', () => {
    // $120 on Day 20 is gone by Day 24, inside the seven days.
    expect(
      backOnTrackOf(withPay(danaOriginal, pay(12000, '2026-12-20')), 'firstShort', pay(12000, '2026-12-20')),
    ).toBeNull()
    // $70 on Day 13 is gone on Day 18. A plan of 14 days judges it on its own days and marks Day 13.
    expect(
      backOnTrackOf(withPay(danaOriginal, pay(7000, '2026-12-13')), 'firstShort', pay(7000, '2026-12-13')),
    ).toBeNull()
    expect(backOnTrackOf(withPay(danaOriginal, pay(7000, '2026-12-13')), 'plan', pay(7000, '2026-12-13'))?.date).toBe(
      '2026-12-13',
    )
    const g = grid(danaOriginal, pay(7000, '2026-12-13'), 'firstShort')
    expect(cells(g).filter((c) => c.kind === 'day')).toHaveLength(20)
    expect(marked(g)).toEqual([])
    expect(
      backOnTrackOf(withPay(danaOriginal, pay(3000, '2026-12-13')), 'firstShort', pay(3000, '2026-12-13')),
    ).toBeNull()
    expect(
      backOnTrackOf(withPay(danaOriginal, pay(12000, '2026-12-13')), 'firstShort', pay(12000, '2026-12-13'))?.date,
    ).toBe('2026-12-13')
  })

  test('CK4f not sure, the horizon is capped at the 180 days counted', () => {
    const late = pay(10000000, '2027-05-27')
    expect(backOnTrackOf(withPay(danaOriginal, late), 'firstShort', late)?.date).toBe('2027-05-27')
    expect(cells(grid(danaOriginal, late, 'firstShort')).filter((c) => c.kind === 'day')).toHaveLength(180)
  })

  test('CK4d a 14 or 21 day plan draws only its own days, so a later pay day has no mark', () => {
    expect(backOnTrackOf(withPay(danaOriginal, pay(7000, '2026-12-20')), 'plan', pay(7000, '2026-12-20'))).toBeNull()
    expect(calendarDays(danaOriginal, 'plan', '2026-12-20')).toHaveLength(14)
  })

  test('Renee not sure: the circle is Day 13 and the days run through Day 20', () => {
    const g = grid(reneeOriginal, pay(12000, '2026-12-13'), 'firstShort')
    expect(marked(g)).toEqual(['2026-12-13'])
    expect(cells(g).filter((c) => c.kind === 'day')).toHaveLength(20)
  })
})
