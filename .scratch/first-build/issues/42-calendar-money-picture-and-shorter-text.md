# 42: Calendar money picture and shorter text

**What to build:** The owner-reviewed redesign mockup of 2026-12-02, built into the real screens. On the money picture a month calendar replaces the long day-by-day list. Each day is one cell, neutral when the money holds, hatched with a minus sign and the word "short" when it does not, with the first short day marked and nothing green anywhere. A "Show as a list" button swaps in a real table, which is also what a screen reader gets. A day panel under the calendar shows the selected day's money left and its debits, and a "Choose cash or card" link on a cost that has no pocket opens that cost's editor on Enter and comes back to the same day. The money counted, how long it lasts and the cost list become one short "Assets" block. With no cost listed the lead reads "I can't tell yet." The Enter screen gains an "Assets so far" card, a one-line strip on a phone. Across Enter, the money picture and the week sheet, each section gets a heading and one short purpose line, the repeated "nothing is saved" and "leave a box blank" sentences go, caveats stay beside their figures as a dagger and one legend line, and the long counting paragraph moves to About and limits. The printed week sheet carries the same calendar, headings and lines, and its pages shrink. No figure, day or date is worked out differently.

This ticket is a draft for the owner. The mockup was made with "ignore the design rules for now", and it conflicts with `DESIGN.md` in 20 places, listed below with a proposal for each. Nothing here is built until the owner has answered the numbered Questions, approved every row of Strings word for word and said where the ticket sits in the schedule.

**Blocked by:** 10, 14, 15, 23, 36, 38

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** c8d632d25c3f1cb5c9776510a886a088cb99d99f

**Phase:** 3

**Verify:** 2

The blockers are all done tickets. The phase and where 42 sits in the build order are proposals, Questions 1 and 21.

**Decision references:** the owner's review of the mockup on 2026-12-02 and its wording change of 2026-12-03 (`.scratch/first-build/team/mockups/2026-12-02-redesign/SPEC.md`, "Revision" and "Wording change 2026-12-03"; the round table `.scratch/first-build/team/2026-12-02-redesign-mockup.md`); `DESIGN.md`: Layout, Colour, Type, Words, Screens, States, Print, Interaction and accessibility, Ease of use (UX1, UX4, UX5, UX6); `CONTEXT.md` row 62 (the lead) and rows 38, 39, 67; spec: Forecast rules, Sheets and print, Shared parts and accessibility, Privacy by construction; product invariants 1, 2, 4 and 5; authored-content rule 6. Tickets 10 (money picture), 14 and 15 (Enter), 23 (week sheet), 36 and 38 (how long my money lasts, whose words this ticket shortens). The food screen of the mockup is tickets 39 to 41 and is not here.

## What the owner approved, and what is not approved

Approved in the mockup, in the owner's words as the planning session recorded them (2026-12-02 and 2026-12-03):

- A1. A month calendar replaces the day-by-day list on the money picture. Neutral cells. A short day gets a hatch, a minus sign and the word "short". Nothing is green. The first short day is marked. "Show as a list" keeps a real table for screen readers. The calendar shows All money only: there are no per-pocket Cash and Card day views.
- A2. Less text. Each section gets a heading and one short purpose line under it. Long instruction paragraphs and repeated "nothing is saved" lines go. A caveat stays beside its figure (a dagger and one legend line). Fine print moves to one "About and limits" sheet.
- A3. The day panel: "Money left" as the main heading; "Debits" with the sub-heading "(Money leaving on this day)"; the costs listed; a "Choose cash or card" link that opens that cost's editor with a "Pay it from" choice (Cash, Card disabled with a hint when the card is not counted, Not chosen yet), then a status line and "Back to my money picture", which restores the selected day.
- A4. The tray: an "Assets" heading above "Counted <date>". How long it lasts: "Covers your listed costs for N days." and the sub-line "(Money runs short <first short day>)", which for Dana is "(Money runs short Fri Dec 11)". The costs as an accordion with a caret.
- A5. Enter: an "Assets so far" heading and the phone strip.
- A6. The printable sheet carries the same headings and lines. The old page 3 folds onto page 2 (Dana: 2 pages).
- A7. With no cost listed, the headline reads "I can't tell yet."

Not approved, and so not in this ticket (each has a default below; the ones that need a word are Questions): the top navigation tabs and "Step N of 2"; the Start screen's two doors; the merged tick-list-and-preview on My week sheet; the "Also note down" fold on Enter and the numbered stages; the month in the "Assets so far" card; the mockup's headline order (poster-sized first short day first); the "Start food assistance" button on the money picture (DESIGN.md UX4, no ticket yet); "Add a cost on this day"; the handwritten ring, shadows, cards, serif display type, colours and every animation; a dialog for About and limits; the extra footer line "Nothing is saved. Reloading clears it."; the Food screen (tickets 39 to 41).

## Size and schedule risk

Size, my estimate and unverified: large. It is about the size of tickets 36, 38 and 23 together. It adds one domain function, one calendar model, three money picture components, an Enter card and an editor round trip, a sheet block kind and print rules, and it rewrites the wording of "How long my money lasts" in every place tickets 36 and 38 pinned it (about 35 rows of `words.test.ts`, 12 of `money-picture.test.ts`, 12 of `week-sheet.test.ts`, 16 browser rows). Serial build with one independent review and a rendered look at 320, 360 and 1280 pixels and at 200 percent text: 2.5 to 4 working days.

The dates, as the owner has now set them. Today is Thu Dec 3. The owner said "the whole project, there is other things i want to add change, but lets focus on finishing this and the foodbank stuff today" and, before that, "we have till dec 10th". I read that as: the whole project ends Thu Dec 10, and today's work is this ticket's draft and tickets 39 to 41. The spec's gate dates are not changed here; the coordinator records the date change.

Plan for building 42 on Fri Dec 4 at the latest, once the owner approves it, with 39 to 41 already built by the other agent in `src/`. On that plan 42 is built Dec 4 to 6 and reviewed by Dec 7 or 8, which leaves Dec 8 to 10 for the audits and walks (tickets 30, 31, 32, 34, 37) and Gate 3 (35) on a build that has stopped changing. The queue behind it, tickets 16 to 22 and 26 to 29, still needs about six serial days of its own, so something in it is cut or shrunk under the spec's Scope control table. That is the real cost of 42, and I do not choose what.

The risk of building and reviewing 42 in that window, plainly. It is the largest change to the most-pinned screens (about 75 rows of wording, about 30 files, run in Chromium and WebKit). It lands on the files that tickets 17, 19, 20 and 22 extend, so those four either build after it on the new headings or are rebuilt. If 42 is not built and reviewed with its checks passing by the evening of Dec 8, the audits run on a moving build. The cut then is 42a only: the text pass, the Assets block, the Enter card and strip and the "I can't tell yet." state, with the calendar, the panel and the sheet calendar left out (Question 1). Still unverified at any date: a real phone, a screen reader, a printer, and the five-person test.

## Acceptance

Nothing below is built before the owner approves the Strings and answers the Questions. A box is ticked only with a test that ran and passed.

- [x] The owner has approved each row of Strings, answered the five questions that block building (1, 2, 3, 8 and 21) and either accepted or changed the defaults listed under "Defaults taken". The date and the owner's words are in Comments. A string the owner rewrites is changed in the Strings table and in its rows first.
- [x] `calendarDays` returns the per-day combined, cash and card figures from `stepLedgers`, so no figure is worked out a second way. `how-long.ts`, `forecast.ts` and their tests are not edited. Every row of `how-long.test.ts`, `forecast-fixtures.test.ts` and `apply.test.ts` passes with no expected value changed (rows CD1 to CD6).
- [x] The lead of the money picture keeps its order and labels (the combined end figure, the first short day, the earliest single-pocket shortfall directly beneath), as `CONTEXT.md` row 62 says, until the owner answers Question 8. The new line under it, `Covers the costs you listed only.` and `Not an all-clear.`, shows whenever a calendar shows (rows CM1, CM2).
- [x] With no cost listed and no short day, and with no cash figure, the lead reads the "I can't tell yet" lines and the calendar is replaced by its placeholder. With no cost listed and a short day (a withdrawal fee larger than the money counted), the short lead and the calendar show as they do for any short day (rows CM4, CM5, CM9).
- [x] The calendar is a native `<table>` with a caption, one row per week and Sunday first (Question 3), one cell per day. Each day cell holds one `<button>` with a full accessible name (the day, its money left, "leaves something out" when partial, "first short day", "after the plan ends", one-off costs). Days before the day counted, and days after the last figure, are not buttons and carry no figure. Weeks run from the week of Day 1 through the week of the last figure day, which is the plan end or the first short day, whichever is later. Rows CM2, CM3, CM6, CM13, CM15.
- [x] A short day has the hatch, a 3 pixel Ink border, the minus sign and the word "short" (the word is part of the figure the domain returns). The first short day has a second, distinct mark that is not colour, not motion and not an icon: a double border, named in the key and in the cell's name. No cell is green, red or ticked, and a cell that holds exactly $0 is neutral (row CM6). A figure that leaves something out carries a dagger and the cell's name says so. Rows CM3, CM6, CB6.
- [x] One legend line stands directly above the table when any figure leaves something out. It is the dagger and each distinct line the figures carry, in the words the domain already gives (W14). The table has `aria-describedby` pointing at it. Rows CM3, CB6.
- [x] A cell that cannot hold its figure at the current width or text size makes the calendar render as the list, with the line W16. At 320 pixels the table runs into the page gutter so each cell is at least 44 by 44; the fixture finds no control under 44 by 44 and no sideways scroll at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text (rows CB5, CB11).
- [x] The calendar has one Tab stop (the selected day). The arrow keys move by day and by week, Home and End go to the ends of the row, and Enter or Space selects. Tab leaves it. The default selection is the first short day, or Day 1 when none. Selecting a day updates the day panel, which is a polite live region announced once per selection (rows CB2, CB3).
- [x] "Show as a list" swaps the calendar for a table of one row per day, "Day, Money left", with the figures as the calendar shows them. The button's label changes and it has no `aria-pressed`. Focus stays on the button. The list holds the same rows as today's day table (row CM14).
- [x] The day panel shows the selected day's heading (`dayLabel`), "Money left", "Debits" with "(Money leaving on this day)", each cost of that day, and a pay-expected day shows the pay lines the screen has today. "Choose cash or card" shows only on a cost that can be paid by cash or card and has no pocket. A cost that needs a bank, has an unknown route or is set to an unusable card shows its reason in the domain's words and no link. Rows CM2, CM10, CM11, CB1.
- [x] "Choose cash or card" opens Enter with that cost's row open and focus on its "Paid from" choice. Card is disabled with the hint W48 when the card is not counted. After the choice the status line and "Back to my money picture" show. "Back to my money picture" runs the same path as "Review my money picture", so one commit path exists; an error stays on Enter. The picture then shows the same day selected. The selected day and the cost to open live in the memory `Subject`, never in the address, the history state or storage. Rows CE5, CE6, CB4, CB10.
- [x] The tray is one block: "Assets", "Counted on <day>", Cash, Card, the card access line, Usable total with its dagger, then "How long it lasts" and "Costs (n)" as a closed `<details>` that lists today's cost lines and, when it has any, the carried daily costs. A partial answer opens with "These figures leave something out." (UX1) and the rule of its five readings in ticket 38 stands (rows CW1 to CW10).
- [x] Nothing the mockup dropped is dropped here. "Payment method unresolved", "Cash and card", "Owed later", "No date yet", "Pay I expect", the withdrawals that stop counting and the pocket shortfall under the lead stay, each with the heading and at most one short purpose line it has today (see the table "What the mockup leaves out").
- [x] Less text, built on Enter, the money picture and My week sheet only. The Enter introduction and every instruction paragraph that only repeats another line go; each section has the heading and the one purpose line of Strings. Caveats that qualify a figure stay beside it. The long counting paragraph moves to About and limits under "How days are counted", unchanged in words (W55). No sentence that qualifies a figure is removed. Rows CB12, CB13.
- [x] Enter gains "Assets so far": Cash, Card, Usable total and what the figure leaves out, and the number of costs listed. It shows a total only when `submitEntry` would accept the form, computed by the same commands the Review button runs, so it cannot disagree with the picture. Until then it shows what each box holds and "no figure yet" for the total. It never states a first short day. On a phone it is a one-line strip that opens (rows CE1 to CE4, CB8).
- [x] The week sheet's sections carry the headings of W49 to W54 and a calendar block in place of the day table. Section ids, `WeekSheetOptions`, the return lines, the Check line and the copy-by-hand text do not change. The sheet's short cell is a heavy border with the minus sign and the word, with no fill. The row "How long it lasts" and the legend print as the screen reads them. Rows CS1 to CS7.
- [x] Dana's printed sheet is measured before and after and both page counts are in the Done note. The owner's hope, from the mockup, is 2 pages. If the real sheet needs more because it keeps rows the mockup dropped, the Done note names them and asks. No caveat, row or section is cut to reach 2 (row CS5).
- [x] Every new or changed string is checked against `bannedPhrases` by a test (row CW11). Each one is in Strings.
- [x] Nothing here writes to storage, the address, the title, the console or an error message. `Subject` gains two memory-only fields. A typed value reaches no new place. The working name of the site appears in no file this ticket adds or changes. The privacy guard passes with the new suite.
- [x] Axe labels in the new browser rows come from the closed list of `e2e/accessibility-fixture.ts` (screen id and state): `picture/filled`, `picture/partial`, `picture/unresolved`, `picture/empty`, `enter/filled`, `enter/partial`, `week-sheet/filled`, `sheet/filled`, `sheet/partial`, `sheet/fictional`. No label is invented.
- [x] The named checks pass: `vp run check`, which runs the unit files listed in Target files and the browser suites `money-calendar` (new), `how-long`, `fictional-example`, `enter-balances`, `review-fixes`, `week-sheet` and `guest-paths`, in Chromium and WebKit.
- [x] Every row of the I/O table has a test that ran and passed, and each expected value is a literal written in the row. The Dana and Renee tables are test oracles: a failing figure stops the ticket and asks the owner. It never edits an expected value.
- [x] After the owner approves it, `DESIGN.md` and `CONTEXT.md` are changed as the section "Proposed changes to DESIGN.md and CONTEXT.md" says, in their own commit before the code, as ticket 38 did.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Change |
|---|---|
| `src/packages/domain/calendar-days.ts`, `calendar-days.test.ts` | New. `calendarDays(input)`: the per-day series from `stepLedgers`. Rows CD1 to CD6 |
| `src/packages/domain/words.ts`, `words.test.ts` | `HowLongText` gains `covers`, `runsShort`, `carryClause` and loses `answer` and `firstShortAfterPlan`. `describeHowLong` returns the new lines. The words of W27 to W33 and the paper strings W57 and W58. Every row that asserts a whole `HowLongText` is rewritten (see Tests whose pinned wording changes) |
| `src/packages/domain/index.ts` | Export `calendarDays` |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts` | Add `calendar`, `legend`, `panel` and `tray` to the model. `noShortLine` and the lead take W1 to W9. Rows CM1 to CM15, CW1 to CW11; M17 to M24 and EU12, EU13, EU26, EU29 rewritten |
| `src/ui/screens/money/money.tsx`, `money.module.css` | The new layout. Split into `calendar.tsx`, `day-panel.tsx`, `tray.tsx` beside it |
| `src/ui/screens/money/calendar.tsx`, `day-panel.tsx`, `tray.tsx`, `calendar.module.css` | New |
| `src/ui/parts/projected-amount.tsx`, `projected-amount.module.css` | Add the dagger form of a figure and a `Legend` that prints each distinct line once. The lead and the pocket figures keep `ProjectedAmount` and its lines |
| `src/ui/shell/memory.tsx` | `Subject` gains `day: string \| null` and `editCost: string \| null`. `emptySubject` gains `null` for both. Neither is written to the history state |
| `src/ui/shell/resolve-entry.test.ts` | `emptySubject` rows keep passing; add one row that neither field reaches the history state |
| `src/ui/screens/enter/enter.tsx`, `enter.module.css`, `costs-section.tsx` | The purpose lines; the Assets card and strip; open the cost named by `editCost`; the Card option disabled with W48; the status line and the way back |
| `src/ui/screens/enter/assets-so-far.ts`, `assets-so-far.test.ts`, `assets-so-far.tsx` | New. Rows CE1 to CE4 |
| `src/ui/screens/enter/entry-form.ts`, `entry-form.test.ts` | Expose a pure `tryReview(draft, session)` that returns the session `submitEntry` would produce, or null. Rows CE2 |
| `src/packages/sheets/types.ts` | Add the block kind `calendar` (the model is frozen: a kind may be added, never renamed or removed). `Cell` is unchanged |
| `src/packages/sheets/week-sheet.ts`, `week-sheet.test.ts` | Headings W49, W53, W54. The calendar block replaces the day table. `howLong` rows follow W27 to W33. Rows CS1 to CS7; S12, S13, S14, S19, S29 to S36, S34 and EU9 to EU11, EU27 and the paper halves of EU28 and EU29 rewritten |
| `src/packages/sheets/to-plain-text.ts` | The `calendar` kind is handled in the exhaustive switch. It is not copy-by-hand, so no text changes (row CS4) |
| `src/ui/parts/sheet-view.tsx`, `sheet-view.module.css`, `src/ui/styles/print.css` | Render the calendar block; paper short cell has no fill; weeks do not split across pages |
| `src/ui/screens/week-sheet/week-sheet.tsx` | The tick label W53; the purpose line |
| `src/ui/screens/about/about.tsx` | The section W55 |
| `e2e/money-calendar.spec.ts` | New. Rows CB1 to CB13 |
| `e2e/how-long.spec.ts`, `e2e/fictional-example.spec.ts`, `e2e/enter-balances.spec.ts`, `e2e/review-fixes.spec.ts`, `e2e/week-sheet.spec.ts`, `e2e/guest-paths.spec.ts` | Edited rows, as listed below |
| `DESIGN.md`, `CONTEXT.md` | After approval, as proposed below |

Not touched: `forecast.ts`, `how-long.ts`, `return-values.ts`, `types.ts` of the domain, `app.config.ts`, the screen registry and `screen-ids.ts` (no screen id is added), `src/packages/content/`, `blank-week-sheet.ts` and its tests (the blank sheet keeps its fixed wording, Question 16), the PRD.

## Where the mockup conflicts with DESIGN.md

The mockup was made with the design rules switched off. I read DESIGN.md line by line against it. Each row gives a proposal; the owner chooses. "Build" means the build follows DESIGN.md and the mockup's look is not built. "Change" means DESIGN.md would be edited, as a proposal, after approval.

| Id | The mockup | DESIGN.md says | Proposal |
|---|---|---|---|
| C1 | Two columns at 1280: calendar left, tray and day panel in a sticky right column. Enter and the week sheet are two columns too | Layout: "One column up to 36rem wide, left-aligned, on every screen size. A wide screen gets margins, not a second column" | Build: one column. The tray and panel sit under the calendar, which is the mockup's own phone order (headline, calendar, panel, tray). A 36rem column gives 77 pixel cells at 1280. No change |
| C2 | Cream page, navy ink and buttons, a vermilion ring, rounded cards, offset shadows | Colour table (Paper, Field, Ink, Action green, Rule, Field border). "There is no red". "No shadows, cards" | Build: DESIGN tokens only. The hatch is Ink lines on Field, with a contrast check added to `tokens.test.ts` for figure text over it. Change: add the hatch and the double border to the Colour section |
| C3 | Serif display headings, a poster-sized first short day, a 24 pixel serif figure | Type: one system font stack, three registers, figures 1.5rem, headings 1.75 and 1.25rem | Build: system stack and the three registers. The first short day keeps the lead's figure size. No change |
| C4 | Ring drawn around the first short day (animated SVG), caret and chevron icons, a logo | "No icons that carry meaning alone", "no animation" | Build: no ring. The first short day is the double border, named in the key and the cell's name. The caret is the `<details>` marker beside the word "Costs", decoration only. No change |
| C5 | Cells ink in over 150 ms, the ring draws over 400 ms, a value flashes when it changes, the Assets so far strip is sticky | Interaction: "Nothing moves. There are no transitions" | Build: nothing animates. The strip is sticky only when the viewport is at least 40rem high, so it never covers content at 200 percent text. Change: add one sentence allowing a one-line strip on Enter |
| C6 | The headline leads with the first short day as a poster date, then "Ends the plan −$37 short" | `CONTEXT.md` row 62: the lead is the combined figure and the earliest single-pocket shortfall sits directly beneath; ticket 36 and 38: "the lead is unchanged"; Screens table lists the pocket shortfall | Build the lead as it is, with W8 and W9 beneath it. The mockup's order is Question 8. If the owner takes it, row 62, ticket 36 and about 14 rows that pin `END_LABEL` change |
| C7 | "Start food assistance" is the filled primary button and "My week sheet" is outlined beside it. "Print a blank week sheet" is gone from the picture | One primary button per screen, full width. UX4: "My week sheet" stays primary, "Start food assistance" sits beneath it, above "Print a blank week sheet" | Build: the buttons as they are today; UX4 has no ticket and is not built here (Question 15). No change |
| C8 | Top navigation tabs "Enter, Calendar, Week sheet, Food" and "Step 1 of 2" | A strip with the app name and FICTIONAL; the foot offers printing and clearing | Not built. Not in the approved list. No change |
| C9 | Days are written by date alone: "Counted Tue Dec 1", "Fri Dec 11", "(Money runs short Fri Dec 11)", and cells show "Dec 11" | Words: "A day is always written with its number and its date: 'Day 5, Sat Dec 5'" | Build: every sentence keeps number and date ("Counted on Day 1, Tue Dec 1"; the panel heading "Day 11, Fri Dec 11"; a cell's name). One exception, the owner's own text of 2026-12-03, "(Money runs short Fri Dec 11)", because the calendar above it shows the day. Cells show the date; "Day N" is in the name and the panel. Change: write that exception. The alternative, "(Money runs short Day 11, Fri Dec 11)", is Question 11 |
| C10 | A dagger on every partial figure and one legend line, "† Leaves out: ..." | States, Partial: "The figure keeps a line that names what is missing: 'does not include' ..." and `ProjectedAmount` sets a figure and its lines in one element | Build: the dagger form where space is tight (cells, the panel, Assets, Assets so far) with the legend once beside it, in the existing words "does not include: ...". The lead and the pocket figures keep their lines under them. Change: add the dagger form to Partial. "Leaves out:" is Question 13 |
| C11 | The "Payment method unresolved" section is gone. A cost with no pocket is "no pocket chosen" in the day panel with a "Choose" link | States, Unresolved: "listed under its own heading and counted in the combined gap". Invariant 2: a route that needs a bank or is unknown stays unresolved and is never assigned to cash | Build: keep the section. The link appears only on a cost payable by cash or card with no pocket. A cost that needs a bank shows its reason and no link. No change |
| C12 | No pocket shortfall under the lead, and no per-pocket end figures | Screens: the picture shows "the earliest single-pocket shortfall directly beneath"; CONTEXT: cash and card stay separate | Build: keep the lead's pocket row and the "Cash and card" section. Only the calendar is All money, as A1 says. No change |
| C13 | Expected pay is a dashed cell only when its date has no day row; with a row (a 21-day plan, or a day after the plan) no pay marker is drawn at all | Screens: the picture shows expected pay as not counted | Build: a pay-expected day inside the grid carries the tag in its cell as well as its figure; a pay date outside the grid is in "Pay I expect". The section stays. No change |
| C14 | Focus lands on the "Pay it from" radio after "Choose cash or card" | Interaction: "A screen change moves focus to the new heading and updates the page title" | Build: the title updates and the polite status line says "Editing Food." (W45 family); focus goes to the named field. Change: add the exception "when a link names a field, focus goes to that field" |
| C15 | Cells are 45 by 56 pixels at 390 wide, "short" dropped in 56 pixel cells, long figures not tested | Interaction: every control 44 by 44; 320 pixels and 200 percent text with no sideways scroll; no text under 1rem. Seven columns in 288 pixels are 41 pixels each; a figure such as `−$1,234.50 short` is wider than any cell | Build: the table runs into the gutters at 320 so cells are 45 pixels; a cell that cannot hold its figure at the text size in use makes the calendar fall back to the list (W16). Change: add the fallback. Question 17 (a default, not blocking) |
| C16 | The paper calendar has a hatch and an "Actual:" line in each day | Print: "no fills", 1px rules, write-in lines at least 8mm apart, "a day-by-day table with a blank 'actual' column", rows and sections do not split across pages | Build: paper has a 2 pixel border, minus and the word, no hatch; each day has an "Actual:" write-in line in a cell tall enough that no two lines are under 8mm apart; a week never splits. Change: the week sheet carries a calendar with a blank line for each day in place of the table |
| C17 | Headings "Assets" and "Debits" | Words: "Labels are written in the person's own voice ... the short word"; authored-content rule 6: no eligibility claim | Build the owner's words. "Debits" has its gloss "(Money leaving on this day)". "Assets" is the word agencies use for what a person owns when deciding eligibility; the sheet states that it is a self-count: the rule-7 line "I counted these amounts myself. The agency decides what it needs." stays on the application section. Question 9 |
| C18 | No visible title: the first screen is the headline, with an unseen "My money, day by day" | Words and Screens name the screen "Will my money last?"; the title and focus rule | Build: the title and heading stay "Will my money last?" until Question 2 is answered. No change |
| C19 | "Nothing is saved. Reloading clears it." in the foot of every screen, a native dialog for About | Screens: Start must show that a reload loses work; the foot offers printing and clearing; About is a screen | Build: Start keeps its sentence; Enter, the picture and the sheet screen lose theirs (A2); no new foot line (Question 20); About stays a screen. No change |
| C20 | The Enter screen is two columns with a numbered stage card and an "Also note down" fold | Layout, Screens (Enter) | Build: the screen's sections as they are; only the purpose lines, the Assets card and the strip. No change |

## What the mockup leaves out, and the build keeps

| Id | Left out of the mockup | Why it stays |
|---|---|---|
| K1 | The earliest single-pocket shortfall under the lead and "Cash runs short first after the plan" | DESIGN Screens; Dana's pre-withdrawal row and AC3 depend on it. After "Choose cash" for Food, Dana's cash pocket runs short first on Day 9, two days before the combined figure (row CB4) |
| K2 | "Cash and card" at the end of the plan, with the lines on each | Cash and card stay separate (invariant 2). For Dana the cash figure leaves out Food and Contact until a pocket is chosen |
| K3 | "Payment method unresolved" | C11 |
| K4 | "Owed later", "No date yet" and the withdrawals that stop counting | Partial results name what they leave out; a deferral is shown as owed, not as savings |
| K5 | "Pay I expect": the day, amount, usable day, route and confirmed lines | The pay is shown as not counted. The cell tag alone cannot hold its amount or usable day |
| K6 | The full cost lines: kind, date range, "Can be paid by", "Paid from" | They go in the closed "Costs (n)" list; only their position moves |
| K7 | The carried daily costs and the assumption that daily costs go on after the plan | The "How long it lasts" answer past the plan end rests on it. W32 says it in one line; the list is in the Costs fold |
| K8 | "These figures leave something out." (UX1) before the answer | The owner approved it on 2026-12-02. A partial "Covers your listed costs for 10 days." read alone would be the reassurance UX1 removed |
| K9 | The counting paragraph and the closing sentence on paper | The paper has no About page. The counting paragraph stays on paper unchanged (Question 16) |

## Build notes

**Domain.** `calendarDays(input: ForecastInput): CalendarDays | null` runs `stepLedgers(input, 180)` and returns one entry per day from the day the money was counted (`asOfDay`) through the later of the plan end and the first combined short day, never past Day 180: `{ day, date, combined, cash, card, oneOff: CostId[] }`. A one-off cost is a cost with a single known date. `null` when the combined starting figure is unavailable, as `howLong` does. `how-long.ts` is not edited, because adding a field would change every whole-result row of ticket 36. Figures are formatted by `formatMoney` and nowhere else.

**Words.** `describeHowLong` keeps its rules for `partialNote`, `leftOut` and `pocketAfterPlan`, and changes only the sentence:

- `covers` is W28 for `lastCovered` N days after the day counted, W29 when nothing is covered, W30 when no day in the 180 is short, and the no-figure words of ticket 36 (`No figure yet, so how long my money lasts cannot be worked out.`) when `how` is null.
- `runsShort` is W31 with `formatDate` of the first short day, or null when none. It uses `formatDate` for a day inside and after the plan alike, so for Y it reads `(Money runs short Thu Dec 17)`.
- `carryClause` is W32 when `carried` is not empty, else null.
- With no cost listed and no short day, `covers` is not shown: the lead says W1 and W2. The sheet row prints W57. With no figure the row prints W58.
- The sentence that named the pocket (`Cash runs short first on Day 5, shown above.`) goes from the answer, because the lead holds that row; the row `pocketAfterPlan` keeps its words. `firstShortAfterPlan` goes, because the calendar's first-short cell and `runsShort` hold the same facts.
- `howLongHeading` is `How long it lasts` (W27). The term in `CONTEXT.md` stays "How long my money lasts".

**Money picture.** Order, one column: heading, the example note, the plan line, the lead, W8 and W9 (when a calendar shows), the calendar section, the day panel, the tray (Assets, how long it lasts, costs), then the sections the screen has today that the mockup dropped (unresolved, cash and card, owed later, no date yet, pay I expect), then the buttons exactly as today. The "How long it lasts" block, in order: the note when partial, the covers line, the sub-line, the carry clause, the pocket-after-plan row when present. `leftOut` lines are the legend beside Assets, once.

**Calendar.** Weeks start Sunday (Question 3), so Dec 1, 2026, a Tuesday, has two leading cells (Nov 29, Nov 30), muted and not buttons. The first of a month shows its month name ("Jan 1"). The caption is the month and year, or "December 2026 to January 2027" when the grid crosses. A day before the day counted, and a day after the last figure, is a muted non-button. Cells show the date, the figure (with the dagger when partial) and, when they fit, one-off costs. A one-off cost is always in the cell's name and in the panel; the cell shows it only as a bar, because a 45 pixel cell has no room for "Family contribution −$60".

**Selected day.** Held in the Money component and copied to `Subject.day` when the person leaves for Enter through "Choose cash or card". It is a memory value, never in the history state, which a reload keeps. On return the day is selected if it is still in the grid, else the default day. Rows CE6, CB4, CB10.

**Enter.** `tryReview(draft, session)` is pure: it runs `submitEntry` and applies its commands to a copy of the session, returning the session or null, and never dispatches. The card calls it on each render. A figure appears only when it returns a session, and then it is `toForecastInput`'s usable total, formatted by `formatMoney`, the same value the picture shows after Review. "Back to my money picture" calls the same `review` function as the Review button.

**Sheet.** The `calendar` block is `{ kind: 'calendar'; caption: string; weeks: CalendarCell[][]; legend: string | null }` with `CalendarCell = { date: string | null; figure: Cell | null; tags: string[]; actualLine: boolean }` and is built from the same `calendarDays`, so the screen and the paper cannot disagree. A cell's text is the date, the figure and the tags in that order.

## Strings

Every user-facing sentence this ticket adds or changes, word for word. The owner approves each row. "Today" is what the build says now. "Mockup" is what the mockup says when it differs. A pattern's braces are filled by the build. Where I took the mockup's text, the Mockup column is empty. Where I changed it, I say why.

| Id | Where | Text | Today / mockup |
|---|---|---|---|
| W1 | Lead, no cost listed and no short day | I can't tell yet. | Today: `No short day shows yet. These figures leave something out.` |
| W2 | Under W1, no cost listed | Add a cost to see when money runs short. | |
| W3 | Under W1, no cash figure | No cash figure yet. Enter the amount to fill in the days. | Mockup: `No cash amount yet. Enter it to fill in the days.` I changed it: a person who chose "I don't know the amount" has not left it unentered |
| W4 | Button under W2, opens Enter on a new cost | Add a cost | |
| W5 | Button under W3, opens Enter | Enter cash | |
| W6 | Placeholder where the calendar would be, no cost | The days fill in once a cost is listed. | Mockup: `Tue Dec 1 to Mon Dec 14. The days fill in once a cost is listed.` I took the dates out, because the plan line above holds them with their day numbers |
| W7 | Placeholder, no cash figure | The days fill in once the cash amount is entered. | Same cut |
| W8 | Under the lead, when a calendar shows | Covers the costs you listed only. | Today: `These figures cover the listed costs only. They are not an all-clear.` at the foot |
| W9 | Under W8 | Not an all-clear. | |
| W10 | Calendar section heading, and the list's caption | Money left at the end of each day | Today: the section is `Day by day` and the caption is this text |
| W11 | Toggle button | Show as a list / Show as a calendar | |
| W12 | Calendar caption | {Month Year}, or {Month Year} to {Month Year} | |
| W13 | Key | Short / First short day / Pay expected, not counted / After the plan ends / One-off cost | |
| W14 | Legend line, once, above the table and beside Assets | † {each distinct line the figures carry, one under another, for example `does not include: card money, access not confirmed`} | Mockup: `† Leaves out: card money, access not confirmed.` I kept the domain's words (Question 13) |
| W15 | A day cell's accessible name | {dayLabel}, money left {figure}{, leaves something out}{, first short day}{, after the plan ends}{, pay expected, not counted}{, one-off cost: Contact −$15} | Mockup: `Fri December 11, day 11, money left minus 7 dollars, short`. Mine keeps `dayLabel` and the domain's figure |
| W16 | Line above the list when the calendar falls back | Showing as a list because the calendar does not fit at this text size. | New |
| W17 | Panel, main heading | Money left | |
| W18 | Panel, second heading | Debits | |
| W19 | Under W18 | (Money leaving on this day) | |
| W20 | Panel, a day with no cost | No costs this day. | |
| W21 | Panel, a cost line | {label} −{amount} ({how}), where {how} is `cash`, `card`, `cash or card, not decided`, or the domain's reason (`needs a bank or another way to pay`, `way to pay not known`, `set to card, and no card can be used`) | Mockup: `(cash or card, no pocket chosen)`. Mine uses the words the form uses ("Not decided") |
| W22 | Panel, link on a cost payable by cash or card and not decided | Choose cash or card | |
| W23 | Panel, a day after the plan | After the plan ends | Mockup: `Day 16, after the plan ends` |
| W24 | Panel, the pay-expected day | Pay expected, not counted. then the five pay lines the screen has today, then `Expected pay is not in any figure on this page.` | Mockup: `Amount, method and day it can be used: I don't know.` and `Not counted in any figure on this page.` I reused today's lines, because the amount can be known |
| W25 | Tray heading | Assets | Today: `Money counted` |
| W26 | Under W25 | Counted on {Day 1, Tue Dec 1} | Mockup: `Counted Tue Dec 1`. Today's words kept (C9, Question 11) |
| W27 | Tray block heading and the sheet row | How long it lasts | Today: `How long my money lasts` |
| W28 | Covers line | Covers your listed costs for {N} days. (`for 1 day.` when N is 1) | Today: `My money covers the costs I entered for N days from the day I counted it, through Day 10, Thu Dec 10. The first short day is shown above.` |
| W29 | Covers line, short from the first day | Short from Day 1. | Today: `My money does not cover the costs I entered from the day I counted it.` |
| W30 | Covers line, no short day in the 180 | Covers your listed costs through the 180 days counted. | Today: `None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1, through ...` Question 5 |
| W31 | Sub-line under W28 and W29 | (Money runs short {Fri Dec 11}) | The owner's text of 2026-12-03 |
| W32 | After the covers line, when a daily cost goes on past the plan end | Daily costs carry on past the plan end. | New, because the mockup dropped the assumption (K7) |
| W33 | Opening of a partial how-long block | These figures leave something out. | UX1, unchanged, in its place under W27 |
| W34 | Accordion summary | Costs ({n}) | Today: the section `Costs listed` |
| W35 | Enter, under the heading | What you have now and what you must pay. Not sure? Choose I don't know. | Today: `Type what I have now. Leave a box blank, or choose I don't know, when I am not sure. Nothing is saved on this computer.` |
| W36 | Enter, Plan dates | Which days the calendar covers. | |
| W37 | Enter, Money I have now | Cash and card are kept apart. | Mockup: `Counted on Day 1, cash and card kept apart.` Not true when the money was counted on another day |
| W38 | Enter, Costs I need to cover | What must be paid in the plan. | |
| W39 | Enter, the third plan length's note | Set to 14 days. The picture shows how long it lasts. | Today: `The plan is set to 14 days. After Review, the money picture shows how long this money covers the costs I entered, up to 180 days.` |
| W40 | Enter card heading | Assets so far | |
| W41 | Enter card, nothing typed | Nothing counted yet. | |
| W42 | Enter card, costs | Costs listed: {n} / Costs listed: none yet | |
| W43 | Phone strip | Usable total {figure} · {n} costs / Assets so far: nothing counted yet | Mockup: `Usable $178 · 4 costs` |
| W44 | Strip button | Show assets so far / Hide assets so far | New. The mockup's button says only "Show" |
| W45 | Enter, status after choosing | {name} will be paid from {cash or card}. | Mockup: `Food is paid from cash.` It reads as a payment made, which UX5 removes |
| W46 | Enter, status when still not chosen | {name} is not assigned to cash or card yet. | Mockup: `still has no pocket chosen` |
| W47 | Enter, way back | Back to my money picture | |
| W48 | Enter, hint beside a disabled Card | Card is not counted, so it cannot pay this yet. | |
| W49 | Sheet, section heading | Assets | Today: `Balances and plan dates` |
| W50 | Sheet, calendar caption | Money left at the end of each day | Today: `Day by day` |
| W51 | Sheet, line in each day | Actual: | |
| W52 | Sheet, tick label on My week sheet | Costs and the calendar | Today: `Costs and the day-by-day table` |
| W53 | Sheet, costs section heading | Costs and calendar | Today: `Costs and day by day` |
| W54 | Sheet, tick label | Assets | Today: `Balances and plan dates` |
| W55 | About, new heading, then the counting paragraph unchanged | How days are counted | The paragraph is today's `howLongCounting`, moved |
| W57 | Sheet row "How long it lasts", no cost listed | Can't tell yet. No costs listed. | The mockup's paper line |
| W58 | The same row, no cash figure | Can't tell yet. No cash figure yet. | |

Rows W52, W53 and W54 are the sheet's labels and are kept separate from W49 so each is approved on its own. The count is 57 rows; the id W56 is not used.

Kept unchanged and not new: every word of the lead's labels and figures, `Plan: ...`, `Card access: ...`, `Usable total`, `Cash`, `Card`, the unresolved section and its line, `Cash and card`, `Owed later`, `No date yet`, `Expected pay is not in any figure on this page.`, the pay lines, the cost lines, `Money left at the end of Day 14, Mon Dec 14`, the buttons of the picture, the return lines, the Check line, `Print a blank week sheet`.

## I/O and edge cases

Plans start Tue 2026-12-01 and are 14 days long unless a row says otherwise. Day 5 is Sat Dec 5, Day 11 is Fri Dec 11, Day 14 is Mon Dec 14, Day 16 is Wed Dec 16 and Day 17 is Thu Dec 17. Sessions X, Y and Z are those of ticket 38. X is $100 cash and a $200 card with access "I don't know", no cost. Y is X with Food at $6 every day from Day 1 through the plan end, cash only: $16 on Day 14, $10 on Day 15, $4 on Day 16 and −$2 on Day 17. Z is X with Food at $8 every day: $4 on Day 12 and −$4 on Day 13. N is $100 cash, no card, and one cost, Phone, $20 on Day 3, cash only: $100 on Days 1 and 2 and $80 from Day 3. The card line is `does not include: card money, access not confirmed`.

Domain rows are in `calendar-days.test.ts`. They assert the figures as `formatMoney` returns them.

| Row | Input or state | Expected outcome |
|---|---|---|
| CD1 | Dana (`danaOriginal`) | 14 entries, Day 1 to Day 14. Combined: 153, 143, 133, 123, 53, 43, 33, 23, 13, 3, −7, −17, −27, −37 dollars. The series is the PRD's Dana table: Day 7 $33, Day 14 −$37, first unmet need Day 11 at −$7. Entries 1 and 5 carry the one-off costs `c3` (Contact) and `c4` (Family contribution) |
| CD2 | Session Y | 17 entries. Day 14 $16, Day 15 $10, Day 16 $4, Day 17 −$2. The list stops at Day 17, the first short day |
| CD3 | Session N | 14 entries, Day 1 to Day 14, although the 180-day count ran on. Day 3 onward $80. Not short, so the list stops at the plan end |
| CD4 | Renee (`reneeOriginal`) | Day 9 $20, Day 10 $10, Day 11 $0, Day 12 −$10, Day 13 −$20, Day 14 −$30 (the PRD's Renee table). Day 11 is not short |
| CD5 | Session X | 14 entries, each combined figure formats as `$100` with the card line |
| CD6 | `danaReturnDay7End` | The first entry is Day 7 and reads $70; Day 14 reads $0 (the PRD's third scenario row and AC7). No entry for Day 1 to 6. If the engine's own list starts elsewhere, stop and ask |

Picture model rows are in `money-picture.test.ts`.

| Row | Input or state | Expected outcome |
|---|---|---|
| CM1 | Dana | The lead is as M2: end `−$37 short`, first short `Day 11, Fri Dec 11` `−$7 short`, no pocket row. `noShortLine` null. W8 and W9 follow it |
| CM2 | Dana, calendar | Caption `December 2026`. 3 weeks, 21 cells, Sunday first. Nov 29 and Nov 30 are `before`, not buttons. Dec 1 `$153` one-off `Contact −$15`; Dec 5 `$53` one-off `Family contribution −$60`; Dec 10 `$3`, not short; Dec 11 `−$7 short`, first short; Dec 12 `−$17 short`; Dec 14 `−$37 short`, plan end; Dec 15 pay expected, not counted, no figure; Dec 16 to Dec 19 trailing, not buttons. Dec 11's name is `Day 11, Fri Dec 11, money left −$7 short, first short day`. Dec 1's name ends `one-off cost: Contact −$15`. No dagger on any cell, because Dana's combined figures are complete |
| CM3 | Session Y, calendar | 3 weeks. Dec 14 `$16†`, Dec 15 `$10†` after plan, Dec 16 `$4†` after plan, Dec 17 `−$2 short†` first short, after plan. Dec 16's name is `Wed Dec 16, 2026, money left $4, leaves something out, after the plan ends`. The legend is `† does not include: card money, access not confirmed`, once, and the table's description points at it |
| CM4 | Session X | `calendar` null. The lead lines are W1 and W2 with the button W4. The placeholder is W6. Assets shows Cash `$100`, Card `$200`, `Card access: I don't know`, Usable total `$100†` and the legend. No `Covers the costs you listed only.` |
| CM5 | $0 cash `I don't know`, $50 card available, Food $6 every day | The usable total is unavailable. The lead lines are W1 and W3 with the button W5. The placeholder is W7. `calendar` null |
| CM6 | Renee (`reneeExampleSession`) | Dec 11 `$0` is neutral, not hatched, not first short. Dec 12 `−$10 short` is the first short day. The tray says `Covers your listed costs for 11 days.` and `(Money runs short Sat Dec 12)` |
| CM7 | Session N | The lead end figure is `$80`, `noShortLine` is `No short day in this plan for the costs listed.`, 14 cells, none short. The tray covers line is W30 and there is no sub-line |
| CM8 | Session Z | Dec 12 `$4†`, Dec 13 `−$4 short†` first short, Dec 14 `−$12 short†` plan end. W33 opens the how-long block, then `Covers your listed costs for 12 days.` and `(Money runs short Sun Dec 13)` |
| CM9 | No cost, short anyway: $0 cash, a $1 card available, a withdrawal of $100 cash received with a $2 fee on Day 1, not yet in the balances (ticket 38 row EU6) | The lead is the short lead, not W1: first short `Day 1, Tue Dec 1` `−$1 short`. The calendar draws. The tray covers line is `Short from Day 1.` and the sub-line is `(Money runs short Tue Dec 1)` |
| CM10 | Dana, Dec 5 panel; then the session of M12 (a cost that needs a bank) | Dana: heading `Day 5, Sat Dec 5`, Money left `$53`, Debits lines `Food −$6 (cash or card, not decided)` with one link `Choose cash or card`, `Bus −$4 (cash)`, `Family contribution −$60 (cash)`. M12: the cost's line ends `(needs a bank or another way to pay)` and has no link |
| CM11 | Dana with expected pay on Wed Dec 9 | Dec 9's cell reads `$13` and the tag `Pay expected, not counted`; its name ends `pay expected, not counted`. The panel for Dec 9 lists the five pay lines and `Expected pay is not in any figure on this page.` |
| CM12 | Dana with expected pay on Tue Dec 29 | No cell for Dec 29 (the grid ends the week of Dec 14). "Pay I expect" lists `Expected on: Tue Dec 29, 2026` |
| CM13 | `danaReturnDay7End` | Dec 1 to Dec 6 are `before`, not buttons, with no figure and not drawn short. Dec 7 `$70`, Dec 14 `$0`, not short |
| CM14 | Dana, list | The list has a header row and 14 rows, 15 rows in all. Row 1 is `Day 1, Tue Dec 1` `$153`; row 11 is `Day 11, Fri Dec 11` `−$7 short`. The table's caption is W10 |
| CM15 | A plan from Sun 2026-12-20, 21 days, $1,000 cash, no card, Food $10 every day through the plan end | Caption `December 2026 to January 2027`. The cell for Dec 31 reads `Dec 31` and `$880`; the cell for Jan 1 reads `Jan 1` and `$870`. 3 weeks, no short day |
| CW1 | `describeHowLong`, Dana | `partialNote` null, `covers` `Covers your listed costs for 10 days.`, `runsShort` `(Money runs short Fri Dec 11)`, `carryClause` null, `leftOut` empty, `pocketAfterPlan` null, `carried` empty |
| CW2 | Session Y | `partialNote` W33, `covers` `Covers your listed costs for 16 days.`, `runsShort` `(Money runs short Thu Dec 17)`, `carryClause` `Daily costs carry on past the plan end.`, `leftOut` empty, `carried` `[{ label: 'Food', value: '$6, each day through Sat May 29, 2027' }]` |
| CW3 | Session Z | `partialNote` W33, `covers` `Covers your listed costs for 12 days.`, `runsShort` `(Money runs short Sun Dec 13)`, `carryClause` null |
| CW4 | Renee | `covers` `Covers your listed costs for 11 days.`, `runsShort` `(Money runs short Sat Dec 12)` |
| CW5 | Session N | `partialNote` null, `covers` W30, `runsShort` null, `carryClause` null, `counting` the counting paragraph |
| CW6 | Row CM9's session | `covers` `Short from Day 1.`, `runsShort` `(Money runs short Tue Dec 1)` |
| CW7 | Session X | The how-long block is not shown on the screen. The sheet row reads `Can't tell yet. No costs listed.` |
| CW8 | A listed cost that cannot be counted (ticket 38 row EU7: $100 cash, no card, Phone with amount `I don't know` and no date) | `partialNote` W33, `leftOut` `['does not include: Phone, no date']`, `covers` W30, `runsShort` null |
| CW9 | $10 cash, no card, Food $6 every day | `covers` `Covers your listed costs for 1 day.`, `runsShort` `(Money runs short Wed Dec 2)` |
| CW10 | `how` null | `covers` `No figure yet, so how long my money lasts cannot be worked out.` The sheet row reads W58 |
| CW11 | Every string of Strings | `findBannedPhrases` finds nothing in any of W1 to W58 (the negation in W9 is allowed, as B12 of `banned-phrases.test.ts` shows) |

Enter rows are in `assets-so-far.test.ts` and `entry-form.test.ts`.

| Row | Input or state | Expected outcome |
|---|---|---|
| CE1 | Nothing typed | The card shows W40, W41, `Costs listed: none yet`; the strip reads `Assets so far: nothing counted yet` |
| CE2 | Dana typed through the form (the F-rows of `typed-dana`) | `tryReview` returns a session whose usable total is `$178`. The card shows Cash `$140`, Card `$38`, Usable total `$178`, `Costs listed: 4`. The strip reads `Usable total $178 · 4 costs`. After Review the picture's usable total is the same text |
| CE3 | Cash `100` typed, card access untouched, card `200` typed | The card shows Cash `$100` and Card `$200`, Usable total `$100†` and the legend `† does not include: card money, access not confirmed`. No first short day is mentioned |
| CE4 | An amount that does not parse, `12x` | The card shows what each box holds and `no figure yet` for the total. No error is raised and no field is cleared |
| CE5 | The picture's `Choose cash or card` on Food (Dana) | Enter opens with Food's row open, focus on `Paid from`, `Card` enabled. With the card unavailable, `Card` is disabled and W48 is beside it |
| CE6 | CE5, then Cash, then `Back to my money picture` | The status line is `Food will be paid from cash.` The picture shows with Dec 11 selected. The lead's first short day is unchanged (`Day 11, Fri Dec 11`, `−$7 short`); a pocket row `Cash runs short first: Day 9, Wed Dec 9` `−$10 short` shows under the lead with the line that leaves Contact out. Food is no longer listed under unresolved |

Sheet rows are in `week-sheet.test.ts`.

| Row | Input or state | Expected outcome |
|---|---|---|
| CS1 | Dana's sheet | The section headings in order are `My week sheet`, `Assets`, `Costs and calendar`, `First gap and payment limits`, `To continue on the website`, `Notes by hand`. The costs section ends with a calendar block whose caption is `Money left at the end of each day`, 3 weeks, 21 cells. Dec 11's cell holds the date `11`, `−$7 short` and `Actual:` |
| CS2 | Session Y's sheet | The legend `† does not include: card money, access not confirmed` is printed once under the caption; Dec 15 to Dec 17 cells carry the dagger |
| CS3 | Dana's sheet | `returnLines` and `checkLine` equal today's (S1 to S10, S35): the Check line is `End of plan, Day 14, Mon Dec 14: −$37 short. First short day: Day 11, Fri Dec 11, −$7 short.` No line is renumbered |
| CS4 | Dana's plain text | `toPlainText` equals today's: only the return block is copy-by-hand |
| CS5 | Dana's sheet, printed to PDF | The page count is recorded before this ticket and after. The cap of K1, now 4, is changed to the measured count, and the owner's hope of 2 is met or the Done note says what keeps it above. The Check line and the return block are on the last page, as K1 asserts |
| CS6 | Dana's sheet under print media | No short cell has a background fill; each has a 2 pixel border; no week row splits across pages; each `Actual:` line is a block at least 8mm from the next |
| CS7 | Session X's sheet | The row `How long it lasts` reads `Can't tell yet. No costs listed.`; there is no calendar block |

Browser rows are in the new `e2e/money-calendar.spec.ts`, at 360 by 740 unless a row says otherwise, with the clock fixed at 2026-12-01 noon, `window.print` stubbed, under the privacy guard and the accessibility fixture.

| Row | Input or state | Expected outcome |
|---|---|---|
| CB1 | Try the fictional example, Dana, open the picture | One table named `Money left at the end of each day, December 2026` with 21 cells. The lead shows `−$37 short` and `Day 11, Fri Dec 11`. The panel is open on Dec 11: `Money left`, `−$7 short`, `Debits`, `(Money leaving on this day)`, `Food −$6 (cash or card, not decided)` with one `Choose cash or card` link, `Bus −$4 (cash)`. `a11y.check('picture/filled')` |
| CB2 | CB1, Tab to the calendar | One Tab stop, on Dec 11. ArrowRight moves to Dec 12, ArrowDown to Dec 19, which is a trailing cell and is skipped to the last button. Enter on Dec 5 opens its panel (heading `Day 5, Sat Dec 5`). A second Tab leaves the calendar |
| CB3 | CB1, `Show as a list` | The button reads `Show as a calendar`, has no `aria-pressed` and keeps focus. 15 rows. `Show as a calendar` brings back the grid with the same day selected |
| CB4 | CB1, the link `Choose cash or card` on Dec 11, choose `Cash`, `Back to my money picture` | Enter's heading is announced and the title is `Enter money and costs`; focus is on `Paid from` in Food's row. The status line is `Food will be paid from cash.` Back on the picture the panel is open on Dec 11 and the pocket row of CE6 shows. `Review my money picture` and `Back to my money picture` lead to the same figures |
| CB5 | CB1 at 320 by 640, and at 640 by 800 with 200 percent text | No sideways scroll. At 320 every day button is at least 44 by 44. At 200 percent text the calendar is the list and W16 is on the page. `a11y.check('picture/filled')` runs all three conditions |
| CB6 | Session Y typed through Enter, then the picture | The legend is directly above the table, once. Dec 17 has the double border and its name ends `first short day, after the plan ends`. W33 opens the how-long block. `a11y.check('picture/partial')` |
| CB7 | Session X | The lead is W1 and W2; there is no table; `Add a cost` opens Enter on a new cost row, with its first field focused. `a11y.check('picture/empty')` |
| CB8 | Enter at 320 by 640, type cash `100` | The strip is one line, reads `Usable total $100 · 0 costs`, opens with `Show assets so far`, and does not cover a field at 200 percent text. `a11y.check('enter/partial')` |
| CB9 | Dana's sheet preview | The calendar block is on the preview; Dec 11's cell reads as CS1. `a11y.check('sheet/fictional')` |
| CB10 | CB4 with the privacy guard | The address is unchanged throughout; `history.state` holds no day and no cost id; no storage write; no request |
| CB11 | A cost of $1,234.50 and cash $9,999.99 at 320 by 640 | No cell overflows: either the figures fit or the list shows with W16. No sideways scroll |
| CB12 | Enter, Dana | The screen holds no sentence that begins `Type what I have now` and none that says `Nothing is saved`; each section has its heading and one line of W36 to W38. About holds `How days are counted` with the counting paragraph |
| CB13 | The five states: unresolved (Dana), partial (Y), filled (Renee), empty (X), after-plan short (Y) | Each has at most one purpose line per section and every figure that leaves something out has its dagger. `a11y.check('picture/unresolved')` on Dana |

## Tests whose pinned wording changes

I read `words.test.ts`, `money-picture.test.ts`, `week-sheet.test.ts`, `blank-week-sheet.test.ts`, `to-plain-text.test.ts`, `entry-form.test.ts` and every suite under `e2e/`. Where the default keeps a string, the test is not in this list.

| File | Rows | Why |
|---|---|---|
| `src/packages/domain/words.test.ts` | V1 to V14, P1 to P7, the count rows D1, D2, D4, D5, D6, and EU1 to EU8, EU23, EU24, EU28 | Each asserts a whole `HowLongText`: `answer` and `firstShortAfterPlan` are replaced by `covers`, `runsShort`, `carryClause`. The days, dates and figures in them do not change. The rows of `describeCost`, the word maps and `describePay` are untouched |
| `src/ui/screens/money/money-picture.test.ts` | M17 to M24, EU12, EU13, EU26, EU29 | They assert `picture.howLong` whole, and EU12 asserts `noShortLine` for session X, which W1 replaces. M24's banned-phrase half gains W1 to W58. M1 to M16 and M23 stay: the lead, the counted label, the cost lines, the unresolved lines and the days keep their words |
| `src/packages/sheets/week-sheet.test.ts` | S12 (balances heading), S13 (the day table becomes the calendar block), S14 and S19 (headings), S29 to S36, S31, S34, EU9 to EU11, EU27, the paper halves of EU28 and EU29 | The row `How long it lasts` and the headings. S1 to S10, S15 to S18, S20 to S28 and S35 stay |
| `e2e/how-long.spec.ts` | L1 to L14, EU14, EU15 | The region is `How long it lasts`; its paragraphs are the note, the covers line and the sub-line; L12 reads W39 |
| `e2e/fictional-example.spec.ts` | F2, F3, F4 | The region `Money counted` is `Assets`; `Costs listed` is the accordion `Costs (4)`; the table of 15 rows is the list; the closing sentence is W8 and W9 |
| `e2e/enter-balances.spec.ts` | The helper `counted` and the rows that use it (B-rows naming `Money counted`) | The region is `Assets` |
| `e2e/review-fixes.spec.ts` | The row on a saved withdrawal that stops counting | It reads the `Money counted` region |
| `e2e/week-sheet.spec.ts` | K1, K2, K4, K7, K11, EU17, EU25 and the constants naming the section labels | W49 to W54; the 4-page cap is replaced by the measured count (CS5) |
| `e2e/guest-paths.spec.ts` | The rows that walk through the picture | They read `Day by day` and the closing sentence |

Unchanged on purpose, because the default keeps the string: every row that names `Will my money last?` (about 35 lines in 9 suites, Question 2), `Money left at the end of Day 14, Mon Dec 14` (the lead, in 6 suites), `Usable total`, `Cash and card`, `Payment method unresolved`, `Owed later`, `No date yet`, `Expected pay, not counted`, `Plan end:`, `Costs I need to cover`, `Pay I expect`, and the rows of `blank-print.spec.ts`, `blank-week-sheet.test.ts` and `to-plain-text.test.ts`. If an existing row fails for another reason, stop and ask the owner. Do not edit its expected value.

## Readings

The ticket is built on these defaults. The owner confirms or changes each.

| Reading | Default taken |
|---|---|
| Anything the owner did not approve | Today's behaviour and today's words stay. The mockup's different text is shown in Strings and in the Questions |
| The lead | Unchanged, with W8 and W9 under it (C6, Question 8) |
| Which figures take a dagger | Cells, the panel, Assets and Assets so far. The lead and the pocket figures keep their lines beneath (C10) |
| What fine print moves | The counting paragraph moves to About on screen and stays on paper. No sentence that qualifies a figure moves |
| What "partial" means | Ticket 38's: the combined figure of the 180-day count leaves something out. W33 opens the how-long block when it does, and not when only a pocket figure does |
| Where the pocket sentence went | The lead's row says it. The answer no longer repeats it |
| A day before the day counted | Not drawn as short and has no figure (CM13) |
| Calendar after the plan | Draws days only to the first short day, as the mockup does. A no-short plan shows the plan's days and W30 says 180 |
| Per-pocket day figures | Not built. The mockup removed them, three of five personas required it, and they need an engine check first. If wanted they are a separate ticket |
| "Back to my money picture" | Runs Review. If the form has an error it stays on Enter with the summary |
| The Assets so far total | Shown only when `tryReview` accepts the form |
| The blank week sheet | Unchanged (Question 16) |
| Day panel for a day with no cost | W20 only |
| Whether a one-off cost shows in a cell | As a bar; its name and the panel hold the words |
| The word "Covers" | Banned-phrase safe (`B10` matches "covered", not "Covers"). It follows the owner's wording |

## Not in this ticket

The unapproved mockup parts listed above. UX3, UX4, UX5 and UX6 of `DESIGN.md` (UX5 is why W45 says "will be paid from" and W48 keeps "Paid from"; UX6, figures on the right edge, applies to the tray rows as the Type rule). A per-pocket day view. "Add a cost on this day". The month in Assets so far. The Food screen. A change to any figure, day or date, to `how-long.ts`, `forecast.ts`, the return values, the Check line or the copy-by-hand text. A five-person comprehension test, which needs people and is Question 6.

## Questions for the owner

### Questions that block building

Five. The build cannot start until each has an answer. The first four also change test literals.

1. The cut and the order. Is 42 built as one ticket starting Fri Dec 4 at the latest, with 42a (the text pass, Assets, Assets so far and "I can't tell yet.") as the cut if the calendar is not built and reviewed by the evening of Dec 8? Should 17 to 22 wait for it (they then build on the new headings), or build first and be rebuilt? Should 30, 31, 32, 34 and ticket 35 list 42 as a blocker? No default: this is yours.
2. May the page title and heading "Will my money last?" change? It is the screen's title, its focus target and about 35 test lines in 9 suites. The mockup has no visible title. Default: it stays.
3. Do weeks start on Sunday or Monday? Sunday puts two muted cells before Tue Dec 1, Monday one. It sets the literals of rows CM2, CM3, CM6 and CS1. Default: Sunday.
8. Does the lead keep the order of `CONTEXT.md` row 62 (the combined end figure, the first short day, the pocket row), or take the mockup's (the first short day first, the end figure in a sentence below)? The mockup's order changes row 62, tickets 36 and 38 and about 14 rows that pin `END_LABEL`. Default: keep.
21. The date. The whole project now ends Thu Dec 10. Does the feature freeze (Tue Dec 8) move for 42 only, or for everything? Does Gate 3 (ticket 35) stay on Thu Dec 10, with the audits run on a 42 that stopped changing on Dec 8? Default: none. The coordinator records the dates.

And the approval of Strings, word for word. The ones that need a decision rather than a reading are W3, W6, W7, W37, W45 and W46 (I changed the mockup's text) and W16, W32 and W44 (the mockup had none).

### Owner answers, 2026-12-03

The owner answered three questions. Verbatim choices: scope "All of ticket 42"; week start "Sunday"; the 21 questions' defaults "Accept the defaults".

- Question 1: build all of 42 as one ticket. 42a stays only as the fallback cut. From the owner's words "lets focus on finishing this and the foodbank stuff today", 42 is built on 2026-12-03, right after 39, 40 and 41, one ticket at a time in this checkout. Tickets 17 to 22 come after it and build on its headings. Tickets 30, 31, 34 and 35 list 42 as a blocker, so the audits and Gate 3 run on the finished screens. Ticket 32 does not, because its source checks do not touch these screens.
- Question 2: the default. The title "Will my money last?" stays.
- Question 3: Sunday.
- Question 8: the default. The lead keeps the order of `CONTEXT.md` row 62.
- Question 21: the whole project ends Thu Dec 10 (spec, Revised Plan, 2026-12-03). The freeze date is still open; it does not block building.
- Strings: the owner accepted the defaults, so the Strings table is built as written, including W3, W6, W7, W16, W32, W37, W44, W45 and W46. The owner reads them on the built screens and may change any of them there.
- Every "Defaults taken" row stands as written.

### Defaults taken

Not blocking. Each default is what the draft builds. The owner can change any of them after the build, and the cost of changing is stated where it is not small. The numbers are the ones other sections cite.

| No. | Question | Default taken |
|---|---|---|
| 4 | Does an untouched Card access count as "I don't know"? | Today's: saved as unknown, shown as "I don't know" (ticket 14, F11) |
| 5 | Does a blank box count as "I don't know"? | Today's: "not entered" (`CONTEXT.md` row 67) |
| 6 | Can a no-short answer on a 180 day plan read as a promise? Is the five-person comprehension test run, by whom, before Gate 3? | W30 beside "Not an all-clear." The test needs people and is not part of the build; the mockup's proposal is a printed Dana picture and three questions ("When does the money run out?", "Is Dana okay?", "Where does it say nothing is saved?"), counting who says "fine" about a day that is not short |
| 7 | Does the month in "Assets so far" come in? | Out |
| 9 | "Assets" and "Debits" (agencies use "assets" for what counts toward eligibility) | The owner's words, with the sheet's self-count line kept |
| 10 | Is the one-line "Covers your listed costs..." answer enough, with the pocket row and carried costs moved? | Yes; W32 states the assumption |
| 11 | "Counted on Day 1, Tue Dec 1" or "Counted Tue Dec 1"; "(Money runs short Fri Dec 11)" or "(... Day 11, Fri Dec 11)" | The first of each |
| 12 | Card figure when access is unconfirmed: the typed $200 and its access line, or "no figure yet. Access not confirmed." | Today's |
| 13 | "† does not include: ..." or "† Leaves out: ..." | Today's words |
| 14 | "Paid from", "Pay it from" or "What will I use?"; "Not decided" or "Not chosen yet" | Today's |
| 15 | Build UX4's "Start food assistance" button here? | No, its own ticket |
| 16 | Paper: does the blank sheet follow the new headings; does the counting paragraph stay; does "Nothing is saved. This paper is how you come back." come in; is the merged tick-list-and-preview built; is 2 pages a target or a hope? | Blank sheet unchanged; paragraph stays; no extra line; My week sheet unchanged; 2 pages is a hope |
| 17 | May the calendar fall back to the list when its cells cannot hold their figures at 320 pixels or 200 percent text (W16)? | Yes. The fixture's 44 pixel rule forces it; without it the ticket cannot pass |
| 18 | Do "Add a cost" and "Enter cash" open Enter on the right field? | Yes |
| 19 | Is a double border an acceptable first-short-day mark in place of the ring? | Yes |
| 20 | Does the foot gain "Nothing is saved. Reloading clears it." on every screen? | No |

## Proposed changes to DESIGN.md and CONTEXT.md

Proposals only. They are made after the owner answers, in their own commit before the code, and I do not edit either file now.

DESIGN.md:

- P1, Layout: "On a phone the calendar may use the page's side gutters so that seven day cells are at least 44 pixels wide. Enter may carry a one-line strip, sticky only when the viewport is at least 40rem high" (C1, C5).
- P2, Colour: add the hatch (Ink lines on Field) and the double border for the first short day, each with its contrast pair (C2, C4).
- P3, Words: the day-and-date rule gains "A calendar cell shows its date; its name and the day panel give the number. The line '(Money runs short Fri Dec 11)' beside it is written by date" (C9).
- P4, States, Partial: "A calendar cell, the day panel and the Assets blocks mark a figure that leaves something out with a dagger, and one legend line states what is missing. The lead and the pocket figures keep their line under them" (C10).
- P5, Print: "The week sheet carries a calendar, one cell a day, each with a blank 'Actual:' line, in place of a day-by-day table. A short day is a heavy border, the minus sign and the word, with no fill" (C16).
- P6, Interaction: "When a link names a field, focus goes to that field, and the page title and the status line name the screen." "The calendar falls back to the list when its cells cannot hold their figures. It has one Tab stop and the arrow keys" (C14, C15).
- P7, Screens: the money picture row now reads "the calendar, the combined gap and first short day, the earliest single-pocket shortfall directly beneath, what the figure does not include and expected pay as not counted". The Enter row gains "an Assets so far card".
- P8, a new short section "Shorter text": each section has a heading and one purpose line; instruction paragraphs that only repeat another line go; a caveat stays beside its figure; fine print is in About and limits and on paper.
- P9, Open items: the readings above that the owner has not changed.

CONTEXT.md: add the term "Calendar" (the month grid of money left at the end of each day, for All money only) and "Assets" (the cash and card counted on the first day, with the day), and a Key decisions row for the date of the owner's answers. Row 62 changes only if Question 8 is answered the other way.

## For the tickets after this one

- Ticket 17's "Open food help" and the week sheet sections of 17, 19, 20 and 22 use the headings of W49 to W54 and add their blocks after the calendar block. A request that changes effective terms changes `forecast`'s days, and `calendarDays` follows them with no change.
- Tickets 27 and 28 show a money picture for a re-entered session: the calendar shows days before the day counted as muted cells (row CM13).
- Ticket 24 lists the money picture's regions and the preview; its rows follow Strings. Ticket 30 walks the calendar with the keyboard, one Tab stop. Ticket 31's privacy rows add the two `Subject` fields. Ticket 34 repeats CB1 and CB4.
- Tickets 39 to 41 are not touched. Their Food screen follows the same one-column rule.

## Comments

- Drafted 2026-12-03 by the planning session from the owner-reviewed mockup, for the owner to approve. Nothing was built, run or committed. Ticket status is `ready-for-human` because it waits on the owner's answers to the five blocking questions (1, 2, 3, 8, 21) and the approval of Strings; it is not `ready-for-agent`.
- Could not determine: how many pages Dana's sheet prints on today (K1 caps it at 4 and no test records the count); whether `forecast`'s day list begins at the day counted for a returned session (row CD6 stops and asks if it does not); the exact page count after the change; and whether a cell can hold `−$1,234.50 short` at any text size (row CB11 decides).
- Owner answers 2026-12-03, after the build: Dana's printed sheet stays at 4 pages (measured 4 before and after; the return block is the largest section, at about 841 px of the 960 px a page holds); shortening it goes on the owner's later list. With no cash figure, the picture always leads with W1 "I can't tell yet." (rows M11 and M22 changed by the owner's word).
- Done 2026-12-03: `vp run check` exit 0 on the working tree over c8d632d (1017 unit tests in 55 files; export checks pass; Chromium 276 passed; WebKit 274 passed); matrix: CD1-CD6, CM1-CM15, CW1-CW11, CE1-CE6, CS1-CS7, CB1-CB15 tested and passing. Every Dana and Renee figure is unchanged. Rows read differently from the ticket: CM15 is tested with a Food cost that ends on the plan's last day; CB8 expects `$100†`, because DESIGN's Partial rule puts the dagger there; CD6 has a Day 15 at -$47, which follows from the instalment; W29 reads `Short from Day N.`; the list falls back at 150% text or more as well as when a cell cannot hold its figure; the Enter strip is not sticky, because a sticky strip failed axe target-size. Tests were written in the same pass as the code, and most new rows were not seen failing first (CB14 and CB15 were); review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Fixes applied: the selected day is cleared on leaving the picture; no aria-current on the selected day; DESIGN.md matches the build; CB13 covers Dana, Renee, Y and X; one Tab stop after arrow keys and a click; the strip's dagger is explained in its accessible name; unverified: a person's visual check of the hatch, the double border and the dagger at 320, 360 and 1280 px; a real phone, VoiceOver, a real printer, and the five-person comprehension test; cell fit with other fonts; `debitOn` copies the schedule logic of `occurrencesOf` and only the Dana debits test guards against drift; strings outside W1-W58 (`Editing {name}.` from C14, `New cost`, `Key to the calendar`, `1 cost`) are for the owner's read on the built screens.
