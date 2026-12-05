// Rows MU1 to MU3, MU6, MU7, MT1, MT2 and MP1 to MP9 of ticket 45. Each expected value is the literal the ticket gives.
import { describe, expect, it } from 'vite-plus/test'
import { forecast } from './forecast'
import { howLong } from './how-long'
import { countedOn, foodInput, known, monthly, phoneInput, rentInput, run, sessionOf } from './monthly-test-support'
import { onceOccurrences, updateQuestions } from './return-update'
import { fromReturnValues, replayReturnValues, toReturnValues } from './return-values'
import { calendarDays } from './calendar-days'
import { timingOriginal } from './timing-request'
import { toForecastInput } from './to-forecast-input'
import type { ForecastInput, Session } from './types'

const inputOf = (session: Session): ForecastInput => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return input
}
const valuesOf = (session: Session) => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no return values')
  return values
}
const complete = (cents: number) => ({ kind: 'complete', cents }) as const
const R = sessionOf(100000, [rentInput()])
/** The session of row MP6: a 21 day plan from 2027-01-25, Phone $40 on the 31st, counted on 2027-02-05, January paid. */
const phone6 = (): Session =>
  run(
    sessionOf(100000, [phoneInput({ amount: known(4000), schedule: monthly(31, '2027-01-31') })], {
      lengthDays: 21,
      start: '2027-01-25',
    }),
    {
      type: 'replaceSnapshot',
      asOf: '2027-02-05',
      snapshot: { time: null, cash: known(100000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
    },
    { type: 'markPaid', costId: 'c1', on: '2027-01-31' },
  )
const R8 = countedOn(R, '2026-12-08', 40000)
const paidDec1 = (session: Session): Session => run(session, { type: 'markPaid', costId: 'c1', on: '2026-12-01' })
const rentLine = (line: number, schedule: unknown) => ({
  line,
  label: 'Rent',
  amount: known(60000),
  schedule,
  permitted: 'cash',
  assigned: 'cash',
  kind: 'otherBill',
  issuer: 'notApplicable',
})

describe('update from today with a monthly cost', () => {
  it('MU1 the occurrence before the count day is asked about, and cannot be dropped', () => {
    expect(updateQuestions(R8, '2026-12-08')).toEqual({
      past: [{ costId: 'c1', date: '2026-12-01', amount: known(60000), dropAllowed: false }],
      today: [],
      sameDayWithdrawals: [],
    })
  })

  it('MU2 on the day it is due it is a paid mark of the day', () => {
    expect(updateQuestions(R, '2026-12-01')).toEqual({
      past: [],
      today: [{ costId: 'c1', date: '2026-12-01', paid: false }],
      sameDayWithdrawals: [],
    })
  })

  it('MU3 unanswered it is partial; paid it is complete; still owed it counts on the count day', () => {
    const open = forecast(inputOf(R8))
    for (const day of open.days) {
      expect(day.combined).toEqual({
        kind: 'partial',
        cents: 40000,
        missing: [{ reason: 'pastCostUnanswered', costId: 'c1' }],
      })
    }
    const paid = run(R8, { type: 'answerPast', costId: 'c1', date: '2026-12-01', answer: { kind: 'paid' } })
    for (const day of forecast(inputOf(paid)).days) expect(day.combined).toEqual(complete(40000))
    const owed = run(R8, {
      type: 'answerPast',
      costId: 'c1',
      date: '2026-12-01',
      answer: { kind: 'stillOwed', on: null },
    })
    const result = forecast(inputOf(owed))
    expect(result.days[0]?.day).toBe(8)
    expect(result.days[0]?.combined).toEqual(complete(-20000))
    expect(result.firstShortDay).toEqual({ day: 8, date: '2026-12-08', cents: -20000 })
    const days = calendarDays(inputOf(owed), 'plan')
    expect(days?.[0]?.debits).toEqual([{ costId: 'c1', amount: known(60000), carriedFrom: '2026-12-01' }])
  })

  it('MU6 marking Rent paid on the due day removes the debit and January stays owed later', () => {
    const paid = paidDec1(R)
    expect(paid.costs[0]?.paid).toEqual(['2026-12-01'])
    const result = forecast(inputOf(paid))
    expect(calendarDays(inputOf(paid), 'plan')?.[0]?.debits).toEqual([])
    expect(result.owedLater).toEqual([{ costId: 'c1', on: '2027-01-01', amount: known(60000) }])
  })

  it('MU7 onceOccurrences lists the due dates through the plan end', () => {
    const costs = R.costs
    expect(onceOccurrences(costs, [], '2026-12-14')).toEqual([
      { costId: 'c1', date: '2026-12-01', amount: known(60000) },
    ])
    const ending = [{ ...costs[0]!, schedule: monthly(1, '2026-12-01', '2027-02-01') }]
    expect(onceOccurrences(ending, [], '2027-02-01').map((o) => o.date)).toEqual([
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ])
    expect(onceOccurrences(costs, [])).toEqual([])
  })

  it('a daily cost and a one-time cost are asked about as before', () => {
    const mixed = countedOn(
      sessionOf(100000, [
        foodInput(),
        rentInput({ schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-02' } } }),
      ]),
      '2026-12-08',
      40000,
    )
    const q = updateQuestions(mixed, '2026-12-08')
    expect(q.past).toEqual([{ costId: 'c2', date: '2026-12-02', amount: known(60000), dropAllowed: true }])
    expect(q.today).toEqual([{ costId: 'c1', date: '2026-12-08', paid: false }])
  })
})

describe('a monthly cost cannot carry a request', () => {
  it('MT1 timingOriginal of Rent: the kind is checked first, then daily, then monthly', () => {
    const rent = R.costs[0]!
    expect(timingOriginal({ ...rent, kind: 'voluntaryHousehold' })).toEqual({
      ok: false,
      rejection: { kind: 'timingCostMonthly' },
    })
    expect(timingOriginal(rent)).toEqual({ ok: false, rejection: { kind: 'timingKindNotAllowed' } })
  })

  it('MT2 a daily cost and a one-time cost are as before', () => {
    const daily = sessionOf(100000, [foodInput()]).costs[0]!
    expect(timingOriginal({ ...daily, kind: 'voluntaryHousehold' })).toEqual({
      ok: false,
      rejection: { kind: 'timingCostDaily' },
    })
    const once = sessionOf(100000, [
      rentInput({ kind: 'voluntaryHousehold', schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } } }),
    ]).costs[0]!
    expect(timingOriginal(once)).toEqual({ ok: true, original: { on: '2026-12-05', cents: 60000 } })
  })
})

describe('paper, a monthly cost', () => {
  it('MP1 one monthly line, with no last key', () => {
    const values = valuesOf(R)
    expect(values.costs).toEqual([rentLine(9, { kind: 'monthly', first: '2026-12-01' })])
    expect('last' in (values.costs[0]?.schedule ?? {})).toBe(false)
  })

  it('MP2 a last due date is printed', () => {
    const session = sessionOf(100000, [rentInput({ schedule: monthly(1, '2026-12-01', '2027-03-01') })])
    expect(valuesOf(session).costs).toEqual([rentLine(9, { kind: 'monthly', first: '2026-12-01', last: '2027-03-01' })])
  })

  it('MP3 the count day 2026-12-08 with 2026-12-01 paid: one line from January', () => {
    expect(valuesOf(paidDec1(R8)).costs).toEqual([rentLine(9, { kind: 'monthly', first: '2027-01-01' })])
  })

  it('MP4 not answered: a one-day line, then the monthly line, and the next cost is line 11', () => {
    const session = sessionOf(100000, [rentInput(), foodInput()])
    const values = valuesOf(countedOn(session, '2026-12-08', 40000))
    expect(values.costs.slice(0, 2)).toEqual([
      rentLine(9, { kind: 'once', on: '2026-12-01' }),
      rentLine(10, { kind: 'monthly', first: '2027-01-01' }),
    ])
    expect(values.costs[2]?.line).toBe(11)
    expect(values.costs[2]?.label).toBe('Food')
  })

  it('MP5 still owed counting on 2026-12-08: the one-day line carries the entry', () => {
    const owed = run(R8, {
      type: 'answerPast',
      costId: 'c1',
      date: '2026-12-01',
      answer: { kind: 'stillOwed', on: null },
    })
    const values = valuesOf(owed)
    expect(values.costs).toEqual([
      { ...rentLine(9, { kind: 'once', on: '2026-12-01' }), stillOwed: [{ date: '2026-12-01', on: '2026-12-08' }] },
      rentLine(10, { kind: 'monthly', first: '2027-01-01' }),
    ])
  })

  it('MP6 a clamped first due date is a monthly line that says its day of the month', () => {
    expect(valuesOf(phone6()).costs.map((c) => [c.line, c.schedule])).toEqual([
      [9, { kind: 'monthly', first: '2027-02-28', dayOfMonth: 31 }],
    ])
  })

  it('MP6 replay: the rebuilt session owes, counts and lasts exactly as the original does', () => {
    const original = phone6()
    const replay = replayReturnValues(valuesOf(original))
    expect(replay.result.ok).toBe(true)
    if (!replay.result.ok) return
    const rebuilt = replay.result.session
    expect(rebuilt.costs.map((c) => c.schedule)).toEqual([{ kind: 'monthly', dayOfMonth: 31, first: '2027-02-28' }])
    const a = forecast(inputOf(original))
    const b = forecast(inputOf(rebuilt))
    expect(b.owedLater).toEqual(a.owedLater)
    expect(a.owedLater).toEqual([{ costId: 'c1', on: '2027-02-28', amount: known(4000) }])
    expect(b.days).toEqual(a.days)
    expect(b.endBalance).toEqual(a.endBalance)
    expect(howLong(inputOf(rebuilt))).toEqual(howLong(inputOf(original)))
    expect(calendarDays(inputOf(rebuilt), 'firstShort')).toEqual(calendarDays(inputOf(original), 'firstShort'))
    expect(calendarDays(inputOf(rebuilt), 'plan')).toEqual(calendarDays(inputOf(original), 'plan'))
  })

  it('MP7 counted on Day 1 with 2026-12-01 paid: one monthly line from January', () => {
    expect(valuesOf(paidDec1(R)).costs).toEqual([rentLine(9, { kind: 'monthly', first: '2027-01-01' })])
  })

  it('MP9 the lines of MP4 rebuild a session whose figures equal the original day for day', () => {
    const values = valuesOf(R8)
    const replay = replayReturnValues(values)
    expect(replay.result.ok).toBe(true)
    if (!replay.result.ok) return
    const rebuilt = replay.result.session
    expect(rebuilt.costs.map((c) => [c.id, c.schedule])).toEqual([
      ['c1', { kind: 'once', on: { kind: 'known', date: '2026-12-01' } }],
      ['c2', { kind: 'monthly', dayOfMonth: 1, first: '2027-01-01' }],
    ])
    expect(forecast(inputOf(rebuilt)).days).toEqual(forecast(inputOf(R8)).days)
    expect(calendarDays(inputOf(rebuilt), 'plan')?.map((d) => d.combined)).toEqual(
      calendarDays(inputOf(R8), 'plan')?.map((d) => d.combined),
    )
    expect(howLong(inputOf(rebuilt))?.outcome).toEqual(howLong(inputOf(R8))?.outcome)
    expect(fromReturnValues(values).ok).toBe(true)
  })

  it('the monthly line of a 31st reads day 31 from its first due date on the way back', () => {
    const values = valuesOf(sessionOf(100000, [phoneInput()]))
    const replay = replayReturnValues(values)
    expect(replay.result.ok && replay.result.session.costs[0]?.schedule).toEqual({
      kind: 'monthly',
      dayOfMonth: 31,
      first: '2026-12-31',
    })
  })
})
