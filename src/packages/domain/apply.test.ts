import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { danaExampleSession, danaOriginal } from './fixtures'
import { emptySession, isEmptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import { MAX_CENTS } from './types'
import type { Amount, ApplyResult, Command, CostInput, Rejection, Session, SnapshotInput } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const snap = (over: Partial<SnapshotInput> = {}): SnapshotInput => ({
  time: null,
  cash: known(14000),
  card: { amount: known(3800), access: 'available' },
  ...over,
})
const cost = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Food',
  amount: known(600),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'either',
  assigned: 'unassigned',
  kind: 'everyday',
  issuer: 'notApplicable',
  ...over,
})
const ok = (session: Session, command: Command): Extract<ApplyResult, { ok: true }> => {
  const result = apply(session, command)
  if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
  return result
}
const rejected = (session: Session, command: Command): Rejection => {
  const result = apply(session, command)
  if (result.ok) throw new Error('expected a rejection')
  expect(result.session).toBe(session)
  return result.rejection
}
const planned = (lengthDays: 14 | 21 = 14): Session =>
  ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays }).session
const onceAt = (date: string) => cost({ schedule: { kind: 'once', on: { kind: 'known', date } } })
const daily = (first: string, last: string) =>
  cost({ schedule: { kind: 'daily', first, last: { kind: 'date', date: last } } })
const withCost = (session: Session, input: CostInput): Session => ok(session, { type: 'addCost', cost: input }).session

describe('plan and snapshot', () => {
  it('E39 setPlan on an empty session', () => {
    const before = JSON.stringify(emptySession)
    const result = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })
    expect(result.session.plan).toEqual({ start: '2026-12-01', lengthDays: 14 })
    expect(result.session.snapshot).toBeNull()
    expect(isEmptySession(result.session)).toBe(false)
    expect(JSON.stringify(emptySession)).toBe(before)
    expect(isEmptySession(emptySession)).toBe(true)
  })

  it('E40 setSnapshot with no plan', () => {
    expect(rejected(emptySession, { type: 'setSnapshot', snapshot: snap() })).toEqual({ kind: 'noPlan' })
  })

  it('E41 cash not applicable', () => {
    expect(rejected(planned(), { type: 'setSnapshot', snapshot: snap({ cash: { kind: 'notApplicable' } }) })).toEqual({
      kind: 'notApplicableNotAllowed',
      field: 'cash',
    })
  })

  it('E42 invalid cash', () => {
    for (const cents of [-1, 1.5, MAX_CENTS + 1]) {
      expect(rejected(planned(), { type: 'setSnapshot', snapshot: snap({ cash: known(cents) }) })).toEqual({
        kind: 'amountInvalid',
        field: 'cash',
      })
    }
  })

  it('E43 no card', () => {
    const card = { amount: { kind: 'notApplicable' }, access: 'available' } as const
    const result = ok(planned(), { type: 'setSnapshot', snapshot: snap({ card }) })
    expect(result.session.snapshot?.card).toEqual({ amount: { kind: 'notApplicable' }, access: 'unknown' })
    expect(result.session.snapshot?.asOf).toBe('2026-12-01')
  })

  it('E44 time length', () => {
    expect(rejected(planned(), { type: 'setSnapshot', snapshot: snap({ time: 'x'.repeat(21) }) })).toEqual({
      kind: 'timeTooLong',
    })
    const result = ok(planned(), { type: 'setSnapshot', snapshot: snap({ time: '   ' }) })
    expect(result.session.snapshot?.time).toBeNull()
  })

  it('E45 invalid start date', () => {
    expect(rejected(emptySession, { type: 'setPlan', start: '2026-02-30', lengthDays: 14 })).toEqual({
      kind: 'dateInvalid',
      field: 'start',
    })
  })

  it('E46 day one lock', () => {
    const locked = ok(planned(), { type: 'lockDayOne' }).session
    expect(locked.dayOneLocked).toBe(true)
    expect(rejected(locked, { type: 'setPlan', start: '2026-12-05', lengthDays: 21 })).toEqual({ kind: 'dayOneLocked' })
    expect(rejected(emptySession, { type: 'lockDayOne' })).toEqual({ kind: 'noPlan' })
  })

  it('E46b the unsure plan length: set by the plan command, carried by the others, ended by a new plan', () => {
    const unsure = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14, unsure: true }).session
    expect(emptySession.planLengthUnsure).toBe(false)
    expect(unsure.planLengthUnsure).toBe(true)
    // Locking Day 1, a snapshot and a cost carry it along.
    const carried = withCost(
      ok(ok(unsure, { type: 'setSnapshot', snapshot: snap() }).session, { type: 'lockDayOne' }).session,
      cost(),
    )
    expect(carried.planLengthUnsure).toBe(true)
    // A plan command without the flag, a 21 day plan, an extension, an example and a clear end it.
    expect(ok(unsure, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }).session.planLengthUnsure).toBe(false)
    expect(
      ok(unsure, { type: 'setPlan', start: '2026-12-01', lengthDays: 21, unsure: true }).session.planLengthUnsure,
    ).toBe(false)
    expect(ok(unsure, { type: 'extendPlan', lengthDays: 21 }).session.planLengthUnsure).toBe(false)
    expect(ok(unsure, { type: 'loadExample', example: 'dana' }).session.planLengthUnsure).toBe(false)
    expect(ok(unsure, { type: 'clear' }).session.planLengthUnsure).toBe(false)
  })

  it('E47 start in use', () => {
    const session = withCost(planned(), cost({ schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } } }))
    expect(rejected(session, { type: 'setPlan', start: '2026-12-02', lengthDays: 14 })).toEqual({
      kind: 'planStartInUse',
    })
    expect(ok(session, { type: 'setPlan', start: '2026-12-01', lengthDays: 21 }).session.plan?.lengthDays).toBe(21)
  })

  it('E48 snapshot follows the start', () => {
    const session = ok(planned(), { type: 'setSnapshot', snapshot: snap() }).session
    const moved = ok(session, { type: 'setPlan', start: '2026-12-02', lengthDays: 14 }).session
    expect(moved.snapshot?.asOf).toBe('2026-12-02')
  })

  it('E49 length in use', () => {
    const session = withCost(
      planned(21),
      cost({ schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-18' } } }),
    )
    expect(rejected(session, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })).toEqual({
      kind: 'planLengthInUse',
    })
  })

  it('E49b snapshot as-of and a shorter plan', () => {
    const base = ok(planned(21), { type: 'setSnapshot', snapshot: snap() }).session
    const held = base.snapshot
    if (held === null) throw new Error('no snapshot')
    const at = (asOf: string): Session => ({ ...base, snapshot: { ...held, asOf } })
    const shorter = ok(at('2026-12-07'), { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }).session
    expect(shorter.snapshot?.asOf).toBe('2026-12-07')
    expect(rejected(at('2026-12-18'), { type: 'setPlan', start: '2026-12-01', lengthDays: 14 })).toEqual({
      kind: 'planLengthInUse',
    })
  })
})

describe('costs', () => {
  it('E50 labels', () => {
    expect(rejected(planned(), { type: 'addCost', cost: cost({ label: '   ' }) })).toEqual({ kind: 'labelEmpty' })
    expect(rejected(planned(), { type: 'addCost', cost: cost({ label: 'x'.repeat(61) }) })).toEqual({
      kind: 'labelTooLong',
    })
    expect(ok(planned(), { type: 'addCost', cost: cost({ label: '  Food  ' }) }).session.costs[0]?.label).toBe('Food')
  })

  it('E51 first cost', () => {
    const result = ok(planned(), { type: 'addCost', cost: cost() })
    expect(result.createdId).toBe('c1')
    expect(result.session.costs[0]?.paid).toEqual([])
    expect(result.session.nextId).toBe(2)
  })

  it('E52 no plan', () => {
    expect(rejected(emptySession, { type: 'addCost', cost: cost() })).toEqual({ kind: 'noPlan' })
    const once = cost({ schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } } })
    expect(ok(emptySession, { type: 'addCost', cost: once }).createdId).toBe('c1')
  })

  it('E53 once dates against the plan', () => {
    expect(rejected(planned(), { type: 'addCost', cost: onceAt('2026-11-30') })).toEqual({
      kind: 'dateBeforePlanStart',
    })
    expect(ok(planned(), { type: 'addCost', cost: onceAt('2026-12-20') }).createdId).toBe('c1')
  })

  it('E54 daily ranges', () => {
    expect(rejected(planned(), { type: 'addCost', cost: daily('2026-12-10', '2026-12-05') })).toEqual({
      kind: 'rangeReversed',
    })
    expect(rejected(planned(), { type: 'addCost', cost: daily('2026-11-30', '2026-12-05') })).toEqual({
      kind: 'dayOutsidePlan',
      field: 'first',
    })
    expect(rejected(planned(), { type: 'addCost', cost: daily('2026-12-01', '2026-12-15') })).toEqual({
      kind: 'dayOutsidePlan',
      field: 'last',
    })
  })

  it('E55 amount not applicable', () => {
    expect(rejected(planned(), { type: 'addCost', cost: cost({ amount: { kind: 'notApplicable' } }) })).toEqual({
      kind: 'notApplicableNotAllowed',
      field: 'amount',
    })
  })

  it('E56 assignment not permitted', () => {
    expect(rejected(planned(), { type: 'addCost', cost: cost({ permitted: 'cash', assigned: 'card' }) })).toEqual({
      kind: 'assignmentNotPermitted',
    })
  })

  it('E57 issuer', () => {
    expect(rejected(planned(), { type: 'addCost', cost: cost({ kind: 'everyday', issuer: 'original' }) })).toEqual({
      kind: 'issuerNotPermitted',
    })
    expect(
      rejected(planned(), { type: 'addCost', cost: cost({ kind: 'currentCardMinimum', issuer: 'notApplicable' }) }),
    ).toEqual({ kind: 'issuerNotPermitted' })
  })

  it('E58 marking paid', () => {
    const session = withCost(
      planned(),
      cost({ schedule: { kind: 'daily', first: '2026-12-02', last: { kind: 'date', date: '2026-12-05' } } }),
    )
    expect(rejected(session, { type: 'markPaid', costId: 'c1', on: '2026-12-09' })).toEqual({ kind: 'notAnOccurrence' })
    const once = ok(session, { type: 'markPaid', costId: 'c1', on: '2026-12-03' }).session
    expect(once.costs[0]?.paid).toEqual(['2026-12-03'])
    const twice = ok(once, { type: 'markPaid', costId: 'c1', on: '2026-12-03' }).session
    expect(twice.costs[0]?.paid).toEqual(['2026-12-03'])
  })

  it('E59 edit keeps only valid paid marks', () => {
    const start = withCost(
      planned(),
      cost({ schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } } }),
    )
    const marked = ok(ok(start, { type: 'markPaid', costId: 'c1', on: '2026-12-03' }).session, {
      type: 'markPaid',
      costId: 'c1',
      on: '2026-12-10',
    }).session
    expect(marked.costs[0]?.paid).toEqual(['2026-12-03', '2026-12-10'])
    const edited = ok(marked, {
      type: 'editCost',
      id: 'c1',
      cost: cost({ schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-05' } } }),
    }).session
    expect(edited.costs[0]?.paid).toEqual(['2026-12-03'])
    expect(edited.costs[0]?.id).toBe('c1')
  })

  it('E60 unknown cost id', () => {
    const session = withCost(planned(), cost())
    expect(rejected(session, { type: 'removeCost', id: 'c99' })).toEqual({ kind: 'unknownCost' })
    expect(rejected(session, { type: 'editCost', id: 'c99', cost: cost() })).toEqual({ kind: 'unknownCost' })
    expect(rejected(session, { type: 'markPaid', costId: 'c99', on: '2026-12-03' })).toEqual({ kind: 'unknownCost' })
  })
})

describe('income, examples and the forecast input', () => {
  it('E61 income', () => {
    const bad = {
      amount: { kind: 'notApplicable' },
      expectedOn: { kind: 'unknown' },
      usableOn: { kind: 'unknown' },
      method: 'unknown',
      confirmed: 'unknown',
    } as const
    expect(rejected(emptySession, { type: 'setIncome', income: bad })).toEqual({
      kind: 'notApplicableNotAllowed',
      field: 'amount',
    })
    const unknowns = { ...bad, amount: { kind: 'unknown' } } as const
    expect(ok(emptySession, { type: 'setIncome', income: unknowns }).session.income).toEqual(unknowns)
  })

  it('E62 loadExample then clear', () => {
    const loaded = ok(emptySession, { type: 'loadExample', example: 'dana' }).session
    expect(loaded).toEqual(danaExampleSession)
    expect(loaded).not.toBe(danaExampleSession)
    expect(ok(loaded, { type: 'clear' }).session).toEqual(emptySession)
  })

  it('E63 Dana built by commands', () => {
    let session = planned()
    session = ok(session, { type: 'setSnapshot', snapshot: snap() }).session
    const costs: CostInput[] = [
      cost({ label: 'Food', amount: known(600) }),
      cost({ label: 'Bus', amount: known(400), permitted: 'cash', assigned: 'cash' }),
      cost({
        label: 'Contact',
        amount: known(1500),
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-01' } },
      }),
      cost({
        label: 'Family contribution',
        amount: known(6000),
        schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'voluntaryHousehold',
      }),
    ]
    for (const input of costs) session = withCost(session, input)
    expect(toForecastInput(session)).toEqual(danaOriginal)
  })

  it('E65 no forecast input', () => {
    expect(toForecastInput(emptySession)).toBeNull()
    expect(toForecastInput(planned())).toBeNull()
  })

  it('E66 Dana example input', () => {
    const input = toForecastInput(danaExampleSession)
    expect(input).toEqual(danaOriginal)
    const keys = Object.keys(input ?? {})
    expect(keys).toHaveLength(6)
    expect(new Set(keys)).toEqual(
      new Set(['confirmedTerms', 'costs', 'effectiveInstallments', 'snapshot', 'window', 'withdrawals']),
    )
  })
})
