import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import {
  danaAgreed37Session,
  danaAsked37Session,
  danaDay7EndSession,
  danaExampleSession,
  danaMovedAllSession,
  danaPartAgreed20Session,
  danaPreWithdrawalCardFoodSession,
  danaPreWithdrawalSession,
  danaReturnDay7End,
  danaReturnDay7Mid,
  reneeConfirmedFromDay15Session,
  reneeConfirmedSession,
  reneeDraftedSession,
  reneeExampleSession,
  reneeReturnDay9End,
  reneeReturnDay9EndSession,
} from './fixtures'
import { forecast } from './forecast'
import { hardshipQuestionIds } from './hardship'
import { incomesOf } from './income'
import { fromReturnValues, replayReturnValues, returnLineNumbers, toReturnValues } from './return-values'
import type { ReturnValues } from './return-values'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type {
  ActionInput,
  Amount,
  CardAccess,
  Command,
  CostInput,
  ForecastInput,
  ForecastResult,
  HardshipStatus,
  IncomeExpectation,
  PastAnswerInput,
  Session,
  SnapshotInput,
  StillOwed,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const START = '2026-12-01'

const run = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}
const forecastOf = (session: Session): ForecastResult => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return forecast(input)
}
const day = (result: ForecastResult, n: number) => {
  const found = result.days.find((d) => d.day === n)
  if (!found) throw new Error(`no day ${n}`)
  return found
}
const snap = (cash: Amount, card: Amount, access: CardAccess = 'available'): SnapshotInput => ({
  time: null,
  cash,
  card: { amount: card, access },
})
const baseB = run(
  emptySession,
  { type: 'setPlan', start: START, lengthDays: 14 },
  { type: 'setSnapshot', snapshot: snap(known(10000), known(5000)) },
)
const costInput = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Phone',
  amount: known(500),
  schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  ...over,
})
const rebuilt = (session: Session): Session => {
  const result = fromReturnValues(requireValues(session))
  if (!result.ok) throw new Error('not ok: ' + JSON.stringify(result.errors))
  return result.session
}
const requireValues = (session: Session): ReturnValues => {
  const found = toReturnValues(session)
  if (found === null) throw new Error('no values')
  return found
}

/** Test code only. Replaces cost ids by labels, treats notEntered as unknown, and counts equal list entries once. */
const normalize = (session: Session, result: ForecastResult): unknown => {
  const labels = new Map(session.costs.map((c) => [c.id, c.label]))
  const snapshot = session.snapshot
  const onPaper = session.withdrawals.filter((w) => !w.reflected && snapshot !== null && w.on >= snapshot.asOf)
  const places = new Map(onPaper.map((w, i) => [w.id, 'line 7 #' + (i + 1)]))
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      const seen = new Set<string>()
      const out: unknown[] = []
      for (const item of value) {
        const mapped = walk(item)
        const key = JSON.stringify(mapped)
        if (!seen.has(key)) {
          seen.add(key)
          out.push(mapped)
        }
      }
      return out
    }
    if (typeof value === 'object' && value !== null) {
      const entries = Object.entries(value)
      if (entries.length === 1 && entries[0]?.[0] === 'kind' && entries[0][1] === 'notEntered')
        return { kind: 'unknown' }
      return Object.fromEntries(
        entries.map(([k, v]) => [
          k,
          k === 'costId' && typeof v === 'string'
            ? (labels.get(v) ?? v)
            : k === 'withdrawalId' && typeof v === 'string'
              ? (places.get(v) ?? v)
              : walk(v),
        ]),
      )
    }
    return value
  }
  const { window, asOfDay, days, usableTotal, endBalance, gapCents, firstShortDay, pocketShortfall } = result
  const { unresolved, unscheduled, owedLater } = result
  return walk({
    window,
    asOfDay,
    days,
    usableTotal,
    endBalance,
    gapCents,
    firstShortDay,
    pocketShortfall,
    unresolved,
    unscheduled,
    owedLater,
  })
}
const expectRoundTrip = (session: Session): Session => {
  const first = requireValues(session)
  const again = rebuilt(session)
  expect(normalize(again, forecastOf(again))).toEqual(normalize(session, forecastOf(session)))
  expect(toReturnValues(again)).toEqual({ ...first, countedTime: null })
  return again
}

const day7 = (bus: boolean, cash: number): Session => {
  const marks: Command[] = [
    { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
    { type: 'markPaid', costId: 'c3', on: START },
  ]
  if (bus) marks.push({ type: 'markPaid', costId: 'c2', on: '2026-12-07' })
  return run(danaExampleSession, ...marks, {
    type: 'replaceSnapshot',
    asOf: '2026-12-07',
    snapshot: snap(known(cash), known(3800)),
  })
}
const returnValues = (over: Partial<ReturnValues> = {}): ReturnValues => ({
  planStart: START,
  planLength: 14,
  countedOn: START,
  countedTime: null,
  cash: known(10000),
  card: known(5000),
  cardAccess: 'available',
  withdrawals: [],
  income: null,
  costs: [],
  ...over,
})
const costLine = (n: number, label: string): ReturnValues['costs'][number] => ({
  line: n,
  label,
  amount: known(500),
  schedule: { kind: 'noDate' },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
})

describe('return values', () => {
  it('R1 Dana as printed', () => {
    const v = toReturnValues(danaExampleSession)
    expect(v).toMatchObject({
      planStart: START,
      planLength: 14,
      countedOn: START,
      countedTime: null,
      cash: known(14000),
      card: known(3800),
      cardAccess: 'available',
      withdrawals: [],
      income: {
        amount: { kind: 'unknown' },
        expectedOn: { kind: 'known', date: '2026-12-15' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'no',
      },
    })
    expect(v?.costs.map((c) => [c.line, c.label])).toEqual([
      [9, 'Food'],
      [10, 'Bus'],
      [11, 'Contact'],
      [12, 'Family contribution'],
    ])
    expect(v?.costs[0]?.schedule).toEqual({ kind: 'daily', first: START, last: { kind: 'planEnd' } })
    expect(v?.costs[1]?.schedule).toEqual({ kind: 'daily', first: START, last: { kind: 'planEnd' } })
  })

  it('R2 Dana round trip', () => {
    const r = forecastOf(expectRoundTrip(danaExampleSession))
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })

  it('R3 Renee round trip', () => {
    const v = toReturnValues(reneeExampleSession)
    expect(v?.card).toEqual({ kind: 'notApplicable' })
    expect(v?.cardAccess).toBeNull()
    const r = forecastOf(expectRoundTrip(reneeExampleSession))
    expect(day(r, 9).combined).toEqual({ kind: 'complete', cents: 2000 })
    expect(day(r, 13).combined).toEqual({ kind: 'complete', cents: -2000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3000 })
    expect(r.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
  })

  it('R4 pre-withdrawal round trip', () => {
    const v = toReturnValues(danaPreWithdrawalSession)
    expect(v?.withdrawals).toEqual([{ on: START, cashReceived: 10000, fee: known(200) }])
    const r = forecastOf(expectRoundTrip(danaPreWithdrawalSession))
    const unassigned = [
      { reason: 'costUnassigned', costId: 'c1' },
      { reason: 'costUnassigned', costId: 'c3' },
    ] as const
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 18000 })
    expect(day(r, 1).combined).toEqual({ kind: 'complete', cents: 15300 })
    expect(day(r, 1).cash).toEqual({ kind: 'partial', cents: 13600, missing: unassigned })
    expect(day(r, 1).card).toEqual({ kind: 'partial', cents: 3800, missing: unassigned })
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
  })

  it('R5 card food round trip', () => {
    const r = forecastOf(expectRoundTrip(danaPreWithdrawalCardFoodSession))
    expect(day(r, 5).cash).toEqual({ kind: 'complete', cents: -4000 })
    expect(day(r, 5).card).toEqual({ kind: 'complete', cents: 9500 })
  })

  it('R6 no plan or no snapshot gives null', () => {
    expect(toReturnValues(emptySession)).toBeNull()
    expect(toReturnValues(run(emptySession, { type: 'setPlan', start: START, lengthDays: 14 }))).toBeNull()
  })

  it('R7 every fixture session rebuilds locked, with ordered ids', () => {
    for (const s of [
      danaExampleSession,
      reneeExampleSession,
      danaPreWithdrawalSession,
      danaPreWithdrawalCardFoodSession,
    ]) {
      const again = rebuilt(s)
      expect(again.dayOneLocked).toBe(true)
      expect(again.fictional).toBeNull()
      expect(again.timingRequests).toEqual([])
      expect(again.hardshipRequest).toBeNull()
      expect(again.actionRecords).toEqual([])
      expect(again.costs.map((c) => c.id)).toEqual(s.costs.map((_, i) => 'c' + (i + 1)))
    }
  })

  it('R8 not entered becomes unknown', () => {
    const s = run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      { type: 'setSnapshot', snapshot: snap({ kind: 'notEntered' }, known(5000)) },
      { type: 'addCost', cost: costInput({ amount: { kind: 'notEntered' } }) },
    )
    const v = toReturnValues(s)
    expect(v?.cash).toEqual({ kind: 'unknown' })
    expect(v?.costs[0]?.amount).toEqual({ kind: 'unknown' })
    expectRoundTrip(s)
  })

  it('R9 paid days and the counted day', () => {
    const s = day7(true, 3200)
    const v = toReturnValues(s)
    expect(v?.countedOn).toBe('2026-12-07')
    expect(v?.costs.map((c) => [c.line, c.label, c.schedule])).toEqual([
      [9, 'Food', { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } }],
      [10, 'Bus', { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } }],
      [11, 'Family contribution', { kind: 'once', on: '2026-12-05' }],
    ])
    expectRoundTrip(s)
  })

  it('R10 an unpaid Day 7 keeps the day', () => {
    const v = toReturnValues(day7(false, 3600))
    expect(v?.costs[0]?.schedule).toEqual({ kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } })
    expect(v?.costs[1]).toMatchObject({
      label: 'Bus',
      schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } },
    })
  })

  it('R11 a paid day splits a daily cost', () => {
    const s = run(
      baseB,
      { type: 'addCost', cost: costInput({ label: 'Five', amount: known(500) }) },
      { type: 'replaceSnapshot', asOf: '2026-12-08', snapshot: snap(known(10000), known(5000)) },
      { type: 'markPaid', costId: 'c1', on: '2026-12-09' },
    )
    const v = toReturnValues(s)
    expect(v?.costs).toMatchObject([
      {
        line: 9,
        label: 'Five',
        schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'date', date: '2026-12-08' } },
      },
      { line: 10, label: 'Five', schedule: { kind: 'daily', first: '2026-12-10', last: { kind: 'planEnd' } } },
    ])
    expectRoundTrip(s)
  })

  it('R12 a fully paid daily cost has no line', () => {
    let s = run(
      baseB,
      {
        type: 'addCost',
        cost: costInput({
          label: 'Ends',
          schedule: { kind: 'daily', first: START, last: { kind: 'date', date: '2026-12-10' } },
        }),
      },
      { type: 'addCost', cost: costInput({ label: 'After' }) },
      { type: 'replaceSnapshot', asOf: '2026-12-08', snapshot: snap(known(10000), known(5000)) },
    )
    for (const on of ['2026-12-08', '2026-12-09', '2026-12-10']) s = run(s, { type: 'markPaid', costId: 'c1', on })
    const v = toReturnValues(s)
    expect(v?.costs.map((c) => [c.line, c.label])).toEqual([[9, 'After']])
    expectRoundTrip(s)
  })

  it('R13 no date and after the plan end', () => {
    const s = run(
      baseB,
      {
        type: 'addCost',
        cost: costInput({ label: 'Undated', schedule: { kind: 'once', on: { kind: 'unknown' } } }),
      },
      {
        type: 'addCost',
        cost: costInput({ label: 'Later', schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-20' } } }),
      },
    )
    const v = toReturnValues(s)
    expect(v?.costs.map((c) => c.schedule)).toEqual([{ kind: 'noDate' }, { kind: 'once', on: '2026-12-20' }])
    const r = forecastOf(expectRoundTrip(s))
    expect(r.unscheduled).toHaveLength(1)
    expect(r.owedLater).toHaveLength(1)
    expect(r.owedLater[0]?.on).toBe('2026-12-20')
  })

  it('R14 a fixed last day and the plan end are both kept', () => {
    const s = run(
      baseB,
      {
        type: 'addCost',
        cost: costInput({
          label: 'Fixed',
          schedule: { kind: 'daily', first: START, last: { kind: 'date', date: '2026-12-10' } },
        }),
      },
      { type: 'addCost', cost: costInput({ label: 'Open' }) },
    )
    const again = expectRoundTrip(s)
    expect(again.costs.map((c) => c.schedule)).toEqual([
      { kind: 'daily', first: START, last: { kind: 'date', date: '2026-12-10' } },
      { kind: 'daily', first: START, last: { kind: 'planEnd' } },
    ])
  })

  it('R15 only the withdrawal not reflected has a line', () => {
    const s = run(
      baseB,
      { type: 'addWithdrawal', withdrawal: { on: START, cashReceived: 1000, fee: known(100), reflected: true } },
      { type: 'addWithdrawal', withdrawal: { on: '2026-12-02', cashReceived: 2000, fee: known(100), reflected: null } },
    )
    expect(toReturnValues(s)?.withdrawals).toEqual([{ on: '2026-12-02', cashReceived: 2000, fee: known(100) }])
    expectRoundTrip(s)
  })

  it('R16 an unknown fee survives', () => {
    const s = run(baseB, {
      type: 'addWithdrawal',
      withdrawal: { on: '2026-12-02', cashReceived: 2000, fee: { kind: 'unknown' }, reflected: null },
    })
    expect(toReturnValues(s)?.withdrawals[0]?.fee).toEqual({ kind: 'unknown' })
    const r = forecastOf(expectRoundTrip(s))
    const missing = [{ reason: 'feeMissing', withdrawalId: 'w1' }]
    expect(day(r, 2).card).toMatchObject({ kind: 'partial', missing })
    expect(day(r, 2).combined).toMatchObject({ kind: 'partial', missing })
  })

  it('R17 a card with no access is an error on line 6', () => {
    expect(fromReturnValues(returnValues({ cardAccess: null }))).toEqual({
      ok: false,
      errors: [{ line: 6, rejection: { kind: 'amountInvalid', field: 'card' } }],
    })
  })

  it('R18 errors come in line order', () => {
    expect(
      fromReturnValues(returnValues({ countedOn: '2026-12-20', costs: [costLine(9, 'Ok'), costLine(10, '')] })),
    ).toEqual({
      ok: false,
      errors: [
        { line: 3, rejection: { kind: 'asOfOutsidePlan' } },
        { line: 10, rejection: { kind: 'labelEmpty' } },
      ],
    })
  })

  it('R19 a line 7 date before the counted day is stored as reflected', () => {
    const result = fromReturnValues(
      returnValues({
        countedOn: '2026-12-03',
        withdrawals: [{ on: '2026-12-02', cashReceived: 1000, fee: known(100) }],
      }),
    )
    if (!result.ok) throw new Error('not ok')
    expect(result.session.withdrawals[0]?.reflected).toBe(true)
    expect(day(forecastOf(result.session), 3).cash).toEqual({ kind: 'complete', cents: 10000 })
  })

  it('R20 the counted time is ignored', () => {
    const result = fromReturnValues(returnValues({ countedTime: '9:30 am' }))
    if (!result.ok) throw new Error('not ok')
    expect(result.session.snapshot?.time).toBeNull()
  })

  it('R21 a withdrawal the forecast cannot apply has no line', () => {
    const s = run(
      baseB,
      { type: 'addWithdrawal', withdrawal: { on: '2026-12-03', cashReceived: 4000, fee: known(200), reflected: null } },
      { type: 'setSnapshot', snapshot: snap(known(10000), { kind: 'notApplicable' }, 'available') },
    )
    const v = toReturnValues(s)
    expect(v?.withdrawals).toEqual([])
    expect(v?.card).toEqual({ kind: 'notApplicable' })
    expect(v?.cardAccess).toBeNull()
    expectRoundTrip(s)
  })

  it('R22 a withdrawal recorded before a cost keeps its fee mark through the round trip', () => {
    const s = run(
      baseB,
      {
        type: 'addWithdrawal',
        withdrawal: { on: '2026-12-03', cashReceived: 2000, fee: { kind: 'unknown' }, reflected: null },
      },
      { type: 'addCost', cost: costInput({ label: 'Later' }) },
    )
    const again = expectRoundTrip(s)
    expect(again.withdrawals[0]?.id).not.toBe(s.withdrawals[0]?.id)
    const r = forecastOf(again)
    expect(day(r, 2).combined).toMatchObject({ kind: 'complete' })
    for (const n of [3, 14]) {
      expect(day(r, n).card).toMatchObject({ kind: 'partial', missing: [{ reason: 'feeMissing' }] })
      expect(day(r, n).combined).toMatchObject({ kind: 'partial', missing: [{ reason: 'feeMissing' }] })
    }
  })

  it('R23 cost lines are sent in line order', () => {
    const result = fromReturnValues(returnValues({ costs: [costLine(10, 'Second'), costLine(9, 'First')] }))
    if (!result.ok) throw new Error('not ok')
    expect(result.session.costs.map((c) => [c.id, c.label])).toEqual([
      ['c1', 'First'],
      ['c2', 'Second'],
    ])
  })

  it('R24 a paid last day ends the final run on a fixed date', () => {
    const s = run(
      baseB,
      { type: 'addCost', cost: costInput({ label: 'Open' }) },
      { type: 'replaceSnapshot', asOf: '2026-12-08', snapshot: snap(known(10000), known(5000)) },
      { type: 'markPaid', costId: 'c1', on: '2026-12-14' },
    )
    expect(toReturnValues(s)?.costs).toMatchObject([
      { line: 9, schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'date', date: '2026-12-13' } } },
    ])
    expectRoundTrip(s)
  })

  it('C5 the access survives the round trip in all three cases', () => {
    for (const access of ['unavailable', 'unknown', 'available'] as const) {
      const s = run(
        emptySession,
        { type: 'setPlan', start: START, lengthDays: 14 },
        { type: 'setSnapshot', snapshot: snap(known(0), known(5000), access) },
      )
      expect(toReturnValues(s)?.cardAccess).toBe(access)
      expect(expectRoundTrip(s).snapshot?.card.access).toBe(access)
    }
  })
  it('V1 Dana built by commands round trips, with the lock sent last', () => {
    const food = costInput({
      label: 'Food',
      amount: known(600),
      permitted: 'either',
      assigned: 'unassigned',
    })
    const s = run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      { type: 'setSnapshot', snapshot: snap(known(14000), known(3800)) },
      { type: 'addCost', cost: food },
      { type: 'addCost', cost: costInput({ label: 'Bus', amount: known(400) }) },
      {
        type: 'addCost',
        cost: {
          ...food,
          label: 'Contact',
          amount: known(1500),
          schedule: { kind: 'once', on: { kind: 'known', date: START } },
        },
      },
      {
        type: 'addCost',
        cost: costInput({
          label: 'Family contribution',
          amount: known(6000),
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
          kind: 'voluntaryHousehold',
        }),
      },
      { type: 'lockDayOne' },
    )
    expect(s.dayOneLocked).toBe(true)
    const r = forecastOf(expectRoundTrip(s))
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })

  it('V2 a bank-only cost and an unknown amount survive the round trip', () => {
    const s = run(
      baseB,
      {
        type: 'addCost',
        cost: costInput({
          label: 'Rent',
          amount: known(2000),
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
          permitted: 'otherOrBank',
          assigned: 'unassigned',
        }),
      },
      {
        type: 'addCost',
        cost: costInput({
          label: 'Phone',
          amount: { kind: 'unknown' },
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
        }),
      },
    )
    const r = forecastOf(expectRoundTrip(s))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'needsBankOrOther' }])
    for (const n of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]) {
      expect(day(r, n).combined).toEqual({
        kind: 'partial',
        cents: 13000,
        missing: [
          { reason: 'methodUnresolved', costId: 'c1' },
          { reason: 'costAmountMissing', costId: 'c2' },
        ],
      })
    }
  })

  it('V3 a 21 day plan round trips with its end date', () => {
    const longer = run(danaExampleSession, { type: 'setPlan', start: START, lengthDays: 21 })
    const again = expectRoundTrip(longer)
    expect(toReturnValues(again)?.planLength).toBe(21)
    expect(forecastOf(again).window.end).toBe('2026-12-21')
  })

  it('V4 the return values hold exactly the ten keys of ticket 05', () => {
    const keys = [
      'card',
      'cardAccess',
      'cash',
      'costs',
      'countedOn',
      'countedTime',
      'income',
      'planLength',
      'planStart',
      'withdrawals',
    ]
    for (const s of [danaExampleSession, reneeExampleSession]) {
      expect(Object.keys(requireValues(s)).toSorted()).toEqual(keys)
    }
  })
})

const split37 = [
  { on: '2026-12-05', cents: 2300 },
  { on: '2026-12-15', cents: 3700 },
]
const day7End = (): Session =>
  run(
    danaAgreed37Session,
    { type: 'replaceSnapshot', asOf: '2026-12-07', snapshot: snap(known(3200), known(3800)) },
    { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
    { type: 'markPaid', costId: 'c2', on: '2026-12-07' },
    { type: 'markPaid', costId: 'c3', on: START },
    { type: 'markPaid', costId: 'c4', on: '2026-12-05' },
  )
const day7Mid = (): Session =>
  run(
    danaAgreed37Session,
    { type: 'replaceSnapshot', asOf: '2026-12-07', snapshot: snap(known(3600), known(3800)) },
    { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
    { type: 'markPaid', costId: 'c3', on: START },
    { type: 'markPaid', costId: 'c4', on: '2026-12-05' },
  )
/** The same rule as normalize, for a forecast input that is not a session. */
const normalizeInput = (input: ForecastInput, result: ForecastResult): unknown =>
  normalize(
    {
      ...danaExampleSession,
      snapshot: { ...input.snapshot, time: null },
      costs: input.costs,
      withdrawals: input.withdrawals,
    },
    result,
  )
const failures = (values: ReturnValues) => {
  const result = fromReturnValues(values)
  if (result.ok) throw new Error('expected errors')
  return result.errors
}
const block = (values: ReturnValues) => {
  const found = values.timingRequests?.[0]
  if (found === undefined) throw new Error('no block')
  return found
}
const withBlock = (over: Partial<NonNullable<ReturnValues['timingRequests']>[number]>): ReturnValues => {
  const values = requireValues(day7End())
  return { ...values, timingRequests: [{ ...block(values), ...over }] }
}

describe('requests on paper (rows T)', () => {
  it('T1 Day 7 end with an agreed $37 deferral', () => {
    const v = requireValues(day7End())
    expect(v.countedOn).toBe('2026-12-07')
    expect(v.costs).toMatchObject([
      { line: 9, label: 'Food', schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } } },
      { line: 10, label: 'Bus', schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'planEnd' } } },
      { line: 11, label: 'Family contribution', amount: known(6000), schedule: { kind: 'once', on: '2026-12-05' } },
    ])
    expect(v.timingRequests).toEqual([
      {
        line: 11,
        status: 'agreedInFull',
        proposed: split37,
        inEffect: [
          { on: '2026-12-05', cents: 2300, paid: true },
          { on: '2026-12-15', cents: 3700, paid: false },
        ],
      },
    ])
  })

  it('T2 Day 7 end round trips to the printed return state', () => {
    const session = day7End()
    const again = expectRoundTrip(session)
    const r = forecastOf(again)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.firstShortDay).toBeNull()
    expect(r.owedLater).toEqual([{ costId: 'c3', on: '2026-12-15', amount: known(3700) }])
    expect(normalize(again, r)).toEqual(normalizeInput(danaReturnDay7End, forecast(danaReturnDay7End)))
  })

  it('T3 mid-day Day 7 round trips to the printed return state', () => {
    const session = day7Mid()
    expect(requireValues(session).costs[1]).toMatchObject({
      label: 'Bus',
      schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } },
    })
    const again = expectRoundTrip(session)
    const r = forecastOf(again)
    expect(r.usableTotal).toEqual({ kind: 'complete', cents: 7400 })
    expect(day(r, 7).combined).toEqual({ kind: 'complete', cents: 7000 })
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 0 })
    expect(r.owedLater).toEqual([{ costId: 'c3', on: '2026-12-15', amount: known(3700) }])
    expect(normalize(again, r)).toEqual(normalizeInput(danaReturnDay7Mid, forecast(danaReturnDay7Mid)))
  })

  it('T4 a refused or asked request keeps the line of a paid original', () => {
    const session = run(danaAsked37Session, { type: 'markPaid', costId: 'c4', on: '2026-12-05' })
    const v = requireValues(session)
    expect(v.costs.map((c) => [c.line, c.label])).toEqual([
      [9, 'Food'],
      [10, 'Bus'],
      [11, 'Contact'],
      [12, 'Family contribution'],
    ])
    expect(v.timingRequests).toEqual([
      { line: 12, status: 'asked', proposed: split37, inEffect: [{ on: '2026-12-05', cents: 6000, paid: true }] },
    ])
    const r = forecastOf(expectRoundTrip(session))
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 2300 })
    expect(r.owedLater).toEqual([])
  })

  it('T5 a full move', () => {
    const v = requireValues(danaMovedAllSession)
    expect(v.timingRequests).toEqual([
      {
        line: 12,
        status: 'agreedInFull',
        proposed: [{ on: '2026-12-15', cents: 6000 }],
        inEffect: [{ on: '2026-12-15', cents: 6000, paid: false }],
      },
    ])
    const r = forecastOf(expectRoundTrip(danaMovedAllSession))
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: 2300 })
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(6000) }])
  })

  it('T6 an agreed part round trips, and a refusal loses the kept part on paper', () => {
    const v = requireValues(danaPartAgreed20Session)
    expect(block(v).inEffect).toEqual([
      { on: '2026-12-05', cents: 4000, paid: false },
      { on: '2026-12-15', cents: 2000, paid: false },
    ])
    const part = forecastOf(expectRoundTrip(danaPartAgreed20Session))
    expect(day(part, 14).combined).toEqual({ kind: 'complete', cents: -1700 })
    expect(part.firstShortDay).toEqual({ day: 13, date: '2026-12-13', cents: -700 })
    expect(part.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(2000) }])

    const refused = run(danaPartAgreed20Session, { type: 'setTimingStatus', costId: 'c4', status: 'refused' })
    expect(block(requireValues(refused)).inEffect).toEqual([{ on: '2026-12-05', cents: 6000, paid: false }])
    const again = expectRoundTrip(refused)
    expect(again.timingRequests[0]?.agreedInPart).toBeNull()
    expect(refused.timingRequests[0]?.agreedInPart).not.toBeNull()
    expect(again.timingRequests).not.toEqual(refused.timingRequests)
    const r = forecastOf(again)
    expect(day(r, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })

  it('T6b a request that names a cost with no line stops the print instead of vanishing', () => {
    const orphan: Session = {
      ...danaAsked37Session,
      timingRequests: [{ ...danaAsked37Session.timingRequests[0]!, costId: 'c99' }],
    }
    expect(() => toReturnValues(orphan)).toThrow(RangeError)
    expect(() => toReturnValues(orphan)).toThrow(/c99/)
  })

  it('T7 a session with no request has no timingRequests key', () => {
    for (const s of [
      danaExampleSession,
      reneeExampleSession,
      danaPreWithdrawalSession,
      danaPreWithdrawalCardFoodSession,
    ]) {
      expect('timingRequests' in requireValues(s)).toBe(false)
    }
  })

  it('T8 a block that names a daily cost', () => {
    expect(failures(withBlock({ line: 9 }))).toEqual([{ line: 9, rejection: { kind: 'timingKindNotAllowed' } }])
  })

  it('T9 a block on a line with no cost, and two blocks on one line', () => {
    expect(failures(withBlock({ line: 99 }))).toEqual([{ line: 99, rejection: { kind: 'unknownCost' } }])
    const values = requireValues(day7End())
    const twice = { ...values, timingRequests: [block(values), block(values)] }
    expect(failures(twice)).toEqual([{ line: 11, rejection: { kind: 'timingRequestExists' } }])
    const mixed = { ...values, timingRequests: [{ ...block(values), line: 99 }, block(values), block(values)] }
    expect(failures(mixed)).toEqual([
      { line: 11, rejection: { kind: 'timingRequestExists' } },
      { line: 99, rejection: { kind: 'unknownCost' } },
    ])
  })

  it('T10 a proposed list that does not total, and installments in effect that do not fit the status', () => {
    expect(
      failures(
        withBlock({
          proposed: [
            { on: '2026-12-05', cents: 2300 },
            { on: '2026-12-15', cents: 3600 },
          ],
        }),
      ),
    ).toEqual([{ line: 11, rejection: { kind: 'timingTotalMismatch' } }])
    expect(failures(withBlock({ inEffect: [{ on: '2026-12-05', cents: 6000, paid: true }] }))).toEqual([
      { line: 11, rejection: { kind: 'timingInstallmentShape' } },
    ])
  })

  it('T11 a cost line that addCost rejected adds no error for its block', () => {
    const values = requireValues(day7End())
    const costs = values.costs.map((c) => (c.line === 11 ? { ...c, label: '' } : c))
    expect(failures({ ...values, costs })).toEqual([{ line: 11, rejection: { kind: 'labelEmpty' } }])
  })

  it('T12 an agreed part that does not total, and installments in effect that do not fit the status', () => {
    const wrongPart = [
      { on: '2026-12-05', cents: 4000, paid: false },
      { on: '2026-12-15', cents: 1900, paid: false },
    ]
    const asProposed = split37.map((i) => ({ ...i, paid: false }))
    expect(failures(withBlock({ status: 'agreedInPart', inEffect: wrongPart }))).toEqual([
      { line: 11, rejection: { kind: 'timingTotalMismatch' } },
    ])
    expect(failures(withBlock({ status: 'asked', inEffect: asProposed }))).toEqual([
      { line: 11, rejection: { kind: 'timingInstallmentShape' } },
    ])
    expect(failures(withBlock({ status: 'drafted', inEffect: asProposed }))).toEqual([
      { line: 11, rejection: { kind: 'timingInstallmentShape' } },
    ])
  })

  it('T13 an empty or missing list of requests rebuilds none', () => {
    const values = requireValues(day7End())
    const { timingRequests: _dropped, ...without } = values
    for (const v of [{ ...values, timingRequests: [] }, without]) {
      const result = fromReturnValues(v)
      if (!result.ok) throw new Error('not ok')
      expect(result.session.timingRequests).toEqual([])
    }
  })
})

describe('returnLineNumbers', () => {
  it('LN1 Dana with no request', () => {
    const values = toReturnValues(danaExampleSession)
    if (values === null) throw new Error('no values')
    const { timing, next } = returnLineNumbers(values)
    expect(timing).toEqual([])
    expect(next).toBe(13)
  })

  it('LN2 Dana asked $37 after the original date is paid', () => {
    const marked = run(danaAsked37Session, { type: 'markPaid', costId: 'c4', on: '2026-12-05' })
    const values = toReturnValues(marked)
    if (values === null) throw new Error('no values')
    expect(values.costs.map((cost) => cost.line)).toEqual([9, 10, 11, 12])
    const { timing, next } = returnLineNumbers(values)
    expect(timing).toEqual([13])
    expect(next).toBe(14)
  })

  it('LN3 an absent and an empty timingRequests give the same numbers', () => {
    const values = toReturnValues(danaExampleSession)
    if (values === null) throw new Error('no values')
    const absent = returnLineNumbers({ costs: values.costs })
    const empty = returnLineNumbers({ costs: values.costs, timingRequests: [] })
    expect(absent.timing).toEqual([])
    expect(absent.next).toBe(13)
    expect(empty.timing).toEqual([])
    expect(empty.next).toBe(13)
  })
})

const withoutIdAndNote = (record: Session['actionRecords'][number]) => {
  const { id: _id, note: _note, ...rest } = record
  return rest
}

describe('rows X1 to X8 of ticket 22: action records in the return values', () => {
  const unknownDay = { kind: 'unknown' } as const
  const none = { reported: false, on: unknownDay } as const
  const help = (over: Partial<ActionInput> = {}): ActionInput => ({
    subject: 'assistance',
    routeId: 'california',
    channel: 'online',
    started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
    submitted: { reported: true, on: unknownDay },
    evidenceHeld: false,
    verificationRequested: none,
    response: none,
    issued: 'unknown',
    usable: 'unknown',
    access: 'notApplicable',
    note: null,
    ...over,
  })
  const card = (): ActionInput => ({
    subject: 'cardBalanceReturn',
    routeId: null,
    channel: null,
    started: none,
    submitted: { reported: true, on: unknownDay },
    evidenceHeld: false,
    verificationRequested: none,
    response: none,
    issued: 'unknown',
    usable: 'no',
    access: 'unavailable',
    note: null,
  })
  const withBoth = (): Session =>
    run(danaExampleSession, { type: 'addAction', action: help() }, { type: 'addAction', action: card() })
  const TEN_KEYS = [
    'card',
    'cardAccess',
    'cash',
    'costs',
    'countedOn',
    'countedTime',
    'income',
    'planLength',
    'planStart',
    'withdrawals',
  ]

  it('X1 two chosen records are lines 13 and 14', () => {
    const session = withBoth()
    const values = toReturnValues(session, { actionIds: ['a5', 'a6'] })
    const entries = values?.actionSummaries
    expect(entries).toHaveLength(2)
    expect(entries?.map((e) => e.line)).toEqual([13, 14])
    const [first, second] = session.actionRecords
    expect(entries?.[0]).toEqual({ line: 13, ...withoutIdAndNote(first!) })
    expect(entries?.[1]).toEqual({ line: 14, ...withoutIdAndNote(second!) })
  })

  it('X2 no chosen record means no actionSummaries key', () => {
    const session = withBoth()
    expect(Object.keys(toReturnValues(session) ?? {}).toSorted()).toEqual(TEN_KEYS)
    expect(Object.keys(toReturnValues(session, { actionIds: [] }) ?? {}).toSorted()).toEqual(TEN_KEYS)
    expect(Object.keys(toReturnValues(session, {}) ?? {}).toSorted()).toEqual(TEN_KEYS)
  })

  it('X3 chosen records come in session order and an unknown id is ignored', () => {
    const entries = toReturnValues(withBoth(), { actionIds: ['a6', 'a9', 'a5'] })?.actionSummaries
    expect(entries?.map((e) => [e.line, e.subject])).toEqual([
      [13, 'assistance'],
      [14, 'cardBalanceReturn'],
    ])
  })

  it('X4 the values rebuild the two records and the same forecast', () => {
    const values = toReturnValues(withBoth(), { actionIds: ['a5', 'a6'] })
    if (values === null) throw new Error('no values')
    const again = fromReturnValues(values)
    if (!again.ok) throw new Error('rebuild rejected')
    const [first, second] = withBoth().actionRecords
    expect(again.session.actionRecords).toEqual([
      { ...first!, note: null },
      { ...second!, note: null },
    ])
    expect(again.session.actionRecords.map((r) => r.id)).toEqual(['a5', 'a6'])
    const result = forecastOf(again.session)
    expect(day(result, 7).combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(day(result, 11).combined).toEqual({ kind: 'complete', cents: -700 })
    expect(day(result, 14).combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(again.session.dayOneLocked).toBe(true)
  })

  it('X5 a note never reaches the values and is not rebuilt', () => {
    const session = run(danaExampleSession, {
      type: 'addAction',
      action: help({ note: 'Ask about the paper form' }),
    })
    const values = toReturnValues(session, { actionIds: ['a5'] })
    if (values === null) throw new Error('no values')
    expect(JSON.stringify(values)).not.toContain('Ask about the paper form')
    const again = fromReturnValues(values)
    if (!again.ok) throw new Error('rebuild rejected')
    expect(again.session.actionRecords[0]?.note).toBeNull()
  })

  it('X6 an entry with no route is rejected on its own line', () => {
    const values = toReturnValues(run(danaExampleSession, { type: 'addAction', action: help() }), {
      actionIds: ['a5'],
    })
    if (values === null || values.actionSummaries === undefined) throw new Error('no values')
    const [entry] = values.actionSummaries
    const broken: ReturnValues = { ...values, actionSummaries: [{ ...entry!, routeId: null }] }
    expect(fromReturnValues(broken)).toEqual({
      ok: false,
      errors: [{ line: 13, rejection: { kind: 'actionRouteInvalid' } }],
    })
  })

  it('X7 a session with records and no plan has no values', () => {
    const session = run(emptySession, { type: 'addAction', action: help() })
    expect(toReturnValues(session, { actionIds: ['a1'] })).toBeNull()
  })

  it.todo(
    'X9 reneeConfirmedSession plus a card record: the hardship block is line 11 and the first action line is 12 (blocked by the deferred tickets 18 and 19)',
  )

  it('X8 a timing request takes line 13 and the first action is 14', () => {
    const session = run(danaAsked37Session, { type: 'addAction', action: help() })
    const values = toReturnValues(session, { actionIds: ['a5'] })
    expect(values?.costs.map((c) => c.line)).toEqual([9, 10, 11, 12])
    expect(values?.timingRequests).toHaveLength(1)
    expect(values?.timingRequests?.[0]?.line).toBe(12)
    expect(returnLineNumbers(values!).timing).toEqual([13])
    expect(values?.actionSummaries?.[0]?.line).toBe(14)
  })
})

const UPD7 = (past: PastAnswerInput[]): Command => ({
  type: 'updateFromToday',
  asOf: '2026-12-07',
  snapshot: { time: null, cash: known(3200), card: { amount: known(3800), access: 'available' } },
  withdrawals: [],
  past,
})

const lineOf = (values: ReturnValues, label: string) => {
  const found = values.costs.find((c) => c.label === label)
  if (found === undefined) throw new Error('no line ' + label)
  return found
}
const costOf = (session: Session, label: string) => {
  const found = session.costs.find((c) => c.label === label)
  if (found === undefined) throw new Error('no cost ' + label)
  return found
}
const withEntries = (values: ReturnValues, label: string, stillOwed: StillOwed[]): ReturnValues => ({
  ...values,
  costs: values.costs.map((c) => (c.label === label ? { ...c, stillOwed } : c)),
})

describe('still owed on paper (rows PV of ticket 26)', () => {
  const AC3: PastAnswerInput = { costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } }
  const AC4: PastAnswerInput = { costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: null } }
  const ENTRY: StillOwed = { date: '2026-12-05', on: '2026-12-07' }
  const pv2 = (): Session => run(danaExampleSession, UPD7([AC3, AC4]))
  const pv4 = (): Session =>
    run(
      danaAgreed37Session,
      UPD7([AC3, AC4]),
      { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
      {
        type: 'markPaid',
        costId: 'c2',
        on: '2026-12-07',
      },
    )
  const FAMILY = 'Family contribution'

  it('PV1 no cost line has a stillOwed key when nothing is still owed', () => {
    for (const session of [
      danaDay7EndSession,
      danaExampleSession,
      danaAgreed37Session,
      danaAsked37Session,
      danaMovedAllSession,
      danaPartAgreed20Session,
      danaPreWithdrawalSession,
      reneeExampleSession,
    ]) {
      const values = requireValues(session)
      for (const line of values.costs) expect('stillOwed' in line).toBe(false)
    }
  })

  it('PV2 a still owed cost prints its entry and the forecast follows it', () => {
    const session = pv2()
    const values = requireValues(session)
    expect(values.countedOn).toBe('2026-12-07')
    expect(values.costs).toEqual([
      {
        line: 9,
        label: 'Food',
        amount: known(600),
        schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } },
        permitted: 'either',
        assigned: 'unassigned',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
      {
        line: 10,
        label: 'Bus',
        amount: known(400),
        schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
      {
        line: 11,
        label: FAMILY,
        amount: known(6000),
        schedule: { kind: 'once', on: '2026-12-05' },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'voluntaryHousehold',
        issuer: 'notApplicable',
        stillOwed: [ENTRY],
      },
    ])
    const result = forecastOf(session)
    expect(result.days.map((d) => (d.combined.kind === 'complete' ? d.combined.cents : null))).toEqual([
      0, -1000, -2000, -3000, -4000, -5000, -6000, -7000,
    ])
    expect(result.firstShortDay).toEqual({ day: 8, date: '2026-12-08', cents: -1000 })
  })

  it('PV3 the round trip rebuilds the entry and no paid mark', () => {
    const session = pv2()
    const again = expectRoundTrip(session)
    expect(costOf(again, FAMILY).stillOwed).toEqual([ENTRY])
    expect(costOf(again, FAMILY).paid).toEqual([])
  })

  it('PV4 a cost with a request keeps its line and carries the entry', () => {
    const session = pv4()
    const values = requireValues(session)
    expect(lineOf(values, FAMILY).stillOwed).toEqual([ENTRY])
    expect(values.timingRequests?.[0]?.inEffect).toEqual([
      { on: '2026-12-05', cents: 2300, paid: false },
      { on: '2026-12-15', cents: 3700, paid: false },
    ])
    const again = expectRoundTrip(session)
    expect(costOf(again, FAMILY).stillOwed).toEqual([ENTRY])
  })

  it('PV5 an entry that does not fit its line is an error on that line, with no session', () => {
    const values = requireValues(pv2())
    const family = (entry: StillOwed) => withEntries(values, FAMILY, [entry])
    expect(failures(family({ date: '2026-12-08', on: '2026-12-09' }))).toEqual([
      { line: 11, rejection: { kind: 'notPastOccurrence' } },
    ])
    expect(failures(family({ date: '2026-12-07', on: '2026-12-09' }))).toEqual([
      { line: 11, rejection: { kind: 'notPastOccurrence' } },
    ])
    expect(failures(family({ date: '2026-12-05', on: '2026-12-06' }))).toEqual([
      { line: 11, rejection: { kind: 'stillOwedBeforeCount' } },
    ])
    expect(failures(withEntries(values, 'Food', [ENTRY]))).toEqual([
      { line: 9, rejection: { kind: 'notPastOccurrence' } },
    ])
    const loose: ReturnValues = {
      ...values,
      costs: [...values.costs, { ...costLine(12, 'Loose'), stillOwed: [ENTRY] }],
    }
    expect(failures(loose)).toEqual([{ line: 12, rejection: { kind: 'notPastOccurrence' } }])
  })

  it('PV6 an expired carry prints nothing and rebuilds as unanswered', () => {
    const session = run(
      pv2(),
      { type: 'markPaid', costId: 'c1', on: '2026-12-07' },
      { type: 'markPaid', costId: 'c2', on: '2026-12-07' },
      {
        type: 'updateFromToday',
        asOf: '2026-12-09',
        snapshot: { time: null, cash: known(0), card: { amount: known(0), access: 'available' } },
        withdrawals: [],
        past: [],
      },
      { type: 'markPaid', costId: 'c1', on: '2026-12-09' },
      { type: 'markPaid', costId: 'c2', on: '2026-12-09' },
    )
    expect(costOf(session, FAMILY).stillOwed).toEqual([ENTRY])
    const values = requireValues(session)
    expect('stillOwed' in lineOf(values, FAMILY)).toBe(false)
    const again = expectRoundTrip(session)
    expect('stillOwed' in costOf(again, FAMILY)).toBe(false)
    const result = forecastOf(again)
    const last = result.days.at(-1)
    expect(last?.combined.kind).toBe('partial')
    if (last?.combined.kind === 'partial')
      expect(last.combined.missing).toEqual([{ reason: 'pastCostUnanswered', costId: costOf(again, FAMILY).id }])
  })

  it('PV7 a later answer replaces the paid mark of the request block', () => {
    const values = requireValues(pv4())
    const first = values.timingRequests?.[0]
    if (first === undefined) throw new Error('no block')
    const marked: ReturnValues = {
      ...values,
      timingRequests: [{ ...first, inEffect: first.inEffect.map((i, n) => (n === 0 ? { ...i, paid: true } : i)) }],
    }
    const result = fromReturnValues(marked)
    if (!result.ok) throw new Error('not ok: ' + JSON.stringify(result.errors))
    expect(costOf(result.session, FAMILY).stillOwed).toEqual([ENTRY])
    expect(costOf(result.session, FAMILY).paid).toEqual([])
  })

  it('PV8 a line with no entry is rebuilt as unanswered', () => {
    const values = requireValues(pv2())
    const bare: ReturnValues = {
      ...values,
      costs: values.costs.map((c) => {
        const { stillOwed: _dropped, ...rest } = c
        return rest
      }),
    }
    const result = fromReturnValues(bare)
    if (!result.ok) throw new Error('not ok')
    const last = forecastOf(result.session).days.at(-1)
    expect(last?.combined.kind).toBe('partial')
    if (last?.combined.kind === 'partial')
      expect(last.combined.missing).toEqual([
        { reason: 'pastCostUnanswered', costId: costOf(result.session, FAMILY).id },
      ])
  })

  it('PV9 a rejected cost line gives one error and none for its entry', () => {
    const values = requireValues(pv2())
    const bad: ReturnValues = {
      ...values,
      costs: values.costs.map((c) => (c.label === FAMILY ? { ...c, label: '' } : c)),
    }
    expect(failures(bad)).toEqual([{ line: 11, rejection: { kind: 'labelEmpty' } }])
  })

  it('PV10 the later of two entries for one date replaces the earlier one', () => {
    const values = withEntries(requireValues(pv2()), FAMILY, [ENTRY, { date: '2026-12-05', on: '2026-12-09' }])
    const result = fromReturnValues(values)
    if (!result.ok) throw new Error('not ok: ' + JSON.stringify(result.errors))
    expect(costOf(result.session, FAMILY).stillOwed).toEqual([{ date: '2026-12-05', on: '2026-12-09' }])
  })

  it('PV11 a count that cannot be placed gives its own error and no false error for an entry', () => {
    const values: ReturnValues = { ...requireValues(pv2()), countedOn: '2026-12-31' }
    expect(failures(values)).toEqual([{ line: 3, rejection: { kind: 'asOfOutsidePlan' } }])
  })
})

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const inner of Object.values(value)) deepFreeze(inner)
    Object.freeze(value)
  }
  return value
}

describe('the recording twin (rows M of ticket 27)', () => {
  const Q3_AC3: PastAnswerInput = { costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } }
  const Q3_AC4: PastAnswerInput = { costId: 'c4', date: '2026-12-05', answer: { kind: 'stillOwed', on: null } }
  const stillOwedSession = (): Session => run(danaExampleSession, UPD7([Q3_AC3, Q3_AC4]))
  const fixtures: Session[] = [
    danaDay7EndSession,
    danaExampleSession,
    danaAgreed37Session,
    danaAsked37Session,
    danaMovedAllSession,
    danaPartAgreed20Session,
    danaPreWithdrawalSession,
    reneeExampleSession,
  ]
  const actionInput: ActionInput = {
    subject: 'cardBalanceReturn',
    routeId: null,
    channel: null,
    started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
    submitted: { reported: false, on: { kind: 'unknown' } },
    evidenceHeld: false,
    verificationRequested: { reported: false, on: { kind: 'unknown' } },
    response: { reported: false, on: { kind: 'unknown' } },
    issued: 'unknown',
    usable: 'unknown',
    access: 'unknown',
    note: null,
  }

  it('M1 the result equals fromReturnValues for every fixture session and the Q3 values', () => {
    const all = [...fixtures, stillOwedSession()].map(requireValues)
    for (const values of all) expect(replayReturnValues(values).result).toEqual(fromReturnValues(values))
  })

  it('M2 the commands replay from the empty session to the same session', () => {
    const all = [...fixtures, stillOwedSession()].map(requireValues)
    for (const values of all) {
      const replay = replayReturnValues(values)
      if (!replay.result.ok) throw new Error('not ok')
      let session: Session = emptySession
      for (const command of replay.commands) {
        const next = apply(session, command)
        expect(next.ok).toBe(true)
        if (next.ok) session = next.session
      }
      expect(session).toEqual(replay.result.session)
      expect(replay.commands[0]?.type).toBe('setPlan')
      expect(replay.commands.at(-1)?.type).toBe('lockDayOne')
    }
  })

  it('M3 a rejected line gives no commands', () => {
    const values = returnValues({ costs: [{ ...costLine(9, ''), label: '' }] })
    const replay = replayReturnValues(values)
    expect(replay.result.ok).toBe(false)
    if (!replay.result.ok) expect(replay.result.errors.map((e) => e.line)).toEqual([9])
    expect(replay.commands).toEqual([])
  })

  it('M4 frozen values do not throw and do not change', () => {
    const values = deepFreeze(structuredClone(requireValues(danaAgreed37Session)))
    const before = JSON.stringify(values)
    expect(() => replayReturnValues(values)).not.toThrow()
    expect(JSON.stringify(values)).toBe(before)
  })

  it('M5 the recorded list holds the answerPast and addAction commands in the order sent', () => {
    const values = requireValues(stillOwedSession())
    const owed = replayReturnValues(values).commands.map((c) => c.type)
    expect(owed).toContain('answerPast')
    expect(owed.at(-1)).toBe('lockDayOne')
    const { note: _note, ...fields } = actionInput
    const replay = replayReturnValues({
      ...requireValues(danaDay7EndSession),
      actionSummaries: [{ line: 12, ...fields }],
    })
    const types = replay.commands.map((c) => c.type)
    expect(types.indexOf('addAction')).toBeGreaterThan(-1)
    expect(types.at(-1)).toBe('lockDayOne')
    expect(types.indexOf('addAction')).toBeLessThan(types.length - 1)
  })
})

const valuesOf = (session: Session): ReturnValues => {
  const values = toReturnValues(session)
  if (values === null) throw new Error('no values')
  return values
}

describe('bank accounts on paper (ticket 46)', () => {
  const bank = {
    checking: { amount: known(20000), counted: true },
    savings: { amount: known(50000), counted: false },
  }
  const bankSession = (over: Partial<SnapshotInput> = {}, costs: CostInput[] = [costInput()]): Session =>
    run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      { type: 'setSnapshot', snapshot: { ...snap(known(4000), { kind: 'notApplicable' }), bank, ...over } },
      ...costs.map((cost): Command => ({ type: 'addCost', cost })),
    )

  it('KP1 the values carry both accounts and the replay rebuilds the snapshot', () => {
    const session = bankSession()
    const values = valuesOf(session)
    expect(values.bank).toEqual(bank)
    expect(fromReturnValues(values)).toMatchObject({ ok: true })
    const result = fromReturnValues(values)
    if (!result.ok) throw new Error('not ok')
    expect(result.session.snapshot).toEqual(session.snapshot)
    expect(result.session.costs).toEqual(session.costs)
  })

  it('KP1 an unknown amount and one account alone survive the trip', () => {
    const session = bankSession({ bank: { savings: { amount: { kind: 'unknown' }, counted: true } } })
    const values = valuesOf(session)
    expect(values.bank).toEqual({ savings: { amount: { kind: 'unknown' }, counted: true } })
    const result = fromReturnValues(values)
    if (!result.ok) throw new Error('not ok')
    expect(result.session.snapshot).toEqual(session.snapshot)
  })

  it('KP2 a session with no bank has no bank key and the same line numbers', () => {
    for (const session of [danaExampleSession, reneeExampleSession, baseB]) {
      const values = valuesOf(session)
      expect('bank' in values).toBe(false)
      expect(JSON.parse(JSON.stringify(values))).toEqual(values)
    }
    const dana = valuesOf(danaExampleSession)
    expect(dana.costs.map((c) => c.line)).toEqual([9, 10, 11, 12])
    expect(returnLineNumbers(dana)).toEqual({ timing: [], hardship: null, bank: [], next: 13 })
  })

  it('KP3 the numbers of the bank lines follow the cost lines and the request lines', () => {
    const values = valuesOf(bankSession())
    expect(returnLineNumbers(values)).toEqual({ timing: [], hardship: null, bank: [10, 11], next: 12 })
    const oneAccount = valuesOf(bankSession({ bank: { savings: bank.savings } }))
    expect(returnLineNumbers(oneAccount)).toEqual({ timing: [], hardship: null, bank: [10], next: 11 })
    const base = danaAsked37Session.snapshot
    if (base === null) throw new Error('no snapshot')
    const asked = valuesOf({ ...danaAsked37Session, snapshot: { ...base, bank } })
    expect(returnLineNumbers(asked)).toEqual({ timing: [13], hardship: null, bank: [14, 15], next: 16 })
  })

  it('KP3 an action summary prints after the bank lines', () => {
    const session = run(bankSession(), {
      type: 'addAction',
      action: {
        subject: 'cardBalanceReturn',
        routeId: null,
        channel: null,
        started: { reported: true, on: { kind: 'known', date: '2026-12-02' } },
        submitted: { reported: false, on: { kind: 'unknown' } },
        evidenceHeld: false,
        verificationRequested: { reported: false, on: { kind: 'unknown' } },
        response: { reported: false, on: { kind: 'unknown' } },
        issued: 'unknown',
        usable: 'unknown',
        access: 'unknown',
        note: null,
      },
    })
    const values = toReturnValues(session, { actionIds: session.actionRecords.map((r) => r.id) })
    expect(values?.actionSummaries?.map((a) => a.line)).toEqual([12])
  })

  it('KP5 a cost set to Bank only prints and replays as bank', () => {
    const session = bankSession({}, [costInput({ permitted: 'bank', assigned: 'unassigned' })])
    const values = valuesOf(session)
    expect(values.costs[0]).toMatchObject({ permitted: 'bank', assigned: 'bank' })
    const result = fromReturnValues(values)
    if (!result.ok) throw new Error('not ok')
    expect(result.session.costs[0]).toMatchObject({ permitted: 'bank', assigned: 'bank' })
  })

  it('KP8 a rejected bank amount is reported at the line of its account', () => {
    const values = valuesOf(bankSession())
    const bad = (account: 'checking' | 'savings'): ReturnValues => ({
      ...values,
      bank: { ...values.bank, [account]: { amount: { kind: 'notEntered' }, counted: true } },
    })
    const savingsFirst = fromReturnValues(bad('savings'))
    expect(savingsFirst).toMatchObject({ ok: false })
    if (savingsFirst.ok) throw new Error('expected errors')
    expect(savingsFirst.errors).toEqual([{ line: 11, rejection: { kind: 'amountInvalid', field: 'bank' } }])
    const checking = fromReturnValues(bad('checking'))
    if (checking.ok) throw new Error('expected errors')
    expect(checking.errors).toEqual([{ line: 10, rejection: { kind: 'amountInvalid', field: 'bank' } }])
  })
})

/** The session Continue rebuilds from these values. */
const rebuiltFrom = (v: ReturnValues): Session => {
  const result = fromReturnValues(v)
  if (!result.ok) throw new Error('not rebuilt')
  return result.session
}

describe('ticket 54: each income on its own line 8', () => {
  const W2: IncomeExpectation = {
    amount: known(20000),
    expectedOn: { kind: 'known', date: '2026-12-10' },
    usableOn: { kind: 'known', date: '2026-12-12' },
    method: 'check',
    confirmed: 'yes',
  }
  const IW2: IncomeExpectation = {
    amount: known(8000),
    expectedOn: { kind: 'known', date: '2026-12-04' },
    usableOn: { kind: 'known', date: '2026-12-05' },
    method: 'payCard',
    confirmed: 'unknown',
    source: 'unemployment',
    repeats: 'weekly',
  }
  const food: CostInput = {
    label: 'Food',
    amount: known(1000),
    schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'everyday',
    issuer: 'notApplicable',
  }
  const base = (): Session =>
    run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      { type: 'setSnapshot', snapshot: snap(known(4000), { kind: 'notApplicable' }) },
      { type: 'addCost', cost: food },
    )

  it('IP1 Dana and Renee have no moreIncome key and the same values as before', () => {
    for (const session of [danaExampleSession, reneeExampleSession]) {
      const v = requireValues(session)
      expect('moreIncome' in v).toBe(false)
      expect(v.income).toEqual(session.income)
    }
  })

  it('IP2 two incomes: the first is income, the rest moreIncome, and the cost is still line 9', () => {
    const v = requireValues(run(base(), { type: 'setIncomes', incomes: [W2, IW2] }))
    expect(v.income).toEqual(W2)
    expect(v.moreIncome).toEqual([IW2])
    expect(v.costs.map((c) => c.line)).toEqual([9])
  })

  it('IP3 the replay sends one setIncomes with both incomes and rebuilds the same list', () => {
    const session = run(base(), { type: 'setIncomes', incomes: [W2, IW2] })
    const replay = replayReturnValues(requireValues(session))
    expect(replay.commands.filter((c) => c.type === 'setIncomes' || c.type === 'setIncome')).toEqual([
      { type: 'setIncomes', incomes: [W2, IW2] },
    ])
    if (!replay.result.ok) throw new Error('not rebuilt')
    expect(incomesOf(replay.result.session)).toEqual(incomesOf(session))
  })

  it('IP4 a lone one-time Social Security income keeps its kind, and no repeat, through paper', () => {
    const ss: IncomeExpectation = {
      amount: known(90000),
      expectedOn: { kind: 'known', date: '2026-12-03' },
      usableOn: { kind: 'unknown' },
      method: 'directDeposit',
      confirmed: 'unknown',
      source: 'socialSecurity',
    }
    const v = requireValues(run(base(), { type: 'setIncome', income: ss }))
    expect(v.income?.source).toBe('socialSecurity')
    expect(v.income !== null && 'repeats' in v.income).toBe(false)
    expect(rebuiltFrom(v).income).toEqual(ss)
  })

  it('IP5 the same income every month keeps both keys', () => {
    const ss: IncomeExpectation = {
      amount: known(90000),
      expectedOn: { kind: 'known', date: '2026-12-03' },
      usableOn: { kind: 'unknown' },
      method: 'directDeposit',
      confirmed: 'unknown',
      source: 'socialSecurity',
      repeats: 'monthly',
    }
    expect(rebuiltFrom(requireValues(run(base(), { type: 'setIncome', income: ss }))).income).toEqual(ss)
  })

  it('IP6 a second income with a bad amount names line 8 and the item, and nothing is stored', () => {
    const v = {
      ...requireValues(run(base(), { type: 'setIncome', income: W2 })),
      moreIncome: [{ ...IW2, amount: known(-1) }],
    }
    const result = fromReturnValues(v)
    expect(result).toEqual({
      ok: false,
      errors: [{ line: 8, item: 1, rejection: { kind: 'amountInvalid', field: 'amount' } }],
    })
  })

  it('IP7 three incomes move no line number', () => {
    const bank = { checking: { amount: known(100), counted: true }, savings: { amount: known(200), counted: false } }
    const withBank = run(
      base(),
      { type: 'setSnapshot', snapshot: { ...snap(known(4000), known(0)), bank } },
      {
        type: 'addCost',
        cost: { ...food, label: 'Bus' },
      },
    )
    const none = requireValues(withBank)
    const three = requireValues(run(withBank, { type: 'setIncomes', incomes: [W2, IW2, W2] }))
    expect(returnLineNumbers(three)).toEqual(returnLineNumbers(none))
    expect(returnLineNumbers(three)).toEqual({ timing: [], hardship: null, bank: [11, 12], next: 13 })
  })

  it('IP10 a lone Pay from a job income paid once is the same with and without the default keys', () => {
    const plain = run(base(), { type: 'setIncome', income: W2 })
    const keyed = run(base(), { type: 'setIncome', income: { ...W2, source: 'job', repeats: 'once' } })
    expect(keyed.income).toEqual(plain.income)
    expect(requireValues(keyed)).toEqual(requireValues(plain))
    expect(rebuiltFrom(requireValues(keyed))).toEqual(rebuiltFrom(requireValues(plain)))
    expect(replayReturnValues(requireValues(keyed)).commands.filter((c) => c.type.endsWith('Income'))).toEqual([
      { type: 'setIncome', income: W2 },
    ])
  })

  it('IP11 three incomes with the second refused: not rebuilt, and the error names its item', () => {
    const v = { ...requireValues(run(base(), { type: 'setIncomes', incomes: [W2, IW2, W2] })) }
    const bad = { ...v, moreIncome: [{ ...IW2, expectedOn: { kind: 'known', date: '2026-02-30' } } as const, W2] }
    const result = fromReturnValues(bad)
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('rebuilt')
    expect(result.errors).toEqual([{ line: 8, item: 1, rejection: { kind: 'dateInvalid', field: 'expectedOn' } }])
  })
})

describe('ticket 19: hardship request return values (N1 to N16)', () => {
  const fourSessions = [
    reneeDraftedSession,
    reneeConfirmedSession,
    reneeConfirmedFromDay15Session,
    reneeReturnDay9EndSession,
  ] as const

  it('N1 toReturnValues of reneeConfirmedSession includes hardshipRequest on line 10', () => {
    expect(requireValues(reneeConfirmedSession)).toEqual({
      planStart: '2026-12-01',
      planLength: 14,
      countedOn: '2026-12-01',
      countedTime: null,
      cash: known(15000),
      card: { kind: 'notApplicable' },
      cardAccess: null,
      withdrawals: [],
      income: null,
      costs: [
        {
          line: 9,
          label: 'Essentials',
          amount: known(1000),
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
        {
          line: 10,
          label: 'Credit card minimum',
          amount: known(4000),
          schedule: { kind: 'once', on: '2026-12-09' },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      ],
      hardshipRequest: {
        line: 10,
        status: 'confirmedEffective',
        proposed: known(1500),
        confirmed: {
          confirmedOn: { kind: 'known', date: '2026-12-02' },
          from: '2026-12-09',
          through: { kind: 'known', date: '2026-12-09' },
          payment: 1500,
        },
        paid: false,
        extras: [],
        unknownTerms: [],
      },
    })
  })

  it('N2 toReturnValues of reneeReturnDay9EndSession keeps paid cost line 10 and sets paid true', () => {
    const values = requireValues(reneeReturnDay9EndSession)
    expect(values.countedOn).toBe('2026-12-09')
    expect(values.cash).toEqual(known(4500))
    expect(values.costs).toEqual([
      {
        line: 9,
        label: 'Essentials',
        amount: known(1000),
        schedule: { kind: 'daily', first: '2026-12-10', last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
      {
        line: 10,
        label: 'Credit card minimum',
        amount: known(4000),
        schedule: { kind: 'once', on: '2026-12-09' },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'currentCardMinimum',
        issuer: 'original',
      },
    ])
    expect(values.hardshipRequest?.line).toBe(10)
    expect(values.hardshipRequest?.paid).toBe(true)
  })

  it('N3 reneeReturnDay9EndSession round trip reproduces Days 9 to 14 and locks Day 1', () => {
    const back = rebuilt(reneeReturnDay9EndSession)
    expect(back.dayOneLocked).toBe(true)
    const c2 = back.costs.find((c) => c.label === 'Credit card minimum')
    expect(c2?.paid).toEqual(['2026-12-09'])
    const got = forecastOf(back)
    expect(normalize(back, got)).toEqual(normalize(reneeReturnDay9EndSession, forecast(reneeReturnDay9End)))
    expect([9, 10, 11, 12, 13, 14].map((n) => day(got, n).combined)).toEqual([
      { kind: 'complete', cents: 4500 },
      { kind: 'complete', cents: 3500 },
      { kind: 'complete', cents: 2500 },
      { kind: 'complete', cents: 1500 },
      { kind: 'complete', cents: 500 },
      { kind: 'complete', cents: -500 },
    ])
  })

  it('N4 the four Renee request sessions round-trip with identical normalized forecasts and return values', () => {
    for (const session of fourSessions) {
      const before = requireValues(session)
      const back = rebuilt(session)
      expect(normalize(back, forecastOf(back))).toEqual(normalize(session, forecastOf(session)))
      expect(requireValues(back)).toEqual({ ...before, countedTime: null })
    }
  })

  it('N5 sessions without a hardship request omit the hardshipRequest key', () => {
    for (const session of [reneeExampleSession, danaExampleSession, danaAsked37Session]) {
      const values = requireValues(session)
      expect('hardshipRequest' in values).toBe(false)
    }
  })

  it('N6 all eight statuses round-trip with proposed, unknown extra, unknownTerms and stored confirmed terms', () => {
    const statuses: HardshipStatus[] = [
      'drafted',
      'asked',
      'pending',
      'offered',
      'accepted',
      'confirmedEffective',
      'refused',
      'noAnswer',
    ]
    const withAll = run(reneeConfirmedSession, {
      type: 'editHardshipRequest',
      terms: {
        proposed: known(1500),
        unknownTerms: ['fees'],
        reportedExtras: [{ amount: { kind: 'unknown' }, on: { kind: 'known', date: '2026-12-09' } }],
        confirmed: {
          confirmedOn: { kind: 'known', date: '2026-12-02' },
          from: '2026-12-09',
          through: { kind: 'known', date: '2026-12-09' },
          payment: 1500,
        },
      },
    })
    for (const status of statuses) {
      const session = run(withAll, { type: 'setHardshipStatus', status })
      const back = rebuilt(session)
      expect(back.hardshipRequest?.status).toBe(status)
      expect(back.hardshipRequest?.proposed).toEqual(known(1500))
      expect(back.hardshipRequest?.confirmed).toEqual(session.hardshipRequest?.confirmed)
      expect(back.hardshipRequest?.reportedExtras).toEqual(session.hardshipRequest?.reportedExtras)
      expect(back.hardshipRequest?.unknownTerms).toEqual(['fees'])
      expect(normalize(back, forecastOf(back))).toEqual(normalize(session, forecastOf(session)))
    }
  })

  it('N7 a request on a cost with no date keeps noDate, paid false and round-trips', () => {
    const noDate = run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      { type: 'setSnapshot', snapshot: snap(known(15000), { kind: 'notApplicable' }, 'unknown') },
      {
        type: 'addCost',
        cost: {
          label: 'Credit card minimum',
          amount: known(4000),
          schedule: { kind: 'once', on: { kind: 'unknown' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      },
      {
        type: 'addHardshipRequest',
        costId: 'c1',
        terms: { proposed: known(1500), unknownTerms: [...hardshipQuestionIds], reportedExtras: [], confirmed: null },
      },
    )
    const values = requireValues(noDate)
    expect(values.costs[0]?.schedule).toEqual({ kind: 'noDate' })
    expect(values.hardshipRequest?.paid).toBe(false)
    const back = rebuilt(noDate)
    expect(normalize(back, forecastOf(back))).toEqual(normalize(noDate, forecastOf(noDate)))
  })

  it('N8 notEntered proposed and extra amounts print as unknown and rebuild with the same forecast', () => {
    const session = run(reneeConfirmedSession, {
      type: 'editHardshipRequest',
      terms: {
        proposed: { kind: 'notEntered' },
        unknownTerms: [],
        reportedExtras: [{ amount: { kind: 'notEntered' }, on: { kind: 'known', date: '2026-12-09' } }],
        confirmed: reneeConfirmedSession.hardshipRequest?.confirmed ?? null,
      },
    })
    const values = requireValues(session)
    expect(values.hardshipRequest?.proposed).toEqual({ kind: 'unknown' })
    expect(values.hardshipRequest?.extras[0]?.amount).toEqual({ kind: 'unknown' })
    const back = rebuilt(session)
    expect(back.hardshipRequest?.proposed).toEqual({ kind: 'unknown' })
    expect(back.hardshipRequest?.reportedExtras[0]?.amount).toEqual({ kind: 'unknown' })
    expect(normalize(back, forecastOf(back))).toEqual(normalize(session, forecastOf(session)))
  })

  it('N9 a paid original with status refused and no confirmed terms keeps its line and paid mark', () => {
    const session = run(
      reneeDraftedSession,
      { type: 'setHardshipStatus', status: 'refused' },
      { type: 'markPaid', costId: 'c2', on: '2026-12-09' },
    )
    const values = requireValues(session)
    expect(values.costs).toHaveLength(2)
    expect(values.hardshipRequest?.paid).toBe(true)
    expect(values.hardshipRequest?.confirmed).toBeNull()
    const back = rebuilt(session)
    expect(back.costs.find((c) => c.label === 'Credit card minimum')?.paid).toEqual(['2026-12-09'])
  })

  it('N10 a block naming line 9 (Essentials) rejects with hardshipKindNotAllowed', () => {
    const values = requireValues(reneeConfirmedSession)
    if (values.hardshipRequest === undefined) throw new Error('expected hardshipRequest')
    const result = fromReturnValues({ ...values, hardshipRequest: { ...values.hardshipRequest, line: 9 } })
    expect(result).toEqual({ ok: false, errors: [{ line: 9, rejection: { kind: 'hardshipKindNotAllowed' } }] })
  })

  it('N11 unknownCost on line 99, hardshipIssuerNotAllowed and confirmationMissing on line 10', () => {
    const values = requireValues(reneeConfirmedSession)
    if (values.hardshipRequest === undefined) throw new Error('expected hardshipRequest')
    expect(fromReturnValues({ ...values, hardshipRequest: { ...values.hardshipRequest, line: 99 } })).toEqual({
      ok: false,
      errors: [{ line: 99, rejection: { kind: 'unknownCost' } }],
    })
    const otherIssuer: ReturnValues = {
      ...values,
      costs: values.costs.map((c) => (c.line === 10 ? { ...c, issuer: 'other' } : c)),
    }
    expect(fromReturnValues(otherIssuer)).toEqual({
      ok: false,
      errors: [{ line: 10, rejection: { kind: 'hardshipIssuerNotAllowed' } }],
    })
    const noConfirmed: ReturnValues = {
      ...values,
      hardshipRequest: { ...values.hardshipRequest, confirmed: null },
    }
    expect(fromReturnValues(noConfirmed)).toEqual({
      ok: false,
      errors: [{ line: 10, rejection: { kind: 'confirmationMissing' } }],
    })
  })

  it('N12 paid true on a cost with no date rejects with notAnOccurrence', () => {
    const values = requireValues(reneeDraftedSession)
    if (values.hardshipRequest === undefined) throw new Error('expected hardshipRequest')
    const bad: ReturnValues = {
      ...values,
      costs: values.costs.map((c) => (c.line === 10 ? { ...c, schedule: { kind: 'noDate' } } : c)),
      hardshipRequest: { ...values.hardshipRequest, paid: true },
    }
    expect(fromReturnValues(bad)).toEqual({
      ok: false,
      errors: [{ line: 10, rejection: { kind: 'notAnOccurrence' } }],
    })
  })

  it('N13 a block for a rejected cost line adds no second error', () => {
    const values = requireValues(reneeConfirmedSession)
    const bad: ReturnValues = {
      ...values,
      costs: values.costs.map((c) => (c.line === 10 ? { ...c, label: '   ' } : c)),
    }
    expect(fromReturnValues(bad)).toEqual({
      ok: false,
      errors: [{ line: 10, rejection: { kind: 'labelEmpty' } }],
    })
  })

  it('N14 absent hardshipRequest gives no request, and a daily card minimum omits hardshipRequest', () => {
    const values = requireValues(reneeConfirmedSession)
    const { hardshipRequest: _, ...without } = values
    const back = fromReturnValues(without)
    expect(back.ok).toBe(true)
    if (back.ok) expect(back.session.hardshipRequest).toBeNull()

    const dailyCard = run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      { type: 'setSnapshot', snapshot: snap(known(15000), { kind: 'notApplicable' }, 'unknown') },
      {
        type: 'addCost',
        cost: {
          label: 'Credit card minimum',
          amount: known(4000),
          schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      },
      {
        type: 'addHardshipRequest',
        costId: 'c1',
        terms: { proposed: known(1500), unknownTerms: [], reportedExtras: [], confirmed: null },
      },
    )
    expect('hardshipRequest' in requireValues(dailyCard)).toBe(false)
  })

  it('N15 returnLineNumbers for reneeConfirmedSession', () => {
    expect(returnLineNumbers(requireValues(reneeConfirmedSession))).toEqual({
      timing: [],
      hardship: 11,
      bank: [],
      next: 12,
    })
  })

  it('N16 returnLineNumbers for danaExampleSession and without hardshipRequest', () => {
    const dana = requireValues(danaExampleSession)
    expect(returnLineNumbers(dana)).toEqual({ timing: [], hardship: null, bank: [], next: 13 })
    expect(returnLineNumbers({ costs: dana.costs })).toEqual({ timing: [], hardship: null, bank: [], next: 13 })
  })
})
