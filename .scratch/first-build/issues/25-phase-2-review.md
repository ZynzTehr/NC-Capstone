# 25: Phase 2 review

**What to build:** Nothing new. This is Gate 2, the MVP. The owner confirms that a person can type their money and costs, see the first short day and the gap, and print a filled week sheet with its return values, on the demonstration address. The gate runs in the order the spec gives: the project checks, one review of the phase's diff, the deploy on the owner's word, the owner's walk through the built flow from the demonstration address, and the owner's sign-off. The phase 3 outlines are filled in at this gate.

**Blocked by:** 14, 15, 23

**Status:** done

**Claimed by:** claude@local, 2026-12-01

**Baseline:** e4b74e9d0f74171d33ba8a0a6fe2131194605ef6

**Phase:** 2

**Verify:** 2

**Decision references:** spec: Revised Plan; Phases (the phase 2 Exit); Further Notes (Schedule and gates, Planned tickets, Scope control); Experience Acceptance; Testing Decisions (the acceptance table, and the paragraph beneath it); Sheets and print (the re-entry ceiling); Open Points (the rows settled at Gate 2); Build, check and deploy (the deploy script, `pnpm check:deployed`); Who Does What. PRD: AC3, AC6 (a changed future food cost), the Dana fixture. `DESIGN.md`: Acceptance, Print, Interaction and accessibility. `docs/stack.md`: the rules for deploying. `.agents/rules/product-invariants.md`: 4, 5, 8. Tickets 14, 15 and 23.

The phase 2 Exit, as the spec states it: by Friday Dec 4 `pnpm check` passes, including e2e suites `enter-balances`, `enter-costs` and `week-sheet`, with `enter-costs` rebuilding Dana from typed input and `week-sheet` ending on a filled preview; the demo URL serves that commit; ticket 25 holds an evidence row for acceptance check 3 from typed input; and the owner has printed one filled week sheet.

**The Exit**

- [x] Tickets 14, 15 and 23 are `done`, each with its Done note and its recorded review.
- [x] `pnpm check` passes on `integrate/first-build` at the gate commit. The run's output is saved under `artifacts/` and the commit hash is written in the Evidence table.
- [x] That run includes the browser suites `enter-balances`, `enter-costs` and `week-sheet`, all green.
- [x] In that run, `enter-costs` row C1 rebuilds Dana from typed input: `−$37 short` at the end of Day 14 and a first short day of `Day 11, Fri Dec 11` at `−$7 short`.
- [x] In that run, `week-sheet` row K2 ends on a filled preview built from typed input.
- [x] The phase 1 suites still pass in the same run: `forecast-fixtures`, `payment-methods`, `card-access`, `return-values`, `guest-paths` and `privacy-guard`.
- [x] The demonstration address serves the gate commit: `pnpm check:deployed` passes against it and reports that commit's hash.
- [x] This ticket holds an evidence row for acceptance check 3 from typed input, in the Evidence table.
- [x] The owner has printed one filled week sheet from the demonstration address through a real print dialog. If no printer is available, the row says so and the paper is recorded as unverified.

**The gate steps, in order**

- [x] One review of the whole phase 2 diff, from the Gate 1 commit to the gate commit, is recorded here with its result. It reports no blocker, or each blocker is fixed and `pnpm check` is run again.
- [x] The owner authorizes the deploy in the current conversation. The deploy script is then run once on the gate commit. No agent deploys without that word.
- [x] The owner walks the built flow from the demonstration address at 360px and at desktop width: Start, Work on my money, type Dana's figures, Review my money picture, My week sheet, Preview and print. The walk is recorded with its date.
- [x] The owner signs off, with the date, in the Sign-off line.

**Evidence that falls at this gate**

- [x] `DESIGN.md` Acceptance, "A first-time visitor gets from Start to a dated first gap and a printable sheet with no account": recorded from `enter-costs` row C1 and `week-sheet` row K2 at 360px and at desktop width.
- [x] `DESIGN.md` Acceptance, "Screen and paper agree": recorded from the sheet tests on both fixtures, which are rows S1 to S15 of `week-sheet.test.ts`, the PDFs under `artifacts/`, and the owner's hand print.
- [x] `DESIGN.md` Acceptance, "A partial figure is never shown as complete": the browser check is first recorded here, from `enter-costs` row C3 and `week-sheet` row K7.
- [x] `DESIGN.md` Acceptance, the narrow phone, 200 percent, contrast and black-and-white rows: recorded from the shared accessibility fixture's results in the gate run.
- [x] The owner's hand passes on the first two core paths as built so far, which are Start to food help, and Start through money entry to a printed week sheet: keyboard only, VoiceOver in Safari, a real phone and 200 percent zoom. In Safari and on the phone the owner also leaves the site, comes back with Back, and sees Start with nothing kept. Each pass is recorded as done, or as not done with the reason. A pass that was not done is never recorded as a pass.
- [x] The `enter-costs` part of acceptance check 6, which the spec's acceptance table places with ticket 15 at Gate 2, is recorded in the Evidence table: a changed future food cost moves the projection once, from `entry-form.test.ts` row G18 and `enter-costs` row C5.
- [x] The owner cancels one print from the preview and confirms that the work is still there.
- [x] The field-entry count from `artifacts/entry-count.txt` is written in the Evidence table. It is the count for Dana's original sheet at first entry. The count for Dana's agreed $37 sheet, which is the one the ceiling of 40 is set on, cannot be measured before tickets 17 and 27, so it is recorded here as not yet measured and is carried to ticket 35.

**Decisions and hand-over**

- [ ] (Not done at Gate 2, carried to ticket 35.) The owner has read the fixed strings that tickets 14, 15 and 23 add, as the spec's Content register asks of each phase's gate: the field labels, the error messages, the word maps and the fixed lines of the sheet.
- [x] The owner has confirmed or changed each reading listed in the Readings section. A change is written into the ticket it touches before phase 3 starts.
- [x] The Open Points rows that the spec settles at Gate 2 are settled and written into the tickets they name: a past one-time cost marked "still owed" (26), whether "drop" is offered for a past deferred installment (26), an update dated outside the plan (26), what "the demo build" means and where `privacy-audit` runs (31), and the withdrawn-route browser case (29). The Open Points rows first due at Gate 1 for tickets 16, 17, 18, 19 and 22 are settled the same way, because those tickets are now phase 3.
- [x] The phase 3 outlines are filled in, in place: tickets 11, 12, 16 to 22, 24 and 26 to 35 each meet the readiness standard, and each is marked `ready-for-agent` or `ready-for-human`.
- [x] If ticket 15 was not done at the end of Thu Dec 3, the shrink in the spec's Scope control was applied to ticket 23 before it was claimed, and the Evidence table says what was left out. Otherwise the row says the shrink was not used.
- [x] Anything this gate could not verify is listed under Unverified, in words, and is carried to ticket 35.

## Evidence

The owner or the gate agent fills in this table. A row with no evidence is written as unverified, never as passed.

| Item | Evidence | Result |
|---|---|---|
| Gate commit | `d4d7953`. `vp run check` exit 0 on 2026-12-01, 7 of 7 steps: 658 unit tests in 42 files, Chromium 215 passed, WebKit 214 passed with P9 skipped. Output saved as `artifacts/gate-2/check-d4d7953.log` | pass |
| AC3 from typed input | `enter-costs` C1 passes in Chromium and WebKit: Dana typed by hand gives Day 14 `−$37 short` and first short `Day 11, Fri Dec 11` at `−$7 short`. `entry-form.test.ts` G1 and G3 pass (54 of 54 in the file). `enter-balances` B3 passes in both browsers. The phase 1 suites pass in the same run: `forecast-fixtures` 26, `payment-methods` 55, `card-access` 32, `return-values` 29, `guest-paths` 11 in each browser, `privacy-guard` 52 in Chromium and 49 in WebKit with G9, G19 and G46 as the expected WebKit failures | pass |
| AC6, changed future food cost | `entry-form.test.ts` G18 passes. `enter-costs` C5 passes in both browsers | pass |
| Filled preview | `week-sheet` K2 passes in both browsers and compares the typed sheet with the example word for word. PDFs in `artifacts/week-sheet/`: Dana example 4 pages, Dana typed 4, partial 4. The coordinator read the Dana PDF at `d4d7953`: figures match the PRD, line numbers and headers print whole, FICTIONAL on every page | pass |
| Demonstration address | Owner's word on 2026-12-01: "push integrate/first-build, then deploy". `node scripts/deploy.ts` ran once on `d4d7953` and its deployed check passed on the document, both assets and a missing path. <https://first-week-home.vercel.app> carries `build-commit` `d4d7953`. Output saved as `artifacts/gate-2/deploy-d4d7953.log` | pass |
| Phase diff review | 2026-12-01. Five opus reviewers, one lens each (money from typed input, screen and paper, privacy, accessibility and words, the built app in a browser), each finding then checked by a skeptic, on `8e66e08...e4b74e9`. One blocker: the transfer line counted the draft's costs. Seven confirmed concerns. All fixed in `ac50aef`. One opus review of that fix found one blocker, table words breaking inside the return table, fixed in `d4d7953` with row R11. `d4d7953` itself rests on its tests, the full check and the coordinator's reading of the PDF, with no further independent review | pass after fixes |
| Owner's walk | 2026-12-01, on the demonstration address at `d4d7953`, at 360px and at desktop width. The owner reported the walk done and everything passed, with nothing found | pass |
| Owner's hand print | 2026-12-01, print dialog only. Physical paper is unverified | dialog pass; paper not verified |
| Cancelled print | 2026-12-01, the owner cancelled one print from the preview and the work was still there | pass |
| Keyboard pass | 2026-12-01, both paths, done by the owner, passed | pass |
| VoiceOver pass | Not done at Gate 2 by the owner, unverified, carried to ticket 35 | not verified |
| Real phone and Back | Not done at Gate 2 by the owner, unverified, carried to ticket 35. Leave-and-return in Safari was not run either | not verified |
| 200 percent zoom | 2026-12-01, both paths, done by the owner, passed | pass |
| Field entries, Dana original | 27, from `artifacts/entry-count.txt`, against the ceiling of 40 | pass |
| Field entries, Dana agreed $37 | Not yet measured. Carried to ticket 35 | not measured |
| Dec 3 shrink | Not used. Ticket 15 was done on 2026-12-01 and ticket 23 was built in full | not used |

## Readings

These choices were made when tickets 14, 15 and 23 were written, because the spec left them open. The owner confirms or changes each one here.

The owner confirmed all ten readings as written on 2026-12-01 ("confirm all"), together with the five Open Points readings due at this gate: "still owed" counts on the new snapshot's day (26), no "drop" for a past deferred installment (26), an update outside the plan is rejected (26), `privacy-audit` runs on the built export and again on the live address (31), and the withdrawn case uses a second export outside `out/` (29). The owner also decided that a cost day that leaves a shortened plan is cleared and asked again (15), and that each withdrawal's transfer line shows that withdrawal alone (14).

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

- Firefox is not run.
- Physical paper: the owner used the print dialog only at Gate 1 and at Gate 2. No sheet has been checked on real paper.
- VoiceOver in Safari, a real phone, and leaving and coming back with Back in Safari and on a phone have not been run at either gate. Safari's and a phone's back/forward cache behaviour is unverified outside the Chromium tests.
- The owner has not read the fixed strings that tickets 14, 15 and 23 add.
- The field-entry count for Dana's agreed $37 sheet is not measured.
- Commit `d4d7953` had no independent review of its own; it fixes the one blocker the review of `ac50aef` found.
- Return-block round trips fail for a label that contains the sheet's own words, such as "Can be", when read from copy-by-hand text. Ticket 27 re-enters field by field and carries this.
- All of these are carried to ticket 35.

## Sign-off

Owner, date: signed off in the session ("walk done, everything passed, sign off gate 2"), 2026-12-01. Gate 2 passed with the items under Unverified carried to ticket 35.

## Comments

- Done 2026-12-01: `vp run check` exit 0 on d4d7953, rerun by the coordinator (658 unit tests in 42 files, 215 Chromium browser tests, 214 on WebKit with P9 skipped); the demonstration address serves `build-commit` d4d7953; review: five-lens review of the phase diff with a skeptic per lens, one blocker and seven concerns fixed in ac50aef, one review of that fix, its one blocker fixed in d4d7953; the owner's walk and sign-off are in the Evidence table. Phase 3 tickets 11, 12, 16 to 22, 24 and 26 to 35 are filled in: each was written by one agent, checked against the readiness standard by a second who recomputed its figures by hand, then edited twice to agree with the others, first from six conflict ledgers and then from a second trace of what still disagreed. The build order is 16, 18, 17, 19, 20, 21, 22, 26, 27, 28, 29, 11, 12, 24, 30, 31, 32, 33, 34, 35; the first ticket in that order that needs a shared piece creates it. Tickets 17 and 19 are built in two steps each. The owner's decisions made while the tickets were written, all on 2026-12-01: the hardship fee figures of ticket 18 are approved as test data, a fee dated on a paid day is dropped with it, and a cost with a hardship request locks its issuer and schedule; the source check of both card examples moves to Gate 3, and the guide page caps are 4, 2 and 7; ticket 22 keeps its full form and a 5 page cap, with its box last in the list; ticket 17's wording is a register record with an authored source and no outside link, both request wordings are limited to 600 characters and 12 lines, and Dana's sheet may reach 5 pages with the requests box ticked; `replaceSnapshot` is unchanged; ticket 11 stays at Verify 1; ticket 32's link-check script is dropped; page caps for several added sections ticked together are not asserted and ticket 24 measures them. Open at this gate and carried to ticket 35: the items under Unverified, and the owner's reading of the fixed strings of tickets 14, 15 and 23. The eight hosts ticket 31 checks are still the outline's list and await the owner's confirmation.
