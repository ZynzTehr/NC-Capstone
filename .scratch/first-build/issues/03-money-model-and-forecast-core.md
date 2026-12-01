# 03: Money model and forecast core

**What to build:** The money engine that every later screen and sheet reads. A person never opens this ticket's work directly. They meet it when the site shows cash and card as separate pockets, a day-by-day balance for each, the usable total, the first short day and the gap at the plan end. This ticket writes every domain type, the in-memory session and its commands, the forecast for inputs whose amounts and dates are known, the money formatters, and the Dana and Renee fixtures as data. Every figure in the PRD's two fixture tables comes out of `forecast` in a unit test. Tickets 04 and 05 add unknown values, the remaining payment methods, card access, withdrawal commands, later snapshots and the return values.

**Blocked by:** 01

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** 5a91f2d85c6055d58d2ee767113ac96aeabb8544

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Revised Plan; Module layout (the frozen contracts); Domain model; Forecast rules; Requests (only for the shape of the request types); Session and updates; Action records (only for the shape of the record); Testing Decisions; Open Points rows on Dana's pockets, the two lines beneath the headline, and the fixture start date. PRD: FR02, FR03, FR06, AC3, AC5, AC7, the Dana and Renee fixture tables, the Build plan record table. `CONTEXT.md`: Domain terms, Key decisions. `DESIGN.md`: Words, States (Partial, Unresolved). `docs/stack.md`: Unit tests row. `.agents/rules/product-invariants.md`: 1, 2, 3, 4, 9. Review round 2: F100 (first half), F105, F108, F109, F116.

- [x] The files under Target files exist, and nothing in `src/packages/domain/` imports from outside that folder: no React, no `content`, no `sheets`, no Node API, no browser API. The one exception is that a test file may read and set `process.env`, as row E19 does. A domain file that is not a test file may not.
- [x] `src/packages/domain/types.ts` matches the Types section exactly: every name, field and meaning.
- [x] `apply`, `toForecastInput`, `forecast`, `planWindow`, the date helpers, `formatMoney` and `formatAmount` have the signatures in the Functions section and follow the rules written under them.
- [x] `src/packages/domain/fixtures.ts` holds the fixture data from the Fixtures section, value for value.
- [x] The named check passes: `pnpm check` runs the unit suite `forecast-fixtures` (file `src/packages/domain/forecast-fixtures.test.ts`) and it is green.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The ticket's Done note lists the row ids each test file covers.
- [x] Every expected value in a test is a literal written in the test. No expected value is computed by calling the engine, and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] Money is integer cents everywhere outside `format-money.ts`. There is no float arithmetic on money and no amount defaults to zero.
- [x] `forecast` reads no clock, does no I/O and does not change its input. `apply` never changes the session it is given, and on a rejection it returns the same session object.
- [x] In `forecast`, only the cases listed under Cases this ticket leaves unbuilt call `unbuilt()`. In `apply`, only the six commands named under the command table do. Nothing else calls it.
- [x] The working name of the site appears in no file this ticket adds.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

All under `src/packages/domain/`. File names are lowercase with hyphens. Unit tests sit beside the code.

| File | Holds |
|---|---|
| `types.ts` | Every type in the Types section, and the constant `MAX_CENTS` |
| `dates.ts` | `isLocalDate`, `addDays`, `daysBetween`, `formatDate` |
| `plan-window.ts` | `planWindow`, `dayOf`, `dateOf`, `dayLabel` |
| `format-money.ts` | `formatMoney`, `formatAmount`, `describeMissing`, `missingGroup` |
| `session.ts` | `emptySession`, `isEmptySession` |
| `apply.ts` | `apply` |
| `to-forecast-input.ts` | `toForecastInput` |
| `forecast.ts` | `forecast` |
| `unbuilt.ts` | `unbuilt(what: string): never`, which throws `new Error('domain: not built yet: ' + what)` |
| `fixtures.ts` | The fixture data |
| `index.ts` | Re-exports everything above except `unbuilt` |
| `forecast-fixtures.test.ts` | Rows E1 to E22, and E64 |
| `format-money.test.ts` | Rows E23 to E38 |
| `apply.test.ts` | Rows E39 to E63, E49b, E65 and E66 |

`parseMoney` belongs to ticket 14 and `toReturnValues` and `fromReturnValues` to ticket 05. This ticket does not export them.

## Types

Write this file as it stands. It is the contract frozen at the end of phase 1. Later tickets may add a command, a rejection kind, an optional field or a union member. They may not rename, remove or change the meaning of anything here without the owner's word.

```ts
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

export type PlanWindow = { start: LocalDate; lengthDays: 14 | 21 }

export type CardAccess = 'available' | 'unavailable' | 'unknown'
/** amount.kind 'notApplicable' is "No card". Access is then stored as 'unknown' and ignored. */
export type CardFunds = { amount: Amount; access: CardAccess }

/** time is printed and never used in arithmetic. */
export type MoneySnapshot = { asOf: LocalDate; time: string | null; cash: Amount; card: CardFunds }

export type CostId = string        // 'c' + number, for example 'c1'
export type WithdrawalId = string  // 'w' + number
export type ActionId = string      // 'a' + number

export type Once = { kind: 'once'; on: DateValue }   // on unknown means "no date"
export type DailyLast = { kind: 'date'; date: LocalDate } | { kind: 'planEnd' }
export type Daily = { kind: 'daily'; first: LocalDate; last: DailyLast }
export type Schedule = Once | Daily

export type PermittedMethod = 'cash' | 'card' | 'either' | 'otherOrBank' | 'unknown'
export type AssignedPocket = 'cash' | 'card' | 'unassigned'
export type CostKind =
  | 'everyday' | 'voluntaryHousehold' | 'currentCardMinimum' | 'otherBill'
  | 'oldDormant' | 'collector' | 'courtOrdered' | 'uncertain'
export type IssuerRelation = 'original' | 'other' | 'unknown' | 'notApplicable'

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
/** Recorded and shown as not counted. It is not part of ForecastInput. */
export type IncomeExpectation = {
  amount: Amount
  expectedOn: DateValue
  usableOn: DateValue
  method: PayMethod
  confirmed: Tri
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
  | 'drafted' | 'asked' | 'pending' | 'offered' | 'accepted'
  | 'confirmedEffective' | 'refused' | 'noAnswer'
export type HardshipQuestionId = string   // an id from the fixed worksheet questions, set in ticket 19
export type ReportedExtra = { amount: Amount; on: DateValue }
/** The payment and the from date are always known. through may be unknown. */
export type ConfirmedHardship = {
  confirmedOn: DateValue
  from: LocalDate
  through: DateValue
  payment: Cents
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
/** Seven independent facts. None changes another and none changes a balance.
 *  It is not part of ForecastInput. Ticket 22 owns the commands and may add optional fields. */
export type ActionRecord = {
  id: ActionId
  subject: 'assistance' | 'cardBalanceReturn'
  routeId: string | null          // a content record id, held as a plain string
  channel: string | null          // a channel id from that record
  started: ReportedFact
  submitted: ReportedFact
  evidenceHeld: boolean
  verificationRequested: ReportedFact
  response: ReportedFact
  issued: Tri
  usable: Tri
  access: CardAccess | 'notApplicable'
  note: string | null             // printed only when selected, never re-entered
}

export type ExampleId = 'dana' | 'renee'

export type Session = {
  fictional: ExampleId | null
  plan: PlanWindow | null
  dayOneLocked: boolean
  snapshot: MoneySnapshot | null
  costs: DatedCost[]
  withdrawals: Withdrawal[]
  income: IncomeExpectation | null
  timingRequests: TimingRequest[]
  hardshipRequest: HardshipRequest | null
  actionRecords: ActionRecord[]
  /** The number the next created id uses. Starts at 1 and rises by 1 with each created record. */
  nextId: number
}

// ----- commands -----

export type SnapshotInput = { time: string | null; cash: Amount; card: CardFunds }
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

export type Command =
  | { type: 'setPlan'; start: LocalDate; lengthDays: 14 | 21 }
  | { type: 'lockDayOne' }
  | { type: 'setSnapshot'; snapshot: SnapshotInput }
  | { type: 'replaceSnapshot'; asOf: LocalDate; snapshot: SnapshotInput }          // built in ticket 05
  | { type: 'addCost'; cost: CostInput }
  | { type: 'editCost'; id: CostId; cost: CostInput }
  | { type: 'removeCost'; id: CostId }
  | { type: 'assignCost'; id: CostId; assigned: AssignedPocket }                   // built in ticket 04
  | { type: 'markPaid'; costId: CostId; on: LocalDate }
  | { type: 'unmarkPaid'; costId: CostId; on: LocalDate }
  | { type: 'addWithdrawal'; withdrawal: WithdrawalInput }                          // built in ticket 05
  | { type: 'editWithdrawal'; id: WithdrawalId; withdrawal: WithdrawalInput }       // built in ticket 05
  | { type: 'removeWithdrawal'; id: WithdrawalId }                                  // built in ticket 05
  | { type: 'setWithdrawalReflected'; id: WithdrawalId; reflected: boolean }        // built in ticket 05
  | { type: 'setIncome'; income: IncomeExpectation }
  | { type: 'clearIncome' }
  | { type: 'loadExample'; example: ExampleId }
  | { type: 'clear' }

export type FieldName =
  | 'start' | 'asOf' | 'time' | 'cash' | 'card' | 'amount' | 'on' | 'first' | 'last'
  | 'fee' | 'cashReceived' | 'expectedOn' | 'usableOn'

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
  | { kind: 'labelEmpty' }
  | { kind: 'labelTooLong' }
  | { kind: 'dateBeforePlanStart' }
  | { kind: 'dayOutsidePlan'; field: FieldName }
  | { kind: 'rangeReversed' }
  | { kind: 'assignmentNotPermitted' }
  | { kind: 'issuerNotPermitted' }
  | { kind: 'unknownCost' }
  | { kind: 'notAnOccurrence' }
  | { kind: 'unknownWithdrawal' }            // used from ticket 05
  | { kind: 'asOfOutsidePlan' }              // used from ticket 05
  | { kind: 'asOfBeforePrevious' }           // used from ticket 05
  | { kind: 'withdrawalAfterPlanEnd' }       // used from ticket 05
  | { kind: 'withdrawalNoCard' }             // used from ticket 05
  | { kind: 'withdrawalCardNotUsable' }      // used from ticket 05
  | { kind: 'reflectedNotAnswered' }         // used from ticket 05
  | { kind: 'reflectedFixedByDate' }         // used from ticket 05

export type ApplyResult =
  | { ok: true; session: Session; createdId: string | null }
  | { ok: false; session: Session; rejection: Rejection }   // session is the same object that was passed in

// ----- forecast input -----

export type ForecastSnapshot = { asOf: LocalDate; cash: Amount; card: CardFunds }
export type EffectiveInstallments = { costId: CostId; installments: Installment[] }
export type ConfirmedTerms = {
  costId: CostId
  from: LocalDate
  through: DateValue
  payment: Cents
  extras: ReportedExtra[]
}
/** Plain data. It has no income expectation and no action record, by design. */
export type ForecastInput = {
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
  | { reason: 'costAmountMissing'; costId: CostId }
  | { reason: 'costDateMissing'; costId: CostId }
  | { reason: 'costUnassigned'; costId: CostId }          // pocket ledgers only
  | { reason: 'methodUnresolved'; costId: CostId }        // combined ledger only
  | { reason: 'confirmedEndUnknown'; costId: CostId }
  | { reason: 'feeMissing'; withdrawalId: WithdrawalId }

/** complete: a figure that leaves nothing out.
 *  partial: a figure with a non-empty list of what it leaves out or cannot place.
 *  unavailable: no figure, with a non-empty list of why.
 *  none: the card ledger when there is no card. */
export type Projected =
  | { kind: 'complete'; cents: Cents }
  | { kind: 'partial'; cents: Cents; missing: Missing[] }
  | { kind: 'unavailable'; missing: Missing[] }
  | { kind: 'none' }

export type DayBalances = { day: number; date: LocalDate; cash: Projected; card: Projected; combined: Projected }
export type ShortDay = { day: number; date: LocalDate; cents: Cents }   // cents is below zero
export type PocketShortfall = { pocket: 'cash' | 'card'; day: number; date: LocalDate; cents: Cents }
export type UnresolvedWhy = 'unassigned' | 'needsBankOrOther' | 'methodUnknown' | 'cardNotUsable'
export type UnresolvedCost = { costId: CostId; why: UnresolvedWhy }
export type UnscheduledCost = { costId: CostId; amount: Amount }
export type OwedLater = { costId: CostId; on: LocalDate; amount: Amount }

export type ForecastResult = {
  window: { start: LocalDate; end: LocalDate; lengthDays: 14 | 21 }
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
  /** The earliest day on which the cash or card figure is below zero, or null. Cash wins a tie. */
  pocketShortfall: PocketShortfall | null
  unresolved: UnresolvedCost[]
  unscheduled: UnscheduledCost[]
  owedLater: OwedLater[]
  /** Withdrawals that should apply and cannot, because there is no usable card. Filled from ticket 05. */
  withdrawalsNotApplied: WithdrawalId[]
}

// ----- formatter output -----

export type MoneyText = { figure: string; lines: string[] }
```

## Functions

```ts
// dates.ts
export function isLocalDate(value: string): boolean
export function addDays(date: LocalDate, days: number): LocalDate
export function daysBetween(from: LocalDate, to: LocalDate): number      // to minus from, in whole days
export function formatDate(date: LocalDate): string                      // 'Sat Dec 5'

// plan-window.ts
export function planWindow(plan: PlanWindow): {
  start: LocalDate; end: LocalDate; lengthDays: 14 | 21
  days: { day: number; date: LocalDate }[]
}
export function dayOf(plan: PlanWindow, date: LocalDate): number | null  // 1 to lengthDays, or null outside the plan
export function dateOf(plan: PlanWindow, day: number): LocalDate
export function dayLabel(plan: PlanWindow, date: LocalDate): string

// session.ts
export const emptySession: Session
export function isEmptySession(session: Session): boolean

// apply.ts
export function apply(session: Session, command: Command): ApplyResult

// to-forecast-input.ts
export function toForecastInput(session: Session): ForecastInput | null

// forecast.ts
export function forecast(input: ForecastInput): ForecastResult

// format-money.ts
export function formatMoney(value: Projected, labelOf: (costId: CostId) => string): MoneyText
export function formatAmount(amount: Amount): string
export function describeMissing(missing: Missing, labelOf: (costId: CostId) => string): string
export function missingGroup(missing: Missing): 'doesNotInclude' | 'methodUnresolved'
```

### Dates and the plan window

- `isLocalDate` is true only for four digits, a hyphen, two digits, a hyphen and two digits that name a real calendar date. `2026-02-30` is false.
- Date arithmetic uses `Date.UTC` and whole days of 86,400,000 ms. It never builds a date from local time, so a clock change cannot move a day.
- `planWindow` returns `end` as `addDays(start, lengthDays - 1)` and one entry per day, Day 1 first.
- `formatDate` returns the weekday, the month and the day number with no leading zero, from the fixed English lists `Sun Mon Tue Wed Thu Fri Sat` and `Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec`. It does not use `Intl` or `toLocaleDateString`.
- `dayLabel` returns `Day 5, Sat Dec 5` for a date inside the plan. For a date outside the plan it returns the date with its year: `Tue Dec 15, 2026`.

### Session

- `emptySession` is `{ fictional: null, plan: null, dayOneLocked: false, snapshot: null, costs: [], withdrawals: [], income: null, timingRequests: [], hardshipRequest: null, actionRecords: [], nextId: 1 }`.
- `isEmptySession` is true when `fictional`, `plan`, `snapshot`, `income` and `hardshipRequest` are null and the four lists are empty. It ignores `nextId` and `dayOneLocked`. "Work in memory" in the spec means a session for which this returns false. A loaded example is work in memory.

### apply

`apply` returns a new session and never changes the one it is given. On a rejection it returns `{ ok: false, session, rejection }` with the same session object. Checks run in the order written, and the first one that fails is the rejection. `createdId` is the new id for `addCost` and `addWithdrawal`, and null for every other command.

Shared checks:

- An amount is valid when its kind is `unknown` or `notEntered`, or its kind is `known` with integer cents from 0 to `MAX_CENTS`. A known amount that fails gives `amountInvalid` with the field.
- `notApplicable` is allowed only as `snapshot.card.amount`. Anywhere else it gives `notApplicableNotAllowed` with the field. It is checked before `amountInvalid`.
- A date that fails `isLocalDate` gives `dateInvalid` with the field.
- A time is trimmed. Empty becomes null. Longer than 20 characters gives `timeTooLong`.

Commands this ticket builds:

| Command | Checks, in order | Effect |
|---|---|---|
| `setPlan` | 1. `start` fails `isLocalDate`: `dateInvalid` with field `start`. 2. `dayOneLocked` is true: `dayOneLocked`. 3. There is no plan or the start differs from the current plan's start, and a once cost has a known date before `start`: `dateBeforePlanStart`. 4. A plan exists, the start differs from its start, and the session has a cost, a withdrawal, a timing request, or a snapshot whose `asOf` is not the current start: `planStartInUse`. 5. The current length is 21, the new length is 14, and a daily cost has `first` or a fixed `last` after the new end, or a withdrawal is dated after the new end, or the snapshot's `asOf` is after the new end: `planLengthInUse` | Sets `plan`. When the start changed and a snapshot exists, its `asOf` becomes the new `start`. A change of length alone leaves `asOf` as it is, so a later count is never moved back to Day 1 |
| `lockDayOne` | No plan: `noPlan` | Sets `dayOneLocked` to true. Sending it again changes nothing |
| `setSnapshot` | No plan: `noPlan`. Time. Cash: not `notApplicable`, then valid. Card amount valid | Stores the snapshot. `asOf` is the existing snapshot's `asOf`, or `plan.start` when there is none. When the card amount is `notApplicable`, access is stored as `unknown` |
| `addCost` | The cost checks below | Appends the cost with id `'c' + nextId`, `paid: []`, and raises `nextId` by 1 |
| `editCost` | Unknown id: `unknownCost`. The cost checks below | Replaces the cost's fields and keeps its id. Keeps only the paid marks that are still occurrence dates |
| `removeCost` | Unknown id: `unknownCost` | Removes the cost |
| `markPaid` | Unknown id: `unknownCost`. `on` valid. `on` is not an occurrence date of the cost: `notAnOccurrence` | Adds `on` to `paid`, sorted. Marking a paid date again changes nothing |
| `unmarkPaid` | Unknown id: `unknownCost` | Removes `on` from `paid`. A date that is not marked changes nothing |
| `setIncome` | Amount: not `notApplicable`, then valid. `expectedOn` and `usableOn` valid when known | Stores the expectation |
| `clearIncome` | None | Sets `income` to null |
| `loadExample` | None | Returns a deep copy of `danaExampleSession` or `reneeExampleSession` |
| `clear` | None | Returns a session equal to `emptySession` |

The handlers for `replaceSnapshot`, `assignCost`, `addWithdrawal`, `editWithdrawal`, `removeWithdrawal` and `setWithdrawalReflected` call `unbuilt('<command type>')` in this ticket.

Cost checks, in order:

1. The label is trimmed. Empty gives `labelEmpty`. Longer than 60 characters gives `labelTooLong`. The trimmed label is stored.
2. The amount: not `notApplicable`, then valid, with field `amount`.
3. A once schedule: a known date must be valid, field `on`. With a plan, a known date before the plan start gives `dateBeforePlanStart`. A date after the plan end is allowed. With no plan any valid date is allowed.
4. A daily schedule: no plan gives `noPlan`. `first` valid, field `first`. A fixed `last` valid, field `last`. `first` outside the plan gives `dayOutsidePlan` first. A fixed `last` outside the plan gives `dayOutsidePlan` last. A fixed `last` before `first` gives `rangeReversed`.
5. The pair of `permitted` and `assigned` follows this matrix. Ticket 04 carries its I/O rows.

| permitted | assigned sent: cash | assigned sent: card | assigned sent: unassigned |
|---|---|---|---|
| cash | stored cash | `assignmentNotPermitted` | stored cash |
| card | `assignmentNotPermitted` | stored card | stored card |
| either | stored cash | stored card | stored unassigned |
| otherOrBank | `assignmentNotPermitted` | `assignmentNotPermitted` | stored unassigned |
| unknown | `assignmentNotPermitted` | `assignmentNotPermitted` | stored unassigned |

6. The issuer: for kind `currentCardMinimum` it must be `original`, `other` or `unknown`. For every other kind it must be `notApplicable`. Otherwise `issuerNotPermitted`.

Occurrence dates of a cost, for `markPaid` and `editCost`: a once cost with a known date has that one date. A once cost with no date has none. A daily cost has every date from `first` to its last day, where `planEnd` means the plan's end date.

### toForecastInput

Returns null when the session has no plan or no snapshot. Otherwise it returns `window` as the plan, `snapshot` as the session snapshot without its time, `costs` and `withdrawals` as they are stored, and `effectiveInstallments` and `confirmedTerms` as empty lists. Tickets 16 and 18 fill those two lists. Income, action records and requests in any other status never reach the result.

### forecast

Preconditions: every date is valid, every known amount is an integer, and `snapshot.asOf` is inside the window. `apply` guarantees them. When one fails, `forecast` throws a `RangeError`.

Rules this ticket builds:

1. Let E be the window's end date and A the snapshot's as-of date. `days` runs from `dayOf(A)` to `lengthDays`. Each entry is the balance at the end of that day.
2. Occurrences of a cost. A once cost with a known date has one occurrence on that date for the cost's amount. A once cost with no date has none and is listed in `unscheduled` with its amount. A daily cost has one occurrence a day from `first` to its last day, where `planEnd` means E and a fixed last day after E is cut at E.
3. When `effectiveInstallments` has an entry for a once cost, its installments replace that cost's occurrence: one occurrence per installment, on the installment's date, for a known amount of the installment's cents.
4. When `confirmedTerms` has an entry for a cost, each of that cost's occurrences dated on or after `from`, and on or before `through`, has its amount replaced by the known `payment`. Other occurrences keep their amount. The original amount is never applied in addition.
5. Each occurrence is then placed. If its date is in the cost's `paid` list, it is dropped. If its date is before A, it is dropped: past spending is never subtracted again. If its date is after E, it is listed in `owedLater` with its date and amount and is not applied. Otherwise it applies on its day. Ticket 26 adds the question about an unpaid one-time cost dated before A. That is an addition and needs no stop.
6. Starting balances. Cash starts at the cash cents. With no card, which is a card amount of `notApplicable`, the card ledger is `{ kind: 'none' }` on every day and combined starts at the cash cents. With a known card amount and access `available`, card starts at the card cents and combined at cash plus card. `usableTotal` is the combined starting balance.
7. Withdrawals. A withdrawal with `reflected` true, or dated before A, or dated after E, is ignored. Any other withdrawal applies on its day, before that day's costs: cash rises by `cashReceived`, card falls by `cashReceived` plus the fee, and combined falls by the fee. Only the fee is lost.
8. An occurrence assigned to cash lowers cash and combined by its amount. An occurrence assigned to card, with a usable card, lowers card and combined.
9. An occurrence of a cost that permits either pocket and is unassigned lowers combined only, and combined stays complete. From the day of that cost's first applying occurrence on, the cash ledger is partial with `{ reason: 'costUnassigned', costId }`, and so is the card ledger unless it is `none`. The cost is listed in `unresolved` with why `unassigned`.
10. A ledger with an empty missing list is `complete`. With entries it is `partial`. A missing entry stays for every later day and appears once. The engine never splits a cost across pockets.
11. `endBalance` is the last day's combined figure. `gapCents` is 0 when its cents are zero or above, the cents with the sign removed when they are below zero, and null when it has no figure.
12. `firstShortDay` is the first day whose combined figure is below zero. `pocketShortfall` is the earliest day on which the cash or card figure is below zero. When both fall on the same day, cash is reported.
13. Order of lists. A `missing` list is ordered: `cashAmountMissing`, `cardAmountMissing`, `cardAccessUnavailable`, `cardAccessUnconfirmed`, then the cost entries by the cost's place in `input.costs` and, within one cost, in the order `costAmountMissing`, `costDateMissing`, `costUnassigned`, `methodUnresolved`, `confirmedEndUnknown`, then `feeMissing` by the withdrawal's place in `input.withdrawals`. `unresolved`, `unscheduled` and `owedLater` are ordered by the cost's place in `input.costs`, then by date.
14. A cost is listed in `unresolved` only when it has an applying occurrence, is unscheduled, or has an `owedLater` entry.

### Cases this ticket leaves unbuilt

`forecast` calls `unbuilt()` when the input has any of these. Tickets 04, 05 and 18 carry the rules, remove the call for their cases, and add the tests.

| Case | Built in |
|---|---|
| Cash that is not a known amount | 04 |
| A card amount of `unknown` or `notEntered` | 04 |
| A card whose access is not `available` | 04 |
| A cost whose amount is not known | 04 |
| A once cost with no date | 04 |
| A cost whose `permitted` is `otherOrBank` or `unknown` | 04 |
| A cost assigned to card when there is no card | 04 |
| A withdrawal that would apply and has a fee that is not known | 04 |
| A withdrawal that would apply when there is no card or card access is not `available` | 05 |
| Confirmed terms with an unknown `through` or a non-empty `extras` list | 18 |

## Money format rules

`formatAmount(amount)` prints a plain amount:

- Known: a dollar sign, the whole dollars with a comma between each group of three digits, and cents only when they are not zero, always as two digits. `$33`, `$1,250`, `$731.19`, `$0`, `$0.50`, `$12.05`.
- `unknown` prints `I don't know`. `notEntered` prints `not entered`. `notApplicable` prints `No card`.

`formatMoney(value, labelOf)` prints a `Projected` and returns the figure and its lines:

- A figure at or above zero prints as `formatAmount` prints a known amount.
- A figure below zero prints the minus sign U+2212, the amount without its sign, a space and the word `short`: `−$37 short`, `−$1,250 short`, `−$0.50 short`. It never prints a hyphen as the minus and never prints the amount in brackets.
- `complete` returns the figure and no lines.
- `partial` returns the figure and one or two lines. The first, when any entry is in the group `doesNotInclude`, is `does not include: ` followed by those entries' descriptions joined with `; `. The second, when any entry is in the group `methodUnresolved`, is `payment method unresolved: ` followed by those descriptions joined with `; `.
- `unavailable` returns the figure `no figure yet` and the one line `missing: ` followed by the descriptions joined with `; `.
- `none` returns the figure `No card` and no lines.

`missingGroup` returns `methodUnresolved` for the reason `methodUnresolved` and `doesNotInclude` for every other reason.

`describeMissing` returns these fixed strings, where `<label>` is `labelOf(costId)`:

| Reason | Text |
|---|---|
| `cashAmountMissing` | `the cash amount` |
| `cardAmountMissing` | `the card amount` |
| `cardAccessUnavailable` | `card money, card not available` |
| `cardAccessUnconfirmed` | `card money, access not confirmed` |
| `costAmountMissing` | `<label>, amount not known` |
| `costDateMissing` | `<label>, no date` |
| `costUnassigned` | `<label>, not assigned to cash or card` |
| `methodUnresolved` | `<label>` |
| `confirmedEndUnknown` | `the end date of the confirmed payment for <label>` |
| `feeMissing` | `a withdrawal fee, amount not known` |

No function in the package takes a bare number and returns money text for a balance. A balance is printed only through `formatMoney`.

## Fixtures

Both fixtures start on Tuesday 2026-12-01, so Day N is 2026-12-N for N up to 21. Readings that bind this data:

- Dana's food and contact permit either pocket and are left unassigned. The combined figures in the PRD table are complete and the pocket ledgers are partial.
- Dana's bus and family contribution are cash only, as the PRD states.
- Renee has no card. Her essentials and her card minimum are cash only, which is this ticket's reading of the PRD's "cash-funded payment route".
- Dana's expected pay is on Day 15 with the amount, method and usable date unknown and not confirmed.
- The labels are `Food`, `Bus`, `Contact`, `Family contribution`, `Essentials` and `Credit card minimum`.

```ts
// src/packages/domain/fixtures.ts
import type { Amount, DateValue, DatedCost, ForecastInput, LocalDate, Session, Cents } from './types'

const known = (cents: Cents): Amount => ({ kind: 'known', cents })
const on = (date: LocalDate): DateValue => ({ kind: 'known', date })
const START: LocalDate = '2026-12-01'
const throughPlanEnd = (first: LocalDate) =>
  ({ kind: 'daily', first, last: { kind: 'planEnd' } }) as const

const food: DatedCost = { id: 'c1', label: 'Food', amount: known(600), schedule: throughPlanEnd(START),
  permitted: 'either', assigned: 'unassigned', kind: 'everyday', issuer: 'notApplicable', paid: [] }
const bus: DatedCost = { id: 'c2', label: 'Bus', amount: known(400), schedule: throughPlanEnd(START),
  permitted: 'cash', assigned: 'cash', kind: 'everyday', issuer: 'notApplicable', paid: [] }
const contact: DatedCost = { id: 'c3', label: 'Contact', amount: known(1500), schedule: { kind: 'once', on: on('2026-12-01') },
  permitted: 'either', assigned: 'unassigned', kind: 'everyday', issuer: 'notApplicable', paid: [] }
const contribution: DatedCost = { id: 'c4', label: 'Family contribution', amount: known(6000),
  schedule: { kind: 'once', on: on('2026-12-05') },
  permitted: 'cash', assigned: 'cash', kind: 'voluntaryHousehold', issuer: 'notApplicable', paid: [] }
const danaCosts = [food, bus, contact, contribution]

const postWithdrawal = { asOf: START, cash: known(14000), card: { amount: known(3800), access: 'available' } } as const
const preWithdrawal = { asOf: START, cash: known(4000), card: { amount: known(14000), access: 'available' } } as const
const agreed20 = [{ costId: 'c4', installments: [{ on: '2026-12-05', cents: 4000 }, { on: '2026-12-15', cents: 2000 }] }]
const agreed37 = [{ costId: 'c4', installments: [{ on: '2026-12-05', cents: 2300 }, { on: '2026-12-15', cents: 3700 }] }]

export const danaOriginal: ForecastInput = { window: { start: START, lengthDays: 14 }, snapshot: postWithdrawal,
  costs: danaCosts, withdrawals: [], effectiveInstallments: [], confirmedTerms: [] }
export const danaAgreed20: ForecastInput = { ...danaOriginal, effectiveInstallments: agreed20 }
export const danaAgreed37: ForecastInput = { ...danaOriginal, effectiveInstallments: agreed37 }
export const danaAgreed37Delay21: ForecastInput = { ...danaAgreed37, window: { start: START, lengthDays: 21 } }

export const danaWithdrawalOnly: ForecastInput = { window: { start: START, lengthDays: 14 }, snapshot: preWithdrawal,
  costs: [], withdrawals: [{ id: 'w1', on: START, cashReceived: 10000, fee: known(200), reflected: false }],
  effectiveInstallments: [], confirmedTerms: [] }
export const danaPostWithdrawalReflected: ForecastInput = { window: { start: START, lengthDays: 14 }, snapshot: postWithdrawal,
  costs: [], withdrawals: [{ id: 'w1', on: START, cashReceived: 10000, fee: known(200), reflected: true }],
  effectiveInstallments: [], confirmedTerms: [] }
export const danaPreWithdrawal: ForecastInput = { window: { start: START, lengthDays: 14 }, snapshot: preWithdrawal,
  costs: danaCosts, withdrawals: [{ id: 'w5', on: START, cashReceived: 10000, fee: known(200), reflected: false }],
  effectiveInstallments: [], confirmedTerms: [] }
export const danaPreWithdrawalCardFood: ForecastInput = { window: { start: START, lengthDays: 14 }, snapshot: preWithdrawal,
  costs: [{ ...food, assigned: 'card' }, bus, { ...contact, assigned: 'card' }, contribution],
  withdrawals: [], effectiveInstallments: [], confirmedTerms: [] }

// Return states, in the form a person re-enters them: a daily range starts at its first unpaid day,
// a paid one-time cost has no line, and the cost a request names keeps its line with its paid mark.
const contributionPaid: DatedCost = { ...contribution, paid: ['2026-12-05'] }
export const danaReturnDay7End: ForecastInput = { window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-07', cash: known(3200), card: { amount: known(3800), access: 'available' } },
  costs: [{ ...food, schedule: throughPlanEnd('2026-12-08') }, { ...bus, schedule: throughPlanEnd('2026-12-08') }, contributionPaid],
  withdrawals: [], effectiveInstallments: agreed37, confirmedTerms: [] }
export const danaReturnDay7Mid: ForecastInput = { window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-07', cash: known(3600), card: { amount: known(3800), access: 'available' } },
  costs: [{ ...food, schedule: throughPlanEnd('2026-12-08') }, { ...bus, schedule: throughPlanEnd('2026-12-07') }, contributionPaid],
  withdrawals: [], effectiveInstallments: agreed37, confirmedTerms: [] }
// The same Day 7 end state as an open session holds it: the first ranges, with paid marks.
export const danaReturnDay7EndPaidMarks: ForecastInput = { window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-07', cash: known(3200), card: { amount: known(3800), access: 'available' } },
  costs: [{ ...food, paid: ['2026-12-07'] }, { ...bus, paid: ['2026-12-07'] }, { ...contact, paid: ['2026-12-01'] }, contributionPaid],
  withdrawals: [], effectiveInstallments: agreed37, confirmedTerms: [] }

const essentials: DatedCost = { id: 'c1', label: 'Essentials', amount: known(1000), schedule: throughPlanEnd(START),
  permitted: 'cash', assigned: 'cash', kind: 'everyday', issuer: 'notApplicable', paid: [] }
const minimum: DatedCost = { id: 'c2', label: 'Credit card minimum', amount: known(4000),
  schedule: { kind: 'once', on: on('2026-12-09') },
  permitted: 'cash', assigned: 'cash', kind: 'currentCardMinimum', issuer: 'original', paid: [] }
const noCard = { amount: { kind: 'notApplicable' }, access: 'unknown' } as const
const confirmed15 = [{ costId: 'c2', from: '2026-12-09', through: on('2026-12-09'), payment: 1500, extras: [] }]

export const reneeOriginal: ForecastInput = { window: { start: START, lengthDays: 14 },
  snapshot: { asOf: START, cash: known(15000), card: noCard },
  costs: [essentials, minimum], withdrawals: [], effectiveInstallments: [], confirmedTerms: [] }
export const reneeConfirmed15: ForecastInput = { ...reneeOriginal, confirmedTerms: confirmed15 }
export const reneeConfirmedFromDay15: ForecastInput = { ...reneeOriginal,
  confirmedTerms: [{ costId: 'c2', from: '2026-12-15', through: on('2026-12-21'), payment: 1500, extras: [] }] }
export const reneeReturnDay9End: ForecastInput = { window: { start: START, lengthDays: 14 },
  snapshot: { asOf: '2026-12-09', cash: known(4500), card: noCard },
  costs: [{ ...essentials, schedule: throughPlanEnd('2026-12-10') }, { ...minimum, paid: ['2026-12-09'] }],
  withdrawals: [], effectiveInstallments: [], confirmedTerms: confirmed15 }

// Sessions, for the scenarios that need no request. Tickets 16 and 18 add the request scenarios.
const base: Session = { fictional: null, plan: { start: START, lengthDays: 14 }, dayOneLocked: false, snapshot: null,
  costs: [], withdrawals: [], income: null, timingRequests: [], hardshipRequest: null, actionRecords: [], nextId: 1 }

export const danaExampleSession: Session = { ...base, fictional: 'dana',
  snapshot: { ...postWithdrawal, time: null }, costs: danaCosts,
  income: { amount: { kind: 'unknown' }, expectedOn: on('2026-12-15'), usableOn: { kind: 'unknown' }, method: 'unknown', confirmed: 'no' },
  nextId: 5 }
export const reneeExampleSession: Session = { ...base, fictional: 'renee',
  snapshot: { asOf: START, time: null, cash: known(15000), card: noCard }, costs: [essentials, minimum], nextId: 3 }
export const danaPreWithdrawalSession: Session = { ...base, fictional: 'dana',
  snapshot: { ...preWithdrawal, time: null }, costs: danaCosts,
  withdrawals: [{ id: 'w5', on: START, cashReceived: 10000, fee: known(200), reflected: false }], nextId: 6 }
export const danaPreWithdrawalCardFoodSession: Session = { ...base, fictional: 'dana',
  snapshot: { ...preWithdrawal, time: null },
  costs: [{ ...food, assigned: 'card' }, bus, { ...contact, assigned: 'card' }, contribution], nextId: 5 }
```

## I/O and edge cases

Amounts in this table are dollars as the PRD prints them. In test code they are integer cents. "Day N" means the `days` entry whose `day` is N.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | `forecast(danaOriginal)` | Combined Day 7 is complete $33. Combined Day 14 is complete −$37. `firstShortDay` is Day 11, 2026-12-11, −$7. No combined day before Day 11 is below zero. `gapCents` is 3700. `usableTotal` is complete $178. `owedLater` is empty |
| E2 | `forecast(danaOriginal)`, pockets | Cash and card are partial on every day, each with `costUnassigned` for `c1` and `c3`. `pocketShortfall` is null. `unresolved` is `c1` and `c3`, both `unassigned` |
| E3 | `forecast(danaAgreed20)` | Day 7 $53. Day 14 −$17. `firstShortDay` is Day 13, 2026-12-13, −$7. `owedLater` is one entry: `c4`, 2026-12-15, known $20 |
| E4 | `forecast(danaAgreed37)` | Day 7 $70. Day 14 $0. `firstShortDay` is null. `gapCents` is 0. `owedLater` is one entry: `c4`, 2026-12-15, known $37 |
| E5 | `forecast(danaAgreed37Delay21)` | Day 7 $70. Day 14 $0. `firstShortDay` is Day 15, 2026-12-15, −$47. Day 21 −$107. `owedLater` is empty. `window.end` is 2026-12-21 and `days` has 21 entries |
| E6 | `forecast(danaWithdrawalOnly)` | `usableTotal` is complete $180. Day 1 is cash $140, card $38, combined $178, all complete. Only $2 is lost |
| E7 | `forecast(danaPostWithdrawalReflected)` | Day 1 is cash $140, card $38, combined $178. No further $102 leaves the card |
| E8 | `forecast(danaPreWithdrawal)` | The same combined figures as E1: Day 7 $33, Day 14 −$37, first short Day 11 at −$7 |
| E9 | `forecast(danaPreWithdrawalCardFood)` | Day 5 cash is complete −$40. Day 5 card is complete $95. `pocketShortfall` is cash, Day 5, 2026-12-05, −$40. `unresolved` is empty |
| E10 | `forecast(danaReturnDay7End)` | `asOfDay` is 7 and `days` has 8 entries. `usableTotal` is $70. Day 7 combined $70. Day 14 combined $0. `firstShortDay` is null. `window.end` is 2026-12-14. `owedLater` is `c4`, 2026-12-15, $37 |
| E11 | `forecast(danaReturnDay7EndPaidMarks)` | The same figures as E10. The Day 1 contact and the paid Day 5 and Day 7 occurrences are not subtracted |
| E12 | `forecast(danaReturnDay7Mid)` | `usableTotal` is $74. Day 7 combined $70, so only the $4 bus is subtracted that day. Day 14 combined $0 |
| E13 | `forecast(reneeOriginal)` | Combined Day 9 $20, Day 11 $0, Day 12 −$10, Day 13 −$20, Day 14 −$30. `firstShortDay` is Day 12, 2026-12-12, −$10. Card is `none` on every day. Cash equals combined on every day and both are complete |
| E14 | `forecast(reneeConfirmed15)` | Day 9 $45. Day 13 $5. Day 14 −$5. `firstShortDay` is Day 14, 2026-12-14, −$5 |
| E15 | `forecast(reneeConfirmedFromDay15)` | The same figures as E13. Day 9 is $20 |
| E16 | `forecast(reneeReturnDay9End)` | `days` has 6 entries. Day 9 $45. Day 14 −$5. Neither Day 9 minimum is charged again |
| E17 | `planWindow` with start 2026-11-24 and 14 days | Day 7 is 2026-11-30, Day 8 is 2026-12-01, end is 2026-12-07 |
| E18 | `planWindow` with start 2026-12-25 and 14 days | Day 8 is 2027-01-01, end is 2027-01-07 |
| E19 | `planWindow` with start 2026-10-28 and 14 days, and with start 2026-03-01 and 21 days | Day 5 is 2026-11-01 and Day 14 is 2026-11-10. Day 8 is 2026-03-08 and Day 21 is 2026-03-21. The same assertions run a second time inside a `describe` whose `beforeAll` sets `process.env.TZ = 'America/Los_Angeles'` and whose `afterAll` restores the old value. That block first asserts `new Date(2026, 0, 15).getTimezoneOffset()` is 480, which proves the zone took effect |
| E20 | `dayOf` and `dateOf` on a 14 day plan from 2026-12-01 | `dayOf` 2026-12-14 is 14, 2026-12-15 is null, 2026-11-30 is null. `dateOf` 5 is 2026-12-05. `isLocalDate('2026-02-30')` is false. `addDays('2028-02-25', 4)` is 2028-02-29 |
| E21 | `dayLabel` on that plan | 2026-12-05 gives `Day 5, Sat Dec 5`. 2026-12-01 gives `Day 1, Tue Dec 1`. 2026-12-15 gives `Tue Dec 15, 2026` |
| E22 | `forecast` called twice on a deep-frozen `danaOriginal` | Both results are deeply equal and nothing throws, so the input is not changed and no clock is read |
| E23 | `formatMoney` complete $33, $1,250, $731.19 | `$33`, `$1,250`, `$731.19`, each with no lines |
| E24 | `formatMoney` complete 0, 50 and 1205 cents | `$0`, `$0.50`, `$12.05` |
| E25 | `formatMoney` complete −3700 cents | `−$37 short`, with U+2212 as its first character |
| E26 | `formatMoney` complete −125000 and −50 cents | `−$1,250 short` and `−$0.50 short` |
| E27 | `formatMoney` partial −700 cents with `costAmountMissing` for a cost labelled Phone | Figure `−$7 short`. Lines: `does not include: Phone, amount not known` |
| E28 | `formatMoney` partial 13000 cents with `methodUnresolved` for a cost labelled Rent | Figure `$130`. Lines: `payment method unresolved: Rent` |
| E29 | `formatMoney` partial 8000 cents with `cardAccessUnconfirmed` and `methodUnresolved` for Rent | Two lines, in this order: `does not include: card money, access not confirmed` and `payment method unresolved: Rent` |
| E30 | `formatMoney` partial with `costUnassigned` for Food and for Contact | One line: `does not include: Food, not assigned to cash or card; Contact, not assigned to cash or card` |
| E31 | `formatMoney` unavailable with `cashAmountMissing` | Figure `no figure yet`. Lines: `missing: the cash amount` |
| E32 | `formatMoney` of `{ kind: 'none' }` | Figure `No card`, no lines |
| E33 | `formatAmount` known 0, known 73119 | `$0`, `$731.19` |
| E34 | `formatAmount` unknown, notEntered, notApplicable | `I don't know`, `not entered`, `No card` |
| E35 | `describeMissing` for each of the ten reasons | The ten strings in the table under Money format rules |
| E36 | `missingGroup` for each of the ten reasons | `methodUnresolved` for that one reason, `doesNotInclude` for the other nine |
| E37 | `formatMoney` partial with the same entry given twice | The description appears once |
| E38 | A type test: `formatMoney(3300, ...)` | Does not compile. The test uses `// @ts-expect-error` |
| E39 | `apply(emptySession, setPlan 2026-12-01, 14)` | ok. The plan is set, the snapshot is null, `isEmptySession` is false, and `emptySession` is unchanged |
| E40 | `setSnapshot` on `emptySession` | Rejected `noPlan`. The returned session is the same object |
| E41 | `setSnapshot` with cash `notApplicable` | Rejected `notApplicableNotAllowed`, field `cash` |
| E42 | `setSnapshot` with known cash of −1, of 1.5, and of `MAX_CENTS + 1` | Each rejected `amountInvalid`, field `cash` |
| E43 | `setSnapshot` with card amount `notApplicable` and access `available` | ok. The stored access is `unknown`. The stored `asOf` is the plan start |
| E44 | `setSnapshot` with a time of 21 characters, and with a time of spaces only | Rejected `timeTooLong`. The spaces are stored as null |
| E45 | `setPlan` with start `2026-02-30` | Rejected `dateInvalid`, field `start` |
| E46 | `lockDayOne`, then `setPlan` with any values | Rejected `dayOneLocked`. `lockDayOne` with no plan is rejected `noPlan` |
| E47 | A plan from 2026-12-01 with one once cost dated 2026-12-09, then `setPlan` 2026-12-02, 14 | Rejected `planStartInUse`. `setPlan` 2026-12-01, 21 on the same session is ok |
| E48 | A plan with a snapshot and nothing else, then `setPlan` 2026-12-02, 14 | ok. The snapshot's `asOf` is 2026-12-02 |
| E49 | A 21 day plan with a daily cost whose fixed last day is 2026-12-18, then `setPlan` to 14 days | Rejected `planLengthInUse` |
| E49b | A 21 day plan from 2026-12-01 whose snapshot `asOf` is 2026-12-07, written as plain session data, then `setPlan` 2026-12-01, 14. Then the same with `asOf` 2026-12-18 | ok, and `asOf` is still 2026-12-07. Rejected `planLengthInUse` |
| E50 | `addCost` with label of three spaces, with a label of 61 characters, and with label `  Food  ` | `labelEmpty`. `labelTooLong`. ok with the label stored as `Food` |
| E51 | The first `addCost` on a new plan | ok. `createdId` is `c1`, the cost's `paid` is empty, and `nextId` is 2 |
| E52 | `addCost` daily with no plan, and `addCost` once on 2026-12-09 with no plan | `noPlan`. ok |
| E53 | `addCost` once on 2026-11-30 on a plan from 2026-12-01, and once on 2026-12-20 on the same 14 day plan | `dateBeforePlanStart`. ok |
| E54 | `addCost` daily with first 2026-12-10 and last 2026-12-05; with first 2026-11-30; with last 2026-12-15 on a 14 day plan | `rangeReversed`. `dayOutsidePlan` first. `dayOutsidePlan` last |
| E55 | `addCost` with amount `notApplicable` | Rejected `notApplicableNotAllowed`, field `amount` |
| E56 | `addCost` with permitted `cash` and assigned `card` | Rejected `assignmentNotPermitted` |
| E57 | `addCost` kind `everyday` with issuer `original`, and kind `currentCardMinimum` with issuer `notApplicable` | Both rejected `issuerNotPermitted` |
| E58 | `markPaid` on a daily cost for a date outside its range; for 2026-12-03 inside it; and for 2026-12-03 again | `notAnOccurrence`. ok with `paid` holding the date. ok with `paid` unchanged |
| E59 | `editCost` that changes a daily cost with paid marks on 2026-12-03 and 2026-12-10 to end on 2026-12-05 | ok. `paid` holds 2026-12-03 only. The id is unchanged |
| E60 | `removeCost`, `editCost` and `markPaid` with id `c99` | Each rejected `unknownCost` |
| E61 | `setIncome` with amount `notApplicable`, then with every field unknown | `notApplicableNotAllowed` field `amount`. ok |
| E62 | `loadExample` dana, then `clear` | The first result deep-equals `danaExampleSession` and is not the same object. The second deep-equals `emptySession` |
| E63 | Dana built by commands: `setPlan`, `setSnapshot` $140 and $38 available, then the four `addCost` commands in the fixture's order | `toForecastInput` of the result deep-equals `danaOriginal` |
| E64 | In `forecast-fixtures.test.ts`: the same commands with the four costs added in reverse order, and with `setIncome` sent first | The forecast's `usableTotal`, `endBalance`, `gapCents`, `firstShortDay` and `pocketShortfall` equal those of E63, and each `days` entry equals E63's once each cost id is replaced by its label and each `missing` list is sorted by that label. Combined is complete on every day in both. Both also give the literals of E1: Day 7 $33, Day 14 −$37, `firstShortDay` Day 11 at −$7, `gapCents` 3700 and `usableTotal` $178. `unresolved` is left out because its order follows `input.costs` |
| E65 | `toForecastInput(emptySession)`, and of a session with a plan and no snapshot | null in both cases |
| E66 | `toForecastInput(danaExampleSession)` | Deep-equals `danaOriginal`. Its keys are exactly `window`, `snapshot`, `costs`, `withdrawals`, `effectiveInstallments` and `confirmedTerms`, so the expected pay is not in it |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on c2aa85f, rerun by the coordinator (229 unit tests in 12 files, export checks, 35 Chromium browser tests); matrix: E1 to E22 and E64 in `forecast-fixtures.test.ts`, E23 to E38 in `format-money.test.ts`, E39 to E63, E49b, E65 and E66 in `apply.test.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, all four fixed in c2aa85f (exhaustive switches through `assertNever`, no zero fallback in `forecast`, `formatAmount` refuses a negative, repeats removed by entry). Departures from the ticket's text: tests import from `vite-plus/test`; `tsconfig.json` lib raised to ES2023 for `toSorted`, so no lint exemption remains under `src/`; an internal `Reject` class carries rejections; added `assert-never.ts`, not in the file table; E38 now asserts that a bare number throws; `forecast` calls `unbuilt()` for any listed cost with an unknown amount, no date or a bank or unknown route, paid or not; unverified: none.
