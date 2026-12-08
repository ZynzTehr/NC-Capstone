# First build

This is the plan of record for the first build of the site, working name Paper Trail. It was written on 2026-11-30 from PRD Draft 7 and the decisions recorded since, and revised the same day after its review.

The requirements (FR01 to FR10), the 12 acceptance checks (AC1 to AC12) and the two calculation fixtures are in `docs/product/PRD.md`. This spec cites those ids instead of restating them. Decisions and domain terms are in `CONTEXT.md`. The experience brief is `DESIGN.md`. The stack facts are in `docs/stack.md`, and the one decision record is `docs/adr/0001-one-static-document-on-the-pages-router.md`. Two rule files apply to every change: `.agents/rules/product-invariants.md` and `.agents/rules/authored-content.md`. If this spec and the PRD disagree, stop and ask the owner.

This file is longer than one read in most agent tools, so read it to the end. Open Points, just ahead of Implementation Decisions, holds readings that bind tickets.

## Revised Plan

### 2026-12-06: The owner's picks from the prototypes

Prototypes of four features, three directions each, are in the local team folder (`team/prototypes/2026-12-06/`). The owner said "go with the critic's picks", with three questions, answered here as the coordinator's plan:

- **Credit and identity: direction B, "Questions first"** ("What brings you here?", five plain choices, each a short route of official steps), with direction A's annotated sample report folded into "See my credit report", so the section also teaches how to read a report: what each part is, what it means, and what to look for, on Dana's fictional report. A short list of the words a report uses (bureau, collection, inquiry, dispute, freeze, fraud alert) goes with it. Direction C's line-by-line sorting is a later ticket. The child support, old-debt and time-limit wording is read against primary sources before it ships.
- **Helper: direction A, Wren, a companion in the corner**, on every screen of the app (not on the printed paper, and not over the landing page's acts), with direction C's small "?" beside the hardest words opening Wren on that word. Each screen gets its own written answers and spotlight targets.
- **Landing page: direction C, "Doors and light"**, in three acts, ending in a door that opens into the app.
- **Resume code: direction A, "Text and QR"**, with the owner's changes: the code is shown as plain words from a fixed list (direction B's idea), checked line by line so a typo is pointed at its line; the same code as a QR on screen and on the printed sheet; and a "Scan a code" choice in "Continue my work" that reads the QR with the device's camera inside the page, so a person can move from a computer to their phone, or from paper to a phone. A phone-only person copies the words or writes them down, and pastes or types them back. The code never goes into a web address. A short code backed by a server belongs with accounts, later.
- **Libraries:** the owner approved `qrcode` (to draw the QR) and `jsQR` (to read one with the camera where the browser has no reader of its own) for the resume code: "yes, add qrcode and jsQR". They are added by the resume code's ticket, not before.

### 2026-12-06: The freeze moves; new features after the 1-to-1 pass

The owner's answers of 2026-12-06, asked as four questions:

- **Schedule:** "move the freeze, i think we can do this", then "we have until friday comming up. i trust we can have it done in a couple days". The project now ends **Fri Dec 11, 2026**. The coordinator's plan, for the owner to correct: ticket 56 stage D and ticket 54 stage 3 land first; prototypes of the new features are made at the same time, in the team folder, for the owner to choose from; the chosen directions and the UI audit are built Mon Dec 7 to Wed Dec 9, with the **feature freeze at the end of Wed Dec 9**; Thu Dec 10 is the owner's source reads (ticket 32), the acceptance walk (ticket 34) and fixes; Fri Dec 11 is Gate 3 (ticket 35), with any push or deploy on the owner's word then. Presentation day is taken to be Fri Dec 11 unless the owner says otherwise.
- **New features, each its own ticket, not yet written:** a credit and identity section on Start beside "Work on my money" (from the owner's research idea 9: getting and reading credit reports, old debts such as child support arrears, and checking for identity theft, by official routes only, with its own wording and icons); a helper with a custom avatar that answers questions about the app and points to things, highlighting them on the page and dimming the rest ("Scripted now, AI later": scripted and in the browser first; an optional AI mode is a later ticket that needs its own decision under product invariant 6); a skippable landing page for presentation day, an emotional journey in the quality of the owner's design-bar rounds C and D; a code that carries a person's entered values so they can continue later without an account; a smaller food entry on Start, with the money picture bringing food forward when the person's numbers compare under the official limit ("Smaller entry plus hints"); and motion that adapts to slow devices and connections.
- **Assets and libraries:** "assets and libraries.. you can bring this into the app itself too." Generated images and video, and motion libraries (GSAP, Motion, and three.js where it fits), are allowed in the app as well as the landing page. Each library is named to the owner when it is added, and the first-load budget is revisited with them. Ticket 56's "no image file" acceptance line holds only until its stage D lands.
- **Later, after the capstone:** user accounts and money features in the manner of Rocket Money, building a profile that helps people keep a healthy financial life. The owner asked to plan a little for this now.

### 2026-12-05: The app is rebuilt to the redesign mockup, and DESIGN.md no longer governs

Shown the built app, the owner found it in its first look and not the mockup's, and chose "The full mockup", with the red ring on the first short day, and said to ignore `DESIGN.md` going forward. Ticket 55 rebuilds the app to the mockup in five stages (the foundation, Start and the top bar, the money picture, Enter, the sheet and the rest), each committed on its own. The mockup is the source of truth for look, layout and motion; the product invariants, the content rules, privacy and the accessibility checks still hold. Every line below that cites `DESIGN.md` for look, layout or motion is superseded by ticket 55. Ticket 54 (repeating and multiple incomes) is designed and held behind ticket 55 on the owner's choice. Tickets 52 and 53 (the rent rule for help within 3 days; the pay day always on the calendar) landed the same day.

### 2026-12-05: Desktop layout, the plan question on step 1, Tailwind for layout, and a food help section

The owner asked on 2026-12-05, after trying the guided start on a desktop screen, for the changes below. Each has its own ticket or record, and each ticket quotes the owner's words.

- **Ticket 48.** From a width of 64em the guided start is wider, its options sit in one row with centred labels on one line, an open option lays its fields in columns, a field in error is highlighted, and Back is a secondary button. The first-load budget rises from 200 KB to 205 KB on the owner's word, and to 210 KB the same day after ticket 52 left 586 bytes of room.
- **Ticket 49.** The plan question moves to step 1 in one aligned row. On steps 2 to 5, Next and Back open the step's first option and put focus on it. This replaces ticket 44's "The panels start closed on every arrival at a step" and "Focus goes to the step heading on every Next and Back" for those steps.
- **Record 0003.** Tailwind CSS 4 is added for layout scaffolding only. The look stays in the tokens and CSS modules.
- **Ticket 51.** The money picture gains "Food help you can ask for": the person's own numbers beside the official CalFresh limits for one person, a note on help within 3 days, and food banks on a short day. Content rule 6 was narrowed by the owner to allow a sourced comparison; the site still never says that a person qualifies or does not qualify. This departs from the PRD's "no eligibility screening" on the owner's word; the PRD is not edited.

### 2026-12-04: Bank accounts, a plan end date, and a split plan line

The owner asked on 2026-12-04, after trying the guided start, for three changes. In his words: "bank account should give the option to add checking or savings if they chose(they may have both) and the option to count this money towards the plan. How long is this plan? should be instead a calendar for users to choose an end date for the plan or I'm not sure still as an option." And of the plan line on step 2 of the guided start: "'Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs.' should be separated like 'Day 1 is today, the day you count this money.' and 'You can change it afterwards with Change my money and costs.' as a subheading or muted text (what ever looks best) looks like too much text right now". The owner said to decide by recommendation until Gate 3.

- **Ticket 44, amended** (`issues/44-guided-start-second-pass.md`, not yet built). Step 2's plan line is two lines: the first sentence as the lead, the second under it in muted ink as a field hint is. The words are the owner's, unchanged (strings Q22 and Q23, rows QS9, QW6, QA7, QB14, MK7). Ticket 44 still builds with the current plan question and a note-only Bank account option; its decision 16 and a Comment name tickets 46 and 47 as the ones that replace them.
- **Ticket 46, Bank accounts** (`issues/46-bank-accounts.md`, phase 3, verify 2, `ready-for-agent`, blocked by 44 and 45). A third pocket, kept apart from cash and card, from a checking and a savings balance that the person types. Each is optional, has an amount or "I don't know", and has the choice "Count this money toward my plan" (unticked at the start). A counted account enters the usable total and the bank pocket; an uncounted account is listed and enters no figure and makes nothing partial; a counted account marked "I don't know" is left out and makes the figure partial. A cost can be set to a new payment method, "Bank only", and is then paid from the bank pocket; with no counted bank money it stays unresolved and is never assigned to cash. "Needs a bank or another way" is unchanged and always unresolved, because "another way" is not a bank. It reaches Enter, the guided start's Bank account option, the money picture, the calendar's figures, the week sheet, the paper return (the bank lines follow the cost and request lines, so no existing line number moves) and Update from today. Dana's and Renee's figures and every existing return value are unchanged.
- **Ticket 47, Plan end date** (`issues/47-plan-end-date.md`, phase 3, verify 2, `ready-for-agent`, blocked by 44 and 45). "How long is this plan?" becomes a date field, "When does this plan end?", from Day 1 to Day 180, starting on Day 14, with "I'm not sure. Show me how long my money will last" kept as a tick with today's behaviour. The plan length is any whole number of days from 1 to 180 in the domain, the forecast, the calendar, the sheet, the paper return (line 2 prints the number of days; 14 and 21 days print as now; Continue my work takes the number) and Update from today, whose extension becomes "Extend my plan to" a later date up to Day 180. The week sheet prints every day of the plan, with no cap and a notice when the calendar has more than six weeks; a 180 day sheet adds about four to five pages, which the builder measures. Ticket 45's paper rule for a monthly cost assumed a plan of at most 21 days, and ticket 47 extends it. "Up to 180 days after Day 1" is read as a plan of at most 180 days (Day 180), because the look-ahead is 180 days.
- **Conflicts, handled in the tickets.** The owner's decisions override older text without editing the PRD: FR03's "without adding bank linking or a bank-balance engine", the plan's "no ... bank ledger", the forecast section's "14 days, with a fixed 21-day option", and, in this spec, the plan length of "14 or 21 days" in the field table and Open Points, the update after the plan end that "offers extending to 21 days", and the scale limit of "at most 21 days". The bank pocket is a typed starting balance reduced by costs set to "Bank only", like cash: it adds no bank link, login, transfer, fee, hold or running ledger. `.agents/rules/product-invariants.md` rule 2 says a route that "needs a bank stays unresolved"; ticket 46 resolves only the new "Bank only" method, only to the bank pocket and only when bank money is counted, and proposes the rule's new wording for the coordinator to make. `DESIGN.md` Interaction ("Only the plan start is typed as a date") is amended for the plan end, as for due dates. Both new tickets keep invariants 1, 4, 5 and 9 and list literal rows.
- **Order and dates.** Ticket 45 is being built, then 44, then 46, then 47. Tickets 46 and 47 are built only if 44 is done with time left before the feature freeze (Tue Dec 8); otherwise they go to the owner's later list after Gate 3. The owner's re-reads are Wed Dec 9 and Gate 3 is Thu Dec 10. Sizes, my estimate and unverified: 46 is 3 to 4 working days and 47 is 2.5 to 3. Tickets 45 and 44 already run past the freeze, so 46 and 47 are most likely the later list. They are not added to the "Blocked by" lines of tickets 34 and 35; each names the rows that ticket 34 would add if it is built. Ticket 47 does not wait for 46.
- **Proposed, not made.** The coordinator edits `CONTEXT.md` (Pocket, Bank pocket, Bank only, Plan window, and two Key decisions), `DESIGN.md` (the unresolved reason and the plan end date field) and the rule 2 wording, from the proposals in the two tickets.

### 2026-12-04: Monthly bills, and a second pass on the guided start

The owner tried the guided start in the mockup and asked for it in the style of a quiz card, in his words: "with the options like release card, cash and such inline where if i select one, then it expands down to add items", green when an option holds information, the release-card advice as the panel's first child, "consolidate phone and rent of housing under payments I owe", "other bill under everyday costs shold be called add another cost", and "on bills i can't even select a day to pay, it just says everyday or on day 5, bills don't work like that". He also could not add a card fee. Two tickets plan it, built in this order. The owner told the coordinator to decide by recommendation until Gate 3.

- **Ticket 45, Monthly bills** (`issues/45-monthly-bills.md`, phase 3, verify 2, `ready-for-agent`). `Schedule` gains a third member, `Monthly = { kind: 'monthly'; dayOfMonth; first; last? }`, due on its day of each month and on the month's last day in a shorter month. It reaches the forecast and "How long it lasts" (a monthly cost carries past the plan end through the 180 days, because rent recurs), paid marks and still-owed answers (no "drop" for a monthly occurrence), the calendar, Enter's "When" ("Every month", with a real date picker for the first due date), the sheet and Continue my work from paper. A monthly cost cannot carry a timing request. A union member is not a change to a frozen contract (Module layout), so the older text in Domain model and in `CONTEXT.md` ("a date or daily range") is superseded by this entry, and the PRD is not edited. No figure of Dana or Renee changes: neither has a monthly cost.
- **Ticket 44, Guided start, second pass** (`issues/44-guided-start-second-pass.md`, phase 3, verify 2, `ready-for-agent`, blocked by 45). Each step is a panel with `Step N of 6`, a segmented bar and `N answered`, and a `← Back` and `Next →` footer. Options are buttons in one wrapping row that open their fields below, one at a time, turn green with a check mark when they hold an answer, and have `Remove`. Card fees can be added, several, each with an amount and a time. Phone and Rent or housing move to Payments I owe; bills ask for a real due date and "Repeats every month" or "Just once"; "Add another cost" and "Add another bill" take a name. The mockup gets the same design, a working card fee, a date field on bills and a fix for the "Pay expected" chip that overflows its cell. The owner's card fee report is traced to the mockup's stub button; the built screen is to be reproduced first.
- **Conflicts, handled in the tickets.** `DESIGN.md` Layout (no cards, one full-width primary button), Colour (Rule and Action uses) and Interaction (days are chosen from a list; only the plan start is typed) are amended for the guided start and for due dates; the coordinator edits `DESIGN.md` and `CONTEXT.md` from the proposals in the tickets. Ticket 43's "no text field" is relaxed for one: a cost's name, with Enter's own hint. The advisory text is the owner's, word for word, and still names no fee and promises no waiver.
- **Size and dates.** Ticket 45 is 2.5 to 3.5 working days and ticket 44 is 2 to 3, my estimate and unverified. Built serially from Sat Dec 5, the two end Dec 9 to Dec 11, against a feature freeze on Tue Dec 8, the owner's re-read on Wed Dec 9 and Gate 3 on Thu Dec 10. That does not fit without a cut or a later freeze; both tickets name their cuts (45: the last due date, then the monthly line in the calendar cell; 44: repeatable additions, then a narrower mockup, or split 44 so its layout part does not wait for 45). A cut is the coordinator's call.
- Tickets 34 and 35 list 44 and 45 in "Blocked by".

### 2026-12-04: Guided start for "Work on my money", with a back-on-track mark

The owner asked on 2026-12-04 for an interview before Enter, ending on the calendar, with an Income step and a green mark on the day expected income would cover a short day. Ticket 43 (`issues/43-guided-start-for-money.md`, phase 3, verify 2, `ready-for-agent`) plans it. "Work on my money" opens a six-step guided start; its last step creates the session through Enter's own commands and opens the money picture; Enter stays for later changes. The calendar gets a separate what-if ring, "Back on track if my income arrives". No figure counts expected income, because product invariant 2 and FR03 say it never does; counting it is Question 7 of the ticket for the owner at Gate 3. The ticket is estimated at 2.5 to 4 working days, Dec 5 to Dec 8, with no day to spare before the owner's source re-reads on Dec 9 and ticket 34 and Gate 3 on Dec 10; the ticket names a cut (steps 3 and 4, then the mark as a separate ticket). Tickets 34 and 35 must list 43 in "Blocked by". The strings and the coordinator's decisions are for the owner's read at Gate 3.

### 2026-12-03: The cut to reach Dec 10

The owner's words: "approved, the cut and record leave as unverified for now. we'll go back to it after we're done with this."

- **Built before Dec 10:** 16, 17 and 22, the money-to-request-to-paper path; 26, 27 and 28, the return from paper and from today; 30, 31 and 32, the accessibility pass, the privacy audit and the source re-read, including Lassen's hand read; 33, 34 and 35, the README, the acceptance walk and Gate 3.
- **Deferred and set to `needs-triage`:**

  | Ticket | What it covers | Acceptance check |
  |---|---|---|
  | 18, 19 | Renee's card hardship request | AC5 |
  | 20 | The release-card guide | AC11 |
  | 21 | The assistance worksheet | AC12 |
  | 29 | Content status and recovery; the food routes already show stale and withdrawn states from tickets 39 to 41 | AC10 |
  | 37 | The penetration test | none |
  | 12, 24 | The assembled-path reviews, folded into Gate 3 | none |

  At Gate 3 these acceptance checks read unverified, never pass. The owner returns to them after the kept tickets are done.
- **Blockers changed:** the deferred tickets are removed from the Blocked by lines of the kept tickets. If a kept ticket's row needs something only a deferred ticket builds (for example hardship terms on the printed sheet), the builder stops that row and asks; it does not build the deferred feature.
- **The owner's own list of changes** comes next and is planned as it arrives.
- **The owner's later list**, gathered on 2026-12-03 from the owner's answers and the reviews. Nothing here is planned yet.
  - **Printed sheet length.**
    - Dana's week sheet is 4 pages, and 5 with a request.
    - The Day 7 reprint is 6 pages with requests and 5 without.
    - The longest county cards are 5 pages.
    - Most of the length is the return block and the full Official sources lists.
  - **Food page sources.** The long "Official sources" list on the California food screen repeats every address.
  - **Phone calendar.** On a phone, the calendar's "−$27 short" cells are tight against their borders.
  - **Food button.** DESIGN.md UX4's always-visible "Start food assistance" button on the money picture.
  - **The Check line on paper.** It leaves out amounts owed after the plan ends. A mistyped request status on re-entry could therefore lose a deferred amount, for example Dana's $37, with the Check line unchanged.
  - **Hand checks.** No person has yet done these: a look by eye, a real phone, VoiceOver, a real printer, and the five-person comprehension test of the calendar.
  - **Lassen County.** Its hand read; ticket 32 covers it.
  - **Deferred tickets.** 18, 19, 20, 21, 29, 37, 12 and 24.

### 2026-12-03: The project ends Thu Dec 10

The owner's words: "the whole project, there is other things i want to add change, but lets focus on finishing this and the foodbank stuff today". The whole project now ends Thu 2026-12-10, a day earlier than the Fri Dec 11 deadline below. Gate 3 is already set for Dec 10, so it is now the last day. The feature freeze date is not yet reset; ticket 42's question 21 asks the owner. Tickets 39 to 41 (food assistance) are built first, on 2026-12-03, and ticket 42 follows once the owner approves it. The owner has further changes to raise after these.

### 2026-12-03: Proposed, not decided: calendar money picture and shorter text

Ticket 42 (`issues/42-calendar-money-picture-and-shorter-text.md`) is a draft that turns the owner-reviewed mockup of 2026-12-02 into buildable work. It is `ready-for-human`: it waits on the owner's answers to five blocking questions and approval of its strings. Nothing in it is a decision yet. The owner said the whole project now ends Thu Dec 10; this entry changes no date in the plan, and the coordinator records the date change. Ticket 42's Question 21 asks what it does to the feature freeze (Tue Dec 8) and ticket 35. Tickets 39 to 41 still go first.

### 2026-12-03: Browser read of 15 counties

Later on 2026-12-03 the owner read 15 county CalFresh pages in their own browser (Claude in Chrome). This entry changes the entry below, "2026-12-03: California-wide food assistance". Where the two disagree, this one wins, and tickets 39, 40 and 41 are written from both.

The evidence is `.scratch/first-build/team/research/calfresh-ca/chrome-verify-report-2026-12-03.md`. The research file `ca-calfresh-ways.json` in the same folder was updated from it. The file before the update is `ca-calfresh-ways.before-browser-read.json`. Fourteen pages loaded: Riverside, Amador, Butte, Fresno, Humboldt, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura. Lassen's page did not load.

**The owner's three answers**, to three questions about that read: "1. yes 2. add it 3. yes".

1. The browser read counts as the owner's hand read for the 14 counties it loaded. Lassen still needs a hand read before launch and keeps its read note.
2. Santa Barbara's fax, (805) 287-3892, is added. Its source is the county's social services directory, `https://www.countyofsb.org/dss-directory-social-services`.
3. The rest of the read is applied: Riverside becomes a maintained county record with a page, phone, mail, fax and in-person values and no proof value; the read note is dropped for the 13 other counties read live and kept for Lassen only; Ventura's proof way adds the fax; Santa Barbara's phone is sourced to the directory with its words "No applications"; Amador's mail caution names both ZIP codes and its in-person way adds the drop box; Shasta's in-person way adds the Park Marina Drive office; Butte's `530-879-3614` stays off the card, because it is the department-wide fax on a general page.

**What changes**

- Riverside is a maintained county record (tier `maintainedGuide`, status `currentGuidance`). Its page gives no single mailing address and no single fax number, and each of its 15 offices has its own, so its mail, fax and in-person values point at the office list, which becomes a link. None of the 15 offices is stored.
- The records that carry a read note are one, Lassen's. The 13 other counties read live carry none, and their version stays 1 because they were not shipped. All 14 counties read live keep the checked date 2026-12-03.
- Hand reads before launch: Lassen (ticket 32, Part C), with the statewide record's addresses and Imperial's caution. Riverside is no longer listed for one. The 43 counties the research read are not read by a person before launch.
- No shipped county is entry-only. The ability to hold one stays in the types and the checks (a county whose address cannot be confirmed can fall back to it, as Mariposa's `https` address might), and the tests that need one build a fixture: a copy of `ca-alpine` set to `entryOnly` under the id `ca-fixture-entry-only`, built in the test (ticket 39). No new user-facing string is added.
- Counts across the 58 counties: phone 58, mail 50, fax 57, in person 57, proof return 29, county page 58. Of the 367 values the research now keeps, 354 are verified as found and 13 corrected. The research values that hold a web address inside their text are 26 (it was 23: Riverside's mail, fax and in-person values add three). The shortest county card is now San Bernardino County, with two ways.
- Owner question 16 is answered (Butte's third fax number stays off the card). Owner question 17 gets the facts the read found and stays open: it is the owner's choice how those phone rows are labelled.
- What the read found about applying by phone, for question 17. The page states it for Riverside, Amador, Butte, Humboldt, Madera, Marin, Santa Clara, Shasta and Ventura. It does not state it for Fresno, Mendocino, Merced and Tuolumne, nor in Lassen's old copy. Santa Barbara's line takes no applications.

### 2026-12-03: California-wide food assistance

The owner changed the food assistance content on 2026-12-03, after Gate 1 and Gate 2 had passed and phase 3 had begun. Where older wording below disagrees with this entry, this entry wins. The PRD is not edited: the owner said to leave it alone, so the PRD's mentions of San Mateo County, Indiana and Second Harvest stay as they are and are read through this entry. Tickets 39 to 41 are written from it, and the open tickets that named San Mateo, Indiana or Second Harvest carry a note that says how they are read now.

**The owner's words and decisions**

- "lets remove san mateo county, i'm not sure why that one got picked in the first place. i was looking for the state of california as a whole, i'm glad you dropped indiana. let change it to be zip code based with the ways to apply displayed so that we do not fail users. verify information"
- Asked whether Indiana, which is still in the real app, should go too: "take it out".
- Asked about the fax numbers in Sacramento, San Benito and Butte, where each county's two official pages list different numbers (the mockup shows both with a note), whether to keep that or show only the shared number: "keep that".
- Asked to write the plan changes and tickets in the real app, including how the county data is re-checked every 30 days, without changing the PRD: "approved".

Recorded with the decision: San Mateo stops being the featured and only maintained route. It stays one of the 58 counties, so a San Mateo ZIP code still gets that county's verified ways to apply. Second Harvest is removed, because its service area is regional. The statewide pointer for food before benefits arrive is the California Association of Food Banks finder, which the California Department of Social Services links from its CalFresh outreach page.

**What this supersedes**

- San Mateo County as the single maintained guide for California, and ticket 08's San Mateo card, its four links and its tests.
- Indiana's route, its content, its tests and the Indiana rule. Indiana's route carried no proof-return detail, and with no Indiana record the rule has nothing left to constrain. A county record carries proof-return detail only when that county's own page states it.
- Second Harvest as the food-now step for San Mateo County.
- The decision "Locations: San Mateo County, Indiana and Somewhere else" and the Alternatives Considered row that gave it (a California choice would lend San Mateo's instructions to other counties). The new choice is California, with a ZIP code or county lookup that selects each county's own record, and Somewhere else.
- The sentence in the Content register that content is drafted from the PRD's text alone and that a phone or fax number, an address or an hour is not written. That held while the only content was drafted from the PRD. The California records are written from the verified research below, and a value enters only when the county's own page, or the state's page for every county, states it. Somewhere else and the other records follow the old sentence.
- The Out of Scope line "maintained guides beyond San Mateo County and Indiana": maintained guides now cover the 58 California counties and nothing else.
- PRD user story 15 as the spec's story 15 words it: "As Renee, I want the online and paper options for my place". Renee is the PRD's fictional persona and lives in Indiana. Her money figures do not depend on where she lives and do not change. Her place now gets Somewhere else, the entry-only route, which is what any other state gets.

**What replaces it**

- One statewide record, `california`, and one record for each of the 58 counties, `ca-` and the county name (`ca-san-mateo`). The statewide record holds what the state states for every county: BenefitsCal, the state's CalFresh line, the paper form CF 285 and the California Association of Food Banks finder. A county record holds that county's own phone, mail, fax, in-person and proof-return text, each with the page that states it, and only the ways its page states.
- A ZIP table from the US Census Bureau's 2020 ZCTA to County Relationship File: 1,802 ZIP areas in California, 165 of them in more than one county, and all 58 counties. Two cuts were made to the research file's 1,808 and 169: six ZIP areas whose codes are outside California's range of 90001 to 96162 (89010, 89019, 89060, 89061, 89439 and 97635) and three entries whose land share in a county was 0.0. Owner question 13 asks the owner to confirm the cuts. A ZIP area is not the same as a USPS ZIP code, and ZIP codes that are only post office boxes are absent. A ZIP that is not in the table, or a ZIP the person is not sure of, is met by "Choose my county instead", which works with no ZIP at all.
- The food screen for California: a ZIP box and a county list, the county's card with only verified ways, a caution under any value where the county's own pages disagree, the state line, a closed fold for how the county takes proof, the date checked, "Opening a link is not applying.", "The county decides eligibility and timing.", the food bank finder, and a printable route card. It is built from the mockup the owner approved (`.scratch/first-build/team/mockups/2026-12-02-redesign/`, the Food screen). Only that screen's behaviour and wording are approved for build. The calendar redesign and the other mockup screens are not.
- Conflicts are kept, as the owner said. Where two of a county's pages list different numbers, the card shows both with a note that says the pages disagree. There are 11 such notes, 4 of them on fax numbers (Sacramento, San Benito, Butte and Sonoma). Sacramento, San Benito and Butte show both numbers with a note, as the owner said "keep that". Sonoma shows one number, because its second page's number is in the note. Butte's research found a third fax number on a page it could not store; the card does not show it and its caution says to call the county (owner question 16).
- The chooser reads California and Somewhere else. Somewhere else stays the entry-only route for every other state, with one line changed: "This choice is for places outside California." replaces the line that said it covered every other California county. It becomes version 2.
- BenefitsCal is shown for every county from the statewide record. The research read each county's own online text and found three that name a different address or a third-party site, so the county's online text is not shown. GetCalFresh is not shown as a way to apply: the state says its application tool stopped sending applications to BenefitsCal after June 30 2025. The one exception is an address, not a way to apply: `california` links the state's own CalFresh outreach page, whose address ends in `getcalfresh-transition`, under the label `California Department of Social Services: CalFresh outreach page`. No other record holds the word.

**The verified research**

Read and checked on 2026-12-03, kept local and git-ignored in `.scratch/first-build/team/research/calfresh-ca/`. It is input to writing the records, never imported at runtime and never shipped. Counts across the 58 counties, as updated by the browser read of 2026-12-03: phone 58, mail 50, fax 57, in person 57, proof return 29, county page 58. Online is covered for all 58 by the state's statement of May 14 2024 that BenefitsCal is available in all 58 counties. Of the 367 values the research kept, 354 were verified as found and 13 corrected. Everything the verifier could not verify is `null` and is not shown. Known gaps:

- Riverside's site blocked the research's own tools (HTTP 403), so the research stored nothing for it. The owner's browser read of 2026-12-03 loaded its CalFresh page and its office list, and its phone, mail, fax and in-person values are now stored. Mail, fax and in person point at the office list, because the page gives no single mailing address or fax number and each of its 15 offices has its own. It has no proof value.
- Fourteen counties had a way that was read from a saved or cached copy of the page or from a search extract, not the live page: Amador, Butte, Fresno, Humboldt, Lassen, Madera, Marin, Mendocino, Merced, Santa Barbara, Santa Clara, Shasta, Tuolumne and Ventura. The owner's browser read of 2026-12-03 loaded the live page of 13 of them, so only Lassen's card shows "Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers."
- Seven more counties (El Dorado, Glenn, Kern, Kings, Sutter, Tehama and Tulare) had only their county page address read from a copy. Their ways were read live, so their cards carry no read note. Imperial was read live and carries no note, and its caution stands. The 11 cautions list the values to confirm first.
- The state's own form CF 285 is the 9/20 edition and still names benefitscal.org, and the all-58-counties statement is in a state letter, not on benefitscal.com. The card attributes it: "The state says BenefitsCal is available in all 58 California counties."

**Records, rule 1, and the ZIP**

- Every one of the 59 records has an id, a version, an owner, a primary source, a checked date, a review status, an applicability (state, county, program, channels) and a tier. All 58 counties are maintained guides with status `currentGuidance`. The record kinds and the checks still allow an entry-only county, and no shipped county is one. The checked date is 2026-12-03, the day the research read each page.
- Authored-content rule 7 says no field asks for a name, birth date, address, SSN, card number, case number, credential or upload. The owner chose a ZIP code field on 2026-12-03. A ZIP code is not an address: it names a delivery area, not a person's street or home. The ZIP stays in the memory of the screen, is looked up in the page from bundled data, and is never written to an address, the history state, `document.title`, a request, a log, an error report, any storage, or a printed sheet. It does not arm the leave-page prompt. "Choose my county instead" works without a ZIP, so no person is required to type one. Product invariant 5 holds: nothing a person enters reaches a URL, request, log, analytics, error report or storage API. The field has autocomplete and spellcheck turned off, takes digits only and sits in a form with no action and no field name.
- The ZIP table is reference data with its own source line, version, owner and checked date. It is not a route, template or card example, so the 30 day rule does not apply to it. Owner question 2 asks the owner to confirm.

**The 30 day re-check, for the 59 California records**

- Who: the owner, or a person the owner names in the working session. An agent runs the tools and makes the edits the person dictates. An agent never confirms a source.
- When: a cycle starts on day 21 after the oldest checked date, nine days before day 30, the last day a record is current. The first cycle starts by Thursday 2026-12-24 and ends by Saturday 2027-01-02, which is day 30 after 2026-12-03.
- How: a scripted link and number check, then a person reading each county page. The script (`scripts/recheck-california.ts`, ticket 41) requests each address of the 59 records once, one at a time, reports whether each page answers and whether the phone, fax and P.O. Box numbers and ZIP codes of the card are on it, and writes a report to `artifacts/recheck/`. It is run by hand on the owner's machine, never by `check`, the build or the deploy, and it never edits a record. Its verdict is advice: a page that blocks it or draws its text with a script reads as `blocked` or `check by hand`, never as a pass. Then the person reads each county's page against its card and gives one answer for each record: confirmed, corrected or withdrawn. The agent edits the checked date, raises the version by one when a value or a source changed, and copies a changed value from the official page's own words. A value the page no longer states is removed.
- On expiry, content rule 4: more than 30 days past its checked date, a county shows the warning and its official page in place of its ways, and so does the statewide record for the parts it holds. `check-content` fails a deploy that carries a stale record that is not withdrawn, so the record is re-read or withdrawn first. A withdrawn county shows its notice and its official sources. Day 30 after 2026-12-03 is 2027-01-02 and day 31 is 2027-01-03.
- Before launch, the hand checks: Lassen, read live, then the read note removed and the version raised by one. That is one hand read, with the statewide record's addresses and Imperial's caution. The owner's browser read of 2026-12-03 counts as the hand read for the 14 counties it loaded (Riverside and 13 more), which keep the date 2026-12-03. The 43 other counties are not read by a person before launch; the script's report covers them and the 14, and their own date stands until the first cycle. The cautions list the values to confirm first, and Imperial's two El Centro street numbers are read live in ticket 32. This is ticket 32's Part C.
- The runbook is `docs/california-recheck.md`, written in ticket 41.

**Tickets**

| Ticket | What | Status | Blocked by |
|---|---|---|---|
| 39 | California statewide and county records, the ZIP table, the lookup and the county view. Content package only, no screen | ready-for-agent | 07, 08 |
| 40 | The California food screen, the route card, the chooser, the removal of San Mateo and Indiana, the browser tests | ready-for-agent | 39 |
| 41 | The 30 day re-check tools and the runbook | ready-for-agent | 39, 40 |

All three are phase 3 and Verify 2. Order: 39, then 40, then 41. Tickets 39 and 40 go ahead of 17 because ticket 17 and the tickets after it extend the register that ticket 40 reshapes. Ticket 41 waits for 40 as well, because it reads the screen's records and the register as ticket 40 leaves them, and can then run beside 17 to 22. Ticket 39 builds three things that ticket 17 had planned: `isStale` in `dates.ts`, `links.ts` and the `county` case of `validateRegister`. Ticket 17 uses them and does not build them again. Ticket 40 retires the test ids R1 to R10 of `route-content.test.ts` and writes RG1 to RG11; a later ticket that says R1, R2, R8, R10, C13 or C15 of that file reads the RG row it is mapped to in ticket 40. Ticket 32 gains Part C (the hand reads and the first cycle), and ticket 35 waits for 39, 40 and 41.

Open tickets that change: 12, 17, 19, 20, 21, 22, 24, 29, 30, 31, 32, 33, 34, 35 and 37. Their blockers gain 39 and 40 where they depend on the register or the screens: 12, 17, 22, 24, 29, 30, 31 and 35 (explicitly), and the rest through those. Tickets 07, 08, 13 and 38 are done and get one line under Comments saying what supersedes which part. No done ticket is reopened, and no checkbox of a done ticket changes.

**How an older ticket's wording is read now**

A row that names San Mateo, Indiana or Second Harvest keeps its meaning through this table. A ticket's own note under "Changed 2026-12-03" gives the rows it touches. Where a row cannot be read through the table, the ticket stops and asks the owner, as every ticket already does.

| Older wording | Read as |
|---|---|
| Record `san-mateo` and its links `sm-apply`, `sm-verify`, `sm-offices`, `second-harvest` | `ca-san-mateo`, the county record, for a row that needs a county. `california` for a row that needs a record an action record or the chooser can name. The links are the county record's own |
| Record `indiana` and its three links | `ca-alameda` for a row that needs a second maintained record. A row about Indiana's own content (no proof-return detail, the forms index, the DFR line, `Benefits Portal`) is dropped |
| The three route choices (`san-mateo`, `indiana`, `somewhere-else`) | Two: `california`, `somewhere-else`. A county is not a route record |
| Chooser buttons `San Mateo County, California · CalFresh`, `Indiana · SNAP`, `Somewhere else` | `California · CalFresh`, `Somewhere else` |
| A browser step "press `San Mateo County, California · CalFresh`" | Press `California · CalFresh`, then choose `San Mateo County` in `Choose my county instead` (or type `94401`) |
| `San Mateo County, California · CalFresh` as a route card or place label | Correct for the county card of `ca-san-mateo`: its place is `San Mateo County, California` and its program `CalFresh` |
| `San Mateo County, California` as a radio in `Which place?`, and as an action label | `California`, and the label `California, Online` |
| `Versions: san-mateo v1`, `san-mateo, version 1` | `ca-san-mateo v1` and `california v1` on a county card; `california v1` where only the route is named |
| Checked `2026-11-25` for the maintained routes | `2026-12-03` for `california` and the 58 counties. `somewhere-else` keeps `2026-11-25` until ticket 32, and is version 2 |
| Day 30 `2026-12-25` and day 31 `2026-12-26` for a maintained route | `2027-01-02` and `2027-01-03` for a California record. The other records keep their own dates |
| A test clock of `2026-12-02` that reads the shipped register | `2026-12-03`, or `checkedAfterToday` appears for the 59 California records |
| The shipped register holds nine records | It holds 66: `california`, the 58 counties, `somewhere-else`, and the six that tickets 17 to 21 add |
| The second export withdraws `san-mateo` | It withdraws `california`, so the chooser omits California, as it omitted San Mateo. A withdrawn county is not reachable from that export, and its withdrawn view is proved at seam A (ticket 39, row CV9). Indiana's part, a current record beside the withdrawn one, is `somewhere-else` and a county card |
| Second Harvest | The California Association of Food Banks finder, `https://www.cafoodbanks.org/find-food/` |
| "Food help is two actions from Start" (acceptance check 2) | Start, California, and a ZIP or a county choice. Owner question 6 |
| "Start an official food assistance route for San Mateo County or Indiana" (acceptance check 2 and the Solution list) | Start the food route for California, by ZIP code or by county, or reach the official national starting points from anywhere else |
| "The Indiana rule in the register test (`route-content`)" (the Testing Decisions row for ticket 12) | Dropped, because no Indiana record remains. The register tests RG5 and RG6 of ticket 40 hold the part of the rule that still applies: no county record carries another's values |

**Fixed strings.** The owner reads the new strings at Gate 3. They are written word for word in ticket 39 (S1 to S21) and ticket 40 (F1 to F22), with the three the mockup supplied: the card's footer lines, the state line note and the read note.

**Schedule.** The new work is three tickets in phase 3 and an added Part C in ticket 32. The feature freeze is still Tue Dec 8 and Gate 3 still Thu Dec 10. Tickets 39 and 40 go first in phase 3. If they are not done by the end of Sun Dec 6, the cut is to ship the statewide record and the county records with ZIP lookup and the county list and drop the printed county card to the statewide route card, with the owner's word. Ticket 41's tools can move after Gate 3 if the owner agrees, but the runbook cannot, because the first cycle falls on 2026-12-24.

**Owner questions still open**

1. Authored-content rule 2 names San Mateo and Indiana: "No county inherits San Mateo's instructions. Indiana proof-return details stay out." The rule file is the owner's to change and was not edited. Proposed wording: "No county inherits another county's instructions. A route carries proof-return detail only when its own official page states it." The first sentence loses its San Mateo name and the second its Indiana rule, because no Indiana record remains.
2. Is the ZIP table exempt from the 30 day rule, as a dated reference file with its own source line, to be read again when the Census Bureau publishes a new file?
3. The records carry the checked date 2026-12-03, the day the research read each page, and no record has yet been confirmed by the owner. The spec says the owner confirms each record. Is the research's read enough for the first showing, with the owner's own read as the first cycle, the browser read of 2026-12-03 for 14 counties and Lassen's hand read before launch?
4. The 30 day re-check uses a hand-run script that requests the official sites, for the California records only. The spec's Alternatives Considered row and ticket 32 said no script requests outside pages. Is the owner's "approved" a yes to that script?
5. Some research values keep the verifier's own words, for example San Benito's phone "(the county lists Public Assistance as covering CalFresh); the page does not say a phone application is accepted". Should those stay as written, or should each be cut to the county's own words? The owner reads every county's card at Gate 3. In 26 values the research put a web address inside the text. Ticket 39 moves each address to a link and keeps the text without it, as its table of 26 rows says. Does the owner accept that change to the research's words?
6. The chooser stays, as the owner asked, so food help is Start, California, then a ZIP: three steps, where acceptance check 2 says two. Should Start open the California screen directly, with Somewhere else as a link on it?
7. Should a typed ZIP or a chosen county arm the browser's leave-page prompt? The plan says no, because a ZIP is not work and nothing is lost.
8. The mockup puts the proof fold inside the card and the food section after it. `DESIGN.md` UX3 puts food before proof. The California page follows the mockup. Is that right, and should UX3 stay as written for Somewhere else?
9. Ticket 32 asked the owner to open every official address by hand. The California records bring about 120 more. The plan has the owner open the addresses of the statewide record and Lassen's links, and read the script's report for the other 57 counties (14 of them read live in the owner's browser on 2026-12-03). Is that acceptable for the 2026-12-09 hand check?
10. The state's guidance is to use GetCalFresh for information and support only. The site shows it nowhere as a help line or a way to apply; its name appears only in the address of the state's CalFresh outreach page that `california` links. Should the card name it as a help line that is not a way to apply?
11. With no Indiana record, Renee's place falls to Somewhere else. Acceptance check 2 and story 15 are written with an Indiana example. Is it enough that a person in any other state gets the entry-only route, or does the owner want a second state record later?
12. Schedule: three tickets and a part of a fourth land in phase 3 with feature freeze on Tue Dec 8. The cut above is the plan. Is it the owner's?
13. The ZIP table drops six ZIP areas whose codes are outside California's range (89010, 89019, 89060, 89061, 89439 and 97635, which the Census file lists against California counties) and three entries whose land share was 0.0. A person who types one of the six is told the ZIP is not in the table and offered the county list. Is that right?
14. Two addresses fail the check that every address is `https://` with no query or fragment. Mariposa's pages were re-fetched over `https` and answer, so ticket 39 uses `https`; if the build agent cannot confirm that, Mariposa becomes an entry-only record (every way null, the state's county list as its one link). Napa's office-list address ends `?did=36` and fails the check, so Napa's in-person way keeps its three office lines with no office-list link. Napa's upload address, `https://benefitscal.com/ApplyForBenefits/ABADU`, has no query and is written as a link in its proof line. Is the owner content with both?
15. One county, Lassen, carries the read note and has one hand read before launch, where the plan of 2026-12-03 before the browser read had 15 and the earlier plan eight. The 14 counties read in the owner's browser on 2026-12-03 and the 43 the research read go to launch dated 2026-12-03. Is that workload and that risk the owner's choice?
16. Butte's research read a third fax number, 530-879-3614. The browser read found it in the department-wide contact block of a general Butte page, not on the CalFresh page. Answered 2026-12-03: it stays off the card. The card's caution tells the person to call the county before faxing, and the card shows the Chico and Oroville numbers (530-879-3483 and 530-538-6918), as "keep that" covered.
17. Eight counties' phone values carry the verifier's words. Six say the page does not say a phone application is taken (Del Norte, Fresno, Glenn, Lassen, Merced and San Benito). Two say outright that the number takes no applications (Santa Barbara and Sierra). The browser read of 2026-12-03 found that the page states applying by phone for Riverside, Amador, Butte, Humboldt, Madera, Marin, Santa Clara, Shasta and Ventura, and does not state it for Fresno, Mendocino, Merced and Tuolumne or in Lassen's old copy. Santa Barbara's directory lists its number "By telephone only. No applications; ongoing CalFresh & Medi-Cal cases only." Rule 2 allows no inferred channel, so ticket 39 asks whether those eight rows take the neutral label `County office phone` in place of `Phone`, or are left out, and the owner may choose differently for Santa Barbara and Sierra. Five other values also carry the verifier's words and are stored as written: the mail values of Del Norte, Humboldt and Los Angeles, the fax value of Solano and the proof value of Kern, 13 values in all. Until the owner answers, the build stores the eight phone rows as written under `Phone`. Does the owner want the neutral label, or the two left out?
18. The mockup the owner approved did not have two of the strings: S1 (`Enter your ZIP code or choose your county. You see the ways to apply that the county's own page states.`) is new, and S6 (the state's line, its six listed languages and `For speech or hearing assistance, dial 711.`) is changed from the mockup. Gate 3 is the owner's first read of both.

### 2026-11-30: the first revision

The owner changed four things on 2026-11-30, after the spec review. Where older wording below disagrees with this section, this section wins, and the tickets are written from it.

- The framework is React and TypeScript on Vite+, not Next.js. The PRD names Next.js, and the owner chose to depart from it: the design used almost none of the framework and spent two tickets proving it harmless. Stack and One static document below are rewritten for this.
- The address never changes. History entries carry a state object and no fragment, so there is no URL writer and screen ids are private.
- The dates are new. A first showing is due on Wednesday Dec 2, an MVP on Friday Dec 4, and the deadline is Friday Dec 11, not Dec 16. Phases and Schedule and gates are rewritten for this.
- The process is lighter. Gates 1 and 2 are a check, one review, a deploy and the owner's walk. The full tier 3 review is kept for tickets 02 and 31 and for Gate 3.

Three round 2 points were settled the same day. The re-entry ceiling is 40 field entries until Gate 2 measures the real count. A note is one free-text field on an action record, added in ticket 22, printed only when selected and never re-entered. The owner keeps the hosting project alive after the deadline, because printed sheets carry its address.

Tickets 14, 15 and 23 are now phase 2 and are written in full with the phase 1 tickets. An Open Points row that says it is settled "at Gate 1, when ticket 14, 15 or 23 is filled in" is settled when that ticket is written. Rows for the other tickets are settled at Gate 2, when the phase 3 outlines are filled in.

## Who Does What

The owner is the person who owns this repository. The owner signs off every tier 3 ticket and every gate, runs every hand check, and alone can authorize a push, a merge to `main`, a deploy or a new dependency.

The tickets are built by AI coding agents working in the owner's checkout. One agent implements a ticket. A tier 2 review is a second agent reading the diff, and a tier 3 review is several reviewers and the owner's sign-off. At a gate several reviewers read the whole phase's work, some of them through other vendors' command-line tools, which is why sending repository text to such a tool needs the owner's word.

The agents work under rules and skills in `.agents/`. That folder is local and is not part of this repository, apart from `LOCAL-RULES.md`, the two rule files named above and, once ticket 11 writes it, the verification skill. `MyNewAgent/` is an old local copy of the same folder, and no agent reads it. A second checkout would not contain the local files, so there are no worktree workers.

"The owner's word in the current conversation" means the owner saying so in the working session where the action is taken. An earlier approval does not carry over.

## Terms

`CONTEXT.md` defines the domain terms. These are the ones it leaves out, and the words this spec uses in more than one way.

- Release means release from jail or prison.
- A release card is the prepaid card on which a facility pays out a person's money when they leave.
- "Card" has three uses. The card pocket is the release card. A credit card appears only in the hardship path, as a bill. A route card is the authored page for one place's assistance route, which the PRD calls an application-navigation card.
- The original issuer is the company that issued a credit card, as opposed to a collector.
- A timing request is the PRD's voluntary payment request, which the PRD also calls the family request. A hardship request is its credit-card hardship request.
- Dana, Renee and Tony are the PRD's fictional personas. Dana and Renee are also its two calculation fixtures. In the testing text a fixture is also shared test setup, such as the privacy guard.
- The demonstration address, the production address, the demo URL, the site address, the live address and `siteUrl` are one address.
- The policy is the Content-Security-Policy response header.
- The phases here are build phases. The PRD's Phase 1 is this whole build, and its Phases 2 and 3 come after it.
- A gate is the review that closes a phase. Gates 1, 2 and 3 close phases 1, 2 and 3, and Schedule and gates gives their steps and dates.
- The plan-inputs and return-values contract named in Phases is the set of types that Module layout lists as frozen for tickets 03 and 05.
- The logic packages are the three folders under `src/packages/`.
- Guest paths are the paths a person can finish in phase 1 with nothing typed: food help, a fictional example and the blank sheet.
- The money picture is the Will my money last? screen.
- The Indiana rule is that Indiana's route carries no proof-return detail.
- Tier means a verification tier from 1 to 3, except on a content record, where the tier is maintained guide or entry-only.
- Verification means checking the build, except on an action record, where a verification request is an agency asking the person for proof.
- Guard has three uses. The privacy guard is the shared setup every browser test runs under. The guard tests are the dependency allowlist, the name check and the banned-phrase test. A guard rejection is `apply` refusing a command.
- A route is an assistance route, as `CONTEXT.md` defines it. A payment route is a way a cost can be paid.
- Contact is the PRD's name for one of Dana's costs, $15 on Day 1. The PRD does not say what it buys.
- A catch-up amount is money an issuer says must be paid later to make up for a lowered minimum. The site adds one only when the person reports it.

## Problem Statement

A person in their first week home after release has money problems that will not wait. Some of their money may sit on a release card when the bus or a household payment needs cash. Expected pay may have no confirmed amount or usable date. Food may be needed while an application is pending, and a bill may be due that they cannot afford. Family support cannot be assumed.

Useful tools and official services exist. The work between them is done by hand: the same facts are entered again, nothing shows what is still unresolved, and an answer from one place is not carried to the next. Many people in this position work on a library computer with a time limit, or on a phone with little data, and some have no phone of their own. They cannot be asked to create an account, and they have reasons to mistrust unfamiliar money services. What they can keep is paper.

Nothing is built yet. The build window ends on 2026-12-11.

## Solution

A free website that works on a narrow phone and on a library computer, with no account, no stored data and no AI. The person picks the task they came for. They can:

- enter cash and card money as separate pockets and see the usable total, the first short day and the gap across a fixed 14 or 21 day plan window, with anything unknown named instead of guessed;
- prepare a voluntary timing request for a household payment, or a hardship request to a credit card's original issuer, print it, and record the answer;
- start an official food assistance route for San Mateo County or Indiana, or reach the official national starting points from anywhere else, without entering any money;
- read and print one guide to getting a release card balance back and to comparing bank accounts;
- note what happened after an outside action, with no note ever changing a balance;
- print a week sheet, filled or blank, that carries the numbered values needed to continue later;
- come back with that paper, re-enter its numbered values in a fresh browser, with today's balances if they have changed, and see what remains.

The site never moves money, files an application, negotiates with anyone or decides eligibility. Getting an answer stays outside its control.

The build delivers the PRD's 12 acceptance checks with evidence, one deployed demonstration address and a README.

## User Stories

1. As a person newly home, I want to pick the one task I came for on the start screen, so that I am not made to sign up or answer questions about my history first. (FR01)
2. As Dana, I want cash and card money kept as separate pockets, so that I do not assume every dollar can pay every cost. (FR02, FR03)
3. As Dana, I want to see the first short day and the gap through a fixed plan end date, so that I can act before money runs short. (FR03)
4. As a person who does not know an amount, a date or whether my card works, I want to say so, so that the picture names what it leaves out instead of showing a wrong number. (FR02, FR03)
5. As Dana, I want a cost that neither pocket can pay listed as unresolved and still counted in the gap, so that a positive total does not hide it. (FR03, AC5)
6. As Dana, I want a cash withdrawal from my card shown as a transfer with its fee, so that only the fee counts as money lost. (FR03, AC3)
7. As a person expecting pay, I want it recorded but not counted, so that the plan rests only on money I have received. (FR03)
8. As Dana, I want to prepare a request to split or move a voluntary household payment, print it and record the answer, so that the plan changes only when someone has agreed. (FR04a, AC4)
9. As a person whose request was refused or never answered, I want my work kept and food help offered, so that a refusal is not a dead end. (FR04a, AC4)
10. As a person with a court-ordered or uncertain payment, I want the site to leave its date and amount alone, so that I am not led to change something I may not change. (FR04a)
11. As Renee, I want to prepare a hardship request to my card's original issuer, so that I can ask for a temporary lower minimum myself. (FR04b)
12. As Renee, I want the forecast to change only when I report that the issuer confirmed the payment and its dates, so that an offer is not mistaken for relief. (FR04b, AC5)
13. As a person with an old, collector or court-related debt, I want official help links with no instruction to acknowledge or pay it, so that I do not harm my position. (FR04b)
14. As Tony, I want food help directly, with no money entry and no family request, so that I can act on food today. (FR01, FR05, AC2)
15. As Renee, I want the online and paper options for my place, each from a checked official source, so that I can avoid a trip I do not need. (FR05, FR10)
16. As a person somewhere else, I want the official national directory and the emergency food starting point, clearly labelled entry-only, so that I am not given another county's instructions. (FR05)
17. As a person with a pending application, I want a blank assistance worksheet I can print and fill in by hand without typing anything, so that I can track what my notice asks for. (FR01, FR05, AC12)
18. As a person who took an outside action, I want to note what was started, what I reported as submitted, what evidence I hold and what came back as separate facts, so that opening a website is never recorded as filing. (FR05, AC6)
19. As Dana, I want card-return and bank account questions in one printable guide, so that I can choose a route before spending or travelling. (FR01, FR10, AC11)
20. As a person without a phone, I want a week sheet, filled or blank, and a choice of which sections of a filled sheet print, so that I can keep working away from the website. (FR06, AC8)
21. As a returning person, I want to re-enter the numbered values from my sheet in a fresh browser and get the same remaining forecast, so that nothing has to be stored for me. (FR06, FR07, AC8)
22. As a returning person, I want to enter today's balances, mark what is paid and see only what remains, with the plan end date kept unless I extend it, so that past spending is not subtracted twice. (FR06, AC7)
23. As a person on a shared computer, I want nothing I type to be stored or sent, and a way to clear my work that says what it cannot reach, so that the next person sees nothing of mine. (FR07, FR08, AC9)
24. As a person whose print was cancelled or failed, I want my work kept and a copy-by-hand view, so that I still leave with my numbers. (FR08, AC10)
25. As a person reading guidance that is more than 30 days past its check, I want a warning and the official source in place of old steps, so that I do not act on stale instructions. (FR10, AC10)
26. As a person using a keyboard, a screen reader, enlarged text or a narrow phone, I want every task to work, so that the site does not shut me out. (FR09, AC10)
27. As a trusted helper, I want to read only the sheet the person chose to share, so that I see nothing they did not select. (FR06)
28. As the owner, I want every acceptance check either evidenced or listed as unverified on a public demonstration address, so that the demonstration claims only what was checked. (AC1 to AC12)

## Experience Acceptance

The brief is `DESIGN.md`. It is the source for anything a person sees or prints, and UI tickets link to it. This spec adds six things a person sees that the brief does not show yet: the static `404` page, the unexpected-error screen, the older-browser notice, the line that offers to print or copy before an outside link, the check line on the sheet and the compare prompt after re-entry. Their wording is written in the tickets that add them.

- Audience and core task: a person in their first week home, on a library computer or a limited-data phone, who needs to see usable money, find the first short day, take one next step and leave with paper.
- Direction: restrained. The organizing idea is that the screen is the sheet. Every screen is one section of the week sheet being filled in, and the print preview shows exactly what the printer produces.
- Real content: authored official routes with their sources and checked dates, and the two fixtures, Dana and Renee, marked FICTIONAL on screen and on every printed page. There are no images and no downloaded fonts.
- Prototype status: none was built. The six sketches in `docs/product/wireframes/` are the approved structure, confirmed on 2026-11-29. Visual balance is unproven until the rendered review at Gate 1, which is the experience review in ticket 12 repeated at the gate. The brief's two hypotheses about trust and unknowns are untested with intended users.
- Composition: one column up to 36rem on every screen size. A wide screen gets margins, not a second column.
- Input: touch and keyboard. Amount fields open a decimal keypad on phones. Days inside the plan are chosen from a list.
- Motion: nothing moves, so there is no reduced-motion variant to build.
- Distinguishing interaction: none is invented. The identity is that the preview and the paper cannot disagree.

Acceptance is the table at the end of `DESIGN.md`, and this spec does not restate it. Each gate ticket records the rows that fall at its gate, beside its phase Exit. Two rows are evidenced in full only from Gate 2, because phase 1 has no entry screen and no sheet that holds fixture data: the browser check for the "does not include" line, which is a case in `enter-costs`, and the sheet tests on both fixtures. At Gate 1 the first is covered by its unit tests and the second by the blank week sheet. The automated keyboard-only journey of the core paths is first recorded at Gate 3, when ticket 30 adds it. At Gates 1 and 2 the keyboard row rests on the `start` suite and the owner's hand pass. The first-load size is also asserted by `pnpm check` on every run, so that budget is watched between the two gates at which the lab run measures it.

The three core paths are: Start to food help; Start through money entry, a request and its answer to a printed week sheet; and paper back through Continue my work and Update from today. The third path walks both screens so that both are covered, although a person returning from paper needs only Continue my work. The brief uses the phrase without listing the paths, and the owner confirmed this list on 2026-11-30. At Gate 1 the owner's keyboard and VoiceOver passes cover the first path, at Gate 2 the first two, and at Gate 3 all three.

Every screen in the brief is built in each state that can occur on it: empty, filled, partial, unresolved, error, fictional, stale content, withdrawn route, after print and outside link. Missing browser evidence is never recorded as a pass. At Gate 3 the running build is also scored on the six-criterion design rubric named in the brief, with typographic voice and motion held lower on purpose.

## Open Points

These are not settled by the PRD, `CONTEXT.md` or `DESIGN.md`. Each has the reading this spec uses and the place it is settled, and a ticket uses the reading unless the owner has said otherwise. They are listed roughly in the order they come due. None blocks ticket 01, and an open point never stops a run. The rows use names that Implementation Decisions defines below.

Three points were settled when the owner approved this spec on 2026-11-30, and the text of this spec already states them. The three core paths are the ones listed under Experience Acceptance. A ticket that has to rename, remove or change the meaning of a contract frozen at the end of phase 1 stops and asks the owner, and an addition needs no stop. A verification request is a seventh independent fact of an action record, as AC6 lists it, although FR05 and the PRD's record table name six.

| Point | Reading used here | Settled by |
| --- | --- | --- |
| Dana's main fixture does not say which pocket pays for food and contact | They permit either pocket and are left unassigned, so the combined figures in the PRD table are complete and the pocket ledgers are partial. Neither pocket runs short, and the example shows "payment method unresolved" for food and contact beneath the Day 11 headline. The pre-withdrawal test assigns them to card, as AC3 states. Assigned whole to cash, cash would run short on Day 7 at −$5. Assigned whole to card, the card would run short on Day 4 at −$1 | The owner, when the rows for tickets 03, 04 and 10 are written |
| The recorded decision puts the earliest pocket shortfall beneath the headline and does not say where the unresolved line goes | Each shows when it applies, and both show when both apply, so an unresolved cost never hides an earlier pocket shortfall | The owner, when the rows for tickets 04 and 10 are written |
| The loaded examples need a start date, and the PRD's fixtures give day numbers only | Both start on 2026-12-01, so the day labels on screen and paper are fixed and match the tests. After 2026-12-14 an update from today on a loaded example is dated after its plan end, and the row below on an update outside the plan applies | The owner, when the rows for tickets 03 and 10 are written |
| The deploy project name and the production address | A neutral name that does not use the working name. Until the owner names it, `siteUrl` holds its placeholder | The owner, before ticket 02 |
| Whether the header file also sets `Referrer-Policy: no-referrer` | Recommended, as a second guard behind the link component | Ticket 02, with its tier 3 review |
| The colour values in `DESIGN.md` are sampled from the sketches | Each pair is confirmed with a contrast check before use | Ticket 06 |
| Screen ids, and whether every sheet shares one preview screen | Short lowercase ids, one per screen in `DESIGN.md`, with one preview screen. The sheet it shows is held in memory, not in the address | Tickets 06 and 09, frozen at Gate 1 |
| Whether the blank week sheet offers a choice of sections | It prints whole. Sections are chosen on the filled sheet only | The owner, when ticket 09 is written |
| What the "source index" is | A list, shown with each route and guide, of its official starting pages with their addresses written out | Ticket 07 |
| Whether a stale record blocks a deploy that only withdraws a route | A stale record fails `check-content` unless it is withdrawn, so a deploy that only withdraws a route is never blocked by that route | Ticket 07 |
| What "food help" links to, and where the food-now step sits | "Food help" and "the food route" both mean the Choose my assistance route screen. The food-now step is a block on each Start food assistance screen. Ticket 07 shows the block. Ticket 08 adds its printable checklist and the route card sheets, on ticket 09's print layout | Tickets 07 and 08 |
| The tool and the profile for the performance lab run | Chromium through the installed browser tooling, with the processor slowed four times and the network held to 1.6 Mbps down, 750 Kbps up and 150 ms of delay. A new dependency needs the owner's word | Gate 1 |
| A day outside the plan cannot be picked from a list of plan days, but these can fall there: a later installment, expected pay, the hardship from and through dates, an action record's dates, a cost dated after the plan end and a withdrawal before the first snapshot. A hardship request and an action record can also be entered with no plan at all | A date outside the plan, or with no plan at all, is typed in a `DateField`. Days inside the plan are picked from the day list. "Date not known" stays a choice where the field allows unknown. This departs from `DESIGN.md`, which says only the plan start is typed | The owner, at Gate 1, when tickets 14, 15, 17, 19 and 22 are filled in |
| What each of the eight hardship statuses means | Drafted: the worksheet is prepared and nothing has been sent. Asked: the person reports having asked. Pending: the issuer has said it is considering the request. Offered: the issuer has named terms. Accepted: the person has agreed to offered terms. Confirmed-effective: the person reports that the issuer confirmed the payment and its dates. Refused: the issuer said no. No answer: the person has stopped waiting | Gate 1, when ticket 19 is filled in |
| `DESIGN.md` gives bracket words for five statuses | A timing request that is asked and has no answer yet prints `[PENDING]`. A status with no word in the brief prints its own name in capitals, such as `[DRAFTED]`, `[ASKED]` and `[ACCEPTED]` | Gate 1, when tickets 17 and 19 are filled in |
| Whether a cost that has a request can be changed | Its amount, date and kind cannot be changed, and it cannot be deleted, until the request is removed. `apply` rejects the change | Gate 1, when tickets 16 and 18 are filled in |
| FR04a does not limit a timing request to one-time costs | It takes a one-time cost only. A daily voluntary household cost is rejected with a line that says so | The owner, at Gate 1, when ticket 16 is filled in |
| Whether a hardship request's through date may be unknown, and what a second request does | The through date may be unknown. The terms then apply to the request's occurrence when it falls on or after the from date, the affected results are partial and name the unknown end date, and the sheet prints the end as not known. A second hardship request is rejected until the first is removed | The owner, at Gate 1, when ticket 18 is filled in |
| What sets the Day 1 lock | The first print of a sheet that carries the plan dates. A session rebuilt from paper starts locked. Ticket 14 builds the locked state of the plan start field, ticket 23 sets the lock on that print with a case in `week-sheet`, and ticket 27 starts a rebuilt session locked | Gate 1, when tickets 14 and 23 are filled in |
| What "confirm card access again" does on an action record | It sends the person to the screen where balances are entered: the entry screen until ticket 28 exists, and Update from today after that. The record itself stores nothing that changes a balance | Gate 1, when ticket 22 is filled in |
| The PRD lists source versions and the as-of time among the inputs printed for return | Both are printed and neither is typed. Versions are compared by eye, because nothing reads a typed version, and the time never enters arithmetic | The owner, at Gate 1, when ticket 23 is filled in |
| Which requests get worked branches on paper | Every request with no answer yet, a drafted one included | Gate 1, when ticket 23 is filled in |
| Which official starting links other bills get | The PRD names none for them, so none is inferred. Until the owner names a source, other bills show the general questions only | The owner, at Gate 1, when ticket 19 is filled in |
| A past one-time cost marked "still owed" at an update has no stated day | It counts on the day of the new snapshot unless the person gives it another day | Gate 2, when ticket 26 is filled in |
| Whether "drop" is offered for a past deferred installment | It is not. A deferred installment can only be marked paid or still owed, because deferred money remains owed. This narrows the recorded decision on past one-time costs | The owner, at Gate 2, when ticket 26 is filled in |
| An update dated outside the plan | An update dated after the plan end, or before the previous snapshot, is rejected. After the plan end the screen offers extending to 21 days or starting a new plan | Gate 2, when ticket 26 is filled in |
| The re-entry field-count ceiling | Counted in field entries on Dana's agreed $37 sheet. The owner decides whether that count is acceptable | The owner, at Gate 2 |
| What "the demo build" means in the phase 3 Exit, and where `privacy-audit` runs | The sealed export of the commit under test. `privacy-audit` runs against it in ticket 31, and is repeated against the live address at Gate 3, after the deploy | Gate 2, when ticket 31 is filled in |
| The shipped build has no withdrawn, conflicting or historical record for a browser test to reach | At seam B `stale-and-withdrawn` reaches the stale state by fixing the clock. It shows the withdrawn state from a second export built with a test register and written to a folder other than `out/`, so that the deploy script cannot upload it. That case is the one part of the suite that does not run on the demo build | Gate 2, when ticket 29 is filled in |

## Implementation Decisions

### Stack

The stack is React and TypeScript built by Vite+, the `vp` command, which bundles Vite, Vitest, Oxlint and Oxfmt. Version 1.2.0 is installed on the development machine. The build is static files in `out/`, set as Vite's output folder, from one hand-written `index.html`. Styling is plain CSS Modules. Unit tests run under Vitest. Playwright with axe drives the built site. Hosting is Vercel, by uploading the tested `out/` folder to one fixed address. The facts and sources are in `docs/stack.md`, and decision record 0002 replaces 0001. No stack fact has been confirmed by running a build yet.

- In this spec `pnpm check` means the package script `check`, and `pnpm check:deployed` the script `check:deployed`. Vite+ runs them with its own package manager, as `vp run check`.
- The runtime dependencies are exactly `react` and `react-dom`. The dependency allowlist test fails the check when that list changes, or when a development dependency is not on the approved list below.
- The development dependencies approved with this spec are `vite-plus`, `@vitejs/plugin-react`, `typescript`, `@types/node`, `@types/react`, `@types/react-dom`, `@playwright/test` and `@axe-core/playwright`. Anything else needs the owner's word. The Vercel command-line tool is the one already installed on the development machine and is not a project dependency.
- An agent that meets a dependency build script reports what the script does and waits. The owner allows it by name.
- Lint is Oxlint with its accessibility rules for JSX turned on as errors, and formatting is Oxfmt. Both run through `vp check`.
- WebKit runs the browser suites when it starts on this machine. A failure that only WebKit shows is reported in the ticket and does not fail `pnpm check`.
- Four experiments replace the six in the old plan. Ticket 01 checks that the built `index.html` holds no inline script or style and runs under the policy with no violation. Ticket 02 checks that Oxlint can express every ban in the privacy table, that the host serves the headers, and that WebKit starts. If Oxlint cannot express a ban, a source-scan test under Vitest holds that ban instead. If WebKit does not start, the suites run on Chromium only. A failure of the other two stops the ticket, which asks the owner. For the headers the recommended fallback is Cloudflare Pages with a `_headers` file.

### One static document

The whole app is one HTML document. Screens switch in memory, the address never changes, and nothing is requested after the first load.

- The screen list is closed. The address is always the origin, with no path, query or fragment.
- Only the shell writes history. It uses `history.pushState` with a state object and no address, and at startup it replaces the first entry's state the same way. There is no router library and no `#anchor` link.
- The state object holds three things only: a marker that it is the app's, a screen id from the closed list, and an id for the current page load, which is a random value made at startup. It never holds a value a person entered or a screen's subject. Which place, which cost and which sheet a screen shows live in memory, in the shell's holder that ticket 06 builds. From ticket 10 the session sits in the same holder.
- Back and Forward move through app-written entries, the first one included, with no reload and no request. The shell takes the screen from the entry's state object. An entry written by an earlier page load, an unknown screen id and a screen that cannot be shown with the current session all open Start, and the shell replaces that entry.
- Every page load opens Start.
- A screen change moves focus to the new heading and sets the page title.
- A reload shows the start screen with nothing kept. The browser's leave-page prompt is set while work is in memory, which means any session that is not empty, a loaded example included.
- Leaving the document ends the session. The shell drops the session on `pagehide`, and a page restored from the browser's back/forward cache shows Start with an empty session. A browser test dispatches `pagehide` and a restoring `pageshow` and checks both in Chromium. Safari and a phone browser are checked by hand at each gate, and Firefox is unverified.
- An unexpected error on a screen does not end the session. The session provider sits outside the error boundary. The error screen offers the copy-by-hand view of the return block first, then a way back to Start with the session kept, and last a reload button that says it clears the work and asks first, as Clear my work does. Ticket 06 builds the boundary and the screen with its way back and its reload button. Ticket 10 adds the test that a thrown screen keeps the session. Ticket 23 adds the copy-by-hand view to that screen, and the assertion that the return values are still shown.
- A static `404.html` offers a plain link back to the site.
- The document is marked `translate="no"`, because a browser's translate feature sends page text to its vendor and can break a rendered page. The cost is that a person who reads through machine translation gets none.
- Supported browsers are the ones Vite's default build target covers. Firefox is not run by this build's tests or hand passes, so it is recorded as unverified.
- A browser that cannot run the app shows what `index.html` holds on its own: the name, a notice, and the two national official links with their checked date. The notice says that the task buttons have not started in this browser. The app hides the notice when it starts. The two links are written in `index.html` with the same new-tab, no-referrer and no-opener attributes that the link component sets, and a test compares their addresses with the register. Ticket 07 adds them, and a browser test with scripts disabled checks the notice and the links.
- The site is English only.

### Module layout

Business logic has no React import.

```text
app.config.ts          name, siteUrl
public/                404.html, and the header file if ticket 02 finds that the build carries it
index.html, src/main.tsx  the one document and its entry script
src/ui/shell/          session provider, screen list, history, focus and title, error boundary
src/ui/screens/<id>/   one folder per screen
src/ui/parts/          the shared parts listed under Shared parts and accessibility
src/packages/domain/   engine and types; imports nothing
src/packages/content/  authored register; may import domain date types
src/packages/sheets/   print view-models; may import both
e2e/                   browser tests
scripts/               check-content, serve-out, deploy, check-deployed, and seal-export if ticket 02 needs it
```

- `domain` exports `parseMoney`, `formatMoney`, `planWindow`, `apply(session, command)`, `toForecastInput(session)`, `forecast(input)`, `toReturnValues`, `fromReturnValues` and the two fixtures. `apply` returns the new session, or a typed rejection with the session untouched. `forecast` reads no clock and does no I/O.
- `content` exports `routes(today)`, `route(id, today)`, `cardGuide(today)`, the request templates, the assistance worksheet and the register. `route` returns a maintained, entry-only, stale-fallback or withdrawn view. Each function takes the register as a last parameter that defaults to the shipped one, so a unit test can supply a withdrawn, conflicting or historical record.
- `sheets` functions each return a plain `SheetModel` that the preview and the paper both render, plus `toPlainText` for the copy-by-hand view.
- `domain` may not import `content`. `content` cannot see session types. Lint rules hold both boundaries, as Privacy by construction says.
- Frozen at the end of phase 1, each written in full in the text of its owning ticket so that the implementer designs nothing:
  - ticket 03: the domain types, the session, the command union with its rejection kinds, `apply`, `toForecastInput`, and the forecast input and result types;
  - ticket 05: the return-values type and its pair of functions for plan inputs, with a round trip on every fixture scenario that needs no request as the unit suite `return-values`;
  - ticket 09: `SheetModel` and `toPlainText`;
  - ticket 06: the screen list;
  - ticket 01: `app.config.ts`.
- Frozen means that existing names, fields and meanings do not change. Adding a command, a rejection kind, an optional field, a union member, a sheet section or a screen is not a change and needs no stop. A rename, a removal or a change of meaning stops the ticket, which asks the owner. Setting `siteUrl` in ticket 02 and merging two screens under the Dec 11 shrink are expected and are not changes.
- Ticket 23 extends the return values with request and action statuses, brings the agreed and confirmed scenarios into the round trip, and renders the block. The phase 1 Exit names three unit suites, and `pnpm check` runs `return-values` with them.
- Each gate's drift report compares the code and the tickets with this spec.
- File names and the place of unit tests are set under Build, check and deploy. Ticket 01's text fixes where the global and print stylesheets sit.

### Domain model

The sketch fixes the states and their names. It is not final code and did not come from a prototype. Ticket 03's text carries the full types.

```ts
type Amount = { kind: 'known'; cents: Cents } | { kind: 'unknown' } | { kind: 'notEntered' } | { kind: 'notApplicable' }
type PlanWindow = { start: LocalDate; lengthDays: 14 | 21 }
type CardFunds = { amount: Amount; access: 'available' | 'unavailable' | 'unknown' }  // a notApplicable amount is "No card"
type DatedCost = { id; label; amount: Amount; schedule: Once | Daily
  permitted: 'cash' | 'card' | 'either' | 'otherOrBank' | 'unknown'; assigned: 'cash' | 'card' | 'unassigned'
  kind: 'everyday' | 'voluntaryHousehold' | 'currentCardMinimum' | 'otherBill' | 'oldDormant' | 'collector' | 'courtOrdered' | 'uncertain'
  issuer: 'original' | 'other' | 'unknown' | 'notApplicable'; paid: LocalDate[] }
type Installment = { on: LocalDate; cents: Cents }
type TimingRequest = { costId; original: Installment; proposed: Installment[]
  status: drafted | asked | refused | noAnswer | agreedInFull | agreedInPart(effective: Installment[]) }
type HardshipRequest = { costId; proposed: Amount; unknownTerms: string[]; reportedExtras: { amount: Amount; on: DateValue }[]
  status: drafted | asked | pending | offered | accepted | refused | noAnswer
        | confirmedEffective(confirmedOn, from, through, payment) }
type Projected = { kind: 'complete'; cents } | { kind: 'partial'; cents; missing } | { kind: 'unavailable'; missing }
```

- `Cents` is an integer. Dollars exist only in the formatter. Zero is a known amount.
- On an amount field, blank means not entered, "I don't know" means unknown and "No card" means not applicable. None of the three has a number.
- A `notApplicable` amount arises only for the card amount, as "No card". It is the one representation of having no card, so card funds have no separate no-card kind. `apply` rejects it on every other amount, and it is never read as zero. Card access that was not answered is unknown. With no card, access is not asked.
- A money snapshot holds the as-of date, an optional time, the cash amount and the card funds with their access. The time is printed and never used in arithmetic. Arithmetic uses the date and the paid marks for that day, which are recorded on each cost.
- A withdrawal holds its date, the cash received, the fee as an `Amount` and whether a snapshot already reflects it.
- An income expectation holds an amount, expected and usable dates, a method and whether it is confirmed. Any of them may be unknown. From the owner's decision of 2026-12-07 (ticket 64) it counts in the day figures from the day it can be used when its amount and day are known and it is paid in cash or by direct deposit into a counted bank account; any other pay is recorded, listed and not counted, and the screen says why.
- An action record holds the route and channel, the date started, the reported submission or request date or unknown, whether evidence is held, whether a verification request was reported and its date or unknown, the response and its date, issued, usable and access status, and one optional free-text note that prints only when selected and is never re-entered.
- `everyday` is the cost kind for food, transport and contact. It enters neither request template.
- The later installment of a timing request is the deferred amount and its date.
- The original minimum of a hardship request is the cost's own amount.
- `unknownTerms` is a list of ids from the fixed questions on the hardship worksheet, not free text.
- Each entry in a `Projected`'s `missing` list carries a reason: an amount or a date left out of the sum; card money left out because access is not confirmed; or a cost that is in the sum but that no pocket can be shown to pay. A fourth reason is a confirmed payment that is applied although its end date is unknown. The first two and the fourth print under "does not include", the fourth as the end date of the confirmed payment. The third prints under "payment method unresolved" and never under "does not include".
- Dates are local calendar dates with no time zone. `DateValue` is a date or unknown.
- The fixtures are exported as forecast inputs for every scenario in the PRD's tables, and as sessions for the scenarios that need no request. Tickets 16 and 18 add the sessions for the request scenarios. Both fixtures start on Tuesday 2026-12-01. The loaded Dana example is the original scenario from the post-withdrawal snapshot, with expected pay on Day 15 unconfirmed, no request and no withdrawal record, because its snapshot is taken after the withdrawal. The loaded Renee example is the original scenario with no request. The return snapshots split as cash $32 and card $38 for Dana's Day 7 end, cash $36 and card $38 for the mid-day case, and cash $45 with no card for Renee's Day 9 end. The Day 7 end split is the one sketch w3 shows. The start date, the mid-day split and Renee's "No card" are this spec's choices, not PRD figures. The Dana splits are the agreed $37 case with every cost through Day 7 paid from cash.
- An amount prints with a dollar sign, a comma for thousands, and cents only when they are not zero: `$33`, `$1,250`, `$731.19`. A negative prints as `−$37 short`. A result with no figure prints "no figure yet" with its reason. Ticket 03's text carries the full rules for `formatMoney` and for printing a plain amount, and ticket 14's the accepted and rejected inputs of `parseMoney`.

### Forecast rules

- The session stores facts, and `forecast` derives every occurrence and balance from them. Nothing is applied by mutating a schedule, so the order of events cannot apply a change twice or lose the original.
- Money enters only through a snapshot. No command adds income. Action records are not part of the forecast's input type, and an income expectation reaches it only as the payments it counts (`pay`: a known amount, on the day it can be used, into cash or a counted bank account; ticket 64, 2026-12-07), never into the usable total, so pending or approved aid and pay that is not counted cannot reach a balance.
- `forecast` takes a snapshot, the plan window, the costs, the withdrawals, the effective installments and the confirmed hardship terms as plain data, and `toForecastInput` builds that data from a session. Tickets 16, 18 and 26 own the rules that produce the last two and the return snapshot.
- Day 1 is the first snapshot's as-of date, and that date is the plan start. At first entry it is one field, not two, and the person can correct it until Day 1 locks. Open Points gives the reading for what locks it. The plan window is 14 days, or a fixed 21 days for delayed pay. Its start and end dates are stored and printed. A later snapshot has its own as-of date and never moves them.
- A 14 day plan is extended to 21 only when the person confirms it, after the added days are shown. Ticket 26 owns the rule and ticket 28 the step, with a case in `update-from-today`. A daily cost entered "through plan end" follows the extension. A daily cost with a fixed last day does not. Dana's food and bus costs are entered through plan end, so the PRD's 21 day row includes $70 of Day 15 to 21 essentials.
- There are three ledgers: cash, card and combined. Each day's balance in each ledger is a `Projected`.
- The usable total is cash plus card funds whose access is available.
- A cost is assigned to one pocket as a whole. To pay part from each pocket the person enters two costs, or two date ranges for a daily cost. The engine never splits or allocates.
- The money picture leads with the combined gap and first short day. Directly beneath it sits the earliest single-pocket shortfall, when a pocket runs short. When a cost is unresolved, a line reading "payment method unresolved" names it there too.
- A negative balance means unmet need. It is shown with a minus sign and the word "short", never as permission to overdraft.
- A withdrawal takes the cash received plus the fee from the card and adds the cash received to cash. Only the fee is lost. A withdrawal dated before the snapshot's as-of date is marked as already reflected and is not applied again. For one on the same day the person is asked.
- A cost dated after the plan end is listed as owed later and stays out of the end balance. A cost with no date is listed as unscheduled.
- Issued-benefit status is recorded on an action record and never offsets a food cost. The person may change the remaining food costs themselves, and that change moves the projection once.
- `formatMoney` takes a `Projected`, never a bare number, and one component, `ProjectedAmount`, prints it. A partial figure cannot appear without the line that names what is missing: "does not include" or "payment method unresolved".

How an unknown reaches each ledger:

| Condition | Cash ledger | Card ledger | Combined ledger |
| --- | --- | --- | --- |
| Cash unknown or not entered | No figure | Unaffected | No figure |
| No card | Unaffected | None | Equals cash |
| Card access unavailable | Unaffected | No figure | Cash only, complete |
| Card access unknown or not answered | Unaffected | No figure | Cash only, partial: does not include card money |
| Card amount unknown or not entered, with access available | Unaffected | No figure | No figure |
| Cost amount unknown or not entered | Partial from its date on, if the cost is paid from cash: does not include it | Partial from its date on, if the cost is paid from card: does not include it | Partial from its date on: does not include it |
| Cost date unknown | Partial for every day, if the cost is paid from cash | Partial for every day, if the cost is paid from card | Partial for every day. The cost is listed as unscheduled |
| Cost permits either pocket and is unassigned | Partial: does not include it | Partial: does not include it | Subtracts it and stays complete. Listed as unresolved until assigned |
| Cost needs a bank, or its route is unknown | Unaffected | Unaffected | Subtracts it. Partial: payment method unresolved |
| Cost assigned to card, or payable by card only, with no card, an unavailable card or unknown access | Unaffected | No figure, or none when there is no card | Subtracts it. Partial: payment method unresolved |
| Withdrawal with an unknown fee | Complete | Partial from that day: does not include the fee | Partial from that day: does not include the fee |
| Not applicable on any amount but the card amount | Reaches no ledger: `apply` rejects it | The same | The same |

The No card row comes first: with no card, access is not asked and has no effect. The two access rows come before the card amount row: when access is unavailable or unknown, the card amount does not change the result. The rows for a card amount that was not entered, access that was not answered, a card-assigned cost with no usable card, a withdrawal with an unknown fee and a misplaced not applicable were added in the spec review of 2026-11-30. The owner confirms them when the rows for tickets 04 and 05 are written.

### Requests

For both kinds of request, any status can follow any other, and the forecast follows the current status.

Timing request, the voluntary template (FR04a):

- `apply` accepts it only for a one-time `voluntaryHousehold` cost with a known amount and date. A daily cost is rejected. A court-ordered or uncertain cost is rejected and keeps its date and amount.
- There is one request per cost, in two installments: the original date and one later date the person enters. The installments total the original amount. The template changes timing, never the amount owed. The request can also move the whole payment, so that nothing stays on the original date and the full amount moves to the later one. `timing-request` has a row for a full move and a row for a split.
- Original, proposed and effective installments are separate. While a request is drafted or asked, the original terms stay in effect. A timing request has no separate pending status: pending means `asked`, with no answer recorded yet. Agreement in full makes the proposed installments effective. For agreement in part the person enters the agreed installments, which must also total the original.
- Refusal and no answer keep the original terms and all work, and offer food help.
- Effective installments replace the linked occurrence once. A later installment after the plan end is listed as owed later.
- The person chooses a recipient role, the amounts and the wording. No name or contact detail is asked for.

Hardship request, the card template (FR04b):

- `apply` accepts it only for a `currentCardMinimum` cost whose issuer is the original issuer. Old, dormant, collector, court-related or uncertain debts are rejected, keep their reported facts, and get official help links with no instruction to acknowledge or pay.
- There is one hardship request per session. It is reachable from Start with no other route completed, and the minimum is entered there.
- The typed answers are the proposed payment, the status, the confirmed payment with its from and through dates, any reported fee or catch-up amount, and the confirmation date. The call or message wording is editable, and the person may add an optional generic reason, so no personal history is typed. Everything else is printed questions.
- The eight statuses stay distinguishable: drafted, asked, pending, offered, accepted, confirmed-effective, refused and no answer. Open Points gives the meaning this spec uses for each. Only confirmed-effective changes the forecast, and only for matching occurrences. Matching means an occurrence of the request's own cost dated inside the confirmed from and through dates, or on or after the from date when the through date is unknown. A change that starts on Day 15 leaves a Day 9 occurrence unchanged.
- A later minimum inside the plan is a separate cost. When its amount is unknown, the unknown cost amount row under Forecast rules applies. A fee whose amount is unknown keeps the affected results partial too. A reported fee or catch-up amount is added once to its occurrence. The original charge is never applied in addition to the confirmed one.
- Nothing is inferred from the difference between two minimums: no interest, payoff, forgiveness or catch-up.
- The debt-owed note is fixed wording on screen and paper. Its text is written in ticket 19, as Content register says.
- Refused and no answer keep the original minimum and all work, and offer food help.
- A cost of kind `otherBill` opens neither template. It gets general questions, and official starting links once the owner names a source. A card minimum whose issuer is not the original issuer, or is unknown, does not open the hardship template either. It keeps its facts and gets the same official help links as a rejected debt. Ticket 19 owns both cases, with a `card-bill-journey` case for each.

### Session and updates

- All state lives in one in-memory session changed only through `apply`. A rejected command or an input error leaves every other part of the work as it was.
- Loading a fictional example sets the session and marks it FICTIONAL. Examples are plain loadable fixtures with no guided tour.
- Clear my work asks first and says what clearing cannot reach: printed copies, pages waiting in a printer queue, downloads and browser history. It clears only this app's session.
- Continue my work rebuilds a session from paper through `fromReturnValues`. It is the entry form with these differences. The day the balances were counted is its own field, because on a later sheet that day is not Day 1. The time is not typed. A one-time cost dated before the counted-on day is asked about as at an update. After the lines that first entry has, short sections take what first entry never asks: each request's status and terms with their paid marks, and any action summary the person chooses to copy. Its fields follow the return block line by line.
- A person returning on a later day types today's balances and today's day into that form, from the new-values column of their sheet, and enters the costs still unpaid, with any cost that a request names, paid or not. They do not type the printed balances first. A daily cost's range starts at its first unpaid day, which settles whether that day's cost is already paid. A one-time cost dated before the counted-on day is asked about as at an update. Typed unchanged, the printed values rebuild the printed forecast, which is the round trip AC8 asks for.
- Update from today is for a session that is already open, rebuilt or not. It takes a new snapshot that replaces the starting point. Each new snapshot asks for card access again, so an earlier answer is not carried forward after a freeze, closure or return request. The person marks which of today's costs are paid. Only unpaid occurrences from that day forward are applied. Paid occurrences drop, deferred obligations stay, and the plan end date holds.
- At an update, a past one-time cost that is not marked paid is asked about: paid, still owed or drop. Left unanswered it stays listed and the result is partial.
- Update from today offers checking the employer's pay method and usable date as a next action before expected pay.
- Sketch w3 draws Continue my work and Update from today as one screen. They stay two tickets, and merging them into that one screen stays the Dec 11 shrink.
- `paper-return` types each of its return states, Dana's Day 7 first, through Continue my work from the fixture's literal values, prints the sheet, and re-enters the printed block in a new browser context. It does not need Update from today.

### Action records

- The facts are independent: started, reported submitted, evidence held, verification requested, response, issued and usable. Changing one never changes another, and none changes a balance. A later verification request does not undo a reported submission.
- Opening an outside link creates no record and changes no status. A submission or hand-in can be reported with no receipt and with an unknown date.
- An action record also holds a card balance-return request or check, and asks the person to confirm card access again. A pending request, transfer or check that cannot be used adds no cash. Newly usable money enters only through a new snapshot.
- Detailed proof and interview notes stay on the paper worksheet. There is no per-document tracker.

### Content register

- Every route, request template and card example is a record with an id, version, owner, primary source, checked date, review status, applicability and tier, as `.agents/rules/authored-content.md` requires. The register is the list of all of them. The owner of every record in this build is the project owner.
- Ids are short lowercase words joined by hyphens. A version is a whole number that starts at 1 and rises with each change to a record's wording or source. The two maintained routes and the two card examples start as current guidance, and the national route starts as a directory entry. Every other record's starting status is set in the text of the ticket that adds it.
- The content is two maintained assistance routes (San Mateo County and Indiana), one entry-only national route, a food-now step, two request templates, one blank assistance worksheet and one card-return and banking guide with two program examples, JPY8 and Release Pay. The food-now step is Second Harvest's locator for San Mateo County and the USAGov emergency food starting point everywhere else. The official sources are the links in the PRD. The card guide's question for unknown terms has editable wording.
- Content is drafted from the PRD's text and from nothing else. A fact the PRD does not state for that place, such as a phone or fax number, an address, an opening hour or a deadline, is not written: the card names the channel and links to the official page that lists it. The owner confirms each record against its source and stamps the checked date. Until then a record carries the PRD's date, 2026-11-25.
- Fixed strings are written in the text of the ticket that adds them, and the owner reads them at that phase's gate: the route cards' text in tickets 07 and 08; the default request wording and the recipient roles in ticket 17; the debt-owed note, the generic reasons and the general questions for other bills in ticket 19; the card guide's questions in ticket 20; and the worksheet's rows in ticket 21.
- The location choices are San Mateo County, Indiana and Somewhere else. Somewhere else is entry-only and includes every other California county. No county inherits San Mateo's instructions, and Indiana carries no proof-return detail. Each of the three, Somewhere else included, offers the blank assistance worksheet before any field.
- Official URLs are created only in `content`. Card examples have no cents fields, so no fee from content can reach a calculation. A fee enters the forecast only as a typed withdrawal fee or a reported extra.
- Review status takes the five values in FR10: current guidance, directory entry, historical lead, unknown and conflict. A record that is a historical lead, unknown or in conflict shows its questions and its official source and no rate. No place or brand input selects a card example.
- The three JSON files in `docs/product/` are research ledgers. They are never imported and never shipped.
- Freshness uses the device date at view time and applies to every record. Day 30 after the checked date is current and day 31 is stale. A stale maintained route or card example shows the warning and the official source in place of its detailed steps or rates. A stale template, worksheet, guide question list or entry-only route keeps its text and adds the warning, because it carries no local step or rate. A stale record that is not withdrawn fails `check-content`, a script that reads the real date and runs before each deploy. It is separate from `pnpm check`, whose tests inject the date.
- A record also carries a withdrawn mark, which the owner sets by an edit and a redeploy. A withdrawn route is not offered on the route chooser. An action record that names it, whether typed in this session or re-entered from paper, is kept and shown with the withdrawal notice and the source index.
- A broken link cannot be detected without a request, so every outside link carries a permanent "Link not working?" line that points to the source index. When work is in memory, each outside link is preceded by one line offering to print or copy the work first. Ticket 23 adds that line, with a case in `week-sheet`, because it builds the first sheet that carries the return block.
- A banned-phrase test over the content module backs the wording rules: submitted is not accepted, opening a link is not filing, a deferral is not savings, a zero buffer is not safe, and a lower minimum is not forgiveness. The test also fails on an eligibility, approval or fee-waiver claim and on any instruction to acknowledge or pay a disputed debt.
- No field asks for a name, birth date, address, SSN, card number, case number, credential or upload. Every field has autocomplete and spellcheck turned off.

### Sheets and print

- A sheet is ordinary DOM on a preview screen, and the preview is what prints: letter paper, black on white, status in words and bracketed tags, no QR code and no PDF library.
- The sheets are the week sheet, filled or blank, the blank assistance worksheet, each route card, the food-now checklist, each request, and the card guide. All use one print layout.
- The week sheet's sections are: balances and plan dates; costs with the day-by-day table; the first gap and payment restrictions; requests; action summaries; the next official step with route scope and versions; the return block; and handwriting space. The person selects which of them print. Off unless selected: the card guide's balance-return questions, its banking questions, the application summary and notes. The return block can be left off a sheet meant for a helper.
- The requests section shows original, proposed and effective terms, and for a hardship request its confirmed payment and dates, its unknown terms and the debt-owed note.
- Worked branches on paper are a day-by-day table with a blank "actual" column, plus the original and proposed end figures for each request that has no answer yet.
- The application summary is the optional section of facts for an official application, labelled "money on hand, not income". It can hold cash on hand, card funds with their access and the day they were counted, and expected pay marked as not received. The person ticks which of them print. Cutting the section needs the owner's approval, because it is not on the PRD's cut list.
- The blank week sheet has the same sections and the same numbered return lines, empty: eight cost lines, one request block and a day table of 21 rows whose last seven are marked for a 21 day plan. It prints whole.

The return block is one boxed, numbered list titled "To continue on the website", with a blank column for new values. Its lines are in the order of the Continue my work form:

| Line | Values | On re-entry |
| --- | --- | --- |
| 1. Plan start, Day 1 | A date | Required |
| 2. Plan length | 14 or 21 days | Required |
| 3. Balances counted on | A day in the plan, and an optional time | Required. The time is not typed |
| 4. Cash | An amount or "I don't know" | Required |
| 5. Card | An amount, "I don't know" or "No card" | Required |
| 6. Card access | Available, unavailable or unknown | Required when there is a card |
| 7. Withdrawal not yet in these balances | Day, cash received, and fee or "I don't know" | Only when one is recorded |
| 8. Expected pay | Day, amount, usable day, method and whether it is confirmed, each of which may be unknown | Optional |
| 9 and on. One line for each cost still owed | Label; amount or "I don't know"; one day, a first and last day, "through plan end" or "no date"; can be paid by; paid from; kind; issuer for a card minimum | Required. A daily cost is one line whose range starts at its first unpaid day. A paid one-time cost has no line, unless a request names it: that cost keeps its line, and its paid state is typed once, in its request block |
| Then one block for each request | The cost's line number; the status; a timing request's proposed installments, and its agreed ones with a paid mark; a hardship request's proposed payment, confirmed payment with a paid mark, its from and through days and its confirmation date, reported fees and catch-up amounts, and the worksheet questions still unanswered | Required when the sheet has a request |
| Then action summaries | The facts of each action record the person chose to print | Optional |
| Last, source versions and the check line | Each content version the sheet used; the sheet's end figure and first short day, with the line that names what is missing when that figure is partial or absent | Not typed. The person compares them with what the site shows |

- The re-entry ceiling and its test both count field entries, meaning every value typed or chosen. The ceiling is 40, which is the count the table gives for Dana's agreed $37 sheet. Gate 2 records the real count. If it is higher, the cuts come in this order: expected pay, action summaries, then kind and issuer. Ticket 27's `paper-return` test fails above the ceiling.
- After Continue my work the rebuilt end figure and first short day are shown beside one fixed prompt to compare them with the sheet's check line. The prompt says both things: if the printed values were typed unchanged, a difference means a mistyped value, and if today's values were typed, the figures may differ. Ticket 27 adds the prompt, and ticket 23 the check line.
- `toReturnValues` and `fromReturnValues` round-trip: the forecast rebuilt from printed values equals the forecast that was printed, for every fixture scenario.
- Each page footer carries the site address, the sheet date, any content versions and the line "Self-prepared and user-reported". The sheet date is the device date when the preview opens, labelled as the print date.
- How the strip and the footer reach every printed page is an experiment in ticket 09. It is not one of the stack experiments, and if the default fails, ticket 09 uses the fallback and records it. The default is elements fixed to the page in the print stylesheet. The fallback is page blocks built by `sheets`, each with its own strip and footer. The automated check is a print-media assertion that both are present and that rows and sections carry the rule that keeps them whole. Whether they appear on every sheet of paper, with nothing split, is checked by the owner's hand print at each gate.
- After `window.print()` the app shows one neutral line and never claims that printing happened. A cancelled or failed print keeps the session. The copy-by-hand view shows the return block as large plain text, built from `toPlainText`. The plain text carries the same line for a partial figure. Every other sheet is copied from its preview, which stays on screen.

### Shared parts and accessibility

- A control is only ever rendered through a shared part. The parts are `MoneyField`, `DayPicker`, `DateField` for a typed date, `TextField`, `TextArea`, `StatusChoice` for one choice, `CheckList` for several, `ExternalLink`, `ProjectedAmount` and `SheetView`, with native buttons, links and dialogs. The optional time is a `TextField`.
- Each part is built by the first ticket whose screen uses it, and that screen's suite is its proof: `ExternalLink` in ticket 07, `SheetView` in 09, `ProjectedAmount` in 10, `MoneyField`, `DayPicker`, `DateField`, `TextField` and `StatusChoice` in 14, `TextArea` in 17, and `CheckList` in 19. A ticket that reaches a part before the ticket listed for it builds the part, and the listed ticket reuses it. Ticket 06 builds the base styles, the native controls, focus and title handling and the start screen.
- The base CSS is one column, fluid down to 320px, with a 2.75rem minimum control height, one focus outline and no animation.
- Accessibility lint runs in `pnpm check` from ticket 01. From ticket 06 on, every browser suite runs a shared accessibility fixture on each screen and state it visits, as the privacy guard does: axe with zero violations, no sideways scroll, every control at least 44 by 44 CSS pixels, and reflow at 200 percent, at 320px and at 1280px wide. Ticket 30 adds the keyboard-only journey of the three core paths and the table of screens by states that proves coverage.
- By hand at each gate: a keyboard-only pass of the core paths built so far, VoiceOver in Safari, a real phone and 200 percent zoom. In Safari and on the phone the owner also leaves the site, comes back with Back, and sees Start with nothing kept. Other screen readers are recorded as unverified.
- The start screen shows only entries that work in the current build, so a phase never ships a dead button.

### Privacy by construction

Three independent layers hold the privacy requirement: the structure of the app, a policy the browser enforces, and tests on the built files.

| Guarantee | Structure | Lint or build | Test |
| --- | --- | --- | --- |
| Nothing in URLs | One document. The app never writes an address: history entries carry a state object only | History and location writes are banned outside the shell, and the shell passes no address | After every step the URL is the origin alone, and `history.state` holds only the marker, a screen id and the page-load id |
| No persistence | One reducer and no storage code | Storage APIs, cookies, service workers, clipboard and downloads are banned | Zero storage writes. A reload shows the start screen |
| No request carries data | No server code. The policy sets `default-src 'none'`, `connect-src 'none'` and `form-action 'none'` | Static export. `fetch`, XHR, WebSocket, beacons and server actions are banned in source | Every request is a same-origin static GET, with no policy violation |
| No analytics, error reporting or AI | Nothing installed | The dependency allowlist test | The journey passes with every other host aborted |
| Outbound links leak nothing | Official URLs come only from `content`, which cannot see session types | One link component, `ExternalLink`, sets no-referrer and no-opener. A raw anchor to another origin and `window.open` are banned | An intercepted handoff has no Referer and the exact register URL, and no action record is created |

- The policy is a response header from the host: `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`. It needs no per-build hashes, because the build carries no inline script. The policy has no `img-src` allowance: ticket 02 found that the built page requests no image and no favicon, and the owner removed it on 2026-11-30.
- The static bans are a tripwire for plain use, not a proof. The owner settled this on 2026-11-30, after two adversarial reviews of ticket 02: a text scan cannot catch access that is built from string pieces or reached through an event or an element. That is left to the runtime guard and to diff review, and a reviewer treats a string-built property name under `src/` as a blocker.
- Each guarantee has one static mechanism. The bans in the table are Oxlint rules over `src/`, or a source-scan test where Oxlint cannot express one, and ticket 02's text carries the closed list of banned identifiers and the closed list of storage surfaces the guard reads. The rules do not apply to `e2e/` or `scripts/`, which must read storage and make requests to do their work. The same rules hold the import boundaries between `domain`, `content`, `sheets` and the UI. The dependency allowlist test is the one check for AI packages and is the suite named `no-model-sdk`. The name check is the one check for the working name. There is no separate source scan. Ticket 02 proves each rule with a planted violation.
- `privacy-guard` is the fixture every browser test runs under: other hosts are aborted, and requests, the URL, `history.state`, storage and the console are checked after each step. The seeded journey is a test in the `privacy-guard` suite. It types values no page would contain, such as the amounts 731.19 and 268.43 and the label `SEED-LABEL-KQ7`, and every amount and free-text value it types is a seed. It starts in ticket 02 with whatever can be typed, which at first is nothing, and grows with each ticket that adds a field, which adds a seed for it. `privacy-audit` in ticket 31 is that journey over every screen of the finished build, with model domains blocked for AC1.
- The proof is structural: every request is a same-origin static GET with no query string, and nothing is written to storage, or to `history.state` beyond the marker, the screen id and the page-load id. Seed matching is a second net. It looks for each seed as typed, as integer cents, percent-encoded and in base64.
- External links open a new tab with no referrer, no opener and no user data in the address, and opening one changes no status.
- There is no analytics of any kind, no error reporting and no model SDK, AI client or AI credential.
- A change to the allowlist test, the privacy lint rules, the privacy guard's checks or the policy is always a tier 3 ticket. Adding a seed or a step to the seeded journey is not such a change.
- Ticket 02 first tries keeping `vercel.json` in `public/`, which a static export copies into `out/` on every build. If that works there is no `seal-export` script, and `CONTEXT.md` and `docs/stack.md` are corrected in that ticket. If it does not, `seal-export` writes the file after each build.

### Name and configuration

- `app.config.ts` holds `name` and `siteUrl`. Titles, headers, sheet headers and authored text read them. Ticket 01 creates the file with `siteUrl` set to a placeholder that cannot resolve. Ticket 02 sets the real address once the owner has named the project.
- A check fails if the name string appears in any tracked file other than `app.config.ts`, files under `docs/` and `.scratch/`, and root Markdown files. The package name is `nc-capstone`.
- The build writes the short commit hash into a `build-commit` meta tag in the document, so a person or a command can tell which commit an address serves. Ticket 01 adds it.
- The owner picks the neutral deploy project name before ticket 02. Printed sheets carry the site address, and paper outlives a rename.

### Build, check and deploy

- Ticket 01 writes the scaffold by hand, because the folder is not empty and a generator may refuse it or write its own instruction files.
- Setup that needs the network happens outside `pnpm check`: the frozen install and the Playwright browser download in ticket 01. Before ticket 02 the owner signs the Vercel command-line tool in on this machine, and creates and names the project. An agent never handles the account's credentials.
- Lint, format, type-check and test tools include only `src/`, `e2e/`, `scripts/` and the root config files, so no local folder outside them is ever read.
- File names are lowercase with hyphens. Unit tests sit beside the code as `*.test.ts` and run by an explicit glob over `src/` and `scripts/`.
- `pnpm check` is the single check command: lint, a format check, types, unit tests, the export, a first-load size assertion and the browser suites run against the export. It never touches the network. The size assertion adds up the gzip size of the document and of every script and stylesheet it references, and fails above 210 KB (raised by the owner on 2026-12-05: from 200 KB to 205 KB for ticket 48, then to 210 KB after ticket 52, then to 215 KB and to 220 KB during ticket 55 on the owner's standing word). Ticket 01 records the framework's baseline. On an overrun the owner decides what is cut.
- The header file is `vercel.json` with the policy. Privacy by construction says how it reaches `out/`. `serve-out` serves `out/` as static files with the headers from that file for the browser tests. The policy is never tested against `next dev`.
- Deploying is one script, run only on the owner's word. It refuses a dirty tree, checks that the build commit in `out/` is HEAD and that the header file carries the policy, runs `check-content`, uploads with `vercel deploy ./out --prod --project <name>`, and then runs `pnpm check:deployed` against that hash. If the last step fails, the script says so and names the last hash that passed, which it keeps in a log under the ignored `artifacts/` folder. Redeploying that commit is the rollback. Nothing deploys on push. Only the production address is public.
- `pnpm check:deployed` reads the live site. It checks that the production address returns the policy on the document and on assets, sets no cookie and serves the expected build commit. It also requests a path that does not exist, so the 404 document is covered. It and the deploy script are scripts under `scripts/`.
- The owner turns the Vercel toolbar off in the project's settings before the first deploy. Web Analytics and Speed Insights stay off. The account's data preference about AI training on deployed content is the owner's setting.
- The public demonstration carries a visible line, "demonstration build, fictional examples, not yet reviewed for public use", and a no-index tag. Both are on the page that ticket 02 deploys, so the address is never public without them.
- At each gate `pnpm check` also runs in a clean clone of the gate commit, which holds tracked files only, after a frozen install, so a check cannot lean on a local file. The clone is a temporary copy for that run and is never a place of work. The Node version is pinned in `package.json`.
- Tickets are built one at a time in one checkout on `integrate/first-build`, with no worktrees and no ticket branches. Push, merge to `main`, deploy, a new dependency, any third-party runtime origin, removing a worktree or branch, and sending repository text to another vendor's command line need the owner's word in the current conversation. That list is the project's standing rule in `.agents/LOCAL-RULES.md`, so it also names actions this build does not plan, such as removing a worktree.
- Where the cross-cutting pieces are built: the name check, the build commit, the size assertion, `serve-out` and the document's `translate` mark, which the smoke test asserts, in ticket 01; the dependency allowlist test, the lint bans, the privacy guard, the reload check, the header file and its serving by `serve-out`, the static `404.html`, the demonstration line and the no-index tag, the deploy script and `check:deployed`, which also looks for that line and tag, in ticket 02; the in-memory holder for a screen's subject, the shared accessibility fixture, the error boundary with its screen, and About and limits, in ticket 06; the register, `check-content` and its call from the deploy script, the banned-phrase test and the older-browser notice in ticket 07; the session store, Clear my work, the leave rules, the leave-page prompt and the test that an error keeps the session in ticket 10; the performance lab run in ticket 12, repeated in ticket 34; withdrawal and expected pay entry in ticket 14; the application summary, the print-or-copy line ahead of outside links and the return values on the error screen in ticket 23.

## Alternatives Considered

| Decision | Chosen | Rejected, and why |
| --- | --- | --- |
| Framework | React and TypeScript on Vite+, with no framework router | Next.js, which the PRD names. On the Pages Router it needed a list of banned features, a build flag due to change at the next major version, and two tickets proving that it emits no inline script and leaves Back alone. The owner chose to drop it on 2026-11-30 |
| Screens | One document, screens switched in memory | Several static routes joined by links: moving between routes uses `fetch`, which the policy blocks, and a failed fetch falls back to a full page load that would wipe the person's work |
| Navigation | App-owned history entries with a state object and no address | A fragment naming the screen, which the first decision record fixed: nothing read it, and it made screen ids public. A router library, which this one document does not need |
| Policy delivery | A response header with `script-src 'self'` | A `<meta>` policy cannot carry `frame-ancestors`. Per-build script hashes are not needed on this router and would add a build step that can drift |
| Hosting | Vercel, by uploading `out/` to one production address | Deploy on push: a preview address changes on every deploy and sits behind a login, which breaks the header check and the address printed on paper. GitHub Pages: no response headers, and its path ties the address to the repository name. Cloudflare Pages with a `_headers` file is the named fallback |
| Styling | Plain CSS Modules | Inline styles and CSS-in-JS are ruled out by `style-src 'self'`. Print needs hand-written `@media print` |
| Unit runner | Vitest, which Vite+ bundles | The Node test runner needs no dependency, but Vite+ already ships Vitest and runs it with the same config as the build |
| Package manager | pnpm | npm does not fail an install on a dependency build script that nobody has reviewed |
| Component tests | None. Browser tests on the export | A jsdom seam cannot show the policy, storage, print or real requests, and would be a third seam and another dependency |
| Persistence | Memory only, with paper as the return path | Browser storage, file export and import, and saved accounts are after-capstone conveniences in the PRD and would break FR07. State in the URL or a QR code would put entered data in an address, and FR09 forbids requiring a QR code |
| Money type | Integer cents with explicit unknown, not entered and not applicable | A float or a nullable number lets unknown be read as zero |
| Applying changes | Store facts and derive occurrences | Mutating a stored schedule when an answer arrives makes the result depend on event order and can apply a change twice |
| Paying a cost | One pocket per cost, set by the person | Automatic allocation across pockets would hide an unresolved payment method |
| Headline figure | Combined first, earliest pocket shortfall beneath | Pocket-first hides the whole need. Combined alone hides the earlier pocket problem |
| Request scope | One timing request per cost in two installments, one hardship request per session | More installments or requests cover no further fixture or status and would not fit the build window |
| Locations | San Mateo County, Indiana and Somewhere else | A state and county picker implies coverage the content does not have, and a California choice would lend San Mateo's instructions to other counties |
| Content source | Authored records in the content package | Importing the research ledgers in `docs/product/`, which hold historical leads and conflicts that were never reviewed for use |
| Broken links | A permanent "Link not working?" line | Checking a link from the page needs a request, which the policy forbids. A link check run from the owner's machine beside `check-content` was raised in review and not adopted for this build: ticket 32 checks every link by hand, and a script that requests official sites would add a network step to every deploy |
| Freshness clock | The device date at view time | A build date would freeze the 30 day rule at the last deploy. Using the later of the device date and the build date was raised in review and not adopted for this build: it adds a second date input to every content function, and a wrong device clock stays an accepted risk |
| Printing | The DOM preview and the browser's print | A PDF library adds a dependency and a second rendering of the same facts |
| Machine translation | The whole document is marked `translate="no"` | Marking only the elements that show entered values keeps guidance translatable, but one missed field leaks, and translating text the framework manages is a known cause of render errors, which here would risk the session |
| Where checks run | On the development machine, and in a clean clone at each gate | A hosted CI service was not set up for a three-week build with one checkout, and the clean clone covers what it would catch |
| Plan shape | One plan of record, three gated phases, tickets in order | Working straight from the PRD's weeks with ad hoc tasks drops the tickets, tiers and gates that make agent work checkable. Parallel workers in separate worktrees are ruled out because the agent toolkit is local and a worktree would not contain it |

## Risks and Limits

| Risk or limit | Mitigation, or accepted with reason |
| --- | --- |
| A reload or closed tab loses all work | Accepted: it is the privacy design. The start screen warns before entry, the leave-page prompt is set, paper is offered early, and the return block rebuilds the forecast |
| A phone discards the background tab while the person is on an official site | The leave-page prompt does not cover it, and some phone browsers never show that prompt. The offer to print or copy first sits ahead of every outside link from ticket 23 on, and the real-phone pass at each gate includes time spent on the official site |
| Wrong arithmetic would mislead someone who is short of money | The Dana and Renee tables and AC3, AC5, AC7 and AC11 are test oracles that are never edited to fit the code. Engine tickets get an independent review. A partial figure cannot print without its label |
| A partial figure read as complete | `formatMoney` takes only a `Projected`, and one component prints it with the line that names what is missing |
| Entered data leaving the page | Three layers: no storage or network code, the response-header policy, and the privacy guard with its seeded journey on the built files |
| Script injection through typed text | Typed text is rendered only as text through the framework's escaping, and the policy allows scripts from the site's own origin only, with no inline script |
| Framing and link abuse | `frame-ancestors 'none'`, and one link component that sets no-opener and no-referrer |
| A shared computer or printer exposes work | Accepted. Memory is not a vault. Leaving the document ends the session, Clear my work says what it cannot reach, fields set autocomplete and spellcheck off, and nothing is stored. Browser session restore on a shared machine cannot be verified |
| A browser feature reads the page: translation, a reading mode or a spelling service | The document is marked not to translate and fields turn spellcheck off. What a browser or an extension does beyond that cannot be verified |
| A defect in the field is not seen by the owner | Accepted, because there is no error reporting by design. An unexpected error keeps the session and offers the return values |
| Free text can receive identifying details | Accepted, as the PRD notes. Nothing typed is stored or sent, and notes print only when selected |
| The stack changed on the day before the build, and Vite+ is new | Ticket 01's first job is a build that passes the policy. If Vite+ itself is the problem, plain Vite with Vitest is the fallback, on the owner's word |
| The four stack experiments are unproven | Tickets 01 and 02 run them on the first build day. Stack says which failures stop a ticket |
| The host does not serve the headers | Ticket 02 reads them back. The fallback is Cloudflare Pages with a `_headers` file |
| Host logs record each request's path, query string, user agent and IP address | Accepted as ordinary hosting data. The app is one document, so logs show `/` and asset paths only |
| The free plan's terms allow deployed content to be used for AI model training unless the account opts out | The setting is the owner's. The deployed content is public static text with fictional examples only |
| Content checked on 2026-11-25 is current through 2026-12-25 and stale from 2026-12-26 | Ticket 32 re-reads every source on Dec 9. Tests inject the date, so the stale path is shown and the demonstration stays current. After that the 30 day rule replaces steps with a warning. There is no live monitoring |
| An official link breaks after release | It cannot be detected without a request. Every link carries the "Link not working?" line and the source index |
| The device date is wrong | Accepted. There is no network clock by design, so freshness can be misjudged on that device |
| A browser older than the supported list cannot run the app | Accepted. It shows what `index.html` holds on its own: the name and a notice that carries the two national official links |
| Firefox is on the supported list and is never run | Recorded as unverified. No test or hand pass in this build uses it |
| Agents cannot evidence real printing, and a layout may fail on real paper | Print-media assertions with a stubbed print call, a PDF artifact, the copy-by-hand view, and one real print dialog pass by the owner at each gate. Physical paper is recorded as unverified if no printer is available |
| Re-entry from paper takes too many fields | One input model end to end, the round-trip test from ticket 05 on, and a ceiling on field entries that the owner sets at Gate 2 |
| A mistyped value on re-entry changes the forecast with no sign | The sheet prints a check line with its end figure and first short day, and after re-entry the site shows the rebuilt figures beside a prompt to compare them. That shows a mistyped value only when the printed values are typed unchanged. With today's values typed, a mistyped value is an accepted risk |
| Entry, requests, sheet and re-entry drift apart | The contracts are frozen at the end of phase 1, ticket 03 proves the Day 7 and Day 9 return figures, and each gate's drift report compares spec, tickets and code |
| A contract frozen before its screens exist proves wrong | An addition needs no stop. A rename, a removal or a change of meaning stops the ticket, which asks the owner. The round trip runs in ticket 05, inside phase 1 and before the freeze, and ticket 23 extends it before any re-entry screen is built |
| The first load grows past its budget | No library beyond the three runtime dependencies, no images and no fonts. `pnpm check` asserts the size on every run, and the lab run measures at Gate 1 and Gate 3. Lazy loading is not available, because nothing may be requested after the first load, so on an overrun the owner decides what is cut |
| Accessibility is checked with one screen reader | VoiceOver in Safari by hand at each gate. Other screen readers are recorded as unverified. WebKit automation is best-effort, so Safari relies on the hand pass |
| The three-week window | The dated checkpoints shrink named tickets before they are claimed, and a never-cut list protects privacy, the figures, direct help, paper return and the gates. See Further Notes |
| The owner is unavailable on a gate day | Each gate needs the owner for the deploy, the hand passes, source confirmation and sign-off. A run stops at a tier 3 ticket, an owner-only ticket, a new dependency, a dependency build script, a failed experiment that needs the owner, a first-load overrun, a change to a frozen contract, and wherever this spec or a rule file says to stop and ask the owner. An open point never stops a run, because each has a reading. A missed gate day is a lost day under the schedule rule |
| Supply chain | Three runtime dependencies behind an allowlist test, a frozen lockfile, and installs that fail on an unreviewed build script |
| Something private reaches the public repository | Ignore rules, a `git ls-files` check before any push, and no force-add of an ignored path |
| Wording and sources are not reviewed for public use | The demonstration notice and no-index tag. The PRD requires that review before real use |
| The hosting project is deleted and someone else claims the address printed on old sheets | The owner keeps the project alive after the deadline, and the README says it must not be deleted while sheets may exist |
| Usefulness with intended users is untested | Accepted for this build. The PRD proposes a trial after it |

Scale limits: one person, one browser tab, one plan window of at most 21 days. There is one hardship request per session and one timing request per cost. Maintained content covers two places and two card programs, and adding a place means new sourced content, not new code. Every place and program ships to every visitor in the first load, so the 200 KB budget is also the ceiling on maintained content. Each cost adds a line to the return block, so a long cost list means long re-entry. The demonstration runs on a free hosting plan.

## Testing Decisions

A good test here checks behaviour a person or a caller can observe, at one of two seams. It does not reach into implementation details, and its expected values are literals copied from the PRD's tables. An expected value is never edited to match the code: a failing expectation is a defect or a question for the owner.

- Seam A is the package entry points under Vitest: `forecast`, `toForecastInput`, `apply`, `parseMoney`, `formatMoney`, the return-values pair, the content functions and the sheet functions.
- Seam B is the sealed export, meaning `out/` after the build with its header file, served as static files and driven in a real browser by role and label. The one exception is the withdrawn case of `stale-and-withdrawn`, which runs on the test-register export that Open Points describes.
- There is no jsdom seam and there are no component tests.
- Nothing is built yet, so there is no prior art. Tickets 01 to 03 set the pattern for both seams.

Unit suites at seam A: `forecast-fixtures`, `payment-methods`, `card-access`, `route-content`, `amount-input`, `timing-request`, `hardship`, `card-evidence`, `action-record`, `return-values`, `return-update` and `content-status`, plus the guard tests: the dependency allowlist, which is the suite `no-model-sdk`, the name check and the banned phrases.

Browser suites at seam B: `privacy-guard`, `start`, `food-entry-only`, `food-maintained`, `blank-print`, `fictional-example`, `guest-paths`, `enter-balances`, `enter-costs`, `timing-journey`, `card-bill-journey`, `card-guide`, `assistance-worksheet`, `record-what-happened`, `week-sheet`, `money-journey`, `paper-return`, `update-from-today`, `stale-and-withdrawn`, `accessibility` and `privacy-audit`.

- The privacy guard from ticket 02 applies to every later browser test: other hosts are aborted, and requests, the URL, `history.state`, storage and the console are checked. The shared accessibility fixture applies the same way from ticket 06.
- Print is tested under print media with a stubbed print call, and each sheet is also written to a PDF artifact.
- Evidence files such as PDFs, screenshots and reports are written to `artifacts/`, which git ignores.
- Dates are injected. Content functions take `today`, and browser tests fix the clock.
- The main Dana table starts from the post-withdrawal snapshot, $140 cash and $38 card. The withdrawal itself and the Day 5 cash shortfall are tested separately from the pre-withdrawal snapshot, $40 cash and $140 card.
- Paper return is tested in a new browser context from the printed return values alone.
- Two more unit tests guard the model, both in `forecast-fixtures`. Day numbers map to dates correctly across a month end, a year end and a clock change. Commands that record separate facts, such as adding costs and a withdrawal, give the same forecast in any order.
- Each ticket at tier 2 or above carries a table of inputs and expected outcomes, and every row has a test that ran and passed before the ticket is done.
- Verification tiers: tier 1 means the ticket's named check passes. Tier 2 adds one independent review of the diff. Tier 3 adds an adversarial review by several reviewers and the owner's sign-off.
- Only a person can do these: put sheets through a real print dialog, cancel once, and re-enter from that paper in a fresh browser; the keyboard-only, VoiceOver, real phone and zoom passes; and confirming each official source.

Acceptance evidence, by check:

| AC | Evidence | Owning tickets and gate | Cannot be verified in this build |
| --- | --- | --- | --- |
| 1 | The seeded journey with every other host aborted and model domains blocked (`privacy-guard`, then `privacy-audit`), and the dependency allowlist test (`no-model-sdk`) | 02, 31; Gate 3 | Browser extensions; browser features that read the page |
| 2 | Browser tests of routes and handoff (`food-entry-only`, `food-maintained`), including that a link opened from loaded work leaves the session intact (`guest-paths`); the register test (`route-content`); the owner's source confirmation | 07, 08, 12 at Gate 1; sources re-checked by 32 at Gate 3 | Whether official services work without a phone or account; a phone discarding the background tab during a handoff |
| 3 | Unit tests on both fixtures and the withdrawal (`forecast-fixtures`, `payment-methods`, `card-access`); a loaded example on screen (`fictional-example`) | 03, 04, 05, 10 at Gate 1; Dana rebuilt from typed input by 15 at Gate 2 (`enter-costs`) | None |
| 4 | Unit tests of the four outcomes and the guard rejections (`timing-request`); a wording test, which is the banned-phrase test over the request wording; a journey reaching food and hardship help with no family step (`timing-journey`, `card-bill-journey`) | 16, 17, 19; Gate 2 | Reader comprehension |
| 5 | Unit tests of Renee, the eight statuses, a Day 15 start leaving Day 9 unchanged, a reported fee added once, an unknown fee and an unknown later minimum staying partial, and the hardship guard rejections (`hardship`); the `payment-methods` test of a bank-required or unknown route staying unresolved with positive totals; the Renee journey (`card-bill-journey`) | 18, 19, 04; Gate 2 | Real issuer terms |
| 6 | Unit tests that action records are not forecast input, that each fact set alone leaves the others unchanged, that a submission is reported with no receipt and an unknown date, and that a verification request does not undo a reported submission (`action-record`); a changed future food cost moves the projection once (`enter-costs`); an opened portal marks nothing submitted (`record-what-happened`) | 15, 22; Gate 2 | None |
| 7 | Unit tests of the Day 7 return and the mid-day case (`return-update`), and the same two cases in the browser (`update-from-today`) | 26, 28; Gate 3 | None |
| 8 | The round-trip unit test (`return-values`); sheet tests (`blank-print`, `week-sheet`); fresh-context re-entry for confirmed and pending cases (`paper-return`); the hand print check | 05, 09, 23, 27; Gate 3 | Printing on library equipment |
| 9 | The seeded journey (`privacy-guard`, then `privacy-audit`); the reload check (`privacy-guard`); the clear check (`fictional-example`) | 02, 10, 31; Gate 3 | Host logs beyond a manual look; browser session restore on shared machines |
| 10 | The freshness unit test with an injected date (`content-status`); `card-evidence` and `content-status` unit tests that a conflict or historical record shows no rate and that no place or brand input selects an example; recovery and accessibility browser tests (`blank-print` and `week-sheet` for a cancelled print, `stale-and-withdrawn`, `accessibility`); the VoiceOver and paper pass | 09, 20, 23, 29, 30; Gate 3 | Link rot after release; other screen readers; Firefox |
| 11 | The card-access unit test (`card-access`); the $0 and $50 sequence in the browser (`record-what-happened`); the card guide sheet test (`card-guide`); the owner's source check of both card examples, recorded in ticket 25 | 05, 20, 22 at Gate 2; the access flag on re-entry by 27 at Gate 3 (`paper-return`) | Whether a person's card matches |
| 12 | Start to worksheet with zero typing, from the entry-only route as well, and the worksheet sheet test (`assistance-worksheet`); the Indiana rule in the register test (`route-content`); a paper walkthrough of the missing-proof, no-phone case | 08, 21, 22; Gate 2 | Agency acceptance; a real phone-free process |

A gate ticket holds the part-rows this table places at its gate as well as the checks its Exit names. Ticket 25 also records AC3 from typed input and the Gate 2 part of AC11.

Anything left unverified at Gate 3 is repeated in the README's limits.

## Phases

1. First showing. Build the money engine with every fixture figure proved in tests, and put the start screen, direct food-assistance routes, the national entry link, a loadable fictional example with its money picture and the blank printout on the deployed static site with the privacy guard on. Exit: by Wednesday Dec 2 `pnpm check` passes on `integrate/first-build`, including unit suites `forecast-fixtures`, `payment-methods`, `card-access` and `return-values` and e2e suites `guest-paths` and `privacy-guard` run against the built site; the demo URL serves that commit; ticket 13 holds an evidence row for the engine figures of acceptance check 3 and the routes and handoff of acceptance check 2; and the owner has walked the demo URL and printed the blank week sheet from it.
2. MVP. Add money and cost entry and the filled week sheet with its return values. Exit: by Friday Dec 4 `pnpm check` passes, including e2e suites `enter-balances`, `enter-costs` and `week-sheet`, with `enter-costs` rebuilding Dana from typed input and `week-sheet` ending on a filled preview; the demo URL serves that commit; ticket 25 holds an evidence row for acceptance check 3 from typed input; and the owner has printed one filled week sheet.
3. Requests, paper return and verification. Add the timing request, the card hardship record, the card guide, the assistance worksheet, action records, paper re-entry, updates from today and content status handling, then verify accessibility, privacy, no-AI operation, links, print recovery and both fixtures. Exit: by Thursday Dec 10 unit suites `timing-request` and `hardship` and e2e suites `money-journey`, `paper-return`, `stale-and-withdrawn`, `accessibility` and `privacy-audit` pass; ticket 35 holds an evidence row for each of the 12 acceptance checks, with anything unverified repeated in the README limits; and the owner has completed a keyboard-only and screen-reader pass of the three core paths, confirmed each official source, and signed off.

## Out of Scope

- Accounts, sign-in, saved work, file export or import, and anything stored on a device or a server.
- Any AI or model call, and any analytics, error reporting or session replay.
- Expected-income scenarios, food-benefit calculations and automatic food offsets.
- Bank linking, a bank ledger, a return-transfer engine, account opening, card closure and payments.
- Full hardship flows for utilities, mortgages, auto loans and student loans. Other bills get general questions, and official starting links once the owner names a source.
- APR, payoff, forgiveness and catch-up calculations.
- Eligibility decisions, a deadline calculator, automatic status changes, a per-document tracker, a proof-entry form, uploads and OCR.
- Filing, signing or submitting anything on a person's behalf, and autofill of official sites.
- A national database of fees, eligibility rules or bank accounts, and maintained guides beyond San Mateo County and Indiana.
- Participating organizations, referrals and a staff view.
- Live monitoring of sources and instant remote withdrawal of a route.
- Languages other than English, a dark theme, animation, a guided tour and decoration beyond the shared parts.
- Offline use of the website. Printed sheets work away from it.
- A participant trial inside the build window, and testing with screen readers other than VoiceOver.

## Further Notes

### Schedule and gates

The deadline is Friday 2026-12-11. Tickets are numbered 01 to 35 and live in `.scratch/first-build/issues/`. The gate tickets are 13, 25 and 35.

| Date | Stage | Tickets, in order | Gate |
| --- | --- | --- | --- |
| Mon Nov 30 | Plan | This spec, its review, the tickets | Plan gate |
| Tue Dec 1 | Phase 1 | 01, 02, 03, 04, 06 | Demonstration address live |
| Wed Dec 2 | Phase 1 | 05, 07, 09, 10, 08, then 13. If time is left, 14 | Gate 1, the first showing |
| Thu Dec 3 | Phase 2 | 14, 15 | |
| Fri Dec 4 | Phase 2 | 23, then 25; phase 3 outlines filled in | Gate 2, the MVP |
| Sat Dec 5 | Phase 3 | 11, 16, 18, 17 | |
| Sun Dec 6 | Phase 3 | 19, 22, 20, 21 | |
| Mon Dec 7 | Phase 3 | 26, 27, 28 | |
| Tue Dec 8 | Phase 3 | 29, 30, 24 | Feature freeze, 6 pm |
| Wed Dec 9 | Verify | 31, 32, 33 | |
| Thu Dec 10 | Verify | Defect fixes, 34, then 35; merge to `main` and the tag on the owner's word | Gate 3 |
| Fri Dec 11 | Float | `pnpm check:deployed` on the demonstration address | Deadline |

Gates 1 and 2 run in this order: the project checks; one review of the phase's diff; the deploy script on the resulting commit, which the owner authorizes; the owner's walk through the built flow from the demonstration address; and the owner's sign-off. Gate 3 adds the same checks in a clean clone, the tier 3 review, the hand passes and a drift report, and ends with the merge to `main` and the push on the owner's word. The drift report is written by an agent, kept as a local file beside this spec, and its result is recorded in the gate ticket.

The plan gate is this spec reviewed and the tickets written. The rendered review is the owner's walk at Gate 1. After the feature freeze only tickets 31 to 35 and fixes for a failing acceptance check land.

The owner would like the MVP's screens on Wednesday if the day allows. Ticket 14 is therefore next in line on Dec 2 once ticket 13's checks pass, and ticket 15 after it. Neither is promised for that day.

### Planned tickets

Phase 1 and phase 2 tickets are written in full. The phase 3 tickets start as `needs-info` outlines that already carry the input and outcome rows the PRD fixes, and are filled in, in place, at the gate before their phase. An outline cannot be claimed before then, whatever its After column says. Tickets only the owner can do or start are 11, 32 and the three gates. They are marked `ready-for-human` when made ready, so an unattended run never claims them. The ticket files are the authority for each ticket's title, After list, tier and named check. The table that stood here was removed when they were written. A ticket's number and tier do not change without the owner's word.

A ticket's state is the Status line in its file. `needs-info` marks an outline that cannot be built yet, `ready-for-agent` a ticket an agent may claim, and `ready-for-human` one that waits for the owner. An agent claims a ticket by setting that line to claimed before it changes code. A built ticket is `done`. Of a ticket, filled in means that its outline has been written out in full, and completed means built.

Phase 1 is tickets 01 to 10 and 13. Phase 2 is 14, 15, 23 and 25. Phase 3 is every other ticket. Ticket 12's guest-path journey, `guest-paths`, is built in ticket 13, and ticket 12 becomes the experience review in phase 3. Ticket 23 first builds the sheet for balances and costs, and tickets 17, 19, 20 and 22 each add their own section to it.

Ticket 01 builds the page and the check command. Ticket 02 adds the policy, the bans, the privacy guard and the first deploy. Ticket 06 builds the shell, with history, the in-memory holder, the base styles, the native controls, focus and title handling and the start screen. Ticket 10 adds the session store, the UI's holder of the session that ticket 03 defines.

Ticket 11 writes the project's verification skill at `.agents/skills/verify-app/`. A skill is a file of instructions that an agent follows. This one records how an agent launches the sealed export, drives it and saves evidence to the ignored `artifacts/` folder. The owner starts it. Once ticket 11 is done, the agents that build and review the remaining tickets use the skill to look at the running site, and Gates 2 and 3 use it for evidence, which is why ticket 25 lists ticket 11. Its named check, the skill's own proof run, is one pass through those instructions against the phase 1 build that ends with saved evidence.

The critical path is 01, 03, 04, 10, 12, 13, 14, 15, 17 and 19, 23, 24, 25, 26, 27, 30, 34, 35. The steps from 13 to 14 and from 25 to 26 are the gates, not After edges. Tickets 02, 06 and 09 also gate ticket 10, and ticket 05 gates ticket 14. The path is the single input model end to end: the contract in 03, with its round trip in 05, the entry form in 14 and 15, the return block in 23 and re-entry in 27. Re-entry uses the entry form, with the differences listed under Session and updates. Ticket 05 carries the round-trip test for plan inputs inside phase 1, and ticket 23 extends it to statuses before any re-entry screen exists.

### Scope control

Built in from the start, as the PRD's first cuts: no decoration beyond the shared parts, and fictional examples are plain loadable fixtures.

A cut only saves time before its ticket is claimed. These are the cuts, each decided at the end of the named day.

| End of | If not done | Shrink before claiming |
| --- | --- | --- |
| Tue Dec 1 | 02 or 04 | 08: Indiana becomes verified portal and printable-form links labelled entry-only. 10: load Dana only |
| Wed Dec 2 | 10 | The showing uses the food routes and the blank sheet, and ticket 10 moves to Thursday |
| Thu Dec 3 | 15 | 23: balances, costs, the first gap and the return block only, with no application summary |
| Sun Dec 6 | 19 or 22 | 20: the two program examples become static authored blocks. 22: one compact form |
| Mon Dec 7 | 27 | Merge 27 and 28 into one screen, as sketch w3 shows. 29: its rules and one visible state each. 30: blockers on the three core paths, the rest listed as limits |
| Wed Dec 9 | 31 to 33 | 33: run steps, checks, address, limits. Anything unevidenced is written as unverified in 35 and the README |

A folded or merged ticket is set to `resolved`, with a comment naming the ticket that took its work, so the tickets after it are released.

Never cut: 02 and 31 (privacy), 03 to 05 (the figures), 07 (entry-only coverage for every other place, and direct help), 09 (the blank sheet), 14, 15 and 23 (the MVP), 34, and the gates. After the MVP the order of value is paper return (26, 27), the two requests (16 to 19), then the rest.
