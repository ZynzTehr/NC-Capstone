# 13: Phase 1 review

**What to build:** The check that closes phase 1, the first showing. It has two parts. First, the browser suite `guest-paths`, which walks the three paths a person can finish in phase 1 with nothing typed: food help, a fictional example and the blank week sheet. Second, Gate 1 itself: the project checks, one review of the phase's diff, the deploy on the owner's word, the owner's walk through the built flow from the demonstration address, and the owner's sign-off. The ticket ends holding one evidence row for each part of the phase 1 Exit. The owner starts this ticket. An agent builds the suite and gathers the evidence in the owner's session. Only the owner authorizes the deploy, does the walk and the hand passes, prints the sheet and signs off.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10

**Status:** claimed

**Claimed by:** claude@local, 2026-11-30

**Baseline:** f62b78374b777320d5c2614725e4ab669fb779bf

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Revised Plan; Phases (the phase 1 Exit); Schedule and gates (the order of Gate 1); Who Does What; Terms (guest paths, gate); Experience Acceptance; Module layout (the contracts frozen at the end of phase 1); Testing Decisions (the acceptance evidence table, rows AC2 and AC3; verification tiers; what only a person can do); Build, check and deploy (the deploy script, `pnpm check:deployed`, the standing rule on owner-only actions); Content register (the owner confirms each record); Scope control (the Dec 1 and Dec 2 rows); Planned tickets (ticket 12's journey is built here). PRD: FR01, FR05, FR06, FR07, AC2, AC3, AC8, AC9. `DESIGN.md`: the Acceptance table; Performance. `docs/stack.md`: the deploy rules. `.agents/rules/product-invariants.md`: 4, 5, 7. `.agents/rules/authored-content.md`: 2, 5. Review round 2: F112, F114.

The criteria are the phase 1 Exit, step by step.

- [ ] The e2e suite `guest-paths` exists at `e2e/guest-paths.spec.ts`, and every row G1 to G10 in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids.
- [ ] `pnpm check` passes on `integrate/first-build` at the gate commit. Its output shows the unit suites `forecast-fixtures`, `payment-methods`, `card-access` and `return-values` and the e2e suites `guest-paths` and `privacy-guard`, run against the built site in `out/`. Row EV1 to EV3 hold the commit hash and the counts.
- [ ] One review of the phase's diff is recorded, by an agent that built none of it, and it reports no blocker. Row EV4 holds its result.
- [ ] The owner has confirmed each route record against its official source, or row EV7 says which records are not confirmed yet and still carry the date 2026-11-25. If the owner changes a record, `pnpm check` runs again before the deploy.
- [ ] The owner has given the word for the deploy in the current conversation. The deploy script ran on the gate commit and ended with `pnpm check:deployed` passing. Row EV5 shows that the demonstration address serves the gate commit.
- [ ] Row EV6 is the evidence row for the engine figures of acceptance check 3.
- [ ] Row EV7 is the evidence row for the routes and handoff of acceptance check 2.
- [ ] The owner has walked the demonstration address by the walk below. Row EV8 holds the date and what the owner saw.
- [ ] The owner's hand passes on the first core path, Start to food help, are recorded in row EV12: keyboard only, VoiceOver in Safari, a real phone and 200 percent zoom. In Safari and on the phone the owner also leaves the site, comes back with Back, and sees Start with nothing kept. Each pass is recorded as done, or as not done with the reason. A pass that was not done is never recorded as a pass.
- [ ] The owner has printed the blank week sheet from the demonstration address. Row EV9 says whether it reached real paper. If no printer was available, it says so and records physical paper as unverified.
- [ ] The rows D1 to D10 from the `DESIGN.md` Acceptance table are filled in, each with its evidence or with the words "not verified at Gate 1" and the reason.
- [ ] Row EV10 lists the frozen contract files and states that each matches the text of its owning ticket: 01, 03, 05, 06 and 09.
- [ ] Row EV11 records every shrink from Scope control that was applied, or "none".
- [ ] Nothing is recorded as passed without evidence. Missing browser evidence is written as not verified.
- [ ] The owner has signed off in this ticket with a date. No push and no merge to `main` happens at this gate.

## Gate 1, in order

1. An agent builds `guest-paths` as written below and runs `pnpm check`.
2. A second agent reviews the phase's diff, which is every commit on `integrate/first-build` since the plan commit. It checks the diff against the tickets 01 to 10, the product invariants and the authored-content rule. A blocker is fixed and step 1 runs again.
3. The owner opens each official link named by the route records and confirms the record against its source, then stamps the checked date in the register or leaves it. This is an edit by the owner or on the owner's word. Any edit is committed, and step 1 runs again.
4. The owner authorizes the deploy in the current conversation. The deploy script runs on that commit. It is not run without that word.
5. The owner walks the demonstration address, does the hand passes on it and prints the blank week sheet from it.
6. The agent fills in the evidence rows. The owner reads them and signs off.

If a step fails, the gate stops there, the defect is fixed in the ticket that owns it, and the gate starts again at step 1.

## What is not checked at Gate 1

These are settled here so that nobody looks for them at this gate.

- **The blank assistance worksheet offer.** The content rules say each place offers the blank assistance worksheet before any field. Ticket 21 builds that worksheet and adds the offer to the screens of tickets 07 and 08. Phase 1 ships without it. `guest-paths` does not look for it, and row EV7 records the gap.
- **The performance lab run.** The lab run that measures the three timing budgets in `DESIGN.md` belongs to ticket 12, with its procedure, and is repeated in ticket 34. At Gate 1 row D10 records the first-load size that `pnpm check` asserts, and records the timings as not measured.
- **The hand passes on the second and third core paths.** The spec asks for the hand passes at each gate on the core paths built so far. At Gate 1 that is the first path only, Start to food help. The second path is first passed by hand at Gate 2 and the third at Gate 3. The automated keyboard-only journey is ticket 30's and is first recorded at Gate 3. Firefox and screen readers other than VoiceOver are not tested.
- **The clean clone, the tier 3 review and the drift report.** These are Gate 3 steps.
- **The fixture sheet tests and the browser check of the "does not include" line from typed input.** Both are first recorded at Gate 2. At Gate 1 the first is covered by the blank week sheet and the second by unit tests.

## The guest-paths suite

The suite runs on the export in `out/`, under the privacy guard from ticket 02 and the shared accessibility fixture from ticket 06, with the clock fixed at 2026-12-02 and `window.print` stubbed. It adds no code under `src/`. If a row fails because of a defect, the defect is fixed in the ticket that owns the screen, and this ticket records it.

Controls are found by role and name. The names below are the ones `DESIGN.md` and tickets 09 and 10 give. Where ticket 06, 07 or 08 gave a control another accessible name, use that name and note it in the Done note.

The official addresses in the rows are the PRD's. A row that checks an address compares the link's `href` with the literal in the row.

A "handoff" in the rows means pressing an official link. The guard aborts every request to another host, so the official site never loads. The test waits for the new tab, reads the one request it made, and closes it.

If the Dec 2 shrink moved ticket 10 out of the showing, rows G4, G6, G7 and G9 are skipped, row EV11 says so, and the rows run when ticket 10 is done. Steps 4 to 6 of the owner's walk and the leave-and-return check in step 9 are then recorded as not done, with that reason.

## The owner's walk

The owner does this on the demonstration address, in a private window, after the deploy.

1. Open the address. The start screen shows, with the line "demonstration build, fictional examples, not yet reviewed for public use".
2. Go from Start to food help for Somewhere else. Count the actions: two. Read the entry-only label. Open the national directory link. It opens in a new tab, and the first tab still shows the route.
3. Go to food help for San Mateo County and for Indiana. Read each card against its official page. Check that Indiana shows no proof-return detail and that no card shows a phone number, address, hour or deadline that its official page does not state for that place.
4. From Start, load Dana's example. Read the money picture: the first short day is Day 11 at −$7, the end of Day 14 is −$37, and Food and Contact are listed as payment method unresolved. The strip reads FICTIONAL.
5. Load Renee's example. The first short day is Day 12 at −$10, Day 11 is $0, and the end of Day 14 is −$30.
6. Press Clear my work. Read what clearing cannot reach. Clear. The strip no longer reads FICTIONAL.
7. From Start, open the blank week sheet. Print it through the real print dialog. Cancel once first and check that the preview is still there with the neutral line. Then print. On the paper, check that every page has the strip and the footer, that no row is split across pages, and that the footer shows the demonstration address.
8. Reload the page. Start shows with nothing kept.
9. Do the hand passes on the first core path, Start to food help for each of the three places: once with the keyboard only, once with VoiceOver in Safari, once on a real phone, and once at 200 percent zoom. Ticket 10's leave rules are tested in Chromium only, so also do this in Safari and again on the phone: load Dana's example, leave the site in the same tab by typing another address in the address bar, and press Back. Start shows with nothing kept: the strip does not read FICTIONAL and Start has no `Back to my money picture`. The official links open a new tab, so pressing one does not leave the site. Row EV12 records each pass as done, or as not done with the reason.
10. Note anything that looks wrong or unbalanced. This walk is also the rendered review of the design.

## Evidence rows

The agent fills in the Evidence and Result columns at the gate. A row is never left empty: it holds evidence, or "not verified" with the reason.

| Row | What it shows | Where the evidence comes from | Evidence | Result |
|---|---|---|---|---|
| EV1 | `pnpm check` passes at the gate commit on `integrate/first-build` | The command's output and `git rev-parse --short HEAD` | | |
| EV2 | The four unit suites ran and passed | The unit output for `forecast-fixtures`, `payment-methods`, `card-access` and `return-values`, with test counts | | |
| EV3 | `guest-paths` and `privacy-guard` ran against `out/` and passed | The browser output, with test counts and the browsers used | | |
| EV4 | One review of the phase's diff found no blocker | The reviewer's report | | |
| EV5 | The demonstration address serves the gate commit | The output of `pnpm check:deployed`: the policy on the document and on assets, no cookie, and the `build-commit` value equal to EV1's hash | | |
| EV6 | Acceptance check 3, engine figures | The passing rows named under "Acceptance check 3" below, and `fictional-example` rows F2, F3 and F5 from ticket 10 | | |
| EV7 | Acceptance check 2, routes and handoff | `food-entry-only`, `food-maintained`, `route-content` with its Indiana row, `guest-paths` rows G1 to G4, and the owner's source confirmation with its date, or the list of records not confirmed yet. Also the known gap: no blank assistance worksheet offer until ticket 21 | | |
| EV8 | The owner walked the demonstration address | The date, the browser and device, and the owner's notes from the walk | | |
| EV9 | The owner printed the blank week sheet from the demonstration address | Real paper, or the print dialog only with physical paper unverified. The mechanism ticket 09's experiment shipped, and what each page showed | | |
| EV10 | The contracts frozen at the end of phase 1 | `app.config.ts`; `src/packages/domain/types.ts` and the functions of ticket 03; `src/packages/domain/return-values.ts`; the screen list of ticket 06 with the screens tickets 09 and 10 added; `src/packages/sheets/types.ts` and `toPlainText`. Each is compared with its ticket's text | | |
| EV11 | Shrinks applied | The Scope control rows for Dec 1 and Dec 2, each as applied or not applied | | |
| EV12 | The owner's hand passes on the first core path | One line for each pass, as done or as not done with the reason: keyboard only; VoiceOver in Safari; a real phone, with its model and browser; 200 percent zoom; leaving and coming back with Back in Safari; the same on the phone. A pass that was not done reads, for example, "not run at Gate 1: Safari and phone back/forward cache unverified" | | |

### Acceptance check 3: the engine figures

Row EV6 cites these passing unit rows. The figures are the PRD's.

| PRD figure | Unit row |
|---|---|
| Dana original: Day 7 $33, Day 14 −$37, first short Day 11 at −$7 | Ticket 03 row E1 |
| Dana agreed $20: Day 7 $53, Day 14 −$17, first short Day 13 at −$7, $20 due Day 15 | Ticket 03 row E3 |
| Dana agreed $37: Day 7 $70, Day 14 $0, no short day before Day 15, $37 due Day 15 | Ticket 03 row E4 |
| Dana agreed $37 with pay usable Day 22: Day 15 at −$47, Day 21 at −$107 | Ticket 03 row E5 |
| A $100 withdrawal with a $2 fee turns $40 cash and $140 card into $140 cash and $38 card | Ticket 03 row E6 and ticket 05 row W1 |
| A post-withdrawal snapshot applies no further $102 | Ticket 03 row E7 |
| Before the withdrawal, food and contact on card: cash −$40 on Day 5 with $95 on card | Ticket 04 row P1 |
| Unknowns make the affected results partial | Ticket 04 rows U1 to U24 of its I/O table |
| An unassigned payment method leaves the cost unresolved | Ticket 04 row P2 |
| Renee original: Day 9 $20, Day 11 $0, Day 13 −$20, Day 14 −$30, first short Day 12 at −$10 | Ticket 03 row E13 |
| Renee confirmed $15: Day 9 $45, Day 13 $5, Day 14 −$5 | Ticket 03 row E14 |
| The printed values rebuild the same forecast | Ticket 05 rows R2 to R5 |

Dana rebuilt from typed input is recorded at Gate 2, in ticket 25.

### The DESIGN.md acceptance rows at Gate 1

| Row | Intended outcome | Evidence at Gate 1 | Evidence | Result |
|---|---|---|---|---|
| D1 | Food help is two actions from Start with no money entered | `guest-paths` row G1 | | |
| D2 | Screen and paper agree | The blank week sheet only: `blank-print`, its PDF artifact, and the hand print in EV9. The fixture sheets are first recorded at Gate 2 | | |
| D3 | A partial figure is never shown as complete | Ticket 03 rows E27 to E31 and E38, ticket 04 rows U1 to U24 of its I/O table, and `fictional-example` row F3. The browser check from typed input is first recorded at Gate 2 | | |
| D4 | Usable on a narrow phone | The shared accessibility fixture at 320px in every browser suite, and the real-phone line of row EV12 | | |
| D5 | Usable at 200 percent text size | The fixture's reflow check, and the zoom line of row EV12 | | |
| D6 | Usable by keyboard | The `start` suite, and the keyboard line of row EV12 | | |
| D7 | Usable with a screen reader | The VoiceOver line of row EV12. Other screen readers are not tested | | |
| D8 | Contrast holds | Ticket 06's contrast check of each colour pair, and the axe scan in every suite | | |
| D9 | Black-and-white paper is complete | `blank-print` row P5 and the hand print | | |
| D10 | Budgets are met | The first-load size from `pnpm check`, in bytes, against the 200 KB limit. The three timing budgets are not measured at Gate 1: the lab run is ticket 12's | | |

## I/O and edge cases

| Row | Input or state | Expected outcome |
|---|---|---|
| G1 | Start at 360px wide and again at 1280px. Press `Start food assistance`, then choose `Somewhere else` | The route screen is shown after exactly two presses. It shows an entry-only label. It has a link whose `href` is `https://www.usa.gov/state-social-services` and a link whose `href` is `https://www.usa.gov/emergency-food-assistance`. Nothing was typed, and no screen on the way asked for money |
| G2 | Start, `Start food assistance`, `San Mateo County` | The route screen has a link whose `href` is `https://www.smcgov.org/hsa/apply-calfresh` and a link whose `href` is `https://www.shfb.org/get-food/`. It shows the date its sources were checked |
| G3 | Start, `Start food assistance`, `Indiana` | The route screen has a link whose `href` is `https://www.in.gov/fssa/dfr/snap-food-assistance/` and a link whose `href` is `https://www.in.gov/fssa/dfr/forms-documents-and-tools/forms`. It has no link to `https://www.smcgov.org/hsa/submit-verifications`, so no San Mateo proof-return detail is shown for Indiana |
| G4 | Load Dana's example. Go to Start, `Start food assistance`, `Somewhere else`. Press the link to `https://www.usa.gov/state-social-services` | A new tab opens. Its one request has exactly that address, with no query string and no `Referer` header. In the new tab `window.opener` is null. The first tab still shows the route screen, its address is the origin alone, and its strip reads `FICTIONAL`. Back to Start, then `Back to my money picture`: the picture still reads `−$37 short` at the end of Day 14. No screen says anything was started, filed or submitted |
| G5 | Start, `Print a blank week sheet`, `Print this sheet` | The preview is shown after one press and the print stub is called once after the second. The line `If nothing printed, copy the boxed lines by hand. Your work is still here.` shows. Nothing was typed |
| G6 | Start, `Try a fictional example`, `Load Dana's example` | The money picture shows `First short day: Day 11, Fri Dec 11` with `−$7 short`, and `−$37 short` at the end of Day 14. Then `Clear my work`, `Clear my work now`, `Back to start`: Start shows with no `FICTIONAL` and no `Back to my money picture` |
| G7 | The whole of G1 to G6 in one browser context, in that order | No screen visited holds a `textarea`, or an `input` other than a radio button or a checkbox. The guard finds every request a same-origin static GET, no storage write, the address always the origin alone, and `history.state` holding only the marker, a screen id and the page-load id |
| G8 | From the route screen in G1: Back, Back, then Forward, Forward | The place chooser, then Start, then the chooser, then the route screen for Somewhere else. No page load and no request happens |
| G9 | Dana loaded, on the route screen for Somewhere else: a reload, with the test accepting the leave-page dialog | One dialog of type `beforeunload` is raised. After it Start shows with nothing kept: no `FICTIONAL` and no `Back to my money picture` |
| G10 | Every screen and state visited in G1 to G6, under the shared accessibility fixture | Zero axe violations, no sideways scroll, every control at least 44 by 44 CSS pixels, and reflow at 320px, at 1280px and at 200 percent |

## Sign-off

Owner: ____  Date: ____  Gate 1 passed: yes / no

After sign-off, ticket 14 is next in line.
