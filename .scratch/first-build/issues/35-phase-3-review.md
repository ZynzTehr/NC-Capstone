# 35: Phase 3 review

**What to build:** Gate 3, the review that closes the build. The owner sees every acceptance check either evidenced or listed as unverified, walks the three core paths by hand on the demonstration address, confirms each official source and signs off. Nothing is built here. Defects found are fixed under the ticket that owns the failing check.

**Blocked by:** 26, 27, 28, 29, 30, 31, 32, 33, 34

**Status:** needs-info

**Phase:** 3

**Verify:** 3

**Decision references:** spec Phases (the phase 3 Exit), Schedule and gates, Experience Acceptance, Testing Decisions, Shared parts and accessibility (the hand passes), Build, check and deploy. `DESIGN.md` Acceptance and the six-criterion rubric. PRD Acceptance checks 1 to 12. All nine product invariants.

- [ ] By Thursday Dec 10 the unit suites `timing-request` and `hardship` pass.
- [ ] By Thursday Dec 10 the browser suites `money-journey`, `paper-return`, `stale-and-withdrawn`, `accessibility` and `privacy-audit` pass.
- [ ] This ticket holds an evidence row for each of the 12 acceptance checks, taken from ticket 34's `acceptance` table.
- [ ] Anything unverified is repeated in the README's limits.
- [ ] The owner has completed a keyboard-only pass and a screen-reader pass, VoiceOver in Safari, of the three core paths.
- [ ] The owner has confirmed each official source, with ticket 32 done.
- [ ] `pnpm check` passes on `integrate/first-build`, and again in a clean clone of the gate commit after a frozen install.
- [ ] The tier 3 review by several reviewers reports no blocker.
- [ ] The deploy script runs on the owner's word, the demonstration address serves the gate commit, and `pnpm check:deployed` passes.
- [ ] `privacy-audit` is repeated against the live address after the deploy, and its result is recorded here.
- [ ] The owner's hand passes are recorded: one real print dialog pass with one cancel and a re-entry from that paper in a fresh browser; a real phone; 200 percent zoom; and, in Safari and on the phone, leaving the site and coming back with Back to see Start with nothing kept.
- [ ] The `DESIGN.md` Acceptance rows that fall at Gate 3 are recorded, with the lab run's budgets and the rubric scorecard.
- [ ] The drift report comparing the code and the tickets with the spec is written, and its result is recorded here.
- [ ] The owner signs off. The merge to `main`, the push and the tag happen only on the owner's word in the current conversation.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Each of AC1 to AC12 | One evidence row: the suites that passed and the commit, or "unverified" with the reason |
| E2 | An acceptance check with no evidence | Recorded as unverified here and in the README's limits. Never recorded as a pass |
| E3 | Dana and Renee figures in any evidence row | The literals in the PRD's tables, such as Day 14 end −$37 and Day 14 end −$5 |
| E4 | Firefox, other screen readers, physical paper with no printer | Recorded as unverified |
| E5 | The withdrawn route in a browser | Recorded as unverified, proved by `content-status` at seam A |
| E6 | The evidence row for acceptance check 6 | It says: "The `enter-costs` part (a changed future food cost moves the projection once) was evidenced at Gate 2 in ticket 25, row 'AC6, changed future food cost'. This gate records the rest: the `action-record` unit tests and the `record-what-happened` browser case of ticket 22." |

## To fill in at Gate 2

- When made ready, the Status becomes `ready-for-human`, so an unattended run never claims it.
- The reviewers for the tier 3 review, and the owner's word on any other vendor's command line.
- The file name of the drift report beside the spec.
- The tag name for the merge to `main`.
- The `DESIGN.md` Acceptance rows as a checklist, once Gate 2 has recorded its own.
