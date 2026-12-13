// src/packages/domain/types.ts

/** Integer cents. Never a float. Inputs are 0 to MAX_CENTS. Results may be negative. */
export type Cents = number
export const MAX_CENTS = 99_999_999

/** A local calendar date written 'YYYY-MM-DD'. No time and no time zone. */
export type LocalDate = string
export type DateValue = { kind: 'known'; date: LocalDate } | { kind: 'unknown' }

/** Zero is a known amount. The other three kinds have no number and are never read as zero.
 *  notApplicable is legal only as the card amount, where it means "No card". */
export type Amount =
  | { kind: 'known'; cents: Cents }
  | { kind: 'unknown' }
  | { kind: 'notEntered' }
  | { kind: 'notApplicable' }

export type PlanWindow = { start: LocalDate; lengthDays: number }

export type CardAccess = 'available' | 'unavailable' | 'unknown'
/** amount.kind 'notApplicable' is "No card". Access is then stored as 'unknown' and ignored. */
export type CardFunds = { amount: Amount; access: CardAccess }

/** One bank account the person typed. The amount is known or unknown, never notEntered or notApplicable.
 *  `counted` is the person's choice to count the money toward the plan. */
export type BankAccount = { amount: Amount; counted: boolean }
/** The accounts that exist. A missing account is an absent key, never null and never undefined. */
export type BankFunds = { checking?: BankAccount; savings?: BankAccount }

/** time is printed and never used in arithmetic. `bank` is absent when neither account exists. */
export type MoneySnapshot = {
  asOf: LocalDate
  time: string | null
  cash: Amount
  card: CardFunds
  bank?: BankFunds
}

export type CostId = string // 'c' + number, for example 'c1'
export type WithdrawalId = string // 'w' + number
export type ActionId = string // 'a' + number

export type Once = { kind: 'once'; on: DateValue } // on unknown means "no date"
export type DailyLast = { kind: 'date'; date: LocalDate } | { kind: 'planEnd' }
export type Daily = { kind: 'daily'; first: LocalDate; last: DailyLast }
/** Due every 7 days from `first`. `last` is the last due date allowed; absent when the cost goes on. */
export type Weekly = { kind: 'weekly'; first: LocalDate; last?: LocalDate }
/** Due on `dayOfMonth` of each month from `first`, and on the month's last day in a month too short for it.
 *  `dayOfMonth` is the day of `first`. `last` is the last due date allowed; the key is absent when the cost goes on. */
export type Monthly = { kind: 'monthly'; dayOfMonth: number; first: LocalDate; last?: LocalDate }
export type Schedule = Once | Daily | Weekly | Monthly

/** 'bank' is "Bank only": paid from the bank pocket. 'otherOrBank' is "Needs a bank or another way" and stays unresolved. */
export type PermittedMethod = 'cash' | 'card' | 'either' | 'bank' | 'otherOrBank' | 'unknown'
export type AssignedPocket = 'cash' | 'card' | 'bank' | 'unassigned'
export type CostKind =
  | 'everyday'
  | 'voluntaryHousehold'
  | 'currentCardMinimum'
  | 'otherBill'
  | 'oldDormant'
  | 'collector'
  | 'courtOrdered'
  | 'uncertain'
export type IssuerRelation = 'original' | 'other' | 'unknown' | 'notApplicable'

/** An occurrence that was due before the count and is still owed. `date` names the occurrence.
 *  `on` is the day it counts, on or after the count's day. */
export type StillOwed = { date: LocalDate; on: LocalDate }

export type DatedCost = {
  id: CostId
  label: string
  amount: Amount
  schedule: Schedule
  permitted: PermittedMethod
  assigned: AssignedPocket
  kind: CostKind
  issuer: IssuerRelation
  /** The occurrence dates the person marked paid. Sorted, no repeats. */
  paid: LocalDate[]
  /** Sorted by date, one entry for each date. The key is absent when the list is empty. */
  stillOwed?: StillOwed[]
}

/** cashReceived is always known. reflected true means a snapshot already includes it. */
export type Withdrawal = {
  id: WithdrawalId
  on: LocalDate
  cashReceived: Cents
  fee: Amount
  reflected: boolean
}

export type PayMethod = 'cash' | 'check' | 'directDeposit' | 'payCard' | 'other' | 'unknown'
export type Tri = 'yes' | 'no' | 'unknown'
/** What kind of income it is. A stored income with no `source` key is Pay from a job. */
export type IncomeSource = 'job' | 'socialSecurity' | 'unemployment' | 'other'
/** How often it is paid. A stored income with no `repeats` key is paid just once. */
export type PayRepeat = 'once' | 'weekly' | 'everyTwoWeeks' | 'monthly'
/** The most expected incomes a session keeps: `income` and up to five in `moreIncome`. */
export const MAX_INCOMES = 6
/** Expected pay. It reaches ForecastInput only as the counted payments of `countedPayments` (known amount, cash or a
 *  direct deposit into a counted bank account); the income record itself does not. `expectedOn` is the first pay day of an income
 *  that repeats, and `usableOn` the day its first payment can be used. `source` is absent for Pay from a job and
 *  `repeats` is absent for just once: `apply` never stores either default, so an income of today keeps its five keys. */
export type IncomeExpectation = {
  amount: Amount
  expectedOn: DateValue
  usableOn: DateValue
  method: PayMethod
  confirmed: Tri
  source?: IncomeSource
  repeats?: PayRepeat
}

export type Installment = { on: LocalDate; cents: Cents }

export type TimingStatus = 'drafted' | 'asked' | 'refused' | 'noAnswer' | 'agreedInFull' | 'agreedInPart'
/** One per cost. proposed and agreedInPart hold one installment for a full move, or two
 *  with the first on the original date. Each list totals original.cents.
 *  agreedInPart is kept when the status moves away from 'agreedInPart' and back.
 *  Ticket 16 owns the commands and rules. */
export type TimingRequest = {
  costId: CostId
  original: Installment
  proposed: Installment[]
  agreedInPart: Installment[] | null
  status: TimingStatus
}

export type HardshipStatus =
  | 'drafted'
  | 'asked'
  | 'pending'
  | 'offered'
  | 'accepted'
  | 'confirmedEffective'
  | 'refused'
  | 'noAnswer'
export type HardshipQuestionId = string // an id from the fixed worksheet questions, set in ticket 19
export type ReportedExtra = { amount: Amount; on: DateValue }
/** The payment and the from date are always known. through may be unknown. */
export type ConfirmedHardship = {
  confirmedOn: DateValue
  from: LocalDate
  through: DateValue
  payment: Cents
}
/** What a person reports about a hardship request. The status is set by its own command. */
export type HardshipTermsInput = {
  proposed: Amount
  unknownTerms: HardshipQuestionId[]
  reportedExtras: ReportedExtra[]
  confirmed: ConfirmedHardship | null
}

/** One per session. The original minimum is the cost's own amount.
 *  confirmed is kept when the status moves away from 'confirmedEffective' and back.
 *  The status 'confirmedEffective' needs confirmed to be set. Ticket 18 owns the commands and rules. */
export type HardshipRequest = {
  costId: CostId
  proposed: Amount
  unknownTerms: HardshipQuestionId[]
  reportedExtras: ReportedExtra[]
  confirmed: ConfirmedHardship | null
  status: HardshipStatus
}

export type ReportedFact = { reported: boolean; on: DateValue }
export const MAX_ACTIONS = 6
export const MAX_NOTE_LENGTH = 200
/** What the person reports the answer said. Absent means not written down. */
export type ResponseKind = 'approved' | 'notApproved' | 'other'
/** Seven independent facts. None changes another and none changes a balance.
 *  It is not part of ForecastInput. Ticket 22 owns the commands and may add optional fields. */
export type ActionRecord = {
  id: ActionId
  subject: 'assistance' | 'cardBalanceReturn'
  routeId: string | null // a content record id, held as a plain string
  channel: string | null // a channel id from that record
  started: ReportedFact
  submitted: ReportedFact
  evidenceHeld: boolean
  verificationRequested: ReportedFact
  response: ReportedFact
  /** Only when response.reported is true. The key is absent otherwise. */
  responseKind?: ResponseKind
  issued: Tri
  usable: Tri
  access: CardAccess | 'notApplicable'
  note: string | null // printed only when selected, never re-entered
}
export type ActionInput = Omit<ActionRecord, 'id'>

export type ExampleId = 'dana' | 'john' | 'renee' | 'alma' | 'tomas' | 'wendell' | 'noor' | 'lena' | 'gus' | 'payday'

export type Session = {
  fictional: ExampleId | null
  plan: PlanWindow | null
  dayOneLocked: boolean
  /** True when the plan length came from "I'm not sure" on Enter: a 14 day plan whose calendar runs to the first short
   *  day. It is memory only and is carried by every command except `setPlan`, which sets it, `extendPlan`, `loadExample`
   *  and `clear`, which end it. Paper does not carry it, so a session rebuilt from paper has it false. */
  planLengthUnsure: boolean
  snapshot: MoneySnapshot | null
  costs: DatedCost[]
  withdrawals: Withdrawal[]
  /** The first expected income, or null when there is none. */
  income: IncomeExpectation | null
  /** The second and later expected incomes, in the order entered. The key is absent when there are none, and always
   *  absent when `income` is null. `incomesOf` gives the whole list. */
  moreIncome?: IncomeExpectation[]
  timingRequests: TimingRequest[]
  hardshipRequest: HardshipRequest | null
  actionRecords: ActionRecord[]
  /** The number the next created id uses. Starts at 1 and rises by 1 with each created record. */
  nextId: number
}

// ----- commands -----

export type SnapshotInput = { time: string | null; cash: Amount; card: CardFunds; bank?: BankFunds }
export type CostInput = {
  label: string
  amount: Amount
  schedule: Schedule
  permitted: PermittedMethod
  assigned: AssignedPocket
  kind: CostKind
  issuer: IssuerRelation
}
export type WithdrawalInput = { on: LocalDate; cashReceived: Cents; fee: Amount; reflected: boolean | null }

/** The card on a new count. access null means the person did not answer, and is stored as 'unknown'. */
export type UpdateCardInput = { amount: Amount; access: CardAccess | null }
export type UpdateSnapshotInput = { time: string | null; cash: Amount; card: UpdateCardInput; bank?: BankFunds }
export type PastAnswer =
  | { kind: 'paid' }
  | { kind: 'stillOwed'; on: LocalDate | null } // null means the day of the count
  | { kind: 'drop' }
export type PastAnswerInput = { costId: CostId; date: LocalDate; answer: PastAnswer }
export type WithdrawalAnswer = { id: WithdrawalId; reflected: boolean }

export type Command =
  | { type: 'setPlan'; start: LocalDate; lengthDays: number; unsure?: boolean }
  | { type: 'lockDayOne' }
  | { type: 'setSnapshot'; snapshot: SnapshotInput }
  | { type: 'replaceSnapshot'; asOf: LocalDate; snapshot: SnapshotInput } // built in ticket 05
  | { type: 'addCost'; cost: CostInput }
  | { type: 'editCost'; id: CostId; cost: CostInput }
  | { type: 'removeCost'; id: CostId }
  | { type: 'assignCost'; id: CostId; assigned: AssignedPocket } // built in ticket 04
  | { type: 'markPaid'; costId: CostId; on: LocalDate }
  | { type: 'unmarkPaid'; costId: CostId; on: LocalDate }
  | { type: 'addWithdrawal'; withdrawal: WithdrawalInput } // built in ticket 05
  | { type: 'editWithdrawal'; id: WithdrawalId; withdrawal: WithdrawalInput } // built in ticket 05
  | { type: 'removeWithdrawal'; id: WithdrawalId } // built in ticket 05
  | { type: 'setWithdrawalReflected'; id: WithdrawalId; reflected: boolean }
  | {
      type: 'recordPayReceipt'
      incomeIndex: number
      receivedCents: Cents
      pocket: 'cash' | 'checking' | 'savings'
      alreadyIncluded: boolean
      keepRemaining: boolean
      remainingUsableOn?: LocalDate | null
    } // built in ticket 05
  | { type: 'addTimingRequest'; costId: CostId; proposed: Installment[] }
  | { type: 'editTimingRequest'; costId: CostId; proposed: Installment[] }
  | { type: 'setTimingStatus'; costId: CostId; status: TimingStatus }
  | { type: 'setTimingAgreedInPart'; costId: CostId; agreed: Installment[] }
  | { type: 'removeTimingRequest'; costId: CostId }
  | { type: 'addHardshipRequest'; costId: CostId; terms: HardshipTermsInput }
  | { type: 'editHardshipRequest'; terms: HardshipTermsInput }
  | { type: 'setHardshipStatus'; status: HardshipStatus }
  | { type: 'removeHardshipRequest' }
  /** The list of expected incomes becomes this one income. */
  | { type: 'setIncome'; income: IncomeExpectation }
  /** The list of expected incomes becomes this list, in order, or nothing is stored. */
  | { type: 'setIncomes'; incomes: IncomeExpectation[] }
  | { type: 'clearIncome' }
  | { type: 'addAction'; action: ActionInput }
  | { type: 'editAction'; id: ActionId; action: ActionInput }
  | { type: 'removeAction'; id: ActionId }
  | {
      type: 'updateFromToday'
      asOf: LocalDate
      snapshot: UpdateSnapshotInput
      withdrawals: WithdrawalAnswer[]
      past: PastAnswerInput[]
    }
  | { type: 'answerPast'; costId: CostId; date: LocalDate; answer: PastAnswer }
  | { type: 'extendPlan'; lengthDays: number }
  | { type: 'loadExample'; example: ExampleId }
  /** Puts the example's mark on the session and changes nothing else: a person rebuilt from an example's code is shown as the
   *  example is, on the screen and on paper (ticket 61, stage 3a, D1). `clear` ends it, as it ends a loaded example's. */
  | { type: 'markFictional'; example: ExampleId }
  | { type: 'clear' }

export type FieldName =
  | 'start'
  | 'asOf'
  | 'time'
  | 'cash'
  | 'card'
  | 'bank'
  | 'amount'
  | 'on'
  | 'first'
  | 'last'
  | 'fee'
  | 'cashReceived'
  | 'expectedOn'
  | 'usableOn'
  | 'started'
  | 'submitted'
  | 'verificationRequested'
  | 'response'
  | 'proposed'
  | 'payment'
  | 'from'
  | 'through'
  | 'confirmedOn'

export type Rejection =
  | { kind: 'noPlan' }
  | { kind: 'noSnapshot' }
  | { kind: 'dateInvalid'; field: FieldName }
  | { kind: 'amountInvalid'; field: FieldName }
  | { kind: 'notApplicableNotAllowed'; field: FieldName }
  | { kind: 'timeTooLong' }
  | { kind: 'dayOneLocked' }
  | { kind: 'planStartInUse' }
  | { kind: 'planLengthInUse' }
  | { kind: 'planLengthOutOfRange' }
  | { kind: 'labelEmpty' }
  | { kind: 'labelTooLong' }
  | { kind: 'dateBeforePlanStart' }
  | { kind: 'dayOutsidePlan'; field: FieldName }
  | { kind: 'rangeReversed' }
  | { kind: 'assignmentNotPermitted' }
  | { kind: 'issuerNotPermitted' }
  | { kind: 'unknownCost' }
  | { kind: 'notAnOccurrence' }
  | { kind: 'unknownWithdrawal' } // used from ticket 05
  | { kind: 'asOfOutsidePlan' } // used from ticket 05
  | { kind: 'asOfBeforePrevious' } // used from ticket 05
  | { kind: 'withdrawalAfterPlanEnd' } // used from ticket 05
  | { kind: 'withdrawalNoCard' } // used from ticket 05
  | { kind: 'withdrawalCardNotUsable' } // used from ticket 05
  | { kind: 'reflectedNotAnswered' } // used from ticket 05
  | { kind: 'reflectedFixedByDate' } // used from ticket 05
  | { kind: 'timingKindNotAllowed' }
  | { kind: 'timingCostDaily' }
  | { kind: 'timingCostMonthly' }
  | { kind: 'timingAmountUnknown' }
  | { kind: 'timingDateUnknown' }
  | { kind: 'timingRequestExists' }
  | { kind: 'unknownTimingRequest' }
  | { kind: 'timingInstallmentShape' }
  | { kind: 'timingLaterNotAfter' }
  | { kind: 'timingTotalMismatch' }
  | { kind: 'timingAgreedMissing' }
  | { kind: 'timingRequestAgreed' }
  | { kind: 'costHasRequest' }
  | { kind: 'hardshipRequestExists' }
  | { kind: 'noHardshipRequest' }
  | { kind: 'hardshipKindNotAllowed' }
  | { kind: 'hardshipIssuerNotAllowed' }
  | { kind: 'costHasHardshipRequest' }
  | { kind: 'hardshipTermInvalid' }
  | { kind: 'tooManyExtras' }
  | { kind: 'extraInvalid'; index: number; field: 'amount' | 'on' }
  | { kind: 'confirmationMissing' }
  | { kind: 'unknownAction' }
  | { kind: 'tooManyActions' }
  | { kind: 'actionRouteInvalid' }
  | { kind: 'actionRouteNotAllowed' }
  | { kind: 'actionAccessMismatch' }
  | { kind: 'dateWithoutReport'; field: FieldName }
  | { kind: 'responseKindWithoutResponse' }
  | { kind: 'noteTooLong' }
  | { kind: 'notPastOccurrence' }
  | { kind: 'stillOwedBeforeCount' }
  | { kind: 'dropNotAllowed' }
  | { kind: 'planAlreadyLong' }
  | { kind: 'answerRepeated' }
  | { kind: 'tooManyIncomes' }
  /** `item` counts from 0. `because` is the rejection `setIncome` gives that income. */
  | { kind: 'incomeInvalid'; item: number; because: Rejection }

export type ApplyResult =
  | { ok: true; session: Session; createdId: string | null }
  | { ok: false; session: Session; rejection: Rejection } // session is the same object that was passed in

// ----- forecast input -----

export type ForecastSnapshot = { asOf: LocalDate; cash: Amount; card: CardFunds; bank?: BankFunds }
export type EffectiveInstallments = { costId: CostId; installments: Installment[] }
export type ConfirmedTerms = {
  costId: CostId
  from: LocalDate
  through: DateValue
  payment: Cents
  extras: ReportedExtra[]
}
/** One expected payment the plan counts: its known amount, on the day it can be used. A cash payment goes into the cash
 *  pocket and a direct deposit into the bank pocket; pay that has no such pocket is not here. */
export type CountedPay = { on: LocalDate; cents: Cents; pocket: 'cash' | 'bank' }
/** Plain data. It holds the payments that count and no other income record, and no action record, by design. The key is
 *  absent when nothing counts. */
export type ForecastInput = {
  pay?: CountedPay[]
  window: PlanWindow
  snapshot: ForecastSnapshot
  costs: DatedCost[]
  withdrawals: Withdrawal[]
  effectiveInstallments: EffectiveInstallments[]
  confirmedTerms: ConfirmedTerms[]
}

// ----- forecast result -----

export type Missing =
  | { reason: 'cashAmountMissing' }
  | { reason: 'cardAmountMissing' }
  | { reason: 'cardAccessUnavailable' }
  | { reason: 'cardAccessUnconfirmed' }
  | { reason: 'bankAmountMissing'; account: 'checking' | 'savings' }
  | { reason: 'costAmountMissing'; costId: CostId }
  | { reason: 'costDateMissing'; costId: CostId }
  | { reason: 'costUnassigned'; costId: CostId } // pocket ledgers only
  | { reason: 'methodUnresolved'; costId: CostId } // combined ledger only
  | { reason: 'confirmedEndUnknown'; costId: CostId }
  | { reason: 'extraMissing'; costId: CostId }
  | { reason: 'feeMissing'; withdrawalId: WithdrawalId }
  | { reason: 'pastCostUnanswered'; costId: CostId }

/** complete: a figure that leaves nothing out.
 *  partial: a figure with a non-empty list of what it leaves out or cannot place.
 *  unavailable: no figure, with a non-empty list of why.
 *  none: the card ledger when there is no card. A bank ledger with no counted account has no entry at all. */
export type Projected =
  | { kind: 'complete'; cents: Cents }
  | { kind: 'partial'; cents: Cents; missing: Missing[] }
  | { kind: 'unavailable'; missing: Missing[] }
  | { kind: 'none' }

/** `bank` is present only on a forecast that has a counted bank account. */
export type DayBalances = {
  day: number
  date: LocalDate
  cash: Projected
  card: Projected
  combined: Projected
  bank?: Projected
}
export type ShortDay = { day: number; date: LocalDate; cents: Cents } // cents is below zero
export type PocketShortfall = { pocket: 'cash' | 'card' | 'bank'; day: number; date: LocalDate; cents: Cents }
export type UnresolvedWhy = 'unassigned' | 'needsBankOrOther' | 'methodUnknown' | 'cardNotUsable' | 'bankNotCounted'
export type UnresolvedCost = { costId: CostId; why: UnresolvedWhy }
export type UnscheduledCost = { costId: CostId; amount: Amount }
export type OwedLater = { costId: CostId; on: LocalDate; amount: Amount }

export type ForecastResult = {
  window: { start: LocalDate; end: LocalDate; lengthDays: number }
  /** The plan day of the snapshot's as-of date. */
  asOfDay: number
  /** End-of-day balances, one entry per day from asOfDay to lengthDays, in order. */
  days: DayBalances[]
  /** The combined starting balance before any cost or withdrawal. */
  usableTotal: Projected
  /** The combined balance on the last plan day. */
  endBalance: Projected
  /** How far below zero endBalance is, as a positive number. 0 when it is zero or above. null when it has no figure. */
  gapCents: Cents | null
  /** The first day whose combined figure is below zero, or null. */
  firstShortDay: ShortDay | null
  /** The earliest day on which the cash, card or bank figure is below zero, or null. Cash wins a tie, then card. */
  pocketShortfall: PocketShortfall | null
  unresolved: UnresolvedCost[]
  unscheduled: UnscheduledCost[]
  owedLater: OwedLater[]
  /** Withdrawals that should apply and cannot, because there is no usable card. Filled from ticket 05. */
  withdrawalsNotApplied: WithdrawalId[]
}

// ----- formatter output -----

export type MoneyText = { figure: string; lines: string[] }
