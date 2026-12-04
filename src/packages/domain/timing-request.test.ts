import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import {
  danaAgreed20,
  danaAgreed20Session,
  danaAgreed37,
  danaAgreed37Session,
  danaAsked37Session,
  danaDrafted20Session,
  danaExampleSession,
  danaMovedAllSession,
  danaNoAnswer37Session,
  danaPartAgreed20Session,
  danaRefused37Session,
} from './fixtures'
import { forecast } from './forecast'
import { emptySession } from './session'
import { effectiveInstallmentsOf, findTimingRequest } from './timing-request'
import { toForecastInput } from './to-forecast-input'
import type {
  Amount,
  ApplyResult,
  Command,
  CostInput,
  ForecastResult,
  Installment,
  Rejection,
  Session,
  TimingStatus,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const inst = (on: string, cents: number): Installment => ({ on, cents })
const split20 = (): Installment[] => [inst('2026-12-05', 4000), inst('2026-12-15', 2000)]
const split37 = (): Installment[] => [inst('2026-12-05', 2300), inst('2026-12-15', 3700)]
const moveAll = (): Installment[] => [inst('2026-12-15', 6000)]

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
const rejected = (session: Session, command: Command): Rejection => {
  const result = apply(session, command)
  if (result.ok) throw new Error('expected a rejection')
  expect(result.session).toBe(session)
  return result.rejection
}
const deepFreeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) {
    for (const inner of Object.values(value)) deepFreeze(inner)
    Object.freeze(value)
  }
  return value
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
const end = (result: ForecastResult, n: number): unknown => day(result, n).combined
const complete = (cents: number) => ({ kind: 'complete', cents })
const request = (session: Session, costId = 'c4') => {
  const found = findTimingRequest(session, costId)
  if (found === undefined) throw new Error('no request')
  return found
}
const paidOf = (session: Session, costId = 'c4'): string[] => {
  const found = session.costs.find((c) => c.id === costId)
  if (found === undefined) throw new Error('no cost')
  return found.paid
}

const extraCost = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Fine',
  amount: known(6000),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'voluntaryHousehold',
  issuer: 'notApplicable',
  ...over,
})
/** Dana plus one added cost. The added cost is c5. */
const withExtra = (over: Partial<CostInput> = {}): Session =>
  ok(danaExampleSession, { type: 'addCost', cost: extraCost(over) })
const add = (costId: string, proposed: Installment[]): Command => ({ type: 'addTimingRequest', costId, proposed })
const status = (value: TimingStatus, costId = 'c4'): Command => ({ type: 'setTimingStatus', costId, status: value })
const costEdit = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Family contribution',
  amount: known(6000),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'voluntaryHousehold',
  issuer: 'notApplicable',
  ...over,
})

const agree = (agreed: Installment[]): Command => ({ type: 'setTimingAgreedInPart', costId: 'c4', agreed })
const edit = (cost: CostInput): Command => ({ type: 'editCost', id: 'c4', cost })
const once = (on: { kind: 'known'; date: string } | { kind: 'unknown' }) => costEdit({ schedule: { kind: 'once', on } })
const mark = (on: string): Command => ({ type: 'markPaid', costId: 'c4', on })
const secondSplit = [inst('2026-12-06', 3000), inst('2026-12-16', 3000)]
const base = (): Session =>
  withExtra({ label: 'Help', schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-06' } } })

const expectE3 = (r: ForecastResult): void => {
  expect(end(r, 5)).toEqual(complete(7300))
  expect(end(r, 7)).toEqual(complete(5300))
  expect(end(r, 14)).toEqual(complete(-1700))
  expect(r.firstShortDay).toEqual({ day: 13, date: '2026-12-13', cents: -700 })
  expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(2000) }])
  expect(r.endBalance).toEqual(complete(-1700))
}
const payUsableDay22: Command = {
  type: 'setIncome',
  income: {
    amount: known(10000),
    expectedOn: { kind: 'known', date: '2026-12-22' },
    usableOn: { kind: 'known', date: '2026-12-22' },
    method: 'cash',
    confirmed: 'yes',
  },
}

describe('the figures (rows E)', () => {
  it('E1 an original, drafted, asked, refused or no-answer request changes no figure', () => {
    for (const session of [
      danaExampleSession,
      danaDrafted20Session,
      danaAsked37Session,
      danaRefused37Session,
      danaNoAnswer37Session,
    ]) {
      const r = forecastOf(session)
      expect(end(r, 5)).toEqual(complete(5300))
      expect(end(r, 7)).toEqual(complete(3300))
      expect(end(r, 14)).toEqual(complete(-3700))
      expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
      expect(r.owedLater).toEqual([])
      expect(toForecastInput(session)?.effectiveInstallments).toEqual([])
    }
    for (const session of [danaDrafted20Session, danaAsked37Session, danaRefused37Session, danaNoAnswer37Session])
      expect(session.timingRequests).toHaveLength(1)
    expect(danaExampleSession.timingRequests).toHaveLength(0)
  })

  it('E2 a kept agreed part is not in effect after a refusal and is again when the status returns', () => {
    const refused = ok(danaPartAgreed20Session, status('refused'))
    const r = forecastOf(refused)
    expect(end(r, 5)).toEqual(complete(5300))
    expect(end(r, 7)).toEqual(complete(3300))
    expect(end(r, 14)).toEqual(complete(-3700))
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    expect(request(refused).agreedInPart).toEqual(split20())
    expect(request(refused).proposed).toEqual(split37())
    const back = ok(refused, status('agreedInPart'))
    expectE3(forecastOf(back))
  })

  it('E3 an agreed $20 deferral, from a full agreement and from an agreed part', () => {
    for (const session of [danaAgreed20Session, danaPartAgreed20Session]) {
      expectE3(forecastOf(session))
    }
  })

  it('E4 an agreed $37 deferral', () => {
    const r = forecastOf(danaAgreed37Session)
    expect(end(r, 5)).toEqual(complete(9000))
    expect(end(r, 7)).toEqual(complete(7000))
    expect(end(r, 14)).toEqual(complete(0))
    expect(r.firstShortDay).toBeNull()
    expect(r.gapCents).toBe(0)
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
  })

  it('E5 the $37 deferral on a 21 day plan with pay usable Day 22', () => {
    const longer = ok(danaAgreed37Session, { type: 'setPlan', start: '2026-12-01', lengthDays: 21 })
    const s = ok(longer, payUsableDay22)
    const r = forecastOf(s)
    expect(end(r, 14)).toEqual(complete(0))
    expect(r.firstShortDay).toEqual({ day: 15, date: '2026-12-15', cents: -4700 })
    expect(end(r, 21)).toEqual(complete(-10700))
    expect(r.owedLater).toEqual([])
    expect(r).toEqual(forecastOf(longer))
  })

  it('E6 a daily cost is rejected as daily', () => {
    const s = withExtra({
      label: 'Lunch',
      amount: known(600),
      schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    })
    expect(rejected(s, add('c5', split20()))).toEqual({ kind: 'timingCostDaily' })
  })

  it('E7 a court-ordered or uncertain cost is refused as its kind and keeps its terms', () => {
    for (const kind of ['courtOrdered', 'uncertain'] as const) {
      const s = withExtra({ kind })
      expect(rejected(s, add('c5', split20()))).toEqual({ kind: 'timingKindNotAllowed' })
      const cost = s.costs.find((c) => c.id === 'c5')
      expect(cost?.schedule).toEqual({ kind: 'once', on: { kind: 'known', date: '2026-12-05' } })
      expect(cost?.amount).toEqual(known(6000))
      expect(s.timingRequests).toEqual([])
    }
  })

  it('E8 a full move to Day 15 is not charged on Day 5 as well', () => {
    const r = forecastOf(danaMovedAllSession)
    expect(end(r, 5)).toEqual(complete(11300))
    expect(end(r, 7)).toEqual(complete(9300))
    expect(end(r, 14)).toEqual(complete(2300))
    expect(r.firstShortDay).toBeNull()
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(6000) }])
    expect(r.endBalance).toEqual(complete(2300))
  })

  it('E9 a full move to Day 10', () => {
    const s = ok(danaExampleSession, add('c4', [inst('2026-12-10', 6000)]), status('agreedInFull'))
    const r = forecastOf(s)
    expect(end(r, 5)).toEqual(complete(11300))
    expect(end(r, 7)).toEqual(complete(9300))
    expect(end(r, 9)).toEqual(complete(7300))
    expect(end(r, 10)).toEqual(complete(300))
    expect(end(r, 14)).toEqual(complete(-3700))
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    expect(r.owedLater).toEqual([])
  })

  it('E10 a $37 split with the later installment on Day 10', () => {
    const s = ok(
      danaExampleSession,
      add('c4', [inst('2026-12-05', 2300), inst('2026-12-10', 3700)]),
      status('agreedInFull'),
    )
    const r = forecastOf(s)
    expect(end(r, 5)).toEqual(complete(9000))
    expect(end(r, 7)).toEqual(complete(7000))
    expect(end(r, 10)).toEqual(complete(300))
    expect(end(r, 14)).toEqual(complete(-3700))
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
    expect(r.owedLater).toEqual([])
  })

  it('E11 a full move to the last plan day applies inside the plan', () => {
    const s = ok(danaExampleSession, add('c4', [inst('2026-12-14', 6000)]), status('agreedInFull'))
    const r = forecastOf(s)
    expect(end(r, 13)).toEqual(complete(3300))
    expect(end(r, 14)).toEqual(complete(-3700))
    expect(r.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -3700 })
    expect(r.owedLater).toEqual([])
  })

  it('E12 a full move to Day 15 on a 21 day plan', () => {
    const longer = ok(danaMovedAllSession, { type: 'setPlan', start: '2026-12-01', lengthDays: 21 })
    const r = forecastOf(ok(longer, payUsableDay22))
    expect(end(r, 14)).toEqual(complete(2300))
    expect(r.firstShortDay).toEqual({ day: 15, date: '2026-12-15', cents: -4700 })
    expect(end(r, 21)).toEqual(complete(-10700))
    expect(r.owedLater).toEqual([])
    expect(r).toEqual(forecastOf(longer))
  })

  it('E13 an unknown cash amount leaves no figure and keeps the owed later line and the request', () => {
    const s = ok(danaAgreed37Session, {
      type: 'setSnapshot',
      snapshot: { time: null, cash: { kind: 'unknown' }, card: { amount: known(3800), access: 'available' } },
    })
    const r = forecastOf(s)
    const unavailable = { kind: 'unavailable', missing: [{ reason: 'cashAmountMissing' }] }
    expect(r.usableTotal).toEqual(unavailable)
    expect(r.endBalance).toEqual(unavailable)
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2026-12-15', amount: known(3700) }])
    expect(s.timingRequests).toHaveLength(1)
  })
})

describe('adding a request (rows A)', () => {
  it('A1 a request is stored as a drafted request with no id created', () => {
    for (const proposed of [split20(), moveAll()]) {
      const frozen = deepFreeze(structuredClone(danaExampleSession))
      const result = okResult(frozen, add('c4', proposed))
      expect(result.createdId).toBeNull()
      expect(result.session.nextId).toBe(5)
      expect(result.session.timingRequests).toEqual([
        {
          costId: 'c4',
          original: { on: '2026-12-05', cents: 6000 },
          proposed,
          agreedInPart: null,
          status: 'drafted',
        },
      ])
      expect(frozen.timingRequests).toEqual([])
    }
  })

  it('A2 the stored list is a copy with only the date and cents', () => {
    const proposed = split20()
    const withExtraKey: Installment[] = proposed.map((i) => ({ ...i, note: 'x' }) as Installment)
    const s = ok(danaExampleSession, add('c4', withExtraKey))
    const first = withExtraKey[0]
    if (first === undefined) throw new Error('no first')
    first.cents = 1
    withExtraKey.push(inst('2026-12-20', 5))
    expect(request(s).proposed).toEqual(split20())
    expect(Object.keys(request(s).proposed[0] ?? {}).toSorted()).toEqual(['cents', 'on'])
  })

  it('A3 an everyday cost and a current card minimum are refused as their kind', () => {
    expect(rejected(danaExampleSession, add('c3', split20()))).toEqual({ kind: 'timingKindNotAllowed' })
    const s = withExtra({ kind: 'currentCardMinimum', issuer: 'original', label: 'Card minimum' })
    expect(rejected(s, add('c5', split20()))).toEqual({ kind: 'timingKindNotAllowed' })
  })

  it('A4 a daily court-ordered cost is refused as its kind, not as daily', () => {
    const s = withExtra({
      kind: 'courtOrdered',
      label: 'Lunch',
      amount: known(600),
      schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
    })
    expect(rejected(s, add('c5', split20()))).toEqual({ kind: 'timingKindNotAllowed' })
  })

  it('A5 an unknown, not entered or zero amount', () => {
    expect(rejected(withExtra({ amount: { kind: 'unknown' } }), add('c5', split20()))).toEqual({
      kind: 'timingAmountUnknown',
    })
    expect(rejected(withExtra({ amount: { kind: 'notEntered' } }), add('c5', split20()))).toEqual({
      kind: 'timingAmountUnknown',
    })
    expect(rejected(withExtra({ amount: known(0) }), add('c5', split20()))).toEqual({
      kind: 'amountInvalid',
      field: 'amount',
    })
  })

  it('A6 an unknown date', () => {
    const s = withExtra({ schedule: { kind: 'once', on: { kind: 'unknown' } } })
    expect(rejected(s, add('c5', split20()))).toEqual({ kind: 'timingDateUnknown' })
  })

  it('A7 a second request on the same cost', () => {
    expect(rejected(danaAsked37Session, add('c4', split20()))).toEqual({ kind: 'timingRequestExists' })
    expect(request(danaAsked37Session).proposed).toEqual(split37())
  })

  it('A8 an unknown cost', () => {
    expect(rejected(danaExampleSession, add('c99', split20()))).toEqual({ kind: 'unknownCost' })
  })

  it('A9 the installments must total the original', () => {
    for (const proposed of [
      [inst('2026-12-05', 4000), inst('2026-12-15', 1900)],
      [inst('2026-12-05', 4000), inst('2026-12-15', 2100)],
      [inst('2026-12-15', 5900)],
    ]) {
      expect(rejected(danaExampleSession, add('c4', proposed))).toEqual({ kind: 'timingTotalMismatch' })
    }
  })

  it('A10 the list must be one installment, or two with the first on the original date', () => {
    for (const proposed of [
      [],
      [inst('2026-12-05', 2000), inst('2026-12-15', 2000), inst('2026-12-16', 2000)],
      [inst('2026-12-06', 4000), inst('2026-12-15', 2000)],
    ]) {
      expect(rejected(danaExampleSession, add('c4', proposed))).toEqual({ kind: 'timingInstallmentShape' })
    }
  })

  it('A11 the later date must be after the original date', () => {
    for (const proposed of [
      [inst('2026-12-05', 6000)],
      [inst('2026-12-05', 4000), inst('2026-12-05', 2000)],
      [inst('2026-12-05', 4000), inst('2026-12-04', 2000)],
    ]) {
      expect(rejected(danaExampleSession, add('c4', proposed))).toEqual({ kind: 'timingLaterNotAfter' })
    }
  })

  it('A12 a bad date and bad cents', () => {
    expect(rejected(danaExampleSession, add('c4', [inst('2026-02-30', 6000)]))).toEqual({
      kind: 'dateInvalid',
      field: 'on',
    })
    for (const cents of [0, -1, 1.5, 100_000_000]) {
      expect(rejected(danaExampleSession, add('c4', [inst('2026-12-15', cents)]))).toEqual({
        kind: 'amountInvalid',
        field: 'amount',
      })
    }
    expect(rejected(danaExampleSession, add('c4', [inst('2026-12-05', 0), inst('2026-12-15', 6000)]))).toEqual({
      kind: 'amountInvalid',
      field: 'amount',
    })
  })

  it('A13 a request needs neither a plan nor a snapshot', () => {
    const s = ok(emptySession, { type: 'addCost', cost: extraCost({ label: 'Help' }) })
    const added = ok(s, add('c1', [inst('2026-12-15', 6000)]))
    expect(added.timingRequests).toHaveLength(1)
    expect(toForecastInput(added)).toBeNull()
  })

  it('A14 a later date after the plan end is accepted and listed as owed later', () => {
    const s = ok(danaExampleSession, add('c4', [inst('2027-01-05', 6000)]), status('agreedInFull'))
    const r = forecastOf(s)
    expect(end(r, 14)).toEqual(complete(2300))
    expect(r.owedLater).toEqual([{ costId: 'c4', on: '2027-01-05', amount: known(6000) }])
  })
})

describe('statuses and agreed parts (rows S)', () => {
  it('S1 any status can follow any other, and the proposed list never changes', () => {
    const statuses: TimingStatus[] = ['drafted', 'asked', 'refused', 'noAnswer', 'agreedInFull']
    let pairs = 0
    for (const from of statuses) {
      for (const to of statuses) {
        const first = okResult(danaDrafted20Session, status(from))
        const second = okResult(first.session, status(to))
        expect(request(second.session).status).toBe(to)
        expect(request(second.session).proposed).toEqual(split20())
        expect(second.createdId).toBeNull()
        pairs += 1
      }
    }
    expect(pairs).toBe(25)
  })

  it('S2 the agreed part status needs a stored agreed part', () => {
    expect(rejected(danaAsked37Session, status('agreedInPart'))).toEqual({ kind: 'timingAgreedMissing' })
  })

  it('S3 an agreed part makes it the status and leaves the proposed list alone', () => {
    const s = ok(danaAsked37Session, { type: 'setTimingAgreedInPart', costId: 'c4', agreed: split20() })
    expect(request(s).status).toBe('agreedInPart')
    expect(request(s).agreedInPart).toEqual(split20())
    expect(request(s).proposed).toEqual(split37())
    expectE3(forecastOf(s))
  })

  it('S4 an agreed part is checked as a proposed one is', () => {
    expect(rejected(danaAsked37Session, agree([inst('2026-12-05', 4000), inst('2026-12-15', 1900)]))).toEqual({
      kind: 'timingTotalMismatch',
    })
    expect(rejected(danaAsked37Session, agree([inst('2026-12-05', 6000)]))).toEqual({ kind: 'timingLaterNotAfter' })
    expect(rejected(danaAsked37Session, agree([]))).toEqual({ kind: 'timingInstallmentShape' })
  })

  it('S5 a kept agreed part comes back with the status alone', () => {
    const away = ok(
      danaAsked37Session,
      { type: 'setTimingAgreedInPart', costId: 'c4', agreed: split20() },
      status('asked'),
    )
    expect(request(away).agreedInPart).toEqual(split20())
    const back = okResult(away, status('agreedInPart'))
    expect(request(back.session).agreedInPart).toEqual(split20())
    expectE3(forecastOf(back.session))
  })

  it('S6 editing the proposed list is refused only while it is agreed in full', () => {
    const editProposed = (session: Session) =>
      apply(session, { type: 'editTimingRequest', costId: 'c4', proposed: split20() })
    const asked = editProposed(danaAsked37Session)
    if (!asked.ok) throw new Error('rejected')
    expect(request(asked.session).proposed).toEqual(split20())
    const part = editProposed(danaPartAgreed20Session)
    if (!part.ok) throw new Error('rejected')
    expect(request(part.session).proposed).toEqual(split20())
    expect(request(part.session).agreedInPart).toEqual(split20())
    expect(request(part.session).status).toBe('agreedInPart')
    expect(rejected(danaAgreed37Session, { type: 'editTimingRequest', costId: 'c4', proposed: split20() })).toEqual({
      kind: 'timingRequestAgreed',
    })
  })

  it('S7 a cost with no request', () => {
    for (const command of [
      { type: 'editTimingRequest', costId: 'c3', proposed: split20() },
      status('asked', 'c3'),
      { type: 'setTimingAgreedInPart', costId: 'c3', agreed: split20() },
      { type: 'removeTimingRequest', costId: 'c3' },
    ] satisfies Command[]) {
      expect(rejected(danaAsked37Session, command)).toEqual({ kind: 'unknownTimingRequest' })
    }
  })

  it('S8 removing a request restores the original and leaves the cost alone', () => {
    const s = ok(danaAgreed37Session, { type: 'removeTimingRequest', costId: 'c4' })
    expect(s.timingRequests).toEqual([])
    expect(s.costs).toEqual(danaExampleSession.costs)
    const r = forecastOf(s)
    expect(end(r, 7)).toEqual(complete(3300))
    expect(end(r, 14)).toEqual(complete(-3700))
    expect(r.firstShortDay).toEqual({ day: 11, date: '2026-12-11', cents: -700 })
  })
})

describe('the cost guard (rows G)', () => {
  it('G1 a changed amount', () => {
    expect(rejected(danaAsked37Session, edit(costEdit({ amount: known(7000) })))).toEqual({ kind: 'costHasRequest' })
    expect(rejected(danaAsked37Session, edit(costEdit({ amount: { kind: 'unknown' } })))).toEqual({
      kind: 'costHasRequest',
    })
  })

  it('G2 a changed schedule', () => {
    expect(rejected(danaAsked37Session, edit(once({ kind: 'known', date: '2026-12-06' })))).toEqual({
      kind: 'costHasRequest',
    })
    expect(rejected(danaAsked37Session, edit(once({ kind: 'unknown' })))).toEqual({ kind: 'costHasRequest' })
  })

  it('G3 a changed kind', () => {
    expect(rejected(danaAsked37Session, edit(costEdit({ kind: 'everyday' })))).toEqual({ kind: 'costHasRequest' })
  })

  it('G4 a label and the permitted methods can change', () => {
    const s = ok(danaAsked37Session, edit(costEdit({ label: 'Family help', permitted: 'either' })))
    const cost = s.costs.find((c) => c.id === 'c4')
    expect(s.timingRequests).toEqual(danaAsked37Session.timingRequests)
    expect(cost?.label).toBe('Family help')
    expect(cost?.permitted).toBe('either')
    expect(cost?.assigned).toBe('cash')
  })

  it('G5 a cost with a request cannot be removed', () => {
    expect(rejected(danaAsked37Session, { type: 'removeCost', id: 'c4' })).toEqual({ kind: 'costHasRequest' })
    expect(rejected(danaAsked37Session, { type: 'removeCost', id: 'c99' })).toEqual({ kind: 'unknownCost' })
  })

  it('G6 after the request is removed the cost can change again', () => {
    const cleared = ok(danaAsked37Session, { type: 'removeTimingRequest', costId: 'c4' })
    ok(cleared, edit(costEdit({ amount: known(7000) })))
    ok(cleared, { type: 'removeCost', id: 'c4' })
  })

  it('G7 assigning the cost is allowed', () => {
    const s = ok(danaAsked37Session, { type: 'assignCost', id: 'c4', assigned: 'cash' })
    expect(s.timingRequests).toHaveLength(1)
  })
})

describe('paid marks (rows P)', () => {
  it('P1 a split in effect can be marked on either installment date and nowhere else', () => {
    const s = ok(danaAgreed37Session, mark('2026-12-05'), mark('2026-12-15'))
    expect(rejected(s, mark('2026-12-10'))).toEqual({ kind: 'notAnOccurrence' })
    expect(paidOf(s)).toEqual(['2026-12-05', '2026-12-15'])
  })

  it('P2 a full move leaves nothing markable on the original date', () => {
    expect(rejected(danaMovedAllSession, mark('2026-12-05'))).toEqual({ kind: 'notAnOccurrence' })
    expect(paidOf(ok(danaMovedAllSession, mark('2026-12-15')))).toEqual(['2026-12-15'])
  })

  it('P3 while the original is in effect only the original date can be marked', () => {
    const s = ok(danaAsked37Session, mark('2026-12-05'))
    expect(rejected(s, mark('2026-12-15'))).toEqual({ kind: 'notAnOccurrence' })
  })

  it('P4 a move between statuses with equal installments in effect keeps the marks', () => {
    const s = ok(danaAsked37Session, mark('2026-12-05'), status('refused'))
    expect(paidOf(s)).toEqual(['2026-12-05'])
  })

  it('P5 a move to an agreement clears the marks', () => {
    const s = ok(danaAsked37Session, mark('2026-12-05'), status('agreedInFull'))
    expect(paidOf(s)).toEqual([])
  })

  it('P6 a mark on the $23 is never read as the $60', () => {
    const s = ok(danaAgreed37Session, mark('2026-12-05'), status('refused'))
    expect(paidOf(s)).toEqual([])
  })

  it('P7 removing a request clears the marks unless the original was in effect', () => {
    const agreed = ok(danaAgreed37Session, mark('2026-12-05'), status('refused'), {
      type: 'removeTimingRequest',
      costId: 'c4',
    })
    expect(paidOf(agreed)).toEqual([])
    const direct = ok(danaAgreed37Session, mark('2026-12-05'), { type: 'removeTimingRequest', costId: 'c4' })
    expect(paidOf(direct)).toEqual([])
    const original = ok(danaAsked37Session, mark('2026-12-05'), { type: 'removeTimingRequest', costId: 'c4' })
    expect(paidOf(original)).toEqual(['2026-12-05'])
  })

  it('P8 another edit of the cost keeps the marks on a later installment', () => {
    const marked = ok(danaAgreed37Session, mark('2026-12-05'), mark('2026-12-15'))
    const edited = ok(marked, { type: 'editCost', id: 'c4', cost: costEdit({ label: 'Family help' }) })
    expect(paidOf(edited)).toEqual(['2026-12-05', '2026-12-15'])
  })

  it('P9 a new agreed part clears the marks, and the same agreed part keeps them', () => {
    const again = agree(split20())
    const first = ok(danaAgreed37Session, mark('2026-12-05'), again)
    expect(paidOf(first)).toEqual([])
    const repeated = ok(first, mark('2026-12-05'), again)
    expect(paidOf(repeated)).toEqual(['2026-12-05'])
  })
})

describe('the forecast input (rows F)', () => {
  it('F1 a request not agreed adds nothing, even with a kept agreed part', () => {
    for (const session of [
      danaDrafted20Session,
      danaAsked37Session,
      danaRefused37Session,
      danaNoAnswer37Session,
      ok(danaPartAgreed20Session, status('refused')),
    ]) {
      expect(toForecastInput(session)?.effectiveInstallments).toEqual([])
    }
  })

  it('F2 an agreed request gives the existing forecast inputs', () => {
    expect(toForecastInput(danaAgreed20Session)).toEqual(danaAgreed20)
    expect(toForecastInput(danaAgreed37Session)).toEqual(danaAgreed37)
  })

  it('F3 an agreed part gives its own installments', () => {
    expect(toForecastInput(danaPartAgreed20Session)?.effectiveInstallments).toEqual([
      { costId: 'c4', installments: split20() },
    ])
  })

  it('F4 changing the result never changes the session', () => {
    const session = structuredClone(danaAgreed37Session)
    const input = toForecastInput(session)
    const first = input?.effectiveInstallments[0]?.installments[0]
    if (first === undefined) throw new Error('no installment')
    first.cents = 1
    input?.effectiveInstallments.pop()
    expect(session).toEqual(danaAgreed37Session)
  })

  it('F5 no snapshot gives null', () => {
    const s = ok(emptySession, { type: 'addCost', cost: extraCost({ label: 'Help' }) })
    expect(toForecastInput(ok(s, add('c1', moveAll())))).toBeNull()
  })

  it('F6 the forecast of an agreed request is repeatable', () => {
    const before = JSON.stringify(danaAgreed37Session)
    const a = toForecastInput(danaAgreed37Session)
    const b = toForecastInput(danaAgreed37Session)
    if (a === null || b === null) throw new Error('no input')
    expect(forecast(a)).toEqual(forecast(b))
    expect(JSON.stringify(danaAgreed37Session)).toBe(before)
  })

  it('F7 effectiveInstallmentsOf matches the forecast input', () => {
    for (const session of [danaAgreed37Session, danaAgreed20Session, danaAsked37Session, danaExampleSession]) {
      expect(effectiveInstallmentsOf(session)).toEqual(toForecastInput(session)?.effectiveInstallments)
    }
    expect(effectiveInstallmentsOf(danaAgreed37Session)).toHaveLength(1)
    expect(effectiveInstallmentsOf(danaAgreed20Session)).toHaveLength(1)
    expect(effectiveInstallmentsOf(danaAsked37Session)).toEqual([])
    expect(effectiveInstallmentsOf(danaExampleSession)).toEqual([])
  })
})

describe('which request (rows N)', () => {
  it('N1 a request is found by its cost id, whatever order they were added in', () => {
    const forward = ok(base(), add('c4', split20()), add('c5', secondSplit))
    const backward = ok(base(), add('c5', secondSplit), add('c4', split20()))
    for (const s of [forward, backward]) {
      expect(findTimingRequest(s, 'c4')?.proposed).toEqual(split20())
      expect(findTimingRequest(s, 'c5')?.proposed).toEqual(secondSplit)
      expect(findTimingRequest(s, 'c3')).toBeUndefined()
      expect(findTimingRequest(s, 'c99')).toBeUndefined()
    }
  })

  it('N2 removing one request leaves the other and takes no other place', () => {
    const s = ok(base(), add('c4', split20()), add('c5', secondSplit), { type: 'removeTimingRequest', costId: 'c4' })
    expect(findTimingRequest(s, 'c4')).toBeUndefined()
    expect(findTimingRequest(s, 'c5')?.proposed).toEqual(secondSplit)
    expect(s.timingRequests).toHaveLength(1)
  })
})
