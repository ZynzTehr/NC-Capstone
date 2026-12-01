import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { danaExampleSession, danaOriginal, danaPreWithdrawalCardFood } from './fixtures'
import { forecast } from './forecast'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type {
  Amount,
  AssignedPocket,
  CardAccess,
  Command,
  CostInput,
  DatedCost,
  ForecastInput,
  ForecastResult,
  Missing,
  PermittedMethod,
  Projected,
  Session,
  Withdrawal,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const unknownAmount: Amount = { kind: 'unknown' }
const notEntered: Amount = { kind: 'notEntered' }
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
const forecastOf = (session: Session): ForecastResult => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return forecast(input)
}

/** Base B: 14 day plan from 2026-12-01, cash $100, card $50 available. */
const baseB = (over: Partial<ForecastInput> = {}): ForecastInput => ({
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: START, cash: known(10000), card: { amount: known(5000), access: 'available' } },
  costs: [],
  withdrawals: [],
  effectiveInstallments: [],
  confirmedTerms: [],
  ...over,
})
const withCard = (amount: Amount, access: CardAccess, cash: Amount = known(10000)): ForecastInput =>
  baseB({ snapshot: { asOf: START, cash, card: { amount, access } } })
const cost = (over: Partial<DatedCost> = {}): DatedCost => ({
  id: 'c1',
  label: 'Phone',
  amount: known(2000),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
  ...over,
})
const withCosts = (input: ForecastInput, ...costs: DatedCost[]): ForecastInput => ({ ...input, costs })

const complete = (cents: number): Projected => ({ kind: 'complete', cents })
const partial = (cents: number, ...missing: Missing[]): Projected => ({ kind: 'partial', cents, missing })
const unavailable = (...missing: Missing[]): Projected => ({ kind: 'unavailable', missing })
const none: Projected = { kind: 'none' }

const ledgerOn = (r: ForecastResult, which: 'cash' | 'card' | 'combined', from: number, to: number) =>
  r.days.filter((d) => d.day >= from && d.day <= to).map((d) => d[which])
const everyDay = (r: ForecastResult, which: 'cash' | 'card' | 'combined', expected: Projected) => {
  expect(r.days).toHaveLength(14)
  for (const p of ledgerOn(r, which, 1, 14)) expect(p).toEqual(expected)
}
const range = (
  r: ForecastResult,
  which: 'cash' | 'card' | 'combined',
  from: number,
  to: number,
  expected: Projected,
) => {
  const list = ledgerOn(r, which, from, to)
  expect(list).toHaveLength(to - from + 1)
  for (const p of list) expect(p).toEqual(expected)
}

describe('Dana pocket rows P1 to P6', () => {
  it('P1 pre-withdrawal: cash is short on Day 5 while the card holds $95', () => {
    const r = forecast(danaPreWithdrawalCardFood)
    expect(day(r, 5).cash).toEqual(complete(-4000))
    expect(day(r, 5).card).toEqual(complete(9500))
    expect(r.pocketShortfall).toEqual({ pocket: 'cash', day: 5, date: '2026-12-05', cents: -4000 })
    expect(r.unresolved).toEqual([])
  })

  it('P2 original: unassigned food and contact leave both pockets partial', () => {
    const r = forecast(danaOriginal)
    expect(day(r, 14).combined).toEqual(complete(-3700))
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    expect(r.unresolved).toEqual([
      { costId: 'c1', why: 'unassigned' },
      { costId: 'c3', why: 'unassigned' },
    ])
    for (const d of r.days) {
      expect(d.cash.kind).toBe('partial')
      expect(d.card.kind).toBe('partial')
    }
    expect(r.pocketShortfall).toBeNull()
  })

  it('P3 both to cash', () => {
    const s = run(
      danaExampleSession,
      { type: 'assignCost', id: 'c1', assigned: 'cash' },
      { type: 'assignCost', id: 'c3', assigned: 'cash' },
    )
    const r = forecastOf(s)
    for (const d of r.days) expect(d.cash.kind).toBe('complete')
    expect(r.pocketShortfall).toEqual({ pocket: 'cash', day: 7, date: '2026-12-07', cents: -500 })
    expect(r.unresolved).toEqual([])
    expect(day(r, 14).combined).toEqual(complete(-3700))
  })

  it('P4 both to card', () => {
    const s = run(
      danaExampleSession,
      { type: 'assignCost', id: 'c1', assigned: 'card' },
      { type: 'assignCost', id: 'c3', assigned: 'card' },
    )
    const r = forecastOf(s)
    for (const d of r.days) expect(d.card.kind).toBe('complete')
    expect(r.pocketShortfall).toEqual({ pocket: 'card', day: 4, date: '2026-12-04', cents: -100 })
    expect(r.unresolved).toEqual([])
    expect(day(r, 14).combined).toEqual(complete(-3700))
  })

  it('P5 only c1 to cash leaves c3 unresolved', () => {
    const r = forecastOf(run(danaExampleSession, { type: 'assignCost', id: 'c1', assigned: 'cash' }))
    expect(r.unresolved).toEqual([{ costId: 'c3', why: 'unassigned' }])
    for (const d of r.days) {
      expect(d.card.kind).toBe('partial')
      if (d.card.kind === 'partial') expect(d.card.missing).toEqual([{ reason: 'costUnassigned', costId: 'c3' }])
    }
    expect(day(r, 14).combined).toEqual(complete(-3700))
  })

  it('P6 a pocket shortfall and an unresolved cost are both reported', () => {
    const r = forecastOf(run(danaExampleSession, { type: 'assignCost', id: 'c1', assigned: 'card' }))
    expect(r.pocketShortfall).not.toBeNull()
    expect(r.unresolved).toEqual([{ costId: 'c3', why: 'unassigned' }])
  })
})

describe('the matrix of permitted and assigned methods', () => {
  const planned = run(
    emptySession,
    { type: 'setPlan', start: START, lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: { time: null, cash: known(10000), card: { amount: known(5000), access: 'available' } },
    },
  )
  const input = (permitted: PermittedMethod, assigned: AssignedPocket): CostInput => ({
    label: 'Phone',
    amount: known(2000),
    schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
    permitted,
    assigned,
    kind: 'everyday',
    issuer: 'notApplicable',
  })
  const add = (permitted: PermittedMethod, assigned: AssignedPocket) =>
    apply(planned, { type: 'addCost', cost: input(permitted, assigned) })
  const stored = (permitted: PermittedMethod, assigned: AssignedPocket) => {
    const result = add(permitted, assigned)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    return result.session.costs[0]?.assigned
  }
  const rejected = (permitted: PermittedMethod, assigned: AssignedPocket) => {
    const result = add(permitted, assigned)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.rejection).toEqual({ kind: 'assignmentNotPermitted' })
      expect(result.session).toBe(planned)
    }
  }

  it('M1 cash, cash', () => expect(stored('cash', 'cash')).toBe('cash'))
  it('M2 cash, unassigned', () => expect(stored('cash', 'unassigned')).toBe('cash'))
  it('M3 cash, card', () => rejected('cash', 'card'))
  it('M4 card, card', () => expect(stored('card', 'card')).toBe('card'))
  it('M5 card, unassigned', () => expect(stored('card', 'unassigned')).toBe('card'))
  it('M6 card, cash', () => rejected('card', 'cash'))
  it('M7 either, cash', () => expect(stored('either', 'cash')).toBe('cash'))
  it('M8 either, card', () => expect(stored('either', 'card')).toBe('card'))
  it('M9 either, unassigned', () => expect(stored('either', 'unassigned')).toBe('unassigned'))
  it('M10 otherOrBank, unassigned', () => expect(stored('otherOrBank', 'unassigned')).toBe('unassigned'))
  it('M11 otherOrBank, cash and card', () => {
    rejected('otherOrBank', 'cash')
    rejected('otherOrBank', 'card')
  })
  it('M12 unknown, unassigned', () => expect(stored('unknown', 'unassigned')).toBe('unassigned'))
  it('M13 unknown, cash and card', () => {
    rejected('unknown', 'cash')
    rejected('unknown', 'card')
  })

  it('M14 editCost to cash permitted with assigned card is rejected and changes nothing', () => {
    const added = run(planned, { type: 'addCost', cost: input('either', 'card') })
    const result = apply(added, { type: 'editCost', id: 'c1', cost: input('cash', 'card') })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.rejection).toEqual({ kind: 'assignmentNotPermitted' })
      expect(result.session).toBe(added)
    }
    expect(added.costs[0]?.permitted).toBe('either')
    expect(added.costs[0]?.assigned).toBe('card')
  })

  it('M15 assignCost on an either cost follows each assignment', () => {
    let s = run(planned, { type: 'addCost', cost: input('either', 'unassigned') })
    for (const to of ['cash', 'card', 'unassigned'] as const) {
      s = run(s, { type: 'assignCost', id: 'c1', assigned: to })
      expect(s.costs[0]?.assigned).toBe(to)
    }
  })

  it('M15 assignCost changes nothing but the assignment', () => {
    const before = run(planned, { type: 'addCost', cost: input('either', 'unassigned') })
    const after = run(before, { type: 'assignCost', id: 'c1', assigned: 'cash' })
    expect(after).toEqual({ ...before, costs: [{ ...before.costs[0], assigned: 'cash' }] })
  })

  it('M16 assignCost to cash on otherOrBank and on unknown is rejected', () => {
    for (const permitted of ['otherOrBank', 'unknown'] as const) {
      const s = run(planned, { type: 'addCost', cost: input(permitted, 'unassigned') })
      const result = apply(s, { type: 'assignCost', id: 'c1', assigned: 'cash' })
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.rejection).toEqual({ kind: 'assignmentNotPermitted' })
        expect(result.session).toBe(s)
      }
    }
  })

  it('M17 assignCost with an unknown id', () => {
    const result = apply(planned, { type: 'assignCost', id: 'c99', assigned: 'cash' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.rejection).toEqual({ kind: 'unknownCost' })
      expect(result.session).toBe(planned)
    }
  })

  it('M18 assigning to card with no card is stored and listed as cardNotUsable', () => {
    const noCard = run(
      emptySession,
      { type: 'setPlan', start: START, lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: { time: null, cash: known(10000), card: { amount: { kind: 'notApplicable' }, access: 'unknown' } },
      },
      { type: 'addCost', cost: input('either', 'unassigned') },
      { type: 'assignCost', id: 'c1', assigned: 'card' },
    )
    expect(noCard.costs[0]?.assigned).toBe('card')
    expect(forecastOf(noCard).unresolved).toEqual([{ costId: 'c1', why: 'cardNotUsable' }])
  })
})

describe('starting balances that are not known', () => {
  const cashMissing = unavailable({ reason: 'cashAmountMissing' })

  for (const [row, amount] of [
    ['U1', unknownAmount],
    ['U2', notEntered],
  ] as const) {
    it(`${row} cash ${amount.kind}`, () => {
      const r = forecast(withCard(known(5000), 'available', amount))
      everyDay(r, 'cash', cashMissing)
      everyDay(r, 'card', complete(5000))
      everyDay(r, 'combined', cashMissing)
      expect(r.usableTotal).toEqual(cashMissing)
      expect(r.gapCents).toBeNull()
      expect(r.firstShortDay).toBeNull()
    })
  }

  it('U1 cash not known decides combined alone, whatever the card state', () => {
    const cases = [
      { amount: known(5000), access: 'unknown', own: { reason: 'cardAccessUnconfirmed' } },
      { amount: unknownAmount, access: 'available', own: { reason: 'cardAmountMissing' } },
    ] as const
    for (const { amount, access, own } of cases) {
      const r = forecast(withCard(amount, access, unknownAmount))
      everyDay(r, 'combined', cashMissing)
      expect(r.usableTotal).toEqual(cashMissing)
      everyDay(r, 'card', unavailable(own))
      everyDay(r, 'cash', cashMissing)
    }
  })

  it('U3 no card', () => {
    const r = forecast(withCard({ kind: 'notApplicable' }, 'unknown'))
    everyDay(r, 'card', none)
    everyDay(r, 'combined', complete(10000))
    everyDay(r, 'cash', complete(10000))
    expect(r.usableTotal).toEqual(complete(10000))
  })

  it('U4 card access unavailable', () => {
    const r = forecast(withCard(known(5000), 'unavailable'))
    everyDay(r, 'card', unavailable({ reason: 'cardAccessUnavailable' }))
    everyDay(r, 'combined', complete(10000))
    expect(r.usableTotal).toEqual(complete(10000))
  })

  it('U5 card access unknown', () => {
    const r = forecast(withCard(known(5000), 'unknown'))
    everyDay(r, 'card', unavailable({ reason: 'cardAccessUnconfirmed' }))
    everyDay(r, 'combined', partial(10000, { reason: 'cardAccessUnconfirmed' }))
    expect(r.usableTotal).toEqual(partial(10000, { reason: 'cardAccessUnconfirmed' }))
  })

  it('U6 card amount not known with access available', () => {
    for (const amount of [unknownAmount, notEntered]) {
      const r = forecast(withCard(amount, 'available'))
      everyDay(r, 'card', unavailable({ reason: 'cardAmountMissing' }))
      everyDay(r, 'combined', unavailable({ reason: 'cardAmountMissing' }))
      everyDay(r, 'cash', complete(10000))
    }
  })

  it('U7 unknown card amount with access unavailable: the access row comes first', () => {
    const r = forecast(withCard(unknownAmount, 'unavailable'))
    everyDay(r, 'combined', complete(10000))
    everyDay(r, 'card', unavailable({ reason: 'cardAccessUnavailable' }))
  })

  it('U8 unknown card amount with access unknown', () => {
    const r = forecast(withCard(unknownAmount, 'unknown'))
    everyDay(r, 'combined', partial(10000, { reason: 'cardAccessUnconfirmed' }))
    everyDay(r, 'card', unavailable({ reason: 'cardAccessUnconfirmed' }))
  })
})

describe('costs whose amount or date is not known', () => {
  const missingAmount: Missing = { reason: 'costAmountMissing', costId: 'c1' }
  const missingDate: Missing = { reason: 'costDateMissing', costId: 'c1' }

  it('U9 unknown amount, cash only', () => {
    const r = forecast(withCosts(baseB(), cost({ amount: unknownAmount })))
    range(r, 'cash', 1, 2, complete(10000))
    range(r, 'cash', 3, 14, partial(10000, missingAmount))
    everyDay(r, 'card', complete(5000))
    range(r, 'combined', 1, 2, complete(15000))
    range(r, 'combined', 3, 14, partial(15000, missingAmount))
  })

  it('U10 unknown amount, card only', () => {
    const r = forecast(withCosts(baseB(), cost({ amount: unknownAmount, permitted: 'card', assigned: 'card' })))
    range(r, 'card', 1, 2, complete(5000))
    range(r, 'card', 3, 14, partial(5000, missingAmount))
    everyDay(r, 'cash', complete(10000))
    range(r, 'combined', 1, 2, complete(15000))
    range(r, 'combined', 3, 14, partial(15000, missingAmount))
  })

  it('U11 amount not entered reads the same as unknown', () => {
    const r = forecast(withCosts(baseB(), cost({ amount: notEntered })))
    range(r, 'cash', 1, 2, complete(10000))
    range(r, 'cash', 3, 14, partial(10000, missingAmount))
    everyDay(r, 'card', complete(5000))
    range(r, 'combined', 3, 14, partial(15000, missingAmount))
    range(r, 'combined', 1, 2, complete(15000))
  })

  it('a daily cost with an unknown amount, paid on Days 1 and 2, is partial from Day 3 with one entry', () => {
    const daily = cost({
      amount: unknownAmount,
      schedule: { kind: 'daily', first: START, last: { kind: 'planEnd' } },
      paid: ['2026-12-01', '2026-12-02'],
    })
    const r = forecast(withCosts(baseB(), daily))
    range(r, 'cash', 1, 2, complete(10000))
    range(r, 'cash', 3, 14, partial(10000, missingAmount))
    everyDay(r, 'card', complete(5000))
    range(r, 'combined', 1, 2, complete(15000))
    range(r, 'combined', 3, 14, partial(15000, missingAmount))
  })

  const noDate = { kind: 'once', on: { kind: 'unknown' } } as const

  it('U12 a once cost with no date, cash only', () => {
    const r = forecast(withCosts(baseB(), cost({ schedule: noDate })))
    expect(r.unscheduled).toEqual([{ costId: 'c1', amount: known(2000) }])
    everyDay(r, 'cash', partial(10000, missingDate))
    everyDay(r, 'card', complete(5000))
    everyDay(r, 'combined', partial(15000, missingDate))
  })

  it('U13 a once cost with no date, card only', () => {
    const r = forecast(withCosts(baseB(), cost({ schedule: noDate, permitted: 'card', assigned: 'card' })))
    everyDay(r, 'card', partial(5000, missingDate))
    everyDay(r, 'cash', complete(10000))
  })
})

describe('costs that no pocket can be shown to pay', () => {
  const either = cost({ permitted: 'either', assigned: 'unassigned' })
  const unassigned: Missing = { reason: 'costUnassigned', costId: 'c1' }
  const unresolvedPermitted = (permitted: PermittedMethod) => cost({ permitted, assigned: 'unassigned' })

  it('U14 either and unassigned', () => {
    const r = forecast(withCosts(baseB(), either))
    range(r, 'cash', 3, 14, partial(10000, unassigned))
    range(r, 'card', 3, 14, partial(5000, unassigned))
    expect(day(r, 2).combined).toEqual(complete(15000))
    expect(day(r, 3).combined).toEqual(complete(13000))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'unassigned' }])
  })

  it('U15 either and unassigned with an unknown amount', () => {
    const r = forecast(withCosts(baseB(), { ...either, amount: unknownAmount }))
    range(r, 'combined', 3, 14, partial(15000, { reason: 'costAmountMissing', costId: 'c1' }))
    range(r, 'cash', 3, 14, partial(10000, unassigned))
    range(r, 'card', 3, 14, partial(5000, unassigned))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'unassigned' }])
  })

  it('U16 otherOrBank', () => {
    const r = forecast(withCosts(baseB(), unresolvedPermitted('otherOrBank')))
    everyDay(r, 'cash', complete(10000))
    everyDay(r, 'card', complete(5000))
    expect(day(r, 2).combined).toEqual(complete(15000))
    range(r, 'combined', 3, 14, partial(13000, { reason: 'methodUnresolved', costId: 'c1' }))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'needsBankOrOther' }])
    expect(r.usableTotal).toEqual(complete(15000))
  })

  it('U17 unknown route', () => {
    const r = forecast(withCosts(baseB(), unresolvedPermitted('unknown')))
    everyDay(r, 'cash', complete(10000))
    everyDay(r, 'card', complete(5000))
    expect(day(r, 2).combined).toEqual(complete(15000))
    range(r, 'combined', 3, 14, partial(13000, { reason: 'methodUnresolved', costId: 'c1' }))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'methodUnknown' }])
    expect(r.usableTotal).toEqual(complete(15000))
  })

  const cardOnly = cost({ permitted: 'card', assigned: 'card' })
  const methodUnresolved: Missing = { reason: 'methodUnresolved', costId: 'c1' }

  it('U18 card only with no card', () => {
    const r = forecast(withCosts(withCard({ kind: 'notApplicable' }, 'unknown'), cardOnly))
    everyDay(r, 'cash', complete(10000))
    everyDay(r, 'card', none)
    range(r, 'combined', 3, 14, partial(8000, methodUnresolved))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'cardNotUsable' }])
  })

  it('U19 card only with access unavailable', () => {
    const r = forecast(withCosts(withCard(known(5000), 'unavailable'), cardOnly))
    everyDay(r, 'card', unavailable({ reason: 'cardAccessUnavailable' }))
    range(r, 'combined', 3, 14, partial(8000, methodUnresolved))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'cardNotUsable' }])
  })

  it('U20 card only with access unknown', () => {
    const r = forecast(withCosts(withCard(known(5000), 'unknown'), cardOnly))
    range(r, 'combined', 1, 2, partial(10000, { reason: 'cardAccessUnconfirmed' }))
    range(r, 'combined', 3, 14, partial(8000, { reason: 'cardAccessUnconfirmed' }, methodUnresolved))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'cardNotUsable' }])
  })

  it('rule U11: a card cost with an available card of unknown amount is not unresolved', () => {
    const r = forecast(withCosts(withCard(unknownAmount, 'available'), cardOnly))
    expect(r.unresolved).toEqual([])
    everyDay(r, 'card', unavailable({ reason: 'cardAmountMissing' }))
  })

  it('an unknown amount on an unresolved cost reads costAmountMissing in place of methodUnresolved', () => {
    const r = forecast(withCosts(baseB(), { ...unresolvedPermitted('otherOrBank'), amount: unknownAmount }))
    range(r, 'combined', 3, 14, partial(15000, { reason: 'costAmountMissing', costId: 'c1' }))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'needsBankOrOther' }])
  })

  it('no date on an unresolved cost reads costDateMissing and stays listed', () => {
    const noDate = { kind: 'once', on: { kind: 'unknown' } } as const
    const r = forecast(withCosts(baseB(), { ...unresolvedPermitted('unknown'), schedule: noDate }))
    everyDay(r, 'combined', partial(15000, { reason: 'costDateMissing', costId: 'c1' }))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'methodUnknown' }])
  })

  it('no date on an unassigned either cost: combined follows the date, pockets carry costUnassigned', () => {
    const noDate = { kind: 'once', on: { kind: 'unknown' } } as const
    const r = forecast(withCosts(baseB(), { ...either, schedule: noDate }))
    everyDay(r, 'combined', partial(15000, { reason: 'costDateMissing', costId: 'c1' }))
    everyDay(r, 'cash', partial(10000, unassigned))
    everyDay(r, 'card', partial(5000, unassigned))
    expect(r.unresolved).toEqual([{ costId: 'c1', why: 'unassigned' }])
  })
})

const costInput = (amount: Amount): CostInput => ({
  label: 'Phone',
  amount,
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-03' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
})

describe('notApplicable is only legal as the card amount', () => {
  const planned = run(emptySession, { type: 'setPlan', start: START, lengthDays: 14 })

  it('U21 setSnapshot with cash notApplicable', () => {
    const result = apply(planned, {
      type: 'setSnapshot',
      snapshot: { time: null, cash: { kind: 'notApplicable' }, card: { amount: known(5000), access: 'available' } },
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.rejection).toEqual({ kind: 'notApplicableNotAllowed', field: 'cash' })
      expect(result.session).toBe(planned)
    }
  })

  it('U22 addCost and editCost with amount notApplicable', () => {
    const withCost = run(planned, { type: 'addCost', cost: costInput(known(2000)) })
    const commands: Command[] = [
      { type: 'addCost', cost: costInput({ kind: 'notApplicable' }) },
      { type: 'editCost', id: 'c1', cost: costInput({ kind: 'notApplicable' }) },
    ]
    for (const command of commands) {
      const result = apply(withCost, command)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.rejection).toEqual({ kind: 'notApplicableNotAllowed', field: 'amount' })
    }
  })

  it('U23 setIncome with amount notApplicable', () => {
    const result = apply(planned, {
      type: 'setIncome',
      income: {
        amount: { kind: 'notApplicable' },
        expectedOn: { kind: 'unknown' },
        usableOn: { kind: 'unknown' },
        method: 'unknown',
        confirmed: 'unknown',
      },
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.rejection).toEqual({ kind: 'notApplicableNotAllowed', field: 'amount' })
  })
})

describe('a withdrawal with a fee that is not known', () => {
  it('U24 cash rises, the card falls by the cash received, and the card and combined are partial', () => {
    const withdrawal: Withdrawal = {
      id: 'w1',
      on: '2026-12-02',
      cashReceived: 4000,
      fee: unknownAmount,
      reflected: false,
    }
    const r = forecast(baseB({ withdrawals: [withdrawal] }))
    const feeMissing: Missing = { reason: 'feeMissing', withdrawalId: 'w1' }
    expect(day(r, 1).cash).toEqual(complete(10000))
    expect(day(r, 1).card).toEqual(complete(5000))
    expect(day(r, 1).combined).toEqual(complete(15000))
    range(r, 'cash', 2, 14, complete(14000))
    range(r, 'card', 2, 14, partial(1000, feeMissing))
    range(r, 'combined', 2, 14, partial(15000, feeMissing))
  })
})
