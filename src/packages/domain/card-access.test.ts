import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { danaExampleSession } from './fixtures'
import { forecast } from './forecast'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type {
  ActionRecord,
  Amount,
  CardAccess,
  Command,
  ForecastResult,
  Rejection,
  Session,
  SnapshotInput,
  WithdrawalInput,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const START = '2026-12-01'

const day = (result: ForecastResult, n: number) => {
  const found = result.days.find((d) => d.day === n)
  if (!found) throw new Error(`no day ${n}`)
  return found
}
const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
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
const snap = (
  cash: Amount,
  card: Amount,
  access: CardAccess = 'available',
  time: string | null = null,
): SnapshotInput => ({
  time,
  cash,
  card: { amount: card, access },
})
const planned = run(emptySession, { type: 'setPlan', start: START, lengthDays: 14 })
/** Base B: 14 day plan from 2026-12-01, cash $100, card $50 available. */
const baseB = run(planned, { type: 'setSnapshot', snapshot: snap(known(10000), known(5000)) })
const noCard = run(planned, { type: 'setSnapshot', snapshot: snap(known(10000), { kind: 'notApplicable' }, 'unknown') })
const withdrawal = (
  on: string,
  cashReceived: number,
  fee: Amount,
  reflected: boolean | null = null,
): WithdrawalInput => ({
  on,
  cashReceived,
  fee,
  reflected,
})
const add = (w: WithdrawalInput): Command => ({ type: 'addWithdrawal', withdrawal: w })
const replace = (asOf: string, snapshot: SnapshotInput): Command => ({ type: 'replaceSnapshot', asOf, snapshot })

describe('card access', () => {
  const c1 = run(planned, { type: 'setSnapshot', snapshot: snap(known(0), known(5000), 'unavailable') })

  it('C1 unusable card money never counts', () => {
    const r = forecastOf(c1)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 0 })
    for (const d of r.days) {
      expect(d.card).toEqual({ kind: 'unavailable', missing: [{ reason: 'cardAccessUnavailable' }] })
      expect(d.combined).toEqual({ kind: 'complete', cents: 0 })
    }
  })

  it('C2 an action record never reaches the input, and an income reaches it only as the payment it counts', () => {
    const record: ActionRecord = {
      id: 'a1',
      subject: 'cardBalanceReturn',
      routeId: null,
      channel: null,
      started: { reported: true, on: { kind: 'unknown' } },
      submitted: { reported: true, on: { kind: 'unknown' } },
      evidenceHeld: true,
      verificationRequested: { reported: false, on: { kind: 'unknown' } },
      response: { reported: false, on: { kind: 'unknown' } },
      issued: 'yes',
      usable: 'no',
      access: 'unavailable',
      note: null,
    }
    const more: Session = {
      ...c1,
      actionRecords: [record],
      income: {
        amount: known(5000),
        expectedOn: { kind: 'known', date: '2026-12-02' },
        usableOn: { kind: 'known', date: '2026-12-02' },
        method: 'cash',
        confirmed: 'yes',
      },
    }
    // Ticket 64: the action record never reaches the input; the income does, only as the payment it counts, and never
    // in the usable total.
    expect(toForecastInput(more)).toEqual({
      ...toForecastInput(c1),
      pay: [{ on: '2026-12-02', cents: 5000, pocket: 'cash' }],
    })
    expect(forecastOf(more).usableTotal).toEqual({ kind: 'complete', cents: 0 })
  })

  it('C3 new access with a new count counts the $50 once', () => {
    const s = run(c1, replace(START, snap(known(5000), known(0))))
    const r = forecastOf(s)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 5000 })
    expect(day(r, 1).combined).toEqual({ kind: 'complete', cents: 5000 })
  })

  it('C4 unconfirmed access is partial', () => {
    const s = run(planned, { type: 'setSnapshot', snapshot: snap(known(0), known(5000), 'unknown') })
    expect(forecastOf(s).usableTotal).toEqual({
      kind: 'partial',
      cents: 0,
      missing: [{ reason: 'cardAccessUnconfirmed' }],
    })
  })

  it('C5 each access value survives through the stored snapshot', () => {
    for (const access of ['unavailable', 'unknown', 'available'] as const) {
      const s = run(planned, { type: 'setSnapshot', snapshot: snap(known(0), known(5000), access) })
      expect(s.snapshot?.card.access).toBe(access)
    }
  })

  it('C6 replaceSnapshot takes access from the command', () => {
    const s = run(baseB, replace(START, snap(known(10000), known(5000), 'unknown')))
    expect(s.snapshot?.card.access).toBe('unknown')
  })

  it('C7 no card stores access unknown and a none ledger', () => {
    const s = run(baseB, replace(START, snap(known(10000), { kind: 'notApplicable' }, 'available')))
    expect(s.snapshot?.card.access).toBe('unknown')
    expect(day(forecastOf(s), 1).card).toEqual({ kind: 'none' })
  })
})

describe('withdrawals', () => {
  it('W1 the PRD withdrawal is a transfer', () => {
    const start = run(planned, { type: 'setSnapshot', snapshot: snap(known(4000), known(14000)) })
    const result = apply(start, add(withdrawal(START, 10000, known(200), false)))
    if (!result.ok) throw new Error('rejected')
    expect(result.createdId).toBe('w1')
    const r = forecastOf(result.session)
    expect(day(r, 1).cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(day(r, 1).card).toEqual({ kind: 'complete', cents: 3800 })
    expect(day(r, 1).combined).toEqual({ kind: 'complete', cents: 17800 })
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 18000 })
  })

  it('W2 a withdrawal on the count day needs an answer', () => {
    expect(rejected(baseB, add(withdrawal(START, 10000, known(200), null)))).toEqual({ kind: 'reflectedNotAnswered' })
  })

  it('W3 a reflected withdrawal applies nothing', () => {
    const s = run(baseB, add(withdrawal(START, 4000, known(200), true)))
    const d = day(forecastOf(s), 1)
    expect(d.cash).toEqual({ kind: 'complete', cents: 10000 })
    expect(d.card).toEqual({ kind: 'complete', cents: 5000 })
    expect(d.combined).toEqual({ kind: 'complete', cents: 15000 })
  })

  it('W4 a date before the plan is stored as reflected', () => {
    const s = run(baseB, add(withdrawal('2026-11-28', 4000, known(200), false)))
    expect(s.withdrawals[0]?.reflected).toBe(true)
    expect(forecastOf(s)).toEqual(forecastOf(baseB))
  })

  it('W5 after the plan end is rejected', () => {
    expect(rejected(baseB, add(withdrawal('2026-12-15', 4000, known(200))))).toEqual({
      kind: 'withdrawalAfterPlanEnd',
    })
  })

  it('W6 a later withdrawal is stored as not reflected and applies on its day', () => {
    const s = run(baseB, add(withdrawal('2026-12-03', 4000, known(200), true)))
    expect(s.withdrawals[0]?.reflected).toBe(false)
    const r = forecastOf(s)
    expect(day(r, 2).cash).toEqual({ kind: 'complete', cents: 10000 })
    expect(day(r, 2).card).toEqual({ kind: 'complete', cents: 5000 })
    expect(day(r, 3).cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(day(r, 3).card).toEqual({ kind: 'complete', cents: 800 })
    expect(day(r, 3).combined).toEqual({ kind: 'complete', cents: 14800 })
  })

  it('W7 no card', () => {
    expect(rejected(noCard, add(withdrawal('2026-12-03', 4000, known(200))))).toEqual({ kind: 'withdrawalNoCard' })
  })

  it('W8 a card that cannot be used', () => {
    for (const access of ['unavailable', 'unknown'] as const) {
      const s = run(planned, { type: 'setSnapshot', snapshot: snap(known(10000), known(5000), access) })
      expect(rejected(s, add(withdrawal('2026-12-03', 4000, known(200))))).toEqual({ kind: 'withdrawalCardNotUsable' })
    }
  })

  it('W9 a past withdrawal skips the card check', () => {
    const s = run(noCard, add(withdrawal('2026-11-28', 4000, known(200))))
    expect(s.withdrawals[0]?.reflected).toBe(true)
  })

  it('W10 the cash received must be a whole positive amount', () => {
    for (const cashReceived of [0, -10000, 1.5])
      expect(rejected(baseB, add(withdrawal('2026-12-02', cashReceived, known(200))))).toEqual({
        kind: 'amountInvalid',
        field: 'cashReceived',
      })
  })

  it('W11 the fee checks', () => {
    expect(rejected(baseB, add(withdrawal('2026-12-02', 4000, { kind: 'notApplicable' })))).toEqual({
      kind: 'notApplicableNotAllowed',
      field: 'fee',
    })
    expect(rejected(baseB, add(withdrawal('2026-12-02', 4000, known(-1))))).toEqual({
      kind: 'amountInvalid',
      field: 'fee',
    })
  })

  it('W12 a withdrawal larger than the card balance runs the card below zero', () => {
    const s = run(baseB, add(withdrawal('2026-12-02', 8000, known(200))))
    const r = forecastOf(s)
    expect(day(r, 2).cash).toEqual({ kind: 'complete', cents: 18000 })
    expect(day(r, 2).card).toEqual({ kind: 'complete', cents: -3200 })
    expect(day(r, 2).combined).toEqual({ kind: 'complete', cents: 14800 })
    expect(r.pocketShortfall).toEqual({ pocket: 'card', day: 2, date: '2026-12-02', cents: -3200 })
  })

  it('W13 two withdrawals on one day both apply', () => {
    const s = run(
      baseB,
      add(withdrawal('2026-12-02', 2000, known(100))),
      add(withdrawal('2026-12-02', 2000, known(100))),
    )
    const d = day(forecastOf(s), 2)
    expect(d.cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(d.card).toEqual({ kind: 'complete', cents: 800 })
    expect(d.combined).toEqual({ kind: 'complete', cents: 14800 })
  })

  it('W14 an unknown fee follows rule U12', () => {
    const s = run(baseB, add(withdrawal('2026-12-02', 4000, { kind: 'unknown' })))
    const r = forecastOf(s)
    const feeMissing = [{ reason: 'feeMissing', withdrawalId: 'w1' }] as const
    expect(day(r, 1).combined).toEqual({ kind: 'complete', cents: 15000 })
    expect(day(r, 1).cash).toEqual({ kind: 'complete', cents: 10000 })
    expect(day(r, 1).card).toEqual({ kind: 'complete', cents: 5000 })
    expect(day(r, 2).cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(day(r, 2).card).toEqual({ kind: 'partial', cents: 1000, missing: feeMissing })
    expect(day(r, 2).combined).toEqual({ kind: 'partial', cents: 15000, missing: feeMissing })
    expect(day(r, 14).combined).toEqual({ kind: 'partial', cents: 15000, missing: feeMissing })
  })

  it('W15 a snapshot that loses the card leaves the withdrawal unapplied', () => {
    const s = run(baseB, add(withdrawal('2026-12-03', 4000, known(200))), {
      type: 'setSnapshot',
      snapshot: snap(known(10000), { kind: 'notApplicable' }, 'available'),
    })
    const r = forecastOf(s)
    expect(r.withdrawalsNotApplied).toEqual(['w1'])
    expect(day(r, 3).cash).toEqual({ kind: 'complete', cents: 10000 })
    expect(day(r, 3).card).toEqual({ kind: 'none' })
  })

  it('W16 setting, editing and removing', () => {
    const s = run(
      baseB,
      add(withdrawal(START, 4000, known(200), false)),
      add(withdrawal('2026-12-03', 4000, known(200))),
    )
    const first = run(s, { type: 'setWithdrawalReflected', id: 'w1', reflected: true })
    expect(first.withdrawals[0]?.reflected).toBe(true)
    expect(rejected(s, { type: 'setWithdrawalReflected', id: 'w2', reflected: true })).toEqual({
      kind: 'reflectedFixedByDate',
    })
    const unknownId = { kind: 'unknownWithdrawal' }
    expect(
      rejected(s, { type: 'editWithdrawal', id: 'w99', withdrawal: withdrawal(START, 4000, known(200), true) }),
    ).toEqual(unknownId)
    expect(rejected(s, { type: 'removeWithdrawal', id: 'w99' })).toEqual(unknownId)
    expect(rejected(s, { type: 'setWithdrawalReflected', id: 'w99', reflected: true })).toEqual(unknownId)
    const edited = run(s, { type: 'editWithdrawal', id: 'w2', withdrawal: withdrawal('2026-12-04', 3000, known(100)) })
    expect(edited.withdrawals[1]).toEqual({
      id: 'w2',
      on: '2026-12-04',
      cashReceived: 3000,
      fee: known(100),
      reflected: false,
    })
    const removed = run(s, { type: 'removeWithdrawal', id: 'w1' })
    expect(removed.withdrawals.map((w) => w.id)).toEqual(['w2'])
    const lost = run(first, { type: 'setSnapshot', snapshot: snap(known(10000), { kind: 'notApplicable' }, 'unknown') })
    expect(rejected(lost, { type: 'setWithdrawalReflected', id: 'w1', reflected: false })).toEqual({
      kind: 'withdrawalNoCard',
    })
  })

  it('W17 an available card with an unknown amount still hands out cash', () => {
    const s = run(
      planned,
      { type: 'setSnapshot', snapshot: snap(known(10000), { kind: 'unknown' }) },
      add(withdrawal('2026-12-02', 4000, known(200))),
    )
    const r = forecastOf(s)
    const missing = [{ reason: 'cardAmountMissing' }] as const
    expect(day(r, 2).cash).toEqual({ kind: 'complete', cents: 14000 })
    expect(day(r, 2).card).toEqual({ kind: 'unavailable', missing })
    expect(day(r, 2).combined).toEqual({ kind: 'unavailable', missing })
    expect(r.withdrawalsNotApplied).toEqual([])
  })
})

describe('later snapshots', () => {
  it('S1 needs a plan and a snapshot', () => {
    expect(rejected(planned, replace(START, snap(known(1), known(1))))).toEqual({ kind: 'noSnapshot' })
    expect(rejected(emptySession, replace(START, snap(known(1), known(1))))).toEqual({ kind: 'noPlan' })
  })

  it('S2 outside the plan', () => {
    for (const asOf of ['2026-12-15', '2026-11-30'])
      expect(rejected(baseB, replace(asOf, snap(known(1), known(1))))).toEqual({ kind: 'asOfOutsidePlan' })
  })

  it('S3 not before the previous count', () => {
    const moved = run(baseB, replace('2026-12-07', snap(known(1), known(1))))
    expect(rejected(moved, replace('2026-12-05', snap(known(1), known(1))))).toEqual({ kind: 'asOfBeforePrevious' })
    expect(apply(moved, replace('2026-12-07', snap(known(1), known(1)))).ok).toBe(true)
  })

  it('S4 the plan dates do not move', () => {
    const s = run(baseB, replace('2026-12-07', snap(known(10000), known(5000))))
    expect(s.plan).toEqual({ start: START, lengthDays: 14 })
    const r = forecastOf(s)
    expect(r.window.end).toBe('2026-12-14')
    expect(r.asOfDay).toBe(7)
    expect(r.days).toHaveLength(8)
  })

  it('S5 an earlier withdrawal becomes reflected', () => {
    const s = run(
      baseB,
      add(withdrawal('2026-12-03', 4000, known(200))),
      replace('2026-12-04', snap(known(10000), known(5000))),
    )
    expect(s.withdrawals[0]?.reflected).toBe(true)
    expect(day(forecastOf(s), 4).cash).toEqual({ kind: 'complete', cents: 10000 })
  })

  it('S6 a withdrawal on the new count day keeps its flag', () => {
    const s = run(
      baseB,
      add(withdrawal('2026-12-03', 4000, known(200))),
      replace('2026-12-03', snap(known(10000), known(5000))),
    )
    expect(s.withdrawals[0]?.reflected).toBe(false)
    expect(day(forecastOf(s), 3).cash).toEqual({ kind: 'complete', cents: 14000 })
  })

  it('S7 the amount and time checks', () => {
    expect(rejected(baseB, replace(START, snap({ kind: 'notApplicable' }, known(1))))).toEqual({
      kind: 'notApplicableNotAllowed',
      field: 'cash',
    })
    expect(rejected(baseB, replace(START, snap(known(1), known(1), 'available', 'x'.repeat(21))))).toEqual({
      kind: 'timeTooLong',
    })
  })

  it('S8 only the count changes', () => {
    const marked = run(
      danaExampleSession,
      { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
      { type: 'markPaid', costId: 'c2', on: '2026-12-07' },
      { type: 'lockDayOne' },
    )
    const s = run(marked, replace('2026-12-07', snap(known(3200), known(3800))))
    expect(s.costs).toEqual(marked.costs)
    expect(s.income).toEqual(marked.income)
    expect(s.dayOneLocked).toBe(true)
    expect(s.plan).toEqual(marked.plan)
    expect(s.snapshot?.asOf).toBe('2026-12-07')
  })
})
