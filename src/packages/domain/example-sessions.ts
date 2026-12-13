// src/packages/domain/example-sessions.ts
// Runtime fictional example sessions selectable in Examples (separated from test-only forecast fixtures so production tree-shakes test data).
import type {
  Amount,
  Cents,
  DateValue,
  DatedCost,
  ExampleId,
  IncomeExpectation,
  LocalDate,
  MoneySnapshot,
  Session,
} from './types'

const known = (cents: Cents): Amount => ({ kind: 'known', cents })
const on = (date: LocalDate): DateValue => ({ kind: 'known', date })
const START: LocalDate = '2026-12-01'
const throughPlanEnd = (first: LocalDate) => ({ kind: 'daily', first, last: { kind: 'planEnd' } }) as const
const oneDay = (date: LocalDate): DatedCost['schedule'] => ({ kind: 'once', on: on(date) })
const noCardFunds = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const

const base: Session = {
  fictional: null,
  plan: { start: START, lengthDays: 14 },
  dayOneLocked: false,
  planLengthUnsure: false,
  snapshot: null,
  costs: [],
  withdrawals: [],
  income: null,
  timingRequests: [],
  hardshipRequest: null,
  actionRecords: [],
  nextId: 1,
}

const cardCost = (
  id: string,
  label: string,
  cents: Cents,
  schedule: DatedCost['schedule'],
  extra: Partial<DatedCost> = {},
): DatedCost => ({
  id,
  label,
  amount: known(cents),
  schedule,
  permitted: 'either',
  assigned: 'card',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
  ...extra,
})

const cashCost = (
  id: string,
  label: string,
  cents: Cents,
  schedule: DatedCost['schedule'],
  extra: Partial<DatedCost> = {},
): DatedCost => ({
  id,
  label,
  amount: known(cents),
  schedule,
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
  ...extra,
})

const countThe = (cash: Cents, card: MoneySnapshot['card'], bank?: MoneySnapshot['bank']): MoneySnapshot => ({
  asOf: START,
  time: null,
  cash: known(cash),
  card,
  ...(bank === undefined ? {} : { bank }),
})

const cashPay = (
  cents: Cents | null,
  expected: LocalDate,
  extra: Partial<IncomeExpectation> = {},
): IncomeExpectation => ({
  amount: cents === null ? { kind: 'unknown' } : known(cents),
  expectedOn: on(expected),
  usableOn: on(expected),
  method: 'cash',
  confirmed: 'yes',
  ...extra,
})

export const danaExampleSession: Session = {
  ...base,
  fictional: 'dana',
  plan: { start: START, lengthDays: 45 },
  snapshot: { asOf: START, time: null, cash: known(0), card: { amount: known(400000), access: 'available' } },
  costs: [
    cardCost('c1', 'Security deposit', 140000, oneDay(START), { kind: 'otherBill' }),
    cardCost('c2', 'Rent or housing', 140000, { kind: 'monthly', dayOfMonth: 1, first: START }, { kind: 'otherBill' }),
    cardCost(
      'c3',
      'Release-card monthly fee',
      899,
      { kind: 'monthly', dayOfMonth: 1, first: START },
      { permitted: 'card', kind: 'otherBill' },
    ),
    cardCost('c4', 'Prepaid phone', 7500, oneDay(START)),
    cardCost('c5', 'State ID and copies', 4500, oneDay('2026-12-02')),
    cardCost('c6', 'Work clothes and shoes', 18000, oneDay('2026-12-04')),
    cardCost('c7', 'Food', 1200, throughPlanEnd(START)),
    cardCost('c8', 'Transit', 500, throughPlanEnd(START)),
  ],
  income: {
    amount: { kind: 'unknown' },
    expectedOn: { kind: 'unknown' },
    usableOn: { kind: 'unknown' },
    method: 'unknown',
    confirmed: 'no',
  },
  nextId: 9,
}

export const johnExampleSession: Session = {
  ...base,
  fictional: 'john',
  snapshot: { asOf: START, time: null, cash: known(14000), card: { amount: known(3800), access: 'available' } },
  costs: [
    { ...cashCost('c1', 'Food', 600, throughPlanEnd(START)), permitted: 'either', assigned: 'unassigned' },
    cashCost('c2', 'Bus', 400, throughPlanEnd(START)),
    { ...cashCost('c3', 'Prepaid phone', 1500, oneDay(START)), permitted: 'either', assigned: 'unassigned' },
    cashCost('c4', 'Family contribution', 6000, oneDay('2026-12-05')),
  ],
  income: {
    amount: { kind: 'unknown' },
    expectedOn: on('2026-12-15'),
    usableOn: { kind: 'unknown' },
    method: 'unknown',
    confirmed: 'no',
  },
  nextId: 5,
}

export const reneeExampleSession: Session = {
  ...base,
  fictional: 'renee',
  snapshot: countThe(15000, noCardFunds),
  costs: [
    cashCost('c1', 'Essentials', 1000, throughPlanEnd(START)),
    cashCost('c2', 'Credit card minimum', 4000, oneDay('2026-12-09'), {
      kind: 'currentCardMinimum',
      issuer: 'original',
    }),
  ],
  nextId: 3,
}

export const almaExampleSession: Session = {
  ...base,
  fictional: 'alma',
  snapshot: countThe(8000, noCardFunds),
  costs: [cashCost('c1', 'Food', 800, throughPlanEnd(START)), cashCost('c2', 'Phone', 3000, oneDay('2026-12-04'))],
  income: cashPay(15000, '2026-12-10'),
  nextId: 3,
}

export const tomasExampleSession: Session = {
  ...base,
  fictional: 'tomas',
  snapshot: countThe(18000, noCardFunds),
  costs: [
    cashCost('c1', 'Food', 600, throughPlanEnd(START)),
    cashCost('c2', 'Phone', 2500, oneDay('2026-12-05')),
    cashCost('c3', 'Bus', 2000, oneDay('2026-12-05')),
    cashCost('c4', 'Calling card', 1500, oneDay('2026-12-05')),
    cashCost('c5', 'Essentials', 1200, oneDay('2026-12-09')),
    cashCost('c6', 'Family contribution', 4000, oneDay('2026-12-09')),
  ],
  nextId: 7,
}

export const wendellExampleSession: Session = {
  ...base,
  fictional: 'wendell',
  snapshot: countThe(0, noCardFunds, {
    checking: { amount: known(20000), counted: true },
    savings: { amount: known(30000), counted: false },
  }),
  costs: [
    cashCost('c1', 'Food', 1200, throughPlanEnd(START), { permitted: 'bank', assigned: 'bank' }),
    cashCost('c2', 'Bus', 9000, oneDay('2026-12-06'), { permitted: 'bank', assigned: 'bank' }),
  ],
  income: cashPay(12000, '2026-12-11', { method: 'directDeposit', repeats: 'weekly' }),
  nextId: 3,
}

export const noorExampleSession: Session = {
  ...base,
  fictional: 'noor',
  plan: { start: START, lengthDays: 45 },
  snapshot: countThe(65000, noCardFunds),
  costs: [
    cashCost('c1', 'Food', 600, throughPlanEnd(START)),
    cashCost('c2', 'Phone', 3000, { kind: 'monthly', dayOfMonth: 10, first: '2026-12-10' }),
    cashCost(
      'c3',
      'Rent or housing',
      30000,
      { kind: 'monthly', dayOfMonth: 20, first: '2026-12-20' },
      { kind: 'otherBill' },
    ),
  ],
  nextId: 4,
}

export const lenaExampleSession: Session = {
  ...base,
  fictional: 'lena',
  snapshot: countThe(3000, { amount: known(14000), access: 'available' }),
  costs: [
    cashCost('c2', 'Food', 1200, throughPlanEnd(START)),
    cashCost('c3', 'Phone', 2500, oneDay('2026-12-09'), { permitted: 'card', assigned: 'card' }),
  ],
  withdrawals: [{ id: 'w1', on: '2026-12-02', cashReceived: 9000, fee: known(200), reflected: false }],
  nextId: 4,
}

export const gusExampleSession: Session = {
  ...base,
  fictional: 'gus',
  snapshot: countThe(6000, { amount: known(4000), access: 'unknown' }),
  costs: [
    cashCost('c1', 'Food', 500, throughPlanEnd(START)),
    { ...cashCost('c2', 'Phone', 0, oneDay('2026-12-06')), amount: { kind: 'unknown' } },
    cashCost('c3', 'Calling card', 1500, { kind: 'once', on: { kind: 'unknown' } }),
    cashCost(
      'c4',
      'Rent or housing',
      35000,
      { kind: 'monthly', dayOfMonth: 28, first: '2026-12-28' },
      { kind: 'otherBill' },
    ),
  ],
  income: cashPay(null, '2026-12-13'),
  nextId: 5,
}

export const paydayExampleSession: Session = {
  ...base,
  fictional: 'payday',
  plan: { start: '2026-12-13', lengthDays: 12 },
  snapshot: {
    asOf: '2026-12-13',
    time: null,
    cash: known(4000),
    card: noCardFunds,
    bank: { checking: { amount: known(3500), counted: true } },
  },
  costs: [
    {
      ...cashCost('c1', 'Daily costs', 900, throughPlanEnd('2026-12-13')),
      permitted: 'either',
      assigned: 'unassigned',
    },
    {
      ...cashCost('c2', 'Bus pass', 1200, { kind: 'weekly', first: '2026-12-14' }),
      permitted: 'either',
      assigned: 'unassigned',
    },
    {
      ...cashCost('c3', 'Credit card minimum', 2000, oneDay('2026-12-18'), {
        kind: 'currentCardMinimum',
        issuer: 'original',
      }),
      permitted: 'either',
      assigned: 'unassigned',
    },
  ],
  income: {
    amount: known(12000),
    expectedOn: on('2026-12-16'),
    usableOn: on('2026-12-18'),
    method: 'directDeposit',
    confirmed: 'yes',
    source: 'job',
    repeats: 'once',
  },
  nextId: 4,
}

export const exampleSessions: Record<ExampleId, Session> = {
  dana: danaExampleSession,
  john: johnExampleSession,
  renee: reneeExampleSession,
  alma: almaExampleSession,
  tomas: tomasExampleSession,
  wendell: wendellExampleSession,
  noor: noorExampleSession,
  lena: lenaExampleSession,
  gus: gusExampleSession,
  payday: paydayExampleSession,
}
