# 17: Prepare, print and answer a voluntary request

**What to build:** The Prepare my request screen. A person opens it from the money picture for one voluntary household payment that falls on one day. They choose who they are asking, whether to pay part now and the rest later or all of it on a later day, the amount and the day, and they edit the suggested wording, which is a record of the content register and is limited to 600 characters and 12 lines. The screen shows what the plan would look like if the request were agreed and says plainly when that leaves $0. They print the request as its own sheet, and later record the answer: not asked yet, asked with no answer yet, agreed in full, agreed in part, refused, or stopped waiting. The money picture changes only when an agreement is reported. A refusal or no answer keeps every term and all work and offers food help. The filled week sheet gains a Requests section and a numbered return line for each request. A cost that has a request keeps its amount, day and kind until the request is removed. No field asks for a name or a contact detail. The ticket also creates the pieces that later tickets reuse (`TextArea` and `capText`, `focusField`, `dropWork`, `HeldInputs`, the cost lock, `returnLineNumbers`, `hasRequest`, the section `requests` with its chooser box, and the content register's record union), each written out below.

**Blocked by:** 15, 16, 39, 40

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** e8e11615002321ca4853f39789fac0f97ba1295a

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Requests (timing request); Sheets and print (the requests section, worked branches, the return block table, the request block row, the footer, the after-print line); Shared parts and accessibility (`TextArea`); Content register (the record `timing-request`, the source of authored words, freshness, the withdrawn mark, fixed strings, the banned-phrase test); Privacy by construction (the seeded journey); Module layout (frozen contracts: additions only); Open Points (bracket words for the statuses; a cost that has a request; one-time costs only; dates outside the plan; which requests get worked branches); Testing Decisions (acceptance row 4); Phases (the phase 3 Exit). PRD: FR04a, FR06, AC4, the Dana fixture. `DESIGN.md`: Words; Screens (Prepare my request, sketch w2); States; Print; Interaction and accessibility. `.agents/rules/product-invariants.md`: 1, 3, 4, 5. `.agents/rules/authored-content.md`: 1, 4, 5, 6, 7. Tickets: 03 (`apply`, `forecast`), 06 (the screen id `request`, the holder), 09 (the sheet layout, the preview screen), 10 (the money picture), 14 and 15 (the form parts, `entry-form.ts`, the cost rows), 16 (the rules, the commands and rejection kinds, the return values, the rule under Which request a screen shows), 18 (the field `session.hardshipRequest`, read by `hasRequest`), 23 (the week sheet and `describeCost`). Owner decisions of 2026-12-01: 3 (a typed date uses the browser's own date input), 6 (the day-by-day table prints the combined figure only), 9 (requests join the return values), the request wording is a register record, the wording is limited to 600 characters and 12 lines, and Dana's week sheet with the requests box ticked may print on 5 pages.

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 39 and 40. The register it extends is the one ticket 40 builds: `california`, the 58 county records and `somewhere-else`, then this ticket's record. The two route records that ticket 08 wrote are gone.
- Ticket 39 already built `isStale` in `dates.ts`, `links.ts` with `linkOf` and `sourceIndexOf` (and moved `routes.ts` onto them), and the `county` case of `validateRegister`, with `ContentRecord` as `RouteRecord | CountyRecord`. This ticket does not build them again. It adds `TimingTemplateRecord` to the union, so `ContentRecord` is `RouteRecord | CountyRecord | TimingTemplateRecord`, and adds the case `timingTemplate` to the `switch`. Rows C10, C11 and C12 below are ticket 39's rows CV13 and CV14 and already pass; this ticket does not write a second copy of them, and the Done note says so. Where a line below says a function or file is new or added by this ticket, read it as already there.
- The old rows R1 to R10 of `route-content.test.ts` are retired by ticket 40 in favour of RG1 to RG11. Where this ticket names R1, R2, R8, R10, C13 or C15, read RG1 (extended), RG9 (extended), RG10 and RG11 (extended), as written below.
- Rows R1, R10, C13 and C11 are rewritten in place. Every other row that names a shipped route reads it through the spec's table. A call of `checkContent` or `route` at a clock before `2026-12-03` for the shipped register sees the California records dated after the clock, so such a clock is `2026-12-03` or later.
- The California records are checked `2026-12-03`, so their day 30 and day 31 are `2027-01-02` and `2027-01-03`. This ticket's own record keeps `2026-11-25` until ticket 32.

- [x] A person opens the screen `request` with the title `Prepare my request` from a button on the money picture. It shows the original terms, the proposed terms, the suggested wording in a text area that can be edited, `Print my request`, and `What answer did I receive?` with the six answers of Words.
- [x] The person chooses a recipient role from the four in Words, one amount and one day. No field asks for a name or a contact detail. Every text input, date input and text area on the screen has autocomplete off and spellcheck off.
- [x] A split takes one typed amount, the part paid on the original day. The later part is the original amount less that part, shown and never typed, so the installments always total the original amount and no total mismatch can reach `apply`.
- [x] The later day is picked from the plan days after the original day when it is inside the plan, and typed in a `DateField` when it is after the plan ends.
- [x] While the terms are valid, the screen shows the plan's end of plan figure and first short day under the original terms and under the proposed terms, in the words the sheet prints, with each partial figure's line. When the proposed end of plan figure is exactly $0, the zero-buffer line of Words shows on the screen and on paper. It never calls the result safe.
- [x] A daily voluntary household cost opens the screen as a refusal, with the line `timingRejectionWords.timingCostDaily` and no form. A cost whose amount or day is not known, or whose amount is $0, is refused with its own line. A court-ordered or uncertain cost cannot open the screen, and has no button anywhere. Its date and amount are untouched.
- [x] The answers are `I have not asked yet`, `I asked and have no answer yet`, `They agreed to what I asked`, `They agreed to part of it`, `They said no` and `I have stopped waiting for an answer`. For agreement in part the person enters the agreed installments with the same three fields as the proposal.
- [x] The status tag is `[DRAFTED]`, `[PENDING]` for an asked request, `[AGREED IN FULL]`, `[AGREED IN PART]`, `[REFUSED]` or `[NO ANSWER]`. It is the same word on the screen, the money picture, the request sheet and the week sheet, from one map in `domain/words.ts`.
- [x] A refusal and no answer keep the original terms in effect and every typed value. The screen offers `Open food help`, which opens Choose my assistance route.
- [x] The request prints on ticket 09's print layout as its own sheet, `My request`, with the original, proposed and in-effect terms, the status tag, the wording, the worked branches and a place to write the answer by hand. Every date on it is a full date (`Sat Dec 5, 2026`): it prints no day number and no plan line, so printing it fixes no plan date and sends no `lockDayOne`. Its footer reads `Versions: timing-request v1`. It prints on at most 2 pages, and on 1 page for Dana's $37 request with the suggested wording.
- [x] The week sheet gains the section `requests`, shown on My week sheet as the box `Requests and their terms` only when `hasRequest(session)` is true (a timing request or the card bill request). It shows original, proposed and in-effect terms and the status tag for each request, the worked branches for a request that is drafted or asked, and the zero-buffer line when it applies. Dana's week sheet with a request and that box ticked prints on at most 5 pages (the owner approved this on 2026-12-01). Without a request the sheet is the one ticket 23 built, on 4 pages. A combination of this box with a box of another ticket is not covered by an approved cap, and no row asserts one.
- [x] The return block gains one numbered line for each request, after the last cost line, numbered by `returnLineNumbers` (line 13 for Dana's first request), in the words of Sheet. The copy-by-hand text carries it.
- [x] A cost that has a request is locked on the Enter money and costs screen by the one lock mechanism this ticket creates (`lockedByRequest`, `CostLockKind`, `LOCK_WORDS`): its amount, day and kind controls and its Remove button are replaced by one line and a button, `Open my request for <label>`. The rejection `costHasRequest` has a message and a field in that state.
- [x] A refusal or no answer never changes the money picture. Only `agreedInFull` and `agreedInPart` do, through ticket 16's rules, and the money picture shows the zero-buffer line when an agreed request leaves exactly $0.
- [x] No wording calls a deferral savings or a zero buffer safe. Every fixed sentence of this ticket is exported from the content package, so the banned-phrase test covers it. The suggested wording and the four roles are the record `timing-request`, which the test reaches through `register`. The exceptions are the status and answer words in `domain/words.ts` and the field error messages in `request-form.ts`, which unit rows H15 and F25 scan, and the filled wording and the sheet text, which rows H4 and R12 scan.
- [x] Which request a screen shows follows the rule under Which request a screen shows: the cost id held now, never the one an entry was made with. Rows N1 to N3 pass.
- [x] This ticket builds `TextArea` and `capText` in `src/ui/parts/`: the wording box keeps at most 600 characters and 12 lines, and text typed or pasted beyond either limit is cut with no message. The seeded journey gains a seed for each amount and free-text field the screen adds.
- [x] Nothing typed reaches storage, the address, `history.state`, the page title, the console or an error message. Typed words and the role live in the request holder in memory. `dropWork` empties every holder of typing, and Clear my work, the leave rules and a restored page call it. The Clear screen offers to clear while the request holder holds a draft.
- [x] The screen follows the conventions of tickets 14 and 15: an error beside its field with focus moved to it, a choice group error marked `role="radiogroup"` with `aria-invalid`, an answer that depends on another field cleared when either changes, and focus moved on purpose when a control unmounts.
- [x] The keyboard rows K1 and K2 walk Tab through the whole screen with the exact stops they list, at 360px, and the screen passes the shared accessibility fixture in the states of rows A1 to A7.
- [x] Anything added to a frozen contract is an addition. No type, field or name from an earlier ticket is renamed, removed or given a new meaning. The existing suites pass with no expected value changed, apart from the expectations that Changed tests lists.
- [x] Named check: e2e `timing-journey` passes in `vp run check` with the $20 and $37 rows (J1 to J3), under the privacy guard and the accessibility fixture.
- [x] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers and the PDF page counts.
- [x] Expected values are literals from the PRD's Dana table, or sums worked in the table from a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] The suggested wording and the four roles are the register record `timing-request` (kind `timingTemplate`) with an id, a version, an owner, a checked date and a source that is authored text, not an outside address. It carries no outside link and names no official page. A stale record keeps its text and shows the warning, and a withdrawn record shows the notice and offers no form. `validateRegister` finds nothing in the shipped register, and `isStale` in `dates.ts` is the one place the 31 day rule is written.
- [x] This ticket creates the shared pieces that later tickets reuse, each written out in this ticket: `capText` and `TextArea`, `focusField`, `WorkHolders` and `dropWork`, the third argument of `holdsWork`, `HeldInputs` and `noHeld`, `CostLockKind`, `lockedByRequest` and `LOCK_WORDS`, `returnLineNumbers`, `hasRequest`, `sectionOptionsFor` and `startSectionsFor`, the record union with the `switch` of `validateRegister`, `isStale` and `links.ts`.
- [x] The section this ticket adds to the money picture and every button in it are hidden in print (class `screen-only`), so Dana's money picture still prints on 3 pages (row RM10).
- [x] Printing the request sheet leaves Day 1 changeable, because no day number and no plan line is on the sheet. `filled` in `preview.tsx` is not changed (rows B6 and J22).
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Build in two steps

The ticket is built in two steps. Each ends with `vp run check` green and one commit. The acceptance criteria and the rows are not rewritten by this section.

1. **Step 1: everything under `src/packages/` with its unit tests.** The content register (the types, the record `timing-request`, `isStale`, `links.ts`, `timingTemplate`, the `switch` of `validateRegister`, the strings and the changed expectations of `route-content.test.ts`), the words and `returnLineNumbers` of the domain, and the sheets (`hasRequest`, `factsWith`, `requestBranches`, the `requests` section, the return lines, `timingRequestSheet` and `defaultRequestWording`). Its rows are TD1 to TD9, LN1 to LN3, C1 to C12, H1 to H16, R1 to R13 and W1 to W14. It needs no screen and no browser row, and no request exists in a running session until step 2.
2. **Step 2: the screens, the sheet wiring and the browser rows.** Everything under `src/ui/` and `e2e/`: `capText`, `TextArea`, `focusField`, the request holder, `dropWork` and `holdsWork`, `request-form.ts` and the screen, the changes to the money picture, the Enter screen, the preview and My week sheet, the seeds, and the rows TA, V, F, Q, RM, L, B, CW, DW, SO, N, K, J, Y, P, A, Z and X. The lock on the Enter screen stays in this step as one piece, because a saved request would otherwise show a rejection with no field.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/words.ts` | Add `timingStatusWords`, `timingAnswerWords`, `describeInstallments`, `describePaidInstallments`, `describeInstallmentDates`, `describePaidInstallmentDates` and `describeTimingRequest`. Nothing existing changes |
| `src/packages/domain/words.test.ts` | Add rows TD1 to TD9 |
| `src/packages/domain/return-values.ts`, `return-values.test.ts` | Add `ReturnLineNumbers` and `returnLineNumbers`. Rows LN1 to LN3 |
| `src/packages/content/types.ts` | Add `RequestRoleId`, `TimingRole`, `TimingWording`, `AuthoredSource`, `RecordCore`, `TimingTemplateRecord`, `TemplateHead`, `TimingTemplateView` and `ReadyTimingTemplate`. `RecordMeta` is written as `RecordCore & { primarySource; links }` (the same fields). `ContentRecord` becomes `RouteRecord \| CountyRecord \| TimingTemplateRecord` (ticket 39 made it `RouteRecord \| CountyRecord`) |
| `src/packages/content/records/timing-template.ts` | New. `timingTemplateRecord`. Not exported from `index.ts` |
| `src/packages/content/timing-template.ts`, `timing-template.test.ts` | New. `timingTemplate`. Rows C1 to C3, C5 to C7 and C10 |
| `src/packages/content/timing-request.ts`, `timing-request.test.ts` | New. `timingRequestWords`, `timingRejectionWords`, `staleTimingWarning`, `withdrawnTimingNotice`, `authoredCheckedLine`. Rows C4 and C8 |
| `src/packages/content/links.ts`, `links.test.ts` | Built by ticket 39. Not edited here. Not exported from `index.ts` |
| `src/packages/content/dates.ts` | Not edited here. `isStale` was added by ticket 39 |
| `src/packages/content/routes.ts` | Not edited here. Ticket 39 moved it onto `isStale`, `linkOf` and `sourceIndexOf` |
| `src/packages/content/register.ts` | `[california, ...californiaCounties, somewhereElse, timingTemplateRecord]` |
| `src/packages/content/validate-register.ts` | The shared checks, then `switch (record.kind)`: ticket 39 wrote the cases `route` and `county`, and this ticket adds `timingTemplate` |
| `src/packages/content/index.ts` | Add `export * from './timing-template.ts'` after the `routes.ts` line and `export * from './timing-request.ts'` after the `strings.ts` line |
| `src/packages/content/route-content.test.ts` | Four tests and one helper change, listed under Changed tests |
| `src/packages/sheets/week-sheet.ts` | Add `'requests'` to `WeekSheetSection`, `session` to the private `Facts`, the private `factsWith`, the exported `hasRequest`, the exported `requestBranches` and `RequestBranches`, the `requests` section, the request lines of the return block, and the optional `dated` parameter of the private `checkText` |
| `src/packages/sheets/timing-request-sheet.ts` | New. `defaultRequestWording`, `timingRequestSheet` |
| `src/packages/sheets/index.ts` | Export `defaultRequestWording`, `timingRequestSheet`, `requestBranches`, `hasRequest` and the type `RequestBranches` |
| `src/packages/sheets/timing-request-sheet.test.ts` | New. Rows H1 to H16, R1 to R13 and C9 |
| `src/packages/sheets/week-sheet.test.ts` | Add rows W1 to W14. No existing row changes |
| `src/ui/parts/cap-text.ts`, `src/ui/parts/cap-text.test.ts` | New. `capText`. Rows TA1 to TA4 |
| `src/ui/parts/text-area.tsx`, `src/ui/parts/text-area.module.css` | New. `TextArea` |
| `src/ui/parts/focus-field.ts` | New. `focusField`, moved unchanged from the private function in `enter.tsx` |
| `src/ui/shell/request-slot.ts`, `src/ui/shell/request-slot.test.ts` | New. The request holder. Rows V1 to V4 |
| `src/ui/shell/memory.tsx`, `src/ui/shell/memory.test.ts` | Hold the request holder, add `useRequestDraft`, `WorkHolders` and `dropWork`, and make `useDropEntryDraft` return one function that drops every holder. New test file, rows DW1 and DW2 |
| `src/ui/shell/screens.ts` | Register `request` |
| `src/ui/shell/resolve-entry.test.ts` | The row that lists the registered screens gains `request`. Row N3 is added. No expectation is removed |
| `src/ui/screens/clear/clear-work.ts`, `clear-work.test.ts`, `clear.tsx` | `holdsWork` gains the third argument `other`. `clear.tsx` passes `request.holds()`. Rows CW1 and CW2 |
| `src/ui/screens/request/request-form.ts`, `request-form.test.ts` | New. The draft and the pure functions. Rows F1 to F26 and Q1 to Q3 |
| `src/ui/screens/request/request.tsx`, `request.module.css` | New. `RequestScreen` |
| `src/ui/screens/enter/entry-form.ts`, `entry-form.test.ts` | Export `parseMessage`. Add `CostLockKind`, `lockedByRequest` and the `costHasRequest` case. Rows L1 to L5 |
| `src/ui/screens/enter/costs-section.tsx`, `src/ui/screens/enter/enter.tsx` | `LOCK_WORDS` and the locked rows. `enter.tsx` imports `focusField` from `src/ui/parts/focus-field.ts` and deletes its private copy |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts`, `money.tsx` | The requests section, hidden in print. Rows RM1 to RM10 |
| `src/ui/screens/preview/build-sheet.ts`, `build-sheet.test.ts`, `preview.tsx` | Build the kind `timingRequest`, with `HeldInputs` and `noHeld`. Rows B1 to B6. The button `Back to my request` |
| `src/ui/screens/week-sheet/section-options.ts`, `section-options.test.ts` | New, no React import. `SECTION_OPTIONS` and `START_SECTIONS` moved here unchanged from `week-sheet.tsx`, with `sectionOptionsFor` and `startSectionsFor`. Rows SO1 to SO5 |
| `src/ui/screens/week-sheet/week-sheet.tsx` | Read the two functions of `section-options.ts` |
| `e2e/seeds.ts`, `e2e/privacy-guard.spec.ts` | Three seeds, the seeded cost amount `186.57`, the steps of row Z17, and the expectation of row G28 |
| `e2e/support/typed-request.ts` | New. The helpers of the Helpers section |
| `e2e/timing-journey.spec.ts` | New. Rows J1 to J24, K1, K2, N1, N2, Y1, Y2, P1 to P4 and A1 to A7 |

No change to `types.ts` or `apply.ts` of the domain, to `SheetSubject` or `Subject`, or to `screen-ids.ts`: the id `request` and the sheet kind `timingRequest` already exist. The blank week sheet is not changed and stays on 10 pages.

## Changed tests

These existing files change in the same commit, and no other expectation changes:

1. `resolve-entry.test.ts`: the row that lists the registered screens gains `request`.
2. `e2e/privacy-guard.spec.ts`, the seeded journey: the seeded cost also takes the kind `Household payment I choose to make`, so a request can be seeded, and its amount `86.57` becomes `186.57` in `e2e/seeds.ts`, in the step that types the seeds and in the eighth and last existing entry of row G28 (`['186.57', 'MTg2LjU3', '18657']` in place of `['86.57', 'ODYuNTc=', '8657']`), so that both request seeds are below the cost and every seed this ticket adds or changes has at least five digits in its cents form. Row G28's expected list gains three entries at the end.
3. `src/packages/content/route-content.test.ts`: three tests (RG1, RG9 and RG11) and one helper follow the new record and change only as follows.
   - The helper `kinds` takes `Register` in place of `RouteRecord[]`.
   - RG1 (extended): the ids are `[...californiaIds, 'somewhere-else', 'timing-request']`. The loop expects `tier` `entryOnly` and `status` `directoryEntry` for `somewhere-else` and `timing-request`, and `maintainedGuide` and `currentGuidance` for all 59 California records (the statewide record and the 58 counties; Riverside became a maintained county on 2026-12-03). The primary sources are read as `register.flatMap((record) => ('primarySource' in record ? [record.primarySource] : []))` and are still `[...californiaRecords.map((record) => record.primarySource), 'state-directory']`, because the new record has no outside source.
   - RG9 (extended): the addresses are read as RG9 reads them (the records that are not `california` and not a county). The expected list and the distinct count of 2 are unchanged: the new record has no outside address.
   - RG11 (extended): `ids` is `[...californiaIds, 'somewhere-else', 'timing-request']`. At `2026-12-26` there are two `stale` problems, `somewhere-else` then `timing-request`, each with `daysOld` 31, and none for a California record, which is 23 days old. At `2026-11-20` there are 61 `checkedAfterToday`.
4. `holdsWork` in `clear-work.ts` gains an optional third argument with the default `false`, so every existing call and row is unchanged.

Every other expectation is unchanged, including all rows of the suites `week-sheet`, `enter-costs`, `enter-balances`, `money-picture`, `timing-request` and `return-values`, row RG10 (which must pass with the new record in the walk) and the page cap row of Dana's week sheet.

## Words

### Domain, `src/packages/domain/words.ts`

```ts
export const timingStatusWords: Record<TimingStatus, string>   // the word in the brackets
export const timingAnswerWords: Record<TimingStatus, string>   // the answer choices
export function describeInstallments(list: readonly Installment[], plan: PlanWindow): string
export function describePaidInstallments(list: readonly (Installment & { paid: boolean })[], plan: PlanWindow): string
export function describeInstallmentDates(list: readonly Installment[]): string
export function describePaidInstallmentDates(list: readonly (Installment & { paid: boolean })[]): string
export function describeTimingRequest(block: ReturnTimingRequest, plan: PlanWindow): string
```

| Status | `timingStatusWords` | `timingAnswerWords` |
|---|---|---|
| `drafted` | `DRAFTED` | `I have not asked yet` |
| `asked` | `PENDING` | `I asked and have no answer yet` |
| `agreedInFull` | `AGREED IN FULL` | `They agreed to what I asked` |
| `agreedInPart` | `AGREED IN PART` | `They agreed to part of it` |
| `refused` | `REFUSED` | `They said no` |
| `noAnswer` | `NO ANSWER` | `I have stopped waiting for an answer` |

- `describeInstallments` writes each installment as the amount from `formatAmount` of a known amount, ` on `, and `dayLabel(plan, on)`, joined with `; `. A day inside the plan reads `Day 5, Sat Dec 5`. A day after the plan end reads `Tue Dec 15, 2026`.
- `describePaidInstallments` writes the same, with ` (paid)` or ` (not paid)` after each installment.
- `describeTimingRequest` joins three parts with `; `: `Status: [<timingStatusWords>]`, `Proposed: <describeInstallments of block.proposed>` and `In effect: <describePaidInstallments of block.inEffect>`. `ReturnTimingRequest` is ticket 16's type.
- `describeInstallmentDates` writes each installment as the amount from `formatAmount` of a known amount, ` on ` and the full date `<formatDate(on)>, <year>` (`Sat Dec 5, 2026`), joined with `; `, whatever the plan is. It never writes a day number. `describePaidInstallmentDates` writes the same with ` (paid)` or ` (not paid)` after each installment. The request sheet uses these two, so that it prints no day number.
- `index.ts` of the domain already exports `words`. The answer list on the screen is in this order: `drafted`, `asked`, `agreedInFull`, `agreedInPart`, `refused`, `noAnswer`.

### Content, `src/packages/content/timing-request.ts`

`{name}` is replaced where the words are used. No function in this file builds a sentence. The file imports nothing. The roles and the suggested wording are not in this file: they are the record `timing-request`, written under Content register, and so are the three strings that its views use (`staleTimingWarning`, `withdrawnTimingNotice` and `authoredCheckedLine`). No key is named `id`, `kind`, `status`, `view`, `url`, `tier`, `owner` or `checked`, so the banned-phrase walk reads every string.

```ts
export const timingRequestWords = {
  intro:
    'Ask to pay one household payment on a different day, or in two parts. Nothing changes until someone agrees. Money moved to a later day is still owed.',
  paymentHeading: 'The payment',
  originalLine: 'Original: {amount} due {day}. This is a household payment I choose to make.',
  askingHeading: 'What I am asking for',
  roleLegend: 'Who I am asking',
  roleHint: 'Choose a role. No name or contact detail is needed.',
  shapeLegend: 'How I would pay',
  shapeSplit: 'Pay part now and the rest on a later day',
  shapeMove: 'Pay all of it on a later day',
  firstLabel: 'Part I can pay on the original day',
  firstHint: 'The rest is paid on the later day.',
  laterSplitLabel: 'Day I can pay the rest',
  laterMoveLabel: 'Day I can pay all of it',
  otherOption: 'A date after the plan ends',
  otherField: 'Date I can pay',
  askingLine: 'I am asking to pay: {parts}.',
  changesHeading: 'What this would change',
  ifNothing: 'If nothing changes',
  ifAgreed: 'If this is agreed in full',
  zeroIfAgreed:
    'If this is agreed, the plan ends with $0 left. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.',
  zeroInEffect:
    'The agreed terms leave $0 at the end of the plan. That leaves no room for a cost that is not on my list, and the money moved to a later day is still owed.',
  wordingHeading: 'The words I will use',
  wordingLabel: 'My request, in my own words',
  wordingHint: 'Edit this in your own words. Do not add names or contact details. Up to 600 characters and 12 lines.',
  wordingReset: 'Use the suggested wording again',
  wordingEdited: 'This is my own wording. If I change the amounts or days above, I read it again.',
  print: 'Print my request',
  save: 'Save without printing',
  remove: 'Remove this request',
  removeLine: 'Removing the request puts the original terms back and clears the paid marks for this payment.',
  back: 'Back to my money picture',
  changeMoney: 'Change my money and costs',
  answerHeading: 'The answer',
  statusLine: 'Status: {tag}',
  answerLegend: 'What answer did I receive?',
  answerHint: 'Pending leaves the original terms in place. An agreed change still leaves the money owed.',
  agreedLegend: 'What they agreed to',
  agreedSplit: 'They agreed to part now and the rest on a later day',
  agreedMove: 'They agreed to all of it on a later day',
  agreedFirstLabel: 'Part they agreed to on the original day',
  agreedLaterSplitLabel: 'Day they agreed to for the rest',
  agreedLaterMoveLabel: 'Day they agreed to for all of it',
  agreedOtherField: 'Date they agreed to',
  agreedTerms: 'These terms were agreed. Choose another answer to change them.',
  refusedHeading: 'A refusal keeps my work',
  noAnswerHeading: 'No answer keeps my work',
  keptLine: 'The original terms stay in place and my work is kept. Help is not guaranteed.',
  food: 'Open food help',
  saved: 'Saved.',
  removed: 'The request was removed. The original terms are in place.',
  notSaved: 'This could not be saved. Check the form and try again.',
  pictureHeading: 'Ask to move or split a payment',
  pictureIntro: 'A request changes nothing until someone agrees. Money moved to a later day is still owed.',
  prepare: 'Prepare a request for {label}',
  open: 'Open my request for {label}',
  openShort: 'Open my request',
  backToRequest: 'Back to my request',
  courtNote:
    'A court-ordered payment, or one I am not sure about, keeps its date and amount. A request here does not change it.',
  lockedCost:
    'This cost has a request, so its amount, day and kind stay as they are. To change them, remove the request first.',
  weekOption: 'Requests and their terms',
  weekHeading: 'Requests',
  weekProposed: 'Proposed',
  weekAgreed: 'Agreed',
  weekInEffect: 'In effect',
  weekKept: 'The original terms stay in effect.',
  weekClosing: 'A request changes nothing until someone agrees. Money moved to a later day is still owed.',
  sheetTitle: 'My request',
  sheetWho: 'Who I am asking',
  sheetOriginal: 'Original',
  sheetAsking: 'What I am asking for',
  sheetStatus: 'Status',
  sheetInEffect: 'In effect now',
  sheetTotal: 'The total stays the same. Money moved to a later day is still owed.',
  sheetWordingHeading: 'What I am asking',
  sheetWordsWriteIn: 'My words',
  sheetAnswerHeading: 'The answer I received',
  sheetAnswers: ['They agreed to what I asked', 'They agreed to part of it', 'They said no', 'No answer yet'],
  sheetWriteIn: 'What was agreed, in my words',
  sheetClosing: 'Nothing changes until someone agrees. To update the plan, record the answer on the website.',
}

/** One line for each rejection a timing request can meet. `timingAmountZero` is the line for `amountInvalid` on `amount`. */
export const timingRejectionWords = {
  timingKindNotAllowed: 'This payment cannot be moved or split here. Its date and amount stay as they are.',
  timingCostDaily:
    'This cost repeats every day, so it cannot be moved or split here. Its dates and amount stay as they are.',
  timingAmountUnknown: 'The amount of this payment is not known yet. Enter the amount first, then come back to ask.',
  timingAmountZero: 'The amount of this payment is $0, so there is nothing to move or split.',
  timingDateUnknown: 'This payment has no date yet. Choose its day first, then come back to ask.',
  timingRequestExists: 'This payment already has a request. Open it to change it.',
  unknownTimingRequest: 'There is no request for this payment.',
  timingInstallmentShape: 'Ask to pay all of it on one later day, or part now and the rest on one later day.',
  timingLaterNotAfter: 'Choose a day after the original day.',
  timingTotalMismatch: 'The parts must add up to the original amount.',
  timingAgreedMissing: 'Say what they agreed to first.',
  timingRequestAgreed: 'These terms were agreed. Choose another answer first, then change them.',
  costHasRequest: 'This cost has a request. Remove the request first to change its amount, day or kind.',
  unknownCost: 'This payment is no longer in my list.',
  saveFailed: 'This could not be saved. Check the form and try again.',
}
```

The words of the screen's field errors are in Request form, because they belong to the fields.

Row labels on the sheets come from this file, one key for each label: on the request sheet `sheetWho`, `sheetOriginal`, `sheetAsking`, `sheetStatus` and `sheetInEffect`, then `ifNothing` and `ifAgreed` in the `changes` section. On the week sheet the rows are `sheetOriginal`, `weekProposed`, `weekAgreed`, `weekInEffect`, `sheetStatus`, `ifNothing` and `ifAgreed`. The button `Back to my request` on the preview is `backToRequest`. The screen title `Prepare my request` is written in `screens.ts`, as the other titles are.

## Content register

The suggested wording and the four roles are one record of the register, `timing-request`. Its words come from the site owner, and no official page covers a request to a family member, a friend or a housemate, so the record names no outside address as its source and carries no outside link. The register's record type requires a link today, so this ticket adds a record kind whose source is authored text, written out in full here. Each later ticket adds one member to the union `ContentRecord` and one `case` to the `switch` of `validateRegister`.

### Types, in `src/packages/content/types.ts`

```ts
export type RequestRoleId = 'family' | 'household' | 'friend' | 'other'
export type TimingRole = { id: RequestRoleId; label: string }
/** The two suggested texts. {total}, {original}, {first}, {rest} and {later} are filled by `defaultRequestWording`. */
export type TimingWording = { split: string; move: string }
/** A source that is words written by the site owner, for a text that no official page states. */
export type AuthoredSource = { kind: 'authored'; statement: string }

/** The fields every record has. Each field keeps the doc comment it has today. */
export type RecordCore = {
  id: string
  version: number
  owner: string
  checked: ContentDate
  status: ReviewStatus
  applicability: Applicability
  tier: Tier
  withdrawn: boolean
}
/** A record whose source is one or more official pages. The same fields as before, written as two parts. */
export type RecordMeta = RecordCore & { primarySource: string; links: OfficialLink[] }

export type TimingTemplateRecord = RecordCore & {
  kind: 'timingTemplate'
  source: AuthoredSource
  /** The four roles, in screen order. */
  roles: TimingRole[]
  wording: TimingWording
}
export type ContentRecord = RouteRecord | CountyRecord | TimingTemplateRecord // replaces `= RouteRecord | CountyRecord`

/** Used by every template view. */
export type TemplateHead = { id: string; version: number; checked: ContentDate; checkedLine: string }
export type TimingTemplateView =
  | {
      view: 'ready'
      head: TemplateHead
      /** The stale warning, or null. A stale template keeps its text and adds the warning. */
      warning: string | null
      roles: TimingRole[]
      wording: TimingWording
      /** The record's `source.statement`. */
      sourceNote: string
    }
  | { view: 'withdrawn'; head: TemplateHead; notice: string; sourceNote: string }
export type ReadyTimingTemplate = Extract<TimingTemplateView, { view: 'ready' }>
```

The two kinds of view are told apart in code by their keys (`'roles' in view` is a ready view, `'notice' in view` is a withdrawn one), never by reading `.view`, because the static ban B45 flags that text.

### The record, `src/packages/content/records/timing-template.ts`

The file is not exported from `index.ts`; the register imports it. Value for value:

```ts
import type { TimingTemplateRecord } from '../types.ts'

export const timingTemplateRecord: TimingTemplateRecord = {
  kind: 'timingTemplate',
  id: 'timing-request',
  version: 1,
  owner: 'project owner',
  checked: '2026-11-25',
  status: 'directoryEntry',
  applicability: { state: null, county: null, facility: null, program: 'voluntary payment timing request', channels: [] },
  tier: 'entryOnly',
  withdrawn: false,
  source: {
    kind: 'authored',
    statement:
      'Written by the site owner. No official page covers a request to a family member, a friend or someone a person lives with, so these words have no official source.',
  },
  roles: [
    { id: 'family', label: 'A family member' },
    { id: 'household', label: 'Someone I live with' },
    { id: 'friend', label: 'A friend' },
    { id: 'other', label: 'Someone else' },
  ],
  wording: {
    split:
      'Hello. I am asking about the {total} I planned to pay on {original}. Could I pay {first} on {original} and the remaining {rest} on {later}? The total stays the same. Thank you.',
    move: 'Hello. I am asking about the {total} I planned to pay on {original}. Could I pay all of it on {later} instead? The total stays the same. Thank you.',
  },
}
```

No string of the record holds a digit, and each wording text is on one line and under 600 characters.

### Strings, in `src/packages/content/timing-request.ts`

| Name | Text |
|---|---|
| `staleTimingWarning` | `The suggested words on this page were last checked on {date}. That is more than 30 days ago. Read them again before you use them.` |
| `withdrawnTimingNotice` | `This request wording is closed to new use on this site.` |
| `authoredCheckedLine` | `Suggested words written by the site owner. Last checked {date}.` |

`{date}` is replaced with `longDate(checked)`.

### `isStale`, in `src/packages/content/dates.ts`

```ts
/** True from the 31st day after the checked date. A date that is not a real calendar date is stale, so a record whose date cannot be read never claims to be current. */
export function isStale(checked: ContentDate, today: ContentDate): boolean {
  return !(daysFrom(checked, today) < 31)
}
```

It is exported through `index.ts` with the rest of `dates.ts`. `routes.ts` deletes its private `STALE_AFTER_DAYS` and its private `isStale(record, today)` and calls `isStale(record.checked, today)`. A date before the checked date is current, as before. Tickets that add a record kind call this function and write no 31.

### `links.ts`, `src/packages/content/links.ts` (not exported from `index.ts`)

```ts
/** The link of a record with this id. Throws `${record.id}: link ${linkId} is not in the record` when there is none. */
export function linkOf(record: RecordMeta, linkId: string): OfficialLink
/** The record's links with the one whose id is `primarySource` first, then the rest in written order. */
export function sourceIndexOf(record: RecordMeta): OfficialLink[]
```

`routes.ts` deletes its private `resolve` and `sourceIndex` and calls these two. The timing template calls neither, because it has no link.

### `validateRegister`, `src/packages/content/validate-register.ts`

The loop keeps its order. For each record it runs, in today's order, the checks every record meets: `duplicateId`, `badId`, `badVersion`, `ownerEmpty`, `badCheckedDate`. Then, when `'links' in record`, the link checks: for each link `badUrl` and `duplicateLinkId`, then `primarySourceMissing`. Then it runs `switch (record.kind)` and pushes the problems of the case in the order the case states. The `default` branch calls a private `unknownKind(record: never): never` that throws, so a kind without a case is a compile error. The rule `tierStatusMismatch` is a private function `tierStatusMismatch(record: RecordCore): boolean`, true when `record.status` differs from `currentGuidance` for the tier `maintainedGuide` or from `directoryEntry` for the tier `entryOnly`.

- `case 'route'`: exactly today's code, moved without a change: `linkMissing` for each distinct link id named by a channel, a proof-return block or the food-now step; `tierStatusMismatch`; `firstChannelNotOnline`; `emptyText` when `hasEmptyText`.
- `case 'timingTemplate'`: `tierStatusMismatch`; then one `emptyText` when any of these holds: `roles` is empty, a role label is blank, `wording.split` or `wording.move` is blank, or `source.statement` is blank. A timing template names no link, so it has no `linkMissing` check and no link check.

### `timingTemplate`, `src/packages/content/timing-template.ts`

```ts
export function timingTemplate(today: ContentDate, from: Register = register): TimingTemplateView | null
```

It returns null when no record in `from` has the kind `timingTemplate`. For a withdrawn record it returns the `withdrawn` view: `notice` is `withdrawnTimingNotice`. Otherwise it returns the `ready` view: `warning` is `staleTimingWarning` with `{date}` replaced by `longDate(checked)` when `isStale(record.checked, today)`, and null otherwise; `roles` and `wording` are the record's. In both views `head` is `{ id, version, checked, checkedLine }` with `checkedLine` the string `authoredCheckedLine` with `{date}` replaced by `longDate(checked)`, and `sourceNote` is `record.source.statement`. Withdrawn wins over stale. `index.ts` exports it.

### What the screen and the sheet do with the record

- The screen `request` calls `timingTemplate(todayLocal())` once when it mounts. A `ready` view shows its `warning`, when not null, in bold directly under the `h1`, and everything else as the Screen section says. A `withdrawn` view shows the `h1`, `head.checkedLine`, the notice and the text button `Back to my money picture`, and no field and no print button. A null view shows the `h1` and `Back to my money picture`. A saved request is untouched by any of these.
- `timingRequestSheet` takes the ready view. `build-sheet.ts` builds the sheet only from a `ready` view: a null or `withdrawn` view makes the sheet unbuildable, as a route that is withdrawn is. The request sheet's footer `versions` is `[{ id: template.head.id, version: template.head.version }]`. The week sheet's footer is not changed: the week sheet's `requests` section prints no word of the record.


## Sheets

### The order of the week sheet's sections

`weekSheet` builds a section only when its id is in `options.sections` (and its own condition holds), and always in this order, whatever order the person ticked. The order is fixed here for every ticket:

| Position | Section id | Heading printed | Built when | Created by |
|---|---|---|---|---|
| 1 | `plan` | (as today) | always | existing |
| 2 | `balances` | Balances and plan dates | ticked | existing |
| 3 | `costs` | Costs and day by day | ticked | existing |
| 4 | `firstGap` | First gap and payment limits | ticked | existing |
| 5 | `requests` | `Requests` | ticked and `hasRequest(session)` | 17 (timing blocks), 19 adds the card bill blocks |
| 6 | `actionSummaries` | `Action summaries` | ticked and at least one chosen record | 22 |
| 7 | `applicationSummary` | Facts for an official application | ticked | existing |
| 8 | `balanceReturnQuestions` | per ticket 20 | ticked and `guide` present | 20 |
| 9 | `bankingQuestions` | per ticket 20 | ticked and `guide` present | 20 |
| 10 | `returnBlock` | To continue on the website | ticked | existing |
| 11 | `handwriting` | (as today) | ticked | existing |

Section ids in a built model never repeat. A ticket's tests state section id lists as a subsequence of this table. This ticket pushes `requests` at position 5 and the rows of this ticket assert only the ids of its own sections.

### `hasRequest`, `factsWith` and `requestBranches`, in `week-sheet.ts`

```ts
/** True when the session holds a timing request or the card bill request. */
export function hasRequest(session: Session): boolean // session.timingRequests.length > 0 || session.hardshipRequest !== null

export type RequestBranches = {
  original: string       // the check text of the plan with no effective terms for this cost
  proposed: string       // the check text of the plan with the proposed terms in effect
  originalDates: string  // the same text as `original`, with every day written as a full date
  proposedDates: string  // the same text as `proposed`, with every day written as a full date
  zeroLine: string | null
}
export function requestBranches(session: Session, costId: CostId, proposed: readonly Installment[]): RequestBranches | null
```

- `hasRequest` is exported from `sheets/index.ts`. Ticket 19 reuses it.
- The private `factsWith(session: Session, result: ForecastResult): Facts | null` is null when `toReturnValues(session)` is null, and otherwise is the `Facts` for the session with the given `result`. `Facts` gains the field `session`. `factsOf(session)` is `factsWith(session, forecast(input))` and is null when `toForecastInput(session)` is null. Ticket 19 reuses `factsWith`.
- The private `checkText(facts, dated = false)` gains the optional second parameter. With `dated` true the end label and the first short day write each day as `<formatDate(date)>, <year>` (`Mon Dec 14, 2026`) in place of `dayLabel`, and nothing else changes. Every existing caller passes nothing, so no existing sheet text changes.
- `requestBranches` is null when `toForecastInput(session)` is null, or when no cost has that id. Otherwise it calls `factsWith(session, forecast(modifiedInput))` and then `checkText`, so every text is the Check line of the week sheet: `End of plan, <day>: <figure with its lines>. First short day: <text>.` Nothing new is worded.
- `original` is `checkText(facts, false)` of `forecast` of the input with the entry for `costId` removed from `effectiveInstallments`. Entries of other costs stay. `proposed` is the same with the entry for `costId` replaced by `{ costId, installments: <copies of proposed> }`. `originalDates` and `proposedDates` are the same two forecasts through `checkText(facts, true)`. No other field of the input changes, and the session is not changed.
- `zeroLine`: let `saved` be `findTimingRequest(session, costId)`. When `saved` has the status `agreedInFull` or `agreedInPart`, it is `timingRequestWords.zeroInEffect` when the end figure of `forecast(toForecastInput(session))` is of kind `complete` or `partial` with `cents` exactly 0, and null otherwise. In every other case, including no saved request, it is `timingRequestWords.zeroIfAgreed` when the end figure of the proposed forecast is of kind `complete` or `partial` with `cents` exactly 0, and null otherwise. A figure of any other kind is never a zero buffer.

### The `requests` section of the week sheet

`WeekSheetSection` gains `'requests'`, at position 5 of the table above. The section is built when `options.sections` has `'requests'` and `hasRequest(session)` is true. Otherwise `weekSheet` returns exactly what it returned before.

`{ id: 'requests', heading: timingRequestWords.weekHeading, boxed: false, copyByHand: false }`. For each timing request in session order, one `fields` block, with the cost's label as its heading (the cost id when no cost has it), and rows with a null hint, in this order:

1. `Original`: the text `describeInstallments([request.original], plan)`.
2. `Proposed`: `describeInstallments(request.proposed, plan)`.
3. `Agreed`: only when the status is `agreedInPart`: `describeInstallments(request.agreedInPart, plan)`.
4. `In effect`: `describePaidInstallments` of `installmentsInEffect(request)`, each with `paid` true when the cost's `paid` list holds its day.
5. `Status`: the cell `{ kind: 'tag', word: timingStatusWords[status] }`.
6. For the statuses `drafted` and `asked` only: `If nothing changes`, then `If this is agreed in full`: text cells holding `requestBranches(...).original` and `.proposed`, for `request.proposed`.

After each block, at most one paragraph. For the statuses `drafted`, `asked`, `agreedInFull` and `agreedInPart` it is the `zeroLine` of `requestBranches(session, costId, request.proposed)`, when that is not null. For `refused` and `noAnswer` it is `timingRequestWords.weekKept`, and the zero line is not printed. After the last timing request's block and paragraph comes the paragraph `timingRequestWords.weekClosing`, and only when the session holds at least one timing request. A session with only a card bill request has no timing block and no closing paragraph from this ticket; ticket 19 appends the card bill blocks after the timing blocks and the closing paragraph.

The week sheet prints plan day numbers, so a filled week sheet fixes the plan dates when it prints, as it does today. The day-by-day table is not changed and prints the combined figure only. The week sheet's footer `versions` is not changed by this ticket.

### The return block

After the last cost line and before the `Source versions` row, one numbered line for each block in `values.timingRequests` (ticket 16), in order. Its `number` is `String(returnLineNumbers(values).timing[index])`, so Dana's first request line is 13 with four cost lines. Its `label` is `Request for line <block.line>, <label of the cost line with that number>`. Its `value` is `describeTimingRequest(block, plan)`. The return block stays in the one section `returnBlock`: ticket 09's Done note records that its default layout shipped and no fallback sections exist. The `Check` row is not changed, and so are `checkLine` and `weekSheetFigures`. The line prints whether or not the `requests` box is ticked, because it is a return value.

`returnLineNumbers` is in `src/packages/domain/return-values.ts`:

```ts
export type ReturnLineNumbers = { timing: number[]; next: number }
/** The numbers the return block prints after the cost lines. `timing[i]` is the number of `values.timingRequests[i]`.
 *  `next` is the first number no line uses yet. */
export function returnLineNumbers(values: Pick<ReturnValues, 'costs' | 'timingRequests'>): ReturnLineNumbers
```

`timing[i]` is `9 + values.costs.length + i`, and `next` is `9 + values.costs.length + timing.length`. A `timingRequests` that is absent counts as empty. Dana with four cost lines and one request gives `{ timing: [13], next: 14 }`, and with none `{ timing: [], next: 13 }`. Ticket 19 adds a third field to the result, so rows LN1 to LN3 read `timing` and `next` and never the whole object. The `line` field of `ReturnTimingRequest` stays the number of the cost's line; it is not the number the block prints. Every ticket that prints or reads a request, card bill or action line number uses this function, and each later ticket extends it: the card bill line follows the timing lines, and the action lines follow both.

The whole numbered sequence, for every ticket:

| Number | Label | Value | Created by |
|---|---|---|---|
| 1 to 8 | as today | as today | existing |
| 9 to 8+C | the cost's label | `describeCost` | existing |
| 9+C+i | `Request for line <k>, <label of cost line k>` | `describeTimingRequest(block, plan)` | 17 |
| 9+C+T (when a card bill request exists) | `Card bill request for line <k>, <label of cost line k>` | `describeHardshipRequest(block, plan)` | 19 |
| after those | `actionLabel(entry, from)` | `describeAction(entry, plan)` | 22 |
| unnumbered | `Source versions` | the model's final footer versions | existing, extended by 19, 20, 22 |
| unnumbered | `Check` | `End of plan, <day>: <figure with its lines>. First short day: <text>.` | existing |

`C` is the number of cost lines and `T` the number of timing request lines. The copy-by-hand view is `toPlainText` of the return block, so it carries every numbered line and both unnumbered rows.

### Page caps

| Sheet and the boxes ticked | Cap | Status |
|---|---|---|
| Dana's filled week sheet, default boxes, no request | 4 | existing, asserted |
| Dana's filled week sheet, default boxes plus `Requests and their terms`, one timing request | 5 | owner approved, asserted by this ticket (row P2) |
| Dana's filled week sheet, default boxes plus `Action summaries` with both example records chosen | 5 | owner approved, asserted by ticket 22 |
| Dana's filled week sheet, default boxes plus both guide boxes | 7 | owner approved, asserted by ticket 20 |
| Renee's filled week sheet, default boxes plus `Requests and their terms`, one card bill request | 5 | stated and asserted by ticket 19 |
| Any combination of two or three of those additions | not approved | no row of this ticket asserts it; ticket 24 measures it and reports it to the owner |
| Timing request sheet | 2 (1 for Dana's suggested wording) | this ticket (rows P1 and P3) |
| Card bill request sheet | 2 | ticket 19 |
| Balance guide part, bank guide part | 4, 2 | ticket 20 |
| Blank assistance worksheet | 4 | ticket 21 |
| A money picture of an example | 3 | existing; row RM10 keeps it |
| Blank week sheet | 10 | existing |

A combination of this ticket's box with another ticket's box is not covered by an approved cap, and no row asserts it. If a measured count is above its cap in this table, the ticket stops and asks the owner, and no text is cut.

### What identifies each sheet

| Sheet kind | Built by | `fictional` | Sections `copyByHand` | `Copy by hand instead` offered | Locks Day 1 on print |
|---|---|---|---|---|---|
| `weekSheet` | existing, extended by 17, 19, 20, 22 | `session.fictional !== null` | only `returnBlock` | yes | yes |
| `timingRequest` | 17 | `session.fictional !== null` | none | no | no: it prints full dates only, no day number and no plan line |
| `hardshipRequest` | 19 | `session.fictional !== null` | none | no | yes when it holds a `branches` section, else no |
| `cardGuide` | 20 | false | none | no | no |
| `assistanceWorksheet` | 21 | false | none | no | no |

A sheet fixes the plan dates only when it prints a day number or the plan line. `toCopyText` already puts the word `FICTIONAL` on its own first line when `fictional` is true.

### `timingRequestSheet` and `defaultRequestWording`, in `timing-request-sheet.ts`

```ts
export function defaultRequestWording(original: Installment, proposed: readonly Installment[], wording: TimingWording): string
export function timingRequestSheet(
  session: Session,
  costId: CostId,
  inputs: { role: RequestRoleId | null; wording: string | null },
  template: ReadyTimingTemplate,
  footer: SheetFooter,
): SheetModel | null
```

`defaultRequestWording`: with two installments it fills `wording.split`, with one it fills `wording.move`, and with none it returns `''`. `{total}` is the original amount, `{original}` the original day, `{first}` and `{rest}` the amounts of the first and the last installment, `{later}` the day of the last installment. An amount is `formatAmount` of a known amount. A day is the full date: `<formatDate(date)>, <year>`, as in `Sat Dec 5, 2026`. The words go to a person who does not know the plan's day numbers, so the wording never says `Day 5`.

`timingRequestSheet` is null when the session has no request for `costId`, when no cost has that id, or when the session has no plan. Otherwise: `kind` `timingRequest`, `title` `timingRequestWords.sheetTitle`, `fictional` true when `session.fictional` is not null, `pages` null, the footer as given. `inputs.wording` null means `defaultRequestWording` of the saved proposed terms with `template.wording`. Every day on the sheet is a full date: the sheet prints no day number, no plan line and no section `plan`. The sections, none boxed and none `copyByHand`, so `toPlainText` of the sheet is `''` and the copy-by-hand view is not offered:

1. `payment`, heading `timingRequestWords.paymentHeading`: when `template.warning` is not null, first one `paragraph` block holding it. Then a `fields` block with null headings and hints, rows `Who I am asking` (the label of the role found in `template.roles` as text, or a blank cell when the role is null), `Original` (`describeInstallmentDates([original])`), `What I am asking for` (`describeInstallmentDates` of the proposed terms), `Status` (the tag cell) and `In effect now` (`describePaidInstallmentDates` of `installmentsInEffect`, with the cost's paid marks); then the paragraph `sheetTotal`.
2. `wording`, heading `sheetWordingHeading`: one `paragraph` block for each non-empty line of the wording, after splitting on line breaks and trimming each line. With no such line, one `writeIn` block labelled `sheetWordsWriteIn` with 4 lines.
3. `changes`, heading `changesHeading`: a `fields` block with the rows `If nothing changes` and `If this is agreed in full` (text cells from `originalDates` and `proposedDates` of `requestBranches(session, costId, request.proposed)`), then the paragraph `zeroLine` when it is not null. A null `requestBranches` leaves the block with no rows and no paragraph.
4. `answer`, heading `sheetAnswerHeading`: a `checklist` block with the four `sheetAnswers`, a `writeIn` block labelled `sheetWriteIn` with 2 lines, and the paragraph `sheetClosing`.

The file imports from `../content/index`, `../domain`, `./week-sheet` and `./types`, and from nothing else. It reads no clock and changes no input. The footer is the one the caller gives; `build-sheet.ts` puts the record's version in it.

## The part `TextArea`

`src/ui/parts/cap-text.ts` has no React import:

```ts
/** The text cut to its first `maxLines` lines and then to its first `maxLength` characters. A line break ends a line, so
 *  a thirteenth line is cut with its break, a blank line included. `\r\n` and `\r` count as one line break. */
export function capText(text: string, maxLength: number, maxLines: number): string
```

It is `text.replace(/\r\n?/g, '\n').split('\n').slice(0, maxLines).join('\n').slice(0, maxLength)`.

`src/ui/parts/text-area.tsx` exports:

```ts
export type TextAreaProps = TextFieldProps & { maxLines: number }
export function TextArea(props: TextAreaProps): ReactElement
```

importing `TextFieldProps` from `text-field.tsx`. It renders what `TextField` renders (label, hint with id `<id>-hint`, error with id `<id>-error`, `aria-invalid`, `aria-describedby` from `describedBy`) with a `textarea` in place of the `input`. The `textarea` has `rows={6}`, `maxLength` from the prop, `autoComplete="off"` and `spellCheck={false}`. Its change handler calls `onChange(capText(event.target.value, maxLength, maxLines))`, so text typed or pasted beyond 600 characters or 12 lines is cut and the box keeps the cut text, with no message. It uses the classes of `text-field.module.css` and one extra class from `text-area.module.css`: `max-width: 100%`, `resize: vertical`, `line-height: 1.4`. It adds no keyboard handler. This is the one multi-line part: tickets 19 and 20 reuse it as it is, and pass their own `maxLength` and `maxLines` (ticket 19 passes 600 and 12, the limit of this ticket). Its proof is rows TA1 to TA4, J16, J23 and K1.

`src/ui/parts/focus-field.ts` has no React import:

```ts
/** Moves focus to the control of a field. A group of radio buttons takes focus on its first button. */
export function focusField(id: string): void
```

Its body is the private function of `enter.tsx` unchanged: `document.getElementById(id)`; a `HTMLFieldSetElement` focuses `element.querySelector('input')`, any other `HTMLElement` focuses itself. `enter.tsx` imports it and deletes its private copy. Tickets 19, 22, 27 and 28 import it and write no copy.


## Request holder

`src/ui/shell/request-slot.ts` has no React import and mirrors `entry-slot.ts`. It imports the type `RequestDraft` from `../screens/request/request-form`, as `entry-slot.ts` imports `EntryDraft`.

```ts
export type RequestDraftSlot = { draft: RequestDraft; session: Session }
export type RequestDraftHolder = {
  read: (costId: CostId) => RequestDraftSlot | null
  write: (costId: CostId, slot: RequestDraftSlot) => void
  /** True while any slot is written. */
  holds: () => boolean
  /** Empties every slot. */
  drop: () => void
}
export function createRequestHolder(): RequestDraftHolder
```

One slot for each cost id, so writing the slot of one cost never changes another. `holds()` is true after any `write` and false after `drop`.

### `dropWork`, in `src/ui/shell/memory.tsx`

This ticket creates the one function that empties every holder of unreviewed typing:

```ts
/** Every holder of unreviewed typing. A ticket that adds a holder adds one member here and one line to dropWork. */
export type WorkHolders = { entry: EntryDraftHolder; request: RequestDraftHolder }
/** Empties every holder. The leave rules and the Clear screen reach it through useDropEntryDraft. */
export function dropWork(holders: WorkHolders): void {
  holders.entry.drop()
  holders.request.drop()
}
```

`MemoryProvider` keeps each holder in `useState(createXHolder)` beside the entry holder (`const [request] = useState(createRequestHolder)`), builds one stable function `const drop = useCallback(() => dropWork({ entry, request }), [entry, request])`, and puts `request` and `drop` in the object `useHolder` returns. `memory.tsx` exports `useRequestDraft(): RequestDraftHolder`. `useDropEntryDraft(): () => void` returns that `drop`; its name, its signature and its callers (`leave-rules.ts` and `clear.tsx`) do not change, and its doc comment reads: "Drops every holder of unreviewed typing. A draft that was not reviewed is dropped with the document, with a restored page and with an accepted Clear my work." `useEntryDraft().drop` still empties the entry slot alone. No ticket exports a second combining function.

The order inside `dropWork` is the order of the build: entry, request (this ticket), then card bill (ticket 19), guide question (20), continue (27) and update (28). The `WorkHolders` member names are fixed: `cardBill`, `question`, `continueDraft` and `update`. Each later ticket adds its holder type to `WorkHolders`, `holders.<name>.drop()` as the last line of `dropWork`, its `useState(createXHolder)` in `MemoryProvider`, the holder to the `useCallback` dependencies and to the context object, and its `useX()` hook. Ticket 22's record screen holds no typing between visits and adds no holder.

### What counts as work on the Clear screen

Any holder of unsaved typing counts as work. `holdsWork` in `src/ui/screens/clear/clear-work.ts` gains a third argument:

```ts
/** True when the session holds work, the entry slot holds a draft, or `other` is true because another holder of typing holds something. */
export function holdsWork(session: Session, draft: EntryDraftSlot | null, other = false): boolean
```

`clear.tsx` calls `useRequestDraft()` and passes `request.holds()` as `other`. Each later ticket that adds a holder of typing appends one term joined by `||` (`|| holder.holds()`), and gives its holder a `holds(): boolean` that is true while it holds a value. The browser's leave-page prompt still reads `isEmptySession(session)` alone, so unreviewed typing never sets it. The foot's own `Clear my work` button is not changed. Rows CW1, CW2, DW1 and DW2 prove this.

## Request form

`src/ui/screens/request/request-form.ts` has no React import. It imports `timingOriginal`, `findTimingRequest`, `installmentsInEffect` and `sameInstallments` from ticket 16, `defaultRequestWording` from the sheets package, the types `RequestRoleId` and `TimingWording` from the content package, `capText` from `../../parts/cap-text`, and `FieldError`, `parseMessage` and `errorSummary` from `../enter/entry-form`.

```ts
export type RequestShape = 'split' | 'moveAll'
export type TermsDraft = { shape: RequestShape | null; first: MoneyDraft; later: DayDraft }
export type RequestDraft = {
  costId: CostId
  role: RequestRoleId | null
  terms: TermsDraft                          // what I am asking for
  wording: { edited: boolean; text: string } // text is read only when edited
  answer: TimingStatus
  agreed: TermsDraft                         // read when answer is 'agreedInPart'
}
export type RequestState =
  | { kind: 'form'; cost: DatedCost; original: Installment }
  | { kind: 'refused'; cost: DatedCost; rejection: Rejection }
export type RequestSubmit =
  | { ok: true; session: Session; commands: Command[] }
  | { ok: false; errors: FieldError[] }

export const MAX_WORDING_LENGTH = 600
export const MAX_WORDING_LINES = 12
export function requestCanShow(memory: Memory): boolean
export function requestState(session: Session, costId: CostId): RequestState | null
export function emptyTerms(): TermsDraft
export function setShape(terms: TermsDraft, shape: RequestShape): TermsDraft
export function draftOfSession(session: Session, costId: CostId): RequestDraft
export function startingDraft(session: Session, costId: CostId, held: RequestDraftSlot | null): RequestDraft
export function installmentsOf(terms: TermsDraft, original: Installment): Installment[] | null
export function termsErrors(terms: TermsDraft, original: Installment, who: 'proposed' | 'agreed'): FieldError[]
export function termsLocked(draft: RequestDraft, session: Session): boolean
export function wordingOf(
  draft: RequestDraft,
  original: Installment,
  proposed: readonly Installment[] | null,
  suggested: TimingWording,
): string
export function requestErrors(draft: RequestDraft, session: Session, mode: 'print' | 'save'): FieldError[]
export function submitRequest(draft: RequestDraft, session: Session, mode: 'print' | 'save'): RequestSubmit
export function removeRequest(session: Session, costId: CostId): RequestSubmit
export function rejectionMessage(rejection: Rejection): string
export function requestRejectionError(rejection: Rejection, origin: 'terms' | 'agreed' | 'status'): FieldError
```

- `requestCanShow` is the precondition of the screen `request`: `memory.subject.costId` is not null, `memory.session.plan` is not null, and the session holds a cost with that id whose `kind` is `voluntaryHousehold`. A cost of any other kind, a removed cost and a null id each give false, so the shell opens Start.
- `requestState` is null when the cost does not exist or is not of kind `voluntaryHousehold`. When the session holds a request for the cost it is `form` with `original` from the request. Otherwise it follows `timingOriginal(cost)`: `form` with its original when it is ok, and `refused` with its rejection when it is not.
- `emptyTerms()` is `{ shape: null, first: { text: '', choice: 'typed' }, later: { kind: 'none' } }`. `setShape` sets the shape and clears `first` to the blank draft, and keeps `later`.
- `draftOfSession`: `role` null, `wording` `{ edited: false, text: '' }`. With no request: `terms` and `agreed` are `emptyTerms()` and `answer` is `drafted`. With a request: `answer` is its status. `terms` come from `proposed`: two installments give `split`, `first` as `draftOfAmount` of the first, and `later` of the second; one installment gives `moveAll`, a blank `first` and `later` of that installment. A later day inside the plan is `{ kind: 'day', date }` and any other is `{ kind: 'other', date }`. `agreed` comes from `agreedInPart` the same way, and is `emptyTerms()` when it is null.
- `startingDraft`: with `held` null it is `draftOfSession`. With `held.session` equal to `session` (the same object) it is `held.draft`. Otherwise it is `draftOfSession` with `role` and `wording` taken from `held.draft`: the terms and the answer follow the session once it changes, and the role and the wording are kept until the document is left.
- `installmentsOf`: null when `termsErrors` is not empty. `split` gives `[{ on: original.on, cents: first }, { on: later, cents: original.cents - first }]`. `moveAll` gives `[{ on: later, cents: original.cents }]`.
- `termsErrors`, in the order of the fields, with the field ids `req:shape`, `req:first` and `req:later` for `proposed` and `req:agreed:shape`, `req:agreed:first` and `req:agreed:later` for `agreed`.

| Field | Check | Message |
|---|---|---|
| shape | `shape` is null. No later check runs | proposed `Choose how I would pay.` , agreed `Choose what they agreed to.` |
| first | `split` only. `amountOfDraft` fails | `parseMessage` of the error |
| first | `split` only. `amountOfDraft` is ok and its amount is `notEntered` (the text is blank or only spaces) | proposed `Enter the part I can pay on the original day.` , agreed `Enter the part they agreed to on the original day.` |
| first | `split` only. Known cents below 1, or not below `original.cents` | `Enter an amount above $0 and below the original amount.` |
| later | `later` is `none`, `unknown` or `planEnd` | `Choose the day.` |
| later | `other` with an empty date | `Enter the date.` |
| later | `other` whose text fails `isLocalDate` | `Enter a real date.` |
| later | A date that is not after `original.on`, compared as dates | `Choose a day after the original day.` |

- `termsLocked(draft, session)` is true when the session holds a request for `draft.costId` whose status is `agreedInFull` and `draft.answer` is `agreedInFull`. The terms are then read-only text, taken from the stored request.
- `wordingOf`: the draft's text when `wording.edited`, else `defaultRequestWording(original, proposed, suggested)` when `proposed` is not null, else `''`. `suggested` is the wording of the record `timing-request`, from the ready view. The text of an edited draft is only ever set from what `TextArea` gives, which `capText` has already cut to `MAX_WORDING_LENGTH` characters and `MAX_WORDING_LINES` lines, so `requestErrors` has no length error and the box shows none.
- `requestErrors` returns, in this order: for a state that is not `form`, the one error `{ field: 'req:answer', message: rejectionMessage(...) }` (the line of the refusal, or `timingRejectionWords.unknownCost`), which no control can reach; then, in `print` mode only, `req:role` with `Choose who I am asking.` when the role is null; then `termsErrors(terms, original, 'proposed')` unless `termsLocked`; then, in `print` mode only, `req:wording` with `Write what I want to say, or use the suggested wording again.` when the wording is edited and blank after trimming; then, when `answer` is `agreedInPart`, `termsErrors(agreed, original, 'agreed')`. A person who saves without printing needs neither a role nor wording.
- `submitRequest` runs `requestErrors` and stops at the first error list. Otherwise `proposed` is the stored proposed terms when `termsLocked`, and `installmentsOf` of the terms otherwise. It builds commands, sends each through `apply` in order on the session, and returns the final session and the commands. The first rejection becomes `requestRejectionError(rejection, origin)` and nothing is returned. The commands, in this order, where `status` follows the commands already built:
  1. No request for the cost: `addTimingRequest` with `proposed`. `status` is `drafted`.
  2. A request whose `proposed` differs from `proposed` by `sameInstallments`: when its status is `agreedInFull`, first `setTimingStatus` with `drafted` when the answer is `agreedInPart`, and with the answer otherwise, then `editTimingRequest` with `proposed`. When its status is anything else, only `editTimingRequest`.
  3. When the answer is `agreedInPart`: `setTimingAgreedInPart` with the installments of `agreed`, unless `status` is `agreedInPart` and the stored `agreedInPart` equals them by `sameInstallments`, in which case nothing is sent. When the answer is any other status: `setTimingStatus` with the answer, unless `status` already is the answer, in which case nothing is sent.
  A draft that changes nothing gives no command and the same session object.
- `removeRequest` gives `removeTimingRequest` when the cost has a request, and no command and the same session when it has none.
- `rejectionMessage`: for `amountInvalid` on `amount` it is `timingAmountZero`. For `dateInvalid` it is `Enter a real date.`. For each other kind that `timingRejectionWords` names, it is that line. For any other rejection it is `saveFailed`.
- `requestRejectionError`: the message is `rejectionMessage`. The field, by origin `terms`, is: `timingInstallmentShape` on `req:shape`; `timingLaterNotAfter`, `timingTotalMismatch` and `dateInvalid` on `req:later`; `amountInvalid` on `req:first`. For origin `agreed`, the same kinds on `req:agreed:shape`, `req:agreed:later` and `req:agreed:first`. Every other rejection, and every rejection from origin `status`, is on `req:answer`. These are backstops: the checks above run first, so no control the person can reach produces them.

## Screen

Registered in `screens.ts` as `request`, title `Prepare my request`, `canShow: requestCanShow`, component `RequestScreen` (not `Request`, which is a global type). The screen reads `useMemory().subject.costId` once when it mounts. Every navigation mounts the screen again, so after Back or Forward it shows the cost id held at that moment. It calls `timingTemplate(todayLocal())` once when it mounts and follows the rules under Content register.

The screen holds its draft in `useState`, starting from `startingDraft(session, costId, useRequestDraft().read(costId))`. Every change calls `holder.write(costId, { draft, session })`. It keeps the errors in a map and one summary line, as `enter.tsx` does.

**Refusal.** When `requestState` is `refused`, the screen shows the `h1`, the cost's label in bold, the line `rejectionMessage(rejection)`, the primary button `Change my money and costs` (opens `enter`), and the text button `Back to my money picture` (opens `picture`). It has no field.

**The form.** Otherwise the controls are, in this order. The sections are `section` elements with a level 2 heading, as on the Enter screen.

| # | Element | Rule |
|---|---|---|
| 1 | `h1` `Prepare my request`, then the `warning` of the template when it is not null (bold), then `intro` | |
| 2 | Heading `The payment`, the line `originalLine` | `{amount}` is `formatAmount` of the original, `{day}` is `dayLabel` of its day. Dana: `Original: $60 due Day 5, Sat Dec 5. This is a household payment I choose to make.` |
| 3 | Heading `What I am asking for`. `StatusChoice` `req:role` | Legend `roleLegend`, hint `roleHint`, the four roles in order, value the draft's role |
| 4 | `StatusChoice` `req:shape` | Legend `shapeLegend`, options `shapeSplit` (`split`) and `shapeMove` (`moveAll`), changed through `setShape`. Not shown while `termsLocked` |
| 5 | `MoneyField` `req:first` | Label `firstLabel`, hint `firstHint`, `allowUnknown` false. Shown only when the shape is `split` and the terms are not locked |
| 6 | `DayPicker` `req:later` | Label `laterSplitLabel` for `split` and `laterMoveLabel` for `moveAll`. `plan` is the session's plan. `from` is `addDays(original.on, 1)`, so the list holds the plan days from the day after the original day. `otherDate` is `{ optionLabel: otherOption, fieldLabel: otherField }`. No unknown and no plan-end option. Shown only when a shape is chosen and the terms are not locked |
| 7 | The line `askingLine` | `{parts}` is `describeInstallments` of the installments when the terms are valid, or of the stored proposed terms when locked. Shown only then. When locked it is followed by `agreedTerms` |
| 8 | Heading `What this would change`, then two rows and the zero line | Shown only when `installmentsOf` is not null and `requestBranches` is not null. A row is the label `ifNothing` or `ifAgreed` in bold above its text. The zero line is `zeroLine` when it is not null. The text updates as the person types and is not announced, because the screen has no result that changes by itself |
| 9 | Heading `The words I will use`, then the lines `head.checkedLine` and `sourceNote` of the template, then `TextArea` `req:wording` | Label `wordingLabel`, hint `wordingHint`, `maxLength` `MAX_WORDING_LENGTH`, `maxLines` `MAX_WORDING_LINES`, value `wordingOf`. A change sets `wording` to `{ edited: true, text }` with the text `TextArea` gives, which `capText` has already cut to 600 characters and 12 lines, with no message |
| 10 | While `wording.edited`: the line `wordingEdited` and the text button `wordingReset` | The button sets `wording` to `{ edited: false, text: '' }` and moves focus to the text area, because the button unmounts |
| 11 | The one primary button `Print my request` | Calls `submitRequest(..., 'print')` |
| 12 | Heading `The answer`. When a request is saved, the line `statusLine` with `{tag}` replaced by `[` and the saved status's word and `]`. `StatusChoice` `req:answer` | Legend `answerLegend`, hint `answerHint`, the six answers in the order of Words, value the draft's answer. A change clears the errors of every `req:agreed:` field |
| 13 | When the answer is `agreedInPart`: `StatusChoice` `req:agreed:shape`, `MoneyField` `req:agreed:first`, `DayPicker` `req:agreed:later` | Legend `agreedLegend`, options `agreedSplit` and `agreedMove`. Labels `agreedFirstLabel`, `agreedLaterSplitLabel`, `agreedLaterMoveLabel`, `fieldLabel` `agreedOtherField`. Same rules as rows 4 to 6, with the agreed terms |
| 14 | When the answer is `refused` or `noAnswer`: a level 3 heading `refusedHeading` or `noAnswerHeading`, the line `keptLine`, the text button `food` | `food` opens `routes` |
| 15 | `output` | Holds `errorSummary(count)` after a failed Print or Save, `saved` after a Save, `removed` after a removal, or `notSaved` when a command was rejected |
| 16 | Text buttons `Save without printing`, `Remove this request` (only when a request is saved), `Back to my money picture` | Save calls `submitRequest(..., 'save')`. When a request is saved, the line `removeLine` sits above the remove button |

- **Print.** A failed check shows the errors beside their fields, sets the summary, and moves focus with `focusField` to the first error's field (a radio group takes focus on its first radio). Otherwise each command is sent with the session store's `dispatch`. A rejected dispatch shows `notSaved` and stops. Then the slot is written with the session of the last accepted dispatch, and the screen calls `navigate('sheet', { sheet: { kind: 'timingRequest', ref: costId } })`. Printing does not mark the request as asked and does not lock Day 1: the request sheet prints full dates only and no day number, so it fixes no plan date.
- **Save without printing.** The same checks in `save` mode and the same commands. The screen stays, and the `output` reads `Saved.`
- **Remove.** `removeRequest`, then the draft is `startingDraft` of the new session with the old slot as `held`, so the terms and the answer reset and the role and the wording stay. The `output` reads `The request was removed. The original terms are in place.` Focus moves to the first radio of `req:role`, because the button unmounts.
- A change to a field clears that field's error, and clears the summary when no error is left. Choosing a shape clears the errors of `req:shape`, `req:first` and `req:later`.
- **Tab order** is the order of the table. The cost's `h1` takes focus on arrival, from the shell.
- The role and wording are never part of a command, the session, `history.state`, the title or a message. They live only in the request holder.

## Other screens

**Money picture** (`money-picture.ts`, `money.tsx`). `MoneyPicture` gains:

```ts
export type PictureRequest = { costId: string; label: string; tag: string | null }
// MoneyPicture gains these four fields
requests: PictureRequest[]      // one for each voluntaryHousehold cost, in session order. tag is '[' + word + ']' of its request, or null
courtNote: boolean              // true when a courtOrdered or uncertain cost is listed
requestZero: string | null      // timingRequestWords.zeroInEffect when a request is agreedInFull or agreedInPart and the end figure is complete or partial with cents exactly 0, else null
foodHelp: boolean               // true when a request is refused or noAnswer
```

When `requests` is not empty, `money.tsx` shows a section `Ask to move or split a payment`, after the sections `Owed later` and `No date yet` and before `Expected pay, not counted`. It holds `pictureIntro`; one row for each request with the label in bold, its tag when it has one, and one text button, `Prepare a request for <label>` when `tag` is null and `Open my request for <label>` when it is not, which calls `navigate('request', { costId })`; `requestZero` as a line when it is not null; `courtNote` as a line when it is true; and a text button `Open food help`, which opens `routes`, when `foodHelp` is true. With no voluntary household cost the section is not shown, and a court-ordered or uncertain cost never gets a button. No existing text on the picture changes. The section and every button in it carry the class `screen-only`, so Dana's picture still prints on 3 pages (row RM10).

**Enter money and costs.** `entry-form.ts` exports `parseMessage` (no other change to it) and the lock pieces:

```ts
export type CostLockKind = 'timing'
/** The costs that cannot change their amount, day or kind, each with the kind of lock. A cost is a key exactly when it has a request. */
export function lockedByRequest(session: Session): ReadonlyMap<CostId, CostLockKind>
```

`lockedByRequest` holds each cost that has a timing request, with the value `'timing'`. It adds the case `costHasRequest` to `rejectionError`: the field is `c:<key>:label` when the origin is a cost, with the message `timingRejectionWords.costHasRequest`. Every other rejection keeps its message, and the new timing kinds keep the default message, because no entry command can produce them.

`costs-section.tsx` gets two props in `CostsSectionProps`, `locked: ReadonlyMap<CostId, CostLockKind>` and `onOpenRequest: (costId: CostId) => void`, and this constant:

```ts
const LOCK_WORDS: Record<CostLockKind, { note: string; open: string; openName: (label: string) => string }> = {
  timing: {
    note: timingRequestWords.lockedCost,
    open: timingRequestWords.openShort,
    openName: (label) => timingRequestWords.open.replaceAll('{label}', label),
  },
}
```

A cost draft is locked when `cost.id !== null` and `locked.has(cost.id)`, and the row reads `LOCK_WORDS[locked.get(cost.id)]`. `enter.tsx` passes `lockedByRequest(session)` and an `onOpenRequest` that calls `navigate('request', { costId })`. For a locked cost:

- the closed row shows the label, `describeCost`, the line `note`, and two text buttons, `Change` and `open` (`Open my request`), with the accessible names `Change <label>` and `openName(label)` (`Open my request for <label>`). It has no Remove button;
- the open row holds the `What it is` field, the line `note`, the button `open` with the accessible name `openName(label)`, `Can be paid by` and, when it applies, `Paid from`, then `Close this cost`. It has no amount, no `When`, no day, no kind and no issuer control.

An unsaved cost and a cost with no request are drawn as before. The lock reads the session when the screen renders, so a request removed elsewhere unlocks the row when the screen is shown again. This is the one lock mechanism for every kind of request. Ticket 19 adds `'hardship'` to `CostLockKind`, the cost its card bill request names to `lockedByRequest` with that value, its own entry of `LOCK_WORDS` with its own button text, and the choice of screen in the `onOpenRequest` handler of `enter.tsx`; it adds no second pair of props. Ticket 27 draws `CostsSection` with `locked` an empty map and `onOpenRequest` a function that does nothing.

**Preview** (`build-sheet.ts`, `preview.tsx`). `buildSheet(subject, session, copy = false, held: HeldInputs = noHeld)`, where `export type HeldInputs = { requestRole: RequestRoleId | null; requestWording: string | null }` and `export const noHeld: HeldInputs = { requestRole: null, requestWording: null }`, both exported from `build-sheet.ts`, with `RequestRoleId` imported as a type from `../../../packages/content/index`. Later tickets add optional fields to `HeldInputs` and never a positional parameter to `buildSheet`; `noHeld` is never changed; `canBuild`, `sheetCanShow` and `copyCanShow` pass `noHeld`. For the kind `timingRequest` the inner `build` returns null when `subject.ref` is null, when `timingTemplate(printDate)` is null or a withdrawn view, or when the sheet is null. Otherwise it returns `timingRequestSheet(session, subject.ref, { role: held.requestRole, wording: held.requestWording }, template, { siteUrl, printDate: todayLocal(), versions: [{ id: template.head.id, version: template.head.version }] })`. `sheetCanShow` is true when the session holds the request and the template is ready, and `copyCanShow` is false for this kind. `preview.tsx` calls `useRequestDraft()` once at the top, with its other hooks, and inside the `useState` initializer that builds the model it reads `read(subject.ref)` for a request sheet only, and builds the one `held` object it passes as the fourth argument: `{ requestRole: slot.draft.role, requestWording: slot.draft.wording.edited ? slot.draft.wording.text : null }`, or `noHeld` with no slot. For this kind only it adds a text button `Back to my request`, after `Print this sheet` and before `Back to start`, which calls `navigate('request', { costId: subject.ref })`. `filled` in `preview.tsx` stays `sheet.kind === 'weekSheet'`: the request sheet prints no day number and no plan line, so printing it sends no `lockDayOne` and fixes no plan date, on a print from the button and on a print from the browser's own menu. The after-print line is the existing `If nothing printed, your work is still here.`

**My week sheet** (`section-options.ts`, `week-sheet.tsx`). `section-options.ts` has no React import. `SECTION_OPTIONS` and `START_SECTIONS` move into it from `week-sheet.tsx`, each unchanged (six entries, in the order of ticket 23), and it exports the two functions that later tickets extend:

- `sectionOptionsFor(session: Session): { value: WeekSheetSection; label: string }[]` is `SECTION_OPTIONS` with the entry `{ value: 'requests', label: timingRequestWords.weekOption }` inserted directly after the `firstGap` entry when `hasRequest(session)` is true.
- `startSectionsFor(session: Session): WeekSheetSection[]` is `START_SECTIONS`, with `'requests'` added when `hasRequest(session)` is true.

`WeekSheetScreen` uses `sectionOptionsFor(memory.session)` for the options of the `CheckList` and for the filter in `preview`, and `startSectionsFor(memory.session)` for the starting choice when no choice is held. A held choice from an earlier preview is filtered through `sectionOptionsFor`, so a tick for a box that is not shown is ignored. The order of the list is not the order of the print. The list after this ticket, to which later tickets add the boxes numbered 8 to 10:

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
| 10 | Action summaries (what I wrote down on Record what happened) | `actionSummaries` | the session has a record | no | 22 |

Ticket 20 adds the two static entries 8 and 9 to `SECTION_OPTIONS` after `applicationSummary`, and ticket 22 adds the entry 10 inside `sectionOptionsFor` as the last entry. One box covers both kinds of request. A row of this ticket asserts the named boxes and their order and never a total, so a later ticket does not break it. With this ticket the list has 6 boxes for a session with no request and 7 with a request.

## Helpers

`e2e/support/typed-request.ts` exports:

```ts
export async function openRequest(page: Page, label: string): Promise<void>        // presses `Prepare a request for <label>` or `Open my request for <label>` and waits for the focused h1
export async function typeSplit(page: Page, input: { role: string; first: string; laterDate: string }): Promise<void>
// chooses the role, the shape `Pay part now and the rest on a later day`, types the amount, chooses `A date after the plan ends` and fills `Date I can pay`
export async function chooseAnswer(page: Page, answer: string): Promise<void>
export const DANA_ORIGINAL_LINE = 'Original: $60 due Day 5, Sat Dec 5. This is a household payment I choose to make.'
export async function brokenWords(page: Page): Promise<string[]>   // the words of td and th cells inside [data-sheet-section] that a line break splits, as measureSheet in e2e/review-fixes.spec.ts finds them
```

The helpers fill a text amount with the amount group's `Amount in dollars` box, scoped by the group's legend.

## Which request a screen shows

A screen never shows what a history entry was made with, because entries carry no subject. The rules, which ticket 16 stated for the request and this ticket applies to the sheet and the wording:

1. The request screen shows the request of `subject.costId`, held once for the document in the shell's holder and set by the last `navigate` call that named a cost. After Back or Forward it shows the cost held now. If that cost is gone, or is not a voluntary household cost, the shell opens Start. No other request is chosen for the person.
2. The preview shows the sheet of `subject.sheet`, held once, built from the session as it is now. For a request sheet `ref` is the cost id, and the role and wording are read from that cost's slot in the request holder. After Back or Forward the preview shows the sheet last named.
3. The request holder keeps one slot for each cost id. The slot of one cost is never read for another.

## Seeds

The seeded journey gains three seeds, added to `e2e/seeds.ts` after the existing eight: the amounts `129.38` (cents `12938`, base64 `MTI5LjM4`) and `141.76` (cents `14176`, base64 `MTQxLjc2`), and the text `SEED-WORDS-V2`. Every seed this ticket adds or changes has a cents form of at least five digits, and none of its forms is contained in another seed's. The existing seeded cost amount `86.57` (cents `8657`, four digits) becomes `186.57` (cents `18657`, base64 `MTg2LjU3`) in the seed list, in the step that types the seeds and in row G28, so that both request seeds are below the cost. In the step that types the seeds, the seeded cost also takes `Household payment I choose to make`. After the step that reviews the money picture, a step (row Z17) opens the request for `SEED-LABEL-KQ7`, chooses `A family member`, `Pay part now and the rest on a later day`, types `129.38` as the part paid on the original day, picks the first day after the original in `Day I can pay the rest`, replaces the wording with `SEED-WORDS-V2`, chooses `They agreed to part of it` and `They agreed to part now and the rest on a later day`, types `141.76`, picks the first day after the original in `Day they agreed to for the rest`, presses `Save without printing`, then presses `Print my request` with `window.print` stubbed and presses `Print this sheet`. It then goes back to the request screen and presses `Back to my money picture`, so the week sheet steps that follow run as before and tick the box `Requests and their terms` with the others. The guard's checks run after each step as they do now. Row G28 of the guard's own tests expects, in place of the entry `['86.57', 'ODYuNTc=', '8657']`, the entry `['186.57', 'MTg2LjU3', '18657']`, and after the existing eight lists `['129.38', 'MTI5LjM4', '12938']`, `['141.76', 'MTQxLjc2', '14176']` and `['SEED-WORDS-V2', 'U0VFRC1XT1JEUy1WMg==']`. Tickets 19 and later add their own seeds after these.

## I/O and edge cases

"Dana" is `danaExampleSession`: $140 cash and $38 card with access available, a 14 day plan from 2026-12-01 (so Day 15 is Tue Dec 15, 2026, after the plan end), Food $6 and Bus $4 every day, Contact $15 on Day 1, and Family contribution `c4`, a voluntary cash-only $60 on Day 5, so combined money is $178 at the start. The sessions `danaDrafted20Session`, `danaAsked37Session`, `danaRefused37Session`, `danaNoAnswer37Session`, `danaAgreed20Session`, `danaAgreed37Session`, `danaMovedAllSession` and `danaPartAgreed20Session` are ticket 16's fixtures, and `reneeDraftedSession` is ticket 18's fixture (Renee with a card bill request). The three installment lists are ticket 16's: split $20 is 4,000 on 2026-12-05 and 2,000 on 2026-12-15, split $37 is 2,300 and 3,700 on the same days, move all is 6,000 on 2026-12-15. Figures are end of day, combined, and short means below zero. The by-hand base: each day takes 1,000 cents of food and bus and Contact takes 1,500 on Day 1, so Day 4 ends at 17,800 − 4,000 − 1,500 = 12,300 cents. The figures of rows E1 to E4 and E9 are the PRD's. The others are worked in the Outcome.

### Scenarios

Rows E1 to E12 are the figures that other rows test. A test file that covers a figure names the E row in its Done note. The cover is: E1 by H5, RM2 and J1; E2 by F22, RM4 and J2; E3 by F21, RM3 and J1; E4 by F21, RM5 and J4; E5 by J15; E6 by J12; E7 by H7, J6 and J7; E8 by H8 and J8; E9 by H9; E10 by H10; E11 by H11; E12 by RM6.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Dana, request `drafted` (after Print) or `asked`, no answer | Day 7 end $33, Day 14 end −$37, first short day Day 11 at −$7, nothing owed later. The tag is `[DRAFTED]` or `[PENDING]` on the screen, the money picture and the sheets. The request screen's rows read `If nothing changes`: `End of plan, Day 14, Mon Dec 14: −$37 short. First short day: Day 11, Fri Dec 11, −$7 short.` and, for split $37, `If this is agreed in full`: `End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.` |
| E2 | Agreed $20 deferral: split $20 agreed in full, or split $37 proposed and split $20 agreed in part | Day 5 payment $40, Day 5 end $73, Day 7 end $53, Day 14 end −$17, first short day Day 13 at −$7, $20 owed later on Tue Dec 15, 2026. The in-effect words read `$40 on Day 5, Sat Dec 5 (not paid); $20 on Tue Dec 15, 2026 (not paid)`. No zero-buffer line |
| E3 | Agreed $37 deferral: split $37 agreed in full | Day 5 payment $23, Day 5 end $90, Day 7 end $70, Day 14 end $0, no short day inside the plan, $37 owed later on Tue Dec 15, 2026. The zero line `timingRequestWords.zeroInEffect` shows on the request screen, the money picture and the week sheet |
| E4 | Refusal, or no answer | Day 7 end $33, Day 14 end −$37, first short day Day 11 at −$7. The in-effect terms are the original $60 on Day 5. The role, the wording and every amount are kept, the screen offers `Open food help`, and the money picture offers it too |
| E5 | A person with no request goes from Start to `Start food assistance` | Choose my assistance route opens with no request screen and no family step in between, and nothing is typed |
| E6 | Print is cancelled: the print call does nothing, or throws | The session is kept, the request is still saved with its status, and the preview shows `If nothing printed, your work is still here.` |
| E7 | Full move to Tue Dec 15, 2026, proposed on the request screen | If this is agreed in full: `End of plan, Day 14, Mon Dec 14: $23. First short day: none inside this plan.` (−3,700 + 6,000 = 2,300, because the $60 leaves the plan). No zero line. Agreed in full: Day 5 end $113 (12,300 − 1,000), Day 14 end $23, $60 owed later on Tue Dec 15, 2026 |
| E8 | Full move to Day 10, Thu Dec 10, inside the plan | If this is agreed in full: `End of plan, Day 14, Mon Dec 14: −$37 short. First short day: Day 11, Fri Dec 11, −$7 short.` The $60 is still paid inside the plan (Day 10 end 11,300 − 5,000 − 6,000 = 300, Day 11 end −700), so nothing improves and the screen says so in figures. No zero line |
| E9 | Dana on a 21 day plan, split $37 | The PRD's fourth row. Original: `End of plan, Day 21, Mon Dec 21: −$107 short. First short day: Day 11, Fri Dec 11, −$7 short.` Proposed: `End of plan, Day 21, Mon Dec 21: −$107 short. First short day: Day 15, Tue Dec 15, −$47 short.` Day 14 end is $0 and nothing is owed later, because Day 15 is inside the plan. No zero line, because the end of plan figure is −$107 |
| E10 | Dana with the cash amount `unknown`, split $37 | Both rows read `End of plan, Day 14, Mon Dec 14: no figure yet (missing: the cash amount). First short day: no figure yet.` No zero line. The request is still saved |
| E11 | Dana, split $37, and a cost added by `addCost`: label `Phone`, amount `{ kind: 'unknown' }`, schedule once on 2026-12-03 (Day 3), permitted `cash`, assigned `cash`, kind `everyday`, issuer `notApplicable` | If this is agreed in full: `End of plan, Day 14, Mon Dec 14: $0 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.` The zero line shows, beside the line that names what is missing |
| E12 | Renee's example | The money picture has no section `Ask to move or split a payment`: her only listed costs are everyday and a credit card minimum |

### Words and content (rows TD, LN and C)

| Row | Input or state | Expected outcome |
|---|---|---|
| TD1 | `timingStatusWords` | `drafted` `DRAFTED`, `asked` `PENDING`, `refused` `REFUSED`, `noAnswer` `NO ANSWER`, `agreedInFull` `AGREED IN FULL`, `agreedInPart` `AGREED IN PART`, written as literals in the test |
| TD2 | `timingAnswerWords` | The six texts of the Words table, as literals |
| TD3 | `describeInstallments` of split $37 on the 14 day plan from 2026-12-01 | `$23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026` |
| TD4 | `describePaidInstallments` of split $37 with the first paid | `$23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)` |
| TD5 | `describeTimingRequest` of ticket 16's T1 block: line 11, `agreedInFull`, proposed split $37, in effect with the first paid | `Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)` |
| TD6 | The block of `danaAsked37Session` | `Status: [PENDING]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)` |
| TD7 | The block of `danaDrafted20Session` with move all in place of its proposal | `Status: [DRAFTED]; Proposed: $60 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)` |
| TD8 | `describeInstallmentDates` of split $37 | `$23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026`. No text holds `Day` followed by a digit |
| TD9 | `describePaidInstallmentDates` of split $37 with the first paid | `$23 on Sat Dec 5, 2026 (paid); $37 on Tue Dec 15, 2026 (not paid)` |
| C1 | `timingTemplate('2026-12-02')` | A `ready` view with `warning` null, and `roles` of four entries in order: `family` `A family member`, `household` `Someone I live with`, `friend` `A friend`, `other` `Someone else` |
| C2 | The walk of the banned-phrase test over `import * as content` | It reaches the strings of `register` (the record `timing-request` among them), `timingRequestWords` and `timingRejectionWords`, and finds none banned |
| C3 | `wording.split` and `wording.move` of the record, and `timingRequestWords.zeroIfAgreed` and `.zeroInEffect` | The placeholders of the two texts taken together are exactly `{total}`, `{original}`, `{first}`, `{rest}` and `{later}`. Neither text holds a digit, and each is on one line and under 600 characters. Neither zero line holds the word `safe`, `covered`, `fine` or `savings` |
| C4 | `timingRejectionWords` | One entry for each of the twelve kinds of ticket 16 under its own name (`timingAmountZero` stands for `amountInvalid`), plus `unknownCost` and `saveFailed`, each non-empty and none holding a digit apart from `$0` in `timingAmountZero` |
| C5 | `timingTemplateRecord` | `kind` `timingTemplate`, `id` `timing-request`, `version` 1, `owner` `project owner`, `checked` `2026-11-25`, `status` `directoryEntry`, `tier` `entryOnly`, `withdrawn` false, `source` `{ kind: 'authored', statement }` with the statement written under Content register, and neither a key `links` nor a key `primarySource`. The statement holds the words `Written by the site owner` and no `https` |
| C6 | `validateRegister()`, then a planted copy of the record with one fault at a time | `[]` for the shipped register. A blank role label, `roles: []`, a blank `wording.split` and a blank `source.statement`: one `emptyText` each. `tier: 'maintainedGuide'` with the status `directoryEntry`: one `tierStatusMismatch`. `id: 'Timing_Request'`: `badId`. The record twice: `duplicateId`. No planted copy gives `primarySourceMissing`, `badUrl`, `linkMissing` or `duplicateLinkId` |
| C7 | `timingTemplate('2026-12-25')` and `('2026-12-26')`, a planted withdrawn copy at both dates, and a register with no such record | The first is `ready` with `warning` null. The second is `ready` with `warning` `The suggested words on this page were last checked on November 25 2026. That is more than 30 days ago. Read them again before you use them.`, and `roles` and `wording` deep-equal to those of the first. In both `head.checkedLine` is `Suggested words written by the site owner. Last checked November 25 2026.` and `sourceNote` is the record's statement. The planted copy gives the withdrawn view with `withdrawnTimingNotice` at both dates (withdrawn wins over stale) and a view with no key `roles`. The empty register gives null |
| C8 | `staleTimingWarning`, `withdrawnTimingNotice` and `authoredCheckedLine` | `findBannedPhrases` finds none in any of them. None holds a digit but the `30` of `staleTimingWarning` |
| C9 | `timingRequestSheet` built with the ready view of `timingTemplate('2026-12-26')` and with that of `timingTemplate('2026-12-02')` | With the stale view the first block of the `payment` section is a paragraph holding `staleTimingWarning` with the date filled. With the fresh view there is no such block, and the section starts with the `fields` block |
| C10 | `isStale('2026-11-25', '2026-12-25')`, `('2026-11-25', '2026-12-26')`, `('2026-02-30', '2026-12-02')`, `('2026-11-25', '2026-11-20')` | false, true, true, false |
| C11 | `linkOf` for the record `california` with its primary source id, and with `nope` | The link with that id. The second throws `california: link nope is not in the record` |
| C12 | `sourceIndexOf` for each route record of the register | The list holds every link once, the link whose id is `primarySource` first and the rest in written order |
| LN1 | `returnLineNumbers(toReturnValues(danaExampleSession))` | `timing` is `[]` and `next` is 13. The row reads those two fields only |
| LN2 | `returnLineNumbers` on `toReturnValues(danaAsked37Session)` after `markPaid` on `c4` for 2026-12-05 | The cost lines are 9 to 12, `timing` is `[13]` and `next` is 14, read as those two fields only |
| LN3 | `returnLineNumbers` on a values object with `timingRequests` absent, and on one with `timingRequests` `[]` | The same `timing` and `next` for both: `timing` is `[]` and `next` is 13 for Dana's four cost lines, read as those two fields only |

### Wording and branches (rows H)

| Row | Input or state | Expected outcome |
|---|---|---|
| H1 | `defaultRequestWording` with the wording of the record `timing-request`, for the original 6,000 on 2026-12-05 and split $37 | `Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $23 on Sat Dec 5, 2026 and the remaining $37 on Tue Dec 15, 2026? The total stays the same. Thank you.` |
| H2 | The same original and split $20 | `Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay $40 on Sat Dec 5, 2026 and the remaining $20 on Tue Dec 15, 2026? The total stays the same. Thank you.` |
| H3 | The same original and move all | `Hello. I am asking about the $60 I planned to pay on Sat Dec 5, 2026. Could I pay all of it on Tue Dec 15, 2026 instead? The total stays the same. Thank you.` |
| H4 | H1 to H3 and an empty list | None of the three texts is found by `findBannedPhrases`. The empty list gives `''` |
| H5 | `requestBranches(danaAsked37Session, 'c4', split $37)` | `original` is the E1 line, `proposed` is the E1 $0 line, `zeroLine` is `zeroIfAgreed` |
| H6 | Same session, proposed split $20 | `proposed` is `End of plan, Day 14, Mon Dec 14: −$17 short. First short day: Day 13, Sun Dec 13, −$7 short.` `zeroLine` null |
| H7 | Same session, proposed move all | `proposed` is the E7 line, `zeroLine` null |
| H8 | Same session, proposed one installment of 6,000 on 2026-12-10 | `proposed` is the E8 line, `zeroLine` null |
| H9 | Dana set to 21 days with `setPlan`, `danaAsked37Session`'s request | `original` and `proposed` are the two E9 lines. `zeroLine` null |
| H10 | Dana's snapshot set with `setSnapshot` to cash `unknown`, card $38 available, with the request of H5 | Both texts are the E10 line. `zeroLine` null |
| H11 | `danaAsked37Session` with the Phone cost of E11 added by `addCost` | `original` is `End of plan, Day 14, Mon Dec 14: −$37 short (does not include: Phone, amount not known). First short day: Day 11, Fri Dec 11, −$7 short (does not include: Phone, amount not known).` `proposed` is the E11 line. `zeroLine` is `zeroIfAgreed` |
| H12 | `requestBranches(danaAgreed37Session, 'c4', split $37)` and `(danaPartAgreed20Session, 'c4', split $37)` | The first: `zeroLine` is `zeroInEffect`. The second: `zeroLine` null, because the end of plan figure of what is in effect is −$17 |
| H13 | A session with no plan, a session with no snapshot, and cost id `c99` | null in each case |
| H14 | The session of H5 is deep-frozen before the call | The call returns and the session is unchanged. A second call returns equal values |
| H15 | Every value of `timingStatusWords` and `timingAnswerWords` | `findBannedPhrases` finds none |
| H16 | `requestBranches(danaAsked37Session, 'c4', split $37)` | `originalDates` is `End of plan, Mon Dec 14, 2026: −$37 short. First short day: Fri Dec 11, 2026, −$7 short.` and `proposedDates` is `End of plan, Mon Dec 14, 2026: $0. First short day: none inside this plan.` Neither holds `Day` followed by a digit. `original` and `proposed` are the E1 lines of H5, so the existing text of the week sheet is the same as before |

### The request sheet (rows R)

`FOOTER` is `{ siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }`. `TEMPLATE` is the ready view of `timingTemplate('2026-12-02')`.

| Row | Input or state | Expected outcome |
|---|---|---|
| R1 | `timingRequestSheet(danaAsked37Session, 'c4', { role: 'family', wording: null }, TEMPLATE, FOOTER)` | `kind` `timingRequest`, `title` `My request`, `fictional` true, `pages` null, the footer as given. The section ids in order are `payment`, `wording`, `changes`, `answer`, with no section `plan`, and each has `boxed` false and `copyByHand` false |
| R2 | The `payment` section of R1 | One `fields` block with null heading and rows `Who I am asking` = text `A family member`, `Original` = `$60 on Sat Dec 5, 2026`, `What I am asking for` = `$23 on Sat Dec 5, 2026; $37 on Tue Dec 15, 2026`, `Status` = tag `PENDING`, `In effect now` = `$60 on Sat Dec 5, 2026 (not paid)`, all hints null. Then the paragraph `The total stays the same. Money moved to a later day is still owed.` |
| R3 | The `wording` section of R1, and with the wording `'Line one\r\n\n  Line two  \nLine three'` | The first: one paragraph, the H1 text. The second: three paragraphs `Line one`, `Line two`, `Line three`. With the wording `''` or only spaces: one `writeIn` block labelled `My words` with 4 lines |
| R4 | The `changes` section of R1 | A `fields` block with rows `If nothing changes` = `End of plan, Mon Dec 14, 2026: −$37 short. First short day: Fri Dec 11, 2026, −$7 short.` and `If this is agreed in full` = `End of plan, Mon Dec 14, 2026: $0. First short day: none inside this plan.`, then the paragraph `zeroIfAgreed` |
| R5 | The `changes` section for `danaAgreed37Session`, and for `danaRefused37Session`, and for `danaMovedAllSession` | `zeroInEffect` for the first. `zeroIfAgreed` for the second. No paragraph for the third (its end of plan figure is $23) |
| R6 | The `answer` section | A `checklist` of `They agreed to what I asked`, `They agreed to part of it`, `They said no`, `No answer yet`; a `writeIn` labelled `What was agreed, in my words` of 2 lines; the paragraph `Nothing changes until someone agrees. To update the plan, record the answer on the website.` |
| R7 | The role null | The `Who I am asking` cell is `{ kind: 'blank' }` |
| R8 | `danaExampleSession` and cost `c4` (no request), cost `c99`, and a session with no plan | null in each case |
| R9 | `danaPartAgreed20Session` | `Status` tag `AGREED IN PART`. `What I am asking for` is still the split $37 text. `In effect now` is `$40 on Sat Dec 5, 2026 (not paid); $20 on Tue Dec 15, 2026 (not paid)` |
| R10 | `danaAgreed37Session` after `markPaid` on `c4` for 2026-12-05 | `In effect now` is `$23 on Sat Dec 5, 2026 (paid); $37 on Tue Dec 15, 2026 (not paid)` |
| R11 | `toPlainText` of the R1 sheet | `''` |
| R12 | Every text, label and tag of the sheets of R1, R5, R9 and R10 | `findBannedPhrases` finds none, and no text holds the word `safe` |
| R13 | Every text of the sheets of R1, R5, R9 and R10, and the `title` and the footer | No text matches `Day` followed by a space and a digit, no section has the id `plan`, and the sheet holds no `Day 1` line, so printing it fixes no plan date |

### The week sheet (rows W)

`FIVE` is the five default sections of ticket 23. `WITH` is `FIVE` plus `requests`.

| Row | Input or state | Expected outcome |
|---|---|---|
| W1 | `weekSheet(danaAsked37Session, { sections: ['requests'], applicationFacts: [] }, FOOTER)` | The section ids are `plan`, `requests`. `requests` has heading `Requests` and one `fields` block with the heading `Family contribution` and the rows, in order: `Original` `$60 on Day 5, Sat Dec 5`; `Proposed` `$23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026`; `In effect` `$60 on Day 5, Sat Dec 5 (not paid)`; `Status` tag `PENDING`; `If nothing changes` and `If this is agreed in full` with the E1 lines. Then the paragraph `zeroIfAgreed`, then `A request changes nothing until someone agrees. Money moved to a later day is still owed.` |
| W2 | `danaDrafted20Session` | Same block with `Proposed` the split $20 text, tag `DRAFTED`, `If this is agreed in full` the H6 line, no zero paragraph |
| W3 | `danaRefused37Session` | Rows `Original`, `Proposed`, `In effect`, `Status` (tag `REFUSED`) only. Then the paragraph `The original terms stay in effect.` and the closing paragraph. `danaNoAnswer37Session` is the same with tag `NO ANSWER` |
| W4 | `danaAgreed37Session` | Rows `Original`, `Proposed`, `In effect` = `$23 on Day 5, Sat Dec 5 (not paid); $37 on Tue Dec 15, 2026 (not paid)`, `Status` tag `AGREED IN FULL`. Then the paragraph `zeroInEffect` and the closing paragraph |
| W5 | `danaPartAgreed20Session` | The rows of W4 with the row `Agreed` = `$40 on Day 5, Sat Dec 5; $20 on Tue Dec 15, 2026` before `In effect`, and `Status` tag `AGREED IN PART`. No zero paragraph |
| W6 | `weekSheet(danaAsked37Session, ...)` with all of `balances`, `costs`, `firstGap`, `requests`, `returnBlock`, `handwriting`, and again with `applicationSummary` added | The section ids are `plan`, `balances`, `costs`, `firstGap`, `requests`, `returnBlock`, `handwriting`, and then `plan`, `balances`, `costs`, `firstGap`, `requests`, `applicationSummary`, `returnBlock`, `handwriting` |
| W7 | `danaExampleSession` with `WITH` and with `FIVE` | The two models are deep-equal and have no `requests` section |
| W8 | `returnLines(danaAsked37Session)` | After line 12 `Family contribution` come `{ number: '13', label: 'Request for line 12, Family contribution', value: 'Status: [PENDING]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)' }`, then `Source versions` and `Check`. Lines 1 to 12 equal what they are for `danaExampleSession` |
| W9 | `danaAgreed37Session`, then `replaceSnapshot` on 2026-12-07 with cash $32 and card $38 available, then `markPaid` for `c1` and `c2` on 2026-12-07, for `c3` on 2026-12-01 and for `c4` on 2026-12-05 | The cost lines are 9 Food, 10 Bus, 11 Family contribution, and line 12 is `Request for line 11, Family contribution` with the value `Status: [AGREED IN FULL]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $23 on Day 5, Sat Dec 5 (paid); $37 on Tue Dec 15, 2026 (not paid)` |
| W10 | `toPlainText` of the W8 sheet with `returnBlock` | The line `13. Request for line 12, Family contribution: Status: [PENDING]; Proposed: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026; In effect: $60 on Day 5, Sat Dec 5 (not paid)` is in the text, before `Source versions` |
| W11 | `checkLine(danaAgreed37Session)` and `weekSheetFigures(danaAgreed37Session)` | `End of plan, Day 14, Mon Dec 14: $0. First short day: none inside this plan.` The figures are the money picture's: usable total $178, end `$0` |
| W12 | The `firstGap` section of `danaAgreed37Session` | A block headed `Owed after the plan ends` with the row `Family contribution` = `$37 on Tue Dec 15, 2026` |
| W13 | `hasRequest` for `danaExampleSession`, `danaAsked37Session` and `reneeDraftedSession` | false, true, true |
| W14 | `weekSheet(reneeDraftedSession, { sections: ['requests'], applicationFacts: [] }, FOOTER)` | The section ids are `plan`, `requests`. The `requests` section holds no timing block and no `weekClosing` paragraph (ticket 19 adds the card bill blocks) |

### The request form (rows F and Q)

`session` is `danaExampleSession` and the original is 6,000 on 2026-12-05. `later12` is `{ kind: 'other', date: '2026-12-15' }`. A money draft is written `{ text, choice: 'typed' }`.

| Row | Input or state | Expected outcome |
|---|---|---|
| F1 | `requestState` for `c4` of `danaExampleSession`, and of `danaAsked37Session` | `form` with `original` `{ on: '2026-12-05', cents: 6000 }` for both |
| F2 | `requestState` for `c3` (everyday), `c99`, a once cost of kind `courtOrdered`, and one of kind `uncertain` | null in each case |
| F3 | `requestState` for a daily voluntary cost `Lunch` ($6, from 2026-12-01 to plan end, added with `addCost`), for a once voluntary cost with amount `unknown`, with amount known 0, and with the day unknown | `refused` with the rejections `timingCostDaily`, `timingAmountUnknown`, `amountInvalid` on `amount`, and `timingDateUnknown` |
| F4 | `requestCanShow` for subject cost `c4`; subject cost null; `c3`; `c99`; a session with no plan | true, false, false, false, false |
| F5 | `draftOfSession(danaExampleSession, 'c4')` | `role` null, `terms` and `agreed` `emptyTerms()`, `wording` `{ edited: false, text: '' }`, `answer` `drafted` |
| F6 | `draftOfSession(danaAsked37Session, 'c4')` | `terms` is `{ shape: 'split', first: { text: '$23', choice: 'typed' }, later: later12 }`, `answer` `asked`, `agreed` `emptyTerms()` |
| F7 | `draftOfSession(danaMovedAllSession, 'c4')` and `(danaPartAgreed20Session, 'c4')` | The first: shape `moveAll`, a blank `first`, `later12`, answer `agreedInFull`. The second: terms of split $37 as in F6, `agreed` split with `first` `$40` and `later12`, answer `agreedInPart` |
| F8 | `startingDraft` with no slot; with a slot built for the same session object; with a slot built for another session object whose draft has role `friend` and an edited wording | The base draft; the slot's own draft (the same object); the base terms and answer of the session with role `friend` and the edited wording |
| F9 | `installmentsOf` for split with first `23` and later12; with first `40.50`; for `moveAll` with later12 | `[{ on: '2026-12-05', cents: 2300 }, { on: '2026-12-15', cents: 3700 }]`; `[{ 2026-12-05, 4050 }, { 2026-12-15, 1950 }]`; `[{ on: '2026-12-15', cents: 6000 }]` |
| F10 | `termsErrors` for `emptyTerms()`, for `proposed` and for `agreed` | One error: `req:shape` `Choose how I would pay.`; `req:agreed:shape` `Choose what they agreed to.` |
| F11 | `termsErrors` for split with a blank first and `later` `none` | `req:first` `Enter the part I can pay on the original day.`, then `req:later` `Choose the day.` |
| F12 | `termsErrors` for split with first `abc`, `-5`, `1.234` and `1000000`; and with first `0` and `60` | `parseMessage`'s words for the first four: `Enter an amount in dollars, such as 12 or 12.50.`, `Enter an amount of $0 or more.`, `Use no more than two digits after the point.`, `Enter an amount up to $999,999.99.`. For `0` and `60`: `Enter an amount above $0 and below the original amount.` Each is one error on `req:first`, and no message holds the typed text |
| F13 | `termsErrors` for split with first `59.99` and later12, and with first `0.01` and later12 | No error in either |
| F14 | `termsErrors` for later `{ other, '' }`, `{ other, '2026-02-30' }`, `{ other, '2026-12-05' }`, `{ day, '2026-12-04' }` | `Enter the date.`, `Enter a real date.`, `Choose a day after the original day.`, `Choose a day after the original day.` |
| F15 | `termsErrors` for `moveAll` with first typed `abc` and later12 | No error: the amount is not read for a full move |
| F16 | `wordingOf` not edited with split $37; not edited with null proposed; edited with `Mine`; edited with `''`, each with `suggested` the wording of the ready view | The H1 text; `''`; `Mine`; `''` |
| F17 | `requestErrors` in `print` mode for `draftOfSession(danaExampleSession, 'c4')`; and in `save` mode | Print: `req:role` `Choose who I am asking.`, then `req:shape` `Choose how I would pay.`. Save: `req:shape` only |
| F18 | `print` mode, role `family`, valid split $37 terms, wording edited and `'   '`. Then the same draft with the wording not edited and the answer `agreedInPart` with `emptyTerms()` for `agreed` | The first gives one error, `req:wording` `Write what I want to say, or use the suggested wording again.` The second gives one error, `req:agreed:shape` `Choose what they agreed to.` |
| F19 | `termsErrors` for agreed split with a blank first | `req:agreed:first` `Enter the part they agreed to on the original day.` |
| F20 | `submitRequest(print)` for role `family`, split first `23`, later12, wording not edited, answer `drafted`, on `danaExampleSession` | ok. `commands` is one `addTimingRequest` for `c4` with split $37. The session holds the request with status `drafted`, `proposed` split $37 and `agreedInPart` null |
| F21 | The same draft with answer `asked`; with answer `agreedInFull`; with answer `refused` | Commands `[add, setTimingStatus asked]`, `[add, setTimingStatus agreedInFull]`, `[add, setTimingStatus refused]`. For `agreedInFull`, `toForecastInput` holds split $37 and the forecast gives Day 7 $70, Day 14 $0 (E3). For `refused` the forecast gives E4 |
| F22 | `danaAsked37Session`, answer `agreedInPart`, `agreed` split with first `40` and later12, terms unchanged | One command, `setTimingAgreedInPart` with split $20. The request keeps `proposed` split $37. The forecast gives E2. Sending the same draft again gives no command and the same session |
| F23 | `danaAgreed37Session`, answer `refused`, terms changed to split first `30`; and the same draft with answer `agreedInPart` and a valid `agreed` | `[setTimingStatus refused, editTimingRequest split 3000 and 3000]`; and `[setTimingStatus drafted, editTimingRequest split 3000 and 3000, setTimingAgreedInPart]`. Both are ok |
| F24 | `danaAgreed37Session` with the draft of its own session, so the answer is `agreedInFull`; `removeRequest(danaAgreed37Session, 'c4')`; `removeRequest(danaExampleSession, 'c4')` | `termsLocked` is true, the terms are not checked, and the draft sends no command; one `removeTimingRequest`, after which `timingRequests` is empty and the forecast is E1's; no command and the same session object |
| F25 | Every message returned by rows F10 to F19, Q1 and Q2, and every value of `timingRejectionWords` | `findBannedPhrases` finds none |
| F26 | `termsErrors` for split with the first amount typed as `731.19x`, and the label of the cost `SEED-LABEL-KQ7` in the session | No message holds `731.19`, `x` as a typed fragment or `SEED-LABEL-KQ7` |
| Q1 | `rejectionMessage` for each of the twelve kinds of ticket 16, for `amountInvalid` on `amount`, for `dateInvalid` and for `labelEmpty` | The line of `timingRejectionWords` under the kind's own name, with `timingAmountZero` for `amountInvalid`, `Enter a real date.` for `dateInvalid` and `saveFailed` for `labelEmpty`. Each of the twelve is written as a literal in the test |
| Q2 | `requestRejectionError` for origin `terms` with `timingInstallmentShape`, `timingLaterNotAfter`, `timingTotalMismatch`, `dateInvalid`, `amountInvalid`, `timingRequestAgreed` | Fields `req:shape`, `req:later`, `req:later`, `req:later`, `req:first`, `req:answer` |
| Q3 | The same for origin `agreed`, and `timingAgreedMissing` for origin `status` | Fields `req:agreed:shape`, `req:agreed:later`, `req:agreed:later`, `req:agreed:later`, `req:agreed:first`, `req:answer`; and `req:answer` for the status rejection |

### Holder, money picture, entry, preview and shared parts (rows V, RM, L, B, CW, DW, TA, SO)

| Row | Input or state | Expected outcome |
|---|---|---|
| V1 | `createRequestHolder().read('c4')` | null |
| V2 | `write('c4', a)` then `write('c5', b)`, then reads | `read('c4')` is `a` and `read('c5')` is `b`. Writing `c5` again changes only `c5` |
| V3 | `drop()` after two writes | Both reads are null |
| V4 | `holds()` of a new holder; after `write('c4', a)`; after `drop()` | false; true; false |
| RM1 | `moneyPicture(danaExampleSession)` | `requests` is `[{ costId: 'c4', label: 'Family contribution', tag: null }]`, `courtNote` false, `requestZero` null, `foodHelp` false |
| RM2 | `danaAsked37Session`, `danaDrafted20Session` | `tag` `[PENDING]`, `[DRAFTED]`. Every figure and line of ticket 10's rows is as for the example |
| RM3 | `danaAgreed37Session` | `tag` `[AGREED IN FULL]`, `requestZero` is `zeroInEffect`, `end.money.figure` `$0`, `noShortLine` `No short day in this plan for the costs listed.`, `owedLater` `['Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.']`, `fictionalNote` null |
| RM4 | `danaAgreed20Session` | `tag` `[AGREED IN FULL]`, `requestZero` null, `end.money.figure` `−$17 short`, first short `Day 13, Sun Dec 13` at `−$7 short` |
| RM5 | `danaRefused37Session`, `danaNoAnswer37Session`, `danaAsked37Session` | `foodHelp` true, true, false. The end figure is `−$37 short` for all three |
| RM6 | `moneyPicture(reneeExampleSession)` | `requests` is `[]`, `courtNote` false |
| RM7 | `danaExampleSession` with a once cost `Fine` of kind `courtOrdered`, $60 on Day 5, cash only, added | `requests` holds only `c4`, `courtNote` true |
| RM8 | A session whose only listed cost is that `Fine` | `requests` is `[]` and `courtNote` true, so `money.tsx` shows no section |
| RM9 | The rows M1 to M16 that are already in the file | They pass with no change |
| RM10 | The PDF of Dana's money picture (`danaExampleSession`, then `danaAsked37Session`) written with Chromium's `page.pdf` on Letter | 3 pages for each, as before: the section `Ask to move or split a payment` and its buttons are hidden in print. WebKit skips the row |
| L1 | `lockedByRequest(danaAsked37Session)` and `(danaExampleSession)` | A map holding `c4` with the value `'timing'`; an empty map |
| L2 | `submitEntry(toEntryDraft(danaAsked37Session, '2026-12-01'), danaAsked37Session)` | ok. `commands` is empty and `session` is the same object |
| L3 | The same draft with the label of `c4` changed to `Family help` | ok. `commands` is one `editCost` for `c4`. The session still holds the request and the label is `Family help` |
| L4 | The same draft with the amount of `c4` changed to `70`, and with the cost removed from the draft | Not ok. One error each, on `c:c4:label`, with the message `This cost has a request. Remove the request first to change its amount, day or kind.` The session is the same object |
| L5 | The same draft with the label of `c4` cleared to `''` | Not ok. One error on `c:c4:label`: `Write what this cost is.` The request guard fires only for a change of amount, day or kind, so a label-only edit meets the label check. The session is the same object |
| B1 | `buildSheet({ kind: 'timingRequest', ref: 'c4' }, danaAsked37Session)` | A sheet of kind `timingRequest` with the R1 section ids. `sheetCanShow` is true, and false for `danaExampleSession` |
| B2 | `buildSheet` with `ref` null, with `ref` `c9`, and with the kind `timingRequest` on `danaExampleSession` | Each throws `this sheet cannot be built` |
| B3 | `buildSheet` with `held` `{ requestRole: 'friend', requestWording: 'My words here' }` | The `Who I am asking` text is `A friend` and the `wording` section holds the paragraph `My words here` |
| B4 | A session with requests on `c4` and on a second voluntary cost `c5` (`Help`, 3,000 once on 2026-12-06, split `[1500 on 12-06, 1500 on 12-16]`), built for `c4`, then `c5`, then `c4` | Each sheet shows its own original (`$60 on Sat Dec 5, 2026`, then `$30 on Sun Dec 6, 2026`). The answer never depends on which was built last |
| B5 | `copyCanShow` for the kind `timingRequest` | false |
| B6 | `buildSheet` for the request sheet of `danaAsked37Session`, and for a week sheet of the same session with `requests` ticked | The request sheet's footer `versions` is `[{ id: 'timing-request', version: 1 }]`. The week sheet's footer `versions` is `[]`, because the week sheet prints no word of the record |
| CW1 | `holdsWork(emptySession, null)`, `holdsWork(emptySession, null, true)` and `holdsWork(danaExampleSession, null, false)` | false, true, true. The existing rows K1 to K3 pass unchanged |
| CW2 | `holdsWork(emptySession, null, createRequestHolder().holds())` before and after a `write` | false, then true |
| DW1 | `dropWork({ entry, request })` with a slot written in each holder | One call empties both: `entry.read()` is null, `request.read('c4')` is null and `request.holds()` is false |
| DW2 | `leaveHandlers({ dispatch, dropEntryDraft: drop, openStart })` with `drop` a function that calls `dropWork` on two written holders, and `clearWork(accept, drop)` and `clearWork(reject, drop)` | `leave()` and a persisted `show` empty both holders, a `show` that is not persisted empties neither. `clearWork` with an accepted dispatch empties both and with a rejected one leaves both |
| TA1 | `capText('abc', 600, 12)` | `abc` |
| TA2 | `capText` of 13 lines `l1` to `l13` joined by `\n`, with 12 as the line limit; and of 12 lines followed by a line break | The first 12 lines joined by `\n`: the thirteenth is gone with its break. The second gives the 12 lines with no final break, so pressing Enter on line 12 does nothing |
| TA3 | `capText` of 700 characters on one line, and of `'a\r\nb\rc'` | The first 600 characters; `a\nb\nc` |
| TA4 | `capText` of 12 lines of 49 characters, then of 12 lines of 50 characters | The first is returned whole (599 characters). The second is cut to 600 characters, so its last line is 39 characters long |
| SO1 | `sectionOptionsFor(danaExampleSession)` | The values `balances`, `costs`, `firstGap`, `returnBlock`, `handwriting`, `applicationSummary` appear in that order, and no entry has the value `requests` |
| SO2 | `sectionOptionsFor(danaAsked37Session)` | The same six values with `{ value: 'requests', label: 'Requests and their terms' }` directly after `firstGap` and before `returnBlock` (entries that later tickets add after `applicationSummary` or last are not asserted) |
| SO3 | `startSectionsFor(danaExampleSession)` and `(danaAsked37Session)` | `['balances', 'costs', 'firstGap', 'returnBlock', 'handwriting']` and the same with `'requests'` added |
| SO4 | `sectionOptionsFor(reneeDraftedSession)` | The `requests` entry is present (a card bill request counts) |
| SO5 | `START_SECTIONS`, and the first six entries of `SECTION_OPTIONS` | Deep-equal to the values `week-sheet.tsx` held before the move |

### Navigation, keyboard, journeys (rows N, K, J, Y, P, A, Z, X)

All browser rows run in `e2e/timing-journey.spec.ts` at 360 by 740 under the privacy guard and the accessibility fixture, with the clock fixed at `2026-12-01T12:00:00` and `window.print` stubbed to count calls, as the `week-sheet` suite does. "Open Dana" is Start, `Try a fictional example`, `Load Dana's example`, which shows the money picture. Every test of the file calls `a11y.check` with the label of its A row where it has one, and `a11y.notApplicable` with the reason `checked by A1 to A7` where it has none, because the fixture fails a test that calls neither.

| Row | Input or state | Expected outcome |
|---|---|---|
| J1 | Open Dana. Press `Prepare a request for Family contribution`. Choose `A family member` and `Pay part now and the rest on a later day`, type `23` in `Part I can pay on the original day`, choose `A date after the plan ends` in `Day I can pay the rest` and fill `Date I can pay` with `2026-12-15`. Press `Print my request`. Press `Print this sheet`. Press browser Back. Choose `I asked and have no answer yet`, press `Save without printing`. Press `Back to my money picture`, then `Open my request for Family contribution`, choose `They agreed to what I asked`, press `Save without printing`, then `Back to my money picture` | The request screen has focus on its `h1`, the title `Prepare my request - <name>`, and the line `Original: $60 due Day 5, Sat Dec 5. This is a household payment I choose to make.` With the terms valid: `I am asking to pay: $23 on Day 5, Sat Dec 5; $37 on Tue Dec 15, 2026.`, the two branch lines of E1, the zero line `zeroIfAgreed`, and the wording box holding the H1 text. The preview has the title `Sheet preview - <name>`, the `h1` `My request` with focus, the tag `[DRAFTED]`, `print` was called once and the line `If nothing printed, your work is still here.` shows. Back: the role, the amount and the answer `I have not asked yet` are still there with `Status: [DRAFTED]`. After the first save: `Saved.` and `Status: [PENDING]`, and the money picture's row reads `[PENDING]` with the figures of E1. After the second save: Day 7 `$70`, `Money left at the end of Day 14, Mon Dec 14` `$0`, `No short day in this plan for the costs listed.`, `Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.`, the tag `[AGREED IN FULL]`, the line `zeroInEffect`, and no `Fictional example` note. The address is the origin and `history.state` has only the three keys |
| J2 | Open Dana, type and save split $37 as asked as in J1. Choose `They agreed to part of it`, `They agreed to part now and the rest on a later day`, type `40` in `Part they agreed to on the original day`, choose `A date after the plan ends` in `Day they agreed to for the rest` and fill `Date they agreed to` with `2026-12-15`. Save. Back to the money picture | The E2 figures: Day 7 `$53`, end `−$17 short`, first short day `Day 13, Sun Dec 13` at `−$7 short`, `Family contribution: $20 on Tue Dec 15, 2026. Owed later, and not in the end figure.`, tag `[AGREED IN PART]`, no zero line. Press `Print my request`: the preview's `In effect now` reads `$40 on Sat Dec 5, 2026 (not paid); $20 on Tue Dec 15, 2026 (not paid)` and `What I am asking for` still reads the $37 split |
| J3 | Open Dana. Type split with `40` and `2026-12-15`, choose `They agreed to what I asked`, press `Save without printing` | One save creates the request as agreed. The money picture shows the E2 figures with the tag `[AGREED IN FULL]`, and `Status: [AGREED IN FULL]` shows on the request screen. The terms are shown as text with the line `These terms were agreed. Choose another answer to change them.`, and no shape, amount or day control |
| J4 | As J1 through the browser Back, then choose `They said no` | The heading `A refusal keeps my work`, the line `The original terms stay in place and my work is kept. Help is not guaranteed.` and the button `Open food help` show before saving. After Save, the money picture shows the E4 figures (`$33`, `−$37 short`, `Day 11, Fri Dec 11` at `−$7 short`), the tag `[REFUSED]` and `Open food help`. Pressing it opens `Choose my assistance route`. Going Back to the request screen shows the role, the `$23` and the wording as typed |
| J5 | As J4 with `I have stopped waiting for an answer` | The heading `No answer keeps my work`, the tag `[NO ANSWER]`, the E4 figures, and `Open food help` |
| J6 | Open Dana, choose split `23`, `2026-12-15`, then change the shape to `Pay all of it on a later day` | The amount box is gone and its value and error are cleared. The later day keeps its date, so `I am asking to pay: $60 on Tue Dec 15, 2026.` shows. The branch row reads `End of plan, Day 14, Mon Dec 14: $23. First short day: none inside this plan.` and no zero line shows (E7) |
| J7 | Open Dana, choose move all, `2026-12-15`, answer `They agreed to what I asked`, Save | The money picture shows Day 14 `$23`, `Family contribution: $60 on Tue Dec 15, 2026. Owed later, and not in the end figure.`, no zero line, and the day table's Day 5 reads `$113` |
| J8 | Open Dana, choose move all and `Day 10, Thu Dec 10` from the list | The branch row reads the E8 line. The days offered in `Day I can pay all of it` are Day 6 to Day 14 and the date option: no Day 1 to 5 |
| J9 | Open Dana. Press Print with nothing chosen. Then choose a role and `Pay part now and the rest on a later day`, leave the amount blank and press Print. Then type `60` and choose no day, and press Print. | First: the summary `2 things to fix. Nothing was saved yet.`, `Choose who I am asking.` beside the role, `Choose how I would pay.` beside the shape, `aria-invalid` and `role="radiogroup"` on both groups, focus on the first radio of the role. Second: `Enter the part I can pay on the original day.` and `Choose the day.`, focus on the amount. Third: `Enter an amount above $0 and below the original amount.` and `Choose the day.`. Nothing was saved: Back to the money picture shows no tag, and a field's error goes when its field changes |
| J10 | Open Dana, then Enter money and costs, add a cost `Lunch`, 6, `Every day`, Day 1 to `Through plan end`, `Cash only`, `Household payment I choose to make`, and Review. Press `Prepare a request for Lunch` | The screen shows the `h1`, `Lunch`, and `This cost repeats every day, so it cannot be moved or split here. Its dates and amount stay as they are.`, the buttons `Change my money and costs` and `Back to my money picture`, and no radio group, text box or select. The cost is unchanged in the entry screen |
| J11 | Open Dana, Enter, add a cost `Fine`, 60, `One day`, Day 5, `Cash only`, `Court-ordered payment`, and Review | The money picture's section lists `Family contribution` with its button, shows the line `A court-ordered payment, or one I am not sure about, keeps its date and amount. A request here does not change it.`, and has no button for `Fine`. A `Fine` with kind `Not sure` behaves the same |
| J12 | Open Dana, save split $37 as in J1, then press `Print this sheet` with the print call throwing | The line `If nothing printed, your work is still here.` shows, the request is kept, and Back to the request screen shows `Status: [DRAFTED]` (E6) |
| J13 | Open Dana, save split $37, press `Change my money and costs` | The closed row `Family contribution` shows the line `This cost has a request, so its amount, day and kind stay as they are. To change them, remove the request first.`, the buttons `Change Family contribution` and `Open my request for Family contribution`, and no `Remove Family contribution`. Open the row with Change: the `What it is` box, the line, `Open my request for Family contribution`, `Can be paid by` and `Close this cost` show, and no `Amount`, `When`, `Day` or `What kind of cost` control. Pressing `Open my request for Family contribution` opens the request screen. After `Remove this request` and Back, the row shows `Remove Family contribution` and all its fields again |
| J14 | Open Dana, save split $37 as asked, open `My week sheet` | The list holds, in order, `Balances and plan dates`, `Costs and the day-by-day table`, `First gap and payment restrictions`, `Requests and their terms` (ticked), `Return values, to continue on the website` and `Handwriting space`, with the boxes of later tickets after them. With the box ticked, the preview shows the section `Requests` with the rows of W1, the return block has the line `13` of W8, and the plan dates are fixed after `Print this sheet` as for any filled sheet. With no request the list has no `Requests and their terms` box |
| J15 | Open Dana and Start; press `Start food assistance` | E5: the chooser `Choose my assistance route` opens next, `history.state.screen` is `routes`, no heading `Prepare my request` is shown, and no field was typed |
| J16 | The controls of the request screen in the state of K2 | Every `input` of type text, date or `textarea` has `autocomplete="off"` and `spellcheck="false"`. The accessible names of every radio, text box, select and text area are exactly the list K2 gives. None asks for a name, an address, a phone number, an account or a card number |
| J17 | The request screen with the cost's label `SEED-LABEL-KQ7` typed earlier | The label appears only in the page text, never in `document.title`, `history.state` or the address |
| J18 | The preview of a request: `Back to my request` | It opens the request screen with the same cost. `Back to start` still opens Start |
| J19 | The request screen at 360px with 200 percent text | No sideways scroll and every control at least 44 by 44 CSS pixels, from the accessibility fixture |
| J20 | Open Dana, type split $37 with the role and an edited wording, press `Use the suggested wording again`. Then save the request and press `Remove this request` | After the first press the wording box holds the suggested text again, the line `This is my own wording...` and the button are gone, and focus is on the wording box. After the removal the output reads `The request was removed. The original terms are in place.`, the terms and the answer are blank and `I have not asked yet` is chosen, the role stays, and focus is on the first radio of `Who I am asking` |
| J21 | Open Dana, choose `They agreed to part of it`, press `Save without printing` with nothing else chosen. Then change the answer to `They said no`, then back to `They agreed to part of it` | The first press shows `Choose how I would pay.` beside the shape group and `Choose what they agreed to.` beside the agreed shape group, with focus on the first radio of the first group with an error. Changing the answer clears the `req:agreed:` errors, so after choosing `They agreed to part of it` again no agreed error shows. The error of the proposed shape stays until that group changes |
| J22 | Open Dana, save split $37, press `Print my request`, press `Print this sheet`, press `Back to my request`, `Back to my money picture` and `Change my money and costs` | The print was called once. The entry screen does not show `These dates are fixed because a sheet was printed with them.` and Day 1 can still be changed. The sheet printed no day number, so nothing was fixed. Printing the week sheet afterwards still fixes the dates, as before |
| J23 | Open Dana, open the request. Fill `My request, in my own words` with 13 lines of `line`, then with 700 letters on one line | After the first fill the box holds 12 lines. After the second it holds 600 characters. No message, no error and no summary shows, focus stays in the box, and `This is my own wording...` shows. After `Print my request` with the role and the terms chosen, the sheet's `wording` section holds one paragraph for each non-empty line |
| J24 | This test sets its own clock to `2026-12-26T12:00:00`. Open Dana and press `Prepare a request for Family contribution` | The line `The suggested words on this page were last checked on November 25 2026. That is more than 30 days ago. Read them again before you use them.` shows once, in bold, directly under the `h1`. The form, the suggested wording and `Print my request` are all still there. `a11y.check('request/stale')` passes |
| K1 | Open Dana, open the request, nothing chosen. Press Tab through the whole screen with the heading focused | Every stop has a ring and the stops are exactly: `A family member`, `Pay part now and the rest on a later day`, `My request, in my own words`, `Print my request`, `I have not asked yet`, `Save without printing`, `Back to my money picture`, `Clear my work`, `Blank sheet to print`, `About and limits`. A date box counts as one stop |
| K2 | The state: role chosen, split, `23`, `2026-12-15` typed as the later date, wording not edited, a request already saved, the answer `They agreed to part of it`, the agreed split, `40`, `2026-12-15` typed. Tab through | The stops are exactly: `A family member`, `Pay part now and the rest on a later day`, `Amount in dollars`, `Day I can pay the rest`, `Date I can pay`, `My request, in my own words`, `Print my request`, `They agreed to part of it`, `They agreed to part now and the rest on a later day`, `Amount in dollars`, `Day they agreed to for the rest`, `Date they agreed to`, `Save without printing`, `Remove this request`, `Back to my money picture`, `Clear my work`, `Blank sheet to print`, `About and limits` |
| N1 | Open Dana, add a cost `Help`, 30, `One day`, Day 6, `Cash only`, `Household payment I choose to make`, Review. Press `Prepare a request for Family contribution`, then `Back to my money picture`, then `Prepare a request for Help`. Press browser Back twice | The picture lists both costs. The first request screen shows `Original: $60 due Day 5, Sat Dec 5.` The second shows `Original: $30 due Day 6, Sun Dec 6.` (2026-12-05 is a Saturday, so 2026-12-06 is a Sunday) After the two Backs the entry made for the first request screen is shown, and it shows the request of `Help`, the cost held now, and not Family contribution |
| N2 | N1, then press `Back to my money picture` and `Prepare a request for Family contribution` | The screen shows Family contribution again: the cost id held now changes with each navigation and never with history |
| N3 | `resolveEntry` of a state `{ app: true, screen: 'request', load }` with memory whose `subject.costId` is `c5`, a voluntary cost; and with `c3` (everyday); and with `c99` | `{ screen: 'request', replace: false }`, then `{ screen: 'start', replace: true }` twice. The state names no cost |
| Y1 | Open Dana, save split $37 with the role `A family member`, edit the wording to `SEED-WORDS-V2`, press `Clear my work` in the foot and accept. Then load Dana and open the request | Start shows with an empty session. On the new request screen no role is chosen and the wording box holds the suggested wording once the terms are typed: the request holder was dropped with the session |
| Y2 | The same state, then dispatch `pagehide` and a `pageshow` with `persisted` true | Start shows with an empty session. After loading Dana and opening the request, no role is chosen and the wording is the suggestion |
| P1 | Open Dana, type split $37 with the role `A family member`, choose `I asked and have no answer yet`, press `Print my request`, and write the PDF of the preview with Chromium's `page.pdf` on Letter. WebKit skips the row | `artifacts/timing-journey/request.pdf` has 1 page. The row asserts `toBeLessThanOrEqual(2)` and records the count as the annotation `pdf-pages`. The text holds the footer line `Versions: timing-request v1` and the fixed line `Self-prepared and user-reported` |
| P2 | The state of J14 with the `Requests` box ticked, written to `artifacts/timing-journey/week-sheet-with-request.pdf` | 5 pages. The row asserts `toBeLessThanOrEqual(5)` and records the count. Dana's example with no request stays at 4 pages, which the existing row asserts. If a count is above its cap the ticket stops and asks, and no text is cut |
| P3 | `request.pdf` of P1 written again with the longest allowed wording: 12 lines of 49 characters of words each (588 characters and 11 line breaks, 599 characters in all) | At most 2 pages. The count is recorded as the annotation `pdf-pages-long`. The limit of 600 characters and 12 lines makes 2 pages the cap for every wording |
| P4 | The preview of the request sheet of P1, and the week sheet preview of J14 with the `Requests` box ticked, each on screen at 360 by 740 and under print media at 816 by 1056 | No word inside a `td` or `th` of an element marked `data-sheet-section` is split across lines. The measure is the one of `measureSheet` in `e2e/review-fixes.spec.ts` (row R11), copied into `e2e/support/typed-request.ts` as `brokenWords(page: Page): Promise<string[]>` with the part about column widths left out. The expected list is empty |
| A1 | `a11y.check('request/empty')` on the request screen before anything is chosen | Zero violations, no sideways scroll, every control 44 by 44, reflow at 200 percent, 320px and 1280px |
| A2 | `a11y.check('request/error')` after J9's first Print, and on the refusal screen of J10 | The same |
| A3 | `a11y.check('request/filled')` in the state of K2 | The same |
| A4 | `a11y.check('picture/filled')` on the money picture with the section and an agreed request | The same |
| A5 | `a11y.check('sheet/filled')` on the request preview, and `a11y.check('sheet/after-print')` after Print | The same |
| A6 | `a11y.check('week-sheet/filled')` with the `Requests` box | The same |
| A7 | `a11y.check('enter/filled')` with the locked row open | The same |
| Z17 | The seeded journey with the steps of the Seeds section | The guard reports no request beyond same-origin static GETs, no storage write, the origin as the address, and no seed in `history.state`, the title or the console, after every step. The preview of the request and the money picture carry `SEED-WORDS-V2` and the amounts only in the page text |
| X1 | `vp run check` over `src`, with the static bans of ticket 02 | Passes. Nothing this ticket adds reads a clock, storage, the address or the console, builds a property name from a string, or holds the working name |
| X2 | The existing Enter browser rows that move focus to a field with an error (`enter-costs`, `enter-balances`) | They pass unchanged: `focusField` moved with its body unchanged |

## Left to later tickets

- Ticket 19 adds `'hardship'` to `CostLockKind`, the cost its card bill request names to `lockedByRequest`, its `LOCK_WORDS` entry and the choice of screen in `enter.tsx`. It maps `costHasHardshipRequest` in `entry-form.ts`, adds the card bill request to the return values (`returnLineNumbers` gains its line), appends the card bill blocks to the section `requests`, and states whether printing its own request sheet fixes Day 1.
- Tickets 19 and 20 reuse the `TextArea` that this ticket builds, as it is, and do not change it. Tickets 19, 20, 27 and 28 each add their holder to `WorkHolders` and one line to `dropWork`, and tickets 19 and 20 each add one optional field to `HeldInputs`. None of them adds a positional parameter to `buildSheet`.
- Ticket 22 adds the section `actionSummaries` after `requests` and the action lines after the request lines (from `returnLineNumbers(...).next`), and states its own page cap.
- Ticket 26 owns a past deferred installment at an update. Ticket 27 fills its re-entry form from `timingRequests` field by field and never parses the copy-by-hand text. 
- Ticket 30 owns the automated keyboard-only journey of the three core paths and the table of screens by states. This ticket's rows K1 and K2 walk the request screen in the plain state and with every control open.
- Ticket 29 proves the stale and withdrawn states of every kind of record. This ticket proves them for the timing template in rows C7, C9 and J24, and proves the withdrawn state at the unit level only.
- Ticket 24 measures the page counts of the combinations of added sections that no owner decision names, and reports them to the owner. No row of this ticket asserts one.

## Readings

| Reading | Default taken | Why it needed a choice |
|---|---|---|
| The recipient roles | `A family member`, `Someone I live with`, `A friend`, `Someone else`. The role is printed on the request sheet as `Who I am asking` and is not part of the wording | The PRD says only "a recipient role". No role asks for a name |
| The suggested wording | The two texts of the record `timing-request` (`wording.split` and `wording.move`). They name amounts and full dates, never `Day 5`, and say the total stays the same | A family member does not know the plan's day numbers |
| The bracket words | `[DRAFTED]`, `[PENDING]` for asked, `[AGREED IN FULL]`, `[AGREED IN PART]`, `[REFUSED]`, `[NO ANSWER]` | The spec's reading gives the status name in capitals, with `[PENDING]` for a request that is asked and has no answer. `DESIGN.md` names `[PENDING]`, `[REFUSED]` and `[NO ANSWER]` |
| The six answers and what each does | `I have not asked yet` is `drafted`. `I asked and have no answer yet` is `asked`. Printing never sets `asked`: the person says it | A prepared request differs from one made. Without a choice for "not asked yet", a saved request could only be read as asked |
| One typed amount for a split | The person types the part paid on the original day. The later part is the original less that part, shown and never typed. The part must be above $0 and below the original amount | The installments must total the original. Deriving the second removes the one error the person cannot understand, and matches the sketch's `$23 now and $37 later`. Ticket 16 still accepts any two amounts that total the original |
| The later day | A plan day after the original day from the list, or a typed date after the plan ends, with no upper limit and no weekday rule | Ticket 16's reading, and the Open Points row on days outside the plan. Day 15 is after the plan end of a 14 day plan, so the PRD's rows type it |
| Where the screen is reached | From a section on the money picture, with a button for every voluntary household cost. A daily cost opens the screen as a refusal. A court-ordered or uncertain cost has no button and a note | The sketch shows the picture and its next step. A daily cost is refused with a line, and a court-ordered cost cannot open the screen |
| The precondition of `request` | The cost id names a cost of kind `voluntaryHousehold` in a session that has a plan | Ticket 06's table says only that the id names a cost. A plan is needed for the day list, and any other kind must never open the screen |
| Print, save and remove | `Print my request` saves and opens the preview. `Save without printing` saves and stays. `Remove this request` removes with no question and says what it does. Print locks nothing | A person records the answer later and needs a save with no print. The request sheet prints full dates and no day number, so printing it fixes no plan date, and ticket 16 already refuses a change of the plan start while a request exists |
| What is kept | The role and the edited wording are kept in the request holder for each cost until the document is left or Clear my work is accepted. They survive Back and Forward and a change of the session. The terms and the answer follow the session once it changes | Nothing typed may be stored. The domain has no field for either, and ticket 16 fixed `TimingRequest`. Losing a person's own wording on every save would punish them |
| The wording after the amounts change | Until the person edits it, the box shows the suggestion for the current terms. After an edit it stays as typed, with a line telling the person to read it again, and `Use the suggested wording again` returns to the suggestion | An answer that depends on another field is cleared on a change, but clearing a person's own words would lose work |
| Figures on the screen | They update as the person types a valid proposal and are not announced | The proposal's effect is the point of the screen, and a live region that fires on every key would make the screen unusable with a reader. The result a person is told about is `Saved.` |
| The zero-buffer rule and words | An end of plan figure of kind complete or partial that is exactly $0. `zeroIfAgreed` for a proposal that is not in effect, `zeroInEffect` once it is. It shows on the screen, the request sheet, the week sheet and the money picture. A partial $0 shows it beside the line that names what is missing | The owner asked for a stated rule and wording for a result of exactly $0. A zero buffer is not safe |
| A third row for the answer in effect | None. The in-effect terms are a row, and the figures in effect are the money picture's and the sheet's Check line | The sheet already prints the end figure in two places |
| Worked branches on the week sheet | For `drafted` and `asked` only, as two rows of the request's block, and the request sheet shows them for every status | The Open Points row says a request with no answer yet, a drafted one included |
| The week sheet's Requests box | Shown only when `hasRequest(session)` is true, and ticked by default then. One box covers both kinds of request | Leaves the boxes of ticket 23 as they are for everyone without a request, and a person who made a request wants it on paper |
| The return line of a request | One numbered line for each request after the cost lines, in one value text, labelled `Request for line <n>, <cost>`, numbered by `returnLineNumbers`. The return block stays in the one section `returnBlock` | Ticket 09's Done note records the default layout shipped, so the return block stays one section. Ticket 19 numbers its line after these and ticket 22 numbers its lines after both |
| Locked cost on the entry screen | The amount, day, kind and issuer controls and Remove are replaced by one line and `Open my request for <label>`, through one mechanism (`lockedByRequest`, `CostLockKind`, `LOCK_WORDS`) that every kind of request uses. The rejection has a message and its field is the label, as a backstop | Every error key a form can return needs a field on the page in that state. Hiding the controls avoids a rejection that the person could only meet by trying |
| Food help on the money picture | A button in the requests section when a request is refused or has no answer, as well as on the request screen | A person whose request is refused or has no answer should not have to reopen it to find food help |
| The example's note | The Dana note `Fictional example, counted after a made-up $100 cash withdrawal...` disappears once a request is added, like after any edit | The existing rule shows it only while the session equals the example. The strip still reads FICTIONAL |
| The seeded journey's cost | The seeded cost also takes the household kind so that a request can be seeded, and its amount `86.57` becomes `186.57` | A request needs a one-time voluntary household cost, and the existing cost was everyday. The request seeds need five-digit cents and must stay below the cost |
| `entry-form.ts` exports `parseMessage` | One word added to its signature, no other change | The request form reuses the four amount messages of ticket 14 instead of copying them |
| A button on the request preview | `Back to my request` sits between `Print this sheet` and `Back to start`, and opens the request of the sheet's cost | A person who prints a request then records its answer, and Back alone is easy to miss on a phone |
| `buildSheet` gains a fourth parameter | An object `held` of the typed inputs a sheet needs, with `noHeld` as its default | The wording and role are typed text and live in the holder, not in the subject. Later tickets that need a typed input add an optional field to `HeldInputs`, in the order they are built |
| Blocked by | `15, 16, 18`. 15 for the field parts and `entry-form.ts`, 16 for the rules, the commands and the fixtures, 18 for the field `session.hardshipRequest`, which `hasRequest` reads | The box and the section count the card bill request too, so the field must exist before this ticket |
| The checked date and owner of the record | Checked `2026-11-25`, owner `project owner`, version 1, tier `entryOnly`, status `directoryEntry` | The same as the other records, so the source recheck covers it with them. The owner confirms or gives another |
| A stale or withdrawn record | A stale record keeps its text and the screen adds `staleTimingWarning` from day 31. A withdrawn record shows `withdrawnTimingNotice` with no form and no print button. A saved request stays in the session and on the week sheet | The rules say stale content shows the warning, and a withdrawn record is closed to new use |
| The footers and the record | The request sheet's footer lists `timing-request` with its version. The week sheet's footer does not, because it prints no word of the record | A footer lists the versions of the records whose own text the sheet prints |
| The cut at 600 characters and 12 lines | Text typed or pasted beyond either limit is cut at once, with no message, as a `maxlength` cuts it | The owner set the limits. A message for every extra line would turn a paste into an error |
| Dates on the request sheet | Every date is full, `Sat Dec 5, 2026`, and the worked figures read `End of plan, Mon Dec 14, 2026: $0. First short day: none inside this plan.` The week sheet keeps its day numbers | The request goes to a person who does not know the plan's day numbers, and a sheet with no day number fixes no plan date. The dated figure lines are words that no source fixes |
| The Clear screen and the request draft | The Clear screen offers to clear while the request holder holds a draft, and `dropWork` empties it | Any holder of unsaved typing counts as work |
| The money picture's section in print | The section and its buttons are screen-only | The buttons mean nothing on paper, and the picture's 3 page print must not grow |

## Comments
- Owner decision 2026-12-03: DESIGN.md UX4's always-visible food button is not built. As this ticket says, "Open food help" shows on the money picture and the request screen only after a refusal or no answer. UX4 is on the owner's later list.
- Done 2026-12-03: `vp run check` exit 0 on the working tree over e8e1161 (1227 unit tests in 64 files; export checks pass; Chromium 319 passed, 2 skipped; WebKit 317 passed, 2 skipped). Built as one commit rather than the two steps the ticket suggests. PDF pages: request sheet 1 (cap 1), longest wording 2 (cap 2), Dana's week sheet with a request 5 (cap 5), money picture 3 and 3 (cap 3). The week sheet with no request is unchanged (W7).
  - Matrix: TD1-TD9, LN1-LN3, C1-C8, C10, H1-H16, R1-R13, W1-W13 (Dana values), RG1, RG11, F1-F26, Q1-Q3, V1-V4, DW1-DW2, CW1-CW2, L1-L5, RM1-RM10, B1-B6, SO1-SO3, SO5, TA1-TA4, N1-N3, J1-J25, K1-K2, Y1-Y2, P1-P4, A1-A7 and the seeded journey's G28 entries. Stopped: W14, SO4 and Renee's W13 need ticket 18's Renee fixture, which is deferred. W13b, W14b and SO4b on Dana are extra coverage, not those rows. Not seen failing first: C1-C8, TA1-TA4, V1-V4, F1-F26, Q1-Q3, CW1-CW2, L2, L3, L5, B2, B5, W7, W11, W12, J25 and the browser rows.
  - Readings: browser rows read figures from the money picture's list table, because of ticket 42's calendar; the J14 box labels follow ticket 42; `validateRegister` split into `checkCore`; the `californiaRecords` type is narrowed; `'requests'` is appended to START_SECTIONS.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Applied: RG1 uses the exported `californiaRecords`; day figures are matched exactly; "Saved." clears on the next edit.
  - Unverified: a real screen reader on the request screen's status line; WebKit PDF counts; the speed of `requestBranches` per keystroke; the `timing-request` record goes stale on 2026-12-26 unless ticket 32 re-reads it; role and wording typed for one session's cost carry into a loaded example's cost of the same id (memory only, as the spec allows).
- **Superseded, 2026-12-08 (the coordinator, on the review walk of ticket 24, finding F5).** Remove now clears the role, the shape and the answer, keeps the person's own wording, and moves focus to the `req:status` message, which is brought into view. Ticket 24's stage B Comment and row J20 of `e2e/timing-journey.spec.ts` supersede this ticket's Remove rule (the paragraph that says the role and the wording stay and focus moves to the first radio of `req:role`) and row J20's old expectation.
- **Superseded, 2026-12-08 (the builder of ticket 24, stage request-words, on the owner's "i agree with you" recorded in ticket 24's Comments; review-24 F4 and F6).** Five Strings rows no longer read as written above, and five tests carry the new text. `sheetClosing` is `Nothing changes until someone agrees. When they answer, open this request on the website and choose their answer.` (row R6, and the printed request's last line). The answer `They agreed to part of it` is `They agreed to something different`, on the request screen, on Continue's `Status on my sheet`, and in the checklist of the printed request (`sheetAnswers`, row R6; `timingAnswerWords.agreedInPart`, row TD2). `answerHint` is `Until they answer, your plan keeps the original terms. An agreed change still leaves the money owed.` The status tags are `[WAITING FOR AN ANSWER]` for `asked` (was `[PENDING]`) and `[AGREED TO SOMETHING DIFFERENT]` for `agreedInPart` (was `[AGREED IN PART]`) (`timingStatusWords`, rows TD1, TD6, R2, R9, W1, W5, W8, W10, RM2). The status ids, the resume code and the return values are unchanged: a tag is a word a person reads, never a stored value. No screen shows `[PENDING]` now: the card bill request (ticket 19, not built) plans its own `PENDING` in its status table, which this change does not touch. Rows RW1 to RW4 of `src/packages/content/timing-request.test.ts` and R14 of `timing-request-sheet.test.ts` pin the new strings. The printed request in the `asked` state is now 2 pages, not 1 (the longer closing line pushes the whole `The answer I received` section to page 2); the cap of 2 holds, the acceptance line that says `on 1 page for Dana's $37 request` (criterion at the top, the page-caps table and the Done note) and row P1's `1 page` no longer hold, and the owner has not yet ruled on it (see ticket 24's Comments).
- **Gate 3 fixes (2026-12-10, Tier 3 review L1-B1 and L1-B4):** (1) `setDraftPlan` (`src/ui/screens/enter/entry-form.ts`) now skips costs in `lockedByRequest(session)` so clearing or moving Day 1 never wipes a hidden locked cost date and traps the user on Enter (`entry-form.test.ts` regression test added). (2) `requestBranches` (`src/packages/sheets/week-sheet.ts`) now exposes `payNote` when counted expected pay falls inside the plan window; `src/ui/screens/request/request.tsx` renders the disclosure with `Change or remove expected pay`, and `src/packages/sheets/timing-request-sheet.ts` prints the full-date disclosure and removal paragraph without day numbers (`timing-request-sheet.test.ts` regression test added).
