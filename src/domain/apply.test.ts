import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { danaExampleSession, danaOriginal, prdDanaSession, reneeExampleSession } from './fixtures'
import { incomesOf } from './income'
import { emptySession, isEmptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import { MAX_CENTS } from './types'
import type {
  Amount,
  ApplyResult,
  Command,
  CostInput,
  IncomeExpectation,
  Rejection,
  Session,
  SnapshotInput,
} from './types'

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
    const input = toForecastInput(prdDanaSession)
    expect(input).toEqual(danaOriginal)
    const keys = Object.keys(input ?? {})
    expect(keys).toHaveLength(6)
    expect(new Set(keys)).toEqual(
      new Set(['confirmedTerms', 'costs', 'effectiveInstallments', 'snapshot', 'window', 'withdrawals']),
    )
  })
})

const bankOf = (checking?: [Amount, boolean], savings?: [Amount, boolean]): NonNullable<SnapshotInput['bank']> => ({
  ...(checking === undefined ? {} : { checking: { amount: checking[0], counted: checking[1] } }),
  ...(savings === undefined ? {} : { savings: { amount: savings[0], counted: savings[1] } }),
})
const withBank = (bank: SnapshotInput['bank']) => snap(bank === undefined ? {} : { bank })

describe('bank accounts (ticket 46)', () => {
  it('KA1 setSnapshot stores a checking and a savings account', () => {
    const bank = bankOf([known(20000), true], [known(50000), false])
    const result = ok(planned(), { type: 'setSnapshot', snapshot: withBank(bank) })
    expect(result.session.snapshot?.bank).toEqual({
      checking: { amount: known(20000), counted: true },
      savings: { amount: known(50000), counted: false },
    })
    expect(result.session.snapshot?.cash).toEqual(known(14000))
    expect(result.session.snapshot?.card).toEqual({ amount: known(3800), access: 'available' })
    expect(toForecastInput(result.session)?.snapshot.bank).toEqual(bank)
  })

  it('KA1 an unknown amount and one account alone are stored; an empty bank is no bank', () => {
    const one = ok(planned(), { type: 'setSnapshot', snapshot: withBank(bankOf([{ kind: 'unknown' }, true])) })
    expect(one.session.snapshot?.bank).toEqual({ checking: { amount: { kind: 'unknown' }, counted: true } })
    expect(Object.keys(one.session.snapshot?.bank ?? {})).toEqual(['checking'])
    const empty = ok(planned(), { type: 'setSnapshot', snapshot: withBank({}) })
    expect('bank' in (empty.session.snapshot ?? {})).toBe(false)
  })

  it('KA2 no bank key without a bank, and the example sessions are unchanged', () => {
    const result = ok(planned(), { type: 'setSnapshot', snapshot: snap() })
    expect('bank' in (result.session.snapshot ?? {})).toBe(false)
    for (const example of [danaExampleSession, reneeExampleSession]) {
      expect('bank' in (example.snapshot ?? {})).toBe(false)
      expect(JSON.parse(JSON.stringify(example))).toEqual(example)
    }
    const dana = ok(emptySession, { type: 'loadExample', example: 'dana' }).session
    expect(dana).toEqual(danaExampleSession)
    const renee = ok(emptySession, { type: 'loadExample', example: 'renee' }).session
    expect(renee).toEqual(reneeExampleSession)
    expect(toForecastInput(prdDanaSession)?.snapshot).toEqual(danaOriginal.snapshot)
    expect('bank' in (toForecastInput(dana)?.snapshot ?? {})).toBe(false)
  })

  it('KA3 a bank amount that is not known within range or unknown is refused at bank', () => {
    const bad: Amount[] = [{ kind: 'notEntered' }, known(MAX_CENTS + 1), known(-1)]
    for (const amount of bad) {
      expect(rejected(planned(), { type: 'setSnapshot', snapshot: withBank(bankOf([amount, true])) })).toEqual({
        kind: 'amountInvalid',
        field: 'bank',
      })
      expect(
        rejected(planned(), { type: 'setSnapshot', snapshot: withBank(bankOf(undefined, [amount, false])) }),
      ).toEqual({
        kind: 'amountInvalid',
        field: 'bank',
      })
    }
    expect(rejected(planned(), { type: 'setSnapshot', snapshot: withBank(bankOf([known(1.5), true])) })).toEqual({
      kind: 'amountInvalid',
      field: 'bank',
    })
  })

  it('KA3 the largest amount and zero are accepted', () => {
    const bank = bankOf([known(MAX_CENTS), true], [known(0), true])
    expect(ok(planned(), { type: 'setSnapshot', snapshot: withBank(bank) }).session.snapshot?.bank).toEqual(bank)
  })

  it('KA4 a bank amount that is not applicable is refused', () => {
    expect(
      rejected(planned(), {
        type: 'setSnapshot',
        snapshot: withBank(bankOf(undefined, [{ kind: 'notApplicable' }, true])),
      }),
    ).toEqual({ kind: 'notApplicableNotAllowed', field: 'bank' })
  })

  it('KA5 a bank cost is stored as assigned bank, and bank is the only pocket it takes', () => {
    const session = planned()
    const added = ok(session, { type: 'addCost', cost: cost({ permitted: 'bank', assigned: 'unassigned' }) })
    expect(added.session.costs[0]?.permitted).toBe('bank')
    expect(added.session.costs[0]?.assigned).toBe('bank')
    expect(rejected(session, { type: 'addCost', cost: cost({ permitted: 'bank', assigned: 'cash' }) })).toEqual({
      kind: 'assignmentNotPermitted',
    })
    expect(rejected(session, { type: 'addCost', cost: cost({ permitted: 'either', assigned: 'bank' }) })).toEqual({
      kind: 'assignmentNotPermitted',
    })
    expect(rejected(session, { type: 'addCost', cost: cost({ permitted: 'otherOrBank', assigned: 'bank' }) })).toEqual({
      kind: 'assignmentNotPermitted',
    })
    const id = added.session.costs[0]?.id ?? ''
    expect(rejected(added.session, { type: 'assignCost', id, assigned: 'cash' })).toEqual({
      kind: 'assignmentNotPermitted',
    })
    expect(ok(added.session, { type: 'assignCost', id, assigned: 'bank' }).session.costs[0]?.assigned).toBe('bank')
    expect(rejected(withCost(session, cost()), { type: 'assignCost', id: 'c1', assigned: 'bank' })).toEqual({
      kind: 'assignmentNotPermitted',
    })
  })

  it('KA6 replaceSnapshot and updateFromToday replace the bank, and none removes it', () => {
    const first = ok(planned(), {
      type: 'setSnapshot',
      snapshot: withBank(bankOf([known(20000), true], [known(50000), false])),
    }).session
    const replaced = ok(first, {
      type: 'replaceSnapshot',
      asOf: '2026-12-01',
      snapshot: withBank(bankOf(undefined, [known(700), true])),
    }).session
    expect(replaced.snapshot?.bank).toEqual({ savings: { amount: known(700), counted: true } })
    const cleared = ok(replaced, { type: 'replaceSnapshot', asOf: '2026-12-01', snapshot: snap() }).session
    expect('bank' in (cleared.snapshot ?? {})).toBe(false)

    const update = (bank?: SnapshotInput['bank']): Command => ({
      type: 'updateFromToday',
      asOf: '2026-12-03',
      snapshot: {
        time: null,
        cash: known(14000),
        card: { amount: known(3800), access: 'available' },
        ...(bank === undefined ? {} : { bank }),
      },
      withdrawals: [],
      past: [],
    })
    const updated = ok(first, update(bankOf([known(15000), true]))).session
    expect(updated.snapshot?.bank).toEqual({ checking: { amount: known(15000), counted: true } })
    expect('bank' in (ok(first, update()).session.snapshot ?? {})).toBe(false)
    expect(rejected(first, update(bankOf([{ kind: 'notEntered' }, true])))).toEqual({
      kind: 'amountInvalid',
      field: 'bank',
    })
  })

  it('a stored bank is a copy, and no stored key is undefined', () => {
    const bank = bankOf([known(20000), true])
    const result = ok(planned(), { type: 'setSnapshot', snapshot: withBank(bank) })
    expect(result.session.snapshot?.bank).not.toBe(bank)
    expect(result.session.snapshot?.bank?.checking).not.toBe(bank.checking)
    expect(Object.values(result.session.snapshot?.bank ?? {}).every((v) => v !== undefined)).toBe(true)
  })
})

const dayOn = (date: string) => ({ kind: 'known', date }) as const

describe('more than one income (ticket 54)', () => {
  const A: IncomeExpectation = {
    amount: known(30000),
    expectedOn: dayOn('2026-12-15'),
    usableOn: { kind: 'unknown' },
    method: 'cash',
    confirmed: 'no',
  }
  const B: IncomeExpectation = {
    amount: known(8000),
    expectedOn: dayOn('2026-12-04'),
    usableOn: dayOn('2026-12-05'),
    method: 'payCard',
    confirmed: 'unknown',
    source: 'unemployment',
    repeats: 'weekly',
  }
  const C: IncomeExpectation = { ...A, amount: known(12000), source: 'other', repeats: 'monthly' }
  const three = (): Session => ok(planned(), { type: 'setIncomes', incomes: [A, B, C] }).session

  it("IA1 setIncome with Dana's income stores it with its five keys and no list key", () => {
    const income = danaExampleSession.income
    if (income === null) throw new Error('Dana has an income')
    const session = ok(emptySession, { type: 'setIncome', income }).session
    expect(session.income).toEqual(income)
    expect('moreIncome' in session).toBe(false)
    expect('source' in (session.income ?? {})).toBe(false)
    expect('repeats' in (session.income ?? {})).toBe(false)
  })

  it('IA2 setIncome with Pay from a job paid just once stores the same five keys', () => {
    const session = ok(emptySession, { type: 'setIncome', income: { ...A, source: 'job', repeats: 'once' } }).session
    expect(session.income).toEqual(A)
    expect(Object.keys(session.income ?? {})).toEqual(['amount', 'expectedOn', 'usableOn', 'method', 'confirmed'])
  })

  it('IA3 setIncomes with A, then B: the first is income and the rest is moreIncome', () => {
    const session = ok(emptySession, { type: 'setIncomes', incomes: [A, B] }).session
    expect(incomesOf(session)).toEqual([A, B])
    expect(session.income).toEqual(A)
    expect(session.moreIncome).toEqual([B])
    expect(session.moreIncome?.[0]?.source).toBe('unemployment')
    expect(session.moreIncome?.[0]?.repeats).toBe('weekly')
  })

  it('IA4 setIncomes with one income equals setIncome with it, with no list key', () => {
    const session = ok(emptySession, { type: 'setIncomes', incomes: [A] }).session
    expect(session.income).toEqual(A)
    expect('moreIncome' in session).toBe(false)
    expect(session).toEqual(ok(emptySession, { type: 'setIncome', income: A }).session)
  })

  it('IA5 seven incomes are refused with nothing stored, and six are stored', () => {
    const before = three()
    expect(rejected(before, { type: 'setIncomes', incomes: [A, B, C, A, B, C, A] })).toEqual({ kind: 'tooManyIncomes' })
    const six = ok(before, { type: 'setIncomes', incomes: [A, B, C, A, B, C] }).session
    expect(incomesOf(six)).toEqual([A, B, C, A, B, C])
  })

  it('IA6 setIncome, clearIncome and an empty setIncomes each replace a list of three', () => {
    const one = ok(three(), { type: 'setIncome', income: B }).session
    expect(incomesOf(one)).toEqual([B])
    expect('moreIncome' in one).toBe(false)
    const none = ok(three(), { type: 'clearIncome' }).session
    expect(none.income).toBeNull()
    expect('moreIncome' in none).toBe(false)
    const empty = ok(three(), { type: 'setIncomes', incomes: [] }).session
    expect(empty.income).toBeNull()
    expect('moreIncome' in empty).toBe(false)
  })

  it('IA7 a list with one bad income is refused as a whole, naming the item and its rejection', () => {
    const before = three()
    expect(rejected(before, { type: 'setIncomes', incomes: [A, B, { ...C, amount: known(-1) }] })).toEqual({
      kind: 'incomeInvalid',
      item: 2,
      because: { kind: 'amountInvalid', field: 'amount' },
    })
    expect(rejected(before, { type: 'setIncomes', incomes: [A, { ...B, expectedOn: dayOn('2026-02-30') }] })).toEqual({
      kind: 'incomeInvalid',
      item: 1,
      because: { kind: 'dateInvalid', field: 'expectedOn' },
    })
    expect(incomesOf(before)).toEqual([A, B, C])
    expect(rejected(before, { type: 'setIncome', income: { ...C, amount: known(-1) } })).toEqual({
      kind: 'amountInvalid',
      field: 'amount',
    })
  })

  it('IA8 the confirmation of any kind is stored as given', () => {
    const session = ok(emptySession, {
      type: 'setIncomes',
      incomes: [{ ...A, source: 'unemployment', confirmed: 'yes' }],
    }).session
    expect(session.income).toEqual({ ...A, source: 'unemployment', confirmed: 'yes' })
  })

  it('IA9 other commands keep the list, and loading an example or clearing ends it', () => {
    const start = ok(three(), { type: 'setSnapshot', snapshot: snap() }).session
    const commands: Command[] = [
      { type: 'setPlan', start: '2026-12-01', lengthDays: 21 },
      { type: 'setSnapshot', snapshot: snap({ cash: known(100) }) },
      { type: 'addCost', cost: cost() },
      {
        type: 'updateFromToday',
        asOf: '2026-12-03',
        snapshot: { time: null, cash: known(500), card: { amount: known(100), access: null } },
        withdrawals: [],
        past: [],
      },
      { type: 'extendPlan', lengthDays: 30 },
    ]
    let session = start
    for (const command of commands) {
      session = ok(session, command).session
      expect(incomesOf(session), command.type).toEqual([A, B, C])
    }
    expect(incomesOf(ok(session, { type: 'loadExample', example: 'renee' }).session)).toEqual([])
    expect('moreIncome' in ok(session, { type: 'loadExample', example: 'dana' }).session).toBe(false)
    expect('moreIncome' in ok(session, { type: 'clear' }).session).toBe(false)
  })

  it('IA10 changing one item of three keeps the others and their order', () => {
    const changed = { ...B, amount: known(9000) }
    const session = ok(three(), { type: 'setIncomes', incomes: [A, changed, C] }).session
    expect(incomesOf(session)).toEqual([A, changed, C])
  })
})
