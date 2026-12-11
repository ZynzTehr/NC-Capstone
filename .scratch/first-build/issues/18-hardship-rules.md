# 18: Hardship rules

**What to build:** The rules for a credit card hardship request in `src/packages/domain/`, with no screen. A person records a request to their card's original issuer for a temporary lower minimum. The forecast changes only when they report that the issuer confirmed the payment and its dates. An offer or an acceptance alone changes nothing. This ticket adds four commands to `apply`, a lock on the request's cost, the confirmed-terms rules in `forecast` that ticket 03 left unbuilt (an unknown through date and reported fees or catch-up amounts), the fixture sessions for Renee's request scenarios, and the unit suite `hardship` in `src/packages/domain/hardship.test.ts`.

**Blocked by:** 03, 16

**Status:** done

**Phase:** 3

**Verify:** 2

**Claimed by:** claude@local, 2026-12-10

**Baseline:** b7e06b7d77bab19078bfc2d3df8c2b2c3be1165f

**Decision references:** spec Requests (hardship request), Forecast rules (the unknown cost amount row), Domain model, Module layout (frozen contracts), Open Points (the eight statuses; an unknown through date and a second request; a cost that has a request; a date outside the plan, or no plan at all); PRD FR04b, AC5, the Renee fixture table; product invariants 1, 3 and 4; review findings F17 and F109. Ticket 03: Types, apply, toForecastInput, forecast rules 1 to 14. Ticket 16: the guard `costHasRequest` in `editCost` and `removeCost`, the `toForecastInput` change, the fixtures.

- [x] Every name in the Contract section exists as written. Nothing from ticket 03 is renamed, removed or given a new meaning: every change to `types.ts` is a new union member or a new type, and the existing suites `forecast-fixtures`, `payment-methods`, `card-access`, `return-values` and `apply` pass with no edit.
- [x] `apply` accepts `addHardshipRequest` only for a cost of kind `currentCardMinimum` whose issuer is `original`. A cost of kind `everyday`, `voluntaryHousehold`, `otherBill`, `oldDormant`, `collector`, `courtOrdered` or `uncertain` is rejected with `hardshipKindNotAllowed`, and a card minimum whose issuer is `other` or `unknown` is rejected with `hardshipIssuerNotAllowed`. A rejection returns the same session object, and the cost keeps its reported facts.
- [x] There is one hardship request per session. A second `addHardshipRequest` is rejected with `hardshipRequestExists` until `removeHardshipRequest` has run.
- [x] The eight statuses stay distinguishable. `setHardshipStatus` accepts every one of the 64 ordered pairs of statuses. The terms (proposed payment, unknown terms, reported extras, confirmed terms) are kept when the status moves away from `confirmedEffective` and back.
- [x] Only `confirmedEffective` changes the forecast. It needs a known confirmed payment and a known from date, and the through date may be unknown. `setHardshipStatus` to `confirmedEffective` with no confirmed terms is rejected with `confirmationMissing`.
- [x] Confirmed terms apply once, to an occurrence of the request's own cost dated on or after the from date and, when the through date is known, on or before it. The original charge is never applied in addition to the confirmed one.
- [x] With an unknown through date, every result from the first applied matching occurrence on is partial and names the unknown end date through the existing `confirmedEndUnknown` entry. When no occurrence matches inside the plan, nothing is partial.
- [x] A reported fee or catch-up amount is added once, as one dated charge paid from the same pocket as its cost. A fee or catch-up amount whose amount or date is unknown keeps the affected results partial and names it through the new `extraMissing` entry.
- [x] A later minimum inside the plan is a separate cost. When its amount is unknown, every result from its date on is partial, through the existing `costAmountMissing` entry.
- [x] Nothing is inferred from the difference between two minimums. A proposed payment is stored and never compared with the cost's amount, and no interest, payoff, forgiveness or catch-up figure is computed anywhere.
- [x] While a cost has a hardship request, `apply` rejects `editCost` when it changes the cost's amount, schedule, kind or issuer, and rejects `removeCost`, both with `costHasHardshipRequest`. The guard runs after `unknownCost` and after ticket 16's `costHasRequest` guard, and before the ordinary checks, and ticket 16's guard stays as it is. A change to the label, the permitted pocket or the paid marks is accepted.
- [x] `toForecastInput` returns `confirmedTerms` with one entry for a request whose status is `confirmedEffective`, and an empty list in every other case. `ForecastInput` keeps its six keys.
- [x] The four Renee request sessions in the Fixtures section are exported from `fixtures.ts`. Every expected value for the rows E1 to E3 is a literal from the PRD's Renee table. The figures in the rows that carry a reported fee or catch-up amount ($5 on Day 9 and $20 on Day 12) are worked by hand in this ticket, are test data and not an issuer's terms, were approved by the owner on 2026-12-01, and are not edited to fit the code.
- [x] No file under `src/ui/`, `src/packages/sheets/`, `src/packages/content/`, `e2e/` or `scripts/` changes. No sheet gains a line, so the printed page counts do not change (Dana's filled week sheet stays at 4 pages). No field is added, so the seeded journey gains no seed.
- [x] Named check: unit suite `hardship` (file `src/packages/domain/hardship.test.ts`, whose top-level `describe` is named `hardship`) passes in `vp run check`, with the row E3 where a Day 15 start leaves Day 9 unchanged.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | Add the type `HardshipTermsInput`, four `Command` members, nine `Rejection` members, five `FieldName` members and one `Missing` member, all as written under Contract |
| `src/packages/domain/hardship.ts` | New. `hardshipQuestionIds`, `MAX_REPORTED_EXTRAS`, `hardshipTermsFault`, `normalizedTerms`, `confirmedTermsOf` |
| `src/packages/domain/apply.ts` | Handle the four commands. Add the cost lock to `editCost` and `removeCost` after ticket 16's guard |
| `src/packages/domain/to-forecast-input.ts` | Fill `confirmedTerms` from `confirmedTermsOf`. Ticket 16's fill of `effectiveInstallments` stays as it is |
| `src/packages/domain/forecast.ts` | Build the rules H1 to H9. Remove `checkUnbuilt` and the import of `unbuilt` |
| `src/packages/domain/unbuilt.ts` | Delete. No caller is left |
| `src/packages/domain/format-money.ts` | Add the text for `extraMissing` to `describeMissing` |
| `src/packages/domain/fixtures.ts` | Add the four sessions under Fixtures, written as literal data after ticket 16's sessions. `fixtures.ts` does not import `apply` |
| `src/packages/domain/index.ts` | Add `export * from './hardship'` |
| `src/packages/domain/format-money.test.ts` | Add rows M1 and M2 |
| `src/packages/domain/hardship.test.ts` | New. Every row below that is not M1 or M2 |

This ticket is blocked by 16 because it edits the same two `apply.ts` cases, `editCost` and `removeCost`, and inserts its guard directly after the `costHasRequest` guard that ticket 16 writes there. It also edits `to-forecast-input.ts` and `fixtures.ts`, which ticket 16 changes first.

Nothing else changes. The return values, the week sheet, the entry form and the screens do not learn about the request in this ticket (Readings Q12 and Q13).

## Contract

### Types added to `types.ts`

```ts
/** What a person reports about a hardship request. The status is set by its own command. */
export type HardshipTermsInput = {
  proposed: Amount
  unknownTerms: HardshipQuestionId[]
  reportedExtras: ReportedExtra[]
  confirmed: ConfirmedHardship | null
}
```

`Command` gains these four members:

```ts
| { type: 'addHardshipRequest'; costId: CostId; terms: HardshipTermsInput }
| { type: 'editHardshipRequest'; terms: HardshipTermsInput }
| { type: 'setHardshipStatus'; status: HardshipStatus }
| { type: 'removeHardshipRequest' }
```

`FieldName` gains `'proposed' | 'payment' | 'from' | 'through' | 'confirmedOn'`.

`Rejection` gains these nine members:

```ts
| { kind: 'hardshipRequestExists' }
| { kind: 'noHardshipRequest' }
| { kind: 'hardshipKindNotAllowed' }
| { kind: 'hardshipIssuerNotAllowed' }
| { kind: 'costHasHardshipRequest' }
| { kind: 'hardshipTermInvalid' }
| { kind: 'tooManyExtras' }
| { kind: 'extraInvalid'; index: number; field: 'amount' | 'on' }
| { kind: 'confirmationMissing' }
```

`Missing` gains `{ reason: 'extraMissing'; costId: CostId }`. It is in the group `doesNotInclude`, which `missingGroup` already returns for every reason but `methodUnresolved`.

`HardshipQuestionId` stays `string`, as ticket 03 froze it. The closed list lives in `hardship.ts`.

### `src/packages/domain/hardship.ts`

```ts
export const hardshipQuestionIds = [
  'dates',
  'requiredPayments',
  'interest',
  'fees',
  'restrictions',
  'creditReporting',
  'catchUp',
  'confirmation',
] as const
export const MAX_REPORTED_EXTRAS = 2
export function hardshipTermsFault(terms: HardshipTermsInput): Rejection | null
export function normalizedTerms(terms: HardshipTermsInput): HardshipTermsInput
export function confirmedTermsOf(request: HardshipRequest | null): ConfirmedTerms[]
```

The eight ids name the eight topics in the PRD's worksheet sentence, in its order: dates, required payments, interest, fees, restrictions, credit reporting, later catch-up terms, confirmation. An id in `unknownTerms` means that worksheet question has no answer yet. Ticket 19 writes the words of each question and offers exactly these eight ids in this order.

`hardshipTermsFault` returns the first failing check, or null. The checks, in order:

1. `proposed`: kind `notApplicable` gives `notApplicableNotAllowed` with field `proposed`. A known amount that is not an integer from 0 to `MAX_CENTS` gives `amountInvalid` with field `proposed`. Kinds `unknown` and `notEntered` pass.
2. `unknownTerms`: any id that is not in `hardshipQuestionIds` gives `hardshipTermInvalid`.
3. `reportedExtras`: more than `MAX_REPORTED_EXTRAS` entries gives `tooManyExtras`.
4. Each extra, in list order, and within one extra the amount before the date. An amount of kind `notApplicable`, or a known amount that is not an integer from 0 to `MAX_CENTS`, gives `extraInvalid` with that extra's index and field `amount`. A known date that fails `isLocalDate` gives `extraInvalid` with its index and field `on`. Kinds `unknown` and `notEntered`, and an unknown date, pass.
5. `confirmed`, when it is not null, in this order. `payment` not an integer from 0 to `MAX_CENTS`: `amountInvalid` with field `payment`. `from` fails `isLocalDate`: `dateInvalid` with field `from`. A known `through` that fails `isLocalDate`: `dateInvalid` with field `through`. A known `through` earlier than `from`: `rangeReversed`. A known `confirmedOn` that fails `isLocalDate`: `dateInvalid` with field `confirmedOn`. `through` equal to `from` passes, and so does a payment of 0.

`normalizedTerms` returns a deep copy with `unknownTerms` in the order of `hardshipQuestionIds` and without repeats. It changes nothing else. `confirmedTermsOf` returns `[]` when the request is null, when its status is not `confirmedEffective`, or when `confirmed` is null. Otherwise it returns one entry `{ costId, from, through, payment, extras }` built from the request's `confirmed` and a deep copy of its `reportedExtras`.

### `apply`

Every command below returns `createdId: null`. A rejected command returns the same session object. `apply` never changes the session it is given.

| Command | Checks, in order | Effect |
|---|---|---|
| `addHardshipRequest` | 1. A request exists: `hardshipRequestExists`. 2. Unknown `costId`: `unknownCost`. 3. The cost's kind is not `currentCardMinimum`: `hardshipKindNotAllowed`. 4. The cost's issuer is not `original`: `hardshipIssuerNotAllowed`. 5. `hardshipTermsFault(terms)`, when not null | Sets `hardshipRequest` to `{ costId, ...normalizedTerms(terms), status: 'drafted' }`. It needs no plan, and it does not read the cost's amount or date, so a cost with an unknown amount or no date is accepted |
| `editHardshipRequest` | 1. No request: `noHardshipRequest`. 2. `hardshipTermsFault(terms)`, when not null. 3. The request's status is `confirmedEffective` and `terms.confirmed` is null: `confirmationMissing` | Replaces `proposed`, `unknownTerms`, `reportedExtras` and `confirmed` with `normalizedTerms(terms)`. A null `confirmed` clears the confirmed terms. The status and the cost id stay |
| `setHardshipStatus` | 1. No request: `noHardshipRequest`. 2. The new status is `confirmedEffective` and the request's `confirmed` is null: `confirmationMissing` | Sets `status`. Every other field of the request stays, whatever the old and new statuses are |
| `removeHardshipRequest` | No request: `noHardshipRequest` | Sets `hardshipRequest` to null |

The cost lock. While `session.hardshipRequest` is not null and its `costId` is the cost's id:

- `editCost` for that cost: after the `unknownCost` check and the `costHasRequest` check of ticket 16, and before the cost checks, `apply` compares the input with the stored cost. When the amount, the schedule, the kind or the issuer differs, the result is `costHasHardshipRequest`. The comparison is by value, and the order of an object's keys does not matter. A changed label, `permitted` or `assigned` passes the lock and goes through the ordinary cost checks. The existing paid marks follow the existing `editCost` rule.
- `removeCost` for that cost: after the `unknownCost` check and the `costHasRequest` check of ticket 16, the result is `costHasHardshipRequest`.

The order for both commands is `unknownCost`, `costHasRequest`, `costHasHardshipRequest`, then the ordinary checks. A cost holds at most one kind of request, because a timing request needs kind `voluntaryHousehold` and a hardship request needs kind `currentCardMinimum`. The lock covers the amount, the schedule (date or range), the kind and the issuer. The issuer is in the list because a card minimum that moved to another issuer would leave a request that the add check forbids. The label, the permitted pocket, the assigned pocket and the paid marks stay free, because paying and counting must work while a request is open.

Other costs, `markPaid`, `unmarkPaid` and `assignCost` are not affected. `clear` and `loadExample` already return a session with no request.

### `toForecastInput`

`confirmedTerms` is `confirmedTermsOf(session.hardshipRequest)`. Nothing else in the function changes. A request in any status other than `confirmedEffective` never reaches the result.

### `forecast`

`checkUnbuilt` and the import of `unbuilt` are removed. The rules below add to ticket 03's rules 1 to 14 and ticket 04's rules. "Partial from its day on" means from the day of the first applying occurrence through the last plan day, as ticket 04 uses it.

- H1. Preconditions, added to `checkPreconditions` through its `need` helper, so each failure throws a `RangeError` whose message starts `forecast: `. Each entry of `confirmedTerms` names a cost that is in `input.costs` (`a confirmed term names no cost`), and no two entries name the same cost (`two confirmed terms name one cost`). For each reported extra, a known amount is a whole number of cents (`an extra amount is not whole cents`) and a known date is a real calendar date (`an extra date is not a local date`). The existing checks on `from`, `through` and `payment` stay.
- H2. Matching, which replaces ticket 03's rule 4. For a cost with a `confirmedTerms` entry, each occurrence dated on or after `from` and, when `through` is known, on or before `through`, has its amount replaced by the known `payment`. When `through` is unknown, that occurrence is also marked as having an unknown end. An occurrence before `from`, or after a known `through`, keeps its amount. The replacement happens whether or not the cost's own amount is known.
- H3. Extras. For each extra of the entry with a known date, the cost gets one more occurrence on that date, with the extra's amount, whether known or not. An extra is never matched by H2 and its amount is never replaced by `payment`. Each extra makes exactly one occurrence.
- H4. Placement. An extra is placed by ticket 03's rule 5, like any occurrence of the cost: it is dropped when its date is before the snapshot date or is in the cost's `paid` list, it is listed in `owedLater` with its own date and amount when it is after the plan end, and otherwise it applies on its day.
- H5. An applying occurrence with a known amount, extra or not, is subtracted from combined and from the ledger of the cost's pocket, by ticket 03's rule 8.
- H6. An applying occurrence marked as having an unknown end adds `{ reason: 'confirmedEndUnknown', costId }` before it is subtracted. It is added to combined, to the cash ledger when the cost is paid from cash, and to the card ledger when the cost is paid from card. When the route is `either`, the pocket ledgers carry `costUnassigned` as they do now and only combined carries it. When the route is unresolved, only combined carries it. An entry stays on every later day and appears once.
- H7. An applying extra whose amount is not known (any kind other than `known`) is not subtracted. It adds `{ reason: 'extraMissing', costId }` to the same ledgers as H6, from its day on.
- H8. An extra with an unknown date has no occurrence. Before the first day is built, `{ reason: 'extraMissing', costId }` is added to the same ledgers as H6, so every day in `days` is partial. This holds whether or not its amount is known.
- H9. In the order of a `missing` list, the cost entries for one cost run `costAmountMissing`, `costDateMissing`, `costUnassigned`, `methodUnresolved`, `confirmedEndUnknown`, `extraMissing`. This is an addition at the end of ticket 03's rule 13. In `forecast.ts` it is the new `extraMissing: 5` in `costRank` and a new `case 'extraMissing'` that joins the cost entries in `orderKey`, so the exhaustive switch keeps compiling.

### `describeMissing`

| Reason | Text |
|---|---|
| `extraMissing` | `a fee or catch-up amount for <label>, amount or date not known` |

This is the one fixed string the ticket adds. `<label>` is `labelOf(costId)`. The line a person reads is therefore `does not include: a fee or catch-up amount for Credit card minimum, amount or date not known`.

### Fixtures

Four sessions are added to `fixtures.ts`, all built on `reneeExampleSession` (costs `c1` Essentials and `c2` Credit card minimum, `nextId` 3). The request is `{ costId: 'c2', proposed: known(1500), unknownTerms: [], reportedExtras: [] }` in each. The confirmation date `2026-12-02` is a fixture choice and never enters arithmetic.

| Export | Request status | `confirmed` | Other changes |
|---|---|---|---|
| `reneeDraftedSession` | `drafted` | null | None |
| `reneeConfirmedSession` | `confirmedEffective` | `{ confirmedOn: known 2026-12-02, from: 2026-12-09, through: known 2026-12-09, payment: 1500 }` | None |
| `reneeConfirmedFromDay15Session` | `confirmedEffective` | `{ confirmedOn: known 2026-12-02, from: 2026-12-15, through: known 2026-12-21, payment: 1500 }` | None |
| `reneeReturnDay9EndSession` | `confirmedEffective`, the same `confirmed` as `reneeConfirmedSession` | as in its row | `dayOneLocked` true. Snapshot `{ asOf: 2026-12-09, time: null, cash: known(4500), card: No card }`. `c1` has `paid: ['2026-12-09']` and `c2` has `paid: ['2026-12-09']` |

`toForecastInput(reneeDraftedSession)` deep-equals `reneeOriginal`. `toForecastInput(reneeConfirmedSession)` deep-equals `reneeConfirmed15`. `toForecastInput(reneeConfirmedFromDay15Session)` deep-equals `reneeConfirmedFromDay15`. These four sessions stay out of the return-values round-trip lists until ticket 19.

## I/O and edge cases

Unless a row says otherwise it starts from `reneeExampleSession`: $150 cash and no card on Day 1 (2026-12-01), a 14 day plan, `c1` Essentials $10 a day for Days 1 to 14 paid from cash, and `c2` Credit card minimum $40 on Day 9 (2026-12-09) paid from cash, kind `currentCardMinimum`, issuer `original`. "Day N end" is the combined figure at the end of Day N, and Day N is 2026-12-N. Cents are written as dollars. The card ledger is `none` on every day, and the cash ledger equals combined on every day. Without a request the end of Day N is $150 − $10 × N, less $40 from Day 9: Day 8 $70, Day 9 $20, Day 10 $10, Day 11 $0, Day 12 −$10, Day 13 −$20, Day 14 −$30.

### The PRD's Renee table

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | No request. Then a request with confirmed terms set and the status in turn `drafted`, `asked`, `pending`, `offered`, `accepted`, `refused` and `noAnswer` | Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first short day Day 12 (2026-12-12) at −$10, Day 11 is $0, gap $30. Every day is complete. `toForecastInput(...).confirmedTerms` is `[]` in each case |
| E2 | `reneeConfirmedSession`: status `confirmedEffective`, $15 payment from Day 9 through Day 9 | Day 8 end $70, Day 9 end $45, Day 10 end $35, Day 11 end $25, Day 12 end $15, Day 13 end $5, Day 14 end −$5, first short day Day 14 at −$5, gap $5. Every day is complete. The $40 is not charged as well: Day 9 is $45, not $5. `toForecastInput(...).confirmedTerms` deep-equals `[{ costId: 'c2', from: '2026-12-09', through: { kind: 'known', date: '2026-12-09' }, payment: 1500, extras: [] }]` |
| E3 | `reneeConfirmedFromDay15Session`: confirmed $15 from Day 15 through Day 21, on the 14 day plan | Day 9 end is unchanged at $20. Day 11 end $0, Day 13 end −$20, Day 14 end −$30, first short day Day 12 at −$10. Every day is complete and `owedLater` is empty |
| E3b | The same, with the through date unknown | The same figures as E3, every day complete. No applying occurrence matches, so there is no `confirmedEndUnknown` entry |
| E3c | Confirmed $15 from Day 10 (2026-12-10) through Day 14 | Day 9 end $20: the Day 9 occurrence is before the from date. The figures are those of E1 |
| E3d | Confirmed $15 from Day 2 (2026-12-02) through Day 8 (2026-12-08) | Day 9 end $20: the Day 9 occurrence is after the through date. The figures are those of E1 |
| E4 | E2 with one reported extra of an unknown amount on Day 9 | Day 8 is $70 and complete. Day 9 to Day 14 show $45, $35, $25, $15, $5, −$5, each partial with `missing` exactly `[{ reason: 'extraMissing', costId: 'c2' }]`. First short day Day 14 at −$5. `formatMoney` of Day 14 gives the figure `−$5 short` and the one line `does not include: a fee or catch-up amount for Credit card minimum, amount or date not known` |
| E4b | E2 with one reported extra of $5 and an unknown date | Every day from Day 1 is partial with `missing` exactly `[{ reason: 'extraMissing', costId: 'c2' }]`. Day 1 end $140, Day 8 end $70, Day 9 end $45, Day 14 end −$5. The $5 is not subtracted on any day |
| E5 | E2 plus a third cost `c3`: label `Next card minimum`, amount unknown, once on Day 12 (2026-12-12), cash only, kind `currentCardMinimum`, issuer `original` | Day 9 to Day 11 end $45, $35, $25, complete. Day 12 to Day 14 end $15, $5, −$5, each partial with `missing` exactly `[{ reason: 'costAmountMissing', costId: 'c3' }]`. First short day Day 14 at −$5. The line is `does not include: Next card minimum, amount not known` |
| E6 | `addHardshipRequest` on a cost of kind `oldDormant`, `collector`, `courtOrdered`, `uncertain`, `otherBill`, `everyday` and `voluntaryHousehold`, one cost each, each with a valid `terms` | Each is rejected with `hardshipKindNotAllowed`. The result's session is the same object that was passed in, `hardshipRequest` is null, and the cost's amount, schedule, kind and issuer are as they were entered |
| E7 | A request exists on `c2`. A second `addHardshipRequest` on `c2`, and on another card minimum `c3` | Both are rejected with `hardshipRequestExists`, and the session is the same object. After `removeHardshipRequest`, the add on `c3` is accepted |

### Adding a request

| Row | Input or state | Expected outcome |
|---|---|---|
| A1 | `reneeExampleSession`, `addHardshipRequest` on `c2` with `terms` `{ proposed: known(1500), unknownTerms: [], reportedExtras: [], confirmed: null }`, on a deep-frozen session | `ok` true, `createdId` null. `hardshipRequest` deep-equals `{ costId: 'c2', proposed: known(1500), unknownTerms: [], reportedExtras: [], confirmed: null, status: 'drafted' }`. `nextId` is still 3 and `costs` are unchanged. The input session is unchanged |
| A2 | An add on `c1` (kind `everyday`, issuer `notApplicable`) | `hardshipKindNotAllowed` |
| A3 | An add on `c9`, which does not exist | `unknownCost` |
| A4 | A request exists. An add on `c9` | `hardshipRequestExists`: the check for an existing request runs before the check for the cost |
| A5 | An add on a `currentCardMinimum` cost with issuer `other`, and on one with issuer `unknown` | `hardshipIssuerNotAllowed` each, session unchanged |
| A6 | `emptySession` with one once cost added: kind `currentCardMinimum`, issuer `original`, known amount and date, no plan and no snapshot. Then an add on it | Accepted. A request needs no plan |
| A7 | An add on a `currentCardMinimum` cost whose amount is unknown and whose date is unknown | Accepted. The request does not read the cost's amount or date |
| A8 | `removeHardshipRequest` after A1. Then once more | The first gives `hardshipRequest` null with every other part of the session as it was. The second gives `noHardshipRequest` |
| A9 | A kind check and an issuer check both fail: a cost of kind `collector` | `hardshipKindNotAllowed`: the kind check runs first |

### Checking the terms

| Row | Input or state | Expected outcome |
|---|---|---|
| T1 | `proposed` of kind `notApplicable` | `notApplicableNotAllowed` with field `proposed` |
| T2 | `proposed` known −1, known 1.5 and known `MAX_CENTS + 1`. Then known 0, known `MAX_CENTS`, unknown and notEntered | The first three give `amountInvalid` with field `proposed`. The other four are accepted |
| T3 | `proposed` known $50 on a $40 minimum | Accepted and stored as $50. The forecast does not change and no figure is computed from the two amounts |
| T4 | `unknownTerms` `['speed']`. Then `['fees', 'dates', 'fees']`. Then all eight ids. Then `[]` | The first gives `hardshipTermInvalid`. The second is stored as `['dates', 'fees']`. The third is stored in the order of `hardshipQuestionIds`. The fourth is accepted. `hardshipQuestionIds` has exactly the eight ids under Contract, in that order |
| T5 | Three reported extras. Then two | The first gives `tooManyExtras`. The second is accepted |
| T6 | Extras `[ok, { amount: notApplicable }]`. Then `[{ amount: known 1.5 }]`. Then `[{ amount: known 500, on: known '2026-02-30' }]`. Then `[{ amount: known −1, on: known '2026-02-30' }]`. Then `[{ amount: unknown, on: unknown }]` | `extraInvalid` with index 1 and field `amount`. Then index 0 and field `amount`. Then index 0 and field `on`. Then index 0 and field `amount`, because the amount is checked before the date. The last is accepted |
| T7 | `confirmed.payment` −1, 1.5 and `MAX_CENTS + 1`. Then 0 | The first three give `amountInvalid` with field `payment`. A payment of 0 is accepted |
| T8 | `from` `'2026-13-01'`. A known `through` `'2026-12-32'`. A known `confirmedOn` `'2026-02-30'`. `through` Day 8 with `from` Day 9. `through` equal to `from`. `through` unknown with `confirmedOn` unknown | `dateInvalid` with field `from`. Then `through`. Then `confirmedOn`. Then `rangeReversed`. Then accepted. Then accepted |
| T9 | Terms with a bad `proposed`, a bad extra and a bad `confirmed` together | `amountInvalid` with field `proposed`: the checks run in the order written. With `proposed` fixed, the result is the extra's rejection. With the extra fixed, it is the confirmed rejection |
| T10 | `editHardshipRequest` with no request | `noHardshipRequest` |
| T11 | `editHardshipRequest` on a request with status `asked`, sending new `proposed`, `unknownTerms`, one extra and a `confirmed` | All four fields hold what was sent, normalized. The status is still `asked` and `costId` is unchanged. Sending `confirmed` null afterwards clears it |
| T12 | `editHardshipRequest` with a bad extra | The rejection of T6, and the result's session is the same object. The request is as it was |
| T13 | A request with status `confirmedEffective`. `editHardshipRequest` with `confirmed` null | `confirmationMissing`, and the request is as it was. With a valid `confirmed` it is accepted |

### The status

| Row | Input or state | Expected outcome |
|---|---|---|
| S1 | `setHardshipStatus` with no request | `noHardshipRequest` |
| S2 | A request with confirmed terms set. For each of the 8 statuses as the old one and each of the 8 as the new one, 64 pairs, `setHardshipStatus` | Every pair is accepted and the status is the new one. The same status twice changes nothing |
| S3 | A request with `confirmed` null. `setHardshipStatus` to each of the eight statuses | `confirmedEffective` gives `confirmationMissing`, and the status stays. The other seven are accepted |
| S4 | A request with `proposed` $15, `unknownTerms` `['fees']`, one extra of $5 on Day 9 and a confirmed $15 from Day 9 through Day 9. Statuses `confirmedEffective`, then `refused`, then `confirmedEffective` | After each step the four term fields deep-equal what was sent. The forecast is E1's after `refused` and the figures of row F1 after the first and the last step |
| S5 | `setHardshipStatus` on any request | `costs`, `snapshot`, `plan` and `withdrawals` are unchanged. The cost `c2` keeps its amount $40 |
| S6 | `clear`, and `loadExample` for `renee` and `dana`, from a session with a request | `hardshipRequest` is null |

### The lock on the cost

| Row | Input or state | Expected outcome |
|---|---|---|
| L1 | A request on `c2`. `editCost` for `c2` with the amount $50 | `costHasHardshipRequest`, and the result's session is the same object |
| L2 | `editCost` for `c2` with the date Day 10 | `costHasHardshipRequest` |
| L3 | `editCost` for `c2` with a daily schedule | `costHasHardshipRequest` |
| L4 | `editCost` for `c2` with kind `otherBill` and issuer `notApplicable` | `costHasHardshipRequest` |
| L5 | `editCost` for `c2` with issuer `other` | `costHasHardshipRequest` |
| L6 | `editCost` for `c2` with only the label changed to `Card minimum` | Accepted. The id, amount, schedule and paid marks are as they were, and the label is `Card minimum` |
| L7 | `editCost` for `c2` with the same amount, schedule, kind and issuer, written with object keys in a different order | Accepted: the comparison is by value |
| L8 | `removeCost` for `c2`. Then for `c1` | `costHasHardshipRequest` for `c2`, session unchanged. `c1` is removed |
| L9 | `removeHardshipRequest`, then `editCost` for `c2` with the amount $50, then `removeCost` for `c2` | Both are accepted |
| L10 | `editCost` for `c1` with the amount $12 while the request is on `c2` | Accepted |
| L11 | `markPaid` and `unmarkPaid` for `c2` on Day 9, with a request | Both accepted. `assignCost` for `c2` to `cash` is accepted |
| L12 | `editCost` for `c2` with an empty label and the amount $50 | `costHasHardshipRequest`: the lock runs before the cost checks |
| L13 | `danaAsked37Session` (timing request on `c4`, `nextId` 5), then `addCost` for a card minimum (label `Card minimum`, amount known 4000, once on 2026-12-09, permitted `cash`, assigned `cash`, kind `currentCardMinimum`, issuer `original`), which is `c5`, then `addHardshipRequest` on `c5` with valid terms. Then: `editCost` and `removeCost` on `c99`; `editCost` on `c4` with every field as stored except the amount, known 7000; `removeCost` on `c4`; `editCost` on `c5` with every field as stored except the amount, known 5000; `removeCost` on `c5` | `unknownCost` for the two on `c99`. `costHasRequest` for both on `c4`. `costHasHardshipRequest` for both on `c5`. Each result's session is the same object, and ticket 16's guard is still in effect after this ticket's guard is added |

### From the session to the forecast

| Row | Input or state | Expected outcome |
|---|---|---|
| R1 | `toForecastInput(reneeDraftedSession)`, `toForecastInput(reneeConfirmedSession)` and `toForecastInput(reneeConfirmedFromDay15Session)` | They deep-equal `reneeOriginal`, `reneeConfirmed15` and `reneeConfirmedFromDay15` |
| R2 | A confirmed session with two reported extras | `confirmedTerms[0].extras` deep-equals the two extras, in order, and is not the same array as the session's. The session is not changed |
| R4 | `toForecastInput(danaExampleSession)` and `toForecastInput(reneeExampleSession)` | Unchanged: six keys, `confirmedTerms` `[]` |
| R6 | Renee after the count: confirmed from Day 9 through Day 9, `replaceSnapshot` on Day 9 with $45 cash and no card, `c1` marked paid on Day 9, `c2` not marked paid | Day 9 end $30: the $15 applies once on the counted day. Day 10 $20, Day 11 $10, Day 12 $0, Day 13 −$10, Day 14 −$20, first short day Day 13 at −$10 |

### Forecast figures with a reported fee or an unknown end

These rows use `reneeConfirmedSession` unless a row says otherwise. Where a row sets extras or an unknown through date, it runs `editHardshipRequest` with the fixture's `proposed` $15, `unknownTerms` `[]`, the fixture's `confirmed` (with `through` unknown where the row says so) and the extras the row names, so the status stays `confirmedEffective`. The figures are worked by hand. They are not PRD literals: they are test data worked by hand, approved by the owner on 2026-12-01, and never edited to fit the code.

| Row | Input or state | Expected outcome |
|---|---|---|
| F1 | One extra of $5 on Day 9 | Day 8 end $70. Day 9 to Day 14 end $40, $30, $20, $10, $0, −$10. Each day from Day 9 is exactly $5 lower than in E2, so the $5 is subtracted once. Every day is complete. First short day Day 14 at −$10, gap $10 |
| F2 | Two extras: $5 on Day 9 and $20 on Day 12 | Day 9 to Day 14 end $40, $30, $20, −$10, −$20, −$30. Every day is complete. First short day Day 12 at −$10 |
| F3 | One extra of $5 dated Day 8 on the session `reneeReturnDay9EndSession`, and the same with the extra dated Day 9 | Both are dropped: the first is before the counted day, and the second is on a day when `c2` is marked paid. Days 9 to 14 end $45, $35, $25, $15, $5, −$5 |
| F4 | One extra of $5 dated Day 10 on `reneeReturnDay9EndSession` | Day 9 end $45. Day 10 to Day 14 end $30, $20, $10, $0, −$10. Every day is complete |
| F5 | One extra of $5 dated Day 20 (2026-12-20), on the 14 day plan | The extra is not applied. Day 14 end is −$5. `owedLater` is `[{ costId: 'c2', on: '2026-12-20', amount: known 500 }]`. The same with an unknown amount lists `{ kind: 'unknown' }` and adds no partial entry |
| F6 | Status `accepted` or `offered`, with the same extra of $5 on Day 9 stored | The figures of E1. The extra is kept in the request and does not reach the forecast |
| F7 | The through date unknown, no extras | Day 8 end $70, complete. Day 9 to Day 14 end $45, $35, $25, $15, $5, −$5, each partial with `missing` exactly `[{ reason: 'confirmedEndUnknown', costId: 'c2' }]`. First short day Day 14 at −$5. `formatMoney` of Day 14 gives `−$5 short` and the one line `does not include: the end date of the confirmed payment for Credit card minimum` |
| F8 | The through date unknown, an extra of unknown amount on Day 9 and `c3` from E5 | Days 9 to 11 end $45, $35, $25, each partial with `missing` `[confirmedEndUnknown c2, extraMissing c2]` in that order. Days 12 to 14 end $15, $5, −$5, each partial with `missing` `[confirmedEndUnknown c2, extraMissing c2, costAmountMissing c3]` in that order |
| F9 | A `ForecastInput` built by hand from `reneeOriginal`: `c2` becomes a daily cost of $4 (400 cents) from 2026-12-01 through plan end, with `permitted` and `assigned` `cash`, kind `currentCardMinimum`, issuer `original`; `c1` as it is. One `confirmedTerms` entry for `c2`: payment 100 (a $1 payment) from 2026-12-06 through 2026-12-10, no extras | Day 5 end $80, Day 6 end $69, Day 7 $58, Day 8 $47, Day 9 $36, Day 10 $25, Day 11 $11, Day 12 −$3, Day 13 −$17, Day 14 −$31. First short day Day 12 at −$3. Every day is complete. Arithmetic: $150 − 5 × $14 = $80, then $10 + $1 = $11 a day for Days 6 to 10, then $14 a day |
| F10 | The same as F9 with the through date unknown | Day 5 end $80. Day 6 to Day 14 end $69, $58, $47, $36, $25, $14, $3, −$8, −$19, each partial from Day 6 with `missing` `[{ reason: 'confirmedEndUnknown', costId: 'c2' }]`. First short day Day 13 at −$8. Arithmetic: $11 a day from Day 6 on, so Day 6 is $80 − $11 and Day 14 is $80 − 9 × $11 |
| F11 | `c2` with an unknown amount and the same date, and confirmed $15 from Day 9 through Day 9 | Day 9 end $45, complete: the confirmed payment replaces the unknown amount. Without the request the same cost gives a partial figure with `costAmountMissing` |
| F12 | `c2` with no date (a once cost with an unknown date), and confirmed $15 from Day 9 through Day 9 | The confirmed terms match no occurrence. `c2` is in `unscheduled`. Every day is partial with `costDateMissing` for `c2`. Day 9 end $60, Day 14 end $10 |
| F13 | `c2` assigned to `either`: kind `currentCardMinimum`, `permitted` `either`, `assigned` `unassigned`, through unknown, on Renee's no-card session | The cost is listed in `unresolved` with why `unassigned`. Combined carries `confirmedEndUnknown` from Day 9. The cash ledger is partial from Day 9 with `costUnassigned` for `c2` and not `confirmedEndUnknown`. The card ledger is `none` |
| F14 | `reneeReturnDay9EndSession` with the through date unknown | Days 9 to 14 end $45, $35, $25, $15, $5, −$5, every day complete: the only occurrence the terms match is the Day 9 minimum, and it is marked paid, so it is dropped and adds no `confirmedEndUnknown` entry |

### The words, the order and the preconditions

| Row | Input or state | Expected outcome |
|---|---|---|
| M1 | `describeMissing({ reason: 'extraMissing', costId: 'c2' }, labelOf)` with the label `Credit card minimum` | `a fee or catch-up amount for Credit card minimum, amount or date not known`. `missingGroup` returns `doesNotInclude` |
| M2 | `formatMoney` of a partial with `[confirmedEndUnknown c2, extraMissing c2]` | The one line `does not include: the end date of the confirmed payment for Credit card minimum; a fee or catch-up amount for Credit card minimum, amount or date not known` |
| P1 | `forecast` of `reneeConfirmed15` with the entry's `costId` changed to `c9` | Throws a `RangeError` |
| P2 | `forecast` with two `confirmedTerms` entries for `c2` | Throws a `RangeError` |
| P3 | An extra with a known amount of 1.5 cents, and an extra dated `2026-02-30` | Each throws a `RangeError` |
| P4 | `forecast` with a `through` of `2026-02-30`, and with a payment of 1.5 | Each throws a `RangeError`, as before |
| X1 | The suites `forecast-fixtures`, `payment-methods`, `card-access`, `return-values`, `apply` and `format-money`, apart from rows M1 and M2 | Pass with no edit to any expected value |
| X2 | A search of `src/` for `unbuilt` | No match, and `unbuilt.ts` is gone |
| X3 | `git diff --name-only` for the ticket | Lists only files named under Target files, and none under `src/ui/`, `src/packages/sheets/`, `src/packages/content/`, `e2e/` or `scripts/`. No screen is added, so this ticket has no keyboard, 360px, error-field, seeded-journey or page-cap row. Dana's filled week sheet still prints on 4 pages (the existing cap test in the sheets suite passes with no edit) |

## Readings

The spec, the PRD and the design do not settle these. The ticket is built on the default. The owner can confirm or change any of them before the ticket is claimed. The owner has settled three points, which are written into the Contract and the rows and are not listed here: the $5 and $20 fee figures are test data; an extra dated on a day its cost is marked paid is dropped with it; a cost with a hardship request locks its amount, whole schedule, kind and issuer.

| Id | Choice | Default taken |
|---|---|---|
| Q1 | How the request is changed | Four commands: add, edit the terms, set the status, remove. The status has its own command so that "the terms are kept when a status moves away and back" is a rule `apply` keeps, not a habit of the screen. Adding always starts at `drafted` |
| Q2 | How many fees and catch-up amounts a request holds | At most two (`MAX_REPORTED_EXTRAS`). The type has no label, so the sheet and the screen call each one "fee or catch-up amount". The limit keeps the paper re-entry short |
| Q4 | Where an unknown through date is partial from | From the first applying occurrence that the terms match, through the last plan day, in combined and in the pocket the cost is paid from. When nothing matches inside the plan, nothing is partial, because the end date changes no figure |
| Q6 | How an unknown fee or catch-up amount is named | One new missing entry, `extraMissing`, with the fixed text in the Contract. It covers an unknown amount and an unknown date, because in both the charge is left out of the figure. The existing `costAmountMissing` would call the $15 minimum's amount unknown, which is false |
| Q7 | The names of the new rejection kinds and commands | As listed in the Contract. They do not clash with ticket 16's timing request, which has its own names. Every rejection a form can show has a kind of its own, so ticket 19 can place its message |
| Q9 | What a request needs to be added | A card minimum of the original issuer, nothing else. No plan, known amount or known date is needed, because the spec lets a request be entered with no plan, and an unknown minimum stays visible as partial |
| Q10 | The `unknownTerms` ids | Eight, from the PRD's worksheet sentence, kept in that order and without repeats. Ticket 19 writes the words and must use these ids |
| Q11 | A confirmed payment of $0, a through date equal to the from date, a proposed payment of $0 and a reported extra of $0 | All accepted. Zero is a known amount, and a one-day change is the Day 9 case in the PRD |
| Q12 | Return values and the week sheet | Not in this ticket. Ticket 19 adds the request to the return values, with the rule that the cost a request names keeps its line when it is paid, and to the sheet's requests section. Until then `toReturnValues` ignores a request and the four new fixture sessions are not in the round-trip lists |
| Q13 | The entry form and a locked cost | No screen can create a request before ticket 19, so the entry form cannot reach `costHasHardshipRequest` in this ticket. Ticket 19 maps that rejection to a message beside the cost's row, because the form shows its generic message for a kind it does not know |
| Q14 | A confirmed payment on a cost whose own amount is unknown | The payment replaces the amount on matching occurrences, as ticket 03's rule 4 says, so those days are complete. The cost's unknown original stays visible on the request and the sheet |
| Q15 | `unbuilt.ts` | Deleted, because no caller is left. If a later ticket needs it, that ticket adds it back |
| Q16 | Where an unknown end date shows when the cost's pocket is not chosen | Combined carries `confirmedEndUnknown`. The two pocket ledgers carry `costUnassigned` only, as ticket 03's rule 9 has it, so a pocket figure never names a date it did not use |
| Q17 | Clearing the confirmed terms while the status is `confirmedEffective` | Refused with `confirmationMissing`. The person first moves the status away, then edits. This keeps the rule that `confirmedEffective` always has terms |
| Q18 | What an extra with an unknown date does | It cannot be placed on a day, so every day of the plan is partial with `extraMissing` until the date is known (H8). It does not wait for the first matching minimum |
| Q19 | Order of the two cost guards | `unknownCost`, then ticket 16's `costHasRequest`, then `costHasHardshipRequest`, then the existing checks, in `editCost` and `removeCost`. A cost holds at most one kind of request, because the kinds differ. Both tickets guard the same two cases |

## Comments

- Deferred 2026-12-03: the owner cut this ticket for now to reach the Dec 10 end ("approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."). Its acceptance check reads unverified at Gate 3 until it is built.
- Done 2026-12-10: `vp run check` exit 0 on `bd0e24d` (9/9 tasks: lint/format/types clean on 692/628 files; 195 unit test files, 3,414 passed, 4 skipped, 1 todo; first-load 315,502 B gzip vs 320,000 B limit after owner-approved +5 KB step in `scripts/export-checks.ts`, `scripts/export-checks.test.ts` and `DESIGN.md`; export checks passed on 32 files; Chromium 1,495 passed, 7 skipped; a11y coverage verified; WebKit 1,459 passed, 43 skipped). Rows covered: `src/packages/domain/hardship.test.ts` covers E1–E7, E3b–E3d, E4b, A1–A9, T1–T13, S1–S6, L1–L13, R1/R2/R4/R6, F1–F14, P1–P4 plus approved triage rows T18-M (Monthly schedule lock + `howLong`), T18-B (`bank` pocket confirmed/extra), T18-D (H4 past extra drop + `lastPastPlan`); `src/packages/domain/format-money.test.ts` covers M1–M2; `src/packages/domain/return-update.test.ts` updates P11 for `costHasHardshipRequest` and enables unblocked Ticket 26 todos E5, P11 Renee, N1 (commands 20–23), and F6. `src/packages/domain/unbuilt.ts` deleted. Review: PASS (independent read-only Tier 2 review by subagent `a809d012`, 0 blockers; 2 minor notes on `return-update.test.ts` E5 `lockDayOne`/session-equality assertion and P11 `paid`/`stillOwed` assertion). Unverified: screen, sheet, return-values and paper-return integration wait on tickets 19 and 27.
