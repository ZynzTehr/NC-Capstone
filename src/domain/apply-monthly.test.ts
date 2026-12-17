// Rows MA1 to MA13 of ticket 45. Each expected value is the literal the ticket gives.
import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { countedOn, foodInput, known, monthly, rentInput, run, sessionOf } from './monthly-test-support'
import type { Command, Rejection, Session } from './types'

const rejected = (session: Session, command: Command): Rejection => {
  const result = apply(session, command)
  if (result.ok) throw new Error('expected a rejection')
  expect(result.session).toBe(session)
  return result.rejection
}
const empty = sessionOf(100000, [])
const addRent = (over: Parameters<typeof rentInput>[0]): Command => ({ type: 'addCost', cost: rentInput(over) })
const withRent = sessionOf(100000, [rentInput()])

describe('apply, a monthly cost', () => {
  it('MA1 addCost Rent is stored with paid [] and no last key', () => {
    const result = apply(empty, addRent({}))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.costs).toEqual([{ ...rentInput(), id: 'c1', paid: [] }])
    expect(result.session.costs[0]?.schedule).toEqual({ kind: 'monthly', dayOfMonth: 1, first: '2026-12-01' })
    expect('last' in (result.session.costs[0]?.schedule ?? {})).toBe(false)
  })

  it('MA2 a first due date before Day 1', () => {
    expect(rejected(empty, addRent({ schedule: monthly(30, '2026-11-30') }))).toEqual({ kind: 'dateBeforePlanStart' })
  })

  it('MA3 a day that is not the day of the first due date, or not 1 to 31', () => {
    for (const schedule of [
      monthly(31, '2027-01-30'),
      monthly(0, '2027-01-01'),
      monthly(32, '2027-01-01'),
      monthly(1.5, '2027-01-01'),
    ]) {
      expect(rejected(empty, addRent({ schedule }))).toEqual({ kind: 'dateInvalid', field: 'first' })
    }
  })

  it('a clamped first due date is accepted with the day of the month it names, and not with a day that does not fit', () => {
    expect(apply(empty, addRent({ schedule: monthly(31, '2027-02-28') })).ok).toBe(true)
    expect(rejected(empty, addRent({ schedule: monthly(28, '2027-02-27') }))).toEqual({
      kind: 'dateInvalid',
      field: 'first',
    })
  })

  it('MA4 a first due date after the plan end is accepted', () => {
    expect(apply(empty, addRent({ schedule: monthly(1, '2027-01-01') })).ok).toBe(true)
  })

  it('MA5 a last due date before the first', () => {
    expect(rejected(empty, addRent({ schedule: monthly(1, '2027-01-01', '2026-12-31') }))).toEqual({
      kind: 'rangeReversed',
    })
  })

  it('MA6 a last due date that is not a real date', () => {
    expect(rejected(empty, addRent({ schedule: monthly(1, '2027-01-01', '2027-02-30') }))).toEqual({
      kind: 'dateInvalid',
      field: 'last',
    })
  })

  it('MA7 a monthly cost on a session with no plan', () => {
    const result = apply({ ...empty, plan: null, snapshot: null, nextId: 1 }, { type: 'addCost', cost: rentInput() })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.rejection).toEqual({ kind: 'noPlan' })
  })

  it('MA8 markPaid accepts an occurrence in the plan and nothing else', () => {
    const marked = apply(withRent, { type: 'markPaid', costId: 'c1', on: '2026-12-01' })
    expect(marked.ok).toBe(true)
    expect(rejected(withRent, { type: 'markPaid', costId: 'c1', on: '2026-12-02' })).toEqual({
      kind: 'notAnOccurrence',
    })
    expect(rejected(withRent, { type: 'markPaid', costId: 'c1', on: '2027-01-01' })).toEqual({
      kind: 'notAnOccurrence',
    })
  })

  it('MA9 editCost of a daily cost with paid marks to Rent keeps only the paid mark that is an occurrence', () => {
    const daily = sessionOf(100000, [foodInput()])
    const marked = run(
      daily,
      { type: 'markPaid', costId: 'c1', on: '2026-12-01' },
      { type: 'markPaid', costId: 'c1', on: '2026-12-02' },
    )
    const edited = run(marked, { type: 'editCost', id: 'c1', cost: rentInput() })
    expect(edited.costs[0]?.paid).toEqual(['2026-12-01'])
  })

  it('MA10 setPlan to a start after the first due date', () => {
    expect(rejected(withRent, { type: 'setPlan', start: '2026-12-02', lengthDays: 14 })).toEqual({
      kind: 'dateBeforePlanStart',
    })
  })

  it('MA11 extendPlan leaves Rent as it is', () => {
    const extended = run(withRent, { type: 'extendPlan', lengthDays: 21 })
    expect(extended.costs).toEqual(withRent.costs)
    expect(extended.plan?.lengthDays).toBe(21)
  })

  it('MA12 addTimingRequest on a monthly household payment', () => {
    const household = sessionOf(100000, [rentInput({ kind: 'voluntaryHousehold' })])
    expect(
      rejected(household, {
        type: 'addTimingRequest',
        costId: 'c1',
        proposed: [
          { on: '2026-12-01', cents: 30000 },
          { on: '2026-12-10', cents: 30000 },
        ],
      }),
    ).toEqual({ kind: 'timingCostMonthly' })
  })

  it('MA13 answerPast on a monthly occurrence before the count day', () => {
    const counted = countedOn(withRent, '2026-12-08', 40000)
    const paid = run(counted, { type: 'answerPast', costId: 'c1', date: '2026-12-01', answer: { kind: 'paid' } })
    expect(paid.costs[0]?.paid).toEqual(['2026-12-01'])
    const owed = run(counted, {
      type: 'answerPast',
      costId: 'c1',
      date: '2026-12-01',
      answer: { kind: 'stillOwed', on: null },
    })
    expect(owed.costs[0]?.stillOwed).toEqual([{ date: '2026-12-01', on: '2026-12-08' }])
    const later = run(counted, {
      type: 'answerPast',
      costId: 'c1',
      date: '2026-12-01',
      answer: { kind: 'stillOwed', on: '2026-12-10' },
    })
    expect(later.costs[0]?.stillOwed).toEqual([{ date: '2026-12-01', on: '2026-12-10' }])
    expect(
      rejected(counted, { type: 'answerPast', costId: 'c1', date: '2026-12-01', answer: { kind: 'drop' } }),
    ).toEqual({ kind: 'dropNotAllowed' })
  })

  it('a stored monthly cost keeps a stillOwed entry for an occurrence that is still an occurrence after an edit', () => {
    const counted = countedOn(withRent, '2026-12-08', 40000)
    const owed = run(counted, {
      type: 'answerPast',
      costId: 'c1',
      date: '2026-12-01',
      answer: { kind: 'stillOwed', on: null },
    })
    const edited = run(owed, { type: 'editCost', id: 'c1', cost: rentInput({ amount: known(65000) }) })
    expect(edited.costs[0]?.stillOwed).toEqual([{ date: '2026-12-01', on: '2026-12-08' }])
  })
})
