// Rows ME1 to ME10 of ticket 45: Enter's "Every month". Each expected value is the literal the ticket gives.
import { describe, expect, test } from 'vite-plus/test'
import { emptySession, forecast, toForecastInput, type Session } from '../../../packages/domain'
import type { MoneyDraft } from '../../parts/field-values'
import {
  costInputOf,
  costSummary,
  newCostDraft,
  setCostWhen,
  submitEntry,
  toEntryDraft,
  type CostDraft,
  type EntryDraft,
} from './entry-form'

const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const f1 = toEntryDraft(emptySession, '2026-12-01')
const cashOnly: EntryDraft = { ...f1, cash: typed('1000'), card: { text: '', choice: 'noCard' } }
const rent = (over: Partial<CostDraft> = {}): CostDraft => ({
  ...newCostDraft('newc1'),
  label: 'Rent',
  amount: typed('600'),
  when: 'monthly',
  due: '2026-12-01',
  dueLast: '',
  permitted: 'cash',
  kind: 'otherBill',
  ...over,
})
const withCosts = (...costs: CostDraft[]): EntryDraft => ({ ...cashOnly, costs })
const failed = (draft: EntryDraft, session: Session = emptySession) => {
  const result = submitEntry(draft, session)
  if (result.ok) throw new Error('accepted')
  return result.errors
}
const plan = { start: '2026-12-01', lengthDays: 14 } as const

describe('a monthly cost in Enter', () => {
  test('ME1 First due date with no last due date builds the monthly schedule with no last key', () => {
    const built = costInputOf(rent())
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(built.input.schedule).toEqual({ kind: 'monthly', dayOfMonth: 1, first: '2026-12-01' })
    expect('last' in built.input.schedule).toBe(false)
  })

  test('ME2 a last due date is carried', () => {
    const built = costInputOf(rent({ dueLast: '2027-03-01' }))
    expect(built.ok && built.input.schedule).toEqual({
      kind: 'monthly',
      dayOfMonth: 1,
      first: '2026-12-01',
      last: '2027-03-01',
    })
  })

  test('ME3 no first due date', () => {
    expect(failed(withCosts(rent({ due: '' })))).toEqual([
      { field: 'c:newc1:due', message: 'Choose the first due date.' },
    ])
  })

  test('ME4 a first due date that is not a real date', () => {
    expect(failed(withCosts(rent({ due: '2026-02-30' })))).toEqual([
      { field: 'c:newc1:due', message: 'Enter a real date.' },
    ])
  })

  test('ME5 a first due date before Day 1', () => {
    expect(failed(withCosts(rent({ due: '2026-11-30' })))).toEqual([
      { field: 'c:newc1:due', message: 'This date is before Day 1. Choose Day 1 or later.' },
    ])
  })

  test('ME6 a last due date before the first', () => {
    expect(failed(withCosts(rent({ due: '2027-01-01', dueLast: '2026-12-31' })))).toEqual([
      { field: 'c:newc1:dueLast', message: 'The last day is before the first day.' },
    ])
  })

  test('a last due date that is not a real date', () => {
    expect(failed(withCosts(rent({ dueLast: '2027-02-30' })))).toEqual([
      { field: 'c:newc1:dueLast', message: 'Enter a real date.' },
    ])
  })

  test('ME7 a stored monthly cost reads back into the same fields', () => {
    const base = withCosts(rent())
    const stored = submitEntry(base, emptySession)
    if (!stored.ok) throw new Error('rejected')
    const [first] = toEntryDraft(stored.session, '2026-12-01').costs
    expect(first).toMatchObject({ when: 'monthly', due: '2026-12-01', dueLast: '' })
    const ending = submitEntry(withCosts(rent({ dueLast: '2027-03-01' })), emptySession)
    if (!ending.ok) throw new Error('rejected')
    expect(toEntryDraft(ending.session, '2026-12-01').costs[0]).toMatchObject({
      when: 'monthly',
      due: '2026-12-01',
      dueLast: '2027-03-01',
    })
  })

  test('ME8 the closed row says what the sheet says, without the label', () => {
    expect(costSummary(rent(), plan)).toBe(
      '$600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill',
    )
    expect(costSummary(rent({ due: '2026-12-31', dueLast: '2027-03-01' }), plan)).toBe(
      '$600; Every month on the 31st, from Thu Dec 31, 2026 through Mon Mar 1, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill',
    )
    expect(costSummary(rent({ due: '' }), plan)).toBe('not finished')
  })

  test('ME9 changing When clears the shown errors of the date fields and keeps what was typed', () => {
    const draft = rent({ due: '2027-01-01', dueLast: '2026-12-31' })
    const daily = setCostWhen(draft, 'daily')
    expect(daily.clear).toEqual([
      'c:newc1:when',
      'c:newc1:on',
      'c:newc1:first',
      'c:newc1:last',
      'c:newc1:due',
      'c:newc1:dueLast',
      'c:newc1:dueDay',
    ])
    expect(daily.cost).toMatchObject({ when: 'daily', due: '2027-01-01', dueLast: '2026-12-31' })
    expect(setCostWhen(daily.cost, 'monthly').cost).toMatchObject({
      when: 'monthly',
      due: '2027-01-01',
      dueLast: '2026-12-31',
    })
  })

  test('ME10 submitEntry sends addCost with the schedule of ME1 and builds the cost of Rent', () => {
    const result = submitEntry(withCosts(rent()), emptySession)
    if (!result.ok) throw new Error('rejected')
    const added = result.commands.find((c) => c.type === 'addCost')
    expect(added).toMatchObject({
      type: 'addCost',
      cost: { schedule: { kind: 'monthly', dayOfMonth: 1, first: '2026-12-01' } },
    })
    expect(result.session.costs).toEqual([
      {
        id: 'c1',
        label: 'Rent',
        amount: { kind: 'known', cents: 60000 },
        schedule: { kind: 'monthly', dayOfMonth: 1, first: '2026-12-01' },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'otherBill',
        issuer: 'notApplicable',
        paid: [],
      },
    ])
  })

  test('an unchanged draft of a stored monthly cost sends nothing, and a changed last due date is one editCost', () => {
    const saved = submitEntry(withCosts(rent()), emptySession)
    if (!saved.ok) throw new Error('rejected')
    const draft = toEntryDraft(saved.session, '2026-12-01')
    const same = submitEntry(draft, saved.session)
    expect(same.ok && same.commands).toEqual([])
    const changed = submitEntry(
      { ...draft, costs: draft.costs.map((c) => ({ ...c, dueLast: '2027-03-01' })) },
      saved.session,
    )
    expect(changed.ok && changed.commands.map((c) => c.type)).toEqual(['editCost'])
  })

  test('the forecast of an entered monthly cost is the forecast of the ticket rows', () => {
    const result = submitEntry(withCosts(rent()), emptySession)
    if (!result.ok) throw new Error('rejected')
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('no input')
    expect(forecast(input).endBalance).toEqual({ kind: 'complete', cents: 40000 })
  })

  test('a day of the month from a sheet that prints a clamped first due date', () => {
    const built = costInputOf(rent({ due: '2027-02-28', dueDay: '31' }))
    expect(built.ok && built.input.schedule).toEqual({ kind: 'monthly', dayOfMonth: 31, first: '2027-02-28' })
    expect(costSummary(rent({ due: '2027-02-28', dueDay: '31' }), plan)).toContain(
      'Every month on the 31st, from Sun Feb 28, 2027',
    )
    const same = costInputOf(rent({ due: '2027-02-28', dueDay: '' }))
    expect(same.ok && same.input.schedule).toEqual({ kind: 'monthly', dayOfMonth: 28, first: '2027-02-28' })
  })

  test('a day that does not fit the first due date is an error at the day field', () => {
    for (const dueDay of ['27', '0', '32', 'x', '3.5']) {
      expect(failed(withCosts(rent({ due: '2027-02-28', dueDay })))).toEqual([
        { field: 'c:newc1:dueDay', message: 'This day does not fit the first due date.' },
      ])
    }
  })

  test('a stored clamped cost reads back with its day, and an unchanged draft sends nothing', () => {
    const saved = submitEntry(withCosts(rent({ due: '2027-02-28', dueDay: '31' })), emptySession)
    if (!saved.ok) throw new Error('rejected')
    const draft = toEntryDraft(saved.session, '2026-12-01')
    expect(draft.costs[0]).toMatchObject({ when: 'monthly', due: '2027-02-28', dueDay: '31' })
    const again = submitEntry(draft, saved.session)
    expect(again.ok && again.commands).toEqual([])
    expect('dueDay' in (toEntryDraft(emptySession, '2026-12-01').costs[0] ?? {})).toBe(false)
  })
})
