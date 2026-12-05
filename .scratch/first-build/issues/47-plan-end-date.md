# 47: Plan end date

**What to build:** A person chooses when the plan ends by picking a date, and the plan can be any whole number of days from 1 to 180. Today "How long is this plan?" offers 14 days, 21 days or "I'm not sure", and the whole product is built on a plan of exactly 14 or 21 days. The question becomes "When does this plan end?", a date field, with the end Day 1 or later and at most Day 180. "I'm not sure. Show me how long my money will last" stays as a choice beside it and keeps today's behaviour exactly: the plan is 14 days and the picture shows how long the money lasts. The domain's plan length widens from `14 | 21` to a whole number of days, 1 to 180, and every place that assumed two lengths reads the length instead. Update from today's extension, which turns a 14 day plan into a 21 day plan, becomes "Extend my plan to" a date the person picks.

It reaches Enter, the guided start's plan question, the plan window and the forecast, the calendar and the money picture, the week sheet's printed days, the paper return (line 2 and the plan line, and Continue my work's re-entry of it), the blank week sheet and Update from today. Dana's and Renee's figures do not change, because both plans are 14 days, and no printed line of a 14 or a 21 day plan changes.

**Built only if ticket 44 is done with time left before the feature freeze (Tue Dec 8); otherwise this ticket goes to the owner's later list after Gate 3.** It is built after 44 and after 46 when 46 is built. It does not need 46: if 46 goes to the later list, this ticket is built without it.

**Blocked by:** 44, 45

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** 295fe694d8bb62d6cc5f91fe5101821e7b762c83

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-04: "How long is this plan? should be instead a calendar for users to choose an end date for the plan or I'm not sure still as an option." The coordinator's decisions below, taken under the owner's instruction to decide by recommendation until Gate 3. `docs/product/PRD.md`: FR02, FR06 (plan dates), the plan-length rules in the Forecasts section ("The view covers 14 days, with a fixed 21-day option for delayed pay. Store and print the start and end dates. A later balance keeps that end date instead of silently adding another 14 days"), AC3, AC7 and both fixture tables. `DESIGN.md`: Words, Interaction and accessibility, Print. `CONTEXT.md`: Plan window, How long my money lasts. Spec: the Revised Plan entry of 2026-12-04 (plan end date), and the older lines on the plan length (Open Points, the field table's row 2, the update after the plan end, the scale limit of 21 days). Product invariants 1, 4, 5, 9; authored-content rules 6 and 7. Tickets 05, 14, 15, 23, 26, 27, 28, 36, 42, 43, 44, 45.

## Coordinator's decisions

Each is the coordinator's, by recommendation, for the owner's read at Gate 3. None is an owner decision yet, except where the owner's words are quoted.

1. **The question.** "How long is this plan?" and its three radio buttons are replaced by a date field, "When does this plan end?", and a tick, "I'm not sure. Show me how long my money will last". The field starts on Day 14 (Day 1 plus 13 days), which is today's default of 14 days, so a person who changes nothing gets what they get now. Ticking "I'm not sure" hides the field and shows today's note (`Set to 14 days. The picture shows how long it lasts.`); unticking brings the field back with the date it had. Choosing a date unticks "I'm not sure".
2. **The range, and a reading of "180 days after Day 1".** The end is Day 1 or later, and the plan is at most 180 days, so the latest end is Day 180, which is 179 days after Day 1. I read the coordinator's "up to 180 days after Day 1" as "a plan of at most 180 days". The reasons: the product's look-ahead is 180 days counted from Day 1 as day 1 (`LOOK_AHEAD_DAYS`), the forecast refuses to run a look-ahead shorter than the plan (`stepLedgers`' `throughDay < lengthDays` guard), and a plan of 181 days would have no look-ahead to cover it. One exported constant, `MAX_PLAN_DAYS = 180`, in `plan-window.ts`, with a test that it equals `LOOK_AHEAD_DAYS`. The owner may mean one day more; question 1.
3. **The type.** `PlanWindow.lengthDays` is a whole number from 1 to `MAX_PLAN_DAYS`, in place of `14 | 21`. Every other use of the union (`ForecastResult.window`, `LedgerRun.window`, `planWindow`, `ReturnValues.planLength`, the `setPlan` command, the drafts) becomes `number`. `setPlan` refuses a length that is not an integer in range with a new rejection, `planLengthOutOfRange`. A plan of 1 day is allowed: it is a valid end date, Day 1.
4. **Shortening and `planLengthInUse`.** Today the rule applies only when 21 becomes 14. It becomes: when the new length is less than the stored one and a count, a withdrawal, or a daily cost's first or last date falls after the new end, `setPlan` is refused with `planLengthInUse`. A one-time or monthly cost dated after the new end is allowed and is listed as owed later, as now. Enter's two messages for this, which name Day 14 and 21 days, are generalised (P8).
5. **"Extend" now.** The command `extendPlan` gains a required `lengthDays` (the new length): `{ type: 'extendPlan'; lengthDays: number }`. It is refused with `planAlreadyLong` when `lengthDays` is not above the stored length, with `planLengthOutOfRange` above 180, and still with `noPlan`. It clears `planLengthUnsure`, as now. On Update from today, "Extend my plan?" has "No, keep my plan ending {end}" and "Yes, extend my plan"; "Yes" shows a date field, "Extend my plan to", which accepts a day after the current end and at most Day 180. A person updating on a day after the plan end must extend to that day or later. The old screen's list of added days is replaced by one line (`This adds {n} days, {first} to {last}.`), because a list of up to 179 days is not readable. Extending a 14 day plan to Day 21 produces exactly the session ticket 28's old extension produced (row EA4). `updateDayState`'s `afterEndCanExtend` is true when the update day is on or before Day 180.
6. **The calendar and the picture.** `calendarDays`, `calendarGrid` and `planWindow` already run on `lengthDays`; nothing is capped except by 180. A plan the person chose draws its own days and no more, as ticket 36 decided. A long plan's calendar uses the month-at-a-time layout ticket 42 built for "I'm not sure": the first month, and any month with a short day, as a grid; every other month as a summary that opens into the same grid (rows EM3). The builder checks that the plan-length path goes through `gridMonths` and `monthTotals`, as the look-ahead path does, and fixes it if it does not.
7. **The week sheet prints the plan's days, with no cap and one notice.** The calendar prints one cell for each day of the plan, as DESIGN.md says, with "Actual:" lines, and a week does not split across pages. A 14 day plan is two or three week rows and a 21 day plan three or four; a 180 day plan is 26 or 27 week rows. A Letter page holds about six or seven of them after the heading and the footer (my estimate, unverified), so a 180 day plan adds about four to five pages to the sheet. The builder measures the page count of a 10 day, a 30 day and a 180 day sheet in Chromium and records them in the Done note, and does not pin the count. The domain cap of 180 days is the only cap. The week sheet screen shows a notice when the calendar has more than six weeks (P13), which names the number of weeks and says the person can clear "Costs and the calendar" to print fewer pages. If the owner finds the page count too much, the cut is to print only the first eight weeks with a sentence saying so; that is a later decision and is not built here (question 3).
8. **Paper.** Line 2 prints `{n} days` (`1 day` for one day), so `14 days` and `21 days` are word for word what they are now, and the plan line `Plan: Day 1, ... to Day N, ... (N days)` is unchanged for them. Continue my work's line 2 becomes a whole-number field, "Plan length", because the printed line is a number of days: a person copies the number from the sheet. It shows `Plan end: ...` under it as it does now, so the person can see the date the number gives. I chose a number over a date on paper because the sheet prints the number, and a date field in Continue would ask the person to compute a date from what the sheet says. The owner may prefer a date there too (question 2).
9. **Ticket 45's paper rule is extended.** Ticket 45 prints a monthly cost as lines built from its occurrences on the assumption that a plan is at most 21 days, so "a plan holds at most one occurrence on or after the count day and one before it". That no longer holds. The rule becomes: one one-day line for each unpaid occurrence before the count day, in date order (with the `stillOwed` entries in force that a one-time cost prints); then the unpaid occurrences from the count day on are grouped into runs of consecutive occurrences, and each run is one monthly line with its `first` and, except for the last run, its `last`; the last run is open-ended (no `last`) unless the cost has one. A clamped first occurrence still prints as a one-day line, as ticket 45 says. Rows EP6 and EP7 are literal. The builder reads ticket 45's `monthly.ts` and its paper code first, and extends them without changing any line of a plan of 14 or 21 days (rows EP1, EP8).
10. **The blank week sheet.** It is a handwriting template with 21 day rows and the hints `14 or 21 days` and `Day 14 or Day 21`. Its two hints change (P14), the rows for days 15 to 21 are labelled `{day} (longer plan)`, and one sentence says that a longer plan continues on a second sheet by hand. It stays 21 rows, because it prints blank and a 180 row template is not a sheet.
11. **Unchanged:** the "I'm not sure" behaviour (14 days, `planLengthUnsure`, the calendar to the first short day), the rule that the end date stays fixed on return unless the person extends it (invariant 9), Dana and Renee, the money fields, the card rules, and every figure the forecast gives for a 14 or a 21 day plan.
12. **DayPicker.** A day chosen inside the plan is picked from a list, as now. A 180 day plan has a list of 180 days. The builder checks the list stays usable at 320 pixels with a keyboard and a screen reader; it is long but valid. No change is planned, and the owner may ask for a month-at-a-time picker later (question 4).

## Where this conflicts with the rules, and how the ticket handles it

| Where | Conflict | How this ticket handles it |
|---|---|---|
| PRD, the forecast section: "The view covers 14 days, with a fixed 21-day option for delayed pay"; FR06 and the plan-length rules (14 or 21 days, "I'm not sure") | A plan of any length from 1 to 180 days | The owner's words of 2026-12-04 ask for it. The PRD is not edited. The spec's Revised Plan entry of 2026-12-04 records the owner's decision and wins over the older text (Open Points, the field table's "14 or 21 days", the update after the plan end, the scale limit of "at most 21 days"). The coordinator edits `CONTEXT.md` (proposed below) |
| Product invariant 9: "The plan end date stays fixed on return unless the person extends it" | Extension now takes any later date | It still never moves unless the person chooses "Yes, extend my plan" and a date (rows EU7, EA4). A later balance, a print and a return from paper keep the end date |
| Product invariant 4 (Dana and Renee are oracles) | The plan window, the forecast's types and `extendPlan` change | Both fixtures are 14 days; `danaAgreed37Delay21` is a 21 day fixture row. Every row of `forecast-fixtures.test.ts`, `how-long.test.ts`, `calendar-days.test.ts`, `apply.test.ts` and `return-values.test.ts` passes with no expected value edited (rows EF7, EP1). A test that calls `extendPlan` with no length changes to pass `lengthDays: 21`, and its expected session is the same. A failing oracle row stops the ticket and asks the owner |
| `DESIGN.md`, Interaction and accessibility: "Days inside the plan are chosen from a list. Only the plan start is typed as a date" | The plan end is picked as a date | It is a native date field with `min` and `max`, like Day 1. Ticket 44 and 45 propose the same kind of amendment. Proposed amendment below |
| `DESIGN.md`, Print: "The week sheet carries a calendar, one cell a day"; "A week does not split across pages" | A 180 day sheet is long | No cap; one notice; the measured page count is recorded (decision 7). Rows keep the rule that a week does not split |
| Ticket 45's paper rule ("at most 21 days") | It stops being true | Extended in decision 9, with literal rows |
| Ticket 36 and 42: "A chosen 14 or 21 day plan draws only its own days; 'I'm not sure' draws to the first short day" | The chosen plan can be longer | The same sentence holds with "a chosen plan" in place of "a chosen 14 or 21 day plan". The coordinator edits the spec's Open Points reading in the proposed changes |
| `authored-content.md` rule 6: wording promises nothing | Plan text | No string says a longer plan is safer, enough or recommended. The hint (P2) says what the field does and the limit |
| Invariant 5: nothing a person enters reaches storage | A typed end date and a typed length | They live in the draft and the session in memory. Row EB8 seeds both |

## Size and schedule risk

Size, my estimate and unverified: medium to large, 2.5 to 3 working days after ticket 44 (and about 3.5 if 46 is built first and the two collide in the same files). The domain change is mostly type widening and one command's shape, and the compiler finds each site. The parts that take time are Enter's draft (the field, the default, the errors, "I'm not sure" as a tick), the guided start's question and summary, Update from today's extension, Continue's number field, ticket 45's paper rule, the print check, and the e2e rows that name the old radio group (ticket 36's L7, the guided rows that choose "21 days", Update's extension rows). The regression surface is every spec that chooses a plan length.

Dates. Today is Fri Dec 4. The feature freeze is Tue Dec 8, the owner's re-reads are Wed Dec 9, and ticket 34 and Gate 3 are Thu Dec 10. Tickets 45 and 44 are built first (about 4.5 to 6.5 working days together, my estimate, already past the freeze). This ticket is built only if 44 finishes early and time is left; otherwise it goes to the owner's later list after Gate 3, and nothing in 44 or 45 changes. It is not in the "Blocked by" line of ticket 34 or 35.

**Cut, if time runs out partway, in this order.** A cut is the coordinator's call, not the builder's.
1. The blank week sheet's changes (decision 10, string P14, row EP9). About 0.2 day.
2. The week sheet notice (P13, row EM5). About 0.2 day.
3. Update from today's date field: a 14 day plan can still be extended only to 21 days through a fixed "Yes, extend my plan to Day 21" choice, with the date field cut and `extendPlan`'s `lengthDays` always 21 from the screen. About 0.5 day. The domain keeps the general command.
Never cut: the date field and its range, "I'm not sure" unchanged, the domain widening, paper line 2 and Continue's field, ticket 45's paper rule (a monthly cost must not print wrong on a long plan), the privacy and accessibility rows, and every Dana and Renee row.

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [x] A plan can be any whole number of days from 1 to 180. `setPlan` accepts 1 to 180 and refuses anything else with `planLengthOutOfRange`; shortening a plan with a later count, withdrawal or daily cost is refused with `planLengthInUse`. Rows EA1 to EA3.
- [x] `extendPlan` takes a new length and extends to any longer length up to 180; extending 14 to 21 gives the session the old command gave. Rows EA4 to EA6.
- [x] The forecast, the calendar and the how-long answer run on the chosen length: a 10 day plan, a 30 day plan across a month end, a 180 day plan and a 1 day plan. Rows EF1 to EF8.
- [x] Enter asks "When does this plan end?" with a date field from Day 1 to Day 180, starting on Day 14, with "I'm not sure" as a tick that keeps today's behaviour. Rows EE1 to EE11.
- [x] The guided start's step 2 asks the same question with the same range and errors, and its summary names the length. Rows EG1 to EG6.
- [x] The money picture and the week sheet show the chosen plan: the plan line, the plan end, the calendar days, the month-at-a-time layout for a long plan, and the notice for more than six weeks. Rows EM1 to EM6.
- [x] Paper: line 2 and the plan line print the length for any plan, are unchanged for 14 and 21 days, and Continue my work re-enters the length from the number on the sheet. Ticket 45's monthly lines are right on a long plan. Rows EP1 to EP9, EC1 to EC4.
- [x] Update from today offers "Extend my plan to" a date from the day after the end to Day 180, requires the plan to reach the day of the count, and leaves the end unchanged when the person chooses No. Rows EU1 to EU8.
- [x] Privacy: the typed end date and length live in memory only; no URL, history state, storage, log or request carries them. Row EB8.
- [x] Accessibility: axe at `enter/plan-end`, `guided/empty`, `update/extend` and `continue/plan` at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text; no control under 44 by 44; the tick and the date field have distinct names; keyboard only. Rows EB9, EB10.
- [x] Wording promises nothing: no string trips `findBannedPhrases`, none says a longer plan is safe, enough or recommended. Rows EW1 to EW3.
- [x] Dana's and Renee's figures are unchanged, and every existing return value for a 14 or a 21 day plan is unchanged. Rows EF7, EP1, EP8, EB11.
- [x] `vp run check` exits 0 on the final tree.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/types.ts` | `PlanWindow.lengthDays: number`; `setPlan` and `extendPlan` command shapes; `ForecastResult.window.lengthDays: number`; `Rejection` gains `planLengthOutOfRange` |
| `src/packages/domain/plan-window.ts`, `how-long.ts` | `MAX_PLAN_DAYS`; the return type of `planWindow`; `LOOK_AHEAD_DAYS` stays 180 |
| `src/packages/domain/apply.ts`, `apply.test.ts` | `setPlan` range check and the general shortening rule; `extendPlan` with a length. Rows EA1 to EA6 |
| `src/packages/domain/forecast.ts`, `calendar-days.ts`, `calendar-grid.ts`, `return-update.ts` | The `14 \| 21` types become `number`; `updateDayState`'s limit is Day 180. Rows EF1 to EF8, EA6 |
| `src/packages/domain/return-values.ts`, `return-values.test.ts`, and ticket 45's monthly paper code | `planLength: number`; the replay's `setPlan`; the extended monthly rule (decision 9). Rows EP1 to EP8 |
| `src/packages/domain/words.ts`, `words.test.ts` | `planLengthWords` becomes `planLengthText(n)`; `planLengthHint` is retired. Rows EW1 to EW3 |
| `src/packages/sheets/week-sheet.ts`, `week-sheet.test.ts`, `blank-week-sheet.ts`, `blank-week-sheet.test.ts` | Line 2 and the plan line read the length; the blank sheet's hints, row labels and sentence (cut 1). Rows EP2 to EP5, EP9 |
| `src/ui/parts/date-field.tsx` | Optional `min` and `max` props, passed to the input. Row EE11 |
| `src/ui/screens/enter/entry-form.ts`, `entry-form.test.ts`, `enter.tsx` | The draft's `lengthDays: number` and `end: string`; `setDraftPlan`, `setDraftEnd`, `setDraftUnsure` replace `chooseDraftLength`; the messages. Rows EE1 to EE11 |
| `src/ui/screens/guided/guided-form.ts`, `guided-form.test.ts`, `guided.tsx`, `guided-words.ts` | The answers' plan field (`end: string`, `unsure: boolean`), the question, the summary line, `answeredCount`. Rows EG1 to EG6 (replacing QM11 and QS3 of ticket 44) |
| `src/ui/screens/continue/continue-form.ts`, `continue-form.test.ts`, `continue.tsx`, `continue-words.ts` | A whole-number field for line 2; the draft's `lengthDays: number`. Rows EC1 to EC4 |
| `src/ui/screens/update/update-form.ts`, `update-form.test.ts`, `update.tsx`, `update-words.ts` | The extension's date field and its messages; `workingSession`; the strings of P12. Rows EU1 to EU8 |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts` | The plan line and the month layout for any plan length. Rows EM1 to EM3, EM6 |
| `src/ui/screens/week-sheet/week-sheet.tsx`, `section-options.ts` and its test | The notice of P13. Row EM5 |
| `e2e/plan-end-date.spec.ts` (new), `e2e/how-long.spec.ts`, `e2e/guided-start.spec.ts`, `e2e/update-from-today.spec.ts`, `e2e/paper-return.spec.ts`, `e2e/support/a11y-states.ts` | Rows EB1 to EB11; the rows that name the old radio group or "21 days" are rewritten |
| `src/ui/shell/guided-slot.ts`, `guided-slot.test.ts` | The guided answers' plan field |
| `docs/product/PRD.md`, `.agents/`, `docs/agents/` | Not edited |

## Build notes

**The compile pass.** Change `PlanWindow.lengthDays` to `number` first and let the type check list every site. The sites known today are: `planWindow` and `dayOf` (`plan-window.ts`), `setPlan`, `extendPlan` and `planAlreadyLong` (`apply.ts`), `stepLedgers`' window and its `throughDay` guard (`forecast.ts`), `calendarDays` (`calendar-days.ts`), `calendarGrid`'s `planEndDate` (`calendar-grid.ts`), `updateDayState` (`return-update.ts`), `toReturnValues` and `replayReturnValues` (`return-values.ts`), the week sheet's line 2 and plan line (`week-sheet.ts`), Enter's draft and messages (`entry-form.ts`, `enter.tsx`), the guided plan (`guided-form.ts`, `guided.tsx`), Continue (`continue-form.ts`, `continue.tsx`) and Update (`update-form.ts`, `update.tsx`, `update-words.ts`). Every `lengthDays === 14`, `=== 21` and `? 21 : 14` is a decision: read it, and replace it with the length or with the new rule. Do not leave a cast.

**The domain.** `MAX_PLAN_DAYS` lives in `plan-window.ts`; `howLong` keeps `LOOK_AHEAD_DAYS`; a test pins them equal. `setPlan` validates `Number.isInteger(lengthDays) && lengthDays >= 1 && lengthDays <= MAX_PLAN_DAYS` before any other check. `planLengthUnsure` is still `unsure && lengthDays === 14`. The shortening check uses the new `end = addDays(start, lengthDays - 1)` for each of the three tests it already makes.

**Enter's draft.** The draft keeps `lengthDays: number` as it does now (default 14), and gains `end: string`, the date field's text. `toEntryDraft` sets `end` to `addDays(start, lengthDays - 1)`. `setDraftEnd(draft, text)`: when `text` is a real date from Day 1 through Day 180, `lengthDays` is `daysBetween(start, text) + 1` and `end` is `text`; otherwise `lengthDays` is unchanged and `end` is `text`, so a half-typed date does not move the plan, and Review reports it (P4 to P7). `setDraftPlan(draft, start, lengthDays)` keeps the length when Day 1 moves, and sets `end` to the new date for that length, as now (row EE8). `setDraftUnsure(draft, on)` sets `unsure`, and `lengthDays` 14 when on. The field has `min` Day 1 and `max` Day 180 as attributes; a typed date outside them is still validated by the draft, never by the browser alone.

**The extension.** `UpdateDraft.extend` stays a boolean for the choice and gains `extendEnd: string`. `workingSession` sends `{ type: 'extendPlan', lengthDays }` with the length from `extendEnd` when it is valid. `updateRows` returns the working plan (stored or extended) as it does. The update day must be on or before the working plan's end, as now.

**The monthly paper rule.** Ticket 45's `toReturnValues` builds lines from occurrences. Extend it by grouping, as decision 9 says; the existing test rows of ticket 45 for a 14 or a 21 day plan must pass unedited (row EP8).

**The month layout.** In `money-picture.ts` the `months` come from `gridMonths(calendar)` and `monthTotals`. The builder confirms that `calendarDays(input, 'plan')` feeds both for a plan of any length, and that the day panels (one for each drawn day, up to 180) do not slow the screen at 180 days; if they do, panels are built on demand for the open month only, as the summaries already are.

**Words.** `planLengthText(n)` is `n === 1 ? '1 day' : `${n} days``, in `words.ts`. It replaces `planLengthWords` in the week sheet, the guided summary and the Continue copy.

## Strings

Every user-facing string this ticket adds or changes, word for word, for the owner's read at Gate 3. A string that Enter, Update or the sheet already owns and that is not listed is unchanged.

| Id | Where | Text |
|---|---|---|
| P1 | Enter and the guided start: the date field's label | When does this plan end? |
| P2 | The hint under that field | Choose a later date when pay is delayed. A plan can run up to 180 days. |
| P3 | The tick beside it, unchanged words | I'm not sure. Show me how long my money will last |
| P3b | The note when the tick is on, unchanged words | Set to 14 days. The picture shows how long it lasts. |
| P4 | Error: the field is empty and "I'm not sure" is off | Choose the plan end date, or choose I'm not sure. |
| P5 | Error: before Day 1 (Enter's own words for a cost date) | This date is before Day 1. Choose Day 1 or later. |
| P6 | Error: after Day 180 | A plan can run up to 180 days. Choose {date} or earlier. For example: A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier. |
| P7 | Error: not a real date (unchanged) | Enter a real date. |
| P8 | Error: shortening the plan below a count, and below a cost or withdrawal (replace the two messages that name Day 14 and 21 days) | My latest count is dated after this end date. A count cannot be removed, so choose {date} or later. For example: My latest count is dated after this end date. A count cannot be removed, so choose Fri Dec 25, 2026 or later. And: A cost or withdrawal is dated after this end date. Change or remove it first, then choose this end date. |
| P9 | The length in words, on paper, in the picture and in the guided summary (14 and 21 days are word for word as now) | {n} days, and 1 day |
| P10 | Guided summary line | Plan: {n} days, for example Plan: 10 days; and for "I'm not sure", unchanged: Plan: not sure, shows how long it lasts |
| P11 | Continue my work, line 2: the hint and the error (the label stays Plan length) | Hint: From line 2 of my sheet, a whole number of days from 1 to 180. Error: Enter a whole number of days from 1 to 180. |
| P12a | Update: the notice when the day is after the end and the plan can be extended | This day is after my plan ends on {end}. I can extend the plan below, up to {limit}, or start a new plan. |
| P12b | Update: the notice when it cannot | This day is after my plan ends on {end}, and a plan can run only up to {limit}. I can start a new plan. |
| P12c | Update: the legend, the two options and the date field | Extend my plan?; No, keep my plan ending {end}; Yes, extend my plan; and the date field Extend my plan to, with the hint Choose a day after {end}, up to {limit}. |
| P12d | Update: the line under the date once it is valid | This adds {n} days, {first} to {last}. and, for one day, This adds 1 day, {first}. Then, unchanged: A cost listed through the plan end then runs through {end}. A cost owed later on one of these days then counts on that day. |
| P12e | Update: the plan line | Plan: {start} to {end}. The end date stays the same unless I extend the plan. (the old words for a 14 day plan, now for any plan under 180 days); and for 180 days: Plan: {start} to {end}. This plan is already 180 days long, the longest a plan can be. |
| P12f | Update: errors on the date | Choose the day I want my plan to end. / Choose a day after {end}. / A plan can run up to {limit}. Choose that day or an earlier one. / The plan must reach the day of this count. Choose {date} or later. |
| P12g | Update: the two messages when the day is after the end | This day is after the plan ends, and a plan can run only up to {limit}. Start a new plan. and This day is after the plan ends. Choose Yes to extend the plan, or start a new plan. |
| P13 | The week sheet screen, when the calendar has more than six weeks | This plan is {n} days, so the calendar prints {w} weeks. Clear Costs and the calendar to print fewer pages. |
| P14 | The blank week sheet | Plan length, hint: a number of days, 1 to 180. Plan end, hint: the last day of the plan. Day rows 15 to 21: {day} (longer plan). One sentence under the day rows: The rows run to Day 21. For a longer plan, write the next days on a second sheet. |

`{date}`, `{end}`, `{first}`, `{last}` and `{limit}` are day labels in the form the screens already use (`Day 14, Mon Dec 14`, or with the year, `Sat May 29, 2027`). Retired: `planLengthWords` as a table, `planLengthHint` (`Choose 21 days when pay is delayed.`), the options `14 days` and `21 days` as radio buttons, `Extend my plan to 21 days?`, `If I extend the plan to 21 days, these days are added:`, `This plan is already 21 days long.`, and the two Enter messages that name Day 14 and 21 days. Unchanged: `I'm not sure. Show me how long my money will last` and `Set to 14 days. The picture shows how long it lasts.`, the plan end line `Plan end: Day 14, Mon Dec 14`, and the sheet's line 2 for 14 and 21 days.

## I/O and edge cases

Day 1 is Tue 2026-12-01 unless a row says otherwise. Money is cents in the domain rows (`10000` is $100). The snapshot is counted on Day 1 with No card. "Food" is `$10` (1000) every day from Day 1 through plan end, Cash only. The dates of the rows were worked out by hand from the calendar and are for the builder to check with a test first: Day 1 plus n days.

### `apply` and the window (`apply.test.ts`, `plan-window` tests)

| Row | Command | Expected outcome |
|---|---|---|
| EA1 | `setPlan` start `2026-12-01`, `lengthDays` 10 | Accepted. `planWindow` has `end` `2026-12-10`, 10 days; `dayOf` of `2026-12-10` is 10 and of `2026-12-11` is null |
| EA2 | `setPlan` with 1 and with 180; and with 0, 181, 14.5, −1 and `NaN` | 1 and 180 accepted (180 ends `2027-05-29`); the rest refused with `planLengthOutOfRange`, and the session is unchanged |
| EA3 | A 30 day plan with a count on Day 25, then `setPlan` 20; then 25; a 30 day plan with a daily cost whose last date is Day 22, then 20; a once cost on Day 25, then 20 | 20 refused with `planLengthInUse`; 25 accepted; 20 refused; and 20 accepted with the once cost owed later |
| EA4 | `extendPlan` `lengthDays` 21 on a 14 day plan with a snapshot, a daily cost and `planLengthUnsure` true | The session equals what ticket 28's `extendPlan` gave (plan `{ start, lengthDays: 21 }`, `planLengthUnsure` false, everything else the same) |
| EA5 | `extendPlan` 12 on a 10 day plan; 10, 9 and 21 on a 21 day plan; 181; and with no plan | 12 accepted; 10 and 9 and the 21 on a 21 day plan refused with `planAlreadyLong`; 181 refused with `planLengthOutOfRange`; no plan refused with `noPlan` |
| EA6 | `updateDayState` for: a 14 day plan and Day 17; a 14 day plan and Day 180; a 14 day plan and Day 181; a 180 day plan and Day 181; a 10 day plan and Day 12 | `afterEndCanExtend`; `afterEndCanExtend`; `afterEnd`; `afterEnd`; `afterEndCanExtend` |

### The forecast and how long it lasts (`forecast-plan-length.test.ts`)

| Row | State | Expected outcome |
|---|---|---|
| EF1 | 10 day plan, Cash 10000, Food through plan end | `window` `{ start: '2026-12-01', end: '2026-12-10', lengthDays: 10 }`; `days` has 10 entries, Day 1 to Day 10; Day 1 combined complete 9000; Day 10 complete 0; `endBalance` complete 0; `gapCents` 0; `firstShortDay` null |
| EF2 | The same with Cash 9500 | Day 9 complete 500; Day 10 −500; `firstShortDay` Day 10 (`2026-12-10`) −500; `gapCents` 500 |
| EF3 | Day 1 is Sun `2026-12-20`; 30 days; Cash 30000; Food through plan end | `window.end` `2027-01-18` (Mon); `days` has 30 entries; Day 12 is `2026-12-31`, Day 13 is `2027-01-01`, Day 30 is `2027-01-18`; Day 30 complete 0. With Cash 29500: Day 29 is 500, Day 30 is −500, `firstShortDay` Day 30 (`2027-01-18`) |
| EF4 | 180 days; Cash 180000; Food through plan end | `window.end` `2027-05-29` (Sat); 180 entries; Day 31 is `2026-12-31`, Day 62 is `2027-01-31`, Day 90 is `2027-02-28`, Day 180 is `2027-05-29`; Day 180 complete 0. With Cash 179500: `firstShortDay` Day 180, −500 |
| EF5 | 1 day, Cash 1000, Food | `window.end` `2026-12-01`; one entry; `endBalance` complete 0 |
| EF6 | Day 1 `2027-12-01`, 91 days | `window.end` `2028-02-29`; Day 90 is `2028-02-28`; Day 91 is `2028-02-29` |
| EF7 | The Dana and Renee fixtures (14 days), `danaAgreed37Delay21` (21 days) and every existing forecast, how-long, calendar and apply row | Pass with no expected value edited |
| EF8 | `howLong` for the 10 day plan of EF1 | The Food cost carries past the plan end; `outcome` is short, `lastCovered` Day 10, `firstShort` Day 11 (`2026-12-11`) −1000; `lookAheadEnd` is Day 180 (`2027-05-29`) |

### Words (`words.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| EW1 | `planLengthText` for 1, 10, 14, 21, 30, 180 | `1 day`, `10 days`, `14 days`, `21 days`, `30 days`, `180 days` |
| EW2 | Every string P1 to P14 | Equals the table, word for word |
| EW3 | The same | None trips `findBannedPhrases`; none says safe, enough, recommended or hurry; none names a number other than 14 (in P3b), 180 and the examples |

### Enter (`entry-form.test.ts`, `enter` specs)

| Row | Input | Expected outcome |
|---|---|---|
| EE1 | A new draft with Day 1 `2026-12-01` | `end` `2026-12-14`, `lengthDays` 14, `unsure` false; `submitEntry` sends `setPlan` with `lengthDays` 14 and no `unsure`, as it does today |
| EE2 | End `2026-12-10`; Review | `lengthDays` 10; `setPlan` with 10; the line `Plan end: Day 10, Thu Dec 10` |
| EE3 | End `2026-12-21`; then `2026-12-14` | `lengthDays` 21, as the old "21 days"; then 14 |
| EE4 | End `2026-11-30`; Review | P5 beside the field; focus on it; nothing saved |
| EE5 | End `2027-05-29`; then `2027-05-30` | 180 accepted; then P6: `A plan can run up to 180 days. Choose Sat May 29, 2027 or earlier.` |
| EE6 | End cleared | P4 beside the field after Review; the plan length is unchanged while the field is empty |
| EE7 | Tick "I'm not sure", then untick it | While ticked: the field is hidden, P3b shows, `lengthDays` is 14 and `unsure` true, and `setPlan` carries `unsure: true`. After unticking: the field returns with the date it had |
| EE8 | Day 1 changed from `2026-12-01` to `2026-12-05` with end `2026-12-10` | `lengthDays` stays 10 and `end` becomes `2026-12-14` |
| EE9 | A stored 30 day plan with a count on Day 25 (`2026-12-25`); end chosen `2026-12-20`; and a stored 30 day plan with a daily cost through Day 22, same end | P8's first message with `Fri Dec 25, 2026`; and P8's second message. Nothing saved |
| EE10 | A locked plan (a sheet was printed) | `Plan: Day 1, Tue Dec 1 to Day N, ...` and `These dates are fixed because a sheet was printed with them.`; the field and tick are not shown |
| EE11 | The date input | `min` `2026-12-01` and `max` `2027-05-29`; it has a label (P1) and the hint (P2), and its error is in `aria-describedby` |

### Guided start (`guided-form.test.ts`)

| Row | Answers | Expected outcome |
|---|---|---|
| EG1 | Nothing answered | `end` `2026-12-14`; the draft equals the base draft; `answeredCount` 0 |
| EG2 | End `2026-12-21`; end `2026-12-10`; "I'm not sure" ticked | `lengthDays` 21 and `unsure` false; 10 and false; 14 and true. Each counts as one answered step |
| EG3 | The summary for the three | `Plan: 21 days`, `Plan: 10 days`, `Plan: not sure, shows how long it lasts` |
| EG4 | End `2027-05-30`; end cleared; end `2026-11-30`; Next on step 2 | P6, P4 and P5 beside the field; focus on it; the step does not change |
| EG5 | The Dana-like and Renee-like answers of ticket 44 (QM23, QM24) | Unchanged: 14 days, same costs and figures |
| EG6 | The plan line and the question | The two lines of ticket 44's decision 15 sit above the question, then the field (P1, P2) and the tick |

### Continue my work (`continue-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| EC1 | Line 2 `10`; `0`; `181`; `14.5`; `abc`; blank | 10 accepted and `Plan end: Day 10, Thu Dec 10` shows; the rest give P11's error beside the field |
| EC2 | A session with a 10 day plan: print its lines, type them in | The rebuilt session equals the original, and the picture's figures match the sheet's Check line |
| EC3 | Lines typed with `14` and `21` | The rebuilt sessions equal the ones ticket 27's radio buttons built |
| EC4 | A line 2 of `181` reaching `replayReturnValues` by a hand-built `ReturnValues` | Rejected at line 2 and mapped to the field |

### Paper and the sheet (`return-values.test.ts`, `week-sheet.test.ts`)

| Row | Session | Expected outcome |
|---|---|---|
| EP1 | `toReturnValues` for Dana (14), the 21 day fixture session, and every existing session | `planLength` 14 and 21; line 2 `14 days` and `21 days`; every line equals today's |
| EP2 | A 10 day plan from `2026-12-01` | Line 2 `10 days`; the plan line `Plan: Day 1, Tue Dec 1, 2026 to Day 10, Thu Dec 10, 2026 (10 days)` |
| EP3 | A 30 day plan from `2026-12-20` | `Plan: Day 1, Sun Dec 20, 2026 to Day 30, Mon Jan 18, 2027 (30 days)` |
| EP4 | A 180 day plan from `2026-12-01` | `Plan: Day 1, Tue Dec 1, 2026 to Day 180, Sat May 29, 2027 (180 days)` |
| EP5 | A 1 day plan | Line 2 `1 day`; `(1 day)` in the plan line |
| EP6 | Ticket 45's Rent, a monthly cost due on the 5th from `2026-12-05`, on a 60 day plan from `2026-12-01` (end `2027-01-29`), counted Day 1, no paid mark | One monthly line with `first` `2026-12-05` and no `last`. The replay's occurrences are Dec 5 and Jan 5, with Feb 5 owed later |
| EP7 | The same with Jan 5 marked paid; and the same counted on Day 40 (`2027-01-09`) with Dec 5 and Jan 5 both unpaid | Two lines: a monthly line `first` `2026-12-05` `last` `2026-12-05`, and a monthly line `first` `2027-02-05`. And two one-day lines, Dec 5 and Jan 5, then a monthly line `first` `2027-02-05` |
| EP8 | Every monthly row of ticket 45 for a 14 or a 21 day plan | Pass unedited |
| EP9 | The blank week sheet (cut 1) | The hints and row labels of P14 |

### The picture and the sheet screens (`money-picture.test.ts`, `section-options.test.ts`)

| Row | Plan | Expected outcome |
|---|---|---|
| EM1 | 10 days from `2026-12-01`, Food | The plan line `Plan: Day 1, Tue Dec 1 to Day 10, Thu Dec 10.`; the calendar draws 10 days in 2 week rows; the plan end mark is on Dec 10 |
| EM2 | 30 days from `2026-12-20` | Caption `December 2026 to January 2027`; 5 week rows; the plan end mark is on Jan 18 |
| EM3 | 180 days from `2026-12-01`, no short day | Caption `December 2026 to May 2027`; 26 week rows in all; six months: the first as a grid and the five others as summaries that open into the grid; any month with a short day is a grid |
| EM4 | The week sheet for the 10, 30 and 180 day plans | The calendar blocks have 2, 5 and 26 week rows; line 2 `10 days`, `30 days`, `180 days`; the Check line starts `End of plan, Day 10, Thu Dec 10:`, `Day 30, Mon Jan 18:` and `Day 180, Sat May 29:` |
| EM5 | The week sheet screen for plans with six weeks or fewer, and for 180 days | No notice for 14, 21 and 30 days; for 180 days P13 reads `This plan is 180 days, so the calendar prints 26 weeks. Clear Costs and the calendar to print fewer pages.` |
| EM6 | Dana and Renee | The picture and the sheet are line for line as they are now |

### Update from today (`update-form.test.ts`)

| Row | State | Expected outcome |
|---|---|---|
| EU1 | A 14 day plan, an update on Day 17 (`2026-12-17`), "Yes, extend my plan", date `2026-12-21` | `extendPlan` with `lengthDays` 21; the session equals ticket 28's old result |
| EU2 | A 10 day plan, an update on Day 12 (`2026-12-12`) | The notice P12a with `Day 10, Thu Dec 10` and `Day 180, Sat May 29, 2027`. Extending to `2026-12-11` is refused: `The plan must reach the day of this count. Choose Sat Dec 12, 2026 or later.` Extending to `2026-12-12` works |
| EU3 | A 180 day plan, an update on Day 181 (`2027-05-30`) | `afterEnd`; P12b; only "Start a new plan" |
| EU4 | A 14 day plan, "Yes", date `2027-05-30` | `A plan can run up to Day 180, Sat May 29, 2027. Choose that day or an earlier one.` |
| EU5 | "Yes" with no date; and with `2026-12-14` | `Choose the day I want my plan to end.`; `Choose a day after Day 14, Mon Dec 14.` |
| EU6 | A 30 day plan, an update on Day 3, "Yes", date `2027-01-29` | The line reads `This adds 30 days, Day 31, Thu Dec 31 to Day 60, Fri Jan 29.`; the plan becomes 60 days |
| EU7 | The same with "No" | The plan end is unchanged, and so are the stored session and its lines (invariant 9) |
| EU8 | A 180 day plan, an update inside it | P12e's second form, and no extension choice |

### Browser rows (`e2e/plan-end-date.spec.ts`, Chromium and WebKit)

The clock is `2026-12-01`. Every row runs under the privacy guard.

| Row | Journey | Expected outcome |
|---|---|---|
| EB1 | Enter: Cash `100`, "When does this plan end?" `2026-12-10`, a cost Food `10` Every day from Day 1 "through plan end", "Cash only". Review | `Plan: Day 1, Tue Dec 1 to Day 10, Thu Dec 10.`; end balance $0; 10 days drawn |
| EB2 | Enter with Day 1 `2026-12-20`, end `2027-01-18`, Cash `300`, the same cost | Caption `December 2026 to January 2027`; end balance $0; Day 30, Mon Jan 18 |
| EB3 | End `2027-05-29`, then `2027-05-30` | 180 days accepted with Cash `1800`, the picture shows the first month as a grid and five summaries; `2027-05-30` shows the error of P6 |
| EB4 | Tick "I'm not sure" | The field is hidden, the note shows, the picture shows how long the money lasts, as ticket 36's rows L1 to L7 expect (rewritten for the tick) |
| EB5 | The week sheet for the 180 day plan, in print preview | The notice of P13; the page count is recorded in the Done note; no week row splits across a page; every page has its footer |
| EB6 | Print the 10 day plan's lines and type them into Continue my work with line 2 `10` | Same figures and same Check line |
| EB7 | Update from today on Day 17 of a 14 day plan, Yes, `2026-12-21`; and again to `2027-01-15` | The plan reads Day 21; then Day 46 (`2027-01-15`); the earlier end is not kept |
| EB8 | The privacy guard: seeds `2026-12-10` and `2027-05-29` as ends, and `10` and `181` in Continue's line 2 | No request after the first load, nothing in any storage, `page.url()` unchanged, `history.state` equal to `{ app: true, screen, load }`, and `dropWork` clears the draft |
| EB9 | Axe at `enter/plan-end`, `guided/empty`, `update/extend` and `continue/plan` | No violation and no duplicate control name at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text |
| EB10 | Keyboard only through the plan question in Enter, the guided start, Update and Continue | Tab order is page order; the tick and the date field are reachable and named; focus ring visible; no sideways scroll at 320; no control under 44 by 44 |
| EB11 | Dana and Renee through the fictional examples and the guided start | The PRD's figures, unchanged, with the end left on Day 14 |

### Edge cases the rows above rest on

- A plan of one day has Day 1 as its end and one calendar cell.
- The end date is stored as a length, not a date; the date is always Day 1 plus the length less one.
- Changing Day 1 before anything depends on it keeps the length and moves the end, as now.
- A daily cost entered "through plan end" runs through whatever the end is.
- A monthly cost with a first due date after the end is owed later and does not change the end balance.
- Extending never moves Day 1, never changes a cost, a paid mark or a count, and ends "I'm not sure".

## Tests whose pinned wording or path changes

| Test | Change |
|---|---|
| `entry-form.test.ts` and the Enter specs that choose the radio group "How long is this plan?" or "14 days" or "21 days" | Choose a date, or tick "I'm not sure"; expected values equal the old ones for 14 and 21 |
| `entry-form.test.ts`'s two `planLengthInUse` messages | Pin P8 |
| Ticket 36's `how-long.spec.ts` row L7 (the `radiogroup` named "How long is this plan?") and L-rows that choose "I'm not sure" | Rewritten for the field and the tick; same expected pictures |
| `guided-form.test.ts` rows QM11, QS3 and `guided-start.spec.ts` rows that choose "21 days" or "I'm not sure" | Rewritten as rows EG1 to EG6 |
| `update-form.test.ts`, `update-from-today.spec.ts` and `update-words` pins of the 21 day wording | Rewritten as rows EU1 to EU8; the 14 to 21 extension keeps its expected session |
| `apply.test.ts` rows that send `extendPlan` with no length | Send `lengthDays: 21`; expected sessions unchanged |
| `week-sheet.test.ts`, `return-values.test.ts` rows that read `planLengthWords` | Read `planLengthText`; expected strings unchanged for 14 and 21 |
| `blank-week-sheet.test.ts` | Pins P14 (cut 1) |
| `continue-form.test.ts`, `paper-return.spec.ts` rows that choose the 14 or 21 radio | Type the number |

## Readings

The ticket is built on these defaults. The owner confirms or changes each at Gate 3.

| Reading | Default taken |
|---|---|
| "A calendar to choose an end date" | The browser's own date field, with the first and last allowed day |
| "Up to 180 days after Day 1" | A plan of at most 180 days: the latest end is Day 180 |
| The default end | Day 14, today's default |
| "I'm not sure still as an option" | The same words and behaviour, now a tick beside the date field |
| "Extend" | "Extend my plan to" a date, after the current end and at most Day 180 |
| The week sheet for a long plan | Prints every day, with a notice of the weeks; no cap |
| Continue's plan length | A whole number of days, as the sheet prints it |
| The blank week sheet | Stays 21 rows with a note to continue by hand |

## Not in this ticket

- A plan longer than 180 days, or a plan with no end.
- A change to the 180 day look-ahead, to "I'm not sure", or to what the picture says about how long the money lasts.
- A cap on the printed calendar, a page count on any screen, or a month-at-a-time day picker.
- A change to Day 1, to the rule that Day 1 locks when a sheet is printed, or to a count's date rules.
- Shortening a plan from Update from today.
- A change to Dana's or Renee's figures.

## Questions for the owner

None blocks building. Each has a default.

1. "Up to 180 days after Day 1": is Day 180 (179 days after Day 1) the latest end, or Day 181? **Default: Day 180.** Day 181 would need a longer look-ahead.
2. Continue my work: a number of days, or a date? **Default: a number**, because the sheet prints the number.
3. If a 180 day sheet prints too many pages, should the sheet print only the first eight weeks with a sentence saying so? **Default: no, print every day.**
4. Should a long plan's day lists (a cost's day, a count's day) show one month at a time? **Default: no change, one list of every day.**
5. Should the end start on Day 14, or be blank until chosen? **Default: Day 14.**

## Proposed changes to DESIGN.md and CONTEXT.md

Proposed, not made. The coordinator edits both, and the spec's Open Points reading.

- `DESIGN.md`, Interaction and accessibility: after "Days inside the plan are chosen from a list. Only the plan start is typed as a date." add "The plan end is picked as a real date with the browser's date field, from Day 1 to Day 180."
- `CONTEXT.md`, Domain terms: change Plan window to "The fixed number of days a forecast covers, from 1 to 180, with a printed start and end date"; Key decisions: "A plan can end on any date from Day 1 to Day 180, and Update from today can extend it to any later date up to Day 180 | The owner asked for a calendar to choose an end date, in place of 14 or 21 days | 2026-12-04".
- Spec, Open Points and the older lines on a "14 or 21 day" plan: read "a chosen plan" in their place. The Revised Plan entry already says so.

## For the tickets after this one

- Tickets 34 and 35 do not list this ticket in "Blocked by". If it is built, ticket 34's walk gains a plan end date (rows EB1, EB6, EB7); if it is not, nothing changes.
- Ticket 31's audit and ticket 30's fixture cover `enter/plan-end`, `update/extend` and `continue/plan` on the final build, if this ticket is built.
- Ticket 33 (the README) names the plan length only if this ticket is built.
- Ticket 46 (bank accounts), if built first, is untouched by this ticket except that its paper lines come after the request lines and before the action summaries, as before.

## Comments

- Drafted 2026-12-04 by the planning session for the owner's words of the same day, from the built code in `src/packages/domain/`, `src/ui/screens/enter/`, `src/ui/screens/guided/`, `src/ui/screens/money/`, `src/ui/screens/update/`, `src/ui/screens/continue/`, `src/packages/sheets/` and `src/ui/parts/date-field.tsx`, while ticket 45 was being built (so the domain files were being edited and this ticket reads their state at the start of Dec 4). Nothing was built, run or committed. The dates in the rows were computed by hand and are for the builder to check with a test first. The page count of a 180 day sheet is an estimate; the builder measures it.
- Could not determine: how ticket 45 finally writes its monthly paper lines (the builder reads them and applies decision 9); whether the money picture's plan path already uses the month layout (decision 6); how many tests build a `PlanWindow` or call `extendPlan` by hand (the compiler lists them); whether `DayPicker` stays usable with 180 entries on a phone.
- The decisions in "Coordinator's decisions" are the coordinator's by recommendation, for the owner's read at Gate 3.
- Done 2026-12-04: `vp run check` exit 0 on the working tree over 98e554d (1919 unit tests in 102 files, 5 todo; export checks pass; Chromium 613 passed, 2 skipped; WebKit 611 passed, 4 skipped; a11y coverage verified).
  - Matrix: EA1-EA6, EW1, EF1-EF8, EP1-EP9, EE1-EE11, EG1-EG6, EC1-EC4, EU1-EU8, EM1-EM6, EB1-EB12, and the review rows for F1-F7.
  - Every hand-computed literal checked out. The Dana and Renee oracles are untouched, and return values for 14- and 21-day plans are unchanged. A 21-day plan now gets the extend choice on Update, as decision 5 intends.
  - Week sheet pages: 10 days 4, 30 days 5, 180 days 8. On the 180-day sheet every page keeps its footer and no week row splits (EB5, read from PDF text).
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. The coordinator decided the fixes under the owner's standing instruction:
    - A plan-length error shows beside the "I'm not sure" tick. New string: "I'm not sure sets the plan to 14 days, and a count or cost is dated after that. Change or remove it, or untick I'm not sure and choose an end date."
    - Typing on Continue's line 2, or in the end date, never prunes other answers; days outside the plan are reported at Review.
    - An end date with an error survives a Day 1 change.
    - The guided start re-bases Day 1 from another day.
    - Continue's line 2 accepts the printed "14 days".
  - Pre-existing tests changed: those the ticket lists, plus `update-form` D7b, `enter-costs` C15, `update-from-today` V3b and `plan-end-date` EB10, all for the review's fixes.
  - Unverified: the Update browser flow for F4 (unit rows only); 180-entry day lists on a phone or screen reader; the speed of the day panels at 180 days.
