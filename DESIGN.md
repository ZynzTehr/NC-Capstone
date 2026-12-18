# Design brief

> **Superseded on 2026-12-05, on the owner's word.** The owner chose to rebuild the app to the redesign mockup of 2026-12-02, with its red ring on the first short day, and said: "ignore the desing.md going forward, we'll be changing other things as we along and that would only get in the way". From that day this brief no longer governs the look, the layout or the motion of the app. The source of truth for those is the mockup (`.scratch/first-build/team/mockups/2026-12-02-redesign/index.html`, a local file) and ticket 55. What still holds, because it comes from other places: the product invariants and the content rules under `.agents/rules/`, the privacy rules, and the accessibility checks the test suite runs (contrast, target size, keyboard use, no sideways scroll at 320 pixels). The text below is kept as a record of the first build.
>
> **Post-Demo-Day update (2026-12-17):** See [docs/adr/0005-post-capstone-consolidation.md](docs/adr/0005-post-capstone-consolidation.md) for the consolidated shell (`PaperPage` + `AppChrome`), native CSS font/surface delivery (`src/design/styles/`), collapsed `tokens.css`, and statewide California CalFresh route.

This brief sets the direction for the first build. The requirements are in `docs/product/PRD.md` and the screen sketches are in `docs/product/wireframes/`. Implementation tickets link here for anything a person will see or print. Rules added on 2026-12-02 are under Ease of use, with their checks.

## Who this is for and what they do

A person in their first week home after release. They may be on a library computer with a time limit, or on a phone with little data, and they may have no phone of their own. Money is short, and unfamiliar money services have given them reasons for distrust. A helper may read a sheet the person chooses to share.

The core task is to see what money can be used, find the first day it runs short, take one next step, and leave with paper. A second visit usually starts from that paper, so the first thing a returning person needs is a place to re-enter its numbered values.

The site never asks who the person is. It has no signup and no history questions. It never decides eligibility: the money picture may compare a person's own numbers with an official CalFresh limit for one person, with its source and date, and says that only the county decides.

## Direction

The direction is restrained. This is a working tool used under stress, so its identity is plain speech, visible unknowns and paper that matches the screen. The PRD names decoration as the first thing to cut.

The organizing idea is that the screen is the sheet. Every screen is one section of the week sheet being filled in, and the print preview shows exactly what the printer will produce. Screen and paper share one visual language: ruled rows, boxed fields, day-numbered lines, a column of figures on the right, and status written as a word in brackets. A person who has used the paper can read the screen, and the reverse.

The six sketches are the approved structure, confirmed on 2026-11-29, so no competing concepts were drawn. Visual balance is still unproven until the first rendered review at Gate 1.

Two hypotheses, not yet tested with intended users: seeing the same layout on screen and paper makes the paper feel trustworthy, and showing unknowns as words makes a partial picture easier to act on than a single number would.

## Visual system

### Colour

The values were sampled from the sketches. Ticket 06 confirms each pair with a contrast check before use.

| Role | Value | Used for | Contrast |
| --- | --- | --- | --- |
| Paper | `#F3F5F1` | Page background | Base |
| Field | `#FFFFFF` | Inputs and boxed rows | Base |
| Ink | `#19241F` | Text and figures | 14.5 to 1 on Paper |
| Muted ink | `#53635A` | Helper text and labels | 5.8 to 1 on Paper |
| Action | `#315E48` | The one primary button on a screen | White text at 7.4 to 1 |
| Rule | `#CBD3CC` | Dividers between rows only | Decorative |
| Field border | `#6F7B73` | The edge of every input and choice | 4.0 to 1 on Paper |

The sketches draw input edges in the light Rule colour, which is 1.4 to 1 against Paper and too faint to mark a control. Inputs use Field border in its place.

The money picture's calendar marks a short day with a hatch of Ink lines on Field, a 3 pixel Ink border, the minus sign and the word "short". The first short day has a second mark that is not colour, motion or an icon: a double border, named in the calendar's key and in the cell's name. Figure text over the hatch is checked at 4.5 to 1 in `tokens.test.ts`, and the borders against Paper at 3 to 1. No cell is filled green, filled red or ticked, and a cell that holds exactly $0 is neutral. Two marks are deep green. A round ring 3 pixels wide is on the first day the counted expected pay brings the money back to zero or above for every drawn day that follows, and it is drawn only when an earlier drawn day is negative; it is named in the key as 'Back at $0 or above if the pay I expect comes' and in the cell's name. A 6 pixel bar under a day marks a figure that counts the expected pay, with the words 'With pay' on a wide cell; a short day keeps its Ink border and its Ink words. Neither is a fill, and the figures from the pay's day count it (ticket 64).

Deep green is the only accent. It reads as money without borrowing a bank's blue, and it prints as dark grey. There is no red: a shortfall is shown with a minus sign, bold ink and the word "short". There is no dark theme in this build, and print is always black on white. On the guided start, hover and pressed use Rule as a fill, on an option and on Back; a field in error has a Rule tint, and an option that holds information is Action with white text, a check mark and the hidden words 'has answers'.

### Type

The app itself uses one system font stack, so the app downloads no font and renders at once on a slow connection and a locked-down computer. The one exception is the opening landing page, which loads the Anton poster font from the site's own address after the first load, on the owner's approval of 2026-12-07; its text shows in the fallback face until the file arrives. Three registers do the work.

- Instruction text is the body face at 1.125rem with a 1.6 line height, in lines of about 65 characters.
- Figures are money and day numbers in bold tabular numerals at 1.5rem, right-aligned in a column the way a ledger sets them.
- Labels are 1rem bold capitals with slight letter spacing, in Muted ink. They name the sheet section, mark a fictional example and carry status tags.

Headings are 1.75rem and 1.25rem bold. No text on screen is smaller than 1rem, and no printed text is smaller than 12 point.

### Layout

One column up to 36rem wide, left-aligned, on every screen size. A wide screen gets margins, not a second column. On a phone the calendar may use the page's side gutters so that seven day cells are at least 44 pixels wide. On a phone Enter carries a one-line strip of "Assets so far" that opens a card. The strip is not sticky, because a sticky strip covers fields scrolled beneath it. Spacing follows one scale of 0.25, 0.5, 0.75, 1, 1.5, 2 and 3rem.

Each screen has one primary button, full width and at least 2.75rem tall. Other actions are plain text buttons beneath it. Rows are separated by rules and space. There are no shadows, cards, icons that carry meaning alone, images or animation. The guided start's steps are bordered, rounded panels with Field fill and Field border and no shadow; each shows `Step N of 6`, a segmented bar and `N answered`, a row of option buttons that open their fields below it one at a time, and a footer with a secondary `← Back` button and the primary `Next →`. Its next button is the one primary button and sits at the right of the footer, not full width. From a width of 64em the guided start is up to 72rem wide, its options sit in one row with equal gaps, each button as wide as its centred label needs and the row filling its line, so a label stays on one line, and an open option lays its fields in columns in page order, with short radio groups as horizontal rows. Below 64em it is one column. Step 1 asks when the plan ends, beside the Day 1 lines and the I'm not sure tick, in one row from 64em. On steps 2 to 5, Next and Back open the step's first option and put focus on it, and the option group is named by the step's heading; steps 1 and 6 focus their heading.

A strip at the top of every screen carries the app name from the config value and, when it applies, the word FICTIONAL. A line at the foot of every screen offers printing and clearing, and carries the demonstration notice.

## Words

Labels are written in the person's own voice, as in the sketches: "Work on my money", "Will my money last?", "What answer did I receive?". A button says what it does. "Print my request" is right; "Submit" is not.

- Use the short word: gap, short, owed later, paid, unknown.
- Say what is not known. "Pay expected Day 15. Amount and usable date not confirmed."
- Promise nothing. The banned phrases and their reasons are in `.agents/rules/authored-content.md`.
- A day is always written with its number and its date: "Day 5, Sat Dec 5". A calendar cell shows its date, and its accessible name and the day panel give the number. The sub-line "(Money runs short Fri Dec 11)" beside the calendar is written by date alone, because the calendar above it shows the day.
- A status is a word in brackets and is the same on screen and paper: `[PENDING]`, `[OFFERED]`, `[CONFIRMED]`, `[REFUSED]`, `[NO ANSWER]`.

## Screens

| Screen | What the person does | It must show | Sketch |
| --- | --- | --- | --- |
| Start | Chooses a task | Six entries, that no account or phone is needed, that a reload loses work, and a blank sheet offer | w1 |
| Enter money and costs | Types cash, card, card access, costs and how each can be paid | The as-of date, a withdrawal as a transfer with its fee, "unknown" as a choice on every amount, and an "Assets so far" card (a one-line strip on a phone) | w4 |
| Will my money last? | Reads the picture | The calendar, the combined gap and first short day, the earliest single-pocket shortfall directly beneath, what the figure does not include, and the expected pay it counts from its day (cash, or direct deposit into a counted bank account, with where to remove it) and the pay it lists and does not count | w1 |
| Prepare my request | Proposes a later date or a split | Original and proposed terms, editable wording, print, and the answer received | w2 |
| Ask about my card bill | Prepares a hardship request | That an offer is not effective relief, the eight statuses, confirmed terms, and that the debt is still owed | w5 |
| Choose my assistance route | Picks a place | California, Somewhere else, and that release-card coverage is separate | w5 |
| Start food assistance | Opens an official route. For California the person types a ZIP code or chooses a county, and that county's card shows | Apply on the official website, paper and other ways, the proof options, the blank worksheet, the date the sources were checked. For Somewhere else, the entry-only route | w2 |
| Record what happened | Notes one outside action | Independent facts, with unknown date and no receipt allowed | w4 |
| My week sheet | Previews and prints | Selected sections, return values in form order, and a blank handwriting sheet | w3 |
| Update from today | Re-enters balances and marks costs paid | Which of today's costs are paid, and the plan end date unchanged | w3 |
| Continue my work | Re-enters the numbered values from paper | The entry form in the sheet's order, with the counted-on day as its own field and short sections for request answers and action summaries | w1 |
| Get my remaining balance | Reads the card guide | Questions to ask, the two program examples with their sources, and that a pending check is not usable cash | w6 |
| Do I want a bank account? | Reads comparison questions | That an account is optional and separate from this site | w6 |
| Clear my work | Confirms clearing | What clearing cannot reach: printed copies, pages waiting in a printer queue, downloads, browser history | None |
| About and limits | Reads what the site does not do | No filing, no negotiating, no eligibility decisions, and the privacy statement | None |

## Shorter text

Added on 2026-12-03 with the calendar redesign (ticket 42). Each section has a heading and one short purpose line. An instruction paragraph that only repeats another line goes, and so does "nothing is saved" where Start already says it. A caveat stays beside its figure, as a dagger and one legend line. Fine print lives in "About and limits", and on paper where the paper has no About page. No sentence that qualifies a figure is removed.

## The California food screen

Added on 2026-12-03. The owner removed San Mateo County and Indiana and asked for California as a whole, by ZIP code, with the ways to apply shown. The owner approved the Food screen of the mockup of 2026-12-02 in `.scratch/first-build/team/mockups/2026-12-02-redesign/` and no other screen of it. The plan is in `.scratch/first-build/spec.md`, Revised Plan, entry 2026-12-03. Tickets 39 and 40 build it. The wording the owner reads at Gate 3 is in those tickets, and it is not repeated here.

- The chooser has two buttons, "California · CalFresh" and "Somewhere else". A county is not a choice on the chooser.
- The California screen opens with a ZIP box and a county list headed "Choose my county instead". A person can use either, and nobody has to type a ZIP.
- A ZIP is a delivery area, not an address. It stays in the memory of the screen, is looked up from a list that ships with the site, and never leaves the page. It is on no printed sheet, and it does not arm the leave-page prompt.
- A ZIP in one county shows that county's card. A ZIP in more than one county asks "Which county do you live in?" with one button for each county, the largest share first. A ZIP the list does not hold says so and points to the county list.
- A county card runs in this order: "Apply on the official website", "Paper and other ways to apply" (the county's phone, mail, fax and in-person ways, each with its own caution, then the state's paper form and phone line), "If the county asks for proof" as a closed fold, a read note when the county's page was read from a copy, and "Official sources checked `<date>`.", then "Not your county? Choose another".
- A way the county's own page does not state is not shown, and nothing is inferred. A county with no ways of its own shows its official page, or the state's county list when it has no page, and says so.
- "Food needed before benefits arrive", the blank worksheet, the print buttons and the source index follow the card.
- A stale county card, or a stale statewide record, shows its own warning and its official sources in place of its ways. The two warnings are two blocks, and they can hold the same sentence.
- A county card prints on its own sheet with no ZIP. The food checklist prints for California as a whole.
- Every outside link keeps its three safeguards: new-tab words, the "Link not working?" line, and the print-or-copy line when work is in memory.

## States

Every screen is designed in each state that can occur on it.

- Empty. Nothing entered yet. Show what to type first and offer the blank sheet.
- Filled. Figures appear in the right-hand column.
- Partial. An amount, date or payment method is unknown. The figure keeps a line that names what is missing: "does not include" for an amount, a date or card money left out of the sum, and "payment method unresolved" for a cost that is counted but that no pocket can be shown to pay, including a cost set to bank when no bank money is counted ("set to bank, and no bank money is counted"). A starting balance that is unknown produces no figure. A calendar cell, the day panel, the Assets block and the "Assets so far" card mark a figure that leaves something out with a dagger, and one legend line states what is missing, in the same words. The lead and the pocket figures keep their line under them.
- Unresolved. A cost no pocket can be shown to cover. It is listed under its own heading and counted in the combined gap.
- Error. The message sits beside the field in words, and nothing else on the screen is cleared. A field in error has a 4 pixel Ink bar on its left and a Rule tint behind it; inside it, boxes take an Ink edge and radios and ticks a Field-coloured ring, so every control edge stays at 3 to 1 or more.
- Fictional. The strip reads FICTIONAL on screen and on every printed page.
- Stale content. More than 30 days since the source was checked. Detailed steps are replaced by the warning and the official source.
- Withdrawn route. Closed to new use, with the official source index.
- After print. One neutral line: "If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here."
- Outside link. Each one says it opens the official site in a new tab, and carries a "Link not working?" line that points to the source index.

## Print

Print is a first-class surface. A sheet is built from the same data as its preview, so the two cannot disagree.

- Letter paper with half-inch margins, one column, black on white, no fills, 1px rules.
- Nothing depends on colour, and there is no QR code.
- Boxes are drawn for handwriting, with write-in lines at least 8mm apart.
- Rows and sections do not split across pages.
- Each page footer carries the site address, the sheet date, any content versions, and the line "Self-prepared and user-reported".
- The return block is one boxed, numbered list titled "To continue on the website", in the order of the Continue my work form, with a blank column for new values.
- The week sheet carries a calendar, one cell a day, each with a blank "Actual:" line, so the person can keep working by hand. A short day is a heavy border, the minus sign and the word, with no fill. A week does not split across pages.
- The assistance worksheet, the card guide questions and each request print in the same layout.
- A copy-by-hand view shows the return block as large plain text for anyone who cannot print.

## Interaction and accessibility

- A screen change moves focus to the new heading and updates the page title. When a link names a field, such as "Choose cash or card" on a cost, focus goes to that field, and the page title and the status line name the screen.
- Results and error summaries are announced through a polite live region.
- Every control is reachable and usable by keyboard, with a focus ring of a white inner line and an Ink outer line so it shows on every background.
- Every control is at least 44 by 44 CSS pixels with space around it.
- The layout holds at 320px wide and at 200 percent text size with no sideways scrolling.
- Amount fields have a visible label, a decimal keypad on phones, and a choice for "I don't know". The card amount also has "No card".
- Days inside the plan are chosen from a list. The plan start, a bill's due date, a monthly cost's first due date and a one-time cost's date on the guided start are typed as real dates. The plan end is picked as a real date with the browser's date field, from Day 1 to Day 180.
- The browser's leave-page prompt appears when work is in memory.
- The calendar falls back to the list, with a line saying so, when a cell cannot hold its figure at the width in use, and at 150 percent text or more. Each month grid on screen has one Tab stop, the arrow keys move by day and week within it, and Home and End go to the ends of the row. When the days span more than one month, a centred line reads "Assets can cover `<first month>` → `<last month>`" (read as "to"), and a bar of month buttons under it shows one month at a time, the first by default. Under "I'm not sure" the days also reach seven days past an expected income's pay day, and the line's last month is then the month of the first short day, so it names only months the money reaches. The first month, every month with a short day and a month that holds the pay day or the back-on-track day show as grids; each other month shows as a summary of Money available, Debits and Money leftover, with a More info button that opens its grid. An expected pay day has a dashed border and a Pay tag, and the key lists pay only when a drawn day has it.
- Nothing moves. There are no transitions to respect or disable.

## Ease of use

Added on 2026-12-02. These rules come from one desk walkthrough of the live site in a desktop browser, made in the role of the person this brief describes: first week home, a timed library computer, no phone of their own, wanting food and one next step on paper. They also draw on a review of rendered screens at 360 and 1280 pixels wide. No intended user, real phone, screen reader or printer took part, so each rule is a judgment still to be tested, like the two hypotheses under Direction.

On 2026-12-02 the owner approved the recommendations made from this section, in a two-word reply to a report that listed UX1 to UX5 in that order and named UX1 and UX2 as the first batch. This brief reads the reply as approval of those five and of that batch, and the owner can correct the reading. UX6 was not among them. It was written into this brief the same day, under the owner's permission to change the brief, and kept apart from the five because it was not reproduced on a phone. The owner has not ruled on it. Ticket 38 builds UX1 and UX2, and the Checks table names the rows that test them. UX3, UX4, UX5 and UX6 are not built, and each needs a ticket. Each new fixed string is written out in its ticket and read by the owner at that phase's gate, so the wording quoted here for a rule that is not built is a proposal. Until a ticket changes them, the wording and order that the tickets record stand.

Some words used below.

- The money picture is the screen titled "Will my money last?". Its lead is the top of that screen: the combined gap and first short day, with the earliest single-pocket shortfall directly beneath. A figure there carries any line that names what is missing.
- A route page is the Start food assistance screen for one place. Today it prints two sheets, the route card and the food checklist.
- The hand-off lines are the three sentences above a route page's first link. They say that a link opens the official site in a new tab, that opening a link is not filing, and that the official site has its own rules.
- Dana is one of the site's two fictional examples.

### UX1. Say what is missing before saying the money holds

This rule covers the section "How long my money lasts", on the money picture and on the week sheet.

- A partial answer opens with the sentence "These figures leave something out." The lead prints the same sentence, after "No short day shows yet.", when its own figure leaves something out. It comes before everything else in the answer, including the sentence that says which pocket runs short first.
- The lines that name what is missing come next, and the answer follows them.
- The words "This leaves something out." at the end of the answer go, because the opening sentence has said it.
- When the cost list is empty, the answer is "No costs are listed, so how long my money lasts cannot be worked out." in place of the sentence about the 180 days, whether the figure is complete or partial, and the paragraph that begins "A daily cost I entered through the plan end keeps going at the same amount each day." is not shown. If the figure is partial, the opening sentence and its lines still come first. When a short day shows, answer 4 below applies.
- A complete answer with one cost or more keeps its words.
- The week sheet prints the answer as one row. That row reads in the same order: the opening sentence, the lines in round brackets, then the answer.
- No amount and no day is worked out differently, and the lead does not change. What changes is words, their order, and what is left out when no cost is listed.

The recommendation the owner approved did not settle five points, and ticket 38 needed an answer to each. These are the answers it took. Each is what the build does today, and each is the owner's to confirm or change.

1. An answer is partial when the combined figure of its count leaves something out. The lead makes the same test on its own figure, which stops at the plan end, while the count runs on to 180 days. So something left out after the plan end, such as a cost with no amount on a later date, opens the section with the sentence under a lead that says "No short day in this plan for the costs listed." Each is true of its own days. A pocket figure that leaves something out, beside a combined figure that is complete, keeps its line beneath it and sets no opening sentence.
2. A line that a figure already carries stays beneath that figure and is not repeated after the opening sentence. When no short day shows, a person reads the opening sentence, the line, then the answer, as the recommendation said. When a short day shows, a person reads the opening sentence and the answer, and the line is beneath the first short day's figure. That figure is in the lead for a day inside the plan and below the answer for a day after it.
3. The cost list is empty when nothing is under "Costs listed". A cost with no amount or no date is listed, so its answer keeps the sentence about the 180 days, after the opening sentence and its line. So does a listed cost that the count skips, one marked paid or dated before the day the money was counted, and then with no opening sentence if nothing else is left out.
4. When no cost is listed and a short day shows anyway, which a withdrawal fee larger than the money counted can do, the answer keeps the words it has for a short day, "the costs I entered" among them. The new sentence replaces only the sentence about the 180 days.
5. When no cost is listed and one pocket runs short first, the sentence that names the pocket stands on its own before the no-costs sentence, without "Counting cash and card together".

Why: a person who stops after one sentence leaves with the wrong answer. Before ticket 38, with $100 in cash, $200 on a card with access "I don't know" and no cost listed, the section opened "None of the daily costs I entered goes on after the plan. My money is not short on any of the 180 days from Day 1", named the last of those days, and only then said "This leaves something out." With no cost listed that sentence would be true of any amount of money, so it read as good news and said nothing.

### UX2. A preview has a way back to the screen that holds its choices

A preview keeps "Print this sheet" as its one primary button and keeps "Back to start". It gains one plain button that says where it leads or what the person goes back to do, placed before "Back to start" and after "Copy by hand instead" where that shows.

- On a week sheet preview the button is "Change what prints". It opens My week sheet with the same boxes ticked.
- On a route card or food checklist preview the button is "Back to food assistance". It opens the route page of the same place, not the list of places.
- The entered work is kept in both cases.
- A preview of a sheet that holds none of the person's choices, such as the blank week sheet, gains no button.
- The button belongs to the sheet on screen. A route sheet's button opens the place that sheet was built for, even when another place was opened after it.
- The site still holds one sheet at a time. A sheet opened later takes the place of the one held, and its preview shows its own button or none.

Why: the preview is where a person sees that the wrong parts are ticked. Before ticket 38 its buttons led to Start and to the copy-by-hand view, and neither returned to the choices. The browser's Back button does return with everything kept, but Start warns that closing or reloading the page loses the work, so a person may not want to risk a browser button with it. The plan has the same idea once, not yet built: ticket 17 gives the request preview a "Back to my request" button in the same place.

### UX3. A route page puts its actions first, and a list links an official page once

Changed 2026-12-03. San Mateo County's page no longer exists, because the owner removed it. The rule now applies to the California screen and to a county card, and the examples below that name San Mateo County stand for any county card. On the California screen the card follows the mockup the owner approved: the ZIP box and county list, then the card ("Apply on the official website", "Paper and other ways to apply", "If the county asks for proof" as a closed fold), then "Food needed before benefits arrive". That puts food after the proof fold, which the first line below puts before it. The owner has not ruled on the difference (spec entry of 2026-12-03, question 8). Somewhere else keeps the order below.

- The sections run in this order: "Apply on the official website", "Paper and other ways to apply", the blank assistance worksheet when ticket 21 adds it, "Food needed before benefits arrive", the proof section, "Before a trip". Food moves up from below the proof section and "Before a trip". A page keeps only the sections its record has.
- Above the first link a route page keeps what a person must know before acting: the place, the date its sources were checked, the sentence that says which place the steps are for, any sentence that says what this site has not reviewed, and the hand-off lines. A sentence that lists the ways to apply, or says where their details are, moves to the top of "Paper and other ways to apply". On San Mateo County's page the record's first two intro lines move, and the third, which says the steps are for San Mateo County only, stays.
- When several ways in one list lead to the same official page, each way keeps its own lines as text and the page is linked once, after the list. A way that alone leads to its page keeps its own link. San Mateo County's four other ways then share one link, for example "Open the county page for these ways to apply". Its route page still links the county page twice, once under each of the first two headings.
- A link's words name the page it opens. San Mateo County's first link opens the county's page of ways to apply, so its words say that, for example "Open the county page of ways to apply". "Apply on the official website" stays as the section heading. Each place's words are set in its own ticket from its own record.
- Every link that remains keeps its new-tab words, its "Link not working?" line and, when work is in memory, the line that offers to print or copy first. No safeguard is removed. With fewer links there are fewer copies of those lines.
- The route card prints the address of a shared page once in the same way. Its order, and the food checklist's, do not change.

Why: a person who needs food today finds the food locator below every other step, after seven other links. The route page for San Mateo County has eight links. Five go to the same county page, and when work is in memory each of the eight carries the same warning and button. The first link reads "Apply on the official website", and it opens a page of choices.

A sentence that tells the person what to choose on an official page states a fact about that page. A link straight to an application site states one too. Each is added only after its source is checked, as `.agents/rules/authored-content.md` requires.

### UX4. The money picture offers the next step

Approved on 2026-12-02 in the same reply. The report said the name is the owner's to pick and recommended "Start food assistance". This brief reads the approval as taking that name, and the owner can change it before a ticket builds it. Not built, and no ticket holds it yet. Its ticket writes the button out, and the owner reads it at that phase's gate.

The money picture has one plain button that opens Choose my assistance route. It sits directly beneath "My week sheet", which stays the primary button, and above "Print a blank week sheet". It shows on every money picture, whatever the figures say, so the figures never decide who is offered food assistance and a partial figure cannot hide it. The entered work is kept.

The plan had two names for a button that opens this screen. "Start food assistance" is on Start today, and ticket 19 plans it for the card bill screen. "Open food help" is planned in ticket 17, on the request screen and on the money picture, after a request is refused or goes unanswered. With this rule the money picture has one food button with one name, always shown, in place of ticket 17's button there. The request screen is not changed by this rule.

Why: the core task includes one next step. After a person sees a short day, the picture offers the sheet, a blank sheet, a change to the entries, and Start. Food assistance is the next step this build has. From the picture a place's page is three presses away: "Back to start", "Start food assistance", then the place.

### UX5. Labels need no translating

- The entry form asks about paying in questions. "Can be paid by" becomes "What can I use to pay?". "Paid from" becomes "What will I use?", because it records a plan and not a payment already made. The second question still shows only after "Cash or card", and it keeps its hint. "I don't know" and "Not decided" stay as choices, and nothing is chosen for the person.
- Wherever the second answer is printed, or left blank to write in, its label says that it is a plan: "Will be paid from", not "Paid from". That covers the money picture, a cost's one-line summary on the entry form, the week sheet and the blank week sheet. "Can be paid by" keeps its words in those places. The form asks in full and paper prints a short label, as they do today with "What kind of cost" and "Kind", so a line on paper still matches its box on the form.
- A screen's own button for the blank week sheet reads "Print a blank week sheet" everywhere. My week sheet says "Use a blank handwriting sheet" today. The action at the foot of every screen keeps "Blank sheet to print", which ticket 09 chose so that no screen has two buttons with the same name.
- My week sheet explains return values where the person first chooses them: "Return values are the numbered lines I type back in to continue this work later."
- A route card gains a third write-in line after its two: "What I found on the official page (where to go, days and hours, phone, what to bring):". The card gives the web addresses of the official pages. It never copies a street address, a phone number or an hour from them. Changed 2026-12-03: a county card does print the county's own phone number, mailing address, fax number and office list, because the owner approved verified channels, and each value is the county's own words with its source. The Somewhere else card and the statewide checklist keep the rule as written.
- The cost kind question gains one line that says what the kind is used for. It is written in the first ticket that makes the kind change what the site offers for a cost, which tickets 17 and 19 plan. Until then nothing is added. "Not sure" stays a choice, and the site never works out a kind from a cost's name.

Why: "Paid from" reads as a payment already made, and it follows another question about the same cash and card. One sheet has three names on screen, and this brings them to two. "Return values" is this site's own term. A route card gives web addresses, and where to go, the hours and the phone number are what a person needs in hand before a trip.

### UX6. A figure stays on the right edge

This applies the Type rule to a figure that wraps. In a row with a label on the left and a figure on the right, the figure keeps to the right edge of the page's column when it wraps onto the line below its label, and when a line that names what is missing sits beneath it. Cash and Card under "Money counted" are figures too.

### Checks

These rows are not part of the Acceptance table, which keeps its eleven rows. They use its three columns, so a row can move there if the owner decides that a gate records it. "Fails today" describes the build on 2026-12-02 before ticket 38. It is not a gate result and it blocks nothing. The rows for UX1 and UX2 name the tests ticket 38 added, by the row ids of that ticket.

| Rule and intended outcome | Check and conditions | Evidence or remaining gap |
| --- | --- | --- |
| UX1. A result that leaves something out never opens with reassurance | A browser check and a sheet test on one session: $100 cash, a $200 card with access "I don't know", a 14 day plan. With no cost, "How long my money lasts" opens "These figures leave something out.", names the card money left out, then says that no costs are listed, and no sentence says the money covers the costs or is not short. With food at $6 every day from Day 1 through the plan end, cash only, the section opens "These figures leave something out." and the words "my money covers" come after it, on the screen and in the sheet's row. The figures are the ones the build gives today: 16 days covered, and the first short day after the plan at $2 short | Built in ticket 38. Rows EU1 to EU8, EU23, EU24 and EU28 test the words, EU9 to EU13, EU26, EU27 and EU29 the sheet and the money picture, and EU14 and EU15 the browser, in Chromium and WebKit. Not a gate result. Whether intended users read it as meant is untested |
| UX2. No preview of the person's own choices is a dead end | A browser check. On My week sheet, change which boxes are ticked, open the preview and press "Change what prints": My week sheet shows the same boxes ticked and the same figures. On the card of San Mateo County on the California screen, open the route card preview and press "Back to food assistance": the same county's card shows | Built in ticket 38. Row EU16 tests where each kind of sheet leads, and rows EU17 to EU22 and EU25 the browser, in Chromium and WebKit, with the order of the buttons and of the Tab stops. EU17 and EU19 also check that each button is on a line of its own at 320 and 1280 pixels wide. Not a gate result. The focus ring was looked at in rendered screens at 360 and 1280 pixels wide, not on a real phone |
| UX3. Food comes before proof, and no list repeats a link | A browser check on the card of San Mateo County, reached by ZIP 94401, after loading Dana's example, so that work is in memory. These headings come in this order: "Apply on the official website", "Paper and other ways to apply", "A worksheet to keep by hand" once ticket 21 adds it, "Food needed before benefits arrive", "If the county asks for proof", "Before a trip". "Paper and other ways to apply" holds one link. Each link keeps its new-tab words, its "Link not working?" line and its print-or-copy line. By reading, the first link's words name the county page. The route card prints the county page's address once for the four other ways | Not built for California. The San Mateo County page this row described was removed on 2026-12-03, and ticket 40 builds the California screen in the mockup's order. The Somewhere else route is unchanged |
| UX4. One next step from the result | A browser check. On Dana's money picture, on a picture with no short day and on a partial picture, one press on the button opens Choose my assistance route, and the browser's Back button returns to the same figures | Approved on 2026-12-02 with the name "Start food assistance". Not built: no such button today |
| UX5. Labels need no translating | A reading check of the entry form with one cost open, the money picture, My week sheet, a week sheet preview, a blank week sheet preview and a route card preview. The two pay questions are worded as questions. The label of the second answer reads "Will be paid from" wherever it is printed or left blank. The button on My week sheet reads "Print a blank week sheet". The sentence that explains return values is there. The route card has the third write-in line | Fails today on each. Whether intended users read them as meant is untested |
| UX6. Figures stay in their column | At 360 and 1280 pixels wide, on Dana's money picture, on the money picture of the UX1 session and on My week sheet, the right edge of every figure is within 1 pixel of the right edge of the page's column | Seen failing in rendered screens at 360 wide and in one desktop screenshot of a partial figure: the figure wraps below its label and sits at the left edge. Not tried on a real phone |

These rules change wording and order that tickets record and tests pin. The main ones are below, and a ticket for a rule names the rest.

- UX1: the Words table and sheet rows of ticket 36, and its rule for the counting note. Ticket 38 changes them.
- UX2: the preview buttons of ticket 09, which ticket 23 reuses. Ticket 38 changes them, and says what the tickets after it take from it.
- UX3: the block order of ticket 07, the county card and route card of tickets 39 and 40 (which replaced San Mateo County's links, first label and route card in ticket 08), and the order and rows of ticket 21.
- UX4: the food button of ticket 17, and every ticket that lists the money picture's buttons.
- UX5: the pay questions of ticket 15, which ticket 27 reuses, the "Paid from" label wherever a ticket prints it, the button of ticket 23 and the route card of ticket 08 and the county card of ticket 40.

## Performance

Budgets for the exported site, measured in a lab run on a throttled mid-range phone profile on a slow 4G connection, with the device and network recorded beside the result.

- First load no larger than 340 KB compressed. The limit counts the entry document, script and style. The landing page's pictures, films and the Anton font are not in it: they load from the site's own address after the first load, on the owner's approval of 2026-12-07, and the app itself uses system fonts. (Raised by the owner on 2026-12-05: from 200 KB to 205 KB for ticket 48, to 210 KB after ticket 52, and to 215 KB and then 220 KB during ticket 55 on a standing word to raise it as needed; raised to 225 KB on 2026-12-06 during ticket 56 and to 230 KB in its stage D, and to 235 KB in stage A of ticket 59, to 240 KB in stage 1 of ticket 57, to 245 KB in stage 2 of ticket 57 and to 250 KB in stages 3 and 4 of ticket 57, on the same word; and to 255 KB and then 260 KB in stages A to C of ticket 60, in two steps of 5 KB on the same word; and to 265 KB, 270 KB, 275 KB and 280 KB in stages A1 to B of ticket 58, in four steps of 5 KB on the same word, for Wren's answers, drawing, panel and spotlight, which measure 17,532 bytes: the first load is 276,673 bytes against 259,141 at the last commit; and to 285 KB in ticket 63, for the six example people, the count line of a crowded calendar day and the wider fictional mark of the resume code, in one step of 5 KB on the same word after the first load measured 280,155 bytes against 278,079 at the last commit; and to 290 KB in stage 3a of ticket 61, in one step of 5 KB on the same word, for the five defect fixes (Ask Wren in the top bar, the mark carried by an example's code, the narrow and large reflow, the open panel's room and the ZIP focus), after the first load measured 285,294 bytes against 284,588 at the last commit; and to 300 KB in stage D of ticket 60, in two steps of 5 KB on the same word, for the resume code's square (the qrcode encoder, the drawing and the Scan a code panel), after the first load measured 299,259 bytes against 286,224 at the last commit; and to 305 KB in stage 2 of ticket 62, in one step of 5 KB on the same word, for the device signals, the frame probe and the longer hint of the Motion setting, after the first load measured 300,230 bytes against 299,306 at the last commit; and to 310 KB in stage 3e of ticket 61, in one step of 5 KB on the same word, for the friendly error pages, the scripts-off and load-did-not-finish notes and the Sign up button, after the first load measured 305,228 bytes against 303,141 at the last commit; and to 315 KB in the rename to the new name, in one step of 5 KB on the same word, for the lockup of the top bar (the mark and the outlines of the wordmark's letters, drawn as a component) and the icon and share tags of the document, after the first load measured 313,065 bytes against 309,989 at the last commit; and to 320 KB in ticket 18 on 2026-12-10, in one step of 5 KB on the owner's approval, for the credit card hardship domain rules and forecast terms, after the first load measured 315,502 bytes against 314,415 at b7e06b7; and to 330 KB in ticket 19 on 2026-12-10, in two steps of 5 KB on the owner's approval, for the Ask about my card bill screen, content record, return values and request sheet, after the first load measured 327,117 bytes against 318,846 at step 1; and to 335 KB in ticket 20 on 2026-12-10, in one step of 5 KB on the owner's approval, for the release-card and banking guide records, sheets and screens, after the first load measured 332,310 bytes against 327,117 at ticket 19; and to 340 KB in stages D and F of ticket 58 on 2026-12-10, in one step of 5 KB on the owner's approval, for Wren's "?" word marks, "Words on this screen" chips, credit word answers and credit targets, after the first load measured 337,408 bytes against 334,318 at ticket 29. The library that reads a square from the camera, jsQR, is not in the first load: it is one separate file that is requested only when Scan a code is pressed and the browser has no reader of its own.)
- Largest contentful paint under 2.5 seconds.
- Interaction to next paint under 200 milliseconds.
- Cumulative layout shift under 0.1.

## Acceptance

| Intended outcome | Check and conditions | Evidence or remaining gap |
| --- | --- | --- |
| A first-time visitor gets from Start to a dated first gap and a printable sheet with no account | Browser journey on the exported site at 360px and at desktop width | Recorded at Gate 2 |
| Food help is two actions from Start with no money entered | Browser journey | Recorded at Gate 1 |
| Screen and paper agree | Sheet tests on both fixtures, a PDF of each sheet, and one hand print per gate | Gate 1 has no sheet that holds fixture data, so it records the blank week sheet, and the fixture sheet tests are first recorded at Gate 2. Hand print depends on a printer being available |
| A partial figure is never shown as complete | Unit tests for each unknown, and a browser check that the "does not include" line is present | Unit tests recorded at Gate 1. The browser check is first recorded at Gate 2, when a person can enter an unknown |
| Usable on a narrow phone | No sideways scroll at 320px, every control 44 by 44 | Automated at each gate |
| Usable at 200 percent text size | Reflow check with the root size doubled | Automated at each gate |
| Usable by keyboard | Keyboard-only run of the three core paths with a visible focus ring | A hand pass at each gate on the core paths built by then. The automated journey is first recorded at Gate 3 |
| Usable with a screen reader | VoiceOver in Safari through the three core paths | By hand at each gate. Other screen readers are not tested |
| Contrast holds | Every text pair at 4.5 to 1 or better, every control edge at 3 to 1 or better | Automated scan plus the token table above |
| Black-and-white paper is complete | Print emulation shows no meaning carried by colour | Automated, plus the hand print |
| Budgets are met | The lab run described under Performance | Recorded at Gate 1 and Gate 3 |

The running build is also scored at Gate 3 on a six-criterion design rubric, and the scorecard is kept with the gate evidence. The targets are 9 or above for organizing idea, specificity, content and craft, and legibility and task. Typographic voice and motion are held lower on purpose, because this build uses system type and no movement, so the rubric's overall threshold is not claimed. Accessibility and performance are separate pass-or-fail gates.

## Open items

- The colour values are sampled from the sketches and need the contrast check in ticket 06.
- No real-device or real-printer run has happened yet.
- Reader comprehension and trust are untested with the intended users. The PRD proposes that trial for after the build.
- UX1 and UX2 are built in ticket 38. UX3 to UX6 are not built. Whether a gate records the Ease of use checks is the owner's decision, and so is whether ticket 35 waits for ticket 38. Ticket 35 records the eleven rows of the Acceptance table as D1 to D11, and no ticket records the Ease of use checks.
- Five readings that ticket 38 builds on are the owner's to confirm or change. UX1 lists them, and the ticket's Readings table has each one with the rows that test it.
- On a partial picture with no short day, "These figures leave something out." is read twice: at the end of the lead, and again where "How long my money lasts" opens. On the week sheet the row "First short day" ends with "these figures leave something out", and the row "How long my money lasts" opens with the sentence, after the row that names a pocket's short day when one shows. UX1 asks for both. Whether one of them is reworded is the owner's decision.
- When something left out falls after the plan end, the lead says "No short day in this plan for the costs listed." and "How long my money lasts" below it opens with "These figures leave something out." Each is true of its own days: the lead of the plan, the section of the 180 days. Ticket 36 showed the same pair, with "This leaves something out." at the end of the answer. Whether the section's sentence says which days it is about is the owner's decision.
- Food help on the California screen is Start, California, then a ZIP or a county: three presses, where the Acceptance row says two. The owner has not ruled on it (spec entry of 2026-12-03, question 6). The ZIP table is reference data with its own source line and no 30 day rule, which the owner has not confirmed (question 2). The wording of the county cards is the research's own, and the owner reads every county's card at Gate 3 (questions 3 and 5).
- UX4, the button from the money picture to food assistance, was approved on 2026-12-02 with the name "Start food assistance" and has no ticket yet. The owner can still change the name before a ticket builds it. Ticket 17 plans a button to the same screen, "Open food help", shown only after a request is refused or goes unanswered.
- When Card access is left untouched, the build saves it as unknown, as ticket 14 records. The money picture, the sheet and the form on return then show "I don't know" as if the person had chosen it. Whether that stays is the owner's decision. UX1 holds either way.
- Ticket 42 builds on readings the owner accepted on 2026-12-03 and may change on the built screens: "Assets" and "Debits" as headings (agencies use "assets" for what counts toward eligibility, so the sheet's self-count line stays); the calendar falling back to the list when a cell cannot hold its figure and at 150 percent text or more; a double border as the first short day's mark; the unchanged title "Will my money last?"; the lead keeping the order of `CONTEXT.md` row 62; and "Start food assistance" (UX4) still unbuilt.
