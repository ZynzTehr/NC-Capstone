# 46: Bank accounts

**What to build:** A person can enter a checking balance and a savings balance, and choose for each whether it counts toward the plan. Today the product has two pockets, cash and card, and a bill that needs a bank can only be marked "Needs a bank or another way", which leaves it unresolved for ever. The domain gains a third pocket, the bank pocket, kept apart from cash and card as invariant 2 requires. Each account is optional; has an amount or "I don't know"; and has a choice, "Count this money toward my plan". A counted account enters the usable total and the bank pocket. An uncounted account is listed and enters no figure. A cost can now be set to "Bank only" and is paid from the bank pocket; with no counted bank money it stays unresolved and is never assigned to cash. The bank pocket is a starting balance and nothing more: no transfer, deposit, bank fee, overdraft, hold or interest is worked out, and no bank is connected.

It reaches every place a pocket is read: Enter (a Bank accounts section and a "Bank only" way of paying), the guided start's Bank account option (which opens Checking and Savings), the money picture (Assets, the pockets, the "does not include" lines, the first pocket to run short), the calendar's figures, the week sheet, the paper return values (printing and Continue my work) and Update from today. No figure in Dana's or Renee's tables changes, because neither has a bank account, and no printed line of a session without one changes.

**Built only if ticket 44 is done with time left before the feature freeze (Tue Dec 8); otherwise this ticket goes to the owner's later list after Gate 3.** It is built after 44 and before 47.

**Blocked by:** 44, 45

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** 0ccb63e846a1c1120e883d0363646328ecbfa026

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-04: "bank account should give the option to add checking or savings if they chose(they may have both) and the option to count this money towards the plan." The coordinator's decisions below, taken under the owner's instruction to decide by recommendation until Gate 3. `docs/product/PRD.md`: FR02, FR03 ("Permit cash, card, either, other/bank-required and unknown payment-method states, without adding bank linking or a bank-balance engine"), FR06, AC3, AC7 and both fixture tables, and the data model's `MoneySnapshot` row. `DESIGN.md`: Words, States (Partial, Unresolved), Interaction and accessibility, Print. `CONTEXT.md`: Pocket, Usable total, Unresolved, Partial. Spec: the Revised Plan entry of 2026-12-04 (bank accounts). Product invariants 1, 2, 4, 5, 6, 8; authored-content rules 6 and 7. Tickets 03, 04, 05, 10, 14, 15, 23, 26, 27, 28, 43, 44 and 45.

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3. None is an owner decision yet, except where the owner's words are quoted.

1. **The owner's request overrides one sentence of the PRD.** FR03 says the product permits bank-required payment states "without adding bank linking or a bank-balance engine", and the build plan (PRD, "Reuse one calculation/print engine") lists "no ... bank ledger". The owner asked for a bank balance that counts toward the plan. This ticket therefore adds a bank balance, entered by hand, and counted only when the person chooses. It adds no bank linking, no login, no transfer, no fee or hold rule and no running ledger: the bank pocket starts from the figure the person typed and is reduced only by the costs the person set to "Bank only", exactly as cash is. The PRD is not edited; the spec's Revised Plan entry of 2026-12-04 records the owner's decision and wins over the older text.
2. **The type.** `MoneySnapshot` gains an optional `bank`, `bank?: BankFunds`, with `BankFunds = { checking?: BankAccount; savings?: BankAccount }` and `BankAccount = { amount: Amount; counted: boolean }`. An account's `amount` is `known` or `unknown`; `notEntered` and `notApplicable` are refused (`notApplicable` stays legal only as the card). A missing account is an absent key, not `null`. `bank` is absent when neither account exists, and a stored object never has a key set to `undefined`. So every snapshot of a session with no bank account is deep-equal to what it is today.
3. **One bank pocket, two listed accounts.** The forecast keeps one bank ledger: the sum of the counted accounts that have a known amount. Checking and savings are listed separately everywhere a person reads them (Enter, the picture's Assets lines, the sheet, paper), and are one pocket for paying costs, because a cost says "Bank only" and not which account. A person who wants savings kept out of the plan does not count it. An account with a `counted: false` flag is in no ledger, no total and no missing list.
4. **Counted, uncounted, unknown.**
   - Counted and known: in the bank ledger and in the usable total.
   - Counted and "I don't know": left out of the figure, and the figure is partial and says `does not include: the checking amount` (or `the savings amount`). It is not `unavailable`: cash is the base of the total, as it is today, so unknown cash still makes the total unavailable, but an unknown bank balance leaves out one account the way an unconfirmed card does. If the only counted account is unknown, the bank pocket is `unavailable` ("no figure yet", with the same reason).
   - Not counted, known or unknown: listed, in no figure, and it does not make anything partial, because the person chose to leave it out; this is the same as unavailable card money, which never enters the usable total and does not by itself mark it partial. It is listed so the person can see the money was not forgotten.
   - No counted account: the snapshot's `bank` may exist, but the forecast has no bank ledger and the days have no `bank` key.
5. **How a cost is paid from the bank: a new explicit method, `bank`, and not the old `otherOrBank`.** `PermittedMethod` gains `bank` ("Bank only") and `AssignedPocket` gains `bank` ("Bank"). I chose a new method over reusing `otherOrBank` for three reasons. First, "Needs a bank or another way" includes "another way" (a money order, in person, a payment app), which is not a bank account and cannot be assumed to be one, so it must stay unresolved whether or not a bank balance is counted. Second, keeping `otherOrBank` exactly as it is leaves every existing cost, test, printed word and return value untouched (rows KF9, KP2). Third, a person who counts a bank balance and has a bill that is paid from it can say so in one choice, and a person who does not know stays honest. Like Cash only and Card only, a `bank` cost needs no second choice: its `assigned` is `bank` (`pocketOf` returns it), and `assignCost` with anything else is refused with `assignmentNotPermitted`. "Cash or card" does not gain bank.
6. **A bank cost with no counted bank money.** It stays unresolved. `UnresolvedWhy` gains `bankNotCounted`, with the words `set to bank, and no bank money is counted`. It is deducted from the combined figure, which is then partial and lists the cost under `payment method unresolved`, exactly as a card cost with no usable card is today (`cardNotUsable`). It is never assigned to cash and never reduces the cash pocket (rows KF3, KF9). This is the one place this ticket reads invariant 2's sentence "A payment route that is unknown or needs a bank stays unresolved" more narrowly: a route set to "Bank only" with counted bank money is resolved to the bank pocket, which is not cash; a route that is unknown, or "Needs a bank or another way", still stays unresolved in every case. The coordinator edits the rule's wording (proposed below).
7. **A counted bank balance with no amount known, and a bank cost.** A `bank` cost is deducted from the combined figure always. It is deducted from the bank ledger only while the ledger is live. When the ledger is `unavailable`, nothing is taken from it, the combined figure is already partial for the missing balance, and the cost is not also listed as unresolved.
8. **The default of the choice.** "Count this money toward my plan" starts unticked. A balance typed and not counted is listed and is in no figure, with a line that says so (N5). I chose unticked because the owner asked for "the option" to count it, because a person's savings are often not meant for the plan, and because invariant 2's spirit is that nothing enters a usable total unless the person puts it there. The owner may prefer ticked; that is question 1.
9. **The bank pocket in the results.** `DayBalances` gains an optional `bank: Projected`, present only on a forecast that has a bank ledger. `PocketShortfall.pocket` and `HowLongPocket.pocket` gain `'bank'`. The order of "which pocket runs short first" on a tie stays cash, then card, then bank. `Missing` gains `{ reason: 'bankAmountMissing'; account: 'checking' | 'savings' }`, placed in the list order just after the card's two reasons.
10. **Commands.** `SnapshotInput`, `UpdateSnapshotInput` and `replaceSnapshot`'s snapshot gain an optional `bank` of the same shape as the stored one. An absent `bank` means no account, so a new count replaces the old one completely, as it does for cash and card. `FieldName` gains `bank`; `checkSnapshot` refuses a bank amount that is not known within 0 to `MAX_CENTS` or `unknown` with `amountInvalid` at `bank`, and `notApplicable` with `notApplicableNotAllowed`.
11. **Paper.** Adding bank lines must not move any existing line number. So the bank lines follow the cost lines and the request lines, and come before the action summaries, as the request lines already do: `ReturnValues` gains an optional `bank` (absent when the session has none), and `returnLineNumbers` gains `bank: number[]` and moves `next` past them. A session with no bank account prints the same lines, with the same numbers, as today (rows KP2, KP3). A line reads `Checking: $200, counted`, `Savings: $500, not counted` or `Checking: I don't know, counted` (N17). Continue my work gets a Bank accounts section with the same fields as Enter.
12. **Update from today** counts the accounts again. For an account that was in the last count, the new amount is required (the same message as a blank cash box, with the account's name); an account that was not in it is optional. To drop an account a person uses Change my money and costs. This keeps a new count from silently carrying an old bank balance forward.
13. **The guided start.** The Bank account option opens a panel with the two accounts, each with Amount, "I don't know" and "Count this money toward my plan". It holds information when either account has an amount or "I don't know". The panel replaces ticket 44's one tick, "I have a bank account", and its note-only behaviour; "Bank only" is offered under "Can be paid by" in the guided costs once any account has an answer. Enter's own fields do the rest, through `applyGuidedAnswers`.
14. **Not built here:** a transfer between pockets (a bank withdrawal), a deposit, a bank fee, overdraft, minimum balance or hold, interest, an account name, number or bank name, a third account type, a joint account, a bank link of any kind, or a bank pocket in `either` costs. The product still never asks for an account number or a bank's name (authored-content rule 7).

## Where this conflicts with the rules, and how the ticket handles it

| Where | Conflict | How this ticket handles it |
|---|---|---|
| PRD FR03: "without adding bank linking or a bank-balance engine"; PRD scope: "no ... bank ledger" | A bank balance that counts toward the plan | The owner's words of 2026-12-04 ask for it. It is a typed starting balance, reduced by "Bank only" costs like cash, with no linking and no balance engine (decision 1). The PRD is not edited; the spec's entry records it. The coordinator edits `CONTEXT.md` |
| `.agents/rules/product-invariants.md` 2: "A payment route that is unknown or needs a bank stays unresolved; never assign it to cash" | "Bank only" with counted bank money is resolved | Only the new `bank` method resolves, and only to the bank pocket, never to cash. An unknown route and "Needs a bank or another way" stay unresolved in every case. With no counted bank money a "Bank only" cost stays unresolved (decisions 5, 6). The rule's text is not in this ticket's files; the coordinator updates it (proposed below) |
| Invariant 2: "Cash and card stay separate" | A third pocket | It is a third pocket kept separate: no cost crosses pockets, and a bank balance never pays a cash cost or the reverse (row KF1). Nothing is assigned to cash by default |
| Invariant 1: an unknown amount never counts as zero; the result is partial | A counted bank balance marked "I don't know" | The figure leaves it out and is partial, never complete (rows KF4, KF5). Nothing is defaulted to zero. An uncounted account is not an unknown input; it is the person's choice, and is listed |
| Invariant 5: nothing a person enters reaches storage or a request | Balances are typed | They live in memory in the draft and the session, like cash. Row KB7 types seeds and runs the privacy guard |
| Invariant 4 (Dana and Renee are oracles) | The forecast, the ledger loop, the paper lines and the snapshot all change | Neither fixture has a bank account. Every row of `forecast-fixtures.test.ts`, `how-long.test.ts`, `calendar-days.test.ts`, `apply.test.ts` and `return-values.test.ts` passes with no expected value edited, and a snapshot with no bank has no `bank` key (rows KA2, KF8, KP2). A failing oracle row stops the ticket and asks the owner |
| Authored-content rule 7: no field asks for a name, an address, a card number or a credential | Bank fields | Two amount fields and a tick. No bank name, account name or number is asked, and the fields are labelled Checking and Savings only |
| Authored-content rule 6: wording promises nothing | "Count this money toward my plan" | It says what the person chooses to do, and no string says the money is safe, enough or available to spend. A bank balance may have holds the product cannot see; N19 says the figure is what the person typed |
| Ticket 44 (built before this ticket): the Bank account option is a tick and a note | This ticket replaces it | Ticket 44's comment names this change. The note-only strings (`BANK_NOTE` G20 and G21, `BANK_WAY_NOTE` G24, the tick Q7, the summary line `Bank account: not counted in cash or card`) are retired here. Rows QM8 and QS-rows that name them are rewritten by rows KG1 to KG7 |
| `DESIGN.md`, Layout: "Cash and card are kept apart" wording on Enter | The section and the pockets list gain a third line | The strings change only when a bank account exists (N10, N11), so a session without one reads as before |

## Size and schedule risk

Size, my estimate and unverified: large. It touches the types and every exhaustive switch over the pockets (`types.ts`, `apply.ts`, `forecast.ts`, `how-long.ts`, `calendar-grid.ts`, `words.ts`, `format-money.ts`, `return-values.ts`, `return-update.ts`), Enter (draft, form, the assets card, the costs section), the guided start (the Bank account panel, the mapping, the summary), the money picture and the sheet, Update from today and Continue my work. The part easy to under-count is the whole-object assertions: a test that builds a `DayBalances` or a snapshot by hand does not change, because the new keys are optional and absent without a bank, but every `switch` over `AssignedPocket`, `PermittedMethod`, `UnresolvedWhy` and `Missing` gains a case, and the compiler finds them. Serial build with one independent review and a look at 320, 360 and 1280 pixels: 3 to 4 working days.

Dates. Today is Fri Dec 4. The feature freeze is Tue Dec 8, the owner's re-reads are Wed Dec 9 and ticket 34 and Gate 3 are Thu Dec 10. Tickets 45 and 44 are built first (about 4.5 to 6.5 working days together, my estimate, already past the freeze), so this ticket is built only if 44 finishes early. If it does not, it goes to the owner's later list after Gate 3, and ticket 44's and 45's rows are unaffected. This ticket is not in the "Blocked by" line of ticket 34 or 35.

**Cut, if time runs out partway, in this order.** A cut is the coordinator's call, not the builder's.
1. The blank week sheet's two new rows and the changed hint (strings N21, rows KP9). About 0.2 day.
2. The guided panel returns to ticket 44's note-only behaviour, with Enter as the only place that takes a bank balance (rows KG1 to KG7 and N14 to N16). About 0.6 day. This is the owner's request in the guided start, so the coordinator asks the owner first.
Never cut: the forecast, the count choice, "Bank only", the unresolved rule, Update from today (a new count must not carry an old bank balance forward), paper, the privacy and accessibility rows, and every Dana and Renee row.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [ ] A snapshot can hold a checking and a savings account, each with a known or unknown amount and `counted`. `apply` accepts and stores them, refuses an amount that is not known or unknown, and a session with no account has no `bank` key. Rows KA1 to KA6.
- [ ] A counted known account is in the usable total and the bank pocket; an uncounted account is in no figure and makes nothing partial; a counted account with "I don't know" leaves its money out and makes the figure partial, naming it. Rows KF1, KF4, KF5, KF10.
- [ ] "Bank only" pays a cost from the bank pocket. With no counted bank money the cost stays unresolved, is deducted from the combined figure, makes it partial, and never touches cash. A bank balance never pays a cash cost. Rows KF1 to KF3, KF7, KF9.
- [ ] The first pocket to run short can be the bank pocket, and "How long my money lasts" can name it. Rows KF7, KF10, KM4.
- [ ] Enter has a Bank accounts section with Checking and Savings, each with an amount, "I don't know" and "Count this money toward my plan", and "Can be paid by" has "Bank only". Assets so far lists each account with its count state. Rows KE1 to KE8.
- [ ] The guided start's Bank account option opens Checking and Savings with the same three controls, turns green when either holds an answer, and maps through Enter's own draft. Rows KG1 to KG8, KB1, KB2.
- [ ] The money picture lists each account with `counted` or `not counted` under Assets, shows a Bank line with the cash and card pockets, names the bank pocket when it runs short first, and the day panels and the calendar read the combined figure the bank money is in. The week sheet prints the same lines. Rows KM1 to KM8.
- [ ] Paper: a session with a bank account prints Checking and Savings lines after the cost and request lines; Continue my work rebuilds the same session from them; a session with no bank account prints the same lines with the same numbers as before. Rows KP1 to KP8.
- [ ] Update from today asks for a new amount for every account in the last count, takes a new account, and replaces the bank balances in the new count with exactly what was entered. Rows KU1 to KU6.
- [ ] Privacy: the bank amounts and the choice live in memory only; no URL, history state, storage, log or request carries them; `dropWork` empties them. Row KB7.
- [ ] Accessibility: axe at `enter/bank`, `guided/bank` and `update/bank` at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text; no control under 44 by 44; the two "Count this money toward my plan" ticks have distinct accessible names; keyboard only. Rows KB8, KB9.
- [ ] Wording promises nothing: no string trips `findBannedPhrases`, none says the money is safe, enough or available, none names a bank or an amount. Rows KW1 to KW4.
- [ ] Dana's and Renee's figures are unchanged, and every existing return value is unchanged. Rows KA2, KF8, KP2, KP3.
- [ ] `vp run check` exits 0 on the final tree.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | `BankAccount`, `BankFunds`; `MoneySnapshot.bank?`; `PermittedMethod` gains `bank`; `AssignedPocket` gains `bank`; `UnresolvedWhy` gains `bankNotCounted`; `Missing` gains `bankAmountMissing`; `DayBalances.bank?`; `PocketShortfall.pocket`; `FieldName` gains `bank`; `SnapshotInput`, `UpdateSnapshotInput` gain `bank?` |
| `src/packages/domain/apply.ts`, `apply.test.ts` | `checkSnapshot` for the bank, `pocketOf` for `bank`, `setSnapshot`, `replaceSnapshot`, `updateFromToday` store and replace the bank. Rows KA1 to KA6 |
| `src/packages/domain/forecast.ts`, `forecast-bank.test.ts` (new) | The bank ledger, `routeOf` for `bank`, `markLeftOut` and the day loop, `scanShortfalls`, `orderKey`. Rows KF1 to KF10. The existing fixtures' rows are not edited |
| `src/packages/domain/how-long.ts`, `calendar-grid.ts`, `format-money.ts`, `words.ts` | `HowLongPocket` gains `'bank'`; `debitHow` for `bank` and `bankNotCounted`; `describeMissing` for `bankAmountMissing`; `permittedWords`, `assignedWords`, `unresolvedWords`; the pocket name in `describeHowLong` |
| `src/packages/domain/to-forecast-input.ts`, `return-update.ts` | `snapshot.bank` carried into the forecast input; the update path replaces it |
| `src/packages/domain/return-values.ts`, `return-values.test.ts` | `ReturnBank`, `ReturnValues.bank?`, `returnLineNumbers`, the replay's `setSnapshot` with `bank`. Rows KP1 to KP3 |
| `src/packages/sheets/week-sheet.ts`, `week-sheet.test.ts`, `blank-week-sheet.ts` | The balances rows, the return lines, the pocket-short row; the blank sheet's rows (cut 1). Rows KM6 to KM8, KP4, KP9 |
| `src/ui/screens/enter/entry-form.ts`, `entry-form.test.ts`, `enter.tsx`, `bank-section.tsx` (new), `costs-section.tsx`, `assets-so-far.ts`, `assets-so-far.test.ts` | `EntryDraft.bank`, the section, the "Bank only" option, the card. Rows KE1 to KE8 |
| `src/ui/screens/guided/guided-form.ts`, `guided-form.test.ts`, `guided.tsx`, `guided-words.ts`, `cost-fields.tsx` | The Bank account panel and its mapping and summary; "Bank only" in the guided costs. Rows KG1 to KG8 |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts`, `money.tsx`, `tray.tsx` | The Assets lines, the pockets list and heading, the pocket-short label. Rows KM1 to KM5 |
| `src/ui/screens/update/update-form.ts`, `update-form.test.ts`, `update.tsx`, `update-words.ts` | The Bank accounts section of Update. Rows KU1 to KU6 |
| `src/ui/screens/continue/continue-form.ts`, `continue-form.test.ts`, `continue.tsx`, `continue-words.ts` | The Bank accounts section; the rebuild; the line mapping. Rows KP5 to KP8 |
| `e2e/bank-accounts.spec.ts` (new), `e2e/guided-start.spec.ts`, `e2e/support/a11y-states.ts` | Rows KB1 to KB9; the guided rows that name the old tick are rewritten |
| `src/ui/shell/guided-slot.ts`, `guided-slot.test.ts`, `memory.tsx` | `GuidedState` holds the bank answers |
| `.scratch/first-build/team/mockups/2026-12-02-redesign/index.html` | Not edited. The mockup is not shipped |
| `docs/product/PRD.md`, `.agents/`, `docs/agents/` | Not edited |

## Build notes

**The ledger.** In `stepLedgers`, after the card ledger, build `bank: Ledger`. State `none` when no account is counted (and then `DayBalances` has no `bank` key and `routeOf` sends a `bank` cost to `bankNotCounted`). Otherwise `live` with the sum of the counted known amounts, and `addMissing(bank, { reason: 'bankAmountMissing', account })` for each counted unknown account, which makes its projection partial. If every counted account is unknown the state is `unavailable` with those reasons. Combined: add the live bank cents to `combined.cents` when combined is not broken, and `addMissing(combined, ...)` for each counted unknown account, as `combinedReasons` does for an unconfirmed card. Cash unknown still breaks combined and wins, with only `cashAmountMissing`, as now.

**The cost loop.** `routeOf` returns `{ kind: 'bank' }` for a `bank` cost when the bank ledger is not `none`, else `{ kind: 'unresolved', why: 'bankNotCounted' }`. In the day loop, a `bank` route does `bank.cents -= cents` when the ledger is `live`. `markLeftOut` marks the bank ledger for a `bank` route as it marks cash and card for theirs. `scanShortfalls` reads `bank` after card. No code path adds a bank figure to a cash or card ledger or the reverse.

**Absent keys.** Spread the optional keys only when set: `...(bank === undefined ? {} : { bank })`. A day entry for a session with no counted bank account has exactly the keys it has now. Do not write `bank: undefined`.

**Enter's draft.** `EntryDraft.bank: { checking: BankDraft; savings: BankDraft }` with `BankDraft = { amount: MoneyDraft; counted: boolean }`. An account exists when its amount is typed or marked "I don't know". `counted` with no amount is an error (N6), not an account. `toEntryDraft` fills the draft from the stored `bank`. `submitEntry` builds the command's `bank` from the accounts that exist, and none when neither does. `assetsSoFar` adds one line per existing account.

**The count tick.** One tick for each account, named `Count this money toward my plan` with a visually hidden `, checking` or `, savings`, so that the two do not share a name. The note N5 shows only while the account has an amount, or "I don't know", and the tick is off.

**Update.** `UpdateDraft.bank` has the same shape as Enter's, starting blank. `submitUpdate` requires an amount for each account in the stored count, with a message for the account (N20), and builds `bank` for the command.

**Words.** `permittedWords.bank`, `assignedWords.bank`, `unresolvedWords.bankNotCounted` and `describeMissing`'s two lines are the one place those strings live. `calendar-grid.ts`'s `debitHow` returns `bank` for a bank cost and the `bankNotCounted` reason otherwise, so a day panel reads `Food −$10 (bank)`.

**Paper.** `toReturnValues` adds `bank` from the snapshot; `returnLinesOf` prints one line per account after the request lines; `returnLineNumbers` returns `bank` numbers and a later `next`. The replay sends `setSnapshot` with `bank`. A rejection at a bank line maps to the account's amount field in Continue.

## Strings

Every user-facing string this ticket adds or changes, word for word, for the owner's read at Gate 3. A string that Enter, Update or the sheet already owns and that is not listed is unchanged.

| Id | Where | Text |
|---|---|---|
| N1 | Enter: the section heading | Bank accounts |
| N2 | Enter: the line under the heading | Each account is kept apart from cash and card. Only an account I count is in my usable money. |
| N3 | Enter, Update, Continue: the two amount fields | Checking and Savings |
| N4 | Enter: the hint under each amount | Leave this blank if I have no checking account. and Leave this blank if I have no savings account. |
| N5 | Under an account's tick when it holds an amount and the tick is off | Not counted. This money is listed and is in no figure. |
| N6 | Error: the tick is on and there is no amount | Enter an amount for this account, or choose I don't know. |
| N7 | The tick, in Enter, Update, Continue and the guided start (visible text) | Count this money toward my plan |
| N8 | The tick's accessible name | Count this money toward my plan, checking and Count this money toward my plan, savings |
| N9 | "Can be paid by", the new option, placed after "Cash or card" and before "Needs a bank or another way" | Bank only |
| N10 | "Paid from", the new value | Bank |
| N11 | A cost line in Enter that is set to Bank only while no bank money is counted | Bank money is not counted, so it cannot pay this yet. |
| N12 | The unresolved reason, in the picture and on the day panel | set to bank, and no bank money is counted |
| N13 | "does not include" for a counted account with no amount | the checking amount and the savings amount |
| N14 | Guided step 2, the Bank account panel, first line | Money in a bank account is counted only if you choose to count it. |
| N15 | Guided step 2, the two fieldsets' legends | Checking and Savings |
| N16 | Guided summary lines (step 6), replacing `Bank account: not counted in cash or card` | Checking: $200, counted and Savings: $500, not counted |
| N17 | The account line, in the picture's Assets, the sheet's Assets, the return block and the guided summary | `{Checking or Savings}: {amount or I don't know}, {counted or not counted}`, for example `Checking: $200, counted`, `Savings: $500, not counted`, `Checking: I don't know, counted` |
| N18 | The money picture's pockets heading, only when a bank pocket exists (otherwise it stays `Cash and card`) | Cash, card and bank |
| N19 | The pocket row | Bank at the end of {date}, for example `Bank at the end of Day 14, Mon Dec 14`. Its figure is the amount the person typed less the costs set to Bank only |
| N20 | Update: the error for an account in the last count with no new amount | Enter the checking amount, or choose I don't know. and Enter the savings amount, or choose I don't know. |
| N21 | The blank week sheet (cut 1): two new rows and one changed hint | Checking, hint `an amount or I don't know, and counted or not counted`; Savings, the same hint; Usable total, hint `cash, plus counted bank money, plus card money only when the card can be used` |
| N22 | The first pocket to run short, when it is the bank | Bank runs short first: {date}, and on the sheet `Bank runs short first`, and in "How long my money lasts" `Bank runs short first after the plan` |
| N23 | Enter's money line when a bank account exists (the line under "Money I have now") | Cash, card and bank are kept apart. |

Retired: `BANK_NOTE` (G20, G21), `BANK_WAY_NOTE` (G24), the tick `I have a bank account` (Q7 of ticket 44) and `Bank account: not counted in cash or card`. Unchanged: `Cash and card are kept apart.` when no bank account exists, `Cash and card` as the pockets heading when none exists, and `Needs a bank or another way` with its unresolved line.

## I/O and edge cases

Day 1 is Tue 2026-12-01 in every row, and the plan is 14 days (Day 14 is Mon 2026-12-14). Money is whole dollars, and all figures are shown in cents in the domain rows (`24000` is $240). The snapshot is counted on Day 1 with No card unless a row says otherwise. Cash is $40 unless a row says otherwise. "Food" is `$10` every day from Day 1 through plan end. Cost ids are `c1`, `c2` in the order added. A bank account is written `checking 20000 counted` for $200 counted.

### `apply` (`apply.test.ts`)

| Row | Command | Expected outcome |
|---|---|---|
| KA1 | `setSnapshot` with `bank` `{ checking: { amount: known 20000, counted: true }, savings: { amount: known 50000, counted: false } }` | Accepted. `snapshot.bank` equals the input; `cash`, `card` as given |
| KA2 | `setSnapshot` with no `bank`, and the stored snapshots of `danaExampleSession` and `reneeExampleSession` | The snapshot has no `bank` key (`'bank' in snapshot` is false), and both example sessions are deep-equal to their fixtures |
| KA3 | `bank.checking.amount` `notEntered`; `known` with 100000000 (one above `MAX_CENTS`); `known` −1 | Each refused with `amountInvalid` at `bank` |
| KA4 | `bank.savings.amount` `notApplicable` | Refused with `notApplicableNotAllowed` at `bank` |
| KA5 | `addCost` with `permitted` `bank` and `assigned` `unassigned`; with `assigned` `cash`; `permitted` `either` with `assigned` `bank` | The first is stored with `assigned` `bank`; the second and third are refused with `assignmentNotPermitted` |
| KA6 | `replaceSnapshot` and `updateFromToday` with a new `bank`, then with none | The stored `bank` is replaced by the new one; with none, the key is gone |

### The forecast (`forecast-bank.test.ts`)

| Row | State | Expected outcome |
|---|---|---|
| KF1 | Cash 4000; checking 20000 counted; savings 50000 not counted; Food 1000 a day, `cash` only | `usableTotal` complete 24000. Cash is 3000 on Day 1, 0 on Day 4, −1000 on Day 5 and −10000 on Day 14. Bank is 20000 on every day. Combined is 23000 on Day 1, 20000 on Day 4, 10000 on Day 14. `endBalance` complete 10000, `gapCents` 0, `firstShortDay` null. `pocketShortfall` is `{ pocket: 'cash', day: 5, date: '2026-12-05', cents: −1000 }`. Savings is in no figure. The bank money does not pay Food |
| KF2 | As KF1, Food `bank` (stored `assigned` `bank`) | Cash is 4000 on every day. Bank is 19000 on Day 1 and 6000 on Day 14. Combined and `endBalance` are as KF1. `pocketShortfall` null. `unresolved` is empty |
| KF3 | Cash 4000; checking 20000 not counted; savings 50000 not counted; Food `bank` | `usableTotal` complete 4000. No day has a `bank` key. Cash is 4000 on every day (Food never reduces it). Combined is partial from Day 1, 3000 on Day 1, −1000 on Day 5 and −10000 on Day 14, each listing `methodUnresolved` for Food. `firstShortDay` Day 5, −1000. `gapCents` 10000. `unresolved` is `[{ costId: 'c1', why: 'bankNotCounted' }]`. The formatted lines read `payment method unresolved: Food` |
| KF4 | Cash 4000; checking `unknown` counted; savings 50000 counted; Food `cash` only | `usableTotal` partial 54000 with `missing` `[{ reason: 'bankAmountMissing', account: 'checking' }]`, formatted `does not include: the checking amount`. `endBalance` partial 40000. The bank pocket is partial 50000 on every day with the same reason |
| KF5 | Cash 4000; checking `unknown` counted, no savings | `usableTotal` partial 4000 with the same reason. The bank pocket is `unavailable` with that reason |
| KF6 | Cash `unknown`; checking 20000 counted | `usableTotal` is `unavailable` with `[{ reason: 'cashAmountMissing' }]` only, as without a bank |
| KF7 | Cash 4000; checking 2000 counted; Food `bank` | Bank is 1000 on Day 1, 0 on Day 2, −1000 on Day 3. `pocketShortfall` is `{ pocket: 'bank', day: 3, date: '2026-12-03', cents: −1000 }`. Combined is 5000 on Day 1, 0 on Day 6, −1000 on Day 7: `firstShortDay` Day 7 (`2026-12-07`) −1000. `endBalance` −8000, `gapCents` 8000 |
| KF8 | The Dana and Renee fixtures, and every existing forecast row | Pass unedited. No day or snapshot has a `bank` key |
| KF9 | Cash 4000; checking 20000 counted; Food `either`; and Food `otherOrBank` | `either`: not assigned to bank, listed unassigned as today, cash and bank unchanged by Food. `otherOrBank`: unresolved with `needsBankOrOther` as today, even with bank money counted |
| KF10 | As KF2 with the 180 day run (`howLong`) | The pocket that runs short first is `{ pocket: 'bank', day: 21, date: '2026-12-21' }` at −1000, ahead of the combined first short day, Day 25 (`2026-12-25`) −1000; `pocketAfterPlan` is the bank pocket |

### Words (`words.test.ts`, `format-money.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| KW1 | `permittedWords.bank`, `assignedWords.bank`, `unresolvedWords.bankNotCounted` | `Bank only`, `Bank`, `set to bank, and no bank money is counted` |
| KW2 | `describeMissing` for the two `bankAmountMissing` | `the checking amount`, `the savings amount` |
| KW3 | Every string N1 to N23 | Equals the table, word for word; none trips `findBannedPhrases` |
| KW4 | The same | None contains a bank's name, a dollar sign (except the examples in N16, N17 and N19, which are patterns tested through the formatter), `safe`, `enough`, `available to spend`, or the working name of the product |

### Enter (`entry-form.test.ts`, `assets-so-far.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| KE1 | A new draft, nothing typed | `bank` accounts blank and unticked; `submitEntry` makes no `bank` key; the draft equals today's for every other field |
| KE2 | Checking `200` ticked; Savings `500` unticked | The command's `bank` is `{ checking: known 20000 counted, savings: known 50000 not counted }`. After `apply`, the usable total is $240 with cash $40 |
| KE3 | Checking `200`, tick off | `holds` shows `$200`; N5 shows; `assetsSoFar` usable total excludes it |
| KE4 | Checking "I don't know", ticked | Accepted. The usable total is partial and its legend reads `† does not include: the checking amount` |
| KE5 | The Checking tick on with nothing typed | Refused with N6 beside Checking; focus on it |
| KE6 | Checking `abc`; Savings `1000000` | The existing amount messages beside each |
| KE7 | A cost with Can be paid by "Bank only", no account counted | N11 shows on the cost; after Review the picture lists the cost under the payment method unresolved section with N12 |
| KE8 | "Can be paid by" | The options in order: Cash only, Card only, Cash or card, Bank only, Needs a bank or another way, I don't know |

### Guided start (`guided-form.test.ts`)

| Row | Answers | Expected outcome |
|---|---|---|
| KG1 | The Bank account panel opened, nothing typed | Equal to the base draft; not answered; not green |
| KG2 | Checking `200`, ticked | The Bank account option is answered (green, `has answers`); the draft's `bank.checking` is `{ amount: { text: '200', choice: 'typed' }, counted: true }` |
| KG3 | Savings "I don't know", not ticked | Answered; `bank.savings` `{ amount: { text: '', choice: 'unknown' }, counted: false }`; the summary line `Savings: I don't know, not counted` |
| KG4 | `Remove Bank account` | Both accounts cleared; the option is plain; the draft equals the base |
| KG5 | Checking `200` ticked, savings `500` unticked, cash `40`, Food `10` Every day Day 1 "Cash only"; finish | `submitEntry` accepts; the usable total is $240 |
| KG6 | "Can be paid by" in a guided cost with no bank answer; and with one | "Bank only" is absent; and present |
| KG7 | The summary | Lines per N16 and N17; the retired line is not produced |
| KG8 | The Dana-like and Renee-like answers (rows QM23, QM24 of ticket 44) | Unchanged: no bank key, same costs and figures |

### The picture and the sheet (`money-picture.test.ts`, `week-sheet.test.ts`)

| Row | Session | Expected outcome |
|---|---|---|
| KM1 | KF1's session | Assets lines `Checking: $200, counted` and `Savings: $500, not counted`; usable total $240; the pockets heading reads `Cash, card and bank` and lists `Cash at the end of Day 14, Mon Dec 14`, `Card at the end of ...` (No card) and `Bank at the end of Day 14, Mon Dec 14` $200 |
| KM2 | A session with no bank account | The picture and the sheet are equal, line for line, to what they are before this ticket; the heading reads `Cash and card` |
| KM3 | KF3's session | The unresolved section lists `Food: set to bank, and no bank money is counted.`; the day panel line reads `Food −$10 (set to bank, and no bank money is counted)` |
| KM4 | KF7's session | The pocket line reads `Bank runs short first: Day 3, Thu Dec 3` with the bank figure −$10 |
| KM5 | KF4's session | The usable total carries a dagger and the legend `† does not include: the checking amount` |
| KM6 | The week sheet for KF1 | The balances rows include `Checking`, `$200, counted` and `Savings`, `$500, not counted`, before `Usable total` |
| KM7 | The sheet's return block for KF1 with one cost | Line 9 is Food. Lines 10 and 11 are `Checking`, `$200, counted` and `Savings`, `$500, not counted`. With one action record, its summary is line 12 |
| KM8 | A calendar cell and day panel | The figure is the combined figure, KF1's Day 5 shows $190 (combined 19000), and the panel's debit reads `Food −$10 (cash)` |

### Paper and Continue (`return-values.test.ts`, `continue-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| KP1 | `toReturnValues` for KF1 with a Food cost | `bank` is `{ checking: { amount: known 20000, counted: true }, savings: { amount: known 50000, counted: false } }`. `replayReturnValues` of it equals the session's snapshot, field by field |
| KP2 | `toReturnValues` for the Dana and Renee sessions, and for any session with no bank | No `bank` key; deep-equal to the values before this ticket; every line number the same |
| KP3 | `returnLineNumbers` with no bank | Identical to the old result. With two accounts and one cost: bank `[10, 11]`, `next` 12 |
| KP4 | The printed return block for KP1 | Lines `Checking: $200, counted` and `Savings: $500, not counted` after the cost line |
| KP5 | A cost set to Bank only | Prints `Can be paid by: Bank only` and `Paid from: Bank`; replay stores `permitted` `bank` and `assigned` `bank` |
| KP6 | Continue my work: type the lines of KP4 and the rest of the sheet | The rebuilt session equals the original, and the picture's figures match the sheet's Check line |
| KP7 | Continue, the Checking tick on with no amount | N6 beside Checking |
| KP8 | A rejection at a bank line | Maps to that account's amount field, not a generic line |
| KP9 | The blank week sheet (cut 1) | The two rows and the changed hint of N21 |

### Update from today (`update-form.test.ts`)

| Row | State | Expected outcome |
|---|---|---|
| KU1 | The stored count has checking 20000 counted. Update with Checking `150` ticked | The new count has `bank.checking` `{ known 15000, counted: true }` and no savings; the old balance is gone |
| KU2 | The same, Checking left blank | N20 beside Checking; nothing saved |
| KU3 | The stored count has no account. Update with Savings `300`, unticked | The new count has `bank.savings` `{ known 30000, counted: false }` |
| KU4 | The stored count has no account. Update with nothing | No `bank` key |
| KU5 | Update with Checking "I don't know", ticked | Accepted; the picture is partial and says `does not include: the checking amount` |
| KU6 | An update on a later day with a bank cost due | The bank ledger starts from the new count and the cost is paid from it |

### Browser rows (`e2e/bank-accounts.spec.ts`, Chromium and WebKit)

The clock is `2026-12-01`. Every row runs under the privacy guard.

| Row | Journey | Expected outcome |
|---|---|---|
| KB1 | Start, "Work on my money", Next. Step 2: press Bank account, type Checking `200`, tick Count this money toward my plan, type Savings `500`, leave its tick off. Press Cash, type `40`. Next to step 3. Press Food, type `10`, Every day, Day 1, "Cash only". Finish | The money picture shows Usable total $240, Assets lines `Checking: $200, counted` and `Savings: $500, not counted`, and `Cash, card and bank` lists `Bank at the end of Day 14, Mon Dec 14` $200. Cash shows the first pocket to run short, Day 5 |
| KB2 | The same, Bank account green with `has answers` after the panel closes; `Remove Bank account` clears it | As ticket 44's rows QB3 and QB4 for this option |
| KB3 | Enter: Cash `40`, "Bank accounts" section: Checking `200` ticked, a cost Food `10` Every day, Day 1, "Bank only". Review | Bank pocket Day 14 $60; no unresolved section |
| KB4 | The same with the tick off | Usable total is cash only; the unresolved section lists Food with N12; the line N11 shows on the cost in Enter |
| KB5 | Checking "I don't know", ticked; Review | The total has a dagger and `does not include: the checking amount` |
| KB6 | Print the week sheet for KB1, then Continue my work from its lines | The same figures and the same Check line |
| KB7 | The privacy guard: seeds `731.19` as Checking, `268.43` as Savings, through Enter, the guided start, Update from today and Continue my work | No network request after the first load, nothing in any storage, `page.url()` unchanged, `history.state` equal to `{ app: true, screen, load }`, and `dropWork` clears the amounts |
| KB8 | Axe at `enter/bank`, `guided/bank`, `update/bank` | No violation and no duplicate control name at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text |
| KB9 | Keyboard only through Enter's Bank accounts section and the guided panel | Tab order is page order; both ticks reachable and named distinctly; focus ring visible; no sideways scroll at 320; no control under 44 by 44 |
| KB10 | Dana and Renee through the fictional examples and through the guided start (ticket 44's rows QB1 and QB11) | The PRD's figures, unchanged |

### Edge cases the rows above rest on

- Both accounts blank means no `bank` key anywhere: the snapshot, the draft's command, the forecast days, the return values and every printed line.
- An uncounted account never changes a figure and never makes one partial.
- A counted account of $0 is a known zero and is counted; it is not "no account".
- A counted account is in the usable total from the day of the count; nothing is added or taken on a later day except the costs set to Bank only.
- Cash is never reduced by a bank cost, and bank never pays a cash, card or "Cash or card" cost.
- A person who counts a bank balance and has costs set to "Needs a bank or another way" sees those costs unresolved still; the way to resolve one is to choose "Bank only".

## Tests whose pinned wording or path changes

| Test | Change |
|---|---|
| `guided-form.test.ts` rows QM8, QS-rows and the strings G20, G21, G24 (ticket 44) | Rewritten as rows KG1 to KG7. No expected oracle value changes |
| `e2e/guided-start.spec.ts` rows that tick "I have a bank account" | Press Bank account and fill the panel |
| `money-picture.test.ts`, `week-sheet.test.ts` rows that pin `Cash and card` | Unchanged for a session with no bank account (row KM2); a new row pins the heading with one |
| `words.test.ts` rows that list `permittedWords`, `assignedWords` and `unresolvedWords` by key | Gain the new key |
| `blank-week-sheet.test.ts` | Gains N21 (cut 1) |

## Readings

The ticket is built on these defaults. The owner confirms or changes each at Gate 3.

| Reading | Default taken |
|---|---|
| "Checking or savings if they chose (they may have both)" | Two optional accounts, each with its own amount and its own count choice |
| "The option to count this money toward the plan" | A tick per account, unticked at the start |
| A counted balance is "money I have now" | It enters the usable total on Day 1 like cash, with no hold, delay or fee worked out. The figure is what the person typed |
| A bill paid from the bank | The new "Bank only" choice. "Needs a bank or another way" is unchanged and stays unresolved |
| "I don't know" on a counted account | Left out of the figure, which is partial and says so |
| An account that is not counted | Listed, in no figure, makes nothing partial |
| The bank pocket on the calendar | Folded into the combined figure the calendar already draws; the day panel names the bank as the way a cost is paid |
| An account name, a bank name or a number | Never asked |

## Not in this ticket

- A transfer, a withdrawal from the bank, a deposit, interest, a bank fee, overdraft, a minimum balance, a hold or a pending item.
- A bank link, a login, an import, or any request to a bank.
- An account number, an account name, a bank name or a joint-account flag.
- A bank pocket in "Cash or card" costs, or a way to pay one cost from several pockets.
- Expected pay that arrives in a bank account (still expected pay, still not counted).
- A change to the card's rules, the plan length or the monthly schedule.
- A change to Dana's or Renee's figures.

## Questions for the owner

None blocks building. Each has a default.

1. Should "Count this money toward my plan" start ticked? **Default: unticked.** The alternative saves a tap and risks counting money the person meant to keep out.
2. Should an uncounted account appear in the figures' "does not include" lines? **Default: no.** It is listed under Assets only, because the person chose to leave it out.
3. Should a bill paid from "either cash or bank" be possible? **Default: no.** "Cash or card" stays as it is, and the person picks the pocket that pays.
4. Is one combined bank pocket enough, or should checking and savings run as two pockets that each pay their own costs? **Default: one pocket.**

## Proposed changes to DESIGN.md, CONTEXT.md and the rules

Proposed, not made. The coordinator edits them.

- `CONTEXT.md`, Domain terms: change Pocket to "Cash, card or bank. Each is its own balance and none can pay for another's costs"; add "Bank pocket | The sum of the checking and savings balances the person chose to count. It is entered by hand, never linked, and is reduced only by costs set to Bank only"; "Bank only | A way to pay a cost that draws on the bank pocket. 'Needs a bank or another way' is still unresolved".
- `CONTEXT.md`, Key decisions: "A bank balance counts toward the plan only when the person chooses it, and a cost can be set to Bank only | The owner asked for it, in place of the PRD's FR03 sentence on bank-balance engines; it adds a typed starting balance and no linking | 2026-12-04".
- `.agents/rules/product-invariants.md`, rule 2: "Cash, card and bank stay separate. ... A payment route that is unknown or needs a bank or another way stays unresolved; a cost set to Bank only is paid from a counted bank pocket, and stays unresolved when none is counted; never assign any of them to cash."
- `DESIGN.md`, Words: the unresolved reasons list gains "set to bank, and no bank money is counted".

## For the tickets after this one

- Ticket 47 (plan end date) can be built before or after this ticket; they touch the same files and are serial. It does not need this one.
- Tickets 34 and 35 do not list this ticket in "Blocked by". If it is built, ticket 34's walk gains a bank journey (rows KB1, KB6); if it is not, nothing changes.
- Ticket 31's audit and ticket 30's fixture cover `enter/bank`, `guided/bank` and `update/bank` on the final build, if this ticket is built.
- Ticket 33 (the README) names bank accounts only if this ticket is built.
- Ticket 20 (deferred, the release-card and banking guide) asks banking questions; it does not read the bank pocket.

## Comments

- Drafted 2026-12-04 by the planning session for the owner's words of the same day, from the built code in `src/packages/domain/`, `src/ui/screens/enter/`, `src/ui/screens/guided/`, `src/ui/screens/money/`, `src/ui/screens/update/`, `src/ui/screens/continue/` and `src/packages/sheets/`, while ticket 45 was being built (so the domain files were being edited and the forecast section of this ticket reads their state at the start of Dec 4). Nothing was built, run or committed. The figures in the rows were worked out by hand and are for the builder to check with a test first.
- Could not determine: whether ticket 45's builder changes `stepLedgers`'s occurrence code in a way that moves the lines this ticket adds to (the builder reads the merged file first); how many tests build a `MoneySnapshot`, `UpdateSnapshotInput` or `SnapshotInput` by hand (the new keys are optional, so none should change); whether `calendar-grid.ts`'s `debitHow` is read by any file that switches on its text; whether any spec presses the guided "I have a bank account" box by role.
- Ticket 44 is amended to name this ticket (its Comments and decision 16), so it builds first without it and this ticket rewrites step 2's Bank account option afterwards.
- The decisions in "Coordinator's decisions" are the coordinator's by recommendation, for the owner's read at Gate 3.

- 2026-12-04: the owner approved the rule 2 change ("Yes, change it"); `.agents/rules/product-invariants.md` was updated in 98e554d. Ticket 47 is done, so plan lengths are 1 to 180 days.
- Done 2026-12-05: `vp run check` exit 0 on the working tree over 0ccb63e (2007 unit tests in 104 files, 5 todo; export checks pass; Chromium 623 passed, 2 skipped; WebKit 621 passed, 4 skipped; a11y coverage verified).
  - Matrix: KA, KF, KW, KE, KG, KM, KP, KU and KB rows; strings N1 to N23 pinned literally in KW3 with the banned-phrase scan. The Dana and Renee oracles are untouched; a session with no bank account prints and returns byte-identical values.
  - Owner questions 1 to 4 took their defaults: the count tick starts unticked; an uncounted account is listed under Assets only; no "cash or bank" way; one combined bank pocket.
  - Builder's departures, accepted by the coordinator: the tick's accessible name is an `aria-label` ("Count this money toward my plan, checking"), because a hidden span gave Chromium a stray space; KB8 and KB9 use the `*/filled` a11y labels, because the DESIGN.md state list is closed; `formatMoney`'s missing-entry key now includes the account, so checking and savings no longer collapse into one line.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5; builder Sonnet 5.5), approve with fixes, no blocker. Fixed: Update no longer shows the N4 "Leave this blank" hint under a stored account it then refuses blank (KB8 asserts it is absent); KU1's name no longer claims a savings drop it does not check. Left as nits: a bank rejection maps to Checking in `fieldOfName` (unreachable today, since form errors catch it first); N15's constant is pinned but the legends render from `bankAccountWords`; the N5 and N11 notes are not tied by `aria-describedby`.
  - Applied the proposed CONTEXT.md and DESIGN.md changes, together with ticket 47's, which had not been made.
  - For the owner at Gate 3: Update's count ticks start off, so re-typing a counted account without ticking again uncounts it and its Bank only costs turn unresolved (N5 shows).
  - Unverified: the 320, 360 and 1280 px renders by eye; WebKit tab order uses Alt+Tab, not a real Safari keyboard.
