# 56: Match the mockup one to one

**What to build:** Every remaining difference in look and structure between the built app and the redesign mockup of 2026-12-02 is closed: the calendar's day cards, the step markers, the headline, Enter's small calendar and short cost rows, the Start doors' pictures, the week sheet beside its tick list, the food route card, About as a dialog, and the spacing, sizes and type of every screen. Where the mockup breaks an accessibility check, a privacy guard or a money or content rule, the app keeps the rule and comes as near as it can. Content the mockup never drew is drawn in its style.

**Blocked by:** 55

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-06

**Baseline:** 885456e

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's words of 2026-12-06, on being shown the app after ticket 55: "from what i see there is still differences between the mock-up we where working with and the app i just saw. i want this app to be a 1 to 1 comparison with styles and the things the mock up had(steps, calendar, etc.)". Ticket 55 listed its remaining differences stage by stage; this ticket closes them. The owner's standing instructions hold: `DESIGN.md` no longer governs look, layout or motion; the coordinator decides by recommendation and records each decision here for the Gate 3 read; the first-load limit may be raised in small steps, each raise recorded.

## Source of truth

- The mockup, as ticket 55 names it: `.scratch/first-build/team/mockups/2026-12-02-redesign/index.html`, a local file that is not in the repository. Its dark top strip and its dashed "Draft" tags are tools of the mockup and are not built.
- The difference list at the end of this ticket: 156 rows from an audit of 2026-12-06 that compared the mockup with the build of commit 00ad080 in Chromium at 1280 by 900 and 390 by 844, clock fixed at 2026-12-01, reduced motion on. A builder works from its rows and looks at the mockup itself for anything a row leaves open.

## Coordinator's decisions

By recommendation under the owner's standing instruction, for the owner's read at Gate 3.

1. **Look and structure follow the mockup.** A row whose last column is empty is closed as the row says.
2. **What still holds, and wins over the mockup** (the tags of the difference list):
   - **(a) the accessibility checks.** Controls stay 44 by 44 (tabs, footer links, text links, quick-cost chips, the door heading's button); control edges stay `#807966` and faint ink `#6f6957`; the error summary stays on the guided start; radios and ticks stay 24 pixels; the phone layout changes page order, never CSS `order`; colour is never the only signal, so the word "short" stays on a phone.
   - **(b) the privacy guards.** Tabs stay buttons; every outside link keeps its words, its "opens the official site in a new tab" and its "Link not working?" line; the "Before I open this link" warning stays.
   - **(c) the money and content rules.** The fictional note on the picture, "Cash runs short first", the card's "not entered" and "I don't know" states, the caution-first partial statement and "Not an all-clear." stay. Nothing in a figure changes. Dana and Renee are oracles.
   - **(d) content the mockup never drew** (bank accounts, monthly bills, expected pay, payment method unresolved, cash and card, the timing request, Update, Record, Continue, Clear, the preview, copy by hand, the route chooser, the examples screen, the error screen) stays and is drawn as section 9 of the list says.
3. **Words.** The app's approved words stay wherever the app and the mockup say the same thing in different words (the rows tagged R2). Where the mockup has an element the app has no words for, the mockup's words are taken, after a read against `.agents/rules/authored-content.md` and the banned-phrase tests: the eyebrows "Step 1 of 2" and "Step 2 of 2", the "FICTIONAL: DANA" tag (the example's own name in place of DANA), "Day N" on the first cell of a week, "Plan ends", the footer's bold "Nothing is saved. Reloading clears it.", the doors' foot lines, the door pictures' lines, the "Next step" block, the tick list's descriptions, "Page 1" and "Page 2", the small calendar's key, "Counted Tue Dec 1", and the numbers 1 and 2 on the route card. Short forms the mockup needs (a cost's one-line summary, a badge for a cost with no pocket chosen) are built from the app's own word tables. Any other new sentence a builder needs is reported with its string, not invented silently.
4. **Rulings of ticket 55 that this ticket reverses:** 2 (the sheet becomes one screen: ticks beside the paper, with page tabs), 4 (`--wrap` becomes 75rem), 9 (Enter's small calendar is built), 10 (the lead takes the mockup's order: "First short day", the date as the poster, then the day and its figure, then the end-of-plan figure; every fact of today's lead stays on the screen), 13 (day cells become cards), 14 (the door pictures carry the mockup's month, figures, tag and lines), 15 (the quiet row is inline), 17 (a single-column screen takes the wide frame, each box at the mockup's own width, left aligned), 22 (the "Next step" block is built) and 23 (About is a dialog; the sheet has page tabs). `CONTEXT.md` records the lead's change, which replaces its decisions of 2026-11-29 and 2026-12-02 on the lead's order and the visible title; the title "Will my money last?" stays the screen's level 1 heading, visually hidden as the mockup hides its own.
5. **Rulings of ticket 55 that stand, as recorded differences:** 5 (one layout breakpoint at 64em; the mockup's two columns start at 900 pixels; phone tweaks of type and spacing at `max-width: 40em` are allowed in the frame and Start, pinned by GL13, and in the money picture's sheets, which also use `max-width: 24.25em` for the calendar band and `max-width: 20.75em` for 1 pixel gaps so seven day cards stay 44 pixels wide, pinned by GL15), 6 (the "Also note down" fold is open whenever it holds an answer or an error), 7 (a tab whose screen cannot show is hidden; the Enter tab is marked on the guided start), 3, 11, 12, 16, 18 to 21.
6. **Print is unchanged through the freeze** (rows W6 and W8 to W10). "Print" means the product's printed pages: the week sheet, the blank sheet, the route card and the food checklist. A browser print of a screen (the money picture, Enter, About) prints that screen as it is drawn, as ticket 55 recorded under its ruling 4; such a change is recorded, not prevented. The paper's own layout, its return table and its page count are pinned by the sheet's rows and by Dana's four-page cap, and a person re-enters from it. The screen around the paper changes (W1 to W5), and the screen preview gains the mockup's stamp only if print does not see it. Listed for the owner.
7. **Where the mockup disagrees with itself** (section 10 of the list): each screen is drawn as the mockup draws that screen, because that is what the owner saw, even where two screens differ. So the guided start keeps its own field look (a 1.5 pixel soft edge) and its own error look (the Ink bar and tint, with the error's words, which are never colour alone), and Enter keeps its Ink boxes and its pencil error box. Headings take the size the mockup gives them on each screen. The accidental "date strip" on day cells is built. Only where one screen contradicts a rule is it changed: the pay chip is kept inside its cell, and the mockup's raw colours become tokens with a contrast row each. (Revised 2026-12-06 before stage C; the first wording chose one look for every screen.)
8. **Enter's costs.** A cost row shows its name, a one-line summary and, when no pocket is chosen, a badge. "Change" keeps the row's head and opens the cost's fields beneath it in the mockup's dashed box and two-column grid; every field the app asks today stays. "Add a cost" opens the same box, with quick chips that fill in the name, labelled with the guided start's own option names, 44 pixels tall. Row E22 (the usable total reading "no figure yet" while an empty cost is open) is checked first and fixed if it is real.
9. **Ticket 54's income fields** are not restyled here beyond the fold's item heads and spacing. Ticket 54 stage 2 builds them on this ticket's look.
10. **Stages.** Each ends with the full check passing and an independent review, is committed on its own, and leaves a shippable app.
    - **Stage A: the frame, the shared parts and Start.** Rows SH1 to SH21 and ST1 to ST12.
    - **Stage B: the money picture and motion.** Rows P1 to P41 and M1 to M3.
    - **Stage C: Enter and the guided start.** Rows E1 to E27 and G1 to G22.
    - **Stage D: the week sheet's screen, Food and About.** Rows W1 to W5, F1 to F13 and A1 to A3.
11. **Schedule.** The feature freeze is Tue Dec 8. A stage that has not passed the full check and review by the end of Mon Dec 7 is held until after Gate 3. Ticket 54's stages 2 and 3 follow stage C, so the income forms are built once.

## Acceptance

- [ ] Each stage: the full check passes, an independent review is recorded, and screenshots of the changed screens at 390 and 1280 wide are set beside the mockup's. Every row of the stage is marked closed, kept (with its tag) or held, in the stage's note under Comments.
- [ ] Contrast pairs for every new token pass in `tokens.test.ts`; axe passes on every screen state the suite visits.
- [ ] No Dana or Renee figure changes; the printed sheet is unchanged.
- [ ] No new origin, font file, image file or dependency. Each raise of the first-load limit is recorded here.
- [ ] `CONTEXT.md` records the lead's new order.

## The difference list

Audit of 2026-12-06 against commit 00ad080.

**How to read the tables.**
- `mock l.N` is a line of the mockup's `index.html`. App paths are relative to `src/ui/`.
- Last-column tags:
  - **(a)** accessibility checks
  - **(b)** privacy guards
  - **(c)** money and content rules
  - **(d)** content the mockup never drew
  - **R n** a ticket 55 coordinator ruling. R2 means "the app's words stay"; R4 means "print unchanged".
- No tag means closing it collides with nothing.

**Colours.**

| Name | Hex |
|---|---|
| Ink | #1b2433 |
| soft | #485164 |
| line | #cdc4ae |
| card | #fffdf7 |
| paper | #f4efe4 |
| paper2 | #ebe4d2 |
| primary | #243b6b |
| pencil | #b3361b |
| app control edge | #807966 |
| app faint | #6f6957 (mockup #8b8470) |

---

### 0. Shell: header, tabs, footer and shared parts (every screen)

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| SH1 | Frame width | `.wrap{max-width:1200px;padding:0 32px}` (l.26): content 1136px, left edge at x=72 at 1280 | `--wrap:72rem` (styles/tokens.css:72) plus 2rem padding (shell/frame.module.css:151-156): content 1088px at x=96 | LOOK | Set `--wrap: 75rem` |
| SH2 | Narrow screens | Every screen uses the 1136px wrap | Food routes, California food, the tick list, About, examples, Update, Record and Continue keep `--measure` (frame.module.css:2-7): 544px at x=368, while the header stays at x=96 | STRUCTURE | R17. Nearest: wide flag, with each content box at the mockup's own width (zip box 760px), left aligned at x=72 |
| SH3 | Header bar | Padding 14px 32px (l.39); 67px tall | Padding 12px (frame.module.css:20); 69px tall | LOOK | Padding 0.6875rem gives 67px with 44px tabs |
| SH4 | Tab size | 600 16px/24px, padding 7px 12px, 38px tall; phone 15px, 6px 10px, 35px (l.43, 596) | 44px tall, padding 0 12px (frame.module.css:100-110, 164-167) | LOOK | (a) 44px targets: keep |
| SH5 | Tabs shown | Always four: Enter, Calendar, Week sheet, Food (l.688-693) | With no picture yet, only "Enter" and "Food" (shell/tabs.ts:44-49) | STRUCTURE | R7 |
| SH6 | Current tab on the guided start | None marked | "Enter" filled Ink (tabs.ts:52-55) | STRUCTURE | R7 |
| SH7 | Phone header | Brand 19px (l.597); tabs always on a second row (92px bar) | Brand 21px (frame.module.css:44); tabs share the name's row when they fit (69px) | LOOK | Below 40em: brand 1.1875rem, nav `flex-basis:100%` |
| SH8 | Fictional mark | No header mark. "FICTIONAL: DANA" tag (700 15px uppercase, 2px Ink, padding 2px 10px, l.54) in an eyebrow on Enter and the picture, a rotated stamp on the paper, a tag on Start's mini calendar | "FICTIONAL" tag (700 16px, padding 2px 12px) beside the name on every screen (frame.tsx:87-92, frame.module.css:77-88) | STRUCTURE, WORDS | (c) labelled either way; R2 for the name. Move it into the eyebrow (E1, P2) |
| SH9 | Footer contents | One row: bold "Nothing is saved. Reloading clears it." · "About and limits" · "Clear my work" · right-aligned "Demonstration build, fictional examples, not yet reviewed for public use" (l.70-72, 914-921) | "Clear my work" (only with work), "Blank sheet to print", "About and limits" (frame.tsx:15-19), then on its own row "demonstration build, …" in lower case (index.html:20, base.css:95-101) | STRUCTURE, WORDS | R2. Missing the bold line; extra "Blank sheet to print"; order differs; capital D. Layout: one flex row with `margin-left:auto` |
| SH10 | Footer spacing | Padding 18px 0 40px; links are 23px of text | Margin-top 32px; each link a 44px button with a 12px top margin (controls.module.css:60-73); 128px tall vs 82px | LOOK | (a) 44px: keep min-height, drop the margin |
| SH11 | Footer column | Always at x=72 | Follows the screen: x=368 on narrow screens, under a header at x=96 | LOOK | Follows SH2 |
| SH12 | Space above and below a screen | `.screen` padding 34px 0 56px; phone 18px 0 40px; picture 22px (l.48, 50, 594) | Column padding 24px top (frame.module.css:5); 12px on the guided start | LOOK | Match per screen |
| SH13 | Button width below 64em | `.btn` is sized to its label at every width (l.55); full width only for the ZIP button and the route-card foot at ≤640 | Primary and secondary are 100% wide below 64em (controls.module.css:3-6, 30-33, 51-57). The picture's "My week sheet" is 358px at 390 (mockup 169px) | LOOK | `fit-content` at every width |
| SH14 | Button size | Padding 10px 22px, 50px tall | Padding 12px 24px, 54px tall | LOOK | 0.625rem 1.375rem |
| SH15 | Text links | `.link`: no padding, 26px line (l.59) | 44px tall, margin-top 12px, margin-right 16px; stacked links sit 56px apart | LOOK | (a) keep 44px; drop the margin-top; use a 12px row gap |
| SH16 | Paragraph measure | `p{margin:0}` (l.22); full box width | `p{margin-bottom:16px;max-width:65ch}` (base.css:45-50): wraps at about 696px in 1088px cards | LOOK | No cap inside cards and panels; margin 0 where the mockup has none |
| SH17 | Radios and ticks | Native 13×13 (24px only on the sheet's ticks, l.415) | 24×24 everywhere | LOOK | Optional |
| SH18 | Control edges | #cdc4ae, 1.5px or 2px (1.5 to 1) | #807966 (tokens.css:25) | LOOK | (a) 3 to 1: keep |
| SH19 | Faint ink | #8b8470 (3.2 to 1) | #6f6957 | LOOK | (a): keep |
| SH20 | Selects | Native chevron, padding 10px 12px | Drawn triangle, padding-right 32px (california-food.module.css:35-50) | LOOK | Optional |
| SH21 | Inner label weight | A box's own label ("Amount in dollars") is 400; the legend is 700 (l.277, 1679) | Every label 700 (money-field.module.css:6-10, text-field, date-field) | LOOK | 400 under a bold legend |

### 1. Start

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| ST1 | Purpose line | "No account, no sign-up, no AI." 20px, margin-top 14px | "No account, personal phone or AI needed." (start.tsx:72) | WORDS, LOOK | R2 |
| ST2 | Extra intro | None; the footer carries the warning | "Nothing you type is saved. Closing or reloading this page loses your work, so print or copy what you need before you leave." (start.tsx:73-76). Pushes the doors down 55px (y 319 vs 264) | STRUCTURE, WORDS | (c)/R2. Owner's call if SH9 restores the footer line |
| ST3 | Door words | "Work out my money" / "What I can use, and whether a day runs short."; food: "Enter your ZIP code. See the official ways to apply." | "Work on my money" / "See what can be used and what needs to last."; food: "Choose an official online or paper route. No money questions are asked." | WORDS | R2 |
| ST4 | Door foot line | "Start with my money →" and "See the ways to apply →", 700 17px, pinned to the foot (l.83, 711, 721) | None | STRUCTURE | R2 (new words) |
| ST5 | Door shape | Radius 18px; phone shadow 4px 4px, padding 20px (l.78, 600) | Radius 16px (surface.module.css:20-25); shadow 6px 6px at every width | LOOK | Radius 1.125rem; 4px shadow below 40em |
| ST6 | Door heading | h2 36px tall | h2 44px (holds a 44px button), so the description sits 11px lower | LOOK | (a): keep |
| ST7 | Money door picture | "December 2026" (700 14px soft), a "FICTIONAL: DANA" tag over the top-right edge, Dana's figures $153 to −$37 (700 12px). Cells #f7f2e6, radius 4; box radius 12, 169px tall (l.84-92, 1045-1053) | Shapes only: no title, tag or figures (start.tsx:17-34). Cells #f4efe4 (start.module.css:82-89); box radius 10, 140px tall | STRUCTURE, LOOK | R14 |
| ST8 | Food door picture | Numbers 1 and 2 in the circles; lines "Enter your ZIP code", "See the ways to apply", "Food before benefits arrive" (600 16px); a "SAMPLE" tag; padding 6px 8px | Empty circles and grey bars (start.module.css:101-143); padding 12px | STRUCTURE | R14 |
| ST9 | Quiet row | Two entries in a flex row, gap 28px. Label 700 18px; a 2px Ink border-bottom runs under the label and its inline description (16px soft: "Two made-up people.", "Fill it in by hand.") (l.98-100) | Three entries in a 3-column grid. Each label has a text underline, with the description below in 17px: "Two made-up people with made-up money. Nothing to type.", "Fill it in by hand. Nothing is typed." (start.module.css:146-170, 214-216) | STRUCTURE, LOOK, WORDS | R15 / R2 |
| ST10 | Quiet row on a phone | Column; label and description both underlined | Description not underlined, 17px | LOOK | |
| ST11 | "Continue my work" entry | None | First quiet entry | STRUCTURE | (d): a third quiet link |
| ST12 | "Back to my money picture" | None | Shown once a picture exists (start.tsx:114-118) | STRUCTURE | (d) |

### 2. Guided start (steps 1 to 6)

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| G1 | Column | 1184px wrap from 64em: card at x=80, 1120px (l.302) | x=96, 1088px | LOOK | Follows SH1 |
| G2 | Heading | h1 at y=101, card straight under it | h1 at y=81, margin-bottom 12px | LOOK | |
| G3 | Card | Padding 18px 18px 8px; margin-bottom 24px (l.252) | 12px 16px from 64em, 16px below; margin-bottom 16px (guided.module.css:4-10, 306) | LOOK | |
| G4 | Step heading | h2 with no size: 25.5px at every width, margin 0 (l.738) | 26px at 1280 but 22.28px at 390; margin-bottom 8px (guided.module.css:53) | LOOK | 1.5em, margin 0 |
| G5 | Intro paragraphs | Full card width, no gap | 65ch with 16px gaps | LOOK | SH16 |
| G6 | End date field | Auto 154px wide, 52px, padding 10px 12px (l.119) | 320px wide, 48px, padding 8px 12px (date-field.module.css:18) | LOOK | |
| G7 | Skip | Ghost `.btn` "Skip to entering my money": 2px primary, 50px (l.741) | Plain underlined link | LOOK | Use controls.choice |
| G8 | Back | 1.5px #cdc4ae, padding 8px 14px, 48px (l.295) | 1.5px #807966, padding 8px 16px, 44px (guided.module.css:136-148) | LOOK | (a) for the edge; 3rem tall |
| G9 | Next | Padding 10px 22px, 50px | 12px 24px, 54px | LOOK | |
| G10 | Option buttons | min-height 48px; phone padding 8px 14px (l.258) | 45px; phone 8px 16px (option-row.module.css:23) | LOOK | 3rem |
| G11 | Open panel | Padding 10px 14px (desktop) or 12px 14px; no top margin (l.276, 313) | 8px 16px or 16px; margin-top 8px or 12px | LOOK | |
| G12 | Release-card note | Padding 8px 14px or 10px 14px | 8px 16px or 12px 16px | LOOK | |
| G13 | Boxes inside panels | 1.5px soft #485164, radius 8, padding 6px 10px, 44px; width up to 20rem (320px); "I don't know" under the box (l.279) | 2px Ink, radius 10, padding 8px 12px, 46px; 10rem (160px), "I don't know" beside it | LOOK, STRUCTURE | Matchable: #485164 is 7.9 to 1 |
| G14 | Card access hint (step 2) | None | "Can the card be used today?" | WORDS | R2 |
| G15 | "Add a card fee", "Remove", "Add another cost", "Add another bill" | `.gplain`: Ink, 700, padding 6px 0, margins 4px 12px 4px 0 (l.299) | Primary blue, 600, margins 4px 16px 0 0 | LOOK | An Ink variant |
| G16 | Field in error (step 4) | `.gbadf`: a 4px Ink left bar, radius 0 8px 8px 0, Paper 2 tint #ebe4d2, "No red"; the inner label stays 400 (l.267-272) | A 2px pencil edge all round, radius 10, tint #fff1ec; the box inside gets a pencil edge (field-error.module.css:7-25) | LOOK | Stage A used Enter's look; see section 10 |
| G17 | Error summary | None: the option says "Needs a change" and focus goes to the field | "2 things to fix. Nothing was saved yet." above the options | STRUCTURE, WORDS | (a): keep, restyle |
| G18 | Step 5 columns | 14rem 10rem 14rem (l.324) | 14rem 20rem 14rem (guided.module.css:221-223) | LOOK | |
| G19 | Step 5 "How it will be paid" | Nothing chosen when it opens | "I don't know" already chosen | STRUCTURE | (c) owner's call |
| G20 | Step 6 summary | "Food: $6; Every day …; Can be paid by: Cash or card; Kind: …" | Adds "Paid from: Not decided;" | WORDS | R2 |
| G21 | Step 6 list width | Full card width | 65ch | LOOK | |
| G22 | Phone, step 3 | Legend margin 6px; options 48px; heading 25.5px | 12px; 45px; 22.28px | LOOK | |

### 3. Enter

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| E1 | Eyebrow | "Step 1 of 2" (700 15px soft) and the "FICTIONAL: DANA" tag (l.749) | None | STRUCTURE, WORDS | R2 |
| E2 | Heading | 52px, margin-top 6px, y=136 | 52px, y=93 | LOOK | |
| E3 | Purpose line | 18px soft, full width | 17px Ink, 65ch, margin-bottom 24px (enter.module.css:6-8) | LOOK | |
| E4 | Two columns | `1fr 340px`, gap 40px, from 901px; main column 756px (l.104, 571) | From 1024px; main 707px | LOOK | R5 |
| E5 | Stage card | Padding 22px 24px, 18px between cards; 16px padding only at ≤640 (l.105) | 24px from 64em and 16px from 641 to 1023; 24px between cards (enter.module.css:11-16, 173) | LOOK | |
| E6 | Stage head | Gap 14px, margin 14px; purpose 16px/24px, margin-top 2px (l.106-109) | Gap 12px, margin 12px; purpose 17px/25.5px | LOOK | |
| E7 | Stage words | "Dates" / "Money I have" / "Counted on Day 1, cash and card kept apart." / "Day 1, the day I counted this money" | "Plan dates" / "Money I have now" / "Cash and card are kept apart." / "Day 1: the day I counted this money" | WORDS | R2 |
| E8 | Date fields | Auto 172px, 52px tall | 320px or 300px, 48px | LOOK | |
| E9 | Hints | 15px/22.5px | 16px/24px | LOOK | |
| E10 | "I'm not sure." tick | First line 700; 13px box | First line 400; 24px box | LOOK | |
| E11 | Plan end line | "Plan ends Mon Dec 14." as a 15px soft hint | "Plan end: Day 14, Mon Dec 14" in 17px Ink | WORDS, LOOK | R2 |
| E12 | Money boxes | One 190×55 box, 2px Ink, with a separate "$" (700 17px soft) and the figure in 700 19px; the only label is "Cash" (l.114-117) | An extra bold label "Amount in dollars"; the box is 190×49; Dana's amount shows "$140" typed inside, with no separate "$" (money-field.module.css:100-146) | STRUCTURE, WORDS, LOOK | (a)/R2. Always draw the sign |
| E13 | Pills | "I don't know the amount"; 2px #cdc4ae; checked is a solid Ink fill | "I don't know" with the tick visible; #807966; checked is a Paper 2 fill | WORDS, LOOK | R2; (a) known |
| E14 | Card access segments | 2px Ink frame, radius 12; 700 16px, padding 10px 18px, 46px; chosen Ink; radios hidden. Phone: one row of three equal segments at 15px (l.125-131, 634-636) | Radios visible, chosen Paper 2, 17px, 44px. Phone: stacked in a column 320px wide | LOOK, STRUCTURE | (a). On a phone keep one row |
| E15 | Bank accounts | None | An h2 section between card access and the fold | STRUCTURE | (d): mockup `.field`, `.money` box and pills, no serif h2 |
| E16 | "Also note down" summary | Serif 18px, padding 6px; "+" glyph 22px; "optional" 15px; margin 14px, padding 10px (l.133-137) | 20px; drawn plus; "optional" 16px; 16px and 8px (enter.module.css:76-130) | LOOK | |
| E17 | Fold on arrival | Closed for Dana | Open (Dana has expected pay) | STRUCTURE | R6 |
| E18 | Fold contents | Three short items, each a serif 20px title and a 15px hint: a 190px time box; expected pay as three chips ("Tue Dec 15", "Amount: I don't know", "Not counted"); and the link "Add a withdrawal" (l.780-787) | The full time field "(optional)"; h2 "Pay I expect" with a seven-field fieldset; the withdrawal section | STRUCTURE, WORDS | R6/(d). Hints differ: see the note under this table |
| E19 | Cost rows | Name 700 18px, a "No pocket chosen" badge (700 14px, 1.5px soft, radius 4) and a short line "$6 every day · Cash or card" (16px soft). Change/Remove 14px apart; 78px rows; no rule above the first (l.138-143) | The long line "$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: …; Paid from: Not decided; Kind: …"; no badge; actions 44px, about 30px apart; 133px rows; a rule above the first row (costs-section.module.css:31-48) | WORDS, STRUCTURE, LOOK | R2/(c) |
| E20 | Cost "Change" | Inline: the row stays and adds Amount ($ box), "Pay it from" segments (Cash / Card / "Not chosen yet") and "Save". From the picture, the row is highlighted #fbf6e6 with a 2px Ink inset ring (l.144-150, 1411-1423) | The row is replaced by the whole "Cost" fieldset (about 20 controls) and "Close this cost" | STRUCTURE, WORDS | (d)/R2. Keep the row head; draw "When" and "Paid from" as segments |
| E21 | Add a cost | Dashed 1.5px Ink box, #fffaf0, padding 16px. Quick chips Food / Bus / Phone / Contact / Family (40px); a 2-column grid of Name, Amount, How often, Can be paid by and Pay it from; "Add this cost" (l.151-154, 1460-1468) | The same full fieldset as E20, no chips, "Close this cost" | STRUCTURE, LOOK, WORDS | (a) chips to 44px; R2 |
| E22 | Assets card while an empty cost is open | "Usable $178" holds | Usable total turns "no figure yet", and the phone strip says "Assets so far: nothing counted yet" while Cash $140 and Card $38 still show | STRUCTURE, WORDS | Likely a defect; (c) invariant 1 |
| E23 | Review button | "See my money picture": 19px, 56px tall, padding 12px 30px | "Review my money picture": 17px, 54px | WORDS, LOOK | R2 |
| E24 | Error box | Inside stage 3, above the costs | Above the buttons | STRUCTURE | Known |
| E25 | "Assets so far" card | h2 22px; "Counted Tue Dec 1" (15px); labels 400; Card "$38, available"; "Usable" with a 32px figure. A small month calendar: caption serif 15px, 32px cells, Day 1 filled Ink, the plan end with a 4px bar, a dot on one-off days, and the key "Filled: Day 1. Dot: a one-off cost. Bar: plan ends." (13px). "Costs listed: 4" (15px) (l.157-179, 1366-1391) | h2 26px (assets-card.module.css:16); no "Counted" line; labels 700; "$38"; "Usable total"; no calendar; "Costs listed: 4" (17px) | STRUCTURE, WORDS, LOOK | R9/R2 |
| E26 | Phone assets strip | Sticky at the top with a 2px Ink rule; "Usable $178 · 4 costs" and a "Show"/"Hide" link (l.583-587) | Not sticky; "Usable total $178 · 4 costs ▾" | LOOK, WORDS | R1/R2 |
| E27 | Blank Enter | | Captured, not compared | n/a | |

E18 hint differences:
- "Printed on your sheet. Changes no figure." vs "Printed on your sheet so you know when you counted. It does not change any figure."
- "Noted for your sheet. Never counted." vs "Expected pay is written down and not counted. The plan uses only money I have received."
- "Moves card money to cash. Only the fee is lost." vs "A withdrawal moves money from the card to cash. Only the fee is lost."

### 4. Money picture

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| P1 | Heading | Visually hidden "My money, day by day" (l.827) | Visible "Will my money last?" at 52px | STRUCTURE, WORDS | R2 |
| P2 | Eyebrow | "Step 2 of 2" with the tag ("FICTIONAL: DANA", "FICTIONAL EXAMPLE, PARTIAL", …) | None | STRUCTURE, WORDS | R2 |
| P3 | Fictional note | Only in the About dialog | A boxed paragraph: "Fictional example, counted after a made-up $100 cash withdrawal with a $2 fee. …" (money.module.css:2) | STRUCTURE | (c): keep |
| P4 | Plan line | None | "Plan: Day 1, Tue Dec 1 to Day 14, Mon Dec 14." | STRUCTURE, WORDS | (c)/R2 |
| P5 | Side column top | y=137, level with "First short day" | y=316 (the heading, note and plan line sit above the grid) | STRUCTURE | Put them inside the grid's first wrapper |
| P6 | Headline | "First short day" / poster "Fri Dec 11" (80px) / "Day 11, −$7 short" (700 24px serif) / "Ends the plan −$37 short. Covers the costs you listed only." / "Not an all-clear." | "Money left at the end of Day 14, Mon Dec 14" / poster "−$37 short" / "First short day: Day 11, Fri Dec 11" / "−$7 short" / "Covers the costs you listed only." / "Not an all-clear." | STRUCTURE, WORDS | R10, known |
| P7 | Partial headline | Poster "Thu Dec 17"; "Day 17, −$2 short† (after the plan ends)"; "† Leaves out: card money, access not confirmed." | Poster "$16" with "does not include: …"; "No short day shows yet. These figures leave something out." | WORDS, STRUCTURE | (c) both say what is left out; R2 |
| P8 | No short day | Poster (small, 48px): "No short day shows yet." | "$472" and "No short day in this plan for the costs listed." | WORDS, STRUCTURE | R2/R10 |
| P9 | Can't tell yet | Poster 58px "I can’t tell yet."; 24px serif "Add a cost to see when money runs short."; the button; a dashed box with no heading: "Tue Dec 1 to Mon Dec 14. The days fill in once a cost is listed." (l.1060-1063, 223) | "$100" with "does not include…"; "I can't tell yet." (about 26px); the button; an h2 "Money left at the end of each day"; a dashed box with no dates | WORDS, STRUCTURE, LOOK | R10/R2 |
| P10 | "Cash runs short first" | None | Shown in the back-on-track and two-month states | STRUCTURE | (c)/(d) |
| P11 | Calendar card | Radius 18. Phone: still a card inset 16px, radius 18, 4px shadow, padding 12px 8px (l.219, 610) | Radius 16. Below 64em: a full-bleed band with no radius, side edges or shadow | LOOK | Known; (a) 320px. Card from about 23.5em |
| P12 | Caption | Visible "December 2026" (serif 700 18px); the long name is `aria-label` only (l.225, 1130) | Visible "Money left at the end of each day, December 2026" (700 17px sans; calendar.module.css:26-30) | WORDS, LOOK | Hide the first half |
| P13 | Weekday heads | 700 13px soft, left aligned; phone initials S M T W T F S | 700 16px, centred; "Sun" to "Sat" at every width | LOOK | |
| P14 | Day cells | Separate rounded cards: 98px tall, 5px gaps, 1.5px #cdc4ae edge, radius 9; phone 56px, 3px gaps, radius 6 (l.224-229, 613-619) | A ruled table: 1px #807966 rules, no radius, 66-69px tall (calendar.module.css:18-52) | LOOK | R13; (a) use a #807966 edge |
| P15 | Date number | Top left, serif 700 16px, on a "date strip" (see section 10) | Centred, sans 400 16px | LOOK | |
| P16 | Week-start labels | "Day 1", "Day 6", "Day 13" in 11.5px at the top right (l.1152, 235) | None | STRUCTURE | Add |
| P17 | Figure | Serif 700 20px, left aligned; phone sans 13px | Sans 700 16px, centred | LOOK | |
| P18 | The word "short" | Its own line, 700 12.5px; hidden on a phone (l.238, 621) | On the figure's line ("−$7 short"); wraps on a phone | LOOK | Own line; keep it on a phone (colour is never the only signal) |
| P19 | Short-day edge | 2px Ink, radius 9 | 3px Ink; the first short day 5px double | LOOK | R12 |
| P20 | Pencil ring | A hand-drawn loop round figure and word, spilling 9px past the cell (l.347-348, 1115) | A tidy pill round the figure (round the date below 64em) | LOOK | Known; the path could be reused |
| P21 | One-off cost | "Contact −$15" in full, 700 11.5px over a 1.5px rule | 16px bold, cut short: "Contact –…", "Family co…" | LOOK, WORDS | 11.5px |
| P22 | "Plan ends" bar | A black "Plan ends" bar on the last plan day; on a phone a 5px bottom edge (l.344, 629, 1161) | None | STRUCTURE | Add |
| P23 | Pay day | Chip "Pay expected, not counted"; on a phone "Pay, not counted" | The word "Pay" | WORDS | (c)/R2 |
| P24 | Days outside the plan | Transparent, no edge, faint serif, the month on the first ("Nov 29", "Dec 27") | Paper fill with rules; sans "29" with no month | LOOK, WORDS | |
| P25 | Chosen day | 3px primary outline (l.232) | A 3px underline under the date | LOOK | Owner's call |
| P26 | Key | Short, First short day, Pay, One-off, Back on track. Shows only the marks on the calendar (l.1217-1224). Swatches 18×14; 14px text, gaps 6px 18px | First short day, Short, Pay, One-off, Back on track (calendar-key.ts:8-14). Always shows First short day, Short and One-off cost, even with no short day or no one-off cost. Swatches 20×20 (a double box in a circle, a box with lines); 15px text | STRUCTURE, LOOK | Filter to the marks drawn; reorder |
| P27 | Leaves-out line | "† Leaves out: …" under the key (l.372) | "† does not include: …" above the caption | STRUCTURE, WORDS | R2 |
| P28 | Month bar | #cdc4ae edges; month heading h3 serif 18px | #807966; about 17px | LOOK | (a) for the edge |
| P29 | List view | Caption hidden; 16px sans figures; short rows hatched #fbf3ec and bold (l.397-401) | Visible caption; serif 24px figures; short rows neither hatched nor bold (money.module.css:68-106) | LOOK, STRUCTURE | |
| P30 | Tray | h3 22px; "Counted Tue Dec 1" (16px); labels 400; Card with a small inline "available"; "Usable" | h2 26px; "Counted on Day 1, Tue Dec 1"; labels 700 (tray.module.css:26-31); a separate line "Card access: Available"; "Usable total" | LOOK, WORDS | R2 |
| P31 | Tray, card not counted | Card "no figure yet" and the note "Not counted. Access not confirmed." | Card "$200" and "Card access: I don't know" | WORDS, STRUCTURE | (c) invariant 2 holds in both; R2 |
| P32 | "No card" | Sans 600 17px | Serif 24px | LOOK | |
| P33 | Total costs fold | 15.5px; "(4)" soft; open list shows name on the left and "$6 a day" on the right, with dotted rules (l.206-217) | 700 17px; bulleted sentences "Food: $6 each day, Day 1 … Paid from: Not decided." The app also shows "Total costs (0)" where the mockup hides the fold | STRUCTURE, WORDS | R2 |
| P34 | How long it lasts | h3 24px; 15px sub-line | h2 26px; 17px; adds "These figures leave something out." and "Daily costs carry on past the plan end." | LOOK, WORDS | |
| P35 | A day chosen | h3 "Fri Dec 11" with "Day 11". h4 "Money left" and "Debits" each with a 1px Ink rule above. h5 "(Money leaving on this day)" in 700 13px. A bulleted list "Food −$6 (cash or card, no pocket chosen)" with a primary link "Choose cash or card". A ghost button "Add a cost on this day" (l.374-396, 1237-1258) | "Day 11, Fri Dec 11" in one heading; no rules; 400 17px sub-line; no bullets; "(cash or card, not decided)"; the link in Ink 700; no "Add a cost on this day" | STRUCTURE, WORDS, LOOK | R2 |
| P36 | Sections the mockup never drew | n/a | "Payment method unresolved", "Cash and card", "Ask to move or split a payment", "Expected pay, not counted" (with "No expected pay is recorded."); margin 32px, padding 16px (money.module.css:17-29) | STRUCTURE | (c)/(d): `.foodhelp` spacing (40px/20px) and dl rows |
| P37 | Food help | h2 25.5px; margin 40px, padding 20px; h3 19px (l.402-405) | 26px; 32px and 16px; h3 20px; plus the "Before I open this link…" warning | LOOK, STRUCTURE | (b)/(c): keep the warning |
| P38 | Next step | Block "Next step" with "Official ways to apply for food assistance. No money questions.", "Start food assistance" and "My week sheet"; links "Change my money and costs" and "Back to start" (l.406-409, 842-846) | None. Primary "My week sheet", then stacked links "Print a blank week sheet", "Update from today", "Record what happened", "Change my money and costs", "Back to start" | STRUCTURE, WORDS | R22; (d) |
| P39 | Phone order | Uses CSS `order` (l.570-581) | Page order | STRUCTURE | (a), R11 |
| P40 | Phone calendar | See P11, P13, P14, P17 and P18 | | | |
| P41 | Day panel flash | None | The figures flash on a change of day | MOTION | |

### 5. My week sheet

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| W1 | Layout | One screen: a 300px sticky column of ticks beside the page tabs and the desk (l.412-424) | Two screens: the tick list, then "Preview and print" | STRUCTURE | Known (ruling 2 of the rulings list) |
| W2 | Heading and lead | "The paper you take with you. Tick what goes on it." | Tick screen: a lead card (Usable total / End of plan / First short day). Preview: "This is what the printer gets." | STRUCTURE, WORDS | (d)/R2 |
| W3 | Tick list | h2 "What goes on the sheet". Rows: a bold title with a 15px soft description, padding 12px (l.414-417, 1484) | h2 "What prints on my sheet". One 600 label per row, padding 8px | WORDS, LOOK | R2; the six label pairs are below this table |
| W4 | Actions | Full-width "Print this sheet"; bold "Nothing is saved. This paper is how you come back."; ghost "Back to my money picture"; link "Change my money and costs" | Tick screen: "Preview and print", "Use a blank handwriting sheet", "Record what happened", "Change my money and costs", and "Keep the paper and its return values. …". Preview: "Print this sheet", "Copy by hand instead", "Change what prints", "Back to start" | STRUCTURE, WORDS | R2/(d) |
| W5 | Page tabs | "Page 1" and "Page 2" pills (l.419-421) | None | STRUCTURE | Known |
| W6 | Paper | Letter-shaped pages, padding 34px 38px, 14px type | One continuous paper 2983px tall, at 0.8 scale from 80em | STRUCTURE | R4 |
| W7 | Paper head | A rotated stamp "FICTIONAL: DANA" (l.428) | "PAPER TRAIL · MY WEEK SHEET · FICTIONAL"; plan line with years and "(14 days)"; no stamp | LOOK, WORDS | R4 |
| W8 | Paper body | Uppercase 13px section labels. Assets; then First short day beside How long it lasts; calendar; notes. Page 2: costs list, return table, CHECK | Serif headings in a different order: costs, calendar, first gap, payment method, then a boxed return table | STRUCTURE, LOOK | R4 |
| W9 | Paper calendar | "Day N" at the top right; serif 15px figures | No Day labels; sans figures; "First short day" written in the cell | LOOK | R4 |
| W10 | Paper foot | "Self-prepared and user-reported · Print date 2026-12-02 · Fictional: Dana · Nothing is saved. …" | "https://first-week-home.vercel.app · Print date: 2026-12-01 · Self-prepared and user-reported" | WORDS | R4 |
| W11 | Phone | | Captured, not compared | n/a | |

W3 label pairs, mockup then app:

| Mockup title / description | App label |
|---|---|
| "Money and dates" / "Counted money and the plan dates." | "Assets" |
| "Costs and calendar" / "Each day, with a line to write the real figure." | "Costs and the calendar" |
| "First short day" / "The first gap, in one line." | "First gap and payment restrictions" |
| "Return values" / "To re-enter later. Leave off if you hand this to someone." | "Return values, to continue on the website", with a separate hint "Leave the return values off a sheet meant for a helper." |
| "Space to write" / "Ruled lines for notes." | "Handwriting space" |
| "Application facts" / "Money on hand, not income." | "Facts for an official application (money on hand, not income)" |

### 6. Food

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| F1 | Route chooser | None: Food goes straight to the ZIP page | "Choose my assistance route" with "California · CalFresh" and "Somewhere else" | STRUCTURE | (d): door cards in Start's style |
| F2 | Column | 1136px wide; zip box up to 760px; route card full width | 544px | STRUCTURE | R17, known |
| F3 | Purpose line | 18px soft | 17px Ink | LOOK | |
| F4 | ZIP box | Padding 20px 24px; field and button in one row; help under the field (l.493-499) | Padding 16px 24px; help above the field; button under it | STRUCTURE, LOOK | Known |
| F5 | County select | Native chevron | Drawn arrow, padding-right 32px | LOOK | |
| F6 | Food-bank box | A row: h3 24px "Food before benefits arrive", the text, the address line "https://www.cafoodbanks.org/find-food/", and a ghost button "Open the food bank finder" at the right (l.487-488, 904-907) | Stacked: h2 26px "Food needed before benefits arrive", a link "Open the food bank finder (opens the official site in a new tab)", then "Link not working? …" | WORDS, STRUCTURE, LOOK | (b) invariant 7 / (c): keep the link and its words; it can wear the ghost-button look |
| F7 | Extras | None | "Print the food checklist", "Record what happened", "Official sources" (9 addresses), "Choose a different place" | STRUCTURE | (d) |
| F8 | Route card frame | Radius 20, shadow 7px 7px | Radius 16, shadow 6px 6px | LOOK | |
| F9 | Route card head | A row: h2 34px with the agency on the left and the chip on the right; padding 22px 28px; chip 15px, 29px tall | Stacked, chip under the agency; padding 24px 24px 16px; chip 16px, 34px (california-food.module.css:96-135) | LOOK | |
| F10 | Route card body | Ink number dots 1 and 2 (34px; 28px on a phone). "Ways to apply" (h3 24px) as a definition list with a 150px label column and dotted rules: Online with "Open BenefitsCal", Phone, Mail, Fax, In person, Paper form, California CalFresh line. A serif "+ Show the options" fold for proof (l.472-477, 510-517, 1551-1553) | No numbers. h3 20px "Apply on the official website" and "Paper and other ways to apply", labels stacked above their text with no rules, "Link not working?" after each link, "Show the options" drawn as a link | STRUCTURE, WORDS, LOOK | (b)/(c): keep the link words. Add the dots, the dl grid and the serif fold |
| F11 | Route card foot | "Checked 2026-12-03. Opening a link is not applying." plus bold "The county decides eligibility and timing.", a ghost "Print route card", and "Not your county? Choose another" | "Official sources checked December 3 2026." / "Opening a link is not applying." / "The county decides eligibility and timing." (not bold). "Print this route card" is a link outside the card | WORDS, STRUCTURE | R2 |
| F12 | Unknown-ZIP notice | Radius 14, #fffaf0 (l.506) | Radius 16, card fill | LOOK | |
| F13 | Phone | Route h2 28px; 28px dots; foot buttons full width | 26.26px; no dots | LOOK | |

### 7. About

| # | Where | Mockup | App | Kind | To close it |
|---|---|---|---|---|---|
| A1 | Form | A modal dialog over the current screen: radius 18, shadow 10px 10px, at most 640px, a sticky head with h2 28px and a ghost "Close", a scrolling body up to 70vh (l.527-535, 923-940) | A full narrow-column screen: h1 52px, a rule, cards, primary "Back to start" (about.module.css) | STRUCTURE | (a) focus handling; owner's call |
| A2 | Contents | Privacy; What the figures leave out; Not an all-clear; How days are counted; Fictional examples; Link not working?; Official sources; ZIP codes; Clear my work | What this site does not do; What happens to what you type; What to keep off this site; How days are counted; ZIP codes | WORDS, STRUCTURE | R2/(c) |
| A3 | Footer link | Opens the dialog | Still shown while on About | STRUCTURE | |

### 8. Motion

| # | Mockup | App | Kind |
|---|---|---|---|
| M1 | Days ink in over 0.15s with a delay of 14ms per plan day (Day 1 at 0ms); days outside the plan do not animate (l.229, 340, 1162) | Delay = week × 98ms + weekday × 14ms (calendar.module.css:585-603), so Day 1 starts at 28ms | MOTION |
| M2 | The ring draws over 0.4s from page load (l.348) | Draws over 330ms once its own day has faded in and is on screen (the owner's pick U5 B, 2026-12-08, ticket 61 stage 3c; at Light and Still, and where the browser has no observer, it is there complete). Was: starts 150ms after its own day inks in | MOTION |
| M3 | Flash only on Enter's side values (l.1365) | Also on the picture's day panel | MOTION |
| M4 | Door lift and the caret's turn | Same | none |
| M5 | Day border turns Ink on hover (l.231) | Not checked | n/a |
| M6 | Reduced motion turns all of it off (l.662-664) | Same | none |

### 9. How the mockup's style would draw content it never drew (d)

- **Bank accounts:** `.field` groups with the `.money` box and pills, not a serif h2. In the tray, the mockup's own `.note` lines ("Checking: $X, counted", l.1100-1101).
- **Monthly bills and the guided start's later changes:** the guided start already draws them in `.gcols` (l.318-323). On Enter they become `.cost` rows with a short line and the "No pocket chosen" badge, edited inline.
- **Expected pay:** the three chips as a summary (l.784); on the picture, `.panel` definition-list rows.
- **Payment method unresolved, Cash and card, Ask to move or split:** blocks in the food-help style (2px Ink top rule, 40px margin, 20px padding) with `.msum`-style rows.
- **Update, Record, the timing request, Continue, Clear, the preview, copy by hand, the error screen:** numbered `.stage` cards for the forms and `.small2`-style ink cards for results.
- **Examples screen and route chooser:** small raised door cards.

### 10. Where the mockup is inconsistent with itself

1. **Three error looks.** Enter's `.err` is a 2px pencil box (l.155). The guided start's `.gbadf` is a 4px Ink bar with a comment saying "No red" (l.267). The ZIP field has a pencil edge and pencil text (l.501, 504).
2. **Two step counters.** The guided start counts "Step N of 6"; Enter and the picture then say "Step 1 of 2" and "Step 2 of 2".
3. **The "date strip" is an accident.** `.day .top` (l.233) also matches the header's `.top` rule (l.38), so every date gets a beige band with a rule under it.
4. **The phone layout is broken.** `.foodhelp` has no `order` value at ≤900px, so "Food help you can ask for" renders above the headline. The phone layout also reorders with CSS, which the app's page-order check forbids.
5. **The pay chip overflows.** "Pay expected, not counted" runs out of the cell into the key on the back-on-track example's Dec 13.
6. **Fields differ between screens.** Guided: 1.5px soft edge, radius 8, 44px. Enter: 2px Ink, radius 10, 48-55px. ZIP: 56px tall, 24px letter-spaced.
7. **Headings of the same role have different sizes:** 22px, 24px, 25.5px (unset) and 26px.
8. **"Available" is written two ways:** "$38, available" on Enter and "Card available" in the tray.
9. **"short" is a word on the desktop calendar but hidden on the phone.**
10. **Values that fail the app's own checks:**
    - #cdc4ae edges (1.5 to 1)
    - #8b8470 faint text (3.2 to 1)
    - 38px tabs
    - 40px quick-cost chips
    - 13px radios
    - 23px footer links
11. **The calendar says its name twice** (the h2 and the table's aria-label).
12. **The chosen-day outline looks like the focus ring.**
13. **Raw colours outside the palette:** #f7f2e6, #fbf3ec, #fffaf0, #f9f3e3, #fbf6e6, #9a9384 and #f1eee6.
14. **Two "Clear my work" controls:** one in the footer (which reloads the page) and one in the dialog.

### 11. Count by screen and kind

A row can have more than one kind.

| Screen | Rows | LOOK | STRUCTURE | WORDS | MOTION |
|---|---|---|---|---|---|
| Shell | 21 | 16 | 5 | 2 | 0 |
| Start | 12 | 6 | 7 | 4 | 0 |
| Guided start | 22 | 18 | 3 | 3 | 0 |
| Enter | 27 | 18 | 12 | 13 | 0 |
| Money picture | 41 | 21 | 22 | 18 | 1 |
| Week sheet | 11 | 4 | 6 | 5 | 0 |
| Food | 13 | 9 | 7 | 3 | 0 |
| About | 3 | 0 | 3 | 1 | 0 |
| Motion | 6 | 0 | 0 | 0 | 3 |
| **Total** | **156** | **92** | **65** | **49** | **4** |

E27, W11, M5 and P40 are pointers or uncompared states and are counted only as rows. Collisions are tagged row by row; I did not total them.

### 12. The ten a person would notice first

1. **The calendar's days.** A ruled grid of small sans figures instead of rounded day cards with serif figures, date strips, "Day N" labels and the "Plan ends" bar (P14-P17, P22).
2. **The headline.** It leads with "Will my money last?" and "−$37 short" instead of "First short day: Fri Dec 11" (P1, P6).
3. **The week sheet.** Two screens and one long paper, with no Page 1/Page 2 tabs and no "FICTIONAL: DANA" stamp (W1, W5-W7).
4. **Food.** A narrow column, a route card with no numbered stops or ruled list, and an extra route chooser in front (F1, F2, F10).
5. **Enter's costs.** Paragraph-long cost lines, and "Change" opens about 20 controls instead of a three-field inline editor (E19-E21).
6. **The fictional mark.** "FICTIONAL" sits in the header instead of "Step 1 of 2" with "FICTIONAL: DANA" above the heading (SH8, E1, P2).
7. **Start's door pictures.** Grey shapes with no month, figures or tags, and no "Start with my money →" line (ST4, ST7, ST8).
8. **About.** A full page, not a dialog (A1).
9. **Enter's side card and fold.** No small calendar, no "Counted Tue Dec 1", and "Usable total"; "Also note down" opens full forms instead of chips (E18, E25).
10. **Rhythm on every screen, and the missing next step.** Full-width buttons on a phone, the 65ch cap and 16px paragraph gaps change the spacing everywhere (SH13, SH16). The picture also has no "Next step" block with "Start food assistance" (P38).

## Comments

- Written 2026-12-06 by the coordinator from the audit. Not captured by the audit, and so checked by each stage's builder against the mockup: Enter when blank, the sheet and the food pages on a phone, the guided steps on a phone other than step 3, day hover, and WebKit. Update, Record, the timing request, Continue, Clear, copy by hand, the blank sheet and the error screen were not captured; they follow decision 2(d).
- Stage A done, 2026-12-06 (the frame, the shared parts and Start). Evidence: the coordinator's `vp run check` exits 0 with 2,253 unit tests, Chromium 116 passed, WebKit 752 passed, and a first load of 216,950 of 220,000 bytes; an independent review approved with two fixes, both made.
  - Closed: SH1 (`--wrap` 75rem), SH2 and SH11 (every screen in the wide frame; a one-column screen keeps a 36rem box at the frame's left edge, so the header, the content and the foot share an edge), SH3, SH7, SH8 (the header's tag is gone; a shared eyebrow shows "Step 1 of 2" on Enter and "Step 2 of 2" on the picture with the tag "FICTIONAL: DANA", and every other screen that shows an example carries the tag over its heading; E1 and P2 close with it), SH9 (the foot is one row with the bold line), SH10, SH12 to SH16, SH21, ST2 (kept, tighter), ST4, ST5, ST7 (the money door shows Dana's fourteen figures, read from the fixture's own picture and pinned by a test), ST8, ST9 and ST10.
  - Kept: SH4, SH5, SH6, SH17 to SH19, ST1, ST3, ST6, ST11, ST12. Skipped as optional: SH20.
  - Differences that remain: with work held, the foot's demonstration line wraps to a row of its own at 1280, because four items and the line are wider than the frame; Food's wide boxes wait for stage D.
  - New words: "Step 1 of 2", "Step 2 of 2", "FICTIONAL: " with the example's name, "Nothing is saved. Reloading clears it.", "Start with my money →", "See the ways to apply →", "SAMPLE", the food door's three lines ("Enter your ZIP code", "See the ways to apply", "Food before benefits arrive"), and the quiet row's short descriptions "Two made-up people.", "Fill it in by hand." and "Re-enter from my paper sheet." The last is the coordinator's shortening of the app's own sentence and is not from the mockup. The demonstration line now starts with a capital D, in `index.html` and `scripts/policy.ts` alike.
  - Review fixes: "Change" and "Remove" on a cost row line up again below 64em; the doors' foot lines do not print; the breakpoint row GL13 allows the 40em phone tweaks in the frame and Start only; the Continue result's Tab rows walk the whole foot again, "Clear my work" included.
  - For the owner's read: the foot's "Nothing is saved." shares a screen with the buttons "Save this record" and "Save without printing". The demonstration line is now drawn by the app's foot (and by the no-script block), so a failure that takes the whole app down would leave a page without it; the smoke row pins the line's exact words.
- Stage B done, 2026-12-06 (the money picture and motion). Evidence: the coordinator's `vp run check` exits 0 with 2,266 unit tests, Chromium 757 passed, WebKit 755 passed with 4 skipped, and a first load of 219,858 bytes against a limit raised to 225,000 on the owner's standing word. Reviewed by a workflow: three lenses (behaviour and accessibility, likeness to the mockup, money and content rules), a skeptic per lens, one fix round and two rechecks. Of 12 findings, 9 were confirmed and 7 fixed (a doubled month name on a grid that opens on the 1st; the pay chip and "Day 1" spilling out of a card at widths between the phone and 1230 pixels; the plan-end edge covering "short" on a phone; Cash and card figures stranded off their row; a one-off cost of unknown or long amount spilling out of its card), with rows FIT1 to FIT5 and GL15. The other two were the coordinator's to rule, recorded in decisions 5 and 6.
  - Closed: P1, P3 to P30, P32 to P34, P36 to P38, P41, M1 to M3. Kept: P31 (invariant 2), P39 (page order), the sticky rule. Held for stage C: "Add a cost on this day" (P35).
  - The lead: a first short day with complete figures leads with "First short day", the date as the poster, then "Day 11, −$7 short", the end-of-plan figure, "Cash runs short first" when it applies, the two caveats and the fictional note. Every other state keeps the fact it led with, in the mockup's poster type, with its dagger and "does not include" lines; a first short day with a partial figure keeps the end figure as its poster. The title "Will my money last?" is the level 1 heading, hidden on screen. `CONTEXT.md` has the row.
  - Differences that remain, for the owner's read: the fictional note and the plan line (now in the Assets column) stay; "My week sheet" stays the one primary button, where the mockup fills "Start food assistance"; the calendar becomes a band across the gutters below about 390 pixels so seven day cards stay 44 pixels wide; a week holding a short pay day is taller than the mockup's, because the mockup's chip spills out of its card there; the chip reads "Pay, not counted" (or "Pay" on a short day) where a card is too narrow for the long words; a browser print of the picture prints the day cards.
  - New words: "First short day" as the lead's label, "Day N, " before the day's figure, "Plan ends", ", plan ends" at the end of the last plan day's name, "Pay, not counted", "Pay", the weekday initials (the full names stay for screen readers), "Next step", "Official ways to apply for food assistance. No money questions.", "Start food assistance", the Total costs fold's short forms ("$6 each day", "$15 on Tue Dec 1", "$600 every month", "$20 with no date", with each full sentence kept for screen readers), and the plan's dates before the no-cost box's sentence.
- Stage C done, 2026-12-06 (Enter and the guided start). Evidence: the coordinator's `vp run check` exits 0 with 2,287 unit tests, Chromium 780 passed, WebKit 778 passed with 4 skipped, and a first load of 223,141 of 225,000 bytes. A first builder was cut off when the session ended; a second took its partial work over, kept it and verified it. Reviewed by a workflow: three lenses, a skeptic per lens, two fix rounds and rechecks. Of 11 findings, 10 were confirmed and 9 fixed (among them a blue-on-Ink focus ring at 2.3 to 1 on a chosen segment, now with a white inner line and row EM5; an unfinished cost with no name still hiding the usable total; the "Rent or housing" chip, removed because a name alone cannot set the kind the guided start gives it; an empty new cost counted as a listed cost). The tenth, the Name box sitting lower than the Amount box beside it, was the coordinator's to rule: the name now has a row of its own from 64em, so its hint fits one line (row EM17; EM8 rewritten to match).
  - Closed: E1 to E3, E5, E6, E8 to E16, E18 to E25, E27, G1 to G13, G15 to G18, G21, G22, and the held P35 button "Add a cost on this day". Kept: E4 (the columns inside 64em follow the mockup), E7, E17, G14, G19, G20. Held: E26 (the phone strip is not sticky; its control reads "Show" and "Hide").
  - E22 was a defect: the assets card reviewed the whole draft, so one cost that did not build refused the review and turned the usable total to "no figure yet". The card now reviews only the costs that build; a balance that does not parse still gives no figure. Rows E22 (unit) and EM10.
  - Differences that remain, for the owner's read: the quick chips are "Food", "Bus or transport" and "Phone", from the guided start's own option names, where the mockup shows Food, Bus, Phone, Contact and Family; "Pay I expect" keeps its old form until ticket 54 stage 2 rebuilds it; the phone strip is not sticky.
  - New words: "Counted Tue Dec 1" (the counting day's date), the small calendar's key "Filled: Day 1. Dot: a one-off cost. Bar: plan ends." (without its last sentence under "I'm not sure"), "Show" and "Hide" on the phone strip, the badge "Paid from: not decided", the short cost line built from the app's word tables ("$6 every day · Cash or card", with "I don't know · every day · …" for an unknown amount and "not finished" for a cost that does not build), "No costs listed yet.", and "Add a cost on this day". The short line drops a daily cost's first and last day, its kind, who a bill is from and what is still owed; the long line stays as the row's description for screen readers.
- Stage D done, 2026-12-06 (the week sheet's screen, Food and About). Reviewed by a workflow: three lenses, a skeptic per lens, two fix rounds and rechecks. Of 15 findings, 12 were confirmed and fixed (among them a tick's title running into its description when it wraps; the preview screen's Tab-order guard lost when the sheet became one screen, now restored; the Assets tick's description, now "Counted money, and the day it was counted."; the empty paper's words when a part is ticked but no record is chosen; a coverage reason that was only partly true, corrected by the coordinator). The first-load limit was raised to 230,000 bytes on the owner's standing word (226,983 bytes after the stage).
  - Closed: W1 (one screen: the ticks and actions in a 300 pixel column beside the paper on its desk, which builds as boxes are ticked; the separate preview step is gone for the week sheet), W2, W3 (each tick has a title and a description, tied as its description so names stay), W4, W7 (a rotated "FICTIONAL: DANA" stamp on the paper on screen only, absent in print), W11, F1 to F4, F6 to F13 (the chooser as door cards, the wide frame, the ZIP field and button on one row, the food-bank box as a row with a ghost link, numbered route steps, a ruled list of the other ways, the proof options as a serif fold, the bold county line and a ghost "Print this route card" in the foot), A1 to A3 (About is a dialog over the screen a person is on, from every screen's foot, closing with Escape or Close and returning focus; it is no longer a screen). Held: W5 (page tabs would name pages a printer may not match). Not built, as decision 6 says: W6, W8 to W10 (the paper itself is unchanged). Skipped as optional: F5.
  - Left as nits for the owner's read: with other parts ticked, the paper drops "Action summaries" without saying so when no record is chosen; the empty paper's words are not read by a screen reader until Print is pressed; on a phone the ZIP button and the sheet's ghost button are not full width as the mockup draws them.
  - New words: the lead "This is what the printer gets." moved to the sheet screen; tick descriptions "Counted money, and the day it was counted.", "Each day, with a line to write the real figure.", "Ruled lines for notes.", and the return values' existing hint as its description; "Close" on the About dialog.
- Ticket done, 2026-12-06: all four stages landed. Every row of the difference list is closed, kept with its reason, or held, as each stage note records. The owner asked to push, merge to `main` and deploy once it was done.
