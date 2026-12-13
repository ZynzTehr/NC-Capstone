// src/packages/domain/words.ts
// The same word is used on the screen and, from ticket 23, on paper.
import { assertNever } from './assert-never'
import { formatDate } from './dates'
import { formatAmount, formatMoney } from './format-money'
import { hardshipQuestionIds } from './hardship'
import type { CarriedCost, HowLong } from './how-long'
import { repeatOf, sourceOf } from './income'
import { ordinal } from './monthly'
import { dayLabel, dayOf } from './plan-window'
import { weeklyDayName } from './weekly'
import type { ReturnAction, ReturnCost, ReturnHardship, ReturnTimingRequest } from './return-values'
import type {
  ActionRecord,
  Amount,
  AssignedPocket,
  BankAccount,
  CardAccess,
  CostId,
  CostKind,
  CountedPay,
  DateValue,
  HardshipStatus,
  IncomeExpectation,
  IncomeSource,
  Installment,
  IssuerRelation,
  LocalDate,
  MoneyText,
  PayMethod,
  PayRepeat,
  PermittedMethod,
  PlanWindow,
  ReportedFact,
  ResponseKind,
  TimingStatus,
  Tri,
  UnresolvedWhy,
} from './types'

/** `1 day`, `14 days`: the length of a plan in words. */
export const planLengthText = (days: number): string => (days === 1 ? '1 day' : `${days} days`)
/** The date of "Money runs short Fri Dec 11": the how-long line and the food help heading both write it with this. */
export const runsShortDate = (date: string): string => formatDate(date)
/** `Sat May 29, 2027`: a date as the plan-end messages print it. */
export const dateWithYear = (date: string): string => `${formatDate(date)}, ${date.slice(0, 4)}`
/** The plan end question of Enter and the guided start (strings P1 to P8 of ticket 47). */
export const planEndWords = {
  label: 'When does this plan end?',
  hint: 'Choose a later date when pay is delayed. A plan can run up to 180 days.',
  empty: "Choose the plan end date, or choose I'm not sure.",
  beforeDay1: 'This date is before Day 1. Choose Day 1 or later.',
  afterLimit: (latest: string): string => `A plan can run up to 180 days. Choose ${dateWithYear(latest)} or earlier.`,
  notReal: 'Enter a real date.',
  countAfterEnd: (count: string): string =>
    `My latest count is dated after this end date. A count cannot be removed, so choose ${dateWithYear(count)} or later.`,
  /** Beside the "I'm not sure" tick, where the date field is hidden. */
  unsureInUse:
    "I'm not sure sets the plan to 14 days, and a count or cost is dated after that. Change or remove it, or untick I'm not sure and choose an end date.",
  costAfterEnd:
    'A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date.',
} as const
export const planLengthUnsureLabel = "I'm not sure. Show me how long my money will last"
export const planLengthUnsureNote = 'Set to 14 days. The picture shows how long it lasts.'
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
/** J5 of ticket 54: the kinds of income. */
export const incomeSourceWords: Record<IncomeSource, string> = {
  job: 'Pay from a job',
  socialSecurity: 'Social Security or disability',
  unemployment: 'Unemployment',
  other: 'Other income',
}
/** J1 of ticket 54: how often an income is paid. */
export const payRepeatWords: Record<PayRepeat, string> = {
  once: 'Just once',
  weekly: 'Every week',
  everyTwoWeeks: 'Every 2 weeks',
  monthly: 'Every month',
}
export const unknownAmountWord = "I don't know"
export const noCardWord = 'No card'

export const permittedWords: Record<PermittedMethod, string> = {
  cash: 'Cash only',
  card: 'Card only',
  either: 'Cash or card',
  bank: 'Bank only',
  otherOrBank: 'Needs a bank or another way',
  unknown: "I don't know",
}
export const assignedWords: Record<AssignedPocket, string> = {
  cash: 'Cash',
  card: 'Card',
  bank: 'Bank',
  unassigned: 'Not decided',
}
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
  bankNotCounted: 'set to bank, and no bank money is counted',
}

/** N3 of ticket 46: the two account names. Nothing else names an account. */
export const bankAccountWords = { checking: 'Checking', savings: 'Savings' } as const
/** N17 of ticket 46 without its name: `$200, counted`, `$500, not counted` or `I don't know, counted`. */
export function describeBankAccount(account: BankAccount): string {
  return `${formatAmount(account.amount)}, ${account.counted ? 'counted' : 'not counted'}`
}
/** N17 of ticket 46: `Checking: $200, counted`. */
export function bankAccountLine(name: keyof typeof bankAccountWords, account: BankAccount): string {
  return `${bankAccountWords[name]}: ${describeBankAccount(account)}`
}

/** The words of the calendar's green circle. It marks the day the counted pay brings the money back to $0 or above. It
 *  never says the money is safe, and the day's figure is the day's own. */
export const backOnTrackWords = {
  key: 'Back at $0 or above if the pay I expect comes',
  nameSuffix: ', back at $0 or above if the pay I expect comes',
  panelNote: 'Back at $0 or above on this day if the pay I expect comes.',
} as const

/** Where a person whose pay did not come says so: the Enter screen, behind the money picture's button. */
export const PAY_DID_NOT_COME =
  'If it does not come, choose Change my money and costs, then under Pay I expect choose Remove expected pay or change its day.'

/** Ticket 61, stage 3b (U3 A): the screen's own second line of the note under the calendar and of the Day panel's note,
 *  and the label of the button beside it. The paper keeps PAY_DID_NOT_COME above, because paper has no button. */
export const PAY_DID_NOT_COME_SCREEN = 'If it does not come, remove it or change its day.'
export const CHANGE_PAY_BUTTON = 'Change or remove expected pay'

/** P13 and P18, as ticket 61 (U4 B, the owner's pick of 2026-12-08) words them: the rule of which expected pay counts is a lead line
 *  and two items that must both be true, on the money screen, on Enter and on guided step 5. `others` follows the list on a
 *  picture where no left-out pay is drawn under the calendar. The long old sentence is gone from those three places; About and
 *  limits (`howLongCounting`), Wren's W16 and the continue and update words still carry the old form, for the owner. */
export const payRuleWords = {
  lead: 'Pay I expect counts from the day I can use it, when both are true:',
  items: ['its amount and day are known', 'it is cash, or a direct deposit into a bank account I count'],
  others: 'Other pay is listed, not counted, with its reason.',
} as const

/** The line of a month shown as a summary that holds later pay days, by date alone. */
export function laterPaysLine(dates: readonly LocalDate[], counted: boolean = false): string {
  return `Pay expected, ${counted ? 'counted' : 'not counted'}: ${dates.map((date) => formatDate(date)).join(', ')}`
}

/** P3, P6 and P10: the words of the green bar. `from` is the day the figures start to count the pay, and
 *  `what` names the pay, 'the expected pay ($150 on Thu Dec 10)'. */
export const countedPayWords = {
  keyCounted: 'Pay expected, counted',
  keyAfter: 'Green bar: figure counts the expected pay',
  note: (from: string, what: string): string =>
    `The green bar under a day means its figure counts ${what}, from ${from}.`,
  paperNote: (from: string, what: string): string =>
    `Under a day, "Counts pay" means that day's figure includes ${what}, from ${from}.`,
  panelNoteDay: (what: string): string => `Counting ${what}.`,
  panelNoteAfter: (from: string, what: string): string => `Counting ${what}, from ${from}.`,
} as const

/** P9: the day panel's line for the pay a day counts. */
export const PAY_COUNTED_LABEL = 'Pay counted'
/** P8: said once under the calendar and the day panel's pay block, only when a pay is left out. */
export const payNotCountedNote =
  'Pay I expect is listed and not counted when its amount or day is not known, when it is paid by check, pay card, another way or a way I do not know, when it is paid by direct deposit with no bank account counted, or when it can be used only after the 180 days counted.'
/** U4 B: the screen's one line under the calendar when a pay is left out. The paper keeps `payNotCountedNote`. */
export const payNotCountedScreen = 'Pay I expect that is not counted is listed under Expected pay, with its reason.'
export const NOT_COUNTED_ONE = 'Pay expected, not counted'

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
    case 'weekly': {
      const first = `Every week on ${weeklyDayName(schedule.first)}, from ${dayLabel(plan, schedule.first)}`
      return schedule.last === undefined ? first : `${first} through ${dayLabel(plan, schedule.last)}`
    }
    case 'monthly': {
      const first = `Every month on the ${ordinal(schedule.dayOfMonth ?? Number(schedule.first.slice(8, 10)))}, from ${dayLabel(plan, schedule.first)}`
      return schedule.last === undefined ? first : `${first} through ${dayLabel(plan, schedule.last)}`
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
  for (const entry of cost.stillOwed ?? [])
    parts.push(`Still owed: ${dayLabel(plan, entry.date)}, counts on ${dayLabel(plan, entry.on)}`)
  return parts.join('; ')
}

const dayWords = (value: DateValue, plan: PlanWindow): string =>
  value.kind === 'known' ? dayLabel(plan, value.date) : "I don't know"

/** The expected pay in words, for paper. Paper has no way to say "not entered", so that prints as unknown. An income
 *  that repeats adds how often, and one that is not Pay from a job adds its kind (J15 of ticket 54). A lone one-time Pay
 *  from a job income adds nothing, so it prints as it always has. */
export function describePay(income: IncomeExpectation, plan: PlanWindow): string {
  const repeats = repeatOf(income)
  const source = sourceOf(income)
  return [
    `Day: ${dayWords(income.expectedOn, plan)}`,
    `Amount: ${income.amount.kind === 'notEntered' ? unknownAmountWord : formatAmount(income.amount)}`,
    `Usable day: ${dayWords(income.usableOn, plan)}`,
    `Method: ${payMethodWords[income.method]}`,
    `Confirmed: ${triWords[income.confirmed]}`,
    ...(repeats === 'once' ? [] : [`How often: ${payRepeatWords[repeats]}`]),
    ...(source === 'job' ? [] : [`Kind: ${incomeSourceWords[source]}`]),
  ].join('; ')
}

/** The pocket's name where a sentence names the first pocket to run short. */
export const pocketName = { cash: 'Cash', card: 'Card', bank: 'Bank' } as const

export const howLongHeading = 'How long it lasts'
export const howLongCarriedHeading = 'Daily costs carried past the plan end'
export const howLongCounting =
  'A daily cost I entered through the plan end keeps going at the same amount each day. A daily cost with its own last day stops on that day. A cost with a date counts on that date. Pay I expect counts from the day I can use it when its amount and day are known and it is paid in cash, or by direct deposit into a bank account I count. Other pay is listed and not counted. The count stops at 180 days from Day 1. This is arithmetic on what I entered, not a prediction.'
/** M12 of ticket 45. It follows "A cost with a date counts on that date." when a monthly cost is carried. */
export const howLongMonthlyCounting =
  'A monthly cost keeps coming due on the same day of each month, on the last day of a shorter month, until its last due date if it has one.'
export const howLongCarriedHeadingMonthly = 'Monthly costs carried past the plan end'
export const howLongCarriedHeadingBoth = 'Daily and monthly costs carried past the plan end'
export const howLongCarryClauseMonthly = 'Monthly costs carry on past the plan end.'
export const howLongCarryClauseBoth = 'Daily and monthly costs carry on past the plan end.'

type CarriedMix = 'daily' | 'monthly' | 'both'
function mixOf(carried: readonly CarriedCost[]): CarriedMix {
  const monthly = carried.some((c) => c.every === 'month')
  const daily = carried.some((c) => c.every !== 'month')
  return monthly && daily ? 'both' : monthly ? 'monthly' : 'daily'
}
/** The heading of the carried list, chosen by what is carried. With only daily costs it is `howLongCarriedHeading`. */
export function howLongCarriedHeadingFor(carried: readonly CarriedCost[]): string {
  const mix = mixOf(carried)
  return mix === 'both'
    ? howLongCarriedHeadingBoth
    : mix === 'monthly'
      ? howLongCarriedHeadingMonthly
      : howLongCarriedHeading
}
/** The clause that says what carries on. With only daily costs it is `howLongCarryClause`. */
export function howLongCarryClauseFor(carried: readonly CarriedCost[]): string {
  const mix = mixOf(carried)
  return mix === 'both' ? howLongCarryClauseBoth : mix === 'monthly' ? howLongCarryClauseMonthly : howLongCarryClause
}
/** The heading of the carried list for words already made: the clause says which kinds are carried. */
export function howLongCarriedHeadingOfText(text: { carryClause: string | null }): string {
  if (text.carryClause === howLongCarryClauseBoth) return howLongCarriedHeadingBoth
  if (text.carryClause === howLongCarryClauseMonthly) return howLongCarriedHeadingMonthly
  return howLongCarriedHeading
}
/** The counting sentence. It is `howLongCounting` unless a monthly cost is carried. */
export function howLongCountingFor(carried: readonly CarriedCost[]): string {
  if (!carried.some((c) => c.every === 'month')) return howLongCounting
  const dated = 'A cost with a date counts on that date.'
  return howLongCounting.replace(dated, `${dated} ${howLongMonthlyCounting}`)
}

/** The sentence that opens an answer whose combined figure leaves something out. The lead of the money picture ends
 *  its own line with it when the figure at the plan end leaves something out. */
export const howLongPartial = 'These figures leave something out.'
/** What the sheet row says when the money is known and no cost is listed, whether the figure is complete or partial. */
export const howLongNoCostsSheet = "Can't tell yet. No costs listed."
/** What the sheet row says when no cash figure can be worked out. */
export const howLongNoFigureSheet = "Can't tell yet. No cash figure yet."
export const howLongCarryClause = 'Daily costs carry on past the plan end.'
export const howLongNoFigure = 'No figure yet, so how long my money lasts cannot be worked out.'

export type HowLongText = {
  /** The sentence that opens a partial answer, or null. The screen and the sheet print it before the answer. */
  partialNote: string | null
  /** "Covers your listed costs for N days.", "Short from Day 1." or the 180 days line. */
  covers: string
  /** "(Money runs short Fri Dec 11)", or null when no day is short in the 180. */
  runsShort: string | null
  /** Said once when a daily cost goes on past the plan end, or null. */
  carryClause: string | null
  /** The lines of a partial figure that no figure row on the page carries. */
  leftOut: string[]
  pocketAfterPlan: { label: string; date: string; money: MoneyText } | null
  carried: { label: string; value: string }[]
  counting: string | null
}

/** The words of the result "How long it lasts". The money picture and the week sheet print what this returns.
 *  `costCount` is the number of costs the person listed, counted or not. */
export function describeHowLong(
  how: HowLong | null,
  plan: PlanWindow,
  labelOf: (costId: CostId) => string,
  costCount: number,
  pay: readonly CountedPay[] = [],
): HowLongText {
  /** A cover sentence that rests on counted pay says so: it holds only if that pay comes. */
  const ifPay = ' if the pay I expect comes'
  if (how === null) {
    return {
      partialNote: null,
      covers: howLongNoFigure,
      runsShort: null,
      carryClause: null,
      leftOut: [],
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
  const empty = { carryClause: null, leftOut: [], pocketAfterPlan: null, carried: [], counting: null }
  const beyond = (covers: string, runsShort: string | null, leftOut: string[]): HowLongText => ({
    partialNote,
    covers,
    runsShort,
    carryClause: how.carried.length > 0 ? howLongCarryClauseFor(how.carried) : null,
    leftOut,
    pocketAfterPlan:
      how.pocketAfterPlan === null
        ? null
        : {
            label: `${pocketName[how.pocketAfterPlan.pocket]} runs short first after the plan`,
            date: dayLabel(plan, how.pocketAfterPlan.date),
            money: formatMoney(how.pocketAfterPlan.projected, labelOf),
          },
    carried: how.carried.map((c) => ({
      label: labelOf(c.costId),
      value: `${formatAmount(c.amount)}, each ${c.every === 'month' ? 'month' : 'day'} through ${dayLabel(plan, c.through)}`,
    })),
    counting: howLongCountingFor(how.carried),
  })
  switch (outcome.kind) {
    case 'short': {
      const runsShort = `(Money runs short ${runsShortDate(outcome.firstShort.date)})`
      if (outcome.lastCovered === null) {
        if (dayOf(plan, outcome.firstShort.date) === null)
          throw new Error('describeHowLong: a short day after the plan has no covered day before it')
        return { partialNote, covers: `Short from Day ${outcome.firstShort.day}.`, runsShort, ...empty }
      }
      const n = outcome.lastCovered.day - how.asOfDay + 1
      const lastDate = outcome.lastCovered.date
      const rests = pay.some((entry) => entry.on <= lastDate)
      const covers = `Covers your listed costs for ${n === 1 ? '1 day' : `${n} days`}${rests ? ',' + ifPay : ''}.`
      if (dayOf(plan, outcome.firstShort.date) !== null) return { partialNote, covers, runsShort, ...empty }
      return beyond(covers, runsShort, [])
    }
    case 'notShort': {
      const leftOut = formatMoney(outcome.projected, labelOf).lines
      // With no cost listed nothing was counted against the money, so there is no answer to give.
      if (costCount === 0) return { ...empty, partialNote, covers: howLongNoCostsSheet, runsShort: null, leftOut }
      return beyond(
        `Covers your listed costs through the 180 days counted${pay.length > 0 ? ',' + ifPay : ''}.`,
        null,
        leftOut,
      )
    }
    default:
      return assertNever(outcome)
  }
}

/** The word in the brackets of a request's status tag. The screen, the money picture and the sheets all use it. */
export const timingStatusWords: Record<TimingStatus, string> = {
  drafted: 'DRAFTED',
  asked: 'WAITING FOR AN ANSWER',
  agreedInFull: 'AGREED IN FULL',
  agreedInPart: 'AGREED TO SOMETHING DIFFERENT',
  refused: 'REFUSED',
  noAnswer: 'NO ANSWER',
}
/** The answer choices on the request screen. The list shows them in the order drafted, asked, agreedInFull, agreedInPart, refused, noAnswer. */
export const timingAnswerWords: Record<TimingStatus, string> = {
  drafted: 'I have not asked yet',
  asked: 'I asked and have no answer yet',
  agreedInFull: 'They agreed to what I asked',
  agreedInPart: 'They agreed to something different',
  refused: 'They said no',
  noAnswer: 'I have stopped waiting for an answer',
}

const paidWords = (paid: boolean): string => (paid ? ' (paid)' : ' (not paid)')
const fullDate = (date: LocalDate): string => `${formatDate(date)}, ${date.slice(0, 4)}`

/** Each installment as its amount, ` on ` and the plan's label for its day, joined with `; `. */
export function describeInstallments(list: readonly Installment[], plan: PlanWindow): string {
  return list.map((i) => `${formatAmount({ kind: 'known', cents: i.cents })} on ${dayLabel(plan, i.on)}`).join('; ')
}

export function describePaidInstallments(list: readonly (Installment & { paid: boolean })[], plan: PlanWindow): string {
  return list
    .map((i) => `${formatAmount({ kind: 'known', cents: i.cents })} on ${dayLabel(plan, i.on)}${paidWords(i.paid)}`)
    .join('; ')
}

/** The same with a full date for every day and no day number, for a sheet that fixes no plan date. */
export function describeInstallmentDates(list: readonly Installment[]): string {
  return list.map((i) => `${formatAmount({ kind: 'known', cents: i.cents })} on ${fullDate(i.on)}`).join('; ')
}

export function describePaidInstallmentDates(list: readonly (Installment & { paid: boolean })[]): string {
  return list
    .map((i) => `${formatAmount({ kind: 'known', cents: i.cents })} on ${fullDate(i.on)}${paidWords(i.paid)}`)
    .join('; ')
}

/** The value of one request line on the return block. */
export function describeTimingRequest(block: ReturnTimingRequest, plan: PlanWindow): string {
  return [
    `Status: [${timingStatusWords[block.status]}]`,
    `Proposed: ${describeInstallments(block.proposed, plan)}`,
    `In effect: ${describePaidInstallments(block.inEffect, plan)}`,
  ].join('; ')
}

export const actionSubjectWords: Record<ActionRecord['subject'], string> = {
  assistance: 'Applying for help from an agency',
  cardBalanceReturn: 'Getting my release card balance back',
}
export const responseKindWords: Record<ResponseKind, string> = {
  approved: 'Approved, as told to me',
  notApproved: 'Not approved, as told to me',
  other: 'Another answer',
}

/** One reported fact in words: No, Yes with the date not known, or Yes with the day. A date outside the plan never reads Day N. */
export function describeFact(fact: ReportedFact, plan: PlanWindow | null): string {
  if (!fact.reported) return 'No'
  if (fact.on.kind === 'unknown') return 'Yes, date not known'
  return `Yes, ${plan === null ? fullDate(fact.on.date) : dayLabel(plan, fact.on.date)}`
}

/** The value of one action line on the return block. It takes no id and no note, so no note reaches paper through it. */
export function describeAction(action: Omit<ReturnAction, 'line'>, plan: PlanWindow | null): string {
  const parts = [
    `Started: ${describeFact(action.started, plan)}`,
    `Reported submitted: ${describeFact(action.submitted, plan)}`,
    `Evidence held: ${action.evidenceHeld ? 'Yes' : 'No'}`,
    `Verification requested: ${describeFact(action.verificationRequested, plan)}`,
    `Response: ${describeFact(action.response, plan)}`,
  ]
  if (action.responseKind !== undefined) parts.push(`Response said: ${responseKindWords[action.responseKind]}`)
  parts.push(`Issued: ${triWords[action.issued]}`, `Usable: ${triWords[action.usable]}`)
  if (action.subject === 'cardBalanceReturn') {
    parts.push(`Card access: ${cardAccessWords[action.access === 'notApplicable' ? 'unknown' : action.access]}`)
  }
  return parts.join('; ')
}

export const hardshipStatusOrder: HardshipStatus[] = [
  'drafted',
  'asked',
  'pending',
  'offered',
  'accepted',
  'confirmedEffective',
  'refused',
  'noAnswer',
]

export const hardshipStatusWords: Record<HardshipStatus, string> = {
  drafted: 'DRAFTED',
  asked: 'ASKED',
  pending: 'PENDING',
  offered: 'OFFERED',
  accepted: 'ACCEPTED',
  confirmedEffective: 'CONFIRMED',
  refused: 'REFUSED',
  noAnswer: 'NO ANSWER',
}

export const hardshipStatusMeanings: Record<HardshipStatus, string> = {
  drafted: 'I prepared the questions. Nothing has been sent.',
  asked: 'I asked the issuer.',
  pending: 'The issuer said it is considering my request.',
  offered: 'The issuer named terms.',
  accepted: 'I agreed to the terms the issuer offered.',
  confirmedEffective: 'The issuer confirmed the payment and its dates.',
  refused: 'The issuer said no.',
  noAnswer: 'I have stopped waiting for an answer.',
}

export const hardshipTopicWords: Record<(typeof hardshipQuestionIds)[number], string> = {
  dates: 'Dates',
  requiredPayments: 'Required payments',
  interest: 'Interest',
  fees: 'Fees',
  restrictions: 'Restrictions',
  creditReporting: 'Credit reporting',
  catchUp: 'Later catch-up terms',
  confirmation: 'Confirmation',
}

export function hardshipTag(status: HardshipStatus): string {
  return `[${hardshipStatusWords[status]}]`
}

const hardshipAmountWords = (amount: Amount): string =>
  amount.kind === 'notEntered' ? unknownAmountWord : formatAmount(amount)

/** The value of the card bill request's numbered line on the return block. */
export function describeHardshipRequest(block: ReturnHardship, plan: PlanWindow): string {
  const confirmed = block.confirmed
  const payment = confirmed === null ? 'None' : formatAmount({ kind: 'known', cents: confirmed.payment })
  const parts: string[] = [
    `Status: ${hardshipTag(block.status)}`,
    `Proposed payment: ${hardshipAmountWords(block.proposed)}`,
    `Confirmed payment, and paid or not: ${payment}${paidWords(block.paid)}`,
    `Confirmed from day: ${confirmed === null ? 'None' : dayLabel(plan, confirmed.from)}`,
    `Confirmed through day: ${confirmed === null ? 'None' : dayWords(confirmed.through, plan)}`,
    `Confirmed on: ${confirmed === null ? 'None' : dayWords(confirmed.confirmedOn, plan)}`,
  ]
  if (block.extras.length === 0) {
    parts.push('Reported fee or catch-up amount, and day: None')
  } else {
    for (const extra of block.extras) {
      parts.push(
        `Reported fee or catch-up amount, and day: ${hardshipAmountWords(extra.amount)} on ${dayWords(extra.on, plan)}`,
      )
    }
  }
  const topics = hardshipQuestionIds.filter((id) => block.unknownTerms.includes(id)).map((id) => hardshipTopicWords[id])
  parts.push(`Questions still unanswered: ${topics.length === 0 ? 'None' : topics.join(', ')}`)
  return parts.join('; ')
}
