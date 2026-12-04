# 26: Return and update rules

**What to build:** The rules in `src/packages/domain/` that let a person come back on a later day. A new count of their money replaces the starting point. Only unpaid costs from the count's day forward are applied. Paid costs drop, deferred money stays owed, and the plan end date holds unless the person confirms an extension from 14 to 21 days. A cost dated before the count that is not marked paid is never dropped silently: the person answers paid, still owed or drop, and until they answer the figure is partial and says so. This ticket has no screen. It adds three commands (`updateFromToday`, `answerPast`, `extendPlan`), one optional field on a cost (`stillOwed`), the forecast rule that flags an unanswered past cost, the paper support for a still-owed cost, and the unit suite `return-update`. Tickets 27 and 28 use these rules.

**Blocked by:** 03, 05, 16

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** 43782d150b8af383fcce9a4fbe0841adff5032cb

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Session and updates, Forecast rules, Domain model, Module layout (frozen contracts), Sheets and print (the return block table), and the Open Points rows on "still owed", "drop" and an update outside the plan. Owner decisions of 2026-12-01: 11 (still owed counts on the day of the new count unless another day is given), 12 (no drop for a past deferred installment), 13 (an update after the plan end or before the previous count is rejected, and the screen offers an extension or a new plan). PRD: FR03, FR06, AC7, AC8, AC11, and both fixtures. Product invariants 1, 2, 3, 4 and 9. Tickets 03 (types, forecast rules 4 and 5), 05 (`replaceSnapshot`, the return values), 16 (`installmentsInEffect`, `effectiveInstallmentsOf`, the request commands, the paid-mark rule), 18 (`confirmedTerms`, the lock on the request's cost) and 19 (the hardship block of `fromReturnValues`, which the still-owed answers follow, and `keepsLine`, which keeps the line of the cost a hardship request names).

- [x] Every name in the Contracts section exists as written. Nothing from tickets 03, 05, 16 or 18 is renamed, removed or given a new meaning. Every change to `types.ts` is a new union member, a new type or an optional field. The existing suites `forecast-fixtures`, `payment-methods`, `card-access` (row S6 included), `return-values`, `apply`, `format-money`, `words`, `week-sheet`, `timing-request` and `hardship` pass with no expected value edited.
- [x] A new count enters through `apply` as `updateFromToday`. It replaces the starting point, has its own as-of date, and never moves the plan start or end. It is atomic: when any part is rejected, `apply` returns the same session object.
- [x] Each new count carries its own card access answer. An earlier answer is never carried forward, and no answer means unknown.
- [x] Only unpaid occurrences on or after the count's day are applied. Paid marks stay on each cost. The time of day never enters arithmetic.
- [x] A one-time occurrence dated before the count, not marked paid and not carried to a day on or after the count is unanswered. The forecast leaves it out of every figure, lists it, and makes every day partial with the new missing reason `pastCostUnanswered`. The usable total is not changed by it. Older commands cannot hide it: after `replaceSnapshot` the same flag shows (row P20).
- [x] `answerPast` takes one of three answers: paid, still owed or drop. Still owed counts on the day of the count unless the person gives another day, which may be after the plan end.
- [x] A past occurrence of a cost that has a timing request or a hardship request can only be answered paid or still owed. `drop` is rejected with `dropNotAllowed`.
- [x] A saved withdrawal dated on the count's day must be answered in `updateFromToday`, every time, even when it was answered before. A withdrawal dated before the count becomes reflected, and one dated after it is unchanged.
- [x] An update dated after the plan end, or before the previous count, is a typed rejection and leaves the session untouched. `updateDayState` tells a screen which of four cases it is in, and when extending to 21 days would bring the date inside the plan.
- [x] A 14 day plan becomes 21 days only by `extendPlan`. A daily cost entered "through plan end" follows the extension. A daily cost with a fixed last day does not. A deferred installment listed as owed later that now falls inside the plan is applied once.
- [x] No command adds income. Newly usable money enters only through a count (`setSnapshot`, `replaceSnapshot`, `updateFromToday`).
- [x] `ReturnCost` gains the optional field `stillOwed`. `toReturnValues` writes it and `fromReturnValues` rebuilds it through `answerPast`, so a session with a still-owed cost prints values that rebuild the same forecast. `describeCost` prints it.
- [x] The two return sessions `danaDay7EndSession` and `danaDay7MidSession` are added to `fixtures.ts`. The return counts are asserted as literals: cash $32 and card $38 for Dana's Day 7 end, cash $36 and card $38 for the mid-day case, cash $45 and "No card" for Renee's Day 9 end.
- [x] Every figure in a test is a literal from the PRD's tables or worked by hand in the rows below. No expected value is edited to fit the code. A failing PRD figure is a question for the owner.
- [x] Named check: unit suite `return-update` (file `src/packages/domain/return-update.test.ts`, top-level `describe` named `return-update`) passes in `vp run check`.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Nothing here writes to storage, an address or a request, reads a clock, or changes a file under `src/ui/`, `e2e/` or `scripts/`. The filled week sheet's page cap is unchanged: Dana's example and typed sheets stay at 4 pages (the existing `week-sheet` browser cases K1 and K2 pass with no edit).
- [x] Every type is brought in with a top-level `import type`. No inline `import('...')` type appears (the static ban B27 matches `import(`), and no property name is built from a string.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | Add `StillOwed`, the optional `stillOwed` on `DatedCost`, the types `UpdateCardInput`, `UpdateSnapshotInput`, `PastAnswer`, `PastAnswerInput` and `WithdrawalAnswer`, three `Command` members, five `Rejection` members and one `Missing` member, all as written under Types |
| `src/packages/domain/return-update.ts` | New. The pure helpers under `return-update.ts` |
| `src/packages/domain/apply.ts` | Handle the three commands. Change `markPaid`, `editCost` and the five timing commands as written under Changes to existing commands |
| `src/packages/domain/forecast.ts` | Build rules Q1 to Q7 |
| `src/packages/domain/format-money.ts` | Add the text for `pastCostUnanswered` to `describeMissing` |
| `src/packages/domain/words.ts` | Add the `Still owed` part to `describeCost` |
| `src/packages/domain/return-values.ts` | Add `stillOwed` to `ReturnCost`. Extend both functions as written under Return values |
| `src/packages/domain/fixtures.ts` | Add `danaDay7EndSession` and `danaDay7MidSession` as literal data. `fixtures.ts` does not import `apply` |
| `src/packages/domain/index.ts` | Add `export * from './return-update'` on the line before `./return-values` |
| `src/packages/domain/return-update.test.ts` | New. Rows E, U, C, W, P, D, N, A and F. Rows X1 to X4 are checks, not tests in this file |
| `src/packages/domain/return-values.test.ts` | Add rows PV1 to PV10. No existing test changes |
| `src/packages/domain/format-money.test.ts` | Add rows G1 and G2 |
| `src/packages/domain/words.test.ts` | Add row G3 |

No file under `src/ui/` or `src/packages/sheets/` changes. The sheet picks up the new words through `describeCost`, and the new partial line through `formatMoney`. No session in the running site holds a still-owed cost until ticket 28, so no printed page grows today. Ticket 28 owns the page count of a sheet printed after an update.

## Contracts

### Types

```ts
// types.ts
/** An occurrence that was due before the count and is still owed. `date` names the occurrence.
 *  `on` is the day it counts, on or after the count's day. */
export type StillOwed = { date: LocalDate; on: LocalDate }
// DatedCost gains one optional field
  /** Sorted by date, one entry for each date. The key is absent when the list is empty. */
  stillOwed?: StillOwed[]

/** The card on a new count. access null means the person did not answer, and is stored as 'unknown'. */
export type UpdateCardInput = { amount: Amount; access: CardAccess | null }
export type UpdateSnapshotInput = { time: string | null; cash: Amount; card: UpdateCardInput }
export type PastAnswer =
  | { kind: 'paid' }
  | { kind: 'stillOwed'; on: LocalDate | null } // null means the day of the count
  | { kind: 'drop' }
export type PastAnswerInput = { costId: CostId; date: LocalDate; answer: PastAnswer }
export type WithdrawalAnswer = { id: WithdrawalId; reflected: boolean }

// added to the Command union
  | { type: 'updateFromToday'; asOf: LocalDate; snapshot: UpdateSnapshotInput; withdrawals: WithdrawalAnswer[]; past: PastAnswerInput[] }
  | { type: 'answerPast'; costId: CostId; date: LocalDate; answer: PastAnswer }
  | { type: 'extendPlan' }

// added to the Rejection union
  | { kind: 'notPastOccurrence' }
  | { kind: 'stillOwedBeforeCount' }
  | { kind: 'dropNotAllowed' }
  | { kind: 'planAlreadyLong' }
  | { kind: 'answerRepeated' }

// added to the Missing union
  | { reason: 'pastCostUnanswered'; costId: CostId }
```

None of the three commands creates an id, so `createdId` is null and `nextId` does not change. The field names `date` and `on` in a rejection use the existing `FieldName` `'on'`, and the count day uses `'asOf'`. Ticket 28 owns the words for each new rejection kind. `entry-form.ts` keeps its `default` message for them, and the entry screen cannot send these commands.

### `src/packages/domain/return-update.ts`

It imports only from files in `src/packages/domain/`, and `forecast.ts` imports from it, so it never imports `apply`, `forecast` or `return-values`. It imports `effectiveInstallmentsOf` from `timing-request.ts`, which ticket 16 creates: `effectiveInstallmentsOf(session: Session): EffectiveInstallments[]` gives one `{ costId, installments }` for each timing request in stored order whose status is `agreedInFull` or `agreedInPart`, and `toForecastInput` fills `effectiveInstallments` with it. This ticket does not define it again. `timing-request.ts` imports only types and `dates.ts`, so `forecast.ts` importing `return-update.ts` has no cycle. It reads no clock and changes no input.

```ts
export type OnceOccurrence = { costId: CostId; date: LocalDate; amount: Amount }
export type PastOccurrence = OnceOccurrence & { dropAllowed: boolean }
export type TodayOccurrence = { costId: CostId; date: LocalDate; paid: boolean }
export type UpdateQuestions = {
  past: PastOccurrence[]
  today: TodayOccurrence[]
  sameDayWithdrawals: WithdrawalId[]
}
export type UpdateDay = 'inside' | 'beforePrevious' | 'afterEndCanExtend' | 'afterEnd'

/** The one-time occurrences of every cost, in cost order. A cost whose schedule is `once` gives one entry for each
 *  installment in its `installments` entry when it has one, and otherwise one entry on its own date when that date
 *  is known. A daily cost gives none. */
export function onceOccurrences(costs: readonly DatedCost[], installments: readonly EffectiveInstallments[]): OnceOccurrence[]

/** The day an occurrence counts on after a carry, or null when the cost has no `stillOwed` entry for `date`
 *  whose `on` is on or after `asOf`. */
export function carriedOn(cost: Pick<DatedCost, 'stillOwed'>, date: LocalDate, asOf: LocalDate): LocalDate | null

/** The unanswered occurrences: dated before `asOf`, not in the cost's `paid` list, and with no carry that reaches `asOf`.
 *  In the order of `onceOccurrences`. */
export function pendingOccurrences(
  costs: readonly DatedCost[],
  installments: readonly EffectiveInstallments[],
  asOf: LocalDate,
): OnceOccurrence[]

/** What an update screen asks for a count dated `asOf`. Throws a RangeError when `asOf` is not a real date.
 *  With no plan it returns three empty lists. It does not need a snapshot and does not check the plan window. */
export function updateQuestions(session: Session, asOf: LocalDate): UpdateQuestions

/** Which case an update date is in. Throws a RangeError when `asOf` is not a real date. */
export function updateDayState(plan: PlanWindow, previousAsOf: LocalDate, asOf: LocalDate): UpdateDay
```

`updateQuestions` fills the three lists in this way.

- `past` is `pendingOccurrences(session.costs, effectiveInstallmentsOf(session), asOf)`, each with `dropAllowed` true when the cost has no timing request and is not the cost of the hardship request, and false otherwise. A cost that has a request answers paid or still owed only.
- `today` has one entry for each occurrence dated exactly `asOf`, in cost order: a daily cost whose range contains `asOf` (its first day on or before `asOf`, and `asOf` on or before its last day, or the plan end for "through plan end"), and each one-time occurrence from `onceOccurrences` on that date. `paid` is true when the cost's `paid` list holds `asOf`.
- `sameDayWithdrawals` is the id of every withdrawal dated exactly `asOf`, in stored order.

A reported hardship extra is not an occurrence of `onceOccurrences`, so it is in neither `past` nor `today`. `session.plan` null gives three empty lists. A plan with no snapshot gives lists built from the plan and costs alone.

`updateDayState` checks in order and returns the first match: `asOf` before the plan start or before `previousAsOf` is `beforePrevious`. `asOf` on or before the plan end is `inside`. A 14 day plan with `asOf` on or before the plan start plus 20 days is `afterEndCanExtend`. Everything else is `afterEnd`. A screen reads `afterEndCanExtend` as "offer 21 days or a new plan" and `afterEnd` as "offer a new plan only". The command's rejection stays `asOfOutsidePlan` for both after-end cases and for a date before the plan start, and `asOfBeforePrevious` for a date between the plan start and the previous count. A screen chooses its message from `updateDayState`, never from the rejection.

### Commands

`updateFromToday` checks in this order and returns the first failure.

1. No plan: `noPlan`. No snapshot: `noSnapshot`.
2. `asOf` is not a real date: `dateInvalid` with field `asOf`.
3. `asOf` outside the plan window: `asOfOutsidePlan`.
4. `asOf` before the current snapshot's as-of date: `asOfBeforePrevious`. The same date is allowed.
5. The time is trimmed, and a trimmed length above 20 is `timeTooLong`. An empty trimmed time is stored as null.
6. The cash amount: `notApplicable` is `notApplicableNotAllowed` with field `cash`. A known amount that is not an integer from 0 to `MAX_CENTS` is `amountInvalid` with field `cash`. The card amount: a known amount that is not an integer from 0 to `MAX_CENTS` is `amountInvalid` with field `card`. A card amount of `notApplicable` is allowed.
7. Each entry of `withdrawals`, in list order: an id that is not a stored withdrawal is `unknownWithdrawal`. An id that appeared earlier in the list is `answerRepeated`. A withdrawal whose date is not `asOf` is `reflectedFixedByDate`. An answer of `reflected: false` when the new count's card amount is `notApplicable` is `withdrawalNoCard`, and when the new count has a card whose stored access is not `available` (an access of null counts as `unknown`) is `withdrawalCardNotUsable`.
8. Every stored withdrawal dated `asOf` that has no entry, in stored order: `reflectedNotAnswered`.
9. Each entry of `past`, in list order, after the effects below are applied to a working copy: a `costId` and `date` that appeared earlier in the list is `answerRepeated`. Then the checks of `answerPast` against the new count, from its step 2.

Effect, in one step: the snapshot becomes `{ asOf, time, cash, card }`. The card amount and access are as sent, except that access null is stored as `unknown`, and a card amount of `notApplicable` stores access `unknown` whatever was sent. A withdrawal dated before `asOf` becomes reflected. A withdrawal dated `asOf` takes the answer's `reflected`. A withdrawal dated after `asOf` is unchanged. Then each `past` entry is applied as `answerPast` applies it. The plan, `dayOneLocked`, the income expectation, the requests, the action records, `nextId`, the cost list (apart from the answers) and every paid mark are unchanged. The card access of the replaced snapshot is never read.

`answerPast` checks in this order. It reads the count day `C` from the stored snapshot.

1. No plan: `noPlan`. No snapshot: `noSnapshot`.
2. No cost with that id: `unknownCost`.
3. `date` is not a real date: `dateInvalid` with field `on`.
4. `date` is not the date of an entry in `onceOccurrences([cost], effectiveInstallmentsOf(session))`, or `date` is not before `C`: `notPastOccurrence`. A daily cost, a one-time cost with no date, and a date that is not one of the cost's occurrences all give it.
5. The answer `stillOwed`: `on` null means `C`. A given `on` that is not a real date is `dateInvalid` with field `on`. An `on` before `C` is `stillOwedBeforeCount`. The answer `drop`: the cost has a timing request, or is the cost of the hardship request: `dropNotAllowed`.

| Answer | Effect |
|---|---|
| `paid` | `date` is added to the cost's `paid` list, which stays sorted with no repeats. A `stillOwed` entry for `date` is removed |
| `stillOwed` | The cost's `stillOwed` list gets the entry `{ date, on }`, replacing any entry for `date`, and stays sorted by date. `date` is removed from the cost's `paid` list |
| `drop` | The cost is removed from `costs`, as `removeCost` removes it. Nothing else changes |

An answer replaces an earlier one for the same occurrence, so a person can change their mind. The `stillOwed` key is absent whenever the list is empty. `answerPast` on an occurrence that already has the same answer is accepted and changes nothing.

`extendPlan` checks in order: no plan is `noPlan`, and a plan of 21 days is `planAlreadyLong`. The effect sets `plan.lengthDays` to 21 and keeps `plan.start`. `dayOneLocked`, the snapshot, the costs and everything else are unchanged. It needs no snapshot, and it is allowed whether or not Day 1 is locked, because the person confirms it. Only this command lengthens a plan after Day 1 locks. `updateFromToday` never does.

### Changes to existing commands

- `markPaid` (ticket 16's version): after it adds the date to `paid`, it removes any `stillOwed` entry for that date. Its checks do not change.
- `editCost`: after an accepted edit, `stillOwed` is kept as follows. A cost that has a timing request keeps every entry, because its date cannot change. A cost that has the hardship request is a cost with no timing request here: its date is locked too, so the same rule keeps its entries. A cost with no request keeps the entries whose date equals the stored one-time date. A daily cost, and a one-time cost with no date, keep none. The key is absent when nothing is kept. The paid-mark rule of tickets 16 and 18 is unchanged.
- The five timing commands of ticket 16: ticket 16 compares `installmentsInEffect` before and after the command with `sameInstallments`. When they differ, the cost's `paid` becomes `[]` and, in the same step, the cost's `stillOwed` key is removed, whether or not either list was empty. When they are the same, both are kept. A carry names an occurrence the same way a paid mark does, so it follows the same rule.
- `removeCost`, `unmarkPaid`, `assignCost`, `setPlan`, `replaceSnapshot` and `setSnapshot` are unchanged. `replaceSnapshot` keeps its meaning, including row S6 of `card-access`. The owner confirmed this on 2026-12-01: the same-day withdrawal question is asked by `updateFromToday`, the only command the update screen sends.

### `forecast`

The rules add to ticket 03's rules 1 to 14 and to rules H1 to H9 of ticket 18. "Count day" is the snapshot's as-of date.

- Q1. Placement. An occurrence of a cost is dropped when its date is in the cost's `paid` list. This runs first, so a paid mark wins over a `stillOwed` entry for the same date.
- Q2. Carry. An occurrence dated before the count day, not paid, whose cost has a `stillOwed` entry for its date with `on` on or after the count day, counts on `on` instead of its own date. It is placed by ticket 03's rule 5 from there: applied on `on` when that day is inside the plan, and listed in `owedLater` with `on` as its date, its own amount, when `on` is after the plan end. The occurrence's amount is the one it already has, so a confirmed hardship payment that matches its own date still replaces it (rule H2 matches on the occurrence's own date).
- Q3. Unanswered. A one-time occurrence is unanswered when it is dated before the count day, is not in `paid`, and Q2 does not carry it. These are the occurrences `pendingOccurrences(input.costs, input.effectiveInstallments, count day)` returns. An unanswered occurrence is left out of every balance. The cost is then marked left out, before the first day is built, by the same path as an unscheduled cost: `{ reason: 'pastCostUnanswered', costId }` is added once to combined, to the cash ledger when the cost is paid from cash, and to the card ledger when it is paid from card. When the route is `either`, the pocket ledgers carry `costUnassigned` as they do now, and only combined carries the new reason. When the route is unresolved, only combined carries it. In `forecast.ts`, the `reason` parameter of `markLeftOut` gains `'pastCostUnanswered'`. Every day in `days` is therefore partial.
- Q4. Not flagged. A daily occurrence dated before the count day is dropped, as before, and never flagged. A hardship extra (ticket 18, H3) dated before the count day is dropped as ticket 18 says, and never flagged. An occurrence dated on or after the count day is never unanswered, and a `stillOwed` entry for such a date is ignored.
- Q5. The usable total is projected before Q3 marks anything, so an unanswered cost never changes it.
- Q6. A cost with an unanswered occurrence is listed in `unresolved` when its route is unassigned or unresolved, as a cost with an applying occurrence is.
- Q7. Order. In a `missing` list the entries for one cost run `costAmountMissing`, `costDateMissing`, `costUnassigned`, `methodUnresolved`, `confirmedEndUnknown`, `extraMissing`, then `pastCostUnanswered`. In `forecast.ts` this is `pastCostUnanswered: 6` in `costRank`, after the `extraMissing: 5` that ticket 18 added, and a new `case 'pastCostUnanswered'` that joins the cost entries in `orderKey`.
- Preconditions, through `need`, so each failure throws a `RangeError` whose message starts `forecast: `: each `stillOwed` entry has a real `date` and a real `on` (`a still owed date is not a local date`).

`describeMissing` gains one case, and `missingGroup` returns `doesNotInclude` for it.

| Reason | Text |
|---|---|
| `pastCostUnanswered` | `<label>, due before the count, not marked paid or still owed` |

The line a person reads is therefore `does not include: Family contribution, due before the count, not marked paid or still owed`. This is one of the two fixed strings the ticket adds.

### Return values

Additions to `return-values.ts` and `words.ts`. The existing types, lines and rules are unchanged, and `ReturnValues` keeps its ten keys.

```ts
// ReturnCost gains one optional field
  stillOwed?: StillOwed[] // absent when none
```

`toReturnValues`: a one-time cost's line, when it has one, carries the entries of the cost's `stillOwed` that are still in force: `date` before the counted-on day, `date` not in the cost's `paid` list, and `on` on or after the counted-on day. They are copies, in date order. The key is absent when none is in force, written with a conditional spread so it is never `undefined`. The entries are added in the once-date branch of `costLines`; `costLines` and `keepsLine` are otherwise as tickets 16 and 19 left them, so a cost that a timing request or the hardship request names keeps its line and carries its entries. A daily cost's line never carries it. An expired entry (its `on` is before the counted-on day) is not printed, so the occurrence prints as unanswered, which is what the forecast shows.

`fromReturnValues`: after the timing request blocks of ticket 16 and the hardship block of ticket 19, and before the withdrawals, each cost line that has `stillOwed` entries, in line order, sends one `answerPast` for each entry, in list order, with `costId` the id that `addCost` created for the line (`idOfLine`), `date` the entry's `date`, and the answer `{ kind: 'stillOwed', on: the entry's on }`. The first rejection for a line is reported on that line, and the line's remaining entries are skipped. A line in `rejectedLines` (the set of cost line numbers `addCost` rejected, which ticket 16 keeps beside `idOfLine`, the map from a line number to the id `addCost` created) is skipped with no error of its own, as ticket 16 skips its block. Each `answerPast` goes through the local `send`, as every other command in the function does. The final order of the function is: the count, the cost lines, the timing request blocks (16), the hardship block (19), these answers, the withdrawals, the expected pay, the action records (22), then `lockDayOne`. The existing rules about error order and `lockDayOne` hold: when any error was collected there is no session. A line that holds an occurrence both marked paid in its request block and listed in `stillOwed` is rebuilt as still owed, because the later answer replaces the earlier one. Two entries on one line with the same `date` are both sent, and the later one replaces the earlier one, as `answerPast` does.

A one-time line dated before the counted-on day that has no `stillOwed` entry is rebuilt as unanswered. Ticket 27 asks about it with `answerPast` after the rebuild.

`describeCost` (the one place a cost line becomes words, for the screen, the sheet and the copy-by-hand text): after every part it prints today, and after `Bill from`, it adds one part for each `stillOwed` entry, in order:

`Still owed: <dayLabel(plan, date)>, counts on <dayLabel(plan, on)>`

Parts are joined with `; ` as before. A line with no entry prints exactly as it does today. Example, for a plan from 2026-12-01: `$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make; Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7`. A date outside the plan prints as `dayLabel` prints it, for example `Sun Dec 20, 2026`. This is the second fixed string the ticket adds.

### Fixtures

Added to `fixtures.ts` as literal data, built on ticket 16's `danaAgreed37Session` (Dana, the agreed $37 request on `c4`). `food`, `bus`, `contact` and `contributionPaid` are the constants already in the file.

| Export | Snapshot | Costs |
|---|---|---|
| `danaDay7EndSession` | `{ asOf: '2026-12-07', time: null, cash: 3,200 cents, card: { amount: 3,800 cents, access: 'available' } }` | `food` with `paid: ['2026-12-07']`, `bus` with `paid: ['2026-12-07']`, `contact` with `paid: ['2026-12-01']`, `contributionPaid` (paid `['2026-12-05']`) |
| `danaDay7MidSession` | The same, with cash 3,600 cents | `food` with `paid: ['2026-12-07']`, `bus` unpaid, `contact` with `paid: ['2026-12-01']`, `contributionPaid` |

Every other field is as in `danaAgreed37Session`: `dayOneLocked` false, the request unchanged, `nextId` 5. `toForecastInput(danaDay7EndSession)` deep-equals `danaReturnDay7EndPaidMarks`. `forecast(toForecastInput(danaDay7MidSession))` has the same `usableTotal`, `days`, `endBalance`, `gapCents`, `firstShortDay` and `owedLater` as `forecast(danaReturnDay7Mid)`. Renee's Day 9 end is ticket 18's `reneeReturnDay9EndSession`, which this ticket reuses and does not add again. The three forecast inputs `danaReturnDay7End`, `danaReturnDay7Mid` and `reneeReturnDay9End` are the return counts of ticket 03. Their snapshots are asserted as literals in row E7.

## I/O and edge cases

Day N is 2026-12-N, so Day 7 is 2026-12-07, and amounts are written as dollars where a PRD figure is quoted. "Dana" is `danaExampleSession`: the $140 cash and $38 card post-withdrawal count, a 14 day plan from 2026-12-01, `c1` Food $6 a day paid from either pocket and not assigned, `c2` Bus $4 a day from cash, `c3` Contact $15 once on Day 1 from either pocket, and `c4` Family contribution $60 once on Day 5 from cash, `nextId` 5. Food and Bus run through plan end. "Day N end" is the combined figure at the end of that day, and a figure is complete unless the row says partial. Short means below zero.

Shared setup used by the rows:

- `UPD7(past)`: `updateFromToday` with `asOf` 2026-12-07, `snapshot` `{ time: null, cash: known 3200, card: { amount: known 3800, access: 'available' } }`, `withdrawals` `[]` and the given `past`.
- `UPD(asOf, cash, card, access, past)`: the same command with the values given. Where a row names `UPD7` with other values, it is this form.
- `PAID7`: `markPaid` for `c1` and for `c2` on 2026-12-07. It is sent after the update, as the update screen sends it.
- `AC3`: the answer `{ costId: 'c3', date: '2026-12-01', answer: { kind: 'paid' } }`. `AC4(answer)`: `{ costId: 'c4', date: '2026-12-05', answer }`.
- Day 7 end after `UPD7` and `PAID7` is $70 in total. Each later day takes $10 of Food and Bus: Days 7 to 14 are 7,000, 6,000, 5,000, 4,000, 3,000, 2,000, 1,000 and 0 cents.

### The PRD figures

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | `danaAgreed37Session`, then `UPD7([AC3, AC4(paid)])`, then `PAID7` | The session deep-equals `danaDay7EndSession`. `toForecastInput` deep-equals `danaReturnDay7EndPaidMarks`. `usableTotal` is complete $70, `asOfDay` 7, `days` has 8 entries (Days 7 to 14) with the figures above, all complete. `firstShortDay` is null and `gapCents` 0. The plan is `{ start: '2026-12-01', lengthDays: 14 }` and `window.end` is 2026-12-14. Only Days 8 to 14 costs are subtracted, and Day 14 end is $0 |
| E2 | `danaAgreed37Session`, then `updateFromToday` as `UPD7` but with cash `known 3600`, past `[AC3, AC4(paid)]`, then `markPaid` for `c1` on 2026-12-07 only | The session deep-equals `danaDay7MidSession`. `usableTotal` is complete $74. Only the remaining $4 bus is subtracted on Day 7, so Day 7 end is $70 (7,400 − 400). Days 8 to 14 are 6,000 down to 0, so Day 14 end is $0. The `usableTotal`, `days`, `endBalance`, `gapCents`, `firstShortDay` and `owedLater` equal those of `forecast(danaReturnDay7Mid)` |
| E3 | The E1 session, plan not extended | `owedLater` holds exactly `{ costId: 'c4', on: '2026-12-15', amount: known 3700 }`. The $37 is listed as owed later and stays out of the Day 14 end balance, which is $0. The plan is still 14 days |
| E4 | `danaAgreed37Session` at Day 1, then `extendPlan` | The plan is `{ start: '2026-12-01', lengthDays: 21 }`. Day 5 end $90, Day 14 end $0. The first unmet need is Day 15 (2026-12-15) at −$47 (0 − 1,000 − 3,700). Day 16 is −$57, so the $37 is applied once. Day 21 is −$107 (0 − 7 × 1,000 − 3,700 = −10,700), which includes the deferred $37. `owedLater` is empty. The `days` figures equal those of `forecast(danaAgreed37Delay21)`. The same `extendPlan` on `danaDay7EndSession` gives Day 7 end $70, Day 14 end $0, first short day Day 15 at −$47, Day 21 −$107, and 15 `days` entries |
| E5 | `reneeConfirmedSession` (ticket 18), `lockDayOne`, `markPaid` for `c1` and `c2` on 2026-12-09, then `updateFromToday` with `asOf` 2026-12-09, `snapshot` `{ time: null, cash: known 4500, card: { amount: notApplicable, access: null } }`, `withdrawals` `[]`, `past` `[]` | The session deep-equals `reneeReturnDay9EndSession`, so the stored card is `{ amount: notApplicable, access: 'unknown' }`. `days` has 6 entries: Day 9 end $45, Day 10 $35, Day 11 $25, Day 12 $15, Day 13 $5, Day 14 −$5, all complete. First short day is Day 14 at −$5 and `gapCents` 500. Only $50 is subtracted for Days 10 to 14. Neither Day 9 minimum ($40 or the confirmed $15) is charged again. `forecast` equals `forecast(reneeReturnDay9End)` |
| E6 | `emptySession`, `setPlan` 2026-12-01 14 days, `setSnapshot` with cash `known 0` and card `known 5000` `unavailable`. Then `updateFromToday` with `asOf` 2026-12-01, cash `known 5000`, card `{ known 0, 'available' }`, no answers | Before: `usableTotal` complete $0 and every day complete $0. After: `usableTotal` complete $50 and every day complete $50. The $50 is counted once, not as $100, and the update on the same day as the first count is accepted |
| E7 | The three return counts | `danaReturnDay7End.snapshot` is cash `known 3200` and card `known 3800` `available`. `danaReturnDay7Mid.snapshot` is cash `known 3600` and card `known 3800` `available`. `reneeReturnDay9End.snapshot` is cash `known 4500` and card `notApplicable` with access `unknown` |

### The update command

| Row | Input or state | Expected outcome |
|---|---|---|
| U1 | `updateFromToday` (as `UPD7`) on `emptySession`, and on `emptySession` after `setPlan` 2026-12-01 14 days only (a plan and no snapshot) | `noPlan`, then `noSnapshot`. Each result's session is the same object that was passed in |
| U2 | `UPD7` on Dana with `asOf` `2026-02-30` | `dateInvalid` with field `asOf` |
| U3 | `UPD` with `asOf` 2026-12-15 on Dana, then with `asOf` 2026-11-30 on Dana, then with `asOf` 2026-12-06 on `danaDay7EndSession`, then with `asOf` 2026-12-07 on `danaDay7EndSession`. Each has cash `known 3200`, card `{ known 3800, 'available' }`, time null, `withdrawals` `[]` and `past` `[]` | `asOfOutsidePlan` for the first two. `asOfBeforePrevious` for 2026-12-06. 2026-12-07 is accepted, so a second count on the same day is allowed |
| U4 | Each starts from `UPD7` on Dana with one change. A time of 21 characters (`'123456789012345678901'`). Cash `notApplicable`. Cash `known −1`. Card `known 1.5`. A time of 21 characters together with cash `notApplicable` | `timeTooLong`. `notApplicableNotAllowed` with field `cash`. `amountInvalid` with field `cash`. `amountInvalid` with field `card`. `timeTooLong`, because the checks run in the order written |
| U5 | Every rejection in rows U1 to U4, W and P | The result's session is the same object. A time of `'  9:30 am '` is stored as `9:30 am`, and `'   '` as null |
| U6 | `UPD7([])` on Dana, then compare | `plan` equals Dana's. `income`, `timingRequests`, `hardshipRequest`, `actionRecords`, `dayOneLocked` and `nextId` are as before. `createdId` is null. `snapshot.asOf` is 2026-12-07 |
| U7 | Dana and `UPD` with `asOf` 2026-12-16, cash `known 3200`, card `{ known 3800, 'available' }` and `past` `[]`. Then `extendPlan`, then the same update | Rejected `asOfOutsidePlan`, and the plan is still 14 days: an update never extends. After `extendPlan` it is accepted, `asOfDay` is 16 and `window.end` is 2026-12-21 |
| U8 | `UPD7` with time `'9:30 am'`, and `UPD7` with time null, each on Dana with `[AC3, AC4(paid)]` and `PAID7` | The two forecasts deep-equal. The time is stored and never enters a figure |
| U9 | `UPD7` with `past` `[AC3, { costId: 'c99', date: '2026-12-01', answer: { kind: 'paid' } }]` | `unknownCost`. The session is the same object, so the count and the `C3` answer were not applied |
| U10 | An update with a bad answer and an `asOf` outside the plan | `asOfOutsidePlan`: the checks run in the order written |

### Card access

| Row | Input or state | Expected outcome |
|---|---|---|
| C1 | Dana with access `available`. `UPD7([AC3, AC4(paid)])` with access null | Stored access is `unknown`. `usableTotal` is partial 3,200 cents with `missing` `[cardAccessUnconfirmed]`. Day 14 combined carries the line `does not include: card money, access not confirmed` |
| C2 | The same with access `unavailable` | Stored access is `unavailable`. `usableTotal` is complete $32. The card ledger on every day is `unavailable` with `cardAccessUnavailable` |
| C3 | Dana after `setSnapshot` with cash `known 14000` and card `known 3800` with access `unavailable`, then `UPD7([AC3, AC4(paid)])` with access `available` | Stored access is `available`. `usableTotal` is complete $70. The earlier answer was not carried forward |
| C4 | A card amount of `notApplicable` with access `available` | Stored as `{ amount: notApplicable, access: 'unknown' }`. The card ledger is `none` on every day and `usableTotal` is the cash amount |
| C5 | A card amount `unknown`, then `notEntered`, each with access `available` | `usableTotal` is `unavailable` with `[cardAmountMissing]`. The update is accepted |
| C6 | `UPD7([AC3, AC4(paid)])` with cash `unknown` and card `known 3800` | Accepted. `usableTotal` is `unavailable` with `[cashAmountMissing]`, and every day is `unavailable`. Both answers are stored. An unknown amount at an update leaves the figures partial and never becomes zero |

### Withdrawals

These rows start from `danaPreWithdrawalSession` (count $40 cash and $140 card on Day 1, withdrawal `w5` of $100 cash with a $2 fee on Day 1, not reflected, `nextId` 6) unless a row says otherwise.

| Row | Input or state | Expected outcome |
|---|---|---|
| W1 | `updateFromToday` with `asOf` 2026-12-01, cash `known 14000`, card `{ known 3800, 'available' }` and `withdrawals` `[]` | `reflectedNotAnswered`. The session is the same object |
| W2 | The same with `withdrawals` `[{ id: 'w5', reflected: true }]` | `w5.reflected` is true. `usableTotal` is complete $178 and Day 1 end is $153 (17,800 − 1,000 − 1,500). No further $102 is debited. Day 7 end is $33 and Day 14 end is −$37, first short day Day 11 at −$7 |
| W3 | With cash `known 4000`, card `{ known 14000, 'available' }` and `[{ id: 'w5', reflected: false }]` | `w5.reflected` is false. `usableTotal` is complete $180. Day 1 end is $153 (18,000 − 200 − 1,000 − 1,500), and Day 14 end is −$37 |
| W4 | `reflected: false` with a card of `notApplicable`, then with access null, then with access `unavailable` | `withdrawalNoCard`, then `withdrawalCardNotUsable` twice |
| W5 | The W2 session, then another `updateFromToday` on 2026-12-01 with `withdrawals` `[]`. Then with `[{ id: 'w5', reflected: true }]` | `reflectedNotAnswered`: a withdrawal dated on the count's day is asked every time, even when it was answered before. The second is accepted |
| W6 | Dana with `addWithdrawal` of 4,000 cents with a fee of 200 on 2026-12-03 (`w5`) and 2,000 cents with a fee of 100 on 2026-12-10 (`w6`), both with `reflected: null`. Then `UPD7([AC3, AC4(paid)])` with `withdrawals` `[]` | Accepted with no answer needed. `w5.reflected` is true because its date is before the count. `w6.reflected` is false because its date is after it |
| W7 | The W6 start with `withdrawals` `[{ id: 'w6', reflected: true }]`. Then `[{ id: 'w99', reflected: true }]`. Then two entries for `w5` on a count dated 2026-12-01 from `danaPreWithdrawalSession` | `reflectedFixedByDate`, `unknownWithdrawal`, `answerRepeated` |

### Past one-time costs

These rows start from Dana unless a row says otherwise. The count is `UPD7`, and `PAID7` follows it, so Food and Bus on Day 7 are paid.

| Row | Input or state | Expected outcome |
|---|---|---|
| P1 | `UPD7([])` | `c3` and `c4` stay in the session unchanged. `usableTotal` is complete $70. Days 7 to 14 are 7,000 down to 0, each partial with combined `missing` exactly `[pastCostUnanswered c3, pastCostUnanswered c4]`. Day 7 cash is partial 3,200 with `[costUnassigned c3, pastCostUnanswered c4]` and Day 7 card is partial 3,800 with `[costUnassigned c3]`. `unresolved` is `[{ c1, unassigned }, { c3, unassigned }]`. `formatMoney` of Day 14 combined gives `$0` and the one line `does not include: Contact, due before the count, not marked paid or still owed; Family contribution, due before the count, not marked paid or still owed` |
| P2 | `UPD7([AC3, AC4(paid)])` | `c3.paid` is `['2026-12-01']`, `c4.paid` is `['2026-12-05']`, neither has a `stillOwed` key. Days 7 to 14 are 7,000 down to 0, all complete. `unresolved` is `[{ c1, unassigned }]` |
| P3 | `UPD7([AC3, AC4({ kind: 'stillOwed', on: null })])` | `c4.stillOwed` is `[{ date: '2026-12-05', on: '2026-12-07' }]` and `c4.paid` is `[]`. The $60 counts on the count's day. Days 7 to 14 are 1,000, 0, −1,000, −2,000, −3,000, −4,000, −5,000, −6,000, all complete. First short day is Day 9 (2026-12-09) at −$10, and `gapCents` 6,000. `owedLater` is empty |
| P4 | `AC4({ kind: 'stillOwed', on: '2026-12-10' })` | Days 7 to 14 are 7,000, 6,000, 5,000, −2,000, −3,000, −4,000, −5,000, −6,000. First short day is Day 10 at −$20. Day 10 is 4,000 − 6,000. `gapCents` 6,000 |
| P5 | `AC4({ kind: 'stillOwed', on: '2026-12-20' })` | Days 7 to 14 are 7,000 down to 0, complete. `owedLater` holds `{ c4, 2026-12-20, known 6000 }`. The end balance excludes it. `gapCents` 0 |
| P6 | `AC4({ kind: 'drop' })` | `costs` hold `c1`, `c2` and `c3` only. `nextId` is still 5. Days 7 to 14 are 7,000 down to 0, complete, and `owedLater` is empty |
| P7 | The P3 session, then `answerPast` for `c4` on 2026-12-05 with the answer paid, then `answerPast` for `c4` on 2026-12-05 with the answer stillOwed on 2026-12-11 | After the first: `c4.paid` is `['2026-12-05']` and the `stillOwed` key is absent. After the second: `c4.paid` is `[]` and `stillOwed` is `[{ date: '2026-12-05', on: '2026-12-11' }]`. Days 7 to 14 are 7,000, 6,000, 5,000, 4,000, −3,000, −4,000, −5,000, −6,000, and the first short day is Day 11 at −$30 (3,000 − 6,000). Answering the same answer twice changes nothing |
| P8 | P7's last state, then `markPaid` for `c4` on 2026-12-05 | `c4.paid` is `['2026-12-05']` and the `stillOwed` key is absent |
| P9 | `answerPast` with the answer paid on the P2 session for `c1` (daily) on 2026-12-05, for `c4` on 2026-12-06, for `c99` on 2026-12-05, for `c4` on `2026-02-30`, and for a one-time cost `c5` with no date (added with `addCost`, label `Loose`, amount known 500, once with an unknown date, cash, cash, `everyday`) on 2026-12-05. Then `answerPast` for `c4` on 2026-12-05 on Dana before any update | `notPastOccurrence`, `notPastOccurrence`, `unknownCost`, `dateInvalid` with field `on`, `notPastOccurrence`. And `notPastOccurrence` before the update, because Day 5 is not before the count on Day 1 |
| P10 | `answerPast` for `c4` on 2026-12-05 on the P1 session with the answer stillOwed and `on` 2026-12-06. With `on` `2026-13-01`. With `on` 2026-12-07 | `stillOwedBeforeCount`. `dateInvalid` with field `on`. Accepted: the count's day is allowed |
| P11 | `danaAgreed37Session`, `UPD7([AC3, AC4(drop)])`. `danaDrafted20Session` (ticket 16), the same. `reneeConfirmedSession`, then `updateFromToday` with `asOf` 2026-12-10, cash `known 3500`, card `{ notApplicable, access null }` and `past` `[{ costId: 'c2', date: '2026-12-09', answer: { kind: 'drop' } }]` | `dropNotAllowed` in each case, and the session is the same object. In each, the answers `paid` and `stillOwed` for the same occurrence are accepted, so a past deferred installment, and a past card minimum under a hardship request, can only be paid or still owed |
| P12 | `UPD7` with two answers for `c4` on 2026-12-05 | `answerRepeated`, and the session is the same object |
| P13 | `danaAgreed37Session`, then `UPD7([AC3, AC4({ kind: 'stillOwed', on: null })])`, then `PAID7` | `c4.stillOwed` is `[{ date: '2026-12-05', on: '2026-12-07' }]`. The request is unchanged. The $23 installment counts on Day 7, so Days 7 to 14 are 4,700, 3,700, 2,700, 1,700, 700, −300, −1,300, −2,300, all complete. First short day is Day 12 at −$3. `gapCents` 2,300. `owedLater` is `[{ c4, 2026-12-15, known 3700 }]` |
| P14 | The same with `c4` left unanswered | Days 7 to 14 are 7,000 down to 0, each partial with `missing` `[pastCostUnanswered c4]`. `owedLater` still lists the $37. The Day 15 installment is not asked about, because its date is not before the count |
| P15 | `danaAsked37Session` (ticket 16, the original in effect), `UPD7([AC3, AC4({ kind: 'stillOwed', on: null })])`, `PAID7` | The original $60 counts on Day 7, so the figures are P3's. The request is unchanged |
| P16 | P3 as a second count: the P3 session, `PAID7`, then `updateFromToday` with `asOf` 2026-12-09, cash `known 0`, card `{ known 0, 'available' }`, no answers, then `markPaid` for `c1` and `c2` on 2026-12-09 | The carry's day (Day 7) is before the new count, so `c4` is unanswered again. `usableTotal` is complete $0. Days 9 to 14 are 0, −1,000, −2,000, −3,000, −4,000, −5,000, each partial with `[pastCostUnanswered c4]`. `updateQuestions(session, '2026-12-09').past` lists `c4` on 2026-12-05. `toReturnValues` writes no `stillOwed` on the `c4` line |
| P17 | Dana plus `addCost` of label `Phone`, amount `unknown`, once on 2026-12-03, permitted `cash`, assigned `cash`, kind `everyday`, issuer `notApplicable` (`c5`), then `UPD7([AC3, AC4(paid), <c5 answer>])` and `PAID7`. The answer for `c5` on 2026-12-03 is `paid`, then `stillOwed` null, then `drop`, then none | `paid` and `drop`: Days 7 to 14 are 7,000 down to 0, all complete. `stillOwed`: the same figures, each partial with `[costAmountMissing c5]` and the line `does not include: Phone, amount not known`. None: the same figures, each partial with `[pastCostUnanswered c5]` |
| P18 | Dana after `UPD7([AC3, AC4(paid)])`, then `addCost` of a one-time cost `Fine` (`c5`) of known 500 on 2026-12-06, permitted `cash`, assigned `cash`, kind `everyday`, issuer `notApplicable` | Accepted. Without `PAID7`, Days 7 to 14 are 6,000, 5,000, 4,000, 3,000, 2,000, 1,000, 0, −1,000, each partial with `[pastCostUnanswered c5]`. A cost dated between the plan start and the count is asked about like any other |
| P19 | `danaAsked37Session` with `UPD7` and `AC4(stillOwed null)`, then `setTimingStatus` `refused`. Separately the P13 session, then `setTimingStatus` `refused` | The first: the installments in effect are equal (the original), so `stillOwed` is kept. The second: they differ (the agreed installments to the original), so `stillOwed` is removed and `paid` is `[]`. Then `c4` is unanswered, with the $60 original dated Day 5 |
| P20 | Dana, `replaceSnapshot` (ticket 05) to Day 7 with cash 3,200 and card 3,800 `available`, then `PAID7`, with no answer | Days 7 to 14 are 7,000 down to 0, each partial with `[pastCostUnanswered c3, pastCostUnanswered c4]`. The older command cannot hide an unpaid past cost either |
| P21 | `editCost` on `c4` after P3, changing only the label. Then changing the date to 2026-12-06 | The label edit keeps `stillOwed`. The date edit removes it, because 2026-12-05 is no longer the cost's date. With a request on the cost (P13's session), a label edit keeps the entry |
| P22 | `answerPast` (paid, `c4`, 2026-12-05) on `emptySession`, and on `emptySession` after `setPlan` 2026-12-01 14 days only | `noPlan`, then `noSnapshot`. The session is the same object each time |
| P23 | Dana plus `addCost` of label `Loose`, amount known 500, once with an unknown date, cash, cash, `everyday` (`c5`), then `UPD7([AC3, AC4(paid)])` and `PAID7`. And `updateQuestions` at 2026-12-07 on that session | The cost is never asked about: `past` has no entry for `c5`. It stays in `unscheduled`. Days 7 to 14 are 7,000 down to 0, each partial with `[costDateMissing c5]` and the line `does not include: Loose, no date`. No `pastCostUnanswered` entry appears |

### The day and the plan

| Row | Input or state | Expected outcome |
|---|---|---|
| D1 | `extendPlan` on Dana | The plan is `{ start: '2026-12-01', lengthDays: 21 }`. `dayOneLocked`, the snapshot, the costs and `nextId` are as before. `createdId` is null. A locked Dana is accepted too |
| D2 | `extendPlan` on a 21 day plan. On `emptySession` | `planAlreadyLong`. `noPlan`. The session is the same object |
| D3 | Dana, `extendPlan`, then `addCost` of `Pass` at $2 a day (200 cents), cash, daily from 2026-12-01 with the last day 2026-12-14 | Day 14 end −$65 (−3,700 − 14 × 200), Day 15 −$75, Day 21 −$135. The same Dana with no `Pass` has Day 21 at −$107. The $28 difference is 14 days, so a fixed last day does not follow the extension, while Food and Bus, entered through plan end, do. First short day is Day 9 at −$5 |
| D4 | `danaAgreed37Session`: `owedLater` before and after `extendPlan` | Before: `[{ c4, 2026-12-15, known 3700 }]`. After: empty, and Day 15 is −$47 and Day 16 is −$57: the installment is applied once, on its day |
| D5 | `updateDayState` on a 14 day plan from 2026-12-01 with previous count 2026-12-07 | 2026-12-07 and 2026-12-14: `inside`. 2026-12-06 and 2026-11-30: `beforePrevious`. 2026-12-15 and 2026-12-21: `afterEndCanExtend`. 2026-12-22: `afterEnd`. On a 21 day plan: 2026-12-21 `inside`, 2026-12-22 `afterEnd`. `2026-02-30`: a `RangeError` |
| D6 | Dana, then `updateFromToday` on the plan end day: `asOf` 2026-12-14, cash `known 0`, card `{ known 0, 'available' }`, past `[AC3, AC4(paid)]` | Accepted. `asOfDay` is 14 and `days` has one entry. Without a mark, Day 14 end is −$10 (Food 600 plus Bus 400), first short day Day 14 at −$10, `gapCents` 1,000. After `markPaid` for `c1` and `c2` on 2026-12-14, Day 14 end is $0 and `firstShortDay` is null. The plan is unchanged |

### No income

| Row | Input or state | Expected outcome |
|---|---|---|
| N1 | On Dana (14 day plan, Day 1 not locked), send these commands in this order. Each must be accepted except the last, which must be rejected. 1 `setPlan` 2026-12-01, 14 days. 2 `setIncome` with amount known 5000, expected on 2026-12-02, usable on 2026-12-02, method `cash`, confirmed `yes`. 3 `clearIncome`. 4 `addCost` `Pass`, known 200, daily from 2026-12-01 with the last day 2026-12-14, `cash`, `cash`, `everyday`, `notApplicable` (`c5`). 5 `editCost` on `c5` with the label `Day pass` and every other field as stored. 6 `assignCost` `c1` to `cash`. 7 `markPaid` `c1` on 2026-12-02. 8 `unmarkPaid` `c1` on 2026-12-02. 9 `addWithdrawal` on 2026-12-03, cash received 4000, fee known 200, reflected null (`w6`). 10 `editWithdrawal` `w6` with fee known 300 and the rest as stored. 11 `addWithdrawal` on 2026-12-01, cash received 1000, fee known 0, reflected true (`w7`). 12 `setWithdrawalReflected` `w7` true. 13 `removeWithdrawal` `w6`. 14 `removeCost` `c5`. 15 `addTimingRequest` on `c4` with proposed `[4000 on 2026-12-05, 2000 on 2026-12-15]`. 16 `setTimingStatus` `c4` `asked`. 17 `setTimingAgreedInPart` on `c4` with the same list. 18 `removeTimingRequest` on `c4`. 19 `addCost` `Card minimum`, known 4000, once on 2026-12-09, `cash`, `cash`, `currentCardMinimum`, issuer `original` (`c8`, because the ids `c5`, `w6` and `w7` came first). 20 `addHardshipRequest` on `c8` with proposed known 1500, no unknown terms, no extras and no confirmed terms. 21 `setHardshipStatus` `asked`. 22 `editHardshipRequest` with the same terms. 23 `removeHardshipRequest`. 24 `extendPlan`. 25 `answerPast` paid on `c4` for 2026-12-05, which is rejected `notPastOccurrence` because the count is on Day 1 | After each accepted command the snapshot's `cash` and `card` are deep-equal to Dana's, and `usableTotal` is complete $178. After command 2, `toForecastInput` deep-equals the one before it. Only `setSnapshot`, `replaceSnapshot`, `updateFromToday`, `loadExample` and `clear` change a stored count |

### The questions a screen asks

| Row | Input or state | Expected outcome |
|---|---|---|
| A1 | `updateQuestions(danaExampleSession, '2026-12-07')` | `past` is `[{ c3, 2026-12-01, known 1500, dropAllowed true }, { c4, 2026-12-05, known 6000, dropAllowed true }]`. `today` is `[{ c1, 2026-12-07, paid false }, { c2, 2026-12-07, paid false }]`. `sameDayWithdrawals` is `[]` |
| A2 | `updateQuestions(danaAgreed37Session, '2026-12-07')` | `past` is `[{ c3, 2026-12-01, known 1500, dropAllowed true }, { c4, 2026-12-05, known 2300, dropAllowed false }]`. The $37 on Day 15 is not listed |
| A3 | `updateQuestions` on `danaDay7EndSession` and on the P3 session, both at 2026-12-07 | `past` is `[]` in both. For `danaDay7EndSession`, `today` is `[{ c1, 2026-12-07, paid true }, { c2, 2026-12-07, paid true }]` |
| A4 | `updateQuestions(danaPreWithdrawalSession, '2026-12-01')` and at `'2026-12-02'` | `sameDayWithdrawals` is `['w5']`, then `[]` |
| A5 | `updateQuestions(emptySession, '2026-12-07')`. `updateQuestions(danaExampleSession, '2026-02-30')`. `updateQuestions(danaAgreed37Session, '2026-12-15')` | Three empty lists. A `RangeError`. `today` is `[{ c4, 2026-12-15, paid false }]` and `past` lists `c3` and `c4`, because the function does not check the plan window |

### The forecast rules on plain data

| Row | Input or state | Expected outcome |
|---|---|---|
| F1 | `danaReturnDay7EndPaidMarks` with `c4` given `paid ['2026-12-05']` and `stillOwed [{ date: '2026-12-05', on: '2026-12-07' }]` | The paid mark wins. The result equals `forecast(danaReturnDay7EndPaidMarks)` |
| F2 | `toForecastInput` of the P13 session with its snapshot changed to `{ asOf: '2026-12-09', cash: known 0, card: { known 0, 'available' } }` and `'2026-12-09'` added to the `paid` list of `c1` and of `c2` | The entry's `on` (Day 7) is before the count, so `c4` is unanswered: Days 9 to 14 are 0, −1,000, −2,000, −3,000, −4,000, −5,000, each partial with `[pastCostUnanswered c4]`. First short day Day 10 at −$10. `owedLater` still lists the $37 |
| F3 | `danaReturnDay7End` plus the cost `{ id: 'c5', label: 'Fee', amount: known 500, schedule: once on 2026-12-09, permitted: 'cash', assigned: 'cash', kind: 'everyday', issuer: 'notApplicable', paid: [], stillOwed: [{ date: '2026-12-09', on: '2026-12-12' }] }` | The entry is ignored, because its date is not before the count. Days 7 to 14 are 7,000, 6,000, 4,500, 3,500, 2,500, 1,500, 500, −500. The $5 applies on Day 9 |
| F4 | A daily cost dated before the count and not paid, as Food on Days 1 to 6 in P2 | Never flagged. P2's days are complete |
| F5 | A `stillOwed` entry with the date `2026-02-30`, and one with `on` `2026-02-30` | `forecast` throws a `RangeError` for each |
| F6 | Ticket 18's rows F3 (a reported extra dated before the count, or on a paid day, is dropped) and F4 (an extra dated after the count applies) | They pass with no edit, and no `pastCostUnanswered` entry appears: an extra is never flagged |

### Paper

| Row | Input or state | Expected outcome |
|---|---|---|
| PV1 | `toReturnValues(danaDay7EndSession)` and of every session in the existing `return-values` suite | No cost line has a `stillOwed` key. The ten keys of `ReturnValues` are unchanged (row V4 passes) |
| PV2 | Dana, `UPD7([AC3, AC4({ kind: 'stillOwed', on: null })])`, with no `PAID7` | `countedOn` 2026-12-07. Three lines: 9 Food daily from 2026-12-07, 10 Bus daily from 2026-12-07, 11 Family contribution once on 2026-12-05 with `stillOwed` `[{ date: '2026-12-05', on: '2026-12-07' }]`. Contact has no line. The forecast: Days 7 to 14 are 0, −1,000, −2,000, −3,000, −4,000, −5,000, −6,000, −7,000, first short day Day 8 at −$10 |
| PV3 | The PV2 session through the round trip | `fromReturnValues` is ok. The rebuilt session's forecast equals the printed one, compared with the existing `normalize` helper (cost ids replaced by labels). `toReturnValues` of the rebuilt session deep-equals PV2's values with `countedTime` null. The rebuilt `Family contribution` has `stillOwed` with that entry and no `paid` mark |
| PV4 | The P13 session (agreed $37, the $23 installment still owed) | The `Family contribution` line carries the entry, and the request block of ticket 16 shows both installments unpaid. The round trip holds: the forecast is P13's. A request's line carries the entry, because every cost a request names keeps its line |
| PV5 | `fromReturnValues` on PV2's values with the entry's `date` changed to 2026-12-08, then to 2026-12-07; then with `on` 2026-12-06; then with the entry `{ date: '2026-12-05', on: '2026-12-07' }` added to the Food line (daily); then with the same entry added to a line `Loose` whose schedule is `noDate` | Not ok in each case, with one error on the line: `notPastOccurrence` for the first, second, fourth and fifth, and `stillOwedBeforeCount` for the third. No session |
| PV6 | The P16 session (an expired entry) | `toReturnValues` writes no `stillOwed`. The rebuilt session has `c4` unanswered, and its forecast equals the printed one, partial with `[pastCostUnanswered]` for the Family contribution |
| PV7 | PV4's values with the first installment marked `paid: true` in the block as well as listed in `stillOwed` | Ok. The rebuilt `c4` has the entry and `paid` `[]`: the later answer replaces the earlier |
| PV8 | PV2's values with `stillOwed` removed and the line's date left as 2026-12-05 | Ok. The rebuilt cost is unanswered, and the forecast is partial with `[pastCostUnanswered]` |
| PV9 | A cost line whose `addCost` is rejected (an empty label) and which holds an entry | One error on that line, `labelEmpty`, and no second error for the entry |
| PV10 | PV2's values with two entries on the Family contribution line, `{ date: '2026-12-05', on: '2026-12-07' }` then `{ date: '2026-12-05', on: '2026-12-09' }` | Ok. The rebuilt `Family contribution` holds the one entry with `on` 2026-12-09: the later entry replaced the earlier one |

### The words, and the suites

| Row | Input or state | Expected outcome |
|---|---|---|
| G1 | `describeMissing({ reason: 'pastCostUnanswered', costId: 'c4' }, labelOf)` with the label `Family contribution` | `Family contribution, due before the count, not marked paid or still owed`. `missingGroup` returns `doesNotInclude` |
| G2 | `formatMoney` of a partial with `missing` `[costAmountMissing c5, pastCostUnanswered c5]` (label `Phone`) | The one line `does not include: Phone, amount not known; Phone, due before the count, not marked paid or still owed` |
| G3 | `describeCost` of the PV2 `Family contribution` line with the plan from 2026-12-01. Then with two entries. Then with `on` 2026-12-20 | `$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make; Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7`. Two entries add two parts, each starting `Still owed: `. The 12-20 entry prints `counts on Sun Dec 20, 2026`. A line with no entry prints as before |
| X1 | The suites `forecast-fixtures`, `payment-methods`, `card-access`, `return-values`, `apply`, `format-money`, `words`, `week-sheet`, `timing-request` and `hardship`, apart from the rows this ticket adds | Pass with no edit to any expected value |
| X2 | `vp run check` | Passes, including lint and the static bans. No file added reads a clock, storage, the address or the console, and the working name appears in no added file |
| X3 | `git diff --name-only` for the ticket | Lists only the files under Target files. None is under `src/ui/`, `src/packages/sheets/`, `src/packages/content/`, `e2e/` or `scripts/`. No screen is added, so this ticket has no keyboard, 360px, error-field or seeded-journey row, and no field is typed, so the seeded journey gains no seed |
| X4 | The page cap | Dana's filled week sheet stays at 4 pages: the `week-sheet` browser cases K1 and K2 pass with no edit. No sheet code changes, and a cost line grows only when its cost has a `stillOwed` entry. Ticket 28's journey checks the page count of a sheet printed after an update, and stops to ask the owner if it passes 4 pages for Dana's Day 7 return |

## Left to later tickets

- Ticket 27 fills its re-entry form from `ReturnCost.stillOwed` field by field and never parses the copy-by-hand text. Where the text reads `Still owed: Day 5, Sat Dec 5, counts on Day 7, Mon Dec 7`, the two days are typed as two separate fields. After `fromReturnValues` it asks about every unanswered past cost with `answerPast`, using `updateQuestions` for the list. It starts the session with Day 1 locked, as `fromReturnValues` already does.
- Ticket 28 builds Update from today on these rules. It reads `updateQuestions` for what to ask and `updateDayState` for the after-end choices, and it sends `updateFromToday`, never `replaceSnapshot`. It then sends `markPaid` and `unmarkPaid` for today's costs, as rows E1 and E2 do, on a working copy of the session that it stores only when every command was accepted. It owns the words for each new rejection kind and for the questions, the rule that a same-day update asks before replacing, the question for a saved withdrawal that the new card line stops counting (`forecast` already lists it in `withdrawalsNotApplied`), the choice after the plan end, the check on the employer's pay method, and the page count of a sheet printed after an update. Starting a new plan after the plan end is `clear` and then the entry screen. This ticket adds no command for it.
- Tickets 17 and 19 map the rejections of tickets 16 and 18 to words. They have nothing to add for this ticket's kinds.

## Readings

The spec, the PRD, the design and the owner's decisions do not settle these. The ticket is built on the default.

| Reading | Default taken |
|---|---|
| What counts as a past cost that needs an answer | A one-time occurrence with a known date before the count day: the cost's own date, or each installment in effect when a timing request has been agreed. A daily cost is never asked about, because its past days are already in the balances the person typed. An unscheduled cost keeps its own line |
| Where "unanswered" is kept | Nowhere. It is derived: a past, unpaid, uncarried one-time occurrence. This makes silent dropping impossible whichever command moved the count, and it needs no stored state |
| How "still owed" is stored | An optional `stillOwed` list on the cost, keyed by the occurrence's date. No schedule, request or amount is rewritten, so the request's original, proposed and effective terms stay as they were and the later payment is never charged twice |
| Which day "still owed" may name | Any real date on or after the count's day, including a day after the plan end, where it is listed as owed later. The default day is the count's day |
| A carry whose day has passed at a later count | It is asked again. The occurrence is unanswered, and the sheet prints it with no `Still owed` part |
| Paid and still owed for one occurrence | One answer holds at a time. A later answer replaces the earlier one, and `markPaid` clears a carry |
| Whether `drop` removes the cost | Yes, as `removeCost` does. It is refused with `dropNotAllowed` for any cost that has a timing request or the hardship request, whatever its status. This extends the owner's rule for deferred installments to the cost of a hardship request, so an obligation tied to a request is never deleted by an answer |
| What an answer costs when an update fails halfway | Nothing. The command is atomic, and the screen applies the paid marks on a working copy |
| Card access at an update | The command's `access` is the person's answer, and null is stored as `unknown`. The earlier snapshot is never read |
| A same-day second count | Allowed, as `replaceSnapshot` allows it. Every withdrawal dated that day is asked again |
| When the screen offers 21 days | Only when 21 days would bring the date inside the plan: a 14 day plan and a date up to Day 21. Beyond that the screen offers a new plan only. The offer is read from `updateDayState` |
| What a new plan keeps | Nothing. It is `clear` and the entry screen, and this ticket adds no command for it |
| `extendPlan` when Day 1 is locked | Allowed. The lock protects the plan start, and the person confirms the extension |
| The amount shown for a past installment | The stored installment, or the cost's own amount. A confirmed hardship payment is not shown there, though the forecast uses it |
| Person-facing words | Two strings are fixed here: the `pastCostUnanswered` line and the `Still owed` part of a cost line. Words for rejections and questions are ticket 28's |
| A paper line holding both a paid mark and a still-owed entry | Rebuilt as still owed. The sheet this ticket writes never holds both |
| A past cost added after the count | Asked about like any other. A one-time cost dated between the plan start and the count is accepted by `addCost`, as it always was |
| Blocked by | 03, 05, 16, 18 and 19: the still-owed answers are sent after 19's hardship block in `fromReturnValues`, and `toReturnValues` adds `stillOwed` in the branch of `costLines` where 19's `keepsLine` keeps a request's line |
| Which rows go where | Rows E, U, C, W, P, D, N, A and F are in `return-update.test.ts`. The paper rows are `PV1` to `PV10` in `return-values.test.ts` and the word rows `G1` to `G3` in `format-money.test.ts` and `words.test.ts`. The ids differ from the ids other tickets add to the same files (`R`, `T`, `M`), so a Done note names one row each |
| A past cost of a kind that may be disputed | `Still owed` is the person's own answer to a question about a cost they listed, and it is shown for every kind of cost. The two fixed strings state what the figure leaves out and what the person said. Neither tells anyone to acknowledge or pay a debt, and neither is checked for tone beyond the banned-phrase patterns, which both pass by hand. The owner reads both strings with the other fixed words |
| A stale carry | An entry whose `on` has passed stays stored on the cost until the person answers again. Only `toReturnValues` leaves it out. This keeps `apply` from rewriting a cost in a count it was not asked to change |
| A shorter plan with a carry beyond its end | `setPlan` is unchanged. A carry dated after the new end is listed as owed later, so it needs no rejection |
| A reported hardship extra | Never asked about and never flagged. It is dropped when dated before the count, as ticket 18 says. `updateQuestions` does not list it |
| An unscheduled cost at an update | Never asked about, because it has no date to be before the count. It keeps its own `costDateMissing` line (row P23) |

## Comments
- Done 2026-12-03: `vp run check` exit 0 on the working tree over 43782d1 (1393 unit tests in 68 files, 5 todo; export checks pass; Chromium 347 passed, 2 skipped; WebKit 345 passed, 4 skipped).
  - Matrix: E1-E4, E6, E7, U1-U10, C1-C6, W1-W7, P1-P23 (P11's hardship case only at the apply level), D1-D6, N1 (commands 1-19, 24, 25), A1-A5, F1-F5, F7, PV1-PV11, G1-G3, X1-X4. Seen failing first: most rows. Never seen failing: E3, E7, A1, A2, A4, A5, D5, F1, F3, PV1, PV6, PV8, PV9, G1, G2. A mutation run by the reviewer (17 one-line changes) made tests fail on 15; both survivors are now covered.
  - Unverified, blocked by deferred tickets 18 and 19 (the owner chose to defer them on 2026-12-03): E5, P11's third case (Renee), N1 commands 20-23, F6 (todo). The ticket's rule that every row runs is therefore not fully met until those tickets are built.
  - Readings: the hardship rules read `session.hardshipRequest?.costId`, which is always null until ticket 18; `dropForbidden` is exported; the step-7 rejection order follows the spec word for word.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Applied: only a one-time cost carries a still-owed entry, so a past daily occurrence is never charged twice (F7 failed first); the hardship branches are tested with a literal request; a failed move to `countedOn` no longer adds a false still-owed error (PV11 failed first).
  - Oracles: the AC7 Day 7 end at $70 down to $0, the mid-Day-7 $74, and the agreed $37 with pay usable on Day 22 all match the PRD.
