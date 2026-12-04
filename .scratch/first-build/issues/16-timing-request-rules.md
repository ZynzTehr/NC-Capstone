# 16: Timing-request rules

**What to build:** The rules for a voluntary timing request in `src/packages/domain/`, with no screen. A person can ask to split or move one voluntary household payment. The plan changes only when they report that someone agreed. A refusal or no answer keeps the original terms and all work. The same ticket lets a request travel on paper: the return values carry it, and a session rebuilt from them has the same forecast. Unit tests sit in `src/packages/domain/timing-request.test.ts`, with the paper rows added to `src/packages/domain/return-values.test.ts`.

**Blocked by:** 03, 05

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** 6cf2c1dc5f7c954dfaf2a75742b5e1b120ca1be4

**Phase:** 3

**Verify:** 2

**Decision references:** spec Requests (timing request), Forecast rules, Domain model, Module layout (frozen contracts), Sheets and print (the return block table, the request block row), Open Points (a cost that has a request; one-time costs only; a past deferred installment); PRD FR04a, FR06, AC4, AC7, the Dana fixture; product invariants 1, 3 and 4; review finding F109; owner decision 9 of 2026-12-01 (requests join the return values).

- [x] `apply` accepts five new commands: `addTimingRequest`, `editTimingRequest`, `setTimingStatus`, `setTimingAgreedInPart` and `removeTimingRequest`, with the checks and effects written under Commands. Every rejection is a typed kind from the list under Types added to `types.ts`, and a rejection returns the same session object.
- [x] A request is accepted only for a one-time `voluntaryHousehold` cost with a known amount of at least $1 and a known date. A daily cost, any other kind, an unknown or not-entered amount, a $0 amount and an unknown date are each a typed rejection with the session untouched.
- [x] A `courtOrdered` or `uncertain` cost is rejected with `timingKindNotAllowed` and keeps its date and amount.
- [x] There is one request per cost. A second `addTimingRequest` on the same cost is rejected with `timingRequestExists`.
- [x] A split is two installments: the first on the original date and the second on one later date. A full move is one installment on a later date. In both, each installment is at least $1, the later date is after the original date, and the installments total the original amount, or the command is rejected.
- [x] Original, proposed and effective installments are separate. While the status is `drafted`, `asked`, `refused` or `noAnswer` the original terms are in effect and `toForecastInput` adds nothing for the cost.
- [x] `agreedInFull` makes the proposed installments effective. `agreedInPart` makes the agreed installments the person enters effective, under the same shape and total rules.
- [x] Any status can follow any other. The proposed installments and the agreed-in-part installments are kept when the status moves away and back.
- [x] `effectiveInstallmentsOf(session)` in `timing-request.ts` builds the list and `toForecastInput` fills `effectiveInstallments` with it: one entry for each request whose status is `agreedInFull` or `agreedInPart`. The forecast replaces the cost's own occurrence with them once, so the later payment is never charged in addition to the full original.
- [x] An installment after the plan end is listed as owed later and stays out of the end balance.
- [x] While a cost has a request, `apply` rejects `editCost` that changes its amount, date or kind, and rejects `removeCost`, with `costHasRequest`, until the request is removed. Other edits to the cost are accepted and keep its paid marks.
- [x] A paid mark on a cost that has a request must fall on an installment in effect. The marks are cleared whenever the installments in effect change, so a mark never changes meaning.
- [x] `ReturnValues` gains the optional field `timingRequests`. `toReturnValues` keeps the line of a one-time cost that a request names even when its date is marked paid, and writes one request block for each request. `fromReturnValues` rebuilds the requests through `apply`. The round trip holds for every request scenario below, including Dana's Day 7 end and mid-day returns.
- [x] The request scenarios are added to the fixtures as sessions. Every expected value in a test is a literal from the PRD's Dana table, or worked by hand in this ticket, and is never edited to fit the code.
- [x] Anything added to a contract frozen in ticket 03 or 05 is an addition. A rename, a removal or a change of meaning stops the ticket, which asks the owner.
- [x] A request is named by its cost id alone, and the rule under Which request a screen shows holds: no domain value says which request is current, so the answer after Back and Forward depends on the session and the cost id only. Rows N1 and N2 pass.
- [x] Nothing here writes to storage, an address or a request, and no person-facing word is added. The existing suites `apply`, `forecast-fixtures`, `payment-methods`, `card-access`, `return-values` and `week-sheet` pass with no expected value changed.
- [x] Named check: unit `timing-request` passes in `vp run check`, with a row for a full move (E8, E9) and a row for a split (E3, E4).
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | Add five members to `Command` and the twelve rejection kinds listed under Types added to `types.ts`. Nothing else changes |
| `src/packages/domain/timing-request.ts` | New. The pure rules in the Contracts section |
| `src/packages/domain/apply.ts` | Handle the five commands. Add the request guard to `editCost` and `removeCost`. Change `markPaid` and keep paid marks in `editCost` as written under Cost commands |
| `src/packages/domain/to-forecast-input.ts` | Fill `effectiveInstallments` with `effectiveInstallmentsOf(session)` |
| `src/packages/domain/return-values.ts` | Add `ReturnInstallment`, `ReturnTimingRequest` and the optional `timingRequests`. Extend both functions as written under Return values, with the new `costLines` parameter `keepLine` and the private `keepsLine` |
| `src/packages/domain/fixtures.ts` | Add the eight sessions under Fixtures, written as literal data. `fixtures.ts` does not import `apply` |
| `src/packages/domain/index.ts` | Add `export * from './timing-request'` after the `session` line, which keeps the list in name order |
| `src/packages/domain/timing-request.test.ts` | New. Rows E, A, S, G, P, F and N. Row X1 is the check itself |
| `src/packages/domain/return-values.test.ts` | Add rows T1 to T13. No existing test changes |

No file under `src/ui/` or `src/packages/sheets/` changes, so no sheet grows and the week sheet's page cap of 4 pages for Dana is untouched. No screen can create a request until ticket 17, and `entry-form.ts` keeps its `default` message for the new rejection kinds until then.

## Contracts

### Types added to `types.ts`

```ts
// added to the Command union
  | { type: 'addTimingRequest'; costId: CostId; proposed: Installment[] }
  | { type: 'editTimingRequest'; costId: CostId; proposed: Installment[] }
  | { type: 'setTimingStatus'; costId: CostId; status: TimingStatus }
  | { type: 'setTimingAgreedInPart'; costId: CostId; agreed: Installment[] }
  | { type: 'removeTimingRequest'; costId: CostId }

// added to the Rejection union
  | { kind: 'timingKindNotAllowed' }
  | { kind: 'timingCostDaily' }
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
```

No existing type changes. `TimingRequest` is used as ticket 03 wrote it. None of the five commands creates an id, so `createdId` is null and `nextId` does not change. A request is named by its cost id.

### `src/packages/domain/timing-request.ts`

It imports only from files in `src/packages/domain/`. It reads no clock and changes no input.

```ts
export type TimingOriginal = { ok: true; original: Installment } | { ok: false; rejection: Rejection }

/** The checks that decide whether a cost can have a request, and the original installment it gives. */
export function timingOriginal(cost: DatedCost): TimingOriginal

/** The shape, date, amount and total checks for a proposed or an agreed list. Null when the list passes. */
export function timingInstallmentsRejection(original: Installment, list: readonly Installment[]): Rejection | null

/** The installments the forecast follows now: the original for drafted, asked, refused and noAnswer,
 *  the proposed ones for agreedInFull, the agreed ones for agreedInPart. A fresh array of fresh objects.
 *  Throws a RangeError for the status agreedInPart with agreedInPart null, which apply never stores. */
export function installmentsInEffect(request: TimingRequest): Installment[]

/** True when both lists have the same length and the same date and cents at every place. */
export function sameInstallments(a: readonly Installment[], b: readonly Installment[]): boolean

export function findTimingRequest(session: Session, costId: CostId): TimingRequest | undefined

/** One { costId, installments } for each request in stored order whose status is agreedInFull or agreedInPart,
 *  with installments as installmentsInEffect gives them. toForecastInput fills effectiveInstallments with it. */
export function effectiveInstallmentsOf(session: Session): EffectiveInstallments[]
```

`EffectiveInstallments` is the existing type in `types.ts` and is added to this file's type imports. Ticket 26 imports `effectiveInstallmentsOf` and does not define it. The file imports only types and `dates.ts`, so no import cycle can form.

`timingOriginal` checks in this order and returns the first failure:

1. The kind is not `voluntaryHousehold`: `timingKindNotAllowed`. This comes first so a court-ordered or uncertain cost, daily or not, is always refused as that kind.
2. The schedule is daily: `timingCostDaily`.
3. The amount is not `known`: `timingAmountUnknown`. This covers `unknown`, `notEntered` and `notApplicable`.
4. The known amount is 0: `amountInvalid` with field `amount`.
5. The date is unknown: `timingDateUnknown`.

When all pass, the original is `{ on: the date, cents: the amount }`.

`timingInstallmentsRejection` checks in this order and returns the first failure:

1. The list does not hold 1 or 2 installments: `timingInstallmentShape`.
2. Each installment in list order: a date that fails `isLocalDate` gives `dateInvalid` with field `on`. Cents that are not an integer from 1 to `MAX_CENTS` give `amountInvalid` with field `amount`. So a split cannot hide a full move behind a $0 first installment.
3. Two installments and the first is not on the original date: `timingInstallmentShape`.
4. The last installment's date is not after the original date, compared as dates: `timingLaterNotAfter`. With two installments this is the second. With one it is the only one, which is a full move.
5. The cents do not add up to the original cents: `timingTotalMismatch`.

### Commands

Each command runs its checks in order. A command stores copies of the installments it is given, each as `{ on, cents }` with no other key, and never keeps the caller's array.

| Command | Checks, in order | Effect |
|---|---|---|
| `addTimingRequest` | 1. No cost with that id: `unknownCost`. 2. `timingOriginal` fails: its rejection. 3. A request for that cost exists: `timingRequestExists`. 4. `timingInstallmentsRejection(original, proposed)` | Appends `{ costId, original, proposed, agreedInPart: null, status: 'drafted' }` to `timingRequests`. Nothing else changes |
| `editTimingRequest` | 1. No request for that cost: `unknownTimingRequest`. 2. Its status is `agreedInFull`: `timingRequestAgreed`. 3. `timingInstallmentsRejection(original, proposed)` | Replaces `proposed`. The status and `agreedInPart` are unchanged |
| `setTimingStatus` | 1. No request for that cost: `unknownTimingRequest`. 2. The new status is `agreedInPart` and the stored `agreedInPart` is null: `timingAgreedMissing` | Sets the status. `proposed` and `agreedInPart` are never touched. Setting the status it already has is accepted and changes nothing |
| `setTimingAgreedInPart` | 1. No request for that cost: `unknownTimingRequest`. 2. `timingInstallmentsRejection(original, agreed)` | Stores the list as `agreedInPart` and sets the status to `agreedInPart`. The proposed list is unchanged |
| `removeTimingRequest` | 1. No request for that cost: `unknownTimingRequest` | Removes the request. The cost is unchanged |

Paid marks follow one rule for all five. The marks on a cost that has a request belong to the installments in effect. Compare `installmentsInEffect` before and after the command, with `sameInstallments`. When they differ, the cost's `paid` becomes `[]`. When they are the same, `paid` is unchanged. For `removeTimingRequest` the list after is the original alone. A person who sees an installment come back as unpaid marks it again, so a payment is never read as covering more than it did.

So `drafted`, `asked`, `refused` and `noAnswer` move among each other with no change to the marks. A move into or out of an agreed status clears them, unless the installments in effect are equal.

### Cost commands

- `editCost`: after the existing `unknownCost` check, and before the cost checks, a request for that cost with a changed amount, date or kind gives `costHasRequest`. The cost is unchanged when the command's amount is `known` with the same cents, its schedule is `once` with a known `on` of the same date, and its kind is `voluntaryHousehold`. Anything else is a change. A new label, `permitted` or `assigned` is not a change. Ticket 18 adds its guard `costHasHardshipRequest` directly after this one, so the order is `unknownCost`, `costHasRequest`, `costHasHardshipRequest`, then the existing checks. When the edit is accepted and the cost has a request, `paid` is kept as it is. Without a request the existing filter to occurrence dates still applies.
- `removeCost`: after the existing `unknownCost` check, a request for that cost gives `costHasRequest`. Ticket 18 adds its guard `costHasHardshipRequest` directly after this one, so the order is `unknownCost`, `costHasRequest`, `costHasHardshipRequest`, then the existing checks.
- `assignCost` is unchanged. `unmarkPaid` is unchanged.
- `markPaid`: the checks are `unknownCost`, then `dateInvalid` for `on`, as before. Then for a cost with a request the date must be the date of one installment in `installmentsInEffect`, else `notAnOccurrence`. For a cost with no request the occurrence rule is unchanged. So a full move leaves nothing markable on the original date, and a split's later installment can be marked when it is in effect.
- `setPlan` already refuses a changed start while `timingRequests` is not empty. It is unchanged.

### `toForecastInput`

`effectiveInstallments` is `effectiveInstallmentsOf(session)`, the list of `{ costId, installments }` for each request in stored order whose status is `agreedInFull` or `agreedInPart`, with `installments` as `installmentsInEffect` returns them. A request in any other status adds nothing, even when `agreedInPart` is kept. The entries are copies, so changing the result never changes the session. A session with no plan or no snapshot still gives null. `confirmedTerms` stays empty until ticket 18.

### Return values

Additions to `return-values.ts`. The existing types, lines and rules are unchanged.

```ts
export type ReturnInstallment = { on: LocalDate; cents: Cents; paid: boolean }

/** One block for each request, on the cost's line. */
export type ReturnTimingRequest = {
  line: number // the line of the COST the request names. Not the number the block prints on the sheet; ticket 17's returnLineNumbers gives that
  status: TimingStatus
  proposed: Installment[] // one or two
  /** The installments in effect for the status, each with its paid mark: the original for drafted, asked,
   *  refused and noAnswer, the proposed ones for agreedInFull, the agreed ones for agreedInPart. */
  inEffect: ReturnInstallment[]
}
// added to ReturnValues
  timingRequests?: ReturnTimingRequest[] // absent when the session has no request
```

`toReturnValues`:

- The one-time cost that a request names always keeps its line, whether or not its date is marked paid. A cost with no request keeps ticket 05's rule. A cost with a request has exactly one line, so the line numbering and the order of the other lines are as before. The rule lives in `costLines(cost, asOf, planEnd, keepLine)`, whose once-date branch is `if (!keepLine && cost.paid.includes(schedule.on.date)) return []`, and in the private function `keepsLine(session, costId)`, which returns true when `findTimingRequest(session, costId)` is defined. `toReturnValues` calls `costLines` with `keepsLine(session, cost.id)`. Ticket 19 adds the hardship request to `keepsLine`. A key added to `ReturnValues` is written with a conditional spread, so it is absent and never `undefined`.
- `timingRequests` is absent when the session has no request. When it has requests the field holds one block for each, in line order. `line` is the cost's line. `proposed` is a copy of the proposed list. `inEffect` is `installmentsInEffect` with `paid` true for a date that is in the cost's `paid` list.
- A kept `agreedInPart` list whose status is not `agreedInPart` has no place on paper. The paper carries the installments in effect and the proposed ones. This is a known loss and the Readings table lists it.

`fromReturnValues`:

- While the cost lines are sent, `fromReturnValues` keeps two local values: `idOfLine`, a map from each cost line number to the id `addCost` created for it, and `rejectedLines`, the set of cost line numbers `addCost` rejected. Tickets 19 and 26 reuse both. After every cost line has been sent, and before the withdrawals, each block in `values.timingRequests` is handled in the given order. A block whose line is in `rejectedLines` is skipped and adds no error of its own. A block whose line is in neither `idOfLine` nor `rejectedLines` reports `unknownCost` on that line. Errors for a block are reported on the block's `line`.
- For one block: find the cost id in `idOfLine`, or report `unknownCost` and go on to the next block. Every command goes through the local `send`. Send `addTimingRequest` with `proposed`. Then by status: `drafted` sends nothing; `asked`, `refused`, `noAnswer` and `agreedInFull` send `setTimingStatus`; `agreedInPart` sends `setTimingAgreedInPart` with the `inEffect` dates and cents. Then compare `installmentsInEffect` of the stored request with the block's `inEffect` dates and cents. When they differ the block gives `timingInstallmentShape`. Then send `markPaid` for each `inEffect` entry with `paid` true, in list order.
- The first rejection in a block is reported on its line and the block ends. Other blocks go on. The existing rules about errors, order and `lockDayOne` hold: when any error was collected there is no session.
- The rebuilt session has the same requests as the paper holds, with `agreedInPart` null unless the status is `agreedInPart`.
- Later tickets add steps in this order: the hardship block (19), the still-owed answers (26), then, after the withdrawals and the expected pay, the actions (22).

### Which request a screen shows

A request is named by its cost id and by nothing else. The domain holds no "current request", no history entry and no screen state. `findTimingRequest(session, costId)` is the only lookup, and it gives the same answer however a person arrived.

The rule for ticket 17, which builds the screen with the id `request`: the cost id the screen shows is `subject.costId` in the shell's holder (`src/ui/shell/memory.tsx`). It is held once for the whole document, not once for each history entry. After Back or Forward the screen shows the request of the cost id the holder holds now, which is the last one a `navigate` call set, and not the cost the screen showed when that history entry was made. When the holder's cost id names no cost in the session, or a cost with no request, the screen's precondition `subject.costId names a cost in the session` or its own empty state applies, and no other request is chosen for the person. This ticket changes no UI file. Rows N1 and N2 prove the lookup side.

### Fixtures

Added to `fixtures.ts`. Each is `danaExampleSession` with one entry in `timingRequests`, `nextId` 5, for cost `c4`, with `original` `{ on: '2026-12-05', cents: 6000 }`. Three lists are used.

- split $20: `[{ on: '2026-12-05', cents: 4000 }, { on: '2026-12-15', cents: 2000 }]`
- split $37: `[{ on: '2026-12-05', cents: 2300 }, { on: '2026-12-15', cents: 3700 }]`
- move all: `[{ on: '2026-12-15', cents: 6000 }]`

| Export | proposed | agreedInPart | status |
|---|---|---|---|
| `danaDrafted20Session` | split $20 | null | `drafted` |
| `danaAsked37Session` | split $37 | null | `asked` |
| `danaRefused37Session` | split $37 | null | `refused` |
| `danaNoAnswer37Session` | split $37 | null | `noAnswer` |
| `danaAgreed20Session` | split $20 | null | `agreedInFull` |
| `danaAgreed37Session` | split $37 | null | `agreedInFull` |
| `danaMovedAllSession` | move all | null | `agreedInFull` |
| `danaPartAgreed20Session` | split $37 | split $20 | `agreedInPart` |

`toForecastInput(danaAgreed20Session)` equals the existing `danaAgreed20`, and `danaAgreed37Session` gives `danaAgreed37`. The existing forecast-input fixtures are not edited.

## I/O and edge cases

Rows E use Dana's post-withdrawal snapshot, $140 cash and $38 card, a 14 day plan from 2026-12-01, Food $6 and Bus $4 on every day, Contact $15 on Day 1, and the $60 cash-only contribution on Day 5, as `danaExampleSession` holds them. Combined is $178 at the start. The figures of rows E1 to E7 are the PRD's. The Day 5 and Day 10 figures and rows E8 to E12 are worked by hand here from the same rules, with the arithmetic in the Outcome. Amounts are end of day, combined, and "short" means below zero.

The by-hand base: the daily costs are $10 a day and Contact is $15 on Day 1, so Day 1 ends at 17,800 − 1,000 − 1,500 = 15,300 cents, and each later day takes 1,000 more. Without the contribution Day 4 ends at 12,300, Day 5 at 11,300 and Day 7 at 9,300.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | No request, or the request `drafted`, `asked`, `refused` or `noAnswer`, in each of `danaDrafted20Session`, `danaAsked37Session`, `danaRefused37Session` and `danaNoAnswer37Session` | Day 5 end $53, Day 7 end $33, Day 14 end −$37, first short day Day 11 at −$7, `owedLater` empty, `effectiveInstallments` empty. The request is still stored |
| E2 | `danaPartAgreed20Session` then `setTimingStatus` `refused`, and then `setTimingStatus` `agreedInPart` with no new list | After `refused`: the figures of E1, `agreedInPart` still holds split $20, `proposed` still holds split $37. After the second command: the figures of E3 |
| E3 | Agreed $20 deferral: `danaAgreed20Session`, and `danaPartAgreed20Session` (proposed $37, agreed $20) | Both give $40 on Day 5. Day 5 end $73, Day 7 end $53, Day 14 end −$17, first short day Day 13 at −$7. `owedLater` has one entry: `c4`, 2026-12-15, known $20. The end balance excludes it |
| E4 | Agreed $37 deferral: `danaAgreed37Session` | $23 on Day 5. Day 5 end $90, Day 7 end $70, Day 14 end $0, `firstShortDay` null, `gapCents` 0. `owedLater` has one entry: `c4`, 2026-12-15, known $37 |
| E5 | E4 with `setPlan` start 2026-12-01 length 21, and expected pay set usable on 2026-12-22 | Day 14 end $0. First short day Day 15 at −$47 (0 − 1,000 − 3,700). Day 21 end −$107 (0 − 7 × 1,000 − 3,700 = −10,700). `owedLater` is empty because Day 15 is inside the plan. The expected pay changes no figure |
| E6 | `addTimingRequest` on a daily cost added to `danaExampleSession` with `addCost`: label `Lunch`, amount known 600, schedule daily from 2026-12-01 to plan end, permitted `cash`, assigned `cash`, kind `voluntaryHousehold`, issuer `notApplicable`, with `proposed` split $20 | Rejected `timingCostDaily`. The session is the same object |
| E7 | `addTimingRequest` with split $20 on a once cost added to `danaExampleSession` with `addCost`, of kind `courtOrdered`, then on one of kind `uncertain`. Both costs: label `Fine`, amount known 6000, once on 2026-12-05, permitted `cash`, assigned `cash`, issuer `notApplicable` | Each rejected `timingKindNotAllowed`. The cost keeps its date and amount, and no request is stored |
| E8 | Full move to Day 15: `danaMovedAllSession` | Nothing is paid on Day 5. Day 5 end $113 (11,300), Day 7 end $93, Day 14 end $23 (9,300 − 7 × 1,000 = 2,300), `firstShortDay` null. `owedLater` has one entry: `c4`, 2026-12-15, known $60. The end balance excludes it and the $60 is not charged on Day 5 as well |
| E9 | Full move to Day 10, 2026-12-10: `addTimingRequest` with one installment `{ on: '2026-12-10', cents: 6000 }`, then `setTimingStatus` `agreedInFull` | Day 5 end $113, Day 7 end $93, Day 9 end $73, Day 10 end $3 (11,300 − 5 × 1,000 − 6,000 = 300), Day 14 end −$37, first short day Day 11 at −$7. `owedLater` empty |
| E10 | Split $37 with the later installment on 2026-12-10, agreed in full | Day 5 end $90, Day 7 end $70, Day 10 end $3 (9,000 − 5 × 1,000 − 3,700 = 300), Day 14 end −$37, first short day Day 11 at −$7. `owedLater` empty |
| E11 | Full move to the last plan day, 2026-12-14, agreed in full | Day 13 end $33 (9,300 − 6 × 1,000 = 3,300). Day 14 end −$37 (3,300 − 1,000 − 6,000), first short day Day 14 at −$37. `owedLater` empty, because a payment on the plan end applies inside the plan |
| E12 | Full move to Day 15 on a 21 day plan, agreed in full, expected pay usable Day 22 | Day 14 end $23. First short day Day 15 at −$47 (2,300 − 1,000 − 6,000 = −4,700). Day 21 end −$107 (2,300 − 7 × 1,000 − 6,000 = −10,700). The total matches E5 because the same $60 and the same essentials are charged |
| E13 | E4 with the snapshot's cash `unknown` | `usableTotal` and `endBalance` are `unavailable` with `cashAmountMissing`. `owedLater` still lists `c4`, 2026-12-15, $37. The request is kept |
| A1 | `addTimingRequest` on `c4` of a deep-frozen `danaExampleSession` with proposed split $20, and again with move all | Each ok with `createdId` null. The stored request is `{ costId: 'c4', original: { on: '2026-12-05', cents: 6000 }, proposed, agreedInPart: null, status: 'drafted' }`. The frozen session is unchanged and `nextId` is 5 |
| A2 | The command's `proposed` array and objects are changed after the call | The stored `proposed` is unchanged |
| A3 | `addTimingRequest` with split $20 on `c3` (Contact, kind `everyday`), and on a once cost of kind `currentCardMinimum` added as in E7 with issuer `original` and label `Card minimum` | Each rejected `timingKindNotAllowed` |
| A4 | A daily cost added as in E6 but of kind `courtOrdered` | Rejected `timingKindNotAllowed`, not `timingCostDaily` |
| A5 | A once cost of kind `voluntaryHousehold` added as in E7, with amount `unknown`, then `notEntered`, then known 0, each with `proposed` split $20 | `timingAmountUnknown`, `timingAmountUnknown`, then `amountInvalid` with field `amount` |
| A6 | A once cost of kind `voluntaryHousehold` added as in E7 with the schedule `{ kind: 'once', on: { kind: 'unknown' } }`, with `proposed` split $20 | Rejected `timingDateUnknown` |
| A7 | `addTimingRequest` on `c4` when `danaAsked37Session` already holds one | Rejected `timingRequestExists`. The stored request is unchanged |
| A8 | `addTimingRequest` with cost id `c99` | Rejected `unknownCost` |
| A9 | Proposed `[4000 on 12-05, 1900 on 12-15]`, `[4000 on 12-05, 2100 on 12-15]`, and a full move `[5900 on 12-15]`, all on `c4` of `danaExampleSession` | Each rejected `timingTotalMismatch` |
| A10 | Proposed `[]`, three installments `[2000 on 12-05, 2000 on 12-15, 2000 on 12-16]`, and `[4000 on 12-06, 2000 on 12-15]` | `timingInstallmentShape` for each |
| A11 | Proposed one installment on 2026-12-05 for 6,000, and `[4000 on 12-05, 2000 on 12-05]`, and `[4000 on 12-05, 2000 on 12-04]` | `timingLaterNotAfter` for each. A one-installment list on the original date is not a move |
| A12 | The full moves `[6000 on 2026-02-30]`, then `[0 on 12-15]`, `[-1 on 12-15]`, `[1.5 on 12-15]` and `[100000000 on 12-15]`, and the split `[0 on 12-05, 6000 on 12-15]` | `dateInvalid` with field `on` for the first. `amountInvalid` with field `amount` for each of the other five |
| A13 | `emptySession` with one `addCost`: label `Help`, amount known 6000, once on 2026-12-05, permitted `cash`, assigned `cash`, kind `voluntaryHousehold`, issuer `notApplicable`. Then `addTimingRequest` on `c1` with `[6000 on 2026-12-15]`. The session has no plan and no snapshot | ok. A request needs neither a plan nor a snapshot. `toForecastInput` of the session is null |
| A14 | A later date of 2027-01-05 with a full move, agreed in full, on Dana | Day 14 end $23. `owedLater` has `c4`, 2027-01-05, $60. Any valid date after the original is accepted |
| S1 | For each ordered pair (from, to) of the five statuses `drafted`, `asked`, `refused`, `noAnswer` and `agreedInFull`, including from equal to to: start from `danaDrafted20Session`, send `setTimingStatus` with `from`, then with `to`. That is 25 pairs | Every command is ok. The stored `proposed` never changes and the status is `to` |
| S2 | `setTimingStatus` `agreedInPart` on a request whose `agreedInPart` is null | Rejected `timingAgreedMissing` |
| S3 | `setTimingAgreedInPart` with split $20 on `danaAsked37Session` | ok. Status is `agreedInPart`, `agreedInPart` is split $20, `proposed` is still split $37. The figures are E3's |
| S4 | `setTimingAgreedInPart` on `danaAsked37Session` with `[4000 on 12-05, 1900 on 12-15]`, with `[6000 on 12-05]`, and with `[]` | `timingTotalMismatch`, `timingLaterNotAfter`, `timingInstallmentShape` |
| S5 | On `danaAsked37Session`: `setTimingAgreedInPart` with split $20, then `setTimingStatus` `asked`, then `setTimingStatus` `agreedInPart` | The last command is ok with no list sent. The stored `agreedInPart` is split $20 throughout. The forecast is E3's |
| S6 | `editTimingRequest` with split $20 on `danaAsked37Session`, on `danaPartAgreed20Session`, and on `danaAgreed37Session` | ok and `proposed` replaced, ok and `agreedInPart` unchanged, then `timingRequestAgreed` with the session unchanged |
| S7 | `editTimingRequest`, `setTimingStatus`, `setTimingAgreedInPart` and `removeTimingRequest` for cost `c3`, which has no request | Each rejected `unknownTimingRequest` |
| S8 | `removeTimingRequest` on `danaAgreed37Session` | ok. `timingRequests` is empty. The forecast is E1's. The cost is unchanged |
| G1 | `editCost` on `c4` of `danaAsked37Session`, with every field as stored except the amount: known 7000, then `unknown` | Each rejected `costHasRequest`. The session is the same object |
| G2 | `editCost` on `c4`, every field as stored except the schedule: once on 2026-12-06, then once with `on` unknown | Each rejected `costHasRequest` |
| G3 | `editCost` on `c4`, every field as stored except the kind: `everyday` | Rejected `costHasRequest` |
| G4 | `editCost` on `c4` with the label `Family help`, `permitted` `either`, `assigned` `cash`, and the same amount, date and kind | ok. The request is kept. The label and `permitted` changed. `assigned` stays `cash` |
| G5 | `removeCost` on `c4` | Rejected `costHasRequest`. `removeCost` on `c99` is `unknownCost` |
| G6 | On `danaAsked37Session`: `removeTimingRequest`, then `editCost` on `c4` with amount known 7000. And separately `removeTimingRequest`, then `removeCost` on `c4` | Both ok |
| G7 | `assignCost` on `c4` while a request exists | ok |
| P1 | `danaAgreed37Session`: `markPaid` on `c4` for 2026-12-05, then 2026-12-15, then 2026-12-10 | ok, ok, then `notAnOccurrence`. `paid` is `['2026-12-05', '2026-12-15']` |
| P2 | `danaMovedAllSession`: `markPaid` for 2026-12-05, then 2026-12-15 | `notAnOccurrence`, then ok |
| P3 | `danaAsked37Session`: `markPaid` for 2026-12-05, then 2026-12-15 | ok, then `notAnOccurrence`, because the original is in effect |
| P4 | P3 then `setTimingStatus` `refused` | ok. `paid` is still `['2026-12-05']`, because the installments in effect are equal |
| P5 | P3 then `setTimingStatus` `agreedInFull` on the split $37 | `paid` is `[]`. The $23 on Day 5 is unpaid again |
| P6 | `danaAgreed37Session` with `markPaid` for 2026-12-05 ($23), then `setTimingStatus` `refused` | `paid` is `[]`. The mark for the $23 is never read as the full $60 |
| P7 | The P6 start, then `removeTimingRequest`. And the P3 state, then `removeTimingRequest` | `paid` is `[]`, then `['2026-12-05']` |
| P8 | `danaAgreed37Session` with both installments marked paid, then `editCost` on `c4` with only a new label | ok. `paid` is still both dates. Without the request rule the later date would have been filtered out |
| P9 | `danaAgreed37Session`, `markPaid` for 2026-12-05, then `setTimingAgreedInPart` with split $20. Then `markPaid` for 2026-12-05 again, then `setTimingAgreedInPart` with the same split $20 | After the first: `paid` is `[]`. After the second: `paid` is `['2026-12-05']`, because the installments in effect are equal |
| F1 | `toForecastInput` on each of the four sessions of E1, and on `danaPartAgreed20Session` after `setTimingStatus` `refused` | `effectiveInstallments` is `[]` for all five |
| F2 | `toForecastInput(danaAgreed20Session)` and `danaAgreed37Session` | Deep-equal to `danaAgreed20` and `danaAgreed37` |
| F3 | `toForecastInput(danaPartAgreed20Session)` | One entry: `c4` with split $20 |
| F4 | Change an installment in the returned `effectiveInstallments` | The session's request is unchanged |
| F5 | `toForecastInput` on a session with a request and no snapshot | null |
| F6 | `forecast` on `toForecastInput(danaAgreed37Session)` built twice | Both results deep-equal. The session is not changed |
| F7 | `effectiveInstallmentsOf` on `danaAgreed37Session`, `danaAgreed20Session`, `danaAsked37Session` and `danaExampleSession` | Deep-equals `toForecastInput(session)?.effectiveInstallments` for each: one entry for each of the first two, `[]` for the last two |
| T1 | `danaAgreed37Session` then `replaceSnapshot` on 2026-12-07 with cash $32 and card $38 available, and `markPaid` for `c1` and `c2` on 2026-12-07, `c3` on 2026-12-01 and `c4` on 2026-12-05. Then `toReturnValues` | `countedOn` 2026-12-07. Three cost lines: 9 Food daily from 2026-12-08 to plan end, 10 Bus daily from 2026-12-08 to plan end, 11 Family contribution once on 2026-12-05 at known $60. Contact has no line. `timingRequests` is one block: line 11, status `agreedInFull`, proposed split $37, `inEffect` `[{ 2026-12-05, 2300, paid true }, { 2026-12-15, 3700, paid false }]` |
| T2 | The T1 session through the round trip | `fromReturnValues` is ok. `forecast` gives usable total $70, Day 7 end $70, Day 14 end $0, `firstShortDay` null, and `owedLater` of the Family contribution on 2026-12-15 at $37. Its figures equal those of `forecast(danaReturnDay7End)`, compared with the existing `normalize` helper's rule that cost ids are replaced by labels. `toReturnValues` of the rebuilt session deep-equals T1's values with `countedTime` null |
| T3 | The T1 session with cash $36 and `c2` not marked paid | Bus is one line from 2026-12-07 to plan end. Usable total $74, Day 7 end $70, Day 14 end $0, `owedLater` $37. Its figures equal those of `forecast(danaReturnDay7Mid)`, compared as in T2. The round trip holds |
| T4 | `danaAsked37Session` with `markPaid` on `c4` for 2026-12-05 | Four lines: Food 9, Bus 10, Contact 11, Family contribution 12, which keeps its line though its date is paid. One block: line 12, status `asked`, `inEffect` `[{ 2026-12-05, 6000, paid true }]`. Day 14 end is $23 and `owedLater` is empty. The round trip holds |
| T5 | `danaMovedAllSession` | One block: line 12, status `agreedInFull`, proposed `[{ 2026-12-15, 6000 }]`, `inEffect` `[{ 2026-12-15, 6000, paid false }]`. After the round trip Day 14 end is $23 and `owedLater` is $60 on 2026-12-15 |
| T6 | `danaPartAgreed20Session` through the round trip, and again after `setTimingStatus` `refused` | The first: `inEffect` is split $20 with no paid mark, and the forecast is E3's. The second: `inEffect` is the original `{ 2026-12-05, 6000, false }`, the rebuilt request has `agreedInPart` null, the forecast is E1's, and `toReturnValues` of the rebuilt session deep-equals the values of the session before the round trip, with `countedTime` null. The rebuilt session is not equal to the stored one, because the kept list is gone: this is the known loss |
| T7 | `toReturnValues` of `danaExampleSession`, and of every session in the existing return-values suite | No `timingRequests` key. Every existing return-values row passes unchanged |
| T8 | The rows T8 to T13 start from the `toReturnValues` values of the T1 session, whose lines are 9 Food, 10 Bus and 11 Family contribution, and change them as written. `fromReturnValues` with the block's `line` set to 9, which is Food, a daily cost of kind `everyday` | Not ok. One error: that line, `timingKindNotAllowed`. No session |
| T9 | `fromReturnValues` with a block on line 99, and with two blocks on line 11 | Not ok. An error on line 99 with `unknownCost`. For two blocks, one error on line 11 with `timingRequestExists`. Errors are in line order |
| T10 | Two calls. First, the block's `proposed` set to `[{ on: '2026-12-05', cents: 2300 }, { on: '2026-12-15', cents: 3600 }]`. Second, the block's `proposed` left as in T1 and `inEffect` set to `[{ on: '2026-12-05', cents: 6000, paid: true }]` with the status `agreedInFull` | First: not ok, one error on line 11, `timingTotalMismatch`. Second: not ok, one error on line 11, `timingInstallmentShape` |
| T11 | The cost on line 11 given the label `` (empty), and the block left on line 11 | Not ok. One error, on line 11, `labelEmpty`. The request adds none |
| T12 | Three calls on the block of line 11. The status `agreedInPart` with `inEffect` `[{ on: '2026-12-05', cents: 4000, paid: false }, { on: '2026-12-15', cents: 1900, paid: false }]`. The status `asked` with `inEffect` equal to the proposed split $37. The status `drafted` with `inEffect` equal to the proposed split $37 | Each not ok with one error on line 11: `timingTotalMismatch`, then `timingInstallmentShape`, then `timingInstallmentShape` |
| T13 | `timingRequests` set to `[]` on T1's values. And `timingRequests` left out | Each ok, with `timingRequests` empty in the session |
| N1 | `danaExampleSession` with a second cost `c5` added as in E7 but of kind `voluntaryHousehold` (label `Help`, 6000, once on 2026-12-06), then a request on `c4` (split $20) and one on `c5` (split `[3000 on 12-06, 3000 on 12-16]`), added in that order, then again in the other order | `findTimingRequest` gives each cost's own request in both orders. For `c3`, which has none, and for `c99`, it gives `undefined`. The answer never depends on which was added or read last |
| N2 | N1, then `removeTimingRequest` on `c4`, then `findTimingRequest` for `c4` and for `c5` | `undefined` for `c4`, and `c5`'s request unchanged. No other request takes its place |
| X1 | `vp run check` over `src`, with the static bans of ticket 02 | Passes. Nothing this ticket adds reads a clock, storage, the address or the console, and the working name appears in no added file |

## Left to later tickets

- Ticket 17 builds the screen and applies the rule under Which request a screen shows. Dana's week sheet keeps 4 pages with the default boxes and may print on 5 pages with the requests box ticked (the owner's decision of 2026-12-01). It also owns the person-facing words for each new rejection kind, what the entry screen does for a cost that has a request (a line and a button that opens the request, in place of the cost's amount, date and kind controls and its Remove button, with `costHasRequest` kept as a backstop), the request lines on the filled week sheet, and the sheet's use of `timingRequests`. Until then no screen can create a request, so no session in the running site holds one.
- Ticket 26 owns what happens to a past deferred installment at an update. It can only be marked paid or still owed.
- Ticket 27 fills its re-entry form from `timingRequests` field by field, and never parses the copy-by-hand text.

## Readings

| Reading | Default taken | Why it needed a choice |
|---|---|---|
| Must the later date fall after the original date, and can it be unknown | It must be strictly after the original, and it must be a known, real date. It may be inside the plan or after the plan end, with no upper limit. Nothing is asked about it being on a weekday or in the future | A date on or before the original is not a deferral, and an unknown date cannot be forecast |
| Which PRD row the agreed-in-part test uses | The "Agreed $20 deferral" row. The request proposes the $37 split, and the person enters the $20 split as the agreed part | It shows that the effective terms differ from the proposed ones, and the PRD supplies the figures |
| The figures for a full move | Worked by hand in rows E8 to E12. Day 15 is the day the PRD uses for pay, so E8 uses it. E9 to E11 are the inside-plan and plan-end edges. The owner should read them as proposed expected values | The PRD's table has no full-move row |
| A request on a past original date, with no plan, or with no snapshot | Accepted. The checks look at the cost only. A past original is dropped by the forecast as any past occurrence is, and ticket 26 asks about it | A request needs no more than a one-time voluntary cost |
| Which rejection a daily court-ordered cost gets | `timingKindNotAllowed`, because the kind is checked first | The two kinds of refusal need different screen lines, and a court-ordered cost must never look like a cost that could be changed |
| Editing the proposed terms while the status is `agreedInFull` | Rejected with `timingRequestAgreed`. The person sets another status first | Otherwise an edit would change terms someone agreed to without a new report |
| What happens to paid marks when the installments in effect change | They are cleared, so a mark for a $23 payment is never read as the full $60. They are kept when the installments in effect are equal, as when `asked` becomes `refused` | The mark is a date, and the same date means different amounts under different terms. Clearing shows an obligation again and never hides one |
| Where a paid mark can fall | On a date of an installment in effect only. `notAnOccurrence` otherwise | A mark elsewhere would match nothing in the forecast |
| A kept `agreedInPart` list on paper | Not printed or re-entered. Paper holds the proposed installments and the ones in effect | The return block has fields for proposed and agreed terms only, and the forecast needs only what is in effect |
| A cost a request names on paper | Its line is kept even when its date is paid, and its paid state is typed in the request block | The spec's return block table says so, and a paid original under a refusal must come back paid |
| Whether the return-values work belongs here or in ticket 17 | Here. The type, both functions and the round trip are domain code with no screen. Ticket 17 adds the printed lines | Owner decision 9 of 2026-12-01 puts requests into the return values in tickets 16 to 19 |
| This ticket's blockers | 03 and 05, because it extends `apply` and the return values | Both are done, so the board does not change |
| The names of the five commands, the twelve rejection kinds and the helper functions | As written in Contracts | Written out in Contracts so that two implementers write the same thing |
| Which request a screen shows after Back and Forward | The holder's `subject.costId`, held once and not per history entry. The request shown is the one for the cost id held now. The rule is written under Which request a screen shows, and ticket 17 builds it | A review found that a subject kept per history entry shows a stale request. The domain cannot hold it, so the lookup by cost id is the whole domain side |
| Where the cost guard runs in `editCost` | After `unknownCost` and before the label, amount and date checks, so a locked cost gives `costHasRequest` even when the same edit also has a bad label | The person is told first that the cost is locked |
| `setTimingAgreedInPart` when the status is not `agreedInPart` | It stores the list and sets the status to `agreedInPart`, including from `agreedInFull`, `refused` and `noAnswer` | A person who reports a part agreement has made that report. Any status can follow any other |
| `editTimingRequest` while the status is `agreedInPart`, `drafted`, `asked`, `refused` or `noAnswer` | Accepted. Only `agreedInFull` blocks it, because only then are the proposed terms the ones in effect | An edit while the agreed part is in effect changes no figure |
| The rejection for a paper block whose installments in effect differ from what the stored request gives | `timingInstallmentShape` on the block's line | No kind is spare, and a new one would add a message nobody asked for. The kind says the installments do not fit the status |
| A paper block for a cost line that `addCost` rejected | Skipped with no error of its own | The cost's error already stops the rebuild, and a second error on the same line would say the same thing |
| Where the list of effective installments is built | In `effectiveInstallmentsOf(session)` in `timing-request.ts`. `toForecastInput` calls it and ticket 26 imports it | One builder means the forecast and the update rules can never disagree. Row F7 proves it matches `toForecastInput` |
| Where the keep-line rule for a request sits | In `costLines(cost, asOf, planEnd, keepLine)` and the private `keepsLine(session, costId)` in `return-values.ts`. Ticket 19 adds the hardship request to `keepsLine` | Two tickets change the same drop of a paid one-time cost's line, so there is one place to join their conditions |
| What `line` means on a request block | The line of the cost the request names, not the number the block prints. Ticket 17's `returnLineNumbers` gives the printed number | The block names its cost by line, and `fromReturnValues` reports errors on that line |

## Comments
- Done 2026-12-03: `vp run check` exit 0 on the working tree over 6cf2c1d (1091 unit tests in 56 files; export checks pass; Chromium 276 passed; WebKit 274 passed, 2 skipped); matrix: `timing-request.test.ts` covers E1-E13, A1-A14, S1-S8, G1-G7, P1-P9, F1-F7 and N1-N2; `return-values.test.ts` covers T1-T13 and T6b; X1 is the check itself. 55 of 60 timing-request tests and 11 of 13 new return-values tests were seen failing first against a stub. E1, G4, G7, P3, F6, T7 and T13 passed before the code because they test existing behaviour. No row was stopped and none needed the deferred tickets 18 to 21 or 29; review: independent tier-2 review (reviewer agent, Opus 5.5), pass. The reviewer recomputed E8-E13 by hand and all match the ticket. Fixes applied: a request whose cost has no paper line now throws instead of being dropped; E5 and E12 assert expected pay changes no figure; E2, S3 and S5 assert the full E3 set; T2/T3 use the input's own snapshot; unverified: no screen yet (ticket 17), so the person-facing wording for the new rejection kinds is not exercised; a timing block left off paper loses the deferred amount, which is noted for ticket 27.
