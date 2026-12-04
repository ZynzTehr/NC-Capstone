# 22: Record what happened

**What to build:** The Record what happened screen. A person writes down one outside action as separate facts: what they started, what they report as submitted or handed in, whether they hold evidence, whether proof was asked for, what answer came back, and whether a benefit was issued and is usable. No fact changes another, and none changes a balance. An unknown date and no receipt are allowed. A card balance-return request or check is written down the same way, and the person is offered Confirm card access again, which opens the screen where balances are entered. A record has one optional note. The person chooses on My week sheet which records print, and which notes. The chosen records print as action summaries, with the official source of their place, and as lines of the return block. There is no per-document tracker and no upload, and opening an outside link records nothing.

**Blocked by:** 08, 10, 14, 16, 17, 39, 40

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** fd036abaaeda2382361b5924403cc411db030d62

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Action records; Domain model (the action record, `Projected`); Forecast rules (money enters only through a snapshot; issued-benefit status never offsets a food cost); Sheets and print (the week sheet's sections, the return block table, the footer, the copy-by-hand view); Content register (a withdrawn route and an action record that names it); Module layout (frozen contracts: additions only); Shared parts and accessibility; Privacy by construction (the seeded journey); Testing Decisions (acceptance rows 6 and 11); Revised Plan (the note, one optional free-text field); Open Points rows on "confirm card access again" and on dates outside the plan. PRD: "Record what happened and continue", FR03, FR05, AC6, AC11, AC12, the ActionRecord row of the build plan table. `DESIGN.md`: Words; Screens (Record what happened, sketch w4); States; Print; Interaction and accessibility. `.agents/rules/product-invariants.md`: 1, 2, 5, 7. `.agents/rules/authored-content.md`: 2, 5, 6, 7. Tickets: 03 (`ActionRecord`, `apply`), 05 (`ReturnValues`), 06 (the `record` screen id), 07 and 08 (the register, channels, `route`), 10 (the money picture), 14 (the form parts and form conventions), 16 (`timingRequests` in the return values), 17 (`focusField`, `returnLineNumbers`, `hasRequest`, `sectionOptionsFor`, the footer versions list), 19 (the card bill line, `versionsText`), 20 (the guide boxes and the guide screen), 21 (the food screen's buttons), 23 (the week sheet, `WeekSheetOptions`). Owner decisions of 2026-12-01: 9 (action records join the return values).

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 39 and 40 as well. The route list and the California screen are theirs.
- **Routes.** A record names a route, never a county. The routes are `california` and `somewhere-else`, so `routeOptions` offers two. The place label is `California` and the action label is `California, Online`. No record holds a county, a ZIP code or a county id, and no row of this ticket types one into a record. The county card is not a record.
- **Channels of `california`**, in the register's order: `Online`, `By phone`, `By mail`, `By fax`, `In person`, `Paper form`, then `Not sure`. A record's channel is a way the person used, not a county's own value, so the county's phone or fax number is never on a record.
- **Versions.** The versions of a record are those of its route. A record on `california` adds `california, version 1` to `Source versions` and to the page footer (`Versions: california v1`). A county card adds its own `ca-<county>` version only on its own printed card (ticket 40), never on the week sheet. A record on `somewhere-else` adds `somewhere-else, version 2`.
- **Dates.** The next-step block's checked line for `california` reads `Official sources checked December 3 2026.`. A footer `printDate` of `2026-12-02` is `2026-12-03`, so a sheet is not dated before the record it quotes, and a `checkContent` call dated `2026-12-02` on the shipped register reads `2026-12-03`. A browser clock and a date that is a plan day (a record started on 2026-12-02, which is Day 2) do not change. Day 30 for `california` is `2027-01-02` and day 31 is `2027-01-03`.
- **Rows rewritten in place:** the `channelOptions` line, H1, H8, H14, F13, F15, reading 18, K1 and K3. Every other mention of `san-mateo`, of `San Mateo County, California` as a place or a label, or of a footer `san-mateo v1` is replaced by `california`, `California` and `california v1`. Row A7's invalid route `San Mateo` is now `California`, which is still a label and not an id, so it is still invalid. Rows H9, H17, F15 and the withdrawn rows use `california` as the withdrawn route. The route `indiana` is gone from every row.
- Row F5, F19, K1 to K3 and Y2 keep their meaning with `california`. The PDF in row Y2 is `artifacts/record-what-happened/y2-dana-records.pdf` as before.
- Ticket 40 deletes `e2e/food-maintained.spec.ts`. Where this ticket edits the food screen's button list, it edits the lists of rows K2, K3 and K18 of `e2e/food-california.spec.ts`: `Record what happened` follows the last print button and comes before `Choose a different place`, on the California screen with and without a card, and on the stale screen.
- No other line changes.
- [x] `ActionRecord` keeps every existing field and meaning and gains one optional field, `responseKind`. `types.ts` gains the three commands, the rejection kinds, the four field names and the two limits in the Domain section. Nothing is renamed or removed.
- [x] `apply` handles `addAction`, `editAction` and `removeAction` with the checks in the order the Apply section gives. A rejection leaves the session the same object.
- [x] The seven facts are independent. Editing one fact alone leaves the other six, the route, the channel, the access and the note equal, and changes no balance.
- [x] A submission or hand-in is accepted with no receipt and with an unknown date. A later verification request does not change it.
- [x] Action records are not part of the forecast input. `toForecastInput` returns the same six keys as before and the same values with or without records. A pending request, a transfer or a check that cannot be used adds no cash. Issued and usable status, a response of approved and a card access recorded on a record change no figure.
- [x] Issued-benefit status never changes a cost. No code reads `actionRecords` in `forecast.ts` or `to-forecast-input.ts`.
- [x] Newly usable money enters only through a new snapshot. The record stores nothing that changes a balance.
- [x] Opening an outside link creates no record and changes no status.
- [x] `src/packages/domain/words.ts` gains the word maps and `describeAction` from the Words section, and `index.ts` exports them.
- [x] `toReturnValues` and `fromReturnValues` carry the chosen records as `actionSummaries` as the Return values section says, and a rebuilt session holds those records with no note. A `ReturnValues` with no chosen record has no `actionSummaries` key and the keys it had before this ticket. Every `line` comes from `returnLineNumbers` (ticket 17), so no two printed lines share a number.
- [x] `weekSheet` gains the section `actionSummaries`, the action lines of the return block and the route versions, as the Sheet section says. A sheet with no chosen record is the sheet the earlier tickets build, with no change. The return block's `Source versions` row repeats every version in the sheet's footer, route versions included.
- [x] The screen `record` is built and registered as the Screen section says, with title `Record what happened`, and is reached from the food screen, the money picture and My week sheet by the buttons the Other screens section lists.
- [x] The button this ticket adds to the money picture is hidden in print, so Dana's money picture still prints on 3 pages (row Y7). The button lists of rows K2, K3 and K18 of `e2e/food-california.spec.ts` (which replaced `food-maintained`) list the food screen's buttons exactly, and read with `Record what happened` after the last print button and before `Choose a different place`. Row A3 of `e2e/assistance-worksheet.spec.ts` lists the Tab stops of the Somewhere else screen and reads the same.
- [x] The record form follows the conventions of tickets 14 and 15: an error beside its field with focus moved to it through `focusField` of ticket 17, an error on a choice group marked `role="radiogroup"` with `aria-invalid`, an answer that depends on another field cleared when either changes, and focus moved on purpose when a control unmounts.
- [x] A date inside the plan is picked from the day list. A date outside the plan, or with no plan at all, is typed in a `DateField`. `Date not known` is a choice for every date.
- [x] There is no per-document tracker and no upload. The screen has no file input and no row for a single document.
- [x] A card record offers `Confirm card access again`, which opens the entry screen (`enter`). Ticket 28, built after this one, changes that one target to `update` when the session has a plan and a count.
- [x] A note is one optional single-line field of at most 200 characters. It prints only when the person ticks it on My week sheet, and it is never part of the return values or re-entered.
- [x] A record that names a route closed to new use is kept and shown with the withdrawal notice and the source index. A route closed to new use is not offered for a new record.
- [x] A filled week sheet for Dana with the five default boxes still prints on 4 pages. With action summaries ticked and the two example records chosen it prints on at most 5 pages. If it needs more, the ticket stops and asks the owner and cuts no text. A combination of this ticket's box with another ticket's box is not covered by an approved cap; no row asserts it.
- [x] The record screen is used with the keyboard alone at 360px wide, and passes the shared accessibility fixture (zero axe violations, no sideways scroll, controls at least 44 by 44 CSS pixels) at 320px, 1280px and 200 percent text in the states `record/empty`, `record/filled` and `record/error`.
- [x] Every fixed string this ticket adds passes the banned-phrase check, and no string carries a typed value.
- [x] The seeded journey in the `privacy-guard` suite gains the seed `SEED-NOTE-W9`, typed in the note field, and still passes. Its printed sheet and copy view are checked for the seed. The guard's own seed-list test (row G28 of that suite) gains the entry for the seed, after the entry of ticket 20.
- [x] Named checks: the unit suite `action-record` in `src/packages/domain/action-record.test.ts` and the browser suite `record-what-happened` in `e2e/record-what-happened.spec.ts` pass in `pnpm check` (run as `vp run check`).
- [x] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values are literals from the PRD's tables or plain sums of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] Nothing typed reaches storage, the address, `history.state`, the page title, the console or an error message. No new subject is added to the shell's holder.
- [x] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | Add `ResponseKind`, `ActionInput`, `MAX_ACTIONS`, `MAX_NOTE_LENGTH`, three commands, eight rejection kinds, four field names. Add the optional field `responseKind` to `ActionRecord` |
| `src/packages/domain/apply.ts` | Add the three cases and the action checks |
| `src/packages/domain/words.ts` | Add `actionSubjectWords`, `responseKindWords`, `describeFact`, `describeAction` |
| `src/packages/domain/return-values.ts` | Add `ReturnAction`, `ChosenParts`, the optional `actionSummaries` field. `toReturnValues` gains an optional second parameter and numbers the action lines with `returnLineNumbers` (ticket 17). `fromReturnValues` rebuilds the records |
| `src/packages/domain/index.ts` | Already exports everything by `export *`. No change unless a name is missing |
| `src/packages/domain/action-record.test.ts` | New. Rows E1 to E4, E6 to E9 and A1 to A18 |
| `src/packages/domain/words.test.ts` | Add rows T1 to T7 |
| `src/packages/domain/return-values.test.ts` | Add rows X1 to X9 |
| `src/packages/sheets/action-summaries.ts` | New. `actionLabel`, `routeVersions`, `actionSummariesSection` and the fixed lines. `versionsText` and `noVersionsText` are ticket 19's, in `week-sheet.ts`, and are imported |
| `src/packages/sheets/action-summaries.test.ts` | New. Rows H1 to H17 |
| `src/packages/sheets/week-sheet.ts` | Add the section id, the two option fields, the chosen records, the action lines, the route versions appended to the footer list, the versions row and the register parameter |
| `src/packages/sheets/index.ts` | Export `actionLabel` and the new types |
| `src/ui/screens/record/record-words.ts` | New. Every fixed string of the screen |
| `src/ui/screens/record/record-form.ts` | New. The draft and the pure functions. No React import |
| `src/ui/screens/record/record-form.test.ts` | New. Rows F1 to F19 |
| `src/ui/screens/record/record.tsx` | New. `RecordScreen` |
| `src/ui/screens/record/record.module.css` | New |
| `src/ui/shell/screens.ts` | Register `record` |
| `src/ui/shell/resolve-entry.test.ts` | The row that lists the registered screens gains `record` in its sorted list and in the test name, after `bank`, and one `canShow` check for it. No expectation is removed |
| `src/ui/screens/week-sheet/section-options.ts` | The `actionSummaries` option, added inside `sectionOptionsFor` (ticket 17) |
| `src/ui/screens/week-sheet/week-sheet.tsx` | The two lists and the `Record what happened` button |
| `src/ui/screens/preview/build-sheet.ts` | The copy view passes `actionIds`. A `guide` option is never passed to a copy |
| `src/ui/screens/food/food.tsx` | The button `Record what happened` |
| `e2e/food-california.spec.ts` | The button lists of rows K2, K3 and K18: the `main.locator('button')` list gains `Record what happened` after `Print the food checklist` and before `Choose a different place` |
| `e2e/assistance-worksheet.spec.ts` | Row A3: the Tab stops of the Somewhere else screen gain `Record what happened` after `Print the food checklist` and before `Choose a different place` |
| `src/ui/screens/money/money.tsx` | The button `Record what happened`, with the class `screen-only` as well, so it does not print |
| `e2e/seeds.ts` | Add the seed |
| `e2e/support/typed-record.ts` | New. `typeRecord` |
| `e2e/record-what-happened.spec.ts` | New. Rows K1 to K19 and Y1 to Y7 |
| The seeded journey in `e2e/privacy-guard.spec.ts` | Add the steps in the Seeds section. They are row Z22 |
| Row G28 in `e2e/privacy-guard.spec.ts` | Its expected list of seed forms gains the entry `['SEED-NOTE-W9', 'U0VFRC1OT1RFLVc5']`, placed after the entry `['SEED-ASK-M9', 'U0VFRC1BU0stTTk=']` of ticket 20. No other expectation changes |

No other earlier test changes its expectations. The keyboard rows of the money picture and My week sheet suites reach a control by name and keep no exact stop list, so the added buttons do not break them. Rows M2 and M7 of `food-maintained` and row A3 of `assistance-worksheet` list the buttons or Tab stops of the food screens exactly and are edited as the table says. A row of ticket 19 or 20 that builds a week sheet whose footer lists versions and reads the `Source versions` row changes to the new text. The Done note lists each such row.

## Built on earlier tickets

Every number in Blocked by is a piece this ticket reuses or a row it edits. Each ticket is built as its own text says.

| Ticket | What this ticket takes from it |
|---|---|
| 08 | The register, the route records, their channels and `route(id, printDate, from)` |
| 10 | The money picture, where the button is added |
| 14 | The form parts and the form conventions |
| 16 | `timingRequests` in `ReturnValues`, which the line numbers count |
| 17 | `focusField` (`src/ui/parts/focus-field.ts`), `returnLineNumbers` in `return-values.ts`, `hasRequest` and the `requests` section of `week-sheet.ts`, and `sectionOptionsFor` in `section-options.ts` |
| 18 | The session `reneeConfirmedSession`, which row X9 builds on |
| 19 | The card bill line, which the line numbers count, and `versionsText` and `noVersionsText` in `week-sheet.ts`, and the private function `weekSheetVersions` in `build-sheet.ts`, whose list is the footer's `versions` |
| 20 | The two guide boxes of My week sheet, which this box follows, the guide's entry in the footer versions list, and the guide screen, where the seeded journey's steps start |
| 21 | The button lists of rows K2, K3 and K18 of `food-california`, rewritten by that ticket, which this ticket edits again |

## Domain

All of this is added to `src/packages/domain/types.ts`.

```ts
export const MAX_ACTIONS = 6
export const MAX_NOTE_LENGTH = 200

/** What the person reports the answer said. Absent means not written down. */
export type ResponseKind = 'approved' | 'notApproved' | 'other'

// ActionRecord gains one optional field, placed after `response`:
//   responseKind?: ResponseKind   // only when response.reported is true. The key is absent otherwise.

export type ActionInput = Omit<ActionRecord, 'id'>

// Command gains:
//   | { type: 'addAction'; action: ActionInput }
//   | { type: 'editAction'; id: ActionId; action: ActionInput }
//   | { type: 'removeAction'; id: ActionId }

// FieldName gains: 'started' | 'submitted' | 'verificationRequested' | 'response'

// Rejection gains:
//   | { kind: 'unknownAction' }
//   | { kind: 'tooManyActions' }
//   | { kind: 'actionRouteInvalid' }
//   | { kind: 'actionRouteNotAllowed' }
//   | { kind: 'actionAccessMismatch' }
//   | { kind: 'dateWithoutReport'; field: FieldName }
//   | { kind: 'responseKindWithoutResponse' }
//   | { kind: 'noteTooLong' }
```

`dateInvalid` already exists and is reused with the four new field names. `ReportedFact` is unchanged: `{ reported: boolean; on: DateValue }`. A fact that is not reported holds `on: { kind: 'unknown' }`.

The meaning of the existing fields, as this ticket fixes it:

- `subject` `assistance`: `routeId` is the id of a register record and `channel` is one of that record's channel ids or null. `access` is `notApplicable`.
- `subject` `cardBalanceReturn`: `routeId` and `channel` are null. `access` is the card access the person reports for that record, one of `available`, `unavailable`, `unknown`. It is a fact of the record only. It never reaches the snapshot, so the snapshot's own access still decides every figure.
- `started` is the attempt or started form. `submitted` is the reported submission, hand-in or request. `evidenceHeld` is true when the person holds a receipt, a confirmation or a copy. `verificationRequested` is the agency or company asking for proof. `response` is an answer coming back. `issued` and `usable` are `Tri`.

### Apply

```ts
// apply.ts, in run(): three new cases before the default
```

Checks, in this order. The first failure is returned, and the session is the same object.

1. `addAction` only: `session.actionRecords.length >= MAX_ACTIONS` gives `tooManyActions`.
2. `editAction` and `removeAction`: an id that no record has gives `unknownAction`. For `editAction` this comes before the checks below.
3. Route and access, by `subject`:
   - `assistance`: `routeId` null, or `routeId` or a non-null `channel` that does not match `/^[a-z0-9]+(-[a-z0-9]+)*$/` or is longer than 40 characters, gives `actionRouteInvalid`. Then `access` other than `notApplicable` gives `actionAccessMismatch`.
   - `cardBalanceReturn`: a non-null `routeId` or `channel` gives `actionRouteNotAllowed`. Then `access` equal to `notApplicable` gives `actionAccessMismatch`.
4. Dates, for `started`, `submitted`, `verificationRequested` and `response` in that order. For each: `reported` false with a known date gives `dateWithoutReport` with that field name. Then a known date that fails `isLocalDate` gives `dateInvalid` with that field name.
5. `responseKind` present while `response.reported` is false gives `responseKindWithoutResponse`.
6. The note: trimmed. A trimmed note longer than `MAX_NOTE_LENGTH` characters gives `noteTooLong`. An empty trimmed note is stored as null.

No other check is made. There is no order between the dates, no check that a fact needs another, and no check that a route id is in the register, because `domain` cannot see `content`.

`addAction` stores a deep copy with the id `'a' + session.nextId`, appends it to `actionRecords`, raises `nextId` by 1 and returns the id as `createdId`. It stores `responseKind` only when the input has it. `editAction` replaces the whole record with the checked input and keeps the id and the position. `removeAction` removes the record, keeps the other ids and order, and leaves `nextId` as it is.

No other command reads or changes `actionRecords`, except that `clear` and `loadExample` replace the whole session as they already do. `setPlan`, `replaceSnapshot`, `lockDayOne`, `markPaid`, `addCost`, `editCost` and `removeCost` leave the records equal.

## Words

```ts
// added to src/packages/domain/words.ts
export const actionSubjectWords: Record<ActionRecord['subject'], string>
export const responseKindWords: Record<ResponseKind, string>
export function describeFact(fact: ReportedFact, plan: PlanWindow | null): string
export function describeAction(action: Omit<ReturnAction, 'line'>, plan: PlanWindow | null): string
```

| Map | Key | Words |
|---|---|---|
| `actionSubjectWords` | `assistance` | `Applying for help from an agency` |
| | `cardBalanceReturn` | `Getting my release card balance back` |
| `responseKindWords` | `approved` | `Approved, as told to me` |
| | `notApproved` | `Not approved, as told to me` |
| | `other` | `Another answer` |

`describeFact`: not reported gives `No`. Reported with an unknown date gives `Yes, date not known`. Reported with a known date gives `Yes, ` and the date: `dayLabel(plan, date)` when the plan is not null, and the same text `dayLabel` gives outside a plan, `<formatDate(date)>, <year>`, when the plan is null. A date outside the plan therefore never reads `Day N`.

`describeAction` joins these parts with `; `, in this order:

1. `Started: <describeFact>`
2. `Reported submitted: <describeFact>`
3. `Evidence held: Yes` or `Evidence held: No`
4. `Verification requested: <describeFact>`
5. `Response: <describeFact>`
6. `Response said: <responseKindWords word>`, only when `responseKind` is present
7. `Issued: <triWords word>`
8. `Usable: <triWords word>`
9. `Card access: <cardAccessWords word>`, only when `subject` is `cardBalanceReturn`. An `access` of `notApplicable` there reads as the word for `unknown`

`describeAction` takes no id and no note, so no note can reach a line of paper through it.

## Return values

```ts
// added to src/packages/domain/return-values.ts
export type ReturnAction = {
  line: number                           // this entry's own printed number. It is not a cost line
  subject: ActionRecord['subject']
  routeId: string | null
  channel: string | null
  started: ReportedFact
  submitted: ReportedFact
  evidenceHeld: boolean
  verificationRequested: ReportedFact
  response: ReportedFact
  responseKind?: ResponseKind
  issued: Tri
  usable: Tri
  access: CardAccess | 'notApplicable'
}
export type ChosenParts = { actionIds?: readonly ActionId[] }
// ReturnValues gains: actionSummaries?: ReturnAction[]
export function toReturnValues(session: Session, chosen: ChosenParts = {}): ReturnValues | null
```

- `toReturnValues(session)` and `toReturnValues(session, {})` are what the earlier tickets built. The cost, timing request and hardship parts are built first and `actionSummaries` is added last, with a conditional spread. It is set only when at least one record is chosen, so a `ReturnValues` with none has no `actionSummaries` key, and for a session with no request it has exactly the ten keys of ticket 23's row V4. Every earlier row stands.
- The chosen records are those of `session.actionRecords` whose id is in `chosen.actionIds`, in the order of the session, whatever the order of the ids. An id that no record has is ignored.
- Each entry copies the record without its `id` and its `note`. Its `line` is `returnLineNumbers(parts).next + index`, where `parts` is the cost lines, the timing request blocks and the hardship block of the same `ReturnValues` (the function is ticket 17's, widened by ticket 19) and `index` counts from 0. The numbering is one sequence: lines 1 to 8, the cost lines from 9, one line for each timing request, one line for the hardship request, then the action lines, so no two lines share a number. Dana's four cost lines and no request make the first action line 13. With a timing request on Dana the first action line is 14. Renee's two cost lines and the hardship request make it 12. The `line` of a timing request block or of the hardship block keeps naming the cost's line, so this ticket never reads it as a printed number.
- `fromReturnValues` sends one `addAction` for each entry, in `line` order, after the withdrawals and the expected pay and before `lockDayOne`, through the local `send` that every step of that function uses. The action sent is the entry without its `line`, with `note: null`. A rejection is reported as `{ line: <the entry's line>, rejection }`, and no session is returned. The rebuilt records take the ids `'a' + nextId` in that order.
- The round trip gains a property: the rebuilt records equal the chosen records, apart from their ids and notes, and the rebuilt forecast equals the printed one.

## Sheet

`src/packages/sheets/action-summaries.ts` holds these. The fixed lines are exported constants.

```ts
export const actionSummariesHeading = 'Action summaries'
export const actionSummariesIntro = 'Self-reported. Nothing here shows that an agency received or accepted anything.'
export const actionSummariesClosing = 'Money that becomes usable counts only after I count my balances again.'
export const nextStepHeadingPrefix = 'Next official step: '
export const cardReturnLabel = 'Card balance return'
export const unlistedPlaceLabel = 'A place no longer listed'

export function actionLabel(
  action: Pick<ReturnAction, 'subject' | 'routeId' | 'channel'>,
  from?: Register,
): string
export function routeVersions(
  actions: readonly Pick<ReturnAction, 'subject' | 'routeId'>[],
  from?: Register,
): ContentVersion[]
export function actionSummariesSection(
  records: readonly ActionRecord[],
  plan: PlanWindow,
  noteIds: readonly ActionId[],
  printDate: string,
  from?: Register,
): SheetSection
```

`from` defaults to the shipped `register`.

- The record of a route id is `from.find((record) => record.kind === 'route' && record.id === routeId)`, so a record of another kind never matches.
- `actionLabel`: for `cardBalanceReturn`, `Card balance return`. For `assistance`, the route record's `place`, then `, ` and the channel's `label` when `channel` is not null and is one of that record's channels. A route id that is not in the register gives `A place no longer listed`.
- `routeVersions`: for each `assistance` entry whose route is in the register, `{ id, version }` of that record, once per route, in the order of first appearance.
- `versionsText` and `noVersionsText` were created by ticket 19 in `week-sheet.ts` (`<id>, version <n>` for each, joined by `; `; with none, `None used on this sheet`). This file imports them and does not declare them again.
- `actionSummariesSection` returns `{ id: 'actionSummaries', heading: 'Action summaries', boxed: false, copyByHand: false, blocks }` with these blocks, in order:
  1. A paragraph: `actionSummariesIntro`.
  2. For each record, in the order given, a `fields` block whose heading is `actionLabel` and whose rows have a null hint and a text cell. The rows are `Started`, `Reported submitted`, `Evidence held`, `Verification requested`, `Response` (each of these is the `describeFact` text, except `Evidence held`, which is `Yes` or `No`), then `Response said` when `responseKind` is set (the `responseKindWords` word), `Issued` and `Usable` (the `triWords` words), `Card access` for a card record (the `cardAccessWords` word, `I don't know` when the access is `notApplicable`), and `Note` only when the record's id is in `noteIds` and its note is not null (the note as stored). The values are the same texts `describeAction` builds, without their labels. `plan` is used by `describeFact`, and `printDate` is the date the `route` calls use.
  3. For each distinct route of the `assistance` records that is in the register, in order of first appearance, the next official step: a `fields` block with no rows and the heading `Next official step: <place>`; a paragraph with the head's `checkedLine`; one more paragraph only in these cases: the view's `warning` for a view `staleFallback`, or for a view `entryOnly` whose `warning` is not null, or the view's `notice` for a view `withdrawn` (a view `maintained`, and an `entryOnly` view with a null `warning`, add no paragraph); a `source` block for the first entry of the view's `sourceIndex` (the primary source), with its label and address; then a paragraph with `agencyLine`. The view is `route(id, printDate, from)`, so a route past 30 days shows the stale warning and a withdrawn route shows its notice.
  4. A paragraph: `actionSummariesClosing`.

`week-sheet.ts` changes:

- `WeekSheetSection` gains `'actionSummaries'`. `WeekSheetOptions` gains `actionIds?: ActionId[]` and `noteIds?: ActionId[]`, the records and the notes the person chose. A caller that names neither gets the sheet the earlier tickets build.
- `weekSheet(session, options, footer, from: Register = register)`. No earlier ticket adds a register parameter to `weekSheet`; this ticket creates this one.
- The chosen records are the records of the session whose id is in `options.actionIds`, in session order. Ids that no record has are ignored. They are read for the return block and for the section.
- The section `actionSummaries` is built when `options.sections` has `'actionSummaries'` and at least one record is chosen. It is position 6 of the table below: after `requests` (ticket 17) and before `applicationSummary`. The order on the page with every section ticked is the table below, whatever order the person ticked.

  | Position | Section id | Heading printed | Built when | Created by |
  |---|---|---|---|---|
  | 1 | `plan` | (as today) | always | existing |
  | 2 | `balances` | Balances and plan dates | ticked | existing |
  | 3 | `costs` | Costs and day by day | ticked | existing |
  | 4 | `firstGap` | First gap and payment limits | ticked | existing |
  | 5 | `requests` | `Requests` | ticked and `hasRequest(session)` | 17 (timing blocks), 19 (the hardship blocks) |
  | 6 | `actionSummaries` | `Action summaries` | ticked and at least one chosen record | this ticket |
  | 7 | `applicationSummary` | Facts for an official application | ticked | existing |
  | 8 | `balanceReturnQuestions` | per ticket 20 | ticked and a guide is present | 20 |
  | 9 | `bankingQuestions` | per ticket 20 | ticked and a guide is present | 20 |
  | 10 | `returnBlock` | To continue on the website | ticked | existing |
  | 11 | `handwriting` | Notes by hand | ticked | existing |

  Section ids in a built model never repeat. A test states its section id list as a subsequence of this table.
- The return block gains one numbered line for each chosen record: `number` is `String(entry.line)`, `label` is `actionLabel(entry, from)`, `value` is `describeAction(entry, plan)`. It is built from `toReturnValues(session, { actionIds })`. Ticket 09 kept the default layout, so the return lines stay in the one section `returnBlock`. The action lines come after the request and card bill request lines (tickets 17 and 19) and before the `Source versions` row. The whole block is numbered as in the table below, where `C` is the number of cost lines, `T` the number of timing request lines, `H` 1 when the hardship request is present and 0 otherwise, and `i` and `j` count from 0.

  | Number | Label | Value | Created by |
  |---|---|---|---|
  | 1 to 8 | as today | as today | existing |
  | 9 to 8+C | the cost's label | `describeCost` | existing |
  | 9+C+i | `Request for line <k>, <label of cost line k>` | `describeTimingRequest(block, plan)` | 17 |
  | 9+C+T (only when H is 1) | `Card bill request for line <k>, <label of cost line k>` | `describeHardshipRequest(block, plan)` | 19 |
  | 9+C+T+H+j | `actionLabel(entry, from)` | `describeAction(entry, plan)` | this ticket |
  | unnumbered | `Source versions` | `versionsText` of the model's final footer versions | 19 (the function and its list), 20 and this ticket feed the list |
  | unnumbered | `Check` | as today | existing |

  No two numbered lines on one sheet share a number, except the existing line 7 rows for several withdrawals. Request lines print whether or not the `requests` box is ticked, because they are return values. Action lines print only for the records the person chose. Dana with four cost lines, one timing request and two records chosen: the request is 13 and the actions are 14 and 15. `returnLines(session, versions: readonly ContentVersion[] = [], chosen?: ChosenParts, from: Register = register)` takes the footer's final list (ticket 19's second parameter, kept in place), the chosen parts and the register. `checkLine` and `weekSheetFigures` are unchanged, because records change no figure.
- Page caps, Letter paper, Chromium PDF. A test asserts only the rows marked asserted. If a measured count is above its cap, the ticket stops and asks the owner and cuts no text.

  | Sheet and the boxes ticked | Cap | Status |
  |---|---|---|
  | Dana's filled week sheet, default boxes (boxes 1, 2, 3, 5, 6 of the list in the Other screens section), no request | 4 | existing, asserted by row Y5 |
  | Dana's filled week sheet, default boxes plus `Requests and their terms`, one timing request | 5 | owner approved, asserted by ticket 17 |
  | Dana's filled week sheet, default boxes plus `Action summaries` with both example records chosen | 5 | owner approved, asserted by row Y2 |
  | Dana's filled week sheet, default boxes plus both guide boxes | 7 | owner approved, asserted by ticket 20 |
  | Default boxes plus action summaries plus another ticket's box | none | not approved, not asserted |

- `printDate` for the section and for every `route` call is `footer.printDate`.
- The footer's `versions` is the list passed in (the private `weekSheetVersions` of `build-sheet.ts` gives it. Ticket 19 creates it and ticket 20 adds its entry, in build order; this ticket changes none of them), with `routeVersions(chosen)` appended for each id not already in it, after any version already in the list. Call the result `finalVersions`. With no chosen record the footer is the one passed in.
- The row `Source versions` already reads `versionsText` of the final footer's versions (ticket 19). This ticket changes it only by appending route versions to the footer list as the bullet above says, and `weekSheet` passes `finalVersions` to `returnLines`. The row lists every version on the sheet, not only route versions. With no version at all it reads `None used on this sheet`.
- The model has no other change. The `actionSummaries` section is not `copyByHand`. The copy-by-hand text gets the action lines through the return block.

## Record form

`src/ui/screens/record/record-form.ts` has no React import. Its fixed strings are in `record-words.ts`, an object `recordWords` of strings and no functions except `saved(n)`, so a test can read them all.

```ts
export type ChannelDraft = { kind: 'none' } | { kind: 'notSure' } | { kind: 'channel'; id: string }
export type FactKey = 'started' | 'submitted' | 'verificationRequested' | 'response'
export type FactDraft = { reported: boolean; on: DayDraft }   // DayDraft from parts/field-values
export type RecordDraft = {
  id: ActionId | null                 // null for one not saved yet
  subject: 'assistance' | 'cardBalanceReturn' | null
  routeId: string | null
  channel: ChannelDraft
  started: FactDraft
  submitted: FactDraft
  evidenceHeld: boolean
  verificationRequested: FactDraft
  response: FactDraft
  responseKind: ResponseKind | null   // null reads Not written down
  issued: Tri
  usable: Tri
  access: CardAccess
  note: string
}
export type RecordSubmit =
  | { ok: true; session: Session; commands: Command[]; id: ActionId }
  | { ok: false; errors: FieldError[] }   // FieldError from '../enter/entry-form'
export type RouteOption = { value: string; label: string }

export function newRecordDraft(): RecordDraft
export function draftOfRecord(record: ActionRecord, plan: PlanWindow | null): RecordDraft
export function setSubject(draft: RecordDraft, subject: 'assistance' | 'cardBalanceReturn'): RecordDraft
export function setRoute(draft: RecordDraft, routeId: string): RecordDraft
export function setReported(draft: RecordDraft, fact: FactKey, reported: boolean): RecordDraft
export function recordErrors(draft: RecordDraft): FieldError[]
export function submitRecord(draft: RecordDraft, session: Session): RecordSubmit
export function canAdd(session: Session): boolean
export function routeOptions(today: string, keep: string | null, from?: Register): RouteOption[]
export function channelOptions(routeId: string | null, from?: Register): RouteOption[]
export function recordRow(record: ActionRecord, n: number, plan: PlanWindow | null, today: string, from?: Register):
  { n: number; label: string; text: string; notice: string | null; sources: OfficialLink[] }
```

- `newRecordDraft`: `id` null, `subject` null, `routeId` null, `channel` none, every `FactDraft` `{ reported: false, on: { kind: 'none' } }`, `evidenceHeld` false, `responseKind` null, `issued` `unknown`, `usable` `unknown`, `access` `unknown`, `note` `''`.
- `draftOfRecord`: the reverse of the build below. A known date inside the plan is `{ kind: 'day', date }`, a known date outside the plan or with no plan is `{ kind: 'other', date }`, an unknown date on a reported fact is `{ kind: 'unknown' }`, and a fact that is not reported has `{ kind: 'none' }`. A null `channel` on an assistance record is `{ kind: 'notSure' }`, and a non-null `channel` is `{ kind: 'channel', id }` whether or not the register lists it. A card record has `routeId` null and `channel` none. `access` is the record's access, except that `notApplicable` becomes `unknown`. An absent `responseKind` is null. A null note is `''`.
- `setSubject` clears `routeId` (null), `channel` (none) and `access` (`unknown`). `setRoute` clears `channel`. `setReported` to false sets that fact's `on` to none, and for `response` also sets `responseKind` to null. `setReported` to true sets `on` to none, so the day has to be chosen.
- `recordErrors`, in the order of the fields. Messages are in the table below. A card draft has no route or channel check. A fact that is `reported` is checked for its day: `none` gives the choose message, `other` with an empty text gives `Enter the date.`, and `other` with a text that fails `isLocalDate` gives `Enter a real date.`. `unknown` and `day` pass.
- The input built from a valid draft: `subject`; for `assistance` the `routeId`, the channel id or null for not sure, and `access` `notApplicable`; for `cardBalanceReturn` null route, null channel and the draft's `access`; each fact `{ reported, on }` with `on` unknown when not reported and the date when `day` or `other`; `evidenceHeld`; `responseKind` only when the response is reported and the kind is not null; `issued`; `usable`; `note` as typed, which `apply` trims.
- `submitRecord`: errors from `recordErrors` first, and then nothing is applied. Otherwise it builds the input and sends `addAction` for a draft with a null `id`, and `editAction` for one with an id. It sends no command and returns the same session when the input equals the stored record (compared apart from the id and with the note trimmed). The ok result's `id` is the id of the added record (`createdId`), or the draft's `id` for an edit and for a submission that sends nothing. Any rejection becomes the one error `{ field: 'rec:form', message: 'This could not be saved. Check the form and try again.' }`. No control has the id `rec:form`. The error text never carries a typed value.
- `canAdd(session)` is `session.actionRecords.length < MAX_ACTIONS`.
- `routeOptions(today, keep)`: the route records of the register that are not withdrawn, in register order, as `{ value: id, label: place }` (from `routes(today, from)`), plus, when `keep` names a route that is withdrawn, one more option for it, last, labelled `<place> (closed to new use)`, where `<place>` is `route(keep, today, from).head.place`. A `keep` that is null, that names a route that is not withdrawn, or that the register lacks adds nothing.
- `channelOptions(routeId)`: the route's channels in register order as `{ value: id, label }`, then `{ value: 'not-sure', label: 'Not sure' }`. With no route, or an id the register lacks, only `Not sure`. California gives `Online`, `By phone`, `By mail`, `By fax`, `In person`, `Paper form`, `Not sure`. Somewhere else gives `Find my state's agency`, `Not sure`.
- `recordRow`: `label` is `actionLabel`, `text` is `describeAction(record, plan)`. When the record's route is withdrawn (`route(id, today, from)` has the view `withdrawn`), `notice` is the withdrawal notice from the register strings and `sources` is that view's `sourceIndex`. Otherwise `notice` is null and `sources` is empty.

Error messages and the field that carries each:

| Field id | Message | When |
|---|---|---|
| `rec:subject` | `Choose what this is about.` | No subject |
| `rec:route` | `Choose the place.` | Assistance with no place |
| `rec:channel` | `Choose how, or choose Not sure.` | Assistance with a place and no channel answer |
| `rec:<fact>:on` | `Choose the day, or choose Date not known.` | A reported fact whose day is `none`, with a plan |
| `rec:<fact>:on` | `Choose I know the date, or Date not known.` | The same with no plan |
| `rec:<fact>:on` | `Enter the date.` / `Enter a real date.` | A typed date that is empty / not a real date |
| `rec:note` | `Keep the note to 200 characters or fewer.` | A note whose trimmed text is longer than `MAX_NOTE_LENGTH` |

`<fact>` is `started`, `submitted`, `verification` or `response`, as in the field ids below (`FactKey` `verificationRequested` has the id part `verification`). The summary line above the buttons is `errorSummary(count)` from `entry-form.ts`: `1 thing to fix. Nothing was saved yet.` or `<n> things to fix. Nothing was saved yet.` The error `rec:form` (`recordErrors` already catches every date and note fault, so a draft that passed it is rejected only with `tooManyActions` or `unknownAction`, which the screen cannot reach) shows its message in the summary line in place of `errorSummary(count)`, with no field error and no focus move.

## Screen

The id is `record`, which ticket 06's table already lists. The title and heading are `Record what happened`. `canShow` is `() => true`. The component is named `RecordScreen`, because `Record` is a TypeScript name. No subject is added to the holder. The screen shows every record of the session, so it needs none, and Back and Forward reopen it with the list as the session holds it. Typing that was not saved with Save this record is lost when the person leaves the screen.

Top to bottom:

1. The heading, then three lines: `Write down what happened with one outside action. Each fact is separate, so answer only what I know.` / `Opening a link on this site records nothing. Nothing here changes my money or is sent anywhere.` / `Detailed proof and interview notes stay on the paper worksheet.`
2. An h2 `Records I have written down` (`tabIndex` -1, so it takes focus by script and is not a Tab stop, id `rec-list-heading`). With no record: `None yet.` Otherwise a list, one item for each record in session order. An item shows `Record <n>: <label>` in bold (n counts from 1), then the `describeAction` text, then the text buttons `Change record <n>` (id `rec:change:<id>`) and `Remove record <n>`. When the row has a notice, it also shows the notice and a `SourceIndex` of its sources.
3. Under the list when it is not empty: when a record is a card record, the line `A card record changes no balance. To count a card that works again, enter my balances again.` and the text button `Confirm card access again`, which navigates to `enter`. When `toReturnValues(session)` is null: the line `To print a record on a week sheet, enter my money and costs first.` and the text button `Enter my money and costs` (to `enter`). Otherwise: the text button `Choose records to print on My week sheet` (to `week-sheet`).
4. The form. Its h2 is `Add a record`, or `Change record <n>` while a record is being changed. When `canAdd(session)` is false and no record is being changed, the form is replaced by the line `Six records are saved. Remove one to add another.`
5. A polite `output` line, the summary, `Back to my money picture` (a text button to `picture`, shown only when `toForecastInput(session)` is not null) and `Back to start`.

The screen reads the device date once, with `todayLocal()` from `src/ui/shell/today.ts`, while rendering, and passes it as `today`. The form holds these fields in order. Ids are fixed so a test can find them. A group is `StatusChoice`, a day is `DayPicker`, text is `TextField`. The option values of a group are: for `rec:subject`, `assistance` and `cardBalanceReturn`; for each Yes or No group, `yes` and `no`; for `rec:issued` and `rec:usable`, `yes`, `no` and `unknown`; for `rec:access`, `available`, `unavailable` and `unknown`; for `rec:responseKind`, `approved`, `notApproved`, `other` and `none` (`Not written down`); for `rec:route`, the route id; for `rec:channel`, the channel id or `not-sure`.

| Field id | Part | Legend or label | Options and rules | Shown when |
|---|---|---|---|---|
| `rec:subject` | `StatusChoice` | `What is this about?` | `Applying for help from an agency`, `Getting my release card balance back` | Always |
| `rec:route` | `StatusChoice` | `Which place?` | `routeOptions(today, the saved route)` | Subject is assistance |
| `rec:channel` | `StatusChoice` | `How did I do it?` | `channelOptions(route)`. Hint: `Choose Not sure if I cannot say.` | Subject is assistance and a place is chosen |
| `rec:started` | `StatusChoice` | Table below | `Yes`, `No` | A subject is chosen |
| `rec:started:on` | Day control | `Day I started`, typed `Date I started` | Below | `started` is Yes |
| `rec:submitted` | `StatusChoice` | Table below | `Yes`, `No` | A subject is chosen |
| `rec:submitted:on` | Day control | `Day I submitted or handed it in`, typed `Date I submitted or handed it in` | | `submitted` is Yes |
| `rec:evidence` | `StatusChoice` | Table below | `Yes`, `No` | A subject is chosen |
| `rec:verification` | `StatusChoice` | Table below | `Yes`, `No` | A subject is chosen |
| `rec:verification:on` | Day control | `Day they asked`, typed `Date they asked` | | `verificationRequested` is Yes |
| `rec:response` | `StatusChoice` | Table below | `Yes`, `No` | A subject is chosen |
| `rec:response:on` | Day control | `Day I got the answer`, typed `Date I got the answer` | | `response` is Yes |
| `rec:responseKind` | `StatusChoice` | `What did the answer say?` | `Approved, as told to me`, `Not approved, as told to me`, `Another answer`, `Not written down` | `response` is Yes |
| `rec:issued` | `StatusChoice` | Table below | `Yes`, `No`, `I don't know` (from `triWords`) | A subject is chosen |
| `rec:usable` | `StatusChoice` | Table below | `Yes`, `No`, `I don't know` | A subject is chosen |
| `rec:access` | `StatusChoice` | `Can the card be used today?` | `Available`, `Not available`, `I don't know` (from `cardAccessWords`) | Subject is a card record |
| `rec:note` | `TextField` | `Note (optional)` | `maxLength` 200. Hint: `Prints only if I choose it on My week sheet. Do not write a name, a case number or a card number.` | A subject is chosen |

After `rec:usable` and before `rec:access` the form shows the line `This record never changes my money. Money that becomes usable counts only after I enter my balances again.`

| Fact | Assistance legend | Card legend | Hint |
|---|---|---|---|
| started | `Did I start it?` | `Did I start asking for my card balance?` | Assistance: `For example, I opened an online form and began it.` Card: `For example, I began a request, or asked for a check or a transfer.` |
| submitted | `Did I submit it or hand it in?` | `Did I send the request?` | `Say yes only if I did it myself. I do not need a receipt.` |
| evidence | `Do I hold something that shows it?` | Same | `A receipt, a confirmation page or a copy. Having none changes nothing else here.` |
| verification | `Did the agency ask me for proof or more information?` | `Did the card company ask me for proof or more information?` | `Being asked does not undo what I reported submitting.` |
| response | `Did I get an answer?` | Same | Assistance: `An answer is not the same as money received.` Card: `An answer is not the same as money I can use.` |
| issued | `Has the benefit been issued?` | `Has a check or transfer been issued?` | `Issued is not the same as usable.` |
| usable | `Can I use it now?` | `Can I use the money now?` | None |

The day control, for a fact that is Yes:

- With a plan (`session.plan` is not null): a `DayPicker` with the plan, the other-date option `A date outside the plan` with the typed field label from the table, and the unknown option `Date not known`. It lists every plan day, so a date inside the plan is picked.
- With no plan: a `StatusChoice` with the same id and legend, the options `I know the date` (draft kind `other`) and `Date not known` (kind `unknown`), and below it, when the first is chosen, a `DateField` with id `<id>-date` and the typed field label. The error for the day shows on the choice.

Behaviour:

- A new record starts from `newRecordDraft()`. Every fact reads No, `issued` and `usable` read `I don't know`, the answer kind reads `Not written down` and the card access reads `I don't know`. A field that changes through `setSubject`, `setRoute` or `setReported` clears the answers that depend on it, as that function says.
- The primary button is `Save this record`. With errors the screen stays, every typed value stays, each error shows beside its field, focus moves to the first one (a group takes focus on its first radio) through `focusField` of ticket 17, and the summary reads `errorSummary(count)`. A change to a field clears only that field's error.
- A save that is accepted sends the commands through the store. The form returns to Add mode with a new draft, the summary reads `Record <n> saved.` (n is the record's position), and focus moves to that record's `Change record <n>` button.
- `Change record <n>` loads `draftOfRecord`, shows the h2 `Change record <n>`, adds the text button `Cancel this change`, and moves focus to the first field. `Cancel this change` drops the draft, returns to Add mode and moves focus to that record's `Change record <n>` button.
- `Remove record <n>` sends `removeAction` at once, with no confirmation. If that record was being changed, the form returns to Add mode. The summary reads `Record removed.` and focus moves to `rec-list-heading`.
- Nothing is sent when the screen opens, and nothing on it opens a link.

Keyboard: every control is reachable. In the empty state the Tab stops are exactly: the subject group, `Save this record`, `Back to start`, `Blank sheet to print`, `About and limits`. After Assistance is chosen with nothing else changed they are exactly: the subject group, the place group, then the groups `Did I start it?`, `Did I submit it or hand it in?`, `Do I hold something that shows it?`, `Did the agency ask me for proof or more information?`, `Did I get an answer?`, `Has the benefit been issued?`, `Can I use it now?`, then `Note (optional)`, `Save this record`, `Back to start`, `Blank sheet to print`, `About and limits`. A radio group is one stop.

## Other screens

- Food (`food.tsx`): directly after the print buttons (after `Print the food checklist` when the screen has it, else after `Print this route card`) and before the source index, so before `Choose a different place`, a text button `Record what happened` to `record`, with the same class as those buttons. It shows for every route view, withdrawn included.
- Money picture (`money.tsx`): after `Print a blank week sheet` and before `Change my money and costs`, a text button `Record what happened`, with the class `screen-only` as well as its button class, so it does not print. The closing group of the picture is, in order, `My week sheet`, `Print a blank week sheet`, `Record what happened`, `Change my money and costs`, `Back to start`.
- My week sheet (`week-sheet.tsx`): after `Use a blank handwriting sheet` and before `Change my money and costs`, a text button `Record what happened`. In addition:
  - The option with value `actionSummaries`, the last entry of the list (box 10 of the table below), added inside `sectionOptionsFor` in `section-options.ts` (ticket 17 created it), label `Action summaries (what I wrote down on Record what happened)`. It shows only when the session has at least one record, and starts unticked. A held choice (from an earlier preview) is filtered through `sectionOptionsFor(session)` when the screen opens and again in `preview`, so an older held choice of it is ignored when no record exists. The list of boxes, in order:

    | Order | Box label (exact) | Value | Shown when | Starts ticked | Ticket |
    |---|---|---|---|---|---|
    | 1 | Balances and plan dates | `balances` | always | yes | existing |
    | 2 | Costs and the day-by-day table | `costs` | always | yes | existing |
    | 3 | First gap and payment restrictions | `firstGap` | always | yes | existing |
    | 4 | Requests and their terms | `requests` | `hasRequest(session)` | yes, when shown | 17 |
    | 5 | Return values, to continue on the website | `returnBlock` | always | yes | existing |
    | 6 | Handwriting space | `handwriting` | always | yes | existing |
    | 7 | Facts for an official application (money on hand, not income) | `applicationSummary` | always | no | existing |
    | 8 | Questions about getting my card balance back | `balanceReturnQuestions` | always | no | 20 |
    | 9 | Questions about bank accounts | `bankingQuestions` | always | no | 20 |
    | 10 | Action summaries (what I wrote down on Record what happened) | `actionSummaries` | the session has a record | no | this ticket |

    The list order is not the print order. Box counts: eight with no request and no record, nine with a request or a record, ten with both. A row of this ticket that states a count says which of these it assumes.
  - While it is ticked, a `CheckList` with id `actionRecords`, legend `Which records print`, and one option for each record: value the record's id, label `Record <n>: <label>`. None starts ticked. If Preview and print is pressed with it ticked and no record ticked, the screen stays, shows the error `Choose at least one record, or untick action summaries.` beside this list, and moves focus to its first box. That error clears when a record is ticked or when `Action summaries` is unticked. The existing error `Choose at least one part to print.` is unchanged and is checked first.
  - While at least one ticked record has a note, a `CheckList` with id `actionNotes`, legend `Which notes print`, one option for each such record: value its id, label `Note for record <n>`. None starts ticked. Hint: `A note prints only when ticked here.`
  - `options` gets `actionIds` (the ticked records, in session order) and `noteIds` (the ticked notes of ticked records) only when `actionSummaries` is ticked. Otherwise neither key is set. The choices are held in the same `weekSheet` value of `subject.sheet` as the other ticks, so Back from the preview shows them as they were. Ids that no longer name a record are dropped when the screen opens.
- Copy view (`build-sheet.ts`): the options for a `weekSheet` copy are `{ sections: ['returnBlock'], applicationFacts: [], actionIds: <the subject's actionIds, or an empty list> }`, so the copy view holds the action lines the preview holds. A `guide` option is never passed to a copy.
- The error screen is unchanged. It reads `toReturnValues(session)` with no records chosen.

## Seeds

`e2e/seeds.ts` gains `{ kind: 'text', typed: 'SEED-NOTE-W9' }`. The seeded journey, after the steps of ticket 20 (they end on the Get my remaining balance screen), presses `Back to start`, presses `Back to my money picture` and expects the heading `Will my money last?`, presses `Record what happened`, chooses `Applying for help from an agency`, the place `Somewhere else` and the channel `Find my state's agency`, types `SEED-NOTE-W9` in `Note (optional)` and presses `Save this record`. It then presses `Choose records to print on My week sheet`, ticks every box in `What prints on my sheet` (the box `Action summaries (what I wrote down on Record what happened)` is now one of them), ticks `Record 1: Somewhere else, Find my state's agency` in `Which records print` and `Note for record 1` in `Which notes print`, presses `Preview and print`, presses `Print this sheet` (`window.print` is still the stub the journey set) and presses `Copy by hand instead`. The guard is checked after each step, and the page shows the note in the preview and not in the copy view. It calls `a11y.check('record/filled')` on the record screen after the save. The steps are named `record a note`, `choose the record and its note` and `print and copy the record`.

## I/O and edge cases

Amounts are dollars as the PRD prints them. "Base" is a 14 day plan from 2026-12-01. "The help record" is: subject `assistance`, route `california`, channel `online`, started reported on 2026-12-02, submitted reported with an unknown date, evidence not held, verification not requested, no response, issued `unknown`, usable `unknown`, access `notApplicable`, no note. "The card record" is: subject `cardBalanceReturn`, no route, no channel, started not reported, submitted reported with an unknown date, evidence not held, no verification, no response, issued `unknown`, usable `no`, access `unavailable`, no note. "Dana" is `danaExampleSession`, whose next id is 5, so records added to it are `a5` and `a6`. Her Day 1 is Tue 2026-12-01. Dana ends Day 7 at $33, Day 11 at −$7 and Day 14 at −$37, and her usable total is $178 (cash $140 and available card $38). The Day 7 figure is $178 − $145: Food $6 and Bus $4 on seven days is $70, Contact $15, Family contribution $60.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Base with cash $0, card $50 with access `unavailable`, then `addAction` of the card record | ok. `usableTotal` is complete $0. Every day's card figure is unavailable with `cardAccessUnavailable` and every combined figure is complete $0. `toForecastInput` deep-equals the one before the record |
| E2 | E1, then `editAction` with `issued` `yes` and `usable` `no` | ok. `usableTotal` is still complete $0. The forecast input is unchanged |
| E3 | E2, then `replaceSnapshot` at 2026-12-01 with cash $50 and card $0, access `available` | `usableTotal` is complete $50, Day 1 and Day 14 combined are complete $50, so the $50 is counted once. The record is deep-equal to before |
| E4 | Base with cash $0, card $50 with access `unknown`, and the card record with its own access set to `available` | `usableTotal` is partial $0 with the one line `cardAccessUnconfirmed`. The record's access changes nothing |
| E5 | In the browser, open an official link from a route screen, then open Record what happened | The screen shows `None yet.`. Nothing is marked submitted. Rows K3 |
| E6 | `addAction` of the help record | ok. The stored record has `submitted` `{ reported: true, on: { kind: 'unknown' } }` and `evidenceHeld` false, with no receipt and no date |
| E7 | E6, then `editAction` with `verificationRequested` reported on 2026-12-08 | ok. `submitted` is unchanged. Only `verificationRequested` differs |
| E8 | Dana plus a record with response reported on 2026-12-05 and kind `approved`, `issued` `yes`, `usable` `yes` | `forecast(toForecastInput(...))` deep-equals the forecast without the record: Day 7 $33, Day 11 −$7, Day 14 −$37, `usableTotal` $178 |
| E9 | The E8 session | `costs` deep-equals Dana's four costs. Food is still a known $6 every day, so issued-benefit status did not offset it |
| A1 | Empty session, `addAction` of the help record | ok, `createdId` `a1`, `nextId` 2, `actionRecords` holds the record with id `a1`. There is no plan |
| A2 | A session with `nextId` 1, `addCost` then `addAction` | The cost is `c1`, the record is `a2`, `nextId` is 3 |
| A3 | `editAction` and `removeAction` with the id `a9` on a session with no such record | `unknownAction` each, and `session` is the same object |
| A4 | For each of the seven facts on the help record: started to reported on 2026-12-03; submitted to not reported; evidence to held; verification to reported on 2026-12-08; response to reported with an unknown date; issued to `yes`; usable to `yes`. One `editAction` each | The stored record equals the old record with only that fact replaced. The other six facts, the route, channel, access and note are equal. `toForecastInput` is equal before and after |
| A5 | A fact that is not reported and has a known date, once for each of the four dated facts | `dateWithoutReport` with the field `started`, `submitted`, `verificationRequested` and `response` |
| A6 | started reported on `2026-02-30`; started reported on `2026-12-1` | `dateInvalid` with the field `started`, both |
| A7 | An assistance record with route null; with route `California`; with route `california` and channel `In Person` | `actionRouteInvalid`, each |
| A8 | A card record with route `california`; a card record with channel `online` | `actionRouteNotAllowed`, each |
| A9 | An assistance record with access `available`; a card record with access `notApplicable` | `actionAccessMismatch`, each |
| A10 | `responseKind` `approved` with the response not reported; then with the response reported with an unknown date | `responseKindWithoutResponse`; then ok, and the stored record has `responseKind` `approved` |
| A11 | A note of 200 characters; of 201; of three spaces; of `  Ask about the paper form ` | Stored as is; `noteTooLong`; stored null; stored `Ask about the paper form` |
| A12 | A session with 6 records, then `addAction`; then `editAction` of one of them | `tooManyActions`; ok |
| A13 | Three records `a1`, `a2`, `a3`, then `removeAction` of `a1` | `a2` and `a3` keep their ids and order, `nextId` is unchanged |
| A14 | A session with a record, then `lockDayOne`, `markPaid`, `replaceSnapshot`, `addCost` and `setPlan` to 21 days, one at a time | `actionRecords` is deep-equal to before in each case |
| A15 | A session with a record: `isEmptySession`; then `clear` | `isEmptySession` is false. After `clear` there are no records and `nextId` is 1 |
| A16 | The rejection of A3 | The returned `session` is the object passed in |
| A17 | A record whose response date (2026-12-01) is before its started date (2026-12-05) | ok. No order between dates is checked |
| A18 | `toForecastInput` of Dana plus the E8 record | `Object.keys` sorted is `confirmedTerms`, `costs`, `effectiveInstallments`, `snapshot`, `window`, `withdrawals` |
| T1 | `describeAction` of the help record on Base | `Started: Yes, Day 2, Wed Dec 2; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: I don't know` |
| T2 | `describeAction` of the card record on Base | `Started: No; Reported submitted: Yes, date not known; Evidence held: No; Verification requested: No; Response: No; Issued: I don't know; Usable: No; Card access: Not available` |
| T3 | The help record with started reported on 2026-11-28 and verification reported on 2026-12-20, on Base | `Started: Yes, Sat Nov 28, 2026` and `Verification requested: Yes, Sun Dec 20, 2026`, with the other parts as T1 |
| T4 | The help record with started on 2026-12-02 and a null plan | `Started: Yes, Wed Dec 2, 2026` |
| T5 | The help record with evidence held, response reported on 2026-12-05 and kind `approved` | `Evidence held: Yes` and `Response: Yes, Day 5, Sat Dec 5; Response said: Approved, as told to me`, between `Verification requested` and `Issued` |
| T6 | The two word maps | `actionSubjectWords` has the two keys and strings of the Words table. `responseKindWords` has the three |
| T7 | `describeAction` of a card record whose access is `notApplicable` | Ends `Card access: I don't know` |
| X1 | Dana plus the help record (`a5`) and the card record (`a6`); `toReturnValues(session, { actionIds: ['a5', 'a6'] }).actionSummaries` | Two entries. `line` 13 and 14. Each equals its record without `id` and `note` |
| X2 | The same session with `toReturnValues(session)` and with `{ actionIds: [] }` | No `actionSummaries` key. The keys are the ten of ticket 23's row V4 |
| X3 | `actionIds` `['a6', 'a9', 'a5']` | Entries for `a5` then `a6`, in session order. `a9` is ignored |
| X4 | `fromReturnValues` of X1's values | ok. `actionRecords` equal the two records apart from ids and notes, with ids `a5` and `a6`. The forecast is Day 7 $33, Day 11 −$7, Day 14 −$37. `dayOneLocked` is true |
| X5 | The help record with the note `Ask about the paper form`, through X1 and back | The rebuilt note is null. No line of `toReturnValues` holds the note |
| X6 | Values whose one entry is an assistance record with route null | `{ ok: false, errors: [{ line: 13, rejection: { kind: 'actionRouteInvalid' } }] }` |
| X7 | `toReturnValues(session, { actionIds })` for a session with records and no plan | null |
| X8 | `danaAsked37Session` plus the help record (`a5`); `toReturnValues(session, { actionIds: ['a5'] })` | Cost lines 9 to 12 (Family contribution keeps line 12). One timing request block whose `line` is 12, printed as number 13. `actionSummaries[0].line` is 14 |
| X9 | `reneeConfirmedSession` plus a card record (`a3`); the same call with `['a3']` | Cost lines 9 and 10. The hardship block's `line` is 10, printed as number 11. `actionSummaries[0].line` is 12 |
| H1 | `actionLabel` | The help record: `California, Online`. Route `california` channel `paper-form`: `California, Paper form`. Route `somewhere-else` channel `directory`: `Somewhere else, Find my state's agency`. `california` with channel null: `California`. The card record: `Card balance return`. Route `old-place`: `A place no longer listed`. `california` with channel `fax-by-night`: `California` |
| H2 | `weekSheet` of Dana plus both records, with the sections `balances`, `costs`, `firstGap`, `actionSummaries`, `returnBlock` and `handwriting` and `actionIds` `['a5','a6']`, with the footer `{ siteUrl: 'https://site.invalid', printDate: '2026-12-03', versions: [] }` | Section ids in order: `plan`, `balances`, `costs`, `firstGap`, `actionSummaries`, `returnBlock`, `handwriting` |
| H3 | The `actionSummaries` section of H2 | Blocks in order: the intro paragraph; a `fields` block headed `California, Online` with the rows `Started` `Yes, Day 2, Wed Dec 2`, `Reported submitted` `Yes, date not known`, `Evidence held` `No`, `Verification requested` `No`, `Response` `No`, `Issued` `I don't know`, `Usable` `I don't know`; a `fields` block headed `Card balance return` with `Started` `No`, `Reported submitted` `Yes, date not known`, `Evidence held` `No`, `Verification requested` `No`, `Response` `No`, `Issued` `I don't know`, `Usable` `No`, `Card access` `Not available`; a `fields` block with no rows headed `Next official step: California`; the paragraph `Official sources checked December 3 2026.`; a `source` block labelled `California CalFresh: how to apply` with `https://calfresh.dss.ca.gov/food/index.html`; the paragraph `The agency decides eligibility and timing. This site does not.`; the closing paragraph |
| H4 | The `returnBlock` of H2 | Numbered lines 1 to 12 as ticket 23's row S1 and S2 give them. Then line 13 `California, Online` with the T1 text, and line 14 `Card balance return` with the T2 text. `Source versions` is `california, version 1`. `Check` is `End of plan, Day 14, Mon Dec 14: −$37 short. First short day: Day 11, Fri Dec 11, −$7 short.` |
| H5 | `toPlainText` of H2 | Holds the lines `13. California, Online: ` and the T1 text, `14. Card balance return: ` and the T2 text, and `Source versions: california, version 1`. It does not hold `Action summaries` |
| H6 | The footer of H2; then the same call with the footer's versions already `[{ id: 'california', version: 1 }]`; then with no `actionIds` | `[{ id: 'california', version: 1 }]`; the same one entry, not repeated; the footer passed in |
| H7 | The help record with the note `Ask about the paper form`. `noteIds` `[]`, then `['a5']` | No `Note` row, then a row `Note` `Ask about the paper form` in that record's block. No line of the return block holds the text in either case |
| H8 | H2 with `printDate` `2027-01-03`, and with `2027-01-02` | At `2027-01-03` a paragraph `The steps for this place were last checked on December 3 2026. That is more than 30 days ago, so they are not shown here. Use the official sources below.` follows the checked line. At `2027-01-02` it is absent |
| H9 | H2 with a register where `california` has `withdrawn` true | The next-step block holds the paragraph `This route is closed to new use on this site. The official sources are listed below.` and the primary source |
| H10 | `weekSheet` of Dana with no `actionIds` | The model deep-equals the one built before this ticket, and `Source versions` is `None used on this sheet` |
| H11 | `actionIds` that name no record, with `actionSummaries` in `sections` | Same as H10: no `actionSummaries` section |
| H12 | A record on route `old-place` | Label `A place no longer listed`, no next-step block, `Source versions` `None used on this sheet`, footer unchanged |
| H13 | Two help records on `california`, both chosen | One next-step block. The version appears once |
| H14 | A help record on `california` then one on `somewhere-else`, both chosen | `Source versions` is `california, version 1; somewhere-else, version 2`. Two next-step blocks in that order |
| H15 | `weekSheet` of Dana plus the help record (`a5`), `actionSummaries` ticked, `actionIds` `['a5']`, and a footer passed in whose `versions` is `[{ id: 'hardship-request', version: 1 }]` | `Source versions` is `hardship-request, version 1; california, version 1`. The footer holds the same two entries, in that order |
| H16 | The same call with the footer's `versions` `[{ id: 'card-guide', version: 1 }]` | `Source versions` is `card-guide, version 1; california, version 1`. The footer holds the same two entries |
| H17 | `weekSheet` of `danaAsked37Session` plus the help record (`a5`) and the card record (`a6`), `returnBlock` and `actionSummaries` ticked, `actionIds` `['a5','a6']`, a footer with no versions | The numbered lines are 1 to 12, then 13 for the timing request (its label begins `Request for line 12,`), 14 `California, Online` and 15 `Card balance return`, with the T1 and T2 texts. No two numbered lines share a number. Then `Source versions` `california, version 1`, then `Check`, which is `checkLine(session)` |
| F1 | `newRecordDraft()` | Matches the Record form section's starting values |
| F2 | Submit the new draft | Not ok. One error on `rec:subject`: `Choose what this is about.` |
| F3 | Assistance chosen, no place; then a place, no channel; then channel `Not sure` | Error on `rec:route`; error on `rec:channel`; ok, and the built `channel` is null |
| F4 | started reported with no day; with a typed empty date; with typed `2026-02-30`; with the plan null and no choice | `Choose the day, or choose Date not known.`; `Enter the date.`; `Enter a real date.`; `Choose I know the date, or Date not known.`, each on `rec:started:on` |
| F5 | The help record as a draft: assistance, `california`, `online`, started on the day 2026-12-02, submitted `unknown`, the rest at their starting values | ok. `commands` is one `addAction` whose `action` is the help record input, with `access` `notApplicable` and `note` null |
| F6 | `setSubject` from assistance with a place, a channel and access `available`, to the card subject | `routeId` null, channel none, `access` `unknown` |
| F7 | `setRoute` after a channel was chosen | The channel is none |
| F8 | `setReported(draft, 'response', false)` on a draft with a day and a kind | The day is none and `responseKind` is null |
| F9 | The stored help record as a draft, submitted unchanged | ok, `commands` is empty, and `session` is the same object |
| F10 | That draft with only `submitted` changed to not reported | One `editAction` for that id. The built input equals the stored record with only `submitted` changed |
| F11 | A note of three spaces; of 201 characters; of `  Ask about the paper form ` | Built as is, and stored null; error on `rec:note`: `Keep the note to 200 characters or fewer.`; stored `Ask about the paper form` |
| F12 | Six records saved | `canAdd` is false. A draft that names an existing id still submits |
| F13 | `routeOptions` with the shipped register, and with one where `california` is withdrawn, once with `keep` `california` and once with `keep` null | Values `california`, `somewhere-else` with the labels of their places, `California` and `Somewhere else`. With California withdrawn and `keep` null: one option. With `keep` `california`: two, the last labelled `California (closed to new use)` |
| F14 | `channelOptions` for the three shipped routes, for null and for `old-place` | The lists in the Record form section; `Not sure` only for the last two |
| F15 | `recordRow` for the help record, with a register where `california` is withdrawn | `notice` is `This route is closed to new use on this site. The official sources are listed below.` and `sources` holds the eight source links of `california` in the register's order with the primary first (`state-calfresh`). With the shipped register `notice` is null and `sources` is empty |
| F16 | `submitRecord` of a valid new draft on a session that holds 6 records; then of a valid draft whose `id` is `a9` on a session with no such record | Not ok, each time with the one error `{ field: 'rec:form', message: 'This could not be saved. Check the form and try again.' }`. No error text contains a typed value |
| F17 | A draft of a card record: access chosen `available` | The built input has route null, channel null and access `available` |
| F18 | Every string in `recordWords`, the two word maps and one `describeAction` text per subject | The banned-phrase check finds none |
| F19 | `draftOfRecord` of the help record on Base; of the card record on Base; of the help record with started on 2026-11-28 and with a null plan | The first: `subject` assistance, `routeId` `california`, channel `{ kind: 'channel', id: 'online' }`, `started` reported on the day 2026-12-02, `submitted` reported with `{ kind: 'unknown' }`, the other facts not reported with `{ kind: 'none' }`, `responseKind` null, `access` `unknown`, `note` `''`. The second: `routeId` null, channel none, `access` `unavailable`, `usable` `no`. The third: `started` is `{ kind: 'other', date: '2026-11-28' }` with the plan and with a null plan |
| K1 | Start, Start food assistance, California, press `Record what happened` | The heading `Record what happened` has focus, the title is `Record what happened - <name>`, and `None yet.` shows. The accessibility fixture passes at `record/empty` |
| K2 | Choose `Applying for help from an agency`, place `California`, channel `Online`; started Yes on a plan day; submitted Yes with `Date not known`; press `Save this record` | The list shows `Record 1: California, Online` and the `describeAction` text. The line `Record 1 saved.` shows and focus is on `Change record 1`. The form is empty again |
| K3 | With California open and the ZIP `94401` typed, press the outside link `Open BenefitsCal`, close the new tab, then open Record what happened | `None yet.` shows. The session is unchanged: no record exists and no fact reads Yes |
| K4 | Type cash `0`, card `50`, access `Not available` and Review. Open Record what happened from the picture. Choose the card subject, submitted Yes with `Date not known`, issued `I don't know`, usable `No`, access `Not available`, and save. Press `Back to my money picture` and read the picture. Open Record what happened again, press `Change record 1`, set issued to `Yes` and save, then press `Back to my money picture` and read it. Open Record what happened again and press `Confirm card access again` (a button of the record screen), which opens Enter money and costs. Set cash `50`, card `0`, access `Available`, and Review | After the first save the picture's `Usable total` is `$0`. After the change it is still `$0`. After the new count it is `$50`, with no `does not include` line. The record is still listed unchanged |
| K5 | Type cash `0`, card `50`, access `I don't know` and Review. Save a card record with its own access `Available` | The picture shows `$0` with the line `does not include: card money, access not confirmed` |
| K6 | Load Dana. Save a record with response Yes, `Approved, as told to me`, issued Yes, usable Yes. Back to my money picture. Open Change my money and costs | The picture reads `−$37 short` and `Day 11, Fri Dec 11`, `−$7 short`. Food still reads `$6;` as before |
| K7 | Press Save with nothing chosen; choose Assistance and press Save; choose a place and press Save | `1 thing to fix. Nothing was saved yet.` and focus on the subject group, with `Choose what this is about.` beside it; then `1 thing to fix. Nothing was saved yet.` with `Choose the place.`, focus on the place group (the owner chose this on 2026-12-03: the channel group shows only once a place is chosen, so its error cannot show before it); then `1 thing to fix. Nothing was saved yet.` with the channel message. Each group is `role="radiogroup"` with `aria-invalid`. `a11y.check('record/error')` passes |
| K8 | Load Dana, start a record, answer started Yes and choose `A date outside the plan`, type `2026-11-28`, and save | The row reads `Started: Yes, Sat Nov 28, 2026`. The typed date field is a native date input |
| K9 | An empty session, record screen, started Yes: the day control is the choice `I know the date` or `Date not known`. Choose the first, type `2026-11-28`, save | The row reads `Started: Yes, Sat Nov 28, 2026`. The line `To print a record on a week sheet, enter my money and costs first.` shows with the button `Enter my money and costs` |
| K10 | After K2, `Change record 1`, set started to No and save | The row reads `Started: No` and `Reported submitted: Yes, date not known`. Then `Remove record 1` gives `None yet.` and `Record removed.`, with focus on the list heading |
| K11 | With a card record saved, press `Confirm card access again` | The heading `Enter money and costs` has focus. The record is still held: Back and the screen's list show it |
| K12 | A session of only one record: the foot | `Clear my work` is in the foot. Pressing it and then `Clear my work now` leaves `None yet.` on the record screen |
| K13 | The keyboard, empty state and Assistance chosen | Tab stops are the two exact lists in the Screen section. Every stop has a focus ring |
| K14 | Every state at 320px, 1280px and 200 percent text | The accessibility fixture passes at `record/empty`, `record/filled` and `record/error` |
| K15 | Loaded Dana: the record screen and the preview | The strip reads FICTIONAL on the record screen, and on every printed page of the preview in Y2 |
| K16 | Save a record, open My week sheet, then press Back | The record screen lists the record. Typing that was not saved is gone |
| K17 | Six records saved | The form is replaced by `Six records are saved. Remove one to add another.`. `Change record 1` still opens the form |
| K18 | A record whose route is closed to new use | Unit row F15 covers it. The browser case is ticket 29's |
| K19 | K2 done with the keyboard only, at 360px wide | Every control is reached with Tab and used with Space, Enter and the arrow keys, the focus outline is visible on each, and `Record 1 saved.` shows |
| Y1 | Dana plus the help record and the card record. Open My week sheet | The option `Action summaries (what I wrote down on Record what happened)` shows last in the list and unticked. Ticking it shows `Which records print`. Preview and print with no record ticked stays and shows `Choose at least one record, or untick action summaries.` |
| Y2 | With the five default boxes and `Action summaries` ticked and no other box, tick both records and press Preview and print | The preview shows `Action summaries`, the lines of H3, return lines 13 and 14, and the Check line `−$37 short` unchanged. A PDF is written to `artifacts/record-what-happened/y2-dana-records.pdf` and has at most 5 pages. The footer on each page holds `Versions: california v1` |
| Y3 | Save the help record with the note `Ask about the paper form`. Tick it in `Which records print` | `Which notes print` shows with `Note for record 1`, unticked. The preview has no note. Tick the note: the preview holds the `Note` row, and the copy-by-hand view and the return lines do not hold it |
| Y4 | Back from the preview | The ticks, the records and the notes are as they were. A record removed in between is dropped from them |
| Y5 | Dana with no record | My week sheet has the options of the earlier tickets for Dana with no request (eight: the six of ticket 23 and the two guide boxes of ticket 20, in the order of the table in the Other screens section) and no `Action summaries` option, and a `Record what happened` button. A PDF of the default sheet is 4 pages |
| Y6 | Press the copy-by-hand button on the Y2 preview | The view holds the lines 13 and 14, and not the heading `Action summaries` |
| Y7 | Dana's money picture, printed to PDF in print mode | The PDF has at most 3 pages, the count ticket 12 measured. The button `Record what happened` is not in the printed text |
| Z22 | The seeded journey of the `privacy-guard` suite with the Seeds section's steps | The guard reports no problem after each step. The preview text holds `SEED-NOTE-W9`. The copy view text does not. No storage, address, `history.state`, title, console message or request holds the seed in any form the guard searches |

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on the default, and the owner can confirm or change each one.

| # | Choice | Default taken |
|---|---|---|
| 1 | How many records | At most 6 (`MAX_ACTIONS`), so the sheet stays short on paper |
| 2 | What "the response" holds | The reported fact (answered or not, and the day) plus an optional kind: `Approved, as told to me`, `Not approved, as told to me`, `Another answer`. This adds the optional field `responseKind`. It is never a decision and never money |
| 3 | The channel choices | The chosen place's channels from the register, plus `Not sure`. A card record has no route or channel; a note can say whether it was a request, a check or a transfer |
| 4 | What `access` means on a record | The card access reported for a card record, kept on the record only. An assistance record holds `notApplicable`. The snapshot's access still decides every figure |
| 5 | The note field | A single line, at most 200 characters, a `TextField`. The multi-line `TextArea` is ticket 17's part and this ticket does not use it |
| 6 | Where the person chooses what prints | On My week sheet, in two lists that appear when action summaries are ticked. Choosing a record prints it twice: in the section and as a return-block line. A note is chosen on its own and prints only in the section |
| 7 | Numbering of the action lines | One numbered sequence: lines 1 to 8, the cost lines, one line for each timing request, one line for the hardship request, then the action lines, so the first action line is 13 on Dana's sheet with no request and 14 with a timing request. They are not typed on re-entry as one text: ticket 27 fills the form field by field from these structured lines and never parses the paper words |
| 8 | "The next official step with route scope and versions" | Printed inside the action summaries for each chosen assistance record's place: the checked line, any stale or withdrawal notice, the primary official source written out, and the agency line. Its version goes in the page footer and the `Source versions` row. It is not a separate choice |
| 9 | Unsaved typing | Lost when the person leaves the screen, as on every screen with no draft slot. The leave-page prompt covers the session, and a session that holds only a record counts as work. This screen adds no holder, so the Clear screen has nothing of this screen to drop |
| 10 | Removing a record | Immediate, with no confirmation, and the summary says `Record removed.` |
| 11 | A new record's starting answers | Every fact No, issued and usable `I don't know`, the answer kind `Not written down`, card access `I don't know`. A record with nothing reported can be saved |
| 12 | Where the screen is reached | From each food route screen, the money picture and My week sheet. Start gains no entry: its list of entries is unchanged |
| 13 | Dates | No order between dates is checked. A date inside the plan is picked from the day list. The plan is the stored plan, not a typed one |
| 14 | Confirm card access again | One button under the list, shown once when any card record exists, opening the entry screen. It is not shown on the unsaved form, so typing is not lost |
| 15 | A route closed to new use | Not offered for a new record. An existing record that names it keeps its row, with the withdrawal notice and the source index |
| 17 | The labels of the place choices | The place only (`California`), without the program, because the group is a radio list and the program adds length |
| 18 | How the `Source versions` row writes a version | `<id>, version <n>`, joined by `; `, over every version on the sheet (`california, version 1; somewhere-else, version 2`; with a card bill request ticked, `hardship-request, version 1` comes first). The row lists every version in the final footer. The page footer keeps its own existing form, `Versions: california v1`. The row is compared by eye and never typed |
| 20 | The new button on the money picture | Not printed (`screen-only`), so the picture keeps its 3 pages |

## Not in this ticket

- Continue my work (ticket 27) fills the records in field by field from `actionSummaries`. It never parses the printed words, because a label can hold `: ` or the words `Can be`.
- Update from today (ticket 28) makes `Confirm card access again` open `update` when the session has a plan and balances, and makes a person answer card access again at each new snapshot.
- The blank assistance worksheet before the fields of every place screen belongs to ticket 21. The withdrawn-route browser case belongs to ticket 29. The field-entry count for Dana's agreed $37 sheet is measured in tickets 27 and 35, and action summaries are the second cut of the re-entry ceiling, after expected pay.

## Comments
- Done 2026-12-03: `vp run check` exit 0 on the working tree over fd036ab (1306 unit tests in 67 files, 1 todo; export checks pass; Chromium 347 passed, 2 skipped; WebKit 345 passed, 4 skipped; the skips are X9 and K18 as fixme). PDF pages: Y2 5 (cap 5), Y5 4 (cap 4), Y7 3 (cap 3).
  - Matrix: `action-record.test.ts` E1-E4, E6-E9, A1-A18; `words.test.ts` T1-T7; `return-values.test.ts` X1-X8; `action-summaries.test.ts` H1-H17; `record-form.test.ts` F1-F19; `record-what-happened.spec.ts` K1-K17, K19, Y1-Y7; `privacy-guard.spec.ts` Z22, G28. Unit rows were seen failing first; browser rows were written after the screen.
  - Blocked and deferred: X9 needs tickets 18 and 19 (todo and fixme). K18 is covered by F15; the withdrawn-route browser case belongs to ticket 29 (fixme).
  - Owner decision: K7 shows one error before a place is chosen; the row was changed to match.
  - Readings: K2 runs on Dana, because an empty session has no plan. Y5 has six options, because ticket 20's guide boxes are deferred. `versionsText` and `noVersionsText` were added in `week-sheet.ts` because ticket 19 is absent; ticket 19 must reuse them. Z22 is re-routed through "Change what prints". URLs are read from the register under `src/` because of rule B38. `recordErrors` gained an optional `hasPlan`. K19 chooses day-list options by repeated first-letter presses, because Playwright cannot drive the native list popup on macOS.
  - Existing tests changed: K29 and K2 in food-california, L6 in how-long, G28 in privacy-guard (the new button and seed, as the spec places them).
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Applied: the missing line "This record never changes my money. Money that becomes usable counts only after I enter my balances again." is added and asserted (K2 failed first); K19 uses the keyboard; Y2 asserts the California source as literals; X9 and K18 show as todo or fixme; focus returns to the first error on every failed Preview and print.
  - Unverified: the PDFs were not read by eye; the record button on the stale California screen has no browser row; the money picture's record button is not pressed under the privacy guard.
