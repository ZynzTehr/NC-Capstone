// Unit suite words: rows D1 to D8, then the rows of "How long my money lasts" from tickets 36 and 38. Expected values are literals.
import { describe, expect, test } from 'vite-plus/test'
import { danaExampleSession, danaOriginal, reneeExampleSession, reneeOriginal } from './fixtures'
import { howLong } from './how-long'
import type { HowLong } from './how-long'
import type { ReturnCost } from './return-values'
import {
  assignedWords,
  costKindWords,
  describeCost,
  describeHowLong,
  describePay,
  howLongCounting,
  issuerWords,
  permittedWords,
  unresolvedWords,
} from './words'
import type { Amount, DatedCost, ForecastInput, LocalDate, PlanWindow, Session } from './types'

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
      : schedule.on.kind === 'known'
        ? { kind: 'once', on: schedule.on.date }
        : { kind: 'noDate' }
  return { amount, schedule: shape, permitted, assigned, kind, issuer }
}

describe('describeCost', () => {
  test('D1 Dana food', () => {
    expect(describeCost(dana(danaExampleSession, 'Food'), plan)).toBe(
      `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: ${EVERYDAY}`,
    )
  })
  test('D2 Dana family contribution', () => {
    expect(describeCost(dana(danaExampleSession, 'Family contribution'), plan)).toBe(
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

describe('the word maps', () => {
  test('D7 each map has exactly the keys of its type and the strings of the Words section', () => {
    expect(permittedWords).toEqual({
      cash: 'Cash only',
      card: 'Card only',
      either: 'Cash or card',
      otherOrBank: 'Needs a bank or another way',
      unknown: "I don't know",
    })
    expect(assignedWords).toEqual({ cash: 'Cash', card: 'Card', unassigned: 'Not decided' })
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
    })
  })
  test('D8 the maps the money picture reads equal its earlier literals', () => {
    expect(Object.keys(permittedWords)).toEqual(['cash', 'card', 'either', 'otherOrBank', 'unknown'])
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
    const income = danaExampleSession.income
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
const none = {
  partialNote: null,
  leftOut: [],
  firstShortAfterPlan: null,
  pocketAfterPlan: null,
  carried: [],
  counting: null,
}
const foodThrough = [{ label: 'Food', value: '$10, each day through Sat May 29, 2027' }]

describe('describeHowLong', () => {
  // Counts in the answers below, from Day 1 through the last covered day: V1 10, V2 11, V4 30, V5 19, V8 17, V9 17,
  // V12 6, V13 22 (Dec 22), P2 42 (Jan 11), P3 60 (Jan 29), P5 20, P6 10.
  test('V1 Dana: covered through Day 10, first short day shown above', () => {
    expect(words(danaOriginal)).toEqual({
      answer:
        'My money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.',
      ...none,
    })
  })
  test('V2 Renee: exactly $0 on Day 11 is covered', () => {
    expect(words(reneeOriginal)).toEqual({
      answer:
        'My money covers the costs I entered for 11 days from the day I counted it, through Day 11, Fri Dec 11. The first short day is shown above.',
      ...none,
    })
  })
  test('V3 short on the day the money was counted', () => {
    const input = plain({
      cash: cashOf(500),
      asOf: '2026-12-07',
      costs: [{ ...food10, schedule: { kind: 'daily', first: '2026-12-07', last: { kind: 'planEnd' } } }],
    })
    expect(words(input)).toEqual({
      answer:
        'My money does not cover the costs I entered from the day I counted it. The first short day is shown above.',
      ...none,
    })
  })
  test('V4 short after the plan, daily cost carried', () => {
    expect(words(plain({ cash: cashOf(30000), costs: [food10] }))).toEqual({
      partialNote: null,
      answer:
        'If the costs I entered keep going after the plan, my money covers them for 30 days from the day I counted it, through Wed Dec 30, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Thu Dec 31, 2026',
        money: { figure: '−$10 short', lines: [] },
      },
      pocketAfterPlan: null,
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
      partialNote: null,
      answer: 'My money covers the costs I entered for 19 days from the day I counted it, through Sat Dec 19, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Sun Dec 20, 2026',
        money: { figure: '−$20 short', lines: [] },
      },
      pocketAfterPlan: null,
      carried: [],
      counting: howLongCounting,
    })
  })
  test('V6 not short on any of the 180 days, daily cost carried', () => {
    expect(words(plain({ cash: cashOf(180000), costs: [food10] }))).toEqual({
      partialNote: null,
      answer:
        'If the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
      leftOut: [],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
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
      partialNote: null,
      answer:
        'None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
      leftOut: [],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
      counting: howLongCounting,
    })
  })
  test('V8 a pocket that runs short first after the plan', () => {
    const input = plain({
      cash: cashOf(4000),
      card: { amount: cashOf(14000), access: 'available' },
      withdrawals: [{ id: 'w1', on: '2026-12-01', cashReceived: 10000, fee: cashOf(200), reflected: false }],
      costs: [food10],
    })
    expect(words(input)).toEqual({
      partialNote: null,
      answer:
        'Cash runs short first on Tue Dec 15, 2026, shown below. Counting cash and card together, if the costs I entered keep going after the plan, my money covers them for 17 days from the day I counted it, through Thu Dec 17, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Fri Dec 18, 2026',
        money: { figure: '−$2 short', lines: [] },
      },
      pocketAfterPlan: {
        label: 'Cash runs short first after the plan',
        date: 'Tue Dec 15, 2026',
        money: { figure: '−$10 short', lines: [] },
      },
      carried: foodThrough,
      counting: howLongCounting,
    })
  })
  test('V9 an unknown amount: partial, with its lines on the figure row', () => {
    const input: ForecastInput = {
      ...danaOriginal,
      costs: danaOriginal.costs.map((c) => (c.id === 'c2' ? { ...c, amount: { kind: 'unknown' } } : c)),
    }
    expect(words(input)).toEqual({
      partialNote: NOTE,
      answer:
        'If the costs I entered keep going after the plan, my money covers them for 17 days from the day I counted it, through Thu Dec 17, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Fri Dec 18, 2026',
        money: { figure: '−$5 short', lines: ['does not include: Bus, amount not known'] },
      },
      pocketAfterPlan: null,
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
      partialNote: NOTE,
      answer: 'No costs are listed, so how long my money lasts cannot be worked out.',
      leftOut: ['does not include: card money, access not confirmed'],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
      counting: null,
    })
  })
  test('V11 no figure yet', () => {
    expect(describeHowLong(null, plan, () => 'x', 1)).toEqual({
      answer: 'No figure yet, so how long my money lasts cannot be worked out.',
      ...none,
    })
  })
  test('V12 partial inside the plan keeps the sentence and opens with the note', () => {
    const input: ForecastInput = {
      ...danaOriginal,
      snapshot: { ...danaOriginal.snapshot, card: { amount: cashOf(3800), access: 'unknown' } },
    }
    expect(words(input)).toEqual({
      ...none,
      partialNote: NOTE,
      answer:
        'My money covers the costs I entered for 6 days from the day I counted it, through Day 6, Sun Dec 6. The first short day is shown above.',
    })
  })
  test('V13 a 21-day plan, and a year boundary', () => {
    const long = words(plain({ cash: cashOf(22500), lengthDays: 21, costs: [food10] }))
    expect(long.answer).toBe(
      'If the costs I entered keep going after the plan, my money covers them for 22 days from the day I counted it, through Tue Dec 22, 2026.',
    )
    expect(long.firstShortAfterPlan).toEqual({
      label: 'First short day after the plan',
      date: 'Wed Dec 23, 2026',
      money: { figure: '−$5 short', lines: [] },
    })
    const year = words(plain({ cash: cashOf(31000), costs: [food10] }))
    expect(year.answer.endsWith('through Thu Dec 31, 2026.')).toBe(true)
    expect(year.firstShortAfterPlan?.date).toBe('Fri Jan 1, 2027')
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
describe('describeHowLong, a pocket short first', () => {
  const PREFIX = 'Cash runs short first on Day 3, Thu Dec 3, shown above. Counting cash and card together, '

  test('P1 not short with a pocket first', () => {
    const answer = words(plain({ cash: cashOf(2000), card: avail(200000), costs: [food10] })).answer
    expect(answer).toBe(
      'Cash runs short first on Day 3, Thu Dec 3, shown above. Counting cash and card together, if the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
    )
  })
  test('P2 short after the plan with a pocket first inside it', () => {
    const w = words(plain({ cash: cashOf(2000), card: avail(40000), costs: [food10] }))
    expect(w.answer).toBe(
      'Cash runs short first on Day 3, Thu Dec 3, shown above. Counting cash and card together, if the costs I entered keep going after the plan, my money covers them for 42 days from the day I counted it, through Mon Jan 11, 2027.',
    )
    expect(w.firstShortAfterPlan?.date).toBe('Tue Jan 12, 2027')
    expect(w.pocketAfterPlan).toBeNull()
  })
  test('P3 a pocket after the plan is shown below and has its row', () => {
    const w = words(plain({ cash: cashOf(20000), card: avail(40000), costs: [food10] }))
    expect(w.answer).toBe(
      'Cash runs short first on Mon Dec 21, 2026, shown below. Counting cash and card together, if the costs I entered keep going after the plan, my money covers them for 60 days from the day I counted it, through Fri Jan 29, 2027.',
    )
    expect(w.pocketAfterPlan).toEqual({
      label: 'Cash runs short first after the plan',
      date: 'Mon Dec 21, 2026',
      money: { figure: '−$10 short', lines: [] },
    })
  })
  test('P4 the card runs short first', () => {
    const cardFood = { ...food10, permitted: 'card', assigned: 'card' } as const
    const w = words(plain({ cash: cashOf(200000), card: avail(2000), costs: [cardFood] }))
    expect(w.answer).toBe(
      'Card runs short first on Day 3, Thu Dec 3, shown above. Counting cash and card together, if the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
    )
  })
  test('P5 the same day as the combined figure: no prefix', () => {
    const w = words(plain({ cash: cashOf(20000), card: avail(0), costs: [food10] }))
    expect(w.answer).toBe(
      'If the costs I entered keep going after the plan, my money covers them for 20 days from the day I counted it, through Sun Dec 20, 2026.',
    )
  })
  test('P6 short inside the plan with a pocket before it', () => {
    // Cash $20 and card $80: cash is short on Day 3, combined 10,000 - 1,000N cents is $0 on Day 10, short on Day 11.
    const w = words(plain({ cash: cashOf(2000), card: avail(8000), costs: [food10] }))
    expect(w.answer).toBe(
      PREFIX +
        'my money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.',
    )
  })
  test('P7 a partial answer opens with the note, before the pocket sentence', () => {
    const fine: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Fine',
      amount: cashOf(2000),
      schedule: { kind: 'once', on: { kind: 'unknown' } },
    }
    const w = words(plain({ cash: cashOf(2000), card: avail(200000), costs: [food10, fine] }))
    expect(w.answer).toBe(
      PREFIX +
        'if the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
    )
    expect(w.partialNote).toBe(NOTE)
    expect(w.leftOut).toEqual(['does not include: Fine, no date'])
  })
})

describe('describeHowLong, the count of days', () => {
  // The count is the days from the day the money was counted through the last covered day, both included.
  test('D1 100 days, through Wed Mar 10, 2027', () => {
    // $1,000 cash, Food $10 a day from Day 1: 1,000 - 10N is $0 at N = 100, -$10 at N = 101.
    // December has 31 days, so Dec 31 is Day 31, Jan 31 is Day 62, Feb 28 is Day 90 and Mar 10 is Day 100.
    const w = words(plain({ cash: cashOf(100000), costs: [food10] }))
    expect(w.answer).toBe(
      'If the costs I entered keep going after the plan, my money covers them for 100 days from the day I counted it, through Wed Mar 10, 2027.',
    )
    expect(w.firstShortAfterPlan?.date).toBe('Thu Mar 11, 2027')
    expect(w.firstShortAfterPlan?.money).toEqual({ figure: '−$10 short', lines: [] })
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
    expect(w.answer).toBe(
      'My money covers the costs I entered for 30 days from the day I counted it, through Wed Dec 30, 2026.',
    )
  })
  test('D4 the count starts on the day the money was counted', () => {
    // Counted on Day 3 (2026-12-03) with $50, Food $10 a day from Day 1. The engine skips costs dated before the
    // count day and applies the count day's own cost: Day 3 = $40, Day 4 = $30, Day 5 = $20, Day 6 = $10,
    // Day 7 = $0, Day 8 = -$10. Day 3 through Day 7 is 5 days.
    const w = words(plain({ cash: cashOf(5000), asOf: '2026-12-03', costs: [food10] }))
    expect(w.answer).toBe(
      'My money covers the costs I entered for 5 days from the day I counted it, through Day 7, Mon Dec 7. The first short day is shown above.',
    )
  })
  test('D5 one day is written in the singular', () => {
    // $10 cash, Food $10 a day: Day 1 = $0 (covered), Day 2 = -$10.
    const w = words(plain({ cash: cashOf(1000), costs: [food10] }))
    expect(w.answer).toBe(
      'My money covers the costs I entered for 1 day from the day I counted it, through Day 1, Tue Dec 1. The first short day is shown above.',
    )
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
    expect(w.answer).toBe(
      'My money covers the costs I entered for 10 days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.',
    )
    expect(w.partialNote).toBe(NOTE)
  })
})

// Rows EU1 to EU8, EU23, EU24 and EU28 of ticket 38: the note that opens a partial answer, and a session with no cost
// listed.
// Session X is $100 cash and a $200 card whose access is not known, so only the $100 counts.
const CARD_LINE = 'does not include: card money, access not confirmed'
const unknownCard = { amount: cashOf(20000), access: 'unknown' } as const
const foodAt = (cents: number): DatedCost => ({ ...food10, amount: cashOf(cents) })

describe('describeHowLong, the opening note', () => {
  test('EU2 short after the plan and partial: the note, and the card line on the figure row', () => {
    // Food $6 a day from cash: 100 - 6 x 16 = $4 on Day 16 (Wed Dec 16) and 100 - 6 x 17 = -$2 on Day 17.
    expect(words(plain({ cash: cashOf(10000), card: unknownCard, costs: [foodAt(600)] }))).toEqual({
      partialNote: NOTE,
      answer:
        'If the costs I entered keep going after the plan, my money covers them for 16 days from the day I counted it, through Wed Dec 16, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Thu Dec 17, 2026',
        money: { figure: '−$2 short', lines: [CARD_LINE] },
      },
      pocketAfterPlan: null,
      carried: [{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }],
      counting: howLongCounting,
    })
  })
  test('EU3 short inside the plan and partial: the note, and nothing else added', () => {
    // Food $8 a day from cash: 100 - 8 x 12 = $4 on Day 12 (Sat Dec 12) and 100 - 8 x 13 = -$4 on Day 13.
    expect(words(plain({ cash: cashOf(10000), card: unknownCard, costs: [foodAt(800)] }))).toEqual({
      ...none,
      partialNote: NOTE,
      answer:
        'My money covers the costs I entered for 12 days from the day I counted it, through Day 12, Sat Dec 12. The first short day is shown above.',
    })
  })
  test('EU7 a listed cost that cannot be counted keeps the 180 days sentence, after the note and its line', () => {
    const phone: DatedCost = {
      ...food10,
      id: 'c2',
      label: 'Phone',
      amount: { kind: 'unknown' },
      schedule: { kind: 'once', on: { kind: 'unknown' } },
    }
    expect(words(plain({ cash: cashOf(10000), costs: [phone] }))).toEqual({
      partialNote: NOTE,
      answer:
        'None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through Sat May 29, 2027.',
      leftOut: ['does not include: Phone, no date'],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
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
      partialNote: null,
      answer:
        'Card runs short first on Day 5, Sat Dec 5, shown above. Counting cash and card together, if the costs I entered keep going after the plan, my money covers them for 29 days from the day I counted it, through Tue Dec 29, 2026.',
      leftOut: [],
      firstShortAfterPlan: {
        label: 'First short day after the plan',
        date: 'Wed Dec 30, 2026',
        money: { figure: '−$11 short', lines: [] },
      },
      pocketAfterPlan: null,
      carried: [{ label: 'Food', value: '$12, each day through Sat May 29, 2027' }],
      counting: howLongCounting,
    })
  })
})

const NO_COSTS = 'No costs are listed, so how long my money lasts cannot be worked out.'
/** $100 cash received for a $2 fee, not yet in the balances. */
const withdrawalOn = (on: LocalDate): ForecastInput['withdrawals'][number] => ({
  id: 'w1',
  on,
  cashReceived: 10000,
  fee: cashOf(200),
  reflected: false,
})

describe('describeHowLong, no cost listed', () => {
  test('EU1 partial and no cost: the note, the card line, then the no-costs sentence', () => {
    expect(words(plain({ cash: cashOf(10000), card: unknownCard }))).toEqual({
      partialNote: NOTE,
      answer: NO_COSTS,
      leftOut: [CARD_LINE],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
      counting: null,
    })
  })
  test('EU4 complete and no cost: the no-costs sentence alone', () => {
    expect(words(plain({ cash: cashOf(10000) }))).toEqual({ ...none, answer: NO_COSTS })
  })
  test('EU5 no cost and the card short first: two sentences, with no words about a combined figure', () => {
    // $0 cash and a $50 card. A withdrawal of $100 with a $2 fee on Day 1: the card is 50 - 102 = -$52, and cash
    // and card together are 50 - 2 = $48 on every day.
    const input = plain({ cash: cashOf(0), card: avail(5000), withdrawals: [withdrawalOn('2026-12-01')] })
    expect(words(input)).toEqual({
      ...none,
      answer:
        'Card runs short first on Day 1, Tue Dec 1, shown above. No costs are listed, so how long my money lasts cannot be worked out.',
    })
  })
  test('EU28 no cost, a partial figure and the card short first: the note, the fee line, then both sentences', () => {
    // $0 cash and a $50 card. A withdrawal of $100 on Day 1 whose fee is not known: the card is 50 - 100 = -$50
    // before any fee, and cash and card together are $50 less the fee, so that figure leaves the fee out.
    const noFee: ForecastInput['withdrawals'][number] = { ...withdrawalOn('2026-12-01'), fee: { kind: 'unknown' } }
    expect(words(plain({ cash: cashOf(0), card: avail(5000), withdrawals: [noFee] }))).toEqual({
      ...none,
      partialNote: NOTE,
      leftOut: ['does not include: a withdrawal fee, amount not known'],
      answer:
        'Card runs short first on Day 1, Tue Dec 1, shown above. No costs are listed, so how long my money lasts cannot be worked out.',
    })
  })
  test('EU6 no cost and short on the day the money was counted: the short answer stands', () => {
    // $0 cash and a $1 card, with the same withdrawal on Day 1: cash and card together are 1 - 2 = -$1.
    const input = plain({ cash: cashOf(0), card: avail(100), withdrawals: [withdrawalOn('2026-12-01')] })
    expect(words(input)).toEqual({
      ...none,
      answer:
        'My money does not cover the costs I entered from the day I counted it. The first short day is shown above.',
    })
  })
  test('EU23 no cost and short on a later day of the plan: the short answer stands', () => {
    // The same with the withdrawal on Day 5: $1 through Day 4 (Fri Dec 4), then 1 - 2 = -$1 on Day 5.
    const input = plain({ cash: cashOf(0), card: avail(100), withdrawals: [withdrawalOn('2026-12-05')] })
    expect(words(input)).toEqual({
      ...none,
      answer:
        'My money covers the costs I entered for 4 days from the day I counted it, through Day 4, Fri Dec 4. The first short day is shown above.',
    })
  })
  test('EU8 no figure and no cost: the no-figure sentence, not the no-costs sentence', () => {
    expect(describeHowLong(null, plan, () => 'x', 0)).toEqual({
      ...none,
      answer: 'No figure yet, so how long my money lasts cannot be worked out.',
    })
  })
})
