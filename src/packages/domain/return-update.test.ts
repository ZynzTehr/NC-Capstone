// Unit suite return-update: rows E, U, C, W, P, D, N, A and F of ticket 26. Expected values are literals from the PRD or worked by hand in the ticket.
import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import {
  danaAgreed37Session,
  danaAsked37Session,
  danaDay7EndSession,
  danaDay7MidSession,
  danaDrafted20Session,
  danaExampleSession,
  danaPreWithdrawalSession,
  danaReturnDay7End,
  danaReturnDay7EndPaidMarks,
  danaReturnDay7Mid,
  danaAgreed37Delay21,
  reneeConfirmedSession,
  reneeReturnDay9End,
  reneeReturnDay9EndSession,
} from './fixtures'
import { forecast } from './forecast'
import { formatMoney } from './format-money'
import { onceOccurrences, pendingOccurrences, updateDayState, updateQuestions } from './return-update'
import { toReturnValues } from './return-values'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type {
  Amount,
  ApplyResult,
  CardAccess,
  Command,
  DatedCost,
  ForecastInput,
  ForecastResult,
  HardshipRequest,
  LocalDate,
  PastAnswer,
  PastAnswerInput,
  Rejection,
  Session,
  WithdrawalAnswer,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })

const ok = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const okResult = (session: Session, command: Command): Extract<ApplyResult, { ok: true }> => {
  const result = apply(session, command)
  if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
  return result
}
/** The rejection of a command, after checking that the session returned is the same object (row U5). */
const rejected = (session: Session, command: Command): Rejection => {
  const result = apply(session, command)
  if (result.ok) throw new Error('expected a rejection')
  expect(result.session).toBe(session)
  return result.rejection
}
const forecastOf = (session: Session): ForecastResult => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return forecast(input)
}
const cost = (session: Session, id: string): DatedCost => {
  const found = session.costs.find((c) => c.id === id)
  if (found === undefined) throw new Error('no cost ' + id)
  return found
}
const labelOf = (session: Session) => (id: string) => session.costs.find((c) => c.id === id)?.label ?? id
/** The combined figure of each day, in order. */
const figures = (result: ForecastResult): (number | null)[] =>
  result.days.map((d) => (d.combined.kind === 'complete' || d.combined.kind === 'partial' ? d.combined.cents : null))
const allComplete = (result: ForecastResult): boolean => result.days.every((d) => d.combined.kind === 'complete')
const everyDayMissing = (result: ForecastResult): unknown[] =>
  result.days.map((d) =>
    d.combined.kind === 'partial' || d.combined.kind === 'unavailable' ? d.combined.missing : null,
  )

const AC3: PastAnswerInput = { costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } }
const AC4 = (answer: PastAnswer): PastAnswerInput => ({ costId: 'c4', date: '2026-12-05', answer })
const PAID: PastAnswer = { kind: 'paid' }
const OWED_NOW: PastAnswer = { kind: 'stillOwed', on: null }
const owedOn = (on: LocalDate): PastAnswer => ({ kind: 'stillOwed', on })

type UpdateOver = {
  asOf?: LocalDate
  time?: string | null
  cash?: Amount
  card?: Amount
  access?: CardAccess | null
  withdrawals?: WithdrawalAnswer[]
}
/** UPD(asOf, cash, card, access, past). With no override it is UPD7. */
const UPD = (past: PastAnswerInput[], over: UpdateOver = {}): Command => ({
  type: 'updateFromToday',
  asOf: over.asOf ?? '2026-12-07',
  snapshot: {
    time: over.time === undefined ? null : over.time,
    cash: over.cash ?? known(3200),
    card: { amount: over.card ?? known(3800), access: over.access === undefined ? 'available' : over.access },
  },
  withdrawals: over.withdrawals ?? [],
  past,
})
const UPD7 = (past: PastAnswerInput[], over: UpdateOver = {}): Command => UPD(past, over)
const onDay1 = (over: UpdateOver) => UPD([], { asOf: '2026-12-01', ...over })
const PAID7: Command[] = [
  { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
  { type: 'markPaid', costId: 'c2', on: '2026-12-07' },
]
const answer = (costId: string, date: LocalDate, a: PastAnswer): Command => ({
  type: 'answerPast',
  costId,
  date,
  answer: a,
})
const DANA = danaExampleSession
const p2 = (): Session => ok(DANA, UPD7([AC3, AC4(PAID)]), ...PAID7)
const p3 = (): Session => ok(DANA, UPD7([AC3, AC4(OWED_NOW)]), ...PAID7)
const p13 = (): Session => ok(danaAgreed37Session, UPD7([AC3, AC4(OWED_NOW)]), ...PAID7)
const withLoose = (session: Session): Session =>
  ok(session, {
    type: 'addCost',
    cost: {
      label: 'Loose',
      amount: known(500),
      schedule: { kind: 'once', on: { kind: 'unknown' } },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'everyday',
      issuer: 'notApplicable',
    },
  })
const addOnce = (session: Session, label: string, amount: Amount, date: LocalDate): Session =>
  ok(session, {
    type: 'addCost',
    cost: {
      label,
      amount,
      schedule: { kind: 'once', on: { kind: 'known', date } },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'everyday',
      issuer: 'notApplicable',
    },
  })
const at = (r: ForecastResult, n: number) => r.days.find((d) => d.day === n)?.combined
const withCost = (input: ForecastInput, id: string, over: Partial<DatedCost>): ForecastInput => ({
  ...input,
  costs: input.costs.map((c) => (c.id === id ? { ...c, ...over } : c)),
})
const badEntry = (entry: { date: string; on: string }): ForecastInput =>
  withCost(danaReturnDay7EndPaidMarks, 'c4', { paid: [], stillOwed: [entry] })
const DAY7_TO_14_DOWN = [7000, 6000, 5000, 4000, 3000, 2000, 1000, 0]
const pending = (id: string): unknown => ({ reason: 'pastCostUnanswered', costId: id })

describe('return-update', () => {
  describe('the PRD figures (rows E)', () => {
    it('E1 Dana Day 7 end: $70 usable, only Days 8 to 14 subtracted, Day 14 end $0', () => {
      const session = ok(danaAgreed37Session, UPD7([AC3, AC4(PAID)]), ...PAID7)
      expect(session).toEqual(danaDay7EndSession)
      expect(toForecastInput(session)).toEqual(danaReturnDay7EndPaidMarks)
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 7000 })
      expect(result.asOfDay).toBe(7)
      expect(result.days).toHaveLength(8)
      expect(result.days.map((d) => d.day)).toEqual([7, 8, 9, 10, 11, 12, 13, 14])
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(allComplete(result)).toBe(true)
      expect(result.firstShortDay).toBeNull()
      expect(result.gapCents).toBe(0)
      expect(session.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
      expect(result.window.end).toBe('2026-12-14')
    })

    it('E2 Dana mid Day 7: $74 usable, food paid and bus unpaid', () => {
      const session = ok(danaAgreed37Session, UPD7([AC3, AC4(PAID)], { cash: known(3600) }), {
        type: 'markPaid',
        costId: 'c1',
        on: '2026-12-07',
      })
      expect(session).toEqual(danaDay7MidSession)
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 7400 })
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(allComplete(result)).toBe(true)
      const oracle = forecast(danaReturnDay7Mid)
      expect(result.usableTotal).toEqual(oracle.usableTotal)
      expect(result.days).toEqual(oracle.days)
      expect(result.endBalance).toEqual(oracle.endBalance)
      expect(result.gapCents).toEqual(oracle.gapCents)
      expect(result.firstShortDay).toEqual(oracle.firstShortDay)
      expect(result.owedLater).toEqual(oracle.owedLater)
      const fixture = forecastOf(danaDay7MidSession)
      expect(fixture.days).toEqual(oracle.days)
      expect(fixture.owedLater).toEqual(oracle.owedLater)
    })

    it('E3 the $37 on Day 15 is owed later and stays out of the Day 14 end', () => {
      const result = forecastOf(danaDay7EndSession)
      expect(result.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
      expect(result.days.at(-1)?.combined).toEqual({ kind: 'complete', cents: 0 })
      expect(danaDay7EndSession.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    })

    it('E4 extendPlan on the agreed $37 at Day 1: the $37 is applied once on Day 15', () => {
      const session = ok(danaAgreed37Session, { type: 'extendPlan', lengthDays: 21 })
      expect(session.plan).toEqual({ start: '2026-12-01', lengthDays: 21 })
      const result = forecastOf(session)
      expect(result.days.find((d) => d.day === 5)?.combined).toEqual({ kind: 'complete', cents: 9000 })
      expect(result.days.find((d) => d.day === 14)?.combined).toEqual({ kind: 'complete', cents: 0 })
      expect(result.firstShortDay).toEqual({ day: 15, date: '2026-12-15', cents: -4700 })
      expect(result.days.find((d) => d.day === 16)?.combined).toEqual({ kind: 'complete', cents: -5700 })
      expect(result.days.find((d) => d.day === 21)?.combined).toEqual({ kind: 'complete', cents: -10700 })
      expect(result.owedLater).toEqual([])
      expect(result.days).toEqual(forecast(danaAgreed37Delay21).days)

      const late = forecastOf(ok(danaDay7EndSession, { type: 'extendPlan', lengthDays: 21 }))
      expect(late.days).toHaveLength(15)
      expect(late.days.find((d) => d.day === 7)?.combined).toEqual({ kind: 'complete', cents: 7000 })
      expect(late.days.find((d) => d.day === 14)?.combined).toEqual({ kind: 'complete', cents: 0 })
      expect(late.firstShortDay).toEqual({ day: 15, date: '2026-12-15', cents: -4700 })
      expect(late.days.find((d) => d.day === 21)?.combined).toEqual({ kind: 'complete', cents: -10700 })
    })

    it('E5 reneeConfirmedSession to reneeReturnDay9EndSession through updateFromToday', () => {
      const updated = ok(
        reneeConfirmedSession,
        {
          type: 'updateFromToday',
          asOf: '2026-12-09',
          snapshot: { time: null, cash: known(4500), card: { amount: { kind: 'notApplicable' }, access: null } },
          withdrawals: [],
          past: [],
        },
        { type: 'markPaid', costId: 'c1', on: '2026-12-09' },
        { type: 'markPaid', costId: 'c2', on: '2026-12-09' },
      )
      expect(forecastOf(updated)).toEqual(forecastOf(reneeReturnDay9EndSession))
      expect(forecastOf(updated).days).toEqual(forecast(reneeReturnDay9End).days)
      expect(forecastOf(updated).endBalance).toEqual({ kind: 'complete', cents: -500 })
      expect(forecastOf(updated).firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
    })

    it('E6 an update on the day of the first count counts the $50 once', () => {
      const first = ok(
        emptySession,
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
        {
          type: 'setSnapshot',
          snapshot: { time: null, cash: known(0), card: { amount: known(5000), access: 'unavailable' } },
        },
      )
      const before = forecastOf(first)
      expect(before.usableTotal).toEqual({ kind: 'complete', cents: 0 })
      expect(before.days.every((d) => d.combined.kind === 'complete' && d.combined.cents === 0)).toBe(true)
      const after = forecastOf(
        ok(first, UPD([], { asOf: '2026-12-01', cash: known(5000), card: known(0), access: 'available' })),
      )
      expect(after.usableTotal).toEqual({ kind: 'complete', cents: 5000 })
      expect(after.days.every((d) => d.combined.kind === 'complete' && d.combined.cents === 5000)).toBe(true)
    })

    it('E7 the three return counts are literals', () => {
      expect(danaReturnDay7End.snapshot).toEqual({
        asOf: '2026-12-07',
        cash: { kind: 'known', cents: 3200 },
        card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
      })
      expect(danaReturnDay7Mid.snapshot).toEqual({
        asOf: '2026-12-07',
        cash: { kind: 'known', cents: 3600 },
        card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
      })
      expect(reneeReturnDay9End.snapshot).toEqual({
        asOf: '2026-12-09',
        cash: { kind: 'known', cents: 4500 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      })
      expect(danaDay7EndSession.snapshot).toEqual({
        asOf: '2026-12-07',
        time: null,
        cash: { kind: 'known', cents: 3200 },
        card: { amount: { kind: 'known', cents: 3800 }, access: 'available' },
      })
      expect(danaDay7MidSession.snapshot?.cash).toEqual({ kind: 'known', cents: 3600 })
    })
  })

  describe('the update command (rows U)', () => {
    it('U1 no plan, then no snapshot', () => {
      expect(rejected(emptySession, UPD7([]))).toEqual({ kind: 'noPlan' })
      const planOnly = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
      expect(rejected(planOnly, UPD7([]))).toEqual({ kind: 'noSnapshot' })
    })

    it('U2 a date that is not real', () => {
      expect(rejected(DANA, UPD7([], { asOf: '2026-02-30' }))).toEqual({ kind: 'dateInvalid', field: 'asOf' })
    })

    it('U3 outside the plan, before the previous count, and the same day again', () => {
      expect(rejected(DANA, UPD([], { asOf: '2026-12-15' }))).toEqual({ kind: 'asOfOutsidePlan' })
      expect(rejected(DANA, UPD([], { asOf: '2026-11-30' }))).toEqual({ kind: 'asOfOutsidePlan' })
      expect(rejected(danaDay7EndSession, UPD([], { asOf: '2026-12-06' }))).toEqual({ kind: 'asOfBeforePrevious' })
      const same = okResult(danaDay7EndSession, UPD([], { asOf: '2026-12-07' }))
      expect(same.session.snapshot?.asOf).toBe('2026-12-07')
    })

    it('U4 the checks run in the order written', () => {
      const long = '123456789012345678901'
      expect(rejected(DANA, UPD7([], { time: long }))).toEqual({ kind: 'timeTooLong' })
      expect(rejected(DANA, UPD7([], { cash: { kind: 'notApplicable' } }))).toEqual({
        kind: 'notApplicableNotAllowed',
        field: 'cash',
      })
      expect(rejected(DANA, UPD7([], { cash: known(-1) }))).toEqual({ kind: 'amountInvalid', field: 'cash' })
      expect(rejected(DANA, UPD7([], { card: known(1.5) }))).toEqual({ kind: 'amountInvalid', field: 'card' })
      expect(rejected(DANA, UPD7([], { time: long, cash: { kind: 'notApplicable' } }))).toEqual({
        kind: 'timeTooLong',
      })
    })

    it('U5 the time is trimmed, and an empty time is stored as null', () => {
      expect(ok(DANA, UPD7([AC3, AC4(PAID)], { time: '  9:30 am ' })).snapshot?.time).toBe('9:30 am')
      expect(ok(DANA, UPD7([AC3, AC4(PAID)], { time: '   ' })).snapshot?.time).toBeNull()
    })

    it('U6 an update changes the count and nothing else', () => {
      const result = okResult(DANA, UPD7([]))
      const { session } = result
      expect(result.createdId).toBeNull()
      expect(session.plan).toEqual(DANA.plan)
      expect(session.income).toEqual(DANA.income)
      expect(session.timingRequests).toEqual(DANA.timingRequests)
      expect(session.hardshipRequest).toEqual(DANA.hardshipRequest)
      expect(session.actionRecords).toEqual(DANA.actionRecords)
      expect(session.dayOneLocked).toBe(DANA.dayOneLocked)
      expect(session.nextId).toBe(DANA.nextId)
      expect(session.snapshot?.asOf).toBe('2026-12-07')
      const locked = ok(DANA, { type: 'lockDayOne' }, UPD7([]))
      expect(locked.dayOneLocked).toBe(true)
    })

    it('U7 an update never extends the plan', () => {
      const late = UPD([], { asOf: '2026-12-16' })
      expect(rejected(DANA, late)).toEqual({ kind: 'asOfOutsidePlan' })
      expect(DANA.plan?.lengthDays).toBe(14)
      const session = ok(DANA, { type: 'extendPlan', lengthDays: 21 }, late)
      const result = forecastOf(session)
      expect(result.asOfDay).toBe(16)
      expect(result.window.end).toBe('2026-12-21')
    })

    it('U8 the time is stored and never enters a figure', () => {
      const timed = ok(DANA, UPD7([AC3, AC4(PAID)], { time: '9:30 am' }), ...PAID7)
      const untimed = ok(DANA, UPD7([AC3, AC4(PAID)], { time: null }), ...PAID7)
      expect(timed.snapshot?.time).toBe('9:30 am')
      expect(forecastOf(timed)).toEqual(forecastOf(untimed))
    })

    it('U9 an unknown cost rejects the whole update', () => {
      const bad: PastAnswerInput = { costId: 'c99', date: '2026-12-01', answer: PAID }
      expect(rejected(DANA, UPD7([AC3, bad]))).toEqual({ kind: 'unknownCost' })
    })

    it('U10 the checks run in the order written', () => {
      const bad: PastAnswerInput = { costId: 'c99', date: '2026-12-01', answer: PAID }
      expect(rejected(DANA, UPD([bad], { asOf: '2026-12-15' }))).toEqual({ kind: 'asOfOutsidePlan' })
    })
  })

  describe('card access (rows C)', () => {
    const answered = [AC3, AC4(PAID)]
    it('C1 an access of null is stored as unknown and the card is left out', () => {
      const session = ok(DANA, UPD7(answered, { access: null }), ...PAID7)
      expect(session.snapshot?.card.access).toBe('unknown')
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({
        kind: 'partial',
        cents: 3200,
        missing: [{ reason: 'cardAccessUnconfirmed' }],
      })
      const last = result.days.at(-1)
      if (last === undefined) throw new Error('no day')
      expect(formatMoney(last.combined, labelOf(session)).lines).toEqual([
        'does not include: card money, access not confirmed',
      ])
    })

    it('C2 unavailable access is stored and the card ledger says so on every day', () => {
      const session = ok(DANA, UPD7(answered, { access: 'unavailable' }), ...PAID7)
      expect(session.snapshot?.card.access).toBe('unavailable')
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 3200 })
      for (const d of result.days)
        expect(d.card).toEqual({ kind: 'unavailable', missing: [{ reason: 'cardAccessUnavailable' }] })
    })

    it('C3 an earlier answer is not carried forward', () => {
      const earlier = ok(DANA, {
        type: 'setSnapshot',
        snapshot: { time: null, cash: known(14000), card: { amount: known(3800), access: 'unavailable' } },
      })
      const session = ok(earlier, UPD7(answered, { access: 'available', cash: known(3200) }), ...PAID7)
      expect(session.snapshot?.card.access).toBe('available')
      expect(forecastOf(session).usableTotal).toEqual({ kind: 'complete', cents: 7000 })
    })

    it('C4 no card is stored with an unknown access', () => {
      const session = ok(DANA, UPD7(answered, { card: { kind: 'notApplicable' }, access: 'available' }), ...PAID7)
      expect(session.snapshot?.card).toEqual({ amount: { kind: 'notApplicable' }, access: 'unknown' })
      const result = forecastOf(session)
      expect(result.days.every((d) => d.card.kind === 'none')).toBe(true)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 3200 })
    })

    it('C5 an unknown or not entered card amount is accepted and leaves the total without a figure', () => {
      for (const card of [{ kind: 'unknown' }, { kind: 'notEntered' }] as const) {
        const session = ok(DANA, UPD7(answered, { card, access: 'available' }), ...PAID7)
        expect(forecastOf(session).usableTotal).toEqual({
          kind: 'unavailable',
          missing: [{ reason: 'cardAmountMissing' }],
        })
      }
    })

    it('C6 an unknown cash amount is accepted and never becomes zero', () => {
      const session = ok(DANA, UPD7(answered, { cash: { kind: 'unknown' } }), ...PAID7)
      expect(session.snapshot?.cash).toEqual({ kind: 'unknown' })
      expect(session.snapshot?.card).toEqual({ amount: known(3800), access: 'available' })
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'unavailable', missing: [{ reason: 'cashAmountMissing' }] })
      expect(result.days.every((d) => d.combined.kind === 'unavailable')).toBe(true)
    })
  })

  describe('withdrawals (rows W)', () => {
    const PRE = danaPreWithdrawalSession
    const w2 = (): Session =>
      ok(PRE, onDay1({ cash: known(14000), card: known(3800), withdrawals: [{ id: 'w5', reflected: true }] }))

    it('W1 a withdrawal dated on the count day must be answered', () => {
      expect(rejected(PRE, onDay1({ cash: known(14000), card: known(3800) }))).toEqual({
        kind: 'reflectedNotAnswered',
      })
    })

    it('W2 reflected: the $102 is not debited again', () => {
      const session = w2()
      expect(session.withdrawals.find((w) => w.id === 'w5')?.reflected).toBe(true)
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
      expect(result.days.find((d) => d.day === 1)?.combined).toEqual({ kind: 'complete', cents: 15300 })
      expect(result.days.find((d) => d.day === 7)?.combined).toEqual({ kind: 'complete', cents: 3300 })
      expect(result.days.find((d) => d.day === 14)?.combined).toEqual({ kind: 'complete', cents: -3700 })
      expect(result.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    })

    it('W3 not reflected: the withdrawal still applies', () => {
      const session = ok(
        PRE,
        onDay1({ cash: known(4000), card: known(14000), withdrawals: [{ id: 'w5', reflected: false }] }),
      )
      expect(session.withdrawals.find((w) => w.id === 'w5')?.reflected).toBe(false)
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 18000 })
      expect(result.days.find((d) => d.day === 1)?.combined).toEqual({ kind: 'complete', cents: 15300 })
      expect(result.days.find((d) => d.day === 14)?.combined).toEqual({ kind: 'complete', cents: -3700 })
    })

    it('W4 not reflected needs a usable card', () => {
      const answers: WithdrawalAnswer[] = [{ id: 'w5', reflected: false }]
      expect(rejected(PRE, onDay1({ card: { kind: 'notApplicable' }, withdrawals: answers }))).toEqual({
        kind: 'withdrawalNoCard',
      })
      expect(rejected(PRE, onDay1({ access: null, withdrawals: answers }))).toEqual({
        kind: 'withdrawalCardNotUsable',
      })
      expect(rejected(PRE, onDay1({ access: 'unavailable', withdrawals: answers }))).toEqual({
        kind: 'withdrawalCardNotUsable',
      })
    })

    it('W5 a same-day withdrawal is asked every time', () => {
      const again = onDay1({ cash: known(14000), card: known(3800) })
      expect(rejected(w2(), again)).toEqual({ kind: 'reflectedNotAnswered' })
      const answered = onDay1({ cash: known(14000), card: known(3800), withdrawals: [{ id: 'w5', reflected: true }] })
      expect(okResult(w2(), answered).session.withdrawals[0]?.reflected).toBe(true)
    })

    it('W6 a withdrawal before the count becomes reflected and one after it is unchanged', () => {
      const added = ok(
        DANA,
        {
          type: 'addWithdrawal',
          withdrawal: { on: '2026-12-03', cashReceived: 4000, fee: known(200), reflected: null },
        },
        {
          type: 'addWithdrawal',
          withdrawal: { on: '2026-12-10', cashReceived: 2000, fee: known(100), reflected: null },
        },
      )
      const session = ok(added, UPD7([AC3, AC4(PAID)]))
      expect(session.withdrawals.find((w) => w.id === 'w5')?.reflected).toBe(true)
      expect(session.withdrawals.find((w) => w.id === 'w6')?.reflected).toBe(false)
    })

    it('W7 an answer for a withdrawal on another day, an unknown one, and a repeated one', () => {
      const added = ok(
        DANA,
        {
          type: 'addWithdrawal',
          withdrawal: { on: '2026-12-03', cashReceived: 4000, fee: known(200), reflected: null },
        },
        {
          type: 'addWithdrawal',
          withdrawal: { on: '2026-12-10', cashReceived: 2000, fee: known(100), reflected: null },
        },
      )
      expect(rejected(added, UPD7([AC3, AC4(PAID)], { withdrawals: [{ id: 'w6', reflected: true }] }))).toEqual({
        kind: 'reflectedFixedByDate',
      })
      expect(rejected(added, UPD7([AC3, AC4(PAID)], { withdrawals: [{ id: 'w99', reflected: true }] }))).toEqual({
        kind: 'unknownWithdrawal',
      })
      expect(
        rejected(
          danaPreWithdrawalSession,
          onDay1({
            cash: known(14000),
            card: known(3800),
            withdrawals: [
              { id: 'w5', reflected: true },
              { id: 'w5', reflected: true },
            ],
          }),
        ),
      ).toEqual({ kind: 'answerRepeated' })
    })
  })

  describe('past one-time costs (rows P)', () => {
    it('P1 an unanswered past cost leaves every day partial and the total unchanged', () => {
      const session = ok(DANA, UPD7([]), ...PAID7)
      expect(session.costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4'])
      expect(cost(session, 'c3')).toEqual(cost(DANA, 'c3'))
      expect(cost(session, 'c4')).toEqual(cost(DANA, 'c4'))
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 7000 })
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      for (const d of result.days) {
        expect(d.combined.kind).toBe('partial')
        if (d.combined.kind === 'partial') expect(d.combined.missing).toEqual([pending('c3'), pending('c4')])
      }
      const day7 = result.days[0]
      expect(day7?.cash).toEqual({
        kind: 'partial',
        cents: 3200,
        missing: [{ reason: 'costUnassigned', costId: 'c3' }, pending('c4')],
      })
      expect(day7?.card).toEqual({
        kind: 'partial',
        cents: 3800,
        missing: [{ reason: 'costUnassigned', costId: 'c3' }],
      })
      expect(result.unresolved).toEqual([
        { costId: 'c1', why: 'unassigned' },
        { costId: 'c3', why: 'unassigned' },
      ])
      const last = result.days.at(-1)
      if (last === undefined) throw new Error('no day')
      expect(formatMoney(last.combined, labelOf(session))).toEqual({
        figure: '$0',
        lines: [
          'does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed',
        ],
      })
    })

    it('P2 both past costs paid: every day complete', () => {
      const session = p2()
      expect(cost(session, 'c3').paid).toEqual(['2026-12-01'])
      expect(cost(session, 'c4').paid).toEqual(['2026-12-05'])
      expect('stillOwed' in cost(session, 'c3')).toBe(false)
      expect('stillOwed' in cost(session, 'c4')).toBe(false)
      const result = forecastOf(session)
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(allComplete(result)).toBe(true)
      expect(result.unresolved).toEqual([{ costId: 'c1', why: 'unassigned' }])
    })

    it('P3 still owed on the count day: the $60 counts on Day 7', () => {
      const session = p3()
      expect(cost(session, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
      expect(cost(session, 'c4').paid).toEqual([])
      const result = forecastOf(session)
      expect(figures(result)).toEqual([1000, 0, -1000, -2000, -3000, -4000, -5000, -6000])
      expect(allComplete(result)).toBe(true)
      expect(result.firstShortDay).toEqual({ day: 9, date: '2026-12-09', cents: -1000 })
      expect(result.gapCents).toBe(6000)
      expect(result.owedLater).toEqual([])
    })

    it('P4 still owed on Day 10', () => {
      const session = ok(DANA, UPD7([AC3, AC4(owedOn('2026-12-10'))]), ...PAID7)
      const result = forecastOf(session)
      expect(figures(result)).toEqual([7000, 6000, 5000, -2000, -3000, -4000, -5000, -6000])
      expect(result.firstShortDay).toEqual({ day: 10, date: '2026-12-10', cents: -2000 })
      expect(result.gapCents).toBe(6000)
    })

    it('P5 still owed after the plan end is owed later', () => {
      const session = ok(DANA, UPD7([AC3, AC4(owedOn('2026-12-20'))]), ...PAID7)
      const result = forecastOf(session)
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(allComplete(result)).toBe(true)
      expect(result.owedLater).toEqual([{ costId: 'c4', on: '2026-12-20', amount: known(6000) }])
      expect(result.gapCents).toBe(0)
    })

    it('P6 drop removes the cost and creates no id', () => {
      const session = ok(DANA, UPD7([AC3, AC4({ kind: 'drop' })]), ...PAID7)
      expect(session.costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c3'])
      expect(session.nextId).toBe(5)
      const result = forecastOf(session)
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(allComplete(result)).toBe(true)
      expect(result.owedLater).toEqual([])
    })

    it('P7 a later answer replaces an earlier one', () => {
      const first = ok(p3(), answer('c4', '2026-12-05', PAID))
      expect(cost(first, 'c4').paid).toEqual(['2026-12-05'])
      expect('stillOwed' in cost(first, 'c4')).toBe(false)
      const second = ok(first, answer('c4', '2026-12-05', owedOn('2026-12-11')))
      expect(cost(second, 'c4').paid).toEqual([])
      expect(cost(second, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-11' }])
      const result = forecastOf(second)
      expect(figures(result)).toEqual([7000, 6000, 5000, 4000, -3000, -4000, -5000, -6000])
      expect(result.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -3000 })
      const twice = ok(second, answer('c4', '2026-12-05', owedOn('2026-12-11')))
      expect(twice).toEqual(second)
      const paidTwice = ok(first, answer('c4', '2026-12-05', PAID))
      expect(paidTwice).toEqual(first)
    })

    it('P8 markPaid clears a carry', () => {
      const second = ok(p3(), answer('c4', '2026-12-05', owedOn('2026-12-11')))
      const paid = ok(second, { type: 'markPaid', costId: 'c4', on: '2026-12-05' })
      expect(cost(paid, 'c4').paid).toEqual(['2026-12-05'])
      expect('stillOwed' in cost(paid, 'c4')).toBe(false)
    })

    it('P9 an answer for something that is not a past one-time occurrence', () => {
      const session = p2()
      expect(rejected(session, answer('c1', '2026-12-05', PAID))).toEqual({ kind: 'notPastOccurrence' })
      expect(rejected(session, answer('c4', '2026-12-06', PAID))).toEqual({ kind: 'notPastOccurrence' })
      expect(rejected(session, answer('c99', '2026-12-05', PAID))).toEqual({ kind: 'unknownCost' })
      expect(rejected(session, answer('c4', '2026-02-30', PAID))).toEqual({ kind: 'dateInvalid', field: 'on' })
      const loose = withLoose(session)
      expect(cost(loose, 'c5').label).toBe('Loose')
      expect(rejected(loose, answer('c5', '2026-12-05', PAID))).toEqual({ kind: 'notPastOccurrence' })
      expect(rejected(DANA, answer('c4', '2026-12-05', PAID))).toEqual({ kind: 'notPastOccurrence' })
    })

    it('P10 the day a past cost is still owed on', () => {
      const session = ok(DANA, UPD7([]), ...PAID7)
      expect(rejected(session, answer('c4', '2026-12-05', owedOn('2026-12-06')))).toEqual({
        kind: 'stillOwedBeforeCount',
      })
      expect(rejected(session, answer('c4', '2026-12-05', owedOn('2026-13-01')))).toEqual({
        kind: 'dateInvalid',
        field: 'on',
      })
      expect(okResult(session, answer('c4', '2026-12-05', owedOn('2026-12-07'))).session.costs[3]?.stillOwed).toEqual([
        { date: '2026-12-05', on: '2026-12-07' },
      ])
    })

    it('P11 drop is refused for a cost that has a timing request', () => {
      for (const start of [danaAgreed37Session, danaDrafted20Session]) {
        expect(rejected(start, UPD7([AC3, AC4({ kind: 'drop' })]))).toEqual({ kind: 'dropNotAllowed' })
        expect(ok(start, UPD7([AC3, AC4(PAID)])).costs.find((c) => c.id === 'c4')?.paid).toEqual(['2026-12-05'])
        expect(ok(start, UPD7([AC3, AC4(OWED_NOW)])).costs.find((c) => c.id === 'c4')?.stillOwed).toEqual([
          { date: '2026-12-05', on: '2026-12-07' },
        ])
      }
    })

    it('P11 a cost named by the hardship request cannot be dropped and keeps its entry through an edit', () => {
      const hardship: HardshipRequest = {
        costId: 'c4',
        proposed: known(1500),
        unknownTerms: [],
        reportedExtras: [],
        confirmed: null,
        status: 'asked',
      }
      const start: Session = { ...DANA, hardshipRequest: hardship }
      expect(rejected(start, UPD7([AC3, AC4({ kind: 'drop' })]))).toEqual({ kind: 'dropNotAllowed' })
      expect(updateQuestions(start, '2026-12-07').past.map((p) => [p.costId, p.dropAllowed])).toEqual([
        ['c3', true],
        ['c4', false],
      ])
      const owed = ok(start, UPD7([AC3, AC4(OWED_NOW)]))
      expect(cost(owed, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
      const c = cost(owed, 'c4')
      if (c.schedule.kind !== 'once') throw new Error('not once')
      expect(
        rejected(owed, {
          type: 'editCost',
          id: 'c4',
          cost: {
            label: 'Family gift',
            amount: c.amount,
            schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-06' } },
            permitted: c.permitted,
            assigned: c.assigned,
            kind: c.kind,
            issuer: c.issuer,
          },
        }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
      const edited = ok(owed, {
        type: 'editCost',
        id: 'c4',
        cost: {
          label: 'Family gift',
          amount: c.amount,
          schedule: c.schedule,
          permitted: c.permitted,
          assigned: c.assigned,
          kind: c.kind,
          issuer: c.issuer,
        },
      })
      expect(cost(edited, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
    })

    it('P11 reneeConfirmedSession cannot drop the card minimum at a later count', () => {
      const upd10: Command = {
        type: 'updateFromToday',
        asOf: '2026-12-10',
        snapshot: { time: null, cash: known(3500), card: { amount: { kind: 'notApplicable' }, access: null } },
        withdrawals: [],
        past: [{ costId: 'c2', date: '2026-12-09', answer: { kind: 'drop' } }],
      }
      expect(rejected(reneeConfirmedSession, upd10)).toEqual({ kind: 'dropNotAllowed' })
      expect(updateQuestions(reneeConfirmedSession, '2026-12-10').past).toEqual([
        { costId: 'c2', date: '2026-12-09', amount: known(4000), dropAllowed: false },
      ])
    })

    it('P12 two answers for one occurrence', () => {
      expect(rejected(DANA, UPD7([AC4(PAID), AC4(OWED_NOW)]))).toEqual({ kind: 'answerRepeated' })
    })

    it('P13 a $23 installment still owed counts on Day 7 and the $37 stays owed later', () => {
      const session = p13()
      expect(cost(session, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
      expect(session.timingRequests).toEqual(danaAgreed37Session.timingRequests)
      const result = forecastOf(session)
      expect(figures(result)).toEqual([4700, 3700, 2700, 1700, 700, -300, -1300, -2300])
      expect(allComplete(result)).toBe(true)
      expect(result.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -300 })
      expect(result.gapCents).toBe(2300)
      expect(result.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
    })

    it('P14 the unanswered $23 is flagged and the Day 15 installment is not asked about', () => {
      const session = ok(danaAgreed37Session, UPD7([AC3]), ...PAID7)
      const result = forecastOf(session)
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(everyDayMissing(result)).toEqual(result.days.map(() => [pending('c4')]))
      expect(result.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
      expect(updateQuestions(session, '2026-12-07').past.map((p) => p.date)).toEqual(['2026-12-05'])
    })

    it('P15 an asked request leaves the original $60 to count on Day 7', () => {
      const session = ok(danaAsked37Session, UPD7([AC3, AC4(OWED_NOW)]), ...PAID7)
      const result = forecastOf(session)
      expect(figures(result)).toEqual([1000, 0, -1000, -2000, -3000, -4000, -5000, -6000])
      expect(session.timingRequests).toEqual(danaAsked37Session.timingRequests)
    })

    it('P16 a carry whose day has passed is asked again at a later count', () => {
      const session = ok(
        p3(),
        UPD([], { asOf: '2026-12-09', cash: known(0), card: known(0) }),
        { type: 'markPaid', costId: 'c1', on: '2026-12-09' },
        { type: 'markPaid', costId: 'c2', on: '2026-12-09' },
      )
      const result = forecastOf(session)
      expect(result.usableTotal).toEqual({ kind: 'complete', cents: 0 })
      expect(figures(result)).toEqual([0, -1000, -2000, -3000, -4000, -5000])
      expect(everyDayMissing(result)).toEqual(result.days.map(() => [pending('c4')]))
      expect(updateQuestions(session, '2026-12-09').past).toEqual([
        { costId: 'c4', date: '2026-12-05', amount: known(6000), dropAllowed: true },
      ])
      const values = toReturnValues(session)
      const line = values?.costs.find((c) => c.label === 'Family contribution')
      expect(line).toBeDefined()
      expect(line !== undefined && 'stillOwed' in line).toBe(false)
    })

    it('P17 a past cost with an unknown amount', () => {
      const phone: Session = ok(DANA, {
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
      const withAnswer = (a: PastAnswer | null): Session =>
        ok(
          phone,
          UPD7([AC3, AC4(PAID), ...(a === null ? [] : [{ costId: 'c5', date: '2026-12-03', answer: a }])]),
          ...PAID7,
        )
      for (const a of [PAID, { kind: 'drop' } as const]) {
        const result = forecastOf(withAnswer(a))
        expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
        expect(allComplete(result)).toBe(true)
      }
      const owed = forecastOf(withAnswer(OWED_NOW))
      expect(figures(owed)).toEqual(DAY7_TO_14_DOWN)
      expect(everyDayMissing(owed)).toEqual(owed.days.map(() => [{ reason: 'costAmountMissing', costId: 'c5' }]))
      const last = owed.days.at(-1)
      if (last === undefined) throw new Error('no day')
      expect(formatMoney(last.combined, labelOf(phone)).lines).toEqual(['does not include: Phone, amount not known'])
      const none = forecastOf(withAnswer(null))
      expect(figures(none)).toEqual(DAY7_TO_14_DOWN)
      expect(everyDayMissing(none)).toEqual(none.days.map(() => [pending('c5')]))
    })

    it('P18 a cost dated between the plan start and the count is asked about like any other', () => {
      const session = addOnce(ok(DANA, UPD7([AC3, AC4(PAID)])), 'Fine', known(500), '2026-12-06')
      const result = forecastOf(session)
      expect(figures(result)).toEqual([6000, 5000, 4000, 3000, 2000, 1000, 0, -1000])
      expect(everyDayMissing(result)).toEqual(result.days.map(() => [pending('c5')]))
    })

    it('P19 changing the installments in effect clears paid and still owed', () => {
      const same = ok(danaAsked37Session, UPD7([AC3, AC4(OWED_NOW)]), {
        type: 'setTimingStatus',
        costId: 'c4',
        status: 'refused',
      })
      expect(cost(same, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
      const changed = ok(p13(), { type: 'setTimingStatus', costId: 'c4', status: 'refused' })
      expect('stillOwed' in cost(changed, 'c4')).toBe(false)
      expect(cost(changed, 'c4').paid).toEqual([])
      expect(updateQuestions(changed, '2026-12-07').past).toEqual([
        { costId: 'c4', date: '2026-12-05', amount: known(6000), dropAllowed: false },
      ])
    })

    it('P20 an older command cannot hide an unpaid past cost', () => {
      const session = ok(
        DANA,
        {
          type: 'replaceSnapshot',
          asOf: '2026-12-07',
          snapshot: { time: null, cash: known(3200), card: { amount: known(3800), access: 'available' } },
        },
        ...PAID7,
      )
      const result = forecastOf(session)
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(everyDayMissing(result)).toEqual(result.days.map(() => [pending('c3'), pending('c4')]))
    })

    it('P21 an edit keeps a carry only while its date is the cost date', () => {
      const edit = (session: Session, over: { label?: string; date?: string }): Command => {
        const c = cost(session, 'c4')
        if (c.schedule.kind !== 'once') throw new Error('not once')
        return {
          type: 'editCost',
          id: 'c4',
          cost: {
            label: over.label ?? c.label,
            amount: c.amount,
            schedule: {
              kind: 'once',
              on: over.date === undefined ? c.schedule.on : { kind: 'known', date: over.date },
            },
            permitted: c.permitted,
            assigned: c.assigned,
            kind: c.kind,
            issuer: c.issuer,
          },
        }
      }
      const session = p3()
      const renamed = ok(session, edit(session, { label: 'Family gift' }))
      expect(cost(renamed, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
      const moved = ok(session, edit(session, { date: '2026-12-06' }))
      expect('stillOwed' in cost(moved, 'c4')).toBe(false)
      const requested = p13()
      const renamedRequest = ok(requested, edit(requested, { label: 'Family gift' }))
      expect(cost(renamedRequest, 'c4').stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-07' }])
    })

    it('P22 answerPast needs a plan and a count', () => {
      expect(rejected(emptySession, answer('c4', '2026-12-05', PAID))).toEqual({ kind: 'noPlan' })
      const planOnly = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
      expect(rejected(planOnly, answer('c4', '2026-12-05', PAID))).toEqual({ kind: 'noSnapshot' })
    })

    it('P23 a cost with no date is never asked about', () => {
      const session = ok(withLoose(DANA), UPD7([AC3, AC4(PAID)]), ...PAID7)
      expect(updateQuestions(session, '2026-12-07').past.map((p) => p.costId)).toEqual([])
      const result = forecastOf(session)
      expect(result.unscheduled).toEqual([{ costId: 'c5', amount: known(500) }])
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(everyDayMissing(result)).toEqual(result.days.map(() => [{ reason: 'costDateMissing', costId: 'c5' }]))
      const last = result.days.at(-1)
      if (last === undefined) throw new Error('no day')
      expect(formatMoney(last.combined, labelOf(session)).lines).toEqual(['does not include: Loose, no date'])
    })
  })

  describe('the day and the plan (rows D)', () => {
    it('D1 extendPlan lengthens the plan and changes nothing else', () => {
      const result = okResult(DANA, { type: 'extendPlan', lengthDays: 21 })
      expect(result.createdId).toBeNull()
      expect(result.session).toEqual({ ...DANA, plan: { start: '2026-12-01', lengthDays: 21 } })
      const locked = ok(DANA, { type: 'lockDayOne' }, { type: 'extendPlan', lengthDays: 21 })
      expect(locked.plan).toEqual({ start: '2026-12-01', lengthDays: 21 })
      expect(locked.dayOneLocked).toBe(true)
    })

    it('D2 a 21 day plan, and no plan', () => {
      const long = ok(DANA, { type: 'extendPlan', lengthDays: 21 })
      expect(rejected(long, { type: 'extendPlan', lengthDays: 21 })).toEqual({ kind: 'planAlreadyLong' })
      expect(rejected(emptySession, { type: 'extendPlan', lengthDays: 21 })).toEqual({ kind: 'noPlan' })
    })

    it('D3 a daily cost with a fixed last day does not follow the extension', () => {
      const plain = forecastOf(ok(DANA, { type: 'extendPlan', lengthDays: 21 }))
      const withPass = forecastOf(
        ok(
          DANA,
          { type: 'extendPlan', lengthDays: 21 },
          {
            type: 'addCost',
            cost: {
              label: 'Pass',
              amount: known(200),
              schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-14' } },
              permitted: 'cash',
              assigned: 'cash',
              kind: 'everyday',
              issuer: 'notApplicable',
            },
          },
        ),
      )
      expect(at(withPass, 14)).toEqual({ kind: 'complete', cents: -6500 })
      expect(at(withPass, 15)).toEqual({ kind: 'complete', cents: -7500 })
      expect(at(withPass, 21)).toEqual({ kind: 'complete', cents: -13500 })
      expect(at(plain, 21)).toEqual({ kind: 'complete', cents: -10700 })
      expect(withPass.firstShortDay).toEqual({ day: 9, date: '2026-12-09', cents: -500 })
    })

    it('D4 the deferred installment is applied once, on its day', () => {
      expect(forecastOf(danaAgreed37Session).owedLater).toEqual([
        { costId: 'c4', on: '2026-12-15', amount: known(3700) },
      ])
      const after = forecastOf(ok(danaAgreed37Session, { type: 'extendPlan', lengthDays: 21 }))
      expect(after.owedLater).toEqual([])
      expect(after.days.find((d) => d.day === 15)?.combined).toEqual({ kind: 'complete', cents: -4700 })
      expect(after.days.find((d) => d.day === 16)?.combined).toEqual({ kind: 'complete', cents: -5700 })
    })

    it('D5 the four cases of an update date', () => {
      const plan14 = { start: '2026-12-01', lengthDays: 14 } as const
      const plan21 = { start: '2026-12-01', lengthDays: 21 } as const
      const state = (plan: typeof plan14 | typeof plan21, date: string) => updateDayState(plan, '2026-12-07', date)
      expect(state(plan14, '2026-12-07')).toBe('inside')
      expect(state(plan14, '2026-12-14')).toBe('inside')
      expect(state(plan14, '2026-12-06')).toBe('beforePrevious')
      expect(state(plan14, '2026-11-30')).toBe('beforePrevious')
      expect(state(plan14, '2026-12-15')).toBe('afterEndCanExtend')
      expect(state(plan14, '2026-12-21')).toBe('afterEndCanExtend')
      expect(state(plan14, '2026-12-22')).toBe('afterEndCanExtend')
      expect(state(plan14, '2027-05-29')).toBe('afterEndCanExtend')
      expect(state(plan14, '2027-05-30')).toBe('afterEnd')
      expect(state(plan21, '2026-12-21')).toBe('inside')
      expect(state(plan21, '2026-12-22')).toBe('afterEndCanExtend')
      expect(state(plan21, '2027-05-30')).toBe('afterEnd')
      expect(() => state(plan14, '2026-02-30')).toThrow(RangeError)
    })

    it('D6 an update on the plan end day', () => {
      const session = ok(DANA, UPD([AC3, AC4(PAID)], { asOf: '2026-12-14', cash: known(0), card: known(0) }))
      const result = forecastOf(session)
      expect(result.asOfDay).toBe(14)
      expect(result.days).toHaveLength(1)
      expect(figures(result)).toEqual([-1000])
      expect(result.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -1000 })
      expect(result.gapCents).toBe(1000)
      const marked = ok(
        session,
        { type: 'markPaid', costId: 'c1', on: '2026-12-14' },
        { type: 'markPaid', costId: 'c2', on: '2026-12-14' },
      )
      const after = forecastOf(marked)
      expect(figures(after)).toEqual([0])
      expect(after.firstShortDay).toBeNull()
      expect(marked.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    })
  })

  describe('no income in the usable total (row N1)', () => {
    it('N1 only a count changes a stored count', () => {
      const pass = (over: Partial<Extract<Command, { type: 'addCost' }>['cost']> = {}) => ({
        label: 'Pass',
        amount: known(200),
        schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-14' } } as const,
        permitted: 'cash' as const,
        assigned: 'cash' as const,
        kind: 'everyday' as const,
        issuer: 'notApplicable' as const,
        ...over,
      })
      const list: Command[] = [
        { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
        {
          type: 'setIncome',
          income: {
            amount: known(5000),
            expectedOn: { kind: 'known', date: '2026-12-02' },
            usableOn: { kind: 'known', date: '2026-12-02' },
            method: 'cash',
            confirmed: 'yes',
          },
        },
        { type: 'clearIncome' },
        { type: 'addCost', cost: pass() },
        { type: 'editCost', id: 'c5', cost: pass({ label: 'Day pass' }) },
        { type: 'assignCost', id: 'c1', assigned: 'cash' },
        { type: 'markPaid', costId: 'c1', on: '2026-12-02' },
        { type: 'unmarkPaid', costId: 'c1', on: '2026-12-02' },
        {
          type: 'addWithdrawal',
          withdrawal: { on: '2026-12-03', cashReceived: 4000, fee: known(200), reflected: null },
        },
        {
          type: 'editWithdrawal',
          id: 'w6',
          withdrawal: { on: '2026-12-03', cashReceived: 4000, fee: known(300), reflected: null },
        },
        {
          type: 'addWithdrawal',
          withdrawal: { on: '2026-12-01', cashReceived: 1000, fee: known(0), reflected: true },
        },
        { type: 'setWithdrawalReflected', id: 'w7', reflected: true },
        { type: 'removeWithdrawal', id: 'w6' },
        { type: 'removeCost', id: 'c5' },
        {
          type: 'addTimingRequest',
          costId: 'c4',
          proposed: [
            { on: '2026-12-05', cents: 4000 },
            { on: '2026-12-15', cents: 2000 },
          ],
        },
        { type: 'setTimingStatus', costId: 'c4', status: 'asked' },
        {
          type: 'setTimingAgreedInPart',
          costId: 'c4',
          agreed: [
            { on: '2026-12-05', cents: 4000 },
            { on: '2026-12-15', cents: 2000 },
          ],
        },
        { type: 'removeTimingRequest', costId: 'c4' },
        {
          type: 'addCost',
          cost: {
            label: 'Card minimum',
            amount: known(4000),
            schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
            permitted: 'cash',
            assigned: 'cash',
            kind: 'currentCardMinimum',
            issuer: 'original',
          },
        },
        { type: 'extendPlan', lengthDays: 21 },
      ]
      let session = DANA
      const withoutPay = toForecastInput(DANA)
      list.forEach((command, index) => {
        const before = toForecastInput(session)
        session = okResult(session, command).session
        expect(session.snapshot?.cash).toEqual(DANA.snapshot?.cash)
        expect(session.snapshot?.card).toEqual(DANA.snapshot?.card)
        expect(forecastOf(session).usableTotal).toEqual({ kind: 'complete', cents: 17800 })
        // Ticket 64: the income reaches the input only as the payment it counts, and not the usable total, and clearing it removes it.
        if (index === 1) {
          expect(toForecastInput(session)).toEqual({
            ...before,
            pay: [{ on: '2026-12-02', cents: 5000, pocket: 'cash' }],
          })
        }
        if (index === 2) expect(toForecastInput(session)).toEqual(withoutPay)
      })
      expect(session.costs.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c8'])
      expect(rejected(session, answer('c4', '2026-12-05', PAID))).toEqual({ kind: 'notPastOccurrence' })
    })

    it('N1 commands 20 to 23 (hardship commands) never change the snapshot or usable total', () => {
      const withCard = okResult(DANA, {
        type: 'addCost',
        cost: {
          label: 'Card minimum',
          amount: known(4000),
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      })
      const costId = withCard.createdId!
      const confirmed = {
        confirmedOn: { kind: 'known', date: '2026-12-02' } as const,
        from: '2026-12-09',
        through: { kind: 'known', date: '2026-12-09' } as const,
        payment: 1500,
      }
      const list: Command[] = [
        {
          type: 'addHardshipRequest',
          costId,
          terms: { proposed: known(1500), unknownTerms: [], reportedExtras: [], confirmed: null },
        },
        {
          type: 'editHardshipRequest',
          terms: { proposed: known(1500), unknownTerms: ['fees'], reportedExtras: [], confirmed },
        },
        { type: 'setHardshipStatus', status: 'confirmedEffective' },
        { type: 'removeHardshipRequest' },
      ]
      let session = withCard.session
      for (const command of list) {
        session = okResult(session, command).session
        expect(session.snapshot?.cash).toEqual(DANA.snapshot?.cash)
        expect(session.snapshot?.card).toEqual(DANA.snapshot?.card)
        expect(forecastOf(session).usableTotal).toEqual({ kind: 'complete', cents: 17800 })
      }
    })
  })

  describe('the questions a screen asks (rows A)', () => {
    it('A1 Dana at Day 7', () => {
      expect(updateQuestions(DANA, '2026-12-07')).toEqual({
        past: [
          { costId: 'c3', date: '2026-12-01', amount: known(1500), dropAllowed: true },
          { costId: 'c4', date: '2026-12-05', amount: known(6000), dropAllowed: true },
        ],
        today: [
          { costId: 'c1', date: '2026-12-07', paid: false },
          { costId: 'c2', date: '2026-12-07', paid: false },
        ],
        sameDayWithdrawals: [],
      })
    })

    it('A2 a past installment of a cost with a request cannot be dropped', () => {
      expect(updateQuestions(danaAgreed37Session, '2026-12-07').past).toEqual([
        { costId: 'c3', date: '2026-12-01', amount: known(1500), dropAllowed: true },
        { costId: 'c4', date: '2026-12-05', amount: known(2300), dropAllowed: false },
      ])
    })

    it('A3 nothing is asked when everything is answered', () => {
      expect(updateQuestions(danaDay7EndSession, '2026-12-07').past).toEqual([])
      expect(updateQuestions(danaDay7EndSession, '2026-12-07').today).toEqual([
        { costId: 'c1', date: '2026-12-07', paid: true },
        { costId: 'c2', date: '2026-12-07', paid: true },
      ])
      expect(updateQuestions(p3(), '2026-12-07').past).toEqual([])
    })

    it('A4 the withdrawals dated on the count day', () => {
      expect(updateQuestions(danaPreWithdrawalSession, '2026-12-01').sameDayWithdrawals).toEqual(['w5'])
      expect(updateQuestions(danaPreWithdrawalSession, '2026-12-02').sameDayWithdrawals).toEqual([])
    })

    it('A5 no plan, a bad date, and a date outside the plan', () => {
      expect(updateQuestions(emptySession, '2026-12-07')).toEqual({ past: [], today: [], sameDayWithdrawals: [] })
      expect(() => updateQuestions(DANA, '2026-02-30')).toThrow(RangeError)
      const outside = updateQuestions(danaAgreed37Session, '2026-12-15')
      expect(outside.today).toEqual([{ costId: 'c4', date: '2026-12-15', paid: false }])
      expect(outside.past.map((p) => p.costId)).toEqual(['c3', 'c4'])
    })

    it('onceOccurrences and pendingOccurrences give the same list the forecast uses', () => {
      expect(onceOccurrences(danaAgreed37Session.costs, [])).toEqual([
        { costId: 'c3', date: '2026-12-01', amount: known(1500) },
        { costId: 'c4', date: '2026-12-05', amount: known(6000) },
      ])
      const installments = [
        {
          costId: 'c4',
          installments: [
            { on: '2026-12-05', cents: 2300 },
            { on: '2026-12-15', cents: 3700 },
          ],
        },
      ]
      expect(onceOccurrences(danaAgreed37Session.costs, installments).map((o) => [o.costId, o.date, o.amount])).toEqual(
        [
          ['c3', '2026-12-01', known(1500)],
          ['c4', '2026-12-05', known(2300)],
          ['c4', '2026-12-15', known(3700)],
        ],
      )
      expect(pendingOccurrences(danaAgreed37Session.costs, installments, '2026-12-07').map((o) => o.date)).toEqual([
        '2026-12-01',
        '2026-12-05',
      ])
      expect(pendingOccurrences(p3().costs, [], '2026-12-07')).toEqual([])
    })
  })

  describe('the forecast rules on plain data (rows F)', () => {
    it('F1 a paid mark wins over a still owed entry', () => {
      const input = withCost(danaReturnDay7EndPaidMarks, 'c4', {
        paid: ['2026-12-05'],
        stillOwed: [{ date: '2026-12-05', on: '2026-12-07' }],
      })
      expect(forecast(input)).toEqual(forecast(danaReturnDay7EndPaidMarks))
    })

    it('F2 an expired carry leaves the cost unanswered', () => {
      const session = p13()
      const input = toForecastInput(session)
      if (input === null) throw new Error('no input')
      const moved: ForecastInput = {
        ...input,
        snapshot: { asOf: '2026-12-09', cash: known(0), card: { amount: known(0), access: 'available' } },
        costs: input.costs.map((c) => (c.id === 'c1' || c.id === 'c2' ? { ...c, paid: [...c.paid, '2026-12-09'] } : c)),
      }
      const result = forecast(moved)
      expect(figures(result)).toEqual([0, -1000, -2000, -3000, -4000, -5000])
      expect(everyDayMissing(result)).toEqual(result.days.map(() => [pending('c4')]))
      expect(result.firstShortDay).toEqual({ day: 10, date: '2026-12-10', cents: -1000 })
      expect(result.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
    })

    it('F3 an entry for a date that is not before the count is ignored', () => {
      const fee: DatedCost = {
        id: 'c5',
        label: 'Fee',
        amount: known(500),
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
        paid: [],
        stillOwed: [{ date: '2026-12-09', on: '2026-12-12' }],
      }
      const result = forecast({ ...danaReturnDay7End, costs: [...danaReturnDay7End.costs, fee] })
      expect(figures(result)).toEqual([7000, 6000, 4500, 3500, 2500, 1500, 500, -500])
      expect(allComplete(result)).toBe(true)
    })

    it('F7 a still owed entry on a daily cost never carries a past day', () => {
      const input = withCost(danaReturnDay7EndPaidMarks, 'c2', {
        stillOwed: [{ date: '2026-12-03', on: '2026-12-08' }],
      })
      const result = forecast(input)
      expect(figures(result)).toEqual(DAY7_TO_14_DOWN)
      expect(allComplete(result)).toBe(true)
      expect(result).toEqual(forecast(danaReturnDay7EndPaidMarks))
    })

    it('F4 a daily cost dated before the count is never flagged', () => {
      const result = forecastOf(p2())
      expect(allComplete(result)).toBe(true)
      expect(everyDayMissing(result).every((m) => m === null)).toBe(true)
    })

    it('F5 a still owed entry with a date that is not real is a precondition failure', () => {
      expect(() => forecast(badEntry({ date: '2026-02-30', on: '2026-12-07' }))).toThrow(RangeError)
      expect(() => forecast(badEntry({ date: '2026-12-05', on: '2026-02-30' }))).toThrow(RangeError)
      expect(() => forecast(badEntry({ date: '2026-02-30', on: '2026-12-07' }))).toThrow(/^forecast: /)
    })

    it('F6 ticket 18 rows F3 and F4 (a reported hardship extra is never flagged as an unanswered past cost)', () => {
      const withPastExtra = ok(reneeReturnDay9EndSession, {
        type: 'editHardshipRequest',
        terms: {
          proposed: known(1500),
          unknownTerms: [],
          reportedExtras: [{ amount: known(500), on: { kind: 'known', date: '2026-12-08' } }],
          confirmed: {
            confirmedOn: { kind: 'known', date: '2026-12-02' },
            from: '2026-12-09',
            through: { kind: 'known', date: '2026-12-09' },
            payment: 1500,
          },
        },
      })
      expect(updateQuestions(withPastExtra, '2026-12-09').past).toEqual([])
      const res = forecastOf(withPastExtra)
      expect(allComplete(res)).toBe(true)
      expect(res.endBalance).toEqual({ kind: 'complete', cents: -500 })
    })
  })
})
