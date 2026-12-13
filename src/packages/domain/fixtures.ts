// src/packages/domain/fixtures.ts
import type {
  Amount,
  Cents,
  ConfirmedHardship,
  DateValue,
  DatedCost,
  ExampleId,
  ForecastInput,
  HardshipStatus,
  IncomeExpectation,
  Installment,
  LocalDate,
  MoneySnapshot,
  Session,
  TimingStatus,
} from './types'

const known = (cents: Cents): Amount => ({ kind: 'known', cents })
const on = (date: LocalDate): DateValue => ({ kind: 'known', date })
const START: LocalDate = '2026-12-01'
const throughPlanEnd = (first: LocalDate) => ({ kind: 'daily', first, last: { kind: 'planEnd' } }) as const

const food: DatedCost = {
  id: 'c1',
  label: 'Food',
  amount: known(600),
  schedule: throughPlanEnd(START),
  permitted: 'either',
  assigned: 'unassigned',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}
const bus: DatedCost = {
  id: 'c2',
  label: 'Bus',
  amount: known(400),
  schedule: throughPlanEnd(START),
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}
const contact: DatedCost = {
  id: 'c3',
  label: 'Contact',
  amount: known(1500),
  schedule: { kind: 'once', on: on('2026-12-01') },
  permitted: 'either',
  assigned: 'unassigned',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}
const contribution: DatedCost = {
  id: 'c4',
  label: 'Family contribution',
  amount: known(6000),
  schedule: { kind: 'once', on: on('2026-12-05') },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'voluntaryHousehold',
  issuer: 'notApplicable',
  paid: [],
}
const danaCosts = [food, bus, contact, contribution]

const postWithdrawal = { asOf: START, cash: known(14000), card: { amount: known(3800), access: 'available' } } as const
const preWithdrawal = { asOf: START, cash: known(4000), card: { amount: known(14000), access: 'available' } } as const
const agreed20 = [
  {
    costId: 'c4',
    installments: [
      { on: '2026-12-05', cents: 4000 },
      { on: '2026-12-15', cents: 2000 },
    ],
  },
]
const agreed37 = [
  {
    costId: 'c4',
    installments: [
      { on: '2026-12-05', cents: 2300 },
      { on: '2026-12-15', cents: 3700 },
    ],
  },
]

export const danaOriginal: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: postWithdrawal,
  costs: danaCosts,
  withdrawals: [],
  effectiveInstallments: [],
  confirmedTerms: [],
}
export const danaAgreed20: ForecastInput = { ...danaOriginal, effectiveInstallments: agreed20 }
export const danaAgreed37: ForecastInput = { ...danaOriginal, effectiveInstallments: agreed37 }
export const danaAgreed37Delay21: ForecastInput = { ...danaAgreed37, window: { start: START, lengthDays: 21 } }

export const danaWithdrawalOnly: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: preWithdrawal,
  costs: [],
  withdrawals: [{ id: 'w1', on: START, cashReceived: 10000, fee: known(200), reflected: false }],
  effectiveInstallments: [],
  confirmedTerms: [],
}
export const danaPostWithdrawalReflected: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: postWithdrawal,
  costs: [],
  withdrawals: [{ id: 'w1', on: START, cashReceived: 10000, fee: known(200), reflected: true }],
  effectiveInstallments: [],
  confirmedTerms: [],
}
export const danaPreWithdrawal: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: preWithdrawal,
  costs: danaCosts,
  withdrawals: [{ id: 'w5', on: START, cashReceived: 10000, fee: known(200), reflected: false }],
  effectiveInstallments: [],
  confirmedTerms: [],
}
export const danaPreWithdrawalCardFood: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: preWithdrawal,
  costs: [{ ...food, assigned: 'card' }, bus, { ...contact, assigned: 'card' }, contribution],
  withdrawals: [],
  effectiveInstallments: [],
  confirmedTerms: [],
}

// Return states, in the form a person re-enters them: a daily range starts at its first unpaid day,
// a paid one-time cost has no line, and the cost a request names keeps its line with its paid mark.
const contributionPaid: DatedCost = { ...contribution, paid: ['2026-12-05'] }
export const danaReturnDay7End: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-07', cash: known(3200), card: { amount: known(3800), access: 'available' } },
  costs: [
    { ...food, schedule: throughPlanEnd('2026-12-08') },
    { ...bus, schedule: throughPlanEnd('2026-12-08') },
    contributionPaid,
  ],
  withdrawals: [],
  effectiveInstallments: agreed37,
  confirmedTerms: [],
}
export const danaReturnDay7Mid: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-07', cash: known(3600), card: { amount: known(3800), access: 'available' } },
  costs: [
    { ...food, schedule: throughPlanEnd('2026-12-08') },
    { ...bus, schedule: throughPlanEnd('2026-12-07') },
    contributionPaid,
  ],
  withdrawals: [],
  effectiveInstallments: agreed37,
  confirmedTerms: [],
}
// The same Day 7 end state as an open session holds it: the first ranges, with paid marks.
export const danaReturnDay7EndPaidMarks: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-07', cash: known(3200), card: { amount: known(3800), access: 'available' } },
  costs: [
    { ...food, paid: ['2026-12-07'] },
    { ...bus, paid: ['2026-12-07'] },
    { ...contact, paid: ['2026-12-01'] },
    contributionPaid,
  ],
  withdrawals: [],
  effectiveInstallments: agreed37,
  confirmedTerms: [],
}

const essentials: DatedCost = {
  id: 'c1',
  label: 'Essentials',
  amount: known(1000),
  schedule: throughPlanEnd(START),
  permitted: 'cash',
  assigned: 'cash',
  kind: 'everyday',
  issuer: 'notApplicable',
  paid: [],
}
const minimum: DatedCost = {
  id: 'c2',
  label: 'Credit card minimum',
  amount: known(4000),
  schedule: { kind: 'once', on: on('2026-12-09') },
  permitted: 'cash',
  assigned: 'cash',
  kind: 'currentCardMinimum',
  issuer: 'original',
  paid: [],
}
const noCard = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const
const confirmed15 = [{ costId: 'c2', from: '2026-12-09', through: on('2026-12-09'), payment: 1500, extras: [] }]

export const reneeOriginal: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: START, cash: known(15000), card: noCard },
  costs: [essentials, minimum],
  withdrawals: [],
  effectiveInstallments: [],
  confirmedTerms: [],
}
export const reneeConfirmed15: ForecastInput = { ...reneeOriginal, confirmedTerms: confirmed15 }
export const reneeConfirmedFromDay15: ForecastInput = {
  ...reneeOriginal,
  confirmedTerms: [{ costId: 'c2', from: '2026-12-15', through: on('2026-12-21'), payment: 1500, extras: [] }],
}
export const reneeReturnDay9End: ForecastInput = {
  window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-09', cash: known(4500), card: noCard },
  costs: [
    { ...essentials, schedule: throughPlanEnd('2026-12-10') },
    { ...minimum, paid: ['2026-12-09'] },
  ],
  withdrawals: [],
  effectiveInstallments: [],
  confirmedTerms: confirmed15,
}

// Sessions, for the scenarios that need no request. The timing request scenarios are at the end of the file; ticket 18 adds the hardship ones.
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

const prepaidPhone: DatedCost = {
  ...contact,
  label: 'Prepaid phone',
}
const johnContribution: DatedCost = {
  ...contribution,
  kind: 'everyday',
}
const johnCosts = [food, bus, prepaidPhone, johnContribution]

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

const dana45Costs: DatedCost[] = [
  cardCost('c1', 'Security deposit', 140000, { kind: 'once', on: on(START) }, { kind: 'otherBill' }),
  cardCost('c2', 'Rent or housing', 140000, { kind: 'monthly', dayOfMonth: 1, first: START }, { kind: 'otherBill' }),
  cardCost(
    'c3',
    'Release-card monthly fee',
    899,
    { kind: 'monthly', dayOfMonth: 1, first: START },
    { permitted: 'card', kind: 'otherBill' },
  ),
  cardCost('c4', 'Prepaid phone', 7500, { kind: 'once', on: on(START) }),
  cardCost('c5', 'State ID and copies', 4500, { kind: 'once', on: on('2026-12-02') }),
  cardCost('c6', 'Work clothes and shoes', 18000, { kind: 'once', on: on('2026-12-04') }),
  cardCost('c7', 'Food', 1200, throughPlanEnd(START)),
  cardCost('c8', 'Transit', 500, throughPlanEnd(START)),
]

export const danaExampleSession: Session = {
  ...base,
  fictional: 'dana',
  plan: { start: START, lengthDays: 45 },
  snapshot: { asOf: START, time: null, cash: known(0), card: { amount: known(400000), access: 'available' } },
  costs: dana45Costs,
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
  snapshot: { ...postWithdrawal, time: null },
  costs: johnCosts,
  income: {
    amount: { kind: 'unknown' },
    expectedOn: on('2026-12-15'),
    usableOn: { kind: 'unknown' },
    method: 'unknown',
    confirmed: 'no',
  },
  nextId: 5,
}

export const prdDanaSession: Session = {
  ...base,
  fictional: 'dana',
  snapshot: { ...postWithdrawal, time: null },
  costs: danaCosts,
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
  snapshot: { asOf: START, time: null, cash: known(15000), card: noCard },
  costs: [essentials, minimum],
  nextId: 3,
}
export const danaPreWithdrawalSession: Session = {
  ...base,
  fictional: 'dana',
  snapshot: { ...preWithdrawal, time: null },
  costs: danaCosts,
  withdrawals: [{ id: 'w5', on: START, cashReceived: 10000, fee: known(200), reflected: false }],
  nextId: 6,
}
export const danaPreWithdrawalCardFoodSession: Session = {
  ...base,
  fictional: 'dana',
  snapshot: { ...preWithdrawal, time: null },
  costs: [{ ...food, assigned: 'card' }, bus, { ...contact, assigned: 'card' }, contribution],
  nextId: 5,
}

const withTimingRequest = (
  proposed: Installment[],
  agreedInPart: Installment[] | null,
  status: TimingStatus,
): Session => ({
  ...prdDanaSession,
  timingRequests: [{ costId: 'c4', original: { on: '2026-12-05', cents: 6000 }, proposed, agreedInPart, status }],
})
const split20 = (): Installment[] => [
  { on: '2026-12-05', cents: 4000 },
  { on: '2026-12-15', cents: 2000 },
]
const split37 = (): Installment[] => [
  { on: '2026-12-05', cents: 2300 },
  { on: '2026-12-15', cents: 3700 },
]
const moveAll = (): Installment[] => [{ on: '2026-12-15', cents: 6000 }]

export const danaDrafted20Session: Session = withTimingRequest(split20(), null, 'drafted')
export const danaAsked37Session: Session = withTimingRequest(split37(), null, 'asked')
export const danaRefused37Session: Session = withTimingRequest(split37(), null, 'refused')
export const danaNoAnswer37Session: Session = withTimingRequest(split37(), null, 'noAnswer')
export const danaAgreed20Session: Session = withTimingRequest(split20(), null, 'agreedInFull')
export const danaAgreed37Session: Session = withTimingRequest(split37(), null, 'agreedInFull')
export const danaMovedAllSession: Session = withTimingRequest(moveAll(), null, 'agreedInFull')
export const danaPartAgreed20Session: Session = withTimingRequest(split37(), split20(), 'agreedInPart')

// Return sessions: Dana's count on Day 7 after the update, with the paid marks the update screen sends.
const day7Snapshot = (cash: Cents) =>
  ({ asOf: '2026-12-07', time: null, cash: known(cash), card: { amount: known(3800), access: 'available' } }) as const
export const danaDay7EndSession: Session = {
  ...danaAgreed37Session,
  snapshot: day7Snapshot(3200),
  costs: [
    { ...food, paid: ['2026-12-07'] },
    { ...bus, paid: ['2026-12-07'] },
    { ...contact, paid: ['2026-12-01'] },
    contributionPaid,
  ],
}
export const danaDay7MidSession: Session = {
  ...danaAgreed37Session,
  snapshot: day7Snapshot(3600),
  costs: [{ ...food, paid: ['2026-12-07'] }, bus, { ...contact, paid: ['2026-12-01'] }, contributionPaid],
}

// Renee hardship request sessions (ticket 18): built as literal data on reneeExampleSession.
const withHardshipRequest = (status: HardshipStatus, confirmed: ConfirmedHardship | null): Session => ({
  ...reneeExampleSession,
  hardshipRequest: { costId: 'c2', proposed: known(1500), unknownTerms: [], reportedExtras: [], confirmed, status },
})
const reneeConfirmedTerms: ConfirmedHardship = {
  confirmedOn: on('2026-12-02'),
  from: '2026-12-09',
  through: on('2026-12-09'),
  payment: 1500,
}

export const reneeDraftedSession: Session = withHardshipRequest('drafted', null)
export const reneeConfirmedSession: Session = withHardshipRequest('confirmedEffective', reneeConfirmedTerms)
export const reneeConfirmedFromDay15Session: Session = withHardshipRequest('confirmedEffective', {
  confirmedOn: on('2026-12-02'),
  from: '2026-12-15',
  through: on('2026-12-21'),
  payment: 1500,
})
export const reneeReturnDay9EndSession: Session = {
  ...reneeConfirmedSession,
  dayOneLocked: true,
  snapshot: { asOf: '2026-12-09', time: null, cash: known(4500), card: noCard },
  costs: [
    { ...essentials, paid: ['2026-12-09'] },
    { ...minimum, paid: ['2026-12-09'] },
  ],
}

// ----- The made-up cast for demonstrations (scratch build). Day 1 is Tue 2026-12-01, as for Dana and Renee. -----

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
const oneDay = (date: LocalDate): DatedCost['schedule'] => ({ kind: 'once', on: on(date) })
const noCardFunds = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const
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

/** Alma: $80 cash, no card. A $150 job pay is expected on Day 10, three days after the money runs short on Day 7. */
export const almaExampleSession: Session = {
  ...base,
  fictional: 'alma',
  snapshot: countThe(8000, noCardFunds),
  costs: [cashCost('c1', 'Food', 800, throughPlanEnd(START)), cashCost('c2', 'Phone', 3000, oneDay('2026-12-04'))],
  income: cashPay(15000, '2026-12-10'),
  nextId: 3,
}

/** Tomas: $180 cash, no card. Three one-off costs on Day 5 and two on Day 9, one of them a family payment he can ask to split. */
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

/** Wendell: no cash, $200 in a checking account he counts and $300 in savings he does not. Weekly pay by direct deposit,
 *  the first on Day 11: the checking account is counted, so each deposit is in the day figures from its day. */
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

/** Noor: a 45 day plan with $650 cash and no card. Monthly phone and rent that carry on past the plan end. */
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

/** Lena: $30 cash and $140 on a release card. She takes $90 out on Day 2 and pays a $2 fee. */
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

/** Gus: some answers are missing (card access, a phone amount, a cost's date, the pay amount) and a rent is due on Day 28. */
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

/** Payday comparison case (docs/third-build/SPEC.md): Dec 13-24, 2026; $40 cash + $35 checking = $75 usable; $9/day daily costs
 *  ($66 left Dec 13); $12 bus passes Dec 14 and Dec 21; $20 credit card minimum Dec 18 ($11 short without pay, $109 left with pay);
 *  $120 direct deposit expected Dec 16, usable Dec 18 ($77 short Dec 24 without pay, $43 left with pay). */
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
      id: 'c1',
      label: 'Daily costs',
      amount: known(900),
      schedule: throughPlanEnd('2026-12-13'),
      permitted: 'either',
      assigned: 'unassigned',
      kind: 'everyday',
      issuer: 'notApplicable',
      paid: [],
    },
    {
      id: 'c2',
      label: 'Bus pass',
      amount: known(1200),
      schedule: oneDay('2026-12-14'),
      permitted: 'either',
      assigned: 'unassigned',
      kind: 'everyday',
      issuer: 'notApplicable',
      paid: [],
    },
    {
      id: 'c3',
      label: 'Credit card minimum',
      amount: known(2000),
      schedule: oneDay('2026-12-18'),
      permitted: 'either',
      assigned: 'unassigned',
      kind: 'currentCardMinimum',
      issuer: 'original',
      paid: [],
    },
    {
      id: 'c4',
      label: 'Bus pass',
      amount: known(1200),
      schedule: oneDay('2026-12-21'),
      permitted: 'either',
      assigned: 'unassigned',
      kind: 'everyday',
      issuer: 'notApplicable',
      paid: [],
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
  nextId: 5,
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
