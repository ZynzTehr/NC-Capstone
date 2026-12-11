// Unit suite hardship: rows E, A, T, S, L, R, F and P of ticket 18, plus approved triage rows for monthly costs, bank pocket and stepLedgers.
// Expected values for E1 to E3 are literals from the PRD's Renee table; F1 to F14 are worked by hand in ticket 18 and never edited to fit the code.
import { describe, expect, it } from 'vite-plus/test'
import { apply } from './apply'
import {
  danaAsked37Session,
  danaExampleSession,
  reneeConfirmed15,
  reneeConfirmedFromDay15,
  reneeConfirmedFromDay15Session,
  reneeConfirmedSession,
  reneeDraftedSession,
  reneeExampleSession,
  reneeOriginal,
  reneeReturnDay9EndSession,
} from './fixtures'
import { forecast, stepLedgers } from './forecast'
import { formatMoney } from './format-money'
import {
  confirmedTermsOf,
  hardshipQuestionIds,
  hardshipTermsFault,
  MAX_REPORTED_EXTRAS,
  normalizedTerms,
} from './hardship'
import { howLong } from './how-long'
import { emptySession } from './session'
import { toForecastInput } from './to-forecast-input'
import type {
  Amount,
  ApplyResult,
  Command,
  ConfirmedHardship,
  CostInput,
  CostKind,
  DateValue,
  ForecastInput,
  ForecastResult,
  HardshipStatus,
  HardshipTermsInput,
  LocalDate,
  Projected,
  Rejection,
  ReportedExtra,
  Session,
} from './types'
import { MAX_CENTS } from './types'

const known = (cents: number): Amount => ({ kind: 'known', cents })
const unknownAmt: Amount = { kind: 'unknown' }
const notEnteredAmt: Amount = { kind: 'notEntered' }
const notApplicableAmt: Amount = { kind: 'notApplicable' }
const on = (date: LocalDate): DateValue => ({ kind: 'known', date })
const unknownDate: DateValue = { kind: 'unknown' }

const baseConfirmed: ConfirmedHardship = {
  confirmedOn: on('2026-12-02'),
  from: '2026-12-09',
  through: on('2026-12-09'),
  payment: 1500,
}

const baseTerms = (patch: Partial<HardshipTermsInput> = {}): HardshipTermsInput => ({
  proposed: known(1500),
  unknownTerms: [],
  reportedExtras: [],
  confirmed: null,
  ...patch,
})

const okResult = (session: Session, command: Command): Extract<ApplyResult, { ok: true }> => {
  const result = apply(session, command)
  if (!result.ok) throw new Error(`unexpected rejection: ${result.rejection.kind}`)
  return result
}

const ok = (session: Session, ...commands: Command[]): Session => {
  let current = session
  for (const command of commands) current = okResult(current, command).session
  return current
}

const rejected = (session: Session, command: Command): Rejection => {
  const result = apply(session, command)
  if (result.ok) throw new Error(`expected rejection for ${command.type}`)
  expect(result.session).toBe(session)
  return result.rejection
}

const forecastOf = (session: Session): ForecastResult => {
  const input = toForecastInput(session)
  if (input === null) throw new Error('expected forecast input')
  return forecast(input)
}

const dayBalance = (result: ForecastResult, day: number): Projected => {
  const entry = result.days.find((d) => d.day === day)
  if (entry === undefined) throw new Error(`missing day ${day}`)
  return entry.combined
}

const dayCents = (result: ForecastResult, fromDay: number, toDay: number): number[] => {
  const out: number[] = []
  for (let day = fromDay; day <= toDay; day += 1) {
    const p = dayBalance(result, day)
    if (p.kind !== 'complete' && p.kind !== 'partial') throw new Error(`day ${day} has no figure`)
    out.push(p.cents)
  }
  return out
}

const deepFreeze = <T>(value: T): T => {
  if (value !== null && typeof value === 'object') {
    Object.freeze(value)
    for (const v of Object.values(value)) deepFreeze(v)
  }
  return value
}

const cardCost = (patch: Partial<CostInput> = {}): CostInput => ({
  label: 'Card minimum',
  amount: known(4000),
  schedule: { kind: 'once', on: on('2026-12-09') },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'currentCardMinimum',
  issuer: 'original',
  ...patch,
})

const reneeLabelOf = (session: Session) => (id: string) => session.costs.find((c) => c.id === id)?.label ?? id

const ALL_STATUSES: readonly HardshipStatus[] = [
  'drafted',
  'asked',
  'pending',
  'offered',
  'accepted',
  'confirmedEffective',
  'refused',
  'noAnswer',
]

const checkBaseline = (session: Session): void => {
  const input = toForecastInput(session)
  expect(input?.confirmedTerms).toEqual([])
  const res = forecastOf(session)
  expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
  expect(dayBalance(res, 9)).toEqual({ kind: 'complete', cents: 2000 })
  expect(dayBalance(res, 11)).toEqual({ kind: 'complete', cents: 0 })
  expect(dayBalance(res, 13)).toEqual({ kind: 'complete', cents: -2000 })
  expect(dayBalance(res, 14)).toEqual({ kind: 'complete', cents: -3000 })
  expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
  expect(res.gapCents).toBe(3000)
}

const c2Input = (patch: Partial<CostInput> = {}): CostInput => ({
  label: 'Credit card minimum',
  amount: known(4000),
  schedule: { kind: 'once', on: on('2026-12-09') },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'currentCardMinimum',
  issuer: 'original',
  ...patch,
})

const withConfirmed = (session: Session, extras: ReportedExtra[], through: DateValue = on('2026-12-09')): Session =>
  ok(session, {
    type: 'editHardshipRequest',
    terms: baseTerms({
      confirmed: { ...baseConfirmed, through },
      reportedExtras: extras,
    }),
  })

describe('hardship', () => {
  describe("the PRD's Renee table (rows E)", () => {
    it('E1 no request and every non-confirmed status keep the original Renee baseline', () => {
      checkBaseline(reneeExampleSession)
      const withTerms = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ confirmed: baseConfirmed }),
      })
      const nonConfirmed: HardshipStatus[] = [
        'drafted',
        'asked',
        'pending',
        'offered',
        'accepted',
        'refused',
        'noAnswer',
      ]
      for (const status of nonConfirmed) {
        checkBaseline(ok(withTerms, { type: 'setHardshipStatus', status }))
      }
    })

    it('E2 reneeConfirmedSession replaces Day 9 $40 with $15 once and matches the PRD table', () => {
      const input = toForecastInput(reneeConfirmedSession)
      expect(input?.confirmedTerms).toEqual([
        { costId: 'c2', from: '2026-12-09', through: on('2026-12-09'), payment: 1500, extras: [] },
      ])
      const res = forecastOf(reneeConfirmedSession)
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayCents(res, 8, 14)).toEqual([7000, 4500, 3500, 2500, 1500, 500, -500])
      expect(res.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
      expect(res.gapCents).toBe(500)
    })

    it('E3 reneeConfirmedFromDay15Session leaves Day 9 unchanged', () => {
      const res = forecastOf(reneeConfirmedFromDay15Session)
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayBalance(res, 9)).toEqual({ kind: 'complete', cents: 2000 })
      expect(dayBalance(res, 11)).toEqual({ kind: 'complete', cents: 0 })
      expect(dayBalance(res, 13)).toEqual({ kind: 'complete', cents: -2000 })
      expect(dayBalance(res, 14)).toEqual({ kind: 'complete', cents: -3000 })
      expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
      expect(res.owedLater).toEqual([])
    })

    it('E3b Day 15 start with unknown through date leaves every day complete when nothing matches', () => {
      const s = ok(reneeConfirmedFromDay15Session, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: { confirmedOn: on('2026-12-02'), from: '2026-12-15', through: unknownDate, payment: 1500 },
        }),
      })
      const res = forecastOf(s)
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayBalance(res, 9)).toEqual({ kind: 'complete', cents: 2000 })
      expect(dayBalance(res, 14)).toEqual({ kind: 'complete', cents: -3000 })
      expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
    })

    it('E3c confirmed from Day 10 through Day 14 leaves Day 9 unchanged', () => {
      const s = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: { confirmedOn: on('2026-12-02'), from: '2026-12-10', through: on('2026-12-14'), payment: 1500 },
        }),
      })
      const res = forecastOf(s)
      expect(dayBalance(res, 9)).toEqual({ kind: 'complete', cents: 2000 })
      expect(dayBalance(res, 14)).toEqual({ kind: 'complete', cents: -3000 })
      expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
    })

    it('E3d confirmed from Day 2 through Day 8 leaves Day 9 unchanged', () => {
      const s = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: { confirmedOn: on('2026-12-02'), from: '2026-12-02', through: on('2026-12-08'), payment: 1500 },
        }),
      })
      const res = forecastOf(s)
      expect(dayBalance(res, 9)).toEqual({ kind: 'complete', cents: 2000 })
      expect(dayBalance(res, 14)).toEqual({ kind: 'complete', cents: -3000 })
      expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
    })

    it('E4 extra of unknown amount on Day 9 marks Day 9 to Day 14 partial with extraMissing', () => {
      const s = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: baseConfirmed,
          reportedExtras: [{ amount: unknownAmt, on: on('2026-12-09') }],
        }),
      })
      const res = forecastOf(s)
      expect(dayBalance(res, 8)).toEqual({ kind: 'complete', cents: 7000 })
      expect(dayCents(res, 9, 14)).toEqual([4500, 3500, 2500, 1500, 500, -500])
      for (let d = 9; d <= 14; d += 1) {
        expect(dayBalance(res, d)).toEqual({
          kind: 'partial',
          cents: dayCents(res, d, d)[0],
          missing: [{ reason: 'extraMissing', costId: 'c2' }],
        })
      }
      expect(res.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
      expect(formatMoney(dayBalance(res, 14), reneeLabelOf(s))).toEqual({
        figure: '−$5 short',
        lines: ['does not include: a fee or catch-up amount for Credit card minimum, amount or date not known'],
      })
    })

    it('E4b extra of $5 with unknown date marks every day from Day 1 partial without subtracting $5', () => {
      const s = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: baseConfirmed,
          reportedExtras: [{ amount: known(500), on: unknownDate }],
        }),
      })
      const res = forecastOf(s)
      for (const day of res.days) {
        expect(day.combined.kind).toBe('partial')
        if (day.combined.kind === 'partial') {
          expect(day.combined.missing).toEqual([{ reason: 'extraMissing', costId: 'c2' }])
        }
      }
      expect(dayBalance(res, 1)).toEqual({
        kind: 'partial',
        cents: 14000,
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })
      expect(dayBalance(res, 8)).toEqual({
        kind: 'partial',
        cents: 7000,
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })
      expect(dayBalance(res, 9)).toEqual({
        kind: 'partial',
        cents: 4500,
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })
      expect(dayBalance(res, 14)).toEqual({
        kind: 'partial',
        cents: -500,
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })
    })

    it('E5 separate later minimum with unknown amount keeps Day 12 to Day 14 partial with costAmountMissing', () => {
      const s = ok(reneeConfirmedSession, {
        type: 'addCost',
        cost: cardCost({
          label: 'Next card minimum',
          amount: unknownAmt,
          schedule: { kind: 'once', on: on('2026-12-12') },
        }),
      })
      const res = forecastOf(s)
      expect(dayBalance(res, 9)).toEqual({ kind: 'complete', cents: 4500 })
      expect(dayBalance(res, 10)).toEqual({ kind: 'complete', cents: 3500 })
      expect(dayBalance(res, 11)).toEqual({ kind: 'complete', cents: 2500 })
      expect(dayBalance(res, 12)).toEqual({
        kind: 'partial',
        cents: 1500,
        missing: [{ reason: 'costAmountMissing', costId: 'c3' }],
      })
      expect(dayBalance(res, 13)).toEqual({
        kind: 'partial',
        cents: 500,
        missing: [{ reason: 'costAmountMissing', costId: 'c3' }],
      })
      expect(dayBalance(res, 14)).toEqual({
        kind: 'partial',
        cents: -500,
        missing: [{ reason: 'costAmountMissing', costId: 'c3' }],
      })
      expect(res.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
      expect(formatMoney(dayBalance(res, 14), reneeLabelOf(s)).lines).toEqual([
        'does not include: Next card minimum, amount not known',
      ])
    })

    it('E6 rejects disallowed cost kinds and preserves their reported facts', () => {
      const disallowed: CostKind[] = [
        'oldDormant',
        'collector',
        'courtOrdered',
        'uncertain',
        'otherBill',
        'everyday',
        'voluntaryHousehold',
      ]
      for (const kind of disallowed) {
        const added = okResult(reneeExampleSession, {
          type: 'addCost',
          cost: {
            label: `Bill ${kind}`,
            amount: known(3000),
            schedule: { kind: 'once', on: on('2026-12-10') },
            permitted: 'cash',
            assigned: 'cash',
            kind,
            issuer: 'notApplicable',
          },
        })
        const costId = added.createdId!
        const before = added.session.costs.find((c) => c.id === costId)
        expect(rejected(added.session, { type: 'addHardshipRequest', costId, terms: baseTerms() })).toEqual({
          kind: 'hardshipKindNotAllowed',
        })
        expect(added.session.hardshipRequest).toBeNull()
        expect(added.session.costs.find((c) => c.id === costId)).toEqual(before)
      }
    })

    it('E7 allows one hardship request per session until removed', () => {
      const addedC3 = okResult(reneeExampleSession, { type: 'addCost', cost: cardCost({ label: 'Second card' }) })
      const c3 = addedC3.createdId!
      const withOne = ok(addedC3.session, { type: 'addHardshipRequest', costId: 'c2', terms: baseTerms() })
      expect(rejected(withOne, { type: 'addHardshipRequest', costId: 'c2', terms: baseTerms() })).toEqual({
        kind: 'hardshipRequestExists',
      })
      expect(rejected(withOne, { type: 'addHardshipRequest', costId: c3, terms: baseTerms() })).toEqual({
        kind: 'hardshipRequestExists',
      })
      const removed = ok(withOne, { type: 'removeHardshipRequest' })
      const onC3 = ok(removed, { type: 'addHardshipRequest', costId: c3, terms: baseTerms() })
      expect(onC3.hardshipRequest?.costId).toBe(c3)
    })
  })

  describe('adding a request (rows A)', () => {
    it('A1 adds a drafted request on a deep-frozen session without mutating it', () => {
      const frozen = deepFreeze(structuredClone(reneeExampleSession))
      const res = okResult(frozen, { type: 'addHardshipRequest', costId: 'c2', terms: baseTerms() })
      expect(res.createdId).toBeNull()
      expect(res.session.hardshipRequest).toEqual({
        costId: 'c2',
        proposed: known(1500),
        unknownTerms: [],
        reportedExtras: [],
        confirmed: null,
        status: 'drafted',
      })
      expect(res.session.nextId).toBe(3)
      expect(res.session.costs).toEqual(frozen.costs)
      expect(frozen.hardshipRequest).toBeNull()
    })

    it('A2 rejects everyday cost c1 with hardshipKindNotAllowed', () => {
      expect(rejected(reneeExampleSession, { type: 'addHardshipRequest', costId: 'c1', terms: baseTerms() })).toEqual({
        kind: 'hardshipKindNotAllowed',
      })
    })

    it('A3 rejects missing cost c9 with unknownCost', () => {
      expect(rejected(reneeExampleSession, { type: 'addHardshipRequest', costId: 'c9', terms: baseTerms() })).toEqual({
        kind: 'unknownCost',
      })
    })

    it('A4 checks hardshipRequestExists before unknownCost', () => {
      expect(rejected(reneeDraftedSession, { type: 'addHardshipRequest', costId: 'c9', terms: baseTerms() })).toEqual({
        kind: 'hardshipRequestExists',
      })
    })

    it('A5 rejects card minimum with issuer other or unknown', () => {
      for (const issuer of ['other', 'unknown'] as const) {
        const added = okResult(reneeExampleSession, { type: 'addCost', cost: cardCost({ issuer }) })
        expect(
          rejected(added.session, { type: 'addHardshipRequest', costId: added.createdId!, terms: baseTerms() }),
        ).toEqual({ kind: 'hardshipIssuerNotAllowed' })
      }
    })

    it('A6 accepts a request with no plan and no snapshot', () => {
      const added = okResult(emptySession, { type: 'addCost', cost: cardCost() })
      const withReq = ok(added.session, { type: 'addHardshipRequest', costId: added.createdId!, terms: baseTerms() })
      expect(withReq.hardshipRequest?.costId).toBe(added.createdId)
    })

    it('A7 accepts a card minimum whose amount and date are unknown', () => {
      const added = okResult(reneeExampleSession, {
        type: 'addCost',
        cost: cardCost({ amount: unknownAmt, schedule: { kind: 'once', on: unknownDate } }),
      })
      const withReq = ok(added.session, { type: 'addHardshipRequest', costId: added.createdId!, terms: baseTerms() })
      expect(withReq.hardshipRequest?.costId).toBe(added.createdId)
    })

    it('A8 removeHardshipRequest clears the request and a second remove gives noHardshipRequest', () => {
      const added = ok(reneeExampleSession, { type: 'addHardshipRequest', costId: 'c2', terms: baseTerms() })
      const removed = okResult(added, { type: 'removeHardshipRequest' })
      expect(removed.createdId).toBeNull()
      expect(removed.session).toEqual(reneeExampleSession)
      expect(rejected(removed.session, { type: 'removeHardshipRequest' })).toEqual({ kind: 'noHardshipRequest' })
    })

    it('A9 checks cost kind before issuer when both fail', () => {
      const added = okResult(reneeExampleSession, {
        type: 'addCost',
        cost: cardCost({ kind: 'collector', issuer: 'notApplicable' }),
      })
      expect(
        rejected(added.session, { type: 'addHardshipRequest', costId: added.createdId!, terms: baseTerms() }),
      ).toEqual({ kind: 'hardshipKindNotAllowed' })
    })
  })

  describe('checking the terms (rows T)', () => {
    it('T1 rejects notApplicable proposed amount', () => {
      expect(
        rejected(reneeExampleSession, {
          type: 'addHardshipRequest',
          costId: 'c2',
          terms: baseTerms({ proposed: notApplicableAmt }),
        }),
      ).toEqual({ kind: 'notApplicableNotAllowed', field: 'proposed' })
    })

    it('T2 validates proposed amount bounds and allows 0, MAX_CENTS, unknown and notEntered', () => {
      for (const bad of [-1, 1.5, MAX_CENTS + 1]) {
        expect(
          rejected(reneeExampleSession, {
            type: 'addHardshipRequest',
            costId: 'c2',
            terms: baseTerms({ proposed: known(bad) }),
          }),
        ).toEqual({ kind: 'amountInvalid', field: 'proposed' })
      }
      for (const good of [known(0), known(MAX_CENTS), unknownAmt, notEnteredAmt]) {
        const s = ok(reneeExampleSession, {
          type: 'addHardshipRequest',
          costId: 'c2',
          terms: baseTerms({ proposed: good }),
        })
        expect(s.hardshipRequest?.proposed).toEqual(good)
      }
    })

    it('T3 stores a proposed amount larger than the original minimum without comparing or changing the forecast', () => {
      const s = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ proposed: known(5000) }),
      })
      expect(s.hardshipRequest?.proposed).toEqual(known(5000))
      expect(forecastOf(s)).toEqual(forecastOf(reneeExampleSession))
    })

    it('T4 validates, deduplicates and orders unknownTerms by hardshipQuestionIds', () => {
      expect(hardshipQuestionIds).toEqual([
        'dates',
        'requiredPayments',
        'interest',
        'fees',
        'restrictions',
        'creditReporting',
        'catchUp',
        'confirmation',
      ])
      expect(
        rejected(reneeExampleSession, {
          type: 'addHardshipRequest',
          costId: 'c2',
          terms: baseTerms({ unknownTerms: ['speed'] }),
        }),
      ).toEqual({ kind: 'hardshipTermInvalid' })
      const deduped = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ unknownTerms: ['fees', 'dates', 'fees'] }),
      })
      expect(deduped.hardshipRequest?.unknownTerms).toEqual(['dates', 'fees'])
      const allReversed = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ unknownTerms: [...hardshipQuestionIds].toReversed() }),
      })
      expect(allReversed.hardshipRequest?.unknownTerms).toEqual([...hardshipQuestionIds])
      const empty = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ unknownTerms: [] }),
      })
      expect(empty.hardshipRequest?.unknownTerms).toEqual([])
    })

    it('T5 enforces MAX_REPORTED_EXTRAS = 2', () => {
      expect(MAX_REPORTED_EXTRAS).toBe(2)
      const one: ReportedExtra = { amount: known(500), on: on('2026-12-09') }
      expect(
        rejected(reneeExampleSession, {
          type: 'addHardshipRequest',
          costId: 'c2',
          terms: baseTerms({ reportedExtras: [one, one, one] }),
        }),
      ).toEqual({ kind: 'tooManyExtras' })
      const two = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ reportedExtras: [one, one] }),
      })
      expect(two.hardshipRequest?.reportedExtras).toHaveLength(2)
    })

    it('T6 validates each extra amount before its date with index and field', () => {
      const good: ReportedExtra = { amount: known(500), on: on('2026-12-09') }
      expect(
        hardshipTermsFault(baseTerms({ reportedExtras: [good, { amount: notApplicableAmt, on: on('2026-12-10') }] })),
      ).toEqual({ kind: 'extraInvalid', index: 1, field: 'amount' })
      expect(hardshipTermsFault(baseTerms({ reportedExtras: [{ amount: known(1.5), on: on('2026-12-09') }] }))).toEqual(
        { kind: 'extraInvalid', index: 0, field: 'amount' },
      )
      expect(hardshipTermsFault(baseTerms({ reportedExtras: [{ amount: known(500), on: on('2026-02-30') }] }))).toEqual(
        { kind: 'extraInvalid', index: 0, field: 'on' },
      )
      expect(hardshipTermsFault(baseTerms({ reportedExtras: [{ amount: known(-1), on: on('2026-02-30') }] }))).toEqual({
        kind: 'extraInvalid',
        index: 0,
        field: 'amount',
      })
      const s = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ reportedExtras: [{ amount: unknownAmt, on: unknownDate }] }),
      })
      expect(s.hardshipRequest?.reportedExtras).toEqual([{ amount: unknownAmt, on: unknownDate }])
    })

    it('T7 validates confirmed.payment bounds and accepts 0', () => {
      for (const bad of [-1, 1.5, MAX_CENTS + 1]) {
        expect(hardshipTermsFault(baseTerms({ confirmed: { ...baseConfirmed, payment: bad } }))).toEqual({
          kind: 'amountInvalid',
          field: 'payment',
        })
      }
      const zero = ok(reneeExampleSession, {
        type: 'addHardshipRequest',
        costId: 'c2',
        terms: baseTerms({ confirmed: { ...baseConfirmed, payment: 0 } }),
      })
      expect(zero.hardshipRequest?.confirmed?.payment).toBe(0)
    })

    it('T8 validates confirmed dates and range order, and allows through == from or unknown dates', () => {
      expect(hardshipTermsFault(baseTerms({ confirmed: { ...baseConfirmed, from: '2026-13-01' } }))).toEqual({
        kind: 'dateInvalid',
        field: 'from',
      })
      expect(hardshipTermsFault(baseTerms({ confirmed: { ...baseConfirmed, through: on('2026-12-32') } }))).toEqual({
        kind: 'dateInvalid',
        field: 'through',
      })
      expect(hardshipTermsFault(baseTerms({ confirmed: { ...baseConfirmed, confirmedOn: on('2026-02-30') } }))).toEqual(
        { kind: 'dateInvalid', field: 'confirmedOn' },
      )
      expect(
        hardshipTermsFault(
          baseTerms({ confirmed: { ...baseConfirmed, from: '2026-12-09', through: on('2026-12-08') } }),
        ),
      ).toEqual({ kind: 'rangeReversed' })
      expect(
        hardshipTermsFault(
          baseTerms({ confirmed: { ...baseConfirmed, from: '2026-12-09', through: on('2026-12-09') } }),
        ),
      ).toBeNull()
      expect(
        hardshipTermsFault(
          baseTerms({
            confirmed: { confirmedOn: unknownDate, from: '2026-12-09', through: unknownDate, payment: 1500 },
          }),
        ),
      ).toBeNull()
    })

    it('T9 runs term checks in documented order: proposed, extras, confirmed', () => {
      const badExtra: ReportedExtra = { amount: known(-1), on: on('2026-12-09') }
      const badConf: ConfirmedHardship = { ...baseConfirmed, from: '2026-13-01' }
      expect(
        hardshipTermsFault({
          proposed: known(-1),
          unknownTerms: [],
          reportedExtras: [badExtra],
          confirmed: badConf,
        }),
      ).toEqual({ kind: 'amountInvalid', field: 'proposed' })
      expect(
        hardshipTermsFault({
          proposed: known(1500),
          unknownTerms: [],
          reportedExtras: [badExtra],
          confirmed: badConf,
        }),
      ).toEqual({ kind: 'extraInvalid', index: 0, field: 'amount' })
      expect(
        hardshipTermsFault({
          proposed: known(1500),
          unknownTerms: [],
          reportedExtras: [],
          confirmed: badConf,
        }),
      ).toEqual({ kind: 'dateInvalid', field: 'from' })
    })

    it('T10 editHardshipRequest with no request gives noHardshipRequest', () => {
      expect(rejected(reneeExampleSession, { type: 'editHardshipRequest', terms: baseTerms() })).toEqual({
        kind: 'noHardshipRequest',
      })
    })

    it('T11 editHardshipRequest replaces normalized terms, keeps status and costId, and can clear confirmed', () => {
      const asked = ok(reneeDraftedSession, { type: 'setHardshipStatus', status: 'asked' })
      const edited = okResult(asked, {
        type: 'editHardshipRequest',
        terms: {
          proposed: known(2000),
          unknownTerms: ['confirmation', 'dates', 'dates'],
          reportedExtras: [{ amount: known(500), on: on('2026-12-09') }],
          confirmed: baseConfirmed,
        },
      })
      expect(edited.createdId).toBeNull()
      expect(edited.session.hardshipRequest).toEqual({
        costId: 'c2',
        status: 'asked',
        proposed: known(2000),
        unknownTerms: ['dates', 'confirmation'],
        reportedExtras: [{ amount: known(500), on: on('2026-12-09') }],
        confirmed: baseConfirmed,
      })
      const cleared = ok(edited.session, {
        type: 'editHardshipRequest',
        terms: { proposed: known(2000), unknownTerms: [], reportedExtras: [], confirmed: null },
      })
      expect(cleared.hardshipRequest?.confirmed).toBeNull()
      expect(cleared.hardshipRequest?.status).toBe('asked')
    })

    it('T12 editHardshipRequest with a bad extra returns the same session unchanged', () => {
      expect(
        rejected(reneeDraftedSession, {
          type: 'editHardshipRequest',
          terms: baseTerms({ reportedExtras: [{ amount: known(1.5), on: on('2026-12-09') }] }),
        }),
      ).toEqual({ kind: 'extraInvalid', index: 0, field: 'amount' })
    })

    it('T13 editHardshipRequest refuses clearing confirmed while status is confirmedEffective', () => {
      expect(
        rejected(reneeConfirmedSession, { type: 'editHardshipRequest', terms: baseTerms({ confirmed: null }) }),
      ).toEqual({ kind: 'confirmationMissing' })
      const updated = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({ confirmed: { ...baseConfirmed, payment: 1200 } }),
      })
      expect(updated.hardshipRequest?.confirmed?.payment).toBe(1200)
    })
  })

  describe('the status (rows S)', () => {
    it('S1 setHardshipStatus with no request gives noHardshipRequest', () => {
      expect(rejected(reneeExampleSession, { type: 'setHardshipStatus', status: 'asked' })).toEqual({
        kind: 'noHardshipRequest',
      })
    })

    it('S2 accepts all 64 ordered status pairs when confirmed terms are set', () => {
      let pairs = 0
      for (const fromStatus of ALL_STATUSES) {
        const start = ok(reneeConfirmedSession, { type: 'setHardshipStatus', status: fromStatus })
        for (const toStatus of ALL_STATUSES) {
          const res = okResult(start, { type: 'setHardshipStatus', status: toStatus })
          expect(res.createdId).toBeNull()
          expect(res.session.hardshipRequest?.status).toBe(toStatus)
          pairs += 1
        }
      }
      expect(pairs).toBe(64)
    })

    it('S3 rejects confirmedEffective with null confirmed and accepts the other seven statuses', () => {
      expect(rejected(reneeDraftedSession, { type: 'setHardshipStatus', status: 'confirmedEffective' })).toEqual({
        kind: 'confirmationMissing',
      })
      expect(reneeDraftedSession.hardshipRequest?.status).toBe('drafted')
      for (const status of ALL_STATUSES.filter((s) => s !== 'confirmedEffective')) {
        expect(ok(reneeDraftedSession, { type: 'setHardshipStatus', status }).hardshipRequest?.status).toBe(status)
      }
    })

    it('S4 preserves all term fields moving from confirmedEffective to refused and back', () => {
      const terms = baseTerms({
        proposed: known(1500),
        unknownTerms: ['fees'],
        reportedExtras: [{ amount: known(500), on: on('2026-12-09') }],
        confirmed: baseConfirmed,
      })
      const step1 = ok(
        reneeExampleSession,
        { type: 'addHardshipRequest', costId: 'c2', terms },
        { type: 'setHardshipStatus', status: 'confirmedEffective' },
      )
      expect(dayCents(forecastOf(step1), 9, 14)).toEqual([4000, 3000, 2000, 1000, 0, -1000])
      const step2 = ok(step1, { type: 'setHardshipStatus', status: 'refused' })
      expect(step2.hardshipRequest).toEqual({ costId: 'c2', ...normalizedTerms(terms), status: 'refused' })
      expect(dayBalance(forecastOf(step2), 14)).toEqual({ kind: 'complete', cents: -3000 })
      const step3 = ok(step2, { type: 'setHardshipStatus', status: 'confirmedEffective' })
      expect(step3.hardshipRequest).toEqual({ costId: 'c2', ...normalizedTerms(terms), status: 'confirmedEffective' })
      expect(dayCents(forecastOf(step3), 9, 14)).toEqual([4000, 3000, 2000, 1000, 0, -1000])
    })

    it('S5 setHardshipStatus never changes costs, snapshot, plan or withdrawals', () => {
      const next = ok(reneeConfirmedSession, { type: 'setHardshipStatus', status: 'offered' })
      expect(next.costs).toEqual(reneeConfirmedSession.costs)
      expect(next.costs.find((c) => c.id === 'c2')?.amount).toEqual(known(4000))
      expect(next.snapshot).toEqual(reneeConfirmedSession.snapshot)
      expect(next.plan).toEqual(reneeConfirmedSession.plan)
      expect(next.withdrawals).toEqual(reneeConfirmedSession.withdrawals)
    })

    it('S6 clear and loadExample drop the hardship request', () => {
      expect(ok(reneeConfirmedSession, { type: 'clear' }).hardshipRequest).toBeNull()
      expect(ok(reneeConfirmedSession, { type: 'loadExample', example: 'renee' }).hardshipRequest).toBeNull()
      expect(ok(reneeConfirmedSession, { type: 'loadExample', example: 'dana' }).hardshipRequest).toBeNull()
    })
  })

  describe('the lock on the cost (rows L)', () => {
    it('L1 to L5 lock amount, date, schedule kind, cost kind and issuer', () => {
      expect(
        rejected(reneeDraftedSession, { type: 'editCost', id: 'c2', cost: c2Input({ amount: known(5000) }) }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
      expect(
        rejected(reneeDraftedSession, {
          type: 'editCost',
          id: 'c2',
          cost: c2Input({ schedule: { kind: 'once', on: on('2026-12-10') } }),
        }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
      expect(
        rejected(reneeDraftedSession, {
          type: 'editCost',
          id: 'c2',
          cost: c2Input({ schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } } }),
        }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
      expect(
        rejected(reneeDraftedSession, {
          type: 'editCost',
          id: 'c2',
          cost: c2Input({ kind: 'otherBill', issuer: 'notApplicable' }),
        }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
      expect(rejected(reneeDraftedSession, { type: 'editCost', id: 'c2', cost: c2Input({ issuer: 'other' }) })).toEqual(
        {
          kind: 'costHasHardshipRequest',
        },
      )
    })

    it('L6 and L7 allow changing label or reordered object keys with the same locked values', () => {
      const paid = ok(reneeDraftedSession, { type: 'markPaid', costId: 'c2', on: '2026-12-09' })
      const renamed = ok(paid, { type: 'editCost', id: 'c2', cost: c2Input({ label: 'Card minimum' }) })
      const c2 = renamed.costs.find((c) => c.id === 'c2')
      expect(c2?.label).toBe('Card minimum')
      expect(c2?.paid).toEqual(['2026-12-09'])
      expect(c2?.amount).toEqual(known(4000))

      const reordered = ok(reneeDraftedSession, {
        type: 'editCost',
        id: 'c2',
        cost: {
          issuer: 'original',
          kind: 'currentCardMinimum',
          assigned: 'cash',
          permitted: 'cash',
          schedule: { on: { date: '2026-12-09', kind: 'known' }, kind: 'once' },
          amount: { cents: 4000, kind: 'known' },
          label: 'Credit card minimum',
        },
      })
      expect(reordered.costs.find((c) => c.id === 'c2')?.amount).toEqual(known(4000))
    })

    it('L8 to L11 lock removeCost on c2, unlock after removeHardshipRequest, and keep other costs and paid/assign free', () => {
      expect(rejected(reneeDraftedSession, { type: 'removeCost', id: 'c2' })).toEqual({
        kind: 'costHasHardshipRequest',
      })
      expect(ok(reneeDraftedSession, { type: 'removeCost', id: 'c1' }).costs.map((c) => c.id)).toEqual(['c2'])

      const unlocked = ok(reneeDraftedSession, { type: 'removeHardshipRequest' })
      const edited = ok(unlocked, { type: 'editCost', id: 'c2', cost: c2Input({ amount: known(5000) }) })
      expect(edited.costs.find((c) => c.id === 'c2')?.amount).toEqual(known(5000))
      expect(ok(edited, { type: 'removeCost', id: 'c2' }).costs.map((c) => c.id)).toEqual(['c1'])

      const editedC1 = ok(reneeDraftedSession, {
        type: 'editCost',
        id: 'c1',
        cost: {
          label: 'Essentials',
          amount: known(1200),
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
      })
      expect(editedC1.costs.find((c) => c.id === 'c1')?.amount).toEqual(known(1200))

      const marked = ok(reneeDraftedSession, { type: 'markPaid', costId: 'c2', on: '2026-12-09' })
      expect(marked.costs.find((c) => c.id === 'c2')?.paid).toEqual(['2026-12-09'])
      const unmarked = ok(marked, { type: 'unmarkPaid', costId: 'c2', on: '2026-12-09' })
      expect(unmarked.costs.find((c) => c.id === 'c2')?.paid).toEqual([])
      const assigned = ok(unmarked, { type: 'assignCost', id: 'c2', assigned: 'cash' })
      expect(assigned.costs.find((c) => c.id === 'c2')?.assigned).toBe('cash')
    })

    it('L12 runs the hardship lock before ordinary cost checks', () => {
      expect(
        rejected(reneeDraftedSession, {
          type: 'editCost',
          id: 'c2',
          cost: c2Input({ label: '', amount: known(5000) }),
        }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
    })

    it('L13 keeps unknownCost, costHasRequest and costHasHardshipRequest in exact order', () => {
      const added = okResult(danaAsked37Session, { type: 'addCost', cost: cardCost() })
      expect(added.createdId).toBe('c5')
      const both = ok(added.session, { type: 'addHardshipRequest', costId: 'c5', terms: baseTerms() })
      const c4 = both.costs.find((c) => c.id === 'c4')!
      expect(rejected(both, { type: 'editCost', id: 'c99', cost: cardCost() })).toEqual({ kind: 'unknownCost' })
      expect(rejected(both, { type: 'removeCost', id: 'c99' })).toEqual({ kind: 'unknownCost' })
      expect(
        rejected(both, {
          type: 'editCost',
          id: 'c4',
          cost: {
            label: c4.label,
            amount: known(7000),
            schedule: c4.schedule,
            permitted: c4.permitted,
            assigned: c4.assigned,
            kind: c4.kind,
            issuer: c4.issuer,
          },
        }),
      ).toEqual({ kind: 'costHasRequest' })
      expect(rejected(both, { type: 'removeCost', id: 'c4' })).toEqual({ kind: 'costHasRequest' })
      expect(rejected(both, { type: 'editCost', id: 'c5', cost: cardCost({ amount: known(5000) }) })).toEqual({
        kind: 'costHasHardshipRequest',
      })
      expect(rejected(both, { type: 'removeCost', id: 'c5' })).toEqual({ kind: 'costHasHardshipRequest' })
    })
  })

  describe('from the session to the forecast (rows R)', () => {
    it('R1 matches the three Renee forecast-input fixtures', () => {
      expect(toForecastInput(reneeDraftedSession)).toEqual(reneeOriginal)
      expect(toForecastInput(reneeConfirmedSession)).toEqual(reneeConfirmed15)
      expect(toForecastInput(reneeConfirmedFromDay15Session)).toEqual(reneeConfirmedFromDay15)
    })

    it('R2 deep-copies reported extras into confirmedTerms without aliasing session data', () => {
      const extras: ReportedExtra[] = [
        { amount: known(500), on: on('2026-12-09') },
        { amount: known(2000), on: on('2026-12-12') },
      ]
      const s = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({ confirmed: baseConfirmed, reportedExtras: extras }),
      })
      const terms = confirmedTermsOf(s.hardshipRequest)
      expect(terms[0]?.extras).toEqual(extras)
      expect(terms[0]?.extras).not.toBe(s.hardshipRequest?.reportedExtras)
      expect(terms[0]?.extras[0]).not.toBe(s.hardshipRequest?.reportedExtras[0])
      const input = toForecastInput(s)!
      expect(input.confirmedTerms[0]?.extras).toEqual(extras)
      expect(input.confirmedTerms[0]?.extras).not.toBe(s.hardshipRequest?.reportedExtras)
    })

    it('R4 leaves Dana and Renee example ForecastInputs unchanged with empty confirmedTerms', () => {
      const dana = toForecastInput(danaExampleSession)!
      const renee = toForecastInput(reneeExampleSession)!
      expect(Object.keys(dana)).toHaveLength(6)
      expect(Object.keys(renee)).toHaveLength(6)
      expect(dana.confirmedTerms).toEqual([])
      expect(renee.confirmedTerms).toEqual([])
    })

    it('R6 applies the confirmed $15 once on Day 9 when unpaid at Day 9 snapshot', () => {
      const s = ok(
        reneeConfirmedSession,
        {
          type: 'replaceSnapshot',
          asOf: '2026-12-09',
          snapshot: { time: null, cash: known(4500), card: { amount: notApplicableAmt, access: 'unknown' } },
        },
        { type: 'markPaid', costId: 'c1', on: '2026-12-09' },
      )
      const res = forecastOf(s)
      expect(dayCents(res, 9, 14)).toEqual([3000, 2000, 1000, 0, -1000, -2000])
      expect(res.firstShortDay).toEqual({ day: 13, date: '2026-12-13', cents: -1000 })
    })
  })

  describe('forecast figures with a reported fee or an unknown end (rows F)', () => {
    it('F1 subtracts one $5 extra on Day 9 once', () => {
      const res = forecastOf(withConfirmed(reneeConfirmedSession, [{ amount: known(500), on: on('2026-12-09') }]))
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayBalance(res, 8)).toEqual({ kind: 'complete', cents: 7000 })
      expect(dayCents(res, 9, 14)).toEqual([4000, 3000, 2000, 1000, 0, -1000])
      expect(res.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -1000 })
      expect(res.gapCents).toBe(1000)
    })

    it('F2 subtracts two extras ($5 on Day 9 and $20 on Day 12)', () => {
      const res = forecastOf(
        withConfirmed(reneeConfirmedSession, [
          { amount: known(500), on: on('2026-12-09') },
          { amount: known(2000), on: on('2026-12-12') },
        ]),
      )
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayCents(res, 9, 14)).toEqual([4000, 3000, 2000, -1000, -2000, -3000])
      expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
    })

    it('F3 drops extras dated before asOf or on a day the cost is marked paid', () => {
      const day8 = forecastOf(withConfirmed(reneeReturnDay9EndSession, [{ amount: known(500), on: on('2026-12-08') }]))
      expect(dayCents(day8, 9, 14)).toEqual([4500, 3500, 2500, 1500, 500, -500])
      const day9 = forecastOf(withConfirmed(reneeReturnDay9EndSession, [{ amount: known(500), on: on('2026-12-09') }]))
      expect(dayCents(day9, 9, 14)).toEqual([4500, 3500, 2500, 1500, 500, -500])
    })

    it('F4 applies an extra on Day 10 after a Day 9 return snapshot', () => {
      const res = forecastOf(withConfirmed(reneeReturnDay9EndSession, [{ amount: known(500), on: on('2026-12-10') }]))
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayCents(res, 9, 14)).toEqual([4500, 3000, 2000, 1000, 0, -1000])
    })

    it('F5 lists an extra after plan end in owedLater without making the plan partial', () => {
      const knownLater = forecastOf(
        withConfirmed(reneeConfirmedSession, [{ amount: known(500), on: on('2026-12-20') }]),
      )
      expect(dayBalance(knownLater, 14)).toEqual({ kind: 'complete', cents: -500 })
      expect(knownLater.owedLater).toEqual([{ costId: 'c2', on: '2026-12-20', amount: known(500) }])

      const unknownLater = forecastOf(
        withConfirmed(reneeConfirmedSession, [{ amount: unknownAmt, on: on('2026-12-20') }]),
      )
      expect(dayBalance(unknownLater, 14)).toEqual({ kind: 'complete', cents: -500 })
      expect(unknownLater.owedLater).toEqual([{ costId: 'c2', on: '2026-12-20', amount: unknownAmt }])
    })

    it('F6 keeps stored extras out of the forecast when status is accepted or offered', () => {
      const withFee = withConfirmed(reneeConfirmedSession, [{ amount: known(500), on: on('2026-12-09') }])
      for (const status of ['accepted', 'offered'] as const) {
        const s = ok(withFee, { type: 'setHardshipStatus', status })
        expect(s.hardshipRequest?.reportedExtras).toEqual([{ amount: known(500), on: on('2026-12-09') }])
        expect(dayBalance(forecastOf(s), 9)).toEqual({ kind: 'complete', cents: 2000 })
        expect(dayBalance(forecastOf(s), 14)).toEqual({ kind: 'complete', cents: -3000 })
      }
    })

    it('F7 marks Day 9 to Day 14 partial with confirmedEndUnknown when through is unknown', () => {
      const s = withConfirmed(reneeConfirmedSession, [], unknownDate)
      const res = forecastOf(s)
      expect(dayBalance(res, 8)).toEqual({ kind: 'complete', cents: 7000 })
      expect(dayCents(res, 9, 14)).toEqual([4500, 3500, 2500, 1500, 500, -500])
      for (let d = 9; d <= 14; d += 1) {
        expect(dayBalance(res, d)).toEqual({
          kind: 'partial',
          cents: dayCents(res, d, d)[0],
          missing: [{ reason: 'confirmedEndUnknown', costId: 'c2' }],
        })
      }
      expect(res.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
      expect(formatMoney(dayBalance(res, 14), reneeLabelOf(s))).toEqual({
        figure: '−$5 short',
        lines: ['does not include: the end date of the confirmed payment for Credit card minimum'],
      })
    })

    it('F8 orders missing entries confirmedEndUnknown, extraMissing, costAmountMissing', () => {
      const base = withConfirmed(reneeConfirmedSession, [{ amount: unknownAmt, on: on('2026-12-09') }], unknownDate)
      const s = ok(base, {
        type: 'addCost',
        cost: cardCost({
          label: 'Next card minimum',
          amount: unknownAmt,
          schedule: { kind: 'once', on: on('2026-12-12') },
        }),
      })
      const res = forecastOf(s)
      for (let d = 9; d <= 11; d += 1) {
        expect(dayBalance(res, d)).toEqual({
          kind: 'partial',
          cents: dayCents(res, d, d)[0],
          missing: [
            { reason: 'confirmedEndUnknown', costId: 'c2' },
            { reason: 'extraMissing', costId: 'c2' },
          ],
        })
      }
      expect(dayCents(res, 9, 11)).toEqual([4500, 3500, 2500])
      for (let d = 12; d <= 14; d += 1) {
        expect(dayBalance(res, d)).toEqual({
          kind: 'partial',
          cents: dayCents(res, d, d)[0],
          missing: [
            { reason: 'confirmedEndUnknown', costId: 'c2' },
            { reason: 'extraMissing', costId: 'c2' },
            { reason: 'costAmountMissing', costId: 'c3' },
          ],
        })
      }
      expect(dayCents(res, 12, 14)).toEqual([1500, 500, -500])
    })

    it('F9 replaces only matching days of a daily cost within finite confirmed dates', () => {
      const input: ForecastInput = {
        ...reneeOriginal,
        costs: [
          reneeOriginal.costs[0]!,
          {
            ...reneeOriginal.costs[1]!,
            amount: known(400),
            schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          },
        ],
        confirmedTerms: [{ costId: 'c2', from: '2026-12-06', through: on('2026-12-10'), payment: 100, extras: [] }],
      }
      const res = forecast(input)
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayCents(res, 5, 14)).toEqual([8000, 6900, 5800, 4700, 3600, 2500, 1100, -300, -1700, -3100])
      expect(res.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -300 })
    })

    it('F10 replaces from the start date forward on a daily cost when through is unknown', () => {
      const input: ForecastInput = {
        ...reneeOriginal,
        costs: [
          reneeOriginal.costs[0]!,
          {
            ...reneeOriginal.costs[1]!,
            amount: known(400),
            schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          },
        ],
        confirmedTerms: [{ costId: 'c2', from: '2026-12-06', through: unknownDate, payment: 100, extras: [] }],
      }
      const res = forecast(input)
      expect(dayBalance(res, 5)).toEqual({ kind: 'complete', cents: 8000 })
      expect(dayCents(res, 6, 14)).toEqual([6900, 5800, 4700, 3600, 2500, 1400, 300, -800, -1900])
      for (let d = 6; d <= 14; d += 1) {
        expect(dayBalance(res, d)).toEqual({
          kind: 'partial',
          cents: dayCents(res, d, d)[0],
          missing: [{ reason: 'confirmedEndUnknown', costId: 'c2' }],
        })
      }
      expect(res.firstShortDay).toEqual({ day: 13, date: '2026-12-13', cents: -800 })
    })

    it('F11 replaces an unknown original cost amount with the confirmed payment, leaving Day 9 complete', () => {
      const withoutReq = ok(reneeExampleSession, {
        type: 'editCost',
        id: 'c2',
        cost: cardCost({ label: 'Credit card minimum', amount: unknownAmt }),
      })
      expect(dayBalance(forecastOf(withoutReq), 9)).toEqual({
        kind: 'partial',
        cents: 6000,
        missing: [{ reason: 'costAmountMissing', costId: 'c2' }],
      })
      const withReq = ok(
        withoutReq,
        { type: 'addHardshipRequest', costId: 'c2', terms: baseTerms({ confirmed: baseConfirmed }) },
        { type: 'setHardshipStatus', status: 'confirmedEffective' },
      )
      expect(dayBalance(forecastOf(withReq), 9)).toEqual({ kind: 'complete', cents: 4500 })
    })

    it('F12 leaves an undated cost unscheduled and partial with costDateMissing', () => {
      const s = ok(
        reneeExampleSession,
        {
          type: 'editCost',
          id: 'c2',
          cost: cardCost({ label: 'Credit card minimum', schedule: { kind: 'once', on: unknownDate } }),
        },
        { type: 'addHardshipRequest', costId: 'c2', terms: baseTerms({ confirmed: baseConfirmed }) },
        { type: 'setHardshipStatus', status: 'confirmedEffective' },
      )
      const res = forecastOf(s)
      expect(res.unscheduled).toEqual([{ costId: 'c2', amount: known(4000) }])
      expect(dayBalance(res, 9)).toEqual({
        kind: 'partial',
        cents: 6000,
        missing: [{ reason: 'costDateMissing', costId: 'c2' }],
      })
      expect(dayBalance(res, 14)).toEqual({
        kind: 'partial',
        cents: 1000,
        missing: [{ reason: 'costDateMissing', costId: 'c2' }],
      })
    })

    it('F13 puts confirmedEndUnknown on combined and costUnassigned on cash for an unassigned either cost', () => {
      const s = ok(withConfirmed(reneeConfirmedSession, [], unknownDate), {
        type: 'editCost',
        id: 'c2',
        cost: cardCost({ label: 'Credit card minimum', permitted: 'either', assigned: 'unassigned' }),
      })
      const res = forecastOf(s)
      expect(res.unresolved).toEqual([{ costId: 'c2', why: 'unassigned' }])
      const day9 = res.days.find((d) => d.day === 9)!
      expect(day9.combined).toEqual({
        kind: 'partial',
        cents: 4500,
        missing: [{ reason: 'confirmedEndUnknown', costId: 'c2' }],
      })
      expect(day9.cash).toEqual({
        kind: 'partial',
        cents: 6000,
        missing: [{ reason: 'costUnassigned', costId: 'c2' }],
      })
      expect(day9.card).toEqual({ kind: 'none' })
    })

    it('F14 adds no confirmedEndUnknown when the only matching occurrence is marked paid', () => {
      const s = withConfirmed(reneeReturnDay9EndSession, [], unknownDate)
      const res = forecastOf(s)
      expect(res.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(dayCents(res, 9, 14)).toEqual([4500, 3500, 2500, 1500, 500, -500])
    })
  })

  describe('preconditions (rows P)', () => {
    it('P1 throws RangeError when a confirmedTerm names no cost', () => {
      const bad: ForecastInput = {
        ...reneeConfirmed15,
        confirmedTerms: [{ ...reneeConfirmed15.confirmedTerms[0]!, costId: 'c9' }],
      }
      expect(() => forecast(bad)).toThrow(RangeError)
      expect(() => forecast(bad)).toThrow(/^forecast: a confirmed term names no cost$/)
    })

    it('P2 throws RangeError when two confirmedTerms name the same cost', () => {
      const term = reneeConfirmed15.confirmedTerms[0]!
      const bad: ForecastInput = { ...reneeConfirmed15, confirmedTerms: [term, { ...term }] }
      expect(() => forecast(bad)).toThrow(RangeError)
      expect(() => forecast(bad)).toThrow(/^forecast: two confirmed terms name one cost$/)
    })

    it('P3 throws RangeError for non-integer extra amount or bad extra date', () => {
      const term = reneeConfirmed15.confirmedTerms[0]!
      const badAmt: ForecastInput = {
        ...reneeConfirmed15,
        confirmedTerms: [{ ...term, extras: [{ amount: known(1.5), on: on('2026-12-09') }] }],
      }
      expect(() => forecast(badAmt)).toThrow(RangeError)
      expect(() => forecast(badAmt)).toThrow(/^forecast: an extra amount is not whole cents$/)

      const badDate: ForecastInput = {
        ...reneeConfirmed15,
        confirmedTerms: [{ ...term, extras: [{ amount: known(500), on: on('2026-02-30') }] }],
      }
      expect(() => forecast(badDate)).toThrow(RangeError)
      expect(() => forecast(badDate)).toThrow(/^forecast: an extra date is not a local date$/)
    })

    it('P4 keeps existing RangeError checks on confirmed through date and payment', () => {
      const term = reneeConfirmed15.confirmedTerms[0]!
      expect(() => forecast({ ...reneeConfirmed15, confirmedTerms: [{ ...term, through: on('2026-02-30') }] })).toThrow(
        RangeError,
      )
      expect(() => forecast({ ...reneeConfirmed15, confirmedTerms: [{ ...term, payment: 1.5 }] })).toThrow(RangeError)
    })
  })

  describe('post-2026-12-03 domain interactions (triage rows)', () => {
    it('T18-M supports Monthly card minimums in addHardshipRequest, editCost lock, forecast and howLong', () => {
      const monthlySchedule = { kind: 'monthly', dayOfMonth: 9, first: '2026-12-09' } as const
      const base = ok(reneeExampleSession, {
        type: 'editCost',
        id: 'c2',
        cost: cardCost({ label: 'Credit card minimum', schedule: monthlySchedule }),
      })
      const confirmed = ok(
        base,
        {
          type: 'addHardshipRequest',
          costId: 'c2',
          terms: baseTerms({
            confirmed: { confirmedOn: on('2026-12-02'), from: '2026-12-09', through: unknownDate, payment: 1500 },
          }),
        },
        { type: 'setHardshipStatus', status: 'confirmedEffective' },
      )
      // Lock compares Monthly fields by value
      expect(
        rejected(confirmed, {
          type: 'editCost',
          id: 'c2',
          cost: cardCost({
            label: 'Credit card minimum',
            schedule: { kind: 'monthly', dayOfMonth: 9, first: '2026-12-09', last: '2027-02-09' },
          }),
        }),
      ).toEqual({ kind: 'costHasHardshipRequest' })
      expect(
        ok(confirmed, {
          type: 'editCost',
          id: 'c2',
          cost: cardCost({
            label: 'Monthly card minimum',
            schedule: { first: '2026-12-09', kind: 'monthly', dayOfMonth: 9 },
          }),
        }).costs.find((c) => c.id === 'c2')?.label,
      ).toBe('Monthly card minimum')

      // Forecast replaces Dec 9 inside the 14-day plan and marks Dec 9..14 partial; Jan 9 follower is owed later at $15
      const res = forecastOf(confirmed)
      expect(dayBalance(res, 9)).toEqual({
        kind: 'partial',
        cents: 4500,
        missing: [{ reason: 'confirmedEndUnknown', costId: 'c2' }],
      })
      expect(res.owedLater).toEqual([{ costId: 'c2', on: '2027-01-09', amount: known(1500) }])

      // If confirmed starts Jan 1 (after the 14-day plan), 14-day forecast stays complete while 180-day howLong sees it
      const laterStart = ok(confirmed, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: { confirmedOn: on('2026-12-02'), from: '2027-01-01', through: unknownDate, payment: 1500 },
        }),
      })
      const shortRes = forecastOf(laterStart)
      expect(shortRes.days.every((d) => d.combined.kind === 'complete')).toBe(true)
      expect(shortRes.owedLater).toEqual([{ costId: 'c2', on: '2027-01-09', amount: known(1500) }])
      const longerInput = toForecastInput(laterStart)!
      const longer = howLong(longerInput)
      expect(longer?.outcome.kind).toBe('short')
      if (longer?.outcome.kind === 'short') {
        expect(longer.outcome.firstShort).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
      }
      const jan9 = stepLedgers(longerInput, 180).days.find((d) => d.date === '2027-01-09')
      expect(jan9?.combined.kind).toBe('partial')
      if (jan9?.combined.kind === 'partial') {
        expect(jan9.combined.missing).toEqual([{ reason: 'confirmedEndUnknown', costId: 'c2' }])
      }
    })

    it('T18-B routes confirmedEndUnknown and extraMissing to the bank pocket and unresolved list', () => {
      const withBank = ok(
        reneeExampleSession,
        {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: known(15000),
            card: { amount: notApplicableAmt, access: 'unknown' },
            bank: { checking: { amount: known(5000), counted: true } },
          },
        },
        {
          type: 'editCost',
          id: 'c2',
          cost: cardCost({ label: 'Credit card minimum', permitted: 'bank', assigned: 'bank' }),
        },
        {
          type: 'addHardshipRequest',
          costId: 'c2',
          terms: baseTerms({
            confirmed: { ...baseConfirmed, through: unknownDate },
            reportedExtras: [{ amount: unknownAmt, on: on('2026-12-09') }],
          }),
        },
        { type: 'setHardshipStatus', status: 'confirmedEffective' },
      )
      const res = forecastOf(withBank)
      const day9 = res.days.find((d) => d.day === 9)!
      expect(day9.bank).toEqual({
        kind: 'partial',
        cents: 3500,
        missing: [
          { reason: 'confirmedEndUnknown', costId: 'c2' },
          { reason: 'extraMissing', costId: 'c2' },
        ],
      })
      expect(day9.combined).toEqual({
        kind: 'partial',
        cents: 9500,
        missing: [
          { reason: 'confirmedEndUnknown', costId: 'c2' },
          { reason: 'extraMissing', costId: 'c2' },
        ],
      })

      // Uncounted bank account -> unresolved (bankNotCounted); missing goes to combined only, and unknown-date extra still lists unresolved even when paid
      const uncounted = ok(
        withBank,
        {
          type: 'setSnapshot',
          snapshot: {
            time: null,
            cash: known(15000),
            card: { amount: notApplicableAmt, access: 'unknown' },
            bank: { checking: { amount: known(5000), counted: false } },
          },
        },
        { type: 'markPaid', costId: 'c2', on: '2026-12-09' },
        {
          type: 'editHardshipRequest',
          terms: baseTerms({
            confirmed: baseConfirmed,
            reportedExtras: [{ amount: known(500), on: unknownDate }],
          }),
        },
      )
      const uncountedRes = forecastOf(uncounted)
      expect(uncountedRes.unresolved).toEqual([{ costId: 'c2', why: 'bankNotCounted' }])
      expect(uncountedRes.days[0]?.combined).toEqual({
        kind: 'partial',
        cents: 14000,
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })
    })

    it('T18-D keeps DayFlow debits accurate, drops past extras unconditionally and excludes extras from pastPlan', () => {
      // H7 unknown-amount extra -> extraMissing (not costAmountMissing) in DayFlow.debits; H6 confirmedEndUnknown stays off debits
      const s = ok(reneeConfirmedSession, {
        type: 'editHardshipRequest',
        terms: baseTerms({
          confirmed: { ...baseConfirmed, through: unknownDate },
          reportedExtras: [{ amount: unknownAmt, on: on('2026-12-09') }],
        }),
      })
      const run = stepLedgers(toForecastInput(s)!, 14)
      const flow9 = run.flows.find((f) => f.day === 9)!
      expect(flow9.debits).toEqual({
        kind: 'partial',
        cents: 2500,
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })

      // Past extra (< asOf) is dropped even when cost.stillOwed carries that same date
      const pastExtra: ForecastInput = {
        ...reneeConfirmed15,
        snapshot: { ...reneeConfirmed15.snapshot, asOf: '2026-12-10' },
        costs: [
          reneeConfirmed15.costs[0]!,
          { ...reneeConfirmed15.costs[1]!, stillOwed: [{ date: '2026-12-09', on: '2026-12-10' }] },
        ],
        confirmedTerms: [
          {
            ...reneeConfirmed15.confirmedTerms[0]!,
            extras: [{ amount: known(500), on: on('2026-12-09') }],
          },
        ],
      }
      const pastRun = stepLedgers(pastExtra, 14)
      // Day 10: $150 - $10 (essentials) - $15 (carried c2) = $125; the $5 Day 9 extra was NOT carried
      expect(pastRun.days[0]?.combined).toEqual({ kind: 'complete', cents: 12500 })

      // Extra after plan end on a daily card minimum must not pollute pastPlan
      const dailyWithLateExtra: ForecastInput = {
        ...reneeOriginal,
        costs: [
          reneeOriginal.costs[0]!,
          {
            ...reneeOriginal.costs[1]!,
            amount: known(400),
            schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-14' } },
          },
        ],
        confirmedTerms: [
          {
            costId: 'c2',
            from: '2026-12-01',
            through: on('2026-12-14'),
            payment: 100,
            extras: [{ amount: known(500), on: on('2026-12-20') }],
          },
        ],
      }
      const extended = stepLedgers(dailyWithLateExtra, 30)
      expect(extended.pastPlan.map((p) => p.costId)).toEqual(['c1'])
    })
  })
})
