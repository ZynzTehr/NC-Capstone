# 54: More than one income, and income that repeats

**What to build:** A person can list up to six expected incomes, and each one can be paid one time, every week, every 2 weeks or every month. Today the product keeps one `IncomeExpectation`, treats it as one payment, and the guided start says "This site keeps one expected income, the one expected first. The others are not counted." Each income gets a kind (Pay from a job, Social Security or disability, Unemployment, Other income), an amount that may be unknown, a first pay day that may be unknown, a day it can be used, how it is paid, and how often.

Expected income is still in no figure (invariant 2). What changes is what is written down and marked:

- the calendar marks every pay day it draws;
- the "Back on track if my income arrives" ring adds every payment whose day is on or before the ring's day;
- the food help section's income this month is the sum of the payments due from Day 1 to Day 30;
- Enter's "Pay I expect" part becomes a list with the same fields as the guided start;
- the guided start keeps every income box that holds an answer, and gains "How often" and "Add another income";
- on paper each income is its own line 8.

A session with one one-time Pay from a job income prints and returns byte for byte as it does today, so no line of Dana's or Renee's sheets changes and no file of their fixtures is edited. An income of another kind, or one that repeats, prints its kind and how often (decisions 14 and 15).

**Built in three stages, and it can stop after stage 1 or stage 2.** See Size and schedule risk.

**Blocked by:** 53, 55

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-06

**Baseline:** 00ad080

**Phase:** 3

**Verify:** 3

**Decision references:** the owner's words of 2026-12-05, about the Enter page: "this is on the enter page. should we still have the time i counted it, pay i expect(can't even pick a date) and withdrawls? it doesn't even reflect the info put in before, we also don't have options to set payments for a job as one time, weekly, or bi-weekly(we can't assume its just a one time thing) people are also freelancing sometimes and have multiple payents coming in, we should be able to add other payments comming in if they exist". This ticket takes the part from "we also don't have options" to the end. The first part is answered under Not in this ticket. The owner confirmed on 2026-12-05 that "every month", meaning the same date each month, is enough ("yes that enough"). The coordinator's intended shape of 2026-12-05 (any number of incomes, the four kinds, one time / every week / every 2 weeks / every month, never counted), and the coordinator's rulings of the same day on the first draft of this ticket. `docs/product/PRD.md`: FR03 ("Expected pay and pending, approved-but-unissued or restricted food benefits never enter cash/card balances"), the data row "IncomeExpectation | Amount, expected/usable dates, method, confirmation; never projected in Phase 1", "expected-income scenarios" under Phase 2 after capstone, and both fixture tables. `DESIGN.md`: Colour (the ring), Words, States, Print, Interaction and accessibility. `CONTEXT.md`: the Key decision of 2026-12-04 on the ring. Product invariants 1, 2, 4, 5, 6, 9; authored-content rules 6 and 7. Tickets 43, 44, 46, 47, 48, 51, 52, 53 (its decisions 7 and 8).

## What the coordinator's readers found

- `Session.income` is one `IncomeExpectation | null` (`types.ts`): `amount`, `expectedOn`, `usableOn`, `method`, `confirmed`. It has no kind and no schedule. `ForecastInput` has no income field and `forecast.ts` never names income, so invariant 2 holds by construction.
- The guided start has four income boxes. `keptIncome` (`guided-form.ts`) keeps the one expected first and drops the rest, and the box's name is never stored. A box holds an answer when its days, amount or way of paying differs from a fresh box (`hasInfo`); it has no "How often" and no confirmation question.
- Enter and Continue share `pay-section.tsx`: one fieldset, with "Has the employer confirmed it?", which the guided start does not ask. `e2e/support/typed-dana.ts` answers it "No" to build Dana.
- Paper: line 8 is the one income (`week-sheet.ts` `linesOf`), with `describePay` as its value. Line 7 already prints once for each withdrawal, each numbered 7. That is the pattern this ticket follows.
- One rule names the pay day, and the ring and the reach share it (ticket 53, decision 8): the later of the known expected and usable days that lie inside the 180 days counted from Day 1, or the one that is inside when only one is. In the working tree `payReachDate(income, first)` in `calendar-days.ts` gives it, `backOnTrack` calls it, and rows PD12, PD13 and PD14 of `pay-day-calendar.test.ts` (in the working tree, not in ticket 53's text) pin it for one income. This ticket applies the same rule to each payment of each income (decision 5).
- Update from today and `return-update.ts` do not read or write income. It carries across an update unchanged.
- `food-help.ts` `incomeThisMonth` reads the one income's expected day and amount, and returns null (unknown, never zero) when the day is unknown or outside Day 1 to Day 30.
- `calendar-days.ts`, `back-on-track.ts`, `calendar-grid.ts` and `money-picture.ts` are being edited for ticket 53. In the working tree `payReachDate` already takes `(income, first)`. The builder reads the merged files first.
- `guided-words.ts` already has `REPEAT_OPTIONS` (`Repeats every month`, `Just once`, for bills), `HOW_OFTEN` (`How often`) and `ERROR_HOW_OFTEN` (`Choose how often.`).

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3.

1. **The stored shape is "first income, then more", with absent keys.** `Session.income` keeps its name and type and is the first income. `Session.moreIncome?: IncomeExpectation[]` holds the second and later ones, and the key is absent when there are none. `IncomeExpectation` gains two optional keys: `source?: IncomeSource` (`'job' | 'socialSecurity' | 'unemployment' | 'other'`) and `repeats?: PayRepeat` (`'once' | 'weekly' | 'everyTwoWeeks' | 'monthly'`). `apply` drops `source` when it is `job` and `repeats` when it is `once`, and never writes `undefined`. One function, `incomesOf(session)`, gives every reader the list. So every stored session of today is deep-equal to itself, `fixtures.ts` and `emptySession` are not edited, and the tests that read `session.income` (31 references in `food-help.test.ts` alone) pass unedited. Rejected: renaming the field to a plain `incomes` list, which edits the Dana fixture's shape and every test that reads the field, three days before the freeze.
2. **Commands, with no ids, and one atomic command for a list.** `setIncome` keeps its meaning: the list becomes this one income. `clearIncome`: the list becomes empty. New `setIncomes { incomes: IncomeExpectation[] }` replaces the whole list with the given list, in order, and is refused as a whole, with the stored list unchanged, when the list holds more than six (`tooManyIncomes`) or when any income fails the checks `setIncome` makes (`incomeInvalid { item, because }`, where `item` counts from 0 and `because` is the rejection `setIncome` would give that income). Enter, the guided finish (which builds Enter's draft) and Continue's replay send one command for the whole list: `setIncomes` for two or more incomes, `setIncome` for one and `clearIncome` for none. For one income `setIncome` is the same whole-list replacement, so the list is replaced atomically in every case, and the commands recorded for Dana's typed and replayed builds stay as they are today (`entry-form.test.ts` G1 pins `setIncome`). Incomes take no id and do not touch `nextId`, so no cost id (`c1`, `c2`) moves. Rejected: `addIncome`, which appends one at a time and leaves part of a list stored when a later one is refused; and `addIncome`/`editIncome`/`removeIncome` by id, which draws on `nextId` and shifts cost ids that tests pin.
3. **The cap is six**, `MAX_INCOMES = 6`, and a list of seven is refused with `tooManyIncomes`. Six is the four kinds plus two more of any kind. Each income is one more line to copy from paper and up to seven values to type in Continue, and six is the cap action records already have (`MAX_ACTIONS`). Rejected: no cap, which leaves the return block and the re-entry form with no upper size. **On every screen the cap counts the same way:** on Enter and Continue, the items in the list; on the guided start, the answered boxes plus the added items. At six, "Add pay I expect" (Enter, Continue) and "Add one more income" (guided) are not offered and J8 shows in their place. A guided box that holds no answer, opened when six are counted, shows J8 in place of its fields.
4. **The pay schedule is its own small type, not the cost `Schedule`.** A pay day list comes from new functions in a new `income.ts` (`payDays`, and `payments`, which decision 5 defines):
   - first pay day unknown: a repeating income has no pay day and no payment, whatever its usable day says; a one-time income is its one payment, with the days it has, as today;
   - one time: the first pay day;
   - every week and every 2 weeks: the first pay day plus 7 or 14 days, repeated (`addDays`);
   - every month: `monthlyDates` from `monthly.ts`, with the day of the month taken from the first pay day, so the 31st falls on the last day of a shorter month and never drifts. The owner confirmed on 2026-12-05 that this one rule for "every month" is enough, so no other monthly rule (twice a month, a named weekday) is offered.
   Reusing `monthly.ts` is sound: it is pure date arithmetic. Reusing `Schedule` is not: it has no weekly kind, and adding one puts a new case in every cost switch (`apply.ts`, `forecast.ts`, `return-update.ts`, `return-values.ts`, `calendar-days.ts`, `food-help.ts`, `words.ts`) for something no cost uses. A repeating income has no last pay day in this ticket; it runs through the 180 days counted.
5. **Each payment has a pay day and a usable day, and its own day for the ring and the reach follows ticket 53's decision 8, one payment at a time.**
   - **The gap.** "Day I can use it" is a gap for a repeating income. The person answers for the first payment. When both days are known, each later payment can be used the same number of days after its own pay day (the gap, which may be negative: a usable day before the pay day is allowed, as today, row PD13). When the usable day is "I don't know", every payment's usable day is unknown.
   - **The payment's day.** The later of its pay day and its usable day among those that lie inside the 180 days counted from Day 1 (`first` is Day 1, as `payReachDate` takes it), and the other one when only one is inside. A payment with neither inside has no day and is left out. For one one-time income this is `payReachDate`, so rows PD12, PD13 and PD14 pass as written. For a payment whose usable day is after Day 180, the day is its pay day: a weekly payment on Day 179 with a 3 day gap has the day Day 179 (row ID11).
   - **Which payments are generated.** Pay days run from the first pay day through Day 180 and, when the gap is negative, that many days further (a pay day further out has both its days outside). A payment is kept when it has a day. The pay mark is on the pay day when the calendar draws that day, whatever the payment's day is.
   - **Counted.** A payment is counted for the ring when its amount is known and, for direct deposit, at least one bank account is counted toward the plan (ticket 53, decision 3).
   Rejected: a separate "days until I can use it" number field, which is a new kind of field and changes the one-time form.
6. **The pay mark.** Every pay day that the calendar draws carries the "Pay expected" mark, on screen and on the printed sheet. The usable day is not marked, as today.
7. **The ring's what-if adds every counted payment whose day is on or before the day.** The rule, which for one income is today's rule to the letter:
   - the what-if of a day is its combined figure plus the amount of every counted payment whose day (decision 5) is on or before it. Payments whose day is before the first drawn day are never added: that money is either in the balance the person typed or it is not;
   - the holding run is the days from which every later judged day's what-if is zero or above;
   - the ring's pay day is the first counted payment's day on or after the first short day;
   - the ring is the first day of the holding run on or after the ring's pay day. No short day, no counted payment on or after it, or no such day: no ring. There is still one ring at most.
   A payment due by the ring day whose amount is "I don't know" is left out of the what-if. `BackOnTrack` carries two new fields of its own: `added`, the number of counted payments the what-if adds, and `amountNotKnown`, true when a payment due by the ring day was left out for that reason. Income never enters the engine's `Missing` type: `types.ts`'s `Missing` is not edited, `forecast.ts` is not edited, and `whatIf` keeps the day's own kind and `missing` list. The picture draws the what-if as partial when `amountNotKnown` is true: a dagger on the figure and one legend line, J21. Rejected: no ring at all when any amount is unknown, which hides a ring that the known incomes already earn.
   Under the day panel's what-if figure one more line names what was added (J24). It shows when `added` is two or more, so a panel with one payment reads as today.
   Where the ring sits is the owner's question 1: the rule puts it on the first payment day on or after the first short day, even when payments that arrive earlier would keep the money from running short (row IR4).
8. **The reach of the calendar under "I'm not sure".** Ticket 53 draws seven days past the pay day. A repeating income has a pay day in every week, so for each income the calendar reads one reach payment, and only when some day is short:
   - the reach payment is the income's first payment, by its day (decision 5), on or after the first short day, or, when none is, the latest day among its payments (the payments are in pay day order, and a usable gap can put their days out of it; row IR13);
   - with no short day an income has no reach payment: the calendar already draws all 180 days;
   - the calendar runs through the later of the first short day and seven days after the latest reach payment's day among the incomes, never past Day 180. The ring is judged through the same days.
   An income's amount, and whether the payment is counted, are not read: the reach is the same for a payment that cannot ring. For one one-time income this is ticket 53's rule unchanged. A consequence, kept on purpose (row IR12, and IR3 before it): an income that cannot ring still draws its pay day and the seven days after it, and the ring of an earlier income is then judged through those days too. When the earlier income does not hold that long there is no ring, because "Back on track" would be false for days the calendar draws. This is owner's question 9. Rejected: reaching every pay day, which draws 180 days for anyone with a weekly income.
9. **Months.** A month is drawn as a grid when it holds a short day, the ring, or the first pay day of an income (the pay day of a one-time income). A later pay day of a repeating income marks its cell but does not force its month open. A month shown as a summary that holds later pay days shows one line listing them (string J20). That line is part of the stage that brings in repeating incomes (stage 1) and is never a cut. Rejected: every month with a pay day as a grid, which undoes the shorter calendar the owner asked for on 2026-12-04.
10. **Two payments on one day.** The cell shows one "Pay expected" mark. Its accessible name ends ", pay expected from 2 incomes, not counted" (the number is the count of incomes paying that day), and stays ", pay expected, not counted" for one. The day panel lists each income. Rejected: naming each kind in the cell's name, which is already long.
11. **Food help's income this month** is the sum of every payment whose pay day falls from Day 1 to Day 30, over all incomes. It is unknown (null, never zero) when no payment falls in those days, when any income's first pay day is unknown, or when any payment in those days has an unknown amount. An income whose payments all fall after Day 30 adds nothing and does not make the sum unknown when another income has a payment inside. For one one-time income every outcome is today's.
12. **The guided start: four boxes and "Add another income".** Each of the four boxes still holds one income of its kind, and every box that holds an answer is kept. A fifth option, "Add another income", holds a list, built as "Add another cost" is: items named "Income, 1 of 2", "Add one more income", "Remove this income", and a "What kind of income" choice in each item. Every box and every item asks "How often". A box starts with How often not chosen and its kind given by the box; an item starts with How often and the kind both not chosen (decision 19). The list sent to Enter's draft is the answered boxes in box order, then the added items that hold an answer. The cap is decision 3. A box asks its fields in the order of decision 13 without the kind. The guided start does not ask "Has the employer confirmed it?": the stored value stays `unknown`, as today, and Enter and Continue ask it for every kind (decision 13). Rejected: replacing the four boxes with one list, which rewrites step 5 and every spec that presses a box.
13. **Enter and Continue show the same fields, as a list, and ask confirmation for every kind.** One shared field group serves Enter, Continue and (without the kind) the guided boxes. Its order is: What kind of income (Enter, Continue and added guided items; a guided box fixes its own kind), How often, then today's fields in today's order: Day I expect it, Amount, Day I can use it, How it will be paid, and the confirmation question. Control ids depend on the field, not on its place in the group, so the first income keeps today's ids (`pay:expectedOn`, `pay:amount`, `pay:usableOn`, `pay:method`, `pay:confirmed`) and gains `pay:source` and `pay:repeats`; the second income's are `pay2:…`. The confirmation question reads "Has the employer confirmed it?" for Pay from a job (unchanged) and "Has it been confirmed?" for the other kinds and while the kind is not chosen (J26). Paper keeps `Confirmed:`. Nothing is stored that the person was not asked: an income of any kind stores the answer given on Enter or Continue, and `apply` rewrites nothing. When the income repeats its amount field reads "Amount each payment" (J27) on the forms, the money picture and the guided summary; paper keeps `Amount:`. Rejected: dropping the employer question from Enter, which makes Dana's line 8 impossible to type.
14. **Paper: each income is its own line 8.** The return block prints one line numbered 8 and labelled `Expected pay` for each income, as line 7 does for withdrawals. No other line number moves, for any session. `ReturnValues.income` stays the first income and `ReturnValues.moreIncome?` holds the rest, absent when there are none. `describePay` keeps its five segments and appends `; How often: …` when the income repeats and `; Kind: …` when it is not Pay from a job (J15). `Continue my work` re-enters each line 8 as one item, in the order printed. Rejected: new numbered lines after the bank lines, which need new numbers in `returnLineNumbers` and in Continue's line map for no gain.
15. **The kind is printed whenever it is not Pay from a job**, for a lone one-time income as for any other, so a lone one-time Social Security income keeps its kind through the sheet and Continue. A lone one-time Pay from a job income prints exactly as today, because `apply` drops `source: 'job'` and `repeats: 'once'`, so such an income carries neither key and `describePay` appends nothing (the proof under Where this meets the rules). Dana's and Renee's fixtures hold neither key.
16. **Update from today keeps every income as it is.** Nothing is asked and nothing is dropped. A pay day before the new count day is not drawn and is never added to the what-if. A repeating income keeps its first pay day, so its later pay days do not move. A one-time income wholly in the past stays listed until the person removes it in Change my money and costs. Rejected: dropping past incomes at an update, which changes a line on paper without the person asking.
17. **No name is asked.** An income is known by its kind, and two of one kind read "Pay from a job, 1 of 2". No employer, client or agency name is typed (authored-content rule 7).
18. **Unchanged:** every figure, the key's "Pay expected, not counted", the ring's wording (its key, its cell suffix and its panel label), the food help wording, `to-forecast-input.ts`, `forecast.ts`, the day list in the day pickers, and Dana and Renee.
19. **A new income starts with "How often" and, where the kind is not given by a guided box, "What kind of income" not chosen.** The errors are `Choose how often.` (reused) and `Choose what kind of income.` (J25); neither is guessed. An income read back from paper, or already stored, keeps its values: a stored income with no `repeats` key reads as Just once, and one with no `source` key as Pay from a job, and Continue builds what the person chose. Choosing How often or a kind alone does not make a guided answer. Consequence, recorded so the builder does not discover it: every journey that types an income, in a unit row or a browser spec, now answers two more questions (Just once, Pay from a job) and no expected value changes. The files are listed under Tests whose pinned wording or path changes.
20. **Enter with six incomes is long on a phone.** It is accepted as it is, for the owner's read at Gate 3. No collapse of the list is built in this ticket.

## Where this meets the rules

| Where | What could go wrong | How this ticket handles it |
|---|---|---|
| Invariant 2: expected pay never enters a usable total | Several incomes and repeats make it tempting to add them to a figure | `ForecastInput` gains nothing. `toForecastInput` and `forecast.ts` are not edited, and `Missing` has no income reason. Row IR9 runs the forecast, how long it lasts and the calendar's figures with six repeating incomes and with none, and they are deep-equal. The ring is still a labelled what-if beside the figures |
| Invariant 1: unknown is never zero | A sum over incomes could treat an unknown amount or day as nothing | Food help's sum is unknown when any part it needs is unknown (decision 11; rows IF6, IF8). A payment with an unknown amount is left out of the what-if and the figure is drawn as partial, with a dagger and J21 (decision 7; rows IR5, IM6). No amount is defaulted. How often, the kind and the confirmation are not defaulted either: a new income starts unchosen, and a stored income keeps what it holds (decisions 13 and 19) |
| Invariant 1: integer cents | Sums of payments | Sums of `Cents` only. No division and no rate. A weekly amount is never turned into a monthly one |
| Invariant 4: Dana and Renee are oracles | The session type, the paper lines and the ring all change | Proof from the paper path, for a session with one one-time Pay from a job income: (1) `setIncome` stores the same five keys, so `danaExampleSession` is deep-equal and `fixtures.ts` is not edited; (2) `toReturnValues` (`return-values.ts`) copies `session.income` and writes `moreIncome` only when the session holds one, so the pinned key lists hold; (3) `returnLineNumbers` is not edited, so costs start at 9 and the request, bank and action numbers are as today; (4) `describePay` appends `How often:` only when `repeats` is present and `Kind:` only when `source` is present, and `apply` drops `repeats: 'once'` and `source: 'job'`, so W1 to W3 are byte-identical; (5) `linesOf` (`week-sheet.ts`) prints one line 8, or `None`; (6) the Assets row and the application row call the same `describePay` with the same income; (7) the sheet's calendar gets one pay day, the same date as today, and no reach date; (8) the replay sends one `setIncome`, so the recorded commands are as today; (9) Continue builds `income` with no `source` or `repeats` key when the person chose Pay from a job and Just once, and no `moreIncome`. Neither fixture holds a kind or a repeat, and Renee has no income and prints `None`. A failing oracle row stops the ticket |
| The must-keep rule: a lone one-time Pay from a job income prints and returns byte for byte as today | The new keys leak into today's lines | Items (1), (4) and (9) above, and rows IW1, IP1 and IP10. An income of another kind prints its kind by design (decision 15) |
| Invariant 5: nothing typed reaches a URL, storage, a request, a log or a title | New amount boxes and new choices | They live in the drafts and the session in memory, as the one income does. Row IB7 types seeds into a second income and runs the privacy guard. No title names an income |
| Invariant 9: dates are local calendar dates | Weekly and monthly pay days | `addDays` and `monthly.ts` only. No `Date` from local time |
| Authored-content rule 6: wording promises nothing | "Back on track", pay marks on many days, a line that says what was added | No new string says pay will arrive, is enough or is safe. J24 says what the what-if adds and that the payments are expected. Every list still says "not counted". Row IW4 runs `findBannedPhrases` over J1 to J27 |
| Authored-content rule 7: no name | Freelance clients | No name field (decision 17) |
| PRD, "IncomeExpectation … never projected in Phase 1" and "expected-income scenarios" in Phase 2 | A list with schedules looks like projection | Nothing is projected into a figure. The ring already exists (ticket 43) and stays a what-if. The PRD is not edited; the spec's Revised Plan records the owner's words |
| `DESIGN.md`, Words: "A day is always written with its number and its date" | J20 lists dates beside a month | A summary month's line reads by date alone, as the sub-line beside the calendar does, because the grid above it shows the day |
| No new dependency; first load within 210,000 bytes | Three forms grow | One shared field group. The builder records the first-load size |

## Strings

Every person-facing string this ticket adds or changes. A string not listed is unchanged.

**Reused unchanged:** `Pay I expect` (section heading and the legend of one income), `Add pay I expect`, `Remove expected pay`, `Day I expect it`, `Date I expect it`, `Another date`, `Amount` (for an income paid once, and while How often is not chosen), `Day I can use it`, `Date I can use it`, `How it will be paid` and its six choices, `Has the employer confirmed it?` and its three choices (for Pay from a job), `Expected pay is written down and not counted. The plan uses only money I have received.`, `Pay expected, not counted` (key, tag, sheet tag), `Expected pay, not counted` (picture heading, sheet row), `Expected pay is not in any figure on this page.`, `No expected pay is recorded.`, `Back on track if my income arrives`, `If my income arrives:`, `Expected pay` and `None` (line 8), `Expected pay, not received` and `None listed`, `Expected pay, not counted: {words}` (Update, now once for each income), `Line 8 is expected pay. …` (Continue), `Income`, the guided `INCOME_LINE`, the four `INCOME_BOXES` words, `Money I expect to receive`, `How often` (the guided `HOW_OFTEN`), `Choose how often.` (the guided `ERROR_HOW_OFTEN`), `Just once` and `Every month` (words already used on the guided start), every food help string, and every error message of the pay fields.

| Id | Where | Text |
|---|---|---|
| J1 | "How often", in the guided start, Enter and Continue | Legend `How often`. Choices `Just once`, `Every week`, `Every 2 weeks`, `Every month`. Not chosen at the start. Error `Choose how often.` |
| J2 | Hint under "Day I expect it" when the income repeats | `The first pay day.` |
| J3 | Hint under "Day I can use it" when the income repeats | `For the first payment. The calendar marks each later payment usable the same number of days after its pay day.` |
| J4 | Hint under "How often" when it is Every month | `Marked on the same day each month, or on the last day of a shorter month.` |
| J5 | The kind choice: Enter, Continue, an added guided item | Legend `What kind of income`; choices `Pay from a job`, `Social Security or disability`, `Unemployment`, `Other income` (reused). Not chosen at the start |
| J6 | Enter and Continue: the legends when there are two or more | `Pay I expect, 1 of 2`, `Pay I expect, 2 of 2` (the `distinctNames` pattern) |
| J7 | Enter and Continue: the remove buttons' accessible names when there are two or more | `Remove expected pay, 1 of 2`. The visible words stay `Remove expected pay` |
| J8 | The cap line: Enter, Continue and the guided start, in place of the add button at six incomes, and in place of the fields of an unanswered guided box opened at six | `This site keeps up to 6 incomes. Remove one to add another.` |
| J9 | Guided step 5: the fifth option | `Add another income` |
| J10 | Guided: the legend of an added item | `Income`, and `Income, 1 of 2` when there are two or more |
| J11 | Guided: the add button inside the panel | `Add one more income` |
| J12 | Guided: the remove button of an added item | Visible `Remove this income`. Accessible name `Remove this income, 1 of 2` when there are two or more added items (the `distinctNames` pattern) |
| J13 | Guided summary, a lone Pay from a job income paid once | Unchanged: `Income: {amount}, expected {day}, usable {day}` |
| J14 | Guided summary, every other income, one line each | `{kind}: {schedule}, {amount}`, then `, usable {day}` only when the usable day is known. The schedule is `expected {day}` for Just once and `every week from {day}`, `every 2 weeks from {day}` or `every month from {day}` otherwise; a first day not known reads `expected day not known` or `every week, first day not known`. The amount is `{money}` for Just once and `amount each payment {money}` for a repeating income; an unknown amount reads `amount not known`. For example `Pay from a job: every 2 weeks from Day 4, Fri Dec 4, amount each payment $300, usable Day 5, Sat Dec 5` and `Unemployment: every week from Day 7, Mon Dec 7, amount not known` |
| J15 | Paper and Update: appended to an income's words | `; How often: Every week` (or `Every 2 weeks`, `Every month`) when it repeats, then `; Kind: Social Security or disability` (or `Unemployment`, `Other income`) when it is not Pay from a job. A lone one-time Pay from a job income appends nothing (decision 15) |
| J16 | Money picture, "Expected pay, not counted": a heading above each income, shown when there are two or more incomes or the one income is not Pay from a job | The kind, for example `Unemployment`, and `Pay from a job, 1 of 2` when two share a kind |
| J17 | Money picture: the lines of a repeating income | `First pay day: {day}`, `How often: Every week`, `Amount each payment: {amount}`, `First usable day: {day}`, `How it is paid: {words}`, `Confirmed: {words}`. An income paid once keeps today's five lines (`Expected on:`, `Amount:`, `Usable on:`, `How it is paid:`, `Confirmed:`) |
| J18 | Day panel on a pay day of a repeating income | The income's lines with that payment's own days: `Expected on: {this pay day}`, `Amount each payment: {amount}` and `Usable on: {this payment's usable day}` in place of the "First" lines |
| J19 | A calendar cell's accessible name when two or more incomes pay on it | `, pay expected from 2 incomes, not counted` (the count), in place of `, pay expected, not counted` |
| J20 | A month shown as a summary that holds later pay days | `Pay expected, not counted: Fri Jan 8, Fri Jan 22` |
| J21 | The what-if's legend when a payment with no amount is left out | `does not include: expected pay, amount not known` |
| J22 | Continue, after the line 8 intro | `Add one for each line 8 row, in the order on my sheet.` |
| J23 | The blank week sheet's line 8 (cut 1) | Hint `optional, one line for each income I expect, and any part may be unknown; write more incomes under Notes by hand`; two more write-in parts, `How often` and `Kind` |
| J24 | The day panel of the ring day, under the what-if figure, when two or more payments were added | `Adds the 9 payments expected by this day.` (the number is `added`) |
| J25 | The error when the kind is not chosen | `Choose what kind of income.` |
| J26 | The confirmation question for every kind but Pay from a job, and while the kind is not chosen | Legend `Has it been confirmed?`, with the same three choices. Paper keeps `Confirmed:` |
| J27 | The label of the amount field when the income repeats: the forms, the money picture and the guided summary | `Amount each payment`. Paper keeps `Amount:` |

Retired: `SEVERAL_INCOMES` (G33, "This site keeps one expected income, the one expected first. The others are not counted."), the summary line `Not counted: {box}`, and the first draft's strings for the cap, the usable-day hint, the monthly hint and the two-payment cell name.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | `IncomeSource`, `PayRepeat`, `MAX_INCOMES`; `IncomeExpectation.source?`, `.repeats?`; `Session.moreIncome?`; command `setIncomes`; rejections `tooManyIncomes` and `incomeInvalid`. `Missing` is not edited |
| `src/packages/domain/income.ts`, `income.test.ts` (new) | `incomesOf`, `sourceOf`, `repeatOf`, `payDays(income, through)`, `payments(income, first)` giving each payment's pay day, usable day and day (decision 5). Rows ID1 to ID13 |
| `src/packages/domain/apply.ts`, `apply.test.ts` | `setIncome` clears `moreIncome` and drops default keys; `setIncomes`; `clearIncome`. Existing rows unedited; new rows appended (IA1 to IA10) |
| `src/packages/domain/back-on-track.ts`, `back-on-track.test.ts` (in flux, ticket 53) | Decision 7. The income parameter takes one income, a list or null, so BT1 to BT16 run unedited. `BackOnTrack.added` and `.amountNotKnown`. Existing rows unedited; new rows appended (IR1 to IR11) |
| `src/packages/domain/calendar-days.ts` (in flux) | A function for the reach payments (decision 8). `payReachDate(income, first)` keeps its signature and meaning. `calendarDays`' `reachDate` takes one date, a list or null |
| `src/packages/domain/calendar-grid.ts` (in flux), `back-on-track-calendar.test.ts`, `pay-day-calendar.test.ts` | `payOn` takes one date, a list (a date may repeat) or null; `GridCell.payCount` and `GridCell.firstPay`; the name of J19; `holdsPayMark` by decision 9; `GridMonth` lists its later pay days. Existing rows unedited; new rows appended (IC1 to IC7) |
| `src/packages/domain/food-help.ts`, `food-help.test.ts` | `incomeThisMonth` by decision 11. Existing rows unedited; new rows appended (IF1 to IF11) |
| `src/packages/domain/words.ts`, `words.test.ts` | `incomeSourceWords`, `payRepeatWords`, `describePay`'s appended segments, `backOnTrackWords` gains J21 and J24. `format-money.ts` and `describeMissing` are not edited. Existing rows unedited; new rows appended (IW1 to IW5) |
| `src/packages/domain/return-values.ts`, `return-values.test.ts` | `ReturnValues.moreIncome?`; the replay's `setIncomes` command; `ReturnError.item?` for a repeated line. `returnLineNumbers` not edited. Existing rows unedited; new rows appended (IP1 to IP11) |
| `src/packages/sheets/week-sheet.ts`, `week-sheet.test.ts` | One line 8, one Assets row and one application row for each income; every pay day to `calendarGrid`. Existing rows unedited; new rows appended (IP8, IP9) |
| `src/packages/sheets/blank-week-sheet.ts`, `blank-week-sheet.test.ts` | J23 (cut 1) |
| `src/ui/screens/enter/income-fields.tsx` (new), `pay-section.tsx`, `enter.tsx`, `entry-form.ts`, `entry-form.test.ts` | The shared field group in decision 13's order; the list and the cap; `EntryDraft.incomes: IncomeDraft[]`; `IncomeDraft.source` and `.repeats` (null until chosen); validation and commit for each item. Rows IE1 to IE13 |
| `src/ui/screens/continue/continue-form.ts`, `continue-form.test.ts`, `continue.tsx`, `continue-words.ts` | The list and the cap; `returnValuesOf` with `moreIncome` and no default keys; a line 8 rejection mapped to its item; J22. Rows IN1 to IN7 |
| `src/ui/screens/guided/guided-form.ts`, `guided-form.test.ts`, `guided.tsx`, `guided-words.ts` | `IncomeAnswer.repeats` (null until chosen); `GuidedAnswers.extraIncome`; option id `extraIncome`; `keptIncome` removed; the cap count; the mapping, the errors, the summary. Rows IG1 to IG11 |
| `src/ui/shell/guided-slot.ts`, `entry-slot.ts`, `continue-slot.ts` and their tests | The new draft shapes |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts`, `money.tsx`, `day-panel.tsx`, `calendar.tsx` (in flux) | `pay` as blocks of a heading and lines; a panel's payments; the what-if panel's J21 and J24; the summary line (J20). Rows IM1 to IM7 |
| `src/ui/screens/update/update.tsx` | One `payRecorded` line for each income. Rows IU1 to IU3 |
| `e2e/incomes.spec.ts` (new) | Rows IB1 to IB13 |
| `e2e/guided-start.spec.ts`, `e2e/guided-layout.spec.ts`, `e2e/privacy-audit.spec.ts`, `e2e/seeds.ts`, `e2e/support/a11y-states.ts` | See Tests whose pinned wording or path changes |
| `src/packages/domain/to-forecast-input.ts`, `forecast.ts`, `fixtures.ts`, `session.ts`, `return-update.ts`, `format-money.ts`, `docs/product/PRD.md`, `.agents/` | Not edited |

## I/O and edge cases

Day 1 is Tue Dec 1, 2026 in every row. Day 4 is Fri Dec 4, Day 6 is Sun Dec 6, Day 14 is Mon Dec 14, Day 30 is Wed Dec 30, Day 32 is Fri Jan 1, 2027, Day 56 is Mon Jan 25, Day 59 is Thu Jan 28, Day 60 is Fri Jan 29, Day 67 is Fri Feb 5, Day 177 is Wed May 26, Day 179 is Fri May 28 and Day 180 is Sat May 29, 2027. Money is in cents in the domain rows. The figures were worked out by hand, and the builder starts each row by seeing it fail.

### Pay days (`income.test.ts`)

`payments(income, first)` gives, for each payment, its pay day, its usable day (null when unknown) and its day (decision 5). "Pay days through" a day is `payDays`.

| Row | Income | Expected |
|---|---|---|
| ID1 | One time, first pay day Dec 15, usable unknown | One payment: pay day `2026-12-15`, usable none, day `2026-12-15` |
| ID2 | Every week from Day 4 (Fri Dec 4), usable unknown | Pay days through Day 30: Dec 4, 11, 18, 25. Through Day 180: 26 payments, the last on Day 179, Fri May 28, 2027. Each payment's day is its pay day |
| ID3 | Every 2 weeks from Day 4, through Day 180 | 13 payments: Dec 4, Dec 18, Jan 1 … the last Day 172, Fri May 21, 2027 |
| ID4 | Every month from Dec 31, through Day 180 | `2026-12-31`, `2027-01-31`, `2027-02-28`, `2027-03-31`, `2027-04-30` (May 31 is Day 182, outside) |
| ID5 | Every week, first pay day "I don't know", usable Day 6 | No payment, and no pay day |
| ID6 | Every week from Day 4, usable Day 5 | Each payment's usable day is one day after its pay day, and that is its day: Dec 5, 12, 19, 26 through Day 30 |
| ID7 | Every week from Day 4, usable "I don't know" | Every usable day is none, and every day is the pay day |
| ID8 | Every week, first pay day Fri Nov 27, 2026, usable unknown | Pay days through Day 30: Nov 27, Dec 4, 11, 18, 25. `payments` leaves out Nov 27, which has no day inside the 180 counted |
| ID9 | One time, usable Day 3, expected Day 5 | One payment, pay day Day 5, usable Day 3, day Day 5 (the later, as today; PD13) |
| ID10 | One time, first pay day "I don't know", usable Day 58 (Jan 27) | One payment with no pay day, usable `2027-01-27`, day `2027-01-27` (as today, `payReachDate`) |
| ID11 | Every week from Day 4, usable 3 days after each pay day | 26 payments. The last has pay day Fri May 28 (Day 179) and usable day Mon May 31 (Day 182, outside the 180), so its day is Fri May 28. The one before has pay day Fri May 21 and usable day Mon May 24, so its day is May 24 |
| ID12 | Every week from Day 6 (Sun Dec 6), first usable Day 4 (Fri Dec 4): usable 2 days before each pay day | The last payment has pay day Sun May 30 (Day 181, outside) and usable day Fri May 28 (Day 179), so its day is May 28. The first has day Dec 6, the later of Dec 4 and Dec 6 |
| ID13 | Every week from Fri Nov 27, first usable Wed Dec 2 (5 days after) | The payment of Nov 27 has only its usable day inside, so its day is Dec 2; the next has pay day Dec 4 and usable day Dec 9, so its day is Dec 9 |
| ID14 | Every week from Fri Jan 5, 1900, and from Fri Dec 2, 2016; every 2 weeks from Dec 2, 2016; every month from Jan 31, 2016; `payDays` given Day 1 as its lower day | The weeks before Day 1 are skipped, not walked. Weekly: Dec 4, 11, 18, 25 through Day 30 and 26 payments, the last Fri May 28. Every 2 weeks: Dec 4, Dec 18. Monthly through Feb 28: Dec 31, Jan 31, Feb 28. With no lower day given, every pay day from the first is listed, as ID8 reads |
| ID15 | Every week, usable 5 days after: from Thu Nov 26, and from Wed Nov 25 | Nov 26 is usable on Day 1 and is the first payment, with the day Dec 1. Nov 25 is usable Nov 30, before Day 1, so the first payment is Dec 2, with the day Dec 7 |
| ID16 | `payMarks` for every week from Fri Nov 27 and every 2 weeks from Dec 4 | 39 marks, all from Day 1 through Day 180. Only Dec 4 of the second income is a first pay day: a first pay day before Day 1 opens no month |

### `apply` (`apply.test.ts`)

| Row | Command | Expected |
|---|---|---|
| IA1 | `setIncome` with Dana's income | Stored as given. `'moreIncome' in session`, `'source' in session.income` and `'repeats' in session.income` are all false |
| IA2 | `setIncome` with `source: 'job'`, `repeats: 'once'` | Stored with five keys, deep-equal to the same income without them |
| IA3 | `setIncomes` with A, then B (`unemployment`, `weekly`) | `incomesOf` is `[A, B]`; `session.income` is A; `moreIncome` is `[B]` with `source` and `repeats` set |
| IA4 | `setIncomes` with `[A]` on an empty session | `session.income` is A; no `moreIncome` key; deep-equal to `setIncome` A |
| IA5 | `setIncomes` with seven incomes; with six | Seven: refused with `tooManyIncomes`, session unchanged. Six: stored |
| IA6 | `setIncome` when three are stored; `clearIncome` when three are stored; `setIncomes` with `[]` | One income and no `moreIncome` key; none and no key; none and no key |
| IA7 | `setIncomes` with `[A, B, C]` where C has amount `known −1`; `[A, B]` where B has `expectedOn` `2026-02-30` | Refused as a whole: `{ kind: 'incomeInvalid', item: 2, because: { kind: 'amountInvalid', field: 'amount' } }`, then `{ kind: 'incomeInvalid', item: 1, because: { kind: 'dateInvalid', field: 'expectedOn' } }`. The session is deep-equal to the one before, with three incomes stored. `setIncome` with the same bad income still gives the plain rejection |
| IA8 | `setIncomes` with `source: 'unemployment'`, `confirmed: 'yes'` | Stored with `confirmed: 'yes'`. Nothing is rewritten |
| IA9 | `setPlan`, `setSnapshot`, `addCost`, `updateFromToday`, `extendPlan` on a session with three incomes | `incomesOf` is unchanged. `loadExample` and `clear` end the list |
| IA10 | Three incomes stored; `setIncomes` with the same three except that item 2's amount changed | `incomesOf` is the three, in the same order, with only item 2 changed |

### The ring (`back-on-track.test.ts`, `pay-day-calendar.test.ts`)

Base U ("I'm not sure"): cash $550, Food $10 every day, cash only. The first short day is Day 56 at −1000. Base P (a plan of 14 days the person chose): cash $40, Food $10 every day. The first short day is Day 5, Sat Dec 5, at −1000. Base W ("I'm not sure"): cash $1,760, Food $10 every day. The first short day is Day 177, Wed May 26. Incomes are paid in cash unless a row says otherwise. A payment's day is decision 5's.

| Row | Incomes | Expected |
|---|---|---|
| IR1 | BT1 to BT16 and PD1 to PD14, unedited | Pass with their expected values |
| IR2 | U. A: one time, 2000, expected and usable Day 57 (Tue Jan 26). B: one time, 60000, expected and usable Day 59 (Thu Jan 28) | Drawn through Day 66 (Thu Feb 4). Pay marks on Jan 26 and Jan 28. The what-if is 0 on Day 57 and −1000 on Day 58, so the ring is on Day 59, `2027-01-28`, with what-if complete 58000 and `added` 2 |
| IR3 | IR2 with B by direct deposit and no bank account; then with checking $0 counted | No ring, both marks, drawn through Day 66; then the ring of IR2 |
| IR4 | U. One income, every week, 5000, first pay day and usable Day 4 | Drawn through Day 67 (Fri Feb 5). Pay marks on Dec 4, 11, 18, 25, Jan 1, 8, 15, 22, 29 and Feb 5. The what-if is never below zero on a judged day. The ring is on Day 60, Fri Jan 29, the first pay day on or after the first short day, with what-if complete 40000 and `added` 9. On the first short day itself, Day 56, the what-if is 39000 with eight payments added (question 1) |
| IR5 | IR2 with A's amount "I don't know" | The ring is on Day 59 with what-if complete 56000, `added` 1 and `amountNotKnown` true. No `Missing` reason is involved |
| IR6 | P. Every week, 8000, first pay day and usable Day 6 (Sun Dec 6) | Pay marks on Dec 6 and Dec 13. The ring is on Day 6 with what-if complete 6000. Day 12 is 0 and Day 13 is 7000, because the second payment is added |
| IR7 | IR6 as one time | No ring: the what-if is −1000 on Day 13. One pay mark, Dec 6 |
| IR8 | IR6 with usable Day 7 | The payments' days are Day 7 and Day 14. The what-if is −1000 on Day 13, so the ring is on Day 14, Mon Dec 14, with what-if complete 6000. Pay marks stay on Dec 6 and Dec 13 |
| IR9 | Any session, with no income, with one, and with six repeating incomes | `forecast`, `howLong`, and every day's `combined`, `cash`, `card`, `bank` and debits are deep-equal across the three |
| IR10 | IR6 with usable Day 4 (2 days before the pay day) | The payments' days are the pay days, Day 6 and Day 13, the later of each pair (decision 5). Same marks, same ring on Day 6 with what-if complete 6000 as IR6 |
| IR11 | W. Every week, 5000, first pay day Day 4, usable 3 days after each pay day | The payments' days are Day 7, 14, … Day 175 and Day 179, the last being the pay day because its usable day is outside the 180. The first payment on or after Day 177 is the one of Day 179. The ring is on Day 179, Fri May 28, with what-if complete 127000 and `added` 26. Drawn through Day 180 |
| IR12 | U. A: one time, 10000, Day 57. Then with B on Day 100 (Wed Mar 10): amount "I don't know", or 500000 by direct deposit with no bank account counted | A alone: drawn through Day 64, the ring on Day 57 at $80. With either B: drawn through Day 107, marks on Day 57 and Day 100, the what-if of Day 66 is −$10, and there is no ring |
| IR13 | U with cash 175000 (short on Day 176, Tue May 25). Every month from Dec 1, 5000, first usable Jan 23 (53 days after) | The reach is Mon May 24, Day 175, the latest payment day, not May 1, the last listed. Drawn through Day 180. No ring |

### The calendar (`pay-day-calendar.test.ts`, `back-on-track-calendar.test.ts`)

| Row | Session | Expected |
|---|---|---|
| IC1 | IR6 | The cells of Dec 6 and Dec 13 have `payExpected` true and `payCount` 1. The name of Dec 6 starts `Day 6, Sun Dec 6, money left −$20` and holds `, pay expected, not counted, back on track if my income arrives` |
| IC2 | P. A: one time, 10000, Day 6. B: every week, 8000, from Day 6 | Dec 6 has `payCount` 2 and its name holds `, pay expected from 2 incomes, not counted`. Dec 13 holds `, pay expected, not counted` |
| IC3 | U with cash $4,000 (never short) and ID2's income | 180 days drawn, 26 pay marks. December (the first month, and the month of the first pay day) is a grid. Every later month is a summary. January's summary line reads `Pay expected, not counted: Fri Jan 1, Fri Jan 8, Fri Jan 15, Fri Jan 22, Fri Jan 29` and February's `Pay expected, not counted: Fri Feb 5, Fri Feb 12, Fri Feb 19, Fri Feb 26` |
| IC4 | IR4 | January holds the first short day, a pay day and the ring, and is a grid. December holds the first pay day and is a grid |
| IC5 | IR6 with the first pay day "I don't know" | No pay mark, no ring, the key has no pay entry |
| IC6 | P with a pay day on Day 20 | Days 1 to 14 only; no mark and no ring (as PD5) |
| IC7 | U with cash $4,000 and a weekly income whose first pay day is Fri Nov 27, 2026 | The first drawn pay day is Dec 4. Nov 27 is not drawn. December is a grid because it is the first month; a later month holds only later pay days and is a summary |

### Food help (`food-help.test.ts`)

Limits as in the record: income under 266000, help within 3 days under 15000.

| Row | Incomes | `incomeThisMonth` |
|---|---|---|
| IF1 | One time, 30000, Day 15 | 30000 (as today) |
| IF2 | Every week, 20000, from Day 3 | 80000 (Days 3, 10, 17, 24) |
| IF3 | Every 2 weeks, 50000, from Day 5 | 100000 (Days 5, 19) |
| IF4 | Every month, 90000, from Day 1 | 90000 (Jan 1 is Day 32) |
| IF5 | IF2 and one time, 12000, Day 20 | 92000 |
| IF6 | IF5 with the one-time amount "I don't know" | null |
| IF7 | One time, 50000, Day 40 only; then with IF2 added | null (as today); then 80000 |
| IF8 | IF2 and an income whose first pay day is "I don't know" | null |
| IF9 | ID8's income at 10000 | 40000 (Days 4, 11, 18, 25) |
| IF10 | Every week, 70000, from Day 1 | 350000 (Days 1, 8, 15, 22, 29), so `calfresh` is null, where one payment alone would be under the limit |
| IF11 | Dana and Renee | null and null; every pinned outcome unchanged |

### Words and paper (`words.test.ts`, `return-values.test.ts`, `week-sheet.test.ts`)

The plan is 14 days.

| Row | Input | Expected |
|---|---|---|
| IW1 | W1, W2, W3 | Unedited and passing |
| IW2 | Unemployment, every week, 8000, Day 4, usable Day 5, pay card | `Day: Day 4, Fri Dec 4; Amount: $80; Usable day: Day 5, Sat Dec 5; Method: Pay card; Confirmed: I don't know; How often: Every week; Kind: Unemployment` |
| IW3 | Pay from a job, every 2 weeks | Ends `; How often: Every 2 weeks` with no `Kind:` |
| IW4 | J1 to J27 | Equal the table word for word; none trips `findBannedPhrases`; none holds `safe`, `enough`, `will arrive` or the working name |
| IW5 | `backOnTrackWords` and the picture's strings for J21 and J24 | J21 reads `does not include: expected pay, amount not known` and J24 reads `Adds the 9 payments expected by this day.` for nine |
| IP1 | `toReturnValues` for Dana and Renee | Deep-equal to today; no `moreIncome` key; the pinned key lists unedited |
| IP2 | A session with W2's income, IW2's income and one cost | `income` is W2's; `moreIncome` is `[IW2's]`. The block prints two lines numbered 8, both labelled `Expected pay`, with W2's words and IW2's words. The cost is line 9 |
| IP3 | `replayReturnValues` of IP2 | Commands hold one `setIncomes` with both incomes. `incomesOf` of the rebuilt session is deep-equal to the original |
| IP4 | A session whose only income is Social Security, one time, 90000, Day 3, usable "I don't know", direct deposit | Line 8 reads `Day: Day 3, Thu Dec 3; Amount: $900; Usable day: I don't know; Method: Direct deposit; Confirmed: I don't know; Kind: Social Security or disability`. `values.income.source` is `socialSecurity` and `repeats` is absent. The rebuilt session has the same income and prints the same sheet |
| IP5 | IP4 as every month | The line ends `; How often: Every month; Kind: Social Security or disability`, and the rebuilt income has both keys |
| IP6 | A second income with amount `known −1` in `moreIncome` | The error is `{ line: 8, item: 1, rejection: { kind: 'amountInvalid', field: 'amount' } }`, and no income is stored |
| IP7 | `returnLineNumbers` for a session with three incomes, two costs and two bank accounts | The same as with no income: bank `[11, 12]`, `next` 13 |
| IP8 | The week sheet for IP2 | Two Assets rows `Expected pay, not counted`; with the application part chosen, two rows `Expected pay, not received` |
| IP9 | The week sheet for IR6 | The cells of Dec 6 and Dec 13 carry the tag `Pay expected, not counted`. Dana's and Renee's sheets are byte-identical to today |
| IP10 | A session whose only income is Pay from a job paid once, with and without the keys `source: 'job'` and `repeats: 'once'` given to `setIncome` | The stored income, `toReturnValues`, line 8 and the rebuilt session are deep-equal in the two cases and equal W1's words |
| IP11 | `replayReturnValues` with three incomes where the second is refused | The result is not ok, the error is `{ line: 8, item: 1, … }`, and the rebuilt session holds none of the three |

### Enter (`entry-form.test.ts`)

| Row | Input | Expected |
|---|---|---|
| IE1 | A stored session with one one-time job income, nothing changed | No income command. The fieldset is named `Pay I expect`, its ids are `pay:expectedOn`, `pay:amount`, `pay:usableOn`, `pay:method`, `pay:confirmed`, and it shows Pay from a job and Just once selected |
| IE2 | `Add pay I expect` pressed twice | Two items; ids of the second start `pay2:`; legends `Pay I expect, 1 of 2` and `Pay I expect, 2 of 2`; focus on `pay2:source`. The group's order is kind, How often, Day I expect it, Amount, Day I can use it, How it will be paid, confirmation |
| IE3 | Item 2: Unemployment, Every week, `80`, Day 4 | One command `setIncomes` with item 1 as stored and item 2 with `repeats: 'weekly'` and `source: 'unemployment'` |
| IE4 | Item 2's kind changed from Pay from a job to Unemployment | The question reads `Has it been confirmed?`; the answer is stored as chosen, `yes`, `no` or `unknown` |
| IE5 | Item 2's amount `abc` | The existing amount message at `pay2:amount`; item 1 has no error |
| IE6 | Item 1 removed from two | One item with ids `pay:…`; an error that was at `pay2:amount` is now at `pay:amount`; focus on `add-pay` |
| IE7 | Only "How often" changed on a stored income | `setIncome` is sent, with `repeats` |
| IE8 | Five items, then a sixth | At six no add button; J8 shows |
| IE9 | Day 1 moved so a chosen pay day falls outside the plan, on item 2 | That item's day returns to "Choose a day", as it does for one income today |
| IE10 | Three stored incomes; item 2's amount edited | One command, `setIncomes`, holding all three in order, items 1 and 3 equal to the stored ones |
| IE11 | A `setIncomes` refused at item 2 (a draft built by hand past the form's checks, with the date `2026-02-30`) | The error is at `pay2:expectedOn`; the stored list of three is unchanged, so items 1 and 3 are not stored |
| IE12 | A new item with How often and the kind not chosen, other fields filled | `Choose how often.` at `pay:repeats` and `Choose what kind of income.` at `pay:source`; no command |
| IE13 | The amount label | `Amount` while How often is Just once or not chosen; `Amount each payment` once it is Every week, Every 2 weeks or Every month. The id stays `pay:amount` |

### Guided start (`guided-form.test.ts`)

| Row | Answers | Expected |
|---|---|---|
| IG1 | Pay from a job: `120`, Just once, Day 8, nothing else | The draft has one income with no kind key and no repeat key; the summary line is today's `Income: $120, expected Day 8, Tue Dec 8, …` |
| IG2 | Pay from a job `300` Every 2 weeks, Day 4; Unemployment "I don't know", Every week, Day 7 | Two incomes in box order. Summary lines `Pay from a job: every 2 weeks from Day 4, Fri Dec 4, amount each payment $300` and `Unemployment: every week from Day 7, Mon Dec 7, amount not known`. No `Not counted:` line |
| IG3 | IG2 plus Add another income: Pay from a job, Just once, `150`, Day 9 | Three incomes: the two boxes, then the added item |
| IG4 | An added item opened and left blank | Not an income; the option is not green; the draft is the base draft |
| IG5 | Remove this income on the only added item | One blank item remains, as with Add another cost; focus on `g:extraIncome:add` |
| IG6 | An added item's amount `abc` | The amount message at `g:extraIncome:0:amount`, and Next stays on step 5 |
| IG7 | Four boxes answered and two added items | No `Add one more income` button; J8 shows |
| IG8 | An Enter error at `pay2:amount` | Shown on the control of the second income of the list (its box or its added item) |
| IG9 | The Dana-like and Renee-like answers (ticket 44's QM23, QM24), each income answered Just once | Unchanged figures and costs |
| IG10 | One box answered and five added items, then the second box opened | At six counted, no `Add one more income`; the second box shows J8 in place of its fields; removing one item brings its fields back |
| IG11 | A box with an amount and a day but How often not chosen; an added item with an amount but no kind | `Choose how often.` at `g:income:job:repeats`; `Choose what kind of income.` at `g:extraIncome:0:source`; Next stays on step 5. How often alone, with no other answer, is not an answer |

### Continue (`continue-form.test.ts`)

| Row | Input | Expected |
|---|---|---|
| IN1 | One income typed as today, with Just once and Pay from a job chosen | `returnValuesOf` has `income` with no `source` or `repeats` key and no `moreIncome` key |
| IN2 | The two lines of IP2 typed into two items | The rebuilt session's `incomesOf` equals IP2's, and the Check line matches |
| IN3 | Item 2's day left on "Choose a day" | `Choose the day, or choose I don't know.` at `pay2:expectedOn` |
| IN4 | A rejection `{ line: 8, item: 1 }` | Shown at `pay2:expectedOn` |
| IN5 | A sheet with action lines at 13 and 14 and two incomes | The action lines map to the action blocks, as today |
| IN6 | Six items | No add button; J8 shows. J22 is shown under the line 8 intro whatever the count |
| IN7 | IP4's line typed with Social Security chosen; the same line typed with Pay from a job chosen | The first rebuilds `source: 'socialSecurity'` and prints the sheet's line 8, `Kind:` included. The second rebuilds an income with no `source`, so its line 8 prints without `Kind:` and differs from the sheet's; the Check line is the same in both |

### The picture (`money-picture.test.ts`, `pay-day-picture.test.ts`)

| Row | Session | Expected |
|---|---|---|
| IM1 | Dana | `pay` is one block with no heading and today's five lines |
| IM2 | No income | One block: `No expected pay is recorded.` |
| IM3 | IP2 | Two blocks. The first has heading `Pay from a job` and today's five lines. The second has heading `Unemployment` and the lines of J17: `First pay day: Day 4, Fri Dec 4`, `How often: Every week`, `Amount each payment: $80`, `First usable day: Day 5, Sat Dec 5`, `How it is paid: Pay card`, `Confirmed: I don't know` |
| IM4 | Two Pay from a job incomes | Headings `Pay from a job, 1 of 2` and `Pay from a job, 2 of 2` |
| IM4b | One one-time Social Security income | One block headed `Social Security or disability`, with today's five lines |
| IM5 | IC2, the panel of Dec 6; IR6 with usable one day after, the panel of Dec 13 | Two blocks on Dec 6. On Dec 13: `Expected on: Day 13, Sun Dec 13`, `Amount each payment: $80` and `Usable on: Day 14, Mon Dec 14` |
| IM6 | IR5, the panel of the ring day | `If my income arrives:` with $560, a dagger and the legend of J21 |
| IM7 | IC3 | A summary month lists its later pay days in the words of J20 with weekdays: January reads `Pay expected, not counted: Fri Jan 1, Fri Jan 8, Fri Jan 15, Fri Jan 22, Fri Jan 29` |
| IM8 | IR4, the panel of the ring day | `If my income arrives:` with $400 and `Adds the 9 payments expected by this day.`; a ring panel with one payment added has no such line |

### Update from today (`update-form.test.ts`, `return-update.test.ts`)

| Row | State | Expected |
|---|---|---|
| IU1 | IP2's session | Update shows two lines, each `Expected pay, not counted: {words}`. With no income: `No expected pay is recorded.` |
| IU2 | Any update | `incomesOf` after is deep-equal to before |
| IU3 | P with IR6's income; a new count on Day 8 of cash $20, Food for Day 8 not marked paid | The first short day is Day 10. The payment of Day 6 is not drawn and not added. The pay mark is on Dec 13, and the ring is on Day 13 with what-if complete 4000 |

### Browser rows (`e2e/incomes.spec.ts`, Chromium and WebKit, clock `2026-12-01`, under the privacy guard)

| Row | Journey | Expected |
|---|---|---|
| IB1 | Guided start with "I'm not sure", cash `550`, Food `10` every day; step 5: Pay from a job `50`, Every week, Day 4, usable Day 4, Cash; Finish | Usable total $550. Short Mon Jan 25. Pay marks on the ten days of IR4. The ring on Fri Jan 29, its panel `If my income arrives:` $400 and `Adds the 9 payments expected by this day.` |
| IB2 | IB1 plus Add another income: Unemployment, Just once, `600`, Jan 28 by Another date | The picture lists two incomes under `Expected pay, not counted`, each under its kind. The ring moves to Thu Jan 28 with $960, and the panel adds 9 payments (eight weekly, one Unemployment) |
| IB3 | Change my money and costs after IB2 | Enter shows two fieldsets, `Pay I expect, 1 of 2` and `2 of 2`, holding the answers, the kinds and How often chosen in the guided start |
| IB4 | Enter: two incomes on one day, each answered in full; Review | The day's name holds `pay expected from 2 incomes, not counted`; its panel lists both |
| IB5 | Print the week sheet for IB4's two incomes, then Continue my work from its lines | Two lines numbered 8; the same picture and the same Check line |
| IB6 | Dana and Renee through the fictional examples, typed Dana (`typed-dana.ts`) and the guided start | The PRD's figures and today's sheets, unchanged |
| IB7 | Privacy: seeds `412.77` in Pay from a job and `538.61` in a second income (an added guided item once stage 3 ships, a second box before), through the guided start, Enter and Continue | No request after the first load, nothing in any storage, `page.url()` and the title unchanged, `history.state` equal to `{ app: true, screen, load }`, and both boxes empty after a reload and after `dropWork` |
| IB8a | Axe on Enter and Continue, each with two incomes, at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text | No violation and no two controls with one name. The two remove buttons are named `Remove expected pay, 1 of 2` and `Remove expected pay, 2 of 2`; each income's How often and kind groups are named by their legend and sit inside the fieldset named `Pay I expect, 1 of 2` or `2 of 2` |
| IB8b | Axe on the guided step 5 with two added items, at the same three sizes | No violation and no two controls with one name. The remove buttons are named `Remove this income, 1 of 2` and `Remove this income, 2 of 2` |
| IB9a | Keyboard only on Enter: add an income, fill it, remove it | Tab order is page order (kind, How often, then today's fields); focus moves to the new item's first field (`pay2:source`) on add and to the add button on remove; the focus ring shows; no control under 44 by 44; no sideways scroll at 320 |
| IB9b | Keyboard only on guided step 5: add an item, fill it, remove it | The same, with focus on the new item's first field and on `g:extraIncome:add` on remove |
| IB10 | The food help section for IF2's income typed in the guided start, with cash $40 | The income line of S4 shows (under the limit), in today's words |
| IB11 | Print: "I'm not sure", cash $550 and Food $10 every day, six incomes each written at full length: five Every week or Every 2 weeks and one Every month, kinds Social Security or disability and Unemployment, Direct deposit, an amount with cents, both days known; the week sheet printed to a PDF in Chromium | Every line 8 appears whole and none is split across pages. The PDF's page count is recorded as an annotation (`pdf-pages`). It is not pinned. A count above 4, the cap `PAGES` in `e2e/week-sheet.spec.ts`, goes to the owner and is not written into a test |
| IB12 | The guided step 5 at 1024, 1280 and 1440 wide | Each of the five option labels, including `Add another income`, stays on one line, centred in its button (ticket 48, GL16 extended by that label). At 1024 the row's one-row rule (GL10) is measured too; if five options do not fit one row there, the builder stops and reports, because the layout is the owner's (ticket 48) |
| IB13 | Six incomes on Enter, on Continue and on the guided step 5 (one box and five items) | No add button; J8 shows; removing one income brings the add button back |

### Edge cases the rows rest on

- No income means no `moreIncome` key, no pay mark, no ring, and `None` on line 8.
- A repeating income with no first pay day has no pay day anywhere: no mark, no ring, and food help's income is unknown. A one-time income with no pay day and a known usable day still has its one payment on the usable day, as today (ID10).
- An amount of $0 is a known amount. It is listed and adds nothing.
- Choosing "How often" or a kind alone does not make a guided answer: an answer exists when its amount, a day or how it is paid holds an answer, as today. On Enter and Continue an item exists once it is added, and its unchosen fields are errors.
- The order of the list is the order entered. Nothing sorts it, so paper and Continue agree.
- A pay day after Day 180 is never drawn or summed. A payment whose pay day is after Day 180 and whose usable day is inside has its day on the usable day and is added to the what-if, with no mark (ID12).
- A payment whose day is before the first drawn day is never added to the what-if.
- Two incomes may share a kind, a day and a way of paying. They are two incomes.

## Tests whose pinned wording or path changes

| Test | Change |
|---|---|
| `guided-form.test.ts`: "the income that is kept" and the QM25 rows that name `keptIncome` or `Not counted:` | Rewritten as IG1 to IG11. No oracle value changes. The test helper that builds an income answer gains How often chosen as Just once, so every other row that builds an income runs as it did |
| `e2e/guided-start.spec.ts` (in flux for ticket 53): the two-box journey near lines 1150 to 1166 that pins `SEVERAL_INCOMES` and `Not counted: Pay from a job`; every journey that fills an income box | Expects two summary lines and both pay marks; each income box journey chooses Just once |
| `entry-form.test.ts`, `continue-form.test.ts`, the slot tests | `draft.income` becomes `draft.incomes`, a list; each test that fills a new income chooses Just once and Pay from a job. Field ids and messages for the first income are unchanged. Existing rows unedited except for that answer; new rows appended |
| `e2e/support/typed-dana.ts`, `e2e/support/typed-guided.ts`, `e2e/support/seeded-journey.ts` | Each types an income: two answers are added (How often: Just once; What kind of income: Pay from a job, where asked). No expected value changes |
| `e2e/enter-balances.spec.ts`, `e2e/enter-costs.spec.ts`, `e2e/review-fixes.spec.ts`, `e2e/food-help-hint.spec.ts`, `e2e/paper-return.spec.ts`, `e2e/accessibility.spec.ts` | Each types an income or pins the order or the first focus of Pay I expect. The same two answers are added; the first focus after Add pay I expect moves from `Day I expect it` to the kind choice (decision 13); the Tab-order lists gain the two groups. No expected figure changes. The builder finds each by searching for `Day I expect it` and `Add pay I expect` |
| `e2e/guided-layout.spec.ts` | Step 5's option list gains `Add another income` (GL16, GL10: IB12) |
| `money-picture.test.ts` (M5, CM11, CM12, PL10, PL11), `pay-day-picture.test.ts`, `back-on-track-picture.test.ts` | `picture.pay` and a panel's `pay` are blocks. Every pinned word is unchanged. Existing rows unedited except for reading the block; new rows appended |
| `words.test.ts` | Existing rows unedited; new rows appended (IW2, IW3, IW5) |
| `apply.test.ts`, `back-on-track.test.ts`, `pay-day-calendar.test.ts`, `back-on-track-calendar.test.ts`, `food-help.test.ts`, `return-values.test.ts`, `week-sheet.test.ts` | Existing rows unedited; new rows appended |
| `e2e/privacy-audit.spec.ts`, `e2e/seeds.ts` | Gain the second seed |
| `blank-week-sheet.test.ts` (rows near 144 and 170), `e2e/blank-print.spec.ts` (10 pages) | Only if cut 1 is not taken. A page count above 10 goes to the owner, not into the test |
| Unedited, and a check that they are: `fixtures.ts`, `forecast-fixtures.test.ts`, `return-update.test.ts`, `card-access.test.ts`, `payment-methods.test.ts`, `timing-request.test.ts`, `e2e/week-sheet.spec.ts` (4 pages for Dana), `e2e/fictional-example.spec.ts`, `e2e/update-from-today.spec.ts` | |

## Size and schedule risk

Size, my estimate and unverified: large, 3 to 4 working days built serially with one independent review for each stage. Today is Sat Dec 5. **The feature freeze is Tue Dec 8.** **A stage that does not pass the full check (`vp run check`) and its independent review by the end of Mon Dec 7 is held until after Gate 3 (Thu Dec 10).** A held stage is not marked done and is not built on; the coordinator decides whether its work waits in the checkout or is set aside by the owner's word, and no branch or worktree is made. Ticket 53 is claimed and must land first, because it is editing four of this ticket's files. So the whole ticket is unlikely to land before the freeze, and the order below is made to stop cleanly: each stage leaves an app that can ship as it stands.

**Stage 1: domain, paper and readers (about 1 to 1.5 days).**
- Files: `types.ts`, `income.ts` and its test, `apply.ts` and its test, `back-on-track.ts`, `calendar-days.ts`, `calendar-grid.ts`, `food-help.ts`, `words.ts`, `return-values.ts`, `week-sheet.ts`, `money-picture.ts`, `money.tsx`, `day-panel.tsx`, `calendar.tsx` (the blocks, J19, J20, J21, J24) and `update.tsx`.
- Rows that must pass: ID1 to ID13, IA1 to IA10, IR1 to IR11, IC1 to IC7, IF1 to IF11, IW1 to IW5, IP1 to IP11, IM1 to IM8, IU1 to IU3, and every unedited oracle row (Dana, Renee).
- If the work stops here: a person enters one income, as today, on Enter, Continue and the guided start; no form can make a second income, a repeat or a kind, so no screen and no sheet differs from today for anyone. The domain, the picture, the calendar and paper already accept lists, and the rows prove it. Nothing a person sees has changed, and the owner's request is not met.

**Stage 2: Enter, Continue and the guided boxes (about 1.5 to 2 days).** Built in this order, 2a then 2b, and shipped together, because the guided finish builds Enter's draft, which now needs How often.
- 2a, Enter and Continue: `income-fields.tsx`, `pay-section.tsx`, `enter.tsx`, `entry-form.ts`, `continue-form.ts`, `continue.tsx`, `continue-words.ts`, the slots, and the Enter and Continue parts of the support files. They ship together, because a sheet that can print two line 8s must be readable in Continue.
- 2b, the guided boxes: `guided-form.ts`, `guided.tsx`, `guided-words.ts` for How often in each box, every answered box kept, `SEVERAL_INCOMES` and `Not counted:` retired, the summary lines, and the guided mapping of Enter's errors.
- Rows that must pass: IE1 to IE13, IN1 to IN7, IG1, IG2, IG8, IG9, IG11 (box part), the browser rows IB1, IB4 to IB7, IB8a, IB9a, IB10 and IB13 (Enter and Continue), and everything of stage 1.
- If the work stops here: a person can list up to six incomes on Enter ("Change my money and costs"), each with a kind, How often (Just once, Every week, Every 2 weeks, Every month), amount, days, way of paying and confirmation; the guided boxes ask How often and keep every answered income, one in each box. The calendar marks every pay day, the ring adds the payments by its day, food help sums them, the sheet prints one line 8 for each, and Continue rebuilds the same session from those lines. "Add another income" is not there: a second income of the same kind comes from Enter.

**Stage 3: "Add another income", accessibility and print (about 0.5 to 1 day).**
- Files: `guided-form.ts`, `guided.tsx`, `guided-words.ts` (the fifth option, its items, the cap count), `e2e/incomes.spec.ts`, `e2e/guided-layout.spec.ts`, and the cut below.
- Rows that must pass: IG3 to IG7, IG10, IG11 (item part), IB2, IB3, IB8b, IB9b, IB11, IB12, IB13 (guided start), and everything of stages 1 and 2.
- If the work stops here: the owner's request is met in full. If it does not get done, stage 2 stands as above.

**Cut, if time runs out partway.** A cut is the coordinator's call.
1. The blank week sheet's line 8 (J23). It is pinned at 10 pages.

Never cut: IR9 (no figure changes), the Dana and Renee rows, the paper round trip once stage 2 ships, the privacy row, the unknown-is-never-zero rows (IF6, IF8, IR5), and J20, which is part of stage 1.

Risks. The four files in flux: the builder rebases on ticket 53 and reruns PD1 to PD14 before changing a signature. The first-load budget of 210,000 bytes. `week-sheet.spec.ts` holds Dana's sheet to 4 pages; Dana is unchanged, but a session with six incomes prints six more lines and six more Assets rows, and its page count is recorded in row IB11 and not pinned. Requiring How often and the kind (decision 19) touches every spec and unit row that types an income; the list is in the table above, and no expected value changes. Five options on guided step 5 may not fit one row at 1024 (IB12).

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [ ] A list of up to six incomes is stored by one atomic command: `setIncomes` replaces the list, is refused as a whole by a seventh income or by any income that fails, and leaves the stored list unchanged when it refuses; `setIncome` and `clearIncome` keep their meaning. Rows IA1 to IA10, IE10, IE11.
- [ ] Each income can repeat (Just once, Every week, Every 2 weeks, Every month), and each payment's pay day, usable day and day follow decision 5. Rows ID1 to ID13.
- [ ] Every pay day the calendar draws is marked; a day with two incomes says so in its name; a month that holds only later pay days is a summary with the J20 line. Rows IC1 to IC7, IM7.
- [ ] The ring adds every counted payment whose day is on or before the ring's day, leaves out a payment with no amount and says so, names how many were added, and changes no figure. Rows IR1 to IR11, IM6, IM8.
- [ ] Food help sums the payments of Day 1 to Day 30 and is unknown when any part it needs is unknown. Rows IF1 to IF11.
- [ ] Paper: each income is its own line 8; the kind is printed whenever it is not Pay from a job and How often whenever it repeats; Continue rebuilds the same incomes; a lone one-time Pay from a job income prints and returns exactly as today. Rows IW1 to IW3, IP1 to IP11, IN1 to IN7.
- [ ] Enter, Continue and the guided start ask kind (where not given), How often and the confirmation as decisions 12, 13 and 19 say, start unchosen, and cap the list at six on every screen. Rows IE1 to IE13, IG1 to IG11, IN3, IN6, IB13.
- [ ] Privacy: the amounts and the choices live in memory only. Row IB7.
- [ ] Accessibility: axe on Enter, Continue and guided step 5 with two incomes at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text; no control under 44 by 44; every remove button has its own name; keyboard only; step 5's five labels each on one line at 1024. Rows IB8a, IB8b, IB9a, IB9b, IB12.
- [ ] Print: a sheet with six full-length incomes keeps every line 8 whole, and its page count is recorded. Row IB11.
- [ ] Wording promises nothing. Row IW4.
- [ ] Dana's and Renee's figures and sheets are unchanged, and no figure changes with income present. Rows IR9, IP1, IP9, IB6.
- [ ] `vp run check` exits 0 on the final tree of each stage, and the first load stays within 210,000 bytes.

## Not in this ticket

- The first part of the owner's message, answered by the coordinator: Enter keeps "Time I counted it", the income part and the withdrawals, as optional parts, because Enter is where answers are changed after the guided start. The rest of that part was read and not run: the pay day picker lists the plan's days and reaches a later date only through "Another date", and Enter rebuilds its draft from the stored session (row IB3 reads it back for incomes). They need the coordinator's own ticket.
- Counting any income in a figure, a pocket, the gap, the first short day or "How long my money lasts".
- A last pay day, twice a month, every 4 weeks, or a payment on a named weekday.
- A different amount for each payment, tax, deductions, or hours times a rate.
- A name for an income, an employer or a client.
- Marking a payment received. Money that has arrived is entered as a balance, through Update from today.
- A ring for each income, or a second ring.
- A month-at-a-time day picker.
- Collapsing the incomes of Enter into short rows. Six incomes make a long Enter page on a phone; that is accepted for the owner's read at Gate 3 (decision 20).
- Any change to Dana's or Renee's figures or fixtures, or to the PRD.

## Questions for the owner

None blocks building. Each has a default.

1. Where should the ring sit when expected income that arrives earlier would keep the money from running short? **Default: on the first payment day on or after the first short day.** In row IR4 (cash $550, Food $10 a day, $50 every week from Dec 4) the first short day is Mon Jan 25, Day 56, and the money would not run short at all if the eight payments of Dec 4 to Jan 22 arrived: the what-if on Jan 25 is +$390. The ring is on Fri Jan 29, the next payment day, at +$400. The other choice is the ring on the first short day itself, Jan 25, at +$390.
2. Is six incomes the right cap? **Default: six.**
3. With weekly pay, the calendar still shows the money running out as if no pay comes, and only the ring shows the what-if. Should income ever count in a figure? **Default: no, never counted**, as the rule file and the PRD say. This is the standing Gate 3 question from ticket 43, and repeating pay makes it sharper.
4. Should a repeating income have a last pay day? **Default: no.** A job that ends is removed by hand.
5. Should an income have a name the person types ("a word or two")? **Default: no**, kinds only.
6. Should the guided start ask the confirmation question? **Default: no**, as today. Enter and Continue ask it for every kind, in the words of J26 for kinds other than Pay from a job.
7. Should later pay days force their month open as a grid? **Default: no.** The first pay day of an income and the ring do; later ones are listed in the month's summary (J20).
8. Is Enter with six incomes acceptable as a long page on a phone? **Default: yes**, with no collapse (decision 20).
9. When a second income is far off and cannot ring (no amount, or paid into a bank account that is not counted), the calendar is drawn out to its pay day, and the ring of the first income then has to hold through all of those days. In row IR12, $100 on Day 57 rings on its own, and shows no ring once a second income with no amount is added on Day 100, because the money is short again from Day 66. **Default: no ring**, since "Back on track" would not be true for the days drawn. The other choice is to judge each ring only through the seven days after its own pay day.

## Proposed changes to DESIGN.md and CONTEXT.md

Proposed, not made. The coordinator edits them.

- `CONTEXT.md`, Domain terms: add "Expected income | An income the person expects: a kind, an amount, a first pay day, a day it can be used, how it is paid and how often. Up to six. Never in a figure" and "Pay day | One day a payment of an expected income is due. A repeating income has many".
- `CONTEXT.md`, Key decisions: "Up to six expected incomes, each one time, every week, every 2 weeks or every month. None is counted in a figure; every pay day is marked, and the ring's what-if adds every payment usable by that day | The owner asked for repeating pay and more than one income, and confirmed that the same date each month is enough for a monthly income | 2026-12-05".
- `DESIGN.md`, Colour: "drawn only when an income has a known amount and a drawn day" becomes "drawn only when a payment with a known amount falls on a drawn day; its what-if adds every such payment usable by that day".
- `DESIGN.md`, Interaction and accessibility: "An expected pay day has a dashed border and a Pay tag" becomes "Every expected pay day drawn has a dashed border and a Pay tag", a cell with two or more incomes says how many in its name, "a month that holds the pay day or the back-on-track day show as grids" becomes "a month that holds an income's first pay day or the back-on-track day", and a month shown as a summary lists its later pay days.
- `.agents/rules/product-invariants.md`: no change.

## For the tickets after this one

- Tickets 34 and 35 do not list this ticket in "Blocked by". If stage 2 ships, ticket 34's walk gains a journey with weekly pay and a second income (IB1, IB2, IB5).
- Ticket 31's audit covers Enter, guided step 5 and Continue with two incomes, if stage 2 ships.
- Ticket 33 (the README) names several incomes only if stage 2 ships.

## Comments

- Drafted 2026-12-05 for the coordinator from three readers' maps and a read of the code at the working tree of that day, while ticket 53 was editing `calendar-days.ts`, `back-on-track.ts`, `calendar-grid.ts` and `money-picture.ts`. Revised the same day under the coordinator's rulings on the first draft (the pay day of each payment, income kept out of `Missing`, the month grids and J20, the kind printed on paper, the cap of six on every screen, the atomic list command, unchosen starts, the four choices, field order, remove names, wording fixes, "Amount each payment", the guided summary, confirmation for every kind, the print and 1024 rows, the long Enter page, the notes on tests, the stages, and the header). Nothing was built, run or committed. Every figure in the rows was worked out by hand and every date checked against Dec 1, 2026 being a Tuesday.
- Checked by reading: `types.ts`, `apply.ts` (`setIncome`, `clearIncome`), `back-on-track.ts` and its diff, the diffs of `calendar-days.ts` and `calendar-grid.ts`, `pay-day-calendar.test.ts` (PD1 to PD14), `food-help.ts`, `words.ts` (`describePay`), `return-values.ts` in full, `monthly.ts`, `week-sheet.ts` (`linesOf`, the Assets and application rows, `factsWith`), `blank-week-sheet.ts`, `pay-section.tsx`, `day-picker.tsx`, `distinct-names.ts`, the income parts of `entry-form.ts`, `enter.tsx`, `guided-form.ts` (`hasInfo`, `keptIncome`, `guidedSummary`), `guided.tsx`, `guided-words.ts`, `continue-form.ts`, `money-picture.ts`, `day-panel.tsx`, `update.tsx`, W1 to W3 in `words.test.ts`, and `e2e/guided-layout.spec.ts` (GL16), `e2e/week-sheet.spec.ts` (`PAGES`) and `e2e/blank-print.spec.ts`.
- The claim that the ring rule in decision 7 equals today's rule for one income rests on reading `backOnTrack`'s loop, not on a run. The ring's pay day is the first counted payment day on or after the first short day, and because the holding run is a suffix of the judged days, the first such payment gives a ring whenever any later one would. IR1 is the proof, and the builder runs it first.
- One reading of the atomic-command ruling, for the coordinator's check: Enter, the guided finish and Continue's replay send `setIncomes` for two or more incomes and `setIncome` for one, because `setIncome` is already a whole-list replacement and `entry-form.test.ts` G1 pins it for Dana. If `setIncomes` should be sent for one income too, G1 and the replay's recorded commands change, and so does proof item (8) under Where this meets the rules.
- Two consequences of the unchosen starts that the coordinator may want to soften: Continue asks How often and the kind for every line 8 although a plain sheet line prints neither (an absent `How often:` means Just once, and an absent `Kind:` means Pay from a job), and the guided boxes now need How often before Next on step 5. No string was added for either.
- Could not determine: whether every command in `apply.ts` spreads the session (IA9 tests it); whether any spec prints a sheet from a guided income that is not from a job (decision 15 makes its kind print either way); how many field entries line 8 costs in ticket 27's count of 32; the page count of a sheet with six incomes (row IB11 records it); whether the first-load budget holds; whether five options fit one row at 1024 on guided step 5; which e2e specs beyond the ones named type an income (the builder searches); and what the owner meant by "it doesn't even reflect the info put in before".
- The decisions under "Coordinator's decisions" are drafted as the coordinator's by recommendation, for the owner's read at Gate 3. The coordinator may change any of them before the build starts.
- Held 2026-12-05: the owner chose to rebuild the app to the mockup first (ticket 55, "The full mockup"), knowing it takes this ticket's place before the feature freeze. Nothing here is built. The design is complete and was checked ruling by ruling; it is built after ticket 55, or after Gate 3 if the freeze comes first. Ticket 55 changes Enter's and the guided start's layout, so the builder re-reads the form sections of this ticket against the rebuilt screens before starting.
- The check of this revision left these points for the builder's first hour (the coordinator's rulings in brackets):
  - [should-fix] 54-more-than-one-income.md:399-412 (Size and schedule risk, stage file lists): Verified. Stage 1's file list names only income.test.ts and apply.test.ts among the tests. Yet its required rows live in back-on-track.test.ts, pay-day-calendar.test.ts, back-on-track-calendar.test.ts, food-help.test.ts, words.test.ts, return-values.test.ts, week-sheet.test.ts, money-picture.test.ts, pay-day-picture.test.ts and the Update test. Stage 1 also turns `picture.pay` into blocks, and M5, CM11, PL10 and PL11 must be edited to read them, or `vp run check` fails at the end of stage 1. Stage 2 requires IB1, IB4 to IB7, IB10 and IB13 in e2e/incomes.spec.ts, but that file is listed only under stage 3. Stage 2 also does not list e2e/guided-start.spec.ts, enter-balances, review-fixes, accessibility, paper-return or food-help-hint, which must change in stage 2 because decision 19's required choices and the new first focus arrive there. A builder who stops at a stage boundary by the file list leaves the check red, which breaks R20's 'shippable'. Fix: In each stage, list every test and spec file whose rows that stage requires. Name the picture tests that read blocks in stage 1, and incomes.spec.ts plus the e2e specs in the R9 table in stage 2.
  - [should-fix] 54-more-than-one-income.md:339 vs 165 vs 393 (IU rows): Verified. The IU section header puts IU1 to IU3 in `update-form.test.ts` and `return-update.test.ts`. The Target files row gives update.tsx no test file. The Tests table lists `return-update.test.ts` under 'Unedited, and a check that they are'. A builder cannot satisfy both. Fix: Name one test file for the IU rows, for example update-form.test.ts with IU2 as a new row. Either keep return-update.test.ts unedited or move it into the 'new rows appended' line.
  - [should-fix] 54-more-than-one-income.md:286-296 (Enter rows), decision 2; entry-form.ts:788-809: Verified. Today's Enter commit compares only the one stored income field by field and sends nothing when it is unchanged. No row covers three stored incomes where the person removes items 2 and 3 and leaves item 1 unchanged. A direct extension of today's check compares item 1, finds it equal and sends no command, so the removals are silently lost. Under the R7 departure this case must send `setIncome`. No row covers a change to `source` alone on a single income either (IE7 covers only `repeats`). Fix: Add an IE row: three stored, items 2 and 3 removed, item 1 unchanged, and expect one command `setIncome` with item 1 and no `moreIncome`. Add one for a kind-only change on a lone income.
  - [should-fix] 54-more-than-one-income.md:116-118 (J2, J3, J4): Verified. No decision or behaviour row places J2, J3 or J4. IW4 only checks their wording, so nothing pins that J3 shows when How often is Every week, Every 2 weeks or Every month, or that J4 shows only for Every month. J23 also has no row; it is a cut, but no row exists for the case where it is not cut. Fix: Add each hint to decision 13, and add an IE or IG row that pins when J2, J3 and J4 show and hide.
  - [nit] 54-more-than-one-income.md:104 (DESIGN.md Words row) and 466-474: Verified. The row justifies J20's date-only days 'because the grid above it shows the day'. A summary month draws no grid, so DESIGN.md's exception for the sub-line beside the calendar does not cover J20 as written. The proposed DESIGN.md changes do not add a J20 exception. The Colour and CONTEXT.md proposals also say 'usable by that day', but decision 5's day is the later of the pay day and the usable day. Fix: Add a proposed DESIGN.md Words exception for J20 with an accurate reason. Reword the proposals to 'whose day (the later of its pay and usable days) is on or before that day'.
  - [should-fix] 54-more-than-one-income.md:87, 322-324, 488 (Continue under decision 19): Plausible (UX). Continue starts How often and the kind unchosen for every line 8. A plain sheet line, including all of Dana's, prints neither. A person copying it has nothing on paper to copy and gets no hint that a missing 'How often:' means Just once and a missing 'Kind:' means Pay from a job. If they guess wrong, the rebuilt line 8 differs from the sheet with no error, as IN7 shows. The reviser flagged this in Comments, but no string was added. Fix: The coordinator should decide on a hint string under J22. For example: 'If the line has no How often, choose Just once. If it has no Kind, choose Pay from a job.' Run it through IW4, or relax R9 for Continue.
  - [nit] 54-more-than-one-income.md:128 (J14) vs decision 17: Verified. Decision 17 says two incomes of one kind read 'Pay from a job, 1 of 2'. J14's guided summary uses a bare `{kind}`, so a job box plus an added job item (IG3) prints two lines that both start 'Pay from a job:'. Fix: Have J14 use the distinctNames form of the kind when two share one.
  - [nit] 54-more-than-one-income.md:204 (IA7): Verified. IA7 expects the session to be 'deep-equal to the one before, with three incomes stored', but the row never states the precondition that three incomes are stored. Fix: State the starting session: three incomes stored, as in IA10.
  - [nit] 54-more-than-one-income.md:69, 219 (IR5 whatIf 'complete' with amountNotKnown): Plausible. Invariant 1 says an unknown input makes the result partial, never complete. IR5 pins the domain's `whatIf` as complete while an unknown amount is left out, and only the picture draws it as partial. Today the picture is the only consumer of `backOnTrackOf` (money-picture.ts:394), so nothing shows wrongly now. A later consumer reading `whatIf.kind` alone would show a complete figure. Fix: Have the Invariant 1 row state that `amountNotKnown` is what makes the figure partial. Add a test that every reader of `whatIf` also reads the flag.
  - [nit] decision 7 vs back-on-track.ts:62-66: Plausible. Today's code rings at the start of the holding run when the pay day is before the first short day and the holding run starts after it. Decision 7 gives no ring in that case. The two agree only while the combined figure never rises between days. The claim that the rule equals today's rests on IR1, and no BT or PD row may cover this case. Fix: Have the builder confirm that the combined figure cannot rise, or add a BT row with the pay day before the first short day and the ring after it.
  - [Coordinator: R7 stands as revised: `setIncomes` for two or more incomes, `setIncome` for one, `clearIncome` for none, since `setIncome` already replaces the whole list. J24 shows only when two or more payments were added. Continue: a line 8 with no "How often" on paper starts on "Just once", and with no kind on Pay from a job, because that is what the paper says; only a new income starts unchosen. J14 uses the "1 of 2" names of decision 17. The what-if is partial in the domain whenever an amount is left out.]
- Claimed 2026-12-06 at 00ad080: ticket 55 is done, and the owner said "yes, start building ticket 54". Stage 1 (the domain, the paper and the readers; no screen changes for a person) is built first. The owner also asked for the app to match the mockup one to one in its styles and structure (ticket 56). Stages 2 and 3 of this ticket, the forms, are built after ticket 56, so they are built once on the final layouts.
- Stage 1 review, 2026-12-06. Two independent reviews of the working tree over 00ad080 (the domain; the paper and the readers), both "approve". Rulings on what they found: (1) an income that cannot ring removes the ring an earlier income earns alone when the earlier one does not hold through the later pay day: kept, written into decision 8, pinned by IR12 and put to the owner as question 9; (2) the reach read the last listed payment, not the latest day: fixed in `payReachDates`, row IR13; (3) `BackOnTrack.added` is an absent key when one payment is added, and is the count from two up, so every BT row of tickets 43 and 53 stays deep-equal and J24 is unaffected: kept, and IR5 reads `added ?? 1`; (4) `payDays` walked every week from a first pay day long before Day 1: it now takes a lower day and skips to it, and `payments`, `payMarks` and food help pass one (rows ID14 to ID16); (5) `payHeadings` for a lone income that is not from a job: row IM4b. Left as they are, none reachable from a form: a hand-built `income: null` with a non-empty `moreIncome` reads as no income on the sheet and in the replay alike; IW1, IR9 and IP1 are guards for later stages. For stage 2: the day panel's kind headings are h3 siblings of "Money left", to be checked against the rebuilt layout; `entry-form.ts` and Continue still handle one income.
- Stage 1 done, 2026-12-06 (the domain, the paper and the readers; no form changes, so a person cannot yet enter a second or a repeating income). Built: `income.ts` (`incomesOf`, `payDays`, `payments`, `payMarks`), the commands `setIncomes` and the whole-list `setIncome` and `clearIncome`, the ring's what-if over every counted payment, the reach per income, the pay marks and the later-pay line of a summary month, food help's income over all payments of Day 1 to Day 30, each income as its own line 8 on paper, and the picture's and the Update screen's readers. Evidence: the coordinator's `vp run check` exits 0 with 2,246 unit tests, Chromium 742 passed and 2 skipped, WebKit 740 passed and 4 skipped, and a first load of 215,658 of 220,000 bytes. Dana's and Renee's rows pass unedited. Stages 2 and 3 follow ticket 56's stage C.
- Stage 2 done, 2026-12-06 (Enter, Continue and the guided boxes; built on ticket 56's rebuilt screens). Evidence: the coordinator's `vp run check` exits 0 with 2,319 unit tests in 122 files, Chromium 790 passed, WebKit 788 passed with 4 skipped, and a first load of 224,770 of 225,000 bytes. Reviewed by a workflow: three lenses (behaviour and accessibility; the domain, the paper round trip and the oracles; look and words), a skeptic per lens, two fix rounds and rechecks. All 9 findings were confirmed. Fixed: a refused Review focused a withdrawal error below an earlier income error; the kind and How often segmented controls wrapped, so they are native radios laid across, as "How it will be paid" is; guided step 5 ran past an 800 pixel window once How often was a repeating choice; tests for when hints J2 to J4 and J26 appear (row IB14); IN2 now checks the Check line. One residue accepted: in a guided box with a repeating income, "Day I can use it" sits about 24 pixels lower than "Day I expect it", because hint J3 is two lines.
  - The coordinator's ruling on the entry count: the count is what a person types, so What kind of income and How often count like any other answer. Dana's first entry on Enter is 29 field entries (ticket 25 measured 27) and her return on Continue is 34 (ticket 27 measured 32), both under the ceiling of 40, and both now pinned (C1 and E1).
  - Rows passing: IE1 to IE17, IN1 to IN7, IG1, IG2, IG8, IG9, IG11 (box part), IB1, IB4 to IB7, IB8a, IB9a, IB10, IB13 (Enter and Continue), IB14, and every row of stage 1 and every Dana and Renee row, unedited. Strings: J1 to J8, J13, J14, J22, J25 to J27, word for word from the table; `SEVERAL_INCOMES` and the `Not counted:` line are retired. Continue's new line 8 starts on Pay from a job and Just once, as the coordinator ruled, where the tests table said unchosen.
  - Stage 3 ("Add another income" on the guided start, IG3 to IG7, IG10, IB2, IB3, IB8b, IB9b, IB11, IB12 and the guided part of IB13) follows ticket 56 stage D. It will need the first-load limit raised.
- Stage 3 done, 2026-12-06 ("Add another income" on the guided start, accessibility and print). Evidence: the coordinator's subagent's full `vp run check` exits 0 with 2,339 unit tests, Chromium 809 passed, WebKit 807 passed, and a first load of about 227,525 of 230,000 bytes. Reviewed by a workflow (three lenses, a skeptic per lens, two fix rounds). Rows IG3 to IG7, IG10, IG11, IB2, IB3, IB8b, IB9b, IB11, IB12 and IB13 pass; J8 to J12 and J23 are built (cut 1 was not taken: the blank sheet's line 8 is in and the blank sheet still prints 10 pages). The cap counts answered boxes plus every item on the page, so the list never holds more than six answers.
  - For the owner's read: a session with six incomes prints a five-page week sheet (row IB11; recorded, not pinned; Dana's own sheet stays at four pages). With one "Add another income" item open, guided step 5 ends at about 916 pixels, below a window 800 or 900 pixels tall: "What kind of income" now sits beside "How often" from 64em, which saved 33 pixels, but an item's frame, legend and add button add about 115 pixels over a box, so no placement alone fits it. The coordinator kept the item exempt from the fit row GL2 with a cap of 925 pixels so it cannot grow unnoticed. Making it fit means a smaller income box or a lighter item, which is the owner's layout call and a candidate for the UI audit (ticket 61).
