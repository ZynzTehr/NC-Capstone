// src/packages/domain/fixtures.ts
import type {
  Amount,
  Cents,
  DateValue,
  DatedCost,
  ForecastInput,
  Installment,
  LocalDate,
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

export const danaExampleSession: Session = {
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
  ...danaExampleSession,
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
