# 34: Acceptance walk

**What to build:** One table, named `acceptance`, with a row for each of the PRD's 12 acceptance checks, AC1 to AC12. Each row names the suites that ran and passed on one commit of the finished build, the figures those suites assert, and what cannot be verified. A check with missing evidence reads "unverified", never "pass". The ticket also repeats the performance lab run that ticket 12 built, on the same commit, and records the owner's paper walkthrough for AC12. It builds no feature and changes no test, no expected value and no wording. Where a suite fails, the defect is fixed in the ticket that owns the suite and the walk starts again.

**Blocked by:** 30, 32, 33, 42, 43, 44, 45

**Status:** ready-for-human

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Testing Decisions (the acceptance evidence table and the paragraph beneath it, seams A and B, evidence files, the oracle rule); Experience Acceptance; Phases (the phase 3 Exit); Open Points (the lab run row, the re-entry ceiling row); Build, check and deploy (`vp run check`, the size assertion, the pass stamp); Risks and Limits (the first-load row); Scope control (the Wed Dec 9 row). `DESIGN.md`: Performance and Acceptance. PRD: Acceptance checks 1 to 12, the Dana and Renee tables, FR01 to FR10. `.agents/rules/product-invariants.md`: 4. Tickets 12 (the lab run and `experience-review`), 21 (the paper walkthrough), 24 (the `money-journey` suite and its page counts), 27 (the field-entry count), 30 (`accessibility`), 31 (`privacy-audit` and `vp run audit:live`), 32 (the source record), 33 (the README limits) and 35 (which reads this table).

## Who does what

The owner starts this ticket in a working session, because two parts are the owner's: the paper walkthrough for AC12 and the word on the field-entry count. An agent does the rest in that session. The hand passes that the spec places at Gate 3 are not done here. They belong to ticket 35, and this table only marks which row each one belongs to.

| Step | Who | What |
|---|---|---|
| 1 to 7 | Agent | Check the start, run the checks, read the reports, fill in the `suites`, `acceptance` and `exit-suites` tables, and run the oracle check |
| 8 | Agent | Run the lab and fill in the lab record |
| 9 | Owner | Walk AC12 on paper, as ticket 21's section "The paper walkthrough for the owner" lays it out, and say what happened |
| 10 | Agent | Write the owner's words into the walkthrough record, exactly as the owner gave them. An agent never fills an owner's cell with a result the owner did not state |
| 11 | Owner | Say whether the field-entry count of AC8 is acceptable |
| 12 | Agent | Fill in "Carried to ticket 35", have the tables read by a second agent, and hand over |

If the owner does not do step 9 or step 11 before the ticket closes, the cell reads "not done, owner's, carried to ticket 35". The ticket can still close. The row is never marked as done.

## Acceptance criteria

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 12 and 24, which wait for 39 and 40, so the California suites exist before this ticket runs.
- The browser suite `food-maintained` is deleted (ticket 40). The suite `food-california` takes its place in row AC2 and in the table of suites. Five unit suites are added to the table: `california-content`, `california-zips`, `county-view`, `county-card` and `recheck-california`.
- Row AC2 and its row E2 are rewritten in place. Row W1 loses the two lines that named Indiana and San Mateo. The paper walkthrough is done from each of the two places, California and Somewhere else, as well as from the chooser.
- Hand checks for AC2 gain the first cycle of ticket 41 as an open item: California records are current until 2027-01-02.
- No other line changes.

- [ ] Named check: the `acceptance` table below holds one row for each of AC1 to AC12, each with its suites, the commit they ran on, the result and what cannot be verified.
- [ ] Every suite that a row names is in the `suites` table with its counts on the commit under test. A row reads `pass` only when every suite it names passed there. A row with a suite that is missing, was not found or has a cited row id that was not found reads `unverified`, with the reason.
- [ ] `vp run check` exited 0 on the commit under test, the tree was clean, and `artifacts/check-pass.json` names that commit with `dirty` false. The Done note holds the commit and the exit code. The check log shows that the accessibility coverage verification ran between the two browser runs.
- [ ] The per-suite reports were written under `artifacts/acceptance/` and the table was filled in from them, not from the check log alone.
- [ ] The oracle check of row R9, both parts, ran and found no changed expected value from the PRD's tables. If it found one, the ticket stopped and the owner was asked.
- [ ] No expected value in any test was edited to make a row pass. A failing figure is a defect or a question for the owner.
- [ ] The lab run followed ticket 12's procedure on the commit under test: Chromium, the processor slowed four times, and the network held to 1.6 Mbps down, 750 Kbps up and 150 ms of delay. The report is `artifacts/lab-run/lab-run-<commit>.json` and its `buildCommit` has no `-dirty`.
- [ ] The lab record shows largest contentful paint under 2.5 seconds, interaction to next paint under 200 milliseconds, cumulative layout shift under 0.1, and a first load no larger than 200 KB compressed, which is 200,000 bytes, with no font or image request. A budget overrun stops the ticket and the owner says what is cut.
- [ ] The `exit-suites` table holds a result for each of the seven suites the phase 3 Exit names.
- [ ] Every part of a row that needs a person is marked as the owner's and as carried to ticket 35: the hand print and the re-entry from that paper, the keyboard and VoiceOver passes, the real phone, 200 percent zoom by hand, leave-and-return in Safari and on a phone, source confirmation, and `privacy-audit` on the live address.
- [ ] The AC12 paper walkthrough record holds the owner's answers, or says it was not done.
- [ ] "Carried to ticket 35" lists everything unverified in the table. Each item is in the README's "Not verified" list or in the "Known behaviour" list, or is named here as missing from it so that ticket 35 adds it.
- [ ] A second agent that filled in none of the tables read them against the files in `artifacts/acceptance/` and the E rows against the PRD's tables, and found no wrong cell. Its report is in the Done note.
- [ ] The blank week sheet is recorded at 10 pages, and each page cap named in row E8 is read from the suites that assert it. A cap that grew stops the ticket and the owner is asked. No text is cut on an agent's word.
- [ ] The page counts that ticket 24's `money-journey` reports for combinations of sheet sections, which no suite asserts a cap for, are copied from its Evidence table into "Carried to ticket 35" as counts, with the commit they were measured on. They are listed and not judged here.
- [ ] Row W1 is done: the Notes of row AC2 record the three wordings left as written.
- [ ] Evidence files are written to `artifacts/`, which git ignores, and nothing under `src/`, `e2e/` or `scripts/` changed in this ticket.

## The commit under test

The commit under test is `git rev-parse --short HEAD` at step 1, called `<commit>` below. Every row, every count and the lab run belong to that one commit. A change to `src/`, `e2e/`, `scripts/` or a root config file after step 1, such as a defect fix, ends the walk. The walk then starts again at step 1 on the new commit, and no cell is carried over from the old one. A commit that changes only files under `.scratch/` does not change the commit under test.

## The walk, in order

Run every command from the repository root, on `integrate/first-build`.

1. Check the start. `git status --porcelain` prints nothing. Tickets 12, 24, 30, 31, 32 and 33 are `done`. Write down `<commit>`. Run `mkdir -p artifacts/acceptance`. Nothing else may be serving on port 4173 or port 4174 for the whole walk: if `lsof -nP -iTCP:4173 -iTCP:4174 -sTCP:LISTEN` prints a line, stop it first. The variable `PRIVACY_AUDIT_URL` must not be set in the shell for the whole walk: `printenv PRIVACY_AUDIT_URL` prints nothing. If the tree is dirty or a ticket is not done, stop and say which.
2. Run the check. `vp run check > artifacts/acceptance/check-<commit>.log 2>&1; echo "exit code $?"`. The printed exit code must be 0. This run also builds `out/` and the second export in `artifacts/withdrawn-export/`, which step 4 and step 8 use without building again. Open `artifacts/check-pass.json`: `commit` must be `<commit>` and `dirty` must be `false`. Write down `outHash` beside the commit. If the check fails, stop. The failing suite is a defect for the ticket that owns it.
3. Run the unit suites once more with a report that names each file: `vp test run --reporter=json --outputFile=artifacts/acceptance/unit-<commit>.json`.
4. Run the browser suites once more, once for each engine, with a report that names each file: `PLAYWRIGHT_JSON_OUTPUT_NAME=artifacts/acceptance/e2e-chromium-<commit>.json vp exec playwright test --project=chromium --reporter=json`, then the same with `webkit` in both places. These runs use the `out/` and the `artifacts/withdrawn-export/` that step 2 built and write nothing else that is tracked. They do not run `node scripts/a11y-coverage.ts`: the check ran its `verify` step, and its result is in the check log. The runs rewrite the evidence files `artifacts/privacy-audit/export-chromium.json` and `export-webkit.json`, which step 5 reads. Any test that fails here is recorded as failed, even if it passed in step 2. There is no retry.
5. Fill in the `suites` table from the three reports, by the rules in "How the reports are read". Open `artifacts/privacy-audit/export-chromium.json` and `export-webkit.json`: each must have `target` `export`, `modelHostAttempts` `[]` and a `screens` list that holds every id of `SCREEN_IDS`. Write what each holds into the Notes of the `privacy-audit` row.
6. Fill in the `acceptance` table and the `exit-suites` table from the `suites` table, by the rules in "How a row is read".
7. Run the oracle check of row R9, part 1 and part 2.
8. Run the lab, as "The lab run" says, and fill in the lab record.
9. The owner does the paper walkthrough.
10. The agent writes the owner's answers into "The AC12 paper walkthrough", in the owner's words, and sets row AC12.
11. The owner says whether the field-entry count is acceptable, and the agent records the answer in row AC8's Notes.
12. Fill in "Carried to ticket 35" and the Done note, then ask the second agent to read the tables.

## How the reports are read

Unit report, `unit-<commit>.json`: each entry of `testResults` has a `name`, the absolute path of a test file, and `assertionResults`. A suite's file is found by the end of that path. The file passed when its `status` is `passed`. Its counts are the number of `assertionResults` whose `status` is `passed` over the number of `assertionResults`. A row id such as `E3` is found when some `assertionResults[].title` starts with `E3` followed by a space. Where two tests start with the same id, every one of them must pass. An `assertionResults` entry whose `status` is neither `passed` nor `failed` is a skip and is listed in the Notes.

Browser reports, `e2e-chromium-<commit>.json` and `e2e-webkit-<commit>.json`: each entry of `suites` has a `file`, the path of a spec file relative to the test folder `e2e/`, such as `blank-print.spec.ts`. A suite is found when a `file` ends with the spec file's name. Read every test under it, in nested `suites` and in `specs`, by its `tests[].status`. `expected` is a pass. `skipped` is a skip. `unexpected` and `flaky` are failures. A test is an expected failure when its `expectedStatus` is `failed` and its `status` is `expected`: it counts as passed and is listed. A skip carries its reason in the `tests[].annotations` entry whose `type` is `skip`, in its `description`, or in the test's title, which is where ticket 12 writes it for `experience-review`. A row id is found when a spec `title` starts with it followed by a space.

The counts in the `suites` table are written as `passed/total`, then `skipped n` and `expected failures n` when either is not 0.

## The suites table (filled in at build)

One row for each suite the acceptance table names. A suite is a test file. A name that two files share is two rows. The cells are blank until the walk fills them. `n/a` is already written where a suite runs in one place only.

| Suite | File | Unit | Chromium | WebKit | Notes |
|---|---|---|---|---|---|
| `forecast-fixtures` | `src/packages/domain/forecast-fixtures.test.ts` | | n/a | n/a | |
| `payment-methods` | `src/packages/domain/payment-methods.test.ts` | | n/a | n/a | |
| `card-access` | `src/packages/domain/card-access.test.ts` | | n/a | n/a | |
| `return-values` | `src/packages/domain/return-values.test.ts` | | n/a | n/a | |
| `entry-form` | `src/ui/screens/enter/entry-form.test.ts` | | n/a | n/a | |
| `timing-request` | `src/packages/domain/timing-request.test.ts` | | n/a | n/a | |
| `timing-template` | `src/packages/content/timing-template.test.ts` | | n/a | n/a | Rows C1 to C3, C5 to C7 and C10 of ticket 17: the record `timing-request`, its roles and its wording |
| `timing-request` (words) | `src/packages/content/timing-request.test.ts` | | n/a | n/a | Rows C4 and C8 of ticket 17: the screen words and the rejection words |
| `hardship` | `src/packages/domain/hardship.test.ts` | | n/a | n/a | |
| `action-record` | `src/packages/domain/action-record.test.ts` | | n/a | n/a | |
| `return-update` | `src/packages/domain/return-update.test.ts` | | n/a | n/a | |
| `continue-form` | `src/ui/screens/continue/continue-form.test.ts` | | n/a | n/a | |
| `card-evidence` | `src/packages/content/card-evidence.test.ts` | | n/a | n/a | |
| `content-status` | `src/packages/content/content-status.test.ts` and `src/ui/screens/record/withdrawn-record.test.ts` | | n/a | n/a | Both files, counted together. The tooling rows in `scripts/test-register.test.ts` are noted here too |
| `route-content` | `src/packages/content/route-content.test.ts` | | n/a | n/a | |
| `california-content` | `src/packages/content/california-content.test.ts` | | n/a | n/a | Ticket 39's rows CA1 to CA19 |
| `california-zips` | `src/packages/content/california-zips.test.ts` | | n/a | n/a | Ticket 39's rows ZP1 to ZP12 |
| `county-view` | `src/packages/content/county-view.test.ts` | | n/a | n/a | Ticket 39's rows CV1 to CV14 |
| `county-card` | `src/packages/sheets/county-card.test.ts` | | n/a | n/a | Ticket 40's rows SH1 to SH6 and SH9 |
| `recheck-california` | `scripts/recheck-california.test.ts` | | n/a | n/a | Ticket 41's rows RC1 to RC10 and RC14 to RC17 here, and RC11 and RC12 in `scripts/check-content-options.test.ts`. No test makes a request |
| `worksheet-content` | `src/packages/content/worksheet-content.test.ts` | | n/a | n/a | Rows W1 to W13 of ticket 21 |
| `banned-phrases` | `src/packages/content/banned-phrases.test.ts` | | n/a | n/a | |
| `week-sheet` (unit) | `src/packages/sheets/week-sheet.test.ts` | | n/a | n/a | |
| `card-guide` (unit) | `src/packages/sheets/card-guide.test.ts` | | n/a | n/a | |
| `assistance-worksheet` (unit) | `src/packages/sheets/assistance-worksheet.test.ts` | | n/a | n/a | |
| `no-model-sdk` | `scripts/no-model-sdk.test.ts` | | n/a | n/a | |
| `seed-hygiene` | `scripts/seed-hygiene.test.ts` | | n/a | n/a | Ticket 31's rows S1 to S7: no seed form has fewer than five digits and no seed form is inside another |
| `audit-live-checks` | `scripts/audit-live-checks.test.ts` | | n/a | n/a | Ticket 31's rows L1 to L7: `vp run audit:live` refuses a placeholder or malformed address and the Playwright config refuses any other address |
| `a11y-coverage-checks` | `scripts/a11y-coverage-checks.test.ts` | | n/a | n/a | Ticket 30 |
| `colour-use` | `scripts/colour-use.test.ts` | | n/a | n/a | Ticket 30 |
| `distinct-names` | `src/ui/parts/distinct-names.test.ts` | | n/a | n/a | Ticket 30 |
| `lab-run-report` | `scripts/lab-run-report.test.ts` | | n/a | n/a | Ticket 12's rows J1 to J7, the judging of the lab report |
| `privacy-guard` | `e2e/privacy-guard.spec.ts` | n/a | | | Expected failures that count as passed. WebKit only: `G9 storage-opfs`, `G19 a popup to another host is aborted and not a problem` and `G46 checks that need no headers still run when the window closes at once`. Both engines: `G29 fails the test in teardown when the body plants a violation` and `a test that calls neither check nor notApplicable fails in teardown`, which are planted self-tests that must fail. Their partner tests `G29 the failure came from the fixture teardown and names the surface` and `the failure is the fixture message` must pass. Any other expected failure is not on this list and makes the row `unverified` |
| `privacy-audit` | `e2e/privacy-audit.spec.ts` | n/a | | | Run on the built export, with `PRIVACY_AUDIT_URL` not set. No expected failure is on its list |
| `guest-paths` | `e2e/guest-paths.spec.ts` | n/a | | | |
| `food-entry-only` | `e2e/food-entry-only.spec.ts` | n/a | | | |
| `food-california` | `e2e/food-california.spec.ts` | n/a | | | Ticket 40's rows K1 to K41 |
| `fictional-example` | `e2e/fictional-example.spec.ts` | n/a | | | |
| `enter-costs` | `e2e/enter-costs.spec.ts` | n/a | | | |
| `timing-journey` | `e2e/timing-journey.spec.ts` | n/a | | | |
| `card-bill-journey` | `e2e/card-bill-journey.spec.ts` | n/a | | | |
| `record-what-happened` | `e2e/record-what-happened.spec.ts` | n/a | | | |
| `update-from-today` | `e2e/update-from-today.spec.ts` | n/a | | | |
| `blank-print` | `e2e/blank-print.spec.ts` | n/a | | | WebKit: P9 is skipped with the reason `page.pdf is Chromium only`, as at Gates 1 and 2 |
| `week-sheet` (browser) | `e2e/week-sheet.spec.ts` | n/a | | | |
| `paper-return` | `e2e/paper-return.spec.ts` | n/a | | | |
| `stale-and-withdrawn` | `e2e/stale-and-withdrawn.spec.ts` | n/a | | | The withdrawn rows run on the second export, in a folder other than `out/` |
| `accessibility` | `e2e/accessibility.spec.ts` | n/a | | | |
| `card-guide` (browser) | `e2e/card-guide.spec.ts` | n/a | | | |
| `assistance-worksheet` (browser) | `e2e/assistance-worksheet.spec.ts` | n/a | | | |
| `money-journey` | `e2e/money-journey.spec.ts` | n/a | | | |
| `experience-review` | `e2e/experience-review.spec.ts` | n/a | | | Ticket 12's suite. Rows X1 to X5 are skipped in WebKit with their reason in the `skip` annotation. Rows X6 and X7 run in both |
| `recheck` | `src/packages/content/recheck.test.ts` | | n/a | n/a | Ticket 32's floor test, row S10 |
| All unit tests | every `*.test.ts` | | n/a | n/a | The totals of the unit report |
| All browser tests | every `*.spec.ts` | n/a | | | The totals of each browser report |

## How a row is read

- `pass`: every suite the row names passed on `<commit>`, every cited row id was found and passed, and nothing named in the row's "Owner's part" is open.
- `pass, part for 35`: as `pass`, with one or more hand passes or live-address runs left in the "Owner's part" column. This is the result of a row whose automated evidence is complete and whose hand evidence is ticket 35's.
- `fail`: a named suite or a cited row failed on `<commit>`. The ticket stops and the defect goes to the ticket that owns the suite.
- `unverified`: any other gap. The cell says what is missing: a file that does not exist, a row id that was not found, a skipped test with no reason in its title, or a source record that is not there.

A skipped test whose `skip` annotation or title has a reason, such as `page.pdf is Chromium only`, is listed in the Notes cell, and the Chromium result stands for it. A skipped test with no reason in either place makes the row `unverified`. The expected failures of `privacy-guard` listed in the suites table count as passed and are listed. Any other expected failure is listed and makes the row `unverified` until the owner says it is allowed.

A row never reads `pass` because a suite is silent. The figures for each check are in the E rows below, copied from the PRD or worked by hand from its rules. A row id cited here is the id the owning ticket's Done note lists. Where the built suite names a row differently, the table uses the built name and says so in the Notes.

## The acceptance table (named `acceptance`, filled in at build)

The Commit, Result and Notes cells are blank until the walk fills them. The Commit cell holds `<commit>` as one short hash, the same in every row.

| Check | Suites that must pass, with the rows that assert the figures | Commit | Result | Cannot be verified in this build | Owner's part, for ticket 35 | Notes |
|---|---|---|---|---|---|---|
| AC1 | `no-model-sdk`, every row. `privacy-guard`, the whole file, with its seeded journey. `privacy-audit`, every row, with the model domains blocked and every core function still completing, and its two evidence files. `audit-live-checks`, every row | | | Browser extensions. Browser features that read the page | `vp run audit:live` repeated on the live address after the deploy | |
| AC2 | `food-entry-only`. `food-california`. `california-content`, `california-zips` and `county-view`. `guest-paths` G1 to G4. `route-content`. `experience-review` X5. `recheck` S10. Ticket 32's Table 1, with the date the owner opened each official address, its Table 1b, with the script's report for the other 57 counties, and its Table 2, with the date the owner read each record. No checked date is before 2026-12-09, except the 57 counties that ticket 32's Part C leaves, none before 2026-12-03 | | | Whether official services work without a phone or an account. A phone discarding the background tab during a handoff | The real-phone pass, with time spent on an official site. The owner's source confirmation read again | |
| AC3 | `forecast-fixtures` E1, E3, E4, E5, E6, E7, E8. `payment-methods` P1, P2. `card-access` W1, W3. `entry-form` G1, G3. `enter-costs` C1. `fictional-example` F2, F3 | | | None | None | |
| AC4 | `timing-request` E1, E3, E4, E5, E7, A3. `timing-template` C2, C3. `timing-request` (words) C4. `banned-phrases`, every row. `timing-journey` J1, J2, J4, J5, J10, J11, J15. `card-bill-journey` J1 | | | Reader comprehension | None | |
| AC5 | `hardship` E1, E2, E3, E4, E5, E6, E7, R1, R6, F7. `forecast-fixtures` E13, E14, E15, E16. `payment-methods` M10, M12, U16, U17. `enter-costs` C4. `card-bill-journey` J2, J4, J8, J9, J25, J26, J27 | | | Real issuer terms | None | |
| AC6 | `action-record` E1, E2, E3, E6, E7, E8, A4. `enter-costs` C5. `entry-form` G18. `record-what-happened` K2, K3 | | | None | None | |
| AC7 | `forecast-fixtures` E10, E11, E12. `return-update` E1, E2, E3. `update-from-today` V1, V2 | | | None | None | |
| AC8 | `return-values` R2, R3, R4, R5. `blank-print` P2, P5, P9. `week-sheet` (unit) S1, S2, S4, S5. `week-sheet` (browser) K1, K2, K3. `paper-return` E1, E2, E3, E4, E5, E7, L1, P1. `continue-form`, every row. `timing-journey` P2, P3. `card-bill-journey` P2, P3. `record-what-happened` Y2. `card-guide` (browser) B9, B11, B14. `money-journey`, every test, with its page counts copied and not judged. The field-entry count of row E8 | | | Printing on library equipment | One real print dialog pass with one cancel, and a re-entry from that paper in a fresh browser. The owner's word on the field-entry count, if not given in step 11 | |
| AC9 | `privacy-guard`, with its reload check. `privacy-audit`, every row, and its two evidence files. `seed-hygiene`, every row. `fictional-example` F6, F8, F10, F10b, F14. `guest-paths` G7, G9 | | | Host logs beyond a manual look. Browser session restore on shared machines | Leave-and-return in Safari and on a phone. The owner's look at the host's request logs. `vp run audit:live` on the live address | |
| AC10 | `content-status`, every row. `card-evidence` E5, E6. `stale-and-withdrawn`, every row. `blank-print` P7, P8. `week-sheet` (browser) K3, K4, K10. `assistance-worksheet` (browser) A11, A12. `experience-review` X3, X4. `accessibility`, every row, with J1 to J3 the automated keyboard-only run of the three core paths. `a11y-coverage-checks`, `colour-use` and `distinct-names`, every row | | | Link rot after release. Screen readers other than VoiceOver. Firefox. A withdrawn timing-request wording record in a browser: it is proved at the unit seam only, and the second export does not withdraw it | Keyboard pass, VoiceOver in Safari, 200 percent zoom by hand and the black-and-white hand print | |
| AC11 | `card-access` C1, C2, C3, C4, C5. `card-evidence` E2, E3, E4, E6. `card-guide` (unit) P1, P2. `card-guide` (browser) B2, B4, B11. `record-what-happened` K4, K5. `update-from-today` V5. `paper-return` E6, E9, E10. `recheck` S10. Ticket 32's Table 2 lines for the `jpy8` and `release-pay` records, with the owner's answer and date for each | | | Whether a person's card matches an example | The owner's source check of both card examples, read again | |
| AC12 | `assistance-worksheet` (browser) A1, A2, A3, A6, A7, A8, A9, A10, A11, A13. `assistance-worksheet` (unit), every row. `worksheet-content`, every row. `route-content` R6. The paper walkthrough record below | | | Agency acceptance. A real process with no phone | The paper walkthrough, if it was not done in step 9 | |

## The exit-suites table (filled in at build)

The phase 3 Exit names these seven suites. Ticket 35 reads its first two criteria from here.

| Suite | Unit or browser | Result on `<commit>` | Notes |
|---|---|---|---|
| `timing-request` | Unit | | |
| `hardship` | Unit | | |
| `money-journey` | Browser | | Ticket 24's suite. No acceptance check names it, so it is read here only |
| `paper-return` | Browser | | |
| `stale-and-withdrawn` | Browser | | |
| `accessibility` | Browser | | |
| `privacy-audit` | Browser | | On the built export. The live address is ticket 35's |

## The lab run

This repeats ticket 12's run on the commit under test. It uses the `out/` that step 2 built, so it does not build again. The tool is the script ticket 12 built, `vp run lab`, and it adds no dependency. The unit suite `lab-run-report` passed in the `suites` table before the lab runs. The record shows ticket 12's value beside this run's, so a difference is visible without a note.

What `vp run lab` does:

1. Reads `out/index.html` and its `build-commit` meta. If it names another commit than HEAD, it prints `lab-run: out/ was built at <value>, not at <head>. Run vp build first.` and exits 1.
2. Serves `out/` with `scripts/serve-out.ts` on port 4174, compressing text with gzip at level 9, as a host would.
3. Makes five cold loads of Start in Chromium, each in a fresh context from Playwright's `Pixel 5` profile, with the clock fixed at 2026-12-02. In each it slows the processor four times and holds the network to 1.6 Mbps down, 750 Kbps up and 150 ms of delay.
4. Reads largest contentful paint before the first tap. It then taps eight buttons in order, through the food route, a fictional example and the blank week sheet, and reads the longest interaction as interaction to next paint. It sums every layout shift that had no recent input.
5. Counts the bytes on the wire for the first load and lists every request.
6. Judges the worst of the five runs against the budgets, writes `artifacts/lab-run/lab-run-<commit>.json`, prints one line for each measure and exits 1 when any budget is overrun.

Run it as `vp run lab`, and copy its report into the record below.

### The lab record (filled in at build)

| Item | Value on `<commit>` | Ticket 12's value |
|---|---|---|
| Commit and `buildCommit` | | |
| Date and time | | |
| Host (CPU model, cores, system) | | |
| Chromium and Playwright versions | | |
| Device profile | | Pixel 5 |
| CPU | | Slowed 4 times |
| Network | | 1.6 Mbps down, 750 Kbps up, 150 ms delay, gzip level 9 |
| Largest contentful paint, worst of five, against 2500 ms | | |
| Interaction to next paint, worst of five, against 200 ms | | |
| Cumulative layout shift, worst of five, against 0.1, and the part before the first tap | | |
| First load on the wire, against 200,000 bytes | | |
| First load by `check-export`, in gzip bytes, against its limit | | |
| Requests | | One document, one script, one stylesheet |
| Report path | `artifacts/lab-run/lab-run-<commit>.json` | |
| Not measured | A physical phone, other networks, Safari | |

## The AC12 paper walkthrough (filled in at build)

The owner does this once, on a printed copy, as ticket 21's section "The paper walkthrough for the owner" lays out. It uses a made-up case: a person who applied, has a notice that asks for a paystub and a photo identification copy, has no job and no wages, and has no phone of their own. The worksheet is opened from Start through Start food assistance, from each of the two places, with nothing typed. The owner uses the local export: `vp run serve-out`, then `http://127.0.0.1:4173/` in a browser, and prints through the print dialog. The agent stops the server when the owner is done, so that port 4173 is free for any later run. If no printer is available, the answers say so and paper is recorded as unverified, as it was at Gates 1 and 2.

| Question | The owner's answer |
|---|---|
| Date, browser, and whether the copy reached real paper | |
| Did the worksheet open from each of the two places with nothing typed? | |
| Did every fact have its own box: have it, handed in, need help, receipt held, agency accepted? | |
| Were the three interview boxes (not arranged, requested, scheduled) told apart? | |
| Did the notice's proof due date sit apart from the next check date? | |
| Was any line too small to write on? | |
| Did any wording read as a promise, or as a claim that the agency accepted anything? | |
| Did the sheet print on 4 pages or fewer, with no row split across a page? | |
| How long did it take? | |
| Wording the owner wants changed | |

## Carried to ticket 35 (filled in at build)

| Item | Row | Where it is already stated |
|---|---|---|
| | | README "Not verified", README "Known behaviour", or "missing from the README, add it" |

## I/O and edge cases

Rows E1 to E12 are the figures of each check. A day is a plan day: Day 1 is 2026-12-01 in both fixtures. Money is dollars. The arithmetic is shown where the PRD does not show it. The Dana table starts from the post-withdrawal snapshot, $140 cash and $38 card, which is $178.

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | AC1: the suites of row AC1 | `no-model-sdk` passes: the runtime dependencies are exactly `react` and `react-dom`. `privacy-audit` passes with `api.openai.com`, `api.anthropic.com`, `generativelanguage.googleapis.com`, `api.mistral.ai`, `api.cohere.com`, `api.groq.com`, `openrouter.ai` and `api-inference.huggingface.co` blocked, and money, requests, direct assistance, print, update and paper re-entry all complete. The two evidence files `artifacts/privacy-audit/export-chromium.json` and `export-webkit.json` hold `modelHostAttempts` `[]`. `audit-live-checks` passes, so `vp run audit:live` refuses any address but the site's. Row `pass, part for 35` |
| E2 | AC2: the suites of row AC2 | `food-entry-only`, `food-california`, `guest-paths` G1 to G4 and `route-content` pass. California reaches BenefitsCal and the county's own page from Start in three presses and a typed ZIP, or three presses and a chosen county, with no money typed, and Somewhere else reaches its addresses in two presses. The spec entry of 2026-12-03 asks the owner (question 6) whether three presses meet the wording "two actions". Opening a link opens a new tab with no `Referer`, files nothing, and leaves the first tab's session and strip intact. A county carries only the proof-return detail its own record holds. Ticket 32's Table 1 holds the date the owner opened every address, its Table 1b the script's report for 57 counties, its Table 2 the date the owner read every record, and `recheck` S10 finds no checked date below its floor (2026-12-09, and 2026-12-03 for the 57 counties). The requests of the whole `experience-review` walk are one document, one script and one stylesheet (X5). Row `pass, part for 35` |
| E3 | AC3: the suites of row AC3 | Dana original, with Food and Contact left unassigned: Day 7 end $33, Day 14 end −$37, first unmet need Day 11 at −$7. Arithmetic: Days 1 to 7 cost 7 × $10 + $15 + $60 = $145, and $178 − $145 = $33. Day 8 to Day 11 take $10 a day: $23, $13, $3, −$7. Day 14: $178 − $215 = −$37. A $100 withdrawal with a $2 fee turns $40 cash and $140 card into $140 cash and $38 card: only $2 is lost, because $180 before is $178 after. A snapshot taken after the withdrawal debits no further $102, so the usable total is $178, not $76. Before the withdrawal, with Food and Contact on the card: cash is −$40 on Day 5 (5 × $4 + $60 = $80 against $40) while the card holds $95 ($140 less 5 × $6 + $15 = $45). An unknown amount or date makes the affected result partial, and an unassigned payment method leaves the cost unresolved. `enter-costs` C1 gives the same figures from typed input. Row `pass` |
| E4 | AC4: the suites of row AC4 | $20 deferral: Day 5 payment $40 ($60 − $20), Day 7 end $53, Day 14 end −$17, first unmet need Day 13 at −$7 (Day 11 $13, Day 12 $3, Day 13 −$7), $20 owed on Day 15 and outside the end balance. $37 deferral: Day 5 payment $23, Day 7 end $70, Day 14 end $0, no unmet need before Day 15, $37 owed on Day 15, and the zero-buffer line of the request screen shows with none of the words `safe`, `covered`, `fine` or `savings`. Refusal or no answer: the figures of Dana original and the original $60 on Day 5. Pay usable on Day 22 on a 21 day plan: first unmet need Day 15 at −$47 ($0 − $10 − $37), Day 21 at −$107 ($0 − 7 × $10 − $37). A court-ordered or uncertain cost cannot be put into a request (`timing-request` E7), and an everyday cost cannot either (A3). A stale wording record keeps its text and adds the warning. Start food assistance opens the route chooser with no request step and no typing (`timing-journey` J15), and Ask about a card bill is reached from Start in one press (`card-bill-journey` J1). Row `pass` |
| E5 | AC5: the suites of row AC5 | Renee original, pending, offered, accepted but unconfirmed, refused or no answer: Day 9 end $20 ($150 − 9 × $10 − $40), Day 11 end $0, Day 13 end −$20, Day 14 end −$30, first unmet need Day 12 at −$10. Issuer-confirmed $15 payment effective for Day 9: Day 9 end $45 ($150 − $90 − $15), Day 13 end $5 ($45 − $40), Day 14 end −$5, first unmet need Day 14 at −$5. A confirmed $15 that starts on Day 15 leaves Day 9 at $20. An unknown fee or later minimum keeps the figures partial and named, with no interest, forgiveness or catch-up added. An old, dormant, collector, court-related or uncertain cost cannot enter the template. A cost marked as needing a bank or another way stays unresolved with $150 cash and $50 card: the plan end figure is $20 ($200 − $140 − $40) with the line `payment method unresolved: Credit card minimum`. Row `pass` |
| E6 | AC6: the suites of row AC6 | An action record with a reported submission, an unknown date and no receipt is accepted. A verification request does not undo the reported submission. Each of the seven facts changes alone. A record with an approved response and issued and usable benefit leaves Dana at Day 7 $33, Day 11 −$7, Day 14 −$37 and usable total $178: pending or approved aid never becomes cash. Opening an outside link marks nothing as started or submitted. A changed future food cost moves the projection once (`enter-costs` C5, `entry-form` G18). Row `pass` |
| E7 | AC7: the suites of row AC7 | Dana agreed $37, Day 7 end counted as $70 ($32 cash and $38 card): only Days 8 to 14 remain, 7 × ($6 + $4) = $70, so Day 14 end is $0. Mid-day Day 7, $74 ($36 cash and $38 card) with food paid and the bus unpaid: only the remaining $4 bus is subtracted on Day 7, so Day 7 end is $70, and Day 14 end is $0. The plan end stays Day 14, and the $37 owed on Day 15 stays out of the end balance. The same figures in the browser. Row `pass` |
| E8 | AC8: the suites of row AC8 | The round trip of `return-values` rebuilds Dana, Renee and the pre-withdrawal case with the same forecast. A fresh browser context rebuilds Dana's Day 7 return from typed values alone: usable total $70, end of plan $0 on Day 14, which is the original plan end and not Day 21. Renee's pending sheet typed unchanged gives Day 9 $20 and Day 14 −$30, and her confirmed sheet gives Day 9 $45 and Day 14 −$5, so the two read differently on paper and on re-entry. A return with the Day 9 end counted as $45 and the minimum marked paid subtracts $50 for Days 10 to 14 and gives −$5. Page counts asserted in the suites: the blank week sheet 10 (`blank-print` P9). Dana's filled week sheet 4 (`week-sheet` (browser) K1, `card-bill-journey` P1). 5 with the box `Requests and their terms` ticked: Dana with a timing request (`timing-journey` P2) and Renee with a card bill request (`card-bill-journey` P2). 5 with `Action summaries` ticked and both example records chosen (`record-what-happened` Y2). 7 with both guide sections ticked (`card-guide` (browser) B14). The timing request sheet and the card bill request sheet at most 2 pages each (`timing-journey` P3, `card-bill-journey` P3). The balance guide at most 4 pages and the bank guide at most 2 (`card-guide` (browser) B9, B11). A reprint after a return at most 5 pages with the box `Requests and their terms` ticked, which starts ticked when the session holds a request, and at most 4 without it (`paper-return` P1). No suite asserts a cap for a combination of sections beyond these. Ticket 24 measures the combinations and reports their counts, which are copied into "Carried to ticket 35" and not judged here. Storage is empty in the new context and no file is read. The field-entry count is the number in `artifacts/return-entry-count.txt`, written by `paper-return` row E1 for Dana's agreed $37 return in Continue my work. The suite asserts it is 32 and at most 40, so the file reads 32 against the ceiling of 40. Row `pass, part for 35` |
| E9 | AC9: the suites of row AC9 | The seeded values (`731.19`, `268.43`, `SEED-LABEL-KQ7` and every other seed of `e2e/seeds.ts`) are found in no request, no address, no `history.state`, no storage and no console line, as typed, as cents, percent-encoded or in base64. A reload with work in memory asks first, then shows Start with nothing kept. Clear my work asks first, names what it cannot reach (printed copies, printer queues, downloads, browser history) and writes nothing. Row `pass, part for 35` |
| E10 | AC10: the suites of row AC10 | A cancelled print or a print call that throws keeps the session and shows the neutral line, and the copy-by-hand view holds the return block. Every outside link is followed by the "Link not working?" line. At day 30 nothing warns. At day 31 a maintained route or card example shows the warning and the official source in place of its steps or terms. A template, worksheet, guide question list or entry-only route keeps its text and adds the warning. A conflicting, historical or unknown card example shows no rate, and no state or brand input selects an example. On the second export only, a withdrawn route, the worksheet, the card guide and the card bill template are not offered for new use. The withdrawn state of the timing-request wording record is proved at the unit seam only and is unverified in a browser. The page is black on white in print and keeps the page counts of row E8. Each example's picture prints on at most 3 pages with FICTIONAL on every page, and the blank week sheet prints on 10 pages with no example text, whether an example was loaded before or Clear my work ran first (`experience-review` X3, X4). Axe reports no violation on any screen or state `accessibility` visits. Row `pass, part for 35` |
| E11 | AC11: the suites of row AC11 | $0 cash, $50 on a card marked unavailable and a pending $50 check: usable total $0 and no day shows card money. A record that says the check was issued and not usable leaves it at $0. A new snapshot with $50 cash and $0 card, access available, gives $50, counted once and not $100. Unknown card access makes the result partial with the line `does not include: card money, access not confirmed`. A paper return keeps the access flag. The JPY8 example separates the before-use provision (declining by phone before any card use, with a valid residential address) from the after-cancellation provision (the remaining balance). The Release Pay example lists the documented online and phone request channels and says a mailed check does not show that a request can be mailed. With no verified no-fee option the guide prints questions and invents no mail or bank access. The banking guide separates account types and costs and opens, cancels and transfers nothing. Ticket 32's Table 2 shows the owner's answer for `jpy8` and `release-pay`. Row `pass, part for 35` |
| E12 | AC12: the suites of row AC12 | The blank worksheet opens from Start in three presses with no typing, from the chooser and from each of the two places. It has separate boxes for have it, handed in, need help, receipt held and agency accepted, and three separate interview boxes (not arranged, requested, scheduled). The notice's proof due date and the person's chosen check date are in separate sections. An unknown date, a missing receipt or no paystub blocks nothing. A request for help is not proof. Access unresolved is a box on the sheet, with the line that no answer is not a denial, a new application, a deadline extension or money received. The sheet is the same whichever place it was opened from and holds no county's proof-return detail. It prints on 4 pages or fewer. Row `pass`, or `pass, part for 35` when step 9 was not done |
| R1 | The tree is dirty at step 1, or any of tickets 12, 24, 30, 31, 32 and 33 is not `done` | The walk stops before any command runs and names what is wrong |
| R2 | `artifacts/check-pass.json` names another commit than `<commit>`, or `dirty` is true | The check is run again. No row is filled in from that stamp |
| R3 | A suite file the table names does not exist, because a shrink cut it | The suite's cells read `file not found`, and every row that names it reads `unverified` with that reason. No test is written here to fill the gap |
| R4 | A row id the table cites is not found among the titles, or is found and failed | Not found: the row reads `unverified` and names the id. Failed: the row reads `fail` |
| R5 | A suite passed in step 2 and a test of it fails in step 3 or 4 | The suite is recorded as failed, the row reads `fail`, and the ticket stops. There is no retry until it passes |
| R6 | A skipped test | With a reason in its `skip` annotation or in its title: listed in Notes, and the Chromium result stands. With no reason in either place: the row reads `unverified` |
| R7 | An expected failure (`expectedStatus` `failed`, `status` `expected`) | Only those listed in the `privacy-guard` Notes cell count as passed, and they are listed: WebKit `G9`, `G19` and `G46`, and in both engines the two planted self-tests. Any other expected failure, in either engine, makes the row `unverified` until the owner allows it |
| R8 | Every suite a row names passed, and the Owner's part column lists a hand pass | The row reads `pass, part for 35`, never `pass` |
| R9 | The oracle check. Run `git diff 34a196a..HEAD -- src/packages/domain/fixtures.ts src/packages/domain/forecast-fixtures.test.ts src/packages/domain/payment-methods.test.ts src/packages/domain/card-access.test.ts src/packages/domain/return-values.test.ts src/packages/sheets/week-sheet.test.ts e2e/enter-costs.spec.ts e2e/fictional-example.spec.ts e2e/guest-paths.spec.ts` and read every removed or changed line | A line that removes or changes a figure from the Dana or Renee tables, or from AC3, AC5, AC7 or AC11, stops the ticket and the owner is asked. Added lines and lines changed for another reason are listed with the ticket that made them. The count of such lines is written in the Done note, even when it is 0. Part 2: the nine files hold the figures that existed at `34a196a`. A suite built after it has no earlier version to compare, so for each figure in rows E3 to E8 and E11 the agent runs `grep -nF` for that figure, written as the suite writes it (in cents, such as `3300`, or in dollars, such as `$33`), on the files of the suite the row names, and lists each figure it did not find. A missing figure is not a failure by itself: it goes to the second agent to read against the PRD's tables |
| R10 | A figure in the E rows differs from a suite's expected value | The suite is right and the E row is checked against the PRD again. If the PRD and the suite still differ, it is a question for the owner and the row reads `fail` |
| R11 | A check's evidence rests on a source record or a hand pass that is not recorded | The cell reads `unverified` with the missing record named, never `pass` |
| R12 | A hand pass, a real phone, VoiceOver, 200 percent zoom by hand, real paper, Firefox, or `privacy-audit` on the live address | Listed in "Carried to ticket 35" as unverified until ticket 35 records it. Never recorded as a pass here |
| R13 | An item in the table's "Cannot be verified" column or in "Carried to ticket 35" that the README's "Not verified" and "Known behaviour" lists lack | Named in "Carried to ticket 35" as missing from the README. The README is not edited here |
| R14 | A defect found by a failing suite | Fixed in the ticket that owns the suite, on the owner's word where the ticket is closed. The walk then starts again at step 1 on the new commit |
| R15 | `e2e/money-journey.spec.ts` is not in the browser reports, because a shrink cut it | The `money-journey` cells of the `suites` table read `file not found`, and the `exit-suites` cell reads `unverified, file not found`. The ticket closes. No test is written here |
| R16 | At step 12, `git rev-parse --short HEAD` is not `<commit>`, or `git status --porcelain` lists a file under `src/`, `e2e/`, `scripts/` or a root config file | The walk is void. It starts again at step 1 and no cell is carried over |
| R17 | A test under the file `e2e/privacy-guard.spec.ts` that is an expected failure in both engines but is not one of the two planted self-tests, or a WebKit expected failure that is not G9, G19 or G46 | Row AC1 and row AC9 read `unverified` with the test's title in the cell |
| W1 | The wordings that earlier reviews left as written: ticket 07's text spells a button `Back to Start` while the app's buttons are named `Back to start`; the two lines of ticket 07 that named Indiana and San Mateo, which no longer exist, because both records are deleted | The Notes of row AC2 record that the agent read the `Back to Start` spelling in `src/packages/content/records/` and in `src/ui/screens/`, found it as written here, and did not open it again, and that the owner read the strings S1 to S21 of ticket 39 and F1 to F22 of ticket 40 at Gate 3. Ticket 12's record holds the same note. No wording changes in this ticket |
| L1 | `vp run lab` on `out/` built at `<commit>` with a clean tree | Five lines print, the report is written, and the exit code is 0 when no budget is overrun |
| L2 | Largest contentful paint | The worst of five runs is under 2500 ms |
| L3 | Interaction to next paint | The worst of five runs is under 200 ms |
| L4 | Cumulative layout shift | The worst of five runs is under 0.1 |
| L5 | First load size | No larger than 200,000 bytes on the wire, and `check-export` shows its figure under its limit |
| L6 | Requests of a run | Exactly one document, one script and one stylesheet. A font, an image or any other request is an overrun |
| L7 | A budget overrun, or a report whose `buildCommit` ends in `-dirty` | The ticket stops. The owner says what is cut. Nothing is cut or loaded lazily on an agent's word, and a `-dirty` report is never recorded |
| L8 | The lab record against ticket 12's record | Both values sit side by side. A worse value that is still inside its budget is recorded without a stop |
| O1 | The owner opens the worksheet from each of the two places and prints it | The record says whether each place opened it with nothing typed |
| O2 | The owner fills the made-up case by hand | The record says whether each fact had its own box and whether the three interview boxes were told apart |
| O3 | The owner writes a check date | The record says whether it sat apart from the proof due date |
| O4 | No printer is available | The record says so and paper is recorded as unverified |
| O5 | The owner wants wording changed | The wording is changed in the worksheet's content record by a ticket 21 follow-up, its version rises to 2, and the walk starts again if the change alters `src/` |
| O6 | The owner does not do step 9 or step 11 before the ticket closes | The cells read "not done, owner's, carried to ticket 35" and nothing is marked as done |

## Readings

The spec, the PRD and `DESIGN.md` did not settle these. The ticket is built on the default. The owner can change one when starting the ticket.

| # | Choice | Default taken |
|---|---|---|
| 1 | The Status line | `ready-for-human`. The agent's steps are mechanical, but the AC12 walkthrough and the word on the field-entry count are the owner's, and ticket 21 says this ticket records the walkthrough. The owner starts the ticket in a session, as at Gates 1 and 2. An unattended run does not claim it |
| 2 | The Blocked by line | `12, 24, 30, 31, 32, 33`. Ticket 12 is added because this ticket repeats the lab run that 12 builds and reads its suite `experience-review`. Ticket 24 is added because the phase 3 Exit names `money-journey`, so the walk waits for it, and because its page counts for combinations of sheet sections are carried here. Ticket 30 is the suite `accessibility`, 31 the suite `privacy-audit` and the command `vp run audit:live`, 32 the suite `recheck` and its Tables 1 and 2, and 33 the README lists that this ticket compares with. Tickets 16 to 22 and 26 to 29 are covered through these: every suite they build is named in the `suites` table |
| 3 | Where the `acceptance` table lives | In this ticket's file, as ticket 13's and ticket 25's evidence does. The raw reports are under `artifacts/acceptance/`, which git ignores. Ticket 35 reads the rows from here |
| 4 | How per-suite evidence is taken | `vp run check` is the gate. Its unit output has totals only and its browser output marks expected failures like failures, so the suites run once more with a report that names each file, on the same `out/`. A failure in the second run counts |
| 5 | One commit for the whole table | Yes. A later fix to `src/`, `e2e/` or `scripts/` restarts the walk. The table never mixes commits |
| 6 | The result words | `pass`, `pass, part for 35`, `fail` and `unverified`. The second word keeps a row honest where the automated evidence is complete and a hand pass is ticket 35's |
| 7 | A suite with no file | `unverified`, with the reason. A test is never written in this ticket to fill the gap |
| 8 | Suites in each acceptance row | `privacy-guard` in AC1, `banned-phrases` and the wording files `timing-template` and `timing-request` (words) in AC4, `entry-form` in AC3 and AC6, `route-content` and `worksheet-content` in AC12, `experience-review` (ticket 12) in AC2 and AC10, `recheck` with Tables 1, 1b and 2 of ticket 32 in AC2 and AC11, `food-california` and the three California unit suites in AC2, `seed-hygiene` and `audit-live-checks` (ticket 31) in AC1 and AC9, and the three script and parts suites of ticket 30 in AC10. The spec's evidence table names the first group. The last ones are the built evidence of tickets 12, 30, 31 and 32 |
| 9 | Suite file names | Every browser suite is named for its file: `e2e/money-journey.spec.ts` (24), `e2e/accessibility.spec.ts` (30) and `e2e/privacy-audit.spec.ts` (31), and every other suite as its own ticket names it. The `suites` table holds each path |
| 10 | `money-journey` | No acceptance check depends on its figures, because tickets 17 to 22 and 27 carry them. It is named in AC8 for its page counts and in the `exit-suites` table because the phase 3 Exit names it. It is read from the reports like any suite |
| 11 | The page caps | Those the owner approved and the tickets assert: blank week sheet 10, Dana's filled sheet 4, 5 with the requests box (17, 19) or with action summaries and both example records (22), 7 with both guide sections (20), each request sheet 2, balance guide 4, bank guide 2, assistance worksheet 4, each example picture 3, a reprint after a return 5 with the requests box and 4 without. No test asserts a cap for another combination: ticket 24 measures them and the counts are carried to ticket 35 without a verdict. A cap that grew is a stop for the owner, and no text is cut |
| 12 | The oracle check | A read of the diff from the Gate 2 sign-off commit `34a196a` over the nine files that hold the PRD's figures. It is a read, not a test. It catches an edited expected value that a passing suite would hide |
| 13 | The lab run | The same `out/` as the check, no second build, and the whole of ticket 12's procedure. The lab is run once on this commit. Ticket 35 cites this record only when its commit is the gate commit, and does not run the lab against the live address here |
| 14 | The AC12 walkthrough build | The local export on port 4173, because the deploy happens in ticket 35, after this ticket. The demonstration address serves an earlier commit now |
| 15 | The field-entry count | Recorded in row AC8 from `artifacts/return-entry-count.txt`. The owner's word on whether 32 is acceptable against the ceiling of 40 is asked in step 11 and otherwise carried to ticket 35 |
| 16 | The hand work of Gate 3 | Not done here. The keyboard and VoiceOver passes, the real phone, 200 percent zoom, the hand print with one cancel and a re-entry from it, and leave-and-return in Safari and on a phone stay with ticket 35 |
| 17 | What counts as an expected failure | Only the five listed in the `privacy-guard` Notes cell: three WebKit-only and two planted self-tests in both engines. The self-tests must fail for the guard and the accessibility fixture to be proven, so Playwright reports them as `expected`. Any other expected failure needs the owner's word |
| 18 | How a skip's reason is found | In the `skip` annotation of the JSON report, because most suites write the reason as the second argument of `test.skip`, or in the title, where ticket 12 writes it for `experience-review`. A rule of a reason in the title alone would make every Chromium-only PDF row `unverified` in WebKit |
| 19 | Who the second reader is | A fresh agent session started by the coordinating session after the tables are filled. It reads the tables, the files in `artifacts/acceptance/` and the PRD's tables, and writes its answer in the Done note. It edits no table |
| 20 | The wordings that earlier reviews left as written | Recorded once, in row AC2's Notes, as read and unchanged, because no wording is changed in this ticket. A change is the owner's word and a follow-up ticket |
| 21 | Figures of suites built after the Gate 2 sign-off | Checked by a literal search in the named suite files (row R9, part 2) and by the second reader against the PRD's tables, because the diff of row R9 has no earlier version of those files |
| 22 | Where the two wording suites of ticket 17 are read | As two files, `timing-template` (rows C2 and C3 of the record `timing-request`, its roles and its wording) and `timing-request` (words) (row C4), because ticket 17 builds them in two test files. AC4 cites rows C2 to C4 |
| 23 | The accessibility coverage check in the second browser run | Not run in step 4. The check runs `node scripts/a11y-coverage.ts verify` between its two browser runs and fails if a cell was not visited, so its result is the check's. Running it again after a second browser run would add nothing |
| 24 | The privacy-audit evidence files | Read in step 5 from `artifacts/privacy-audit/export-chromium.json` and `export-webkit.json`, written by step 4's run on the built export. The live files are ticket 35's |
| 25 | The wording of the field-entry line | Ticket 27 fixes the file name and the counts (32 and at most 40), not the words of the line. The record copies the number from the file as written and does not quote the line |

## Comments

None yet.
- 2026-12-04: ticket 31 is built and reviewed but waits for the owner's tier 3 sign-off at Gate 3, so it is removed from this ticket's blockers (coordinator, under the owner's standing instruction). Ticket 35 still waits for it.
