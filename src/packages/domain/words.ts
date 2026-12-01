// src/packages/domain/words.ts
// The same word is used on the screen and, from ticket 23, on paper.
import { assertNever } from './assert-never'
import { formatAmount } from './format-money'
import { dayLabel } from './plan-window'
import type { ReturnCost } from './return-values'
import type {
  AssignedPocket,
  CardAccess,
  CostKind,
  DateValue,
  IncomeExpectation,
  IssuerRelation,
  PayMethod,
  PermittedMethod,
  PlanWindow,
  Tri,
  UnresolvedWhy,
} from './types'

export const planLengthWords: Record<14 | 21, string> = { 14: '14 days', 21: '21 days' }
export const cardAccessWords: Record<CardAccess, string> = {
  available: 'Available',
  unavailable: 'Not available',
  unknown: "I don't know",
}
export const reflectedWords: Record<'yes' | 'no', string> = { yes: 'Yes, already included', no: 'No, not yet' }
export const payMethodWords: Record<PayMethod, string> = {
  cash: 'Cash',
  check: 'Check',
  directDeposit: 'Direct deposit',
  payCard: 'Pay card',
  other: 'Another way',
  unknown: "I don't know",
}
export const triWords: Record<Tri, string> = { yes: 'Yes', no: 'No', unknown: "I don't know" }
export const unknownAmountWord = "I don't know"
export const noCardWord = 'No card'

export const permittedWords: Record<PermittedMethod, string> = {
  cash: 'Cash only',
  card: 'Card only',
  either: 'Cash or card',
  otherOrBank: 'Needs a bank or another way',
  unknown: "I don't know",
}
export const assignedWords: Record<AssignedPocket, string> = { cash: 'Cash', card: 'Card', unassigned: 'Not decided' }
export const costKindWords: Record<CostKind, string> = {
  everyday: 'Everyday (food, transport or contact)',
  voluntaryHousehold: 'Household payment I choose to make',
  currentCardMinimum: 'Credit card minimum',
  otherBill: 'Another bill',
  oldDormant: 'Old or dormant debt',
  collector: 'Debt with a collector',
  courtOrdered: 'Court-ordered payment',
  uncertain: 'Not sure',
}
export const issuerWords: Record<Exclude<IssuerRelation, 'notApplicable'>, string> = {
  original: "The card's issuer",
  other: 'Someone else',
  unknown: "I don't know",
}
export const unresolvedWords: Record<UnresolvedWhy, string> = {
  unassigned: 'not assigned to cash or card',
  needsBankOrOther: 'needs a bank or another way to pay',
  methodUnknown: 'way to pay not known',
  cardNotUsable: 'set to card, and no card can be used',
}

function scheduleWords(schedule: ReturnCost['schedule'], plan: PlanWindow): string {
  switch (schedule.kind) {
    case 'once':
      return `One day: ${dayLabel(plan, schedule.on)}`
    case 'noDate':
      return 'No date yet'
    case 'daily': {
      const first = `Every day from ${dayLabel(plan, schedule.first)}`
      return schedule.last.kind === 'planEnd'
        ? `${first} through plan end`
        : `${first} through ${dayLabel(plan, schedule.last.date)}`
    }
    default:
      return assertNever(schedule)
  }
}

/** One line of words for a cost. The collapsed row on the entry screen and, from ticket 23,
 *  the cost lines of the return block both print it. */
export function describeCost(cost: Omit<ReturnCost, 'line' | 'label'>, plan: PlanWindow): string {
  const parts = [
    formatAmount(cost.amount),
    scheduleWords(cost.schedule, plan),
    `Can be paid by: ${permittedWords[cost.permitted]}`,
    `Paid from: ${assignedWords[cost.assigned]}`,
    `Kind: ${costKindWords[cost.kind]}`,
  ]
  if (cost.kind === 'currentCardMinimum') {
    parts.push(`Bill from: ${cost.issuer === 'notApplicable' ? issuerWords.unknown : issuerWords[cost.issuer]}`)
  }
  return parts.join('; ')
}

const dayWords = (value: DateValue, plan: PlanWindow): string =>
  value.kind === 'known' ? dayLabel(plan, value.date) : "I don't know"

/** The expected pay in words, for paper. Paper has no way to say "not entered", so that prints as unknown. */
export function describePay(income: IncomeExpectation, plan: PlanWindow): string {
  return [
    `Day: ${dayWords(income.expectedOn, plan)}`,
    `Amount: ${income.amount.kind === 'notEntered' ? unknownAmountWord : formatAmount(income.amount)}`,
    `Usable day: ${dayWords(income.usableOn, plan)}`,
    `Method: ${payMethodWords[income.method]}`,
    `Confirmed: ${triWords[income.confirmed]}`,
  ].join('; ')
}
