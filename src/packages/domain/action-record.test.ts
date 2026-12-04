// Unit suite action-record: rows E1 to E4, E6 to E9 and A1 to A18 of ticket 22.
import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import { danaExampleSession } from './fixtures'
import { forecast } from './forecast'
import { emptySession, isEmptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type {
  ActionInput,
  ActionRecord,
  Amount,
  ApplyResult,
  Command,
  CostInput,
  Rejection,
  Session,
  SnapshotInput,
} from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const unknownDate = { kind: 'unknown' } as const
const on = (date: string) => ({ kind: 'known', date }) as const
const notReported = { reported: false, on: unknownDate } as const

/** The help record of the I/O table. */
const help = (over: Partial<ActionInput> = {}): ActionInput => ({
  subject: 'assistance',
  routeId: 'california',
  channel: 'online',
  started: { reported: true, on: on('2026-12-02') },
  submitted: { reported: true, on: unknownDate },
  evidenceHeld: false,
  verificationRequested: notReported,
  response: notReported,
  issued: 'unknown',
  usable: 'unknown',
  access: 'notApplicable',
  note: null,
  ...over,
})
/** The card record of the I/O table. */
const card = (over: Partial<ActionInput> = {}): ActionInput => ({
  subject: 'cardBalanceReturn',
  routeId: null,
  channel: null,
  started: notReported,
  submitted: { reported: true, on: unknownDate },
  evidenceHeld: false,
  verificationRequested: notReported,
  response: notReported,
  issued: 'unknown',
  usable: 'no',
  access: 'unavailable',
  note: null,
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
const snap = (cash: number, cardCents: number, access: 'available' | 'unavailable' | 'unknown'): SnapshotInput => ({
  time: null,
  cash: known(cash),
  card: { amount: known(cardCents), access },
})
/** A 14 day plan from 2026-12-01 with a count. */
const base = (cash: number, cardCents: number, access: 'available' | 'unavailable' | 'unknown'): Session => {
  const planned = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }).session
  return ok(planned, { type: 'setSnapshot', snapshot: snap(cash, cardCents, access) }).session
}
const add = (session: Session, action: ActionInput): Session => ok(session, { type: 'addAction', action }).session
const inputOf = (record: ActionRecord): ActionInput => {
  const { id: _id, ...rest } = record
  return rest
}
const forecastOf = (session: Session) => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('no forecast input')
  return forecast(input)
}
const costInput = (over: Partial<CostInput> = {}): CostInput => ({
  label: 'Food',
  amount: known(600),
  schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-05' } },
  permitted: 'either',
  assigned: 'unassigned',
  kind: 'everyday',
  issuer: 'notApplicable',
  ...over,
})

describe('records never change a figure', () => {
  it('E1 a card record on a card that cannot be used adds nothing', () => {
    const before = base(0, 5000, 'unavailable')
    const after = add(before, card())
    const result = forecastOf(after)
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 0 })
    for (const day of result.days) {
      expect(day.card).toEqual({ kind: 'unavailable', missing: [{ reason: 'cardAccessUnavailable' }] })
      expect(day.combined).toEqual({ kind: 'complete', cents: 0 })
    }
    expect(toForecastInput(after)).toEqual(toForecastInput(before))
  })

  it('E2 issued yes and usable no change no figure', () => {
    const first = add(base(0, 5000, 'unavailable'), card())
    const before = toForecastInput(first)
    const edited = ok(first, { type: 'editAction', id: 'a1', action: card({ issued: 'yes', usable: 'no' }) }).session
    expect(forecastOf(edited).usableTotal).toEqual({ kind: 'complete', cents: 0 })
    expect(toForecastInput(edited)).toEqual(before)
  })

  it('E3 the money counts once, and only through a new snapshot', () => {
    const edited = ok(add(base(0, 5000, 'unavailable'), card()), {
      type: 'editAction',
      id: 'a1',
      action: card({ issued: 'yes', usable: 'no' }),
    }).session
    const counted = ok(edited, {
      type: 'replaceSnapshot',
      asOf: '2026-12-01',
      snapshot: snap(5000, 0, 'available'),
    }).session
    const result = forecastOf(counted)
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 5000 })
    expect(result.days[0]?.combined).toEqual({ kind: 'complete', cents: 5000 })
    expect(result.days.at(-1)?.combined).toEqual({ kind: 'complete', cents: 5000 })
    expect(counted.actionRecords).toEqual(edited.actionRecords)
  })

  it('E4 a record access of available does not confirm the snapshot access', () => {
    const session = add(base(0, 5000, 'unknown'), card({ access: 'available' }))
    expect(forecastOf(session).usableTotal).toEqual({
      kind: 'partial',
      cents: 0,
      missing: [{ reason: 'cardAccessUnconfirmed' }],
    })
    expect(session.actionRecords[0]?.access).toBe('available')
  })

  it('E8 an approved, issued, usable response changes no figure on Dana', () => {
    const withRecord = add(
      danaExampleSession,
      help({
        response: { reported: true, on: on('2026-12-05') },
        responseKind: 'approved',
        issued: 'yes',
        usable: 'yes',
      }),
    )
    expect(forecastOf(withRecord)).toEqual(forecastOf(danaExampleSession))
    const result = forecastOf(withRecord)
    expect(result.days.find((d) => d.day === 7)?.combined).toEqual({ kind: 'complete', cents: 3300 })
    expect(result.days.find((d) => d.day === 11)?.combined).toEqual({ kind: 'complete', cents: -700 })
    expect(result.days.find((d) => d.day === 14)?.combined).toEqual({ kind: 'complete', cents: -3700 })
    expect(result.usableTotal).toEqual({ kind: 'complete', cents: 17800 })
  })

  it('E9 issued-benefit status does not offset a food cost', () => {
    const withRecord = add(danaExampleSession, help({ issued: 'yes', usable: 'yes' }))
    expect(withRecord.costs).toEqual(danaExampleSession.costs)
    const food = withRecord.costs.find((c) => c.label === 'Food')
    expect(food?.amount).toEqual(known(600))
    expect(food?.schedule.kind).toBe('daily')
  })

  it('A18 the forecast input has the same six keys with a record', () => {
    const input = toForecastInput(add(danaExampleSession, help()))
    expect(Object.keys(input ?? {}).toSorted()).toEqual([
      'confirmedTerms',
      'costs',
      'effectiveInstallments',
      'snapshot',
      'window',
      'withdrawals',
    ])
  })
})

describe('adding, editing and removing', () => {
  it('E6 a submission is kept with no receipt and no date', () => {
    const session = add(base(0, 0, 'available'), help())
    const stored = session.actionRecords[0]
    expect(stored?.submitted).toEqual({ reported: true, on: { kind: 'unknown' } })
    expect(stored?.evidenceHeld).toBe(false)
  })

  it('E7 a later verification request does not change the submission', () => {
    const first = add(base(0, 0, 'available'), help())
    const edited = ok(first, {
      type: 'editAction',
      id: 'a1',
      action: help({ verificationRequested: { reported: true, on: on('2026-12-08') } }),
    }).session
    const before = first.actionRecords[0]
    const after = edited.actionRecords[0]
    expect(after?.submitted).toEqual(before?.submitted)
    expect(after?.verificationRequested).toEqual({ reported: true, on: on('2026-12-08') })
    expect({ ...after, verificationRequested: before?.verificationRequested }).toEqual(before)
  })

  it('A1 the first record of an empty session', () => {
    const result = ok(emptySession, { type: 'addAction', action: help() })
    expect(result.createdId).toBe('a1')
    expect(result.session.nextId).toBe(2)
    expect(result.session.actionRecords).toEqual([{ id: 'a1', ...help() }])
    expect(result.session.plan).toBeNull()
  })

  it('A2 a cost and a record share one id counter', () => {
    const planned = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }).session
    const withCost = ok(planned, { type: 'addCost', cost: costInput() })
    expect(withCost.createdId).toBe('c1')
    const withRecord = ok(withCost.session, { type: 'addAction', action: help() })
    expect(withRecord.createdId).toBe('a2')
    expect(withRecord.session.nextId).toBe(3)
  })

  it('A3 an unknown id is rejected for edit and for remove', () => {
    expect(rejected(emptySession, { type: 'editAction', id: 'a9', action: help() })).toEqual({
      kind: 'unknownAction',
    })
    expect(rejected(emptySession, { type: 'removeAction', id: 'a9' })).toEqual({ kind: 'unknownAction' })
  })

  it('A16 a rejection returns the object passed in', () => {
    const result = apply(emptySession, { type: 'removeAction', id: 'a9' })
    expect(result.ok).toBe(false)
    expect(result.session).toBe(emptySession)
  })

  it('A4 each of the seven facts changes alone', () => {
    const start = add(base(0, 0, 'available'), help())
    const oldRecord = inputOf(start.actionRecords[0]!)
    const before = toForecastInput(start)
    const changes: Partial<ActionInput>[] = [
      { started: { reported: true, on: on('2026-12-03') } },
      { submitted: notReported },
      { evidenceHeld: true },
      { verificationRequested: { reported: true, on: on('2026-12-08') } },
      { response: { reported: true, on: unknownDate } },
      { issued: 'yes' },
      { usable: 'yes' },
    ]
    for (const change of changes) {
      const edited = ok(start, { type: 'editAction', id: 'a1', action: { ...oldRecord, ...change } }).session
      expect(edited.actionRecords[0]).toEqual({ id: 'a1', ...oldRecord, ...change })
      expect(toForecastInput(edited)).toEqual(before)
    }
  })

  it('A5 a known date on a fact that is not reported', () => {
    const cases: [Partial<ActionInput>, string][] = [
      [{ started: { reported: false, on: on('2026-12-03') } }, 'started'],
      [{ submitted: { reported: false, on: on('2026-12-03') } }, 'submitted'],
      [{ verificationRequested: { reported: false, on: on('2026-12-03') } }, 'verificationRequested'],
      [{ response: { reported: false, on: on('2026-12-03') } }, 'response'],
    ]
    for (const [over, field] of cases) {
      expect(rejected(emptySession, { type: 'addAction', action: help(over) })).toEqual({
        kind: 'dateWithoutReport',
        field,
      })
    }
  })

  it('A6 a date that is not a real date', () => {
    for (const date of ['2026-02-30', '2026-12-1']) {
      expect(
        rejected(emptySession, { type: 'addAction', action: help({ started: { reported: true, on: on(date) } }) }),
      ).toEqual({ kind: 'dateInvalid', field: 'started' })
    }
  })

  it('A7 an assistance record needs a route and a channel written as ids', () => {
    for (const over of [
      { routeId: null },
      { routeId: 'California' },
      { routeId: 'california', channel: 'In Person' },
    ]) {
      expect(rejected(emptySession, { type: 'addAction', action: help(over) })).toEqual({ kind: 'actionRouteInvalid' })
    }
  })

  it('A8 a card record has no route and no channel', () => {
    for (const over of [{ routeId: 'california' }, { channel: 'online' }]) {
      expect(rejected(emptySession, { type: 'addAction', action: card(over) })).toEqual({
        kind: 'actionRouteNotAllowed',
      })
    }
  })

  it('A9 access must match the subject', () => {
    expect(rejected(emptySession, { type: 'addAction', action: help({ access: 'available' }) })).toEqual({
      kind: 'actionAccessMismatch',
    })
    expect(rejected(emptySession, { type: 'addAction', action: card({ access: 'notApplicable' }) })).toEqual({
      kind: 'actionAccessMismatch',
    })
  })

  it('A10 an answer kind needs a reported answer', () => {
    expect(rejected(emptySession, { type: 'addAction', action: help({ responseKind: 'approved' }) })).toEqual({
      kind: 'responseKindWithoutResponse',
    })
    const stored = add(emptySession, help({ response: { reported: true, on: unknownDate }, responseKind: 'approved' }))
      .actionRecords[0]
    expect(stored?.responseKind).toBe('approved')
  })

  it('A11 the note is trimmed and capped at 200 characters', () => {
    const note = (text: string | null) => add(emptySession, help({ note: text })).actionRecords[0]?.note
    expect(note('x'.repeat(200))).toBe('x'.repeat(200))
    expect(rejected(emptySession, { type: 'addAction', action: help({ note: 'x'.repeat(201) }) })).toEqual({
      kind: 'noteTooLong',
    })
    expect(note('   ')).toBeNull()
    expect(note('  Ask about the paper form ')).toBe('Ask about the paper form')
  })

  it('A12 six records are the most, and an edit is still allowed', () => {
    let session = emptySession
    for (let i = 0; i < 6; i += 1) session = add(session, help())
    expect(session.actionRecords).toHaveLength(6)
    expect(rejected(session, { type: 'addAction', action: help() })).toEqual({ kind: 'tooManyActions' })
    expect(ok(session, { type: 'editAction', id: 'a3', action: help({ evidenceHeld: true }) }).ok).toBe(true)
  })

  it('A13 removing a record keeps the other ids, their order and nextId', () => {
    let session = emptySession
    for (let i = 0; i < 3; i += 1) session = add(session, help())
    const removed = ok(session, { type: 'removeAction', id: 'a1' }).session
    expect(removed.actionRecords.map((r) => r.id)).toEqual(['a2', 'a3'])
    expect(removed.nextId).toBe(session.nextId)
  })

  it('A14 no other command changes the records', () => {
    const planned = ok(emptySession, { type: 'setPlan', start: '2026-12-01', lengthDays: 14 }).session
    const withCost = ok(planned, { type: 'addCost', cost: costInput() }).session
    const counted = ok(withCost, { type: 'setSnapshot', snapshot: snap(1000, 0, 'available') }).session
    const start = add(counted, help())
    const commands: Command[] = [
      { type: 'lockDayOne' },
      { type: 'markPaid', costId: 'c1', on: '2026-12-05' },
      { type: 'replaceSnapshot', asOf: '2026-12-02', snapshot: snap(2000, 0, 'available') },
      { type: 'addCost', cost: costInput({ label: 'Bus' }) },
      { type: 'setPlan', start: '2026-12-01', lengthDays: 21 },
    ]
    for (const command of commands) {
      expect(ok(start, command).session.actionRecords).toEqual(start.actionRecords)
    }
  })

  it('A15 a record is work, and clear drops it', () => {
    const session = add(emptySession, help())
    expect(isEmptySession(session)).toBe(false)
    const cleared = ok(session, { type: 'clear' }).session
    expect(cleared.actionRecords).toEqual([])
    expect(cleared.nextId).toBe(1)
  })

  it('A17 no order between dates is checked', () => {
    const result = apply(emptySession, {
      type: 'addAction',
      action: help({
        started: { reported: true, on: on('2026-12-05') },
        response: { reported: true, on: on('2026-12-01') },
      }),
    })
    expect(result.ok).toBe(true)
  })
})
