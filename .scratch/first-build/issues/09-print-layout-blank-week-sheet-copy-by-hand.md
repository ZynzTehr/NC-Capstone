# 09: Print layout, blank week sheet, copy-by-hand view

**What to build:** A person on the start screen can ask for a blank week sheet without typing anything. They see a preview that is the sheet itself, press one button to print it, and get the same sections and the same numbered return lines as a filled sheet, all empty, ready for handwriting. After the print call they see one neutral line that never claims printing happened. If they cannot print, a copy-by-hand view shows the boxed return lines as large plain text. This ticket also builds the one print layout that every later sheet uses: the `SheetModel` type, the `SheetView` part that draws it on screen and on paper, the print stylesheet, and `toPlainText`. It runs the experiment that decides how the strip and the footer reach every printed page.

**Blocked by:** 06

**Status:** done

**Claimed by:** claude@local, 2026-11-30

**Baseline:** f6fecfea31a5dfdf9f88ebb30ce8b9400c284af3

**Phase:** 1

**Verify:** 2

**Decision references:** spec: Revised Plan; Module layout (the frozen contracts, ticket 09: `SheetModel` and `toPlainText`); Sheets and print (all of it, with the return block table, lines 1 to 9 and on); Shared parts and accessibility (`SheetView` is built here); One static document (the holder for which sheet a screen shows, the screen list); Open Points rows on screen ids and one preview screen, and on the blank week sheet printing whole; Testing Decisions (print media, stubbed print call, PDF artifact, `artifacts/`); Risks row on real printing. PRD: FR06, FR08, FR09, AC8, AC10, the section "The week sheet and paper path". `DESIGN.md`: Print; States (Empty, After print); Type; Layout; Interaction and accessibility; the Acceptance rows "Screen and paper agree" and "Black-and-white paper is complete". `docs/stack.md`: Styling row, Browser tests row. `.agents/rules/product-invariants.md`: 5, 8. `.agents/rules/authored-content.md`: 5, 6, 7. Review round 2: F105, F117 (stylesheets sit in `src/ui/styles/`).

- [x] The files under Target files exist. Nothing in `src/packages/sheets/` imports React, a browser API, a clock, `app.config.ts` or anything under `src/ui/`.
- [x] `src/packages/sheets/types.ts` matches the Types section exactly, and `toPlainText` and `blankWeekSheet` have the signatures written there and follow the rules written under them.
- [x] `blankWeekSheet` returns the model in the section "The blank week sheet", string for string.
- [x] The start screen shows the entry `Print a blank week sheet` from row 7 of ticket 06's start screen table, and it opens the preview with nothing typed. The foot of every screen shows the action `Blank sheet to print`.
- [x] The preview draws the sheet through `SheetView` only. The same `SheetModel` object feeds the screen and the paper. The blank sheet offers no choice of sections and prints whole.
- [x] The print stylesheet follows rules R1 to R14. The shell's strip, the shell's foot and the paragraph `#demonstration-notice` are hidden in print.
- [x] `Print this sheet` calls `window.print()` once inside a `try` block. After the call returns or throws, the screen shows the line `If nothing printed, copy the boxed lines by hand. Your work is still here.` No text on any screen says that printing happened.
- [x] Printing the blank sheet sends no command and sets no lock, because the blank sheet carries no plan dates.
- [x] The copy-by-hand screen shows `toPlainText(sheet)` as text at 1.5rem or larger.
- [x] The strip-and-footer experiment is run as written, and its result is recorded in the Done note: which mechanism shipped, the page count of the PDF, and what each page showed.
- [x] The named check passes: `pnpm check` runs the e2e suite `blank-print` under print media with a stubbed print call, and the suite writes the PDF artifact `artifacts/blank-print/blank-week-sheet.pdf`.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] The suite runs under the privacy guard from ticket 02 and the shared accessibility fixture from ticket 06, on the preview and the copy-by-hand screen.
- [x] The working name of the site appears in no file this ticket adds. The strip reads `name` from `app.config.ts`.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

| File | Holds |
|---|---|
| `src/packages/sheets/types.ts` | Every type in the Types section and the constant `SELF_PREPARED_LINE` |
| `src/packages/sheets/to-plain-text.ts` | `toPlainText` |
| `src/packages/sheets/blank-week-sheet.ts` | `blankWeekSheet` |
| `src/packages/sheets/index.ts` | Re-exports the three files above |
| `src/packages/sheets/blank-week-sheet.test.ts` | Rows B1 to B6 |
| `src/packages/sheets/to-plain-text.test.ts` | Rows T1 to T6 |
| `src/ui/parts/sheet-view.tsx`, `src/ui/parts/sheet-view.module.css` | The `SheetView` part |
| `src/ui/styles/print.css` | The global print rules R1 to R4. Imported once from `src/main.tsx`. If ticket 01's text fixes another folder for the global stylesheets, use that folder and keep the file name |
| `src/ui/screens/preview/preview.tsx`, `preview.module.css` | The preview screen |
| `src/ui/screens/copy/copy.tsx`, `copy.module.css` | The copy-by-hand screen |
| `src/ui/shell/today.ts` | `export function todayLocal(): string`. It reads `new Date()` with the local getters `getFullYear`, `getMonth` and `getDate` and returns the device's local date as `YYYY-MM-DD`, with the month and the day padded to two digits. It is the one place the app reads the device date. Ticket 07 names the same file and the same function, and its `ContentDate` return type is `string`. Whichever of the two tickets is built first writes the file, and the other uses it as it stands |
| `src/ui/screens/start/start-entries.ts` from ticket 06 | Changed: add row 7 of ticket 06's start screen table to `startEntries`. See Screens |
| `src/ui/shell/screens.ts` from ticket 06 | Changed: add `'copy'` to `SCREEN_IDS`, and register the screens `sheet` and `copy`. See Screens |
| `src/ui/shell/memory.tsx` from ticket 06 | Changed: `SheetSubject` becomes `{ kind: SheetKind; ref: string | null }`, with `SheetKind` imported as a type from `src/packages/sheets`. Ticket 06 expects this narrowing |
| `src/ui/shell/frame.tsx` from ticket 06 | Changed: the strip and the foot get the class `screen-only`, and the foot gains the print action. See Screens and R3 |
| `index.html` | Changed: the paragraph `#demonstration-notice` gets the class `screen-only`. Its id and its wording do not change. See R3 |
| `e2e/blank-print.spec.ts` | Rows P1 to P12. Use the file suffix that ticket 02's `privacy-guard` suite uses if it differs |

## Screens

The preview screen has the id `sheet` from ticket 06's screen id table. That table has no row for the copy-by-hand view, so this ticket adds the id `copy` to `SCREEN_IDS`. Adding a screen is not a change to a frozen contract. Both ids match the pattern that ticket 02's privacy guard allows in `history.state`.

| Id | Page title | Heading (`h1`) | Can be shown when | Otherwise |
|---|---|---|---|---|
| `sheet` | `Sheet preview` | The sheet's `title` | `subject.sheet` is not null and names a sheet the screen can build from memory | Opens Start, and the shell replaces the entry |
| `copy` | `Copy by hand` | `Copy by hand` | The same rule as `sheet` | Opens Start, and the shell replaces the entry |

Which sheet the two screens show is held in memory, in `subject.sheet` of the holder that ticket 06 builds. It is never in the address or in `history.state`. Its type is ticket 06's `SheetSubject`, which this ticket narrows to `{ kind: SheetKind; ref: string | null }`. This ticket stores one value there: `{ kind: 'blankWeekSheet', ref: null }`. In this ticket both `canShow` rules are true only when `subject.sheet` is not null and its `kind` is `'blankWeekSheet'`. There is one preview screen for every sheet. Later tickets store other kinds and widen the two rules: ticket 08 stores `routeCard` and `foodNowChecklist` with a route id in `ref`, and ticket 23 stores `weekSheet` and adds an optional `options` field to the type.

**Start screen.** Add row 7 of ticket 06's start screen table to `startEntries`, after the rows already there: `{ id: 'blank-sheet', label: 'Print a blank week sheet', description: 'Fill it in by hand. Nothing is typed.', to: 'sheet', subject: { sheet: { kind: 'blankWeekSheet', ref: null } } }`. The start screen draws it as a `choice` button with its description beneath, as it draws every entry. Pressing it calls `navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })`.

**Foot action.** Ticket 06 leaves the print action at the foot of every screen to this ticket. Add one foot action in `frame.tsx`: `{ label: 'Blank sheet to print', to: 'sheet', subject: { sheet: { kind: 'blankWeekSheet', ref: null } } }`. Its label differs from the start entry's label on purpose, so that no screen has two controls with the same name and a test can find `Print a blank week sheet` as one button. On the preview itself the action shows the blank sheet in place of the sheet on screen, as ticket 06's `navigate` does for the current screen.

**Preview screen.** Top to bottom:

1. The heading, which is the sheet's `title`: `Blank week sheet`.
2. For a `blankWeekSheet` value, the line `This is what the printer gets. The sheet prints whole.` Ticket 23 adds the `weekSheet` value with its own line.
3. The primary button `Print this sheet`.
4. The text buttons `Copy by hand instead`, which opens `copy`, and `Back to start`. `Copy by hand instead` is shown only when the model has at least one section with `copyByHand` true. A later sheet with no `copyByHand` section does not show `Copy by hand instead`.
5. A status region with `role="status"`, empty until the print call has been made. After it, the region holds `If nothing printed, copy the boxed lines by hand. Your work is still here.`
6. `SheetView` with the model.

The preview builds the model once, in a `useState` initializer during its first render. It reads the device date there by calling `todayLocal()` from `src/ui/shell/today.ts`. No screen calls `new Date()` itself. For a `blankWeekSheet` value the model is `blankWeekSheet({ siteUrl, printDate })`, with that date as `printDate` and `siteUrl` from `app.config.ts`. Later tickets add the builders for their own kinds. Ticket 10's error test breaks `getFullYear` and relies on the date being read during render, so `todayLocal` must call `getFullYear`, and the call to `todayLocal` must not move into an event handler or an effect. Ticket 14 uses the same function for its `today`.

Items 1 to 5 carry the class that R3 hides in print.

**Copy-by-hand screen.** The heading `Copy by hand`. The line `Copy these lines onto paper. The rest of the sheet can be copied from its preview.` Then `toPlainText(sheet)` in one element with `white-space: pre-wrap`, the body font, 1.5rem, and no sideways scroll at 320px. Then the text button `Back to the sheet`, which opens `sheet`. The model is built the same way as on the preview.

Both screens set focus and the page title the way ticket 06's shell does for every screen.

## Types

Write this file as it stands. `SheetModel` and `toPlainText` are frozen at the end of phase 1. Later tickets may add a sheet kind, a block kind, a cell kind, an optional field or a section. They may not rename, remove or change the meaning of anything here without the owner's word. The package imports nothing in this ticket. A money cell has the same two fields as the domain's `MoneyText`, so a later ticket can spread the result of `formatMoney` into it.

```ts
// src/packages/sheets/types.ts

export type SheetKind =
  | 'blankWeekSheet' | 'weekSheet' | 'assistanceWorksheet' | 'routeCard'
  | 'foodNowChecklist' | 'timingRequest' | 'hardshipRequest' | 'cardGuide'

/** One value on a sheet. Plain text only, never markup.
 *  money: a figure from the domain's formatMoney, with the lines that name what it leaves out.
 *  A partial figure is never stored without its lines.
 *  tag: a status word, stored without brackets and printed as '[' + word + ']'.
 *  blank: a box to write in by hand. */
export type Cell =
  | { kind: 'text'; text: string }
  | { kind: 'money'; figure: string; lines: string[] }
  | { kind: 'tag'; word: string }
  | { kind: 'blank' }

export type FieldRow = { label: string; hint: string | null; cell: Cell }
export type LineValue = { label: string | null; cell: Cell }
export type NumberedLine = { number: number; label: string; hint: string | null; values: LineValue[] }

export type Block =
  | { kind: 'paragraph'; text: string }
  | { kind: 'fields'; heading: string | null; rows: FieldRow[] }
  /** The numbered return lines. newValuesColumn adds one empty box per line for a changed value. */
  | { kind: 'numbered'; lines: NumberedLine[]; newValuesColumn: boolean }
  /** Every row has one cell per column. */
  | { kind: 'table'; caption: string; columns: string[]; rows: Cell[][] }
  /** Ruled lines for handwriting. lines is 1 or more. */
  | { kind: 'writeIn'; label: string; lines: number }
  | { kind: 'checklist'; items: string[] }
  /** An official page, printed with its address written out. */
  | { kind: 'source'; label: string; url: string }

export type SheetSection = {
  id: string
  heading: string
  /** Drawn inside one box. True for the return block. */
  boxed: boolean
  /** Included in toPlainText. True for the return block. */
  copyByHand: boolean
  blocks: Block[]
}

export type ContentVersion = { id: string; version: number }

/** printDate is the device date when the preview opened, written 'YYYY-MM-DD'. */
export type SheetFooter = { siteUrl: string; printDate: string; versions: ContentVersion[] }

export type SheetModel = {
  kind: SheetKind
  title: string
  /** True when the sheet holds a fictional example's data. The strip then reads FICTIONAL. */
  fictional: boolean
  /** In print order. A section that is not selected is not in the list. */
  sections: SheetSection[]
  footer: SheetFooter
  /** null when the strip and footer are fixed to the page by the print stylesheet.
   *  Otherwise the section ids on each printed page, in order, and every section id appears once. */
  pages: string[][] | null
}

export const SELF_PREPARED_LINE = 'Self-prepared and user-reported'

// to-plain-text.ts
export function toPlainText(sheet: SheetModel): string

// blank-week-sheet.ts
export function blankWeekSheet(input: { siteUrl: string; printDate: string }): SheetModel
```

### toPlainText

`toPlainText` returns the text of every section whose `copyByHand` is true, in order. It reads no clock and does not change its input. The rules:

- A section is its heading on one line, then its blocks. Sections are separated by one empty line. Lines are joined with `\n`. There is no trailing newline. A sheet with no such section returns the empty string.
- Cell text: a text cell is its text. A money cell is its figure, then for each of its lines a space and the line in round brackets: `−$7 short (does not include: Phone, amount not known)`. A tag cell is `[` + word + `]`. A blank cell is eight underscores: `________`.
- A paragraph is its text on one line.
- A fields block is its heading on one line when the heading is not null, then one line per row: the label, then ` (` + hint + `)` when the hint is not null, then `: `, then the cell text.
- A numbered block is one line per numbered line: the number, `. `, the label, then ` (` + hint + `)` when the hint is not null, then `: `, then the values joined with `; `. A value is its label and a space, when the label is not null, then the cell text. The new values column is not written.
- A table is its caption on one line, the column names joined with ` | ` on the next, then one line per row with the cell texts joined with ` | `.
- A write-in block is one line: the label, `: `, eight underscores.
- A checklist is one line per item: `[ ] ` + item.
- A source block is one line: the label, `: `, the address.

## The blank week sheet

`blankWeekSheet({ siteUrl, printDate })` returns: `kind: 'blankWeekSheet'`, `title: 'Blank week sheet'`, `fictional: false`, `footer: { siteUrl, printDate, versions: [] }`, `pages` as the experiment decides, and the eight sections below in this order. Every cell is `{ kind: 'blank' }` unless the table says otherwise. Every `boxed` and `copyByHand` is false except on the return block. The function reads no clock.

The wording below is fixed. The owner reads it at Gate 1. The lines of the request block and the action summary are not part of the frozen contract, and tickets 17, 19, 22 and 23 may change them when they add their own sections.

**1. `balances`, heading `Balances and plan dates`**

A fields block with a null heading:

| Label | Hint |
|---|---|
| `Plan start, Day 1` | `a date` |
| `Plan length` | `14 or 21 days` |
| `Plan end` | `Day 14 or Day 21` |
| `Balances counted on` | `a day in the plan, and a time if I want` |
| `Cash` | `an amount, or I don't know` |
| `Card` | `an amount, I don't know, or No card` |
| `Card access` | `available, unavailable or unknown` |
| `Usable total` | `cash, plus card money only when the card can be used` |

Then a paragraph: `Count only money already received. Expected pay, pending aid and a check that cannot be used yet are not counted.`

**2. `costs`, heading `Costs and day by day`**

- A paragraph: `Write each cost once, on lines 9 to 16 in the box "To continue on the website".`
- A table with the caption `Day by day` and the columns `Day`, `Date`, `Costs this day`, `Cash left`, `Card left`, `Total left`, `Actual`. It has 21 rows. The first cell of each row is a text cell: `1` to `14` for the first fourteen rows, then `15 (21 day plan)`, `16 (21 day plan)` and so on to `21 (21 day plan)`. The other six cells of every row are blank.

**3. `firstGap`, heading `First gap and payment limits`**

- A fields block with a null heading: `First short day` with the hint `the first day the total goes below zero`; `Short by` with no hint; `Total left at plan end` with no hint.
- A write-in block, label `This figure does not include`, 2 lines.
- A write-in block, label `Costs with no settled way to pay`, 2 lines.
- A paragraph: `A figure below zero means a need that is not met. It is not permission to overdraw.`

**4. `requests`, heading `Requests`**

- A paragraph: `Write a request and its answer in the request block in the box "To continue on the website".`
- A paragraph: `The first terms stay in force until someone agrees to a change. Money moved to a later day is still owed.`

**5. `actions`, heading `What happened`**

- A fields block with a null heading and no hints: `Started, and the day`; `Reported as sent or handed in, and the day`; `Evidence I hold`; `Proof asked for, and the day`; `Answer, and the day`; `Issued`; `Usable`.
- A paragraph: `Sent or handed in does not mean accepted. Opening a website files nothing.`

**6. `nextStep`, heading `Next official step`**

- A write-in block, label `My next step`, 2 lines.
- A fields block with a null heading and no hints: `Place this step is for`; `Next day I will check`.
- A paragraph: `A day I choose to check is not an agency deadline.`

**7. `returnBlock`, heading `To continue on the website`, `boxed: true`, `copyByHand: true`**

- A paragraph: `These numbered lines are the values the website asks for. Write a changed value in the new value column.`
- A numbered block with `newValuesColumn: true` and sixteen lines:

| Number | Label | Hint | Values, each a blank cell |
|---|---|---|---|
| 1 | `Plan start, Day 1` | `a date` | One value with a null label |
| 2 | `Plan length` | `14 or 21 days` | One value with a null label |
| 3 | `Balances counted on` | `a day in the plan, and a time if I want` | One value with a null label |
| 4 | `Cash` | `an amount, or I don't know` | One value with a null label |
| 5 | `Card` | `an amount, I don't know, or No card` | One value with a null label |
| 6 | `Card access` | `available, unavailable or unknown` | One value with a null label |
| 7 | `Withdrawal not yet in these balances` | `only when one is recorded` | `Day`; `Cash received`; `Fee, or I don't know` |
| 8 | `Expected pay` | `optional, and any part may be unknown` | `Day`; `Amount`; `Usable day`; `Method`; `Confirmed` |
| 9 to 16 | `Cost` | null | `Label`; `Amount, or I don't know`; `One day, first and last day, through plan end, or no date`; `Can be paid by`; `Paid from`; `Kind`; `Issuer, for a card minimum` |

- A fields block, heading `Request block`, no hints: `Cost line number`; `Status`.
- A fields block, heading `If it is a payment timing request`, no hints: `Proposed first amount and day`; `Proposed later amount and day`; `Agreed first amount and day, and paid or not`; `Agreed later amount and day, and paid or not`.
- A fields block, heading `If it is a card bill request`, no hints: `Proposed payment`; `Confirmed payment, and paid or not`; `Confirmed from day`; `Confirmed through day`; `Confirmed on`; `Reported fee or catch-up amount, and day`; `Questions still unanswered`.
- A fields block, heading `Action summary`, no hints: `What I choose to copy from What happened`.

The blank sheet has no source versions line and no check line. Ticket 23 adds both to the filled sheet.

**8. `handwriting`, heading `Notes by hand`**

- A write-in block, label `Changed balances, paid costs, answers and my next check day`, 8 lines.

## SheetView

`SheetView({ sheet }: { sheet: SheetModel }): ReactElement` is the only code that draws a sheet. It reads `name` from `app.config.ts` for the strip. `ReactElement` is imported as a type from `'react'`, and the two screens return the same type. It draws:

- The strip, marked `data-sheet-strip`: the name, ` · `, the sheet's title, and ` · FICTIONAL` when `sheet.fictional` is true.
- Each section as a `section` element marked `data-sheet-section`, labelled by its heading, which is an `h2`. A boxed section has a 1px border on all sides.
- A paragraph as a `p`.
- A fields block as its heading in an `h3`, when not null, and one row per field marked `data-sheet-row`: the label in bold, the hint beneath it in normal weight, and the cell on the right.
- A numbered block as a real `table` with the column headers `Line`, `What to write`, `Value` and, when `newValuesColumn` is true, `New value`. Each numbered line is one `tr` marked `data-sheet-row`. The hint sits under the label. The values of one line stack one under another in the `Value` cell, one row per value. A value with a label shows the label on the left half of its row and its cell on the right half. A value with a null label is its cell alone, as wide as the `Value` cell. The label is never drawn above its cell, because that makes a cost line too tall for two to share a page. The new value cell is one blank box.
- A table block as a real `table` with a `caption` and `th scope="col"` headers. Each body row is marked `data-sheet-row`. On screen every table sits in a wrapper with `role="region"`, `tabindex="0"`, an `aria-label` equal to the caption or the section heading, and `overflow-x: auto`, so a wide table scrolls inside its wrapper and the page never scrolls sideways.
- A write-in block as its label and the given number of ruled lines, each marked `data-sheet-row`.
- A checklist as a list whose items each start with an empty drawn box.
- A source block as the label followed by the address as plain text. It is not a link, so `ExternalLink` is not needed here.
- A text cell as text. A money cell as the figure in bold tabular numerals with each of its lines on its own line beneath. A tag cell as `[` + word + `]` in bold capitals. A blank cell as an empty box with a bottom rule and the visually hidden text `blank`, marked `data-sheet-blank`.
- The footer, marked `data-sheet-footer`, as one run of text joined with ` · `: the site address; `Print date: ` + `printDate`; when `versions` is not empty, `Versions: ` + each entry as id, a space, `v` and the version, joined with `, `; and `SELF_PREPARED_LINE`.

On screen the strip sits once above the first section and the footer once below the last. All text is rendered as text through React. There is no `style` attribute, no image, no QR code and no link.

Ticket 10 changes the money cell to draw through `ProjectedAmount`, which it builds.

## Print stylesheet rules

R1 to R4 are in `src/ui/styles/print.css`. The rest are in `sheet-view.module.css` under `@media print`, except where a rule names the screen.

- R1. `@page { size: letter; margin: 0.5in; }`
- R2. Under `@media print`, the page background is white and all text is black, `#000`. No element has a background fill. No rule depends on colour.
- R3. Under `@media print`, everything that is not the sheet is hidden with `display: none`: the shell's strip and foot line, the screen's heading, lines, buttons and status region. Use one class, `screen-only`, defined in `print.css`. The shell's strip and its foot from ticket 06 get this class in this ticket, in `frame.tsx`. The demonstration line is not inside the shell. It is the paragraph `#demonstration-notice` in `index.html`, straight after the root element. That paragraph also gets the class `screen-only`, so it is hidden in print: `<p id="demonstration-notice" class="screen-only">`. Its id and its wording stay as ticket 02 wrote them.
- R4. Under `@media print`, no text is smaller than 12pt. The body text of a sheet is 12pt, a section heading 14pt bold, and the strip and footer 12pt.
- R5. One column. The sheet uses the full width of the page inside its margins.
- R6. Every rule and box edge is 1px solid black.
- R7. Every element marked `data-sheet-row` has `break-inside: avoid`.
- R8. Every element marked `data-sheet-section` has `break-inside: avoid`. A section taller than a page still breaks, and it breaks only between rows.
- R9. A heading has `break-after: avoid`, so it is never the last line on a page.
- R10. A blank cell and each ruled line of a write-in block is at least 8mm high. Ruled lines are 8mm apart or more.
- R11. A table header row has `display: table-header-group`, so it repeats on each page the table reaches.
- R12. Under `@media print` the table wrapper has `overflow: visible`.
- R13. The strip and the footer print on every page by the mechanism the experiment below settles.
- R14. On screen the sheet uses the same rules, boxes and 1px edges, in the Ink and Rule colours from `DESIGN.md`, so the preview and the paper share one look.

## The strip-and-footer experiment

The question is whether the strip and the footer appear on every printed page, with no row hidden under either. This is not one of the stack experiments, and a failure of the default does not stop the ticket.

**Default.** Under `@media print` the strip has `position: fixed; top: 0; left: 0; right: 0; height: 10mm` and the footer `position: fixed; bottom: 0; left: 0; right: 0; height: 14mm`. To keep rows out from under them, `SheetView` wraps the sections in one table with `role="presentation"`: a `thead` with one empty cell 10mm high, a `tbody` with one cell that holds every section, and a `tfoot` with one empty cell 14mm high. Under `@media print` the `thead` has `display: table-header-group` and the `tfoot` has `display: table-footer-group`, so the browser repeats the two empty cells on each page. On screen the wrapper table and its parts have `display: block` and the two empty cells have `display: none`. `blankWeekSheet` returns `pages: null`.

**How to judge it.** Build the site, run row P9 to write `artifacts/blank-print/blank-week-sheet.pdf` from Chromium, and open the PDF. The default passes when every page shows the strip at the top and the footer at the bottom, no row or heading is drawn under either, and no row is split across two pages. Record the page count and the result for each page in the Done note.

**Fallback.** If the default fails, remove the fixed positioning and the wrapper table. A page block must fit on one printed page, because a page block that runs over leaves a page with no strip and no footer. The page inside its margins is 254mm high. At 12pt text and 8mm boxes the day table with 21 rows is taller than that, and so is the return block, where one cost line with its seven values is about 70mm high. So `blankWeekSheet` then splits the day table and the return block, and returns fifteen sections in this order:

- `balances`, as section 1.
- `costs`, as section 2, with rows `1` to `14` only in its table.
- A new section: id `costsMore`, heading `Costs and day by day, continued`, holding one table with the caption `Day by day, continued`, the same seven columns and the rows `15 (21 day plan)` to `21 (21 day plan)`.
- `firstGap`, `requests`, `actions` and `nextStep`, as sections 3 to 6.
- `returnBlock`, heading `To continue on the website`, holding its paragraph and a numbered block with lines 1 to 6.
- `returnBlockPay`, holding a numbered block with lines 7 and 8.
- `returnBlockCosts1`, `returnBlockCosts2`, `returnBlockCosts3` and `returnBlockCosts4`, each holding a numbered block with two cost lines: 9 and 10, 11 and 12, 13 and 14, 15 and 16.
- `returnBlockMore`, holding the four fields blocks from `Request block` to `Action summary`.
- `handwriting`, as section 8.

The seven sections from `returnBlock` to `returnBlockMore` have `boxed: true` and `copyByHand: true`. The six after `returnBlock` have the heading `To continue on the website, continued`. Every numbered block keeps `newValuesColumn: true`, and the lines keep their numbers, labels, hints and values.

`pages` is `[['balances'], ['costs'], ['costsMore'], ['firstGap', 'requests'], ['actions', 'nextStep'], ['returnBlock'], ['returnBlockPay'], ['returnBlockCosts1'], ['returnBlockCosts2'], ['returnBlockCosts3'], ['returnBlockCosts4'], ['returnBlockMore'], ['handwriting']]`. That is thirteen page blocks, in the order of the section list.

These page blocks are sized for 12pt text at a line height of 1.6 or less, cell padding of 2mm or less, and the value layout written under SheetView. A rough layout at those sizes put the tallest block, `costs`, at about 230mm and each cost block at about 200mm. Keep the print styles inside those sizes.

When `pages` is not null, `SheetView` draws one page block per entry, marked `data-sheet-page`. Each page block holds its own strip, its sections in the listed order and its own footer. Under `@media print` each page block has `break-after: page`, except the last. On screen the page blocks follow one another with the strip and footer shown on each. Judge the fallback the same way. It passes when the PDF's page count equals the number of page blocks, which is thirteen, and every page shows the strip and the footer. Count pages in the test with `pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g).length`. If a page block still runs onto a second page, stop and ask the owner.

In the fallback these rows use the fallback's sections, and every other row stays as written:

- B1: the fifteen section ids in the order above.
- B2: the `costs` table has 14 rows that start with `1` to `14`. The `costsMore` table has the caption `Day by day, continued`, the same seven columns and 7 rows that start with `15 (21 day plan)` to `21 (21 day plan)`.
- B3: the sixteen lines are read across the six numbered blocks from `returnBlock` to `returnBlockCosts4`, in order. The seven return sections are boxed and `copyByHand`, and no other section is.
- B4: the four fields blocks are in `returnBlockMore`.
- T1: the first eight lines are the first eight lines under "Expected plain text". Line 9 is empty, line 10 is `To continue on the website, continued`, and line 11 is line 7 of the return block. The text has exactly six empty lines, one between each pair of return sections. The other checks of T1 stay.
- P2: the fifteen section headings appear in the order above. The `Day by day` table has 14 body rows and the `Day by day, continued` table has 7.
- P9: the PDF has thirteen pages.

Record in the Done note which mechanism shipped. `SheetView` supports only the mechanism that shipped, plus `pages: null` or a filled `pages` as that mechanism needs.

**What stays unverified.** The automated check is a print-media assertion that the strip and the footer are present and that rows and sections carry `break-inside: avoid`. Whether they appear on every sheet of real paper, with nothing split, is checked by the owner's hand print at each gate. Safari is covered by that hand print only. If Safari drops the strip or footer on later pages, the owner decides at the gate whether to switch to the fallback.

## I/O and edge cases

Unit rows B1 to B6 and T1 to T6 call the package with `siteUrl` `site.invalid` and `printDate` `2026-12-02`. The address is written with no scheme, because ticket 02's ban B38 forbids a written `http:` or `https:` address in any file under `src/` outside `src/packages/content/`, test files included. Browser rows P1 to P12 run on the export with the clock fixed at 2026-12-02 and `window.print` replaced by a stub that counts its calls. Expected section lists are for the default mechanism.

| Row | Input or state | Expected outcome |
|---|---|---|
| B1 | `blankWeekSheet(input)` | `kind` is `blankWeekSheet`, `title` is `Blank week sheet`, `fictional` is false, the footer is `{ siteUrl: 'site.invalid', printDate: '2026-12-02', versions: [] }`, and the section ids in order are `balances`, `costs`, `firstGap`, `requests`, `actions`, `nextStep`, `returnBlock`, `handwriting` |
| B2 | The table in the `costs` section | The caption is `Day by day`. The seven columns are `Day`, `Date`, `Costs this day`, `Cash left`, `Card left`, `Total left`, `Actual`. There are 21 rows. Row 14 starts with the text `14`. Rows 15 to 21 start with `15 (21 day plan)` to `21 (21 day plan)`. Every other cell is blank |
| B3 | The numbered block in `returnBlock` | Sixteen lines numbered 1 to 16. Lines 1 to 8 have the labels and hints in the table above. Lines 9 to 16 have the label `Cost`, a null hint and seven values with the seven labels above. Every cell is blank. `newValuesColumn` is true. The section is boxed and `copyByHand`, and no other section is |
| B4 | The fields blocks in `returnBlock` | Four blocks with the headings `Request block`, `If it is a payment timing request`, `If it is a card bill request` and `Action summary`, with 2, 4, 7 and 1 rows |
| B5 | `blankWeekSheet` called twice with the same input, and once with `printDate` `2026-12-03` | The first two results are deeply equal. The third differs only in `footer.printDate` |
| B6 | Every string in the model | None holds `name` from `app.config.ts`. None matches `/\$\d/`, so the blank sheet prints no figure. None holds `http` |
| T1 | `toPlainText(blankWeekSheet(input))` | The first eleven lines are exactly the lines under "Expected plain text" below. The text has sixteen lines that start with a number and a full stop. It holds the line `Request block`. It does not hold `Balances and plan dates`. It does not end with a newline |
| T2 | A sheet with one `copyByHand` section headed `Check`, holding a numbered line 1 labelled `End of plan` with a null hint and one value: a null label and the money cell `{ figure: '−$7 short', lines: ['does not include: Phone, amount not known'] }` | `Check\n1. End of plan: −$7 short (does not include: Phone, amount not known)` |
| T3 | The same shape with a tag cell `PENDING`, with a text cell `Day 5, Sat Dec 5`, and with a blank cell | `[PENDING]`, `Day 5, Sat Dec 5` and `________` in place of the figure |
| T4 | A sheet whose sections all have `copyByHand` false | The empty string |
| T5 | A `copyByHand` section headed `Parts` with a table (caption `Days`, columns `Day` and `Left`, one row of the text `1` and a blank), a write-in block labelled `Notes` with 3 lines, a checklist of `Bring copies`, and a source block labelled `Official page` with the address `site.invalid/page` | `Parts\nDays\nDay \| Left\n1 \| ________\nNotes: ________\n[ ] Bring copies\nOfficial page: site.invalid/page`, where `\|` stands for the bar character |
| T6 | A sheet with two `copyByHand` sections, each with one paragraph | The two sections are separated by exactly one empty line, and `toPlainText` leaves a deep-frozen input unchanged |
| P1 | Start at 360px wide, nothing typed | The button `Print a blank week sheet` is shown with the line `Fill it in by hand. Nothing is typed.` The foot shows the action `Blank sheet to print`. Pressing the button shows the preview with focus on the heading `Blank week sheet`. The address is still the origin alone |
| P2 | The preview | The eight section headings appear in the order of B1. The `Day by day` table has 21 body rows. The return block shows line numbers 1 to 16. The screen has no control that chooses sections |
| P3 | The preview under print media | The strip is visible and holds `name` from `app.config.ts` and `Blank week sheet`, and does not hold `FICTIONAL`. The footer is visible and holds `siteUrl` from `app.config.ts`, `Print date: 2026-12-02` and `Self-prepared and user-reported`. The screen heading, the buttons, the status region, the shell's strip, the shell's foot and the paragraph `#demonstration-notice` are not visible |
| P4 | The preview under print media | Every element marked `data-sheet-section` and every element marked `data-sheet-row` has the computed `break-inside` value `avoid` |
| P5 | The preview under print media | The computed text colour of the sheet is `rgb(0, 0, 0)`. No element in the sheet has a background colour other than white or transparent. The sheet holds no `img`, `svg`, `canvas` or `a` element. No text element in the sheet has a computed font size under 16px, which is 12pt. Every element marked `data-sheet-blank` and every ruled write-in line is at least 30px high, which is 8mm |
| P6 | `Print this sheet` pressed once | The print stub was called exactly once. The status region holds `If nothing printed, copy the boxed lines by hand. Your work is still here.` The preview is still shown. No text on the screen matches `/printed successfully|has been printed|was printed/i` |
| P7 | `window.print` replaced by a stub that throws, then `Print this sheet` pressed | The same neutral line appears. The error screen is not shown and the preview is still shown |
| P8 | `Copy by hand instead` on the preview of the blank sheet | The button is shown, because the return block has `copyByHand` true. The copy-by-hand screen is shown with focus on the heading `Copy by hand`. Its text block starts with the line `To continue on the website` and holds the line `1. Plan start, Day 1 (a date): ________`. Its computed font size is 24px or more. `Back to the sheet` shows the preview again with no page load |
| P9 | The preview in Chromium, `page.pdf({ format: 'Letter', preferCSSPageSize: true })` | The file `artifacts/blank-print/blank-week-sheet.pdf` is written and is not empty. The row is skipped in WebKit |
| P10 | The preview and the copy-by-hand screen under the shared accessibility fixture | Zero axe violations, no sideways scroll, every control at least 44 by 44 CSS pixels, and reflow at 320px, at 1280px and at 200 percent |
| P11 | From the preview: Back, then Forward, then a reload | Back shows Start. Forward shows the preview with the blank sheet again, with no page load and no request. The reload shows Start, and Forward after it opens Start, because the entry belongs to an earlier page load |
| P12 | The whole suite under the privacy guard | Every request is a same-origin static GET, nothing is written to storage, `history.state` holds only the marker, a screen id, which is `start`, `sheet` or `copy`, and the page-load id, and the console is clean |

### Expected plain text

The first eleven lines of `toPlainText(blankWeekSheet(input))`:

```text
To continue on the website
These numbered lines are the values the website asks for. Write a changed value in the new value column.
1. Plan start, Day 1 (a date): ________
2. Plan length (14 or 21 days): ________
3. Balances counted on (a day in the plan, and a time if I want): ________
4. Cash (an amount, or I don't know): ________
5. Card (an amount, I don't know, or No card): ________
6. Card access (available, unavailable or unknown): ________
7. Withdrawal not yet in these balances (only when one is recorded): Day ________; Cash received ________; Fee, or I don't know ________
8. Expected pay (optional, and any part may be unknown): Day ________; Amount ________; Usable day ________; Method ________; Confirmed ________
9. Cost: Label ________; Amount, or I don't know ________; One day, first and last day, through plan end, or no date ________; Can be paid by ________; Paid from ________; Kind ________; Issuer, for a card minimum ________
```

## Comments

- Done 2026-11-30: `vp run check` exit 0 on 3031b43, rerun by the coordinator (471 unit tests, 101 Chromium browser tests, 97 of 100 on WebKit); matrix: B1 to B6 in `blank-week-sheet.test.ts`, T1 to T6 in `to-plain-text.test.ts`, P1 to P15 in `e2e/blank-print.spec.ts` with P10 through the accessibility checks in P2, P6 and P8, all tested; review: code review by the reviewer agent on opus, pass with follow-ups, all fixed in 3031b43 (screens remount on every navigation, a distinct label on the scroll region, no page-break push on the two sections taller than a page, a footer that cannot clip, the lint exception scoped to `sheet-view.tsx`, list keys that cannot collide). Experiment: the default mechanism shipped, a fixed strip and footer with a wrapper table, and no fallback code exists; the blank week sheet prints on 10 pages, pinned by P9, with the strip and footer on every page, no row split and no heading stranded; the PDF is written to `artifacts/blank-print/blank-week-sheet.pdf`. Departures: `jsx-a11y/no-noninteractive-tabindex` allows a tab stop on a `section` in `sheet-view.tsx` only, because a scrolling region must be reachable by keyboard; a `section` with a label and an `output` element stand in for `role="region"` and `role="status"`; the bottom spacer is 17mm, not 14mm, to clear the footer rule; added `build-sheet.ts` and `footer-text.ts`, not in the file table; `shown()` in `frame.tsx` tests a foot action against memory merged with the action's own subject. unverified: real paper and Safari; page 7 of the PDF was read as text, not seen; the keyboard scroll of the wide tables was not tried by hand.
- **Gate 3 fix (2026-12-10, Tier 3 review L2-B1):** Under Chromium print pagination, `.footer { position: fixed; bottom: 0; }` dropped off 100% of printed pages whenever `scrollY > 0` (observed on 5 scrolled Gate 3 PDFs). Moved `[data-sheet-footer]` into the wrapper table's `<tfoot className={styles.wrapperFoot}>` (`src/ui/parts/sheet-view.tsx`, `src/ui/parts/sheet-view.module.css`) with a `17mm` bottom-aligned `.footerCell` so the footer repeats on every printed page regardless of scroll position while preserving every page count and cap (including `blank-week-sheet.pdf` at 10 pages). Added per-page footer assertions for scrolled PDFs in `e2e/week-sheet.spec.ts`, `e2e/paper-return.spec.ts`, and `e2e/record-what-happened.spec.ts`.
