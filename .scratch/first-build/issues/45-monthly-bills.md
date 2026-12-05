# 45: Monthly bills

**What to build:** A cost can repeat every month. Today a cost is one day or every day, so rent, a phone bill or a card minimum has to be entered as "one day" and then forgotten after the plan ends. The domain gains a third schedule, `Monthly = { kind: 'monthly'; dayOfMonth: 1..31; first: LocalDate; last?: LocalDate }`. It comes due on its day of each month, and in a month too short for that day it comes due on the month's last day. It applies everywhere a cost is handled: the forecast and "How long it lasts" (a monthly cost carries past the plan end and through the 180 days counted, as a daily cost does), paid marks and still-owed answers, the calendar and the day panel, Enter's "When" choice (which gains "Every month" with a real date picker for the first due date), the closed cost row, the money picture's cost lines, the week sheet's cost lines, and Continue my work from paper, which can enter and rebuild a monthly line. A monthly cost cannot carry a request to move or split it. No figure in Dana's or Renee's tables changes, because neither has a monthly cost, and no printed line of an existing cost changes.

This ticket builds the domain, Enter, the money picture, the sheet, Update from today and Continue. The guided start's bill step that asks for it is ticket 44, which is built after this one.

**Blocked by:** 03, 10, 14, 15, 16, 23, 26, 27, 28, 36, 42, 43

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** c40eca9266940fc606151a04ed9d790345f562d6

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-04, about the guided start: "on bills i can't even select a day to pay, it just says everyday or on day 5, bills don't work like that"; "consolidate phone and rent of housing under payments I owe". The coordinator's decisions below, taken under the owner's instruction to decide by recommendation until Gate 3. `docs/product/PRD.md`: FR01, FR02, FR03, FR04, the DatedCost row of the data model, AC3, AC7, AC11 and both fixture tables. `DESIGN.md`: Words, States (Partial, Unresolved), Interaction and accessibility, Print. `CONTEXT.md`: Dated cost, Occurrence, How long my money lasts, Unresolved. Spec: Domain model, Forecast rules, Session and updates, the 2026-12-04 entries of the Revised Plan, and the rule under Module layout that adding a union member, a rejection kind or an optional field is not a change to a frozen contract (line 417). Product invariants 1, 2, 4, 5, 9; authored-content rules 6 and 7. Tickets 03 (`forecast`), 14 and 15 (Enter), 16 (timing requests), 23 (the sheet), 26 to 28 (return and update), 36 (how long), 42 (the calendar), 43 (the guided start).

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3. None is an owner decision yet.

1. **The type.** `Monthly = { kind: 'monthly'; dayOfMonth: number; first: LocalDate; last?: LocalDate }`, and `Schedule = Once | Daily | Monthly`. `dayOfMonth` is 1 to 31 and must equal the day of `first`. So `first` is always an unclamped due date, and the day of the month is taken from the date the person picks. `last` is the last due date allowed; the key is absent when the cost goes on. A stored cost never has a `last` key set to `undefined`.
2. **The clamp.** The occurrences of a monthly cost are, for each month from the month of `first`, the date with day `dayOfMonth`, or the month's last day when the month is shorter. Each month is worked out from `dayOfMonth`, never from the month before, so a 31st does not drift to the 28th. A date is an occurrence only when it is on or after `first` and, when `last` exists, on or before `last`. One pure function, `monthlyDates(schedule, through)`, lists them and one more, `monthlyNext(schedule, after)`, gives the next one; every other place reads these two.
3. **Where a monthly cost counts in a run.** `stepLedgers` places every occurrence on or before the run's last day, and also the one occurrence that follows the run's last day. In the plan-length run that follower is the cost's next due date and is listed under owed later, exactly as a one-time cost dated after the plan is. In the 180 day run it is ignored. So a cost whose first due date is after the plan end (rent first due Jan 1 on a plan from Dec 1) is owed later and does not touch the plan's end balance.
4. **How long it lasts.** A monthly cost carries past the plan end and through the 180 days counted, like a daily cost entered through plan end, because rent recurs. `howLong`'s `carried` list gains one entry for it, with `through` the last occurrence in the 180 days and `every: 'month'`. A daily entry has no `every` key, so every existing entry is unchanged. Dana's and Renee's `howLong` results are unchanged.
5. **Paid marks.** `markPaid` accepts an occurrence of a monthly cost from `first` through the plan's last day, and nothing later, as it does for a daily cost. `unmarkPaid` the same. A paid occurrence is not counted.
6. **Still owed (ticket 26).** A monthly occurrence is asked about, answered and carried exactly as a one-time occurrence is: an occurrence dated before the count day, not paid, with no carry that reaches the count day, is unanswered (the figure is partial and says `pastCostUnanswered`); "paid" marks it paid; "still owed" carries it onto the count day or a later day. One difference: "drop" is not offered for a monthly occurrence, because dropping removes the whole cost and with it the months to come. `answerPast` with `drop` on a monthly cost is rejected with the existing `dropNotAllowed`. A person who no longer pays removes the cost in Enter. A day within the plan holds at most one occurrence of a monthly cost that is before the count day and at most one on or after it, because a plan is 14 or 21 days and occurrences are at least 28 days apart.
7. **Timing requests (ticket 16).** A monthly cost cannot carry a request. A monthly cost of kind "Household payment I choose to make" is refused by `timingOriginal` with a new rejection, `timingCostMonthly`; any other kind is refused with `timingKindNotAllowed` as now. A person who wants one month moved enters that month as a one-time "Household payment I choose to make". Rent maps to "Another bill", which is not eligible for a request in any case.
8. **Enter.** "When" gains "Every month" between "Every day" and "No date yet". It shows "First due date", a native date field, and an optional "Last due date". The day of the month is read from the first due date and shown nowhere as a second control. A bill due on the last day of every month is entered by choosing a 31st (for example Dec 31), and it falls on the last day of the shorter months.
9. **Paper.** A monthly cost prints as lines built from its occurrences, by the rule in Build notes. The printed words are `Every month on the 1st, from Day 1, Tue Dec 1`, with ` through <date>` when there is a last due date. Continue my work from paper re-enters the line through the same "Every month" fields Enter has. A past occurrence that is unpaid prints as its own one-day line, so Continue's "Still owed" flow reads it as a one-time cost. A first line whose date is a clamped occurrence prints as a one-day line and the monthly line starts at the next occurrence, so `first` on paper is never a clamped date and re-entry reads the right day of the month.
10. **The calendar.** A monthly occurrence is listed in the cell like a one-time cost, under its own phrase, and is always listed in the day panel's debits. Cells gain `monthly: string[]`; a day gains `monthly: CostId[]`. A cut is named below.
11. **Return values.** Adding the union member changes no existing return value. `ReturnCost`, `ReturnValues`, every printed line of an existing cost and every line number of a session with no monthly cost are equal to what they are now (rows MP10, MH9). A session with a monthly cost can print more than one line for it, as a daily cost with a paid day does, so the lines after it are numbered one higher for each extra line.

## Where this conflicts with the rules, and how the ticket handles it

| Where | Conflict | How this ticket handles it |
|---|---|---|
| `CONTEXT.md` Dated cost ("a date or daily range"); PRD data model DatedCost ("date/daily range"); spec Domain model (`schedule: Once \| Daily`) | A third schedule | The spec's Revised Plan entry of 2026-12-04 states it and wins over the older text. The spec's rule on frozen contracts says a union member is not a change and needs no stop. The PRD is not edited. The coordinator edits `CONTEXT.md` (proposed below). Every compile error the new member causes is fixed by handling it as the tables say, never by a cast or a catch-all |
| Spec Forecast rules: "A cost dated after the plan end is listed as owed later and stays out of the end balance" | A monthly cost has occurrences after the plan end | Only the next due date after the run is listed as owed later (decision 3). Occurrences inside the run count. The plan end date and the end balance are not changed by a later occurrence. Invariant 9 holds: nothing moves the plan end |
| Ticket 36: "A one-time cost counts on its date", "Daily costs carry on past the plan end" (W32) | Monthly costs carry too | New strings for the clause, the heading and the counting sentence, chosen by what is carried (strings M9 to M12). When no monthly cost is carried every existing string is word for word the same (row MH8) |
| Ticket 16 | A request names one occurrence | A monthly cost is refused (decision 7). No request code changes except the one new rejection and its line |
| Ticket 26: "drop" is an answer to a past occurrence | Dropping a monthly occurrence would remove its future | "Drop" is not offered and is rejected (decision 6) |
| `DESIGN.md`, Interaction and accessibility: "Days inside the plan are chosen from a list. Only the plan start is typed as a date" | A first due date is a date field | The owner asked to pick a real date for a bill. The first due date and last due date use the native date field Enter already uses for "A date after the plan ends". The list stays for Every day and One day. Proposed amendment below |
| `.agents/rules/product-invariants.md` 1, 2 | An unknown amount or an unresolved route on a monthly cost | The occurrence adds nothing, the figure is partial and names the cost, as for any cost (rows MF6, MF7). Cash and card stay separate. Nothing is assigned to cash |
| Ticket 05's return-values contract | `ReturnSchedule` gains a member | A union member, which the frozen-contract rule allows. No existing field or line changes (decision 11, rows MP10, MH9) |
| PRD fixtures: Dana and Renee | A schedule change near the forecast | Neither fixture has a monthly cost. Every row of `forecast-fixtures.test.ts`, `how-long.test.ts`, `calendar-days.test.ts`, `apply.test.ts` and `return-values.test.ts` passes with no expected value edited. A failing oracle row stops the ticket and asks the owner |

## Size and schedule risk

Size, my estimate and unverified: large. The domain change touches `types.ts`, `apply.ts`, `forecast.ts`, `calendar-days.ts`, `how-long.ts`, `return-update.ts`, `return-values.ts`, `timing-request.ts`, `words.ts` and the new `monthly.ts`; Enter's draft, form and cost section; the money picture, the calendar grid and the sheet; the update and continue forms. The part easy to under-count is the whole-object assertions: every test that builds a `CalendarDay` or `GridCell` by hand gains the new field, as ticket 43 did for `backOnTrack`. Serial build with one independent review and a look at 320, 360 and 1280 pixels: 2.5 to 3.5 working days.

Dates. Today is Fri Dec 4. The feature freeze is Tue Dec 8, the owner's source re-reads are Wed Dec 9, ticket 34 and Gate 3 are Thu Dec 10. This ticket is built first, Sat Dec 5 to Mon Dec 7, then ticket 44. Together the two are 4.5 to 6.5 working days against four days to the freeze: they do not fit without a cut or a later freeze. That is for the coordinator and the owner to decide.

**Cut, if Dec 7 is at risk, in this order.** A cut is the coordinator's call, not the builder's.
1. The last due date: `last` in the type, the "Last due date" field, `through` on paper and rows MD6, MA5, MA6, MP2 and MR2. A monthly cost then goes on until it is removed or changed. About 0.4 day.
2. The monthly lines in the calendar cell: `GridCell.monthly`, `CalendarDay.monthly`, the cell phrase and rows MC1 to MC3. The occurrences stay in the day panel's debits and in every figure. About 0.3 day.
Never cut: the forecast, how long it lasts, still owed and paid marks, paper, the privacy and accessibility rows, and every Dana and Renee row.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [x] `types.ts` has `Monthly` and `Schedule = Once | Daily | Monthly`, the optional `every?: 'month'` on `CarriedCost`, `CalendarDay.monthly`, and the rejection `timingCostMonthly`. Nothing is renamed, removed or given a new meaning.
- [x] `src/packages/domain/monthly.ts` holds `monthlyDates`, `monthlyNext`, `monthlyClamped` (true when an occurrence's day is not `dayOfMonth`) and `ordinal`, exported from the domain index. Rows MD1 to MD11.
- [x] `apply` accepts a monthly cost by the rules of rows MA1 to MA13: `first` on or after Day 1 with no upper bound, `dayOfMonth` equal to the day of `first`, `last` on or after `first`, a plan required. `markPaid`, `unmarkPaid`, `editCost`, `setPlan` and `answerPast` handle it as decisions 5 and 6 say.
- [x] `forecast` and `stepLedgers` place monthly occurrences by decision 3, carry a still-owed occurrence by decision 6, and mark an unknown amount or an unresolved route as any cost. Rows MF1 to MF9.
- [x] `howLong` lists a monthly cost in `carried` with `every: 'month'`, and `describeHowLong` words it by rows MH1 to MH9: the clause, the heading, the carried line and the counting sentence. A session with no monthly cost words every string as it does now.
- [x] The calendar lists monthly occurrences in the cell, in the cell's name and in the day panel by rows MC1 to MC6. The figures of every day are unchanged by the listing.
- [x] Enter's "When" has "Every month", with "First due date" and "Last due date", the amount label "Amount each month", the words of a closed row, and errors by rows ME1 to ME10. A stored monthly cost is read back into the same fields.
- [x] Update from today asks about and marks monthly occurrences as one-time ones are, with no "drop", by rows MU1 to MU7.
- [x] A monthly cost cannot carry a request: `timingCostMonthly` is returned, its line is shown, and the request screen offers the cost no request. Rows MA12, MT1 to MT3.
- [x] The week sheet and Continue my work from paper print and re-enter a monthly cost by rows MP1 to MP10 and MR1 to MR6. The printed line is `Every month on the 1st, from Day 1, Tue Dec 1`. The rebuilt session's figures equal the original's.
- [x] Every figure of Dana and Renee is unchanged; `forecast-fixtures.test.ts`, `how-long.test.ts`, `calendar-days.test.ts`, `apply.test.ts`, `return-values.test.ts` and `week-sheet.test.ts` pass with no expected value edited. Whole-object assertions gain `monthly: []` and nothing else.
- [x] Wording promises nothing: no string trips `findBannedPhrases`, none says safe, covered or fine, none predicts. Rows MW1 to MW4.
- [x] Privacy: a monthly cost's amount and dates appear in no URL, history state, storage, log or request. The privacy guard passes with seeds typed in the monthly fields. Row MB6.
- [x] Browser rows MB1 to MB8 pass in Chromium and WebKit, under the privacy guard, with axe at the three conditions of the fixture and no control under 44 by 44.
- [x] `vp run check` exits 0 on the final tree.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/monthly.ts`, `monthly.test.ts` | New. `monthlyDates`, `monthlyNext`, `monthlyClamped`, `ordinal`. Rows MD1 to MD11 |
| `src/packages/domain/types.ts` | `Monthly`, `Schedule`, `CarriedCost.every`, `CalendarDay.monthly`, rejection `timingCostMonthly` |
| `src/packages/domain/index.ts` | Export `monthly.ts` |
| `src/packages/domain/apply.ts`, `apply.test.ts` | `checkCost`, `occurrenceDates`, `keptStillOwed`, `setPlan`'s early check, `answerPast`'s drop rule. Rows MA1 to MA13 |
| `src/packages/domain/forecast.ts`, `forecast-monthly.test.ts` | `checkPreconditions`, `occurrencesOf`, the carry test, `lastPastPlan`. New test file so `forecast-fixtures.test.ts` is not edited. Rows MF1 to MF9 |
| `src/packages/domain/how-long.ts`, `how-long-monthly.test.ts` | `CarriedCost.every`. Rows MH1 to MH3 |
| `src/packages/domain/return-update.ts`, `return-update.test.ts` | `onceOccurrences` gains the plan's last day and lists monthly occurrences; `updateQuestions` and `dropForbidden`. Rows MU1 to MU7 |
| `src/packages/domain/calendar-days.ts`, `calendar-grid.ts`, their tests | `monthly` on the day and on the cell, the cell name phrase. Rows MC1 to MC6 |
| `src/packages/domain/return-values.ts`, `return-values.test.ts` | `ReturnSchedule` gains `monthly`; `costLines` builds the lines by the paper rule; `replayReturnValues` sends `monthly`. Rows MP1 to MP10 |
| `src/packages/domain/timing-request.ts`, `timing-request.test.ts` | `timingOriginal` refuses a monthly cost. Rows MT1, MT2 |
| `src/packages/domain/words.ts`, `words.test.ts` | `scheduleWords` for monthly; `describeHowLong` words the three cases; `howLongCarriedHeading` and `howLongCarryClause` become chosen by what is carried (the existing constants keep their words). Rows MH4 to MH9, MW1 to MW4 |
| `src/packages/content/timing-request.ts`, `timing-request.test.ts`, `src/ui/screens/request/request-form.ts` and its test | The line for `timingCostMonthly`; the switch in `rejectionMessage`. Row MT3 |
| `src/ui/screens/enter/entry-form.ts`, `entry-form.test.ts` | `CostDraft` gains `due` and `dueLast`; `when` gains `monthly`; `costInputOf`, `toEntryDraft`, `returnScheduleOf`, the clearing of stale fields. Rows ME1 to ME10 |
| `src/ui/screens/enter/costs-section.tsx` | The "Every month" choice and its fields; `WHEN_ORDER`, `WHEN_WORDS`, the amount label |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts`, `calendar.tsx`, `day-panel.tsx`, `tray.tsx` | `whenPart` for monthly; the cell's lines; the carried list heading |
| `src/packages/sheets/week-sheet.ts`, `week-sheet.test.ts` | Reads `describeHowLong` and `describeCost` as before; rows MP8, MH9 |
| `src/ui/screens/update/update-form.ts`, `update-form.test.ts`, `update.tsx` | Monthly occurrences in the rows; no drop choice. Rows MU4 to MU7 |
| `src/ui/screens/continue/continue-form.ts`, `continue-form.test.ts`, `continue-words.ts` | `costValues` builds the monthly schedule; the intro line. Rows MR1 to MR6 |
| `e2e/monthly-bills.spec.ts` | New. Rows MB1 to MB8 |
| `e2e/support/a11y-states.ts` | One `enter/monthly` state with axe |
| `src/ui/screens/guided/*` | Not edited. The guided start reads the new schedule in ticket 44 |
| `docs/product/PRD.md`, `.agents/`, `docs/agents/` | Not edited |

## Build notes

**The occurrence function.** `monthlyDates(schedule, through)` returns the occurrences from `first` through `through`, and through `last` when it exists, in date order. Each is `clampedDate(year, month, dayOfMonth)`: the day `dayOfMonth`, or the month's last day when `dayOfMonth` is greater than the month's length. Leap years follow the calendar (Feb 29 in 2028). It works on `LocalDate` text only, with the helpers in `dates.ts`, and never builds a `Date` from local time. `monthlyNext(schedule, after)` is the first occurrence after `after`, or null when `last` is before it.

**The forecast.** In `occurrencesOf`, a monthly cost gives `monthlyDates(schedule, end)` and, when it exists and is on or before `last`, the one `monthlyNext` after `end`. The existing loop then treats an occurrence after the run's last day as owed later. `checkPreconditions` throws `RangeError` for a `dayOfMonth` that is not an integer from 1 to 31, for one that differs from the day of `first`, and for a `last` that is not a real date. The carry test `cost.schedule.kind === 'once'` becomes `!== 'daily'`. `lastPastPlan` is set for a monthly cost too, when an occurrence is after the plan end and inside the run. `pendingOccurrences` calls `onceOccurrences(costs, installments, planEnd)`, where `planEnd` bounds a monthly cost's occurrences so that every later month is not a question.

**The calendar.** `calendarDays` lists `monthly` for a monthly cost on every day it has an unpaid occurrence on or after the count day inside the drawn days. A cell name gains `, monthly cost: Rent −$600` after the one-off phrase and before nothing else. The key, the figure and the hatch are unchanged.

**Paper.** For a monthly cost with first date `f`, last date `l` (maybe absent) and count day `a`, in this order, the lines are:
1. For each occurrence `d` with `f <= d < a`, not paid: one one-day line `{ kind: 'once', on: d }`, with the `stillOwed` entries in force that a one-time cost prints. This is at most one occurrence.
2. Let `n` be the first occurrence on or after `a` that is not paid. When there is none, no more lines. When `n` is a clamped date (`monthlyClamped`), one one-day line for `n`, and `n` becomes `monthlyNext(schedule, n)`; when that is null or after `l`, no more lines.
3. One monthly line `{ kind: 'monthly', first: n, last: l }`, with no `last` key when `l` is absent.
Because a plan is at most 21 days and occurrences are at least 28 days apart, a plan holds at most one occurrence on or after `a` and one before it. `toReturnValues` never splits a monthly cost at a paid mark in the middle. `replayReturnValues` sends a `monthly` line as `addCost` with `dayOfMonth` read from `first`.

**Enter.** `CostDraft.when` becomes `'once' | 'daily' | 'monthly' | 'noDate'`, with `due: string` (the first due date, a date field value, `''` while empty) and `dueLast: string` (`''` means it goes on). `newCostDraft` has `due: ''` and `dueLast: ''`. `costInputOf` builds `{ kind: 'monthly', dayOfMonth, first }` with `last` only when `dueLast` is not empty. Changing "When" clears the shown errors of `on`, `first`, `last`, `due` and `dueLast`.

**Update.** The "Paid today" row and the past question use the cost's own amount. The past question lists only "Paid" and "Still owed" for a monthly occurrence, by `dropAllowed: false`, which the screen already honours.

## Strings

Every user-facing string this ticket adds or changes, word for word. Strings that Enter, Update and the sheet already own are reused and not listed.

| Id | Where | Text |
|---|---|---|
| M1 | Enter and Continue, the "When" choice, between "Every day" and "No date yet" | Every month |
| M2 | Enter and Continue, the amount label when When is Every month | Amount each month |
| M3 | Label of the first date field | First due date |
| M4 | Hint under M3 | Choose the next day it is due. It repeats on this day of each month. |
| M5 | Label of the last date field | Last due date |
| M6 | Hint under M5 | Leave empty if it goes on. |
| M7 | Error, First due date empty | Choose the first due date. |
| M8 | Words of a monthly cost on the sheet, the closed Enter row and Continue's lines | Every month on the {ordinal}, from {day}, and ` through {day}` after it when there is a last due date. For example: `Every month on the 1st, from Day 1, Tue Dec 1`, `Every month on the 31st, from Thu Dec 31, 2026 through Mon Mar 1, 2027` |
| M8b | The money picture's cost line | `{label}: {amount} every month on the {ordinal}, from {day}` and ` through {day}`, then `. Can be paid by: ...` as for any cost. For example: `Rent: $600 every month on the 1st, from Day 1, Tue Dec 1. Can be paid by: Cash only.` |
| M9 | The carry clause under "How long it lasts" | Only monthly costs carried: `Monthly costs carry on past the plan end.` Both kinds: `Daily and monthly costs carry on past the plan end.` Only daily: the existing `Daily costs carry on past the plan end.` |
| M10 | The heading of the carried list | Only monthly: `Monthly costs carried past the plan end`. Both: `Daily and monthly costs carried past the plan end`. Only daily: the existing `Daily costs carried past the plan end` |
| M11 | A monthly entry of the carried list | `{amount}, each month through {day}`, for example `$600, each month through Sat May 1, 2027` |
| M12 | The counting sentence, only when a monthly cost is carried, after "A cost with a date counts on that date." | A monthly cost keeps coming due on the same day of each month, on the last day of a shorter month, until its last due date if it has one. |
| M13 | Cell name, after the one-off phrase | `, monthly cost: Rent −$600` |
| M14 | Rejection line for `timingCostMonthly` | This cost repeats every month, so it cannot be moved or split here. Its dates and amount stay as they are. |
| M15 | Continue's cost intro, one sentence added | Add one cost for each line from line 9, in the order on my sheet. A daily cost starts on its first unpaid day. A monthly cost starts on its first unpaid due date. |

Patterns: `{ordinal}` is `1st`, `2nd`, `3rd`, `4th` to `20th`, `21st`, `22nd`, `23rd`, `24th` to `30th`, `31st`; the teens `11th`, `12th`, `13th` take `th`. `{day}` is `dayLabel`: `Day 1, Tue Dec 1` inside the plan, `Fri Jan 1, 2027` outside it. `{amount}` is `formatAmount`; an unknown amount reads `I don't know`. Reused unchanged: "When", "Every day", "One day", "No date yet", "Enter a real date.", "This date is before Day 1. Choose Day 1 or later.", "The last day is before the first day.", every Update word.

## I/O and edge cases

Day 1 is Tue 2026-12-01 in every row, the plan is 14 days unless a row says otherwise, and the 180 days counted end on Sat 2027-05-29. Money is in whole cents in the code; dollars are written here. "Rent" is `{ id: 'c1', label: 'Rent', amount: known 60000, schedule: { kind: 'monthly', dayOfMonth: 1, first: '2026-12-01' }, permitted: 'cash', assigned: 'cash', kind: 'otherBill', issuer: 'notApplicable', paid: [] }`. The session of the "Rent" rows has no card ("No card"), cash `$1,000` unless a row says otherwise, and the snapshot dated 2026-12-01.

### The dates (`monthly.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| MD1 | `monthlyDates` day 1, first 2026-12-01, through 2027-05-29 | `2026-12-01`, `2027-01-01`, `2027-02-01`, `2027-03-01`, `2027-04-01`, `2027-05-01`. Day numbers 1, 32, 63, 91, 122, 152 |
| MD2 | Day 31, first 2026-12-31, through 2027-05-29 | `2026-12-31`, `2027-01-31`, `2027-02-28`, `2027-03-31`, `2027-04-30`. March is the 31st again: no drift. `monthlyNext` after 2027-04-30 is `2027-05-31` |
| MD3 | Day 31, first 2028-01-31, through 2028-06-30 | `2028-01-31`, `2028-02-29`, `2028-03-31`, `2028-04-30`, `2028-05-31`, `2028-06-30` |
| MD4 | Day 30, first 2027-01-30, through 2027-04-30 | `2027-01-30`, `2027-02-28`, `2027-03-30`, `2027-04-30` |
| MD5 | Day 29, first 2027-01-29, through 2027-03-31; and first 2028-01-29, through 2028-03-31 | `2027-01-29`, `2027-02-28`, `2027-03-29`; and `2028-01-29`, `2028-02-29`, `2028-03-29` |
| MD6 | Day 1, first 2026-12-01, last 2027-02-01, through 2027-05-29 | `2026-12-01`, `2027-01-01`, `2027-02-01`. `monthlyNext` after 2027-02-01 is null |
| MD7 | Day 1, first 2027-01-01, through 2026-12-31 | The empty list. `monthlyNext` after 2026-12-31 is `2027-01-01` |
| MD8 | Day 15, first 2026-12-15, through 2027-02-15 | `2026-12-15`, `2027-01-15`, `2027-02-15` |
| MD9 | `monthlyClamped` for 2027-02-28 with day 31; for 2027-01-31 with day 31; for 2027-02-28 with day 28 | true, false, false |
| MD10 | `ordinal` for 1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 30, 31 | `1st`, `2nd`, `3rd`, `4th`, `11th`, `12th`, `13th`, `21st`, `22nd`, `23rd`, `30th`, `31st` |
| MD11 | Day 31, first 2026-12-31, through 2026-12-30 | The empty list, and `monthlyNext` after 2026-12-30 is `2026-12-31` |

### `apply` (`apply.test.ts`)

The session has the plan `{ start: '2026-12-01', lengthDays: 14 }` and a snapshot unless a row says it has none.

| Row | Input | Expected outcome |
|---|---|---|
| MA1 | `addCost` Rent | Accepted. The stored cost equals Rent with `paid: []`, and has no `last` key |
| MA2 | Monthly, day 30, first 2026-11-30 | Rejected `{ kind: 'dateBeforePlanStart' }` |
| MA3 | Day 31 with first 2027-01-30; day 0 with first 2027-01-01; day 32 with first 2027-01-01; day 1.5 | Each rejected `{ kind: 'dateInvalid', field: 'first' }` |
| MA4 | Day 1, first 2027-01-01, after the plan's end 2026-12-14 | Accepted |
| MA5 | Day 1, first 2027-01-01, last 2026-12-31 | Rejected `{ kind: 'rangeReversed' }` |
| MA6 | Day 1, first 2027-01-01, last 2027-02-30 | Rejected `{ kind: 'dateInvalid', field: 'last' }` |
| MA7 | Monthly on a session with no plan | Rejected `{ kind: 'noPlan' }` |
| MA8 | `markPaid` Rent on 2026-12-01; on 2026-12-02; on 2027-01-01 | Accepted; rejected `notAnOccurrence`; rejected `notAnOccurrence` (an occurrence after the plan's last day) |
| MA9 | `editCost` of a daily cost with paid marks on 2026-12-01 and 2026-12-02 to Rent | The stored `paid` is `['2026-12-01']` only |
| MA10 | `setPlan` start 2026-12-02 on a session whose only cost is Rent | Rejected `dateBeforePlanStart` |
| MA11 | `extendPlan` on a 14 day plan with Rent | Accepted, and Rent is unchanged |
| MA12 | `addTimingRequest` on Rent with kind `voluntaryHousehold`, proposed two installments | Rejected `{ kind: 'timingCostMonthly' }` |
| MA13 | After `replaceSnapshot` to 2026-12-08, `answerPast` on 2026-12-01 with paid; with stillOwed on null; with stillOwed on 2026-12-10; with drop | Accepted, `paid` is `['2026-12-01']`; accepted, `stillOwed` is `[{ date: '2026-12-01', on: '2026-12-08' }]`; accepted, `on` `'2026-12-10'`; rejected `{ kind: 'dropNotAllowed' }` |

### The forecast and how long it lasts (`forecast-monthly.test.ts`, `how-long-monthly.test.ts`)

Session R is Rent with cash `$1,000`, planLengthUnsure true. Session S is Rent with cash `$4,000`. Session C is a `Phone` cost, `$100` monthly, day 31, first 2026-12-31, cash, kind `everyday`, with cash `$1,000`.

| Row | Input | Expected outcome |
|---|---|---|
| MF1 | `forecast` of R | Days 1 to 14 each complete `$400` (40000). `endBalance` complete 40000. `firstShortDay` null. `owedLater` equals `[{ costId: 'c1', on: '2027-01-01', amount: { kind: 'known', cents: 60000 } }]` |
| MF2 | `stepLedgers(R, 180)` combined at Day 31, 32, 63, 91, 122, 152, 180 | 40000, −20000, −80000, −140000, −200000, −260000, −260000, all complete. Day 32 is Fri 2027-01-01 |
| MF3 | `howLong` of R | `outcome` is `short`, `lastCovered` `{ day: 31, date: '2026-12-31' }`, `firstShort` `{ day: 32, date: '2027-01-01', cents: -20000 }`, `projected` complete −20000. `pocketFirst` null. `carried` equals `[{ costId: 'c1', amount: { kind: 'known', cents: 60000 }, through: '2027-05-01', every: 'month' }]` |
| MF4 | `stepLedgers(S, 180)` combined at Day 1, 32, 63, 91, 122, 152, 180 | 340000, 280000, 220000, 160000, 100000, 40000, 40000. `howLong` outcome `notShort`, `projected` complete 40000, `carried` through `2027-05-01` |
| MF5 | `stepLedgers(C, 180)` combined at Day 30, 31, 62, 90, 121, 151, 180 | 100000, 90000, 80000, 70000, 60000, 50000, 50000. The Phone debits fall on 2026-12-31, 2027-01-31, 2027-02-28, 2027-03-31, 2027-04-30. `forecast` of C (14 days): `owedLater` equals `[{ costId: 'c1', on: '2026-12-31', amount: { kind: 'known', cents: 10000 } }]` and the end balance is complete 100000 |
| MF6 | R with the amount unknown | Combined at every day from Day 1 is partial with `missing` `[{ reason: 'costAmountMissing', costId: 'c1' }]` and cents 100000. `howLong` is `notShort`, partial. `carried[0].amount` is `{ kind: 'unknown' }` |
| MF7 | R with permitted `otherOrBank`, assigned `unassigned` | Combined subtracts it, partial `[{ reason: 'methodUnresolved', costId: 'c1' }]`. `unresolved` lists c1 once, why `needsBankOrOther`. Cash is unaffected |
| MF8 | R with `last` 2027-02-01 | `howLong` `carried[0].through` is `2027-02-01`. Combined at Day 63 is −80000 and at Day 91 is −80000 (no March rent) |
| MF9 | Dana (`danaOriginal`) and Renee (`reneeOriginal`) with no monthly cost | `forecast`, `howLong`, `calendarDays` and `stepLedgers` deeply equal their results from the commit before this ticket. Every PRD table value is unchanged |

### How it is worded (`words.test.ts`, `how-long-monthly.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| MH1 | `describeHowLong` of R | `covers` `Covers your listed costs for 31 days.`, `runsShort` `(Money runs short Fri Jan 1)`, `carryClause` `Monthly costs carry on past the plan end.`, `carried` `[{ label: 'Rent', value: '$600, each month through Sat May 1, 2027' }]`, `counting` holds the sentence M12 directly after `A cost with a date counts on that date.` |
| MH2 | `describeHowLong` of S | `covers` `Covers your listed costs through the 180 days counted.`, `runsShort` null, the same `carryClause` and `carried` |
| MH3 | R plus Food, $6 every day through plan end, cash | `carryClause` `Daily and monthly costs carry on past the plan end.`; `carried` has Food `$6, each day through Sat May 29, 2027` and Rent as MH1; `howLongCarriedHeading` for it is `Daily and monthly costs carried past the plan end` |
| MH4 | Dana: `howLongCarryClause`, `howLongCarriedHeading`, `howLongCounting` | Word for word as they are today |
| MH5 | The heading for only monthly; for only daily; for both | `Monthly costs carried past the plan end`; `Daily costs carried past the plan end`; `Daily and monthly costs carried past the plan end` |
| MH6 | `describeCost` of R's line | `$600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill` |
| MH7 | `describeCost` of Rent with first 2027-01-01; and of a $600 monthly cost, day 31, first 2026-12-31, last 2027-03-01 (both outside a 14 day plan) | `$600; Every month on the 1st, from Fri Jan 1, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill`; and `$600; Every month on the 31st, from Thu Dec 31, 2026 through Mon Mar 1, 2027; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill` |
| MH8 | Every string of the daily-only and once-only paths | Word for word as before this ticket |
| MH9 | `weekSheet` of Dana and of Renee | Deeply equal to the sheets from the commit before this ticket. No line is renumbered |

### The calendar and the picture (`calendar-days.test.ts`, `calendar-grid.test.ts`, `money-picture.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| MC1 | `calendarDays(R, 'firstShort')` | 32 entries. Day 1 `monthly` is `['c1']`, `debits` is Rent −60000, `combined` complete 40000. Day 2 `monthly` is `[]`. Day 32 `monthly` is `['c1']` and `combined` complete −20000. `oneOff` is `[]` on every day |
| MC2 | `calendarGrid(R, ..., 'firstShort')`, the cells for 2026-12-01 and for 2027-01-01 | The cell has `monthly: ['Rent −$600']` and `oneOff: []`. The name of Day 1 ends `, money left $400, monthly cost: Rent −$600`. The name of 2027-01-01 contains `first short day` and ends `, monthly cost: Rent −$600` |
| MC3 | The same cells for a one-time cost of the same label | `oneOff: ['Rent −$600']`, `monthly: []`, and the name ends `, one-off cost: Rent −$600`, unchanged |
| MC4 | Day panel of Day 32 (R) | `debits` has one line, `Rent −$600 (cash)`, and `debitsTotal` formats `−$600`. The line and total are as for any cost |
| MC5 | `costLine` of R | `Rent: $600 every month on the 1st, from Day 1, Tue Dec 1. Can be paid by: Cash only.` With last 2027-03-01: `Rent: $600 every month on the 1st, from Day 1, Tue Dec 1 through Mon Mar 1, 2027. Can be paid by: Cash only.` |
| MC6 | Every figure of the picture model for Dana and Renee | Equal to before. Every whole-cell assertion gains `monthly: []` |

### Update from today (`return-update.test.ts`, `update-form.test.ts`)

R with the count day moved to 2026-12-08 (`replaceSnapshot`, cash `$400`) unless a row says otherwise.

| Row | Input | Expected outcome |
|---|---|---|
| MU1 | `updateQuestions(R, '2026-12-08')` | `past` is `[{ costId: 'c1', date: '2026-12-01', amount: { kind: 'known', cents: 60000 }, dropAllowed: false }]`, `today` is `[]` |
| MU2 | `updateQuestions(R at Day 1, '2026-12-01')` | `past` `[]`, `today` `[{ costId: 'c1', date: '2026-12-01', paid: false }]` |
| MU3 | Unanswered at 2026-12-08 | Combined Days 8 to 14 partial, cents 40000, `missing` `[{ reason: 'pastCostUnanswered', costId: 'c1' }]`. After `answerPast` paid: complete 40000 on Days 8 to 14. After stillOwed on null: Day 8 complete −20000, `debits` Day 8 `Rent −60000` with `carriedFrom` `'2026-12-01'`, first short day Day 8 |
| MU4 | The update screen's row for the past occurrence | Choices "Paid" and "Still owed" only. No "Drop" |
| MU5 | `updateQuestions` of a daily cost and of a one-time cost | Unchanged |
| MU6 | The day's paid mark on the due day | Marking Rent paid on 2026-12-01 gives `paid: ['2026-12-01']`; the day's debit disappears; Jan 1 is still owed later |
| MU7 | `onceOccurrences` with a plan end for Rent first 2026-12-01 | One entry, 2026-12-01. With the plan end 2027-02-01 and last 2027-02-01: 2026-12-01, 2027-01-01, 2027-02-01 |

### Requests (`timing-request.test.ts`, `request-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| MT1 | `timingOriginal` of Rent with kind `voluntaryHousehold` | `{ ok: false, rejection: { kind: 'timingCostMonthly' } }`. Order of checks: kind first (`timingKindNotAllowed` for Rent as it is), then daily, then monthly |
| MT2 | The same with a daily cost and a one-time cost | `timingCostDaily`; accepted as before |
| MT3 | `rejectionMessage({ kind: 'timingCostMonthly' })` | M14 word for word. `timingRejectionWords` has the key, and the key list pinned in `timing-request.test.ts` gains it |

### Enter (`entry-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| ME1 | A cost draft: label Rent, `$600`, when `monthly`, due `2026-12-01`, dueLast `''`, Cash only | `costInputOf` is ok with schedule `{ kind: 'monthly', dayOfMonth: 1, first: '2026-12-01' }`, no `last` key |
| ME2 | The same with dueLast `2027-03-01` | Schedule `{ kind: 'monthly', dayOfMonth: 1, first: '2026-12-01', last: '2027-03-01' }` |
| ME3 | due `''` | Error at `c:newc1:due`: `Choose the first due date.` |
| ME4 | due `2026-02-30` | Error at `c:newc1:due`: `Enter a real date.` |
| ME5 | due `2026-11-30`, submitted on a plan from 2026-12-01 | Error at `c:newc1:due`: `This date is before Day 1. Choose Day 1 or later.` |
| ME6 | due `2027-01-01`, dueLast `2026-12-31` | Error at `c:newc1:dueLast`: `The last day is before the first day.` |
| ME7 | `toEntryDraft` of a session that holds Rent, and Rent with last 2027-03-01 | when `monthly`, due `2026-12-01`, dueLast `''`; and dueLast `2027-03-01` |
| ME8 | `costSummary` of ME1 and ME2 | The words of rows MH6 and MH7 without the label |
| ME9 | Changing When from Every month to Every day, then back | The shown errors of `due` and `dueLast` are cleared; the typed dates are kept |
| ME10 | `submitEntry` of a draft with ME1 on an empty session with a plan | Commands include `addCost` with the schedule of ME1; the built session's cost equals Rent |

### Paper and Continue (`return-values.test.ts`, `week-sheet.test.ts`, `continue-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| MP1 | `toReturnValues(R at 2026-12-01)` | `costs` is `[{ line: 9, label: 'Rent', amount: known 60000, schedule: { kind: 'monthly', first: '2026-12-01' }, permitted: 'cash', assigned: 'cash', kind: 'otherBill', issuer: 'notApplicable' }]`. The schedule has no `last` key |
| MP2 | The same with last 2027-03-01 | `schedule: { kind: 'monthly', first: '2026-12-01', last: '2027-03-01' }` |
| MP3 | Count day 2026-12-08, 2026-12-01 marked paid | One line, 9, `schedule: { kind: 'monthly', first: '2027-01-01' }` |
| MP4 | Count day 2026-12-08, 2026-12-01 not answered | Line 9 `schedule: { kind: 'once', on: '2026-12-01' }`, line 10 `schedule: { kind: 'monthly', first: '2027-01-01' }`. A cost listed after Rent is numbered from 11 |
| MP5 | Count day 2026-12-08, 2026-12-01 still owed, counting on 2026-12-08 | Line 9 is the one-day line with `stillOwed` `[{ date: '2026-12-01', on: '2026-12-08' }]`; line 10 as MP4 |
| MP6 | Plan from 2027-01-25, 21 days. `Phone` `$40` monthly, day 31, first 2027-01-31, cash. Count day 2027-02-05, 2027-01-31 marked paid | Line 9 `schedule: { kind: 'once', on: '2027-02-28' }` (the clamped occurrence), line 10 `schedule: { kind: 'monthly', first: '2027-03-31' }` |
| MP7 | R at count day 2026-12-01 with 2026-12-01 marked paid | One line, `schedule: { kind: 'monthly', first: '2027-01-01' }` |
| MP8 | The sheet's cost rows for MP1, MP3, MP4 and MP6 | `$600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: Another bill`; `... from Fri Jan 1, 2027; ...`; line 9 `One day: Day 1, Tue Dec 1` and line 10 as the second; for MP6 line 9 `One day: Sun Feb 28, 2027` and line 10 `Every month on the 31st, from Wed Mar 31, 2027` |
| MP9 | `replayReturnValues` of MP4 | The rebuilt session has Rent once on 2026-12-01 as c1 and Rent monthly from 2027-01-01 as c2. Its `forecast`, `howLong` and `calendarDays` figures equal the original's day for day, and the check text of the sheet is equal |
| MP10 | `toReturnValues` of Dana and Renee, and `fromReturnValues` of them | Deeply equal to the literals already in `return-values.test.ts`. No line, field or key is added or renumbered |
| MR1 | A Continue draft with a cost row: Rent, `$600`, When Every month, First due date `2026-12-01`, Cash only | `returnValuesOf` equals MP1's `values` for that cost |
| MR2 | The same with Last due date `2027-03-01` | Equals MP2 |
| MR3 | First due date empty | `continueErrors` has `Choose the first due date.` at the row's due field |
| MR4 | The rows of MP4 entered as two cost rows (one day 2026-12-01 with its still owed, then Every month from 2027-01-01) | `returnValuesOf` equals MP4's values, and `fromReturnValues` of them succeeds |
| MR5 | The rows of MP6 entered as two rows | Equals MP6's values. The monthly row's first due date `2027-03-31` reads as day 31 |
| MR6 | `eligibleOwed` of the rows of MR4 | Lists the one-day row only |

### Words (`words.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| MW1 | Every string of M1 to M15 | Equals the Strings table, word for word |
| MW2 | The same strings | `findBannedPhrases` finds none |
| MW3 | The same strings | None contains the working name of the product (`app.config.ts`) |
| MW4 | M9 to M12 | None contains `safe`, `covered`, `fine`, `all set`, `guaranteed`, `will be`, `you are`, and none predicts; they describe arithmetic on what was entered |

### Browser rows (`e2e/monthly-bills.spec.ts`, Chromium and WebKit)

The clock is 2026-12-01. Every row runs under the privacy guard.

| Row | Journey | Expected outcome |
|---|---|---|
| MB1 | Start, "Work on my money", "Skip to entering my money". Cash `1000`, No card. Add a cost: What it is `Rent`, Amount each month `600`, When Every month, First due date `2026-12-01`, Cash only. Review | Closed row reads `Rent: $600; Every month on the 1st, from Day 1, Tue Dec 1; Can be paid by: Cash only; Paid from: Cash; Kind: Everyday (food, transport or contact)` (the new-cost default kind, left as it is). The picture's How long it lasts reads `Covers your listed costs for 31 days.` and `(Money runs short Fri Jan 1)`, and the carry clause `Monthly costs carry on past the plan end.` |
| MB2 | The same, plan "I'm not sure" | The calendar draws Day 1 to Day 32 (Fri Jan 1). Day 1's cell name ends `money left $400, monthly cost: Rent −$600`. Day 32's name contains `first short day` |
| MB3 | A first due date of `2027-01-01` on a 14 day plan from 2026-12-01 | The picture lists Rent under owed later with its amount `$600` and the date Fri Jan 1, 2027; the Day 14 figure is the cash entered |
| MB4 | A first due date `2026-11-30` | Review is refused with `This date is before Day 1. Choose Day 1 or later.` beside First due date, and nothing is cleared |
| MB5 | Day 8 update: count day 2026-12-08, cash `400`; the past question about Rent due Day 1 | "Paid" and "Still owed" are offered and "Drop" is not. "Paid": the picture shows Days 8 to 14 at `$400` |
| MB6 | The privacy guard with seeds `731.19` as cash, `598.61` as the monthly amount and the dates `2026-12-09` and `2027-02-03` | No network request after the first load, no storage entry, `page.url()` unchanged, `history.state` is `{ app: true, screen, load }`, the seeds appear in no URL, title or log |
| MB7 | Print Dana's sheet: no change. Print R's sheet; read the cost line; open "Continue my work from paper", enter line 9 as printed | The Check line of the rebuilt plan equals the printed one |
| MB8 | Axe at `enter/monthly` (a monthly cost open and closed) at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text; keyboard only: Tab to When, choose Every month with the arrow keys, Tab to First due date and type | No violation, no control under 44 by 44, no sideways scroll, no duplicate control name |

### Edge cases the rows rest on

- A bill due on the last day of every month is entered with a 31st as its first due date (MD2). A person who picks the 30th of April has a bill on the 30th, which falls on Feb 28 in a short February.
- A monthly cost with a first due date that is before Day 1 is refused. A person who owes this month's already-past bill adds it as a one-time cost dated today.
- A cost whose kind is "Credit card minimum" can repeat monthly. No hardship request is built here (tickets 18 and 19 are deferred), and when one is built it must refuse or handle a monthly cost; row MA12's rule is for timing requests only.
- An amount left blank is not entered: each occurrence adds nothing and the figure is partial (row MF6). It is never read as zero.
- The plan's end date never moves for a later occurrence (invariant 9).

## Tests whose pinned wording or path changes

| Test | Change |
|---|---|
| `words.test.ts` rows that pin `howLongCarryClause`, `howLongCarriedHeading`, `howLongCounting` | The constants keep their words; new rows pin the other two cases (MH3, MH5) |
| `timing-request.test.ts` (the key list), `request-form.test.ts` | One new key and one new case |
| `continue-form.test.ts` row that pins `costsIntro` | Gains the M15 sentence |
| `calendar-days.test.ts`, `calendar-grid.test.ts`, `money-picture.test.ts`, the calendar and panel tests | Whole-object assertions gain `monthly: []`. No expected figure is edited |
| `entry-form.test.ts` rows that build a `CostDraft` by hand | Gain `due: ''` and `dueLast: ''` |

## Readings

The ticket is built on these defaults. The owner confirms or changes each at Gate 3. None blocks building.

| Reading | Default taken |
|---|---|
| The day of the month comes from the date picked | The first due date's day is the day of the month. There is no second control. A bill "due the last day" is entered as a 31st |
| `last` is optional | A monthly cost goes on until removed or changed. Enter offers an optional "Last due date" for a payment plan that ends. It is the first cut |
| Monthly costs carry past the plan end | They do, because rent recurs. The 180 day look-ahead and its arithmetic note are the same as for a daily cost |
| Only the next due date after the plan is listed as owed later | One line, not one for every month |
| A past due date is not accepted | The first due date is on or after Day 1. A bill already overdue is added as a one-time cost |
| "Drop" is not an answer for a monthly occurrence | Dropping removes the whole cost. The person removes the cost in Enter |
| A monthly cost cannot carry a request | Refused with one new line. A person asking to move one month's rent enters that month as a one-time cost of kind Household payment I choose to make |
| Paper splits a monthly cost the way a daily cost splits at a paid day | One-day lines for a past occurrence and for a clamped first one; the monthly line from the first unpaid, unclamped due date |
| Monthly cost lines in the calendar cell | Listed under `monthly cost:`; the first thing cut after `last` |
| The words | Mirror the daily words (`Every month on the 1st, from ...` beside `Every day from ...`) so a person who has used the paper reads the screen, and the reverse |

## Not in this ticket

- Weekly, every two weeks, the last day of the month as a pattern, or any other repeat. Only "every month on a day".
- Expected income that repeats. The domain still has one `IncomeExpectation` with one date.
- Editing or moving one occurrence of a monthly cost, or a different amount for one month. Enter it as a separate cost.
- A monthly cost inside a timing or hardship request (tickets 16 and 18).
- The guided start's wiring of bills (ticket 44), and any change to a figure of Dana or Renee.
- A change to the plan length, the plan end or "I'm not sure".
- A date range picker, a calendar widget of our own, or a time of day. The native date field is used.

## Questions for the owner

None blocks building. Each has a default.

1. A bill due on "the last day of the month". **Default:** enter a 31st; shorter months fall on their last day. The alternative is a "last day of the month" choice.
2. Should a bill that is already overdue be enterable as monthly? **Default: no.** It is added as a one-time cost.
3. Should a monthly cost carry through the 180 days counted? **Default: yes.** The owner may prefer it to stop at the plan end, which would leave rent out of "How long it lasts".
4. Is "drop" for a past monthly occurrence needed? **Default: no.**

## Proposed changes to DESIGN.md and CONTEXT.md

Proposed, not made. The coordinator edits both.

- `DESIGN.md`, Interaction and accessibility: after "Days inside the plan are chosen from a list. Only the plan start is typed as a date." add "A cost's first and last due dates are picked as real dates with the browser's date field."
- `CONTEXT.md`, Domain terms: change Dated cost to "A necessary cost with an amount, a date, a daily range or a monthly day, and the payment methods it accepts"; add "Monthly cost | A cost that comes due on one day of each month, and on the month's last day in a month too short for it. It carries past the plan end through the 180 days counted, and it cannot carry a request".
- `CONTEXT.md`, Key decisions: "A cost can repeat every month on a day taken from a real due date; it carries past the plan end like a daily cost and cannot carry a timing request | The owner said bills do not work as every day or one day. Rent recurs | 2026-12-04".

## For the tickets after this one

- Ticket 44 reads `Monthly` for rent, phone and every bill, and builds the due-date field and the "Repeats every month" choice on the fields this ticket adds.
- Tickets 34 and 35 list 44 and 45 in "Blocked by". The coordinator makes that edit. Ticket 34 walks a monthly bill through Enter, the picture, the sheet and Continue.
- Ticket 31's audit and ticket 30's fixture (`enter/monthly`) cover the new fields on the final build.
- Tickets 18 and 19 (deferred): a hardship request must refuse or handle a monthly card minimum when it is built.

## Comments

- Drafted 2026-12-04 by the planning session for the owner's words of the same day, from the built code in `src/packages/domain/`, `src/ui/screens/enter/`, `src/ui/screens/money/`, `src/ui/screens/update/`, `src/ui/screens/continue/` and `src/packages/sheets/`. Nothing was built, run or committed. The dates in the rows were computed by hand from the calendar and are for the builder to check with a test first.
- Could not determine: whether any other file reads `Schedule` without a compile error in the exhaustive switches (the builder runs the type check first and fixes each site by the tables here); whether `request-form.ts` lists eligible costs through `timingOriginal` or by its own test (the builder reads it before row MT3; if it has its own test, the monthly refusal goes there too); how many specs build a `CostDraft` by hand (row ME and the table above assume every one gains `due` and `dueLast`).
- The decisions in "Coordinator's decisions" are the coordinator's by recommendation, for the owner's read at Gate 3.
- Done 2026-12-04: `vp run check` exit 0 on the working tree over c40eca9 (1815 unit tests in 97 files, 5 todo; export checks pass; Chromium 592 passed, 2 skipped; WebKit 590 passed, 4 skipped; a11y coverage verified).
  - Matrix: MD1-MD11, MA1-MA13, MF1-MF9, MH1-MH9, MC1-MC6, MU1-MU7, MT1-MT3, ME1-ME10, MP1-MP10, MR1-MR6, MW1-MW4 and MB1-MB11, plus the MP6 replay row and the key rows.
  - Every hand-computed literal was checked against the ticket's rules before any code was written. The Dana and Renee figures are unchanged, and return values without a monthly cost are byte-identical (MP10, MH9).
  - Not seen failing first: MR3, MR6, MU4, MT2, MT3, MC4, MC5, MP8, MH8, MW1-MW4, and most MB rows.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. The coordinator decided the fixes under the owner's standing instruction:
    - A clamped first date round-trips as one monthly line with an optional `dayOfMonth`. This replaces the ticket's literals for MP6, MP8 and MR5, which expected a one-day line plus a monthly line. The MP6 replay test failed first and now matches the original.
    - The printed calendar lists monthly costs.
    - The key reads `Cost due that day` whenever a monthly line is drawn.
  - New wording beyond M1-M15: `Cost due that day`; Continue's `Day of the month on my sheet`, with its hint; and the error `This day does not fit the first due date.`
  - Deferred: the `enter/monthly` accessibility state, to the owner's later list.
  - Unverified: the new Continue box and key by eye; Safari's native date keyboard.
