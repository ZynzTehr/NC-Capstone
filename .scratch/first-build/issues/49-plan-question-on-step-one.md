# 49: The plan question moves to step 1, in one aligned row

**What to build:** The guided start's plan question (the Day 1 lines, "When does this plan end?" with its date, and the "I'm not sure" tick) moves from step 2, "What I have", to step 1, "Taking stock", after the welcome lines. On a desktop width its three parts sit side by side with their tops aligned, each a first line with a muted line under it. "Show me how long my money will last" becomes the tick's muted second line. Step 2 then holds only the three money options. The same change goes into the mockup.

**Blocked by:** 48

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-05

**Baseline:** 5db0a85

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-05: "put this in step one -> Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs. When does this plan end? Choose a later date when pay is delayed. A plan can run up to 180 days. I'm not sure. Show me how long my money will last - put them at the same level, not in step like they are now. - "show me how long my money will last" should be a sub heading too, muted text." The coordinator's decisions below are by recommendation, under the owner's standing instruction of 2026-12-04, for the owner's read at Gate 3.

## Coordinator's decisions

1. **Where.** Step 1 shows, in page order: its heading, the welcome lines, the plan question, then the footer (Back, Next) and "Skip to entering my money" as today. Step 2 loses the plan question and keeps its three options.
2. **Three parts, one row.** From 64em the plan question is three columns with their tops aligned:
   - "Day 1 is today, the day you count this money." as the first line, with "You can change it afterwards with Change my money and costs." muted under it.
   - "When does this plan end?" as the first line, its hint "Choose a later date when pay is delayed. A plan can run up to 180 days." muted under it, then the date field.
   - The tick, labelled "I'm not sure." on the first line, with "Show me how long my money will last" muted under it, both inside the tick's label.
   The three first lines share one style and weight (the weight of "When does this plan end?" today), so they read as one level. Below 64em the three stack in the same order, as today.
3. **Words.** No word changes. The tick's label keeps its full text, so its accessible name stays "I'm not sure. Show me how long my money will last"; only the second sentence is styled muted on its own line. The muted lines use the existing muted token at its existing contrast.
4. **Errors and routing.** A plan error now belongs to step 1: Next on step 1 checks it, the finish routes a plan error to step 1, and `N answered` and the step's answered state count the plan question on step 1, not step 2. Step 1's "Skip to entering my money" still skips without checking.
5. **Nothing else changes.** No domain code, no figure, no wording; Dana and Renee untouched. Tests that drive the plan question through step 2 move to step 1; tests that pin step heights (GL2) are re-measured, and each step with one option open still fits 1280 by 800.

## Acceptance

- [ ] Step 1 shows the plan question after the welcome lines; step 2 shows only its options.
- [ ] From 64em the three parts sit in one row with aligned tops (same top within 1 pixel for the three first lines) and the muted second lines under each; below 64em they stack in page order.
- [ ] The tick's accessible name is unchanged; "Show me how long my money will last" renders muted on its own line.
- [ ] Plan errors show and route on step 1; the answered count follows.
- [ ] GL2 heights re-measured at 1280 by 800 and 1440 by 900, recorded in the Done note; axe passes; no sideways scroll at 320; 44 by 44 kept.
- [ ] The mockup matches and prints `oracle ok: true`.
- [ ] `vp run check` exits 0.

## Proposed change to DESIGN.md

- The guided start sentence: "Step 1 asks when the plan ends, beside the Day 1 lines and the I'm not sure tick, in one row from 64em."

## Comments

- Drafted 2026-12-05 by the coordinator from the owner's words of the same day and the built app at 5db0a85.
- 2026-12-05, added by the owner: "from step 2 - 5 have the first option, for example: release card on focus when going between next and back". Decision 6 (coordinator): a successful Next or Back that arrives at step 2, 3, 4 or 5 focuses that step's first option button; steps 1 and 6 keep focus on the step heading; a refused Next still focuses the first field in error. So a screen reader still hears the question, the option row's group is named by the step heading and its own legend (aria-labelledby, no new words), and the "Step N of 6" live region stays. This replaces, for steps 2 to 5, ticket 44's "Focus goes to the step heading on every Next and Back". DESIGN.md gains: "On steps 2 to 5, Next and Back put focus on the step's first option; the option group is named by the step's heading."
- 2026-12-05, after review: the two-line tick ("I'm not sure." with the muted second line) also reaches Enter, which shares `PlanEndField`. The coordinator accepts it there, so the tick reads the same on both screens; its words and accessible name do not change. Also from the review: each step's option group is described by the intro paragraph before it (aria-describedby, no new words), so landing on the first option does not skip step 5's line that expected income is not counted.
- Done 2026-12-05: `vp run check` exit 0 on the working tree over 5db0a85 (2017 unit tests in 105 files, 5 todo; export checks pass; Chromium 653 passed, 2 skipped; WebKit 651 passed, 4 skipped; a11y coverage verified).
  - Rows: unit EG4, EG4a to EG4c, EG5, FO1; e2e QB15 to QB23, GL15 to GL15d, EB4b; moved to step 1: EG4, QB12, QB14, the errorStep row, the seeded journey and privacy-audit D7 and D8 focus lines, QB8 and GB10. Path changes only; the Dana and Renee oracles are untouched and no expected figure changed.
  - Heights to Next at 1280 by 800: step 1 580 (559 with the tick on); step 2 Release card 793 to 628, Cash 635 to 470, Bank account 732 to 567; steps 3 to 6 unchanged. Every single-option case fits 800.
  - Decisions beyond the ticket, accepted: the Day 1 line is bold at every width; the group name joins the heading and legend with a space ("What I have Choose everything that applies."), since aria-labelledby joins with a space and a comma would be a new character; the plan row has 24 pixels above it; with a date error the plan row's first lines stay aligned.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5; builder Sonnet 5.5), approve with fixes. Fixed: step 5's income line is now the option group's description, so landing on the first option does not skip it; stale test titles and a comment; the mockup's apostrophe and Enter tick; the plan row's spacing and its alignment in the error state. Accepted: the two-line tick on Enter.
  - Unverified: a real screen reader on the group names, the description and the focus move; finish routing of a plan error is reachable only through unit tests, since a bad end date blocks Next on step 1.
  - Mockup note, not from this ticket: `capture-acc.cjs` reports sideways overflow at 390 wide on the mockup's money picture tray, the same on the copy before this work.
- 2026-12-05, after Done: the owner pressed Next with the mouse and saw no mark on the first option. Focus was there, but browsers draw no focus ring after a mouse press. The option that Next or Back focuses is now marked (`data-arrived`) and shows the focus outline until focus leaves it, in the app and the mockup. QB24 covers it. `vp run check` exit 0 (2017 unit; Chromium 654 passed, 2 skipped; WebKit 652 passed, 4 skipped).
- 2026-12-05, added by the owner: "i want it selected no just focused, so that if lets say i move from step 1 to 2 realease card has the black border around it and the info and fields are displaying already, that saves a step to the user". Decision 7 (coordinator): Next or Back arriving at steps 2 to 5 opens the step's first option, its fields showing and its button in the open style, with focus on it. Opening is not answering: an untouched open option adds nothing to `N answered`, to any figure or to Next's checks. This replaces, for those arrivals, ticket 44's "The panels start closed on every arrival at a step". Tests that pressed the first option to open it now check that it arrived open (QB2, QB12, QB20, QB22, privacy-audit D7, D8 and the seeded journey); no expected value changed.
- 2026-12-05, the owner: "we can remove the focus now". With the first option arriving open, its open border marks it, so the extra focus outline after a mouse press (`data-arrived`) is removed from the app and the mockup. Focus still lands on the first option, and keyboard users keep the browser's own focus ring. QB24 now checks the open border and no forced outline after mouse presses on Next and Back.
