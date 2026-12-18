// src/features/card-bill/card-bill-form.test.ts
// Unit suite card-bill-form: rows B1 to B18, T1 to T20 and E1 to E8 of ticket 19.
import { describe, expect, test } from 'vite-plus/test'
import {
  apply,
  emptySession,
  forecast,
  fromReturnValues,
  hardshipQuestionIds,
  hardshipStatusOrder,
  reneeExampleSession,
  toForecastInput,
  toReturnValues,
  type Command,
  type CostKind,
  type DayBalances,
  type HardshipStatus,
  type Session,
} from '../../domain'
import { reneeDraftedSession, reneeReturnDay9EndSession } from '../../domain/fixtures'
import { hardshipBranchRows } from '../../sheets/index'
import { errorSummary } from '../../design/primitives/forms/field-errors'
import { billOf, modeOf } from './card-bill-state'
import {
  nextExtraKey,
  submitBill,
  submitTerms,
  toCardBillDraft,
  type BillDraft,
  type TermsDraft,
} from './card-bill-form'

function run(session: Session, ...commands: Command[]): Session {
  let current = session
  for (const command of commands) {
    const result = apply(current, command)
    if (!result.ok) throw new Error(`rejected ${result.rejection.kind}`)
    current = result.session
  }
  return current
}

const typed = (text: string) => ({ text, choice: 'typed' as const })
const unknownMoney = () => ({ text: '', choice: 'unknown' as const })

const reneePlanAndBalances = (): Session =>
  run(
    emptySession,
    { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
    {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 15000 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    },
    {
      type: 'addCost',
      cost: {
        label: 'Essentials',
        amount: { kind: 'known', cents: 1000 },
        schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
        permitted: 'cash',
        assigned: 'cash',
        kind: 'everyday',
        issuer: 'notApplicable',
      },
    },
  )

const reneeBillDraft = (over: Partial<BillDraft> = {}): BillDraft => ({
  id: null,
  kind: 'currentCardMinimum',
  issuer: 'original',
  amount: typed('40'),
  due: { kind: 'other', date: '2026-12-09' },
  permitted: 'cash',
  assigned: 'unassigned',
  ...over,
})

function dayOf(days: DayBalances[], date: string): DayBalances {
  const found = days.find((day) => day.date === date)
  if (found === undefined) throw new Error(`missing day ${date}`)
  return found
}

function endCents(days: DayBalances[], date: string): number {
  const figure = dayOf(days, date).combined
  if (figure.kind !== 'complete' && figure.kind !== 'partial') throw new Error(`unexpected ${figure.kind}`)
  return figure.cents
}

const startTerms = (session: Session = reneeDraftedSession): TermsDraft =>
  toCardBillDraft(session, billOf(session, null)).terms

const extraRow = (key: string) => ({ key, amount: typed(''), on: { kind: 'none' as const } })

const confirmedDraft = (over: Partial<TermsDraft> = {}): TermsDraft => ({
  ...startTerms(),
  status: 'confirmedEffective',
  confirmedPayment: typed('15'),
  confirmedFrom: { kind: 'day', date: '2026-12-09' },
  confirmedThrough: { kind: 'day', date: '2026-12-09' },
  confirmedOn: { kind: 'day', date: '2026-12-02' },
  ...over,
})

describe('the bill form, rows B1 to B18 of ticket 19', () => {
  test('B1 emptySession with currentCardMinimum and original adds cost and drafted request', () => {
    const result = submitBill(reneeBillDraft(), emptySession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.costId).toBe('c1')
    expect(result.commands).toEqual([
      {
        type: 'addCost',
        cost: {
          label: 'Credit card minimum',
          amount: { kind: 'known', cents: 4000 },
          schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-09' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'currentCardMinimum',
          issuer: 'original',
        },
      },
      {
        type: 'addHardshipRequest',
        costId: 'c1',
        terms: {
          proposed: { kind: 'notEntered' },
          unknownTerms: [...hardshipQuestionIds],
          reportedExtras: [],
          confirmed: null,
        },
      },
    ])
    expect(result.session.costs).toHaveLength(1)
    expect(result.session.hardshipRequest?.status).toBe('drafted')
    expect(toForecastInput(result.session)).toBeNull()
  })

  test('B2 Renee plan and balances with day picked produces E1 forecast', () => {
    const base = reneePlanAndBalances()
    const result = submitBill(reneeBillDraft({ due: { kind: 'day', date: '2026-12-09' } }), base)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands.map((command) => command.type)).toEqual(['addCost', 'addHardshipRequest'])
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(endCents(out.days, '2026-12-09')).toBe(2000)
    expect(endCents(out.days, '2026-12-13')).toBe(-2000)
    expect(endCents(out.days, '2026-12-14')).toBe(-3000)
    expect(out.firstShortDay).toEqual({
      day: 12,
      date: '2026-12-12',
      cents: -1000,
    })
  })

  test('B3 currentCardMinimum with issuer other adds one cost and opens help mode', () => {
    const result = submitBill(reneeBillDraft({ issuer: 'other' }), emptySession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toHaveLength(1)
    expect(result.commands[0]?.type).toBe('addCost')
    expect(result.session.hardshipRequest).toBeNull()
    expect(modeOf(result.session, billOf(result.session, result.costId))).toBe('help')
  })

  test('B4 issuer unknown and non-current kinds add one cost with fixed labels and help mode', () => {
    const unknownIssuer = submitBill(reneeBillDraft({ issuer: 'unknown' }), emptySession)
    expect(unknownIssuer.ok).toBe(true)
    if (unknownIssuer.ok) {
      expect(unknownIssuer.commands).toHaveLength(1)
      expect(unknownIssuer.session.hardshipRequest).toBeNull()
      expect(modeOf(unknownIssuer.session, billOf(unknownIssuer.session, unknownIssuer.costId))).toBe('help')
    }
    const cases: [CostKind, string][] = [
      ['collector', 'Collector debt'],
      ['courtOrdered', 'Court-related debt'],
      ['oldDormant', 'Old or dormant debt'],
      ['uncertain', 'Debt, not sure'],
    ]
    for (const [kind, label] of cases) {
      const result = submitBill(reneeBillDraft({ kind, issuer: null }), emptySession)
      expect(result.ok, kind).toBe(true)
      if (!result.ok) continue
      expect(result.commands).toHaveLength(1)
      expect(result.session.costs[0]?.label).toBe(label)
      expect(result.session.costs[0]?.issuer).toBe('notApplicable')
      expect(result.session.hardshipRequest).toBeNull()
      expect(modeOf(result.session, billOf(result.session, result.costId))).toBe('help')
    }
  })

  test('B5 otherBill adds one cost with label Another bill and other mode', () => {
    const result = submitBill(reneeBillDraft({ kind: 'otherBill', issuer: null }), emptySession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toHaveLength(1)
    expect(result.session.costs[0]?.label).toBe('Another bill')
    expect(result.session.costs[0]?.issuer).toBe('notApplicable')
    expect(modeOf(result.session, billOf(result.session, result.costId))).toBe('other')
  })

  test('B6 kind null gives one error on c:bill:kind and leaves session unchanged', () => {
    const result = submitBill(reneeBillDraft({ kind: null, issuer: null }), emptySession)
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:kind', message: 'Choose what kind of bill this is.' }],
    })
  })

  test('B7 currentCardMinimum with issuer null gives one error on c:bill:issuer', () => {
    const result = submitBill(reneeBillDraft({ issuer: null }), emptySession)
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:issuer', message: 'Choose who the bill is from.' }],
    })
  })

  test('B8 amount abc gives one error on c:bill:amount', () => {
    const result = submitBill(reneeBillDraft({ amount: typed('abc') }), emptySession)
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' }],
    })
  })

  test('B9 due none with a plan gives c:bill:on error', () => {
    const result = submitBill(reneeBillDraft({ due: { kind: 'none' } }), reneePlanAndBalances())
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:on', message: 'Choose the day, or choose Date not known.' }],
    })
  })

  test('B10 empty other date fails with a plan and means unknown date without a plan', () => {
    const withPlan = submitBill(reneeBillDraft({ due: { kind: 'other', date: '' } }), reneePlanAndBalances())
    expect(withPlan).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:on', message: 'Enter the date.' }],
    })

    const noPlan = submitBill(reneeBillDraft({ due: { kind: 'other', date: '' } }), emptySession)
    expect(noPlan.ok).toBe(true)
    if (!noPlan.ok) return
    expect(noPlan.session.costs[0]?.schedule).toEqual({ kind: 'once', on: { kind: 'unknown' } })
  })

  test('B11 permitted null gives c:bill:permitted error', () => {
    const result = submitBill(reneeBillDraft({ permitted: null }), emptySession)
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:permitted', message: 'Choose how this can be paid.' }],
    })
  })

  test('B12 date before Day 1 gives c:bill:on error', () => {
    const result = submitBill(reneeBillDraft({ due: { kind: 'other', date: '2026-11-30' } }), reneePlanAndBalances())
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'c:bill:on', message: 'This date is before Day 1. Choose Day 1 or later.' }],
    })
  })

  test('B13 unknown amount and unknown due date produce unscheduled partial forecast', () => {
    const result = submitBill(
      reneeBillDraft({ amount: unknownMoney(), due: { kind: 'unknown' } }),
      reneePlanAndBalances(),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.costs[1]?.amount).toEqual({ kind: 'unknown' })
    expect(result.session.costs[1]?.schedule).toEqual({ kind: 'once', on: { kind: 'unknown' } })
    expect(result.session.hardshipRequest).not.toBeNull()
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(out.unscheduled.map((cost) => cost.costId)).toEqual(['c2'])
    for (const day of out.days) {
      expect(day.combined.kind).toBe('partial')
      if (day.combined.kind === 'partial') {
        expect(day.combined.missing.some((item) => item.reason === 'costDateMissing')).toBe(true)
      }
    }
  })

  test('B14 permitted either stores assigned card, otherOrBank stores unassigned', () => {
    const either = submitBill(reneeBillDraft({ permitted: 'either', assigned: 'card' }), emptySession)
    expect(either.ok).toBe(true)
    if (either.ok) expect(either.session.costs[0]?.assigned).toBe('card')

    const other = submitBill(reneeBillDraft({ permitted: 'otherOrBank', assigned: 'card' }), emptySession)
    expect(other.ok).toBe(true)
    if (other.ok) expect(other.session.costs[0]?.assigned).toBe('unassigned')
  })

  test('B15 toCardBillDraft prefills reneeExampleSession c2 and submits editCost + addHardshipRequest keeping c2', () => {
    const bill = billOf(reneeExampleSession, null)
    const draft = toCardBillDraft(reneeExampleSession, bill)
    expect(draft.bill).toEqual({
      id: 'c2',
      kind: 'currentCardMinimum',
      issuer: 'original',
      amount: typed('$40'),
      due: { kind: 'day', date: '2026-12-09' },
      permitted: 'cash',
      assigned: 'cash',
    })
    const result = submitBill(draft.bill, reneeExampleSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.costId).toBe('c2')
    expect(result.commands.map((command) => command.type)).toEqual(['editCost', 'addHardshipRequest'])
    expect(result.session.costs.map((cost) => cost.id)).toEqual(['c1', 'c2'])
  })

  test('B16 failing drafts keep the draft untouched and return ok false', () => {
    const bad = reneeBillDraft({ amount: typed('abc'), due: { kind: 'other', date: '2026-11-30' } })
    const snapshot = structuredClone(bad)
    const result = submitBill(bad, reneePlanAndBalances())
    expect(result.ok).toBe(false)
    expect(bad).toEqual(snapshot)
  })

  test('B17 two errors at once follow table order and errorSummary(2) matches kept wording', () => {
    const result = submitBill(reneeBillDraft({ kind: null, issuer: null, amount: typed('abc') }), emptySession)
    expect(result).toEqual({
      ok: false,
      errors: [
        { field: 'c:bill:kind', message: 'Choose what kind of bill this is.' },
        { field: 'c:bill:amount', message: 'Enter an amount in dollars, such as 12 or 12.50.' },
      ],
    })
    expect(errorSummary(2)).toBe('2 things to fix. Nothing is kept yet.')
  })

  test('B18 no label is built from typed text and no error message holds a typed value', () => {
    const badText = 'TYPED-SECRET-99'
    const fail = submitBill(
      reneeBillDraft({ amount: typed(badText), due: { kind: 'other', date: badText } }),
      emptySession,
    )
    expect(fail.ok).toBe(false)
    if (!fail.ok) {
      for (const error of fail.errors) expect(error.message).not.toContain(badText)
    }
    const kinds: CostKind[] = [
      'currentCardMinimum',
      'otherBill',
      'oldDormant',
      'collector',
      'courtOrdered',
      'uncertain',
    ]
    for (const kind of kinds) {
      const ok = submitBill(
        reneeBillDraft({ kind, issuer: kind === 'currentCardMinimum' ? 'original' : null }),
        emptySession,
      )
      expect(ok.ok).toBe(true)
      if (ok.ok) expect(ok.session.costs[0]?.label).not.toContain(badText)
    }
  })
})

describe('the terms form, rows T1 to T20 of ticket 19', () => {
  test('T1 toCardBillDraft terms for reneeDraftedSession and for a session with no request', () => {
    expect(startTerms()).toEqual({
      proposed: typed('$15'),
      status: 'drafted',
      unknownTerms: [],
      confirmedPayment: typed(''),
      confirmedFrom: { kind: 'none' },
      confirmedThrough: { kind: 'unknown' },
      confirmedOn: { kind: 'unknown' },
      extras: [],
    })
    expect(toCardBillDraft(emptySession, null).terms).toEqual({
      proposed: typed(''),
      status: 'drafted',
      unknownTerms: [...hardshipQuestionIds],
      confirmedPayment: typed(''),
      confirmedFrom: { kind: 'none' },
      confirmedThrough: { kind: 'unknown' },
      confirmedOn: { kind: 'unknown' },
      extras: [],
    })
  })

  test('T2 changing only status to pending sends setHardshipStatus alone', () => {
    const result = submitTerms({ ...startTerms(), status: 'pending' }, reneeDraftedSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toEqual([{ type: 'setHardshipStatus', status: 'pending' }])
  })

  test('T3 status confirmedEffective with confirmed terms sends editHardshipRequest then setHardshipStatus and gives E2', () => {
    const result = submitTerms(confirmedDraft(), reneeDraftedSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toEqual([
      {
        type: 'editHardshipRequest',
        terms: {
          proposed: { kind: 'known', cents: 1500 },
          unknownTerms: [],
          reportedExtras: [],
          confirmed: {
            confirmedOn: { kind: 'known', date: '2026-12-02' },
            from: '2026-12-09',
            through: { kind: 'known', date: '2026-12-09' },
            payment: 1500,
          },
        },
      },
      { type: 'setHardshipStatus', status: 'confirmedEffective' },
    ])
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(endCents(out.days, '2026-12-09')).toBe(4500)
    expect(endCents(out.days, '2026-12-13')).toBe(500)
    expect(endCents(out.days, '2026-12-14')).toBe(-500)
    expect(out.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
  })

  test('T4 confirmedEffective with blank or unknown payment fails on confirmed:payment', () => {
    for (const confirmedPayment of [typed(''), unknownMoney()]) {
      expect(submitTerms(confirmedDraft({ confirmedPayment }), reneeDraftedSession)).toEqual({
        ok: false,
        errors: [{ field: 'confirmed:payment', message: 'Enter the confirmed payment.' }],
      })
    }
  })

  test('T5 confirmedEffective with from none fails on confirmed:from', () => {
    expect(submitTerms(confirmedDraft({ confirmedFrom: { kind: 'none' } }), reneeDraftedSession)).toEqual({
      ok: false,
      errors: [{ field: 'confirmed:from', message: 'Choose the day the confirmed payment starts.' }],
    })
  })

  test('T6 confirmedEffective with through none fails, through unknown succeeds', () => {
    expect(submitTerms(confirmedDraft({ confirmedThrough: { kind: 'none' } }), reneeDraftedSession)).toEqual({
      ok: false,
      errors: [{ field: 'confirmed:through', message: 'Choose the last day, or choose End date not known.' }],
    })
    expect(submitTerms(confirmedDraft({ confirmedThrough: { kind: 'unknown' } }), reneeDraftedSession).ok).toBe(true)
  })

  test('T7 through before from rejects rangeReversed on confirmed:through', () => {
    const result = submitTerms(
      confirmedDraft({
        confirmedFrom: { kind: 'day', date: '2026-12-09' },
        confirmedThrough: { kind: 'day', date: '2026-12-08' },
      }),
      reneeDraftedSession,
    )
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'confirmed:through', message: 'The last day is before the first day.' }],
    })
  })

  test('T8 confirmed with through unknown makes Days 9 to 14 partial with end-date note', () => {
    const result = submitTerms(confirmedDraft({ confirmedThrough: { kind: 'unknown' } }), reneeDraftedSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(dayOf(out.days, '2026-12-08').combined).toEqual({ kind: 'complete', cents: 7000 })
    const expected = [
      ['2026-12-09', 4500],
      ['2026-12-10', 3500],
      ['2026-12-11', 2500],
      ['2026-12-12', 1500],
      ['2026-12-13', 500],
      ['2026-12-14', -500],
    ] as const
    for (const [date, cents] of expected) {
      expect(dayOf(out.days, date).combined).toEqual({
        kind: 'partial',
        cents,
        missing: [{ reason: 'confirmedEndUnknown', costId: 'c2' }],
      })
    }
  })

  test('T9 confirmed with one $5 extra on Day 9 reduces Days 9 to 14 by $5, complete', () => {
    const result = submitTerms(
      confirmedDraft({ extras: [{ key: 'x1', amount: typed('5'), on: { kind: 'day', date: '2026-12-09' } }] }),
      reneeDraftedSession,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.hardshipRequest?.reportedExtras).toEqual([
      { amount: { kind: 'known', cents: 500 }, on: { kind: 'known', date: '2026-12-09' } },
    ])
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect([
      endCents(out.days, '2026-12-09'),
      endCents(out.days, '2026-12-10'),
      endCents(out.days, '2026-12-11'),
      endCents(out.days, '2026-12-12'),
      endCents(out.days, '2026-12-13'),
      endCents(out.days, '2026-12-14'),
    ]).toEqual([4000, 3000, 2000, 1000, 0, -1000])
    expect(dayOf(out.days, '2026-12-14').combined.kind).toBe('complete')
  })

  test('T10 extra with blank amount fails; extra with unknown amount makes Days 9 to 14 partial', () => {
    const fail = submitTerms(
      confirmedDraft({ extras: [{ key: 'x1', amount: typed(''), on: { kind: 'day', date: '2026-12-09' } }] }),
      reneeDraftedSession,
    )
    expect(fail).toEqual({
      ok: false,
      errors: [{ field: 'extra:x1:amount', message: "Enter the amount, or choose I don't know." }],
    })

    const ok = submitTerms(
      confirmedDraft({ extras: [{ key: 'x1', amount: unknownMoney(), on: { kind: 'day', date: '2026-12-09' } }] }),
      reneeDraftedSession,
    )
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    const input = toForecastInput(ok.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(dayOf(out.days, '2026-12-08').combined.kind).toBe('complete')
    for (const date of ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']) {
      expect(dayOf(out.days, date).combined).toMatchObject({
        kind: 'partial',
        missing: [{ reason: 'extraMissing', costId: 'c2' }],
      })
    }
  })

  test('T11 extra with day none fails; extra with day unknown succeeds', () => {
    const fail = submitTerms(
      confirmedDraft({ extras: [{ key: 'x1', amount: typed('5'), on: { kind: 'none' } }] }),
      reneeDraftedSession,
    )
    expect(fail).toEqual({
      ok: false,
      errors: [{ field: 'extra:x1:on', message: 'Choose the day, or choose Date not known.' }],
    })
    expect(
      submitTerms(
        confirmedDraft({ extras: [{ key: 'x1', amount: typed('5'), on: { kind: 'unknown' } }] }),
        reneeDraftedSession,
      ).ok,
    ).toBe(true)
  })

  test('T12 moving from confirmed to refused keeps stored confirmed terms and restores E1; back to confirmed restores E2', () => {
    const confirmed = submitTerms(confirmedDraft(), reneeDraftedSession)
    if (!confirmed.ok) throw new Error('expected confirmed ok')

    const refused = submitTerms({ ...startTerms(confirmed.session), status: 'refused' }, confirmed.session)
    expect(refused.ok).toBe(true)
    if (!refused.ok) return
    expect(refused.commands).toEqual([{ type: 'setHardshipStatus', status: 'refused' }])
    expect(refused.session.hardshipRequest?.confirmed).toEqual(confirmed.session.hardshipRequest?.confirmed)
    const refusedInput = toForecastInput(refused.session)
    if (refusedInput === null) throw new Error('expected forecast input')
    expect(endCents(forecast(refusedInput).days, '2026-12-14')).toBe(-3000)

    const back = submitTerms({ ...startTerms(refused.session), status: 'confirmedEffective' }, refused.session)
    expect(back.ok).toBe(true)
    if (!back.ok) return
    expect(back.commands).toEqual([{ type: 'setHardshipStatus', status: 'confirmedEffective' }])
    const backInput = toForecastInput(back.session)
    if (backInput === null) throw new Error('expected forecast input')
    expect(endCents(forecast(backInput).days, '2026-12-14')).toBe(-500)
  })

  test('T13 hidden confirmed fields with bad text are ignored when status is refused', () => {
    const result = submitTerms(
      { ...startTerms(), status: 'refused', confirmedPayment: typed('abc') },
      reneeDraftedSession,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toEqual([{ type: 'setHardshipStatus', status: 'refused' }])
  })

  test('T14 unknownTerms are normalized in hardshipQuestionIds order', () => {
    const result = submitTerms({ ...startTerms(), unknownTerms: ['fees', 'dates'] }, reneeDraftedSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.hardshipRequest?.unknownTerms).toEqual(['dates', 'fees'])

    const seven = hardshipQuestionIds.filter((id) => id !== 'fees')
    const afterUntick = submitTerms({ ...startTerms(result.session), unknownTerms: [...seven] }, result.session)
    expect(afterUntick.ok).toBe(true)
    if (afterUntick.ok) expect(afterUntick.session.hardshipRequest?.unknownTerms).toHaveLength(7)
  })

  test('T15 proposed payment higher than minimum is stored and does not change forecast', () => {
    const result = submitTerms({ ...startTerms(), proposed: typed('50') }, reneeDraftedSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.hardshipRequest?.proposed).toEqual({ kind: 'known', cents: 5000 })
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    expect(endCents(forecast(input).days, '2026-12-14')).toBe(-3000)
  })

  test('T16 confirmed dates after plan give E6; with no plan an empty typed through is unknown', () => {
    const result = submitTerms(
      confirmedDraft({
        confirmedFrom: { kind: 'other', date: '2026-12-15' },
        confirmedThrough: { kind: 'other', date: '2026-12-21' },
      }),
      reneeDraftedSession,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(endCents(out.days, '2026-12-09')).toBe(2000)
    expect(endCents(out.days, '2026-12-13')).toBe(-2000)
    expect(endCents(out.days, '2026-12-14')).toBe(-3000)

    const noPlanBill = submitBill(reneeBillDraft(), emptySession)
    if (!noPlanBill.ok) throw new Error('expected ok')
    const noPlanTerms = submitTerms(
      {
        ...toCardBillDraft(noPlanBill.session, billOf(noPlanBill.session, null)).terms,
        status: 'confirmedEffective',
        confirmedPayment: typed('15'),
        confirmedFrom: { kind: 'other', date: '2026-12-09' },
        confirmedThrough: { kind: 'other', date: '' },
        confirmedOn: { kind: 'other', date: '' },
      },
      noPlanBill.session,
    )
    expect(noPlanTerms.ok).toBe(true)
    if (noPlanTerms.ok) {
      expect(noPlanTerms.session.hardshipRequest?.confirmed?.through).toEqual({ kind: 'unknown' })
      expect(noPlanTerms.session.hardshipRequest?.confirmed?.confirmedOn).toEqual({ kind: 'unknown' })
    }
  })

  test('T17 nextExtraKey gives x3 after x1 and x2 and never reuses an existing key', () => {
    expect(nextExtraKey([])).toBe('x1')
    expect(nextExtraKey([extraRow('x1'), extraRow('x2')])).toBe('x3')
    expect(nextExtraKey([extraRow('x1'), extraRow('x3')])).toBe('x4')
    expect(nextExtraKey([extraRow('x2')])).toBe('x3')
  })

  test('T18 unchanged terms send no commands and return the same session object', () => {
    const result = submitTerms(startTerms(), reneeDraftedSession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.commands).toEqual([])
    expect(result.session).toBe(reneeDraftedSession)
  })

  test('T19 blanking hidden confirmed payment under status refused preserves stored confirmed terms', () => {
    const confirmed = submitTerms(confirmedDraft(), reneeDraftedSession)
    if (!confirmed.ok) throw new Error('expected ok')
    const refused = submitTerms(
      { ...startTerms(confirmed.session), status: 'refused', confirmedPayment: typed('') },
      confirmed.session,
    )
    expect(refused.ok).toBe(true)
    if (!refused.ok) return
    expect(refused.commands).toEqual([{ type: 'setHardshipStatus', status: 'refused' }])
    expect(refused.session.hardshipRequest?.confirmed).toEqual(confirmed.session.hardshipRequest?.confirmed)
  })

  test('T20 forced hardshipTermInvalid rejection maps to status with generic message', () => {
    const result = submitTerms({ ...startTerms(), unknownTerms: ['not-a-real-id'] }, reneeDraftedSession)
    expect(result).toEqual({
      ok: false,
      errors: [{ field: 'status', message: 'This did not work. Check this part and try again.' }],
    })
  })
})

describe("the PRD's Renee table through the form, rows E1 to E8 of ticket 19", () => {
  test('E1 every status except confirmedEffective keeps original Renee figures even with confirmed terms stored', () => {
    const withConfirmed = submitTerms(
      {
        ...toCardBillDraft(reneeDraftedSession, billOf(reneeDraftedSession, null)).terms,
        status: 'confirmedEffective',
        confirmedPayment: typed('15'),
        confirmedFrom: { kind: 'day', date: '2026-12-09' },
        confirmedThrough: { kind: 'day', date: '2026-12-09' },
        confirmedOn: { kind: 'day', date: '2026-12-02' },
      },
      reneeDraftedSession,
    )
    if (!withConfirmed.ok) throw new Error('expected ok')
    const nonConfirmed: HardshipStatus[] = hardshipStatusOrder.filter((status) => status !== 'confirmedEffective')
    let current = withConfirmed.session
    for (const status of nonConfirmed) {
      const moved = submitTerms({ ...toCardBillDraft(current, billOf(current, null)).terms, status }, current)
      expect(moved.ok, status).toBe(true)
      if (!moved.ok) continue
      current = moved.session
      expect(current.hardshipRequest?.confirmed).not.toBeNull()
      const input = toForecastInput(current)
      if (input === null) throw new Error('expected forecast input')
      const out = forecast(input)
      expect(endCents(out.days, '2026-12-09')).toBe(2000)
      expect(endCents(out.days, '2026-12-11')).toBe(0)
      expect(endCents(out.days, '2026-12-13')).toBe(-2000)
      expect(endCents(out.days, '2026-12-14')).toBe(-3000)
      expect(out.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
      for (const day of out.days) expect(day.combined.kind).toBe('complete')
      const rows = hardshipBranchRows(current)
      expect(rows[0]?.heading).toBe('With the original minimum')
      expect(rows[0]?.end.figure).toBe('−$30 short')
    }
  })

  test('E2 Renee confirmed $15 on Day 9 gives Day 9 $45, Day 13 $5, Day 14 -$5 and first short day Day 14', () => {
    const result = submitTerms(
      {
        ...toCardBillDraft(reneeDraftedSession, billOf(reneeDraftedSession, null)).terms,
        status: 'confirmedEffective',
        confirmedPayment: typed('15'),
        confirmedFrom: { kind: 'day', date: '2026-12-09' },
        confirmedThrough: { kind: 'day', date: '2026-12-09' },
        confirmedOn: { kind: 'day', date: '2026-12-02' },
      },
      reneeDraftedSession,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(endCents(out.days, '2026-12-09')).toBe(4500)
    expect(endCents(out.days, '2026-12-13')).toBe(500)
    expect(endCents(out.days, '2026-12-14')).toBe(-500)
    expect(out.firstShortDay).toEqual({ day: 14, date: '2026-12-14', cents: -500 })
  })

  test('E3 collector and court-related debts add no request and open help mode', () => {
    for (const kind of ['collector', 'courtOrdered'] as const) {
      const result = submitBill(reneeBillDraft({ kind, issuer: null }), emptySession)
      expect(result.ok).toBe(true)
      if (!result.ok) continue
      expect(result.session.hardshipRequest).toBeNull()
      expect(modeOf(result.session, billOf(result.session, result.costId))).toBe('help')
    }
  })

  test('E4 otherBill adds no request and opens other mode', () => {
    const result = submitBill(reneeBillDraft({ kind: 'otherBill', issuer: null }), emptySession)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.session.hardshipRequest).toBeNull()
    expect(modeOf(result.session, billOf(result.session, result.costId))).toBe('other')
  })

  test('E5 Renee with $50 card and minimum marked Needs a bank or another way keeps cash complete and marks cost unresolved', () => {
    const base = run(
      emptySession,
      { type: 'setPlan', start: '2026-12-01', lengthDays: 14 },
      {
        type: 'setSnapshot',
        snapshot: {
          time: null,
          cash: { kind: 'known', cents: 15000 },
          card: { amount: { kind: 'known', cents: 5000 }, access: 'available' },
        },
      },
      {
        type: 'addCost',
        cost: {
          label: 'Essentials',
          amount: { kind: 'known', cents: 1000 },
          schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
          permitted: 'cash',
          assigned: 'cash',
          kind: 'everyday',
          issuer: 'notApplicable',
        },
      },
    )
    const saved = submitBill(
      reneeBillDraft({ due: { kind: 'day', date: '2026-12-09' }, permitted: 'otherOrBank', assigned: 'unassigned' }),
      base,
    )
    expect(saved.ok).toBe(true)
    if (!saved.ok) return
    const input = toForecastInput(saved.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(dayOf(out.days, '2026-12-08').combined).toEqual({ kind: 'complete', cents: 12000 })
    expect(dayOf(out.days, '2026-12-09').combined).toEqual({
      kind: 'partial',
      cents: 7000,
      missing: [{ reason: 'methodUnresolved', costId: 'c2' }],
    })
    expect(dayOf(out.days, '2026-12-14').combined).toEqual({
      kind: 'partial',
      cents: 2000,
      missing: [{ reason: 'methodUnresolved', costId: 'c2' }],
    })
    expect(dayOf(out.days, '2026-12-09').cash).toEqual({ kind: 'complete', cents: 6000 })
    expect(dayOf(out.days, '2026-12-14').cash).toEqual({ kind: 'complete', cents: 1000 })
    expect(out.unresolved).toEqual([{ costId: 'c2', why: 'needsBankOrOther' }])
  })

  test('E6 confirmed $15 from Day 15 through Day 21 leaves Day 9 through Day 14 unchanged', () => {
    const result = submitTerms(
      {
        ...toCardBillDraft(reneeDraftedSession, billOf(reneeDraftedSession, null)).terms,
        status: 'confirmedEffective',
        confirmedPayment: typed('15'),
        confirmedFrom: { kind: 'other', date: '2026-12-15' },
        confirmedThrough: { kind: 'other', date: '2026-12-21' },
        confirmedOn: { kind: 'day', date: '2026-12-02' },
      },
      reneeDraftedSession,
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const input = toForecastInput(result.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect(endCents(out.days, '2026-12-09')).toBe(2000)
    expect(endCents(out.days, '2026-12-13')).toBe(-2000)
    expect(endCents(out.days, '2026-12-14')).toBe(-3000)
    expect(out.firstShortDay).toEqual({ day: 12, date: '2026-12-12', cents: -1000 })
  })

  test('E7 reneeReturnDay9EndSession through paper reproduces Days 9 to 14', () => {
    const values = toReturnValues(reneeReturnDay9EndSession)
    if (values === null) throw new Error('expected return values')
    const rebuilt = fromReturnValues(values)
    expect(rebuilt.ok).toBe(true)
    if (!rebuilt.ok) return
    const input = toForecastInput(rebuilt.session)
    if (input === null) throw new Error('expected forecast input')
    const out = forecast(input)
    expect([
      endCents(out.days, '2026-12-09'),
      endCents(out.days, '2026-12-10'),
      endCents(out.days, '2026-12-11'),
      endCents(out.days, '2026-12-12'),
      endCents(out.days, '2026-12-13'),
      endCents(out.days, '2026-12-14'),
    ]).toEqual([4500, 3500, 2500, 1500, 500, -500])
  })

  test('E8 Renee with cash $155 and pending proposed $15 has zeroBuffer on proposed row only', () => {
    const with155 = run(reneeDraftedSession, {
      type: 'setSnapshot',
      snapshot: {
        time: null,
        cash: { kind: 'known', cents: 15500 },
        card: { amount: { kind: 'notApplicable' }, access: 'unknown' },
      },
    })
    const pending = submitTerms(
      { ...toCardBillDraft(with155, billOf(with155, null)).terms, status: 'pending' },
      with155,
    )
    expect(pending.ok).toBe(true)
    if (!pending.ok) return
    const rows = hardshipBranchRows(pending.session)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      heading: 'With the original minimum',
      end: { figure: '−$25 short', lines: [] },
      firstShort: 'Day 12, Sat Dec 12, −$5 short',
      zeroBuffer: false,
    })
    expect(rows[1]).toMatchObject({
      heading: 'If the issuer confirms my proposed payment',
      end: { figure: '$0', lines: [] },
      firstShort: 'none inside this plan',
      zeroBuffer: true,
    })
  })
})
