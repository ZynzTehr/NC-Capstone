// Unit suite update-form: rows D1 to D9, R1 to R3, S1 to S17, M1 to M3 and G1 of ticket 28. Expected values are literals
// from the PRD tables, from ticket 26's rows, or worked by hand in the ticket. Day N is 2026-12-N.
// Not here: the second half of row D4 (Renee's confirmed hardship request, ticket 18, deferred).
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from '../../../packages/content/banned-phrases'
import {
  apply,
  danaAgreed37Session,
  danaAsked37Session,
  danaDay7EndSession,
  danaDay7MidSession,
  danaExampleSession,
  danaPreWithdrawalSession,
  describeMissing,
  emptySession,
  forecast,
  incomesOf,
  toForecastInput,
  type Amount,
  type CardAccess,
  type Command,
  type ForecastResult,
  type IncomeExpectation,
  type Rejection,
  type Session,
} from '../../../packages/domain'
import type { DayDraft, MoneyDraft } from '../../parts/field-values'
import { blankBank, errorSummary, MESSAGE_GENERIC, MESSAGE_RANGE, parseMessage } from '../enter/entry-form'
import {
  cardUsable,
  chosenDay,
  newUpdateDraft,
  occurrenceKey,
  openDay,
  payLinesOf,
  setCardLine,
  setExtend,
  setExtendEnd,
  setFutureAnswer,
  setPaidKeys,
  setPastChoice,
  setPastOn,
  setPastWhen,
  setSameDayAnswer,
  setUpdateDay,
  submitUpdate,
  updateMessages,
  updateRejectionError,
  updateRows,
  workingSession,
  type PastDraft,
  type UpdateDraft,
} from './update-form'
import { updateWords } from './update-words'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const money = (text: string): MoneyDraft => ({ text, choice: 'typed' })
const BLANK: MoneyDraft = money('')
const date = (n: number): string => `2026-12-${String(n).padStart(2, '0')}`
const day = (n: number): DayDraft => ({ kind: 'day', date: date(n) })
const typed = (text: string): DayDraft => ({ kind: 'other', date: text })
const NONE: DayDraft = { kind: 'none' }
const TODAY = '2026-12-07'
const BOTH_DAY7 = ['c1-2026-12-07', 'c2-2026-12-07']
const FOOD7 = ['c1-2026-12-07']

const empty: UpdateDraft = {
  day: NONE,
  time: '',
  cash: BLANK,
  card: BLANK,
  cardAccess: null,
  bank: blankBank(),
  replace: false,
  extend: false,
  extendEnd: '',
  sameDay: [],
  future: [],
  past: [],
  paid: [],
}
const draft = (over: Partial<UpdateDraft> = {}): UpdateDraft => ({ ...empty, ...over })
const paidEntry = (key: string): PastDraft => ({ key, choice: 'paid', counts: 'countDay', on: NONE })
const C3_PAID = paidEntry('c3-2026-12-01')
const C4_PAID = paidEntry('c4-2026-12-05')
const C4_OWED_DAY10: PastDraft = { key: 'c4-2026-12-05', choice: 'stillOwed', counts: 'otherDay', on: day(10) }
/** The draft of row S1: Day 7, $32 and $38 available, both past costs paid, both Day 7 costs ticked. */
const day7 = (over: Partial<UpdateDraft> = {}): UpdateDraft =>
  draft({
    day: day(7),
    cash: money('32'),
    card: money('38'),
    cardAccess: 'available',
    past: [C3_PAID, C4_PAID],
    paid: BOTH_DAY7,
    ...over,
  })
/** Row S17: a second count on the same day, with only the time changed. */
const sameDayWith = (time: string): UpdateDraft => day7({ past: [], replace: true, time })

function good(d: UpdateDraft, session: Session): { session: Session; commands: Command[] } {
  const result = submitUpdate(d, session)
  if (!result.ok) throw new Error(`rejected: ${JSON.stringify(result.errors)}`)
  return result
}
function bad(d: UpdateDraft, session: Session): { field: string; message: string }[] {
  const result = submitUpdate(d, session)
  if (result.ok) throw new Error('expected errors')
  return result.errors
}
function forecastOf(session: Session): ForecastResult {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return forecast(input)
}
const cents = (p: { kind: string; cents?: number }): number | null => (p.cents === undefined ? null : p.cents)
/** The combined end-of-day figure of each day, in cents, from the day of the count. */
const figures = (result: ForecastResult): (number | null)[] => result.days.map((d) => cents(d.combined))
const allComplete = (result: ForecastResult): boolean => result.days.every((d) => d.combined.kind === 'complete')
const withCommands = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const phone = (session: Session): Session =>
  withCommands(session, {
    type: 'addCost',
    cost: {
      label: 'Phone',
      amount: { kind: 'unknown' },
      schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'everyday',
      issuer: 'notApplicable',
    },
  })
const withW6 = (): Session =>
  withCommands(danaPreWithdrawalSession, {
    type: 'addWithdrawal',
    withdrawal: { on: '2026-12-03', cashReceived: 10000, fee: known(200), reflected: null },
  })

describe('D: the draft and its rows', () => {
  test('D1 openDay', () => {
    expect(openDay(danaExampleSession, '2026-12-07')).toEqual(day(7))
    expect(openDay(danaExampleSession, '2026-12-01')).toEqual(day(1))
    expect(openDay(danaExampleSession, '2026-11-30')).toEqual(NONE)
    expect(openDay(danaExampleSession, '2026-12-15')).toEqual(NONE)
    expect(openDay(danaExampleSession, '2026-02-30')).toEqual(NONE)
    expect(openDay(emptySession, '2026-12-07')).toEqual(NONE)
    expect(openDay(danaDay7EndSession, '2026-12-06')).toEqual(NONE)
    expect(openDay(danaDay7EndSession, '2026-12-07')).toEqual(day(7))
  })

  test('D2 a new draft opens blank, whatever the last count held', () => {
    expect(newUpdateDraft(danaExampleSession, '2026-12-07')).toEqual({
      day: day(7),
      time: '',
      cash: BLANK,
      card: BLANK,
      cardAccess: null,
      bank: blankBank(),
      replace: false,
      extend: false,
      extendEnd: '',
      sameDay: [],
      future: [],
      past: [],
      paid: [],
    })
    const later = newUpdateDraft(danaDay7EndSession, '2026-12-07')
    expect(later.cash).toEqual(BLANK)
    expect(later.card).toEqual(BLANK)
    expect(later.cardAccess).toBeNull()
    expect(danaDay7EndSession.snapshot?.card.access).toBe('available')
    expect(later.paid).toEqual(BOTH_DAY7)
  })

  test('D3 the rows for Dana on Day 7', () => {
    const rows = updateRows(draft({ day: day(7) }), danaExampleSession)
    expect(rows.state).toBe('inside')
    expect(rows.storedState).toBe('inside')
    expect(rows.asksReplace).toBe(false)
    expect(rows.previous).toBe('2026-12-01')
    expect(rows.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(rows.past).toEqual([
      {
        key: 'c3-2026-12-01',
        costId: 'c3',
        date: '2026-12-01',
        legend: 'Contact, $15, due Day 1, Tue Dec 1',
        dropAllowed: true,
      },
      {
        key: 'c4-2026-12-05',
        costId: 'c4',
        date: '2026-12-05',
        legend: 'Family contribution, $60, due Day 5, Sat Dec 5',
        dropAllowed: true,
      },
    ])
    expect(rows.today).toEqual([
      { key: 'c1-2026-12-07', costId: 'c1', date: '2026-12-07', label: 'Food, $6', paid: false },
      { key: 'c2-2026-12-07', costId: 'c2', date: '2026-12-07', label: 'Bus, $4', paid: false },
    ])
    expect(rows.sameDay).toEqual([])
    expect(rows.future).toEqual([])
  })

  test('D4 requests, a stored mark and an amount that is not known', () => {
    const agreed = updateRows(draft({ day: day(7) }), danaAgreed37Session)
    expect(agreed.past[1]).toEqual({
      key: 'c4-2026-12-05',
      costId: 'c4',
      date: '2026-12-05',
      legend: 'Family contribution, $23, due Day 5, Sat Dec 5',
      dropAllowed: false,
    })
    expect(agreed.past.map((row) => row.date)).toEqual(['2026-12-01', '2026-12-05'])
    expect(agreed.past.some((row) => row.date === '2026-12-15')).toBe(false)
    expect(agreed.today.some((row) => row.date === '2026-12-15')).toBe(false)
    const asked = updateRows(draft({ day: day(7) }), danaAsked37Session)
    expect(asked.past[1]).toEqual({
      key: 'c4-2026-12-05',
      costId: 'c4',
      date: '2026-12-05',
      legend: 'Family contribution, $60, due Day 5, Sat Dec 5',
      dropAllowed: false,
    })
    const done = updateRows(draft({ day: day(7) }), danaDay7EndSession)
    expect(done.past).toEqual([])
    expect(done.today.map((row) => row.paid)).toEqual([true, true])
    expect(done.asksReplace).toBe(true)
    const unknown = updateRows(draft({ day: day(7) }), phone(danaExampleSession))
    expect(unknown.past.find((row) => row.costId === 'c5')).toEqual({
      key: 'c5-2026-12-03',
      costId: 'c5',
      date: '2026-12-03',
      legend: 'Phone, amount not known, due Day 3, Thu Dec 3',
      dropAllowed: true,
    })
  })

  test('D5 a day outside the plan, with and without the extension', () => {
    for (const [text, state] of [
      ['2026-11-30', 'beforePrevious'],
      ['2026-12-15', 'afterEndCanExtend'],
      ['2026-12-22', 'afterEndCanExtend'],
      ['2027-05-30', 'afterEnd'],
    ] as const) {
      const rows = updateRows(draft({ day: typed(text) }), danaExampleSession)
      expect(rows.state).toBe(state)
      expect(rows.storedState).toBe(state)
      expect([rows.sameDay, rows.future, rows.past, rows.today]).toEqual([[], [], [], []])
    }
    const extended = updateRows(
      draft({ day: typed('2026-12-15'), extend: true, extendEnd: '2026-12-21' }),
      danaExampleSession,
    )
    expect(extended.plan.lengthDays).toBe(21)
    expect(extended.storedState).toBe('afterEndCanExtend')
    expect(extended.state).toBe('inside')
    expect(extended.past.map((row) => row.key)).toEqual(['c3-2026-12-01', 'c4-2026-12-05'])
    expect(extended.today.map((row) => row.label)).toEqual(['Food, $6', 'Bus, $4'])
    const far = updateRows(
      draft({ day: typed('2026-12-22'), extend: true, extendEnd: '2026-12-21' }),
      danaExampleSession,
    )
    expect(far.state).toBe('afterEndCanExtend')
    expect(updateRows(draft({ day: typed('2026-12-09') }), danaExampleSession)).toEqual(
      updateRows(draft({ day: day(9) }), danaExampleSession),
    )
    expect(updateRows(draft({ day: day(9) }), danaExampleSession).today.map((row) => row.date)).toEqual([
      '2026-12-09',
      '2026-12-09',
    ])
  })

  test('D6 changing the day clears what depends on it', () => {
    const held = draft({
      day: day(7),
      replace: true,
      sameDay: [{ id: 'w5', reflected: true }],
      future: [{ id: 'w6', keep: true }],
      past: [C3_PAID, C4_OWED_DAY10],
      paid: BOTH_DAY7,
    })
    const moved = setUpdateDay(held, danaExampleSession, day(8))
    expect(moved.replace).toBe(false)
    expect(moved.sameDay).toEqual([])
    expect(moved.future).toEqual([])
    expect(moved.past).toEqual([C3_PAID, { ...C4_OWED_DAY10, on: NONE }])
    expect(moved.paid).toEqual([])
    expect(moved.day).toEqual(day(8))
    expect(setUpdateDay(held, danaExampleSession, typed('2026-11-30')).past).toEqual([])
  })

  test('D7 the extension keeps the answers when the rows are the same', () => {
    const held = draft({
      day: day(7),
      replace: true,
      sameDay: [{ id: 'w5', reflected: true }],
      future: [{ id: 'w6', keep: true }],
      past: [C3_PAID, C4_OWED_DAY10],
      paid: BOTH_DAY7,
    })
    const on = setExtend(held, danaExampleSession, true)
    expect(on).toEqual({ ...held, extend: true })
    expect(setExtend(on, danaExampleSession, false)).toEqual(held)
  })

  test('D7b declining the extension keeps a still-owed day that only the 21 day plan holds, and Review refuses it', () => {
    const key = 'c4-2026-12-05'
    const owedOn = (on: DayDraft): PastDraft => ({ key, choice: 'stillOwed', counts: 'otherDay', on })
    const held = draft({ day: day(7), extend: true, extendEnd: '2026-12-21', past: [C3_PAID, owedOn(day(18))] })
    const declined = setExtend(held, danaExampleSession, false)
    expect(declined.extend).toBe(false)
    expect(declined.past).toEqual([C3_PAID, owedOn(day(18))])
    // The day is not sent: Review asks for it again.
    expect(submitUpdate(declined, danaExampleSession)).toEqual({
      ok: false,
      errors: [{ field: `p:${key}:on`, message: 'Choose the day it counts.' }],
    })
    // A day inside both plans, and a typed date after the end, are kept.
    expect(
      setExtend(
        draft({ day: day(7), extend: true, extendEnd: '2026-12-21', past: [owedOn(day(10))] }),
        danaExampleSession,
        false,
      ).past,
    ).toEqual([owedOn(day(10))])
    expect(
      setExtend(
        draft({ day: day(7), extend: true, extendEnd: '2026-12-21', past: [owedOn(typed('2026-12-20'))] }),
        danaExampleSession,
        false,
      ).past,
    ).toEqual([owedOn(typed('2026-12-20'))])
  })

  test('F4 typing the extension date through dates that are not allowed loses no answer', () => {
    const key = 'c4-2026-12-05'
    const owed: PastDraft = { key, choice: 'stillOwed', counts: 'otherDay', on: day(18) }
    const held = draft({ day: day(7), extend: true, extendEnd: '2026-12-21', past: [C3_PAID, owed], paid: BOTH_DAY7 })
    const typing = setExtendEnd(held, danaExampleSession, '2026-12-2')
    expect(typing.past).toEqual(held.past)
    expect(typing.paid).toEqual(held.paid)
    const back = setExtendEnd(typing, danaExampleSession, '2026-12-21')
    expect(back).toEqual(held)
  })

  test('D8 the card line and the answers that depend on it', () => {
    expect(cardUsable({ card: { text: '', choice: 'noCard' }, cardAccess: 'available' })).toBe(false)
    expect(cardUsable({ card: BLANK, cardAccess: null })).toBe(false)
    expect(cardUsable({ card: BLANK, cardAccess: 'unknown' })).toBe(false)
    expect(cardUsable({ card: BLANK, cardAccess: 'unavailable' })).toBe(false)
    expect(cardUsable({ card: BLANK, cardAccess: 'available' })).toBe(true)
    expect(cardUsable({ card: { text: '', choice: 'unknown' }, cardAccess: 'available' })).toBe(true)
    const answered = draft({ card: money('38'), cardAccess: 'unavailable', future: [{ id: 'w6', keep: true }] })
    const usable = setCardLine(answered, { cardAccess: 'available' })
    expect(usable.future).toEqual([])
    expect(
      setCardLine({ ...usable, future: [{ id: 'w6', keep: false }] }, { cardAccess: 'unavailable' }).future,
    ).toEqual([])
    expect(setCardLine(answered, { card: money('39') }).future).toEqual([{ id: 'w6', keep: true }])
  })

  test('D9 the setters of a past answer', () => {
    const key = 'c4-2026-12-05'
    const owed = setPastChoice(draft({ day: day(7) }), key, 'stillOwed')
    expect(owed.past).toEqual([{ key, choice: 'stillOwed', counts: 'countDay', on: NONE }])
    const other = setPastWhen(owed, key, 'otherDay')
    expect(other.past).toEqual([{ key, choice: 'stillOwed', counts: 'otherDay', on: NONE }])
    const on = setPastOn(other, key, day(10))
    expect(on.past).toEqual([{ key, choice: 'stillOwed', counts: 'otherDay', on: day(10) }])
    const paid = setPastChoice(on, key, 'paid')
    expect(paid.past).toEqual([{ key, choice: 'paid', counts: 'countDay', on: NONE }])
    expect(setPastChoice(paid, key, 'notSure').past).toEqual([])
    const bare = draft({ day: day(7) })
    expect(setPastWhen(bare, key, 'otherDay')).toEqual(bare)
    expect(setPastOn(bare, key, day(10))).toEqual(bare)
    expect(setSameDayAnswer(bare, 'w5', true).sameDay).toEqual([{ id: 'w5', reflected: true }])
    expect(setSameDayAnswer(setSameDayAnswer(bare, 'w5', true), 'w5', false).sameDay).toEqual([
      { id: 'w5', reflected: false },
    ])
    expect(setFutureAnswer(bare, 'w6', false).future).toEqual([{ id: 'w6', keep: false }])
    expect(setPaidKeys(bare, FOOD7).paid).toEqual(FOOD7)
    expect(occurrenceKey('c4', '2026-12-05')).toBe('c4-2026-12-05')
    expect(chosenDay(typed('2026-02-30'))).toBeNull()
    expect(chosenDay(typed('2026-12-09'))).toBe('2026-12-09')
    expect(chosenDay({ kind: 'unknown' })).toBeNull()
  })
})

describe('R: the withdrawal questions', () => {
  test('R1 a withdrawal dated the day of the count asks whether it is included', () => {
    const rows = updateRows(draft({ day: day(1), card: { text: '', choice: 'noCard' } }), danaPreWithdrawalSession)
    expect(rows.asksReplace).toBe(true)
    expect(rows.sameDay).toEqual([
      { id: 'w5', legend: 'Do the balances above already include the withdrawal of $100 on Day 1, Tue Dec 1?' },
    ])
    expect(rows.future).toEqual([])
  })

  test('R2 a later withdrawal that the new card line stops counting', () => {
    const session = withW6()
    const row = {
      id: 'w6',
      legend: 'What should I do with the withdrawal of $100 on Day 3, Thu Dec 3?',
      hint: 'Withdrawal on Day 3, Thu Dec 3 not counted: there is no card that can be used',
    }
    const rowsFor = (over: Partial<UpdateDraft>) => updateRows(draft({ day: day(2), ...over }), session)
    const noCard = rowsFor({ card: { text: '', choice: 'noCard' } })
    expect(noCard.future).toEqual([row])
    expect(noCard.sameDay).toEqual([])
    expect(rowsFor({ card: money('38'), cardAccess: 'available' }).future).toEqual([])
    for (const access of ['unavailable', 'unknown', null] as const)
      expect(rowsFor({ card: money('38'), cardAccess: access }).future).toEqual([row])
  })

  test('R3 the screen asks about exactly the withdrawals the forecast would not count', () => {
    const session = withW6()
    const lines: Partial<UpdateDraft>[] = [
      { card: { text: '', choice: 'noCard' } },
      { card: money('38'), cardAccess: 'available' },
      { card: money('38'), cardAccess: 'unavailable' },
      { card: money('38'), cardAccess: 'unknown' },
      { card: money('38'), cardAccess: null },
    ]
    for (const line of lines) {
      const d = draft({ day: day(2), cash: money('30'), future: [{ id: 'w6', keep: true }], ...line })
      const asked = updateRows(d, session).future.map((row) => row.id)
      const done = good(d, session)
      expect(asked).toEqual(forecastOf(done.session).withdrawalsNotApplied)
    }
  })
})

describe('S: submit', () => {
  test('S1 Dana agreed $37 on Day 7: $70 reaching $0', () => {
    const done = good(day7(), danaAgreed37Session)
    expect(done.commands).toEqual([
      {
        type: 'updateFromToday',
        asOf: '2026-12-07',
        snapshot: { time: null, cash: known(3200), card: { amount: known(3800), access: 'available' } },
        withdrawals: [],
        past: [
          { costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } },
          { costId: 'c4', date: '2026-12-05', answer: { kind: 'paid' } },
        ],
      },
      { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
      { type: 'markPaid', costId: 'c2', on: '2026-12-07' },
    ])
    expect(done.session).toEqual(danaDay7EndSession)
    const result = forecastOf(done.session)
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 7000 })
    expect(result.asOfDay).toBe(7)
    expect(result.days).toHaveLength(8)
    expect(figures(result)).toEqual([7000, 6000, 5000, 4000, 3000, 2000, 1000, 0])
    expect(allComplete(result)).toBe(true)
    expect(done.session.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(result.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
  })

  test('S2 mid Day 7: $74 with the bus unpaid', () => {
    const done = good(day7({ cash: money('36'), paid: FOOD7 }), danaAgreed37Session)
    expect(done.session).toEqual(danaDay7MidSession)
    const result = forecastOf(done.session)
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 7400 })
    expect(figures(result)).toEqual([7000, 6000, 5000, 4000, 3000, 2000, 1000, 0])
  })

  test('S3 extending the plan to 21 days', () => {
    const done = good(day7({ extend: true, extendEnd: '2026-12-21' }), danaAgreed37Session)
    expect(done.commands[0]).toEqual({ type: 'extendPlan', lengthDays: 21 })
    expect(done.session.plan).toEqual({ start: '2026-12-01', lengthDays: 21 })
    const result = forecastOf(done.session)
    expect(result.days).toHaveLength(15)
    expect(result.days[7]?.combined).toEqual({ kind: 'complete', cents: 0 })
    expect(result.days[8]?.combined).toEqual({ kind: 'complete', cents: -4700 })
    expect(result.days[14]?.combined).toEqual({ kind: 'complete', cents: -10700 })
    expect(result.firstShortDay?.day).toBe(15)
    expect(result.owedLater).toEqual([])
  })

  test('S4 no extension is sent unless it is chosen', () => {
    const kept = good(day7({ extend: false }), danaAgreed37Session)
    expect(kept.commands.some((c) => c.type === 'extendPlan')).toBe(false)
    expect(kept.session.plan?.lengthDays).toBe(14)
    const long = good(day7({ extend: true, extendEnd: '2026-12-21' }), danaAgreed37Session).session
    const again = good(day7({ replace: true, extend: false }), long)
    expect(again.commands.some((c) => c.type === 'extendPlan')).toBe(false)
    expect(again.session.plan?.lengthDays).toBe(21)
  })

  test('S5 card access not answered leaves the card out', () => {
    const base = { past: [C3_PAID, C4_PAID], paid: BOTH_DAY7 }
    const unanswered = good(day7({ ...base, cardAccess: null }), danaExampleSession)
    expect(unanswered.session.snapshot?.card.access).toBe('unknown')
    const result = forecastOf(unanswered.session)
    expect(result.usableTotal).toEqual({
      kind: 'partial',
      cents: 3200,
      missing: [{ reason: 'cardAccessUnconfirmed' }],
    })
    const expected = [3200, 2200, 1200, 200, -800, -1800, -2800, -3800]
    expect(figures(result)).toEqual(expected)
    expect(result.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -800 })
    for (const d of result.days) {
      expect(d.combined.kind).toBe('partial')
      expect(
        d.combined.kind === 'partial' && d.combined.missing.some((m) => m.reason === 'cardAccessUnconfirmed'),
      ).toBe(true)
    }
    const off = good(day7({ ...base, cardAccess: 'unavailable' }), danaExampleSession)
    expect(off.session.snapshot?.card.access).toBe('unavailable')
    const offResult = forecastOf(off.session)
    expect(figures(offResult)).toEqual(expected)
    // The owner chose the note on the card line only: the combined figures are complete with no line, and the card's own
    // figure carries `does not include: card money, card not available`.
    for (const d of offResult.days) {
      expect(d.combined.kind).toBe('complete')
      expect(d.card).toEqual({ kind: 'unavailable', missing: [{ reason: 'cardAccessUnavailable' }] })
      expect(d.card.kind === 'unavailable' && d.card.missing.map((m) => describeMissing(m, () => ''))).toEqual([
        'card money, card not available',
      ])
    }
    expect(offResult.usableTotal).toEqual({ kind: 'complete', cents: 3200 })
  })

  test('S6 a blank or unknown balance is accepted and leaves the figures partial', () => {
    const base = { past: [C3_PAID, C4_PAID], paid: BOTH_DAY7 }
    const noCash = forecastOf(good(day7({ ...base, cash: BLANK }), danaExampleSession).session)
    expect(noCash.usableTotal).toEqual({ kind: 'unavailable', missing: [{ reason: 'cashAmountMissing' }] })
    expect(noCash.days.every((d) => d.combined.kind === 'unavailable')).toBe(true)
    const noCardAmount = forecastOf(
      good(day7({ ...base, card: { text: '', choice: 'unknown' } }), danaExampleSession).session,
    )
    expect(noCardAmount.usableTotal).toEqual({ kind: 'unavailable', missing: [{ reason: 'cardAmountMissing' }] })
    const none = good(day7({ ...base, card: { text: '', choice: 'noCard' } }), danaExampleSession).session
    expect(none.snapshot?.card).toEqual({ amount: { kind: 'notApplicable' }, access: 'unknown' })
    const result = forecastOf(none)
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 3200 })
    expect(result.days.every((d) => d.card.kind === 'none')).toBe(true)
  })

  test('S7 an amount that cannot be read', () => {
    const base = { past: [C3_PAID, C4_PAID], paid: BOTH_DAY7 }
    for (const [text, key] of [
      ['-1', 'negative'],
      ['1.234', 'tooManyDecimals'],
      ['abc', 'notANumber'],
      ['1000000', 'tooLarge'],
    ] as const) {
      const errors = bad(day7({ ...base, cash: money(text) }), danaExampleSession)
      expect(errors).toEqual([{ field: 'cash', message: parseMessage(key) }])
    }
  })

  test('S8 the day: before the last count, none, no date, and a same-day count not confirmed', () => {
    const before = 'That day is before my last count, Day 7, Mon Dec 7. Choose that day or a later one.'
    expect(bad(draft({ day: typed('2026-12-06') }), danaDay7EndSession)).toEqual([{ field: 'day', message: before }])
    expect(bad(draft({ day: NONE }), danaDay7EndSession)).toEqual([
      { field: 'day', message: 'Choose the day I counted this money.' },
    ])
    expect(bad(draft({ day: typed('') }), danaDay7EndSession)).toEqual([{ field: 'day', message: 'Enter the date.' }])
    expect(bad(draft({ day: day(7), paid: BOTH_DAY7 }), danaDay7EndSession)).toEqual([
      { field: 'replace', message: 'Tick the box to replace my count from Day 7, Mon Dec 7, or choose another day.' },
    ])
  })

  test('S9 a day after the plan end', () => {
    expect(bad(draft({ day: typed('2026-12-15'), extend: false }), danaExampleSession)).toEqual([
      {
        field: 'extend',
        message: 'This day is after the plan ends. Choose Yes to extend the plan, or start a new plan.',
      },
    ])
    const reaching = submitUpdate(
      draft({ day: typed('2026-12-15'), extend: true, extendEnd: '2026-12-21' }),
      danaExampleSession,
    )
    expect(reaching.ok).toBe(true)
  })

  test('S10 a second count on the same day gives the same state', () => {
    const same = day7({ past: [], replace: true })
    const done = good(same, danaDay7EndSession)
    expect(done.commands).toEqual([
      {
        type: 'updateFromToday',
        asOf: '2026-12-07',
        snapshot: { time: null, cash: known(3200), card: { amount: known(3800), access: 'available' } },
        withdrawals: [],
        past: [],
      },
    ])
    expect(done.session).toEqual(danaDay7EndSession)
    expect(bad({ ...same, replace: false }, danaDay7EndSession).map((e) => e.field)).toEqual(['replace'])
  })

  test('S11 an unticked stored mark is removed', () => {
    const done = good(day7({ past: [], replace: true, paid: [] }), danaDay7EndSession)
    expect(done.commands).toEqual([
      expect.objectContaining({ type: 'updateFromToday' }),
      { type: 'unmarkPaid', costId: 'c1', on: '2026-12-07' },
      { type: 'unmarkPaid', costId: 'c2', on: '2026-12-07' },
    ])
    const result = forecastOf(done.session)
    expect(result.days[0]?.combined).toEqual({ kind: 'complete', cents: 6000 })
    expect(result.endBalance).toEqual({ kind: 'complete', cents: -1000 })
  })

  test('S12 a withdrawal dated the day of the count', () => {
    const base = draft({ day: day(1), replace: true, cash: money('140'), card: money('38'), cardAccess: 'available' })
    expect(bad(base, danaPreWithdrawalSession)).toEqual([
      { field: 'w:w5:reflected', message: 'Say whether the balances already include this withdrawal.' },
    ])
    const yes = good(setSameDayAnswer(base, 'w5', true), danaPreWithdrawalSession).session
    expect(yes.withdrawals[0]?.reflected).toBe(true)
    const yesResult = forecastOf(yes)
    expect(yesResult.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
    expect(yesResult.days[0]?.combined).toEqual({ kind: 'complete', cents: 15300 })
    const no = good(
      setSameDayAnswer({ ...base, cash: money('40'), card: money('140') }, 'w5', false),
      danaPreWithdrawalSession,
    ).session
    expect(no.withdrawals[0]?.reflected).toBe(false)
    const noResult = forecastOf(no)
    expect(noResult.usableTotal).toEqual({ kind: 'complete', cents: 18000 })
    expect(noResult.days[0]?.combined).toEqual({ kind: 'complete', cents: 15300 })
  })

  test('S13 not included needs a card that can be used', () => {
    const base = draft({
      day: day(1),
      replace: true,
      cash: money('140'),
      card: money('38'),
      sameDay: [{ id: 'w5', reflected: false }],
    })
    const noCard = 'A withdrawal needs a card. The card line says No card.'
    const notUsable = 'A withdrawal needs a card that can be used. Card access is not marked Available.'
    expect(
      bad({ ...base, card: { text: '', choice: 'noCard' }, cardAccess: 'available' }, danaPreWithdrawalSession),
    ).toEqual([{ field: 'w:w5:reflected', message: noCard }])
    expect(bad({ ...base, cardAccess: 'unavailable' }, danaPreWithdrawalSession)).toEqual([
      { field: 'w:w5:reflected', message: notUsable },
    ])
    expect(bad({ ...base, cardAccess: null }, danaPreWithdrawalSession)).toEqual([
      { field: 'w:w5:reflected', message: notUsable },
    ])
  })

  test('S14 a later withdrawal the new card line stops counting', () => {
    const session = withW6()
    const base = draft({ day: day(2), cash: money('30'), card: { text: '', choice: 'noCard' } })
    expect(bad(base, session)).toEqual([{ field: 'w:w6:keep', message: 'Choose what to do with this withdrawal.' }])
    const kept = good(setFutureAnswer(base, 'w6', true), session).session
    expect(kept.withdrawals.some((w) => w.id === 'w6')).toBe(true)
    const keptResult = forecastOf(kept)
    expect(keptResult.withdrawalsNotApplied).toEqual(['w6'])
    expect(keptResult.usableTotal).toEqual({ kind: 'complete', cents: 3000 })
    const removed = good(setFutureAnswer(base, 'w6', false), session)
    expect(removed.commands.at(-1)).toEqual({ type: 'removeWithdrawal', id: 'w6' })
    expect(removed.session.withdrawals.some((w) => w.id === 'w6')).toBe(false)
    const unusable = good(
      setFutureAnswer({ ...base, card: money('20'), cardAccess: 'unavailable' }, 'w6', false),
      session,
    )
    expect(unusable.commands.at(-1)).toEqual({ type: 'removeWithdrawal', id: 'w6' })
    expect(forecastOf(unusable.session).usableTotal).toEqual({ kind: 'complete', cents: 3000 })
  })

  test('S15 the answers to a past cost', () => {
    const base = { cash: money('32'), card: money('38'), cardAccess: 'available' as CardAccess, paid: BOTH_DAY7 }
    const run = (past: PastDraft[]) => good(draft({ day: day(7), ...base, past }), danaExampleSession)
    const a = run([C3_PAID])
    expect(a.commands[0]).toEqual(
      expect.objectContaining({ past: [{ costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } }] }),
    )
    const aResult = forecastOf(a.session)
    expect(figures(aResult)).toEqual([7000, 6000, 5000, 4000, 3000, 2000, 1000, 0])
    for (const d of aResult.days)
      expect(d.combined.kind === 'partial' && d.combined.missing).toEqual([
        { reason: 'pastCostUnanswered', costId: 'c4' },
      ])
    const b = run([C3_PAID, { ...C4_PAID, choice: 'stillOwed' }])
    expect(b.commands[0]).toEqual(
      expect.objectContaining({
        past: [
          { costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } },
          { costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: null } },
        ],
      }),
    )
    const bResult = forecastOf(b.session)
    expect(figures(bResult)).toEqual([1000, 0, -1000, -2000, -3000, -4000, -5000, -6000])
    expect(bResult.firstShortDay).toEqual({ day: 9, date: '2026-12-09', cents: -1000 })
    expect(allComplete(bResult)).toBe(true)
    const c = run([C3_PAID, C4_OWED_DAY10])
    expect(c.commands[0]).toEqual(
      expect.objectContaining({
        past: expect.arrayContaining([
          { costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: '2026-12-10' } },
        ]),
      }),
    )
    const cResult = forecastOf(c.session)
    expect(figures(cResult)).toEqual([7000, 6000, 5000, -2000, -3000, -4000, -5000, -6000])
    expect(cResult.firstShortDay?.day).toBe(10)
    const d = run([C3_PAID, { ...C4_OWED_DAY10, on: typed('2026-12-20') }])
    expect(d.commands[0]).toEqual(
      expect.objectContaining({
        past: expect.arrayContaining([
          { costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: '2026-12-20' } },
        ]),
      }),
    )
    const dResult = forecastOf(d.session)
    expect(figures(dResult)).toEqual([7000, 6000, 5000, 4000, 3000, 2000, 1000, 0])
    expect(dResult.owedLater).toEqual([{ costId: 'c4', on: '2026-12-20', amount: known(6000) }])
    const e = run([C3_PAID, { ...C4_PAID, choice: 'drop' }])
    expect(e.session.costs.map((cost) => cost.id)).toEqual(['c1', 'c2', 'c3'])
    expect(e.session.nextId).toBe(5)
    expect(figures(forecastOf(e.session))).toEqual([7000, 6000, 5000, 4000, 3000, 2000, 1000, 0])
    const f = run([{ ...C3_PAID, choice: 'drop' }, C4_PAID])
    expect(f.session.costs.some((cost) => cost.id === 'c3')).toBe(false)
    expect(f.session.costs.find((cost) => cost.id === 'c4')?.paid).toEqual(['2026-12-05'])
  })

  test('S16 the day a still-owed cost counts', () => {
    const owed = (on: DayDraft): UpdateDraft =>
      draft({
        day: day(7),
        past: [{ key: 'c4-2026-12-05', choice: 'stillOwed', counts: 'otherDay', on }],
      })
    const field = 'p:c4-2026-12-05:on'
    expect(bad(owed(NONE), danaExampleSession)).toEqual([{ field, message: 'Choose the day it counts.' }])
    expect(bad(owed(typed('')), danaExampleSession)).toEqual([{ field, message: 'Enter the date.' }])
    expect(bad(owed(typed('2026-12-06')), danaExampleSession)).toEqual([
      { field, message: 'That day is before the day of this count. Choose that day or a later one.' },
    ])
    const done = good(owed(day(7)), danaExampleSession)
    expect(done.commands[0]).toEqual(
      expect.objectContaining({
        past: [{ costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: '2026-12-07' } }],
      }),
    )
  })

  test('S17 the time of the count', () => {
    const first = good(sameDayWith('  09:30  '), danaDay7EndSession)
    expect(first.commands[0]).toEqual(
      expect.objectContaining({ snapshot: expect.objectContaining({ time: '  09:30  ' }) }),
    )
    expect(first.session.snapshot?.time).toBe('09:30')
    const twenty = '12345678901234567890'
    expect(good(sameDayWith(twenty), danaDay7EndSession).session.snapshot?.time).toBe(twenty)
    const spaces = good(sameDayWith('   '), danaDay7EndSession)
    expect(spaces.commands[0]).toEqual(expect.objectContaining({ snapshot: expect.objectContaining({ time: null }) }))
    expect(bad(sameDayWith(`${twenty}1`), danaDay7EndSession)).toEqual([
      { field: 'time', message: 'Keep the time to 20 characters or fewer.' },
    ])
  })
})

describe('M: messages and words', () => {
  test('M1 errors come in page order', () => {
    const long = 'x'.repeat(21)
    expect(bad(draft({ day: NONE, time: long }), danaExampleSession).map((e) => e.field)).toEqual(['day', 'time'])
    expect(
      bad(
        draft({ day: day(7), replace: false, time: long, cash: money('abc'), card: money('-1') }),
        danaDay7EndSession,
      ).map((e) => e.field),
    ).toEqual(['replace', 'time', 'cash', 'card'])
  })

  test('M2 a rejection becomes one message beside one field', () => {
    const command = good(day7({ past: [], replace: true }), danaDay7EndSession).commands[0]
    if (command === undefined) throw new Error('no command')
    const at = (rejection: Rejection) => updateRejectionError(rejection, command, danaExampleSession)
    expect(at({ kind: 'asOfOutsidePlan' })).toEqual({
      field: 'day',
      message: updateMessages.afterEnd('Day 180, Sat May 29, 2027'),
    })
    expect(at({ kind: 'asOfBeforePrevious' })).toEqual({
      field: 'day',
      message: 'That day is before my last count, Day 1, Tue Dec 1. Choose that day or a later one.',
    })
    expect(at({ kind: 'dateInvalid', field: 'asOf' })).toEqual({ field: 'day', message: 'Enter a real date.' })
    expect(at({ kind: 'timeTooLong' })).toEqual({ field: 'time', message: 'Keep the time to 20 characters or fewer.' })
    expect(at({ kind: 'amountInvalid', field: 'cash' })).toEqual({
      field: 'cash',
      message: 'Enter an amount from $0 to $999,999.99.',
    })
    expect(at({ kind: 'amountInvalid', field: 'card' })).toEqual({
      field: 'card',
      message: 'Enter an amount from $0 to $999,999.99.',
    })
    const generic = 'This could not be saved. Check this part and try again.'
    expect(at({ kind: 'reflectedNotAnswered' })).toEqual({ field: 'day', message: generic })
    expect(
      updateRejectionError({ kind: 'planAlreadyLong' }, { type: 'extendPlan', lengthDays: 21 }, danaExampleSession),
    ).toEqual({
      field: 'extend',
      message: generic,
    })
    expect(
      updateRejectionError(
        { kind: 'notAnOccurrence' },
        { type: 'markPaid', costId: 'c1', on: TODAY },
        danaExampleSession,
      ),
    ).toEqual({ field: 'paid', message: generic })
    expect(
      updateRejectionError({ kind: 'unknownWithdrawal' }, { type: 'removeWithdrawal', id: 'w6' }, danaExampleSession),
    ).toEqual({ field: 'w:w6:keep', message: generic })
  })

  test('M3 the summary', () => {
    expect(errorSummary(1)).toBe('1 thing to fix. Nothing was saved yet.')
    expect(errorSummary(3)).toBe('3 things to fix. Nothing was saved yet.')
  })

  test('a session with no plan or no count is refused', () => {
    expect(() => updateRows(draft(), emptySession)).toThrow(/^update-form: /)
    expect(() => submitUpdate(draft(), emptySession)).toThrow(/^update-form: /)
    expect(() => workingSession(draft(), { ...emptySession, plan: { start: '2026-12-01', lengthDays: 14 } })).toThrow(
      /^update-form: /,
    )
    const rows = updateRows(draft({ day: day(7), extend: true, extendEnd: '2026-12-21' }), danaExampleSession)
    expect(rows.plan.lengthDays).toBe(21)
    expect(workingSession(draft({ extend: true, extendEnd: '2026-12-21' }), danaExampleSession)).not.toBe(
      danaExampleSession,
    )
  })

  test('G1 no fixed string trips the banned phrases or promises anything', () => {
    const [d, amount, label] = ['Day 7, Mon Dec 7', '$60', 'Family contribution']
    const texts: string[] = []
    for (const value of Object.values(updateWords)) {
      if (typeof value === 'string') texts.push(value)
      else texts.push(value(d ?? '', amount ?? '', label ?? ''))
    }
    for (const value of Object.values(updateMessages)) {
      if (typeof value === 'string') texts.push(value)
      else texts.push(value(d ?? ''))
    }
    texts.push(MESSAGE_GENERIC, MESSAGE_RANGE)
    expect(texts.length).toBeGreaterThan(60)
    for (const text of texts) {
      expect(text).not.toBe('')
      expect(findBannedPhrases(text)).toEqual([])
      expect(text).not.toMatch(/\b(safe|covered|savings|forgiven)\b/i)
      expect(text).not.toMatch(/\b(you must pay|acknowledge)\b/i)
    }
  })
})

// Rows EU1 to EU8 of ticket 47: extend the plan to a date. Expected values are the ticket's literals.
const tenDay: Session = {
  ...danaExampleSession,
  plan: { start: '2026-12-01', lengthDays: 10 },
  planLengthUnsure: false,
  costs: [],
  withdrawals: [],
  timingRequests: [],
  actionRecords: [],
  income: null,
}
const thirty: Session = { ...tenDay, plan: { start: '2026-12-01', lengthDays: 30 } }
const one80: Session = { ...tenDay, plan: { start: '2026-12-01', lengthDays: 180 } }
const at = (d: Partial<UpdateDraft>, session: Session) =>
  bad(draft({ cash: money('10'), card: money('0'), cardAccess: 'available', ...d }), session)

describe('extend my plan to a date', () => {
  test('EU1 Day 17 of a 14 day plan, Yes, Dec 21 gives the session the old extension gave', () => {
    const d = draft({
      day: typed('2026-12-17'),
      cash: money('10'),
      card: money('0'),
      cardAccess: 'available',
      extend: true,
      extendEnd: '2026-12-21',
    })
    const done = good(d, danaExampleSession)
    expect(done.commands[0]).toEqual({ type: 'extendPlan', lengthDays: 21 })
    expect(done.session.plan).toEqual({ start: '2026-12-01', lengthDays: 21 })
  })

  test('EU2 a 10 day plan, Day 12: the extension must reach the day of the count', () => {
    const rows = updateRows(draft({ day: typed('2026-12-12') }), tenDay)
    expect(rows.storedState).toBe('afterEndCanExtend')
    expect(at({ day: typed('2026-12-12'), extend: true, extendEnd: '2026-12-11' }, tenDay)).toEqual([
      { field: 'extendEnd', message: 'The plan must reach the day of this count. Choose Sat Dec 12, 2026 or later.' },
    ])
    expect(
      submitUpdate(
        draft({
          day: typed('2026-12-12'),
          cash: money('10'),
          card: money('0'),
          cardAccess: 'available',
          extend: true,
          extendEnd: '2026-12-12',
        }),
        tenDay,
      ).ok,
    ).toBe(true)
  })

  test('EU3 a 180 day plan, Day 181: no extension reaches it', () => {
    const rows = updateRows(draft({ day: typed('2027-05-30') }), one80)
    expect(rows.state).toBe('afterEnd')
    expect(at({ day: typed('2027-05-30') }, one80)).toEqual([
      {
        field: 'day',
        message:
          'This day is after the plan ends, and a plan can run only up to Day 180, Sat May 29, 2027. Start a new plan.',
      },
    ])
  })

  test('EU4 an end after Day 180', () => {
    expect(at({ day: day(7), extend: true, extendEnd: '2027-05-30' }, danaExampleSession)).toEqual([
      {
        field: 'extendEnd',
        message: 'A plan can run up to Day 180, Sat May 29, 2027. Choose that day or an earlier one.',
      },
    ])
  })

  test('EU5 no date, and a date that is not after the end', () => {
    expect(at({ day: day(7), extend: true, extendEnd: '' }, danaExampleSession)).toEqual([
      { field: 'extendEnd', message: 'Choose the day I want my plan to end.' },
    ])
    expect(at({ day: day(7), extend: true, extendEnd: '2026-12-14' }, danaExampleSession)).toEqual([
      { field: 'extendEnd', message: 'Choose a day after Day 14, Mon Dec 14.' },
    ])
  })

  test('EU6 a 30 day plan extended to Dec 31 plus 29 days', () => {
    const d = draft({
      day: typed('2026-12-03'),
      cash: money('10'),
      card: money('0'),
      cardAccess: 'available',
      extend: true,
      extendEnd: '2027-01-29',
    })
    const done = good(d, thirty)
    expect(done.session.plan).toEqual({ start: '2026-12-01', lengthDays: 60 })
    expect(updateWords.addedLine('30', 'Day 31, Thu Dec 31', 'Day 60, Fri Jan 29')).toBe(
      'This adds 30 days, Day 31, Thu Dec 31 to Day 60, Fri Jan 29.',
    )
    expect(updateWords.addedLine('1', 'Day 11, Fri Dec 11', 'Day 11, Fri Dec 11')).toBe(
      'This adds 1 day, Day 11, Fri Dec 11.',
    )
  })

  test('EU7 No keeps the plan and the stored session', () => {
    const d = draft({
      day: day(3),
      cash: money('10'),
      card: money('0'),
      cardAccess: 'available',
      extend: false,
      extendEnd: '2027-01-29',
    })
    const done = good(d, thirty)
    expect(done.commands.some((c) => c.type === 'extendPlan')).toBe(false)
    expect(done.session.plan).toEqual({ start: '2026-12-01', lengthDays: 30 })
  })

  test('EU8 a 180 day plan has no extension to offer', () => {
    expect(updateWords.planLine('Day 1, Tue Dec 1', 'Day 14, Mon Dec 14')).toBe(
      'Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14. The end date stays the same unless I extend the plan.',
    )
    expect(updateWords.planLineLongest('Day 1, Tue Dec 1', 'Day 180, Sat May 29')).toBe(
      'Plan: Day 1, Tue Dec 1 to Day 180, Sat May 29. This plan is already 180 days long, the longest a plan can be.',
    )
  })
})

const food = (permitted: 'bank' | 'cash'): Command => ({
  type: 'addCost',
  cost: {
    label: 'Food',
    amount: known(1000),
    schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    permitted,
    assigned: 'unassigned',
    kind: 'everyday',
    issuer: 'notApplicable',
  },
})
const counted = (amountCents: number, on = true) => ({ amount: known(amountCents), counted: on })
const withBank = (bank: NonNullable<Session['snapshot']>['bank'], permitted: 'bank' | 'cash' = 'bank'): Session => {
  let session: Session = emptySession
  const commands: Command[] = [
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: known(4000),
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
        ...(bank === undefined ? {} : { bank }),
      },
    },
    food(permitted),
  ]
  for (const command of commands) {
    const done = apply(session, command)
    if (!done.ok) throw new Error(`rejected ${done.rejection.kind}`)
    session = done.session
  }
  return session
}
const text = (value: string): MoneyDraft => money(value)
const upd = (over: Partial<UpdateDraft> = {}): UpdateDraft =>
  draft({
    day: day(3),
    cash: money('40'),
    card: { text: '', choice: 'noCard' },
    past: [],
    ...over,
  })
const accept = (d: UpdateDraft, session: Session): Session => {
  const result = submitUpdate(d, session)
  if (!result.ok) throw new Error('rejected: ' + JSON.stringify(result.errors))
  return result.session
}
const forecastOfSession = (session: Session) => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no input')
  return forecast(input)
}
const checkingNote = "Enter the checking amount, or choose I don't know."

describe('bank accounts on an update (ticket 46)', () => {
  test('KU1 a new checking amount replaces the old balance', () => {
    const stored = withBank({ checking: counted(20000) })
    const next = accept(
      upd({
        past: [],
        bank: { ...blankBank(), checking: { amount: text('150'), counted: true } },
      }),
      stored,
    )
    expect(next.snapshot?.bank).toEqual({ checking: counted(15000) })
    expect(JSON.stringify(next.snapshot)).not.toContain('20000')
  })

  test('KU2 a stored account left blank is an error beside it, and nothing is saved', () => {
    const stored = withBank({ checking: counted(20000) })
    const result = submitUpdate(upd(), stored)
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toEqual([{ field: 'bank:checking', message: checkingNote }])
    expect(updateMessages.bankNeedsAmount('savings')).toBe("Enter the savings amount, or choose I don't know.")
    const both = withBank({ checking: counted(20000), savings: counted(500, false) })
    const two = submitUpdate(upd(), both)
    if (two.ok) throw new Error('accepted')
    expect(two.errors.map((e) => e.field)).toEqual(['bank:checking', 'bank:savings'])
  })

  test('KU2 I do not know answers a stored account', () => {
    const stored = withBank({ checking: counted(20000) })
    const next = accept(
      upd({ bank: { ...blankBank(), checking: { amount: { text: '', choice: 'unknown' }, counted: true } } }),
      stored,
    )
    expect(next.snapshot?.bank).toEqual({ checking: { amount: { kind: 'unknown' }, counted: true } })
  })

  test('KU3 a new account that was not in the last count is optional', () => {
    const stored = withBank(undefined)
    const next = accept(upd({ bank: { ...blankBank(), savings: { amount: text('300'), counted: false } } }), stored)
    expect(next.snapshot?.bank).toEqual({ savings: counted(30000, false) })
  })

  test('KU4 nothing typed and none stored: no bank key', () => {
    const next = accept(upd(), withBank(undefined))
    expect('bank' in (next.snapshot ?? {})).toBe(false)
  })

  test('KU5 I do not know on a counted account makes the picture partial', () => {
    const next = accept(
      upd({ bank: { ...blankBank(), checking: { amount: { text: '', choice: 'unknown' }, counted: true } } }),
      withBank(undefined),
    )
    const result = forecastOfSession(next)
    expect(result.usableTotal.kind).toBe('partial')
    if (result.usableTotal.kind !== 'partial') throw new Error('not partial')
    expect(result.usableTotal.missing.map((m) => describeMissing(m, () => ''))).toEqual(['the checking amount'])
  })

  test('KU5 the tick on with no amount and no stored account is the Enter message', () => {
    const result = submitUpdate(
      upd({ bank: { ...blankBank(), savings: { amount: text(''), counted: true } } }),
      withBank(undefined),
    )
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toEqual([
      { field: 'bank:savings', message: "Enter an amount for this account, or choose I don't know." },
    ])
  })

  test('KU6 a later update starts the bank pocket from the new count and pays the bank cost from it', () => {
    const stored = withBank({ checking: counted(20000) })
    const next = accept(
      upd({ day: day(3), bank: { ...blankBank(), checking: { amount: text('50'), counted: true } } }),
      stored,
    )
    const result = forecastOfSession(next)
    expect(result.days.find((d) => d.day === 3)?.bank).toEqual({ kind: 'complete', cents: 4000 })
    expect(result.days.find((d) => d.day === 14)?.bank).toEqual({ kind: 'complete', cents: -7000 })
    expect(result.pocketShortfall).toEqual({ pocket: 'bank', day: 8, date: '2026-12-08', cents: -1000 })
  })

  test('KU2 a wrong amount beside a stored account says the amount message, once', () => {
    const stored = withBank({ checking: counted(20000) })
    const result = submitUpdate(
      upd({ bank: { ...blankBank(), checking: { amount: text('abc'), counted: true } } }),
      stored,
    )
    if (result.ok) throw new Error('accepted')
    expect(result.errors).toEqual([{ field: 'bank:checking', message: parseMessage('notANumber') }])
  })
})

const PLAN14 = { start: '2026-12-01', lengthDays: 14 } as const
const unemploymentWeekly: IncomeExpectation = {
  amount: { kind: 'known', cents: 8000 },
  expectedOn: { kind: 'known', date: '2026-12-04' },
  usableOn: { kind: 'known', date: '2026-12-05' },
  method: 'payCard',
  confirmed: 'unknown',
  source: 'unemployment',
  repeats: 'weekly',
}
const jobOnce: IncomeExpectation = {
  amount: { kind: 'known', cents: 20000 },
  expectedOn: { kind: 'known', date: '2026-12-10' },
  usableOn: { kind: 'known', date: '2026-12-12' },
  method: 'check',
  confirmed: 'yes',
}

describe('ticket 54: Update from today and every income', () => {
  test('IU1 one line for each income, and the line for none', () => {
    const two = { ...danaExampleSession, income: jobOnce, moreIncome: [unemploymentWeekly] }
    expect(payLinesOf(two, PLAN14)).toEqual([
      'Expected pay, not counted: Day: Day 10, Thu Dec 10; Amount: $200; Usable day: Day 12, Sat Dec 12; Method: Check; Confirmed: Yes',
      "Expected pay, not counted: Day: Day 4, Fri Dec 4; Amount: $80; Usable day: Day 5, Sat Dec 5; Method: Pay card; Confirmed: I don't know; How often: Every week; Kind: Unemployment",
    ])
    expect(payLinesOf({ ...danaExampleSession, income: null }, PLAN14)).toEqual(['No expected pay is recorded.'])
    expect(payLinesOf(danaExampleSession, PLAN14)).toEqual([
      "Expected pay, not counted: Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No",
    ])
  })

  test('IU2 an update keeps every income as it is', () => {
    const set = apply(danaExampleSession, { type: 'setIncomes', incomes: [jobOnce, unemploymentWeekly, jobOnce] })
    if (!set.ok) throw new Error('not stored')
    const stored = set.session
    const next = accept(upd({ day: day(3) }), stored)
    expect(incomesOf(next)).toEqual(incomesOf(stored))
  })
})
