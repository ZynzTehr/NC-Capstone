# 43: Guided start for "Work on my money"

**What to build:** A short interview that opens when the person presses "Work on my money" on Start, so a money picture can be built without the Enter form. It is one question group to a screen, with large selectable boxes, a line that reads "Step N of 6", and Back and Next on every step. Step 1 is a polite welcome with a way to skip the whole thing. Step 2 asks what the person has (release card, cash, bank account) and how long the plan is. A release card also shows a plain note: fees depend on the card's own terms, ask the card company how to get the balance out and what that costs, and add a fee as a cost if one is known. Step 3 asks about everyday costs (food, transport, phone, rent or housing, another bill). Step 4 asks about payments owed (child support, a collection payment, a credit card bill). Step 5, "Income", asks about money the person expects to receive (pay from a job, Social Security or disability, unemployment, other income), with when, how much and how it will be paid. Step 6 lists what will be filled in and ends with "See my money picture". That button creates the session through exactly the commands Enter's "Review my money picture" sends, and opens the calendar. Enter stays, for checking and changing later through "Change my money and costs" and "Update from today". The guided start puts nothing in a URL, a history state, storage, a log or a request.

A second part sits on the calendar. Expected income is still not counted in any figure. When a day runs short and the person's expected income, if it arrived, would carry the money back to zero or above for every drawn day from the day it can be used, that one day gets a separate green ring and a key entry, "Back on track if my income arrives", and the day panel gets one line, "If my income arrives: $43". It is a what-if beside the figures and never in them. No figure, day or date is worked out differently, and Dana's and Renee's tables are unchanged.

The coordinator's decisions are listed under "Coordinator's decisions" for the owner's read. The owner reads the Strings at Gate 3 (ticket 35); building does not wait for that read.

**Blocked by:** 10, 14, 15, 28, 30, 42

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** c9019018a42b5ab45342232a6debdc20aae386c3

**Phase:** 3

**Verify:** 2

**Decision references:** the owner's requests of 2026-12-04, in the owner's words. First: "in the start when i can click on the work on my money card, i would like to have a section before the enter to help the user save time. kind of an interview style to get an idea of where the user is and what they have to pre-fill some stuff and take some of the load off of them. i was thinking of using something in the style of the quizes that anthopic uses ... we'll have next and back button too to navigate between sections. this seem like a good start where we could welcome users with a nice, polite inspirational message about financial health with options underneath inline with assets like release card, bank account, cash, credit card. the next one can have expenses like bills, food, etc like we have on the enter page. on the next section have collection payments, and/or child support. all these sections will have their own subsections with their respective relevant form fields in a similar way to what we do in enter page. if the user has a release card, we'll advise to contact card issuer and retrieve the funds ASAP! to avoid fees like maintenance, etc (fees vary per card and or jurisdiction so we should leave it to the user to add these fees like in enter page)". Second: "after user is done with the info in this new integration we're doing jump to the calendar (keep the enter page for updates editing purposes). in this new addition we're doing also add a section where the user enters if they have a job and fill in when they get paid, how much etc. to calculate budget. so that if a day falls short and has the red circle around it on the calendar, and for example 2 days later they get paid, it'll be circled in green to show user they should be back on track by the date circled in green". Third: "the job section should be labeled income, people may have other forms of income other than a job, like social security, etc". The quiz link was not fetched; it is a style reference only (one question group per screen, large selectable option boxes, a progress indicator, Back and Next). The owner told the coordinator to decide by recommendation until Gate 3. `docs/product/PRD.md`: the start screen, "See what money can be used", release-card help (no promised fee waiver, no universal cash-out order), FR02, FR03 ("Project from received balances only"; no bank-balance engine), FR04a, AC2, AC3, AC5, AC11. `DESIGN.md`: Direction, Colour, Layout, Words, Interaction and accessibility, States. `CONTEXT.md`: Pocket, Everyday cost, Unresolved, Calendar. Spec: Revised Plan (2026-12-03 "The cut to reach Dec 10" and "The project ends Thu Dec 10") and the 2026-12-04 entry for this ticket. Product invariants 1, 2, 4, 5, 6, 8; authored-content rules 2, 6, 7. Tickets 14 and 15 (Enter), 28 (the draft slot pattern), 30 (the accessibility fixture), 42 (the calendar and Enter's present layout).

## Coordinator's decisions

Each is the coordinator's, taken by recommendation, for the owner's read at Gate 3. None is an owner decision yet.

1. **Placement.** On Start, "Work on my money" opens the guided start. Its first screen also offers "Skip to entering my money", which goes straight to Enter as today.
2. **The end.** "See my money picture" builds the session through the same path as Enter's Review: it builds an Enter draft, runs `submitEntry` on it, dispatches the commands it returns one by one, and opens the money picture. There is no second draft-to-commands code. Enter is kept for checking and changing later.
3. **No partial session.** `submitEntry` runs every command on a copy first. If any answer is something Enter would reject, nothing is dispatched, the error shows on the step it belongs to, and the screen does not leave.
4. **Every field is optional.** "I don't know" is offered wherever Enter offers it. There are no zero defaults. Nothing the person did not answer is filled.
5. **The plan length** is asked inside step 2 with Enter's own three choices, because it is one question and a seventh step is not worth it. Day 1 is today and is not asked; it is changed later in Enter.
6. **Expected income stays out of every figure.** The calendar gets a separate what-if mark, built as described under "Back on track" below. Counting income in the figures is a rule change that only the owner can make (Question 7).
7. **Look.** One column, large selectable boxes with a selected state that is not colour alone, 44 pixel targets, focus to each step's heading, a progress line that is visible and announced. The option boxes are boxed rows, not shadowed cards.

## Where this conflicts with the rules, and how the ticket handles it

| Where | Conflict | How this ticket handles it |
|---|---|---|
| `.agents/rules/product-invariants.md` rule 2: "expected pay ... never enter a usable total"; PRD FR03: "Project from received balances only" | The owner wants a day that expected income would cover to be marked green, "to calculate budget" | No figure counts income. The mark is a separate what-if: a ring, a key entry, a name on the cell and one panel line, each worded "if my income arrives". The what-if figure is computed on its own by one pure function and is never added to a cell's figure, the lead, how long it lasts, the Assets block or the sheet. A test pins the forecast and how long it lasts as equal with and without an income. Counting income in the figures would need the owner to change the rule file and FR03 (Question 7); it is not built |
| `DESIGN.md` line 41: "No cell is green, red or ticked" and "Deep green is the only accent" | A green ring on a cell | Deep green is already the accent. The ring is the one green mark, a round 3 pixel ring, never a fill, named in the key and in the cell's name, and drawn only when an income with a known amount and day exists. Proposed exact amendment to DESIGN.md below; the coordinator makes the edit, not this ticket |
| `DESIGN.md`, Layout: "There are no shadows, cards, icons that carry meaning alone, images or animation" | The owner asked for large option "cards" in the style of a quiz | Each option is a full-width boxed row in the style of Enter's boxed fields (Field white, Field border, a 3 pixel Ink border and the word "Selected" when chosen). No shadow, icon, image or motion. The word "card" never appears on screen for these |
| `DESIGN.md`, Layout: "Each screen has one primary button" | A step has Next, Back and Skip | Next is the one primary button. Back, "Skip to entering my money" and "Add a card fee" are plain text buttons. Step 6's primary is "See my money picture" |
| PRD, start screen: "There is no signup, release-history questionnaire or eligibility screening"; DESIGN.md: "The site never asks who the person is" | An interview could read as a questionnaire | It asks only money and bills Enter already asks about. No question about release, history, charges, eligibility, name or case. Every step is skippable, there is no gate, and the other Start entries still open without it (AC2). Rows GB3, GB11 |
| `authored-content.md` rule 2: no fee enters content unless a primary source states it for that exact applicability | The owner named "maintenance" and similar fees | The release-card note names no fee type and no amount. It says only that fees depend on the card's own terms, which is the PRD's wording ("Current fees depend on the actual agreement"). The person adds any fee they know as a cost. Strings G16 to G18 |
| `authored-content.md` rule 6: promises nothing; "a zero buffer is not safe"; PRD: "Do not recommend a universal cash-out order or guarantee a fee waiver" | "ASAP ... to avoid fees"; "they should be back on track" | The note says "Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide." It does not say to hurry, does not say fees can be avoided, and recommends no order. The mark says "if my income arrives" and never "safe", "covered" or "fine", and it can show `$0` without a word that says the money is safe. The owner's "ASAP" is softened on purpose (Question 3) |
| `authored-content.md` rule 6: never tell someone to acknowledge or pay a disputed debt | A "Collection payment" option | It only lists a payment the person says they make. G28 says listing it does not say they owe it |
| PRD FR03: no bank-balance engine; a payment route that needs a bank stays unresolved, never cash | A "Bank account" option | No balance field. The choice never adds money to cash or card. A cost the person marks "Needs a bank or another way" stays unresolved as today |
| PRD FR04a: court-ordered items never enter a request; "the app does not determine amount, legal priority or modification options" | A "Child support" option | It is listed with the kind "Court-ordered payment", so a request cannot be prepared for it, and the line says the person can change the kind later. The app decides nothing about the order. G27 |
| Domain: `Session.income` is one `IncomeExpectation` with no type field | Four income boxes, several of which can be chosen | The box chosen does not change what is stored, because the domain has no income type. When several boxes are chosen, the one expected first is kept and the rest are listed as not counted (G33, G36). A list of incomes would be a domain change, proposed in Question 5 and not built here |
| PRD AC1, invariant 5: nothing a person enters reaches storage, a URL, history or a request | A multi-step screen could push a history entry per step | Steps are screen state. The screen adds one history entry, as every screen does, with the state `{ app, screen, load }` only. Rows GB7 |
| `CONTEXT.md` and spec: one Start and one Enter | A new screen id | `guided` joins the closed list. Proposed edits to DESIGN.md and CONTEXT.md below |

## Size and schedule risk

Size, my estimate and unverified: large. It is about the size of ticket 42 less its sheet work. It adds one screen with six steps, one pure mapping module, one finish path with error routing back to steps, one holder, one option-box part, edits to six shell and Start files, one pure domain function for the what-if, and a mark, a key entry and a panel line on the calendar. The part that is easy to under-count is the regression surface: 63 lines in 14 browser spec files press "Work on my money" and expect Enter, so every one of them must go through the new `openEnter` helper (press the button, then "Skip to entering my money") in a mechanical edit, and Chromium and WebKit both run all 14. Serial build with one independent review and a rendered look at 320, 360 and 1280 pixels and at 200 percent text: 2.5 to 4 working days, Sat Dec 5 to Tue Dec 8, review the same evening.

Dates. Today is Fri Dec 4. The owner's source re-reads (ticket 32) are on Wed Dec 9, then ticket 34 and Gate 3 (ticket 35) on Thu Dec 10, which is the last day. The feature freeze is Tue Dec 8. On that plan 43 is built and reviewed with its checks passing by the evening of Tue Dec 8, with no day to spare.

Schedule risk, plainly:
- This is a tight fit and the first thing to give. It lands after tickets 30 (accessibility) and 31 (privacy audit) took their evidence, on a screen both cover and on the calendar that ticket 42 just changed. Its own rows GB7 to GB9 carry the privacy and accessibility checks, and the coordinator re-runs ticket 31's audit and the fixture's coverage script on the final build. If 43 is not built by Dec 8 the audits run on a moving build.
- The owner reads the Strings at Gate 3, on Dec 10, so a wording change can arrive on the last day. Every string is in one file, `guided-words.ts`, plus the calendar's two (G40, G41) in `money-picture.ts`, so a change is two files and their pinned rows.
- Ticket 34 (the acceptance walk) walks the "Work on my money" path. It now starts at the guided start and ends on the picture, and both of its Enter routes (skipped and later changes) must be walked.
- **Cut, if Dec 8 is at risk.** The coordinator may split the ticket in two with no loss: 43a is the guided start and 43b is "Back on track" (the domain function, the ring, the key entry, the panel line, rows BT, CK and GB16 to GB18). 43b depends only on `Session.income`, which Enter already sets, so it can be built by itself and shown on a session typed in Enter. Within 43a the steps are a list in `guided-form.ts`, so a step is dropped by removing it, and "of N" follows the list length. The first cut is steps 3 and 4 (the cost questions); the second is step 5 (income, which only matters with 43b). The skip link, the finish path, the privacy rows and the Dana and Renee rows stay in every cut. A cut is the coordinator's call, not the builder's.
- Ticket 34 and ticket 35 must list 43 in "Blocked by" (see "For the tickets after this one").

## Acceptance

A box is ticked only with a test that ran and passed. The builder starts a row by seeing it fail.

- [x] The mockup at `.scratch/first-build/team/mockups/2026-12-02-redesign/index.html` carries the same six steps with the Strings, marked Draft, and the green ring beside the red one that stays as it is, so the owner can look before Gate 3. It is not shipped.
- [x] A new screen `guided` with the page title and heading "A few questions first" is in the closed screen list, registered in `screens.ts` with `canShow` true only when `isEmptySession(memory.session)`. It is reached from Start's "Work on my money" when the session is empty and from nowhere else. With any work in the session, "Work on my money" opens Enter as it does today. Rows GL1 to GL5, GB11.
- [x] Step 1 shows the welcome (G3 to G5), "Skip to entering my money" (G6) and Next. "Skip to entering my money" opens Enter exactly as "Work on my money" did before: nothing is written. Back on step 1 returns to Start. Rows GB2, GB3.
- [x] Back and Next are on every step. A line reads `Step N of 6`, where 6 is the length of the step list, is visible and sits in a polite live region. Focus moves to the step's heading on Next and on Back. Answers are kept when the person goes Back and forward again. Rows GN1 to GN6, GB2, GB10.
- [x] Step 2: "Release card", "Cash" and "Bank account" are checkboxes drawn as large boxes. Each one chosen opens its fields below it. Cash shows Enter's "Cash" field. Release card shows Enter's "Money on my release card" field and "Card access" choice and then the note (G16 to G18) with "Add a card fee". Bank account shows G20 and G21 and no amount field. Under the boxes, Enter's own "How long is this plan?" question with its three choices, preceded by G13. A box unchosen hides its fields and keeps what was typed until the person leaves the screen. Rows GM2 to GM12, GB4, GB5.
- [x] A release card fee is a cost row with the fixed name "Release card fee": amount or "I don't know", When (One day, Every day, No date yet) with Enter's day pickers. It maps to a card-only cost of kind "Another bill". Rows GM9, GM10.
- [x] Steps 3 and 4 offer their boxes; a box chosen opens the cost fields of the mapping table, in Enter's labels and words with no new field names, one row for each box. Rows GM13 to GM21, GB1, GB4, GB6.
- [x] Child support maps to the kind "Court-ordered payment", shows G27, and Enter offers no timing request for it. Rows GM14, GB6.
- [x] Step 5 "Income" offers "Pay from a job", "Social Security or disability", "Unemployment" and "Other income". A box chosen opens Enter's "Pay I expect" fields: "Day I expect it", "Amount", "Day I can use it" and "How it will be paid", with Enter's words. It maps onto the one `IncomeDraft` Enter has. With one box chosen it maps directly. With several, the one expected first is kept and the others are listed as not counted. Rows GM22 to GM28, GB16.
- [x] Step 6 lists what the money picture will start with, one line for each filled item and one for each income not kept, and says so when nothing was answered. Its primary button "See my money picture" runs the finish path. When nothing was answered the button is "Skip to entering my money" instead, and nothing is created. Rows GS1 to GS10.
- [x] The finish path is `finishGuided(answers)`: it calls `applyGuidedAnswers` on `toEntryDraft(emptySession, todayLocal())`, then `submitEntry`, and returns its commands or its errors. The screen dispatches the commands only when it returns them, in order, as Enter does, then opens `picture`. A rejected command is shown at its step and nothing is dispatched. No second draft-to-commands code exists. Rows GF1 to GF7, GB1.
- [x] An error is shown on the step it belongs to: a cash, card or card access error on step 2; a cost row's error on step 3 or 4 by the row's box; a pay error on step 5. The screen moves to the first such step, shows Enter's error summary and the field's message, and focuses the first errored field. Rows GF3 to GF7, GB13.
- [x] The mapping is `applyGuidedAnswers(base, answers)`, a pure function that returns a new `EntryDraft`. It fills only what the person answered, copies a typed amount unchanged, and never creates a zero. Rows GM1 to GM28.
- [x] Privacy. The guided answers live in one holder in memory, are dropped by `dropWork` (Clear my work, leaving the page), and appear in no URL, history state, storage, log or request. The page's history state stays `{ app: true, screen, load }`. The privacy guard passes with seeds typed in every field, including the income amount. Rows GL6, GB7.
- [x] Back on track. A pure function `backOnTrack(days, income)` in `src/packages/domain/back-on-track.ts` returns the one day to mark, or null, by the rule under "Back on track" below. It is exported from the domain index. Rows BT1 to BT14.
- [x] The calendar draws the mark: a 3 pixel round ring in Action green on the cell, never a fill, together with the cell's name `, back on track if my income arrives`, the key entry G40 shown only when the mark is drawn, and the day panel line G41 with its dagger. The first short day keeps its double border and a short day keeps its hatch. With an income whose amount is unknown, or whose day is not drawn, or with no income, there is no mark, no key entry and no panel line. Rows CK1 to CK10, GB17, GB18.
- [x] The what-if changes no figure. Every figure of the money picture, how long it lasts, the Assets block, the calendar and the sheet is equal with and without an income (rows BT14, CK8). The ring's colour holds 3 to 1 against Field and Paper in `tokens.test.ts` (row CK9).
- [x] Wording promises nothing. No string trips `findBannedPhrases`, none names a fee type, an amount of a fee, a brand or an office, none says to hurry, and none says safe, covered or fine. Rows GW1 to GW7.
- [x] Accessibility. The fixture records `guided/empty`, `guided/filled` and `guided/error`, and `picture/filled` with the ring drawn, at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text. Every control is at least 44 by 44, nothing scrolls sideways at 320, and every control is reachable and works by keyboard. The a11y table has a row for `guided`. Rows GB8, GB9, GB12, GB17.
- [x] Dana's and Renee's figures are unchanged. The journeys of rows GB1 and GB15 reach the PRD's figures, and every row of `forecast-fixtures.test.ts`, `how-long.test.ts`, `calendar-days.test.ts` and `apply.test.ts` passes with no expected value edited. The forecast, `howLong`, `apply`, `stepLedgers` and `submitEntry` are not edited.
- [x] Every browser spec that pressed "Work on my money" and expected Enter still passes through `openEnter`, in Chromium and WebKit. No expected value of those specs is edited, and the Start list rows are updated only where the entry's destination changed.
- [x] `vp run check` exits 0 on the final tree.

## Back on track

**The rule, in `backOnTrack(days: CalendarDays, income: IncomeExpectation | null): BackOnTrack | null`.** `days` is the series the calendar already draws, so the function runs no second engine and reads no figure another way.

1. `income` is not null and `income.amount.kind` is `known`. Otherwise null (an unknown, not entered or not applicable amount gives no mark).
2. The pay day `payOn` is `income.usableOn.date` when the usable day is known, else `income.expectedOn.date` when the expected day is known, else null (null gives no mark). The usable day wins because money that cannot be used yet covers nothing.
3. `payOn` must be a drawn day: `days` has an entry with that date. A pay day before the first drawn day or after the last gives no mark. In an "I'm not sure" plan the calendar stops at the first short day, so a pay day later than that is not drawn and gives no mark (Question 6).
4. The first short day `F` is the first drawn day whose combined money is below zero. With no short day, null. The short day must be on or before the marked day: a pay day before `F` gives no mark, because the money does not run short before it arrives.
5. The marked day is the first drawn day `d` with `d.date >= payOn` whose what-if is zero or above, where the what-if of a day is its combined cents plus the income's cents, counted once, and where the what-if of every later drawn day is also zero or above. A pay that covers a short day but is used up before the last drawn day gives no mark: the calendar never claims a return that does not hold.
6. The result is `{ day, date, payOn, whatIf }`. `whatIf` is a `Projected` of the same kind as the day's combined money, so a day that leaves something out gives a partial what-if with the same `missing` lines and the dagger rule applies. The money counted is the integer cents of the amounts, never a float.

Because daily and one-off costs only subtract, the combined money never rises over the drawn days, so with the rules above the marked day is always the pay day itself. The function is written as the general loop of step 5 and not as that shortcut, so a later change to the engine cannot make it wrong.

**On the calendar.** `calendarGrid` takes the marked date as one more argument and gives each cell `backOnTrack: boolean`; `money-picture.ts` calls `backOnTrack(daysList, session.income)`. A cell with the mark keeps every other mark and adds `, back on track if my income arrives` to its accessible name after the pay-expected text. The key gets the entry G40 when a mark is drawn. The panel of the marked day gets `ifIncome: { label: 'If my income arrives:', money }`, formatted by `formatMoney` so the dagger and legend line are the existing ones. The existing "Pay expected, not counted" dashed border and key entry stay and show on the same day. The mark is not on the printed sheet in this ticket (Question 6).

## Target files

| File | Change |
|---|---|
| `src/packages/domain/back-on-track.ts`, `back-on-track.test.ts` | New. `backOnTrack` and its type. Rows BT1 to BT14 |
| `src/packages/domain/index.ts` | Export `backOnTrack` and `BackOnTrack` |
| `src/packages/domain/calendar-grid.ts`, its test | `calendarGrid` takes the marked date; `GridCell` gains `backOnTrack`; the cell name gains the suffix. Rows CK1 to CK4 |
| `src/ui/screens/money/money-picture.ts`, `money-picture.test.ts` | Calls `backOnTrack`; the day panel gains `ifIncome`; the key flag. Rows CK5 to CK8 |
| `src/ui/screens/money/calendar.tsx`, `calendar.module.css`, `day-panel.tsx` | The ring, the key entry (`CalendarKey` gains `backOnTrack`), the panel line. Rows CK1 to CK10 |
| `src/ui/tokens.test.ts` (or the file that holds the colour checks) | One row: the ring colour against Field and Paper, 3 to 1 or more. Row CK9 |
| `src/ui/screens/guided/guided-words.ts` | New. Every string of G1 to G39 as constants and small functions. The one place the owner's changes land, with the calendar strings G40 and G41 beside the money picture's own |
| `src/ui/screens/guided/guided-form.ts`, `guided-form.test.ts` | New. `GuidedAnswers`, `emptyAnswers`, `STEPS`, `applyGuidedAnswers`, `finishGuided`, `errorStep`, `guidedSummary`, `stepErrors`, `nextStep`, `previousStep`. Rows GM, GN, GV, GS, GF, GW |
| `src/ui/screens/guided/guided.tsx`, `guided.module.css` | New. The screen: heading, progress line, step heading, the six steps, Back, Next, Skip, the finish. Focus handling. It imports `MoneyField`, `StatusChoice` and `DayPicker` from `src/ui/parts/`, and the draft functions and `submitEntry` from `../enter/entry-form` |
| `src/ui/parts/option-box.tsx`, `option-box.module.css` | New. A checkbox drawn as a large boxed row. Selected: a 3 pixel Ink border and the word "Selected", with the checkbox itself checked. Its accessible name is its label. No shadow, icon or motion |
| `src/ui/shell/guided-slot.ts`, `guided-slot.test.ts` | New. `createGuidedHolder`, following `update-slot.ts`: `read`, `write`, `drop`, `holds`. Holds `{ answers, step }`. Rows GL6, GL7 |
| `src/ui/shell/memory.tsx`, `memory.test.ts` | `WorkHolders` gains `guided`, `dropWork` drops it, and `useGuidedDraft()` is added. Row GL6 |
| `src/ui/shell/screen-ids.ts`, `screens.ts`, `resolve-entry.test.ts` | `guided` joins `SCREEN_IDS`. Registered with the title `A few questions first` and `canShow: (memory) => isEmptySession(memory.session)`. Row GL3 |
| `src/ui/screens/start/start-entries.ts`, `start.tsx`, `start-entries.test.ts` | `targetOf(entry, session)`: the `money` entry goes to `guided` when the session is empty and `guided` is registered, and to `enter` otherwise. Every other entry is unchanged. Rows GL1, GL2 |
| `e2e/support/typed-dana.ts` or a new `e2e/support/open-enter.ts` | `openEnter(page)`: press "Work on my money", then "Skip to entering my money". 63 call sites in 14 specs use it |
| `e2e/guided-start.spec.ts` | New. Rows GB1 to GB18 |
| `e2e/support/a11y-table.ts`, `e2e/support/a11y-states.ts` | A row for `guided`. Cells marked visited are `empty`, `filled` and `error`, each with an axe check; `picture/filled` gains a check with the ring drawn. Cells that cannot occur take a reason letter, and one new letter is added for "opens only when the session is empty, so it has no fictional state" |
| `e2e/start.spec.ts`, `e2e/support/seeded-journey.ts` and the other specs that press "Work on my money" | Use `openEnter`. `start.spec.ts` rows that list Start's entries keep their labels; the row that follows "Work on my money" to Enter follows it to the guided start instead |
| `.scratch/first-build/team/mockups/2026-12-02-redesign/index.html` | The same six steps with the Strings, and a green ring beside the existing red one, marked Draft |
| `src/packages/domain/forecast.ts`, `apply.ts`, `how-long.ts`, `types.ts`, `src/ui/screens/enter/entry-form.ts` | Not edited. No new command, type or figure |

## Build notes

**The steps.** `STEPS` is a list of `{ id, heading }` in this order: `welcome`, `have`, `everyday`, `owed`, `income`, `ready`. The count in "Step N of 6" is `STEPS.length`. A step that holds fields has a pure function `stepErrors(answers, step)` that returns `FieldError[]` with Enter's messages (`parseMessage`) and field keys `g:<field>`, for an amount that does not read as money. Next on a step with such an error does not advance, shows Enter's `errorSummary(n)`, and focuses the first errored field with `focusField`. Back never validates. Browser Back leaves the screen, as on every screen: steps are not history entries.

**Answers.**

```ts
type CostAnswer = {
  amount: MoneyDraft             // { text: '', choice: 'typed' } when untouched
  when: 'once' | 'daily' | 'noDate' | null   // null means not answered
  on: DayDraft                   // read when `when` is 'once'
  first: DayDraft                // read when `when` is 'daily'
  permitted: PermittedMethod | null
}
type IncomeAnswer = {            // Enter's IncomeDraft without `confirmed`, which stays 'unknown'
  expectedOn: DayDraft
  amount: MoneyDraft
  usableOn: DayDraft
  method: PayMethod
}
type GuidedAnswers = {
  have: { releaseCard: boolean; cash: boolean; bank: boolean }
  cash: MoneyDraft
  card: MoneyDraft
  cardAccess: CardAccess | null
  length: '14' | '21' | 'unsure'              // starts '14', Enter's own default
  cardFee: CostAnswer | null     // null: "Add a card fee" was not pressed
  everyday: Record<'food' | 'transport' | 'phone' | 'housing' | 'otherBill', CostAnswer | null>
  owed: Record<'childSupport' | 'collection' | 'creditCard', CostAnswer | null>
  income: Record<'job' | 'socialSecurity' | 'unemployment' | 'other', IncomeAnswer | null>
}
```

A box chosen sets its entry to a fresh answer; a box unchosen sets it back to `null`. The typed values of a box that is unchosen are kept in the screen's state until the person leaves the screen, so choosing it again shows them (rows GN5, GN6). The holder keeps the last chosen state only.

**The plan for the day pickers.** The guided start has no plan yet, because Day 1 is Enter's field. It draws the same day lists as Enter does for an empty session: `plan = { start: todayLocal(), lengthDays: 14 }` (21 when the answer is 21). "One day" shows `DayPicker` "Day"; "Every day" shows `DayPicker` "First day". The last day is "Through plan end", Enter's own default, and is not asked. Income days use Enter's pickers with "Another date" and "I don't know". The finish path builds the session from the draft, so a day outside the plan the person chose is handled by Enter's own rules.

**The mapping.** `applyGuidedAnswers(base, answers)`. `base` is `toEntryDraft(emptySession, todayLocal())`. Nothing else in the draft is touched: `start`, `time`, `withdrawals` keep the base's values.

| Answer | Draft field | Value |
|---|---|---|
| Cash chosen | `cash` | the answer's `MoneyDraft`, copied unchanged |
| Cash not chosen | `cash` | the base's value |
| Release card chosen | `card`, `cardAccess` | the answer's `MoneyDraft` copied unchanged, and the answer's access (null when not answered) |
| Release card not chosen | `card`, `cardAccess` | the base's values. The card fee is ignored too |
| Bank account chosen | none | nothing. It changes only a hint (G24) and one summary line |
| Plan length `14` | none | the base's values |
| Plan length `21` | `lengthDays`, `unsure` | `chooseDraftLength(draft, draft.start, '21')` |
| Plan length `unsure` | `lengthDays`, `unsure` | `chooseDraftLength(draft, draft.start, 'unsure')`: 14 days with the flag set |
| Card fee added (release card chosen) | one cost | label `Release card fee`, kind `otherBill`, permitted `card` through `setCostPermitted(cost, 'card')`, issuer null |
| Food | one cost | label `Food`, kind `everyday` |
| Bus or transport | one cost | label `Bus or transport`, kind `everyday` |
| Phone | one cost | label `Phone`, kind `everyday` |
| Rent or housing | one cost | label `Rent or housing`, kind `otherBill` |
| Other bill | one cost | label `Other bill`, kind `otherBill` |
| Child support | one cost | label `Child support`, kind `courtOrdered` |
| Collection payment | one cost | label `Collection payment`, kind `collector` |
| Credit card bill | one cost | label `Credit card bill`, kind `currentCardMinimum`, issuer null |
| Income box chosen | `income` | `{ expectedOn, amount, usableOn, method, confirmed: 'unknown' }` from the answer, copied unchanged |
| No income box chosen | `income` | null |
| Several income boxes chosen | `income` | the answer of the box with the earliest known `expectedOn` (a day, or a typed date); ties and boxes with no known day go in box order (job, Social Security or disability, unemployment, other); when none has a known day, the first in box order. The rest are not stored and are listed on step 6 as not counted |

A cost row built from an answer takes `amount` unchanged and:

- `when` `once`: `when: 'once'`, `on` the answer's day.
- `when` `daily`: `when: 'daily'`, `first` the answer's day, `last: { kind: 'planEnd' }`.
- `when` `noDate`: `when: 'noDate'`.
- `when` null: `when: 'once'` with `on: { kind: 'none' }`, which is Enter's own new-cost default, so `submitEntry` rejects it with "Choose the day, or choose No date yet." and the screen shows that on the step.
- `permitted` the answer's value, or null. For `either` the `assigned` field stays `unassigned`, and Enter asks "Paid from" later, as it does today. The guided start asks no "Paid from" question.
- The "Credit card bill" box asks "Minimum payment" (the amount) and "Due day" with the option "I don't know" instead of the When choice. A due day gives `when: 'once'` with that day; "I don't know" gives `when: 'noDate'`; none given gives Enter's default above.
- Rows are appended in this order whatever order the person chose them in: the card fee, then Food, Bus or transport, Phone, Rent or housing, Other bill, then Child support, Collection payment, Credit card bill. Keys are `newc1`, `newc2` and so on from `nextCostKey`.

**Income handling.** `IncomeExpectation` has no type, so the box the person chose (job, Social Security, unemployment, other) does not reach the session. It only opens the same four fields and appears in the summary. Choosing "Social Security or disability" does not mean the site knows anything about the benefit. When two or more boxes are chosen, step 5 shows G33 under them, and step 6 lists the one kept and, for each other, `Not counted: {box}`. Nothing here changes the domain. The coordinator's two alternatives were to fill the earliest and note the others, or to propose the smallest domain change separately. The first is built. The second is Question 5: change `Session.income` to a list of `IncomeExpectation`, with its commands (`setIncome` and `clearIncome` gain an index), `return-values` (the printed income line), the week sheet's income line and every test that reads `session.income`; the calendar's pay-expected day and `backOnTrack` would then take the list.

**Finishing.** `finishGuided(answers)` returns `{ ok: true, commands, session } | { ok: false, errors: { step, field, message }[] }`. It builds the draft with `applyGuidedAnswers`, calls `submitEntry(draft, emptySession)` and maps each Enter field to its step by `errorStep(field, answers)`: `cash`, `card` and `cardAccess` and a cost key that belongs to the card fee give `have`; `lengthDays` and `start` give `have`; `c:newcN:*` gives `everyday` or `owed` by which box row `newcN` is, using the fixed order of rows; `pay:*` gives `income`. The screen, on `ok`, dispatches each command in order, as Enter's `review` does, drops the Enter draft slot and the guided holder's answers stay until Clear, then calls `navigate('picture')`. If a dispatch is rejected, which `submitEntry` already ruled out on a copy, the screen shows Enter's own line "This could not be saved. Check the form and try again." and does not leave. On errors the screen opens the step of the first error, shows `errorSummary(n)` and G39, and focuses the first errored field. Nothing is dispatched on errors.

**When nothing was answered.** Step 6 shows G37 and its primary button is "Skip to entering my money" (G6) in place of "See my money picture", and opens Enter with nothing written. Plan length alone, left at its default, is not an answer.

**Enter after the guided start.** The session now exists, so `toEntryDraft(session, today)` fills Enter from it, and Enter's slot, if it held an older draft, is dropped by the finish path so it cannot override. The picture's "Change my money and costs", "Choose cash or card" and "Update from today" work as today. A Back to `guided` after the finish opens Start, because `canShow` is false.

**Bank account.** It adds no money. A cost whose "Can be paid by" is "Needs a bank or another way" stays unresolved as Enter's FR03 rule says. While "Bank account" is chosen, that option carries G24 beside it, as a `StatusChoice` option `note`. Nothing is assigned to cash.

**The release-card note.** It is plain paragraphs in a bordered block under the card fields, with no link, no phone number and no named issuer. Ticket 20 (the release-card guide) is deferred. If it is built later the note gains a link to it; nothing points at it now, so no dead button shows.

**Focus and announcements.** Each step's heading is an `h2` with `tabIndex={-1}`. On Next and on Back the heading takes focus after the render. The progress line is a `<p>` in a polite live region that is rendered once and changes its text. The screen's `h1` is the shell's, and the first arrival at the screen follows the shell's rule (focus to the `h1`). The picture, on arrival after the finish, takes focus as every screen change does.

**Option box.** A `<label>` around a native checkbox and the label text, full width, at least `var(--control)` tall. Selected: the checkbox is checked, the border is 3 pixels in Ink, and the visible word "Selected" (G12) appears in the box, marked `aria-hidden` so a screen reader reads the checkbox state once. The boxes of a step sit in a `fieldset` with the step's question as its legend, so the group has a name.

**The ring.** A 3 pixel solid ring in the Action colour, `border-radius` fully round so it reads as a circle, drawn as an `outline` with an offset so it does not move the cell's own borders. It is the only round mark on the calendar, which is its non-colour signal, with the key entry and the cell's name. The key's swatch is the same round ring. In print the ring is dark grey; the sheet carries no ring in this ticket.

**Holder.** `createGuidedHolder` follows `update-slot.ts`. `WorkHolders.guided` is dropped with the rest in `dropWork`. The guided answers arm no leave prompt, as an Enter draft arms none until reviewed; the leave prompt follows the session, and from the finish on the session exists.

**Start.** `visibleEntries` still hides an entry whose screen is not registered. `targetOf(entry, session)` returns `guided` for the `money` entry only when `isEmptySession(session)` and `screens.guided` is registered, and `entry.to` otherwise.

## Strings

Every user-facing sentence the ticket adds, word for word, for the owner's read at Gate 3. Fields, labels and options that Enter already has are reused and not listed again. Their words are in the domain (`permittedWords`, `cardAccessWords`, `costKindWords`, `payMethodWords`, `planLengthWords`) and in `enter.tsx`, `pay-section.tsx` and `costs-section.tsx`.

| Id | Where | Text |
|---|---|---|
| G1 | Heading of the screen, and its page title | A few questions first |
| G2 | The progress line | Step {n} of {count} |
| G3 | Step 1 heading | Taking stock |
| G4 | Step 1, first line | Looking at your money plainly is a good place to begin. |
| G5 | Step 1, second line | A few questions will start your money picture. Skip any of them. You can change every answer afterwards with Change my money and costs. |
| G6 | Step 1 plain button, and step 6 when nothing was answered | Skip to entering my money |
| G7 | Primary button on steps 1 to 5 | Next |
| G8 | Plain button on every step | Back |
| G9 | Step 2 heading | What I have |
| G10 | Legend of the boxes on steps 2, 3 and 4 | Choose everything that applies. |
| G11 | Step 2 boxes | Release card; Cash; Bank account |
| G12 | Inside a chosen box | Selected |
| G13 | Step 2, above Enter's plan length question | Day 1 is today, the day you count this money. You can change it afterwards with Change my money and costs. |
| G14 | Step 3 heading | Everyday costs |
| G15 | Step 4 heading | Payments I owe |
| G16 | Release card note, first line | A release card can charge fees. Which fees, and how much, depends on the card's own terms. |
| G17 | Release card note, second line | Ask the card company how you can get your balance out and what each way costs. Asking early gives you time to decide. |
| G18 | Release card note, third line | If you know of a fee, you can add it as a cost. |
| G19 | Plain button under the note | Add a card fee |
| G20 | Bank account, first line | Money in a bank account is not counted in this plan's cash or card. |
| G21 | Bank account, second line | If you spend it with a bank debit card, you can enter that card's money on the card line. |
| G22 | Step 3 boxes | Food; Bus or transport; Phone; Rent or housing; Other bill |
| G23 | Step 4 boxes | Child support; Collection payment; Credit card bill |
| G24 | Note beside "Needs a bank or another way" while Bank account is chosen | Choose this for a bill paid from my bank account. |
| G25 | Plain button under a card fee row | Remove this fee |
| G26 | Credit card bill, amount legend and day label | Minimum payment; Due day |
| G27 | Child support box, line | Child support is listed as a court-ordered payment. This site does not prepare a request to move it. You can change its kind afterwards. |
| G28 | Collection payment box, line | Listing a payment here does not say you owe it. It only counts it in your plan. |
| G29 | Step 5 heading | Income |
| G30 | Step 5, first line | Expected income is not counted in any figure. If a day runs short, the calendar can mark the day your income would cover it. |
| G31 | Step 5 boxes | Pay from a job; Social Security or disability; Unemployment; Other income |
| G32 | Step 5, legend of the boxes | Money I expect to receive |
| G33 | Step 5, under the boxes when two or more are chosen | This site keeps one expected income, the one expected first. The others are not counted. |
| G34 | Step 6 heading | Ready to check |
| G35 | Step 6, first line | This is what your money picture will start with. You can change all of it afterwards with Change my money and costs. |
| G36 | Step 6, one line each | Cash: {amount}; Release card: {amount}, access {access}; Bank account: not counted in cash or card; Plan: {days}; {label}: {costSummary}; Income: {amount}, expected {day}, usable {day}; Not counted: {box} |
| G37 | Step 6, when nothing was answered | You have not answered anything. Nothing will be filled in. |
| G38 | Step 6, primary button | See my money picture |
| G39 | The step with the error, as its first line after a failed finish | Step {n} needs a change before your money picture can show. |
| G40 | The calendar key, only when the mark is drawn | Back on track if my income arrives |
| G41 | The cell's accessible name suffix, and the day panel line of the marked day | `, back on track if my income arrives` (suffix); `If my income arrives: {amount}` (panel line, with the dagger rule) |

Patterns: in G36 `{amount}` is `formatAmount`, so a typed 40 reads `$40` and an unknown reads `I don't know`; `{access}` is `cardAccessWords` and is left out when access was not answered; `{days}` is `planLengthWords` (`14 days`, `21 days`) or `not sure, shows how long it lasts` for "I'm not sure"; `{costSummary}` is `costSummary(cost, plan)` of the built row, which reads `not finished` while a day or a way of paying is missing; `{day}` is `dayLabel` for a day in the plan, the typed date for another date, and `I don't know` when unknown. G2's `{count}` is the length of the step list.

Reused from Enter without change: "Cash", "Money on my release card", "Card access", "Can the card be used today?", "How long is this plan?", its hint and its three choices, "Amount", "Amount each day", "Amount in dollars", "When", "One day", "Every day", "No date yet", "Day", "First day", "Can be paid by", the five ways of paying, "Day I expect it", "Day I can use it", "How it will be paid" and its six ways, "Another date", "I don't know", "Needs a bank or another way", "This could not be saved. Check the form and try again.", and Enter's error messages and its error summary.

## I/O and edge cases

Day 1 is Tue 2026-12-01 in every row (the test clock). The plan is 14 days unless a row says otherwise. The empty base draft is `toEntryDraft(emptySession, '2026-12-01')`: `start` `'2026-12-01'`, `lengthDays` 14, `unsure` false, `time` `''`, `asOf` null, `cash` and `card` `{ text: '', choice: 'typed' }`, `cardAccess` null, `withdrawals` `[]`, `income` null, `costs` `[]`. A blank money is `{ text: '', choice: 'typed' }`; "I don't know" is `{ text: '', choice: 'unknown' }`. Day 5 is Sat 2026-12-05, Day 9 is Wed 2026-12-09, Day 11 is Fri 2026-12-11, Day 13 is Sun 2026-12-13 and Day 14 is Mon 2026-12-14.

### Mapping (`guided-form.test.ts`)

| Row | Answers | Expected draft |
|---|---|---|
| GM1 | Nothing chosen, plan `14` | Equal to the base draft, field by field |
| GM2 | Cash chosen, text `40` | `cash` `{ text: '40', choice: 'typed' }`. `card` blank, `cardAccess` null, `costs` `[]` |
| GM3 | Cash chosen, "I don't know" | `cash` `{ text: '', choice: 'unknown' }` |
| GM4 | Cash chosen, nothing typed | `cash` `{ text: '', choice: 'typed' }`: not entered, never `0` |
| GM5 | Release card chosen, text `140`, access `available` | `card` `{ text: '140', choice: 'typed' }`, `cardAccess` `'available'` |
| GM6 | Release card chosen, text `140`, access not answered | `card` `{ text: '140', choice: 'typed' }`, `cardAccess` null |
| GM7 | Release card typed `140`, then not chosen | `card` blank and `cardAccess` null: an unchosen box maps nothing, whatever was typed |
| GM8 | Bank account only | Equal to the base draft. The summary has the line `Bank account: not counted in cash or card` |
| GM9 | Release card chosen, card fee: amount "I don't know", One day, Day 2 (2026-12-02) | One cost: `key` `'newc1'`, `label` `'Release card fee'`, `amount` `{ text: '', choice: 'unknown' }`, `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-02' }`, `permitted` `'card'`, `assigned` `'unassigned'`, `kind` `'otherBill'`, `issuer` null. After `submitEntry` its assigned pocket is `card` |
| GM10 | A card fee answer, release card not chosen | `costs` `[]`: the fee is ignored |
| GM11 | Plan `21` | `lengthDays` 21, `unsure` false |
| GM12 | Plan `unsure` | `lengthDays` 14, `unsure` true |
| GM13 | Food: `6`, Every day, first Day 1 (2026-12-01), `either` | One cost: `label` `'Food'`, `amount` `{ text: '6', choice: 'typed' }`, `when` `'daily'`, `first` `{ kind: 'day', date: '2026-12-01' }`, `last` `{ kind: 'planEnd' }`, `on` `{ kind: 'none' }`, `permitted` `'either'`, `assigned` `'unassigned'`, `kind` `'everyday'` |
| GM14 | Child support: `50`, One day, Day 5 (2026-12-05), `cash` | One cost: `label` `'Child support'`, `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-05' }`, `permitted` `'cash'`, `kind` `'courtOrdered'`, `issuer` null. `lockedByRequest` is empty, and `kind` is `courtOrdered`, which a request cannot take |
| GM15 | Collection payment: amount "I don't know", No date yet, `unknown` | One cost: `label` `'Collection payment'`, `amount` `{ text: '', choice: 'unknown' }`, `when` `'noDate'`, `permitted` `'unknown'`, `kind` `'collector'` |
| GM16 | Credit card bill: `40`, Due day Day 9 (2026-12-09), `cash` | One cost: `label` `'Credit card bill'`, `amount` `{ text: '40', choice: 'typed' }`, `when` `'once'`, `on` `{ kind: 'day', date: '2026-12-09' }`, `permitted` `'cash'`, `kind` `'currentCardMinimum'`, `issuer` null. After `submitEntry` the stored `issuer` is `'unknown'` |
| GM17 | Credit card bill: Due day "I don't know" | `when` `'noDate'` |
| GM18 | A box chosen and nothing answered in it (Food) | One cost: `label` `'Food'`, `amount` blank, `when` `'once'`, `on` `{ kind: 'none' }`, `permitted` null, `kind` `'everyday'`. `submitEntry` on it fails with `Choose the day, or choose No date yet.` and `Choose how this can be paid.` |
| GM19 | Rent or housing and Other bill chosen | Two costs with `kind` `'otherBill'`, labels `'Rent or housing'` then `'Other bill'` |
| GM20 | Chosen in the order Credit card bill, Phone, Food, card fee | Costs in the fixed order: `Release card fee` (`newc1`), `Food` (`newc2`), `Phone` (`newc3`), `Credit card bill` (`newc4`) |
| GM21 | The Dana-like answers of GB1 (cash `40`; card `140`, `available`; Food `6` every day from Day 1, `either`; Bus or transport `4` every day from Day 1, `cash`) | `cash` `'40'`, `card` `'140'`, `cardAccess` `'available'`, and two costs. `submitEntry` accepts it, and its Food and Bus or transport costs equal in amount, schedule, `permitted` and `kind` the costs of `typed-dana` (`'6'` every day cash or card; `'4'` every day cash only), whose labels are `Food` and `Bus` |
| GM22 | Income: Pay from a job, Day I expect it Day 13 (2026-12-13), amount `70`, Day I can use it Day 13, How it will be paid `Cash` | `income` `{ expectedOn: { kind: 'day', date: '2026-12-13' }, amount: { text: '70', choice: 'typed' }, usableOn: { kind: 'day', date: '2026-12-13' }, method: 'cash', confirmed: 'unknown' }` |
| GM23 | Income: Unemployment, every answer "I don't know" | `income` `{ expectedOn: { kind: 'unknown' }, amount: { text: '', choice: 'unknown' }, usableOn: { kind: 'unknown' }, method: 'unknown', confirmed: 'unknown' }` |
| GM24 | Income: Other income chosen, nothing answered | `income` equal to `newIncomeDraft()`. `submitEntry` stores an income with unknown amount and days |
| GM25 | Income: Social Security expected Day 8 (2026-12-08), `120`; Pay from a job expected Day 13, `70` | `income` is the Social Security answer: expected `2026-12-08`, `120`. Step 6 has `Not counted: Pay from a job` |
| GM26 | Income: job and Social Security, both expected on Day 13 | The job's answer (box order). `Not counted: Social Security or disability` |
| GM27 | Income: Unemployment with no day, Other income with Day 9 | Other income's answer (the one with a known day). `Not counted: Unemployment` |
| GM28 | Income: no box chosen | `income` null |
| GM29 | The Renee-like answers of GB15 (cash `150`; Food `10` every day from Day 1, `cash`; Credit card bill `40`, Day 9, `cash`) | `cash` `'150'`, `card` blank, and two costs, `Food` then `Credit card bill` |

### Steps (`guided-form.test.ts`)

| Row | State or input | Expected outcome |
|---|---|---|
| GN1 | `STEPS` | Six entries: `welcome`, `have`, `everyday`, `owed`, `income`, `ready`, with the headings G3, G9, G14, G15, G29 and G34. `STEPS.length` is 6 |
| GN2 | `nextStep(1)`, `nextStep(5)`, `nextStep(6)` | 2, 6 and 6 |
| GN3 | `previousStep(1)`, `previousStep(2)`, `previousStep(6)` | 1, 1 and 5. Step 1's Back is the screen's own: it opens Start |
| GN4 | Progress line for step 3 | `Step 3 of 6` |
| GN5 | Cash typed `40`, chosen, unchosen, chosen again (the screen's state) | Shows `40` again |
| GN6 | Answers, step 4, written to the holder and read back | The same answers and step 4 |

### Next and errors on a step (`guided-form.test.ts`)

| Row | State or input | Expected outcome |
|---|---|---|
| GV1 | Cash chosen, text `abc` | `stepErrors` for `have` has one error: field `g:cash`, message Enter's `MESSAGE_NOT_A_NUMBER` |
| GV2 | Cash chosen, text `-5` | Field `g:cash`, Enter's negative message |
| GV3 | Cash chosen, text `40`, release card chosen, text `1.234` | One error, field `g:card`, Enter's decimals message |
| GV4 | Food chosen, amount `x`; Phone chosen, amount `x` | Two errors, `g:everyday:food:amount` and `g:everyday:phone:amount`, in the order of the boxes. A choice of "I don't know" or a blank is never an error |
| GV5 | An unchosen box with text `abc` typed in it | No error: an unchosen box is not read |
| GV6 | Job chosen, amount `x` | One error, `g:income:job:amount` |

### Summary (`guided-form.test.ts`)

| Row | Answers | Expected lines of step 6 |
|---|---|---|
| GS1 | Nothing | `You have not answered anything. Nothing will be filled in.` and no list. The primary button reads `Skip to entering my money` |
| GS2 | Cash `40` | `Cash: $40`, `Plan: 14 days` |
| GS3 | Cash "I don't know"; release card `140`, `available` | `Cash: I don't know`; `Release card: $140, access Available` |
| GS4 | Release card `140`, access not answered | `Release card: $140` |
| GS5 | Bank account only | `Bank account: not counted in cash or card` |
| GS6 | Food `6` every day from Day 1, `either` | `Food: $6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)` |
| GS7 | Food chosen, nothing answered | `Food: not finished` |
| GS8 | Child support `50`, Day 5, `cash` | `Child support: $50; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Court-ordered payment` |
| GS9 | Plan `unsure` | `Plan: not sure, shows how long it lasts` |
| GS10 | The income of GM22, and a second box not kept (GM25's job) | `Income: $70, expected Day 13, Sun Dec 13, usable Day 13, Sun Dec 13` and `Not counted: Pay from a job` for the box not kept |

### Finish and errors (`guided-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| GF1 | The Dana-like answers (GM21) | `finishGuided` returns `ok: true`. Its `commands` equal those of `submitEntry(applyGuidedAnswers(base, answers), emptySession)`, and applying them gives a session with plan `{ start: '2026-12-01', lengthDays: 14 }`, snapshot cash `4000`, card `14000` access `available`, and two costs `c1` Food and `c2` Bus or transport |
| GF2 | Food amount `abc` (reached by skipping the step check) | `ok: false`, one error `{ step: 'everyday', field: 'c:newc1:amount' }` with Enter's not-a-number message. The session is unchanged |
| GF3 | Cash `abc` | One error, step `have`, field `cash` |
| GF4 | Card typed `1.234` and Phone chosen with nothing answered | Errors in step order: `have` for `card`; `everyday` for `c:newc1:on` ("Choose the day, or choose No date yet.") and `c:newc1:permitted` ("Choose how this can be paid.") |
| GF5 | Child support chosen with nothing answered | Errors on step `owed`, fields `c:newc1:on` and `c:newc1:permitted` |
| GF6 | Job chosen, amount `x` | One error, step `income`, field `pay:amount` |
| GF7 | The card fee chosen with nothing answered and Food chosen with nothing answered | The card fee's errors are step `have` (`c:newc1:...`) and Food's are step `everyday` (`c:newc2:...`), whatever order the person chose them in |
| GF8 | Nothing answered | The screen does not call `finishGuided`; the button is Skip, and no command is built |

### Back on track (`back-on-track.test.ts`)

Days are those of `calendarDays(danaOriginal)`: Day 1 to Day 14, combined `$153, $143, $133, $123, $53, $43, $33, $23, $13, $3, −$7, −$17, −$27, −$37`. An income is `{ amount, expectedOn, usableOn, method: 'cash', confirmed: 'unknown' }` with the dates written as local dates. Cents are written as integers.

| Row | Input | Expected outcome |
|---|---|---|
| BT1 | Amount `7000`, usable and expected `2026-12-13` (Day 13) | `{ day: 13, date: '2026-12-13', payOn: '2026-12-13', whatIf: { kind: 'complete', cents: 4300 } }`. Day 14's what-if is $33, still zero or above |
| BT2 | Amount `7000`, expected `2026-12-13`, usable day unknown | The same as BT1: the expected day is used |
| BT3 | Amount `7000`, expected `2026-12-12`, usable `2026-12-13` | The same as BT1: the usable day wins |
| BT4 | Amount `7000`, usable `2026-12-11` (Day 11, the first short day, −$7) | `{ day: 11, date: '2026-12-11', payOn: '2026-12-11', whatIf: { kind: 'complete', cents: 6300 } }`. Day 14's what-if is $33 |
| BT5 | Amount unknown; and amount not entered; usable `2026-12-13` | null in both cases |
| BT6 | Amount `1000`, usable `2026-12-13` (Day 13 what-if: −$27 plus $10 is −$17) | null |
| BT7 | Amount `3000`, usable `2026-12-13` (Day 13 is $3, Day 14 is −$7) | null: the pay covers Day 13 and is used up by Day 14 |
| BT8 | Amount `3700`, usable `2026-12-14` (Day 14: −$37 plus $37) | `{ day: 14, date: '2026-12-14', ..., whatIf: { kind: 'complete', cents: 0 } }`: zero is a mark, and the panel reads `If my income arrives: $0` |
| BT9 | Amount `7000`, usable `2026-12-05` (Day 5, before the first short day) | null: no short day on or before the pay day |
| BT10 | Amount `7000`, usable `2026-12-16` (after the last drawn day); and usable `2026-11-30` (before Day 1) | null in both cases |
| BT11 | Renee (`reneeOriginal`, first short Day 12 at −$10, Day 13 −$20, Day 14 −$30), amount `4000`, usable `2026-12-13` | `{ day: 13, date: '2026-12-13', whatIf: { kind: 'complete', cents: 2000 } }`. Day 14's what-if is $10 |
| BT12 | `income` null; and expected and usable days both unknown | null in both cases |
| BT13 | Dana plus a daily Phone cost of unknown amount, amount `7000`, usable `2026-12-13` | A mark whose `whatIf.kind` is `'partial'`, whose `missing` equals the day's own combined `missing`, and whose `cents` are the day's combined cents plus `7000` |
| BT14 | `forecast`, `howLong`, `calendarDays` and `describeHowLong` for Dana and Renee, run with the BT1 income and with none | Deeply equal. Expected pay changes no figure. The Dana and Renee table values are unchanged |

### Calendar (`calendar-grid.test.ts`, `money-picture.test.ts`, `calendar` and `tokens` tests)

| Row | State or input | Expected outcome |
|---|---|---|
| CK1 | Dana with the BT1 income | Day 13's cell has `backOnTrack` true and its name ends `, pay expected, not counted, back on track if my income arrives`. No other cell has it |
| CK2 | Dana with the BT4 income | Day 11's cell is `firstShort`, `short` and `backOnTrack`. It keeps its double border and hatch and adds the ring |
| CK3 | Dana with the BT5, BT6, BT7, BT9 and BT10 incomes | No cell has `backOnTrack`, and no name contains `back on track` |
| CK4 | An "I'm not sure" plan (`planLengthUnsure`), Dana's costs, the BT1 income | The calendar stops at the first short day, Day 11, so Day 13 is not drawn and no cell has the mark |
| CK5 | Dana with the BT1 income, panel of Day 13 | `ifIncome` is `{ label: 'If my income arrives:', money }` and `money` formats as `$43` |
| CK6 | Dana with the BT13 session, panel of Day 13 | `ifIncome.money` formats with the dagger and carries the same legend line as the day's own figure |
| CK7 | The key, with and without a mark | With the BT1 income the key has `Back on track if my income arrives` after the other entries; with none, it has not. The entry `Pay expected, not counted` is unchanged |
| CK8 | Every figure of the picture model (lead, how long it lasts, Assets, every cell's `figure`, every panel's `moneyLeft`, `moneyAvailable` and `debitsTotal`) for Dana and Renee, with and without the BT1 income | Equal. Only `backOnTrack`, the key flag and `ifIncome` differ |
| CK9 | The ring colour | At least 3 to 1 against Field and against Paper, in `tokens.test.ts` |
| CK10 | The list form of the calendar | A row for the marked day reads the same as today's list row. The what-if is in the panel line only; the list adds no column |

### Slot, routing and the holder

| Row | State or input | Expected outcome |
|---|---|---|
| GL1 | `targetOf(money entry, emptySession)` | `guided` |
| GL2 | `targetOf(money entry, a session with a snapshot)`, and `targetOf` for every other entry | `enter` for the money entry. The other six entries are unchanged |
| GL3 | `resolveEntry` of a `guided` entry state with an empty session, then with a session that holds a snapshot | `{ screen: 'guided', replace: false }`, then `{ screen: 'start', replace: true }` |
| GL4 | `screens.guided.canShow` | true for the empty session, false for a session with a plan, for the fictional example and for a session with only a cost |
| GL5 | `navigate('guided')` with a non-empty session | Start shows. The Start button never offers it, so this is the shell's own guard |
| GL6 | `dropWork` with the guided holder holding answers | The guided holder is empty, as the entry, request, continue and update holders are |
| GL7 | `createGuidedHolder` | `read` null at first; `write` then `read` returns it; `drop` empties it; `holds` is true only while held |

### Words (`guided-form.test.ts`)

| Row | Input | Expected outcome |
|---|---|---|
| GW1 | Every string of `guided-words.ts` and the two calendar strings | `findBannedPhrases` finds none |
| GW2 | G16 to G18, G27, G28 | None contains a number, a dollar sign, a brand (`JPay`, `Release Pay`), the words `waive`, `free`, `avoid`, `hurry`, `ASAP`, `must` or `should`, and none names a fee type (`monthly`, `inactivity`, `maintenance`, `ATM`) |
| GW3 | The strings | None contains the working name of the product (`app.config.ts`) |
| GW4 | G4, G5, G30, G35 | No sentence promises or predicts an outcome. Pinned word for word |
| GW5 | G2 | `Step 1 of 6` to `Step 6 of 6` for the six steps |
| GW6 | G30, G33, G40, G41 | None contains `safe`, `covered`, `fine`, `all set`, `guaranteed`, `will be back` or `you are` |
| GW7 | Every string of G1 to G41 | Equals the Strings table of this ticket, word for word |

### Browser rows (`e2e/guided-start.spec.ts`, Chromium and WebKit)

The clock is `2026-12-01`. Every row runs under the privacy guard.

| Row | Journey | Expected outcome |
|---|---|---|
| GB1 | Start, "Work on my money". Step 1 Next. Step 2: choose Cash, type `40`; choose Release card, type `140`, choose "Available"; plan stays 14 days. Next. Step 3: choose Food, type `6`, When "Every day", First day "Day 1, Tue Dec 1", Can be paid by "Cash or card"; choose Bus or transport, type `4`, "Every day", "Day 1, Tue Dec 1", "Cash only". Next. Step 4: choose nothing. Next. Step 5: choose nothing. Next. Step 6 lists `Cash: $40`, `Release card: $140, access Available`, `Plan: 14 days` and the Food and Bus or transport lines. Press "See my money picture" | The heading `Will my money last?` has focus. The session holds the plan, the snapshot and two costs. The Day 14 cell's name reads `money left $40` ($180 less $140). Then "Change my money and costs": Enter shows the same values. Add Contact `15` on Day 1 "Cash or card", add Family contribution `60` on Day 5 "Cash only" of kind "Household payment I choose to make", add the $100 withdrawal with a $2 fee on Day 1, and "Review my money picture". The picture shows the PRD's Dana figures: Day 7 end $33, Day 14 end −$37, first unmet need Day 11 at −$7 |
| GB2 | Step 2: choose Cash, type `40`. Next, then Back. Next to step 3, Next to step 4, Next to step 5, Back four times | After the first Back, the box "Cash" is chosen and the field reads `40`. After the last Back the screen is on step 1. Back again opens Start |
| GB3 | Step 1: "Skip to entering my money" | Enter opens with focus on its heading. Every field is empty and no session exists. Back (browser) returns to the guided start at step 1 |
| GB4 | Step 2: choose Cash and tick "I don't know". Choose Release card and tick "I don't know" for its amount. Step 3: choose Food, tick "I don't know" for its amount, One day "Day 2, Wed Dec 2", "Cash only". Step 6, "See my money picture" | The picture shows a partial result with the dagger and the line that says what it leaves out. "Change my money and costs": Cash's "I don't know" is checked and its box disabled, the card amount's too, and the Food row reads `I don't know`. No amount reads as zero anywhere |
| GB5 | Step 2: choose Release card | The note shows G16, G17 and G18 word for word, with no link and no phone number in it, and a plain button "Add a card fee". Press it: a group named "Release card fee" shows Amount, When and "Remove this fee". Unchoose Release card: the note and the fee group are gone. Choose it again: the fee group is back with what was typed |
| GB6 | Step 4: choose Child support, type `50`, One day, "Day 5, Sat Dec 5", "Cash only". Finish | G27 shows in step 4. The picture opens. In "Change my money and costs" the row's kind is "Court-ordered payment". The picture offers no request for Child support |
| GB7 | The privacy guard: type the seeds `731.19` in Cash, `268.43` in the card field and `412.77` as an income amount, run all six steps and "See my money picture" | No network request after the first load, no storage entry in `localStorage`, `sessionStorage`, cookies, IndexedDB, the Cache API or a service worker. `page.url()` is unchanged on every step. `history.length` rises by at most one for the screen, none for a step and one for the picture. `history.state` is `{ app: true, screen: 'guided', load: <16 hex> }` on the screen and has the same three keys on the picture. The seeds appear in no URL, state, title or log |
| GB8 | Axe at `guided/empty` (step 2 open, nothing chosen), `guided/filled` (step 6 with answers) and `guided/error` (step 6 after a failed finish, on the step with the error) | No violation at 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text, and no duplicate control name |
| GB9 | Each of the six steps at 320 by 640, with every box chosen on steps 2 to 5 | No sideways scroll. No control under 44 by 44. The progress line and the step heading are visible |
| GB10 | Press Next, then Back, on each step | After each press focus is on the heading of the step shown. The progress line reads `Step 2 of 6`, then `Step 1 of 6`, and its live region holds only that text |
| GB11 | Dana's session built through Enter and Review, then Start, then "Work on my money". Then Try a fictional example, then Start, then "Work on my money" | Enter opens in both cases, not the guided start |
| GB12 | Keyboard only: Tab to a box, press Space to choose it, Tab into its fields, Tab to Next, press Enter | The box is chosen with Space, the fields can be typed in, and Next works with Enter. Tab order is the page order. The focus ring is visible |
| GB13 | Step 3: choose Food, answer nothing. Go to step 6 and press "See my money picture" | No session is created and the picture does not open. The screen moves to step 3, shows `Step 3 needs a change before your money picture can show.`, Enter's `2 things to fix. Nothing was saved yet.` and the messages `Choose the day, or choose No date yet.` and `Choose how this can be paid.` beside Food's fields, and focus is on the first of them. Answer them, return to step 6, finish: the picture opens |
| GB14 | Go to Enter by "Skip to entering my money" and type Cash `55`. Browser Back to the guided start. Answer Cash `40` and finish | The session holds Cash `40`. Enter's slot is gone: "Change my money and costs" shows `40` |
| GB15 | Step 2: Cash `150`. Step 3: Food `10`, "Every day", "Day 1, Tue Dec 1", "Cash only". Step 4: Credit card bill, Minimum payment `40`, Due day "Day 9, Wed Dec 9", "Cash only". Finish. "Change my money and costs", tick "No card", "Review my money picture" | The picture shows the PRD's Renee figures: Day 9 end $20, Day 13 end −$20, Day 14 end −$30, first unmet need Day 12 at −$10 |
| GB16 | Step 5: choose Pay from a job and Social Security or disability | G33 shows under the boxes. Step 6 lists the one expected first and `Not counted:` for the other |
| GB17 | Step 2: Cash `100`. Step 3: Food `10`, "Every day", "Day 1, Tue Dec 1", "Cash only". Step 5: Pay from a job, Day I expect it "Day 13, Sun Dec 13", Amount `50`, Day I can use it "Day 13, Sun Dec 13", How it will be paid "Cash". Finish | The picture shows Day 11 as the first short day (−$10) and Day 13 at −$30 with the red short marks unchanged. Day 13's cell name ends `, back on track if my income arrives` and has the green ring. The key lists `Back on track if my income arrives`. Choosing Day 13 shows `If my income arrives: $20` in the panel, with Money leftover still −$30. Day 14's cell and every other cell have no ring. Axe at `picture/filled` passes at the three conditions. The lead's figure and how long it lasts are the same as with no income |
| GB18 | The same journey with the amount `20`; and with Amount "I don't know"; and with Social Security expected Day 20 (after the plan) | No ring, no key entry and no panel line in any of the three. Every figure is as in GB17 |

### Edge cases the rows above rest on

- A release card chosen with nothing typed leaves the card blank. It is not "No card", and it is never zero. Enter's "No card" is still the way to say there is none (Question 1).
- The guided start never fills Day 1, the time, a withdrawal or a confirmation of income. Enter's own defaults stand.
- A cost chosen but left unfinished blocks the finish and shows what is missing on its step. Nothing is created.
- A typed amount is copied as text. `submitEntry` parses it once, as it does for any typed amount.
- One row for each box. A second collection payment, a second bill or a second fee is added in Enter with "Add a cost".
- An income whose day is a typed "Another date" outside the plan is handled by Enter's own rules. It is not drawn, so it gives no mark.
- Reload: all guided answers and the session are lost with the page, as every draft is. The leave prompt is armed once the session exists.

## Tests whose pinned wording or path changes

| Test | Change |
|---|---|
| `start-entries.test.ts` rows for the `money` entry | The entry's destination depends on the session (`targetOf`). Its label, its description and its place in the list are unchanged |
| `e2e/start.spec.ts`, row that follows "Work on my money" to "Enter money and costs" | Follows it to the guided start, then through "Skip to entering my money" to Enter |
| The 13 other specs that press "Work on my money" and then type in Enter | Use `openEnter`. No expected value is changed |
| `e2e/support/seeded-journey.ts`, `a11y-states.ts` | Use `openEnter`; the seeded journey also visits `guided/empty` once before skipping |
| `memory.test.ts`, `resolve-entry.test.ts` | One row each (GL3, GL6) |
| `calendar-grid.test.ts`, `money-picture.test.ts`, the calendar and day panel tests | Each assertion of a whole cell, a whole key list or a whole panel model gains the new fields (`backOnTrack` false, no `ifIncome`). No expected figure is edited |
| `e2e/support/a11y-table.ts` and the coverage script | A row for `guided` |

## Readings

The ticket is built on these defaults. The owner confirms or changes each at Gate 3. None blocks building.

| Reading | Default taken |
|---|---|
| The guided start opens only when the session is empty | With any work in the session, "Work on my money" opens Enter, so the interview never overwrites a session |
| Skipping | "Skip to entering my money" is on step 1 only. Later steps are skipped by pressing Next |
| The plan length is in step 2 | The three choices Enter has, starting on 14 days as Enter does. Day 1 is today and is not asked |
| One row for each option box | A person with two collection payments adds the second in Enter |
| A release card fee is a card-only cost of kind "Another bill" | A fee charged to the card comes off the card. The person can change the way of paying and the kind in Enter |
| Rent or housing and Other bill take the kind "Another bill" | Not "Household payment I choose to make", because the site does not decide that it is voluntary |
| Child support takes the kind "Court-ordered payment" | It keeps it out of any request, which is the safe reading under FR04a |
| Collection payment takes the kind "Debt with a collector" | Not "Not sure". The coordinator's first note said "uncertain or other"; "Debt with a collector" is the closest kind that exists |
| A credit card bill takes "Credit card minimum" with the issuer left unanswered | Enter and the later hardship ticket ask who the bill is from. This ticket does not build the hardship request (tickets 18 and 19) |
| The income box does not reach the session | The domain has no income type. The box only opens the fields |
| Several incomes | The one expected first is kept. The others are listed as not counted. No domain change |
| The what-if uses the day the income can be used | The owner and the coordinator said "the day paid". An income that arrives on one day and can be used on a later day covers nothing before the later day. When no usable day is known, the expected day is used, as the calendar's existing "Pay expected" mark does |
| The mark needs the cover to last | The ring is drawn only when the what-if stays zero or above to the last drawn day. The owner's wording, "back on track by the date", would otherwise mislead on a pay that is used up the next day (row BT7) |
| A pay on the short day itself gets the mark | The short day is "on or before" the marked day. The cell then shows the hatch, the double border and the ring, each with its own text |
| A zero what-if gets the mark | `$0` is zero or above, as the coordinator said. The words say "if my income arrives" and nothing says safe |
| Mark and "I'm not sure" plans | The calendar stops at the first short day, so a later pay day is not drawn and gets no mark (Question 6) |
| The mark is not on the printed sheet | The sheet prints the same calendar by ticket 42; this ticket adds the ring to the screen only |
| The bank debit card line (G21) | Says a person can enter a bank debit card's money on the card line. Enter's label reads "Money on my release card" |
| Step state in the holder | The step number is kept in the guided slot, so a browser Back from a later screen can return to it while the session is empty |
| Strings | In one file, `guided-words.ts`, plus the two calendar strings, read by the owner at Gate 3 |

## Not in this ticket

- A bank balance, a bank account field, or any figure for money in a bank. FR03 has no bank-balance engine.
- Counting expected income in any figure, a lead, a total or a plan length. That needs the owner to change the rule file and FR03 (Question 7).
- More than one expected income in the session, a type for an income, or an income schedule that repeats. The domain has one income with one date.
- A release card guide, a link to it, a named card program or a named fee (tickets 20, authored-content rules 2 and 4).
- The hardship request for a credit card bill (tickets 18 and 19).
- Withdrawals, "Has the employer confirmed it?" and Day 1. They stay on Enter.
- A second box for the same kind of cost, a free-text name for a cost, or any text field. No name, case number or account number is asked (authored-content rule 7).
- Saving, resuming or printing the interview. A reload loses it.
- The ring on the printed week sheet.
- Animation, icons, images, a progress bar graphic, a quiz score or any result of the interview.
- A change to Enter's layout or to any figure.

## Questions for the owner

None blocks building. Each has a default, taken above.

1. A "No release card" box in step 2, so a person who has no card does not need to tick "No card" in Enter. **Default: not added.** My recommendation is to add it, because the Renee path (row GB15) otherwise needs that tick.
2. The line about a bank debit card (G21). It tells the person to enter that card's money on the card line, whose label says "Money on my release card". **Default: as written.** The alternative is to drop G21 and say only that bank money is not counted.
3. "ASAP" in the release-card note. **Default: softened** to "Asking early gives you time to decide", because an urgency claim and "to avoid fees" have no source for the person's card (authored-content rules 2 and 6). The note names no fee type for the same reason. If the owner wants the stronger line, it needs a source for a statement about the person's own card.
4. Whether the guided start should also open when the session already holds work. **Default: no.**
5. More than one income. **Default: the one expected first is kept** and the others are listed as not counted, with no domain change. The alternative is a list of incomes, which touches `Session.income`, its two commands, the printed income line, the week sheet and every test that reads `session.income`. It is a separate ticket with its own size.
6. Marks the default leaves out: the ring on the printed sheet, and a ring in an "I'm not sure" plan, where the calendar stops at the first short day and so cannot draw a later pay day. The alternative for the second is to draw on past the first short day as far as the marked day when an income is known, which changes the 2026-12-04 decision that an unsure plan draws to the first short day. **Default: neither.**
7. Counting expected income in the figures. The owner's words are "to calculate budget". Product invariant 2 says expected pay never enters a usable total, and FR03 says to project from received balances only. Both are the owner's rules and only the owner can change them. **Default: they stand,** and income appears only as the what-if. This is an open question for Gate 3, not part of this build.
8. Whether the strings should be read before Gate 3, for example on Dec 8, so a wording change does not land on the last day. **Default: Gate 3.**

## Proposed changes to DESIGN.md and CONTEXT.md

Proposed, not made. The coordinator edits both; this ticket does not touch them.

- `DESIGN.md` line 41, Colour. Replace "No cell is green, red or ticked, and a cell that holds exactly $0 is neutral." with: "No cell is filled green, filled red or ticked, and a cell that holds exactly $0 is neutral. One mark is deep green: a round ring 3 pixels wide on the day expected income, if it arrived, would carry the money back to zero or above for every drawn day that follows. It is never a fill, it is named in the key as 'Back on track if my income arrives' and in the cell's name, and it is drawn only when an income has a known amount and a drawn day. It is a what-if beside the figures. No figure counts the income."
- `DESIGN.md`, Layout: after "There are no shadows, cards, ...", add: "The guided start's choices are full-width boxed rows with the same Field border as an input, not cards. A chosen box has a 3 pixel Ink border and the word Selected."
- `DESIGN.md`, Screens: a section "The guided start": six steps, one question group each, "Step N of 6", Back and Next, "Skip to entering my money" on step 1, and a last step that creates the session as Enter's Review does and opens the money picture. It asks only what Enter asks.
- `DESIGN.md`, States: the `guided` row of the table, and its reason letter.
- `CONTEXT.md`, Domain terms: "Guided start | A short set of questions before the money picture. It builds an Enter draft, creates the session through Enter's own commands and opens the picture. It is optional and stores nothing" and "Back on track day | The one calendar day where expected income, if it arrived, would carry the money to zero or above for every drawn day that follows. A what-if, never in a figure".
- `CONTEXT.md`, Key decisions: the placement and the what-if rows of the coordinator's decisions, dated 2026-12-04, with the owner's words.

## For the tickets after this one

- Ticket 34 (the acceptance walk) and ticket 35 (Gate 3) must list 43 in "Blocked by". The coordinator makes that edit; this ticket does not touch other tickets. Ticket 34 walks "Work on my money" through the guided start to the picture, and skipped.
- Ticket 31 (the privacy and no-AI audit) covers a screen that did not exist when it ran. Rows GB7 and the seeded journey are 43's own evidence, and the coordinator re-runs ticket 31's audit on the final build.
- Ticket 30 (the accessibility pass) is done. Rows GB8, GB9, GB12, GB17 and the `guided` row of the table carry the same checks for the new screen and the ring.
- Ticket 33 (the README): if it names the first step of "Work on my money", the sentence needs the guided start.
- Tickets 18 to 21 stay deferred. If 20 is built, the release-card note links to it.

## Comments

- Drafted 2026-12-04 by the planning session for the owner's three requests of the same day, from the built code in `src/ui/screens/start/`, `src/ui/screens/enter/`, `src/ui/screens/money/`, `src/packages/domain/` and `src/ui/shell/`. Nothing was built, run or committed. The quiz link was not fetched. The strings, the kinds in the mapping, the "only when the session is empty" rule, the softened release-card note, the one-income handling and the what-if rule are the coordinator's, for the owner's read at Gate 3.
- Could not determine: the exact count of Start and Enter specs that need `openEnter` beyond the 63 lines found by searching for "Work on my money" (rows that reach Enter another way, such as the card-bill or update paths, do not press it); whether the a11y coverage script accepts a new reason letter without a change of its own (the builder reads `scripts/a11y-coverage.ts` first and stops and asks if it does not); and whether the week sheet's calendar reads `GridCell` in a way that the new field would change a printed result (it should not; the builder checks `sheet` rows first).
- Coordinator decision 2026-12-04, under the owner's standing instruction: in an "I'm not sure" plan, the calendar draws through the back-on-track day too (up to 180 days), when an expected income with a known amount would carry the money back to zero or above after a short day. Without this the owner's case (a short day, then pay two days later) would never show its ring. A chosen 14 or 21 day plan still draws only its own days, so a pay day after the plan gets no ring.
- DESIGN.md line 41 and CONTEXT.md key decisions were amended by the coordinator on 2026-12-04 as this ticket proposes.
- Done 2026-12-04: `vp run check` exit 0 on the working tree over c901901 (1693 unit tests in 84 files, 5 todo; export checks pass; Chromium 581 passed, 2 skipped; WebKit 579 passed, 4 skipped; a11y coverage verified, guided/partial and guided/unresolved visited).
  - Matrix: BT1-BT15, GM1-GM29, GN1-GN6, GV1-GV6, GS1-GS10, GF1-GF8, GW1-GW7, GL1-GL7, CK1-CK3, CK4c-CK4f, CK5-CK10, GB1-GB21, and privacy-audit D7 and D8. CK4, as written, is superseded by the coordinator's decision that an "I'm not sure" plan draws through the back-on-track day. Seen failing first: back-on-track, the calendar rows, guided-form, item 1's rows, GB20 and GB21. The browser rows were written after the screen.
  - Coordinator decisions under the owner's standing instruction, for the owner's read at Gate 3:
    - Under "not sure", the ring is judged through pay day + 7, and the calendar is drawn through ring day + 7, capped at 180.
    - The ring circles the date number, so the figure stays clear.
    - Income paid by direct deposit gives no ring.
    - "Work on my money" opens Enter when an Enter draft or a session holds work.
    - G27 drops "You can change its kind afterwards."
    - Several incomes keep the one expected first.
    - Collection payment maps to `collector`.
    - The release-card note says "Asking early gives you time to decide" instead of the owner's "ASAP to avoid fees" (authored-content rule 6).
  - Review: two independent reviews, correctness (reviewer agent, Opus 5.5) and privacy (reviewer agent, Sonnet). Both passed with fixes, all applied. No leak was found. Expected income enters no figure (BT14 and CK8 pin every figure with and without income).
  - Unverified: 200% text by eye, real devices, VoiceOver. Ticket 31's audit is to be re-run on the final build at Gate 3; the guided screen is in its journey (J1, D7, D8).
  - Owner questions at Gate 3:
    - counting income in figures (the rule file);
    - a list of several incomes (a domain change);
    - a "No release card" box;
    - G21's "card line" label.
