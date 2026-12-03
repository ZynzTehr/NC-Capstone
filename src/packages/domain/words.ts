// src/packages/domain/words.ts
// The same word is used on the screen and, from ticket 23, on paper.
import { assertNever } from './assert-never'
import { formatAmount, formatMoney } from './format-money'
import type { HowLong } from './how-long'
import { dayLabel, dayOf } from './plan-window'
import type { ReturnCost } from './return-values'
import type {
  AssignedPocket,
  CardAccess,
  CostId,
  CostKind,
  DateValue,
  IncomeExpectation,
  IssuerRelation,
  MoneyText,
  PayMethod,
  PermittedMethod,
  PlanWindow,
  Tri,
  UnresolvedWhy,
} from './types'

export const planLengthWords: Record<14 | 21, string> = { 14: '14 days', 21: '21 days' }
export const planLengthHint = 'Choose 21 days when pay is delayed.'
export const planLengthUnsureLabel = "I'm not sure. Show me how long my money will last"
export const planLengthUnsureNote =
  'The plan is set to 14 days. After Review, the money picture shows how long this money covers the costs I entered, up to 180 days.'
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

export const howLongHeading = 'How long my money lasts'
export const howLongCarriedHeading = 'Daily costs carried past the plan end'
export const howLongCounting =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect is not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'

/** The sentence that opens an answer whose combined figure leaves something out. The lead of the money picture ends
 *  its own line with it when the figure at the plan end leaves something out. */
export const howLongPartial = 'These figures leave something out.'
/** What the answer says of the combined figure when no cost is listed and that figure shows no short day. Any amount
 *  of money would then last the 180 days. The sentence that names a pocket's short day may stand before it. */
export const howLongNoCosts = 'No costs are listed, so how long my money lasts cannot be worked out.'

export type HowLongText = {
  /** The sentence that opens a partial answer, or null. The screen and the sheet print it before the lines and the answer. */
  partialNote: string | null
  answer: string
  /** The lines of a partial figure that no figure row on the page carries. */
  leftOut: string[]
  firstShortAfterPlan: { label: string; date: string; money: MoneyText } | null
  pocketAfterPlan: { label: string; date: string; money: MoneyText } | null
  carried: { label: string; value: string }[]
  counting: string | null
}

/** The words of the result "How long my money lasts". The money picture and the week sheet print what this returns.
 *  `costCount` is the number of costs the person listed, counted or not. */
export function describeHowLong(
  how: HowLong | null,
  plan: PlanWindow,
  labelOf: (costId: CostId) => string,
  costCount: number,
): HowLongText {
  if (how === null) {
    return {
      partialNote: null,
      answer: 'No figure yet, so how long my money lasts cannot be worked out.',
      leftOut: [],
      firstShortAfterPlan: null,
      pocketAfterPlan: null,
      carried: [],
      counting: null,
    }
  }
  const { outcome } = how
  // The note follows the combined figure of this count, which runs on past the plan end, where the lead's figure stops.
  // Something left out after the plan end sets the note under a lead that leaves nothing out. A pocket figure keeps
  // its own line.
  const partialNote = outcome.projected.kind === 'partial' ? howLongPartial : null
  const first = how.pocketFirst
  /** The sentence that names the pocket that runs short before the combined figure does, or null. */
  let pocket: string | null = null
  if (first !== null) {
    const name = first.pocket === 'cash' ? 'Cash' : 'Card'
    const where = dayOf(plan, first.date) === null ? 'below' : 'above'
    pocket = `${name} runs short first on ${dayLabel(plan, first.date)}, shown ${where}.`
  }
  /** An answer about the combined figure, with the pocket sentence in front when there is one. */
  const said = (core: string): string =>
    pocket === null
      ? core
      : `${pocket} Counting cash and card together, ${core.charAt(0).toLowerCase()}${core.slice(1)}`
  /** The days from the day the money was counted through the last covered day, both included. */
  const covered = (lastDay: number): string => {
    const n = lastDay - how.asOfDay + 1
    return `for ${n === 1 ? '1 day' : `${n} days`} from the day I counted it, `
  }
  const empty = { leftOut: [], firstShortAfterPlan: null, pocketAfterPlan: null, carried: [], counting: null }
  const beyond = (answer: string, firstShortAfterPlan: HowLongText['firstShortAfterPlan'], leftOut: string[]) => ({
    partialNote,
    answer: said(answer),
    leftOut,
    firstShortAfterPlan,
    pocketAfterPlan:
      how.pocketAfterPlan === null
        ? null
        : {
            label: `${how.pocketAfterPlan.pocket === 'cash' ? 'Cash' : 'Card'} runs short first after the plan`,
            date: dayLabel(plan, how.pocketAfterPlan.date),
            money: formatMoney(how.pocketAfterPlan.projected, labelOf),
          },
    carried: how.carried.map((c) => ({
      label: labelOf(c.costId),
      value: `${formatAmount(c.amount)}, each day through ${dayLabel(plan, c.through)}`,
    })),
    counting: howLongCounting,
  })
  switch (outcome.kind) {
    case 'short': {
      if (dayOf(plan, outcome.firstShort.date) !== null) {
        const answer =
          outcome.lastCovered === null
            ? 'My money does not cover the costs I entered from the day I counted it. The first short day is shown above.'
            : `My money covers the costs I entered ${covered(outcome.lastCovered.day)}through ${dayLabel(plan, outcome.lastCovered.date)}. The first short day is shown above.`
        return { partialNote, answer: said(answer), ...empty }
      }
      if (outcome.lastCovered === null)
        throw new Error('describeHowLong: a short day after the plan has no covered day before it')
      const through = dayLabel(plan, outcome.lastCovered.date)
      const answer =
        how.carried.length > 0
          ? `If the costs I entered keep going after the plan, my money covers them ${covered(outcome.lastCovered.day)}through ${through}.`
          : `My money covers the costs I entered ${covered(outcome.lastCovered.day)}through ${through}.`
      return beyond(
        answer,
        {
          label: 'First short day after the plan',
          date: dayLabel(plan, outcome.firstShort.date),
          money: formatMoney(outcome.projected, labelOf),
        },
        [],
      )
    }
    case 'notShort': {
      const leftOut = formatMoney(outcome.projected, labelOf).lines
      // The no-costs sentence is not about a combined figure, so a pocket sentence stands on its own before it.
      if (costCount === 0) {
        const answer = pocket === null ? howLongNoCosts : `${pocket} ${howLongNoCosts}`
        return { ...empty, partialNote, answer, leftOut }
      }
      const end = dayLabel(plan, how.lookAheadEnd)
      const answer =
        how.carried.length > 0
          ? `If the costs I entered keep going after the plan, my money is not short on any of the 180 days from Day 1, through ${end}.`
          : `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through ${end}.`
      return beyond(answer, null, leftOut)
    }
    default:
      return assertNever(outcome)
  }
}
