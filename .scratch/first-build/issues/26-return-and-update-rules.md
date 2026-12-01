# 26: Return and update rules

**What to build:** The rules in `src/packages/domain/` that let a person come back on a later day. A new money snapshot replaces the starting point. Only unpaid costs from the snapshot's day forward are applied. Paid occurrences drop, deferred money stays owed, and the plan end date holds unless the person confirms an extension from 14 to 21 days. This ticket has no screen. Tickets 27 and 28 use these rules.

**Blocked by:** 03, 05, 16, 18

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Session and updates, Forecast rules, Domain model, Module layout, and the Open Points rows on "still owed", "drop" and an update outside the plan. PRD FR03, FR06, AC7, AC8, AC11 and both fixtures. Product invariants 2, 3, 4 and 9.

- [ ] The unit suite `return-update` is `src/packages/domain/return-update.test.ts`, runs inside `pnpm check`, and has a passing test for every row below. Expected values are literals from the PRD and are never edited to fit the code.
- [ ] A new snapshot enters through `apply`. It replaces the starting point, has its own as-of date, and never moves the plan start or end.
- [ ] Each new snapshot carries its own card access answer. An earlier answer is never carried forward, and no answer means unknown.
- [ ] Only unpaid occurrences on or after the snapshot's day are applied. Paid marks are recorded on each cost. The time of day never enters arithmetic.
- [ ] A past one-time cost not marked paid takes one of three answers: paid, still owed or drop. Left unanswered it stays listed and the result is partial.
- [ ] "Still owed" counts on the day of the new snapshot unless the person gives another day.
- [ ] A past deferred installment can only be marked paid or still owed. `apply` rejects "drop" for it.
- [ ] An update dated after the plan end, or before the previous snapshot, is a typed rejection and leaves the session untouched.
- [ ] A 14 day plan becomes 21 days only by its own command. A daily cost entered "through plan end" follows the extension. A daily cost with a fixed last day does not. An installment listed as owed later that now falls inside the plan is applied once.
- [ ] No command adds income. Newly usable money enters only through a snapshot.
- [ ] The return snapshots are exported as fixtures: cash $32 and card $38 for Dana's Day 7 end, cash $36 and card $38 for the mid-day case, cash $45 and "No card" for Renee's Day 9 end.
- [ ] The contracts frozen by tickets 03 and 05 are only added to. A rename, a removal or a change of meaning stops the ticket and asks the owner.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Dana, agreed $37 deferral. New snapshot at Day 7 end with $70 in total, every cost through Day 7 paid | Only Days 8 to 14 costs remain. Day 14 end is $0. The plan end stays Day 14 |
| E2 | Dana, agreed $37. New snapshot mid-day on Day 7 with $74 in total, food paid and bus unpaid | Only the remaining $4 bus is subtracted on Day 7. Day 14 end is $0 |
| E3 | Dana, agreed $37, plan not extended | $37 due Day 15 is listed as owed later and stays out of the Day 14 end balance of $0 |
| E4 | Dana, agreed $37, plan extended to 21 days | First unmet need is Day 15 at −$47. Day 21 reaches −$107, including the deferred $37 |
| E5 | Renee, confirmed $15 payment. New snapshot at Day 9 end with $45 and the confirmed occurrence paid | Only $50 is subtracted for Days 10 to 14. Day 14 end is −$5. Neither Day 9 minimum is charged again |
| E6 | $0 cash with $50 on a card whose access is unavailable, then a new snapshot of $50 cash and $0 card | The usable total is $0 before and $50 after. The $50 is counted once |

## To fill in at Gate 2

- The new commands and rejection kinds, written out in full as additions to ticket 03's union.
- The file that holds the rules, following ticket 03's file list.
- The owner's word on the three Open Points readings used above.
- Rows for the cases the PRD does not fix: an unknown amount at an update, a same-day withdrawal, an update on the plan end day.
