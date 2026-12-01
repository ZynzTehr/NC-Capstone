# 34: Acceptance walk

**What to build:** One table, named `acceptance`, with a row for each of the PRD's 12 acceptance checks. Each row names the evidence that ran and passed on the finished build, or says the check is unverified and why. This ticket also repeats the performance lab run from ticket 12. It builds no feature.

**Blocked by:** 30, 31, 32, 33

**Status:** needs-info

**Phase:** 3

**Verify:** 2

**Decision references:** spec Testing Decisions (the table of evidence by check), Experience Acceptance, Phases, and the Open Points row on the lab run. `DESIGN.md` Performance and Acceptance. PRD Acceptance checks 1 to 12 and both fixtures. Product invariant 4.

- [ ] Named check: an `acceptance` table with one row per check, AC1 to AC12, each with its suites, the commit they ran on, the result, and what cannot be verified.
- [ ] Every suite a row names ran and passed in `pnpm check` on the commit under test. A row with missing evidence reads "unverified", never "pass".
- [ ] No expected value is edited to make a row pass. A failing figure is a defect or a question for the owner.
- [ ] The lab run follows ticket 12's procedure: Chromium, the processor slowed four times, and the network held to 1.6 Mbps down, 750 Kbps up and 150 ms of delay.
- [ ] The lab run records largest contentful paint under 2.5 seconds, interaction to next paint under 200 milliseconds, cumulative layout shift under 0.1, and a first load no larger than 200 KB compressed, which is 200,000 bytes, with no font or image request.
- [ ] Evidence files are written to `artifacts/`, which git ignores.
- [ ] Rows that need a person are marked as the owner's, for ticket 35: the hand print, the keyboard and VoiceOver passes, and source confirmation.

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | AC1 | `privacy-audit` and `no-model-sdk` pass. Blocking model domains removes no core function |
| E2 | AC2 | `food-entry-only`, `food-maintained`, `guest-paths` and `route-content` pass. Opening a link files nothing and sends no entered data or referrer |
| E3 | AC3 | `forecast-fixtures`, `payment-methods`, `card-access`, `fictional-example` and `enter-costs` pass. Dana: Day 7 end $33, Day 14 end −$37, first unmet need Day 11 at −$7. $40 cash and $140 card become $140 cash and $38 card, with only $2 lost |
| E4 | AC4 | `timing-request`, `timing-journey` and `card-bill-journey` pass. $20 deferral: $53, −$17, Day 13 at −$7. $37 deferral: $70, $0, $37 due Day 15 |
| E5 | AC5 | `hardship`, `payment-methods` and `card-bill-journey` pass. Renee original: $20, −$20, −$30, Day 12 at −$10. Confirmed $15: $45, $5, −$5, Day 14 at −$5. A Day 15 start leaves Day 9 unchanged |
| E6 | AC6 | `action-record`, `enter-costs` and `record-what-happened` pass. An opened portal marks nothing submitted |
| E7 | AC7 | `return-update` and `update-from-today` pass. $70 at Day 7 end reaches $0. $74 mid-day subtracts only the $4 bus, then reaches $0 on Day 14 |
| E8 | AC8 | `return-values`, `blank-print`, `week-sheet` and `paper-return` pass. Dana's Day 7 return keeps Day 14 as the end |
| E9 | AC9 | `privacy-guard`, `privacy-audit` and `fictional-example` pass. A reload loses work as explained |
| E10 | AC10 | `content-status`, `card-evidence`, `blank-print`, `week-sheet`, `stale-and-withdrawn` and `accessibility` pass |
| E11 | AC11 | `card-access`, `record-what-happened`, `card-guide` and `paper-return` pass. $0 cash with $50 unavailable and a pending $50 check is $0 usable. A new $50 cash and $0 card snapshot counts $50 once |
| E12 | AC12 | `assistance-worksheet` and `route-content` pass. The worksheet opens with no typing, and Indiana carries no proof-return detail |

## To fill in at Gate 2

- Where the `acceptance` table lives: in this ticket's file, or as a file under `artifacts/` that this ticket links.
- The AC12 paper walkthrough of the missing-proof, no-phone case: who walks it and what is recorded.
- The lab run's tool steps, copied from ticket 12 as built.
