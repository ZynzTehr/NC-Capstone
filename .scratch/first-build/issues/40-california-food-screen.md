# 40: The California food screen

**What to build:** The food screen for California as a whole, in place of the San Mateo County and Indiana screens. A person presses "Start food assistance", picks "California · CalFresh", types a ZIP code or chooses a county from a list, and reads that county's official ways to apply, with only the ways its own page states. A ZIP in more than one county asks which. A ZIP the list does not hold says so and points to the county list. The county card prints as a route card. The San Mateo and Indiana records, screens and tests are removed, and the register becomes the statewide record, the 58 county records of ticket 39 and Somewhere else. Somewhere else stays the entry-only route for every other state. The ZIP is typed in the page, looked up in the page from bundled data, and never reaches an address, the history state, a request, a log, storage or a printed sheet.

The owner's words of 2026-12-03: "lets remove san mateo county, i'm not sure why that one got picked in the first place. i was looking for the state of california as a whole, i'm glad you dropped indiana. let change it to be zip code based with the ways to apply displayed so that we do not fail users. verify information". Asked whether Indiana, still in the real app, should go too: "take it out". The owner approved the mockup of the Food screen in `.scratch/first-build/team/mockups/2026-12-02-redesign/` (screen `#food`, and `SPEC.md`, section "ZIP-based food assistance"). Only that screen's behaviour and wording are approved for build. The calendar redesign and the other mockup screens are not.

**Blocked by:** 39

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-03

**Baseline:** 20495e440bfc1afc6752c8937ebd28ccf9ca40c8

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Revised Plan, entry 2026-12-03 (the decision, the ZIP privacy rule and the reading of Rule 7); Content register; Sheets and print; Shared parts and accessibility; Privacy by construction; Risks and Limits. `DESIGN.md`: Screens (Choose my assistance route, Start food assistance), Words, States, Print, Ease of use (UX2, UX3), Interaction and accessibility. `.agents/rules/product-invariants.md` invariants 5 and 7; `.agents/rules/authored-content.md` rules 2, 4, 6 and 7. Ticket 39: the records, `lookupZip`, `countyChoices`, `countyView`. Tickets 07 and 08 for the screen, the route card and the tests this ticket replaces, and ticket 38 for `wayBack` and the preview buttons.

- [x] `register.ts` is `[california, ...californiaCounties, somewhereElse]`: 60 records. `records/san-mateo.ts` and `records/indiana.ts` are deleted, with every import of them. `routes()` lists `california` then `somewhere-else`, because a county record is not a route record. Rows RG1, RG2, RG3, RG9.
- [x] `somewhere-else` is version 2. Its one changed line is `chooserLines[1]`: `This choice also covers every other California county.` becomes `This choice is for places outside California.` Nothing else in the record changes. Rows RG4, RG5.
- [x] The chooser reads `California · CalFresh` and `Somewhere else`, in that order, each with its tier line and its lines, then the release-card block as before. Rows RG2, K1.
- [x] `Subject` gains `county: string | null`, `emptySubject.county` is `null`, and choosing California from the chooser sets `{ place: 'california', county: null }`. The history entry state is unchanged: no county and no ZIP is ever written to it. `foodCanShow` is true when `place` is a route record and, when `county` is set, a county record. Rows U1, U2.
- [x] The California screen shows, with no ZIP typed and no county chosen: the heading, the purpose line, the ZIP box and the county list, the offer of the blank assistance worksheet (once ticket 21 adds it), the food section, the source index and the buttons, in that order. A person reaches the worksheet and the food finder with nothing typed. Rows K2, K22.
- [x] A ZIP of five digits that one county holds shows that county's card. A ZIP in more than one county asks "Which county do you live in?" with one button for each county, largest land share first. A ZIP the list does not hold shows the notice with the county list beside it. Fewer than five digits on a press of "Show the ways to apply" shows the error beside the field and clears nothing else. Rows K3 to K8.
- [x] "Choose my county instead" opens the 58 counties by name. Choosing one shows that county's card and empties the ZIP box. Focus stays in the list, so typing letters to find a county still works, and the status line announces the card (changed 2026-12-03 by the owner: moving focus on every change broke keyboard type-ahead, WCAG 3.2.2). Rows K9, K24.
- [x] The county card shows only the ways ticket 39's record holds, in the order of The county card below, each with its caution when it has one, the statewide rows from `california`, the proof fold, the read note when the record has one, the checked line, the two footer lines and the buttons. A way a county's page does not state is absent, and nothing stands in its place. Riverside shows its four ways, with the office list link on its mail, fax and in-person rows. A county with no way of its own would show the statewide ways, the line S14 and the state's county list; none of the 58 is such a county, so that case is proved on ticket 39's entry-only fixture (row SH4) and is not driven in a browser. Rows K10 to K13.
- [x] A stale or withdrawn county shows the warning or the notice and its official sources in place of its ways, as ticket 39's view gives them. A stale or withdrawn statewide record does the same for the statewide parts. Day 30 is current and day 31 is stale, read again each time the screen opens. Rows K17 to K19, U7.
- [x] Every outside link on the screen goes through the one link component: new tab, no referrer, no opener, no address that carries user data, the "Link not working?" line directly after it, and, when work is in memory, the print-or-copy line before it. Opening one changes no status. Rows K14, K15.
- [x] `Print this route card` shows with a county card and builds the county card sheet from the same view as the screen. `Print the food checklist` shows on the California screen with or without a county, while `california` is current, and builds the checklist from `california`. When `california` is stale or withdrawn the checklist button is not shown, as ticket 08's stale view has none, and with no county chosen no print button shows. A county card, current or stale, keeps `Print this route card`. Both previews carry `Back to food assistance` from ticket 38, and it opens the same page the sheet was built for. The ZIP is on no sheet. Rows K16, K17, K23, K30 to K39, SH1 to SH9, U3 to U6.
- [x] The ZIP never reaches an address, the history state, `document.title`, a request, a log, an error report, `localStorage`, `sessionStorage`, a cookie, an IndexedDB database or a printed sheet. A ZIP alone is not work: it does not arm the browser's leave-page prompt, and it is gone on leaving the screen. A ZIP that is pasted is read the same way as one that is typed. Rows K20, K21, K40, U8.
- [x] The ZIP box and the county list work by keyboard alone, have names, hints and errors a screen reader reads, and keep a visible focus ring. The page has no sideways scroll at 320 and 1280 pixels wide, every control is at least 44 by 44, and it works at 200 percent text size. Rows K22, K25, K26, K27.
- [x] The About screen gains the section `ZIP codes`, as written under Strings. Row K28.
- [x] The unit and browser tests of San Mateo, Indiana and Second Harvest are removed or rewritten as the table under Tests this ticket replaces lists, and none is edited to pass: an expected value changes only because the owner's decision of 2026-12-03 changes what is true. Every old row that has no row below is named in that table with the reason. The Dana and Renee tables are not touched. Rows RG1 to RG11, SH1 to SH9, U1 to U8, K1 to K41.
- [x] The browser suite `food-california` (`e2e/food-california.spec.ts`) and the edited suites `food-entry-only`, `guest-paths` and `week-sheet` run in Chromium and WebKit under the privacy guard and the accessibility fixture, and pass in `vp run check`. `e2e/food-maintained.spec.ts` is deleted, and each of its rows is either replaced by a K row or retired, as the table under Tests this ticket replaces says. The rows of `food-california` fix the browser clock to `2026-12-03` with `page.clock.setFixedTime`, except K18 and K19, which set their own. The edited suites keep their clock.
- [x] The first load stays under the limit that `scripts/check-export.ts` reads from `FIRST_LOAD_LIMIT_BYTES` in `scripts/export-checks.ts` (200,000 bytes gzip) with the 58 county records and the ZIP table bundled. The Done note records the gzip size of the first load (it was 110,511 bytes at ticket 36). If the limit is passed, the ticket stops and asks the owner: nothing is cut and nothing is loaded lazily on the agent's own word.
- [x] The county card sheet prints on at most 5 pages in Chromium, and the shortest card (San Bernardino County) on at most 3 (the owner raised both caps on 2026-12-03), with no section split across pages and the 320 pixel preview intact. San Bernardino County is the shortest because the research gives it the fewest ways, two (phone and in person, with 80 characters of text), tied with Tulare County (phone and fax, 84 characters); Riverside was the shortest before its values were read on 2026-12-03 and is no longer. The 4 is the page count recorded for ticket 08's San Mateo card, which the owner saw at Gate 1. The mockup says one letter page, which no ticket has measured. The count is recorded as the annotation `pdf-pages` and in the Done note. If a count is over its cap, the ticket stops and asks the owner and cuts no authored text. Row K39.
- [x] No fee, deadline, timing, eligibility statement or office hour is added. Only the strings in this ticket and in ticket 39 are new. The working name of the site appears in no file this ticket adds or changes.
- [x] Every row of the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers, and lists what is unverified.
- [x] Expected values are literals from the strings in these two tickets, from the research through ticket 39's pinned table, or plain counts of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Order of work

A session may stop at the end of a part and write a Paused line. `vp run check` is run when all parts are done.

1. Part A, the shell: `Subject.county`, `can-show.ts`, the chooser, `navigate('food', ...)`.
2. Part B, the screen: `california-food.tsx` and its parts, the strings, the styles.
3. Part C, the sheets: `countyCardSheet`, the checklist for `california`, `buildSheet`, `wayBack`.
4. Part D, the swap: `register.ts`, the deleted records, `somewhere-else` version 2, the migrated unit tests.
5. Part E, the browser suites and the About section.

## The screen

Top to bottom, for `place` `california`. Every heading, label and line is a string under Strings or in ticket 39. A heading is focused when the screen opens (the app's rule), not the ZIP box.

1. `Start food assistance`, the screen heading (`h1`).
2. The purpose line, `california.intro[0]`.
3. A `form` with no `action`, no `method` and no field `name`, so that a native submit would carry nothing. The submit handler stops the default action. It holds the ZIP box (label, hint, the error line) and the button `Show the ways to apply`, then, as its own labelled field, the county list.
   - The ZIP box is `type="text"`, `inputmode="numeric"`, `pattern="[0-9]{5}"`, `autocomplete="off"`, `autocapitalize="off"`, `autocorrect="off"` and `spellcheck="false"`, as every field of the app is. It has no `maxlength`: the change handler cuts what it is given. It is described by the hint and by the error line when one shows. It never has the name `postal-code` or `zip`.
   - Typing and pasting keep only digits, and then only the first five. The value is cut in the handler, so a paste of ` 94401` or `94401-1234` shows `94401` and one of `94401-1234` does not leave `944011`. The value is React state of this screen and nowhere else. It is not in `Subject`, the session, the history entry or the title.
4. A visually hidden status line (`role="status"`), then the result region. Exactly one of these is in the result region:
   - nothing;
   - the notice `Which county do you live in?`, which is a `role="group"` named by its heading, with one button for each county;
   - the notice `ZIP code {zip} is not in the California list.`;
   - the county card.
5. The offer of the blank assistance worksheet, which ticket 21 adds. It is built from no place and needs no typing.
6. `Food needed before benefits arrive`: `california.foodNow`, the lines of S11 and the link `Open the food bank finder`.
7. The buttons, each on a line of its own: `Print this route card` (only with a county card) and `Print the food checklist` (only while `california` is current). Ticket 22 adds `Record what happened` directly after them.
8. The source index (`SourceIndex`): the county's sources, if a county card shows, then `california`'s, then the Census link of the ZIP table (`zipTableSource.link` of ticket 39), labelled `US Census Bureau: 2020 ZCTA to County Relationship File`. Each address is written out. An address already listed is not listed again. A county's link and a statewide link can be one address: an entry-only county's `state-county-list` and `california`'s `county-list` are the one address `https://www.cdss.ca.gov/county-offices`, listed once, with the county's sources. No shipped county is entry-only, so row SH4 proves it on ticket 39's entry-only fixture.
9. `Choose a different place`.

### How the box and the list work together

| Event | Result |
|---|---|
| A digit is typed and the box then holds fewer than 5 | A result that came from a ZIP, or from a choice among counties, is cleared. A card that came from the county list stays. No error shows |
| The fifth digit is typed | `lookupZip` runs. `one` shows the card with the chip `ZIP {zip}`. `several` shows the notice. `unknown` shows the notice. Focus stays in the box. The status line reads the new state |
| `Show the ways to apply` is pressed, or Enter is pressed in the box, with 5 digits | The same lookup. Focus moves to the heading of what appeared: the card's `h2`, or the notice's `h2` |
| The same press with fewer than 5 digits | The error `Enter the 5 digits of your ZIP code.` shows beside the box, `aria-invalid` is `true`, and nothing else changes |
| A county is chosen in the list | The card shows with the chip `You chose this county`. The ZIP box is emptied and the error is cleared. Focus moves to the card's heading |
| A ZIP lookup shows a card, the choice among counties or the unknown notice | The county list is set back to `Choose a county`, so a card or a notice never sits beside a list that names another county. Choosing a county in the list afterwards works as in the row above |
| A county button in the notice is pressed | The card shows with the chip `ZIP {zip}, you chose this county`. Focus moves to the card's heading |
| `Not your county? Choose another` is pressed | Focus moves to the county list. Nothing else changes |
| The list is set back to `Choose a county` | A card that came from the list goes. A card that came from a ZIP stays. Nothing else changes |
| The screen is left and opened again | The box is empty and no card shows, unless the screen was opened by `Back to food assistance` from a route card preview, which shows that county's card with no chip and an empty box |

### The county card

The card is `countyView` of ticket 39 joined with `route('california', today)`. Its heading is `CalFresh, {name}` (`h2`, `tabindex="-1"`), and under it the agency line. Chips follow, as above. Then, in this order:

1. `Apply on the official website`: the lines of `california`'s online channel (S3) and the link `Open BenefitsCal`.
2. `Paper and other ways to apply`: the county's `Phone`, `Mail`, `Fax` and `In person` rows, each only if the county has it, each with its caution beneath it in its own paragraph; then `Paper form` (S10 and the link `Open form CF 285`); then `California CalFresh line` (S5 and S6). Then the `more` line with its link. When the county has no way of its own, the line S14 comes before the `more` line.
3. `If the county asks for proof`: a button named `Show the options` with `aria-expanded`, set to `false` on arrival, that controls (`aria-controls`) a region with the `hidden` attribute while closed. The region holds the proof lines and links, or S15. Enter or Space on the button toggles it and `aria-expanded` follows. The screen is not printed as it stands: printing goes through the sheet, which always holds the proof text.
4. The read note when the record has one.
5. `Official sources checked {date}.` and then the two lines S20 and S19.
6. The button `Not your county? Choose another`.

A row's lines are text. A row's links (the addresses ticket 39 moved out of a value) are `ExternalLink`s that follow the lines, labelled as the record labels them. The county's own page is linked once, in the `more` line. No list links one address twice.

When the county is stale, its card is the heading, the agency line is dropped, and the warning and the sources replace items 1 to 4. When it is withdrawn, the notice replaces them. Items 5 and 6 stay. When the statewide record is stale or withdrawn, items 1 and the paper form and state line of item 2 and the food section are replaced by its warning or notice and its sources. The two warnings are separate blocks, each under its own heading. They can hold the same sentence.

## Strings

Written here and owned by this ticket. The owner reads each at Gate 3. Ticket 39's strings S1 to S21 are on the screen as well. `{zip}` is the five digits as typed. `{name}` is the county's name, `San Mateo County`.

| Id | Where | Text |
|---|---|---|
| F1 | ZIP box label | ZIP code |
| F2 | ZIP box hint | Stays on this device. Nothing is saved or sent. |
| F3 | Button | Show the ways to apply |
| F4 | County list label | Choose my county instead |
| F5 | County list first option | Choose a county |
| F6 | ZIP error | Enter the 5 digits of your ZIP code. |
| F7 | Several, heading | Which county do you live in? |
| F8 | Several, line | ZIP code {zip} is in more than one county. |
| F9 | Several, button group name | Counties |
| F10 | Unknown, heading | ZIP code {zip} is not in the California list. |
| F11 | Unknown, line | This page covers California. Choose your county from the list above and the ways to apply appear. |
| F12 | Card heading | CalFresh, {name} |
| F13 | Chips | ZIP {zip} / You chose this county / ZIP {zip}, you chose this county |
| F14 | Button | Not your county? Choose another |
| F15 | Status line, one | Showing the ways to apply for {name}. |
| F16 | Status line, several | ZIP code {zip} is in more than one county. Choose your county. |
| F17 | Status line, unknown | ZIP code {zip} is not in the California list. |
| F18 | Link label for the Census file | US Census Bureau: 2020 ZCTA to County Relationship File |
| F19 | About, heading | ZIP codes |
| F20 | About, first line | The ZIP list comes from US Census areas. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line. If yours is missing or looks wrong, choose your county from the list. |
| F21 | About, second line | The list is built from the US Census Bureau's 2020 ZCTA to County Relationship File. A ZIP code is not an address. The one you type stays on this device. |
| F22 | `somewhere-else` `chooserLines[1]` | This choice is for places outside California. |

Reused unchanged: `Start food assistance`, `Apply on the official website`, `Paper and other ways to apply`, `Food needed before benefits arrive`, `Print this route card`, `Print the food checklist`, `Choose a different place`, `Back to food assistance`, `Official sources checked {date}.`, `Official starting point only`, `Reviewed application navigation`, the checklist's strings, the route card's strings and the new-tab, link-not-working and print-or-copy lines of the link component.

The chooser's California entry reads `California · CalFresh`, the tier line `Reviewed application navigation`, and `california.chooserLines` (S1). The entry for Somewhere else is as before, with the line F22.

## The route card sheet

`routeCardSheet` stays for Somewhere else, with its stale and withdrawn branches as ticket 08 wrote them. It is never built for `california`, because a card needs a county (`sheetCanShow` is false for `routeCard` with `ref` `california`, row U4), so no row builds it for `california`. A new `countyCardSheet(county: CountyView, state: RouteView, input)` builds a county's card from the same two views as the screen, so the two cannot disagree.

| Part | Content |
|---|---|
| Title | `Food assistance route: {name}, California · CalFresh` (ticket 08's prefix and the record's place and program) |
| Status section | The tier heading, the checked line, the warning or notice when there is one, the agency, the read note when there is one |
| `Ways to apply` | `Online` with S3 and the BenefitsCal address; then each of the county's rows with its lines, its caution and its addresses written out; `Paper form` with S10 and the CF 285 address; `California CalFresh line` with S5 and S6; the `more` line with its address |
| `If the county asks for proof` | The proof lines and addresses, or S15. Always open: a sheet has no fold |
| `Food needed before benefits arrive` | S11 and the address of the food bank finder |
| `Official sources` | The county's sources, then `california`'s, each address once (an entry-only county's `state-county-list` and `california`'s `county-list` are one address; proved on the fixture, row SH4) |
| `My notes` | The two write-in lines and the limits, as ticket 08 has them |
| Footer | `siteUrl`, `printDate`, versions `[{ id: <county id>, version }, { id: 'california', version }]` |

The section ids are `status`, `ways`, `proof`, `foodNow`, `sources` and `notes`. `pages` is null when ticket 09 shipped its default mechanism. If ticket 09 shipped the fallback, `pages` is `[['status', 'ways'], ['proof', 'foodNow'], ['sources', 'notes']]`, with the ids of left-out sections removed and an empty list dropped, as ticket 08 does for its route card. The sheet holds no ZIP. A stale or withdrawn county prints the status, the warning or notice, the sources and the notes only, as ticket 08's stale card does. The food checklist for `california` is ticket 08's checklist with `head.place` `California` and the address of the food bank finder.

`buildSheet` reads `subject.ref` as a route id or a county id: a county id builds the county card, `california` and `somewhere-else` build the existing sheets. `sheetCanShow` for `routeCard` with `ref` `california` is false, because a card needs a county. `wayBack` for `routeCard` with a county id is `{ label: 'Back to food assistance', to: 'food', subject: { place: 'california', county: <id> } }`. For `foodNowChecklist` with `california` it is the same with `county: null`. For `somewhere-else` it is as before.

## Target files

| File | Change |
|---|---|
| `src/packages/content/register.ts` | `[california, ...californiaCounties, somewhereElse]` |
| `src/packages/content/records/san-mateo.ts`, `records/indiana.ts` | Deleted |
| `src/packages/content/records/somewhere-else.ts` | `version: 2` and F22 |
| `src/packages/content/records/food-checklist.ts` | The comment reads `One checklist serves every place.` No string changes |
| `src/ui/shell/memory.tsx` | `Subject.county`; `emptySubject` |
| `src/ui/screens/routes/routes.tsx` | Chooser button sets `{ place: id, county: null }` |
| `src/ui/screens/food/can-show.ts` | Place and county checks |
| `src/ui/screens/food/food.tsx` | Calls the California screen for `california`; the rest is the Somewhere else screen as before |
| `src/ui/screens/food/california-food.tsx`, `zip-form.tsx`, `county-card.tsx`, `california-food.module.css` | New |
| `src/ui/screens/about/about.tsx` | Section `ZIP codes` (F19 to F21) |
| `src/packages/sheets/county-card.ts` | New. `countyCardSheet` |
| `src/packages/sheets/route-card.ts`, `food-checklist.ts` | Unchanged apart from what the new sheet reuses |
| `src/ui/screens/preview/build-sheet.ts` | County ids; `wayBack` as above |
| `src/packages/content/route-content.test.ts` | Rows RG1 to RG11, and the old rows as the table under Tests this ticket replaces says. The test names change from `R1` to `RG1` and so on, so a later ticket finds them by the new id |
| `src/packages/sheets/route-card.test.ts` | Rows SH7 and SH8 (the checklist, and the Somewhere else card). Its old rows K1 to K8 are retired and their ids are not reused, so no later ticket mistakes them for the browser rows K1 to K41. The table under Tests this ticket replaces maps each |
| `src/packages/sheets/county-card.test.ts` | New. Rows SH1 to SH6 and SH9 |
| `src/ui/screens/preview/build-sheet.test.ts` | Rows U3 to U6: `san-mateo` becomes `ca-san-mateo` or `california` as each row says |
| `src/ui/screens/food/can-show.test.ts` | Rows U1, U2 |
| `e2e/food-california.spec.ts` | New. Rows K1 to K41 |
| `scripts/removed-places.test.ts` | New. Row RG8. It reads every tracked file under `src`, `e2e` and `scripts` with `node:fs` and skips its own file, which holds the strings it searches for |
| `scripts/check-export.ts` and any address check that exists when this ticket is built | If one rejects the ZIP table's `link`, it is changed to accept that one address and no other. If none does, nothing changes. `e2e/support/register-addresses.ts` does not exist yet (ticket 19 builds it) and ticket 29 changes it |
| `e2e/food-maintained.spec.ts` | Deleted |
| `e2e/food-entry-only.spec.ts`, `e2e/guest-paths.spec.ts`, `e2e/week-sheet.spec.ts` | The lines the table under Tests this ticket replaces lists. This ticket owns the guest-paths edits (rows G2, G3, G7 and G10); ticket 12 does not make them |

## Tests this ticket replaces

Every old row that names San Mateo, Indiana or Second Harvest, or that counts the register, is in this table with what happens to it. A row not in this table keeps its text.

### `route-content.test.ts`

Ticket 08 wrote rows R1 to R10 here, with C1 to C16 from ticket 07. This ticket retires the ids R1 to R10 of that file and writes the rows RG1 to RG11 in their place, so that ticket 40's own rows and the old ones never share an id. A later ticket that says R1, R2, R8, R10, C13 or C15 of this file reads the row below it is mapped to.

| Old row | What happens |
|---|---|
| C1 (`validateRegister()` finds nothing) | Stays. It is row RG7 as well |
| R1 (the ids, in order) | Becomes RG1 |
| R2 (exactly the eight addresses) | Becomes RG9 |
| R3 (`routes` lists three choices) | Becomes RG2 |
| R4 (the San Mateo view) | Becomes RG3, for `california` |
| R5, R6 (the Indiana view; Indiana has no proof-return detail) | Removed with Indiana |
| R7 (no county inherits San Mateo, and San Mateo holds nothing of Indiana) | Becomes RG5 and RG6 |
| R8 and C15 (no text string of any record holds a digit) | Becomes RG10 |
| R9 (San Mateo is current on day 30 and a fallback on day 31) | Moves to ticket 39's CV7 and to row U7. For `somewhere-else`, C6 stays as it is |
| R10 and C13 (`checkContent` reports a stale record, never a withdrawn one, and a date after today) | Becomes RG11 |
| C5, C6, C7, C8, C9, C10, C11, C12, C16, `the source index puts the primary source first`, `badUrl on an address with a user name`, `a route with no channel is empty text` | Stay. C5 and C6 read `somewhere-else` version 2 |

### Other unit files and the browser suites

| Old row or file | What happens |
|---|---|
| `route-card.test.ts` K1 to K8 | Retired as ids, and not reused. Old K1 and K2 (the San Mateo card and its four addresses) become SH1 and SH2 in `county-card.test.ts`. Old K3 (the Indiana card) is retired with Indiana. Old K4 (the Somewhere else card) becomes SH8. Old K5 (a stale San Mateo card) becomes SH6. Old K6 (the checklists) becomes SH7, for `california` and for Somewhere else. Old K7 (a stale or withdrawn view has no checklist) is kept inside SH7. SH3, SH4, SH5 and SH9 are new |
| `build-sheet.test.ts` lines that name `san-mateo` | `ca-san-mateo` for a card, `california` for a checklist, as rows U3 to U6 say |
| `e2e/food-maintained.spec.ts` M1 | Replaced by K1 |
| M2, M3, M4 (the San Mateo screen, its links, Enter on the apply link) | Replaced by K3, K14 and K15 |
| M5, M6 (the Indiana screen and its absent proof block) | Retired with Indiana |
| M7 (Somewhere else has the print buttons and nothing of San Mateo) | Replaced by K29 |
| M8 (Enter on the Indiana forms link) | Replaced by K15, for the CF 285 link |
| M9 (the San Mateo route card previews and prints) | Replaced by K16 |
| M10 (Print calls print once; Back returns to the food screen) | Replaced by K30 |
| M11 (the Indiana and Somewhere else route cards) | The Somewhere else half is replaced by K31. The Indiana half is retired |
| M12 (the food checklist for San Mateo and Indiana) | Replaced by K32, for `california` and Somewhere else |
| M13 (a stale San Mateo screen keeps only the sources and the route card) | Replaced by K18 |
| M14 (on day 30 the San Mateo screen shows no warning) | Replaced by K19 |
| M15 (no food screen offers a worksheet) | Retired. Ticket 21 adds the offer and its rows A3, A10 and A12 check it |
| M16 (Back after choosing another place shows the place the holder has) | Replaced by K33 |
| M17 (a checklist button pressed after the route went stale lands on Start) | Replaced by K34 |
| M18 (Back to a copy entry whose sheet has nothing to copy lands on Start) | Replaced by K35 |
| M19 (neighbouring foot actions do not touch) | Moved unchanged as K36. It is about Start and holds no place |
| EU19 (a route card preview leads back to its own food page) | Replaced by K16 and K17 |
| EU20 (a food checklist preview leads back to its own food page) | Replaced by K37 |
| EU21 (the way back opens the place the sheet was built for, not a place opened after it) | Replaced by K38, with U6 the unit half |
| `e2e/food-entry-only.spec.ts` F2 | `main button` reads `['California · CalFresh', 'Somewhere else', 'Back to start']`, and the Somewhere else line reads F22 |
| `e2e/guest-paths.spec.ts` constants `SM_APPLY`, `SM_VERIFY`, `SECOND_HARVEST`, `IN_SNAP`, `IN_FORMS`, `SM_PLACE` and `IN_PLACE` (lines 13 to 20) | Removed. `CALIFORNIA` is `California · CalFresh` and the county page address is read from the register |
| `guest-paths.spec.ts` G2 | G2 becomes: California, the county list, `San Mateo County`, a link to the county page, a link to BenefitsCal and the food bank finder, the date checked |
| `guest-paths.spec.ts` G3 | Removed with Indiana |
| `guest-paths.spec.ts` G7 (the long test) | Its G2 step presses `California · CalFresh` and chooses `San Mateo County`, and checks the county page link. Its G3 step is removed. The visit order of the places follows |
| `guest-paths.spec.ts` G10 (every screen and state passes the accessibility checks) | The place loop `[ELSEWHERE, SM_PLACE, IN_PLACE]` becomes: Somewhere else (`food/outside-link`, as before); California empty (`food/empty`); California with `San Mateo County` chosen (`food/filled`). Labels come from the closed list of `e2e/accessibility-fixture.ts`, which this ticket does not change |
| `e2e/week-sheet.spec.ts` lines 388 and 404 | `getByRole('button', { name: /^California/ })`, then the county list |

## I/O and edge cases

The browser rows run in Chromium and WebKit unless a row says otherwise. Pinned values are ticket 39's.

| Row | Input or state | Expected outcome |
|---|---|---|
| RG1 | `register.map((record) => record.id)` | `['california', ...the 58 county ids in name order, 'somewhere-else']`, 60 ids |
| RG2 | `routes('2026-12-03')` | Two choices: `california` (place `California`, program `CalFresh`, tier heading `Reviewed application navigation`, lines S1) and `somewhere-else` |
| RG3 | `route('california', '2026-12-03')` | A `maintained` view. `head.place` `California`; first channel `online`; `foodNow.link.url` `https://www.cafoodbanks.org/find-food/`; `sourceIndex` starts with `state-calfresh` |
| RG4 | `route('somewhere-else', '2026-12-03')` | An `entryOnly` view, `head.version` 2, `intro` and `channels` as before, and the chooser line F22 |
| RG5 | The text of `somewhere-else` | Holds none of `calfresh`, `benefitscal`, `san mateo`, `indiana`, `second harvest`. Holds `California` once, in F22 |
| RG6 | The text of every county record against the other 57 | No phone number, mail address or fax number of one county is in another's, with one exception, written in the test as a literal: the phone number `877-847-3663`, which `ca-modoc` and `ca-san-luis-obispo` each hold by the research's own value (it is the state's line). Any other overlap fails the test. The test does not collect what it finds. No mail address and no fax number is shared |
| RG7 | `validateRegister()` and `checkContent('2026-12-03')` on the shipped register | `[]` each |
| RG8 | A search of `src`, `e2e` and `scripts` for the removed things: the id `'san-mateo'` not preceded by `ca-`, `sanMateo`, `records/san-mateo`, `records/indiana`, `indiana` as an id or a symbol, `second-harvest`, `Second Harvest`, `shfb.org`, `in.gov` and `SM_`, `IN_` constants of the old tests | No hit. `Indiana` as a word is allowed only in a test that asserts its absence (RG5, K29, ticket 39's CA6) and the sentence of ticket 39 that says no record names it. `ca-san-mateo`, `San Mateo County` and `smcgov.org` are allowed in the county's own record, ticket 39's tests, `build-sheet.test.ts`, `county-card.test.ts`, `county-view.test.ts`, `food-california.spec.ts` and `guest-paths.spec.ts`. The search is `scripts/removed-places.test.ts`, which skips its own file. It matches `sanMateo` as a whole word in that letter case, so ticket 39's export `caSanMateo` is not a hit |
| RG9 | The distinct addresses of every record of the shipped register that is not `california` and not a county record, read as `register.flatMap((record) => ('links' in record && record.kind !== 'county' && record.id !== 'california' ? record.links.map((link) => link.url) : []))` | Exactly `ADDRESS_FOOD` and `ADDRESS_DIRECTORY` (`https://www.usa.gov/emergency-food-assistance`, `https://www.usa.gov/state-social-services`): two entries, two distinct. Later tickets append their own addresses to this list, as they appended to the old eight. The addresses of `california` are pinned by ticket 39's CA5 and those of the counties by CA11 and CA12. Every address of the whole register passes `validateRegister` |
| RG10 | No text string of any record that is not `california` and not a county record holds a digit, scanned as the old row R8 and C15 scanned it (the same `skip` keys) | None does. `somewhere-else`, and the records that later tickets add, hold no digit. `california` and the county records are read by ticket 39's CA3, CA11, CA12 and CA19 instead, because they hold phone numbers, the state line, P.O. Box ZIP codes and `58` and `711` |
| RG11 | `checkContent('2026-12-25')`, `checkContent('2026-12-26')`, `checkContent('2027-01-02')`, `checkContent('2027-01-03')`, `checkContent('2026-11-20')` and `checkContent('2026-12-26', [planted({ withdrawn: true })])` on the shipped register | `[]`; one `stale` problem, `somewhere-else`, `daysOld` 31; one `stale` problem, `somewhere-else`, `daysOld` 38; 60 `stale` problems, the 59 California records with `daysOld` 31 then `somewhere-else` with `daysOld` 39, in register order; 60 `checkedAfterToday` problems; `[]`. Ticket 32 later replaces the dates by `lastCurrentDay` and `firstStaleDay` of each record |
| U1 | `foodCanShow` with `place` `california`; `place` `california`, `county` `ca-alameda`; `place` `california`, `county` `nope`; `place` `ca-alameda` (a county is not a route record); `place` null | true; true; false; false; false |
| U2 | `emptySubject` | `{ place: null, county: null, costId: null, sheet: null }`. Choosing California from the chooser sets `place` `california` and `county` null |
| U3 | `buildSheet({ kind: 'routeCard', ref: 'ca-san-mateo' }, ...)` | The county card sheet of rows SH1 to SH6 |
| U4 | `sheetCanShow` for `routeCard` with `ref` `california`; with `ca-alameda`; for `foodNowChecklist` with `california`; with `somewhere-else` | false; true; true; true |
| U5 | `wayBack` for each of the eight kinds, and the two route kinds with `ref` `ca-san-mateo`, `california`, `somewhere-else` and null | The card with `ca-san-mateo`: `{ label: 'Back to food assistance', to: 'food', subject: { place: 'california', county: 'ca-san-mateo' } }`. The checklist with `california`: the same with `county: null`. With `somewhere-else`: `{ place: 'somewhere-else' }`. With null: null. The other six kinds as ticket 38 has them |
| U6 | A route card for `ca-san-mateo`, then `ca-alameda` opened after it, then `Back to food assistance` on the first | The first sheet's county |
| U7 | `route('california', '2027-01-03')` and `countyView('ca-alameda', '2027-01-03')` | Both `staleFallback` with `staleMaintainedWarning` and `December 3 2026`. At `2027-01-02` neither |
| U8 | A test of the leave rules with a ZIP typed and nothing else in memory | No leave-page prompt is armed |
| SH1 | `countyCardSheet` for `ca-san-mateo` at `2026-12-03` | Title `Food assistance route: San Mateo County, California · CalFresh`. Sections in the order of The route card sheet. The ways section holds the four pinned San Mateo rows from ticket 39, the BenefitsCal address, the CF 285 address and S5 and S6. `footer.versions` is `[{ id: 'ca-san-mateo', version: 1 }, { id: 'california', version: 1 }]` |
| SH2 | The same sheet's text | Holds the addresses `https://www.smcgov.org/hsa/apply-calfresh`, `https://www.smcgov.org/hsa/apply-mail-phone-or-fax`, `https://www.smcgov.org/hsa/submit-verifications`, `https://www.smcgov.org/hsa/office-locations`, `https://benefitscal.com`, `https://cdss.ca.gov/Portals/9/FMUForms/A-D/CF285.pdf` and `https://www.cafoodbanks.org/find-food/`, each written out. Holds no ZIP, no `Second Harvest` and no `shfb` |
| SH3 | `countyCardSheet` for `ca-sacramento` | The fax row holds both numbers and the caution. The caution is words, not colour |
| SH4 | `countyCardSheet` for the view `countyView('ca-fixture-entry-only', '2026-12-03', [entryOnlyFixture])` of ticket 39 with `route('california', '2026-12-03')`; and `countyCardSheet` for `ca-riverside` | Fixture: no county rows; S14 and the state's county list address; the proof section holds S15; the `Official sources` section lists `https://www.cdss.ca.gov/county-offices` once. Riverside: the title `Food assistance route: Riverside County, California · CalFresh`; the ways section holds the four pinned Riverside rows of ticket 39 and the office list address `https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work` written out once; no S14; the status section holds no S16; `footer.versions` is `[{ id: 'ca-riverside', version: 1 }, { id: 'california', version: 1 }]` |
| SH5 | `countyCardSheet` for `ca-lassen`, and for `ca-ventura` | Lassen: the status section holds S16. Ventura: it holds no S16 |
| SH6 | `countyCardSheet` for `ca-alameda` at `2027-01-03`, and for a withdrawn `ca-alameda` | Only the status, the warning or notice, the sources and the notes. No `Ways to apply` and no proof section |
| SH7 | `foodChecklistSheet` for `california` | Title `Before I go for food: checklist`; the place heading `California`; the address `https://www.cafoodbanks.org/find-food/`; `footer.versions` `[{ id: 'california', version: 1 }]`. `foodChecklistSheet` takes a `RouteView`, so a county view is not an input. Of a stale `california` view (at `2027-01-03`) and of a withdrawn one it is null, as ticket 08 has it for a view with no `foodNow` |
| SH8 | `routeCardSheet` for `somewhere-else` | As ticket 08's row for it, with version 2 in the footer |
| SH9 | Every sheet of SH1 to SH7 through `findBannedPhrases` | Nothing found |
| K1 | Start, `Start food assistance` (Enter) | Heading `Choose my assistance route` is focused, one history entry is added, `main button` reads `['California · CalFresh', 'Somewhere else', 'Back to start']`. Under the first: `Reviewed application navigation` and S1. Under the second: `Official starting point only`, `Open the USAGov state agency directory. Local steps are not reviewed here.` and F22. The release-card block is as before. `a11y.check('routes/empty')` |
| K2 | `California · CalFresh` (Enter), nothing typed | Heading `Start food assistance` is focused. In order: the purpose line, the ZIP box labelled F1 with the hint F2, the button F3, the county list labelled F4 with the first option F5, the food section with S11 and the link `Open the food bank finder`, `Print the food checklist`, the source index, `Choose a different place`. No card, no `Print this route card`. `a11y.check('food/empty')` |
| K3 | Type `94401` | Within the same input, a card with the heading `CalFresh, San Mateo County`, the agency `County of San Mateo Human Services Agency`, the chip `ZIP 94401`, and the four pinned San Mateo rows. The status line reads F15. Focus is still in the box. Delete one digit: the card goes. Retype it: the card returns |
| K4 | Type `94401`, press Enter | The same card, and focus is on its heading |
| K5 | Type `944`, press `Show the ways to apply` | F6 shows beside the box, `aria-invalid` is `true`, `aria-describedby` names the hint and the error, and nothing else changed. With a card showing from the list first, the card is still there. `a11y.check('food/empty')` |
| K6 | Type `96161` | The notice F7 with F8 and two buttons, `Nevada County` then `Placer County`. Press the second: the card `CalFresh, Placer County` with the chip `ZIP 96161, you chose this county`, and focus on its heading. `93210` gives three buttons in the order Fresno, Monterey, San Benito. `93252` gives four, in the order Ventura, Kern, Santa Barbara, San Luis Obispo. `a11y.check('food/filled')` on the notice |
| K7 | Type `90000`; then `10001`; then `94119`; then `89019` (a Nevada code, left out of the table) | The notice F10 and F11 each time, with the ZIP typed in the heading. The county list stays beside the notice. Then choose `Alameda County` in the list: its card shows. `a11y.check('food/filled')` on the notice |
| K8 | Type `94401`, then change the box to `90000`. Then choose `Alameda County` in the list and type `94401` | The card goes and the unknown notice shows. The list stays on `Choose a county`. After the second part the card is San Mateo County's and the list reads `Choose a county` |
| K9 | In the closed list, with the keyboard, type `San Mateo`; then type `Yuba` | After each, the card is the named county's (`CalFresh, San Mateo County`, then `CalFresh, Yuba County`) with the chip `You chose this county`, the ZIP box is empty, focus is still on the list, and the status line names the county shown. Typing does not stop at the first county that matches the first letter (not Sacramento, not Yolo). `a11y.check('food/filled')`. Changed 2026-12-03 by the owner, who chose "Keep focus in the list" |
| K10 | The card of `Sacramento County` | The Fax row holds both numbers as ticket 39 pins them, and beneath it the caution in its own paragraph |
| K11 | The card of `Alpine County`; of `Riverside County` | Alpine: Phone, Fax and In person rows and no Mail row. Riverside: Phone, Mail, Fax and In person rows, the Phone row `1-877-410-8827, to apply by phone`, and the Mail, Fax and In person rows each followed by the link `Riverside County: office list` (`https://rivcodpss.org/dpss-office-locations-calworks-calfresh-child-care-general-assistance-medi-cal-welfare-work`); no S14 line; the `more` line S12 with the county page link; the proof fold holds S15; no read note; the source index lists the county page and the office list. Both keep `Open BenefitsCal`, the paper form and the state line. The entry-only card (S14, S13) is not driven here, because no shipped county is entry-only; row SH4 and ticket 39's row CV8 prove its text |
| K12 | The card of `Lassen County`; of `Ventura County` | Lassen: holds S16. Ventura: holds no S16, and the Mail row's caution reads `Confirm the full address with the county.` |
| K13 | The proof fold of `San Mateo County` | The button `Show the options` has `aria-expanded` `false` and its region is hidden on arrival. Enter opens it, `aria-expanded` is `true`, and it holds the pinned proof text of ticket 39. Space closes it |
| K14 | Every outside link on the card of `San Mateo County` | Each opens in a new tab with no `Referer` and no opener, each is followed by the `Link not working?` line, and none carries the ZIP. After one is opened and closed, the card, the ZIP box and the session are as they were |
| K15 | Load Dana's example, press `Back to start`, open the card of `Alameda County`, press `Open BenefitsCal` | The line `Before I open this link: print or copy my work. This page can lose it while I am away.` shows before it. The new tab's request carries no ZIP and no `Referer`. Enter on the `Open form CF 285` link opens one GET with no referrer |
| K16 | `Print this route card` on the card of `San Mateo County` | The preview of SH1. `Print this sheet`, `Back to food assistance` and `Back to start` are the buttons in that order, each on a line of its own at 320 by 640 and 1280 by 800. In Chromium only (`page.pdf` is Chromium-only, as ticket 08's `writePdf` skips WebKit) a PDF is written to `artifacts/food-california/route-card-san-mateo.pdf`. In print emulation the sheet holds the proof text. `a11y.check('sheet/filled')` |
| K17 | In the preview of K16 press `Back to food assistance` | The California screen with the card of `San Mateo County`, no chip, the ZIP box empty, focus on the screen heading |
| K18 | Clock `2027-01-03` (`page.clock.setFixedTime`), keyboard only: the card of `Alameda County` | The warning with `December 3 2026` shows in the county card, no rows, no proof fold, the county's sources written out. The statewide parts show their own warning and `california`'s sources, and no food section. `Print this route card` still shows and prints what SH6 gives. `Print the food checklist` is not shown, because `california` is stale. With no county chosen, neither print button shows. `a11y.check('food/stale')` |
| K19 | Clock `2027-01-02`, then without a reload `2027-01-03`, then the chooser and the card again | Day 30: the steps. After the second visit: the warning. The clock is read each time the screen opens |
| K20 | Type `94401`; then read `location.href`, `history.state`, `document.title`, `document.cookie`, `localStorage`, `sessionStorage`, `indexedDB.databases()` and every request the privacy guard recorded | `94401` is in none of them. The address is the origin. The guard recorded no request but the page's own files |
| K21 | Type `94401`, `Print this route card`, `Back to food assistance`, reload | The preview text holds no `94401`. After the reload the screen is Start, the ZIP box is empty, and no leave-page prompt showed at any point |
| K22 | At 320 by 640 and 1280 by 800, the empty screen and the card of `Butte County` | No sideways scroll. Every button, the list and the box are at least 44 by 44. With the root size at 200 percent the same holds |
| K23 | Keyboard only, from Start: `Start food assistance`, `California · CalFresh`, Tab to the box, type, Enter, Tab through the card to `Print this route card`, Enter, `Back to food assistance` | Every control is reached in reading order, the focus ring is visible on each, and the order is the order of The screen. No keyboard trap |
| K24 | In a card press `Not your county? Choose another` | Focus is on the county list. The card stays |
| K25 | The accessible names and roles of the box, the list, the status line, the notice, the card heading, the fold and the buttons | The box is named F1 and described by F2; the list is named F4; the status line has `role="status"`; the notice is a `group` named by its heading; the fold is a button named `Show the options` with `aria-expanded` and `aria-controls` |
| K26 | `a11y.check` for each state named in K2 to K18 and K31 | No violation. The labels are cells that ticket 30's coverage table marks visited, from the closed list of `e2e/accessibility-fixture.ts`, which this ticket does not change: `food/empty` (K2 and K5), `food/filled` (K6, K7 and K9: a result is on the screen), `food/stale` (K18) and, for a preview, `sheet/filled` (K16 and K31). `food/error` and `food/unresolved` are cells that ticket 30 marks as cannot occur, and `a11y-coverage verify` fails a label whose cell is not marked visited, so this ticket does not use them |
| K27 | The county list's options | 58 counties by name after the placeholder, in the order of `countyChoices`. A screen reader reads each as its name |
| K28 | The About screen | Holds the section `ZIP codes` with F20 and F21 |
| K29 | The chooser, `Somewhere else` | The screen is as ticket 07 gives it, with the line F22 on the chooser. No text holds `CalFresh`, `BenefitsCal`, `San Mateo` or `Indiana`. `Print this route card` and `Print the food checklist` still show |
| K30 | `Print this route card` on the card of `San Mateo County`, then `Print this sheet`; then the browser Back | `window.print` was called once and the status line reads the after-print line. Back returns to the California screen with its heading focused and the ZIP box empty. (Replaces M10.) `a11y.notApplicable('K30 repeats the preview that K16 checks')` |
| K31 | `Print this route card` on Somewhere else; and on the card of `San Bernardino County` | Somewhere else: the title `Food assistance route: Somewhere else`, `Official starting point only`, `Find my state's agency`, the directory address, `Food needed before benefits arrive`, the emergency food address and `My notes`, and no `Before a trip`. The PDF is `route-card-somewhere-else.pdf`. San Bernardino: the title `Food assistance route: San Bernardino County, California · CalFresh`, the Phone row `1-877-410-8829, to apply by telephone`, an In person row with the link `San Bernardino County: office list` (`https://wp.sbcounty.gov/tad/find-an-office/`), no Mail row and no Fax row, the proof section holds S15, and the PDF is `route-card-san-bernardino.pdf`. Both Chromium only. (Replaces the Somewhere else half of M11.) `a11y.check('sheet/filled')` for San Bernardino |
| K32 | `Print the food checklist` for California (with `Alameda County` chosen, and again with none), and for Somewhere else | The title `Before I go for food: checklist`, the place heading `California` or `Somewhere else`, `Official sources checked December 3 2026.` or `Official sources checked November 25 2026.`, the finder address `https://www.cafoodbanks.org/find-food/` or the emergency food address, the intro line, the four check rows, `What I found` and the limits line, with four list items, and no `Second Harvest`. The PDFs are `food-checklist-california.pdf` and `food-checklist-somewhere-else.pdf`, Chromium only. (Replaces M12.) |
| K33 | `Choose a different place` from the California screen, then `Somewhere else`; browser Back twice | The Somewhere else screen shows; Back shows the chooser, then the Somewhere else screen again (the holder has it), never the California screen. (Replaces M16.) |
| K34 | The California screen at `2027-01-02` with no county; set the clock to `2027-01-03` without a reload; press `Print the food checklist` | Start opens, with its heading focused, and no error screen. (Replaces M17.) |
| K35 | Open the blank week sheet, `Copy by hand instead`, `Back to the sheet`, `Back to start`; then `Start food assistance`, `California · CalFresh`, `Alameda County` in the list, `Print this route card`; then browser Back five times | Start opens with its heading focused, and no error screen. Choosing a county adds no history entry, so the count of five is as it was. (Replaces M18.) |
| K36 | Start, the buttons of its foot | Any two neighbouring buttons are apart by 8 pixels or more, or on different lines. (M19, moved unchanged.) |
| K37 | `Print the food checklist` for California with `Alameda County` chosen, then `Back to food assistance` | The buttons are `Print this sheet`, `Back to food assistance`, `Back to start`. The California screen opens with its heading focused, the ZIP box empty and no card, because the checklist is built for `california` and no county. (Replaces EU20.) |
| K38 | The route card of `San Mateo County`; `Back to start`; `Start food assistance`, `Somewhere else`; browser Back three times; `Back to food assistance` | The first Back lands on the chooser, the second on Start, the third on the preview. `Back to food assistance` opens the California screen with the card of `San Mateo County` and no chip, and Somewhere else is not shown. (Replaces EU21; U6 is the unit half.) |
| K39 | The route card PDFs of the longest cards (`Sonoma County`, `Sacramento County`, `Santa Barbara County`, `Butte County`, `Kern County`) and of the shortest (`San Bernardino County`), in Chromium only | The page count is at most 5 for the first five and at most 3 for San Bernardino, recorded as the annotation `pdf-pages`. No section is split across pages. The 320 pixel preview has no sideways scroll |
| K40 | Four steps, each starting with the ZIP box cleared and the list on `Choose a county`: paste ` 94401`; paste `94401-1234`; type `9440`; paste `abc94401xyz` | After each step the box shows, in order, `94401`, `94401`, `9440` and `94401`. Each five-digit result shows the card of San Mateo County, and the typed four digits show no card. No error shows before a press |
| K41 | In the list choose `Alameda County`, then set the list back to `Choose a county`; then type `94401` and set the list to `Choose a county` | The first card goes. The second card, which came from a ZIP, stays |

By hand, and recorded as unverified until the owner does it: a VoiceOver pass of K3, K6 and K9 in Safari, and a printed route card on paper.

## Readings

| Point | Reading used here |
|---|---|
| The chooser stays | The owner asked for it to read California and Somewhere else. The mockup goes from Start straight to the ZIP box. A person now presses Start, then California, then types: three steps where the PRD's second acceptance row says two. Owner question 6 in the spec entry asks whether Start should open the California screen directly |
| The order of sections | The approved mockup puts the proof fold inside the card and the food section after it. `DESIGN.md` UX3 puts food before the proof. The California page follows the mockup, because the proof is a closed fold of one line. UX3 stays as written for Somewhere else, and ticket 07's order stays there until the owner asks for UX3 |
| The footer lines | The card shows S20 and S19, as the mockup does. Ticket 07's three hand-off lines stay on the Somewhere else screen only |
| The chip when a person comes back from a preview | The ZIP is not kept, so the card shows without a chip. A person who wants the chip types the ZIP again |
| The leave-page prompt | A ZIP and a county choice are not work, so they arm no prompt. Owner question 7 in the spec entry asks whether the owner agrees |
| Live lookup | The lookup runs when the fifth digit is typed, as the mockup does, and on a press of the button. Focus moves only on a press, so a person typing is not moved |
| Statewide and county stale at the same time | Two blocks, one for each, and the warning can read twice. The two dates can differ after a partial re-check, so one sentence for both would be wrong |
| Start screen | Unchanged. The mockup's new Start text is not built, because the Start screen is part of the redesign the owner has not approved |
| The proof fold | The mockup used a native fold. A native fold has no `aria-expanded` and is not a `button` for Playwright, and a closed one does not print. This ticket builds a button with `aria-expanded` and a hidden region, and prints through the sheet, which always shows the proof text |
| The checklist on a stale California screen | Not shown, as ticket 08's stale view shows only the route card. A county card keeps its own `Print this route card`. Ticket 29's row D2 says the same |
| The clock of the California rows | `2026-12-03`, so the records are checked on that day and a card never reads a date after today. The browser default of `2026-12-02` stays for every other suite, which asserts nothing that depends on it. Ticket 32 keeps that line |
| The page cap of the card | At most 4 pages, the count recorded for the San Mateo card of ticket 08, and at most 2 for San Bernardino County, the card with the fewest rows in the research (two, tied with Tulare County, which has the longer text). The mockup says one page. If the owner wants one page, that is a layout request, and no text is cut to meet it. Changed 2026-12-03: the built cards measured 5 pages (Sonoma, Sacramento, Santa Barbara) and 3 (San Bernardino), mostly from the Official sources list. The owner chose "Raise the limits": the caps are 5 and 3, and shortening the card goes on the owner's later list |
| No shipped county is entry-only | After the browser read of 2026-12-03 every one of the 58 counties holds at least two ways, so the on-screen entry-only card (the line S14 and the state's county list) cannot be reached in a browser. Its text is proved by rows SH4 and ticket 39's CV8 on the entry-only fixture. The screen builds it from the same view, so this is a unit-level proof, and the Done note lists the on-screen entry-only card as unverified |
| The Census link in the source index | The source index of the California screen ends with the Census link. The link is the table's `zipTableSource.link` (ticket 39), which is not a link of any record |
| The accessibility labels | `e2e/accessibility-fixture.ts` accepts only `<screen>/<state>` with a state from its closed list, and it is not a target file of this ticket. The ZIP error is checked as `food/empty`, and the choice among counties, an unknown ZIP and a card as `food/filled`, because those are the cells ticket 30's coverage table marks visited for the food screen and `a11y-coverage verify` fails any other. If the owner wants a state of its own for each, the fixture, ticket 30's table and the States section of `DESIGN.md` change first, which is a separate decision |

## Questions for the owner

1. Does the owner want Start to open the California screen directly, with Somewhere else as a link on it, so food help stays two presses from Start?
2. Should a ZIP alone arm the leave-page prompt?

## Comments
- Done 2026-12-03: `vp run check` exit 0 on the working tree over 20495e4 (912 unit tests in 51 files; export checks pass, first load 136,633 B gzip of 200,000, with all California data in the one first-load chunk because `import()` is banned; Chromium 260 passed; WebKit 258 passed, 2 skipped: the existing P9 and K9's San Mateo half, because WebKit under Playwright ends select type-ahead at a space; a second K9 row, Yuba then Alameda, runs in both engines); matrix: RG1-RG11, U1-U8, SH1-SH9, K1-K44 tested and passing (K42-K44 added for the browser-Back fix, each seen failing first); the browser rows were written before the screen, but most were not seen red; review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes. Fixes applied: leaving the food screen clears the county, so browser Back no longer shows a stale card; an extra digit in a full ZIP box keeps the county choice; the SH address literals moved to `scripts/county-card-addresses.test.ts`, because rule B38 bans address literals under src/; owner decisions 2026-12-03: page caps raised to 5 and 3 (measured: Sonoma, Sacramento and Santa Barbara 5; Butte and Kern 4; San Bernardino 3), and a county list choice keeps focus in the list (WCAG 3.2.2); unverified: no VoiceOver pass or paper print by a person, no one has looked at the layout beyond the automated checks at 320 and 1280 px and 200% text, Safari's real type-ahead with a space, U8 only proves an empty session (K21 is the real evidence), and the RG8 exemption covers whole files.
