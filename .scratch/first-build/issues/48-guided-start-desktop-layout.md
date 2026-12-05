# 48: Guided start, desktop layout and the "Needs a change" highlight

**What to build:** On a desktop screen the guided start uses the room it has. Its box is wider, every step's option buttons sit on one line at equal widths, and an open option lays its fields out across the width so a step fits in the window with little or no scrolling. On a phone or a narrow window nothing changes. A field whose answer needs a change is highlighted, so a person who presses an option marked "Needs a change" sees at once which field to fix. The same changes go into the mockup.

**Blocked by:** 44, 45, 46, 47

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-05

**Baseline:** a8c69a4

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-05: "make the box bigger, we have real state on desktop sizes. steps 4 and 5 specially the tabs wrap, i want them to be in one line evenly spaced. take advantage of the extra room we'll have by making the box bigger to move things around for the input fields(if you need to reduce size of input boxes do so) so that we take less space going down to keep the user from having to scroll down all the time( i wan't to have as much as possible while being visually appealing to be withing viewport) -test this on the other steps too. when info is missing and needs change appears on button, when user clicks to see, highlight what info is needed." The coordinator's decisions below are by recommendation, under the owner's standing instruction of 2026-12-04, for the owner's read at Gate 3.

## Measured before (built app at a8c69a4, 1440 by 900)

- The guided box is 544 pixels wide. Step 4's six options take three lines; step 5's four take two.
- Page height with one option open: step 2 Release card 1600, step 2 Cash 1146, step 3 Food 1289, step 4 Rent 1538, step 4 Rent with two errors 1650. The window is 900 high.
- An error shows its bold message under the field. The field itself is not marked.

## Coordinator's decisions

1. **Breakpoint.** The desktop layout applies from a width of 64em (1024 pixels at the default text size). It is set in `em`, so at 200 percent text the narrow layout returns. Below it, every step is exactly as today.
2. **Width.** From 64em the guided screen's column (its heading, box and the page's footer links on that screen) is up to 72rem wide (1152 pixels) and centred. Other screens keep their width.
3. **Options on one line.** From 64em a step's options sit in one row of equal-width buttons, filling the row (a grid of `repeat(n, minmax(0, 1fr))`). A label that does not fit wraps inside its button onto a second line; the row never wraps. Below 64em the row wraps as today. The open, answered and "Needs a change" looks are unchanged.
4. **Fields across the width.** From 64em an open panel lays its fields in columns. A reading order of left to right, then down, matches the order in the page, so Tab order and screen order stay the same. The layout per option:
   - Release card: the fee note across the top; then Money on my release card and Card access side by side; each card fee is one row; Add a card fee and Remove below.
   - Cash: the amount alone, at the narrow width.
   - Bank account: the lead line across the top; Checking and Savings side by side, each with its amount, I don't know and the count tick and its note.
   - Everyday costs (Food, Bus or transport, Add another cost): name (where there is one), amount, How often and the day fields in one row; Can be paid by below as a horizontal group.
   - Bills (Rent or housing, Phone, Child support, Collection payment, Credit card bill, Add another bill): name (where there is one), amount, Due date with I don't know the date, and How often in one row; Can be paid by below as a horizontal group. A bill's own note (child support, collection payment) stays across the top.
   - Income: Day I expect it, Amount and Day I can use it in one row; How it will be paid below as a horizontal group.
   - Step 2's plan question: "Day 1 is today…" with its muted line, and "When does this plan end?" with its field and the "I'm not sure" tick, side by side.
5. **Radio groups.** From 64em a radio group whose options are short (How often, Can be paid by, Card access, How it will be paid) lays its options in a wrapping horizontal row. Each choice keeps a target of at least 44 by 44.
6. **Field sizes.** From 64em a money box is about 10rem wide, a date field and a day list about 14rem, a name box about 16rem. No text size is reduced.
7. **Within the window.** The goal, at 1280 by 800 and 1440 by 900, is that each step with any one of its options open fits within the window height, from the top of the page to the Next button. Where a panel cannot fit (Release card with several fees, Add another cost with several items), it is as short as decision 4 allows. The builder measures every step and every option at both sizes, before and after, and records the numbers in the Done note.
8. **The highlight.** A field in error is highlighted on every screen that uses the shared field parts, in the guided start and on Enter: a 4 pixel Ink bar on its left, a Rule tint behind the field's group, and the bold message as today. There is no red, as DESIGN.md requires. The words carry the meaning, not the colour. When a person opens an option marked "Needs a change", its panel opens with those fields highlighted; focus stays on the option as decision 3 of ticket 44 requires, and the first highlighted field is scrolled into view if it is outside the window. The highlight clears from a field when that field changes, as its message does today.
9. **Nothing else changes.** No wording, no step, no option, no domain code, and no figure. Dana's and Renee's tables are untouched.

## Acceptance

- [ ] From 64em the guided column is up to 72rem and centred; below it nothing changes (screenshots at 320, 360, 768, 1024, 1280 and 1440 wide).
- [ ] At 1024, 1280 and 1440 wide, every step's options are on one line at equal widths (same top; widths within 1 pixel).
- [ ] Panels lay out as decision 4, with page order matching screen order and Tab order.
- [ ] Page heights for every step and option at 1280 by 800 and 1440 by 900, before and after, are in the Done note; each step with one option open fits the window wherever decision 7 allows.
- [ ] A field in error has the highlight (bar and tint) and its message; reopening an option marked "Needs a change" shows the highlighted fields, scrolls the first into view and leaves focus on the option.
- [ ] No sideways scroll at 320; no control under 44 by 44; axe passes; 200 percent text at 640 wide uses the narrow layout.
- [ ] The mockup's guided start matches, and its own checks print `oracle ok: true`.
- [ ] `vp run check` exits 0. The Dana and Renee figures are unchanged.

## Proposed changes to DESIGN.md

Proposed, not made. The coordinator edits them.

- Layout, the guided start sentence: add "From a width of 64em the guided start is up to 72rem wide, its options sit in one row of equal-width buttons, and an open option lays its fields in columns in page order, with short radio groups as horizontal rows. Below 64em it is one column."
- Interaction and accessibility, errors: add "A field in error has a 4 pixel Ink bar on its left and a Rule tint behind it, with its message in words."

## Comments

- Drafted 2026-12-05 by the coordinator from the owner's words of the same day and the built app at a8c69a4.
- 2026-12-05, added by the owner: "make the back link to move back steps a button too". Decision 10 (coordinator): the step footer's "← Back" becomes a secondary button at every width, styled like an option button at rest (Field fill, Field border, Ink text, bold, at least 44 by 44; hover and pressed Rule fill), at the left of the footer. Next stays the one primary button. The words and the accessible name "Back" do not change. DESIGN.md's guided start sentence changes "a footer with `← Back` and `Next →`" to "a footer with a secondary `← Back` button and the primary `Next →`".
- 2026-12-05, correction to decision 4 after review: a bill's own note (Child support, Collection payment) was never "across the top"; at a8c69a4 it follows "Can be paid by". It stays there, so page order does not change.
- 2026-12-05: the first-load size came to 201,140 bytes against the 200,000 limit (a8c69a4 was 199,597; this ticket adds about 1,540). The spec leaves an overrun to the owner. The owner chose "Raise limit to 205 KB". `FIRST_LOAD_LIMIT_BYTES` in `scripts/export-checks.ts`, DESIGN.md's Budgets and the spec's check line now say 205 KB.
- Done 2026-12-05: `vp run check` exit 0 on the working tree over a8c69a4 (2013 unit tests in 105 files, 5 todo; export checks pass at 201,140 bytes against the raised 205,000; Chromium 637 passed, 2 skipped; WebKit 635 passed, 4 skipped; a11y coverage verified).
  - Rows GL1 to GL14 in `e2e/guided-layout.spec.ts` and `src/ui/styles/guided-breakpoint.test.ts`, FE1 to FE4 in `src/ui/styles/tokens.test.ts`, QB12 kept. The Dana and Renee oracles are untouched; no wording, domain code or figure changed.
  - Page height to Next at 1280 by 800, before and after (Chromium; WebKit within 4 px): Taking stock 488 to 403; step 2 Release card 1423 to 793, Cash 970 to 635, Bank account 1336 to 732; step 3 Food 1112 to 611, Add another cost 1394 to 725; step 4 Rent 1361 to 650, Child support 1435 to 720, Add another bill 1643 to 765; step 5 each income 1318 to 689; Ready 489 to 404. Every single-option case fits 800. Named exceptions in GL2: several fees, items or bills, and Rent with its two errors (824).
  - Decisions the builder took beyond the ticket, accepted by the coordinator: the 72rem includes the column padding (box 1120 wide); day and date cells 16rem, name up to 20rem, amount 10rem; Remove shares the Can be paid by row; the progress bar sits between the step count and the answered count (aria-hidden, no controls); "I don't know the date" renders inside the date field's block; the footer notice aligns with the wide column on the guided screen.
  - Review: independent tier-2 review (reviewer agent, Opus 5.5; builder Sonnet 5.5), approve with fixes. Fixed: control edges on the error tint below 3:1 (boxes now take an Ink edge, radios and ticks a Field ring); three panels over 800 at 1280 by 800, now fitting; the breakpoint test could not tell em from px (now a static check); the flagged option wrapped to five lines at 1024 (now three); and the coordinator's notes on the date tick and the footer line. Corrected decision 4 on the bill note. Noted for the owner: reopening a flagged option in a short window scrolls the marked field into view and can scroll the option itself above the window; focus stays on it.
  - The coordinator's colour-use C2 allow-list now admits the Rule fill on Back and the error tint; C1 no longer meets the word "red" in a comment. DESIGN.md amended for the layout, Back, the highlight and the 205 KB budget.
  - Unverified: a real screen reader on the new layouts; a browser's own 200 percent text setting at a wide window; contrast measured on rendered pixels (it is computed from tokens).
- 2026-12-05, the owner: "center align instead, teh others too. collection payment still wraps". From 64em the option labels are centred, and the buttons are no longer equal widths: each is as wide as its label needs and the spare width is shared out, so the row fills its line with equal gaps and every label stays on one line at 1024, 1280 and 1440 (equal widths left "Collection payment", at 18 pixel bold, 11 pixels short at 1280). With room to spare a "Needs a change" flag sits beside its label; at 1024 it takes a line of its own. GL1 now checks one row, equal gaps and a full row; GL12 accepts the flag beside or below; new GL16 checks one centred line per label. Same in the mockup.
