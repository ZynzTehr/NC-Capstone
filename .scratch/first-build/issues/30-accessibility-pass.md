# 30: Accessibility pass

**What to build:** A person using a keyboard, a screen reader, enlarged text or a narrow phone can finish every task on the site. This ticket records an automated keyboard-only run of the three core paths, adds a table of screens by states that proves each screen was checked in each state that can occur on it, and fixes what those checks find. The checks that find the faults live in the shared accessibility fixture, so every browser suite gets them. The fixes are small and are made in the shared parts: a field whose name repeats now says which field it is, a choice group's error is now read when focus lands on one of its buttons, and a box or row that repeats on a screen now says which one it is. The screens it walks and the labels it types are the ones the tickets named under Blocked by built, each listed under What this ticket takes from earlier tickets.

**Blocked by:** 17, 22, 27, 28, 39, 40, 42

**Status:** done

**Claimed by:** claude@Zynzs-MacBook-Pro, 2026-12-04

**Baseline:** 28f9b80fc43cfcae44a7ef0363b093da7c1d9d21

**Phase:** 3

**Verify:** 2

**Decision references:** spec: Experience Acceptance (the three core paths, the states list, "missing browser evidence is never recorded as a pass"), Shared parts and accessibility, Open Points (a day outside the plan is typed in a `DateField`), Testing Decisions (the `accessibility` suite, acceptance row 10), Scope control (the Dec 7 row). `DESIGN.md`: Colour, Type, Layout, States, Print, Interaction and accessibility, and the Acceptance rows on phone, zoom, keyboard, screen reader, contrast and black-and-white paper. PRD: FR09, FR10, AC10. Tickets: 06 (the fixture, `screen-ids.ts`, focus and title handling), 14 and 15 (the parts, the keyboard rows `B12` of `enter-balances` and the stop lists of `enter-costs`), 17 (request), 19 (card bill), 20 (guides), 21 (worksheet), 22 (record), 27 (Continue my work), 28 (Update from today), 29 (stale and withdrawn, the second export). Owner decisions of 2026-12-01: 2 (unreviewed typing survives Back and Forward and is dropped when the document is left), 3 (a typed date uses the browser's date input), 4 (more than one withdrawal), 7 (every print of a filled week sheet fixes the plan dates), 17 (the static bans are a tripwire).

**Changed 2026-12-03:** The owner took San Mateo County, Indiana and Second Harvest out of the build and replaced them with California-wide food assistance by ZIP code or county. The decision, the table that says how older wording is read, and the new tickets 39, 40 and 41 are in `spec.md`, Revised Plan, entry 2026-12-03. Read it first. Where this note and a row below disagree, this note wins, and a row is read through that table. A row that cannot be read that way stops the ticket, which asks the owner. This ticket changes as follows.

- The ticket waits for 39 and 40 as well. The California screen and its states are theirs.
- The chooser has two buttons, `California · CalFresh` and `Somewhere else`. Every step that pressed `San Mateo County, California · CalFresh` presses `California · CalFresh`. A step that needs a card types `94401` after it.
- **New states.** Ticket 40 visits four cells in its own suite (its row K26): `food/empty`, `food/filled`, `food/stale` and `sheet/filled`, because the fixture's closed list and this ticket's table have no cell for a ZIP error, a choice among counties or an unknown ZIP, and `a11y-coverage verify` fails a label whose cell is marked cannot occur. Those three states are checked under `food/empty` (the error) and `food/filled` (the choice and the unknown ZIP). The cells `food/empty`, `food/filled`, `food/fictional` and `food/outside-link` are the California screen: empty with no card, with a result and work held, with the fictional example loaded, and with a card's outside link. `food/stale` is the Somewhere else screen, as row D4 of ticket 29 has it, and the stale California screen, as rows D2 and D3 of ticket 29 and row K18 of ticket 40 have it. The cell `food/withdrawn` stays marked `h`, and a withdrawn county card has no cell, because no control opens one.
- Rows that name San Mateo or `san-mateo` are rewritten in place: the line of ticket 29's ids, step 3 of the journey, the `food` and `record` cells, T-A, T-B, T-K, L4, p8 and reading 10.
- No other line changes.

- [x] The browser suite `accessibility` (file `e2e/accessibility.spec.ts`) passes inside `vp run check`, under the privacy guard and the shared fixture, in Chromium and in WebKit. It adds no expected failure.
- [x] The suite walks the three core paths with the keyboard alone (rows J1 to J3): Start to food help; Start through typed money and costs, a request and its answer to a printed week sheet; and paper values typed through Continue my work, then Update from today. The only keys used are Tab, Shift+Tab, Enter, Space, the arrow keys and typing. The browser's Back button is not used.
- [x] On every Tab stop of those paths the focused control shows the ring of `DESIGN.md` (a 3px solid Ink outline). Every screen change moves focus to the new level 1 heading and sets the page title to `<screen title> - <name>`.
- [x] `e2e/support/a11y-table.ts` holds the table of the 20 screens by the 10 states, with every cell either visited or marked cannot occur with a reason. `scripts/a11y-coverage.ts` runs inside `vp run check` and fails when a visited cell was not checked in Chromium, when a cell marked cannot occur was checked, or when a label is not a cell. The cells `request/stale` and `request/withdrawn` follow ticket 17: the first is visited, the second is marked cannot occur in a browser and is proved at the package level.
- [x] The shared fixture keeps every check it has and gains these, so every other suite runs them: a name that repeats inside one group, a name that does not contain its visible text, an error that is not tied to its field and beside it, a fixed or sticky element, clipped text, an assertive live region, and an optional text-spacing condition. Rows F1 to F6 plant each fault and expect the fixture to fail.
- [x] A field whose name repeats says which field it is. `MoneyField` names its box `<label>: Amount in dollars` and its box to tick `<label>: I don't know`. A closed cost row, an open cost row, a withdrawal box, the button that opens a request from a locked cost row, a Continue my work block and a fee or catch-up group on the card bill screen that repeat on one screen add their position, `, <n> of <count>`, and only then. Rows N1 to N7.
- [x] An error on a choice group or a list of boxes is read when focus lands on one of its buttons or boxes: each radio and each checkbox of a group in error carries `aria-describedby` for the group's error. Rows R1 to R3.
- [x] Results and error summaries are announced through a polite `output` that is on the page before the message is written. No `role="alert"` and no assertive region exists. Rows L1 to L5.
- [x] Every error sits beside its field, in words, and is tied to it. Rows R1 to R4 and the fixture check.
- [x] Every text pair is 4.5 to 1 or better and every control edge is 3 to 1 or better: by axe in every visited cell, by the token rows of `tokens.test.ts` (a row is added), and by `scripts/colour-use.test.ts`, which fails on a raw colour outside the print rules. Rows C1 to C3.
- [x] Under print media every sheet kind the suite opens is black on white with no fill, and every status word is a bracketed tag. Rows P1 and P2.
- [x] Layout holds at 320px and at 200 percent text with no sideways scroll and no clipped text, every control is at least 44 by 44, and the four main states also hold under the text spacing of WCAG 1.4.12. Rows S1 to S6.
- [x] Missing browser evidence is never recorded as a pass. The list under "What no browser run here can show" goes into the Done note and into ticket 35.
- [x] A fix changes shared parts, screen styles or tests only. It adds no dependency, no animation, no new screen and no new fixed string a person reads, apart from the accessible names and positions written under Contracts. No sheet changes, so no page cap changes. No field is added, so the seeded journey gets no new seed.
- [x] Every suite that passed before passes after, and no expected value is edited. A selector that a rename breaks is widened to the substring form and named in the Done note.
- [x] Named checks: the browser suite `accessibility`, `scripts/a11y-coverage-checks.test.ts`, `scripts/colour-use.test.ts`, `src/ui/parts/distinct-names.test.ts` and the added row of `src/ui/styles/tokens.test.ts`. Every row of the I/O and edge cases table has a test that ran and passed, and the Done note lists the row ids each file covers.
- [x] Expected figures are literals from the PRD's Dana table, from tickets 17, 27 and 28, or worked by hand in the rows. None is computed by the code under test. A failing expectation stops the ticket, which asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes. One independent review of the diff is recorded in the ticket before it is marked done.

## What this ticket takes from earlier tickets

Each number under Blocked by is here with the reason. Each piece is named as that ticket writes it, and this ticket does not change a piece except where Target files lists the file.

| Ticket | What this ticket uses or edits |
|---|---|
| 17 | The screen `request` (title `Prepare my request`) and every label and button the paths J2 and K2 press; the sheet `My request` and the button `Back to my request`; the box `Requests and their terms`; the register record `timing-request` and its stale warning, which the cell `request/stale` shows; the locked-cost mechanism (`lockedByRequest`, `LOCK_WORDS`, the props of `CostsSection`), whose button names `costs-section.tsx` extends; `holdsWork`, which decides when the Clear screen offers to clear |
| 19 | The screen `card-bill` (title `Ask about my card bill`), its sheet (p7), its two `Fee or catch-up amount` groups (row N7) and its entry in `LOCK_WORDS` |
| 20 | The screens `card-guide` (title `Get my remaining balance`) and `bank`, their two boxes on My week sheet, their sheets (p11, T-L) and the Start entry `Check release-card terms` |
| 21 | The blank assistance worksheet, its button `Print the blank assistance worksheet` on the chooser and on every place's screen, and its sheet (p10) |
| 22 | The screen `record` (title `Record what happened`), its button on the money picture and on the food screen (rows T-G, T-K, K2) and the action summaries |
| 27 | The screen `continue`, its field labels and block legends, its name `Line <n>: <name>` for a closed cost row, and its holder (paths J3, rows N5 and L4) |
| 28 | The screen `update`, its labels and its figures (path J3, rows K2 and L4) |
| 29 | The 30-day rule `isStale` (the stale cells), the second export on port 4174 with the option `siteFolder` of the privacy guard (the cell `sheet/withdrawn`), the ids it withdraws (`california`, `assistance-worksheet`, `card-guide`, `hardship-request`) and the step it adds to the script `check` |

## Target files

| File | Change |
|---|---|
| `e2e/accessibility-fixture.ts` | Import `SCREENS` and `STATES` from `./support/a11y-table.ts` in place of its two local lists. Add the checks under Contracts, the option `{ textSpacing }`, and the recording of each passed check. Nothing it checks today is removed or loosened |
| `e2e/support/a11y-table.ts` | New. `SCREENS`, `STATES`, `REASONS`, `TABLE` and the type `Cell` |
| `e2e/support/keyboard.ts` | New. `pressTab`, `stopOf`, `tabTo`, `chooseRadio`, `typeAt`, `enterTo`, `walkStops`, `domStops` |
| `e2e/support/a11y-states.ts` | New. The session recipes Z0 to Z7 as functions, and `breakScreen` |
| `e2e/accessibility.spec.ts` | New. Rows J, K, T, S, F, N, R, L, P. Rows C and U and row N6 run as unit files |
| `scripts/a11y-coverage-checks.ts`, `scripts/a11y-coverage-checks.test.ts` | New. `parseVisited`, `coverageProblems`. Rows U1 to U6 |
| `scripts/a11y-coverage.ts` | New. The two commands `reset` and `verify` |
| `scripts/colour-use.test.ts` | New. Rows C1 and C2 |
| `package.json` | The script `check` gains `node scripts/a11y-coverage.ts reset &&` directly before `playwright test --project=chromium` and `&& node scripts/a11y-coverage.ts verify` directly after it. No other step changes, including the step that ticket 29 adds after `vp build`, and no dependency is added |
| `src/ui/parts/distinct-names.ts`, `distinct-names.test.ts` | New. `distinctNames`. Rows N6 |
| `src/ui/parts/money-field.tsx` | The two names under Contracts |
| `src/ui/parts/status-choice.tsx`, `check-list.tsx` | The description on each radio and each checkbox of a group in error |
| `src/ui/screens/enter/costs-section.tsx` | Positions on the closed row buttons, on the button that opens a request from a locked row (tickets 17 and 19 created it) and on the open row legend |
| `src/ui/screens/enter/enter.tsx` | Positions on the withdrawal boxes and their remove buttons |
| `src/ui/screens/continue/` (`blocks.tsx`, `continue.tsx`) | Positions on each repeated block kind and its remove button, by the same function, and the description that ties each add-button line (`t:add-error`, `h:add-error`, `s:add-error`) to its button |
| `src/ui/screens/card-bill/card-bill.tsx` | Positions on the two `Fee or catch-up amount` groups and their remove buttons, by the same function |
| `src/ui/styles/tokens.test.ts` | One row, T9 |
| `e2e/*.spec.ts`, `e2e/support/*.ts` | Only a selector a rename breaks, widened to the substring form: the four named under Contracts (Selector fallout) and any other the run finds. No expected value |
| `docs/stack.md` | One bullet in `## Rules that follow`, under a new line `For accessibility checks:`, placed and worded under Contracts |

No file under `src/packages/` changes. `app.config.ts`, `public/` and every sheet are untouched.

## Contracts

### Names a person's screen reader reads

These are the only new strings. They are read by assistive technology and are not shown.

```ts
// src/ui/parts/distinct-names.ts
/** The same list, with ", <n> of <count>" added to each entry whose name another entry repeats. Names are
 *  compared after trimming and lower-casing. An entry that is unique is returned unchanged. */
export function distinctNames(names: readonly string[]): string[]
```

- `distinctNames(['a', 'b'])` is `['a', 'b']`. `distinctNames(['a', 'a'])` is `['a, 1 of 2', 'a, 2 of 2']`. `distinctNames(['a', 'b', 'a'])` is `['a, 1 of 2', 'b', 'a, 2 of 2']`. `distinctNames(['Food', ' food', 'Bus'])` is `['Food, 1 of 2', ' food, 2 of 2', 'Bus']`. An empty list gives an empty list. `n` counts from 1 among the entries with the same name, in list order.
- `MoneyField`: the box gets `aria-label={`${label}: Amount in dollars`}`. The box to tick for an unknown amount gets `aria-label={`${label}: ${unknownAmountWord}`}`. The box `No card` is unique on every screen and keeps its name. The visible words do not change, and each name contains its visible text.
- `StatusChoice`: when `error` is set, each radio gets `aria-describedby={describedBy(id, hint, error)}`, the same value the group has. When there is no error a radio has no `aria-describedby`.
- `CheckList`: the same, for each checkbox.
- `costs-section.tsx`: `const rows = distinctNames(costs.map(nameOf))`, where `nameOf` is the name the row already carries (the label, or `New cost` when it is blank, or `Line <n>: <name>` when the screen sets `firstLine`). The closed row's buttons get `aria-label` `Change ${rows[i]}` and `Remove ${rows[i]}`. A locked row (ticket 17's mechanism: a cost named by a request) has no Remove button, so it gets no `Remove` name, and its button that opens the request gets `aria-label` `LOCK_WORDS[kind].openName(rows[i])`, so two locked rows with one label read `Open my request for New cost, 1 of 2` and `Open my request for New cost, 2 of 2` (and, for a card bill request, `Open Ask about my card bill for ...` in the same way). With a unique label every one of these names is the one the lock mechanism writes. The open rows' fieldsets get `aria-label` from `distinctNames(openCosts.map(() => 'Cost'))`, set only when the result differs from `Cost`, so one open row is still named `Cost`.
- `enter.tsx`: the withdrawal fieldsets get `aria-label` from `distinctNames(withdrawals.map(() => 'Withdrawal'))` and the buttons from `distinctNames(withdrawals.map(() => 'Remove this withdrawal'))`, each set only when it differs from the visible text.
- Continue my work (ticket 27): the same two calls for each of its repeated kinds: `Withdrawal` and `Remove this withdrawal`; `Still owed day` and `Remove this still owed day`; `Request to move a payment` and `Remove this request`; `Fee or catch-up amount` and `Remove this fee or catch-up amount`; `Action summary` and `Remove this action summary`. The card bill block is one block and keeps its names. The remove button of a timing block and the one of the card bill block both read `Remove this request`, and each sits inside its own group, whose name differs (`Request to move a payment`, `Card bill request`), so the fixture's name check passes. The line under an add button when no cost can take the block (`t:add-error`, `h:add-error`, `s:add-error`, written by ticket 27 under the button whose id is the same without `-error`) is tied to that button: the button carries `aria-describedby` listing the line's id while the line shows, and none while it does not. Without it the fixture's error check (item 3 below) would fail on the first such line.
- Ask about my card bill (ticket 19): its up to two groups `Fee or catch-up amount` and their buttons `Remove this fee or catch-up amount` take positions the same way, one call each over the extras in order. The money box of an extra is then told apart by its group.
- Any other duplicate the fixture finds is fixed the same way: the repeated legend and its remove button take their positions from `distinctNames`. The Done note lists each one.

Selector fallout. A box with an `aria-label` takes that label as its accessible name, and Playwright's label lookup then reads the `aria-label` and not the visible label. An exact lookup of the old name stops matching, and the substring lookup still does. These four calls are written with `{ exact: true }` today and each loses it, so each reads `getByLabel('Amount in dollars')`: `e2e/support/typed-dana.ts` in `amountIn` and in `addCost` (the line `money.getByLabel('Amount in dollars', { exact: true })`), `e2e/enter-balances.spec.ts` in `amount`, and `e2e/enter-costs.spec.ts` in the line `food.getByLabel('Amount in dollars', { exact: true })`. The run of `vp run check` finds any other, in the suites of tickets 17 to 29, that uses an exact lookup of `Amount in dollars` or `I don't know`; each is widened the same way and named in the Done note. Calls that read a stop's visible label through `labels[0]` (the stop lists of tickets 14, 15, 17, 19, 20, 22, 27 and 28) are not changed, because `labels[0]` is the visible label.

On Continue my work, ticket 27 gives a closed cost row the name `Line <n>: <name>`, and `costs-section.tsx` passes that built name to `distinctNames`. Every name is then already unique and none gains a position.

`docs/stack.md` has no accessibility heading. The bullet goes in the section `## Rules that follow`, after the last bullet of the `For deploying:` list, as a new line `For accessibility checks:` followed by a blank line and the bullet. The bullet: `The shared accessibility fixture also checks, in every cell it visits, that no control name repeats inside one group, that an aria-label contains its visible text, that each error is tied to and beside its field, that nothing is fixed or sticky, that no text is clipped and that no live region is assertive. e2e/support/a11y-table.ts lists every screen by state, and scripts/a11y-coverage.ts fails when a cell is not visited.`

### The fixture, `e2e/accessibility-fixture.ts`

```ts
export type A11y = {
  check(label: string, options?: { textSpacing?: boolean }): Promise<void>
  notApplicable(reason: string): void
}
```

`check` still runs its three conditions, 320 by 640, 1280 by 800 and 640 by 800 at 200 percent text, with axe on the five tags it has, the sideways scroll count, the controls under 44 by 44 and the single level 1 heading. It then adds these. A problem is one line in the failure text.

"Visible" in every item below means the same as in the existing size check: the element has at least one client rect and its computed `visibility` is not `hidden`.

1. **Names.** Once for the label, before the conditions, it reads `await page.locator('body').ariaSnapshot()` and walks the lines. A line is read with the pattern `^(\s*)- (\w+)(?: "((?:[^"\\]|\\.)*)")?`: group 1 is the indent, group 2 the role, group 3 the name with `\"` turned into `"`. A line that does not match the pattern is skipped. The parent of a line is the nearest earlier line with a smaller indent. A control is a line whose role is `button`, `textbox`, `checkbox`, `radio` or `combobox`. Its path is the names of its ancestors whose role is `group`, `radiogroup`, `region` or `dialog` and whose name is not empty, from the outermost, joined with ` > `. Two controls with the same role, name and path give `duplicate name: <role> '<name>' in '<path>'`. Links are left out, because the same official link text can stand in two blocks.
2. **Label in name.** For each element with `aria-label` that has visible text (the text of a button, or the text of the first label of an input), the label, lower-cased with spaces collapsed, must contain the visible text in the same form. Else `name does not contain its visible text: <tag> '<text>' named '<label>'`.
3. **Errors.** For each `p` whose id ends `-error` and whose text is not empty, the owner is `document.getElementById` of the same id without the `-error` ending. Ids hold colons, such as `w:k1:fee-error`, so the lookup is never a selector. When no element has that id, the error is not tied. A fieldset owner needs `aria-describedby` on every `input` inside it. Any other owner needs it on itself. Each must list the error's id. The error must also sit beside the owner: its parent element is the owner's parent element, or the owner contains it. Else `error not tied to its field: <id>`.
4. **Fixed or sticky.** On screen media no visible element has computed `position` of `fixed` or `sticky`, apart from an open `dialog`. Else `fixed or sticky element: <tag>`.
5. **Clipped text.** Each visible element with text (its `textContent` is not empty once trimmed), other than an `input`, a `select` and a `textarea`, whose computed `overflow-x` or `overflow-y` is `hidden` or `clip`, and whose computed `clip-path` is `none`, must have `scrollWidth` at most `clientWidth + 1` and `scrollHeight` at most `clientHeight + 1`. Else `clipped text: <tag> '<first 30 characters>'`. The visually hidden classes of the sheet and the week sheet use `clip-path`, so they are left out.
6. **Live regions.** No element has `role="alert"` or `aria-live="assertive"`. Else `assertive live region: <tag>`.
7. **Text spacing.** With `{ textSpacing: true }` a fourth condition runs at 360 by 740. It sets `document.adoptedStyleSheets` to one constructed sheet with `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }` and `p { margin-bottom: 2em !important }`, runs the sideways scroll, 44 by 44, clipped text and axe checks, and sets `adoptedStyleSheets` back to `[]`. A constructed sheet is not an inline style, so the response policy (`style-src 'self'`) allows it. If the console shows a policy message, the ticket stops and asks the owner.
8. **Recording.** When a call passes, it appends `<label>` and a newline to `artifacts/<name>` with `appendFileSync` from `node:fs`, where `<name>` is `a11y-visited-<project name>.txt` and the project name is `testInfo.project.name`. It creates the folder with `mkdirSync(..., { recursive: true })` first. A call that throws records nothing. `notApplicable` records nothing.

The items 2 to 6 run in the same place as the existing size check, once for each condition; the item 1 runs once.

The existing self-test rows of `start` (S18) keep passing.

### The table, `e2e/support/a11y-table.ts`

```ts
export const SCREENS: string[] // the 18 SCREEN_IDS read from the shell, then 'error-screen' and 'fallback'
export const STATES = ['empty', 'filled', 'partial', 'unresolved', 'error', 'fictional', 'stale', 'withdrawn', 'after-print', 'outside-link']
export const REASONS: Record<string, string>
export type Cell = 'v' | keyof typeof REASONS // 'v' is visited, a reason letter is cannot occur
export const TABLE: Record<string, Record<(typeof STATES)[number], Cell>>
```

`REASONS` holds exactly these sentences:

| Letter | Sentence |
|---|---|
| a | The screen has no field or action that can fail. |
| b | The screen shows no money figure. |
| c | The screen lists no costs and no unresolved heading. |
| d | The screen's text does not change with the age of a record or with a withdrawn record. |
| e | The after-print line is shown by the sheet preview only. |
| f | The screen has no outside link. |
| g | The screen opens only when the session holds a plan and a count, so it has no empty state. |
| h | No control opens this state in a browser. It is proved at the package level. |
| j | This page has one state, its outside link. |
| k | With no work held, the error screen is the state error. |

The cell `v` means the cell is visited and the label `<screen>/<state>` is checked. `SCREENS` and `STATES` replace the two lists the fixture holds, so there is one source.

The 200 cells (the letter is the reason, `v` is visited):

| Screen | empty | filled | partial | unresolved | error | fictional | stale | withdrawn | after-print | outside-link |
|---|---|---|---|---|---|---|---|---|---|---|
| start | v | v | b | c | a | v | d | d | e | f |
| enter | v | v | v | v | v | v | d | d | v | f |
| picture | g | v | v | v | a | v | d | d | e | f |
| request | v | v | v | c | v | v | v | h | e | f |
| card-bill | v | v | v | c | v | v | v | v | e | v |
| routes | v | v | b | c | a | v | d | v | e | f |
| food | v | v | b | c | a | v | v | h | e | v |
| record | v | v | v | c | v | v | d | h | e | f |
| week-sheet | g | v | v | c | v | v | d | d | e | f |
| sheet | v | v | v | v | a | v | v | v | v | f |
| copy | v | v | v | c | a | v | d | d | e | f |
| update | g | v | v | c | v | v | d | d | e | f |
| continue | v | v | v | c | v | v | d | d | e | f |
| card-guide | v | v | b | c | a | v | v | v | e | v |
| bank | v | v | b | c | a | v | v | h | e | v |
| clear | v | v | b | c | a | v | d | d | e | f |
| about | v | v | b | c | a | v | d | d | e | f |
| examples | v | v | b | c | a | v | d | d | e | f |
| error-screen | k | v | b | c | v | v | d | d | e | f |
| fallback | j | j | j | j | j | j | j | j | j | v |

Where a cell is `d`, the reason is read literally: the guide questions, the route chooser and the other screens show the same text whether a record is stale or not. The `request` row follows ticket 17: its wording is the register record `timing-request`, so a stale record keeps its text and adds the stale warning on the screen (`request/stale`, visited), and a withdrawn record is proved at the package level only (`request/withdrawn`, marked `h` and listed as unverified in a browser). The cell `record/withdrawn` is `h` for the same reason: the browser case for a saved record that names a withdrawn route is unverified here. The `fallback` row's letter `j` stands for "This page has one state, its outside link."

### The coverage command

```ts
// scripts/a11y-coverage-checks.ts
export function parseVisited(text: string): Set<string>        // one label per non-empty line, trimmed
export function coverageProblems(visited: ReadonlySet<string>, table?: typeof TABLE): string[]
```

`coverageProblems` returns, in this order: for each cell `v` not in `visited`, `cell <screen>/<state> is marked visited and was not checked`; for each label in `visited` whose cell is not `v`, `cell <screen>/<state> was checked and is marked cannot occur: <reason>` (or `label <label> is not a cell` when the label names no cell); and, for each cell that is not `v`, a problem `cell <screen>/<state> has no reason` when its letter is not a key of `REASONS`. A clean table gives `[]`.

`node scripts/a11y-coverage.ts reset` deletes `artifacts/a11y-visited-chromium.txt` and `artifacts/a11y-visited-webkit.txt` when they exist. `node scripts/a11y-coverage.ts verify` reads `artifacts/a11y-visited-chromium.txt`, prints each problem as `a11y-coverage: <problem>`, and exits 1 when there is one. A missing file gives the one problem `no accessibility checks were recorded`. WebKit is not verified, because Chromium is the required browser.

### The keyboard helpers, `e2e/support/keyboard.ts`

Each suite keeps its own copy of small helpers today. These are new and shared by the `accessibility` suite only.

```ts
export type Stop = { name: string; ring: boolean }
export const pressTab: (page: Page) => Promise<void> // 'Tab', or 'Alt+Tab' in WebKit
export const stopOf: (page: Page) => Promise<Stop>
export async function tabTo(page: Page, name: string | null, options?: { group?: string; max?: number }): Promise<Stop[]>
export async function chooseRadio(page: Page, group: string, option: string): Promise<void>
export async function typeAt(page: Page, name: string, text: string): Promise<void>
export async function enterTo(page: Page, heading: string, title: string): Promise<void>
export async function walkStops(page: Page): Promise<Stop[]>
export async function domStops(page: Page): Promise<string[]>
```

- `stopOf`: `name` is the text of the first label of an input, select or textarea (the visible label, not its `aria-label`, so a money box is still `Amount in dollars`); for any other element it is its `aria-label` when it has one, else its trimmed text. `ring` is true when the computed outline is `solid`, `3px` wide and `rgb(25, 36, 31)`.
- `tabTo` always presses Tab first, so it never matches the control that already has focus. It presses Tab until the focused control's name equals `name` (any name when `name` is null) and, when `group` is set, its nearest `fieldset` legend equals `group`. It returns the stops it passed, the last one included, and fails the test when any stop has no ring, or when `max` (default 90) presses pass without a match. It never presses Shift+Tab.
- `chooseRadio(group, option)`: when the focused element is already a radio whose nearest `fieldset` legend equals `group` (a screen moves focus to the first box of a new block), it starts from that radio and presses no Tab. Otherwise it calls `tabTo(page, null, { group })` (the group's landing radio, whatever its name). Then it presses ArrowDown until the focused radio's label equals `option` (at most 12 presses, and the landing radio counts as press 0; the arrow key wraps from the last radio to the first), then presses Space, then expects that radio to be checked.
- `typeAt(name, text)`: `tabTo(name)` then `page.keyboard.type(text)`. A day list is a native select, so typing the start of an option's text chooses it (`Day 5,` with its comma picks `Day 5, Sat Dec 5` and not `Day 15`). A date box is typed as `MM/DD/YYYY`, as the `enter-costs` suite does. A caller whose focus is already on the box (after `Add a cost`) calls `page.keyboard.type(text)` and not `typeAt`.
- `enterTo(heading, title)`: presses Enter, then expects the level 1 heading to have that name and be focused, and the page title to equal `<title> - <name>` with `name` from `app.config.ts`.
- `walkStops`: focuses the `main h1`, then presses Tab until the focused element is the button named `About and limits` or is `body`, or 150 presses pass, and returns the stops in order. A press that leaves focus on the same element as before (the parts of a date box) is not a new stop.
- `domStops`: the names, in document order, of every visible, enabled `a[href]`, `button`, `input`, `select`, `textarea`, `summary` and `[tabindex]` whose tabindex is not -1, with each radio group counted once (its checked radio, or its first). Each name is made by the rule of `stopOf`. An `input` of type `date` counts once, as `walkStops` counts it.

After each `a11y.check` the test expects the same control to be focused as before it. The check changes the viewport size and the root text size only.

### The session recipes, `e2e/support/a11y-states.ts`

All recipes fix the clock with `page.clock.setFixedTime` and stub `window.print` to count calls, as the `week-sheet` suite does. Reaching a screen uses mouse clicks; the keyboard paths are in the next section.

| Name | Clock | Steps |
|---|---|---|
| Z0 | 2026-12-02 noon | Open `/`. Nothing typed |
| Z1 | 2026-12-01 noon | Press `Work on my money`. `typeDana` of `e2e/support/typed-dana.ts` with its defaults. Press `Review my money picture`. The picture reads `Usable total` `$178`. Dana typed: Food and Contact stay unassigned, so `picture/unresolved` is what shows |
| Z2 | 2026-12-01 noon | Press `Work on my money`. `const c = entryCounter()` (from `e2e/support/entry-count.ts`). `typeBalances(page, c, '140', '38')`. `addCost` of the fourth entry of `DANA_COSTS` (Family contribution, 60 on `Day 5, Sat Dec 5`, `Cash only`, kind `Household payment I choose to make`), then `addCost` of `{ label: 'Phone', amount: 'unknown', day: 'Day 3, Thu Dec 3', permitted: 'Cash only' }`. Review. The picture reads `Usable total` `$178` and `Money left at the end of Day 14, Mon Dec 14` `$118` (178 less 60; the Phone amount is not known, so nothing is taken off for it) with the line `does not include: Phone, amount not known` |
| Z3 | 2026-12-01 noon | As `enter-costs` row C4: `typeBalances(page, c, '100', null)`, one cost Rent of 20 on `Day 3, Thu Dec 3`, `Needs a bank or another way`. Review |
| Z4 | 2026-12-01 noon | Start, `Try a fictional example`, `Load Dana's example` |
| Z5 | 2026-12-01 noon | Start, `Try a fictional example`, `Load Renee's example` |
| Z6 | 2026-12-01 noon | Open `/`. Nothing typed. It is Z0 with the clock of Z1, so Day 1 is `Day 1, Tue Dec 1` |
| Z7 | 2026-12-26 noon | As Z4 with this clock, so Day 1 is `Day 1, Sat Dec 26`. The record `timing-request` was checked on 2026-11-25, so on this date it is 31 days old and stale |

`breakScreen(page)` plants the one title failure and opens About and limits with the keyboard exactly as `openErrorScreen` of `e2e/start.spec.ts` does, and expects the heading `Something went wrong on this screen`.

## The three core paths

Each path is one test. The viewport is 360 by 740. Every `tabTo` checks the ring of each stop it passes. Every Enter that opens a screen is `enterTo`. A path ends with the stated assertions. "The picture" is the screen `Will my money last?`.

### J1: Start to food help

Clock 2026-12-02 noon. Names are the ones the chooser and food screen show today.

1. `page.goto('/')`. Heading `What do you need today?` is visible and `body` is focused. `a11y.check('start/empty')`.
2. `tabTo('Start food assistance')`. Enter: `enterTo('Choose my assistance route', 'Choose my assistance route')`. `a11y.check('routes/empty')`.
3. `tabTo('California · CalFresh')`. Enter: `enterTo('Start food assistance', 'Start food assistance')`. `a11y.check('food/empty')`, with the ZIP box empty and no card.
4. `tabTo('Apply on the official website (opens the official site in a new tab)')`. The link has `target="_blank"` and an `href` that starts `https://`. The element after it holds the text `linkNotWorking` (imported from `src/packages/content/index.ts`). Start waiting for `context.waitForEvent('page')`, press Enter, and close the page that opens. The first page still shows the heading `Start food assistance`, the link is still focused, `history.length` and `history.state` equal their values before the press, and the address is `http://127.0.0.1:4173/`.
5. `tabTo('Print the food checklist')`. Enter: expect `main h1` focused and the title `Sheet preview - <name>`. Call `expectPrintClean` (p9). `tabTo('Print this sheet')`. Enter. The print stub was called once and the status reads `If nothing printed, your work is still here.`

### J2: money entry, a request and its answer, to a printed week sheet

Clock 2026-12-01 noon. The plan start is the device date, so Day 1 is `2026-12-01` and is not typed. Pay is left out of this path, because `enter-costs` walks the pay box and Dana's figures do not use it.

1. Start. `tabTo('Work on my money')`. Enter: `enterTo('Enter money and costs', 'Enter money and costs')`. `a11y.check('enter/empty')`.
2. `typeAt('Amount in dollars', '140')` (Cash). `typeAt('Amount in dollars', '38')` (Card). `tabTo('Available')`, Space, expect it checked.
3. Four costs, each by `keyCost(page, spec)`. `keyCost` is: `tabTo('Add a cost')`, Enter, expect the `What it is` box focused; type the label with `page.keyboard.type(label)` (focus is already on the box, so no Tab); `typeAt('Amount in dollars', amount)`; for a daily cost `tabTo('One day')`, ArrowDown once (to `Every day`), `typeAt('First day', 'Day 1,')`; for a one-day cost `typeAt('Day', 'Day <n>,')`; `tabTo('Cash only')` then Space for cash only, or ArrowDown twice for `Cash or card`; for a cost that is `Cash or card`, `tabTo('Not decided')`; `tabTo('Everyday (food, transport or contact)')` then, for the voluntary cost, ArrowDown once to `Household payment I choose to make`; `tabTo('Close this cost')`, Enter. The specs, in order: Food 6, daily from Day 1, `Cash or card`; Bus 4, daily from Day 1, `Cash only`; Contact 15, one day 1, `Cash or card`; Family contribution 60, one day 5, `Cash only`, voluntary.
4. `a11y.check('enter/filled')`. `tabTo('Review my money picture')`. Enter: `enterTo('Will my money last?', 'Will my money last?')`. The picture reads `Usable total` `$178` (140 plus 38), `Money left at the end of Day 14, Mon Dec 14` `−$37 short` (178 less 14 days of Food 6 and Bus 4, which is 140, less Contact 15, less Family 60) and `First short day: Day 11, Fri Dec 11` `−$7 short` (by the end of Day 11 the daily costs are 11 days of 10, which is 110, and Contact 15 and Family contribution 60 are 75, so 110 plus 75 is 185, and 178 less 185 is −7; on Day 10 the figure is 3). `a11y.check('picture/unresolved')`.
5. `tabTo('Prepare a request for Family contribution')`. Enter: `enterTo('Prepare my request', 'Prepare my request')`. `a11y.check('request/empty')`.
6. `tabTo('A family member')`, Space. `tabTo('Pay part now and the rest on a later day')`, Space. `typeAt('Amount in dollars', '23')`. `typeAt('Day I can pay the rest', 'A date after')`. `typeAt('Date I can pay', '12/15/2026')`. `a11y.check('request/filled')`.
7. `tabTo('Print my request')`. Enter: expect `main h1` focused, title `Sheet preview - <name>`, the sheet shows `[DRAFTED]`. Call `expectPrintClean` (p3). `tabTo('Print this sheet')`, Enter. Print stub called once. `a11y.check('sheet/after-print')`. `tabTo('Back to start')`, Enter (`enterTo('What do you need today?', 'Start')`). `tabTo('Back to my money picture')`, Enter (`enterTo('Will my money last?', 'Will my money last?')`).
8. `tabTo('Open my request for Family contribution')`, Enter (`enterTo('Prepare my request', 'Prepare my request')`). `chooseRadio('What answer did I receive?', 'They agreed to what I asked')`. `tabTo('Save without printing')`, Enter. The status reads `Saved.`. `tabTo('Back to my money picture')`, Enter.
9. The picture now reads `Usable total` `$178`, the row for Day 7 `$70` (178 less 7 days of 10, less Contact 15, less the $23 paid on Day 5), `Money left at the end of Day 14, Mon Dec 14` `$0` (178 less 140, 15 and 23), `No short day in this plan for the costs listed.`, and `Family contribution: $37 on Tue Dec 15, 2026. Owed later, and not in the end figure.` `a11y.check('picture/filled')`.
10. `tabTo('My week sheet')`, Enter (`enterTo('My week sheet', 'My week sheet')`). The box `Requests and their terms` is in the list of parts and is ticked, because a request exists. The three rows read the same `$178`, `$0` and `none inside this plan`. `a11y.check('week-sheet/filled')`. `tabTo('Preview and print')`, Enter: `main h1` focused, title `Sheet preview - <name>`. `a11y.check('sheet/filled')`. Call `expectPrintClean` (p4). `tabTo('Print this sheet')`, Enter. The print stub was called once and the status reads `If nothing printed, copy the boxed lines by hand. Your work is still here.` `a11y.check('sheet/after-print')`.

### J3: paper values typed through Continue my work, then Update from today

A fresh page, clock 2026-12-01 noon. The values are the printed block of the sheet of J2, Day 1 counted, line numbers 9 to 12 for the four costs.

1. Start. `tabTo('Continue my work')`. Enter: `enterTo('Continue my work', 'Continue my work')`. `a11y.check('continue/empty')`.
2. `typeAt('Line 1: Plan start, Day 1', '12/01/2026')`. `typeAt('Line 3: Balances counted on', 'Day 1,')`. `typeAt('Amount in dollars', '140')`. `typeAt('Amount in dollars', '38')`. `tabTo('Available')`, Space.
3. The four costs by `keyCost` of J2 with the same specs. After the fourth, `tabTo('Add a request to move a payment')`, Enter, and the first box of the block is focused.
4. `chooseRadio('Which cost line is it for?', 'Line 12: Family contribution')`. `chooseRadio('Status on my sheet', '[AGREED IN FULL] They agreed to what I asked')`. `chooseRadio('How was it proposed?', 'Part on the original day, the rest later')`. `typeAt('Amount in dollars', '23')`. `typeAt('Later day', 'A date after')`. `typeAt('Date of the later payment', '12/15/2026')`.
5. `tabTo('Rebuild my figures')`, Enter. The heading `What my sheet rebuilds to` is focused and the summary reads `My figures are rebuilt from my sheet.` The rows read `Usable total` `$178`, `End of plan, Day 14, Mon Dec 14` `$0` and `First short day` `none inside this plan`, the same as the week sheet screen of J2 step 10. No question group shows, because no cost is dated before Day 1 and the Contact cost on Day 1 is the counted day. `a11y.check('continue/filled')`.
6. `tabTo('Show my money picture')`, Enter (`enterTo('Will my money last?', 'Will my money last?')`). `a11y.check('picture/filled')`.
7. Set the clock to 2026-12-07 noon with `page.clock.setFixedTime`. `tabTo('Update from today')`, Enter (`enterTo('Update from today', 'Update from today')`). The day box reads `Day 7, Mon Dec 7`.
8. `typeAt('Amount in dollars', '32')`. `typeAt('Amount in dollars', '38')`. `tabTo('Available')`, Space. `chooseRadio('Contact, $15, due Day 1, Tue Dec 1', 'Paid')`. `chooseRadio('Family contribution, $23, due Day 5, Sat Dec 5', 'Paid')`. `tabTo('Food, $6')`, Space. `tabTo('Bus, $4')`, Space. `a11y.check('update/filled')`.
9. `tabTo('Update my money picture')`, Enter (`enterTo('Will my money last?', 'Will my money last?')`). The picture reads `Counted on Day 7, Mon Dec 7`, `Usable total` `$70` (32 plus 38), the row `Day 7, Mon Dec 7` `$70`, and `Money left at the end of Day 14, Mon Dec 14` `$0` (70 less 7 days of 10). The table has 8 rows, `$70`, `$60`, `$50`, `$40`, `$30`, `$20`, `$10`, `$0`. Contact and the $23 are not taken off again. `a11y.check('picture/filled')`.

## Stop lists

### K1: the withdrawal state of the entry screen

Recipe Z6 (clock 2026-12-01 noon). Press `Work on my money`, press `Add a withdrawal`, pick `Day 1, Tue Dec 1` in `Day I took the cash out` (the day is the count date, so the question about the balances shows). Focus the `main h1` and press Tab through the screen with `walkStops`. Every stop has a ring and the stops are exactly:

`Day 1: the day I counted this money`, `14 days`, `Time I counted it (optional)`, `Amount in dollars`, `I don't know`, `Amount in dollars`, `I don't know`, `No card`, `Available`, `Day I took the cash out`, `Amount in dollars`, `Amount in dollars`, `I don't know`, `Yes, already included`, `Remove this withdrawal`, `Add a withdrawal`, `Add pay I expect`, `Add a cost`, `Review my money picture`, `Print a blank week sheet`, `Blank sheet to print`, `About and limits`.

The first `Amount in dollars` after the day is the cash received, which has no `I don't know`. The second is the fee. The pay box and the cost rows are walked by the stop lists of `enter-costs`, which stay as they are.

### K2: every other screen

For each of these screens, `walkStops` gives a list that equals `domStops` for the same screen, every stop has a ring, and the walk ends on `About and limits` (or on the end of the document for the error screen) inside 150 presses. This proves that no control is skipped, that none is reached out of order and that nothing traps focus. The screens and how each is opened (mouse clicks may be used to arrive, because the walk starts from the focused heading):

| Screen | State and how it is reached |
|---|---|
| `picture` | Z1 |
| `week-sheet` | Z1, `My week sheet` |
| `sheet` | Z1, `My week sheet`, `Preview and print` |
| `copy` | Z1, the same, `Copy by hand instead` |
| `clear` | Z1, the foot's `Clear my work` |
| `about` | Z0, `About and limits` |
| `examples` | Z0, `Try a fictional example` |
| `routes` | Z0, `Start food assistance` |
| `food` | Z0, the chooser, `California · CalFresh` |
| `request` | Z4, `Prepare a request for Family contribution` |
| `card-bill` | Z0, `Ask about a card bill` |
| `record` | Z0, the chooser, California, `Record what happened` |
| `update` | Z4, then `page.clock.setFixedTime(new Date('2026-12-07T12:00:00'))`, then `Update from today` on the picture |
| `continue` | Z0, `Continue my work` |
| `card-guide` | Z0, `Check release-card terms` |
| `bank` | Z0, the guide screen, `Do I want a bank account?` |

The keyboard rows of tickets 17 (K1, K2), 19 (K1), 20 (B5), 22 (K13), 27 (K1) and 28 (V16) keep their literal lists. A stop list that K2 finds different from the document order is a fault of the screen: fix it in the screen, which is a shared-part or screen-style change.

### K3: backwards

On the picture of Z1, after the forward walk, press Shift+Tab (Alt+Shift+Tab in WebKit) as many times as there are stops less one. The names, in the order reached, equal the forward list reversed without its last entry, and each stop has a ring.

## What the table needs visited

A visited cell is checked with `a11y.check('<screen>/<state>')`. The cells below are visited by this suite, whatever other suites also visit them, so the suite does not depend on another suite's rows. Each sweep is one test that calls `test.slow()` and visits at most eight cells. After each step the screen heading is focused, the title is set and the privacy guard reports nothing. Returning to Start uses the button `Back to start` of the screen, or `Back to my money picture` and then `Back to start` on the picture, as each screen offers.

| Test | Recipe | Cells, in order |
|---|---|---|
| T-A | Z0 | `routes/empty` (`Start food assistance`), `food/empty` (California, nothing typed), `about/empty`, `bank/outside-link` (Start, `Check release-card terms`, `Do I want a bank account?`) |
| T-B | Z1, then `Back to start` | `start/filled`, `routes/filled`, `food/filled` (California with `94401` typed, the card of San Mateo County, the print-or-copy line shows), `card-guide/outside-link`, `bank/filled`, `clear/filled` (the foot's `Clear my work`, shown because the session holds work, left again with `Keep my work`; the screen offers to clear whenever any holder of unsaved typing or the session holds something, and this sweep reaches it through the session), `about/filled`, `examples/filled` (the blocked state: `Loading an example replaces the work on this page. Clear my work first.`) |
| T-C | Z2 | `request/partial` (the picture, `Prepare a request for Family contribution`, the steps of J2 step 6; the text `does not include: Phone, amount not known` is shown in `main`), `sheet/partial` (`Back to my money picture`, `My week sheet`, `Preview and print`; the sheet holds `does not include: Phone, amount not known`; call `expectPrintClean` (p5)), `copy/partial` (`Copy by hand instead`) |
| T-D | Z3 | `sheet/unresolved` (`My week sheet`, `Preview and print`; the heading `Payment method unresolved` is shown in the sheet; call `expectPrintClean` (p6)) |
| T-E | Z4 | `enter/fictional` (`Change my money and costs`), `request/fictional`, `sheet/fictional`, `copy/fictional` |
| T-F | Z4, then `Back to start` | `start/fictional`, `routes/fictional`, `food/fictional`, `card-guide/fictional`, `bank/fictional`, `about/fictional`, `examples/fictional` (the blocked state again) |
| T-G | Z4 | `record/fictional` (the picture's `Record what happened`) |
| T-H | Z5 | `card-bill/fictional` (`Back to start`, `Ask about a card bill`) |
| T-I | Z1 | `enter/after-print`: `My week sheet`, `Preview and print`, `Print this sheet`, `Back to start`, `Work on my money`; the line `These dates are fixed because a sheet was printed with them.` is shown |
| T-J | Z6 | `enter/partial`: `Work on my money`, cash `20`, card `140` with `Available`, `Add a withdrawal`, pick `Day 1, Tue Dec 1`, cash received `100`, tick `I don't know` in the group `Fee`, choose `No, not yet`. The paragraph reads `After this transfer: cash $120, card $40.` and holds the line `does not include: a withdrawal fee, amount not known` (cash 20 plus 100 is $120; card 140 less 100 is $40 and the unknown fee is left out, so the card figure is partial) |
| T-K | Z1 | `record/partial`: on the picture press `Record what happened`. Choose `Applying for help from an agency`, then in `Which place?` `California`, then in `How did I do it?` `Online`. In `Did I start it?` choose `Yes` and in `Day I started` choose `Day 2, Wed Dec 2`. In `Did I submit it or hand it in?` choose `Yes` and in `Day I submitted or handed it in` choose `Date not known`. Press `Save this record`. The list shows `Record 1` and the facts, with `Reported submitted: Yes, date not known` |
| T-L | withdrawn export, Z4. The test sits in a `test.describe` that calls `test.use({ baseURL: 'http://127.0.0.1:4174', siteFolder: 'artifacts/withdrawn-export' })`, exactly as ticket 29's rows V1 to V8 do, and `playwright.config.ts` already serves that folder on that port | `sheet/withdrawn`: `My week sheet`, tick `Questions about getting my card balance back`, `Preview and print`; the sheet shows `This guide is closed to new use on this site. The official sources are listed below.` |
| T-M | Z1 | `error-screen/filled`: `breakScreen`; the screen shows `My return values` with the lines |
| T-N | Z4 | `error-screen/fictional`: `breakScreen`; the strip reads FICTIONAL |
| T-O | Z7 | `request/stale`: the picture, `Prepare a request for Family contribution`. Directly under the heading the screen shows, in bold, `The suggested words on this page were last checked on November 25 2026. That is more than 30 days ago. Read them again before you use them.`, and the roles, the wording box and `Print my request` are still there |

The cells visited by the suites of earlier tickets (`start/empty`, `enter/*`, `picture/*`, `week-sheet/*`, `sheet/*`, `copy/empty`, `copy/filled`, `request/empty`, `request/filled`, `request/error`, `card-bill/*`, `record/empty`, `record/filled`, `record/error`, `card-guide/*`, `bank/empty`, `bank/stale`, `routes/withdrawn`, `food/stale`, `food/outside-link`, `update/*`, `continue/*`, `clear/*`, `examples/empty`, `error-screen/error`, `fallback/outside-link`) are also visited by the journeys J1 to J3 and by those suites. When the coverage command reports one of them missing, the fault is in that ticket's suite: add the call to the row of that suite that reaches the state, and name it in the Done note. A cell this suite adds a second time is not wasted: the command only needs the label once.

## I/O and edge cases

Day N is 2026-12-N. Rows run in `e2e/accessibility.spec.ts` at 360 by 740 unless the row says it is a unit file. Each row names one check. "Dana" is the PRD's Dana main fixture, $140 cash and $38 card, Food $6 and Bus $4 a day, Contact $15 on Day 1 and Family contribution $60 on Day 5.

### The core paths

| Row | Input or state | Expected outcome |
|---|---|---|
| J1 | Start to food help by keyboard, steps 1 to 5 of J1 | Every step is reached with Tab and Enter. The link opens one new page, which is closed. The session, the screen and the history are as before. The checklist prints once |
| J2 | Typed Dana, a request and its answer, to a printed week sheet, steps 1 to 10 of J2 | The figures are $178, −$37 short, Day 11 at −$7 short before the request, then Day 7 $70 and Day 14 $0 with $37 owed on Dec 15 after the answer. The status reads `Saved.` and, after printing, the boxed after-print line |
| J3 | Paper values typed and updated, steps 1 to 9 of J3 | The rebuild reads $178, $0 and none inside this plan. After the update on Day 7, usable $70 (32 plus 38), Day 14 $0 (70 less 70), 8 table rows |
| J4 | Every Enter that opens a screen in J1 to J3 | The level 1 heading has focus, the title is `<screen title> - <name>`, and `a11y.check` leaves focus where it was |
| J5 | Every Tab stop in J1 to J3 | The ring is a 3px solid outline of `rgb(25, 36, 31)`. A stop with no ring fails the path |
| J6 | One button stop in J1 | Its computed box shadow also holds `rgb(255, 255, 255)`, the white inner line of the ring |

### The stop lists

| Row | Input or state | Expected outcome |
|---|---|---|
| K1 | The entry screen with one withdrawal, as under K1 | The 22 stops of the list, each with a ring, in that order |
| K2 | The 16 screens of K2 | Each walk equals its `domStops`, each stop has a ring, the walk ends inside 150 presses |
| K3 | The picture, Shift+Tab | The reverse of the forward list, each stop with a ring |

### The table and its command

| Row | Input or state | Expected outcome |
|---|---|---|
| T1 | `TABLE` and `SCREENS` | `SCREENS` equals the 18 shell ids then `error-screen` and `fallback`. `TABLE` has a row for each, and each row has the 10 states in order. A new id in `screen-ids.ts` fails this row until its row is added |
| T2 | Every cell of `TABLE` | Each is `v` or a key of `REASONS`. Each key of `REASONS` is used by at least one cell. The sentences are the ones under Contracts |
| T3 | The sweeps T-A to T-O and the paths J1 to J3 | Each cell they name passes `a11y.check` with the label `<screen>/<state>`, and the privacy guard reports nothing after each step |
| T4 | `vp run check` | The script `check` of `package.json` holds, in this order and with nothing between the steps, `node scripts/a11y-coverage.ts reset && playwright test --project=chromium && node scripts/a11y-coverage.ts verify && playwright test --project=webkit`. Every earlier step is as the earlier tickets left it, ticket 29's build of the second export among them, and the steps after the WebKit run are unchanged. `verify` passes: every `v` cell was checked in Chromium and no other cell was |
| T5 | `a11y.check('start/empty')` called on a page where `TABLE` marks the cell `v` | The line `start/empty` is appended to `artifacts/a11y-visited-chromium.txt` (read after the call). A call that throws appends nothing |

### The fixture and the faults it plants (rows F)

Each row opens Start, plants the fault with `page.evaluate`, and expects `a11y.check('start/empty')` to reject with the text.

| Row | Planted fault | Expected failure text |
|---|---|---|
| F1 | Two buttons `Remove` with the same text inside one `fieldset` with a legend | `duplicate name: button 'Remove'` |
| F2 | A button with text `Change` and `aria-label="Open"` | `name does not contain its visible text` |
| F3 | A `p` with id `x-error` and text, beside an input with id `x` that has no `aria-describedby` | `error not tied to its field: x-error` |
| F4 | A `div` with `position: fixed` and text | `fixed or sticky element: div` |
| F5 | A `div` 20px wide with `overflow: hidden`, `white-space: nowrap` and a word of 40 letters inside | `clipped text: div` |
| F6 | An element with `role="alert"` | `assertive live region: div` |

### Names and positions

| Row | Input or state | Expected outcome |
|---|---|---|
| N1 | Z6, `Work on my money` | The textboxes are named `Cash: Amount in dollars` and `Money on my release card: Amount in dollars`. The boxes to tick are named `Cash: I don't know` and `Money on my release card: I don't know`. `No card` keeps its name. The visible labels still read `Amount in dollars` and `I don't know` |
| N2 | Z6, `Work on my money`. Press `Add a cost` twice, closing the second row, no label typed | The buttons are `Change New cost, 1 of 2`, `Remove New cost, 1 of 2`, `Change New cost, 2 of 2` and `Remove New cost, 2 of 2`. With one more cost named `Bus` its buttons stay `Change Bus` and `Remove Bus` |
| N3 | Z6, `Work on my money`, `Add a withdrawal` twice | The boxes are named `Withdrawal, 1 of 2` and `Withdrawal, 2 of 2`, and the buttons `Remove this withdrawal, 1 of 2` and `Remove this withdrawal, 2 of 2`. With one withdrawal they are `Withdrawal` and `Remove this withdrawal` |
| N4 | Z6, `Work on my money`, two cost rows with no label (`Add a cost` twice), then `Review my money picture`, so both open | The two open rows are the groups `Cost, 1 of 2` and `Cost, 2 of 2`. With one open row the group is `Cost` |
| N5 | Continue my work, `Add a withdrawal` twice and `Add an action summary` twice | The remove buttons are `Remove this withdrawal, 1 of 2`, `Remove this withdrawal, 2 of 2`, `Remove this action summary, 1 of 2` and `Remove this action summary, 2 of 2`. The fixture's name check passes in that state |
| N6 | Unit file `distinct-names.test.ts` | The five outputs under Contracts, word for word |
| N7 | Z0, `Ask about a card bill`, then the bill of ticket 19's row J1 (`Credit card minimum`, `The card's issuer`, `40`, the date typed `12/09/2026`, `Cash only`, `Save this bill`). Press `Add a fee or catch-up amount` twice | The groups are named `Fee or catch-up amount, 1 of 2` and `Fee or catch-up amount, 2 of 2`, and the buttons `Remove this fee or catch-up amount, 1 of 2` and `Remove this fee or catch-up amount, 2 of 2`. With one extra they are `Fee or catch-up amount` and `Remove this fee or catch-up amount`. The fixture's name check passes in both states |

### Errors and live regions

| Row | Input or state | Expected outcome |
|---|---|---|
| R1 | Recipe Z6. Press `Work on my money`. Cash `140`, card `38` with `Available`. `Add a withdrawal`, pick `Day 1, Tue Dec 1` in `Day I took the cash out`, cash received `100`, fee `2`. Leave the group `Do the balances above already include this withdrawal?` unanswered. Press `Review my money picture` | The page shows `1 thing to fix. Nothing was saved yet.` and, beside the group, `Say whether the balances already include this withdrawal.` The group is `role="radiogroup"` with `aria-invalid` and focus is on its first radio, `Yes, already included`. Each of the two radios has `aria-describedby` equal to the id of that message paragraph. The accessible description of the focused radio equals `Say whether the balances already include this withdrawal.` (the group has no hint) |
| R2 | The week sheet screen (Z1) with every box unticked, `Preview and print` | The first checkbox of `What prints on my sheet` has `aria-describedby` that lists the error's id, and its accessible description holds the error text |
| R3 | A choice group with no error | Its radios carry no `aria-describedby` |
| R4 | Every error state the suite visits (`enter/error`, `request/error`, `card-bill/error`, `record/error`, `update/error`, `continue/error`, `week-sheet/error`) | The fixture's error check passes: each error is in words, is beside its field and is listed by the field's `aria-describedby` |
| L1 | Entry screen with nothing typed | A `status` element exists, is empty and is marked by the test. After Review it is the same element and its text matches `^\d+ things? to fix\. Nothing was saved yet\.$` |
| L2 | The week sheet screen (Z1) with every box unticked, `Preview and print` pressed | The `status` element is the same element before and after. Before it is empty. After it holds `Choose at least one part to print.` |
| L3 | The sheet preview of Z1's week sheet, `Print this sheet` | The same `status` element reads `If nothing printed, copy the boxed lines by hand. Your work is still here.` |
| L4 | Five screens, each reached as written and its button pressed with nothing typed. `request`: Z4, `Prepare a request for Family contribution`, `Print my request`. `card-bill`: Z0, `Ask about a card bill`, `Save this bill`. `record`: Z0, `Start food assistance`, `California · CalFresh`, `Record what happened`, `Save this record`. `update`: Z4, the clock set to 2026-12-07 noon, `Update from today`, `Update my money picture`. `continue`: Z0, `Continue my work`, `Rebuild my figures` | Each screen has one `status` element before the press, empty, the same element after, with text that matches the pattern of L1. No session value is stored |
| L5 | Every cell visited | No `role="alert"` and no `aria-live="assertive"` exists. The fixture's check passes |

### Layout and size

| Row | Input or state | Expected outcome |
|---|---|---|
| S1 | Each visited cell at 320 by 640 | `scrollWidth` is at most `clientWidth`. No sideways scroll |
| S2 | Each visited cell at 640 by 800 with the root text at 200 percent | No sideways scroll and no clipped text. The layout reflows |
| S3 | Every control of each visited cell | At least 44 by 44 CSS pixels. The box to tick and the radio are measured by their label |
| S4 | One test, recipe Z1, on the picture. Press `Change my money and costs` and call `a11y.check('enter/filled', { textSpacing: true })`. Press `Review my money picture` and call it with `picture/filled`. Press `My week sheet` and call it with `week-sheet/filled`. Press `Preview and print` and call it with `sheet/filled` | At 360 by 740 with the 1.4.12 spacing: no sideways scroll, no clipped text, every control 44 by 44, zero axe violations |
| S5 | Each visited cell | No element is fixed or sticky on screen media, so no focused control can sit under one |
| S6 | Each visited cell | Zero axe violations, with a name on every control |

### Contrast and colour

| Row | Input or state | Expected outcome |
|---|---|---|
| C1 | Unit file `colour-use.test.ts`, every `.css` file under `src/` (found with `readdirSync(..., { recursive: true })`) except `tokens.css`. A raw colour is a match of `#[0-9a-fA-F]{3,8}\b`, of `\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(`, or of `\b(black|white|red|green|blue|gray|grey|yellow|orange|purple)\b(?!-)` (the last part keeps `white-space` out). `transparent`, `currentColor` and `var(--...)` are not raw | The only raw colours are `#000` and `#fff` inside `print.css` and `sheet-view.module.css`, and the one `rgb(25 36 31 / 0.6)` of the dialog backdrop in `base.css`. Any other colour value in a screen style fails the row |
| C2 | The same files, each line that holds `var(--rule)` | It also holds `border-top` or `border-bottom`. The light Rule colour is never a text colour and never the edge of a control |
| C3 | `tokens.test.ts` row T9 | `--action` (`#315e48`) on `--paper` (`#f3f5f1`) is at least 3 to 1, the edge of the primary button, using the `contrast` function of the file. By hand it is about 6.8 to 1 (relative luminance 0.091 and 0.907, so 0.957 over 0.141). The row asserts at least 3 and pins no digit. Rows T1 to T8 are unchanged |

### Print

The points that call `expectPrintClean` and the text check of P2 are these eleven. A point is a sheet preview the suite has open.

| Point | Sheet | How it is reached |
|---|---|---|
| p1 | The blank week sheet | Z0, `Print a blank week sheet` |
| p2 | Dana's week sheet with every box ticked | Z4, `My week sheet`, tick each unticked box, `Preview and print` |
| p3 | The request sheet | J2 step 7, on the preview, before `Print this sheet` |
| p4 | The week sheet with the agreed request | J2 step 10, on the preview, before `Print this sheet` |
| p5 | The week sheet of Z2 | T-C, at `sheet/partial` |
| p6 | The week sheet of Z3 | T-D, at `sheet/unresolved` |
| p7 | The card bill sheet | Z5, `Ask about a card bill`, `Save this bill`, `Print questions and terms` |
| p8 | The route card of San Mateo County | Z0, `Start food assistance`, `California · CalFresh`, type `94401`, `Print this route card` |
| p9 | The food checklist | J1 step 5, on the preview |
| p10 | The blank assistance worksheet | Z0, `Start food assistance`, `Print the blank assistance worksheet` |
| p11 | The balance guide and the bank guide | Z0, `Check release-card terms`, `Print these questions`, then `Back to start`, `Check release-card terms`, `Do I want a bank account?`, `Print these questions`: two previews, each checked |

| Row | Input or state | Expected outcome |
|---|---|---|
| P1 | The function `expectPrintClean(page)`, written in `e2e/accessibility.spec.ts`, called at each point p1 to p11 of the table above | With `page.emulateMedia({ media: 'print' })` set and then set back to `'screen'`: the sheet is the element `main section[tabindex="0"]`. It and every element inside it has computed `color` `rgb(0, 0, 0)`, computed `background-color` `rgba(0, 0, 0, 0)` or `rgb(255, 255, 255)`, and, for each side whose border width is above 0, border colour `rgb(0, 0, 0)`. The sheet holds no `img`, `svg` or `canvas` |
| P2 | The text (`innerText`) of the sheet `main section[tabindex="0"]` at each point p1 to p11 | With every `[` followed by capitals and spaces and a `]` removed, none of the words `DRAFTED`, `ASKED`, `PENDING`, `OFFERED`, `ACCEPTED`, `CONFIRMED`, `REFUSED`, `NO ANSWER`, `AGREED IN FULL` and `AGREED IN PART` is left. Each status is a word inside brackets. J2's request sheet holds `[DRAFTED]` |

### Tooling

| Row | Input or state | Expected outcome |
|---|---|---|
| U1 | `parseVisited` on `'a/b\n\n c/d \n'` | The set `a/b`, `c/d` |
| U2 | `coverageProblems` on a visited set holding every `v` cell of `TABLE` and nothing else | `[]` |
| U3 | The same set without `start/filled` | The one problem `cell start/filled is marked visited and was not checked` |
| U4 | The set with `picture/empty` added, a cell marked `g` | `cell picture/empty was checked and is marked cannot occur: The screen opens only when the session holds a plan and a count, so it has no empty state.` |
| U5 | The set with `nowhere/empty` added | `label nowhere/empty is not a cell` |
| U6 | A copy of `TABLE` in which the cell `start/partial` is set to the letter `z`, with the visited set of U2 | The one problem `cell start/partial has no reason` |
| X1 | `vp run check` | Passes, with the static bans. Nothing this ticket adds writes storage, the address, `history.state` or the console |
| X2 | `git diff --name-only` | Lists only the files under Target files and the selectors named in the Done note |
| X3 | The suites of earlier tickets | Pass with no expected value edited |

## What no browser run here can show

These go into the Done note and into ticket 35 as unverified, and ticket 33 repeats them in the README limits.

- VoiceOver in Safari through the three core paths, and whether it reads each radio group's error as the new descriptions intend. Other screen readers are not tested.
- A real phone and the real keyboard of a phone. Firefox is not run.
- Safari's own keyboard setting: with "Press Tab to highlight each item" off, Tab reaches fields only, which is why the suite presses Alt+Tab in WebKit.
- 200 percent browser zoom on real devices. The suite doubles the root text size, which is the same reflow rule.
- Windows high contrast and forced colours.
- The contrast of the drawn edge of a native radio or checkbox, which the browser paints.
- A sheet on real paper and in a real print dialog.
- The withdrawn state of the wording record `timing-request`, of the food screen, of a county card, of the bank screen and of a saved action record that names a withdrawn route. No control opens any of them in a browser, and the second export of ticket 29 does not withdraw the wording record. Each is proved at the package level by the ticket that owns it (17, 29), and the four cells `request/withdrawn`, `food/withdrawn`, `bank/withdrawn` and `record/withdrawn` are marked `h`.
- WCAG 2.2 criterion 3.3.7, redundant entry: a person returning from paper types the printed values again, because nothing is stored. That is the privacy design and is recorded as a limit, not fixed.

## Left to later tickets

- Ticket 31 checks that the typed boxes reach no storage, address, history state, title or console. This ticket adds no field and no seed.
- Ticket 33 writes the limits above into the README, and the Safari setting.
- Ticket 35 records the keyboard-only journey of the three core paths as automated, the hand passes as the owner's, and the list above as unverified.

## Readings

The spec, the PRD, `DESIGN.md` and the owner's decisions do not settle these. The ticket is built on the default, and the owner can confirm or change each one.

| # | Reading | Default taken |
|---|---|---|
| 1 | The Dec 7 shrink ("blockers on the three core paths only, the rest listed as limits") | Not applied. The shrink is decided at the end of Dec 7, after this ticket is filled in. If the owner applies it before this ticket is claimed, keep J1 to J3, the fixture additions, the table and the coverage command, and cut the sweeps T-A to T-O to the cells of the three paths, with the rest of `TABLE` set to a reason. That reason would be a new letter, so it needs the owner's words |
| 2 | How the table proves coverage | The fixture records each passed label to a file and `scripts/a11y-coverage.ts` compares the file with the table inside `vp run check`. Reading the suites' text instead would show a call that is never run |
| 3 | What a repeated name is fixed with | Name plus group, with a rename only for the four cases the review named: `Amount in dollars`, `I don't know`, `Change New cost` and `Remove New cost`. Radio names such as `Yes` and `Paid` repeat by design and are told apart by their group |
| 4 | When a position is added | Only when two boxes or rows on one screen have the same name, so every name that is unique today is unchanged and no existing selector breaks |
| 5 | Why each radio and checkbox carries the error | A radio group's own description is not read by every screen reader when focus lands on an inner button. The description is repeated on the inputs |
| 6 | "Keyboard alone" | Tab, Shift+Tab, Enter, Space, the arrow keys and typing. The browser's Back is not used, because a person without a pointer reaches Back through the page's own buttons. Reaching a screen for a sweep may use clicks, because the sweeps check the screen and not the route |
| 7 | Pay in J2 | Left out. The pay box is walked by the `enter-costs` stop lists, and expected pay is not counted, so Dana's figures are the same |
| 8 | J3 starts from a fresh page, not a second browser context | The keyboard path needs the privacy guard, which wraps only the test's own page. The fresh page holds an empty session, as a new context does. The new-context case is `paper-return` of ticket 27 |
| 9 | What "visited" means for a cell whose state is the same screen under another session | A state is a different session or clock, so `food/filled` is the food screen with work held, where the print-or-copy line shows, and `routes/filled` is the chooser with work held. They are visited on purpose even where an earlier suite used the label with an empty session |
| 10 | Links in the duplicate name check | Left out. A county card repeats an official address in several blocks, and each link carries its own `Link not working?` line. The text of the links is ticket 29's row L1 |
| 11 | Clipped text rule | Elements with `overflow` hidden or clip and no `clip-path`. A rule that read every box would flag the sheet's scrolling table wrapper, which is a scroll region on purpose |
| 12 | `error-screen/empty` | The error screen with no work is `error-screen/error`, so the empty cell is `k`. Its states `filled` and `fictional` are real: the screen then lists return values or shows the strip |
| 13 | `fallback` | The page shows one notice with two outside links. Only `outside-link` is a state. It is visited by `food-entry-only` row F12 |
| 14 | Text spacing and the fixed-element check | Included because the owner's list names enlarged text, and WCAG 2.2 asks for 1.4.12 and 2.4.11. They run on four states and in every cell |
| 15 | WebKit | The suite runs in both projects. No expected failure is added. A WebKit-only failure of a row of this ticket is fixed or the ticket stops and asks the owner |
| 16 | The accessible names of the money box and its tick box | `<label>: Amount in dollars` and `<label>: I don't know`, with a colon. They contain the visible words, so speech input that says the visible words still works |
| 17 | `vp run check` time | The suite adds about forty cell visits and three path runs. Each sweep calls `test.slow()`. If the run grows past what the owner will wait for, the owner decides what is cut. Nothing is cut here |
| 18 | The fixture is stronger than before | Earlier suites may meet a new check for the first time. The fault is fixed in the shared part. An earlier test's expected value is never edited |
| 19 | Renaming the money box | The box is named `<label>: Amount in dollars`, so an exact label lookup of the old name stops matching. The four known calls lose `{ exact: true }`, and any other the run finds is widened the same way and named in the Done note. The alternative, a visible label that holds the whole name, changes what a person sees and is not taken |
| 20 | The error row R1 | The card access group has no error today, because an unanswered access is stored as `I don't know`. The group error that every entry screen can show is the question about a withdrawal on the count day, so R1 uses it |
| 21 | The `partial` recipes | A cash amount left unknown gives `no figure yet` and the line `missing: the cash amount`, not `does not include`. So the `partial` state of the entry screen uses an unknown withdrawal fee, and the other `partial` states use a cost with an amount not known (the Phone cost of Z2) |
| 22 | How the duplicate-name check reads the page | From `ariaSnapshot()` with the line pattern written under Contracts, because the check should see names as the browser computes them and not as the code writes them. A line the pattern does not read is skipped, so a changed snapshot format makes the check pass quietly. Row F1 plants a duplicate and fails when the check stops seeing it |
| 23 | Print checks | Computed colour and border colour on each element of the sheet, with print media emulated, at the eleven points p1 to p11. A browser's own print preview and a real printer are not reached, and the list of what no browser run can show says so |
| 24 | Blocked by | 17, 19, 20, 21, 22, 27, 28 and 29. The paths and sweeps press the screens, labels and sheets those tickets build, and the entry-screen names extend the lock mechanism that tickets 17 and 19 built. The reasons are under What this ticket takes from earlier tickets |
| 25 | How `request/stale` is reached | On the fictional Dana example with the clock at 2026-12-26 (recipe Z7), the first day the record `timing-request` is stale. The warning does not depend on the session, so no typed session is needed |
| 26 | The sentence of reason `h` | It names no ticket, because the proof of the four withdrawn cells sits in different tickets (17 for the wording, 29 for the food screen, the bank screen and the saved record) |
| 27 | The name of the button that opens a request from a locked row | It takes the row's position when two locked rows share a label, so the names stay distinct. With a unique label it is the name the lock mechanism writes, so no existing selector changes |
| 28 | The line under an add button on Continue my work | The button gets a description that lists the line's id while the line shows, so the fixture's error check passes. Moving the line into a group would change the layout, and is not taken |

## Questions for the owner

None.

## Comments
- Done 2026-12-04: `vp run check` exit 0 on the working tree over 28f9b80 (1504 unit tests in 76 files, 5 todo; export checks pass; Chromium 482 passed, 2 skipped, and `a11y-coverage verify` reports every visited cell checked; WebKit 480 passed, 4 skipped).
  - Matrix: J1-J6, K1 (23 stops, including ticket 42's assets strip), K2 for 13 screens and the error screen, K3, T1-T5, F1-F6, N1-N6, N5b, N8, N8b, N9, R1-R4, L1 (adapted to R1's withdrawal question, because an empty entry is accepted), L2-L5 (L4 for request, record, continue and update; the update case uses the still-owed day error), S1-S6, P1-P2 at p1-p6, p8 and p9, C1-C3, U1-U6 (U4 now uses `week-sheet/empty`), X1.
  - Stopped, deferred tickets 18 to 21 and 29: N7, K2 for card-bill, card-guide and bank, L4 card-bill, p7, p10, p11, sweeps T-H and T-L. Their cells carry the new reason `m`: "Its ticket is deferred: the screen or the export it needs is not built." This sentence is the coordinator's, decided under the owner's standing instruction of 2026-12-04; the owner reads it at Gate 3.
  - Defects fixed: errors tied to grouped radios and checkboxes (six screens); money-field names `<legend>: Amount in dollars` and `<legend>: I don't know`; `, n of count` on repeated cost, withdrawal and Continue block names; add-button errors described; the money field's tick boxes carry its error (N9 failed first); calendar cells use the Field border colour.
  - Accessible names added beyond the ticket: `Clear my work, n of 2` and `Print or copy my work first, n of N`, set by `name-repeats.ts` after each commit. The review judged this the weaker layer but sound today. N8 and N8b fail with it disabled.
  - Readings: J1 uses ZIP 94401 and BenefitsCal; Z0 and J1 use 2026-12-03; J3 counts the after-plan row `Tue Dec 15, 2026 −$47 short` (ticket 26 E4); the sheet element is the parent of `[data-sheet-strip]`; `picture/empty` is a visited cell (ticket 42's "I can't tell yet").
  - Review: independent tier-2 review (reviewer agent, Opus 5.5), pass with fixes, all applied.
  - Unverified: VoiceOver and other screen readers; real phones; Firefox; Safari's Tab setting; real 200% zoom; forced colours; native control edges; real paper; withdrawn states of request, food, bank and record; WCAG 3.3.7; WebKit chooses day-list options by index and walks radios upward, so real keyboard selection there is unproved.
