// Unit suite pay-day-calendar: rows PD1 to PD8 and PD11 of ticket 53, and PD10 for the month grid. Day 1 is Tue Dec 1,
// 2026, and the plan is "I'm not sure" unless a row says otherwise. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { backOnTrackOf } from './back-on-track'
import { calendarDays, payReachDate } from './calendar-days'
import { calendarGrid, gridMonths, type CalendarGrid } from './calendar-grid'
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
  const payOn = pay !== null && pay.expectedOn.kind === 'known' ? pay.expectedOn.date : null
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
  test('PD1 short Day 56, drawn through Day 65, pay expected on Jan 26, ring on Jan 27', () => {
    const s = shown(sessionWith(income()))
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(65)
    expect(s.payMarks).toEqual([D57])
    expect(s.ring).toBe(D58)
    expect(s.grid.weeks.flat().find((c) => c.date === D65)?.kind).toBe('day')
    expect(s.grid.weeks.flat().find((c) => c.date === '2027-02-04')?.kind).toBe('after')
  })

  test('PD2 a $700 cost on Day 64 gives no ring, still drawn through Day 65, pay expected on Jan 26', () => {
    const s = shown(sessionWith(income(), { costs: [food(1000), oneTime(70000, D64)] }))
    expect(s.ring).toBeNull()
    expect(s.last).toBe(65)
    expect(s.payMarks).toEqual([D57])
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
    expect(s.payMarks).toEqual([D57])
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

  test('a pay day in one month and the ring in the next: both months hold a pay mark, and each shows its own', () => {
    // Expected Day 62 (Jan 31), usable Day 63 (Feb 1).
    const { grid, ring, payMarks } = shown(
      sessionWith(income({ expectedOn: on('2027-01-31'), usableOn: on('2027-02-01') })),
    )
    expect(payMarks).toEqual(['2027-01-31'])
    expect(ring).toBe('2027-02-01')
    const months = gridMonths(grid)
    expect(months.map((m) => [m.key, m.holdsPayMark])).toEqual([
      ['2026-12', false],
      ['2027-01', true],
      ['2027-02', true],
    ])
    expect(months[2]?.weeks.flat().some((c) => c.payExpected)).toBe(false)
    expect(months[2]?.weeks.flat().some((c) => c.backOnTrack)).toBe(true)
  })

  test('PD11 income expected Day 175 and usable Day 178: drawn through Day 180, never past the 180 counted', () => {
    const s = shown(sessionWith(income({ expectedOn: on('2027-05-24'), usableOn: on('2027-05-27') })))
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(180)
    expect(s.payMarks).toEqual(['2027-05-24'])
  })

  test('PD12 expected inside the 180 counted days and usable outside: the days reach the expected day and seven past it', () => {
    // Expected Day 57 (Jan 26), usable Day 182 (2027-05-31). The usable day is outside the 180 counted and is left out,
    // so the pay day is the expected day: the ring is on it (ticket 53, decision 8).
    const far = shown(sessionWith(income({ usableOn: on('2027-05-31') })))
    expect(far.last).toBe(64)
    expect(far.payMarks).toEqual([D57])
    expect(far.ring).toBe(D57)
    // Expected Day 178 (2027-05-27), usable Day 182: drawn through Day 180, never past the 180 counted.
    const late = shown(sessionWith(income({ expectedOn: on('2027-05-27'), usableOn: on('2027-05-31') })))
    expect(late.last).toBe(180)
    expect(late.payMarks).toEqual(['2027-05-27'])
    expect(late.ring).toBeNull()
    // Usable inside and expected outside: the usable day is the pay day.
    const early = shown(sessionWith(income({ expectedOn: on('2027-05-31') })))
    expect(early.last).toBe(65)
    expect(early.payMarks).toEqual([])
    expect(early.ring).toBe(D58)
  })

  test('PD14 after a recount on a later day the ring and the reach still share one pay day, measured from Day 1', () => {
    // Day 1 is Dec 1. The money is counted again on Day 11 (Dec 11) at $450, so the figures are those of PD12: short on
    // Day 56. Expected Day 57 (Jan 26), usable Day 182 (2027-05-31), which is outside the 180 days counted from Day 1.
    // The pay day is the expected day for the reach and for the ring alike.
    const recounted = run(sessionWith(income({ usableOn: on('2027-05-31') })), {
      type: 'replaceSnapshot',
      asOf: '2026-12-11',
      snapshot: { time: null, cash: known(45000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
    })
    const s = shown(recounted)
    expect(s.firstShort).toBe(56)
    expect(s.last).toBe(64)
    expect(s.payMarks).toEqual([D57])
    expect(s.ring).toBe(D57)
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
