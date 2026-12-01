// Unit suite entry-form: rows F1 to F23. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaExampleSession,
  danaPostWithdrawalReflected,
  danaPreWithdrawalSession,
  danaWithdrawalOnly,
  emptySession,
  forecast,
  reneeExampleSession,
  toForecastInput,
  type Session,
} from '../../../packages/domain'
import type { MoneyDraft } from '../../parts/field-values'
import {
  asksReflected,
  errorSummary,
  formAsOf,
  setDraftPlan,
  setWithdrawalDay,
  submitEntry,
  toEntryDraft,
  type EntryDraft,
  type WithdrawalDraft,
} from './entry-form'

const typed = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const f1 = toEntryDraft(emptySession, '2026-12-01')
const f4: EntryDraft = { ...f1, cash: typed('140'), card: typed('38'), cardAccess: 'available' }
const withdrawal = (over: Partial<WithdrawalDraft>): WithdrawalDraft => ({
  id: null,
  key: 'new1',
  on: { kind: 'day', date: '2026-12-01' },
  cashReceived: typed('100'),
  fee: typed('2'),
  reflected: false,
  ...over,
})
const f5: EntryDraft = { ...f4, cash: typed('40'), card: typed('140'), withdrawals: [withdrawal({})] }

function accepted(draft: EntryDraft, session: Session) {
  const result = submitEntry(draft, session)
  if (!result.ok) throw new Error('rejected: ' + JSON.stringify(result.errors))
  return result
}
function forecastOf(session: Session) {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return { input, result: forecast(input) }
}
function failed(draft: EntryDraft, session: Session) {
  const result = submitEntry(draft, session)
  if (result.ok) throw new Error('accepted')
  return result.errors
}

describe('toEntryDraft', () => {
  test('F1 an empty session', () => {
    expect(f1).toEqual({
      planLocked: false,
      start: '2026-12-01',
      lengthDays: 14,
      time: '',
      asOf: null,
      cash: { text: '', choice: 'typed' },
      card: { text: '', choice: 'typed' },
      cardAccess: null,
      withdrawals: [],
      income: null,
    })
  })
  test('F2 the Dana example', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-20')
    expect(draft.start).toBe('2026-12-01')
    expect(draft.cash).toEqual({ text: '$140', choice: 'typed' })
    expect(draft.card).toEqual({ text: '$38', choice: 'typed' })
    expect(draft.cardAccess).toBe('available')
    expect(draft.asOf).toBe('2026-12-01')
    expect(draft.income).toEqual({
      expectedOn: { kind: 'other', date: '2026-12-15' },
      amount: { text: '', choice: 'unknown' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'no',
    })
  })
  test('F3 the Renee example', () => {
    const draft = toEntryDraft(reneeExampleSession, '2026-12-01')
    expect(draft.cash.text).toBe('$150')
    expect(draft.card.choice).toBe('noCard')
    expect(draft.cardAccess).toBeNull()
  })
})

describe('submitEntry', () => {
  test('F4 plan, cash, card and access', () => {
    const { session, commands } = accepted(f4, emptySession)
    expect(commands.map((c) => c.type)).toEqual(['setPlan', 'setSnapshot'])
    const { input, result } = forecastOf(session)
    expect(input.window).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(input.snapshot.cash).toEqual({ kind: 'known', cents: 14000 })
    expect(input.snapshot.card).toEqual({ amount: { kind: 'known', cents: 3800 }, access: 'available' })
    expect(input.costs).toEqual([])
    expect(input.withdrawals).toEqual([])
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
  })
  test('F5 a withdrawal that is not yet included', () => {
    const { session } = accepted(f5, emptySession)
    const { input, result } = forecastOf(session)
    expect(input).toEqual(danaWithdrawalOnly)
    expect(result.days[0]?.cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(result.days[0]?.card).toEqual({ kind: 'complete', cents: 3800 })
    expect(result.days[0]?.combined).toEqual({ kind: 'complete', cents: 17800 })
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 18000 })
  })
  test('F6 a withdrawal already included', () => {
    const draft: EntryDraft = { ...f4, withdrawals: [withdrawal({ reflected: true })] }
    const { session } = accepted(draft, emptySession)
    const { input, result } = forecastOf(session)
    expect(input).toEqual(danaPostWithdrawalReflected)
    expect(result.days[0]?.cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(result.days[0]?.card).toEqual({ kind: 'complete', cents: 3800 })
    expect(result.days[0]?.combined).toEqual({ kind: 'complete', cents: 17800 })
  })
  test('F7 a withdrawal on Day 1 with no answer', () => {
    const draft: EntryDraft = { ...f5, withdrawals: [withdrawal({ reflected: null })] }
    expect(failed(draft, emptySession)).toEqual([
      { field: 'w:new1:reflected', message: 'Say whether the balances already include this withdrawal.' },
    ])
  })
  test('F8 cash that is not a number', () => {
    expect(failed({ ...f4, cash: typed('abc') }, emptySession)).toEqual([
      { field: 'cash', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
  test('F9 two errors, in the order of the form', () => {
    expect(failed({ ...f4, start: '', cash: typed('abc') }, emptySession)).toEqual([
      { field: 'start', message: 'Enter the date for Day 1.' },
      { field: 'cash', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
  test('F10 a withdrawal with no card', () => {
    const draft: EntryDraft = { ...f5, card: { text: '', choice: 'noCard' } }
    expect(failed(draft, emptySession)).toEqual([
      { field: 'w:new1:on', message: 'A withdrawal needs a card. The card line says No card.' },
    ])
  })
  test('F11 access not answered', () => {
    const draft: EntryDraft = { ...f1, cash: typed('40'), card: typed('140') }
    const { session } = accepted(draft, emptySession)
    expect(session.snapshot?.card.access).toBe('unknown')
    expect(forecastOf(session).result.usableTotal).toEqual({
      kind: 'partial',
      cents: 4000,
      missing: [{ reason: 'cardAccessUnconfirmed' }],
    })
  })
  test('F12 cash left blank', () => {
    const draft: EntryDraft = { ...f1, card: typed('38'), cardAccess: 'available' }
    const { session } = accepted(draft, emptySession)
    expect(session.snapshot?.cash).toEqual({ kind: 'notEntered' })
    expect(forecastOf(session).result.usableTotal).toEqual({
      kind: 'unavailable',
      missing: [{ reason: 'cashAmountMissing' }],
    })
  })
  test('F13 a locked plan sends no setPlan', () => {
    const locked = apply(danaExampleSession, { type: 'lockDayOne' })
    if (!locked.ok) throw new Error('lock rejected')
    const draft = toEntryDraft(locked.session, '2026-12-20')
    expect(draft.planLocked).toBe(true)
    const { session, commands } = accepted({ ...draft, cash: typed('150') }, locked.session)
    expect(commands.map((c) => c.type)).toEqual(['setSnapshot'])
    expect(session.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
  })
  test('F14 Day 1 cannot change while costs are listed', () => {
    const draft = { ...toEntryDraft(danaExampleSession, '2026-12-20'), start: '2026-12-02' }
    expect(failed(draft, danaExampleSession)).toEqual([
      {
        field: 'start',
        message:
          'Day 1 cannot change while costs or withdrawals are listed. Remove them first, or clear my work and start again.',
      },
    ])
  })
  test('F15 income removed, and expected pay left untouched', () => {
    const draft = { ...toEntryDraft(danaExampleSession, '2026-12-20'), income: null }
    expect(accepted(draft, danaExampleSession).session.income).toBeNull()
    const untouched: EntryDraft = {
      ...f4,
      income: {
        expectedOn: { kind: 'none' },
        amount: typed(''),
        usableOn: { kind: 'none' },
        method: 'unknown',
        confirmed: 'unknown',
      },
    }
    expect(accepted(untouched, emptySession).session.income).toEqual({
      amount: { kind: 'notEntered' },
      expectedOn: { kind: 'unknown' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'unknown',
    })
  })
  test('F16 an unchanged draft sends nothing', () => {
    const result = accepted(toEntryDraft(danaExampleSession, '2026-12-20'), danaExampleSession)
    expect(result.commands).toEqual([])
    expect(result.session).toBe(danaExampleSession)
  })
  test('F17 a withdrawal on an earlier typed date', () => {
    const draft: EntryDraft = {
      ...f4,
      withdrawals: [
        withdrawal({
          on: { kind: 'other', date: '2026-11-28' },
          cashReceived: typed('50'),
          fee: typed(''),
          reflected: null,
        }),
      ],
    }
    const { session } = accepted(draft, emptySession)
    expect(session.withdrawals).toEqual([
      { id: 'w1', on: '2026-11-28', cashReceived: 5000, fee: { kind: 'notEntered' }, reflected: true },
    ])
    const days = forecastOf(session).result.days
    expect(days[0]?.cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(days[0]?.card).toEqual({ kind: 'complete', cents: 3800 })
  })
  test('F18 a 21 day plan', () => {
    const { session } = accepted({ ...f4, lengthDays: 21 }, emptySession)
    const { result } = forecastOf(session)
    expect(result.window.end).toBe('2026-12-21')
    expect(result.days).toHaveLength(21)
  })
  test('F19 cash received blank, and zero', () => {
    const blank: EntryDraft = { ...f5, withdrawals: [withdrawal({ cashReceived: typed('') })] }
    expect(failed(blank, emptySession)).toEqual([{ field: 'w:new1:cashReceived', message: 'Enter the cash received.' }])
    const zero: EntryDraft = { ...f5, withdrawals: [withdrawal({ cashReceived: typed('0') })] }
    expect(failed(zero, emptySession)).toEqual([
      { field: 'w:new1:cashReceived', message: 'Enter the cash received as an amount above $0.' },
    ])
  })
  test('F21 moving Day 1 moves the count with it', () => {
    const first = accepted(f4, emptySession).session
    const draft = setDraftPlan(toEntryDraft(first, '2026-12-01'), '2026-12-02', 14)
    expect(formAsOf(draft, first)).toBe('2026-12-02')
    const { session, commands } = accepted(draft, first)
    expect(commands.map((c) => c.type)).toEqual(['setPlan'])
    expect(session.snapshot?.asOf).toBe('2026-12-02')
    const { result } = forecastOf(session)
    expect(result.window.end).toBe('2026-12-15')
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
  })
  test('F22 a changed card access sends only setSnapshot', () => {
    const first = accepted(f4, emptySession).session
    const draft: EntryDraft = { ...toEntryDraft(first, '2026-12-01'), cardAccess: 'unknown' }
    const { session, commands } = accepted(draft, first)
    expect(commands.map((c) => c.type)).toEqual(['setSnapshot'])
    expect(session.snapshot?.card.access).toBe('unknown')
    expect(forecastOf(session).result.usableTotal).toEqual({
      kind: 'partial',
      cents: 14000,
      missing: [{ reason: 'cardAccessUnconfirmed' }],
    })
  })
  test('F23 a count after Day 14 keeps the plan at 21 days', () => {
    const plain: Session = {
      ...emptySession,
      plan: { start: '2026-12-01', lengthDays: 21 },
      snapshot: {
        asOf: '2026-12-18',
        time: null,
        cash: { kind: 'known', cents: 14000 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    }
    const draft = { ...toEntryDraft(plain, '2026-12-20'), lengthDays: 14 as const }
    expect(failed(draft, plain)).toEqual([
      {
        field: 'lengthDays',
        message: 'My latest count is dated after Day 14. A count cannot be removed, so keep 21 days.',
      },
    ])
  })
})

describe('setDraftPlan', () => {
  test('F20 a withdrawal day outside the new plan becomes none', () => {
    expect(setDraftPlan(f5, '2026-12-05', 14).withdrawals[0]?.on).toEqual({ kind: 'none' })
    expect(setDraftPlan(f5, '', 14).withdrawals[0]?.on).toEqual({ kind: 'none' })
  })
})

describe('errorSummary', () => {
  test('one and several', () => {
    expect(errorSummary(1)).toBe('1 thing to fix. Nothing was saved yet.')
    expect(errorSummary(3)).toBe('3 things to fix. Nothing was saved yet.')
  })
})

describe('the already included question', () => {
  const QUESTION = [{ field: 'w:new1:reflected', message: 'Say whether the balances already include this withdrawal.' }]
  test('F24 a typed date that is the as-of date asks the question and Review rejects it unanswered', () => {
    const asked = withdrawal({ on: { kind: 'other', date: '2026-12-01' }, reflected: null })
    const draft: EntryDraft = { ...f4, withdrawals: [asked] }
    expect(asksReflected(draft, emptySession, asked)).toBe(true)
    expect(failed(draft, emptySession)).toEqual(QUESTION)
    const answered: EntryDraft = {
      ...draft,
      withdrawals: [withdrawal({ on: { kind: 'other', date: '2026-12-01' }, reflected: true })],
    }
    expect(accepted(answered, emptySession).session.withdrawals[0]?.reflected).toBe(true)
  })
  test('F25 a saved withdrawal whose answer was cleared is rejected though nothing else changed', () => {
    const draft = toEntryDraft(danaPreWithdrawalSession, '2026-12-20')
    expect(accepted(draft, danaPreWithdrawalSession).commands).toEqual([])
    const cleared: EntryDraft = { ...draft, withdrawals: draft.withdrawals.map((w) => ({ ...w, reflected: null })) }
    expect(failed(cleared, danaPreWithdrawalSession)).toEqual([
      { field: 'w:w5:reflected', message: 'Say whether the balances already include this withdrawal.' },
    ])
  })
  test('F26 moving the date away and back restores the saved answer', () => {
    const draft = toEntryDraft(danaPreWithdrawalSession, '2026-12-20')
    const away = setWithdrawalDay(draft, danaPreWithdrawalSession, 'w5', { kind: 'day', date: '2026-12-03' })
    expect(away.withdrawals[0]?.reflected).toBe(false)
    const back = setWithdrawalDay(away, danaPreWithdrawalSession, 'w5', { kind: 'day', date: '2026-12-01' })
    expect(back.withdrawals[0]?.reflected).toBe(false)
    expect(accepted(back, danaPreWithdrawalSession).commands).toEqual([])
  })
  test('F27 a new withdrawal moved to the as-of date, picked or typed, starts unanswered', () => {
    const base: EntryDraft = { ...f4, withdrawals: [withdrawal({ on: { kind: 'none' }, reflected: true })] }
    const picked = setWithdrawalDay(base, emptySession, 'new1', { kind: 'day', date: '2026-12-01' })
    expect(picked.withdrawals[0]?.reflected).toBeNull()
    const typedDay = setWithdrawalDay(base, emptySession, 'new1', { kind: 'other', date: '2026-12-01' })
    expect(typedDay.withdrawals[0]?.reflected).toBeNull()
    const later = setWithdrawalDay(base, emptySession, 'new1', { kind: 'day', date: '2026-12-03' })
    expect(later.withdrawals[0]?.reflected).toBe(true)
  })
  test('F28 moving Day 1 onto a withdrawal date clears its answer, and Review rejects it', () => {
    const start: EntryDraft = { ...f4, withdrawals: [withdrawal({ reflected: true })] }
    const moved = setWithdrawalDay(start, emptySession, 'new1', { kind: 'day', date: '2026-12-05' })
    expect(moved.withdrawals[0]?.reflected).toBe(true)
    const draft = setDraftPlan(moved, '2026-12-05', 14, emptySession)
    const w = draft.withdrawals[0]
    expect(w?.on).toEqual({ kind: 'day', date: '2026-12-05' })
    expect(w?.reflected).toBeNull()
    expect(asksReflected(draft, emptySession, draft.withdrawals[0] ?? withdrawal({}))).toBe(true)
    expect(failed(draft, emptySession)).toEqual(QUESTION)
  })
  test('F29 a change of length that leaves the as-of date alone keeps the saved answer', () => {
    const draft = toEntryDraft(danaPreWithdrawalSession, '2026-12-20')
    const longer = setDraftPlan(draft, '2026-12-01', 21, danaPreWithdrawalSession)
    expect(longer.withdrawals[0]?.reflected).toBe(false)
  })
})
