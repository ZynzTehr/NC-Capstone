# 25: Phase 2 review

**What to build:** Nothing new. This is Gate 2, the MVP. The owner confirms that a person can type their money and costs, see the first short day and the gap, and print a filled week sheet with its return values, on the demonstration address. The gate runs in the order the spec gives: the project checks, one review of the phase's diff, the deploy on the owner's word, the owner's walk through the built flow from the demonstration address, and the owner's sign-off. The phase 3 outlines are filled in at this gate.

**Blocked by:** 14, 15, 23

**Status:** claimed

**Claimed by:** claude@local, 2026-12-01

**Baseline:** e4b74e9d0f74171d33ba8a0a6fe2131194605ef6

**Phase:** 2

**Verify:** 2

**Decision references:** spec: Revised Plan; Phases (the phase 2 Exit); Further Notes (Schedule and gates, Planned tickets, Scope control); Experience Acceptance; Testing Decisions (the acceptance table, and the paragraph beneath it); Sheets and print (the re-entry ceiling); Open Points (the rows settled at Gate 2); Build, check and deploy (the deploy script, `pnpm check:deployed`); Who Does What. PRD: AC3, AC6 (a changed future food cost), the Dana fixture. `DESIGN.md`: Acceptance, Print, Interaction and accessibility. `docs/stack.md`: the rules for deploying. `.agents/rules/product-invariants.md`: 4, 5, 8. Tickets 14, 15 and 23.

The phase 2 Exit, as the spec states it: by Friday Dec 4 `pnpm check` passes, including e2e suites `enter-balances`, `enter-costs` and `week-sheet`, with `enter-costs` rebuilding Dana from typed input and `week-sheet` ending on a filled preview; the demo URL serves that commit; ticket 25 holds an evidence row for acceptance check 3 from typed input; and the owner has printed one filled week sheet.

**The Exit**

- [ ] Tickets 14, 15 and 23 are `done`, each with its Done note and its recorded review.
- [ ] `pnpm check` passes on `integrate/first-build` at the gate commit. The run's output is saved under `artifacts/` and the commit hash is written in the Evidence table.
- [ ] That run includes the browser suites `enter-balances`, `enter-costs` and `week-sheet`, all green.
- [ ] In that run, `enter-costs` row C1 rebuilds Dana from typed input: `−$37 short` at the end of Day 14 and a first short day of `Day 11, Fri Dec 11` at `−$7 short`.
- [ ] In that run, `week-sheet` row K2 ends on a filled preview built from typed input.
- [ ] The phase 1 suites still pass in the same run: `forecast-fixtures`, `payment-methods`, `card-access`, `return-values`, `guest-paths` and `privacy-guard`.
- [ ] The demonstration address serves the gate commit: `pnpm check:deployed` passes against it and reports that commit's hash.
- [ ] This ticket holds an evidence row for acceptance check 3 from typed input, in the Evidence table.
- [ ] The owner has printed one filled week sheet from the demonstration address through a real print dialog. If no printer is available, the row says so and the paper is recorded as unverified.

**The gate steps, in order**

- [ ] One review of the whole phase 2 diff, from the Gate 1 commit to the gate commit, is recorded here with its result. It reports no blocker, or each blocker is fixed and `pnpm check` is run again.
- [ ] The owner authorizes the deploy in the current conversation. The deploy script is then run once on the gate commit. No agent deploys without that word.
- [ ] The owner walks the built flow from the demonstration address at 360px and at desktop width: Start, Work on my money, type Dana's figures, Review my money picture, My week sheet, Preview and print. The walk is recorded with its date.
- [ ] The owner signs off, with the date, in the Sign-off line.

**Evidence that falls at this gate**

- [ ] `DESIGN.md` Acceptance, "A first-time visitor gets from Start to a dated first gap and a printable sheet with no account": recorded from `enter-costs` row C1 and `week-sheet` row K2 at 360px and at desktop width.
- [ ] `DESIGN.md` Acceptance, "Screen and paper agree": recorded from the sheet tests on both fixtures, which are rows S1 to S15 of `week-sheet.test.ts`, the PDFs under `artifacts/`, and the owner's hand print.
- [ ] `DESIGN.md` Acceptance, "A partial figure is never shown as complete": the browser check is first recorded here, from `enter-costs` row C3 and `week-sheet` row K7.
- [ ] `DESIGN.md` Acceptance, the narrow phone, 200 percent, contrast and black-and-white rows: recorded from the shared accessibility fixture's results in the gate run.
- [ ] The owner's hand passes on the first two core paths as built so far, which are Start to food help, and Start through money entry to a printed week sheet: keyboard only, VoiceOver in Safari, a real phone and 200 percent zoom. In Safari and on the phone the owner also leaves the site, comes back with Back, and sees Start with nothing kept. Each pass is recorded as done, or as not done with the reason. A pass that was not done is never recorded as a pass.
- [ ] The `enter-costs` part of acceptance check 6, which the spec's acceptance table places with ticket 15 at Gate 2, is recorded in the Evidence table: a changed future food cost moves the projection once, from `entry-form.test.ts` row G18 and `enter-costs` row C5.
- [ ] The owner cancels one print from the preview and confirms that the work is still there.
- [ ] The field-entry count from `artifacts/entry-count.txt` is written in the Evidence table. It is the count for Dana's original sheet at first entry. The count for Dana's agreed $37 sheet, which is the one the ceiling of 40 is set on, cannot be measured before tickets 17 and 27, so it is recorded here as not yet measured and is carried to ticket 35.

**Decisions and hand-over**

- [ ] The owner has read the fixed strings that tickets 14, 15 and 23 add, as the spec's Content register asks of each phase's gate: the field labels, the error messages, the word maps and the fixed lines of the sheet.
- [ ] The owner has confirmed or changed each reading listed in the Readings section. A change is written into the ticket it touches before phase 3 starts.
- [ ] The Open Points rows that the spec settles at Gate 2 are settled and written into the tickets they name: a past one-time cost marked "still owed" (26), whether "drop" is offered for a past deferred installment (26), an update dated outside the plan (26), what "the demo build" means and where `privacy-audit` runs (31), and the withdrawn-route browser case (29). The Open Points rows first due at Gate 1 for tickets 16, 17, 18, 19 and 22 are settled the same way, because those tickets are now phase 3.
- [ ] The phase 3 outlines are filled in, in place: tickets 11, 12, 16 to 22, 24 and 26 to 35 each meet the readiness standard, and each is marked `ready-for-agent` or `ready-for-human`.
- [ ] If ticket 15 was not done at the end of Thu Dec 3, the shrink in the spec's Scope control was applied to ticket 23 before it was claimed, and the Evidence table says what was left out. Otherwise the row says the shrink was not used.
- [ ] Anything this gate could not verify is listed under Unverified, in words, and is carried to ticket 35.

## Evidence

The owner or the gate agent fills in this table. A row with no evidence is written as unverified, never as passed.

| Item | Evidence | Result |
|---|---|---|
| Gate commit | Hash, and the saved `pnpm check` output | |
| AC3 from typed input | `enter-costs` row C1: Dana typed by hand gives Day 14 `−$37 short` and first short `Day 11, Fri Dec 11` at `−$7 short`, the same as the loaded example. `entry-form.test.ts` rows G1 and G3: the typed session equals the fixture, and the pre-withdrawal case gives cash −$40 on Day 5 with $95 on card. `enter-balances` row B3: the $100 withdrawal with a $2 fee shows cash $140 and card $38 | |
| AC6, changed future food cost | `entry-form.test.ts` row G18: Dana's Food ended on Day 7 and a new Food cost of $4 every day from Day 8 gives combined Day 7 $33, Day 14 −$23 and a first short day of Day 12 at −$7, and the same draft submitted again gives no commands, so the change counts once. `enter-costs` row C5: the money picture shows `−$23 short` and `Day 12, Sat Dec 12` both times | |
| Filled preview | `week-sheet` row K2, and its PDF | |
| Demonstration address | `pnpm check:deployed` output with the commit hash | |
| Phase diff review | Reviewer, date, result | |
| Owner's walk | Date, widths, anything found | |
| Owner's hand print | Date, printer or "no printer available" | |
| Cancelled print | Date, result | |
| Keyboard pass | Date, paths, result | |
| VoiceOver pass | Date, paths, result | |
| Real phone and Back | Date, device, result | |
| 200 percent zoom | Date, result | |
| Field entries, Dana original | The number from `artifacts/entry-count.txt` | |
| Field entries, Dana agreed $37 | Not yet measured. Carried to ticket 35 | |
| Dec 3 shrink | Used or not used | |

## Readings

These choices were made when tickets 14, 15 and 23 were written, because the spec left them open. The owner confirms or changes each one here.

| # | Reading | Where |
|---|---|---|
| 1 | Day 1 starts as the device's date and can be changed until the first print | 14 |
| 2 | Nothing is saved to the session until Review my money picture is pressed. Typed values that were not reviewed are kept in memory across Back and Forward, and the leave-page prompt does not cover them. They are dropped when the document is left. Clear my work is not offered for them while the session is empty | 14 |
| 3 | A typed date uses the browser's own date input | 14 |
| 4 | More than one withdrawal can be listed | 14 |
| 5 | A new cost starts as kind Everyday, and the way it can be paid has to be chosen | 15 |
| 6 | The day-by-day table on paper prints the combined figure only. The cash and card pockets are reported in the first gap section | 23 |
| 7 | Every print of a filled week sheet fixes the plan dates, a cancelled print included | 23 |
| 8 | The check line and the source versions are rows of the sheet and are not fields of the return values | 23 |
| 9 | The request and action parts of the return values are added by tickets 16 to 19 and 22, not by ticket 23 | 23 |
| 10 | The print-or-copy line shows whenever the session has a plan and balances | 23 |

## What moves to Gate 3

The spec's acceptance table was written before the Revised Plan and places these at Gate 2. Their tickets are now in phase 3, so their evidence is recorded in ticket 35: acceptance checks 4, 5 and 12, the rest of acceptance check 6, and the Gate 2 part of acceptance check 11, with the owner's source check of both card examples. The `enter-costs` part of acceptance check 6 stays at this gate, because ticket 15 is in phase 2, and it has its own row in the Evidence table. The rest of acceptance check 6 is the `action-record` and `record-what-happened` evidence of ticket 22. The verification skill of ticket 11 is also phase 3, so this gate's evidence is gathered without it.

## Unverified

List here, in words, anything this gate did not evidence. Firefox is not run and stays unverified. Physical paper is unverified if no printer was available.

## Sign-off

Owner, date:
