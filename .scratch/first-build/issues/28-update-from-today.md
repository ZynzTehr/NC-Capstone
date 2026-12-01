# 28: Update from today

**What to build:** A person with a session already open, typed or rebuilt from paper, opens Update from today. They enter today's cash and card balances, answer card access again, and mark which of today's costs are paid. The site then forecasts only what remains, with the plan end date unchanged. After the added days are shown, the person may confirm an extension from 14 to 21 days. The screen also offers checking the employer's pay method and usable date as a next action before expected pay.

**Blocked by:** 15, 26

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Session and updates, Forecast rules, Shared parts and accessibility, and the Open Points rows on "confirm card access again", a date outside the plan and an update outside the plan. `DESIGN.md` Screens (Update from today, sketch w3), States, Words. PRD FR06, AC7, AC11 and the Dana fixture. Product invariants 2, 4 and 9.

- [ ] The browser suite `update-from-today` under `e2e/` passes inside `pnpm check` and covers every row below, including $70 reaching $0 and $74 less $4.
- [ ] The screen lives in `src/ui/screens/<id>/`, with the id that ticket 06's screen table gives Update from today. It is reachable only when a session is open.
- [ ] Every change goes through `apply` with ticket 26's commands. A rejection shows its message beside the field and clears nothing else.
- [ ] Card access is asked on every update and is never filled in from the earlier answer.
- [ ] The person marks which of today's costs are paid. Paid occurrences drop and deferred obligations stay.
- [ ] The plan end date is shown and does not change unless the person confirms the extension step.
- [ ] The extension step lists the added days, Day 15 to Day 21 with their dates, before it asks. The suite has a case that confirms it and a case that declines it.
- [ ] A past one-time cost not marked paid is asked about: paid, still owed or drop. A past deferred installment is offered paid or still owed only.
- [ ] An update dated after the plan end is rejected, and the screen offers extending to 21 days or starting a new plan. An update dated before the previous snapshot is rejected.
- [ ] The update day is picked from the plan's day list with `DayPicker`. Days are written with number and date, as in "Day 7, Mon Dec 7".
- [ ] "Confirm card access again" on an action record now leads to this screen, not the entry screen.
- [ ] The money picture after an update reads from the new snapshot. No past spending is subtracted twice.
- [ ] The suite runs under the privacy guard and the shared accessibility fixture. This ticket adds a seed to the seeded journey for each field it adds.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Dana, agreed $37. Update at Day 7 end with $70 in total, every cost through Day 7 paid | Only Days 8 to 14 costs remain. Day 14 end is $0. The plan end stays Day 14, Mon Dec 14 |
| E2 | Dana, agreed $37. Update mid-day on Day 7 with $74 in total, food marked paid, bus not paid | Only the $4 bus is subtracted on Day 7. Day 14 end is $0 |
| E3 | E1, then the extension to 21 days is confirmed | First unmet need is Day 15 at −$47. Day 21 reaches −$107, including the deferred $37 |
| E4 | E1, then the extension is declined | The plan end stays Day 14 at $0. $37 is listed as owed later on Day 15 |
| E5 | $0 cash with $50 on a card whose access is unavailable, then an update of $50 cash and $0 card | The usable total goes from $0 to $50. The $50 is counted once |
| E6 | An update with card access not answered | Access is unknown. The combined result is partial and names card money as not included |

## To fill in at Gate 2

- The fixed wording of every label, of the extension step and of the pay-method next action, read by the owner.
- The cash and card split used in each row. The spec's splits are $32 and $38 at Day 7 end, and $36 and $38 mid-day.
- The error rows the PRD does not fix: a blank balance, an unknown balance, an update on Day 1.
- Whether the Dec 7 shrink applies, merging this screen with ticket 27's.
