# 15: Enter costs with dates, methods, kinds

**What to build:** On the Enter money and costs screen a person adds the costs that have to be met: what each one is, its amount, whether it falls on one day, every day or has no date yet, how it can be paid, which pocket pays it when either can, and what kind of cost it is. A cost that needs a bank, or whose way to pay is not known, is kept and marked unresolved. The person can change or remove a cost. Pressing Review my money picture saves everything and shows the first short day and the gap. A person who types Dana's fictional figures by hand gets the same picture as the loaded example: $33 at the end of Day 7, a first short day on Day 11 at −$7, and −$37 at the end of Day 14.

**Blocked by:** 14

**Status:** done

**Claimed by:** claude@local, 2026-12-01

**Baseline:** 74da4452d8edfd13632ebfb9bf62392c2f97d610

**Phase:** 2

**Verify:** 2

**Decision references:** spec: Domain model (`DatedCost`, the cost kinds); Forecast rules (one pocket per cost, owed later, unscheduled, the table of unknowns); Sheets and print (the return block table, lines 9 and on, which set the fields of a cost); Shared parts and accessibility; Privacy by construction (the seeded journey); Open Points rows on Dana's pockets, on the two lines beneath the headline, and on a day outside the plan; Testing Decisions (the acceptance table, rows 3, 5 and 6); Phases (the phase 2 Exit). PRD: FR02, FR03, AC3, AC5 (a bank-required or unknown route), AC6 (a changed future food cost), the Dana and Renee fixtures. `DESIGN.md`: Words; Screens (Enter money and costs, sketch w4); States (Partial, Unresolved, Error); Acceptance (the row on a partial figure). `.agents/rules/product-invariants.md`: 1, 2, 4, 5. Ticket 03: Types, the cost checks, Fixtures. Ticket 04: the matrix of permitted and assigned payment methods. Ticket 05: `ReturnSchedule`. Ticket 10: `money-picture.ts`, the section "Words shared with the entry screen and paper". Ticket 14: the parts, `entry-form.ts`, the Screen section. Review round 2: F108 (the matrix reaches the form).

- [x] `src/packages/domain/words.ts` gains the five maps and `describeCost` from the Words section, and `index.ts` exports them.
- [x] `src/ui/screens/money/money-picture.ts` from ticket 10 reads `permittedWords`, `assignedWords` and `unresolvedWords` in place of its own literals, as the Words section says. Rows M1 to M13 of ticket 10 still pass with no change to their expectations, and no text on the money picture changes.
- [x] `entry-form.ts` gains `CostDraft`, the `costs` field and the functions in the Entry form section, and `submitEntry` follows the added steps.
- [x] The screen shows the section `Costs I need to cover` as the Screen section describes, after `Pay I expect` and before the foot of the form.
- [x] The named check passes: `pnpm check` runs the browser suite `enter-costs` (file `e2e/enter-costs.spec.ts`), and its row C1 reproduces Dana from typed input.
- [x] Row C1 writes the number of field entries it made to `artifacts/entry-count.txt`, counted by the helper in the Counting section.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values are literals from the PRD's Dana and Renee tables, or plain sums of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] The form never chooses a pocket for a cost that accepts either, and never sends `cash` or `card` for a cost that needs a bank or whose way to pay is not known.
- [x] A failed Review leaves the session the same object and leaves every typed value on the screen.
- [x] The seeded journey in the `privacy-guard` suite types the two seeds in the Seeds section and still passes.
- [x] The suites `amount-input` and `enter-balances` from ticket 14 still pass with no change to their expectations.
- [x] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

`<entry>` is the screen id from ticket 06's table, as in ticket 14.

| File | Change |
|---|---|
| `src/packages/domain/words.ts` | Add the five maps and `describeCost` |
| `src/packages/domain/index.ts` | Export the new names |
| `src/packages/domain/words.test.ts` | New. Rows D1 to D8 |
| `src/ui/screens/money/money-picture.ts` from ticket 10 | Changed: the pay part of a cost line reads `permittedWords` and `assignedWords` (`Can be paid by: <word>`, then `. Paid from: <word>` when the cost can be paid either way), and each unresolved line reads `unresolvedWords` (label + `: ` + word + `.`). The words are the same as ticket 10's literals, so no text on the money picture changes |
| `src/ui/screens/<entry>/entry-form.ts` | Add `CostDraft`, `costs`, the cost functions and the cost steps of `submitEntry` |
| `src/ui/screens/<entry>/entry-form.test.ts` | Add rows G1 to G20 |
| `src/ui/screens/<entry>/` | The costs section of the screen |
| `e2e/support/entry-count.ts` | New. The counting helper |
| `e2e/enter-costs.spec.ts` | New. Rows C1 to C12 |
| The seeded journey in the `privacy-guard` suite | Add the two seeds |

## Words

```ts
// added to src/packages/domain/words.ts
import type { AssignedPocket, CostKind, IssuerRelation, PermittedMethod, PlanWindow, UnresolvedWhy } from './types'
import type { ReturnCost } from './return-values'

export const permittedWords: Record<PermittedMethod, string> = {
  cash: 'Cash only', card: 'Card only', either: 'Cash or card',
  otherOrBank: 'Needs a bank or another way', unknown: "I don't know" }
export const assignedWords: Record<AssignedPocket, string> =
  { cash: 'Cash', card: 'Card', unassigned: 'Not decided' }
export const costKindWords: Record<CostKind, string> = {
  everyday: 'Everyday (food, transport or contact)',
  voluntaryHousehold: 'Household payment I choose to make',
  currentCardMinimum: 'Credit card minimum',
  otherBill: 'Another bill',
  oldDormant: 'Old or dormant debt',
  collector: 'Debt with a collector',
  courtOrdered: 'Court-ordered payment',
  uncertain: 'Not sure' }
export const issuerWords: Record<Exclude<IssuerRelation, 'notApplicable'>, string> =
  { original: "The card's issuer", other: 'Someone else', unknown: "I don't know" }
export const unresolvedWords: Record<UnresolvedWhy, string> = {
  unassigned: 'not assigned to cash or card',
  needsBankOrOther: 'needs a bank or another way to pay',
  methodUnknown: 'way to pay not known',
  cardNotUsable: 'set to card, and no card can be used' }

/** One line of words for a cost. The collapsed row on the entry screen and, from ticket 23,
 *  the cost lines of the return block both print it. */
export function describeCost(cost: Omit<ReturnCost, 'line' | 'label'>, plan: PlanWindow): string
```

`describeCost` joins these parts with `; `, in this order:

1. The amount, from `formatAmount`.
2. The schedule. Once: `One day: ` and `dayLabel(plan, date)`. No date: `No date yet`. Daily with a last day of `planEnd`: `Every day from <dayLabel of first> through plan end`. Daily with a fixed last day: `Every day from <dayLabel of first> through <dayLabel of last>`.
3. `Can be paid by: ` and the word from `permittedWords`.
4. `Paid from: ` and the word from `assignedWords`.
5. `Kind: ` and the word from `costKindWords`.
6. Only when the kind is `currentCardMinimum`: `Bill from: ` and the word from `issuerWords`.

### The money picture reads the maps

Ticket 10 wrote these words as literals in `money-picture.ts`, in its section "Words shared with the entry screen and paper", because `words.ts` did not exist in phase 1. This ticket swaps them for the maps:

- The pay part of a cost line is `Can be paid by: ` and the word from `permittedWords`. When `permitted` is `either` it goes on with `. Paid from: ` and the word from `assignedWords`.
- Each unresolved line is the label, `: `, the word from `unresolvedWords` and `.`.

The map values equal ticket 10's literals letter for letter, which row D8 checks, so the money picture reads the same before and after. The joining words, the full stops and every other part of `money-picture.ts` stay as ticket 10 wrote them. `money-picture.test.ts` is not edited.

## Entry form

```ts
// added to src/ui/screens/<entry>/entry-form.ts
import type { AssignedPocket, CostId, CostInput, CostKind, PermittedMethod } from '../../../packages/domain'

export type CostDraft = {
  id: CostId | null            // null for one not saved yet
  key: string                  // the id, or 'newc1', 'newc2' and so on for an unsaved one
  label: string
  amount: MoneyDraft
  when: 'once' | 'daily' | 'noDate'
  on: DayDraft                 // read when `when` is 'once'
  first: DayDraft              // read when `when` is 'daily'
  last: DayDraft               // read when `when` is 'daily'
  permitted: PermittedMethod | null   // null means not chosen yet
  assigned: AssignedPocket     // read when permitted is 'either'
  kind: CostKind
  issuer: 'original' | 'other' | 'unknown' | null   // read when kind is 'currentCardMinimum'
}
// EntryDraft gains:  costs: CostDraft[]

export function newCostDraft(key: string): CostDraft
export function setCostPermitted(cost: CostDraft, permitted: PermittedMethod): CostDraft
export function setCostKind(cost: CostDraft, kind: CostKind): CostDraft
export function costInputOf(cost: CostDraft):
  | { ok: true; input: CostInput }
  | { ok: false; errors: FieldError[] }
```

Field keys for a cost: `c:<key>:label`, `c:<key>:amount`, `c:<key>:when`, `c:<key>:on`, `c:<key>:first`, `c:<key>:last`, `c:<key>:permitted`, `c:<key>:assigned`, `c:<key>:kind`, `c:<key>:issuer`.

- `newCostDraft` returns: label `''`, a blank `typed` amount, `when` `once`, `on` and `first` `{ kind: 'none' }`, `last` `{ kind: 'planEnd' }`, `permitted` null, `assigned` `unassigned`, kind `everyday`, issuer null.
- `setCostPermitted` sets `permitted` and sets `assigned` back to `unassigned`.
- `setCostKind` sets `kind`, and sets `issuer` to null when the new kind is not `currentCardMinimum`.
- `toEntryDraft` gains one `CostDraft` for each stored cost, in stored order, with `key` equal to its id. A once cost with a known date is `when: 'once'`, with `on` of kind `day` when the date is inside the plan and `other` when it is after the plan end. A once cost with no date is `when: 'noDate'`. A daily cost is `when: 'daily'` with `first` of kind `day` and `last` of kind `planEnd` or `day`. `permitted`, `assigned` and `kind` are copied. `issuer` is the stored value, or null when it is `notApplicable`.
- `setDraftPlan` from ticket 14 also resets the `on`, `first` and `last` of every cost when their `day` date leaves the plan.

### costInputOf

These checks run in the order of the fields. Every failing check adds an error.

| Field | Check | Message |
|---|---|---|
| `c:<key>:amount` | `amountOfDraft` fails | The four amount messages of ticket 14 |
| `c:<key>:on` | `when` is `once` and `on` is `none` | `Choose the day, or choose No date yet.` |
| `c:<key>:on` | `when` is `once` and `on` is `other` with an empty date | `Enter the date.` |
| `c:<key>:first` | `when` is `daily` and `first` is `none` | `Choose the first day.` |
| `c:<key>:last` | `when` is `daily` and `last` is `none` | `Choose the last day.` |
| `c:<key>:permitted` | `permitted` is null | `Choose how this can be paid.` |

When no check fails, the input is built like this:

- `label` is the draft's label as typed. `apply` trims and checks it.
- `amount` is the amount from `amountOfDraft`.
- `schedule`: `once` gives `{ kind: 'once', on: { kind: 'known', date } }`. `noDate` gives `{ kind: 'once', on: { kind: 'unknown' } }`. `daily` gives `{ kind: 'daily', first, last }`, where `last` is `{ kind: 'planEnd' }` or `{ kind: 'date', date }`.
- `assigned`: `cash` when `permitted` is `cash`. `card` when it is `card`. The draft's `assigned` when it is `either`. `unassigned` when it is `otherOrBank` or `unknown`.
- `issuer`: `notApplicable` unless the kind is `currentCardMinimum`. For that kind it is the draft's issuer, or `unknown` when the draft's issuer is null.

### submitEntry, added steps

- Step 1 also runs `costInputOf` on every cost, after the checks for expected pay, in draft order.
- Step 2 gains three commands. `removeCost`, for each stored cost whose id is in no draft, is built first of all, before `removeWithdrawal`. `editCost`, for each draft with an id whose input differs from the stored cost in label after trimming, amount, schedule, permitted, assigned, kind or issuer, is built after `addWithdrawal`. `addCost`, for each draft with no id, in draft order, comes next. The income commands stay last.
- Step 3 gains these rows. `<N>` in the fourth row is the plan's length.

| Rejection | Field | Message |
|---|---|---|
| `labelEmpty` | `c:<key>:label` | `Write what this cost is.` |
| `labelTooLong` | `c:<key>:label` | `Keep this to 60 characters or fewer.` |
| `dateBeforePlanStart` from a cost command | `c:<key>:on` | `This date is before Day 1. Choose Day 1 or later.` |
| `dayOutsidePlan` | `c:<key>:first` or `c:<key>:last`, as the rejection names | `Choose a day inside the plan.` |
| `rangeReversed` | `c:<key>:last` | `The last day is before the first day.` |
| `assignmentNotPermitted` | `c:<key>:assigned` | `This cost cannot be paid from that pocket. Choose again.` |
| `dateInvalid` | The field the rejection names | `Enter a real date.` |
| Any other rejection | `c:<key>:label` | `This could not be saved. Check this part and try again.` |

Because the plan is set before the costs are edited, a person who shortens the plan to 14 days and moves a cost's last day inside it in one Review gets the `planLengthInUse` message from ticket 14. They change the cost, press Review, and then shorten the plan.

## Screen

The section heading is `Costs I need to cover`. It sits after `Pay I expect`.

- The fixed line: `List what has to be paid in this plan. A cost with no pocket to pay it stays unresolved and still counts in the gap.`
- A list with one row for each cost in the draft. One cost at a time is open. The others are closed.
- A closed row shows the label in bold, then `describeCost` for the input that `costInputOf` builds, with the draft's plan. When `costInputOf` fails, or the plan start is not a valid date, the row shows the label and the words `not finished`. It has two text buttons, `Change` and `Remove`, whose accessible names are `Change <label>` and `Remove <label>`. `Change` opens the row and closes any other. `Remove` takes the cost out of the draft.
- A text button `Add a cost` adds a `newCostDraft`, opens it, closes any other, and moves focus to its first field.
- An open row is a boxed group with the legend `Cost`, holding these fields in order, and ending with the text button `Close this cost`, which closes the row and checks nothing:

| Field id | Part | Label or legend | Options and rules |
|---|---|---|---|
| `c:<key>:label` | `TextField` | `What it is` | `maxLength` 60. Hint: `A word or two, such as Food or Bus. No names or account numbers.` |
| `c:<key>:amount` | `MoneyField` | `Amount`, or `Amount each day` when `when` is `daily` | With `I don't know` |
| `c:<key>:when` | `StatusChoice` | `When` | `One day`, `Every day`, `No date yet`, for `once`, `daily`, `noDate` |
| `c:<key>:on` | `DayPicker` | `Day` | Only when `when` is `once`. Every plan day, with the other-date option `A date after the plan ends` and the field label `Date` |
| `c:<key>:first` | `DayPicker` | `First day` | Only when `when` is `daily`. Every plan day |
| `c:<key>:last` | `DayPicker` | `Last day` | Only when `when` is `daily`. Every plan day, with the plan-end option `Through plan end` |
| `c:<key>:permitted` | `StatusChoice` | `Can be paid by` | From `permittedWords`, in the order cash, card, either, otherOrBank, unknown. Calls `setCostPermitted` |
| `c:<key>:assigned` | `StatusChoice` | `Paid from` | Only when `permitted` is `either`. From `assignedWords`, in the order cash, card, unassigned. Hint: `One pocket pays the whole cost. To pay part from each, add two costs.` |
| `c:<key>:kind` | `StatusChoice` | `What kind of cost` | From `costKindWords`, in the order of the `CostKind` type. Calls `setCostKind` |
| `c:<key>:issuer` | `StatusChoice` | `Who the bill is from` | Only when the kind is `currentCardMinimum`. From `issuerWords`, in the order original, other, unknown |

- When `permitted` is `otherOrBank` or `unknown`, this fixed line shows under `Can be paid by`: `Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.`
- When a Review fails and the first field with an error is in a closed row, that row opens before focus moves to the field.
- With no cost in the draft, the section shows the fixed line and the `Add a cost` button only.

## Counting

`e2e/support/entry-count.ts` exports a small wrapper that the Dana case uses for every value it types or chooses: one count for each text or date it fills, each option it selects in a list, each radio it chooses and each checkbox it ticks. Pressing a button is not counted, and a value left at its starting choice is not counted. At the end of row C1 the test writes the total as one line, `Dana original, first entry: <count> field entries`, to `artifacts/entry-count.txt`. Ticket 25 records the number. The test does not fail on it.

## Seeds

The seeded journey gains one cost with the label `SEED-LABEL-KQ7` and the amount `86.57`.

## I/O and edge cases

Amounts are dollars as the PRD prints them. "Dana typed" means this draft, built from the empty-session draft for 2026-12-01: 14 days, cash `140`, card `38`, access `Available`; expected pay on the typed date 2026-12-15 with amount `I don't know`, usable day `I don't know`, method left at `I don't know` and confirmed `No`; then four costs in this order. Food: `6`, every day from Day 1 through plan end, cash or card, not decided, everyday. Bus: `4`, every day from Day 1 through plan end, cash only, everyday. Contact: `15`, one day, Day 1, cash or card, not decided, everyday. Family contribution: `60`, one day, Day 5, cash only, household payment I choose to make.

| Row | Input or state | Expected outcome |
|---|---|---|
| D1 | `describeCost` for Dana's food cost on the 14 day plan from 2026-12-01 | `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)` |
| D2 | `describeCost` for Dana's family contribution | `$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make` |
| D3 | `describeCost` for Renee's credit card minimum | `$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer` |
| D4 | A daily cost of $10 from 2026-12-08 through a fixed 2026-12-10, cash only, everyday | `$10; Every day from Day 8, Tue Dec 8 through Day 10, Thu Dec 10; Can be paid by: Cash only; Paid from: Cash; Kind: Everyday (food, transport or contact)` |
| D5 | A cost with amount `unknown`, no date, permitted `otherOrBank`, kind `otherBill` | `I don't know; No date yet; Can be paid by: Needs a bank or another way; Paid from: Not decided; Kind: Another bill` |
| D6 | A once cost of $20 dated 2026-12-20 on the 14 day plan, card only, everyday | `$20; One day: Sun Dec 20, 2026; Can be paid by: Card only; Paid from: Card; Kind: Everyday (food, transport or contact)` |
| D7 | Each of the five maps | Has exactly the keys of its type and the strings in the Words section |
| D8 | The three maps the money picture reads, against the literals in ticket 10's section "Words shared with the entry screen and paper" | `permittedWords`: `cash` is `Cash only`, `card` is `Card only`, `either` is `Cash or card`, `otherOrBank` is `Needs a bank or another way`, `unknown` is `I don't know`. `assignedWords`: `cash` is `Cash`, `card` is `Card`, `unassigned` is `Not decided`. `unresolvedWords`: `unassigned` is `not assigned to cash or card`, `needsBankOrOther` is `needs a bank or another way to pay`, `methodUnknown` is `way to pay not known`, `cardNotUsable` is `set to card, and no card can be used`. The test writes each string as a literal and does not read it from `money-picture.ts` |
| G1 | Dana typed, submitted against `emptySession` | ok. The session deep-equals `danaExampleSession` with `fictional` set to null. `toForecastInput` of it deep-equals `danaOriginal`. Its forecast gives combined Day 7 $33, Day 14 −$37, `firstShortDay` Day 11 at −$7 and `gapCents` 3700 |
| G2 | Renee typed: 14 days from 2026-12-01, cash `150`, `No card`; Essentials `10` every day through plan end, cash only, everyday; Credit card minimum `40`, one day, Day 9, cash only, kind credit card minimum, bill from the card's issuer | ok. The session deep-equals `reneeExampleSession` with `fictional` set to null. Its forecast gives Day 9 $20, Day 11 $0, Day 13 −$20, Day 14 −$30 and `firstShortDay` Day 12 at −$10 |
| G3 | Dana typed with cash `40`, card `140`, no expected pay, and Food and Contact paid from Card | ok. The session deep-equals `danaPreWithdrawalCardFoodSession` with `fictional` set to null. Its forecast gives Day 5 cash −$40 and Day 5 card $95, and `pocketShortfall` is cash, Day 5, −$40 |
| G4 | `toEntryDraft(danaExampleSession, '2026-12-01').costs` | Four drafts with keys `c1` to `c4`. Food: `when` `daily`, `first` day 2026-12-01, `last` `planEnd`, `permitted` `either`, `assigned` `unassigned`, kind `everyday`, issuer null. Family contribution: `when` `once`, `on` day 2026-12-05, `permitted` `cash` |
| G5 | The draft of `danaExampleSession`, submitted unchanged | ok. `commands` is empty and `session` is the same object |
| G6 | The draft of `danaExampleSession` with the food amount changed to `5` | ok. `commands` is one `editCost` for `c1`. The cost ids are unchanged |
| G7 | The draft of `danaExampleSession` with Contact removed | ok. `commands` is one `removeCost` for `c3`. The other three costs keep their ids |
| G8 | A new cost with `when` `once` and no day chosen; then the same cost with `when` `noDate` | First: error on `c:newc1:on`, `Choose the day, or choose No date yet.` Second: ok, and the forecast lists the cost in `unscheduled` |
| G9 | A new cost of `20`, one day, typed date `2026-12-20`, cash only | ok. The forecast lists it in `owedLater` on 2026-12-20 with a known $20, and the Day 14 figure does not include it |
| G10 | A new cost of `20`, one day, typed date `2026-11-30` | Not ok. Error on `c:newc1:on`: `This date is before Day 1. Choose Day 1 or later.` The session is the same object |
| G11 | A new cost with nothing chosen for Can be paid by | Error on `c:newc1:permitted`: `Choose how this can be paid.` |
| G12 | A new cost with the label `''`; and with a label of 61 characters | `Write what this cost is.` and `Keep this to 60 characters or fewer.`, each on `c:newc1:label` |
| G13 | A new daily cost with first day 2026-12-10 and last day 2026-12-05 | Error on `c:newc1:last`: `The last day is before the first day.` |
| G14 | `setCostPermitted` to `cash` on a draft that was `either` with `assigned` `card` | `assigned` is `unassigned`, and `costInputOf` builds `assigned` `cash` |
| G15 | A cost of kind `currentCardMinimum` with no issuer chosen; then `setCostKind` to `everyday` on a draft whose issuer was `original` | First: the built issuer is `unknown`. Second: the draft's issuer is null and the built issuer is `notApplicable` |
| G16 | A 21 day plan with a daily cost whose fixed last day is 2026-12-18, saved. Then the draft with `lengthDays` 14 | Not ok. One error on `lengthDays`: `A cost or withdrawal is dated after Day 14. Change or remove it first, then choose 14 days.` The session is the same object |
| G17 | A cost with `I don't know` ticked on its amount; and a cost with the amount left blank | Stored amounts `unknown` and `notEntered`. Neither is zero, and the combined figure is partial with `costAmountMissing` from the cost's day on |
| G18 | The draft of `danaExampleSession` with Food's last day changed to Day 7 and a new cost Food, `4`, every day from Day 8 through plan end, cash or card, not decided, everyday. Then the result's own draft submitted again unchanged | First: ok. The forecast gives combined Day 7 $33, Day 14 −$23 and `firstShortDay` Day 12 at −$7. Second: `commands` is empty and the session is the same object, so the change counts once |
| G19 | A cost Rent, `20`, one day, Day 3, `Needs a bank or another way`, on a plan with cash `100` and `No card` | ok. The stored `assigned` is `unassigned`. Combined Day 3 to Day 14 is partial $80 with `methodUnresolved`, `unresolved` holds the cost with why `needsBankOrOther`, and cash is complete $100 on every day |
| G20 | Dana typed with the Food amount `abc` and the Bus label `''` | Not ok. One error, on the Food amount. The label is checked by `apply`, which does not run while a form check fails |
| C1 | Type Dana typed through the screen and press Review my money picture | The money picture shows `−$37 short`, `Day 11, Fri Dec 11` and `−$7 short`, and names Food and Contact under the heading `Payment method unresolved`. Its main content reads the same as the money picture of the loaded Dana example, read earlier in the same test, apart from the fictional note, which the typed picture does not show. The strip does not read FICTIONAL. The entry count is written to `artifacts/entry-count.txt` |
| C2 | Type cash `40`, card `140`, `Available`, and Dana's four costs with Food and Contact paid from `Card` | The money picture shows the cash pocket short first: `Day 5, Sat Dec 5` and `−$40 short` |
| C3 | Type cash `100`, `No card`, and a cost Phone with `I don't know` ticked on its amount, one day, Day 3, cash only | The money picture shows `$100` with the line `does not include: Phone, amount not known` |
| C4 | Type cash `100`, `No card`, and a cost Rent, `20`, one day, Day 3, `Needs a bank or another way` | The entry screen shows `Neither pocket can be shown to pay this. It stays unresolved and still counts in the gap.` The money picture shows `$80` with the line `payment method unresolved: Rent`, and lists Rent as unresolved |
| C5 | Load the Dana example, open `Change my money and costs`, change Food's last day to `Day 7, Mon Dec 7`, add Food `4` every day from `Day 8, Tue Dec 8` through plan end, cash or card, and Review. Then open the entry screen again and Review with no change | The money picture shows `−$23 short` and `Day 12, Sat Dec 12` both times. The strip still reads FICTIONAL |
| C6 | On Dana typed, before Review, type `abc` as the Bus amount and press Review | The screen stays, the Bus row is open, `Enter an amount in dollars, such as 12 or 12.50.` shows beside its amount, the summary reads `1 thing to fix. Nothing was saved yet.`, and the other three costs and the balances still show what was typed |
| C7 | After C1, open the entry screen | Four closed rows show. The Food row reads `Food` and `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)` |
| C8 | After C1, press `Remove Contact` and Review | The money picture shows `−$22 short`, which is −$37 with the $15 contact cost taken out |
| C9 | Add a cost Deposit, `20`, one day, `A date after the plan ends`, typed 2026-12-20, cash only, to cash `100` and `No card` | The money picture shows `$100` and lists Deposit as owed after the plan ends |
| C10 | Add a cost with `No date yet`, amount `20`, cash only, to cash `100` and `No card` | The money picture shows `$100` with the line `does not include: ` followed by the cost's label and `, no date` |
| C11 | C1 done with the keyboard only, at 360px wide | Every control is reached and used with the keyboard, and the money picture shows `−$37 short` |
| C12 | The seeded journey adds the cost `SEED-LABEL-KQ7` with amount `86.57` and presses Review | The privacy guard reports no request beyond same-origin static GETs, no storage write, the origin as the address, and no seed in `history.state` |

## Comments

- Done 2026-12-01: `vp run check` exit 0 on fec8c7e, rerun by the coordinator (607 unit tests in 37 files, 185 Chromium browser tests, 184 on WebKit with P9 skipped; first load 103,711 bytes gzip); matrix: D1 to D8 in `words.test.ts`, G1 to G23 in `entry-form.test.ts`, C1 to C11 and C13 to C15 in `e2e/enter-costs.spec.ts`, C12 as the seeded journey in `e2e/privacy-guard.spec.ts`, all tested; entry count: Dana original, first entry, 27 field entries against the ceiling of 40; review: code review by the reviewer agent on opus at 564a6bc, approve with follow-ups, no blocker, fixed in fec8c7e (a cost's date error now shows beside its date, every row with an error opens, row C15 added). Departures: rows G21 to G23 and C13 to C15 were added; ticket 14's F1 gained `costs: []` and its B12 gained the stop `Add a cost`, so `enter-balances` did change in those two expectations; a cost with an empty label reads `New cost` in its closed row and button names; focus moves on purpose on Change, Close and Remove; G16 sets `lengthDays` directly and C15 covers the path a person takes; the open-row state is a list. Owner's decision on 2026-12-01: a cost day that leaves the plan when the plan shortens is cleared and asked again, as this ticket says, and is not kept as a date after the plan. Open: several empty rows share the names `Change New cost` and `Remove New cost`; the seed `86.57` has the cents form `8657`, which a future browser build number in the User-Agent could match. Deployed to the demonstration address on the owner's word, `build-commit` fec8c7e.
