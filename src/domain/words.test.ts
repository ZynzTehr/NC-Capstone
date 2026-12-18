// Unit suite words: rows D1 to D8, then the rows of "How long my money lasts" from tickets 36 and 38. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import {
  danaAsked37Session,
  danaDrafted20Session,
  prdDanaSession,
  danaOriginal,
  reneeConfirmedSession,
  reneeDraftedSession,
  reneeExampleSession,
  reneeOriginal,
} from './fixtures'
import { hardshipQuestionIds } from './hardship'
import { howLong } from './how-long'
import type { HowLong } from './how-long'
import { toReturnValues } from './return-values'
import type { ReturnAction, ReturnCost, ReturnHardship, ReturnTimingRequest } from './return-values'
import {
  actionSubjectWords,
  assignedWords,
  costKindWords,
  describeAction,
  describeCost,
  describeHardshipRequest,
  describeHowLong,
  describeInstallmentDates,
  describeInstallments,
  describePaidInstallmentDates,
  describePaidInstallments,
  describePay,
  describeTimingRequest,
  hardshipStatusMeanings,
  hardshipStatusOrder,
  hardshipStatusWords,
  hardshipTag,
  hardshipTopicWords,
  backOnTrackWords,
  incomeSourceWords,
  laterPaysLine,
  payRepeatWords,
  howLongCarryClause,
  countedPayWords,
  howLongCounting,
  howLongHeading,
  howLongNoCostsSheet,
  howLongNoFigureSheet,
  issuerWords,
  CHANGE_PAY_BUTTON,
  PAY_DID_NOT_COME,
  PAY_DID_NOT_COME_SCREEN,
  payNotCountedNote,
  payNotCountedScreen,
  payRuleWords,
  permittedWords,
  responseKindWords,
  timingAnswerWords,
  timingStatusWords,
  unresolvedWords,
} from './words'
import type { Amount, DatedCost, ForecastInput, IncomeExpectation, LocalDate, PlanWindow, Session } from './types'

const plan: PlanWindow = { start: '2026-12-01', lengthDays: 14 }
type Body = Omit<ReturnCost, 'line' | 'label'>
const base: Body = {
  amount: { kind: 'known', cents: 1000 },
  schedule: { kind: 'noDate' },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
}
const EVERYDAY = 'Everyday (food, transport or contact)'

const dana = (session: Session, label: string): Body => {
  const found = session.costs.find((cost) => cost.label === label)
  if (found === undefined) throw new Error('no such cost')
  const { amount, permitted, assigned, kind, issuer, schedule } = found
  const shape: ReturnCost['schedule'] =
    schedule.kind === 'daily'
      ? schedule
      : schedule.kind === 'weekly'
        ? { kind: 'weekly', first: schedule.first }
        : schedule.kind === 'monthly'
          ? { kind: 'monthly', first: schedule.first }
          : schedule.on.kind === 'known'
            ? { kind: 'once', on: schedule.on.date }
            : { kind: 'noDate' }
  return { amount, schedule: shape, permitted, assigned, kind, issuer }
}

describe('describeCost', () => {
  test('D1 Dana food', () => {
    expect(describeCost(dana(prdDanaSession, 'Food'), plan)).toBe(
      `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: ${EVERYDAY}`,
    )
  })
  test('D2 Dana family contribution', () => {
    expect(describeCost(dana(prdDanaSession, 'Family contribution'), plan)).toBe(
      '$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make',
    )
  })
  test('D3 Renee credit card minimum', () => {
    expect(describeCost(dana(reneeExampleSession, 'Credit card minimum'), plan)).toBe(
      "$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer",
    )
  })
  test('D4 a daily cost with a fixed last day', () => {
    const cost: Body = {
      ...base,
      schedule: { kind: 'daily', first: '2026-12-08', last: { kind: 'date', date: '2026-12-10' } },
    }
    expect(describeCost(cost, plan)).toBe(
      `$10; Every day from Day 8, Tue Dec 8 through Day 10, Thu Dec 10; Can be paid by: Cash only; Paid from: Cash; Kind: ${EVERYDAY}`,
    )
  })
  test('D5 an unknown amount with no date', () => {
    const cost: Body = {
      ...base,
      amount: { kind: 'unknown' },
      permitted: 'otherOrBank',
      assigned: 'unassigned',
      kind: 'otherBill',
    }
    expect(describeCost(cost, plan)).toBe(
      "I don't know; No date yet; Can be paid by: Needs a bank or another way; Paid from: Not decided; Kind: Another bill",
    )
  })
  test('D6 a date after the plan end', () => {
    const cost: Body = {
      ...base,
      amount: { kind: 'known', cents: 2000 },
      schedule: { kind: 'once', on: '2026-12-20' },
      permitted: 'card',
      assigned: 'card',
    }
    expect(describeCost(cost, plan)).toBe(
      `$20; One day: Sun Dec 20, 2026; Can be paid by: Card only; Paid from: Card; Kind: ${EVERYDAY}`,
    )
  })
})

describe('describeCost of ticket 26: still owed', () => {
  const family: Body = {
    amount: { kind: 'known', cents: 6000 },
    schedule: { kind: 'once', on: '2026-12-05' },
    permitted: 'cash',
    assigned: 'cash',
    kind: 'voluntaryHousehold',
    issuer: 'notApplicable',
  }
  const BASE =
    '$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make'
  test('G3 a still owed entry adds one part for each entry', () => {
    expect(describeCost({ ...family, stillOwed: [{ date: '2026-12-05', on: '2026-12-07' }] }, plan)).toBe(
      `${BASE}; Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7`,
    )
    expect(
      describeCost(
        {
          ...family,
          stillOwed: [
            { date: '2026-12-05', on: '2026-12-07' },
            { date: '2026-12-06', on: '2026-12-08' },
          ],
        },
        plan,
      ),
    ).toBe(
      `${BASE}; Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7; Still owed: Day 6, Sun Dec 6, counts on Day 8, Tue Dec 8`,
    )
    expect(describeCost({ ...family, stillOwed: [{ date: '2026-12-05', on: '2026-12-20' }] }, plan)).toBe(
      `${BASE}; Still owed: Day 5, Sat Dec 5, counts on Sun Dec 20, 2026`,
    )
    expect(describeCost(family, plan)).toBe(BASE)
  })

  test('G3 the entry follows the bill from part', () => {
    const minimum: Body = { ...family, kind: 'currentCardMinimum', issuer: 'original' }
    expect(describeCost({ ...minimum, stillOwed: [{ date: '2026-12-05', on: '2026-12-07' }] }, plan)).toBe(
      "$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer; Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7",
    )
  })
})

describe('the word maps', () => {
  test('D7 each map has exactly the keys of its type and the strings of the Words section', () => {
    expect(permittedWords).toEqual({
      cash: 'Cash only',
      card: 'Card only',
      either: 'Cash or card',
      bank: 'Bank only',
      otherOrBank: 'Needs a bank or another way',
      unknown: "I don't know",
    })
    expect(assignedWords).toEqual({ cash: 'Cash', card: 'Card', bank: 'Bank', unassigned: 'Not decided' })
    expect(costKindWords).toEqual({
      everyday: 'Everyday (food, transport or contact)',
      voluntaryHousehold: 'Household payment I choose to make',
      currentCardMinimum: 'Credit card minimum',
      otherBill: 'Another bill',
      oldDormant: 'Old or dormant debt',
      collector: 'Debt with a collector',
      courtOrdered: 'Court-ordered payment',
      uncertain: 'Not sure',
    })
    expect(issuerWords).toEqual({ original: "The card's issuer", other: 'Someone else', unknown: "I don't know" })
    expect(unresolvedWords).toEqual({
      unassigned: 'not assigned to cash or card',
      needsBankOrOther: 'needs a bank or another way to pay',
      methodUnknown: 'way to pay not known',
      cardNotUsable: 'set to card, and no card can be used',
      bankNotCounted: 'set to bank, and no bank money is counted',
    })
  })
  test('KW1 the bank words', () => {
    expect(permittedWords.bank).toBe('Bank only')
    expect(assignedWords.bank).toBe('Bank')
    expect(unresolvedWords.bankNotCounted).toBe('set to bank, and no bank money is counted')
  })
  test('D8 the maps the money picture reads equal its earlier literals', () => {
    expect(Object.keys(permittedWords)).toEqual(['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown'])
    expect(permittedWords.cash).toBe('Cash only')
    expect(permittedWords.card).toBe('Card only')
    expect(permittedWords.either).toBe('Cash or card')
    expect(permittedWords.otherOrBank).toBe('Needs a bank or another way')
    expect(permittedWords.unknown).toBe("I don't know")
    expect(assignedWords.cash).toBe('Cash')
    expect(assignedWords.card).toBe('Card')
    expect(assignedWords.unassigned).toBe('Not decided')
    expect(unresolvedWords.unassigned).toBe('not assigned to cash or card')
    expect(unresolvedWords.needsBankOrOther).toBe('needs a bank or another way to pay')
    expect(unresolvedWords.methodUnknown).toBe('way to pay not known')
    expect(unresolvedWords.cardNotUsable).toBe('set to card, and no card can be used')
  })
})

describe('describePay', () => {
  test('W1 Dana expected pay on her plan', () => {
    const income = prdDanaSession.income
    if (income === null) throw new Error('no income')
    expect(describePay(income, plan)).toBe(
      "Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No",
    )
  })
  test('W2 a known amount, days, method and confirmation', () => {
    expect(
      describePay(
        {
          amount: { kind: 'known', cents: 20000 },
          expectedOn: { kind: 'known', date: '2026-12-10' },
          usableOn: { kind: 'known', date: '2026-12-12' },
          method: 'check',
          confirmed: 'yes',
        },
        plan,
      ),
    ).toBe('Day: Day 10, Thu Dec 10; Amount: $200; Usable day: Day 12, Sat Dec 12; Method: Check; Confirmed: Yes')
  })
  test('W3 not entered and unknown parts all read as I do not know', () => {
    expect(
      describePay(
        {
          amount: { kind: 'notEntered' },
          expectedOn: { kind: 'unknown' },
          usableOn: { kind: 'unknown' },
          method: 'unknown',
          confirmed: 'unknown',
        },
        plan,
      ),
    ).toBe(
      "Day: I don't know; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: I don't know",
    )
  })
})

// Rows V1 to V14: the words of "How long my money lasts". The inputs are the hand-built ones of rows H1 to H28.
// Rows EU1 to EU8, EU23, EU24 and EU28 of ticket 38 are at the end of the file: the opening note and no cost listed.
// Rows CW1 to CW10 of ticket 42 are the same rows in the words of the calendar redesign: covers, runsShort, carryClause.
const cashOf = (cents: number): Amount => ({ kind: 'known', cents })
function plain(o: {
  cash: Amount
  card?: ForecastInput['snapshot']['card']
  lengthDays?: 14 | 21
  asOf?: LocalDate
  costs?: DatedCost[]
  withdrawals?: ForecastInput['withdrawals']
}): ForecastInput {
  return {
    window: { start: '2026-12-01', lengthDays: o.lengthDays ?? 14 },
    snapshot: {
      asOf: o.asOf ?? '2026-12-01',
      cash: o.cash,
      card: o.card ?? { amount: { kind: 'notApplicable' }, access: 'unknown' },
    },
    costs: o.costs ?? [],
    withdrawals: o.withdrawals ?? [],
    effectiveInstallments: [],
    confirmedTerms: [],
  }
}
const food10: DatedCost = {
  id: 'c1',
  label: 'Food',
  amount: cashOf(1000),
  schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'planEnd' } },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}
const words = (input: ForecastInput) =>
  describeHowLong(
    howLong(input),
    input.window,
    (id) => input.costs.find((c) => c.id === id)?.label ?? 'unknown cost',
    input.costs.length,
  )
const NOTE = 'These figures leave something out.'
const COVERS_180 = 'Covers your listed costs through the 180 days counted.'
const CARRY = 'Daily costs carry on past the plan end.'
const NO_COSTS = "Can't tell yet. No costs listed."
const none = {
  partialNote: null,
  carryClause: null,
  leftOut: [],
  pocketAfterPlan: null,
  carried: [],
  counting: null,
}
const foodThrough = [{ label: 'Food', value: '$10, each day through Sat May 29, 2027' }]

describe('describeHowLong', () => {
  // Counts in the covers lines below, from the day the money was counted through the last covered day, both included:
  // V1 10, V2 11, V4 30, V5 19, V8 17, V9 17, V12 6, V13 22, P2 42, P3 60, P5 20, P6 10.
  test('V1 Dana: covers 10 days, runs short on Fri Dec 11 (row CW1)', () => {
    expect(words(danaOriginal)).toEqual({
      ...none,
      covers: 'Covers your listed costs for 10 days.',
      runsShort: '(Money runs short Fri Dec 11)',
    })
  })
  test('V2 Renee: exactly $0 on Day 11 is covered (row CW4)', () => {
    expect(words(reneeOriginal)).toEqual({
      ...none,
      covers: 'Covers your listed costs for 11 days.',
      runsShort: '(Money runs short Sat Dec 12)',
    })
  })
  test('V3 short on the day the money was counted', () => {
    const input = plain({
      cash: cashOf(500),
      asOf: '2026-12-07',
      costs: [{ ...food10, schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } } }],
    })
    expect(words(input)).toEqual({ ...none, covers: 'Short from Day 7.', runsShort: '(Money runs short Mon Dec 7)' })
  })
  test('V4 short after the plan, daily cost carried', () => {
    expect(words(plain({ cash: cashOf(30000), costs: [food10] }))).toEqual({
      ...none,
      covers: 'Covers your listed costs for 30 days.',
      runsShort: '(Money runs short Thu Dec 31)',
      carryClause: CARRY,
      carried: foodThrough,
      counting: howLongCounting,
    })
  })
  test('V5 short after the plan because of a one-time cost, nothing carried', () => {
    const phone: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Phone',
      amount: cashOf(12000),
      schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-20' } },
    }
    expect(words(plain({ cash: cashOf(10000), costs: [phone] }))).toEqual({
      ...none,
      covers: 'Covers your listed costs for 19 days.',
      runsShort: '(Money runs short Sun Dec 20)',
      counting: howLongCounting,
    })
  })
  test('V6 not short on any of the 180 days, daily cost carried', () => {
    expect(words(plain({ cash: cashOf(180000), costs: [food10] }))).toEqual({
      ...none,
      covers: COVERS_180,
      runsShort: null,
      carryClause: CARRY,
      carried: foodThrough,
      counting: howLongCounting,
    })
  })
  test('V7 not short, no daily cost goes on', () => {
    const stops: DatedCost = {
      ...food10,
      schedule: { kind: 'daily', first: '2026-12-01', last: { kind: 'date', date: '2026-12-10' } },
    }
    expect(words(plain({ cash: cashOf(10000), costs: [stops] }))).toEqual({
      ...none,
      covers: COVERS_180,
      runsShort: null,
      counting: howLongCounting,
    })
  })
  test('V8 a pocket that runs short first after the plan keeps its row', () => {
    const input = plain({
      cash: cashOf(4000),
      card: { amount: cashOf(14000), access: 'available' },
      withdrawals: [{ id: 'w1', on: '2026-12-01', cashReceived: 10000, fee: cashOf(200), reflected: false }],
      costs: [food10],
    })
    expect(words(input)).toEqual({
      ...none,
      covers: 'Covers your listed costs for 17 days.',
      runsShort: '(Money runs short Fri Dec 18)',
      carryClause: CARRY,
      pocketAfterPlan: {
        label: 'Cash runs short first after the plan',
        date: 'Tue Dec 15, 2026',
        money: { figure: '−$10 short', lines: [] },
      },
      carried: foodThrough,
      counting: howLongCounting,
    })
  })
  test('V9 an unknown amount: partial, and its line is on the calendar figure, not in this text', () => {
    const input: ForecastInput = {
      ...danaOriginal,
      costs: danaOriginal.costs.map((c) => (c.id === 'c2' ? { ...c, amount: { kind: 'unknown' } } : c)),
    }
    expect(words(input)).toEqual({
      ...none,
      partialNote: NOTE,
      covers: 'Covers your listed costs for 17 days.',
      runsShort: '(Money runs short Fri Dec 18)',
      carryClause: CARRY,
      carried: [
        { label: 'Food', value: '$6, each day through Sat May 29, 2027' },
        { label: 'Bus', value: "I don't know, each day through Sat May 29, 2027" },
      ],
      counting: howLongCounting,
    })
  })
  test('V10 not short and partial with no cost listed: the lines are left out lines', () => {
    const input = plain({ cash: cashOf(4000), card: { amount: cashOf(14000), access: 'unknown' } })
    expect(words(input)).toEqual({
      ...none,
      partialNote: NOTE,
      covers: NO_COSTS,
      runsShort: null,
      leftOut: ['does not include: card money, access not confirmed'],
    })
  })
  test('V11 no figure yet', () => {
    expect(describeHowLong(null, plan, () => 'x', 1)).toEqual({
      ...none,
      covers: 'No figure yet, so how long my money lasts cannot be worked out.',
      runsShort: null,
    })
  })
  test('V12 partial inside the plan keeps the covers line and opens with the note', () => {
    const input: ForecastInput = {
      ...danaOriginal,
      snapshot: { ...danaOriginal.snapshot, card: { amount: cashOf(3800), access: 'unknown' } },
    }
    expect(words(input)).toEqual({
      ...none,
      partialNote: NOTE,
      covers: 'Covers your listed costs for 6 days.',
      runsShort: '(Money runs short Mon Dec 7)',
    })
  })
  test('V13 a 21-day plan, and a year boundary', () => {
    const long = words(plain({ cash: cashOf(22500), lengthDays: 21, costs: [food10] }))
    expect(long.covers).toBe('Covers your listed costs for 22 days.')
    expect(long.runsShort).toBe('(Money runs short Wed Dec 23)')
    const year = words(plain({ cash: cashOf(31000), costs: [food10] }))
    expect(year.covers).toBe('Covers your listed costs for 31 days.')
    expect(year.runsShort).toBe('(Money runs short Fri Jan 1)')
  })
  test('V14 a short day after the plan with no covered day before it throws', () => {
    const how: HowLong = {
      lookAheadEnd: '2027-05-29',
      asOfDay: 1,
      outcome: {
        kind: 'short',
        lastCovered: null,
        firstShort: { day: 15, date: '2026-12-15', cents: -1000 },
        projected: { kind: 'complete', cents: -1000 },
      },
      pocketFirst: null,
      pocketAfterPlan: null,
      carried: [],
    }
    expect(() => describeHowLong(how, plan, () => 'x', 1)).toThrow(
      new Error('describeHowLong: a short day after the plan has no covered day before it'),
    )
  })
})

const avail = (cents: number) => ({ amount: cashOf(cents), access: 'available' }) as const
describe('describeHowLong, a pocket short first (the lead holds that row, so the text no longer says it)', () => {
  test('P1 not short with a pocket first', () => {
    expect(words(plain({ cash: cashOf(2000), card: avail(200000), costs: [food10] }))).toEqual({
      ...none,
      covers: COVERS_180,
      runsShort: null,
      carryClause: CARRY,
      carried: foodThrough,
      counting: howLongCounting,
    })
  })
  test('P2 short after the plan with a pocket first inside it', () => {
    const w = words(plain({ cash: cashOf(2000), card: avail(40000), costs: [food10] }))
    expect(w.covers).toBe('Covers your listed costs for 42 days.')
    expect(w.runsShort).toBe('(Money runs short Tue Jan 12)')
    expect(w.pocketAfterPlan).toBeNull()
  })
  test('P3 a pocket after the plan is shown below and has its row', () => {
    const w = words(plain({ cash: cashOf(20000), card: avail(40000), costs: [food10] }))
    expect(w.covers).toBe('Covers your listed costs for 60 days.')
    expect(w.runsShort).toBe('(Money runs short Sat Jan 30)')
    expect(w.pocketAfterPlan).toEqual({
      label: 'Cash runs short first after the plan',
      date: 'Mon Dec 21, 2026',
      money: { figure: '−$10 short', lines: [] },
    })
  })
  test('P4 the card runs short first', () => {
    const cardFood = { ...food10, permitted: 'card', assigned: 'card' } as const
    expect(words(plain({ cash: cashOf(200000), card: avail(2000), costs: [cardFood] }))).toEqual({
      ...none,
      covers: COVERS_180,
      runsShort: null,
      carryClause: CARRY,
      carried: foodThrough,
      counting: howLongCounting,
    })
  })
  test('P5 the same day as the combined figure', () => {
    const w = words(plain({ cash: cashOf(20000), card: avail(0), costs: [food10] }))
    expect(w.covers).toBe('Covers your listed costs for 20 days.')
    expect(w.runsShort).toBe('(Money runs short Mon Dec 21)')
  })
  test('P6 short inside the plan with a pocket before it', () => {
    // Cash $20 and card $80: cash is short on Day 3, combined 10,000 - 1,000N cents is $0 on Day 10, short on Day 11.
    expect(words(plain({ cash: cashOf(2000), card: avail(8000), costs: [food10] }))).toEqual({
      ...none,
      covers: 'Covers your listed costs for 10 days.',
      runsShort: '(Money runs short Fri Dec 11)',
    })
  })
  test('P7 a partial answer opens with the note', () => {
    const fine: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Fine',
      amount: cashOf(2000),
      schedule: { kind: 'once', on: { kind: 'unknown' } },
    }
    const w = words(plain({ cash: cashOf(2000), card: avail(200000), costs: [food10, fine] }))
    expect(w.covers).toBe(COVERS_180)
    expect(w.partialNote).toBe(NOTE)
    expect(w.leftOut).toEqual(['does not include: Fine, no date'])
  })
})

describe('describeHowLong, the count of days', () => {
  // The count is the days from the day the money was counted through the last covered day, both included.
  test('D1 100 days', () => {
    // $1,000 cash, Food $10 a day from Day 1: 1,000 - 10N is $0 at N = 100, -$10 at N = 101 (Thu Mar 11, 2027).
    const w = words(plain({ cash: cashOf(100000), costs: [food10] }))
    expect(w.covers).toBe('Covers your listed costs for 100 days.')
    expect(w.runsShort).toBe('(Money runs short Thu Mar 11)')
  })
  test('D2 30 days when the money is short after the plan with nothing carried', () => {
    // $300 cash and no daily cost: a one-time $300 cost on Day 30 leaves $0 and a one-time $10 cost on Day 31 makes
    // Day 31 short (-$10), so Day 1 to Day 30 is 30 days.
    const once = (id: string, label: string, cents: number, on: LocalDate): DatedCost => ({
      ...food10,
      id,
      label,
      amount: cashOf(cents),
      schedule: { kind: 'once', on: { kind: 'known', date: on } },
    })
    const w = words(
      plain({
        cash: cashOf(30000),
        costs: [once('c3', 'Phone', 30000, '2026-12-30'), once('c4', 'Fee', 1000, '2026-12-31')],
      }),
    )
    expect(w.covers).toBe('Covers your listed costs for 30 days.')
    expect(w.carryClause).toBeNull()
  })
  test('D4 the count starts on the day the money was counted', () => {
    // Counted on Day 3 (2026-12-03) with $50, Food $10 a day from Day 1. The engine skips costs dated before the
    // count day and applies the count day's own cost: Day 3 = $40 ... Day 7 = $0, Day 8 = -$10. Day 3 through Day 7
    // is 5 days.
    const w = words(plain({ cash: cashOf(5000), asOf: '2026-12-03', costs: [food10] }))
    expect(w.covers).toBe('Covers your listed costs for 5 days.')
    expect(w.runsShort).toBe('(Money runs short Tue Dec 8)')
  })
  test('D5 one day is written in the singular (row CW9)', () => {
    // $10 cash, Food $10 a day: Day 1 = $0 (covered), Day 2 = -$10.
    const w = words(plain({ cash: cashOf(1000), costs: [food10] }))
    expect(w.covers).toBe('Covers your listed costs for 1 day.')
    expect(w.runsShort).toBe('(Money runs short Wed Dec 2)')
  })
  test('D6 a partial result carries the count and opens with the note', () => {
    // $100 cash, Food $10 a day, a $20 fine with no date: Day 10 = $0, Day 11 = -$10, so 10 days.
    const fine: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Fine',
      amount: cashOf(2000),
      schedule: { kind: 'once', on: { kind: 'unknown' } },
    }
    const w = words(plain({ cash: cashOf(10000), costs: [food10, fine] }))
    expect(w.covers).toBe('Covers your listed costs for 10 days.')
    expect(w.partialNote).toBe(NOTE)
  })
})

// Rows EU1 to EU8, EU23, EU24 and EU28 of ticket 38 in the words of ticket 42: the note that opens a partial answer,
// and a session with no cost listed. Session X is $100 cash and a $200 card whose access is not known, so only the
// $100 counts.
const CARD_LINE = 'does not include: card money, access not confirmed'
const unknownCard = { amount: cashOf(20000), access: 'unknown' } as const
const foodAt = (cents: number): DatedCost => ({ ...food10, amount: cashOf(cents) })

describe('describeHowLong, the opening note', () => {
  test('EU2 short after the plan and partial: the note, the covers line, and the card line left to the figure (CW2)', () => {
    // Food $6 a day from cash: 100 - 6 x 16 = $4 on Day 16 (Wed Dec 16) and 100 - 6 x 17 = -$2 on Day 17.
    expect(words(plain({ cash: cashOf(10000), card: unknownCard, costs: [foodAt(600)] }))).toEqual({
      ...none,
      partialNote: NOTE,
      covers: 'Covers your listed costs for 16 days.',
      runsShort: '(Money runs short Thu Dec 17)',
      carryClause: 'Daily costs carry on past the plan end.',
      carried: [{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }],
      counting: howLongCounting,
    })
  })
  test('EU3 short inside the plan and partial: the note, and nothing else added (CW3)', () => {
    // Food $8 a day from cash: 100 - 8 x 12 = $4 on Day 12 (Sat Dec 12) and 100 - 8 x 13 = -$4 on Day 13.
    expect(words(plain({ cash: cashOf(10000), card: unknownCard, costs: [foodAt(800)] }))).toEqual({
      ...none,
      partialNote: NOTE,
      covers: 'Covers your listed costs for 12 days.',
      runsShort: '(Money runs short Sun Dec 13)',
    })
  })
  test('EU7 a listed cost that cannot be counted keeps the 180 days line, after the note and its line (CW8)', () => {
    const phone: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Phone',
      amount: { kind: 'unknown' },
      schedule: { kind: 'once', on: { kind: 'unknown' } },
    }
    expect(words(plain({ cash: cashOf(10000), costs: [phone] }))).toEqual({
      ...none,
      partialNote: NOTE,
      covers: COVERS_180,
      runsShort: null,
      leftOut: ['does not include: Phone, no date'],
      counting: howLongCounting,
    })
  })
  test('EU24 a pocket figure that leaves something out sets no note when the combined figure is complete', () => {
    // Card $50 pays Food $12 a day: 50 - 12 x 5 = -$10 on Day 5, without the Bus, which is not assigned.
    // Cash $300 and card $50 together, with Bus $1 on Day 2: 350 - 12 x 29 - 1 = $1 on Day 29 (Tue Dec 29) and
    // 350 - 12 x 30 - 1 = -$11 on Day 30.
    const cardFood: DatedCost = { ...food10, amount: cashOf(1200), permitted: 'card', assigned: 'card' }
    const bus: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Bus',
      amount: cashOf(100),
      schedule: { kind: 'once', on: { kind: 'known', date: '2026-12-02' } },
      permitted: 'either',
      assigned: 'unassigned',
    }
    expect(words(plain({ cash: cashOf(30000), card: avail(5000), costs: [cardFood, bus] }))).toEqual({
      ...none,
      covers: 'Covers your listed costs for 29 days.',
      runsShort: '(Money runs short Wed Dec 30)',
      carryClause: CARRY,
      carried: [{ label: 'Food', value: '$12, each day through Sat May 29, 2027' }],
      counting: howLongCounting,
    })
  })
})

/** $100 cash received for a $2 fee, not yet in the balances. */
const withdrawalOn = (on: LocalDate): ForecastInput['withdrawals'][number] => ({
  id: 'w1',
  on,
  cashReceived: 10000,
  fee: cashOf(200),
  reflected: false,
})

describe('describeHowLong, no cost listed', () => {
  test('EU1 partial and no cost: the note, the card line, then the no-costs words (CW7)', () => {
    expect(words(plain({ cash: cashOf(10000), card: unknownCard }))).toEqual({
      ...none,
      partialNote: NOTE,
      covers: NO_COSTS,
      runsShort: null,
      leftOut: [CARD_LINE],
    })
  })
  test('EU4 complete and no cost: the no-costs words alone', () => {
    expect(words(plain({ cash: cashOf(10000) }))).toEqual({ ...none, covers: NO_COSTS, runsShort: null })
  })
  test('EU5 no cost and the card short first: the lead holds that row, so the text is the no-costs words', () => {
    // $0 cash and a $50 card. A withdrawal of $100 with a $2 fee on Day 1: the card is 50 - 102 = -$52, and cash
    // and card together are 50 - 2 = $48 on every day.
    const input = plain({ cash: cashOf(0), card: avail(5000), withdrawals: [withdrawalOn('2026-12-01')] })
    expect(words(input)).toEqual({ ...none, covers: NO_COSTS, runsShort: null })
  })
  test('EU28 no cost, a partial figure and the card short first: the note, the fee line, the no-costs words', () => {
    // $0 cash and a $50 card. A withdrawal of $100 on Day 1 whose fee is not known: the card is 50 - 100 = -$50
    // before any fee, and cash and card together are $50 less the fee, so that figure leaves the fee out.
    const noFee: ForecastInput['withdrawals'][number] = { ...withdrawalOn('2026-12-01'), fee: { kind: 'unknown' } }
    expect(words(plain({ cash: cashOf(0), card: avail(5000), withdrawals: [noFee] }))).toEqual({
      ...none,
      partialNote: NOTE,
      leftOut: ['does not include: a withdrawal fee, amount not known'],
      covers: NO_COSTS,
      runsShort: null,
    })
  })
  test('EU6 no cost and short on the day the money was counted: the short answer stands (CW6)', () => {
    // $0 cash and a $1 card, with the same withdrawal on Day 1: cash and card together are 1 - 2 = -$1.
    const input = plain({ cash: cashOf(0), card: avail(100), withdrawals: [withdrawalOn('2026-12-01')] })
    expect(words(input)).toEqual({ ...none, covers: 'Short from Day 1.', runsShort: '(Money runs short Tue Dec 1)' })
  })
  test('EU23 no cost and short on a later day of the plan: the short answer stands', () => {
    // The same with the withdrawal on Day 5: $1 through Day 4 (Fri Dec 4), then 1 - 2 = -$1 on Day 5.
    const input = plain({ cash: cashOf(0), card: avail(100), withdrawals: [withdrawalOn('2026-12-05')] })
    expect(words(input)).toEqual({
      ...none,
      covers: 'Covers your listed costs for 4 days.',
      runsShort: '(Money runs short Sat Dec 5)',
    })
  })
  test('EU8 no figure and no cost: the no-figure sentence, not the no-costs words (CW10)', () => {
    expect(describeHowLong(null, plan, () => 'x', 0)).toEqual({
      ...none,
      covers: 'No figure yet, so how long my money lasts cannot be worked out.',
      runsShort: null,
    })
  })
})

describe('the sheet and screen words of ticket 42', () => {
  test('W27 the block heading and W57, W58 the sheet row words', () => {
    expect(howLongHeading).toBe('How long it lasts')
    expect(howLongNoCostsSheet).toBe("Can't tell yet. No costs listed.")
    expect(howLongNoFigureSheet).toBe("Can't tell yet. No cash figure yet.")
    expect(howLongCarryClause).toBe('Daily costs carry on past the plan end.')
  })
})

describe('the words of a timing request', () => {
  const split37 = [
    { on: '2026-12-05', cents: 2300 },
    { on: '2026-12-15', cents: 3700 },
  ]
  const firstPaid = [
    { on: '2026-12-05', cents: 2300, paid: true },
    { on: '2026-12-15', cents: 3700, paid: false },
  ]
  const window14 = { start: '2026-12-01', lengthDays: 14 } as const

  test('TD1 the status words', () => {
    expect(timingStatusWords).toEqual({
      drafted: 'DRAFTED',
      asked: 'WAITING FOR AN ANSWER',
      refused: 'REFUSED',
      noAnswer: 'NO ANSWER',
      agreedInFull: 'AGREED IN FULL',
      agreedInPart: 'AGREED TO SOMETHING DIFFERENT',
    })
  })

  test('TD2 the answer words', () => {
    expect(timingAnswerWords).toEqual({
      drafted: 'I have not asked yet',
      asked: 'I asked and have no answer yet',
      agreedInFull: 'They agreed to what I asked',
      agreedInPart: 'They agreed to something different',
      refused: 'They said no',
      noAnswer: 'I have stopped waiting for an answer',
    })
  })

  test('TD3 installments on the plan', () => {
    expect(describeInstallments(split37, window14)).toBe('$23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026')
  })

  test('TD4 paid installments', () => {
    expect(describePaidInstallments(firstPaid, window14)).toBe(
      '$23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)',
    )
  })

  test('TD5 the block of ticket 16 row T1', () => {
    const block: ReturnTimingRequest = { line: 11, status: 'agreedInFull', proposed: split37, inEffect: firstPaid }
    expect(describeTimingRequest(block, window14)).toBe(
      'Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)',
    )
  })

  test('TD6 the block of the asked $37 session', () => {
    const block = toReturnValues(danaAsked37Session)?.timingRequests?.[0]
    if (block === undefined) throw new Error('no block')
    expect(describeTimingRequest(block, window14)).toBe(
      'Status: [WAITING FOR AN ANSWER]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)',
    )
  })

  test('TD7 the drafted $20 block with move all', () => {
    const block = toReturnValues(danaDrafted20Session)?.timingRequests?.[0]
    if (block === undefined) throw new Error('no block')
    expect(describeTimingRequest({ ...block, proposed: [{ on: '2026-12-15', cents: 6000 }] }, window14)).toBe(
      'Status: [DRAFTED]; Proposed: $60 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)',
    )
  })

  test('TD8 installment dates carry no day number', () => {
    const text = describeInstallmentDates(split37)
    expect(text).toBe('$23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026')
    expect(text).not.toMatch(/Day \d/)
  })

  test('TD9 paid installment dates', () => {
    expect(describePaidInstallmentDates(firstPaid)).toBe(
      '$23 on Sat Dec 5, 2026 (paid); $37 on Tue Dec 15, 2026 (not paid)',
    )
  })
})

const day = (date: string) => ({ reported: true, on: { kind: 'known' as const, date } })

describe('rows T1 to T7 of ticket 22: describeAction', () => {
  const notDone = { reported: false, on: { kind: 'unknown' as const } }
  const unknownDay = { reported: true, on: { kind: 'unknown' as const } }
  const help = (over: Partial<Omit<ReturnAction, 'line'>> = {}): Omit<ReturnAction, 'line'> => ({
    subject: 'assistance',
    routeId: 'california',
    channel: 'online',
    started: day('2026-12-02'),
    submitted: unknownDay,
    evidenceHeld: false,
    verificationRequested: notDone,
    response: notDone,
    issued: 'unknown',
    usable: 'unknown',
    access: 'notApplicable',
    ...over,
  })
  const card = (over: Partial<Omit<ReturnAction, 'line'>> = {}): Omit<ReturnAction, 'line'> => ({
    subject: 'cardBalanceReturn',
    routeId: null,
    channel: null,
    started: notDone,
    submitted: unknownDay,
    evidenceHeld: false,
    verificationRequested: notDone,
    response: notDone,
    issued: 'unknown',
    usable: 'no',
    access: 'unavailable',
    ...over,
  })
  const T1 =
    "Started: Yes, Day 2, Wed Dec 2; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: I don't know"

  test('T1 the help record on Base', () => {
    expect(describeAction(help(), plan)).toBe(T1)
  })

  test('T2 the card record on Base', () => {
    expect(describeAction(card(), plan)).toBe(
      "Started: No; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: No; Card access: Not available",
    )
  })

  test('T3 a date outside the plan never reads Day N', () => {
    expect(describeAction(help({ started: day('2026-11-28'), verificationRequested: day('2026-12-20') }), plan)).toBe(
      "Started: Yes, Sat Nov 28, 2026; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: Yes, Sun Dec 20, 2026; Response: No; Issued: I don't know; Usable: I don't know",
    )
  })

  test('T4 with a null plan the date reads in full', () => {
    expect(describeAction(help(), null)).toBe(T1.replace('Yes, Day 2, Wed Dec 2', 'Yes, Wed Dec 2, 2026'))
  })

  test('T5 evidence, an answer and its kind sit between verification and issued', () => {
    expect(
      describeAction(help({ evidenceHeld: true, response: day('2026-12-05'), responseKind: 'approved' }), plan),
    ).toBe(
      "Started: Yes, Day 2, Wed Dec 2; Reported submitted: Yes, date not known; Evidence held: Yes; Verification requested: No; Response: Yes, Day 5, Sat Dec 5; Response said: Approved, as told to me; Issued: I don't know; Usable: I don't know",
    )
  })

  test('T6 the two word maps', () => {
    expect(actionSubjectWords).toEqual({
      assistance: 'Applying for help from an agency',
      cardBalanceReturn: 'Getting my release card balance back',
    })
    expect(responseKindWords).toEqual({
      approved: 'Approved, as told to me',
      notApproved: 'Not approved, as told to me',
      other: 'Another answer',
    })
  })

  test('T7 a card record whose access is not applicable reads as I do not know', () => {
    expect(describeAction(card({ access: 'notApplicable' }), plan).endsWith("Card access: I don't know")).toBe(true)
  })
})

describe('ticket 54: the words of more than one income', () => {
  const unemployment: IncomeExpectation = {
    amount: { kind: 'known', cents: 8000 },
    expectedOn: { kind: 'known', date: '2026-12-04' },
    usableOn: { kind: 'known', date: '2026-12-05' },
    method: 'payCard',
    confirmed: 'unknown',
    source: 'unemployment',
    repeats: 'weekly',
  }

  test('IW1 W1 to W3 above pass unedited: a lone one-time job income appends nothing', () => {
    const income = prdDanaSession.income
    if (income === null) throw new Error('no income')
    expect(describePay({ ...income, source: 'job', repeats: 'once' }, plan)).toBe(describePay(income, plan))
  })

  test('IW2 Unemployment every week: How often, then Kind, after the five parts', () => {
    expect(describePay(unemployment, plan)).toBe(
      "Day: Day 4, Fri Dec 4; Amount: $80; Usable day: Day 5, Sat Dec 5; Method: Pay card; Confirmed: I don't know; How often: Every week; Kind: Unemployment",
    )
  })

  test('IW3 Pay from a job every 2 weeks: How often and no Kind', () => {
    const job = { ...unemployment, source: 'job', repeats: 'everyTwoWeeks' } as const
    expect(describePay(job, plan).endsWith('; How often: Every 2 weeks')).toBe(true)
    expect(describePay(job, plan)).not.toContain('Kind:')
  })

  test('IW4 the words of the readers equal the table, word for word (the banned-phrase run is in money-picture-monthly.test.ts)', () => {
    expect(Object.values(payRepeatWords)).toEqual(['Just once', 'Every week', 'Every 2 weeks', 'Every month'])
    expect(Object.values(incomeSourceWords)).toEqual([
      'Pay from a job',
      'Social Security or disability',
      'Unemployment',
      'Other income',
    ])
    expect(laterPaysLine(['2027-01-08', '2027-01-22'])).toBe('Pay expected, not counted: Fri Jan 8, Fri Jan 22')
    expect(laterPaysLine(['2027-01-08', '2027-01-22'], true)).toBe('Pay expected, counted: Fri Jan 8, Fri Jan 22')
  })

  test('IW5 the words of the green circle and the pay notes are the ticket 64 strings, word for word', () => {
    expect(backOnTrackWords.key).toBe('Back at $0 or above if the pay I expect comes')
    expect(backOnTrackWords.nameSuffix).toBe(', back at $0 or above if the pay I expect comes')
    expect(backOnTrackWords.panelNote).toBe('Back at $0 or above on this day if the pay I expect comes.')
    expect(PAY_DID_NOT_COME).toBe(
      'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.',
    )
    expect(payNotCountedNote).toBe(
      'Pay I expect is listed and not counted when its amount or day is not known, when it is paid by check, pay card, another way or a way I do not know, when it is paid by direct deposit with no bank account counted, or when it can be used only after the 180 days counted.',
    )
    // Ticket 61, stage 3b (U4 B): the one long counting sentence became a lead line and two items, so its pin is these.
    expect(payRuleWords.lead).toBe('Pay I expect counts from the day I can use it, when both are true:')
    expect(payRuleWords.items).toEqual([
      'its amount and day are known',
      'it is cash, or a direct deposit into a bank account I count',
    ])
    expect(payRuleWords.others).toBe('Other pay is listed, not counted, with its reason.')
    expect(payNotCountedScreen).toBe('Pay I expect that is not counted is listed under Expected pay, with its reason.')
    // U3 A: the screen's own words under the calendar and in the Day panel; the paper keeps PAY_DID_NOT_COME above.
    expect(PAY_DID_NOT_COME_SCREEN).toBe('If it does not come, remove it or change its day.')
    expect(CHANGE_PAY_BUTTON).toBe('Change or remove expected pay')
    expect(countedPayWords.keyCounted).toBe('Pay expected, counted')
    expect(countedPayWords.keyAfter).toBe('Green bar: figure counts the expected pay')
    expect(countedPayWords.note('Thu Dec 10', 'the expected pay ($150 on Thu Dec 10)')).toBe(
      'The green bar under a day means its figure counts the expected pay ($150 on Thu Dec 10), from Thu Dec 10.',
    )
    expect(countedPayWords.paperNote('Thu Dec 10', 'the expected pay ($150 on Thu Dec 10)')).toBe(
      'Under a day, "Counts pay" means that day\'s figure includes the expected pay ($150 on Thu Dec 10), from Thu Dec 10.',
    )
    expect(countedPayWords.panelNoteDay('the expected pay ($150 on Thu Dec 10)')).toBe(
      'Counting the expected pay ($150 on Thu Dec 10).',
    )
    expect(countedPayWords.panelNoteAfter('Thu Dec 10', 'the expected pay ($150 on Thu Dec 10)')).toBe(
      'Counting the expected pay ($150 on Thu Dec 10), from Thu Dec 10.',
    )
  })
})

const confirmedBlock = (): ReturnHardship => {
  const values = toReturnValues(reneeConfirmedSession)
  if (values?.hardshipRequest === undefined) throw new Error('expected hardshipRequest')
  return values.hardshipRequest
}

const draftedBlock = (): ReturnHardship => {
  const values = toReturnValues(reneeDraftedSession)
  if (values?.hardshipRequest === undefined) throw new Error('expected hardshipRequest')
  return values.hardshipRequest
}

describe('hardship words (ticket 19, HW1 to HW8)', () => {
  test('HW1 hardshipStatusOrder lists the eight statuses in order', () => {
    expect(hardshipStatusOrder).toEqual([
      'drafted',
      'asked',
      'pending',
      'offered',
      'accepted',
      'confirmedEffective',
      'refused',
      'noAnswer',
    ])
  })

  test('HW2 hardshipStatusWords and hardshipTag match the eight literals', () => {
    expect(hardshipStatusWords).toEqual({
      drafted: 'DRAFTED',
      asked: 'ASKED',
      pending: 'PENDING',
      offered: 'OFFERED',
      accepted: 'ACCEPTED',
      confirmedEffective: 'CONFIRMED',
      refused: 'REFUSED',
      noAnswer: 'NO ANSWER',
    })
    expect(hardshipStatusOrder.map((status) => hardshipTag(status))).toEqual([
      '[DRAFTED]',
      '[ASKED]',
      '[PENDING]',
      '[OFFERED]',
      '[ACCEPTED]',
      '[CONFIRMED]',
      '[REFUSED]',
      '[NO ANSWER]',
    ])
  })

  test('HW3 hardshipStatusMeanings match the eight literals', () => {
    expect(hardshipStatusMeanings).toEqual({
      drafted: 'I prepared the questions. Nothing has been sent.',
      asked: 'I asked the issuer.',
      pending: 'The issuer said it is considering my request.',
      offered: 'The issuer named terms.',
      accepted: 'I agreed to the terms the issuer offered.',
      confirmedEffective: 'The issuer confirmed the payment and its dates.',
      refused: 'The issuer said no.',
      noAnswer: 'I have stopped waiting for an answer.',
    })
  })

  test('HW4 hardshipTopicWords has the exact keys of hardshipQuestionIds', () => {
    expect(Object.keys(hardshipTopicWords)).toEqual([...hardshipQuestionIds])
    expect(hardshipTopicWords).toEqual({
      dates: 'Dates',
      requiredPayments: 'Required payments',
      interest: 'Interest',
      fees: 'Fees',
      restrictions: 'Restrictions',
      creditReporting: 'Credit reporting',
      catchUp: 'Later catch-up terms',
      confirmation: 'Confirmation',
    })
  })

  test('HW5 describeHardshipRequest of reneeConfirmedSession', () => {
    expect(describeHardshipRequest(confirmedBlock(), plan)).toBe(
      'Status: [CONFIRMED]; Proposed payment: $15; Confirmed payment, and paid or not: $15 (not paid); Confirmed from day: Day 9, Wed Dec 9; Confirmed through day: Day 9, Wed Dec 9; Confirmed on: Day 2, Wed Dec 2; Reported fee or catch-up amount, and day: None; Questions still unanswered: None',
    )
  })

  test('HW6 describeHardshipRequest of reneeDraftedSession across all eight statuses with no confirmed terms', () => {
    const baseBlock = draftedBlock()
    const expectedTags = [
      '[DRAFTED]',
      '[ASKED]',
      '[PENDING]',
      '[OFFERED]',
      '[ACCEPTED]',
      '[CONFIRMED]',
      '[REFUSED]',
      '[NO ANSWER]',
    ]
    hardshipStatusOrder.forEach((status, index) => {
      const line = describeHardshipRequest({ ...baseBlock, status, confirmed: null }, plan)
      expect(line).toBe(
        `Status: ${expectedTags[index]}; Proposed payment: $15; Confirmed payment, and paid or not: None (not paid); Confirmed from day: None; Confirmed through day: None; Confirmed on: None; Reported fee or catch-up amount, and day: None; Questions still unanswered: None`,
      )
    })
  })

  test('HW7 unknown through/confirmedOn days, two extras and ordered unknownTerms', () => {
    const baseBlock = confirmedBlock()
    if (baseBlock.confirmed === null) throw new Error('expected confirmed')
    const unknownThrough = describeHardshipRequest(
      { ...baseBlock, confirmed: { ...baseBlock.confirmed, through: { kind: 'unknown' } } },
      plan,
    )
    expect(unknownThrough).toContain("Confirmed through day: I don't know")

    const unknownOn = describeHardshipRequest(
      { ...baseBlock, confirmed: { ...baseBlock.confirmed, confirmedOn: { kind: 'unknown' } } },
      plan,
    )
    expect(unknownOn).toContain("Confirmed on: I don't know")

    const withExtras = describeHardshipRequest(
      {
        ...baseBlock,
        extras: [
          { amount: { kind: 'known', cents: 500 }, on: { kind: 'known', date: '2026-12-09' } },
          { amount: { kind: 'unknown' }, on: { kind: 'unknown' } },
        ],
        unknownTerms: ['fees', 'dates'],
      },
      plan,
    )
    expect(withExtras).toContain(
      "Reported fee or catch-up amount, and day: $5 on Day 9, Wed Dec 9; Reported fee or catch-up amount, and day: I don't know on I don't know; Questions still unanswered: Dates, Fees",
    )
  })

  test('HW8 unknown proposed payment and paid true with no not-in-effect wording', () => {
    const baseBlock = draftedBlock()
    const line = describeHardshipRequest(
      { ...baseBlock, proposed: { kind: 'unknown' }, paid: true, confirmed: null },
      plan,
    )
    expect(line).toContain("Proposed payment: I don't know")
    expect(line).toContain('Confirmed payment, and paid or not: None (paid)')
    expect(line).not.toContain('not in effect')
  })
})
