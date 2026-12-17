// Unit suite pay-day-calendar: rows PD1 to PD8 and PD11 of ticket 53, and PD10 for the month grid. Day 1 is Tue Dec 1,
// 2026, and the plan is "I'm not sure" unless a row says otherwise. Expected values are literals. Rewritten for ticket 64:
// the expected pay is in the day figures (cash, or a direct deposit into a counted bank account), so the first short day,
// the days drawn and the green circle are read from figures that hold it.
import { describe, expect, test } from 'vite-plus/test'
import { backOnTrackOf } from './back-on-track'
import { bankCountedIn, calendarDays, lookAheadDays, payReachDate, payReachDates } from './calendar-days'
import { calendarGrid, gridMonths, type CalendarGrid } from './calendar-grid'
import { incomesOf, payMarks as payMarksOf } from './income'
import { laterPaysLine } from './words'
import { known, run } from './monthly-test-support'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type { Amount, BankFunds, CostInput, DateValue, ForecastInput, IncomeExpectation, Session } from './types'

const on = (date: string): DateValue => ({ kind: 'known', date })
const unknownDay: DateValue = { kind: 'unknown' }
const FIRST = '2026-12-01'
const D57 = '2027-01-26'
const D58 = '2027-01-27'
const D64 = '2027-02-02'
const D65 = '2027-02-03'

const food = (cents: number): CostInput => ({
  label: 'Food',
  amount: known(cents),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
})
const oneTime = (cents: number, date: string): CostInput => ({
  label: 'Repair',
  amount: known(cents),
  schedule: { kind: 'once', on: on(date) },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'otherBill',
  issuer: 'notApplicable',
})
const income = (over: Partial<IncomeExpectation> = {}): IncomeExpectation => ({
  amount: known(60000),
  expectedOn: on(D57),
  usableOn: on(D58),
  method: 'cash',
  confirmed: 'unknown',
  ...over,
})

type Options = { cash?: number; lengthDays?: number; unsure?: boolean; bank?: BankFunds; costs?: CostInput[] }
function sessionWith(pay: IncomeExpectation | null, options: Options = {}): Session {
  const { cash = 55000, lengthDays = 14, unsure = true, bank, costs = [food(1000)] } = options
  const snapshot = {
    time: null,
    cash: known(cash),
    card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
    ...(bank === undefined ? {} : { bank }),
  } as const
  return run(
    emptySession,
    unsure
      ? { type: 'setPlan', start: '2026-12-01', lengthDays, unsure: true }
      : { type: 'setPlan', start: '2026-12-01', lengthDays },
    { type: 'setSnapshot', snapshot },
    ...costs.map((cost) => ({ type: 'addCost', cost }) as const),
    ...(pay === null ? [] : [{ type: 'setIncome', income: pay } as const]),
  )
}
function inputOf(session: Session): ForecastInput {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return input
}

type Shown = { last: number; firstShort: number | null; ring: string | null; payMarks: string[]; grid: CalendarGrid }
/** What the screen does under the plan: the ring, the days drawn, and the grid with the pay-expected mark. */
function shown(session: Session): Shown {
  const input = inputOf(session)
  const through = session.planLengthUnsure ? 'firstShort' : 'plan'
  const pay = session.income
  const mark = backOnTrackOf(input, through, pay)
  const reach = payReachDate(pay, FIRST)
  const days = calendarDays(input, through, mark === null ? null : mark.date, reach)
  if (days === null) throw new Error('no days')
  const payOn = payMarksOf(incomesOf(session), FIRST, bankCountedIn(input))
  const grid = calendarGrid(input, payOn, (id) => id, through, mark === null ? null : mark.date, reach)
  if (grid === null) throw new Error('no grid')
  const cells = grid.weeks.flat()
  return {
    last: days.at(-1)?.day ?? 0,
    firstShort:
      days.find((d) => d.combined.kind !== 'unavailable' && 'cents' in d.combined && d.combined.cents < 0)?.day ?? null,
    ring: mark === null ? null : mark.date,
    payMarks: cells.filter((c) => c.payExpected).map((c) => c.date),
    grid,
  }
}

describe('the pay day always on the calendar', () => {
  test('PD1 short Day 56, drawn through Day 65, the pay counted and marked on Jan 27 (the day it can be used), ring on Jan 27', () => {
    const s = shown(sessionWith(income()))
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(65)
    expect(s.payMarks).toEqual([D58])
    expect(s.ring).toBe(D58)
    expect(s.grid.weeks.flat().find((c) => c.date === D65)?.kind).toBe('day')
    expect(s.grid.weeks.flat().find((c) => c.date === '2027-02-04')?.kind).toBe('after')
  })

  test('PD2 a $700 cost on Day 64 gives no ring, still drawn through Day 65, the pay counted and marked on Jan 27', () => {
    const s = shown(sessionWith(income(), { costs: [food(1000), oneTime(70000, D64)] }))
    expect(s.ring).toBeNull()
    expect(s.last).toBe(65)
    expect(s.payMarks).toEqual([D58])
  })

  test('PD3 an income amount of "I do not know" and no usable day: no ring, drawn through Day 64, pay expected on Jan 26', () => {
    const s = shown(sessionWith(income({ amount: { kind: 'unknown' }, usableOn: unknownDay })))
    expect(s.ring).toBeNull()
    expect(s.last).toBe(64)
    expect(s.payMarks).toEqual([D57])
  })

  test('PD4 never short: 180 days and the pay mark on Day 10', () => {
    const s = shown(sessionWith(income({ expectedOn: on('2026-12-10'), usableOn: unknownDay }), { cash: 400000 }))
    expect(s.firstShort).toBeNull()
    expect(s.last).toBe(180)
    expect(s.payMarks).toEqual(['2026-12-10'])
    expect(s.ring).toBeNull()
  })

  test('PD5 a plan end chosen as Day 14: Days 1 to 14 only, no pay mark and no ring', () => {
    const s = shown(sessionWith(income(), { unsure: false }))
    expect(s.last).toBe(14)
    expect(s.payMarks).toEqual([])
    expect(s.ring).toBeNull()
    expect(calendarDays(inputOf(sessionWith(income(), { unsure: false })), 'plan', null, D57)).toHaveLength(14)
  })

  test('PD6 the income day "I do not know": drawn through Day 56 and no pay mark', () => {
    const s = shown(sessionWith(income({ expectedOn: unknownDay, usableOn: unknownDay })))
    expect(s.last).toBe(56)
    expect(s.payMarks).toEqual([])
    expect(s.ring).toBeNull()
    expect(payReachDate(income({ expectedOn: unknownDay, usableOn: unknownDay }), FIRST)).toBeNull()
  })

  test('PD7 direct deposit with checking of $0 counted rings on Jan 27, as PD1', () => {
    const bank: BankFunds = { checking: { amount: known(0), counted: true } }
    const s = shown(sessionWith(income({ method: 'directDeposit' }), { bank }))
    expect(s.ring).toBe(D58)
    expect(s.last).toBe(65)
    expect(s.payMarks).toEqual([D58])
  })

  test('PD8 direct deposit with no bank account, and with checking entered but not counted: no ring, drawn through Day 65', () => {
    const notCounted: BankFunds = { checking: { amount: known(0), counted: false } }
    for (const bank of [undefined, notCounted]) {
      const s = shown(sessionWith(income({ method: 'directDeposit' }), bank === undefined ? {} : { bank }))
      expect(s.ring).toBeNull()
      expect(s.last).toBe(65)
      expect(s.payMarks).toEqual([D57])
    }
    // A bank account counted gives a ring only because the money is in the figure: savings counts as well.
    const savings: BankFunds = { savings: { amount: known(0), counted: true } }
    expect(shown(sessionWith(income({ method: 'directDeposit' }), { bank: savings })).ring).toBe(D58)
  })

  test('PD10 the month of the pay day and the ring is a grid, and February shows its days through Feb 3', () => {
    const { grid } = shown(sessionWith(income()))
    const months = gridMonths(grid)
    expect(months.map((m) => m.key)).toEqual(['2026-12', '2027-01', '2027-02'])
    expect(months[1]?.holdsPayMark).toBe(true)
    expect(months[1]?.weeks.flat().some((c) => c.payExpected)).toBe(true)
    expect(months[1]?.weeks.flat().some((c) => c.backOnTrack)).toBe(true)
    expect(months[0]?.holdsPayMark).toBe(false)
    expect(months[2]?.dates).toEqual(['2027-02-01', '2027-02-02', D65])
  })

  test('a pay day in one month and its usable day in the next: the pay is marked where it counts, with the circle', () => {
    // Expected Day 62 (Jan 31), usable Day 63 (Feb 1).
    const { grid, ring, payMarks } = shown(
      sessionWith(income({ expectedOn: on('2027-01-31'), usableOn: on('2027-02-01') })),
    )
    // The pay counts on the day it can be used, Feb 1, so the mark and the circle share that day and month.
    expect(payMarks).toEqual(['2027-02-01'])
    expect(ring).toBe('2027-02-01')
    const months = gridMonths(grid)
    expect(months.map((m) => [m.key, m.holdsPayMark])).toEqual([
      ['2026-12', false],
      ['2027-01', false],
      ['2027-02', true],
    ])
    expect(months[1]?.weeks.flat().some((c) => c.payExpected)).toBe(false)
    expect(months[2]?.weeks.flat().some((c) => c.payExpected)).toBe(true)
    expect(months[2]?.weeks.flat().some((c) => c.backOnTrack)).toBe(true)
  })

  test('PD11 income expected Day 175 and usable Day 178: drawn through Day 180, never past the 180 counted', () => {
    const s = shown(sessionWith(income({ expectedOn: on('2027-05-24'), usableOn: on('2027-05-27') })))
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(180)
    expect(s.payMarks).toEqual(['2027-05-27'])
  })

  test('PD12 expected inside the 180 counted days and usable outside: the days reach the expected day and seven past it', () => {
    // Expected Day 57 (Jan 26), usable Day 182 (2027-05-31). The usable day is outside the 180 counted, so the money
    // cannot be used inside them: the pay day is still marked and reached (ticket 53, decision 8), but it is not counted
    // and gives no circle (ticket 64, decision 2).
    const far = shown(sessionWith(income({ usableOn: on('2027-05-31') })))
    expect(far.last).toBe(64)
    expect(far.payMarks).toEqual([D57])
    expect(far.ring).toBeNull()
    // Expected Day 178 (2027-05-27), usable Day 182: drawn through Day 180, never past the 180 counted.
    const late = shown(sessionWith(income({ expectedOn: on('2027-05-27'), usableOn: on('2027-05-31') })))
    expect(late.last).toBe(180)
    expect(late.payMarks).toEqual(['2027-05-27'])
    expect(late.ring).toBeNull()
    // Usable inside and expected outside: the usable day is the pay day.
    const early = shown(sessionWith(income({ expectedOn: on('2027-05-31') })))
    expect(early.last).toBe(65)
    expect(early.payMarks).toEqual([D58])
    expect(early.ring).toBe(D58)
  })

  test('PD14 after a recount on a later day the ring and the reach still share one pay day, measured from Day 1', () => {
    // Day 1 is Dec 1. The money is counted again on Day 11 (Dec 11) at $450, so the figures are those of PD12: short on
    // Day 56. Expected Day 57 (Jan 26), usable Day 182 (2027-05-31), which is outside the 180 days counted from Day 1.
    // The pay day is the expected day for the reach, and the pay is not counted, so there is no ring.
    const recounted = run(sessionWith(income({ usableOn: on('2027-05-31') })), {
      type: 'replaceSnapshot',
      asOf: '2026-12-11',
      snapshot: { time: null, cash: known(45000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
    })
    const s = shown(recounted)
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(64)
    expect(s.payMarks).toEqual([D57])
    expect(s.ring).toBeNull()
  })

  test('PD13 usable earlier than expected: the pay day is the later day, the ring is never before the pay-expected mark', () => {
    // Usable Day 57 (Jan 26), expected Day 60 (Jan 29): Days 1 to 67 are judged and drawn, and the ring is on Day 60.
    const base = { usableOn: on(D57), expectedOn: on('2027-01-29') }
    const clear = shown(sessionWith(income(base)))
    expect(clear.last).toBe(67)
    expect(clear.payMarks).toEqual(['2027-01-29'])
    expect(clear.ring).toBe('2027-01-29')
    // A $700 cost on Day 66 (Feb 4) puts the money short again inside the seven days: no ring.
    const short = shown(sessionWith(income(base), { costs: [food(1000), oneTime(70000, '2027-02-04')] }))
    expect(short.last).toBe(67)
    expect(short.ring).toBeNull()
    expect(short.payMarks).toEqual(['2027-01-29'])
  })

  test('the heading ends at the month of the first short day while the month bar keeps every drawn month (decision 7)', () => {
    const DEC_JAN = { first: 'December 2026', last: 'January 2027' }
    const direct = { ...income(), method: 'directDeposit' } as const
    const pd1 = shown(sessionWith(income()))
    expect(pd1.grid.captionEnds).toEqual(DEC_JAN)
    expect(pd1.grid.caption).toBe('December 2026 to January 2027')
    expect(gridMonths(pd1.grid).map((m) => m.key)).toEqual(['2026-12', '2027-01', '2027-02'])
    const pd2 = shown(sessionWith(income(), { costs: [food(1000), oneTime(70000, D64)] }))
    expect(pd2.grid.captionEnds).toEqual(DEC_JAN)
    expect(gridMonths(pd2.grid).map((m) => m.key)).toEqual(['2026-12', '2027-01', '2027-02'])
    for (const bank of [undefined, { checking: { amount: known(0), counted: false } } as BankFunds]) {
      const pd8 = shown(sessionWith(direct, bank === undefined ? {} : { bank }))
      expect(pd8.grid.captionEnds).toEqual(DEC_JAN)
      expect(gridMonths(pd8.grid).map((m) => m.key)).toEqual(['2026-12', '2027-01', '2027-02'])
    }
    const pd11 = shown(sessionWith(income({ expectedOn: on('2027-05-24'), usableOn: on('2027-05-27') })))
    expect(pd11.last).toBe(180)
    expect(pd11.grid.captionEnds).toEqual(DEC_JAN)
    expect(gridMonths(pd11.grid).map((m) => m.key)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
    ])
  })

  test('the heading reaches the last drawn month when no day is short, and a chosen plan end keeps its own text', () => {
    const never = shown(sessionWith(income({ expectedOn: on('2026-12-10'), usableOn: unknownDay }), { cash: 400000 }))
    expect(never.grid.captionEnds).toEqual({ first: 'December 2026', last: 'May 2027' })
    expect(never.grid.caption).toBe('December 2026 to May 2027')
    const plan = shown(sessionWith(income(), { unsure: false, lengthDays: 60 }))
    expect(plan.grid.captionEnds).toEqual({ first: 'December 2026', last: 'January 2027' })
    const short = shown(sessionWith(income(), { unsure: false, lengthDays: 80 }))
    // A plan end the person chose is drawn to its own last day, whether or not a day before it is short.
    expect(short.grid.captionEnds).toEqual({ first: 'December 2026', last: 'February 2027' })
  })

  test('a first short day in the first month with days drawn on into later months: the heading names the first month only', () => {
    // Short Day 6 (Dec 6), pay expected Day 35 (Jan 4), usable Day 36: drawn through Day 43 (Jan 12).
    const s = shown(sessionWith(income({ expectedOn: on('2027-01-04'), usableOn: on('2027-01-05') }), { cash: 5000 }))
    expect(s.firstShort).toBe(6)
    expect(s.grid.captionEnds).toEqual({ first: 'December 2026', last: null })
    expect(s.grid.caption).toBe('December 2026')
    expect(gridMonths(s.grid).map((m) => m.key)).toEqual(['2026-12', '2027-01'])
  })

  test('the pay day for the reach is the later of the known expected and usable days inside the 180 counted', () => {
    expect(payReachDate(income(), FIRST)).toBe(D58)
    expect(payReachDate(income({ expectedOn: on(D58), usableOn: on(D57) }), FIRST)).toBe(D58)
    expect(payReachDate(income({ usableOn: unknownDay }), FIRST)).toBe(D57)
    expect(payReachDate(income({ expectedOn: unknownDay }), FIRST)).toBe(D58)
    expect(payReachDate(income({ usableOn: on('2027-05-31') }), FIRST)).toBe(D57)
    expect(payReachDate(income({ expectedOn: on('2027-05-31'), usableOn: on('2027-06-02') }), FIRST)).toBeNull()
    expect(payReachDate(income({ expectedOn: on('2026-11-30'), usableOn: unknownDay }), FIRST)).toBeNull()
    expect(payReachDate(null, FIRST)).toBeNull()
  })

  test('a pay day outside the 180 counted adds no days, and the amount is not read', () => {
    const late = sessionWith(income({ expectedOn: on('2027-06-02'), usableOn: on('2027-06-03') }))
    expect(shown(late).last).toBe(56)
    const amounts: Amount[] = [{ kind: 'unknown' }, { kind: 'notEntered' }, known(1)]
    for (const amount of amounts) expect(shown(sessionWith(income({ amount }))).last).toBe(65)
  })

  test('the figures are the same with and without the income', () => {
    const withPay = calendarDays(inputOf(sessionWith(income())), 'firstShort', null, D58)
    const without = calendarDays(inputOf(sessionWith(null)), 'firstShort', null, null)
    expect(withPay?.slice(0, 56)).toEqual(without?.slice(0, 56))
  })
})

// ----- ticket 54: more than one income, and income that repeats -----

/** The money picture's way with every income: the ring, the reach payments, the days drawn and every pay mark. */
function shownAll(session: Session): Shown & { mark: ReturnType<typeof backOnTrackOf> } {
  const input = inputOf(session)
  const through = session.planLengthUnsure ? 'firstShort' : 'plan'
  const incomes = incomesOf(session)
  const mark = backOnTrackOf(input, through, incomes)
  const reach = payReachDates(input, incomes)
  const days = calendarDays(input, through, mark === null ? null : mark.date, reach)
  if (days === null) throw new Error('no days')
  const grid = calendarGrid(
    input,
    payMarksOf(incomes, FIRST, bankCountedIn(input)),
    (id) => id,
    through,
    mark === null ? null : mark.date,
    reach,
  )
  if (grid === null) throw new Error('no grid')
  return {
    last: days.at(-1)?.day ?? 0,
    firstShort:
      days.find((d) => d.combined.kind !== 'unavailable' && 'cents' in d.combined && d.combined.cents < 0)?.day ?? null,
    ring: mark === null ? null : mark.date,
    payMarks: grid.weeks
      .flat()
      .filter((c) => c.payExpected)
      .map((c) => c.date),
    grid,
    mark,
  }
}
function withIncomes(incomes: IncomeExpectation[], options: Options = {}): Session {
  return run(sessionWith(null, options), { type: 'setIncomes', incomes })
}
/** The money of each drawn day, by its date: the pay is in it. */
function figures(session: Session): Map<string, number | null> {
  const input = inputOf(session)
  const all = session.planLengthUnsure ? lookAheadDays(input) : calendarDays(input, 'plan')
  if (all === null) throw new Error('no days')
  return new Map(
    all.map((day) => [
      day.date,
      day.combined.kind === 'complete' || day.combined.kind === 'partial' ? day.combined.cents : null,
    ]),
  )
}
const cents = (value: number): Amount => known(value)
const D = (n: number): string => {
  const d = new Date(Date.UTC(2026, 11, n))
  return d.toISOString().slice(0, 10)
}
const repeating = (
  repeats: 'weekly' | 'everyTwoWeeks' | 'monthly',
  amount: number,
  expectedOn: DateValue,
  usableOn: DateValue,
): IncomeExpectation => ({ ...income({ amount: cents(amount), expectedOn, usableOn }), repeats })
const P: Options = { cash: 4000, unsure: false }

describe('ticket 54: the circle with more than one payment', () => {
  test('IR1 the rows of tickets 43 and 53 are kept: this file and back-on-track.test.ts run them, rewritten for ticket 64', () => {
    // Every BT and PD row above and in back-on-track.test.ts runs with its own expected values.
    expect(payReachDate(income(), FIRST)).toBe(D58)
  })

  test('IR2 two one-time incomes: drawn through Day 66, both marked, the circle on Day 59 with both in the figure', () => {
    const A = income({ amount: cents(2000), expectedOn: on(D57), usableOn: on(D57) })
    const B = income({ amount: cents(60000), expectedOn: on('2027-01-28'), usableOn: on('2027-01-28') })
    const session = withIncomes([A, B])
    const s = shownAll(session)
    expect(s.last).toBe(66)
    expect(s.payMarks).toEqual([D57, '2027-01-28'])
    // Day 56 is short by $10 and the $20 of Jan 26 only brings Day 57 to $0: the money is short again on Day 58.
    expect(figures(session).get(D57)).toBe(0)
    expect(figures(session).get(D58)).toBe(-1000)
    expect(s.ring).toBe('2027-01-28')
    expect(s.mark).toMatchObject({ day: 59, figure: { kind: 'complete', cents: 58000 } })
  })

  test('IR3 the second paid into a bank with none counted gives no circle; with checking of $0 counted, the circle of IR2', () => {
    const A = income({ amount: cents(2000), expectedOn: on(D57), usableOn: on(D57) })
    const B = income({
      amount: cents(60000),
      expectedOn: on('2027-01-28'),
      usableOn: on('2027-01-28'),
      method: 'directDeposit',
    })
    const none = shownAll(withIncomes([A, B]))
    expect(none.ring).toBeNull()
    expect(none.payMarks).toEqual([D57, '2027-01-28'])
    expect(none.last).toBe(66)
    const counted = shownAll(withIncomes([A, B], { bank: { checking: { amount: known(0), counted: true } } }))
    expect(counted.ring).toBe('2027-01-28')
    expect(counted.mark).toMatchObject({ figure: { kind: 'complete', cents: 58000 } })
  })

  test('IR4 $50 every week from Day 4 keeps the money above zero: never short, 26 payments counted, no circle', () => {
    const session = withIncomes([repeating('weekly', 5000, on(D(4)), on(D(4)))])
    const s = shownAll(session)
    expect(s.firstShort).toBeNull()
    expect(s.last).toBe(180)
    expect(s.payMarks).toHaveLength(26)
    expect(s.grid.weeks.flat().filter((c) => c.payCounted)).toHaveLength(26)
    expect(s.ring).toBeNull()
  })

  test('IR4b $100 every week from Day 57: short on Day 56, the circle on Day 57, drawn through Day 64 with two payments marked', () => {
    const session = withIncomes([repeating('weekly', 10000, on(D57), on(D57))])
    const s = shownAll(session)
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(64)
    expect(s.payMarks).toEqual([D57, '2027-02-02'])
    expect(s.ring).toBe(D57)
    expect(s.mark).toMatchObject({ day: 57, figure: { kind: 'complete', cents: 8000 } })
    // The second payment lifts Day 64 above where it would stand: $80 less $70 of costs plus $100.
    expect(figures(session).get('2027-02-02')).toBe(11000)
  })

  test('IR5 the first amount "I do not know": it is not counted, never as $0, and the circle on Day 59 is complete', () => {
    const A = income({ amount: { kind: 'unknown' }, expectedOn: on(D57), usableOn: on(D57) })
    const B = income({ amount: cents(60000), expectedOn: on('2027-01-28'), usableOn: on('2027-01-28') })
    const s = shownAll(withIncomes([A, B]))
    expect(s.ring).toBe('2027-01-28')
    expect(s.mark?.day).toBe(59)
    expect(s.mark?.figure).toEqual({ kind: 'complete', cents: 56000 })
    // Its own pay day is still marked, as not counted.
    expect(s.grid.weeks.flat().find((c) => c.date === D57)).toMatchObject({ payExpected: true, payCounted: false })
  })

  test('IR12 a later income that cannot be counted still draws its pay day, and the first must then hold through it', () => {
    // First short day Day 56. $100 on Day 57 holds for the seven days after it, and is short again from Day 66.
    const A = income({ amount: cents(10000), expectedOn: on(D57), usableOn: on(D57) })
    const alone = shownAll(withIncomes([A]))
    expect(alone.last).toBe(64)
    expect(alone.ring).toBe(D57)
    expect(alone.mark?.figure).toEqual({ kind: 'complete', cents: 8000 })
    // A second income on Day 100, Wed Mar 10, with no amount, or paid into a bank that is not counted, is drawn with
    // its seven days. The circle is judged through every drawn day, and $100 does not hold through Day 107: no circle.
    const D100 = '2027-03-10'
    const noAmount = income({ amount: { kind: 'unknown' }, expectedOn: on(D100), usableOn: on(D100) })
    const toBank = income({ amount: cents(500000), expectedOn: on(D100), usableOn: on(D100), method: 'directDeposit' })
    for (const B of [noAmount, toBank]) {
      const session = withIncomes([A, B])
      const s = shownAll(session)
      expect(s.last).toBe(107)
      expect(s.payMarks).toEqual([D57, D100])
      expect(figures(session).get('2027-02-04')).toBe(-1000)
      expect(s.ring).toBeNull()
    }
  })

  test('IR13 with no payment on or after the first short day, the reach is the latest payment day, not the last listed', () => {
    // Short on Day 180, Sat May 29. Paid on the 1st of each month and usable 53 days later: the payment of Apr 1 is
    // usable Mon May 24, Day 175, and the payment of May 1 is usable after Day 180, so its day is May 1 and it is not
    // counted. Five payments of $50 are counted by Day 175, and $1,540 is the cash that holds the money at $0 or above until Day 179.
    const session = withIncomes([repeating('monthly', 5000, on('2026-12-01'), on('2027-01-23'))], { cash: 154000 })
    expect(payReachDates(inputOf(session), incomesOf(session))).toEqual(['2027-05-24'])
    const s = shownAll(session)
    expect(s.firstShort).toBe(180)
    expect(s.last).toBe(180)
    expect(s.ring).toBeNull()
  })

  test('IR6 a plan of 14 days, $80 every week from Day 6: marks on Dec 6 and 13, the circle on Day 6', () => {
    const session = withIncomes([repeating('weekly', 8000, on(D(6)), on(D(6)))], P)
    const s = shownAll(session)
    expect(s.firstShort).toBe(5)
    expect(s.payMarks).toEqual([D(6), D(13)])
    expect(s.ring).toBe(D(6))
    expect(s.mark?.figure).toEqual({ kind: 'complete', cents: 6000 })
    expect(figures(session).get(D(12))).toBe(0)
    expect(figures(session).get(D(13))).toBe(7000)
  })

  test('IR7 the same income paid once: no circle, Day 13 is −$10 again, one mark', () => {
    const session = withIncomes([income({ amount: cents(8000), expectedOn: on(D(6)), usableOn: on(D(6)) })], P)
    const s = shownAll(session)
    expect(s.ring).toBeNull()
    expect(figures(session).get(D(13))).toBe(-1000)
    expect(s.payMarks).toEqual([D(6)])
  })

  test('IR8 usable a day after each pay day: the payments count on Day 7 and Day 14, and the circle is on Day 14', () => {
    const session = withIncomes([repeating('weekly', 8000, on(D(6)), on(D(7)))], P)
    const s = shownAll(session)
    expect(figures(session).get(D(13))).toBe(-1000)
    expect(s.ring).toBe(D(14))
    expect(s.mark?.figure).toEqual({ kind: 'complete', cents: 6000 })
    expect(s.payMarks).toEqual([D(7), D(14)])
  })

  test('IR10 usable two days before each pay day: the pay days are the days, as IR6', () => {
    const s = shownAll(withIncomes([repeating('weekly', 8000, on(D(6)), on(D(4)))], P))
    expect(s.payMarks).toEqual([D(6), D(13)])
    expect(s.ring).toBe(D(6))
    expect(s.mark?.figure).toEqual({ kind: 'complete', cents: 6000 })
  })

  test('IR11 $50 every week usable 3 days after: 25 payments are counted, and the 26th, usable after Day 180, is listed and not counted', () => {
    const session = withIncomes([repeating('weekly', 5000, on(D(4)), on(D(7)))], { cash: 176000 })
    const s = shownAll(session)
    expect(s.firstShort).toBeNull()
    expect(s.last).toBe(180)
    const cells = s.grid.weeks.flat()
    expect(cells.filter((c) => c.payCounted)).toHaveLength(25)
    const last = cells.find((c) => c.date === '2027-05-28')
    expect(last).toMatchObject({ payExpected: true, payCounted: false })
    expect(lookAheadDays(inputOf(session))?.reduce((sum, day) => sum + day.credits, 0)).toBe(125000)
  })
})

describe('ticket 54: the calendar with more than one payment', () => {
  test('IC1 IR6: Dec 6 and Dec 13 carry one pay mark each, and Dec 6 carries the circle', () => {
    const { grid } = shownAll(withIncomes([repeating('weekly', 8000, on(D(6)), on(D(6)))], P))
    const dec6 = grid.weeks.flat().find((c) => c.date === D(6))
    const dec13 = grid.weeks.flat().find((c) => c.date === D(13))
    expect([dec6?.payExpected, dec6?.payCount, dec13?.payExpected, dec13?.payCount]).toEqual([true, 1, true, 1])
    expect(dec6?.name.startsWith('Day 6, Sun Dec 6, money left $60')).toBe(true)
    expect(dec6?.name).toContain(', pay expected, counted +$80, back at $0 or above if the pay I expect comes')
    expect(dec13?.name).toContain(', pay expected, counted +$80')
  })

  test('IC2 a one-time income and a weekly one both paid on Dec 6: the cell names two incomes', () => {
    const A = income({ amount: cents(10000), expectedOn: on(D(6)), usableOn: on(D(6)) })
    const B = repeating('weekly', 8000, on(D(6)), on(D(6)))
    const { grid } = shownAll(withIncomes([A, B], P))
    const dec6 = grid.weeks.flat().find((c) => c.date === D(6))
    const dec13 = grid.weeks.flat().find((c) => c.date === D(13))
    expect(dec6?.payCount).toBe(2)
    expect(dec6?.name).toContain(', pay expected from 2 incomes, counted')
    expect(dec13?.name).toContain(', pay expected, counted +$80')
    expect(dec13?.name).not.toContain('from 2 incomes')
  })

  test('IC3 never short with a weekly income: 26 marks, December a grid month, later months list their counted pay days', () => {
    const s = shownAll(withIncomes([repeating('weekly', 5000, on(D(4)), unknownDay)], { cash: 400000 }))
    expect(s.last).toBe(180)
    expect(s.payMarks).toHaveLength(26)
    const months = gridMonths(s.grid)
    expect(months.map((m) => m.holdsPayMark)).toEqual([true, false, false, false, false, false])
    expect(laterPaysLine(months[1]?.laterPaysCounted ?? [], true)).toBe(
      'Pay expected, counted: Fri Jan 1, Fri Jan 8, Fri Jan 15, Fri Jan 22, Fri Jan 29',
    )
    expect(laterPaysLine(months[2]?.laterPaysCounted ?? [], true)).toBe(
      'Pay expected, counted: Fri Feb 5, Fri Feb 12, Fri Feb 19, Fri Feb 26',
    )
    expect(months[0]?.laterPaysCounted).toEqual(['2026-12-11', '2026-12-18', '2026-12-25'])
    expect(months[0]?.laterPays).toEqual([])
  })

  test('IC4 IR4b: January holds the first short day, a pay day and the circle; December holds none', () => {
    const months = gridMonths(shownAll(withIncomes([repeating('weekly', 10000, on(D57), on(D57))])).grid)
    expect(months.map((m) => [m.key, m.holdsPayMark, m.holdsFirstShort])).toEqual([
      ['2026-12', false, false],
      ['2027-01', true, true],
      ['2027-02', false, false],
    ])
  })

  test('IC5 IR6 with the first pay day "I do not know": no mark and no circle', () => {
    const s = shownAll(withIncomes([repeating('weekly', 8000, unknownDay, on(D(6)))], P))
    expect(s.payMarks).toEqual([])
    expect(s.ring).toBeNull()
  })

  test('IC6 a plan of 14 days with a pay day on Day 20: Days 1 to 14, no mark and no circle', () => {
    const s = shownAll(withIncomes([repeating('weekly', 8000, on(D(20)), on(D(20)))], P))
    expect(s.last).toBe(14)
    expect(s.payMarks).toEqual([])
    expect(s.ring).toBeNull()
  })

  test('IC7 a weekly income from Fri Nov 27: Dec 4 is the first drawn pay day, and no month is opened by a later one', () => {
    const s = shownAll(withIncomes([repeating('weekly', 5000, on('2026-11-27'), unknownDay)], { cash: 400000 }))
    expect(s.payMarks[0]).toBe('2026-12-04')
    expect(s.payMarks).not.toContain('2026-11-27')
    expect(gridMonths(s.grid).every((m) => !m.holdsPayMark)).toBe(true)
  })

  test('a lone one-time income gives the pay marks and the reach it gave before', () => {
    for (const pay of [income(), income({ usableOn: on('2027-05-31') }), income({ expectedOn: unknownDay })]) {
      const session = sessionWith(pay)
      expect(shownAll(session)).toEqual({ ...shown(session), mark: backOnTrackOf(inputOf(session), 'firstShort', pay) })
    }
  })
})

describe('ticket 54: an update from today keeps every income', () => {
  test('IU3 counted again on Day 8: the payment of Day 6 is not drawn or added, and the circle is on Day 13', () => {
    const before = withIncomes([repeating('weekly', 8000, on(D(6)), on(D(6)))], P)
    const after = run(before, {
      type: 'updateFromToday',
      asOf: D(8),
      snapshot: { time: null, cash: known(2000), card: { amount: { kind: 'notApplicable' }, access: null } },
      withdrawals: [],
      past: [],
    })
    expect(incomesOf(after)).toEqual(incomesOf(before))
    const s = shownAll(after)
    expect(s.firstShort).toBe(10)
    expect(s.payMarks).toEqual([D(13)])
    expect(s.ring).toBe(D(13))
    expect(s.mark?.figure).toEqual({ kind: 'complete', cents: 4000 })
  })
})
