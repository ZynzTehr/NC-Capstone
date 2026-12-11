// Unit suite entry-form: rows F1 to F29 and G1 to G20. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  danaAsked37Session,
  danaExampleSession,
  danaPostWithdrawalReflected,
  danaOriginal,
  danaPreWithdrawalCardFoodSession,
  danaPreWithdrawalSession,
  danaWithdrawalOnly,
  emptySession,
  forecast,
  hardshipQuestionIds,
  reneeDraftedSession,
  reneeExampleSession,
  type Projected,
  toForecastInput,
  type Session,
} from '../../../packages/domain'
import type { MoneyDraft } from '../../parts/field-values'
import { assetsSoFar } from './assets-so-far'
import {
  asksReflected,
  bankCounted,
  bankNote,
  costInputOf,
  costSummary,
  errorSummary,
  formAsOf,
  newCostDraft,
  nextCostKey,
  PERMITTED_ORDER,
  setCostKind,
  setCostPermitted,
  lockedByRequest,
  setDraftEnd,
  setDraftPlan,
  setDraftUnsure,
  setWithdrawalDay,
  submitEntry,
  toEntryDraft,
  tryReview,
  type CostDraft,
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
      end: '2026-12-14',
      unsure: false,
      time: '',
      asOf: null,
      cash: { text: '', choice: 'typed' },
      card: { text: '', choice: 'typed' },
      cardAccess: null,
      bank: {
        checking: { amount: { text: '', choice: 'typed' }, counted: false },
        savings: { amount: { text: '', choice: 'typed' }, counted: false },
      },
      withdrawals: [],
      incomes: [],
      costs: [],
    })
  })
  test('F2 the Dana example', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-20')
    expect(draft.start).toBe('2026-12-01')
    expect(draft.cash).toEqual({ text: '$140', choice: 'typed' })
    expect(draft.card).toEqual({ text: '$38', choice: 'typed' })
    expect(draft.cardAccess).toBe('available')
    expect(draft.asOf).toBe('2026-12-01')
    expect(draft.incomes).toEqual([
      {
        source: 'job',
        repeats: 'once',
        expectedOn: { kind: 'other', date: '2026-12-15' },
        amount: { text: '', choice: 'unknown' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'no',
      },
    ])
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
    const draft = { ...toEntryDraft(danaExampleSession, '2026-12-20'), incomes: [] }
    expect(accepted(draft, danaExampleSession).session.income).toBeNull()
    // A new income answers Just once and Pay from a job, as every journey that types one now does (decision 19).
    const untouched: EntryDraft = {
      ...f4,
      incomes: [
        {
          source: 'job',
          repeats: 'once',
          expectedOn: { kind: 'none' },
          amount: typed(''),
          usableOn: { kind: 'none' },
          method: 'unknown',
          confirmed: 'unknown',
        },
      ],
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
  test('F23 a count after the new end date keeps the plan longer', () => {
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
    const draft = { ...toEntryDraft(plain, '2026-12-20'), lengthDays: 14 }
    expect(failed(draft, plain)).toEqual([
      {
        field: 'end',
        message:
          'My latest count is dated after this end date. A count cannot be removed, so choose Fri Dec 18, 2026 or later.',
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

const commandsOf = (draft: EntryDraft, session: Session) => accepted(draft, session).commands
describe('the unsure choice of plan length', () => {
  const typedNew: EntryDraft = { ...f1, cash: typed('1000') }
  test('U1 choosing it gives a 14-day plan and the flag', () => {
    const chosen = setDraftUnsure(typedNew, true)
    expect(chosen.lengthDays).toBe(14)
    expect(chosen.unsure).toBe(true)
  })
  test('U2 for a new plan it gives the commands of choosing 14 days, with the plan command carrying the flag', () => {
    const unsure = setDraftUnsure(typedNew, true)
    const fourteen = setDraftEnd(typedNew, '2026-12-14')
    expect(commandsOf(unsure, emptySession).slice(1)).toEqual(commandsOf(fourteen, emptySession).slice(1))
    expect(commandsOf(unsure, emptySession)[0]).toEqual({
      type: 'setPlan',
      start: '2026-12-01',
      lengthDays: 14,
      unsure: true,
    })
    expect(commandsOf(fourteen, emptySession)[0]).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
  })
  test('U3 for a saved plan it adds only the plan command that sets the flag to the commands of choosing 14 days', () => {
    const saved = toEntryDraft(danaPreWithdrawalSession, '2026-12-01')
    const long = setDraftEnd(saved, '2026-12-21')
    expect(long.unsure).toBe(false)
    const unsure = setDraftUnsure(long, true)
    const fourteen = setDraftEnd(long, '2026-12-14')
    expect(unsure.lengthDays).toBe(14)
    const a = submitEntry(unsure, danaPreWithdrawalSession)
    const b = submitEntry(fourteen, danaPreWithdrawalSession)
    if (!a.ok || !b.ok) throw new Error('both should be accepted')
    // The saved plan is already 14 days, so only the flag needs a plan command.
    expect(a.commands[0]).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true })
    expect(a.commands.slice(1)).toEqual(b.commands)
  })
  test('U4 choosing 21 or 14 after it clears the flag', () => {
    const unsure = setDraftUnsure(typedNew, true)
    const long = setDraftEnd(unsure, '2026-12-21')
    expect(long.lengthDays).toBe(21)
    expect(long.unsure).toBe(false)
    const short = setDraftEnd(unsure, '2026-12-14')
    expect(short.lengthDays).toBe(14)
    expect(short.unsure).toBe(false)
  })
  test('U5 a draft rebuilt from a saved session has the flag the session holds', () => {
    expect(toEntryDraft(danaExampleSession, '2026-12-01').unsure).toBe(false)
    expect(toEntryDraft(danaPreWithdrawalSession, '2026-12-01').unsure).toBe(false)
    expect(toEntryDraft(emptySession, '2026-12-01').unsure).toBe(false)
    expect(toEntryDraft({ ...danaPreWithdrawalSession, planLengthUnsure: true }, '2026-12-01').unsure).toBe(true)
  })
  test('U6 the flag survives a change of Day 1', () => {
    const unsure = setDraftUnsure(typedNew, true)
    const moved = setDraftPlan(unsure, '2026-12-03', unsure.lengthDays)
    expect(moved.unsure).toBe(true)
    expect(moved.lengthDays).toBe(14)
    expect(moved.start).toBe('2026-12-03')
  })
})

describe('the unsure choice after Review', () => {
  const held = { ...danaPreWithdrawalSession, planLengthUnsure: true }
  test('U7 a saved session that holds the flag keeps the third choice checked, locked or not', () => {
    const draft = toEntryDraft(held, '2026-12-01')
    expect(draft.unsure).toBe(true)
    expect(draft.lengthDays).toBe(14)
    expect(toEntryDraft({ ...held, dayOneLocked: true }, '2026-12-01').unsure).toBe(true)
  })
  test('U8 a Review that changes only the plan length choice sends the plan command, and one that changes nothing does not', () => {
    const draft = toEntryDraft(danaPreWithdrawalSession, '2026-12-01')
    const chosen = commandsOf({ ...draft, unsure: true }, danaPreWithdrawalSession)
    expect(chosen[0]).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true })
    expect(commandsOf(toEntryDraft(held, '2026-12-01'), held).some((c) => c.type === 'setPlan')).toBe(false)
    // Back to 14 days: the command goes without the flag, which ends it.
    expect(commandsOf(draft, held)[0]).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
  })
  test('U9 a locked plan sends no plan command, so the flag the session holds is untouched', () => {
    const locked = { ...held, dayOneLocked: true }
    expect(commandsOf(toEntryDraft(locked, '2026-12-01'), locked).some((c) => c.type === 'setPlan')).toBe(false)
  })
})

describe('errorSummary', () => {
  test('one and several', () => {
    expect(errorSummary(1)).toBe('1 thing to fix. Nothing is kept yet.')
    expect(errorSummary(3)).toBe('3 things to fix. Nothing is kept yet.')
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

// ----- ticket 15: costs. Rows G1 to G20. Expected values are the PRD's literals. -----

const day = (n: number) => ({ kind: 'day' as const, date: `2026-12-${String(n).padStart(2, '0')}` })
const cost = (key: string, over: Partial<CostDraft>): CostDraft => ({ ...newCostDraft(key), ...over })
const daily = (over: Partial<CostDraft>): Partial<CostDraft> => ({
  when: 'daily',
  first: day(1),
  last: { kind: 'planEnd' },
  ...over,
})
const once = (n: number, over: Partial<CostDraft>): Partial<CostDraft> => ({ when: 'once', on: day(n), ...over })
const danaCostDrafts = (): CostDraft[] => [
  cost('newc1', daily({ label: 'Food', amount: typed('6'), permitted: 'either' })),
  cost('newc2', daily({ label: 'Bus', amount: typed('4'), permitted: 'cash' })),
  cost('newc3', once(1, { label: 'Contact', amount: typed('15'), permitted: 'either' })),
  cost(
    'newc4',
    once(5, { label: 'Family contribution', amount: typed('60'), permitted: 'cash', kind: 'voluntaryHousehold' }),
  ),
]
const dana: EntryDraft = {
  ...f4,
  incomes: [
    {
      source: 'job',
      repeats: 'once',
      expectedOn: { kind: 'other', date: '2026-12-15' },
      amount: { text: '', choice: 'unknown' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'no',
    },
  ],
  costs: danaCostDrafts(),
}
const centsOf = (value: Projected | undefined): number | null =>
  value !== undefined && (value.kind === 'complete' || value.kind === 'partial') ? value.cents : null
const combinedOn = (session: Session, dayNumber: number): number | null =>
  centsOf(forecastOf(session).result.days.find((entry) => entry.day === dayNumber)?.combined)
const cashOnly: EntryDraft = { ...f1, cash: typed('100'), card: { text: '', choice: 'noCard' } }
const withCosts = (base: EntryDraft, ...costs: CostDraft[]): EntryDraft => ({ ...base, costs })

const named = (label: string) =>
  withCosts(cashOnly, cost('newc1', once(3, { label, amount: typed('20'), permitted: 'cash' })))

describe('costs', () => {
  test('G1 Dana typed reproduces the loaded example', () => {
    const { session, commands } = accepted(dana, emptySession)
    expect(commands.map((c) => c.type)).toEqual([
      'setPlan',
      'setSnapshot',
      'addCost',
      'addCost',
      'addCost',
      'addCost',
      'setIncome',
    ])
    expect(session).toEqual({ ...danaExampleSession, fictional: null })
    const { input, result } = forecastOf(session)
    expect(input).toEqual(danaOriginal)
    expect(combinedOn(session, 7)).toBe(3300)
    expect(combinedOn(session, 14)).toBe(-3700)
    expect(result.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    expect(result.gapCents).toBe(3700)
  })
  test('G2 Renee typed reproduces the loaded example', () => {
    const draft = withCosts(
      cashOnly,
      cost('newc1', daily({ label: 'Essentials', amount: typed('10'), permitted: 'cash' })),
      cost(
        'newc2',
        once(9, {
          label: 'Credit card minimum',
          amount: typed('40'),
          permitted: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        }),
      ),
    )
    const { session } = accepted({ ...draft, cash: typed('150') }, emptySession)
    expect(session).toEqual({ ...reneeExampleSession, fictional: null })
    expect(combinedOn(session, 9)).toBe(2000)
    expect(combinedOn(session, 11)).toBe(0)
    expect(combinedOn(session, 13)).toBe(-2000)
    expect(combinedOn(session, 14)).toBe(-3000)
    expect(forecastOf(session).result.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
  })
  test('G3 Food and Contact paid from the card', () => {
    const costs = danaCostDrafts().map((c) =>
      c.label === 'Food' || c.label === 'Contact' ? { ...c, assigned: 'card' as const } : c,
    )
    const draft: EntryDraft = { ...dana, cash: typed('40'), card: typed('140'), incomes: [], costs }
    const { session } = accepted(draft, emptySession)
    expect(session).toEqual({ ...danaPreWithdrawalCardFoodSession, fictional: null })
    const { result } = forecastOf(session)
    expect(centsOf(result.days.find((entry) => entry.day === 5)?.cash)).toBe(-4000)
    expect(centsOf(result.days.find((entry) => entry.day === 5)?.card)).toBe(9500)
    expect(result.pocketShortfall).toEqual({ pocket: 'cash', day: 5, date: '2026-12-05', cents: -4000 })
  })
  test('G4 the Dana example as cost drafts', () => {
    const { costs } = toEntryDraft(danaExampleSession, '2026-12-01')
    expect(costs.map((c) => c.key)).toEqual(['c1', 'c2', 'c3', 'c4'])
    expect(costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4'])
    expect(costs[0]).toEqual({
      id: 'c1',
      key: 'c1',
      label: 'Food',
      amount: { text: '$6', choice: 'typed' },
      when: 'daily',
      on: { kind: 'none' },
      first: day(1),
      last: { kind: 'planEnd' },
      due: '',
      dueLast: '',
      permitted: 'either',
      assigned: 'unassigned',
      kind: 'everyday',
      issuer: null,
    })
    expect(costs[3]).toMatchObject({
      label: 'Family contribution',
      when: 'once',
      on: day(5),
      permitted: 'cash',
      assigned: 'cash',
      kind: 'voluntaryHousehold',
    })
  })
  test('G5 the draft of a saved session submits as no change', () => {
    const result = accepted(toEntryDraft(danaExampleSession, '2026-12-01'), danaExampleSession)
    expect(result.commands).toEqual([])
    expect(result.session).toBe(danaExampleSession)
  })
  test('G6 a changed food amount is one editCost', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const changed = { ...draft, costs: draft.costs.map((c) => (c.key === 'c1' ? { ...c, amount: typed('5') } : c)) }
    const result = accepted(changed, danaExampleSession)
    expect(result.commands.map((c) => [c.type, 'id' in c ? c.id : null])).toEqual([['editCost', 'c1']])
    expect(result.session.costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4'])
    expect(result.session.costs[0]?.amount).toEqual({ kind: 'known', cents: 500 })
  })
  test('G7 a removed cost is one removeCost and the others keep their ids', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const result = accepted({ ...draft, costs: draft.costs.filter((c) => c.key !== 'c3') }, danaExampleSession)
    expect(result.commands).toEqual([{ type: 'removeCost', id: 'c3' }])
    expect(result.session.costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c4'])
  })
  test('G8 a one day cost needs a day, or No date yet', () => {
    const base = cost('newc1', { label: 'Phone', amount: typed('20'), permitted: 'cash', when: 'once' })
    expect(failed(withCosts(cashOnly, base), emptySession)).toEqual([
      { field: 'c:newc1:on', message: 'Choose the day, or choose No date yet.' },
    ])
    const { session } = accepted(withCosts(cashOnly, { ...base, when: 'noDate' }), emptySession)
    expect(forecastOf(session).result.unscheduled).toEqual([{ costId: 'c1', amount: { kind: 'known', cents: 2000 } }])
  })
  test('G8b a typed date left empty asks for the date', () => {
    const draft = withCosts(
      cashOnly,
      cost('newc1', { label: 'Phone', amount: typed('20'), permitted: 'cash', on: { kind: 'other', date: '' } }),
    )
    expect(failed(draft, emptySession)).toEqual([{ field: 'c:newc1:on', message: 'Enter the date.' }])
  })
  test('G9 a date after the plan end is owed later', () => {
    const draft = withCosts(
      cashOnly,
      cost('newc1', {
        label: 'Deposit',
        amount: typed('20'),
        permitted: 'cash',
        on: { kind: 'other', date: '2026-12-20' },
      }),
    )
    const { session } = accepted(draft, emptySession)
    const { result } = forecastOf(session)
    expect(result.owedLater).toEqual([{ costId: 'c1', on: '2026-12-20', amount: { kind: 'known', cents: 2000 } }])
    expect(combinedOn(session, 14)).toBe(10000)
  })
  test('G10 a date before Day 1 is rejected and nothing changes', () => {
    const draft = withCosts(
      cashOnly,
      cost('newc1', {
        label: 'Old',
        amount: typed('20'),
        permitted: 'cash',
        on: { kind: 'other', date: '2026-11-30' },
      }),
    )
    expect(failed(draft, emptySession)).toEqual([
      { field: 'c:newc1:on', message: 'This date is before Day 1. Choose Day 1 or later.' },
    ])
    const result = submitEntry(draft, emptySession)
    expect(result.ok).toBe(false)
  })
  test('G11 no way to pay chosen', () => {
    const draft = withCosts(cashOnly, cost('newc1', { label: 'Phone', amount: typed('20'), ...once(3, {}) }))
    expect(failed(draft, emptySession)).toEqual([
      { field: 'c:newc1:permitted', message: 'Choose how this can be paid.' },
    ])
  })
  test('G12 an empty label and a label of 61 characters', () => {
    expect(failed(named(''), emptySession)).toEqual([{ field: 'c:newc1:label', message: 'Write what this cost is.' }])
    expect(failed(named('x'.repeat(61)), emptySession)).toEqual([
      { field: 'c:newc1:label', message: 'Keep this to 60 characters or fewer.' },
    ])
    expect(accepted(named('x'.repeat(60)), emptySession).session.costs).toHaveLength(1)
  })
  test('G13 a last day before the first day', () => {
    const draft = withCosts(
      cashOnly,
      cost('newc1', {
        label: 'Fare',
        amount: typed('2'),
        permitted: 'cash',
        when: 'daily',
        first: day(10),
        last: day(5),
      }),
    )
    expect(failed(draft, emptySession)).toEqual([
      { field: 'c:newc1:last', message: 'The last day is before the first day.' },
    ])
  })
  test('G14 setCostPermitted resets the pocket', () => {
    const either = cost('newc1', { permitted: 'either', assigned: 'card' })
    const changed = setCostPermitted(either, 'cash')
    expect(changed.assigned).toBe('unassigned')
    const built = costInputOf({ ...changed, label: 'Fare', amount: typed('2'), ...once(3, {}) })
    expect(built.ok && built.input.assigned).toBe('cash')
  })
  test('G15 the issuer', () => {
    const minimum = cost(
      'newc1',
      once(9, { label: 'Card', amount: typed('40'), permitted: 'cash', kind: 'currentCardMinimum' }),
    )
    const first = costInputOf(minimum)
    expect(first.ok && first.input.issuer).toBe('unknown')
    const everyday = setCostKind({ ...minimum, issuer: 'original' }, 'everyday')
    expect(everyday.issuer).toBeNull()
    const second = costInputOf(everyday)
    expect(second.ok && second.input.issuer).toBe('notApplicable')
    expect(setCostKind({ ...minimum, issuer: 'other' }, 'currentCardMinimum').issuer).toBe('other')
  })
  test('G16 a shorter plan than a saved cost date', () => {
    const long: EntryDraft = {
      ...cashOnly,
      lengthDays: 21,
      costs: [
        cost('newc1', {
          label: 'Fare',
          amount: typed('2'),
          permitted: 'cash',
          when: 'daily',
          first: day(1),
          last: day(18),
        }),
      ],
    }
    const saved = accepted(long, emptySession).session
    const draft = { ...toEntryDraft(saved, '2026-12-01'), lengthDays: 14 }
    expect(failed(draft, saved)).toEqual([
      {
        field: 'end',
        message:
          'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.',
      },
    ])
  })
  test('G17 an amount marked unknown and an amount left blank are not zero', () => {
    const unknown = cost(
      'newc1',
      once(3, { label: 'Phone', amount: { text: '', choice: 'unknown' }, permitted: 'cash' }),
    )
    const blank = cost('newc2', once(5, { label: 'Fee', amount: typed(''), permitted: 'cash' }))
    const { session } = accepted(withCosts(cashOnly, unknown, blank), emptySession)
    expect(session.costs.map((c) => c.amount)).toEqual([{ kind: 'unknown' }, { kind: 'notEntered' }])
    const { result } = forecastOf(session)
    const on = (n: number) => result.days.find((entry) => entry.day === n)?.combined
    expect(on(2)).toEqual({ kind: 'complete', cents: 10000 })
    expect(on(3)).toEqual({ kind: 'partial', cents: 10000, missing: [{ reason: 'costAmountMissing', costId: 'c1' }] })
    expect(on(5)).toEqual({
      kind: 'partial',
      cents: 10000,
      missing: [
        { reason: 'costAmountMissing', costId: 'c1' },
        { reason: 'costAmountMissing', costId: 'c2' },
      ],
    })
  })
  test('G18 a changed range and a new cost count once', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const changed: EntryDraft = {
      ...draft,
      costs: [
        ...draft.costs.map((c) => (c.key === 'c1' ? { ...c, last: day(7) } : c)),
        cost('newc1', daily({ label: 'Food', amount: typed('4'), first: day(8), permitted: 'either' })),
      ],
    }
    const result = accepted(changed, danaExampleSession)
    expect(result.commands.map((c) => c.type)).toEqual(['editCost', 'addCost'])
    expect(combinedOn(result.session, 7)).toBe(3300)
    expect(combinedOn(result.session, 14)).toBe(-2300)
    expect(forecastOf(result.session).result.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -700 })
    const again = accepted(toEntryDraft(result.session, '2026-12-01'), result.session)
    expect(again.commands).toEqual([])
    expect(again.session).toBe(result.session)
  })
  test('G19 a bank-only cost stays unresolved and unassigned', () => {
    const rent = cost('newc1', once(3, { label: 'Rent', amount: typed('20'), permitted: 'otherOrBank' }))
    const { session } = accepted(withCosts(cashOnly, rent), emptySession)
    expect(session.costs[0]?.assigned).toBe('unassigned')
    const { result } = forecastOf(session)
    expect(result.unresolved).toEqual([{ costId: 'c1', why: 'needsBankOrOther' }])
    for (const entry of result.days) {
      expect(entry.cash).toEqual({ kind: 'complete', cents: 10000 })
      if (entry.day < 3) expect(entry.combined).toEqual({ kind: 'complete', cents: 10000 })
      else
        expect(entry.combined).toEqual({
          kind: 'partial',
          cents: 8000,
          missing: [{ reason: 'methodUnresolved', costId: 'c1' }],
        })
    }
  })
  test('G20 a bad amount is the only error while a label waits for apply', () => {
    const costs = danaCostDrafts().map((c) =>
      c.label === 'Food' ? { ...c, amount: typed('abc') } : c.label === 'Bus' ? { ...c, label: '' } : c,
    )
    expect(failed({ ...dana, costs }, emptySession)).toEqual([
      { field: 'c:newc1:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
    ])
  })
  test('G22 a closed row reads its words, or not finished', () => {
    const plan = { start: '2026-12-01', lengthDays: 14 }
    const food = danaCostDrafts()[0] ?? newCostDraft('newc1')
    expect(costSummary(food, plan)).toBe(
      '$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)',
    )
    expect(costSummary({ ...food, permitted: null }, plan)).toBe('not finished')
    expect(costSummary(food, null)).toBe('not finished')
  })
  test('G23 a typed date that is not a real date lands on the cost day field', () => {
    const draft = withCosts(
      cashOnly,
      cost('newc1', {
        label: 'Deposit',
        amount: typed('20'),
        permitted: 'cash',
        on: { kind: 'other', date: '275760-01-01' },
      }),
    )
    expect(failed(draft, emptySession)).toEqual([{ field: 'c:newc1:on', message: 'Enter a real date.' }])
  })
  test('G21 each new key is unused, and a plan change drops days outside it', () => {
    expect(nextCostKey([])).toBe('newc1')
    expect(nextCostKey([cost('c1', {}), cost('newc1', {}), cost('newc3', {})])).toBe('newc4')
    const long = { ...f1, lengthDays: 21, costs: [cost('newc1', daily({ last: day(18) }))] }
    const short = setDraftPlan(long, '2026-12-01', 14)
    expect(short.costs[0]?.last).toEqual({ kind: 'none' })
    expect(short.costs[0]?.first).toEqual(day(1))
  })
})

describe('tryReview, row CE2 of ticket 42', () => {
  test('it returns the session submitEntry would produce, and changes nothing', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    const frozen = structuredClone(danaExampleSession)
    const result = submitEntry(draft, danaExampleSession)
    expect(result.ok).toBe(true)
    expect(tryReview(draft, danaExampleSession)).toEqual(result.ok ? result.session : null)
    expect(danaExampleSession).toEqual(frozen)
  })

  test('it returns null for a form that submitEntry would not accept', () => {
    const draft = toEntryDraft(danaExampleSession, '2026-12-01')
    expect(tryReview({ ...draft, cash: typed('12x') }, danaExampleSession)).toBeNull()
  })
})

const draftOf = (session: Session, change: (entry: CostDraft) => CostDraft | null): EntryDraft => {
  const draft = toEntryDraft(session, '2026-12-01')
  return {
    ...draft,
    costs: draft.costs.flatMap((entry) => {
      if (entry.id !== 'c4') return [entry]
      const changed = change(entry)
      return changed === null ? [] : [changed]
    }),
  }
}

describe('a cost that has a request, rows L1 to L5 of ticket 17', () => {
  const MESSAGE = 'This cost has a request. Remove the request first to change its amount, day or kind.'

  test('L1 the locked costs', () => {
    expect([...lockedByRequest(danaAsked37Session)]).toEqual([['c4', 'timing']])
    expect(lockedByRequest(danaExampleSession).size).toBe(0)
  })

  test('L2 an unchanged draft changes nothing', () => {
    const result = submitEntry(toEntryDraft(danaAsked37Session, '2026-12-01'), danaAsked37Session)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toEqual([])
    expect(result.session).toBe(danaAsked37Session)
  })

  test('L3 a new label is still allowed', () => {
    const result = submitEntry(
      draftOf(danaAsked37Session, (entry) => ({ ...entry, label: 'Family help' })),
      danaAsked37Session,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands.map((command) => command.type)).toEqual(['editCost'])
    expect(result.commands[0]).toMatchObject({ type: 'editCost', id: 'c4' })
    expect(result.session.timingRequests).toHaveLength(1)
    expect(result.session.costs.find((entry) => entry.id === 'c4')?.label).toBe('Family help')
  })

  test('L4 a new amount or a removed cost gives the request message on the label', () => {
    for (const change of [(entry: CostDraft): CostDraft => ({ ...entry, amount: typed('70') }), () => null]) {
      const result = submitEntry(draftOf(danaAsked37Session, change), danaAsked37Session)
      expect(result.ok).toBe(false)
      if (result.ok) return
      expect(result.errors).toEqual([{ field: 'c:c4:label', message: MESSAGE }])
    }
  })

  test('L5 a cleared label meets the label check first', () => {
    const result = submitEntry(
      draftOf(danaAsked37Session, (entry) => ({ ...entry, label: '' })),
      danaAsked37Session,
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors).toEqual([{ field: 'c:c4:label', message: 'Write what this cost is.' }])
  })
})

// Rows EE1 to EE10 of ticket 47: the plan end date. Expected values are the ticket's literals.
const withCash: EntryDraft = { ...f1, cash: typed('1000') }
const planCommand = (draft: EntryDraft, session: Session = emptySession) => commandsOf(draft, session)[0]
const saved30 = (extra: Partial<Session> = {}): Session => ({
  ...emptySession,
  plan: { start: '2026-12-01', lengthDays: 30 },
  snapshot: {
    asOf: '2026-12-01',
    time: null,
    cash: { kind: 'known', cents: 50000 },
    card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
  },
  ...extra,
})

const UNSURE_IN_USE =
  "I'm not sure sets the plan to 14 days, and a count or cost is dated after that. Change or remove it, or untick I'm not sure and choose an end date."
const day20 = { kind: 'day', date: '2026-12-20' } as const

describe('the plan end date', () => {
  test('EE1 a new draft ends on Day 14, and sends the plan as it does today', () => {
    expect(f1.end).toBe('2026-12-14')
    expect(f1.lengthDays).toBe(14)
    expect(f1.unsure).toBe(false)
    expect(planCommand(withCash)).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
  })

  test('EE2 an end of Dec 10 is a 10 day plan', () => {
    const draft = setDraftEnd(withCash, '2026-12-10')
    expect(draft.lengthDays).toBe(10)
    expect(draft.end).toBe('2026-12-10')
    expect(planCommand(draft)).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 10 })
    const { result } = forecastOf(accepted(draft, emptySession).session)
    expect(result.window.end).toBe('2026-12-10')
  })

  test('EE3 Dec 21 is 21 days, as the old choice was, and then Dec 14 is 14', () => {
    const long = setDraftEnd(withCash, '2026-12-21')
    expect(long.lengthDays).toBe(21)
    expect(planCommand(long)).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 21 })
    expect(setDraftEnd(long, '2026-12-14').lengthDays).toBe(14)
  })

  test('EE4 an end before Day 1 is reported beside the field and nothing is saved', () => {
    const draft = setDraftEnd(withCash, '2026-11-30')
    expect(draft.lengthDays).toBe(14)
    expect(failed(draft, emptySession)).toEqual([
      { field: 'end', message: 'This date is before Day 1. Choose Day 1 or later.' },
    ])
  })

  test('EE5 Day 180 is accepted and the day after it is not', () => {
    const last = setDraftEnd(withCash, '2027-05-29')
    expect(last.lengthDays).toBe(180)
    expect(accepted(last, emptySession).session.plan).toEqual({ start: '2026-12-01', lengthDays: 180 })
    const over = setDraftEnd(withCash, '2027-05-30')
    expect(over.lengthDays).toBe(14)
    expect(failed(over, emptySession)).toEqual([
      { field: 'end', message: 'A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier.' },
    ])
  })

  test('EE6 a cleared end asks for a date and leaves the length alone', () => {
    const draft = setDraftEnd(setDraftEnd(withCash, '2026-12-10'), '')
    expect(draft.lengthDays).toBe(10)
    expect(failed(draft, emptySession)).toEqual([
      { field: 'end', message: "Choose the plan end date, or choose I'm not sure." },
    ])
  })

  test('a half-typed date is not a real date', () => {
    const draft = setDraftEnd(withCash, '2026-02-30')
    expect(draft.lengthDays).toBe(14)
    expect(failed(draft, emptySession)).toEqual([{ field: 'end', message: 'Enter a real date.' }])
  })

  test('EE7 the tick is 14 days with the flag, and unticking brings back the date it had', () => {
    const chosen = setDraftEnd(withCash, '2026-12-20')
    const ticked = setDraftUnsure(chosen, true)
    expect(ticked.unsure).toBe(true)
    expect(ticked.lengthDays).toBe(14)
    expect(planCommand(ticked)).toEqual({ type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true })
    const back = setDraftUnsure(ticked, false)
    expect(back.unsure).toBe(false)
    expect(back.end).toBe('2026-12-20')
    expect(back.lengthDays).toBe(20)
    expect(setDraftEnd(ticked, '2026-12-18').unsure).toBe(false)
  })

  test('EE8 moving Day 1 keeps the length and moves the end', () => {
    const draft = setDraftEnd(withCash, '2026-12-10')
    const moved = setDraftPlan(draft, '2026-12-05', draft.lengthDays)
    expect(moved.lengthDays).toBe(10)
    expect(moved.end).toBe('2026-12-14')
  })

  test('EE9 shortening below a count or a daily cost is refused with the new words', () => {
    const counted: Session = { ...saved30(), snapshot: { ...saved30().snapshot!, asOf: '2026-12-25' } }
    const draft = setDraftEnd(toEntryDraft(counted, '2026-12-01'), '2026-12-20')
    expect(failed(draft, counted)).toEqual([
      {
        field: 'end',
        message:
          'My latest count is dated after this end date. A count cannot be removed, so choose Fri Dec 25, 2026 or later.',
      },
    ])
    const withCost = accepted(
      {
        ...toEntryDraft(saved30(), '2026-12-01'),
        costs: [
          {
            ...newCostDraft('newc1'),
            label: 'Fare',
            amount: typed('2'),
            permitted: 'cash',
            when: 'daily',
            first: { kind: 'day', date: '2026-12-01' },
            last: { kind: 'day', date: '2026-12-22' },
          },
        ],
      },
      saved30(),
    ).session
    const shortened = { ...toEntryDraft(withCost, '2026-12-01'), lengthDays: 20, end: '2026-12-20' }
    expect(failed(shortened, withCost)).toEqual([
      {
        field: 'end',
        message:
          'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.',
      },
    ])
  })

  test('F3 a half-typed or out of range end stays put when Day 1 changes, and keeps its error', () => {
    const typedEnd = setDraftEnd(withCash, '2026-12-1')
    const moved = setDraftPlan(typedEnd, '2026-12-05', typedEnd.lengthDays)
    expect(moved.end).toBe('2026-12-1')
    expect(failed(moved, emptySession)).toEqual([{ field: 'end', message: 'Enter a real date.' }])
    const far = setDraftEnd(withCash, '2027-06-15')
    const movedFar = setDraftPlan(far, '2026-12-05', far.lengthDays)
    expect(movedFar.end).toBe('2027-06-15')
    expect(failed(movedFar, emptySession)).toEqual([
      { field: 'end', message: 'A plan can run up to 180 days. Choose Wed Jun 2, 2027 or earlier.' },
    ])
  })

  test('F4 typing the end never changes a day a cost holds', () => {
    const onDay20: EntryDraft = {
      ...withCash,
      costs: [{ ...newCostDraft('newc1'), label: 'Fare', amount: typed('2'), permitted: 'cash', on: day20 }],
    }
    const long = setDraftEnd(onDay20, '2026-12-21')
    const short = setDraftEnd(long, '2026-12-02')
    expect(short.costs[0]?.on).toEqual(day20)
    const again = setDraftEnd(short, '2026-12-28')
    expect(again.costs[0]?.on).toEqual(day20)
    expect(again.lengthDays).toBe(28)
  })

  test('F1 with the tick on, a count or cost after Day 14 is reported at the tick', () => {
    const counted: Session = { ...saved30(), snapshot: { ...saved30().snapshot!, asOf: '2026-12-18' } }
    const ticked = setDraftUnsure(toEntryDraft(counted, '2026-12-01'), true)
    expect(failed(ticked, counted)).toEqual([{ field: 'end-unsure', message: UNSURE_IN_USE }])
    const withCost = accepted(
      {
        ...toEntryDraft(saved30(), '2026-12-01'),
        costs: [
          {
            ...newCostDraft('newc1'),
            label: 'Fare',
            amount: typed('2'),
            permitted: 'cash',
            when: 'daily',
            first: { kind: 'day', date: '2026-12-01' },
            last: { kind: 'day', date: '2026-12-22' },
          },
        ],
      },
      saved30(),
    ).session
    expect(failed(setDraftUnsure(toEntryDraft(withCost, '2026-12-01'), true), withCost)).toEqual([
      { field: 'end-unsure', message: UNSURE_IN_USE },
    ])
  })

  test('a stored plan comes back with its end date', () => {
    expect(toEntryDraft(saved30(), '2026-12-01').end).toBe('2026-12-30')
  })

  test('EE10 a locked plan carries no end error', () => {
    const locked: Session = { ...saved30(), dayOneLocked: true }
    const draft = { ...toEntryDraft(locked, '2026-12-01'), end: '' }
    expect(draft.planLocked).toBe(true)
    expect(failed({ ...draft, cash: typed('x') }, locked).map((e) => e.field)).toEqual(['cash'])
  })
})

const account = (text: string, counted: boolean, choice: 'typed' | 'unknown' = 'typed') => ({
  amount: { text, choice },
  counted,
})
const usableOf = (session: Session) => forecastOf(session).result.usableTotal

describe('bank accounts (ticket 46)', () => {
  const bankBase: EntryDraft = { ...f1, cash: typed('40'), card: { text: '', choice: 'noCard' } }
  const bankDraft = (checking = account('', false), savings = account('', false)): EntryDraft => ({
    ...bankBase,
    bank: { checking, savings },
  })
  const foodAt = (permitted: 'bank' | 'cash'): CostDraft => ({
    ...newCostDraft('newc1'),
    label: 'Food',
    amount: typed('10'),
    when: 'daily',
    first: { kind: 'day', date: '2026-12-01' },
    last: { kind: 'planEnd' },
    permitted,
  })

  test('KE1 nothing typed: blank unticked accounts and no bank key on the command', () => {
    expect(f1.bank).toEqual({ checking: account('', false), savings: account('', false) })
    const { commands, session } = accepted(bankBase, emptySession)
    const snapshot = commands.find((c) => c.type === 'setSnapshot')
    expect(snapshot?.type === 'setSnapshot' && 'bank' in snapshot.snapshot).toBe(false)
    expect('bank' in (session.snapshot ?? {})).toBe(false)
  })

  test('KE2 checking ticked and savings unticked store both, and only checking counts', () => {
    const { commands, session } = accepted(bankDraft(account('200', true), account('500', false)), emptySession)
    const snapshot = commands.find((c) => c.type === 'setSnapshot')
    expect(snapshot?.type === 'setSnapshot' ? snapshot.snapshot.bank : null).toEqual({
      checking: { amount: { kind: 'known', cents: 20000 }, counted: true },
      savings: { amount: { kind: 'known', cents: 50000 }, counted: false },
    })
    expect(usableOf(session)).toEqual({ kind: 'complete', cents: 24000 })
  })

  test('KE3 an amount with the tick off is listed, noted and in no figure', () => {
    const draft = bankDraft(account('200', false))
    expect(bankNote(draft, 'checking')).toBe('Not counted. This money is listed and is in no figure.')
    expect(bankNote(draft, 'savings')).toBeNull()
    expect(bankCounted(draft.bank)).toBe(false)
    expect(assetsSoFar(draft, emptySession).bank).toEqual([{ label: 'Checking', value: '$200, not counted' }])
    expect(assetsSoFar(draft, emptySession).usable).toEqual({ figure: '$40', lines: [] })
    expect(bankNote(bankDraft(account('200', true)), 'checking')).toBeNull()
    expect(bankNote(bankDraft(account('', false)), 'checking')).toBeNull()
    expect(bankNote(bankDraft(account('', false, 'unknown')), 'checking')).not.toBeNull()
  })

  test('KE4 I do not know on a counted account is accepted and makes the total partial', () => {
    const draft = bankDraft(account('', true, 'unknown'))
    const { session } = accepted(draft, emptySession)
    expect(session.snapshot?.bank).toEqual({ checking: { amount: { kind: 'unknown' }, counted: true } })
    const card = assetsSoFar(draft, emptySession)
    expect(card.dagger).toBe(true)
    expect(card.legend).toEqual(['† does not include: the checking amount'])
    expect(card.bank).toEqual([{ label: 'Checking', value: "I don't know, counted" }])
  })

  test('KE5 the tick on with no amount is refused beside that account', () => {
    expect(failed(bankDraft(account('', true)), emptySession)).toEqual([
      { field: 'bank:checking', message: "Enter an amount for this account, or choose I don't know." },
    ])
    expect(failed(bankDraft(undefined, account('  ', true)), emptySession)).toEqual([
      { field: 'bank:savings', message: "Enter an amount for this account, or choose I don't know." },
    ])
  })

  test('KE6 a wrong amount gets the amount message beside its account', () => {
    expect(failed(bankDraft(account('abc', false), account('1000000', true)), emptySession)).toEqual([
      { field: 'bank:checking', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
      { field: 'bank:savings', message: 'Enter an amount up to $999,999.99.' },
    ])
  })

  test('KE7 a Bank only cost with no counted account is flagged, and with one is not', () => {
    const none = { ...bankDraft(account('200', false)), costs: [foodAt('bank')] }
    expect(bankCounted(none.bank)).toBe(false)
    const session = accepted(none, emptySession).session
    expect(forecastOf(session).result.unresolved).toEqual([{ costId: 'c1', why: 'bankNotCounted' }])
    const some = { ...bankDraft(account('200', true)), costs: [foodAt('bank')] }
    expect(bankCounted(some.bank)).toBe(true)
    expect(forecastOf(accepted(some, emptySession).session).result.unresolved).toEqual([])
    expect(accepted(some, emptySession).session.costs[0]).toMatchObject({ permitted: 'bank', assigned: 'bank' })
  })

  test('KE8 the ways a cost can be paid, in order', () => {
    expect(PERMITTED_ORDER).toEqual(['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown'])
  })

  test('a saved session fills the accounts back into the draft, and a second Review changes nothing', () => {
    const first = accepted(bankDraft(account('200', true), account('', false, 'unknown')), emptySession).session
    const again = toEntryDraft(first, '2026-12-01')
    expect(again.bank.checking).toEqual({ amount: { text: '$200', choice: 'typed' }, counted: true })
    expect(again.bank.savings).toEqual({ amount: { text: '', choice: 'unknown' }, counted: false })
    expect(accepted(again, first).commands).toEqual([])
  })

  test('removing an account from the draft removes it from the count', () => {
    const first = accepted(bankDraft(account('200', true)), emptySession).session
    const cleared = accepted({ ...toEntryDraft(first, '2026-12-01'), bank: f1.bank }, first)
    expect('bank' in (cleared.session.snapshot ?? {})).toBe(false)
  })

  test('changing only the count choice is a change', () => {
    const first = accepted(bankDraft(account('200', true)), emptySession).session
    const flipped = { ...toEntryDraft(first, '2026-12-01'), bank: bankDraft(account('200', false)).bank }
    expect(accepted(flipped, first).commands.map((c) => c.type)).toEqual(['setSnapshot'])
    expect(usableOf(accepted(flipped, first).session)).toEqual({ kind: 'complete', cents: 4000 })
  })

  test('Gate 3 L1-B1: clearing or moving Day 1 keeps a request-locked cost date intact so Enter can still finish', () => {
    const start = toEntryDraft(danaAsked37Session, '2026-12-01')
    const cleared = setDraftPlan(start, '', start.lengthDays, danaAsked37Session)
    expect(cleared.costs.find((c) => c.id === 'c4')?.on).toEqual({ kind: 'day', date: '2026-12-05' })
    const movedOut = setDraftPlan(cleared, '2026-12-06', start.lengthDays, danaAsked37Session)
    expect(movedOut.costs.find((c) => c.id === 'c4')?.on).toEqual({ kind: 'day', date: '2026-12-05' })
    const restored = setDraftPlan(movedOut, '2026-12-01', start.lengthDays, danaAsked37Session)
    const errors = failed(restored, danaAsked37Session)
    expect(errors.some((e) => e.field.startsWith('c:c4:'))).toBe(false)
    // Restoring only the visible unlocked costs lets Enter submit cleanly with no error on hidden locked c4.
    const fixedUnlocked: EntryDraft = {
      ...restored,
      costs: restored.costs.map((c) => (c.id === 'c4' ? c : (start.costs.find((orig) => orig.id === c.id) ?? c))),
    }
    expect(accepted(fixedUnlocked, danaAsked37Session).commands).toEqual([])
  })
})

const changeC2 = (session: Session, change: (entry: CostDraft) => CostDraft | null): EntryDraft => {
  const draft = toEntryDraft(session, '2026-12-01')
  return {
    ...draft,
    costs: draft.costs.flatMap((entry) => {
      if (entry.id !== 'c2') return [entry]
      const changed = change(entry)
      return changed === null ? [] : [changed]
    }),
  }
}

const noPlanHardshipSession = (): Session => {
  const added = apply(emptySession, {
    type: 'addCost',
    cost: {
      label: 'Credit card minimum',
      amount: { kind: 'known', cents: 4000 },
      schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'currentCardMinimum',
      issuer: 'original',
    },
  })
  if (!added.ok) throw new Error('expected ok')
  const requested = apply(added.session, {
    type: 'addHardshipRequest',
    costId: 'c1',
    terms: {
      proposed: { kind: 'notEntered' },
      unknownTerms: [...hardshipQuestionIds],
      reportedExtras: [],
      confirmed: null,
    },
  })
  if (!requested.ok) throw new Error('expected ok')
  return requested.session
}

describe('a cost locked by a card bill request, rows X1 to X6 of ticket 19', () => {
  const LOCK_MESSAGE =
    'This bill has a card bill request. Its amount, date, kind and who it is from cannot change here. Open Ask about my card bill and remove the request first.'
  const EARLY_PLAN_MESSAGE =
    'The card bill is dated before this Day 1. Open Ask about my card bill and remove the request, or choose an earlier Day 1.'

  test('X1 changing the amount of a hardship-locked card minimum gives the lock message on c:c2:label', () => {
    const result = submitEntry(
      changeC2(reneeDraftedSession, (entry) => ({ ...entry, amount: typed('50') })),
      reneeDraftedSession,
    )
    expect(result).toEqual({ ok: false, errors: [{ field: 'c:c2:label', message: LOCK_MESSAGE }] })
  })

  test('X2 changing date, kind or issuer of a hardship-locked card minimum gives the same lock message', () => {
    const cases: ((entry: CostDraft) => CostDraft)[] = [
      (entry) => ({ ...entry, on: { kind: 'day', date: '2026-12-10' } }),
      (entry) => ({ ...entry, kind: 'everyday', issuer: null }),
      (entry) => ({ ...entry, issuer: 'other' }),
    ]
    for (const mutate of cases) {
      const result = submitEntry(changeC2(reneeDraftedSession, mutate), reneeDraftedSession)
      expect(result).toEqual({ ok: false, errors: [{ field: 'c:c2:label', message: LOCK_MESSAGE }] })
    }
  })

  test('X3 changing the label or permitted payment method of a hardship-locked card minimum is accepted', () => {
    const labelChanged = submitEntry(
      changeC2(reneeDraftedSession, (entry) => ({ ...entry, label: 'Card minimum' })),
      reneeDraftedSession,
    )
    expect(labelChanged.ok).toBe(true)
    if (labelChanged.ok) {
      expect(labelChanged.session.costs.find((entry) => entry.id === 'c2')?.label).toBe('Card minimum')
    }
    const permittedChanged = submitEntry(
      changeC2(reneeDraftedSession, (entry) => ({ ...entry, permitted: 'either', assigned: 'cash' })),
      reneeDraftedSession,
    )
    expect(permittedChanged.ok).toBe(true)
    if (permittedChanged.ok) {
      expect(permittedChanged.session.costs.find((entry) => entry.id === 'c2')?.permitted).toBe('either')
    }
  })

  test('X4 lockedByRequest marks c2 as hardship and removing c2 in a hand-built draft fails on c:c2:label', () => {
    expect([...lockedByRequest(reneeDraftedSession)]).toEqual([['c2', 'hardship']])
    expect(lockedByRequest(reneeExampleSession).size).toBe(0)
    const result = submitEntry(
      changeC2(reneeDraftedSession, () => null),
      reneeDraftedSession,
    )
    expect(result).toEqual({ ok: false, errors: [{ field: 'c:c2:label', message: LOCK_MESSAGE }] })
  })

  test('X5 setting Day 1 after a hardship-locked card bill date explains how to fix it on start', () => {
    const session = noPlanHardshipSession()
    const draft = setDraftPlan(
      { ...toEntryDraft(session, '2026-12-10'), cash: typed('150'), card: { text: '', choice: 'noCard' } },
      '2026-12-10',
      14,
      session,
    )
    const result = submitEntry(draft, session)
    expect(result).toEqual({ ok: false, errors: [{ field: 'start', message: EARLY_PLAN_MESSAGE }] })
  })

  test('X6 setting Day 1 on or before the hardship-locked card bill date accepts setPlan and keeps the bill date', () => {
    const session = noPlanHardshipSession()
    const draft = setDraftPlan(
      { ...toEntryDraft(session, '2026-12-01'), cash: typed('150'), card: { text: '', choice: 'noCard' } },
      '2026-12-01',
      14,
      session,
    )
    const result = submitEntry(draft, session)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(result.session.costs[0]?.schedule).toEqual({ kind: 'once', on: { kind: 'known', date: '2026-12-09' } })
  })
})
