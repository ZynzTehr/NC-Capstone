# 55: Rebuild the app to the redesign mockup

**What to build:** The built app takes the look and the layouts of the redesign mockup of 2026-12-02: a cream page with navy ink and buttons, serif headings, rounded cards, a top bar with the name and tabs, two columns on a wide screen with a side panel, the Start screen's two doors, Enter's numbered stages, and a red ring on the first short day. The mockup is the source of truth for look, layout and motion. `DESIGN.md` no longer governs them.

**Blocked by:** 53

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-05

**Baseline:** 23d015d

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-05, on being shown the built app: "it does not show the same thing the mock up does, it has the same visual style of the old version. why is that?" The coordinator explained that ticket 42's defaults, which the owner accepted on 2026-12-03, kept `DESIGN.md`'s look and did not build the mockup's. Asked how much of the mockup's look should go into the app before the feature freeze, the owner chose "The full mockup", knowing it takes the place of ticket 54 before the freeze and may not finish in time. Asked about the red ring, the owner answered: "add the red ring, ignore the desing.md going forward, we'll be changing other things as we along and that would only get in the way".

## Source of truth

- The mockup: `.scratch/first-build/team/mockups/2026-12-02-redesign/index.html` (a local, git-ignored file; one HTML file with its CSS and script) and its `SPEC.md`. Its dark top strip ("MOCKUP 2026-12-02", the Example row, "Design notes") and its dashed "Draft" tags are tools of the mockup and are not built.
- The mockup's colours and type, recorded here because the mockup is not in the repository:

| Token | Value | Use |
| --- | --- | --- |
| paper | `#f4efe4` | the page, with a faint dotted texture |
| paper 2 | `#ebe4d2` | hover and pressed fills, the open option |
| card | `#fffdf7` | cards, fields and panels |
| ink | `#1b2433` | text, field edges, the open option's border |
| soft | `#485164` | muted text |
| faint | `#8b8470` | days outside the plan |
| line | `#cdc4ae` | card edges and rules |
| primary | `#243b6b` | the primary button and links |
| green | `#1f6b4a` | an option that holds answers, the progress bar, the back-on-track ring |
| pencil | `#b3361b` | the ring round the first short day |
| focus | `#1d4ed8` | the focus ring |
| serif | "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif | headings and figures |
| sans | the system stack, as today | everything else |

No font file and no image file is added: the stacks are system fonts, the logo is inline SVG, and textures are CSS gradients.

## Coordinator's decisions

1. **What still holds.** The product invariants and the content rules under `.agents/rules/`, the privacy rules (nothing typed leaves the page; no new origin; the export checks), and the accessibility checks the suite runs: text contrast of 4.5 to 1 and control edges of 3 to 1, targets of 44 by 44, a visible focus ring, keyboard use, page order equal to screen order, no sideways scroll at 320 pixels, axe. A colour is never the only signal: the red ring comes with the hatch, the double border or its replacement, and the word "short".
2. **Wording does not change with the look.** The app's words were approved string by string; where the mockup's words differ, the app's stay, unless a later ticket changes them. Sections the app has and the mockup dropped (payment method unresolved; cash, card and bank; owed later; no date yet; expected pay; food help) stay, in the new look.
3. **Screens the mockup does not draw** (Update from today, Continue my work, Record what happened, the timing request, the preview, Clear my work, About, the error screen, the county food pages, the blank sheet's screen) take the same look from the shared styles and parts.
4. **Print is unchanged.** The printed sheet stays black on white with its own rules.
5. **Motion** follows the mockup (cells ink in, the ring draws, a changed value flashes) and is switched off under `prefers-reduced-motion`.
6. **Tests that pin `DESIGN.md`'s style rules are rewritten to the new look**, never deleted without a replacement where they guard accessibility or privacy: token contrast pairs keep their thresholds with the new values; "every colour comes from a token" stays; the rules that forbade shadows, cards, red and motion go. Each changed test is listed in the stage's report with its reason. Dana's and Renee's figures are oracles and do not change.
7. **Stages.** Each stage ends with the full check passing and an independent review, is committed on its own, and leaves a shippable app.
   - **A. Foundation.** Tokens, type, the page, the shared parts (buttons, links, fields, radios and ticks, option buttons, panels and cards, the dialog, the focus ring, the error highlight), the shell's header with the logo and name, and the footer. No screen's structure changes. Every screen takes the look.
   - **B. Start and the top bar.** The Start screen's hero and two doors, and the top bar's tabs (Enter, Calendar, Week sheet, Food) wired to the screens the app has, going where "Work on my money" goes when there is no money picture yet.
   - **C. The money picture.** The headline, the calendar card with its month bar and key, the red ring and the motion, and from a wide screen two columns with the side panel (Assets, total costs, How long it lasts or the chosen day), the food help section and the next steps.
   - **D. Enter.** The numbered stages as cards, the "Also note down" fold, and the "Assets so far" side panel with its small calendar.
   - **E. The week sheet, the food pages and the rest.** The sheet's tick list beside its paper preview, the food pages, and a pass over every other screen at 320, 768, 1280 and 1440 wide.
8. **Schedule.** The feature freeze is Tue Dec 8 and the project ends Thu Dec 10. Stages land in order. A stage that has not passed the full check and review by the end of Mon Dec 7 is held until after Gate 3, and the app ships with the stages that landed. Ticket 54 (repeating and multiple incomes) is held behind this ticket on the owner's choice.

## Acceptance

- [ ] Each stage: the full check passes, an independent review is recorded, screenshots of the changed screens at 360 and 1280 wide are compared with the mockup, and the differences that remain are listed.
- [ ] Contrast pairs for every new token pass in `tokens.test.ts`; axe passes on every screen state the suite visits.
- [ ] No Dana or Renee figure changes; the printed sheet is unchanged.
- [ ] No new origin, font file or image file; the first load stays within 210,000 bytes.

## Comments

- Drafted 2026-12-05 by the coordinator from the owner's answers of the same day.
- 2026-12-05: four readers mapped the mockup against the app, one per stage, and a fifth cross-checked them. The briefs are local files: `.scratch/first-build/team/t55/stage-B.md`, `stage-C.md`, `stage-D.md`, `stage-E.md` and `cross-check.md`. A builder reads its stage's brief and the cross-check, re-reads any CSS line number they cite (stage A moved them), and follows the rulings below where a brief and a ruling differ. The cross-check's estimate for stages B to E is 64 to 82 builder hours: B and C are likely to land before the freeze, D is possible, E's sweep is likely held.
- The coordinator's rulings on the cross-check's decision list (its numbers), by recommendation under the owner's standing instruction:
  1. Sticky: the side column of the money picture is sticky from 64em, only while it is no taller than the window and covers no control. It is the last commit of stage C, with the accessibility fixture narrowed once to allow exactly that (a marked side column; "fixed" stays banned and self-test F4 stays). Enter's side card follows the same rule in stage D. It is the first thing cut.
  2. The sheet keeps its two routes (the tick list screen, then the preview) in stage E. The mockup's tick list beside the paper is listed as a difference for the owner.
  3. Tabs are `<button type="button">` with `aria-current="page"`, inside a `<nav>` that is a sibling of `<header>`; source ban B39 stays as it is.
  4. Frame width: one per-screen wide flag at 64em, built once in stage B, for start, picture, enter and the sheet screens; `--wrap` is 72rem; the header and footer follow the screen.
  5. One breakpoint, 64em, screen only. "Two columns from 1024 pixels, not 900" is listed as a difference.
  6. "Also note down" is built in stage D as a native fold holding the time counted, the expected pay and the withdrawals, open whenever any of them holds an answer or an error and closed otherwise. Its words are the mockup's: "Also note down" and "optional". The Tab-stop rows that list Enter's stops change path, not meaning.
  7. Tab targets: Enter goes where "Work on my money" goes (`targetOf`, verbatim); a tab whose screen cannot show is hidden; Food opens the routes screen; the current tab follows the brief's parent map, with the request screen under Calendar.
  8. Pills and the segmented control: a look variant of the shared parts used by Enter only, native inputs kept; cut third.
  9. Enter's small calendar: built last in stage D; cut second.
  10. The lead becomes the mockup's poster headline with the app's own words and figures; nothing is dropped from it.
  11. Side order: the Assets tray, then "How long it lasts" or the chosen day, by a change of page order (never CSS reordering).
  12. The red ring is added to the first short day; its hatch, its double border and the word "short" stay.
  13. Calendar cells keep their size through the freeze; listed as a difference.
  14. The Start doors' preview art is shapes only, hidden from assistive technology, with no words and no figures; cut sixth.
  15. Start's quiet row keeps each entry's description visible.
  16. The name in the header stays text, as stage A built it.
  17. A single-column screen keeps its 36rem measure.
  18. Enter: every section stays a level 2 heading; three stage cards; the stage numbers are hidden from assistive technology.
  19. Enter's assets card stays first in page order.
  20. The error screen has no tabs.
  21. All motion sits inside `prefers-reduced-motion: no-preference`; the browser suites run with reduced motion and opt in on motion rows.
  22. No "Next step" heading on the picture and no reload note on Enter.
  23. About, the page tabs, the toast and the other points of stage E: as that brief recommends.
  - New words these rulings allow, all from the mockup: the nav's accessible name "Screens", "Also note down", "optional", the stage numbers 1 to 3, the `$` before a money box. Any other new word a builder needs is reported, not invented.
  - Rules for every stage from the cross-check: place by `grid-column` and `grid-row` on wrappers only, never `order`, `display: contents`, reversed directions or dense packing; no `<header>` or `<footer>` inside main; no `role="alert"`; no clipped text; targets of 44 by 44 (the mockup's nav pills are 38 high); the focus-ring colour pinned in the browser helpers moves with stage A.
- Stage A done 2026-12-05: `vp run check` exit 0 on the working tree over 23d015d (2140 unit tests in 111 files, 5 todo; export checks pass at 205,938 of 210,000 bytes; Chromium 677 passed, 2 skipped; WebKit 675 passed, 4 skipped; a11y coverage verified).
  - Built: the mockup's palette and type as tokens (the ticket's table, with "faint" darkened to `#6f6957` because the mockup's value is 3.25 to 1 on the page, and a new control edge `#807966`), the page texture, serif headings and figures, the focus-blue ring, navy primary and secondary buttons sized to their label from 64em, ink-edged fields, option buttons in the mockup's states, cards and panels, the dialog, the mockup's error look (a pencil-red edge on a warm tint, always with its message in words), the header with the logo and the name, and the footer. No screen's structure changed and no wording changed. Print is reset to black on white with its earlier type sizes (row T22).
  - Tests rewritten to the new look, none deleted: the token values and contrast rows in `tokens.test.ts` (new T11 to T25), `colour-use` C1 and C2, `option-row` QO14, FE1 to FE4, and the colour constants in the browser specs (the ring, GL5, GL6, GL11, QB3 and others). The four `tabStops` helpers now require the real focus ring, after the review found they passed on a button's shadow. No Dana or Renee value changed.
  - Review: two independent reviewers (accessibility and tests; likeness to the mockup from 68 screenshots), a fix round and a recheck (reviewer agents, Fable 5.2; builder Opus 5.5). Fixed: section headings kept the old small capitals; the error look was the old one; buttons were full-width bars; screen type reached paper; the focus guards; `--wrap`; footer and food sub-heading sizes.
  - Accepted differences and points for later stages: the short day's hatch is the mockup's own and is faint (1.33 to 1), so the day is still marked by its ink border, the minus sign and the word "short", and stage C adds the red ring; Continue my work's error summary is still plain bold text (stage E); when the money picture itself is printed from the browser, its section headings now print as sentence-case headings, not small capitals (the week sheet is unchanged).
  - The first load is 4,062 bytes under its limit. Stages B to E add markup and CSS; if a stage would pass 210,000 the builder stops and the owner decides.
- 2026-12-05, the owner on the first-load limit: "don't worry about increasing the limit, increase it as necesary". For this ticket the coordinator raises `FIRST_LOAD_LIMIT_BYTES` when a stage needs it, in steps of 5,000 bytes, and records each raise here and in the commit. A builder that would pass the limit reports the figure and carries on; it does not stop and does not change the limit itself. The owner also asked whether the app can detect connection strength or the device and reduce motion: the app follows the device's own reduced-motion setting (ruling 21); it does not read the connection, because Safari gives no such reading, the privacy guard bans `navigator`, and motion is CSS that costs no download. What a slow connection feels is the size of the first load, which this limit watches.
- Stage B done 2026-12-05: `vp run check` exit 0 on the working tree over 74dc275 (2154 unit tests in 113 files, 5 todo; export checks pass at 207,680 bytes; Chromium 689 passed, 2 skipped; WebKit 687 passed, 4 skipped; a11y coverage verified). One earlier run failed on a WebKit self-test of the privacy guard (G21, "browserContext.close: Test ended"), which passed alone and five times in a row; the rerun of the whole check was clean.
  - Built: the top bar's tabs as buttons in a nav named "Screens" beside the banner (rulings 3 and 7), hidden when their screen cannot show, with the current one marked; the per-screen wide flag (set for Start and the guided start; the registry marks where picture, Enter and the sheet go); the shared surface part; Start's hero, two doors with shapes-only pictures, and the quiet row with every description visible; reduced motion as the browser suites' default; unit rows over all CSS for motion and for visual reordering; the error screen without tabs.
  - Two rulings by the coordinator after review, replacing parts of rulings 4 and 7: (a) the tab of the section a person is already in keeps them where they are, so the Enter tab never sends someone who skipped the questions back to them (rows TB9, S28); (b) from 64em the top bar is the wide bar on every screen, as the mockup draws it, so the name does not move between screens and the name and tabs share one row (S23); the screen's own column and the foot still follow the screen.
  - Tests changed in path, none weakened: S1, S17 and S23 in `start.spec.ts`; `domStops` scoped to the stops after the main heading, with K2b walking from the top through the tabs; `option()` in the guided helpers and F12 now look inside main, because "Food" is also a tab; GL9's widths for the 2rem gutter. New: TB1 to TB9, CM1 to CM4, S19 to S28, K2b, K2c.
  - Review: two independent reviewers, a fix round and a recheck (reviewer agents, Fable 5.2; builder Opus 5.5). Fixed: Start's screen type and navy door reached paper (S27); the door pictures sat at the foot of the cards; a 16 pixel gutter at 1024.
  - Differences from the mockup that remain on these screens: the app's own labels and descriptions; the quiet row also holds "Continue my work"; two columns from 1024, not 900; tabs 44 pixels tall, not 38; the door pictures carry no words or figures; the foot keeps the app's links.
  - The first-load limit is raised from 210,000 to 215,000 bytes ahead of stage C, on the owner's standing word of 2026-12-05.
- Stage C done 2026-12-06: `vp run check` exit 0 on the working tree over 1f0cad1 (2154 unit tests in 113 files, 5 todo; export checks pass at 210,593 of 215,000 bytes; Chromium 710 passed, 2 skipped; WebKit 708 passed, 4 skipped; a11y coverage verified).
  - Built: the picture is a wide screen with three wrappers in page order (the lead and calendar; the side; the rest), two columns from 64em through the shared side-grid part; the lead as a poster figure with the app's own words and order; the calendar as a raised card with the mockup's key, range line and month bar; the pencil ring on the first short day, added to the hatch, the double border and the word "short"; motion inside no-preference (cells ink in on mount, the ring draws, the day panel's figures flash on a change of day); and the sticky side column of ruling 1, with the accessibility fixture narrowed to allow only a marked side column that fits the window and covers no control (self-tests F4b to F4e; F4 unchanged). Every section the app has stays. Ticket 53's behaviour is unchanged.
  - Review: two independent reviewers, a fix round, a recheck, a second fix round with a verifier, and a last fix by the coordinator (reviewer agents, Fable 5.2; builder Opus 5.5). Found and fixed: the ring was drawn through the figure and the word "short" (a blocker); the chosen day's underline was hidden on short days; the side jumped off screen when it stopped sticking, first for keyboard use, then for a mouse click that moves no focus, as in Safari; the pencil ring overlapped the back-on-track ring on a day that is both; a window made shorter after acting in the side pulled the page back to that control (row PL11d; the page now follows a control only when the side itself grew).
  - New rows: PL1 to PL11, PL3b to PL3d, PL11b to PL11d in `e2e/money-layout.spec.ts`; F4b to F4e. Changed in path only: L6 in `how-long`, V0 in `update-from-today`, CB37's rule width in `money-calendar`. No Dana or Renee value changed.
  - Differences from the mockup that remain on this screen: the poster is the end figure, not the first short date, because the app's lead order is fixed; the calendar's days keep the app's grid of thin rules and bold sans figures, not separate rounded day cards with serif figures; below 64em the calendar card is a full-width band, so seven days of 44 pixels still fit at 320; below 64em and on paper the pencil ring circles the date, not the figure, because the word "short" fills a 44 pixel day; two columns from 1024, not 900; the tray's label is "Usable total"; there is no "Next step" block.
- Stage D done 2026-12-06: `vp run check` exit 0 on the working tree over 8109eff (2154 unit tests in 113 files, 5 todo; export checks pass at 212,423 of 215,000 bytes; Chromium 722 passed, 2 skipped; WebKit 720 passed, 4 skipped; a11y coverage verified).
  - Built: Enter is a wide screen in two columns from 64em, the assets card first in page order and sticky by stage C's rule; three numbered stage cards (Plan dates; Money I have now, with Bank accounts; Costs), every section still a level 2 heading and the numbers hidden from assistive technology; the "Also note down" fold holding the time counted, the expected pay and the withdrawals; the pill and segmented look as an Enter-only variant of the shared parts, with the native inputs visible and their names, edges, focus ring and arrow keys kept; ruled cost rows; the flash on the assets card's figures. The shared section look moved to the surface part, so Continue my work is unchanged. `entry-form.ts` and every figure, error message and word of Enter are unchanged.
  - The coordinator's reading of ruling 6, as built: the fold is open on arrival when it holds an answer, opens on Review when one of its fields is in error, and otherwise stays as the person leaves it (row EL5). "Closed otherwise" taken to the letter would stop anyone opening it to add a first answer.
  - Cut, as ruling 9 allows: the small calendar in the assets card. Its key needs words the rulings do not allow.
  - Tests changed in path, none weakened: the Tab-stop rows K1, B12 and C11 walk into the fold through its summary; about 20 rows open the fold before a field inside it; GL9's Enter half expects the wide column; `domStops` skips controls inside a closed fold. New rows EL1 to EL12.
  - Review: two independent reviewers, a fix round and a recheck that found nothing left (reviewer agents, Fable 5.2; builder Opus 5.5). Fixed: the fold's sign vanished under forced colours; a contrast pair without a pinned test; 76 pixels of empty space above the buttons; the `$` not painted in one state.
  - Differences from the mockup that remain on Enter: no small calendar; the app's own words (for example "Plan dates", "Money I have now", "Review my money picture", "Usable total"); a chosen segment or ticked pill takes the pressed fill with the native control visible, not a solid ink fill, because the focus ring on ink would fail contrast; an amount that comes back from a saved draft shows as "$140" in the box and then no separate `$` is drawn; bank accounts is an extra section; the fold holds full sections, not chips; the error summary sits above the buttons; on a phone the assets strip is not sticky; two columns from 1024.
- 2026-12-06: the first-load limit is raised from 215,000 to 220,000 bytes ahead of stage E, on the owner's standing word; the first load is 212,423 bytes.
- Stage E done 2026-12-06: `vp run check` exit 0 on the working tree over d9468ba (2155 unit tests in 113 files, 5 todo; export checks pass at 213,771 of 220,000 bytes; Chromium 742 passed, 2 skipped; WebKit 740 passed, 4 skipped; a11y coverage verified). The stage was interrupted once by a dropped session; a second builder verified the unfinished work and completed it.
  - Built: desk, paper, tint and sheet-shadow tokens with print resets (T21, T26); the sheet preview as paper on a desk, keeping the two routes (ruling 2) and EU17's button order; the California food page's ZIP card, county route card and food part, and the routes screen's places, as cards, with every word, source and link kept; the week sheet's lead card and ruled tick lists; About as cards under a rule; Continue my work's form summary in the shared error look; copy-by-hand's and the error screen's lines on a card. A pass over all 17 screen states at 320, 768, 1280 and 1440 found one fault, two closing buttons sharing a line on Update from today, now fixed.
  - Print: page counts and text for Dana's sheet, Renee's sheet and the blank sheet are identical to the build before this stage (4, 4 and 10 pages), as are copy-by-hand and the route card. A person's printed food steps did not change.
  - One decision by the coordinator after review: the week calendar inside the paper could not show whole beside the controls, so from 80em the sheet inside the paper is shown at 0.8 scale beside its controls (the mockup's small-type paper), and from 64em up to 80em the controls sit above the desk with the paper at full size and wide enough for the week. This is a second, screen-only step for this one screen. Rows SL7 and SL8.
  - Review: two independent reviewers (behaviour, print and tests; likeness from 68 screenshots) and one fix round (reviewer agents, Fable 5.2; builders Opus 5.5). Fixed: the cut calendar; the current tab's pill cramped below 64em (fluid side padding, row SC6); outside links sitting 32 to 39 pixels under their line in the food cards (row FL6); an assertion that could not fail (SL1).
  - New rows: SL1 to SL8, FL1 to FL6, SC1 to SC6. No existing test was rewritten and no Dana or Renee value changed.
  - Differences from the mockup that remain on these screens: the tick list is its own screen, not beside the paper, and there are no page tabs; the food pages keep the single 36rem column, the route card's channels are stacked without thin rules, and the ZIP button sits under its field; the "Somewhere else" result is not in a card and its long button label wraps; the fictional examples are not in cards; About's "Back to start" is a primary button; the error screen's and copy-by-hand's type is a step smaller; printing the food page or About straight from the browser now shows the cards' borders (the product's own printed pages are unchanged).
- Ticket 55 done 2026-12-06: all five stages are committed (74dc275, 1f0cad1, 8109eff, 09d69db and the stage E commit). The differences from the mockup that remain are listed stage by stage above, for the owner's read at Gate 3. Not done by any stage: the mockup's tick list beside the paper; Enter's small calendar; separate rounded day cards on the calendar; a real screen reader pass on the new layouts.
