# 05: Card access, withdrawals, snapshots

**What to build:** Three things a person relies on when card money and cash change hands. First, a cash withdrawal from the card is recorded as a transfer: the card falls by the cash received plus the fee, cash rises by the cash received, and only the fee is lost. A withdrawal that the balances already include is never applied twice. Second, a later count of the person's money replaces the starting point without moving the plan dates, and card access is given again with each count, so money on a card that cannot be used never counts as usable. Third, the numbered values a person copies from paper rebuild the same forecast: this ticket writes the return-values type for plan inputs and the pair of functions that turn a session into those values and back.

**Blocked by:** 04

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** f07e01d07da80956b7812d374dea88455eb9a5a9

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Forecast rules (withdrawals, usable total, the Day 1 lock); Domain model (snapshot, withdrawal, return snapshots); Sheets and print (the return block table, lines 1 to 9 and on, and the round trip); Session and updates (Continue my work, Update from today); Module layout (the frozen contracts, ticket 05); Open Points rows on the Day 1 lock and on an update dated outside the plan; Testing Decisions. PRD: FR03, FR06, FR07, AC3, AC8, AC11. `CONTEXT.md`: Domain terms (money snapshot, usable total, return values). `.agents/rules/product-invariants.md`: 1, 2, 4, 5, 9. Ticket 03: Types, Functions, Fixtures. Ticket 04: rules U1 to U12. Review round 2: F105, F107.

- [x] `apply` builds `addWithdrawal`, `editWithdrawal`, `removeWithdrawal`, `setWithdrawalReflected` and `replaceSnapshot` as written below, and none of the five calls `unbuilt()` any more.
- [x] `forecast` follows rule W1 below, and the `unbuilt()` call that ticket 03 marks "Built in 05" is removed. The only `unbuilt()` calls left in `forecast` are the two that ticket 18 owns.
- [x] `src/packages/domain/return-values.ts` holds the types and the two functions in the Return values section, and `index.ts` exports them.
- [x] The named checks pass: `pnpm check` runs the unit suite `card-access` (file `src/packages/domain/card-access.test.ts`) and the unit suite `return-values` (file `src/packages/domain/return-values.test.ts`), with the round trip on every fixture scenario that needs no request.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Row W18 is added to `forecast-fixtures.test.ts`, and that suite and `payment-methods` still pass with no other change.
- [x] No type, field or name from ticket 03 is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] No expected value is edited to match the code. Rows C1 to C5 and W1 use the PRD's literals.
- [x] The plan's start and end dates are the same before and after every `replaceSnapshot`.
- [x] Nothing in this ticket writes to storage, an address or a request. The return values are a plain object in memory.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/apply.ts` | Build the four withdrawal commands and `replaceSnapshot` |
| `src/packages/domain/forecast.ts` | Add rule W1 and fill `withdrawalsNotApplied` |
| `src/packages/domain/return-values.ts` | New. The types and the two functions |
| `src/packages/domain/index.ts` | Export the new types and functions |
| `src/packages/domain/card-access.test.ts` | New. Rows C1 to C7, W1 to W17, S1 to S8 |
| `src/packages/domain/return-values.test.ts` | New. Rows R1 to R21 |
| `src/packages/domain/forecast-fixtures.test.ts` | Add row W18 |

## Withdrawal rules

These settle the withdrawal edge cases. The types are in ticket 03.

`addWithdrawal` and `editWithdrawal` run these checks in order. `editWithdrawal` first gives `unknownWithdrawal` for an id that does not exist.

1. No plan gives `noPlan`. No snapshot gives `noSnapshot`.
2. `on` must be a valid date, else `dateInvalid` with field `on`.
3. `cashReceived` must be an integer from 1 to `MAX_CENTS`, else `amountInvalid` with field `cashReceived`. The cash received is always known, and zero is rejected.
4. The fee must not be `notApplicable`, else `notApplicableNotAllowed` with field `fee`. A known fee must be an integer from 0 to `MAX_CENTS`, else `amountInvalid` with field `fee`. A fee may be `unknown` or `notEntered`.
5. A date after the plan end gives `withdrawalAfterPlanEnd`.
6. The stored `reflected` flag is set by the date:
   - A date before the snapshot's as-of date is stored as reflected. This covers a date before the plan start. The value sent is ignored.
   - A date equal to the as-of date uses the value sent. A value of null gives `reflectedNotAnswered`, because the person has to be asked.
   - A date after the as-of date is stored as not reflected. The value sent is ignored.
7. When the stored flag is not reflected: no card gives `withdrawalNoCard`, and card access that is not `available` gives `withdrawalCardNotUsable`. A card with access `available` and an amount that is not known is accepted.

`addWithdrawal` appends the withdrawal with id `'w' + nextId`, raises `nextId` by 1 and returns the id as `createdId`. `editWithdrawal` keeps the id.

`removeWithdrawal` gives `unknownWithdrawal` for an id that does not exist, and otherwise removes it.

`setWithdrawalReflected` gives `unknownWithdrawal` for an id that does not exist. When the withdrawal's date is not the snapshot's as-of date it gives `reflectedFixedByDate`. When the new value is false, check 7 applies. Otherwise it stores the value.

In the forecast:

- A withdrawal larger than the card balance is accepted. The card ledger goes below zero, which shows as the card running short, and combined loses only the fee.
- Two withdrawals on one day both apply.
- A fee that is not known follows ticket 04's rule U12.
- W1. A withdrawal that would apply, when there is no card or card access is not `available`, is not applied to any ledger: cash does not rise. Its id is listed in `withdrawalsNotApplied`, in the order of `input.withdrawals`. This state arises when a snapshot is changed after the withdrawal was recorded. With access `available` and a card amount that is not known, the withdrawal applies: cash rises by the cash received, and card and combined stay `unavailable`.

## Snapshot rules

`setSnapshot`, from ticket 03, corrects the amounts of the current count and keeps its date. `replaceSnapshot` records a new count on the same day or a later day.

`replaceSnapshot` runs these checks in order:

1. No plan gives `noPlan`. No snapshot gives `noSnapshot`.
2. `asOf` must be a valid date, else `dateInvalid` with field `asOf`.
3. `asOf` outside the plan window gives `asOfOutsidePlan`.
4. `asOf` before the current snapshot's as-of date gives `asOfBeforePrevious`. The same date is allowed.
5. The time, the cash amount and the card amount are checked as `setSnapshot` checks them.

Effect:

- The snapshot becomes the new date, time, cash and card. With a card amount of `notApplicable`, access is stored as `unknown`.
- Card access is taken from the command every time. It is never carried over from the snapshot it replaces.
- Every withdrawal dated before the new as-of date becomes reflected. A withdrawal dated on or after it keeps its flag.
- The plan, `dayOneLocked`, the costs with their paid marks, the income expectation, the requests and the action records are unchanged.
- Newly usable money enters only this way. No command adds income, and a pending request, transfer or check adds nothing.

Ticket 26 adds the question about an unpaid one-time cost dated before the new count. Until then such an occurrence is dropped, as ticket 03's rule 5 says.

## Return values

This is the contract for plan inputs, frozen at the end of phase 1. Tickets 16 to 19 and 22 extend it with request blocks and action summaries, as optional fields. Ticket 23 prints source versions and the check line on the sheet and adds no field.

```ts
// src/packages/domain/return-values.ts
import type {
  Amount, AssignedPocket, CardAccess, Cents, CostKind, DailyLast, IncomeExpectation,
  IssuerRelation, LocalDate, PermittedMethod, Rejection, Session,
} from './types'

export type ReturnSchedule =
  | { kind: 'once'; on: LocalDate }
  | { kind: 'noDate' }
  | { kind: 'daily'; first: LocalDate; last: DailyLast }

/** Line 7. A withdrawal that the printed balances do not include yet. */
export type ReturnWithdrawal = { on: LocalDate; cashReceived: Cents; fee: Amount }

/** Lines 9 and on. One line for each cost still owed. */
export type ReturnCost = {
  line: number
  label: string
  amount: Amount            // known or unknown
  schedule: ReturnSchedule
  permitted: PermittedMethod
  assigned: AssignedPocket
  kind: CostKind
  issuer: IssuerRelation
}

export type ReturnValues = {
  planStart: LocalDate            // line 1
  planLength: 14 | 21             // line 2
  countedOn: LocalDate            // line 3
  countedTime: string | null      // line 3. Printed, never typed, never read back
  cash: Amount                    // line 4: known or unknown
  card: Amount                    // line 5: known, unknown, or notApplicable for "No card"
  cardAccess: CardAccess | null   // line 6: null when there is no card
  withdrawals: ReturnWithdrawal[] // line 7: empty when no withdrawal has a line
  income: IncomeExpectation | null // line 8
  costs: ReturnCost[]             // lines 9 and on, numbered from 9
}

export type ReturnError = { line: number; rejection: Rejection }
export type FromReturnResult =
  | { ok: true; session: Session }
  | { ok: false; errors: ReturnError[] }

export function toReturnValues(session: Session): ReturnValues | null
export function fromReturnValues(values: ReturnValues): FromReturnResult
```

### toReturnValues

Returns null when the session has no plan or no snapshot. Otherwise:

- Lines 1 to 3 are the plan start, the plan length, and the snapshot's as-of date and time.
- Line 4 is the cash amount. Line 5 is the card amount. An amount of `notEntered` becomes `unknown`, because paper has no way to say "not entered".
- Line 6 is the card access, or null when the card amount is `notApplicable`.
- Line 7 holds each withdrawal that is not reflected and is dated on or after the as-of date, in stored order, and only when the card amount is not `notApplicable` and card access is `available`. A withdrawal the forecast lists in `withdrawalsNotApplied` has no line. A fee of `notEntered` becomes `unknown`.
- Line 8 is the income expectation as stored, or null.
- Cost lines, in stored order, numbered from 9 with no gaps:
  - A once cost with no date is one line with schedule `noDate`.
  - A once cost whose date is marked paid has no line. Tickets 16 to 19 add the rule that keeps the line of a paid cost that a request names.
  - Any other once cost is one line with its date, whether that date is before the as-of date, inside the plan or after the plan end.
  - A daily cost is one line whose range starts at its first unpaid day on or after the as-of date and keeps its last day, `planEnd` included. Days before the as-of date are left out.
  - When a daily cost has a paid day after its first unpaid day, it is written as one line for each unbroken run of unpaid days, each with the same label. Every run but the last ends on a fixed date. The last run keeps the cost's own last day. A daily cost with no unpaid day on or after the as-of date has no line.
  - `permitted`, `assigned`, `kind` and `issuer` are copied. An amount of `notEntered` becomes `unknown`.

### fromReturnValues

Builds a session by sending commands through `apply`, starting from `emptySession`, in this order: `setPlan` with lines 1 and 2; `setSnapshot` with lines 4 to 6 and a null time; `replaceSnapshot` with line 3 as the date and the same amounts, only when line 3 differs from line 1; one `addCost` for each cost line, in line order; one `addWithdrawal` for each line 7 entry, with `reflected` false; `setIncome` when line 8 is not null; and `lockDayOne` last.

- A `cardAccess` of null with a card amount that is not `notApplicable` is an error on line 6 with rejection `{ kind: 'amountInvalid', field: 'card' }`. With no card, the access sent in the command is `unknown`.
- Each rejection is collected as a `ReturnError` with the line it came from: 1 for the plan, 3 for the counted-on day, 4 or 5 for the snapshot by its field, 6 for the access error above, 7 for a withdrawal, 8 for income, and the cost's own line number. When any error was collected the result is `{ ok: false, errors }` in line order and no session is returned.
- A rejected `setPlan` is reported on line 1 and ends building: no later command is sent. The line 6 error, or a rejected `setSnapshot`, ends building the same way. A `setSnapshot` rejection is reported on line 4 when its field is `cash` and on line 5 when its field is `card`. A rejected `replaceSnapshot` is reported on line 3 and building goes on with the costs, withdrawals and income, each rejection reported on its own line, so that every bad line after the snapshot is reported. `lockDayOne` is sent only when no error was collected. No error is ever reported with `noPlan` or `noSnapshot`.
- A line 7 date before the counted-on day is accepted and stored as reflected, as the withdrawal rules say, so it changes nothing.
- The rebuilt session has `fictional` null, `dayOneLocked` true, no requests and no action records. The cost ids are `c1`, `c2` and so on in line order.
- `countedTime` is ignored.

### The round trip

For a session S with a plan and a snapshot, let V be `toReturnValues(S)` and S2 the session from `fromReturnValues(V)`.

- `forecast(toForecastInput(S2))` equals `forecast(toForecastInput(S))` in `window`, `asOfDay`, `days`, `usableTotal`, `endBalance`, `gapCents`, `firstShortDay`, `pocketShortfall`, `unresolved`, `unscheduled` and `owedLater`, once every cost id in both results is replaced by its cost's label, counting entries of one list that are equal after that replacement once, and treating the two kinds `unknown` and `notEntered` as one. The counting rule is needed because a daily cost written as two runs comes back as two costs with one label.
- `toReturnValues(S2)` deep-equals V with `countedTime` set to null.

The test file holds one helper that does the id-to-label replacement and drops the repeated entries. It is test code only.

## I/O and edge cases

Rows C1 to C5 and W1 use the PRD's literals. Other rows use base B from ticket 04: a 14 day plan from 2026-12-01, a snapshot on 2026-12-01 with cash $100 and card $50 with access `available`, and nothing else unless the row adds it.

| Row | Input or state | Expected outcome |
|---|---|---|
| C1 | A snapshot with cash $0 and card $50 with access `unavailable` | `usableTotal` is complete $0. Card is `unavailable` with `cardAccessUnavailable`. Combined is complete $0 on every day |
| C2 | The C1 session with an action record added to it as plain data, and with an income expectation of a known $50 | `toForecastInput` deep-equals the one from C1, and `usableTotal` is still $0. A pending or unusable check has no way into the input |
| C3 | The C1 session, then `replaceSnapshot` on the same date with cash $50 and card known $0 with access `available` | ok. `usableTotal` is complete $50. Combined Day 1 is $50. The $50 is counted once |
| C4 | A snapshot with cash $0 and card $50 with access `unknown` | `usableTotal` is partial $0 with `cardAccessUnconfirmed` |
| C5 | The round trip on a session with card $50 and access `unavailable`, then `unknown`, then `available` | `cardAccess` in the values and the access in the rebuilt snapshot equal the first session's in all three cases |
| C6 | `replaceSnapshot` on a session whose card access was `available`, sending access `unknown` | The stored access is `unknown`. Nothing is carried over |
| C7 | `replaceSnapshot` sending a card amount of `notApplicable` with access `available` | ok. The stored access is `unknown` and the card ledger is `none` |
| W1 | A plan from 2026-12-01, `setSnapshot` cash $40 and card $140 available, then `addWithdrawal` on 2026-12-01, cash received $100, fee known $2, reflected false | ok, `createdId` is `w1`. Day 1 is cash $140, card $38, combined $178. `usableTotal` is $180 |
| W2 | Base B, `addWithdrawal` on 2026-12-01 with reflected null | Rejected `reflectedNotAnswered`. The session is the same object |
| W3 | Base B, `addWithdrawal` on 2026-12-01, cash received $40, fee $2, reflected true | ok. Day 1 is cash $100, card $50, combined $150. Nothing is applied |
| W4 | Base B, `addWithdrawal` on 2026-11-28 with reflected false | ok. Stored as reflected. The forecast is unchanged |
| W5 | Base B, `addWithdrawal` on 2026-12-15 | Rejected `withdrawalAfterPlanEnd` |
| W6 | Base B, `addWithdrawal` on 2026-12-03, cash received $40, fee $2, reflected true | ok. Stored as not reflected. Day 2 is cash $100, card $50. Day 3 is cash $140, card $8, combined $148 |
| W7 | A session with no card, `addWithdrawal` on a later plan day | Rejected `withdrawalNoCard` |
| W8 | Sessions with card access `unavailable` and with card access `unknown`, `addWithdrawal` on a later plan day | Both rejected `withdrawalCardNotUsable` |
| W9 | A session with no card, `addWithdrawal` on 2026-11-28 | ok. It is stored as reflected, so the card check does not apply |
| W10 | Base B, `addWithdrawal` with cash received 0, with −100, and with 1.5 | Each rejected `amountInvalid`, field `cashReceived` |
| W11 | Base B, `addWithdrawal` with fee `notApplicable`, and with a known fee of −1 | `notApplicableNotAllowed` field `fee`. `amountInvalid` field `fee` |
| W12 | Base B, `addWithdrawal` on 2026-12-02, cash received $80, fee $2 | ok. Day 2 is cash $180, card −$32, combined $148. `pocketShortfall` is card, Day 2, −$32 |
| W13 | Base B, two withdrawals on 2026-12-02, each cash received $20 with fee $1 | Day 2 is cash $140, card $8, combined $148 |
| W14 | Base B, `addWithdrawal` on 2026-12-02 with fee `unknown` | ok and stored. The forecast matches ticket 04's row U24 |
| W15 | Base B with a withdrawal on 2026-12-03 that is not reflected, then `setSnapshot` with a card amount of `notApplicable` | ok. `withdrawalsNotApplied` holds the withdrawal's id. Cash Day 3 is $100. Card is `none` |
| W16 | Base B with a withdrawal on 2026-12-01 and one on 2026-12-03: `setWithdrawalReflected` true on the first, then on the second; `editWithdrawal` and `removeWithdrawal` with id `w99` | ok for the first, with the flag stored. `reflectedFixedByDate` for the second. `unknownWithdrawal` for both `w99` commands |
| W17 | Base B with access `available` and the card amount `unknown`, `addWithdrawal` on 2026-12-02, cash received $40, fee $2 | ok. Cash Day 2 is complete $140. Card and combined are `unavailable` with `cardAmountMissing`. `withdrawalsNotApplied` is empty |
| W18 | In `forecast-fixtures.test.ts`: Dana's pre-withdrawal session built by commands twice, once with the four costs before the withdrawal and once with the withdrawal first | Both forecasts are equal after ids are replaced by labels, and both give combined Day 7 $33, Day 14 −$37 and first short Day 11 at −$7 |
| S1 | `replaceSnapshot` on a session with a plan and no snapshot, and on `emptySession` | `noSnapshot`. `noPlan` |
| S2 | Base B, `replaceSnapshot` with `asOf` 2026-12-15, and with 2026-11-30 | Both rejected `asOfOutsidePlan` |
| S3 | Base B moved to 2026-12-07 by `replaceSnapshot`, then `replaceSnapshot` with `asOf` 2026-12-05 | Rejected `asOfBeforePrevious`. A second `replaceSnapshot` on 2026-12-07 is ok |
| S4 | Base B, `replaceSnapshot` on 2026-12-07 | The plan is still 2026-12-01 for 14 days. The forecast's `window.end` is 2026-12-14, `asOfDay` is 7 and `days` has 8 entries |
| S5 | Base B with a withdrawal on 2026-12-03 that is not reflected, then `replaceSnapshot` on 2026-12-04 | The withdrawal is now reflected, and the forecast from Day 4 does not apply it |
| S6 | The S5 session with the new snapshot dated 2026-12-03 instead | The withdrawal keeps its flag, not reflected, and applies on Day 3 |
| S7 | `replaceSnapshot` with cash `notApplicable`, and with a time of 21 characters | `notApplicableNotAllowed` field `cash`. `timeTooLong`. The session is the same object each time |
| S8 | `danaExampleSession` with `lockDayOne` sent, then `replaceSnapshot` on 2026-12-07 with cash $32 and card $38 available, with the Day 7 food and bus marked paid | ok. The costs, their paid marks, the income expectation and `dayOneLocked` are unchanged, and the plan dates are unchanged |
| R1 | `toReturnValues(danaExampleSession)` | `planStart` 2026-12-01, `planLength` 14, `countedOn` 2026-12-01, `countedTime` null, cash known $140, card known $38, `cardAccess` `available`, no withdrawals, income with amount unknown, expected on 2026-12-15, usable date unknown, method `unknown`, confirmed `no`, and four cost lines numbered 9 to 12: Food, Bus, Contact, Family contribution, with Food and Bus daily from 2026-12-01 through plan end |
| R2 | The round trip on `danaExampleSession` | Both round trip properties hold. The rebuilt forecast gives Day 7 $33, Day 14 −$37 and first short Day 11 at −$7 |
| R3 | The round trip on `reneeExampleSession` | Both properties hold. `card` is `notApplicable` and `cardAccess` is null. The rebuilt forecast gives Day 9 $20, Day 13 −$20, Day 14 −$30 and first short Day 12 at −$10 |
| R4 | The round trip on `danaPreWithdrawalSession` | Both properties hold. Line 7 has one entry: 2026-12-01, cash received $100, fee known $2. The rebuilt `usableTotal` is complete $180. Rebuilt Day 1 is combined complete $153, cash partial $136 and card partial $38, both with `costUnassigned` for Food and Contact. Day 7 combined is $33 and Day 14 is −$37 |
| R5 | The round trip on `danaPreWithdrawalCardFoodSession` | Both properties hold. The rebuilt forecast gives Day 5 cash −$40 and card $95 |
| R6 | `toReturnValues(emptySession)`, and of a session with a plan and no snapshot | null in both cases |
| R7 | The session of every fixture rebuilt by `fromReturnValues` | `dayOneLocked` is true, `fictional` is null, and the cost ids run `c1`, `c2` and so on in line order |
| R8 | A session whose cash is `notEntered` and that has a cost with amount `notEntered` | The values hold `unknown` for both. The forecast property holds |
| R9 | Dana's example after `replaceSnapshot` on 2026-12-07 with cash $32 and card $38, with food and bus marked paid on 2026-12-07 and contact marked paid on 2026-12-01 | `countedOn` is 2026-12-07. Food and Bus are each one line from 2026-12-08 through plan end. Contact has no line. Family contribution keeps its line, dated 2026-12-05, because it is not marked paid. The forecast property holds |
| R10 | The R9 session with bus not marked paid on 2026-12-07 and cash $36 | Bus is one line from 2026-12-07 through plan end. Food starts on 2026-12-08 |
| R11 | Base B with a daily cost of $5, permitted `cash` and assigned `cash`, from 2026-12-01 through plan end; `replaceSnapshot` on 2026-12-08 with the same amounts; 2026-12-09 marked paid | Two lines with the same label: daily 2026-12-08 to a fixed 2026-12-08, and daily 2026-12-10 through plan end. The forecast property holds |
| R12 | A daily cost with a fixed last day of 2026-12-10, counted on 2026-12-08, with 2026-12-08 to 2026-12-10 all marked paid | The cost has no line. The later lines are numbered with no gap |
| R13 | A once cost with no date, and a once cost dated 2026-12-20 on a 14 day plan | Lines with schedule `noDate` and with the date 2026-12-20. After the round trip the first is in `unscheduled` and the second in `owedLater` |
| R14 | A daily cost with a fixed last day and one through plan end | The fixed date and `planEnd` are both kept through the round trip |
| R15 | A session with one reflected withdrawal and one that is not reflected | Line 7 holds only the one that is not reflected. The forecast property holds |
| R16 | A withdrawal that is not reflected with fee `unknown` | Line 7 carries the fee as `unknown`. After the round trip card and combined are partial with `feeMissing` |
| R17 | `fromReturnValues` with card known $50 and `cardAccess` null | Not ok. One error on line 6 with rejection `amountInvalid`, field `card` |
| R18 | `fromReturnValues` with `countedOn` 2026-12-20 on a 14 day plan from 2026-12-01, and a cost on line 10 with an empty label | Not ok. Two errors in line order: line 3 with `asOfOutsidePlan`, and line 10 with `labelEmpty` |
| R19 | `fromReturnValues` with a line 7 entry dated before `countedOn` | ok. The withdrawal is stored as reflected and the forecast does not apply it |
| R20 | `fromReturnValues` with `countedTime` set to `9:30 am` | ok. The rebuilt snapshot's time is null |
| R21 | The W15 session | `withdrawals` in the values is empty, `card` is `notApplicable` and `cardAccess` is null. Both round trip properties hold |

## Comments

- Done 2026-11-30: `vp run check` exit 0 on e6b9891, rerun by the coordinator (341 unit tests in 15 files, 35 Chromium browser tests); matrix: C1 to C7, W1 to W17 and S1 to S8 in `card-access.test.ts`, R1 to R24 and the C5 round trip in `return-values.test.ts`, W18 in `forecast-fixtures.test.ts`, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, fixed in f894b37 and e6b9891 (the round trip ignores withdrawal ids as it does cost ids, row R22; cost lines are rebuilt in line order, row R23; a daily run ends on a fixed date when the cost's own last day is paid, row R24; W14 fully asserted). No addition to `types.ts`. Departures: the unbuilt-commands test was removed because no command is unbuilt; `setWithdrawalReflected` returns `noSnapshot` with no snapshot; tests were written after the code, against the ticket's literals. Carried forward to ticket 28: a same-day `replaceSnapshot` keeps an unreflected withdrawal, so the screen must ask whether the new count already includes it (row S6). Known loss: a withdrawal that was not applied has no return line. unverified: the Day 7 and Day 9 return fixtures' round trip, which needs tickets 16 and 18.
