# 35: Phase 3 review

**What to build:** Gate 3, the review that closes the build. Nothing is built here. The owner sees each of the PRD's 12 acceptance checks either evidenced or listed as unverified, walks the three core paths by hand on the demonstration address, and signs off. The owner's re-read of every official source is ticket 32, and this ticket records it. The gate runs in the order the spec gives: the project check, then the same check in a clean clone of the gate commit, a drift report, the tier 3 review by several reviewers, the owner's read of the fixed words, the deploy on the owner's word, the live checks, the owner's walk and hand passes, the evidence and the sign-off, and last the merge to `main`, the push and the tag, each only on the owner's word. An agent runs the commands, gathers the evidence and fills in the tables below. Only the owner gives the word for a deploy, a push, a merge and a tag, does the hand passes, reads the fixed words and signs off. A defect found at this gate is fixed under the ticket that owns the failing check, and the gate starts again at step 1.

**Blocked by:** 11, 26, 27, 28, 30, 31, 32, 33, 34, 39, 40, 41, 42, 43, 44, 45

**Status:** ready-for-human

**Phase:** 3

**Verify:** 3

**Decision references:** spec: Revised Plan; Who Does What; Experience Acceptance (the three core paths, the rubric sentence); Open Points (the re-entry ceiling, "the demo build" and where `privacy-audit` runs, the withdrawn-route browser case); Privacy by construction; Build, check and deploy (the clean clone, the deploy script, `pnpm check:deployed`, the standing rule on owner-only actions); Testing Decisions (the acceptance evidence table and the lines beneath it); Shared parts and accessibility (the hand passes); Risks and Limits; Phases (the phase 3 Exit); Schedule and gates (Thu Dec 10, Fri Dec 11, the drift report); Scope control (the Dec 6, Dec 7 and Dec 9 rows). `DESIGN.md`: Acceptance (all eleven rows and the six-criterion rubric), Performance, Print, Interaction and accessibility, States. PRD: Acceptance checks 1 to 12 and both fixtures. `.agents/rules/product-invariants.md`: all nine. `.agents/rules/authored-content.md`: 1 to 7. Tickets 13 and 25: their Evidence tables and their Unverified lists, which this gate closes or repeats. The owner's decisions of 2026-12-01, which the drift report checks one by one.

The phase 3 Exit, as the spec states it: by Thursday Dec 10 unit suites `timing-request` and `hardship` and e2e suites `money-journey`, `paper-return`, `stale-and-withdrawn`, `accessibility` and `privacy-audit` pass; this ticket holds an evidence row for each of the 12 acceptance checks, with anything unverified repeated in the README limits; and the owner has completed a keyboard-only and screen-reader pass of the three core paths, confirmed each official source, and signed off.

**The Exit**

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 39, 40 and 41. The California records, the California screen and the re-check tools must exist before this review.
- Path 1 and row AC2 are rewritten in place. The suite lists name `food-california` in place of `food-maintained`, and add the five California unit suites.
- The withdrawn states that no browser reaches are five, the fifth being a withdrawn county card. The README's limits gain one always-added bullet on the 30 day re-check.
- The first re-check cycle (ticket 41, ticket 32's row P7) falls after this ticket's date. It is listed as open.
- The review of this ticket reads the owner's confirmation of each California record: the research's read of 2026-12-03 is not the owner's read (spec entry of 2026-12-03, owner question 3).
- No other line changes.

- [ ] Ticket 37, the penetration test of the finished site, is done. Its Evidence section has no open finding above Low, and the owner has signed it off.
- [ ] Every ticket from 01 to 34 is `done`, or `resolved` with a comment that names the ticket that took its work (a shrink under Scope control). Each done ticket has its Done note and its recorded review. Row V1 lists any `resolved` ticket and the shrink behind it.
- [ ] By Thursday Dec 10, `vp run check` (the spec's `pnpm check`) passes on `integrate/first-build` at the gate commit. Its output is saved as `artifacts/gate-3/check-<hash>.log` and the hash is written in row V1.
- [ ] By Thursday Dec 10, in that run, the unit suites `timing-request` and `hardship` pass, and the browser suites `money-journey`, `paper-return`, `stale-and-withdrawn`, `accessibility` and `privacy-audit` pass in Chromium and in WebKit.
- [ ] Row V2 shows every suite under "The suites the run must show", each with its counts in each browser. A suite that is missing from the output is a defect, never a pass. Every skip and expected failure in the run is listed in V2 with the reason in its title.
- [ ] This ticket holds one evidence row for each of the 12 acceptance checks, AC1 to AC12, built on the gate commit's run. Each row agrees with the same row of ticket 34's `acceptance` table, or says why it differs.
- [ ] Anything unverified is listed in "What is not checked at Gate 3" and in the Unverified table, and is repeated in the README's limits as "The README's limits" says.
- [ ] The owner has completed a keyboard-only pass and a screen-reader pass, VoiceOver in Safari, of the three core paths. Rows H1 and H2 hold each as done, or as not done with the reason.
- [ ] The owner has confirmed each official source. Ticket 32 is done, and row V10 holds its two tables and its sign-off date. Row V10 also holds the owner's source check of both card examples (the lines for `jpy8` and `release-pay`), which the owner's answer of 2026-12-01 moved to this gate: ticket 32 does the re-read and this ticket records its result. The JPY8 agreement version and date print as `not recorded`, the Release Pay link is its home page, and the card guide caps stay at 4, 2 and 7 (rows P8 to P10), as ticket 20 built them.
- [ ] `vp run check` passes on `integrate/first-build` and again in a clean clone of the gate commit after a frozen install (rows V1 and V3).
- [ ] The tier 3 review by several reviewers reports no blocker (row V5). The range it reads starts at `ac50aef`, so that commit `d4d7953`, which had no review of its own at Gate 2, is read as well.
- [ ] The owner gave the word to deploy in the current conversation. The deploy script ran on the gate commit and ended with the deployed check passing. The demonstration address serves the gate commit, and `vp run check:deployed --commit <hash>` passes (row V6).
- [ ] `privacy-audit` is repeated against the live address after the deploy, and its result is recorded in row V8.
- [ ] The owner's hand passes are recorded, each as done or as not done with the reason: rows H1 to H11. They include one real print dialog pass with one cancel and a re-entry from that paper in a fresh browser (H7), a real phone (H3), 200 percent zoom (H4), and, in Safari and on the phone, leaving the site and coming back with Back to see Start with nothing kept (H5 and H6).
- [ ] The `DESIGN.md` Acceptance rows are recorded as rows D1 to D11, with the lab run's budgets in D11 and the rubric scorecard in rows Q1 to Q6.
- [ ] The drift report is written to `.scratch/first-build/drift-gate-3.md` and its result is recorded in row V4.
- [ ] The owner has signed off in the Sign-off line, with the date.
- [ ] The merge to `main`, the push and the tag happened only on the owner's word in the current conversation (row V13), after the check of tracked files in "Step 12".

**Carried from Gates 1 and 2**

- [ ] Each item in the Unverified table has an owner's answer in its last column: done at this gate, not done with the reason, or unverifiable and listed in the README's limits.
- [ ] Acceptance checks 4, 5 and 12, the rest of check 6 and the Gate 2 part of check 11, which ticket 25 moved here, each hold their evidence in rows AC4, AC5, AC12, AC6 and AC11.
- [ ] The field-entry count for Dana's agreed $37 sheet is written in row V9, from `artifacts/return-entry-count.txt`, against the ceiling of 40. The owner decides whether the count is acceptable, as the spec says.
- [ ] The owner has read the fixed words of every ticket in rows W1 to W14, including the words that tickets 14, 15 and 23 added, which Gate 2 carried here. Each row says read, or names the change. A change is committed and the gate starts again at step 1.
- [ ] The page count of each printed sheet is in rows P1 to P17 and none is above its cap.
- [ ] Every shrink from Scope control that was applied is listed in row V12, or the row says none.
- [ ] Every defect found at the gate is in the Defect log with its owning ticket, its fix commit and the step the gate restarted from.
- [ ] On Friday Dec 11 `vp run check:deployed --commit <gate hash>` is run once more and its result is added to row V14. If it fails, the gate is open again.

## Gate 3, in order

The owner starts the ticket by saying so in the working session. These steps run in order. A step that fails stops the gate there. The defect is fixed in the ticket that owns it, a new commit is made, and the gate starts again at step 1 on that commit. The gate commit is the commit that is `HEAD` when step 8 deploys. Results of steps 1 and 2 count only for the commit they ran on. Hashes below are the short form, from `git rev-parse --short HEAD`. Wherever a command here pipes to `tee`, run `set -o pipefail` first, so that the exit status is the command's own.

| Step | Who | What |
|---|---|---|
| 1 | Agent | Check that `git status --short` prints nothing, that `git branch --show-current` prints `integrate/first-build`, and that `lsof -nP -iTCP:4173 -iTCP:4174 -sTCP:LISTEN` prints nothing (the check serves `out/` on port 4173 and the second export on port 4174, and step 9 serves the lab on 4174; stop any other server on them first). Run `mkdir -p artifacts/gate-3`, then `vp run check 2>&1 \| tee artifacts/gate-3/check-<hash>.log`. The run must exit 0 and its last line must start `pass stamp written for <hash>` with no `(dirty)`. Write the counts and the commit into rows V1 and V2. Then count the pages of every PDF in rows P1 to P17 with the command in "Counting pages" and write them into the P rows |
| 2 | Agent | Run `cd "$(mktemp -d)"`, which makes a new empty folder outside the project, then `git clone --no-hardlinks /Users/infamouz88gmail.com/Desktop/NC-Capstone gate-3-clone`, then `cd gate-3-clone` and run `git checkout --detach <hash>`, `vp install --frozen-lockfile`, `vp exec playwright install chromium webkit` and `vp run check 2>&1 \| tee ../check-clone-<hash>.log` (the log sits beside the clone, so the clone stays clean). The clone holds tracked files only, so a check that leans on a local file fails here. Success is exit 0, a last line `pass stamp written for <hash>` and an empty `git status --short` in the clone afterwards. Copy `../check-clone-<hash>.log` to `artifacts/gate-3/` in the project. Row V3 holds the result. The clone is a temporary copy and never a place of work |
| 3 | Agent | Write the drift report to `.scratch/first-build/drift-gate-3.md`, as "The drift report" says. It is a local file and is not committed. Row V4 holds its counts |
| 4 | Agent and reviewers | The tier 3 review, as "The tier 3 review" says, on the range `ac50aef...<hash>`. Row V5 holds its result |
| 5 | Agent | Fix each blocker, and each concern the owner chooses to fix, under the ticket that owns it. A fix commit made after step 4 is read by one reviewer who wrote none of it, before step 8, and that review is recorded in its row of the Defect log. After any new commit, steps 1 and 2 run again on it. The reviewers of step 4 are not asked again unless the owner asks |
| 6 | Owner | Reads the fixed words in rows W1 to W14 on the gate commit, from the running build served with `vp run serve-out` and from the sections each row names. Any change is an edit by the owner or on the owner's word, committed, and the gate starts again at step 1. Wording is read before the deploy so that no change needs a second deploy |
| 7 | Owner | Gives the word to deploy, in the current conversation. The agent writes the owner's words into row V6 |
| 8 | Agent | Runs `vp run deploy:site 2>&1 \| tee artifacts/gate-3/deploy-<hash>.log`. The script refuses a dirty tree and any commit without a pass stamp for the current `out/`, runs `check-content` against the real date, uploads `out/` only, and runs the deployed check. It ends with the deployed check passing, and `artifacts/deploy-log.jsonl` gains a line for `<hash>` with the result `pass`. No flag, edit or second attempt is used to get past a refusal |
| 9 | Agent | Live checks, in this order: `vp run check:deployed --commit <hash>` to `artifacts/gate-3/check-deployed-<hash>.log`; the live `privacy-audit`, run as the section "The live `privacy-audit`" below says; the two document facts of row V7; and, once `lsof -nP -iTCP:4174 -sTCP:LISTEN` prints nothing, `vp run lab` on the sealed export at the same commit, which writes `artifacts/lab-run/lab-run-<hash>.json`. Rows V6 to V9 and D11 hold the results |
| 10 | Owner | The walk and the hand passes of rows H1 to H11, on the demonstration address, as "The owner's walk" says. The agent writes down what the owner reports, in the owner's words, with the date, the device and the browser |
| 11 | Agent, then owner | The agent fills the V, AC, H, D, Q, W, P and U rows and the README's limits, and makes one commit that changes only `README.md` and this ticket file. The owner reads the tables and signs off with a date |
| 12 | Owner's word, then agent | Run the check of tracked files below and show its empty output. On the owner's word, `git switch main`, `git merge --ff-only integrate/first-build`, `git tag -a first-build -m "First build, Gate 3"` and then, on the owner's word for each, `git push origin main` and `git push origin first-build`. If the fast-forward is refused, stop and ask the owner. Nothing is pushed or merged on an earlier word |
| 13 | Agent | On Friday Dec 11, run `vp run check:deployed --commit <gate hash>` once and add the result to row V14 |

**Tracked files check, step 12.** This prints nothing when no private path is tracked:

```sh
git ls-files | grep -E '^(\.agents/|docs/agents/|MyNewAgent/|\.claude/|\.codex/|artifacts/|\.scratch/|prompt-log\.md|PROGRESS\.md|GEMINI\.md|\.env|docs/product/(research-and-coverage|banking-and-balance-return|worksheet-review)\.md|docs/product/[^/]*\.json)' | grep -v -E '^(\.agents/LOCAL-RULES\.md|\.agents/rules/(product-invariants|authored-content)\.md|\.agents/skills/verify-app/(SKILL\.md|features/.*)|\.scratch/first-build/spec\.md|\.scratch/first-build/issues/[^/]*\.md)$'
```

**The live `privacy-audit`, step 9.** Ticket 31 defines the command. The suite reads its base address from one environment variable, `PRIVACY_AUDIT_URL`. The Playwright configuration accepts it only when it equals `siteUrl` in `app.config.ts`, and then starts no server. `vp run audit:live` sets it to `siteUrl` and runs `e2e/privacy-audit.spec.ts` in Chromium and in WebKit; it refuses a placeholder or malformed `siteUrl` (ticket 31, rows L1 to L7). The guard compares each request path with the files of `out/`, so the run is made from the clone of step 2, which holds `out/` built at the gate commit by that clone's check. If the clone is gone, make it again as step 2 says. After `set -o pipefail`, run in the clone `vp run audit:live 2>&1 | tee ../live-audit-<hash>.log`. Then copy `../live-audit-<hash>.log`, `artifacts/privacy-audit/live-chromium.json` and `artifacts/privacy-audit/live-webkit.json` of the clone into `artifacts/gate-3/` in the project. The suite is never run against the live address inside `vp run check`: `audit:live` is not a step of `check`. Inside `vp run check` the same suite runs against the built export with no variable set. The live run waits for the deploy of step 8 and for the deployed check of step 9 to pass.

**Counting pages.** From the project folder, with the PDF paths of rows P1 to P17 as arguments, each written with the prefix `artifacts/` (the table below gives them without it). It prints each path and its page count:

```sh
node -e "const fs=require('fs');for(const f of process.argv.slice(1)){const t=fs.readFileSync(f).toString('latin1');console.log(f,(t.match(/\/Type\s*\/Page[^s]/g)||[]).length)}" <paths>
```

Save the output as `artifacts/gate-3/page-counts-<hash>.txt`. At the last check, on `d4d7953`, this gave 10 for `artifacts/blank-print/blank-week-sheet.pdf` and 4 for each of the three PDFs under `artifacts/week-sheet/`.

## The suites the run must show

The run's output lists each unit file with its test count and each browser test by its title. A suite is shown when its file ran and every test in it passed, or was skipped or marked as an expected failure with its reason in the test title. This list is a floor: the unit step and both browser steps pass as a whole.

| Suite | Kind | File | Ticket |
|---|---|---|---|
| `forecast-fixtures`, `payment-methods`, `card-access`, `amount-input`, `return-values` | unit | `src/packages/domain/<name>.test.ts` | 03, 04, 05, 14, 05 in that order, and 16, 17, 19, 22, 23, 26 and 27 for `return-values` |
| `timing-request` | unit | `src/packages/domain/timing-request.test.ts` | 16 |
| `hardship` | unit | `src/packages/domain/hardship.test.ts` | 18 |
| `action-record` | unit | `src/packages/domain/action-record.test.ts` | 22 |
| `return-update` | unit | `src/packages/domain/return-update.test.ts` | 26 |
| `route-content`, `banned-phrases`, `card-evidence` | unit | `src/packages/content/<name>.test.ts` | 07, 08, 20 |
| `california-content`, `california-zips`, `county-view` | unit | `src/packages/content/<name>.test.ts` | 39 |
| `county-card` | unit | `src/packages/sheets/county-card.test.ts` | 40 |
| `recheck-california` | unit | `scripts/recheck-california.test.ts` | 41 |
| `leave-rules` | unit | `src/ui/shell/leave-rules.test.ts` | 10 |
| `content-status` | unit | `src/packages/content/content-status.test.ts` and `src/ui/screens/record/withdrawn-record.test.ts` | 29 |
| `continue-form` | unit | `src/ui/screens/continue/continue-form.test.ts` | 27 |
| `update-form` | unit | `src/ui/screens/update/update-form.test.ts` | 28 |
| `no-model-sdk`, `name-check`, `fallback-notice`, `lab-run-report` | unit | `scripts/<name>.test.ts` | 02, 07, 12 |
| `privacy-guard`, `start`, `food-entry-only`, `blank-print`, `fictional-example`, `guest-paths`, `review-fixes` | browser | `e2e/<name>.spec.ts` | 01 to 13, 25 |
| `food-california` | browser | `e2e/food-california.spec.ts` | 40 |
| `enter-balances`, `enter-costs`, `week-sheet` | browser | `e2e/<name>.spec.ts` | 14, 15, 23 |
| `timing-journey`, `card-bill-journey`, `card-guide`, `assistance-worksheet`, `record-what-happened` | browser | `e2e/<name>.spec.ts` | 17, 19, 20, 21, 22 |
| `experience-review` | browser | `e2e/experience-review.spec.ts` | 12 |
| `money-journey` | browser | `e2e/money-journey.spec.ts` | 24 |
| `paper-return`, `update-from-today` | browser | `e2e/<name>.spec.ts` | 27, 28 |
| `stale-and-withdrawn` | browser | `e2e/stale-and-withdrawn.spec.ts`, on `out/` and on the second export | 29 |
| `accessibility` | browser | `e2e/accessibility.spec.ts` | 30 |
| `privacy-audit` | browser | `e2e/privacy-audit.spec.ts`, against the built export inside `vp run check` | 31 |
| `hardship-branch`, `hardship-content`, `timing-request-sheet`, `hardship-request`, `card-guide`, `assistance-worksheet`, `worksheet-content`, `action-summaries`, `record-form` | unit | each file named in the Target files table of its ticket | 17, 19, 20, 21, 22 |
| `test-register`, `check-content`, `export-checks`, `seed-hygiene`, `audit-live-checks`, `recheck`, `register-dates`, `tokens`, `colour-use`, `a11y-coverage-checks`, `distinct-names` | unit | each file named in the Target files table of its ticket | 29, 31, 32, 30 |

Allowed skips and expected failures, and nothing else: the five expected failures of `privacy-guard` that ticket 34 lists: G9, G19 and G46 in WebKit only, and the two planted self-tests (`G29 fails the test in teardown when the body plants a violation` and `a test that calls neither check nor notApplicable fails in teardown`) in both engines, with their reasons in the file; the PDF rows in WebKit, which has no `page.pdf`; and the rows of `experience-review` that ticket 12 skips in WebKit with the reason in the title. Any other skip, or an expected failure beyond those five, is written into V2 with its reason and stops the gate until the owner has read it, because the README names only the three WebKit ones.

## The owner's walk

The owner does this on the demonstration address, after step 9. The address is in `app.config.ts` as `siteUrl`. Nothing here is typed from a real life: every value is made up.

The three core paths are the spec's. The first is Start to food help. The second is Start through money entry, a request and its answer to a printed week sheet. The third is paper back through Continue my work and Update from today. The figures are by day number, from the PRD.

**Path 1, Start to food help.** For California, once with a ZIP and once with a county chosen from the list, and for Somewhere else:

1. From Start press `Start food assistance`, then choose the place. For California, type a ZIP code (`94401`) or choose a county in `Choose my county instead`. Somewhere else is two actions with nothing typed. California is three presses and a ZIP, which the spec entry of 2026-12-03 asks the owner about (question 6).
2. Before any field, the offer of the blank assistance worksheet shows.
3. The checked date of each record reads a date on or after 2026-12-09, except a county that ticket 32's Part C leaves, which reads December 3 2026.
4. Somewhere else carries the entry-only label. A county card shows only what its own record holds, and a card built from a copy of the county's page says so (the read note). Every county has ways of its own; the card of a county that fell back to entry-only (the state's ways and the state's county list) is proved in unit tests only, as no shipped county is entry-only. The ZIP is on no card and on no sheet.
5. Press one official link. It opens in a new tab, and the first tab still shows the route. Each outside link has its own `Link not working?` line.

**Path 2, Dana typed by hand.** Open Start in a private window.

1. Press `Work on my money`. Set `Day 1: the day I counted this money` to 2026-12-01, so that every weekday and date reads as in the PRD's tables (Reading 8).
2. Type cash 140 and card 38, and choose access Available. Press `Add pay I expect`: day `Another date` 2026-12-15, amount `I don't know`, day I can use it `I don't know`, confirmed No.
3. Add four costs. Food: 6, every day from Day 1 through plan end, can be paid by cash or card. Bus: 4, every day from Day 1 through plan end, cash only. Contact: 15, one day, Day 1, cash or card. Family contribution: 60, one day, Day 5, cash only, kind `Household payment I choose to make`.
4. Press `Review my money picture`. Read: Day 7 end $33, end of Day 14 `−$37 short`, first short day Day 11, Fri Dec 11 at `−$7 short`. Food and Contact are listed as payment method unresolved.
5. From the money picture press `Prepare a request for Family contribution`. Choose `A family member` and `Pay part now and the rest on a later day`. Type `23` in `Part I can pay on the original day`, choose `A date after the plan ends` in `Day I can pay the rest` and fill `Date I can pay` with `2026-12-15`. Press `Print my request`, then `Print this sheet`, cancel the print dialog if one opens, and press the browser Back. Choose `I asked and have no answer yet`, press `Save without printing`, then `Back to my money picture`. Read: the request tag `[PENDING]`, Day 7 end $33, end of Day 14 `−$37 short`, first short day Day 11, and nothing owed later. Press `Open my request for Family contribution`, choose `They agreed to what I asked`, press `Save without printing`, then `Back to my money picture`. Read: Day 7 end $70, `Money left at the end of Day 14, Mon Dec 14` $0, `No short day in this plan for the costs listed.`, `Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.`, the tag `[AGREED IN FULL]` and the zero-buffer line. Nothing reads the $0 as safe or the deferral as a saving.
6. Press `My week sheet`. The list holds nine boxes, in the order of ticket 20's table without `Action summaries`. `Requests and their terms` sits after `First gap and payment restrictions`. It is ticked at first, with the five default boxes, so six are ticked. `Facts for an official application (money on hand, not income)`, `Questions about getting my card balance back` and `Questions about bank accounts` are not. Press `Preview and print`. Read the preview against the screen: the section `Requests` and line 13 of the return block, which is the request. Then do the print of row H7.

**Path 3, paper back.** Open the address in a fresh browser: a private window of a different browser, so nothing is shared with path 2.

1. Press `Continue my work` and type the values from the paper of path 2, line by line as printed, and the boxes of the request block for line 13. Nothing is parsed from the copied text. Day 1 shows as locked.
2. Read the rebuilt end figure and first short day beside the compare prompt. They equal the Check line printed on the sheet: end of plan $0 and no short day.
3. From the money picture press `Update from today`. Choose the day `Day 7, Mon Dec 7`. Type cash 32 and card 38, and choose Available. For `Contact, $15, due Day 1, Tue Dec 1` choose `Paid`. For `Family contribution, $23, due Day 5, Sat Dec 5` choose `Paid` (it has no `Take it off my list`, because it is part of a request). Under `Which of today's costs are paid?` tick `Food, $6` and `Bus, $4`. Leave `No, keep my plan ending Day 14, Mon Dec 14` chosen. Press `Update my money picture`. Read: `Counted on Day 7, Mon Dec 7`, `Usable total` $70, Day 14 end $0, the plan end still Day 14, no short day, and no cost charged twice.
4. Press `Update from today` again. Choose `Day 7, Mon Dec 7` again. The screen asks before it replaces the count of the same day: tick the box `Replace my count from Day 7, Mon Dec 7 with these numbers`. Type cash 36 and card 38 and choose Available. Tick `Food, $6` and leave `Bus, $4` unticked. Press `Update my money picture`. Read: only the $4 bus is subtracted, Day 7 end is $70, and Day 14 end is $0.

If a button or a label in this text differs from the build, the owner uses the build's name, and the agent writes the difference into the Defect log as a note and not as a defect.

## The drift report

The agent writes `.scratch/first-build/drift-gate-3.md` at step 3. It compares the code and the tickets with the spec. It holds these sections, each a table with the columns Item, What the text says, What the code does, Verdict. The verdict is one of: matches; departs and is recorded in the named ticket's Comments; departs and is not recorded.

1. **Frozen contracts.** For each of `app.config.ts`, `src/packages/domain/types.ts`, the ticket 03 functions, `src/packages/domain/return-values.ts` and `src/packages/sheets/types.ts`, run `git diff 8e66e08 <hash> -- <file>` and list every removed or changed line. Every one must be an addition. A changed line is an addition when it only gives a function an extra parameter with a default or an extra optional field, or moves a body into a function that the old function now returns without change; tickets 16, 22 and 27 do this in `return-values.ts` (`costLines`, `toReturnValues`, `fromReturnValues`), and the earlier suites pass with no expected value edited. A rename, a removal or a change of meaning is a departure that stops the gate and asks the owner. The screen list in `src/ui/shell/screen-ids.ts` is compared with the screens that tickets 06, 09, 10 and 14 to 28 name.
2. **Open Points.** One row for each row of the spec's Open Points table: the reading used, and the file or test that holds it.
3. **The owner's decisions of 2026-12-01.** One row for each row of the table below.
4. **Tickets.** One row for each ticket from 01 to 34: every file its Target files table names exists or was removed with a note; every departure in its Comments is accurate; every exported name, command, rejection kind, screen id and fixed string that the ticket writes is the one in the code, or the departure is recorded. Where a ticket's text and the code differ and no Comment says so, the verdict is "departs and is not recorded".
5. **Page caps and counts.** Each cap in rows P1 to P17 against the count in the gate run.

The report ends with four numbers: items checked, matches, departures recorded, departures not recorded. Each unrecorded departure is fixed in the code or recorded in the owning ticket's Comments by the owner's word, and then the report is rerun. Row V4 holds the numbers and ends with zero unrecorded.

| # | Decision of 2026-12-01 | Ticket | The check the report makes |
|---|---|---|---|
| N1 | Day 1 starts as the device's date and can be changed until the first print | 14, 23 | The `enter` field defaults to the device date. A print locks it |
| N2 | Nothing is saved to the session until Review is pressed. Unreviewed typing survives Back and Forward, is dropped when the document is left, and the leave-page prompt does not cover it | 14 | `leave-rules` unit rows and `enter-balances` |
| N3 | A typed date uses the browser's own date input | 14 | `DateField` renders the browser's date input |
| N4 | More than one withdrawal can be listed. Each withdrawal's transfer line shows that withdrawal alone | 14 | `transfer.test.ts` |
| N5 | A new cost starts as kind Everyday, and the way it can be paid has to be chosen | 15 | `entry-form.test.ts` rows for a new cost |
| N6 | The day-by-day table on paper prints the combined figure only | 23 | `week-sheet.test.ts` |
| N7 | Every print of a filled week sheet fixes the plan dates, a cancelled print and a browser-menu print included | 23 | `lock-on-print.ts` and the `review-fixes` rows |
| N8 | The check line and source versions are rows of the sheet and are not typed back in | 23, 27 | `return-values.test.ts`, and the Continue screen has no field for either |
| N9 | Requests and action records join the return values | 16 to 19, 22 | `return-values.test.ts` rows for each |
| N10 | The print-or-copy line before an outside link shows whenever the session has a plan and balances | 23 | Every screen with an outside link, with and without a session |
| N11 | A past one-time cost marked "still owed" at an update counts on the day of the new snapshot unless the person gives another day | 26, 28 | `return-update` and `update-from-today` |
| N12 | "Drop" is not offered for a past deferred installment: paid or still owed only | 26, 28 | The same |
| N13 | An update dated after the plan end, or before the previous snapshot, is rejected. After the plan end the screen offers extending to 21 days or starting a new plan | 26, 28 | The same |
| N14 | `privacy-audit` runs against the built export in ticket 31 and again against the live address at Gate 3 | 31, 35 | Row V8 |
| N15 | The withdrawn-route browser case uses a second export built with a test register into a folder other than `out/`, so the deploy script cannot upload it | 29 | `check-export` fails on the test-register marker in `out/`, and the live document has none (row V7) |
| N16 | When a plan shortens, a cost day that leaves the plan is cleared and asked again | 15 | `entry-form.test.ts` |
| N17 | The static bans are a tripwire for plain use, not a proof | 02 | The README and `docs/stack.md` say so, and the reviewers treat a string-built property name under `src/` as a blocker |

## The tier 3 review

The review is by several reviewers who built none of the code they read, at step 4, on the range `ac50aef...<hash>`. That range is the whole of phase 3 and also the diff of `d4d7953`. Each reviewer starts from a brief that lists this ticket, the spec, the range, `.agents/rules/product-invariants.md`, `.agents/rules/authored-content.md`, `CONTEXT.md` and `DESIGN.md`, and the tickets of the lens. Five reviewers read one lens each. Each finding is then checked by a second reader who tries to show it wrong. No repository text goes to another vendor's command line without the owner's word in the current conversation (Reading 2).

| Lens | Reads | Looks for, among other things |
|---|---|---|
| L1 Money | Tickets 16, 18, 26, 03 to 05; `apply`, `forecast`, `toForecastInput`, `formatMoney` | Any figure that differs from the PRD tables. A partial figure without its line. An unknown read as zero. A float. A cost with a request or a hardship request that can still be changed or removed. An unpaid past one-time cost dropped without being asked. A saved withdrawal on the as-of day of a replaced count that is not asked. A withdrawal that keeps counting after the card line becomes No card, Not available or I don't know |
| L2 Paper | Tickets 09, 17, 19 to 23, 27, 28; the sheets, the return values, the print rules | A sheet that does not match its preview. A page cap passed. A strip or footer missing from a page. A row split across pages. Return values that do not round-trip. The check line against the rebuilt figure, including a daily cost with an unknown amount and a prepaid day that prints two lines with one label. A session rebuilt from paper that does not start with Day 1 locked. A week sheet whose footer or `Source versions` row lists the record `timing-request`, which prints on the timing request sheet only, or a timing request sheet whose footer omits it. Copy-by-hand text that is parsed back instead of re-entered field by field |
| L3 Privacy | Tickets 01, 02, 29, 31; the scripts, the policy file, the lint bans, `e2e/privacy-guard.ts` and its seeds, `package.json` | Entered text in an address, request, `history.state`, title, console message, error message or storage. A string-built property name under `src/`. A dependency beyond `react` and `react-dom`. An outside link not made by the link component, or a link object that did not come from the register. Anything in the second export that can reach `out/`. A private path tracked in git. `audit:live` as a step of `check`, or a value of `PRIVACY_AUDIT_URL` other than `siteUrl` accepted |
| L4 Words and access | Every fixed string in rows W1 to W14; tickets 06, 30; the shared parts | A promise, an eligibility claim, a fee, deadline, channel, office or phone no source states. "Submitted" read as accepted, a deferral as savings, a zero buffer as safe, a lower minimum as forgiveness. A control without a distinct accessible name, or with a name that repeats on a screen with nothing to tell the controls apart. An error that sits away from its field. A radio group whose error is not reachable. A focus move missing after a control unmounts |
| L5 The build in a browser | The sealed export at 360px and 1280px, and the second export, on the three core paths and the states in ticket 30's table | A path that cannot be finished. A screen state with no way back. A visible defect or an unbalanced layout that no test measures. Anything the suites assert but a person cannot do |

A blocker is a wrong figure, a partial figure shown as complete, entered data that leaves the page or is kept, a broken invariant, a promise or an eligibility claim in wording, a change of meaning in a frozen contract, or a path of the three core paths that cannot be finished. A concern is anything else that a person can meet. A nit is cosmetic. The review reports no blocker when every blocker found has been fixed in a commit that is itself reviewed (step 5), or has been shown wrong by the second reader. Concerns are fixed when the owner says so, and the rest are listed in row V5 and, if they limit a person, in the README's limits.

## The README's limits

Ticket 33 wrote the README. This ticket may change the README only by adding bullets under `### Not verified`, and changes nothing else. It deletes no bullet, including the one on real devices: a limit is removed only by a later ticket whose evidence closes it, with the owner's word. It states no hand pass as done. The bullets to add are fixed here:

- If any of rows H1 to H8 is not done, add one bullet: `Hand checks not run before the deadline: <list>. Each stays unverified.` The list holds the phrases below, in this order, separated by commas, for each row that was not done: `keyboard only` (H1), `VoiceOver in Safari` (H2), `a real phone` (H3), `200 percent zoom` (H4), `leaving and returning in Safari` (H5), `leaving and returning on a phone` (H6), `a sheet on real paper and its numbers typed back in` (H7), `the assistance worksheet paper walkthrough` (H8).
- Always add this bullet: `Five withdrawn states are checked in unit tests only and not in any browser: a withdrawn food screen, a withdrawn county card, a withdrawn bank screen, a withdrawn request wording and a saved action record that names a withdrawn route.`
- Always add this bullet: `California county records are checked by hand every 30 days. The first cycle is due by 2027-01-02. A record not re-read by then shows a warning and its official source in place of its steps.`
- If row H7 records that no sheet reached real paper, the bullet that begins `Printing on library equipment` already covers it, and nothing is added for it.
- If any source in ticket 32's tables is not confirmed at the end of 2026-12-10, add one bullet: `Official sources not confirmed: <the record ids, separated by commas>.`

The README says nothing about which hand checks were done. It points here. Each added bullet ends with a full stop and holds no date, hash, count or figure other than the ones above.

## What is not checked at Gate 3

These are settled here so that nobody looks for them. Each is recorded as unverified, and each that the README can state is in the README's limits.

- Firefox. It is on the supported list and is never run by a test or a hand pass.
- Screen readers other than VoiceOver in Safari.
- Physical paper, when the owner has no printer. The row says so, and paper is unverified.
- Browser extensions, and browser features that read the page, such as translation, reading mode and spelling services.
- Whether official services work without a phone or an account, and whether an agency accepts anything. A phone-free real process.
- Real issuer terms, and whether a person's own card matches an example.
- Printing on library equipment.
- Link rot after release. A link cannot be tested from the page. Ticket 32's hand check is a look on one day.
- Reader comprehension and trust. No trial with intended users is part of this build.
- Host logs beyond the manual look of row H10, and browser session restore on a shared machine.
- A phone discarding the background tab while the person is on an official site, beyond the one pass of row H3.
- The withdrawn food screen, a withdrawn county card, the withdrawn bank screen, the withdrawn request wording for a family member and a saved record that names a withdrawn route, in a browser (row E5).
- Safari's and a phone's back/forward cache, outside rows H5 and H6.

## Evidence

The agent fills in the Evidence and Result columns at the gate. A row is never left empty: it holds evidence, or "not verified" with the reason. A result is one of: pass; fail; not verified. A row that rests on a hand pass and on a test reads "automated pass; hand pass not done" when only the test ran.

### Gate rows

| Row | What it shows | Where the evidence comes from | Evidence | Result |
|---|---|---|---|---|
| V1 | `vp run check` passes at the gate commit on `integrate/first-build`. Tickets 01 to 34 are done. Shrinks applied | The command's output in `artifacts/gate-3/check-<hash>.log`, `git rev-parse --short HEAD`, the number of unit tests and files, the browser tests passed in Chromium and in WebKit, the first-load size from `check-export`, and each ticket's status. Tickets that are `resolved`, each with its shrink and the comment that names the ticket that took its work, or the words "none" | | |
| V2 | The suites of "The suites the run must show" ran and passed | The unit counts for each file, and the browser test counts for each suite in each browser, with every skip and expected failure and its reason | | |
| V3 | `vp run check` passes in a clean clone of the gate commit after a frozen install | The clone's log, its last line, and its empty `git status --short` | | |
| V4 | The drift report | `.scratch/first-build/drift-gate-3.md`: items checked, matches, departures recorded, departures not recorded (zero) | | |
| V5 | The tier 3 review found no blocker | The five lens reports and the second readers' answers: each finding, its severity, its fix commit or its disposition, and the review of each fix commit | | |
| V6 | The demonstration address serves the gate commit | The owner's words giving the word to deploy, `artifacts/gate-3/deploy-<hash>.log`, the line in `artifacts/deploy-log.jsonl`, and `artifacts/gate-3/check-deployed-<hash>.log`: the policy on the document, on both assets and on a missing path, no cookie, and `build-commit` equal to the hash | | |
| V7 | The live document carries what it should and nothing it should not | `curl -s https://first-week-home.vercel.app` (the `siteUrl` of `app.config.ts`) holds the line `demonstration build, fictional examples, not yet reviewed for public use`, the no-index tag and the `build-commit` meta with the gate hash, and holds no `test-register` meta | | |
| V8 | `privacy-audit` against the live address | `artifacts/gate-3/live-audit-<hash>.log` and the two files `live-chromium.json` and `live-webkit.json` under `artifacts/gate-3/`: every test passed in both browsers, every other host aborted and the eight model domains blocked, no seed found in any form in any request, address, `history.state`, storage or console message. Each file's commit, screen list and request count are written here | | |
| V9 | Field entries for Dana's agreed $37 sheet | `artifacts/return-entry-count.txt` at the gate commit, against the ceiling of 40. Ticket 27 expects 32 for the Day 7 sheet that `paper-return` row E1 types. The re-entry of path 3 is of the Day 1 sheet of path 2, so its hand count is information and is not this count. The count of Dana's original sheet at first entry was 27 at Gate 2. The owner's answer on whether the count is acceptable | | |
| V10 | The owner has confirmed each official source | Ticket 32's Table 1 and Table 2 and its sign-off date: every address opened or listed as not reached, every record confirmed, corrected or withdrawn, every `checked` on or after 2026-12-09. The lines for `jpy8` and `release-pay` as the owner's source check of both card examples. The record `timing-request` has no outside address, so it has no line in Table 1 and the owner confirms its wording and its authored source line in Table 2. The earliest `checked` date, and the first day it is stale, which is 31 days later | | |
| V11 | The registered content is current on gate day | `node scripts/check-content.ts` passes with the real date. It ran inside the deploy script at step 8 and is run once more by hand | | |
| V12 | Shrinks applied | The Scope control rows for Sun Dec 6, Mon Dec 7 and Wed Dec 9, each as applied or not applied, and what was left out. The Dec 8 feature freeze: every commit after 6 pm on Tue Dec 8 is a ticket 31 to 35 commit or a fix for a failing acceptance check, listed by hash | | |
| V13 | Merge, push, tag | The owner's words, the output of the tracked-files check (empty), `git rev-parse --short main`, and the tag `first-build` | | |
| V14 | The deadline-day check | On Fri Dec 11, `vp run check:deployed --commit <gate hash>` and its result | | |
| V15 | Commits after the deploy | `git diff --name-only <gate hash>..HEAD` lists only `README.md` and files under `.scratch/first-build/issues/` | | |

### Acceptance checks

The figures are the PRD's, written in "The figures" below. Each row names the suites that must have passed on the gate commit. The agent writes the counts and the commit into the Evidence cell. A row of ticket 34's `acceptance` table with the result `pass, part for 35` reads `pass` here only when the owner's part named in its last column is recorded in the rows of this ticket. Otherwise it reads `automated pass; hand pass not done`.

| Row | What it shows | Where the evidence comes from | Evidence | Result |
|---|---|---|---|---|
| AC1 | Every core function works with no account, storage, model SDK or AI credential, and blocking model domains removes none | `privacy-guard` and its seeded journey, `privacy-audit` on the sealed export with the eight model domains blocked, `no-model-sdk`, and the live run of row V8 | | |
| AC2 | Online and paper assistance with no money entry, phone or family request. The California channels and each county's ways match their sources. Other places show entry-only scope. A handoff keeps the work, sends no entered data or referrer and files nothing | `food-entry-only`, `food-california`, `guest-paths` (G1 to G4, the link opened from loaded work), `route-content`, `california-content`, `county-view`, `assistance-worksheet` for the offer on each of the two places, and ticket 32's tables for the sources | | |
| AC3 | Every Dana figure, the withdrawal and the pre-withdrawal case | `forecast-fixtures`, `payment-methods`, `card-access`, `fictional-example`, `enter-costs` row C1 from typed input, and `money-journey` | | |
| AC4 | Family full agreement, partial agreement, refusal and no answer, with no obligation deleted. A deferral is never a saving and a zero buffer is never safe. Court-ordered and uncertain items cannot enter a request. A person with no family support reaches food and hardship help directly | `timing-request` (the split rows and the full-move rows), `timing-journey` rows J1 to J5 and the court-ordered row J11, `card-bill-journey`, `guest-paths` G1, `banned-phrases`, and `money-journey` | | |
| AC5 | Renee, the eight statuses, a Day 15 start that leaves Day 9 unchanged, a reported fee added once, an unknown fee or later minimum that stays partial, the guard rejections, and a bank-required or unknown route that stays unresolved with positive totals | `hardship` (including the row for a Day 15 start), `payment-methods`, `card-bill-journey` with both Renee rows, the case for `otherBill` and the case for a card minimum not from the original issuer, and `money-journey` | | |
| AC6 | The enter-costs part was evidenced at Gate 2. This gate records the rest: an online attempt apart from a reported submission, submission with no receipt and an unknown date, independent facts, aid that never becomes cash | The `enter-costs` part (a changed future food cost moves the projection once) was evidenced at Gate 2 in ticket 25, row "AC6, changed future food cost". This gate records the rest: the `action-record` unit tests and the `record-what-happened` browser case of ticket 22. | | |
| AC7 | Dana's Day 7 return and the mid-day case | `return-update` and `update-from-today`, with the same two cases in the browser, and the hand pass of path 3 in row H9 | | |
| AC8 | Filled and blank sheets preview and print. A fresh browser rebuilds the remaining forecast from the printed values. Dana's Day 7 return keeps Day 14 as the end. Renee's pending and effective status are told apart on paper and on re-entry. No file or stored record is needed | `return-values` (the round trips), `blank-print`, `week-sheet`, `paper-return` (confirmed and pending cases, in a new browser context), `money-journey`, and the hand print and re-entry of row H7 | | |
| AC9 | No entered work leaves the frontend or becomes persistent. A reload loses work as explained. Clearing claims no erasure of outside copies | `privacy-guard` (the seeded journey and the reload check), `privacy-audit` (the reload and the clear rows), `fictional-example` (the clear check), `leave-rules`, and the live run of row V8 | | |
| AC10 | Cancelled print, broken links, stale checks and conflicting fees keep the work and give a fallback. A same-state or same-brand mismatch cannot select fees. Content past 30 days warns, and a withdrawn route is closed to new use. Keyboard, screen reader, zoom, narrow screen and black-and-white print work | `content-status`, `card-evidence`, the stale request wording in a browser (`request/stale` in `accessibility`, and ticket 29's row D10; its withdrawn state is proved at the unit seam only, row E5), `blank-print` and `week-sheet` (the cancelled print), `stale-and-withdrawn`, `accessibility`, and rows H1 to H4 and H7 | | |
| AC11 | With $0 cash, $50 unavailable card funds and a pending $50 check, usable is $0. A new $50 cash and $0 card count $50 once. Unknown access makes a partial result and paper re-entry keeps the flag. The banking guide makes no approval promise and opens, cancels or transfers nothing. JPY8's before-use and cancellation conditions, and Release Pay's request channels, match their agreements | `card-access`, `record-what-happened` rows K4 and K5 and `update-from-today` row V5 (the `$0` and `$50` sequence), `card-guide`, `paper-return` (the access flag), and ticket 32's Table 2 for the two agreements | | |
| AC12 | The blank assistance worksheet opens with no typing, from the entry-only route as well. The distinct states, dates and ways are on the sheet. A county carries only the proof-return detail its own record holds | `assistance-worksheet`, `route-content`, and the paper walkthrough of row H8 | | |

### The figures

All figures are the PRD's, with the arithmetic where the PRD does not show it. Dana starts with $140 cash and $38 card, $178 together. Food is $6 a day and Bus is $4 a day, so $10 a day for 14 days. Contact is $15 on Day 1 and the family contribution is $60 on Day 5. Costs total $215 (140 + 15 + 60). Renee starts with $150 cash and no card, $10 a day, and a $40 minimum on Day 9.

| Row | Case | Figures | Working |
|---|---|---|---|
| F1 | Dana original, refusal or no answer | Day 7 end $33. Day 14 end −$37. First short day Day 11 at −$7. No deferred amount | Day 7: 178 − 70 − 15 − 60 = 33. Day 10: 178 − 100 − 75 = 3. Day 11: 178 − 110 − 75 = −7. Day 14: 178 − 215 = −37 |
| F2 | Dana agreed $20 deferral | Day 5 payment $40. Day 7 end $53. Day 14 end −$17. First short day Day 13 at −$7. $20 due Day 15 | Day 7: 33 + 20 = 53. Day 12: 178 − 120 − 15 − 40 = 3. Day 13: 178 − 130 − 55 = −7. Day 14: −37 + 20 = −17 |
| F3 | Dana agreed $37 deferral | Day 5 payment $23. Day 7 end $70. Day 14 end $0. No short day before Day 15. $37 due Day 15 and a zero buffer | Day 7: 33 + 37 = 70. Day 13: 178 − 130 − 15 − 23 = 10. Day 14: −37 + 37 = 0 |
| F4 | Dana agreed $37, pay usable Day 22 | Day 15 at −$47. Day 21 at −$107 | Day 15: 0 − 10 − 37 = −47. Day 21: −47 − 60 = −107, which is $70 of Days 15 to 21 plus the $37 |
| F5 | Withdrawal | $100 and a $2 fee turn $40 cash and $140 card into $140 cash and $38 card. Only $2 is lost. A snapshot after the withdrawal applies no further $102 | Cash 40 + 100 = 140. Card 140 − 102 = 38. Together 180 → 178 |
| F6 | Dana before the withdrawal, food and contact on card, no fees | A cash shortfall of −$40 on Day 5 with $95 on card | Cash: 40 − 5 × 4 − 60 = −40. Card: 140 − 5 × 6 − 15 = 95 |
| F7 | Renee original, pending, offered, accepted, refused or no answer | Day 9 end $20. Day 11 $0. Day 13 −$20. Day 14 −$30. First short day Day 12 at −$10 | Day 9: 150 − 90 − 40 = 20. Day 11: 150 − 110 − 40 = 0. Day 14: 150 − 140 − 40 = −30 |
| F8 | Renee, issuer-confirmed $15 payment effective for Day 9 | Day 9 end $45. Day 13 end $5. Day 14 end −$5. First short day Day 14 at −$5 | Day 9: 150 − 90 − 15 = 45. Day 13: 150 − 130 − 15 = 5. Day 14: −5 |
| F9 | Renee, a change that starts Day 15 | Day 9 end stays $20 and Day 14 end stays −$30 | The terms match no occurrence inside the plan |
| F10 | Renee return, Day 9 end $45, Day 9 minimum paid | Days 10 to 14 subtract $50 and reach −$5. Neither Day 9 minimum is charged again | 45 − 5 × 10 = −5 |
| F11 | Dana agreed $37, Day 7 end $70 | Days 8 to 14 cost $70 and reach $0. Day 14 stays the end | 70 − 7 × 10 = 0. The plan is 14 days unless the person confirms 21 |
| F12 | Dana mid-day Day 7, $74, food paid and bus unpaid | Only the $4 bus is subtracted, so Day 7 ends at $70 and Day 14 at $0 | 74 − 4 = 70. Cash 36 and card 38 are $74 |
| F13 | $0 cash, $50 card not available, a pending $50 check | Usable total $0. Receiving an unusable check changes nothing | 0 + 0 |
| F14 | Then a new snapshot of $50 cash and $0 card | Usable total $50, counted once | 50 + 0 |
| F15 | Field entries | Dana original at first entry: 27 at Gate 2. Dana agreed $37 re-entry: 32 expected, ceiling 40 | The count in `artifacts/return-entry-count.txt` is read as written |

### Hand passes

Each pass is recorded as done, or as not done with the reason. A pass that was not done is never recorded as a pass. A sitting that covers two passes, such as keyboard and VoiceOver in Safari, records both rows with the same date. The record gives the date, the device or computer, and the browser with its version.

| Row | Pass | What the owner does | Evidence | Result |
|---|---|---|---|---|
| H1 | Keyboard only | Paths 1, 2 and 3 of "The owner's walk" with no pointer, in the browser the owner uses. A focus ring shows at every stop, a screen change moves focus to the new heading, and no step needs a pointer | | |
| H2 | VoiceOver in Safari | The three paths. In Safari, "Press Tab to highlight each item on a webpage" is turned on for the keyboard. Also record: (a) whether controls that share a name, such as `Amount in dollars`, `I don't know`, `Change New cost` and `Remove New cost`, can be told apart by what VoiceOver reads; (b) whether VoiceOver reads the error when focus lands on a radio in a group with an error; (c) whether the result and error lines are announced | | |
| H3 | A real phone | The three paths, with the phone's model and browser. Also: from the money picture with work in it, press an outside link, stay on the official page for 2 minutes, return to the tab, and record whether the work is still there | | |
| H4 | 200 percent zoom | The three paths at 200 percent browser zoom, in the same browser as H1. Nothing is clipped or scrolls sideways, and every control can be pressed | | |
| H5 | Leave and come back, Safari on a computer | Load Dana's example, leave the site in the same tab by typing another address, and press Back. Start shows with nothing kept: the strip does not read FICTIONAL and Start has no `Back to my money picture` | | |
| H6 | Leave and come back, a phone | The same as H5 on the phone | | |
| H7 | One real print dialog pass, one cancel, and a re-entry from that paper | At the end of path 2, press `Print this sheet`, cancel in the print dialog, and check that the preview and the work are still there and the line `If nothing printed, copy the boxed lines by hand. Your work is still here.` shows. Press it again and print on paper. If there is no printer, print to PDF and record paper as unverified. On the paper check that every page has the strip and the footer with the site address and the line `Self-prepared and user-reported`, that no row is split across pages, and that the page count is within 5, the cap of row P6 (Dana's sheet with the requests section ticked). Then do path 3 from that paper in a fresh browser. Record the minutes it took and whether every printed number could be read | | |
| H8 | The assistance worksheet on paper (check 12) | The seven steps of the walkthrough below, on a printed copy opened from the demonstration address. Ticket 34's walkthrough table may hold an earlier pass on the local export. It is listed in this row's evidence as an earlier pass and is not counted as H8 | | |
| H9 | The walk of the three paths on the demonstration address | Paths 1, 2 and 3 at desktop width and again at 360px width. Record anything that looks wrong or unbalanced. This is also the rendered review of the build | | |
| H10 | The hosting request log | After the live audit, open the hosting dashboard's request log for the window of the audit and the walk, if it shows one. Record whether any path other than `/`, the two asset paths, the favicon path and the missing path of the deployed check appears, and whether any query string appears. If the dashboard shows no request log, record "not available" | | |
| H11 | Renee's two sheets (optional) | Type Renee, prepare a hardship request, print the sheet with the request pending, then record the confirmed $15 payment for Day 9 only and print again. Read the two sheets side by side: the status reads differently, and the figures are F7 and F8 | | |

**The paper walkthrough for row H8.** The owner prints the blank assistance worksheet from Start through `Start food assistance`, for each of the two places, California (once with no county chosen and once with a county chosen) and Somewhere else, with nothing typed. The case is made up: a person who applied, has a notice asking for a paystub and a photo identification copy, has no job and no wages, and has no phone of their own.

1. Fill in the dates: make up a filing date, write `not known` for the notice date, and copy a made-up proof due date.
2. On the item rows write the paystub as: have it no, handed in no, need help yes, receipt held no, agency accepted not known. Write the identification copy as: have it yes, handed in yes, need help no, receipt held yes, agency accepted not known.
3. Tick the question about which evidence applies when no paystub exists, and the two phone questions. Write a made-up answer.
4. Tick `Interview requested`. Then tick another box and see that the three interview boxes can be told apart.
5. In the table of ways write `no` for upload, fax and mail and `not known` for another visit, tick `Access unresolved`, and write what stands in the way.
6. Write a next check date of your own choice and see that it sits apart from the proof due date.
7. Record: whether every fact had its own box, whether any line was too small to write on, whether any wording read as a promise or as a claim that the agency accepted anything, whether the sheet printed on 4 pages or fewer with nothing split, and how long it took.

### The `DESIGN.md` Acceptance rows

The rows are in the order of the table in `DESIGN.md`, numbered D1 to D11. Gate 1 numbered its ten rows from the food row, so its D1 is this D2.

| Row | Intended outcome | Evidence at Gate 3 | Evidence | Result |
|---|---|---|---|---|
| D1 | A first-time visitor gets from Start to a dated first gap and a printable sheet with no account | `money-journey` at 360px and at desktop width, `enter-costs` C1 and `week-sheet` K2, and path 2 of row H9 | | |
| D2 | Food help is two actions from Start with no money entered | `guest-paths` G1, and path 1 of row H9 | | |
| D3 | Screen and paper agree | The sheet tests on both fixtures (`week-sheet.test.ts` and the `week-sheet` suite), the PDF of each sheet in rows P1 to P17, and the hand print of row H7. Physical paper is unverified when no printer was used | | |
| D4 | A partial figure is never shown as complete | Unit tests for each unknown (`payment-methods`, `card-access`, `hardship`, `return-update`), and the browser checks that the "does not include" line shows: `enter-costs` C3, `week-sheet` K7, `update-from-today` and `paper-return` | | |
| D5 | Usable on a narrow phone | The accessibility fixture's 320px check in every suite, and row H3 | | |
| D6 | Usable at 200 percent text size | The fixture's reflow check, and row H4 | | |
| D7 | Usable by keyboard | The automated keyboard-only journey of the three core paths in `accessibility`, which ticket 30 records, and row H1 | | |
| D8 | Usable with a screen reader | Row H2. Other screen readers are not tested | | |
| D9 | Contrast holds | `src/ui/styles/tokens.test.ts`, the axe scan in every suite, and `accessibility` | | |
| D10 | Black-and-white paper is complete | The print-media row of `accessibility`, `blank-print` row P5, and the hand print of row H7 | | |
| D11 | Budgets are met | The lab report `artifacts/lab-run/lab-run-<hash>.json` at the gate commit. First load at most 200,000 bytes gzip with no font or image request. Largest contentful paint under 2.5 s, interaction to next paint under 200 ms, and cumulative layout shift under 0.1, each the worst of five runs. The device and the network are recorded beside the result: Playwright's `Pixel 5` profile, the processor slowed 4 times, 1.6 Mbps down, 750 Kbps up and 150 ms of delay, on the host the report names. A report from another commit is not evidence | | |

### The rubric scorecard

At this gate the running build is scored on the six-criterion design rubric that `DESIGN.md` Acceptance names. One reviewer who built none of the build scores it, from the build at the demonstration address at the gate commit, at 360px and at 1280px. Each score is a whole number and carries the evidence it rests on: the screen id, the viewport and the capture file under `artifacts/gate-3/rubric/`, named `<row id in lower case>-<screen id>-<360 or 1280>.png`, such as `q1-picture-360.png`. A score with no cited evidence is not recorded.

| Row | Criterion | Target | Score | Evidence cited |
|---|---|---|---|---|
| Q1 | Organizing idea | 9 or above | | |
| Q2 | Typographic voice | Held lower on purpose: the build uses system type | | |
| Q3 | Motion | Held lower on purpose: nothing moves | | |
| Q4 | Specificity | 9 or above | | |
| Q5 | Content and craft | 9 or above | | |
| Q6 | Legibility and task | 9 or above | | |

The rubric's overall threshold is not claimed. Accessibility and performance are separate pass-or-fail gates and are rows D5 to D11. A target criterion that scores below 9 is recorded as it stands. Because of the feature freeze no polish lands to raise it, and the owner reads it at sign-off.

### Fixed words the owner reads

The owner reads each row at step 6, on the gate commit, and the row says read or names the change. Every string is read against the authored-content rules: it promises nothing, invents no fee, deadline, channel, office or phone, and states no eligibility. The drift report (section 4) confirms that the code holds the strings the ticket wrote.

| Row | Ticket | What is read | Read, or the change |
|---|---|---|---|
| W1 | 14 | The field labels, the error messages and the word maps of the entry screen, in its `Words` and `Screen` sections | |
| W2 | 15 | The words for costs, kinds and ways to pay, in its `Words` section, and the money picture's reading of them | |
| W3 | 23 | The week sheet's headings and fixed lines, and the return block's title and lines, in its `Words` and `Sheet` sections | |
| W4 | 17 | The record `timing-request`: its default wording, its four recipient roles and its source line (the site owner wrote it, and no official page covers a request to a family member); the status and answer words; the zero-buffer sentences; and the words of each rejection of ticket 16 | |
| W5 | 19 | The debt-owed note, the three generic reasons and the choice not to give one, the default wording and its eight questions, the five general questions for another bill, and the two lines of the help block, and its zero-buffer line | |
| W6 | 20 | The guide's questions, intro lines and notes in its `Words` section, and the two program examples | |
| W7 | 21 | The worksheet's title, twelve headings, row labels and hints, the column names and the table of ways, and the offer lines on each place's screen | |
| W8 | 22 | The record form's labels, the subject and response words, and the sentences that `describeAction` writes | |
| W9 | 26 | The two fixed strings that state what a figure leaves out and what the person said about a past cost, and the words of the three answers | |
| W10 | 27 | `continueWords`, with the compare prompt first | |
| W11 | 28 | The update screen's words, including the question about a count on the same day and the answers `Paid`, `Still owed`, `Take it off my list` and `Not sure yet` | |
| W12 | 29 | Every warning and notice for a stale or withdrawn record, in one place, including `staleTimingWarning` and `withdrawnTimingNotice` for the request wording | |
| W13 | 07, 08 | The button name `Back to start`, which is the app's one name where ticket 07's text says `Back to Start`. The San Mateo and Indiana lines no longer exist, because both records are deleted (spec entry of 2026-12-03). The owner confirms the strings S1 to S21 of ticket 39 and F1 to F22 of ticket 40 here instead, and ticket 12 records the same note | |
| W14 | 24, 17, 19 | The two zero-buffer sentences (ticket 17's and ticket 19's), read together. Both stand as written, each once under its own request, and a person with both requests at exactly $0 sees two sentences for one idea, which the owner may unify. Also how the `Requests and their terms` box starts after an earlier preview: it shows unticked and the held choice stands, so a person who prints again without looking at the list leaves the request off the paper | |

### Page caps

Each sheet that a ticket added to has a cap. A count above its cap stops the gate. No text is cut on an agent's word: the owner decides what changes. Paths are under `artifacts/`, written by the gate run in Chromium. A WebKit run writes no PDF.

| Row | Sheet | File | Cap | Count |
|---|---|---|---|---|
| P1 | The blank week sheet | `blank-print/blank-week-sheet.pdf` | exactly 10 | |
| P2 | Dana's example sheet, default sections | `week-sheet/k1-dana-example.pdf` | 4 | |
| P3 | Dana typed by hand | `week-sheet/k2-dana-typed.pdf` | 4 | |
| P4 | The partial sheet | `week-sheet/k7-partial.pdf` | 4 | |
| P5 | One timing request | `timing-journey/request.pdf` | 2 | |
| P6 | Dana's sheet with the requests section ticked | `timing-journey/week-sheet-with-request.pdf` | 5 | |
| P7 | Dana's sheet with action summaries and both example records | `record-what-happened/y2-dana-records.pdf` | 5 | |
| P8 | The balance guide | `card-guide/balance-part.pdf` | 4 | |
| P9 | The bank guide | `card-guide/bank-part.pdf` | 2 | |
| P10 | Dana's sheet with both guide sections | `card-guide/week-sheet-with-guide.pdf` | 7 | |
| P11 | The assistance worksheet | `assistance-worksheet/assistance-worksheet.pdf` | 4 | |
| P12 | Dana's Day 7 reprint from paper | `paper-return/e1-dana-day7-reprint.pdf` with the ticked reprints of rows E2 and E3 beside it, and `paper-return/e1-dana-day7-reprint-no-requests.pdf` | 5 for the first group, 4 for the `-no-requests` file | |
| P13 | Dana updated at Day 7, no request, default boxes | `update-from-today/v19-no-request.pdf` | 4 | |
| P14 | Dana agreed $37 updated at Day 7, the default boxes and `Requests and their terms` ticked, no other box | `update-from-today/v19-agreed.pdf` | 5 | |
| P15 | Every PDF that `e2e/money-journey.spec.ts` writes | Each file the suite writes under `artifacts/`, listed in ticket 24's Done note | The cap of the same sheet in the rows above. The five combination files `cap-k3.pdf`, `cap-k4.pdf`, `cap-k5.pdf`, `cap-k7.pdf` and `cap-k8.pdf` have no cap and are listed with their counts in the note under the table | |
| P16 | Renee's example sheet with a request and the requests section ticked | The PDF that `card-bill-journey` writes for ticket 19's row P2, named in ticket 19's Done note | 5 | |
| P17 | The card-bill request sheet | The PDF that `card-bill-journey` writes for ticket 19's row P3, named in ticket 19's Done note | 2 | |

No test asserts a cap for a combination of added sections that no owner decision names: requests with action summaries, requests with the guide boxes, action summaries with the guide boxes, and every box ticked. Ticket 24 measured these and reported them to the owner. Copy the counts from ticket 24's Done note under the table as a note, with no verdict, and tell the owner the numbers.

### Unverified at Gates 1 and 2

Each item from tickets 13 and 25 is closed here, or stays unverified with its reason.

| Row | Item | Where it is settled | Result at Gate 3 |
|---|---|---|---|
| U1 | VoiceOver in Safari | H2 | |
| U2 | A real phone | H3 | |
| U3 | 200 percent zoom, hand pass on the first path at Gate 1 and the first two at Gate 2 | H4 | |
| U4 | Leaving and coming back with Back in Safari | H5 | |
| U5 | The same on a phone | H6 | |
| U6 | A sheet on real paper, and its numbers typed back in | H7 | |
| U7 | Firefox | Never run. Listed in the README | |
| U8 | Field entries for Dana's agreed $37 sheet | V9 | |
| U9 | Commit `d4d7953` had no review of its own | The range `ac50aef...<hash>` of step 4 | |
| U10 | The owner had not read the fixed strings of tickets 14, 15 and 23 | W1 to W3 | |
| U11 | A return block read from copy-by-hand text fails for a label that holds the sheet's own words, such as `Can be` or `: ` | Ticket 27 re-enters field by field and never parses the text. Reviewer lens L2 checks that no screen parses it. No README line | |
| U12 | Acceptance checks 4, 5 and 12, the rest of check 6 and part of check 11 moved here from Gate 2 | AC4, AC5, AC12, AC6, AC11 | |
| U13 | A same-day card count with a withdrawal dated on that day, and a withdrawal that stops counting when the card line changes | Lens L1, and `update-from-today`. `replaceSnapshot` is unchanged and `updateFromToday` asks | |
| U14 | The list of what no browser run can show, which ticket 30 sends here | Ticket 30's Done note and its list under "What no browser run here can show". Each item is settled in the H row it names, or stays unverified with its reason | |
| U15 | The items ticket 34 carries here | Ticket 34's table "Carried to ticket 35". Each is in the README's lists or is named there as missing, and is settled in the row it names | |
| U16 | The withdrawn request wording, in a browser | Row E5. Proved at the unit seam only by ticket 29's row W4b. Listed in the README by the fixed bullet | |

### Defect log

Every defect found at the gate, by the check, a reviewer or the owner, is one row. A defect that breaks an acceptance check is fixed. A defect that does not is listed here and accepted by the owner's word, because the feature freeze holds. A README bullet for it is worded and added only on the owner's word, since the bullets this ticket may add are the fixed ones of "The README's limits". A fix is a commit under the ticket that owns the failing check, with that ticket's file noting it.

| Row | Found by | What | Owning ticket | Fix commit | Reviewed by | Gate restarted from step | Result |
|---|---|---|---|---|---|---|---|

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| E1 | Each of AC1 to AC12 | One evidence row: the suites that passed and the commit, or "unverified" with the reason |
| E2 | An acceptance check with no evidence | Recorded as unverified here and in the README's limits. Never recorded as a pass |
| E3 | Dana and Renee figures in any evidence row | The literals in the PRD's tables, such as Day 14 end −$37 and Day 14 end −$5. They are never computed by the code under test and never edited to fit it |
| E4 | Firefox, other screen readers, physical paper with no printer | Recorded as unverified |
| E5 | The withdrawn route in a browser | `stale-and-withdrawn` shows the withdrawn state that a person can reach, on the second export built with a test register: the chooser without California, no worksheet offer, a withdrawn guide, a withdrawn template and the place list of a new record. That export is not the deployed build. The second export does not withdraw the request wording `timing-request`, so its withdrawn state is proved at seam A only (ticket 29's row W4b), and its stale state is visited as `request/stale`. The withdrawn food screen, a withdrawn county card, the withdrawn bank screen and a saved record that names a withdrawn route cannot be reached in any export. These five withdrawn states are recorded as unverified in a browser and as proved at seam A by `content-status` |
| E6 | The evidence row for acceptance check 6 | It says: "The `enter-costs` part (a changed future food cost moves the projection once) was evidenced at Gate 2 in ticket 25, row 'AC6, changed future food cost'. This gate records the rest: the `action-record` unit tests and the `record-what-happened` browser case of ticket 22." |
| E7 | A suite of "The suites the run must show" is absent from the run's output | Row V2 says "missing" and the result is fail. The gate stops, and the defect is fixed under the ticket that owns the suite |
| E8 | A skip, or an expected failure beyond the five `privacy-guard` expected failures, with no reason in its title | The check fails, or V2 lists it with the reason and the gate waits for the owner. It is never counted as a pass |
| E9 | An evidence row whose suite ran on a commit other than the gate commit | The suite is run again on the gate commit. A row never cites another commit's run as its own |
| E10 | A row of ticket 34's `acceptance` table that differs from this ticket's row | This ticket's row follows the gate commit's run, and the row says what differs and why |
| E11 | Any money figure in any evidence row | One of F1 to F15, with its day number, never a rounded or recomputed value |
| E12 | A ticket from 01 to 34 is not `done` and is not `resolved` with a comment naming the ticket that took its work | Row V1 reads fail, naming the ticket. The gate does not start at step 1 |
| E13 | A ticket is `resolved` | Row V1 lists it with the shrink behind it and the comment that names the ticket that took its work. Row V12 repeats the shrink. A `resolved` ticket with no such comment reads as E12 |
| G1 | The working tree is not clean, or the branch is not `integrate/first-build`, at step 1 | The gate does not start. The cause is fixed first |
| G2 | `vp run check` fails at step 1 | The gate stops. The failing suite's owning ticket fixes it, and step 1 runs again on the new commit |
| G3 | The clean clone's check fails where the checkout's passed | A file the check depends on is untracked or ignored. The dependency is removed or the file is tracked, the defect is logged, and steps 1 and 2 run again |
| G4 | The clone's `git status --short` is not empty after its check | The check wrote a tracked file. That is a defect, and it is logged |
| G5 | The drift report finds a departure that is not recorded | It is fixed in the code or recorded in the owning ticket's Comments by the owner's word, and the report is rerun. A change of meaning in a frozen contract stops the gate and asks the owner |
| G6 | The tier 3 review reports a blocker | The blocker is fixed under its ticket, the fix commit is read by one reviewer who wrote none of it, steps 1 and 2 run again, and the blocker row shows the fix |
| G7 | A commit lands after step 4 that is not a fix the review asked for | It is read by one reviewer who wrote none of it before step 8, and steps 1 and 2 run again |
| G8 | The owner changes a fixed string at step 6 | The change is committed, steps 1 and 2 run again on the new commit, and the changed row names the string |
| G9 | The deploy script refuses (dirty tree, no pass stamp for this commit and this `out/`, a missing demonstration line, no-index tag or policy) | No flag or edit gets past the refusal. The cause is fixed, `vp run check` runs again and the script is run again only after the owner has given the word again for that commit |
| G10 | `check:deployed` fails after the upload | The script names the last commit that passed. The gate stops. Redeploying that commit is the rollback, and only on the owner's word. The address is recorded as not serving the gate commit |
| G11 | The live document carries a `test-register` meta, or the demonstration line or no-index tag is missing | The deploy is wrong. It is rolled back as in G10 and the defect is logged against ticket 29 or 02 |
| G12 | The live `privacy-audit` finds a seed in any form in a request, address, `history.state`, storage or console message | A blocker. The address is rolled back as in G10, the defect is fixed, and the gate starts again at step 1. The log of the failing run is kept |
| G13 | `vp run lab` reports a budget overrun | Row D11 is `fail`. The gate stops. The owner says what is cut. Nothing is cut or loaded lazily on an agent's word |
| G14 | A commit after the deploy changes a file other than `README.md` and the ticket files | It is a new gate commit. Steps 1 to 9 run again and the address is deployed again on the owner's word |
| G15 | `node scripts/check-content.ts` fails on gate day | A record is stale and not withdrawn. The owner re-reads it as ticket 32 says, and the gate starts again at step 1 |
| G16 | The Dana agreed $37 re-entry count is above 40 | `paper-return` has already failed. The gate stops and the owner decides. The cuts come in the spec's order: expected pay, action summaries, then kind and issuer |
| G17 | A page count is above its cap in rows P1 to P17 | The gate stops. The ticket that added the section stops and asks the owner. No text is cut on an agent's word |
| G18 | A rubric criterion with a target scores below 9 | The score and its evidence are recorded. No fix lands, because of the freeze. The owner reads it at sign-off |
| G19 | The owner does not give the word for a step that needs it | The step is not run. The row says "not run: no word". Nothing is recorded as done |
| G20 | A tracked path matches the private list in step 12 | The push and merge do not happen. The path is untracked in a commit that the owner words, and the check runs again |
| G21 | `git merge --ff-only` is refused because `main` has moved | Stop and ask the owner. Nothing is forced |
| G22 | `vp run audit:live` refuses, because `siteUrl` in `app.config.ts` is a placeholder or is not an https origin with no path, query or fragment (ticket 31, rows L2 to L4) | The gate stops at step 9. The cause is fixed in a new commit, the gate starts again at step 1, and nothing is edited to get past the refusal |
| G23 | `PRIVACY_AUDIT_URL` is set to any address other than `siteUrl` | The Playwright configuration stops the run. The gate does not set it by hand to anything else |
| K1 | The owner does not do hand pass H1, H2, H3, H4, H5, H6, H7 or H8 | The row reads "not done" with the reason and the phrase of the README's limits is added. It is never a pass |
| K2 | H5 or H6: Dana's example is loaded, the site is left in the same tab, and Back is pressed | Start shows with nothing kept: no `FICTIONAL` strip and no `Back to my money picture`. Any other result is a defect against ticket 10 and the leave rules |
| K3 | H7: the first print is cancelled | The preview and the session are kept, and the neutral line shows. The plan dates are already fixed by the print attempt |
| K4 | H7: the printed values are typed unchanged into Continue my work in a fresh browser | The rebuilt end figure and first short day equal the sheet's Check line: $0 and no short day for the agreed $37 sheet |
| K5 | H7: no printer | Printed to PDF only. The row says physical paper is unverified |
| K6 | H3: an outside link is opened from a screen with work in memory and the official page is left open for 2 minutes | The tab of the site is restored with the work, or it is not. Either result is written down, and "not restored" is a limit, not a defect. The README bullet that begins `A phone discarding the background tab` already states it, so nothing is added |
| K7 | H2: focus lands on a radio in a group that has an error | What VoiceOver reads is written down. If it does not read the error, that is recorded in row U1's result and in this ticket's Comments as a finding for ticket 30's list. No README bullet is added for it (Reading 18) |
| K8 | H8: the paper walkthrough | Every fact has its own box. No line is too small to write on. No wording reads as a promise. The sheet is 4 pages or fewer with nothing split. A wording the owner wants changed is changed in the record and its version rises to 2 |
| K9 | H10: the hosting dashboard shows no request log | Recorded as "not available". Host logs stay unverified |
| K10 | A record in ticket 32's Table 2 is not confirmed by the end of 2026-12-10 | Row V10 reads fail for that record. The README bullet `Official sources not confirmed: <the record ids, separated by commas>.` is added. The gate waits for the owner's word on whether to sign off with it |
| K11 | A defect is found at the gate by a check, a reviewer or the owner | One Defect log row: who found it, what, the owning ticket, the fix commit, who read the fix, the step the gate restarted from, and the result. A defect with no row means the gate is not finished |
| K12 | Every one of H1 to H8 is done | No `Hand checks not run before the deadline` bullet is added. The two other fixed bullets follow their own rules |
| K13 | An item of the Unverified table has no existing README bullet and no fixed bullet here | It stays in rows U1 to U16 only. The owner is told in the sign-off reading, and the README is not changed for it |
| K14 | A commit after 6 pm on Tue Dec 8 is neither a ticket 31 to 35 commit nor a fix for a failing acceptance check | Row V12 lists its hash, and the owner is told before sign-off |
| M1 | `check:deployed` and the live audit on the gate commit | Both pass at the address in `app.config.ts`, and the `build-commit` meta equals the gate hash |
| M2 | Friday Dec 11 | `vp run check:deployed --commit <gate hash>` passes and is recorded. The address serves the gate commit until the owner deploys again |
| M3 | The earliest `checked` date among the records is 2026-12-09 | The demonstration shows current content through 2027-01-08 and the stale warning from 2027-01-09, and V10 records that day |
| M4 | On Fri Dec 11 `vp run check:deployed --commit <gate hash>` fails | Row V14 reads fail with the output. The gate is open again, and nothing is deployed or rolled back without the owner's word |
| S1 | The owner signs off | The Sign-off line holds the owner's words, the date and the sentence "Gate 3 passed". The merge, push and tag still need their own word |
| S2 | The owner signs off with items listed as unverified | The sign-off line says "Gate 3 passed with the items under Unverified, in the README's limits", as Gate 2 did. Nothing unverified is written as passed |
| S3 | The owner does not sign off | The gate stays open. The ticket is not marked done. No merge, push or tag happens |

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on each default. The owner confirms or changes them.

| # | Reading | Default taken |
|---|---|---|
| 1 | Which commit is the gate commit, and what may follow the deploy | The commit that is `HEAD` when the deploy script runs. After the deploy only commits that change `README.md` and the ticket files may follow (row V15). Any other change is a new gate commit. The address keeps serving the gate commit, and the later commits are documentation only, so no second deploy is made. A rebuild at a later commit differs from the deployed files only in the `build-commit` value |
| 2 | Who reviews at tier 3, and the owner's word on another vendor's command line | Five reviewers, one lens each, on the same model family that builds, with a second reader for each finding. No repository text is sent to another vendor's command line unless the owner says so in the conversation where it happens. The owner may name more reviewers |
| 3 | The start of the review range | `ac50aef`, one commit before `d4d7953`, because `d4d7953` was never read by a reviewer and fixed what the review of `ac50aef` found |
| 4 | How the clean clone is made | A clone of this repository's own folder at the gate commit, with `--no-hardlinks`, in an empty folder outside the project. It holds the same tracked files as a clone from the remote of the same commit. A clone from the remote is not used, because the gate commit may not be pushed yet |
| 5 | The name and place of the drift report | `.scratch/first-build/drift-gate-3.md`, a local file beside the spec. It is not tracked, because the ignore rules track only the spec and the tickets under `.scratch/first-build/`. Its result is written in row V4 |
| 6 | The tag name and the merge | The tag is annotated and named `first-build`, on `main` after a fast-forward merge of `integrate/first-build`. A merge commit is not made. The tag marks the last documentation commit, and row V6 names the gate commit that is deployed |
| 7 | The words of the owner that cover the merge, the push and the tag | One sentence in the conversation may name all three. A word given earlier, or for a different action, does not cover them |
| 8 | The Day 1 used in the owner's walk | 2026-12-01, so every weekday and date matches the PRD's tables and the tests. A real person's Day 1 starts as the device's date. The owner may leave it unchanged in a hand pass. Then the weekdays and dates differ from the PRD's tables and the figures are compared by day number |
| 9 | The sheet printed in row H7 | Dana's agreed $37 sheet from path 2. The ceiling of 40 is measured by `paper-return` on the Day 7 sheet and is held in row V9. The hand re-entry of path 3 is of the Day 1 sheet, and its count is recorded as information. Row H11, Renee's two sheets, is optional. Until it is done, the clause of check 8 about Renee's pending and effective status on paper rests on `paper-return` and `money-journey`, and the row says so |
| 10 | Who walks the paper walkthrough of check 12, and where it is recorded | The owner, on a printed copy, at this gate, in row H8. Ticket 34 records an earlier pass on the local export beside it, and this row does not count it |
| 11 | The lab run | The lab runs on the sealed export of the gate commit after the deploy, with ticket 12's procedure. A report from ticket 34's run counts only if its `commit` equals the gate commit |
| 12 | The hosting log look | The owner looks once, after the live audit, if the dashboard shows a request log. If it does not, the result is "not available", which is unverified |
| 13 | The rubric scorer, scale and misses | One reviewer who built none of the build scores whole numbers from the running build. A target that scores below 9 is recorded and not fixed, because of the freeze |
| 14 | What the README gains | Only the bullets of "The README's limits". No bullet is deleted, including the one on real devices, and no hand pass is stated as done. The README points here for which were done |
| 15 | How long the phone stays on an official site in row H3 | 2 minutes. The spec asks for time on the official site and sets no length |
| 16 | The ticket's "Blocked by" list | Tickets 26 to 34 each own suites or tables read here. Tickets 11, 12 and 24 are in the list because this ticket's Exit names `money-journey` (24), the lab run and `experience-review` are built in 12, and the spec says the gate uses the verification skill of 11 for its evidence. Tickets 16 to 23 are covered through 24, 27 and 29 |
| 17 | What counts as a hand pass "done" for the three core paths | All three paths of "The owner's walk" in the way the row says. A pass that covers one or two paths is recorded as done for those paths and not done for the rest |
| 18 | What the README gains for a limit that this gate finds, such as a screen reader that does not read a group's error | Nothing. The bullets of "The README's limits" are the only ones this ticket adds. A finding is recorded in the Unverified table, the Defect log or this ticket's Comments. The owner may word a further bullet and ask for it at sign-off |

## Questions for the owner

None stop the ticket. Every default above stands unless the owner says otherwise. Readings 6, 8 and 16 are the ones most worth a second look.

## Sign-off

Owner, date: not yet signed.

## Comments
- **The owner's answers before Gate 3 (2026-12-08): "go with your recommendations for all of these", plus a sign-up button.** The coordinator's recommendations, now the plan: (1) error pages in the site's theme with the drafted words: not found (`This page isn't here`, `The address may have a typo, or the page has moved. Nothing you typed was sent anywhere.`, `Go to the start`), the app's error screen (`Sorry, this screen hit a snag`, `Your work is still in this tab.`, the return values, `Go back to Start`, `Reload the page` with its warning), JavaScript off (`This site needs JavaScript to work. Turn it on in your browser's settings, then reload. Nothing you type here leaves your device.`) and a load that did not finish (`This page didn't load all the way. Check your connection, then try again.`, `Try again`); Wren small on the first two. (2) The focus-test notes are not found; the rework goes ahead on the owner's quote. (3) The fourth Flow clip can only be approved by the owner in the terminal session; until then the warm-light cross stands. (4) The wording audit: build the high-severity cards the skeptics kept, the contradictions of "saved" (replaced by "kept"), Wren's stale resume answers, and "this device" in place of "this computer"; keep "return values", "pocket" and the owner's row names; skip any rewrite that touches a Dana or Renee test value; medium and low cards follow only if time is left. (5) Alignment: keep option A with its taller steps (ticket 61, ruling (a)). (6) About's counted-pay sentence becomes the approved U4 B lead line and two items; W40 keeps its words. (7) Ticket 60 stage E is cut for Gate 3. (8) The real-phone QR read is the owner's to try on the live site. (9) The owner's parts of ticket 34 and ticket 31 are Thursday afternoon. New, inside the lock on the owner's word: a sign-up button that shows the site has future plans, accounts being after demo day; it collects nothing.
- **Stage 3e built, 2026-12-09 (builder, not committed; details in ticket 61, Comments).** The owner's answers of 2026-12-08 (1), (6) and the sign-up button are built: the not-found page, the app's error screen, the scripts-off note and the load-did-not-finish note in the site's theme with the drafted words; Sign up with `Coming soon` and its note on Start; About's counted-pay rule as the U4 B lead line and two items. `vp run check` exits 0; first load 304,927 of 305,000, no raise. Left for the owner or coordinator: the older-browser notice still shows from first paint until the app mounts; Wren W16, `continue-words.ts` line 8 and `update-words.ts` still say the old counted-pay sentence.
