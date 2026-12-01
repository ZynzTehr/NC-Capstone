# 23: Filled week sheet with return values

**What to build:** A person who has entered money and costs, or loaded a fictional example, opens My week sheet. They see their usable total, the end figure and the first short day, choose which parts print, and press Preview and print. The preview is the sheet: balances and plan dates, the costs with a day-by-day table and a blank column for actual figures, the first gap and payment restrictions, the numbered return block titled "To continue on the website", and handwriting space. The return block ends with a check line that states the end figure and the first short day, so a later re-entry can be compared with it. The first print of the sheet fixes the plan dates. A cancelled or failed print keeps all work, and the return block can be copied by hand as plain text. From this ticket on, every outside link is preceded by a line that offers to print or copy the work first, and the error screen offers the return values. This ticket builds the sheet for balances and costs only. Tickets 17, 19, 20 and 22 each add their own section later.

**Blocked by:** 07, 15

**Status:** done

**Claimed by:** claude@local, 2026-12-01

**Baseline:** 07479561d0f9edce88fb0c252b3cde8942758074

**Phase:** 2

**Verify:** 2

**Decision references:** spec: Sheets and print (the week sheet's sections, the return block table, the application summary, the footer, the after-print line, the copy-by-hand view); One static document (the error screen); Content register (the print-or-copy line ahead of outside links); Module layout (`sheets`, `SheetModel`, `toPlainText`); Forecast rules (`formatMoney`, the money picture's lines); Open Points rows on the Day 1 lock, on source versions and the as-of time, on worked branches, and on the two lines beneath the headline; Risks and Limits (a phone discarding the tab, a mistyped value on re-entry); Phases (the phase 2 Exit); Scope control (the Dec 3 row). PRD: FR06, FR07, FR08, FR09, AC3, AC8 (the filled sheet), AC10 (a cancelled print), the section "The week sheet and paper path", the Dana and Renee fixtures. `DESIGN.md`: Words; Screens (My week sheet, sketch w3); States (Partial, Unresolved, Fictional, After print, Outside link); Print; Acceptance (the row "Screen and paper agree"). `.agents/rules/product-invariants.md`: 1, 2, 4, 5, 7, 9. `.agents/rules/authored-content.md`: 5, 6, 7. Ticket 03: `forecast`, `formatMoney`, `formatAmount`, `dayLabel`, `formatDate`. Ticket 06: the screen id table, the holder and its `SheetSubject` type, the error screen. Ticket 07: `ExternalLink`. Ticket 05: `toReturnValues`, `ReturnValues`, the round trip. Ticket 09: `SheetModel`, `SheetFooter`, `toPlainText`, the blank week sheet, the preview screen, the copy-by-hand screen. Ticket 10: the money picture screen. Tickets 14 and 15: `words.ts`, `describeCost`. Review round 2: F105.

- [x] `src/packages/sheets/week-sheet.ts` holds `returnLines`, `checkLine` and `weekSheet` as the Sheet section describes, and they return ticket 09's `SheetModel` without changing that type's existing names, fields or meanings.
- [x] `src/packages/domain/words.ts` gains `describePay`, as the Words section describes.
- [x] The My week sheet screen follows the Screen section, and the money picture has the primary button `My week sheet` that opens it.
- [x] The preview of the filled sheet is ticket 09's preview screen showing the model from `weekSheet`, built from the holder's `weekSheet` value as the Screen section describes. What prints is what the preview shows.
- [x] Pressing Print on a filled week sheet sends `lockDayOne` before the print call. After it, the entry screen shows the plan dates as fixed.
- [x] The print-or-copy line appears before every `ExternalLink` whenever `toReturnValues(session)` is not null, and never otherwise.
- [x] The error screen from ticket 06 shows the copy-by-hand view of the return block first, when the session has return values.
- [x] The named checks pass: `pnpm check` runs the unit suite `return-values` with rows V1 to V4 added, the unit file `src/packages/sheets/week-sheet.test.ts`, and the browser suite `week-sheet` (file `e2e/week-sheet.spec.ts`), whose row K2 ends on a filled preview built from typed input.
- [x] Each sheet state in rows K1, K2 and K7 is also written to a PDF under `artifacts/`. The files are `artifacts/week-sheet/k1-dana-example.pdf`, `artifacts/week-sheet/k2-dana-typed.pdf` and `artifacts/week-sheet/k7-partial.pdf`.
- [x] Every row in the I/O and edge cases table has a test that ran and passed. The Done note lists the row ids each test file covers.
- [x] Expected values are literals from the PRD's tables or plain sums of a row's own inputs. None is computed by the code under test and none is edited to make a test pass. A failing expectation stops the ticket, which asks the owner.
- [x] Every balance on the sheet is printed through `formatMoney`, and a partial or missing figure always carries its line. No figure is built from a bare number.
- [x] The sheet of a loaded example is marked FICTIONAL in the strip of every page, as ticket 09's layout does for a fictional sheet.
- [x] Nothing in this ticket writes to storage, the address, the clipboard or a file. The copy-by-hand view is text on the page.
- [x] The request and action parts of the return values are not built here. The Not in this ticket section lists them, and no code in this ticket reads `timingRequests`, `hardshipRequest` or `actionRecords`.
- [x] No type, field or name from an earlier ticket is renamed, removed or given a new meaning. If a row cannot pass without that, the ticket stops and asks the owner.
- [x] The working name of the site appears in no file this ticket adds or changes.
- [x] One independent review of the diff is recorded in the ticket before it is marked done.

## Target files

Ticket 06's screen id table gives the id `sheet` to the one preview screen for every sheet, which ticket 09 builds. The screen this ticket builds, where a person chooses which parts print, is a different screen, so this ticket adds one screen id for it: `week-sheet`, with the title `My week sheet` and the `canShow` rule that `toReturnValues(session)` is not null. Ticket 06's table says that adding a screen is an addition and needs no stop. No existing id is renamed or given a new meaning.

| File | Change |
|---|---|
| `src/packages/domain/words.ts` | Add `describePay` |
| `src/packages/domain/words.test.ts` | Add rows W1 to W3 |
| `src/packages/domain/return-values.test.ts` | Add rows V1 to V4 |
| `src/packages/sheets/week-sheet.ts` | New. `returnLines`, `checkLine`, `weekSheet` and their types |
| `src/packages/sheets/week-sheet.test.ts` | New. Rows S1 to S23 |
| `src/packages/sheets/index.ts` | Export the new names |
| `src/ui/parts/check-list.tsx` | New, with its CSS Module. Ticket 19 reuses it |
| `src/ui/parts/external-link.tsx` from ticket 07 | Render the print-or-copy line before the link |
| `src/ui/screens/week-sheet/` | New. The screen component and its CSS Module |
| The screen registry and the `ScreenId` type from ticket 06 | Add the id `week-sheet` with its title and its `canShow` |
| `SheetSubject` in `src/ui/shell/memory.tsx` from ticket 06 | Add the optional field `options?: WeekSheetOptions`, read only when `kind` is `'weekSheet'` |
| The preview screen from ticket 09 | For a `weekSheet` value: build the model with `weekSheet`, show the shorter line, and send `lockDayOne` before the print call |
| The copy-by-hand screen from ticket 09 | For a `weekSheet` value: build the model with `weekSheet` and `sections: ['returnBlock']` |
| The money picture screen from ticket 10 | `My week sheet` becomes the primary button and opens `week-sheet`. `Print a blank week sheet` becomes a text button beneath it, above `Change my money and costs` |
| The error screen from ticket 06 | Show the copy-by-hand view of the return block first |
| The start screen's and the entry screen's blank sheet buttons from tickets 09 and 14 | Unchanged |
| `e2e/week-sheet.spec.ts` | New. Rows K1 to K12 |

## Words

```ts
// added to src/packages/domain/words.ts
export function describePay(income: IncomeExpectation, plan: PlanWindow): string
```

`describePay` joins five parts with `; `: `Day: <day>`, `Amount: <amount>`, `Usable day: <day>`, `Method: <word from payMethodWords>` and `Confirmed: <word from triWords>`. A known day is `dayLabel(plan, date)`. An unknown day is `I don't know`. The amount is `formatAmount`, except that `notEntered` also prints `I don't know`, because paper has no way to say "not entered".

## Sheet

```ts
// src/packages/sheets/week-sheet.ts
import type { LocalDate, Session } from '../domain'
import type { SheetFooter, SheetModel } from './types'

export type WeekSheetSection =
  | 'balances' | 'costs' | 'firstGap' | 'returnBlock' | 'handwriting' | 'applicationSummary'
export type ApplicationFact = 'cash' | 'card' | 'expectedPay'
export type WeekSheetOptions = {
  sections: WeekSheetSection[]          // the parts that print
  applicationFacts: ApplicationFact[]   // read only when 'applicationSummary' is in sections
}
export type ReturnLine = { number: string; label: string; value: string }   // number is '' for a line that is not numbered

export function returnLines(session: Session): ReturnLine[] | null
export function checkLine(session: Session): string | null
export function weekSheet(session: Session, options: WeekSheetOptions, footer: SheetFooter): SheetModel | null
```

- All three return null when `toReturnValues(session)` is null.
- `footer` is ticket 09's `SheetFooter`, `{ siteUrl: string; printDate: string; versions: ContentVersion[] }`. `weekSheet` puts it in the model unchanged and reads no clock. The `versions` passed in this ticket are an empty list.
- The model uses only the block kinds and cell kinds that ticket 09's `types.ts` already has, as The model below maps them. Where ticket 09 gives a section of the blank sheet an id and a heading, the same section of the filled sheet uses that id and that heading. Adding the `plan` section and the application summary as new sections is an addition and needs no stop.
- The forecast is `forecast(toForecastInput(session))`, computed once inside each function. `labelOf` for `formatMoney` is the stored cost's label.
- "The figure text" of a `Projected` below means its `formatMoney` figure followed, for each of its lines, by a space and the line in round brackets. Examples: `−$37 short`, `$80 (payment method unresolved: Rent)`, `no figure yet (missing: the cash amount)`.
- A date "with its year" is ticket 03's `formatDate(date)` from `dates.ts`, which gives `Tue Dec 1`, then a comma, a space and the four digits of the year: `Tue Dec 1, 2026`. It is the same text ticket 03's `dayLabel` gives a date outside the plan, such as `Tue Dec 15, 2026`. This ticket adds no date function.

### The model

`weekSheet` returns `{ kind: 'weekSheet', title: 'My week sheet', fictional: session.fictional !== null, footer, pages: null, sections }`. `sections` holds the `plan` section first, then the selected sections in the order under Order on the page. The sections below map onto ticket 09's types by these rules:

- "Rows of a label and a value" are one `fields` block with a null heading. Every hint is null. A list that has a heading is a `fields` block with that heading.
- A value that is one `Projected` figure and nothing else is a money cell, `{ kind: 'money', ...formatMoney(value, labelOf) }`, so `SheetView` draws its lines beneath it. Every other value is a text cell. A cell left for handwriting is `{ kind: 'blank' }`.
- A fixed line, and any other single line of text, is a `paragraph` block.
- The day-by-day table is a `table` block with the caption `Day by day`.
- The `plan` section and `returnBlock` have `copyByHand: true`. `returnBlock` has `boxed: true`. Every other section has `boxed: false` and `copyByHand: false`.
- `pages` is null, which is right for the default mechanism of ticket 09's strip-and-footer experiment. If ticket 09's Done note records the fallback, the return block is split as the section `returnBlock` below says. Then stop and ask the owner how the other sections of a filled sheet are split into page blocks, because their length varies.

### Section `plan`, heading `My week sheet`

It is on every filled sheet, whatever is selected, and it is always the first section: `{ id: 'plan', heading: 'My week sheet', boxed: false, copyByHand: true, blocks: [{ kind: 'paragraph', text: <the Plan line> }] }`.

- The Plan line: `Plan: Day 1, <start with its year> to Day <N>, <end with its year> (<N> days)`. For both examples it reads `Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)`.
- The title `My week sheet` is the model's `title`, which `SheetView` draws in the strip. `toPlainText` never prints a model's title, so the copy-by-hand text gets the title from this section's heading.

Because the `plan` section carries the plan dates, every print of a filled week sheet is a print that carries them, and every such print sets the Day 1 lock.

### Section `balances`, heading `Balances and plan dates`

Rows of a label and a value, in this order:

| Label | Value | Shown |
|---|---|---|
| `Counted on` | `dayLabel` of the as-of date. When the snapshot has a time: followed by ` at ` and the time as typed | Always |
| `Cash` | `formatAmount` of the cash amount | Always |
| `Card` | `formatAmount` of the card amount, which prints `No card` when there is none | Always |
| `Card access` | The word from `cardAccessWords` | When there is a card |
| `Usable total` | The `formatMoney` figure of `usableTotal`, with its lines beneath | Always |
| `Withdrawal on <dayLabel>` | `cash received <amount>, fee <amount>`, with amounts from `formatAmount` | One row for each withdrawal in the return values' line 7 |
| `Withdrawal on <dayLabel> not counted` | `there is no card that can be used` | One row for each id in `withdrawalsNotApplied` |
| `Expected pay, not counted` | `describePay` | When the session has an income expectation |

### Section `costs`, heading `Costs and day by day`

- One row for each cost line of the return values, in line order: the label, and `describeCost` as its value.
- When the return values have no cost line: the one line `No costs are listed.`
- Then a table with the caption `Day by day` and the columns `Day`, `Combined money at the end of the day` and `Actual`. It has one row for each entry of the forecast's `days`. The first cell is `dayLabel` of the day. The second is the `formatMoney` figure of the day's combined result with its lines beneath it in the same cell. The third is blank, for handwriting.
- The table prints the combined figure only. The cash and card pockets are reported in the next section.

### Section `firstGap`, heading `First gap and payment limits`

Rows, in this order:

| Label | Value | Shown |
|---|---|---|
| `End of plan, <dayLabel of the last day>` | The `formatMoney` figure of `endBalance`, with its lines beneath | Always |
| `Gap through <dayLabel of the last day>` | `formatAmount` of `gapCents` when `gapCents` is known and `endBalance` is complete. When `endBalance` is partial: the same amount followed, for each of `endBalance`'s lines, by a space and the line in round brackets. `no figure yet` when `gapCents` is null | Always |
| `First short day` | `<dayLabel>, <figure>` for `firstShortDay`, where the figure is the figure text of the combined result of the `days` entry for that day, so a partial figure keeps its lines. `none inside this plan` when it is null and `endBalance` is complete. `none shows yet, and these figures leave something out` when it is null and `endBalance` is partial. `no figure yet` when `endBalance` is `unavailable` | Always |
| `Cash runs short first` or `Card runs short first` | `<dayLabel>, <figure>` for `pocketShortfall`, where the figure is the figure text of that pocket's result in the `days` entry for that day | When `pocketShortfall` is not null |

Then three lists, each shown only when it has an entry:

- Heading `Payment method unresolved`: one row for each `unresolved` entry, with the cost's label and the word from `unresolvedWords`.
- Heading `No date yet`: one row for each `unscheduled` entry, with the label and `formatAmount` of its amount.
- Heading `Owed after the plan ends`: one row for each `owedLater` entry, with the label and `<amount> on <date with its year>`.

The section ends with the fixed line `This is a list of the needs I entered, not an all-clear result. A figure marked short is unmet need.`

### Section `returnBlock`, heading `To continue on the website`

The section has `boxed: true` and `copyByHand: true`. In ticket 09's default mechanism it is one section that holds three blocks, in this order:

1. A `numbered` block with `newValuesColumn: true`, which `SheetView` draws with the blank column `New value`. It has one `NumberedLine` for each `ReturnLine` whose `number` is not `''`: `number` is `Number(line.number)`, `label` is the line's label, `hint` is null, and `values` is `[{ label: null, cell: { kind: 'text', text: line.value } }]`. A second withdrawal is a second `NumberedLine` numbered 7, so two lines can share the number 7.
2. A `fields` block with a null heading and two rows, `Source versions` and `Check`, each with a null hint and a text cell. These are the two `ReturnLine` entries whose `number` is `''`.
3. The paragraph `After re-entering these values, compare the Check line with what the website shows.`

If ticket 09's Done note records the fallback, use its seven return sections and keep two cost lines per section. The same lines and blocks are then spread over ticket 09's section ids, each section with `boxed: true` and `copyByHand: true`, and each numbered block with `newValuesColumn: true`:

| Section id | Heading | Holds |
|---|---|---|
| `returnBlock` | `To continue on the website` | A numbered block with lines 1 to 6 |
| `returnBlockPay` | `To continue on the website, continued` | A numbered block with every line numbered 7, then line 8 |
| `returnBlockCosts1` to `returnBlockCosts4` | `To continue on the website, continued` | A numbered block with two cost lines each: 9 and 10, 11 and 12, 13 and 14, 15 and 16. A section with no cost line is left out |
| `returnBlockMore` | `To continue on the website, continued` | The `fields` block with `Source versions` and `Check`, then the paragraph |

Selecting `returnBlock` in `WeekSheetOptions` selects all of these sections, and they keep this order on the page. In the fallback the plain text of rows S11 and K4 has an empty line and the heading `To continue on the website, continued` between return sections, as ticket 09's row T1 has. Ticket 09 has no section for a seventeenth line, so a sheet with more than eight cost lines is part of the question for the owner under The model. `returnLines` and `checkLine` are the same in both mechanisms.

`returnLines(session)` returns these rows in this order, built from `toReturnValues(session)`:

| Number | Label | Value |
|---|---|---|
| `1` | `Plan start, Day 1` | The plan start with its year |
| `2` | `Plan length` | The word from `planLengthWords` |
| `3` | `Balances counted on` | `dayLabel` of the counted-on day. With a time: followed by ` at ` and the time |
| `4` | `Cash` | `formatAmount` |
| `5` | `Card` | `formatAmount` |
| `6` | `Card access` | The word from `cardAccessWords`. With no card: `Does not apply (no card)` |
| `7` | `Withdrawal not yet in these balances` | `None` when there is none. Otherwise one row for each, all numbered `7`: `<dayLabel>; cash received <amount>; fee <amount>` |
| `8` | `Expected pay` | `None` when there is none. Otherwise `describePay` |
| `9` and on | The cost's label | `describeCost` for that cost line |
| (none) | `Source versions` | `None used on this sheet` |
| (none) | `Check` | `checkLine(session)` |

The source versions and the check line are printed and never typed. They are rows of the sheet and are not fields of `ReturnValues`, which this ticket leaves as ticket 05 wrote it.

`checkLine` is two sentences joined by a space:

- `End of plan, <dayLabel of the last day>: <figure text of endBalance>.`
- `First short day: <value>.`, where the value is the one the `firstGap` section prints for First short day.

### Section `handwriting`, heading `Notes by hand`

The handwriting space of ticket 09's blank week sheet, unchanged: the same id, heading and write-in block.

### Section `applicationSummary`, heading `Facts for an official application`

It is off unless selected. It prints the label line `Money on hand, not income`, then one row for each chosen fact, in this order:

| Fact | Label | Value |
|---|---|---|
| `cash` | `Cash on hand` | `formatAmount` of the cash amount |
| `card` | `Card money` | With a card: `<amount>; access: <word from cardAccessWords>; counted <dayLabel of the as-of date>`. With no card: `No card` |
| `expectedPay` | `Expected pay, not received` | `describePay`, or `None listed` when the session has none |

It ends with the fixed line `I counted these amounts myself. The agency decides what it needs.` With no fact chosen the section prints its heading, the label line and the fixed line.

### Order on the page

The `plan` section, then the selected sections in this order: `balances`, `costs`, `firstGap`, `applicationSummary`, `returnBlock`, `handwriting`. The footer on each page is ticket 09's: the site address, the print date, the content versions, of which this sheet has none, and the line `Self-prepared and user-reported`.

## Screen

The page heading is `My week sheet`, and the page title is the same. Its id is `week-sheet`, which this ticket adds. Its `canShow` is that `toReturnValues(session)` is not null. When that fails the shell opens Start in its place, as ticket 06's history rules say.

- Three rows: `Usable total` with the figure through `ProjectedAmount`. `End of plan, <dayLabel of the last day>` with the figure through `ProjectedAmount`. `First short day` with the value the sheet prints.
- A `CheckList`, id `sections`, legend `What prints on my sheet`, with these options in order. The first five start ticked and the last starts unticked.

| Value | Label |
|---|---|
| `balances` | `Balances and plan dates` |
| `costs` | `Costs and the day-by-day table` |
| `firstGap` | `First gap and payment restrictions` |
| `returnBlock` | `Return values, to continue on the website` |
| `handwriting` | `Handwriting space` |
| `applicationSummary` | `Facts for an official application (money on hand, not income)` |

- These labels are the screen's own words and stay as written. The headings printed on the sheet are ticket 09's, as the Sheet section gives them, so two of them differ from these labels.
- Under the list, the hint `Leave the return values off a sheet meant for a helper.`
- While `applicationSummary` is ticked, a second `CheckList`, id `applicationFacts`, legend `Which facts print`, with the options `Cash on hand`, `Card money, with access and the day counted` and `Expected pay, marked not received`, for `cash`, `card` and `expectedPay`. None starts ticked.
- The primary button `Preview and print`. With no section ticked it shows the error `Choose at least one part to print.` beside the first list, in the polite live region, and stays on the screen. Otherwise it calls `navigate('sheet', { sheet: { kind: 'weekSheet', ref: null, options } })`, where `options` is the `WeekSheetOptions` built from the ticked boxes. That stores the value in the holder's `subject.sheet` and opens the preview screen, which has the id `sheet` in ticket 06's table. This screen builds no model and reads no clock.
- A text button `Use a blank handwriting sheet`, which stores `{ kind: 'blankWeekSheet', ref: null }` in `subject.sheet` and opens the preview, as the start screen does.
- A text button `Change my money and costs`, which opens the entry screen.
- The fixed line `Keep the paper and its return values. A website address alone does not bring my work back.`
- The ticked choices live in the shell's holder, inside that `weekSheet` value. When the screen opens it takes its ticks from `subject.sheet` when its `kind` is `'weekSheet'`, and from the starting ticks above otherwise, so they are still set after Back from the preview.

`CheckList` is a shared part: props `id`, `legend`, `hint?`, `options: { value: string; label: string }[]`, `values: string[]`, `onChange(values: string[])`, `error?`. It renders a `fieldset` with a `legend` and one native checkbox with its `label` for each option, and follows the rules for parts in ticket 14.

**The holder value.** The holder's sheet value is `subject.sheet`, of ticket 06's type `SheetSubject`, `{ kind, ref }`, whose `kind` ticket 09 narrows to its `SheetKind`. The blank sheet is `{ kind: 'blankWeekSheet', ref: null }`. This ticket adds one optional field to that type, `options?: WeekSheetOptions`, imported as a type from `src/packages/sheets`. The filled sheet is `{ kind: 'weekSheet', ref: null, options }`. This is an addition: `kind` and `ref` keep their meanings, and every value an earlier ticket stores is still valid. A `weekSheet` value with no `options` counts as a holder that names no sheet. The value is stored through `navigate`, in memory only, and is never in the address or in `history.state`.

**On the preview.** Ticket 09's preview screen and its Print button are used as they are, with these additions for a `weekSheet` value:

- The preview and the copy-by-hand screen can be shown for a `weekSheet` value only when it has its `options` and `toReturnValues(session)` is not null. That is ticket 06's rule for `sheet`, a sheet that can be built from memory. Otherwise the shell opens Start and replaces the entry, as ticket 09's screen table says for a holder that names no sheet.
- The preview builds its model in the same `useState` initializer ticket 09 uses, reading the device date there in the same way: `weekSheet(session, options, { siteUrl, printDate, versions: [] })`, with `siteUrl` from `app.config.ts`. So the print date is the device date when the preview opens, and the model is built once and does not change after `lockDayOne`.
- The line under the heading reads `This is what the printer gets.` Ticket 09's second sentence, `The sheet prints whole.`, is left out, because the person chose the sections.
- Pressing Print sends `lockDayOne` through the session store and then calls `window.print()`. A print that the person cancels still leaves the dates fixed, because the site cannot tell whether paper came out. The after-print line is ticket 09's.
- The copy-by-hand screen builds its model in the same way as `weekSheet(session, { sections: ['returnBlock'], applicationFacts: [] }, { siteUrl, printDate, versions: [] })` and shows its `toPlainText`, whatever sections are ticked, because the view is for the person and not for a helper.

**The print-or-copy line.** `ExternalLink` renders, directly before the link, the text `Before I open this link: print or copy my work. This page can lose it while I am away.` and a text button `Print or copy my work first`, which calls `navigate('week-sheet')`. Both are rendered only when `toReturnValues(session)` is not null. The link itself, its attributes and its "Link not working?" line do not change. Ticket 19 extends the line to work that has no plan yet.

**The error screen.** When `toReturnValues(session)` is not null, the error screen shows, above its way back to Start, the heading `My return values` and the same copy-by-hand text. Otherwise it shows the line `There are no return values to copy yet.` in that place. The error screen reads no clock, because a broken clock can be what made the screen throw. It builds its text as `toPlainText(weekSheet(session, { sections: ['returnBlock'], applicationFacts: [] }, { siteUrl, printDate: '', versions: [] }))`. The empty print date is never shown, because `toPlainText` never prints the footer.

## Not in this ticket

The spec's table of planned tickets says the `return-values` suite is "extended to statuses" here. Under the Revised Plan this ticket is built before tickets 16, 18 and 22, which own the request and action commands, so there is no command to rebuild a request or an action record from paper yet. These parts are therefore added by the tickets that own them, each as an addition to this sheet and to `ReturnValues`:

| Part | Added by |
|---|---|
| The request blocks of the return block, the rule that keeps the line of a paid cost a request names, and the agreed and confirmed scenarios in the round trip | 16 and 17 for a timing request, 18 and 19 for a hardship request |
| The requests section and the worked branches for a request with no answer | 17 and 19 |
| The card guide's questions as optional sections | 20 |
| Action summaries, notes, and the next official step with its route scope and versions | 22 |

Until then a sheet for a session that holds a request or an action record prints nothing about it. No such session can be made through the screens before those tickets.

## I/O and edge cases

Amounts are dollars as the PRD prints them. "Base B" is a 14 day plan from 2026-12-01 with cash $100 and card $50 with access `available`, as in ticket 04. Unit rows call `weekSheet` with the footer `{ siteUrl: 'https://example.invalid', printDate: '2026-12-02', versions: [] }`. Unless a row says otherwise, the options are the five sections other than `applicationSummary`, with no facts.

| Row | Input or state | Expected outcome |
|---|---|---|
| W1 | `describePay` of Dana's expected pay on her plan | `Day: Tue Dec 15, 2026; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: No` |
| W2 | `describePay` with a known $200 expected on 2026-12-10, usable on 2026-12-12, method `check`, confirmed `yes` | `Day: Day 10, Thu Dec 10; Amount: $200; Usable day: Day 12, Sat Dec 12; Method: Check; Confirmed: Yes` |
| W3 | `describePay` with the amount `notEntered` and everything else unknown | `Day: I don't know; Amount: I don't know; Usable day: I don't know; Method: I don't know; Confirmed: I don't know` |
| V1 | The round trip of ticket 05 on Dana built by commands, with `lockDayOne` sent last | Both round trip properties hold. The rebuilt forecast gives Day 7 $33, Day 14 −$37 and first short Day 11 at −$7 |
| V2 | The round trip on base B with a once cost of $20 on 2026-12-03 that permits `otherOrBank`, and a once cost with amount `unknown` on 2026-12-05, cash only | Both properties hold. After the round trip `unresolved` still holds the first cost with why `needsBankOrOther`, and combined Day 5 to Day 14 is partial $130 with `methodUnresolved` and `costAmountMissing` |
| V3 | The round trip on `danaExampleSession` after `setPlan` to 21 days | Both properties hold. `planLength` is 21 and the rebuilt `window.end` is 2026-12-21 |
| V4 | `toReturnValues` of `danaExampleSession` and of `reneeExampleSession` | Each has exactly the ten keys ticket 05 lists. This ticket adds no field |
| S1 | `returnLines(danaExampleSession)`, lines 1 to 8 | `1` `Plan start, Day 1` `Tue Dec 1, 2026`. `2` `Plan length` `14 days`. `3` `Balances counted on` `Day 1, Tue Dec 1`. `4` `Cash` `$140`. `5` `Card` `$38`. `6` `Card access` `Available`. `7` `Withdrawal not yet in these balances` `None`. `8` `Expected pay` with the W1 text |
| S2 | `returnLines(danaExampleSession)`, the cost lines | `9` `Food` with `$6; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)`. `10` `Bus` with `$4; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash only; Paid from: Cash; Kind: Everyday (food, transport or contact)`. `11` `Contact` with `$15; One day: Day 1, Tue Dec 1; Can be paid by: Cash or card; Paid from: Not decided; Kind: Everyday (food, transport or contact)`. `12` `Family contribution` with `$60; One day: Day 5, Sat Dec 5; Can be paid by: Cash only; Paid from: Cash; Kind: Household payment I choose to make` |
| S3 | `returnLines(danaExampleSession)`, the last two lines | An unnumbered `Source versions` with `None used on this sheet`, then an unnumbered `Check` with the S4 text. The list has 14 lines |
| S4 | `checkLine(danaExampleSession)` | `End of plan, Day 14, Mon Dec 14: −$37 short. First short day: Day 11, Fri Dec 11, −$7 short.` The minus signs are U+2212 |
| S5 | `checkLine(reneeExampleSession)` | `End of plan, Day 14, Mon Dec 14: −$30 short. First short day: Day 12, Sat Dec 12, −$10 short.` |
| S6 | `returnLines(reneeExampleSession)` | Line 4 is `$150`. Line 5 is `No card`. Line 6 is `Does not apply (no card)`. Line 8 is `None`. Line 9 is `Essentials` with `$10; Every day from Day 1, Tue Dec 1 through plan end; Can be paid by: Cash only; Paid from: Cash; Kind: Everyday (food, transport or contact)`. Line 10 is `Credit card minimum` with `$40; One day: Day 9, Wed Dec 9; Can be paid by: Cash only; Paid from: Cash; Kind: Credit card minimum; Bill from: The card's issuer` |
| S7 | `returnLines(danaPreWithdrawalSession)`, line 7 | One row numbered `7`: `Day 1, Tue Dec 1; cash received $100; fee $2`. Line 4 is `$40` and line 5 is `$140` |
| S8 | `checkLine` for base B with cash `unknown` and no costs | `End of plan, Day 14, Mon Dec 14: no figure yet (missing: the cash amount). First short day: no figure yet.` |
| S9 | `checkLine` for a plan with cash $100, no card, and a once cost Rent of $20 on 2026-12-03 that permits `otherOrBank` | `End of plan, Day 14, Mon Dec 14: $80 (payment method unresolved: Rent). First short day: none shows yet, and these figures leave something out.` |
| S10 | `checkLine` for a plan with cash $100, no card, and a once cost Phone with amount `unknown` on 2026-12-03, cash only | `End of plan, Day 14, Mon Dec 14: $100 (does not include: Phone, amount not known). First short day: none shows yet, and these figures leave something out.` |
| S11 | `weekSheet(danaExampleSession)` with every section but the application summary, and its plain text through `toPlainText` | The model has `kind` `weekSheet`, `title` `My week sheet`, `fictional` true and `pages` null, and its section ids in order are `plan`, `balances`, `costs`, `firstGap`, `returnBlock`, `handwriting`. The plain text starts with the lines `My week sheet` and `Plan: Day 1, Tue Dec 1, 2026 to Day 14, Mon Dec 14, 2026 (14 days)`, then an empty line, then `To continue on the website`. Then it holds one line for each numbered line of S1 and S2 in the form `<number>. <label>: <value>`, such as `4. Cash: $140`, then `Source versions: None used on this sheet`, then `Check: ` with the S4 text, and it ends with the fixed line `After re-entering these values, compare the Check line with what the website shows.` |
| S12 | The `balances` section of that sheet | Rows in order: `Counted on` `Day 1, Tue Dec 1`. `Cash` `$140`. `Card` `$38`. `Card access` `Available`. `Usable total` `$178`. `Expected pay, not counted` with the W1 text. There is no withdrawal row |
| S13 | The day-by-day table of that sheet | 14 rows. Row 7 is `Day 7, Mon Dec 7` with `$33`. Row 10 is `Day 10, Thu Dec 10` with `$3`. Row 11 is `Day 11, Fri Dec 11` with `−$7 short`. Row 14 is `Day 14, Mon Dec 14` with `−$37 short`. The third cell of every row is blank |
| S14 | The `firstGap` section of that sheet | `End of plan, Day 14, Mon Dec 14` `−$37 short`. `Gap through Day 14, Mon Dec 14` `$37`. `First short day` `Day 11, Fri Dec 11, −$7 short`. No pocket row. Under `Payment method unresolved`: `Food` and `Contact`, each with `not assigned to cash or card`. Then the fixed line |
| S15 | `weekSheet(reneeExampleSession)` | The `balances` section has `Card` `No card` and no `Card access` row. `Usable total` is `$150`. The table has Day 9 `$20`, Day 11 `$0`, Day 12 `−$10 short`, Day 13 `−$20 short` and Day 14 `−$30 short`. `Gap through Day 14, Mon Dec 14` is `$30` |
| S16 | `weekSheet(danaPreWithdrawalCardFoodSession)`, the `firstGap` section | Holds the row `Cash runs short first` with `Day 5, Sat Dec 5, −$40 short`, and no `Payment method unresolved` list |
| S17 | `weekSheet(danaPreWithdrawalSession)`, the `balances` section | Holds `Cash` `$40`, `Card` `$140`, `Usable total` `$180` and the row `Withdrawal on Day 1, Tue Dec 1` with `cash received $100, fee $2`. The table's Day 7 is `$33` |
| S18 | A plan with cash $100, no card, a once cost with no date and a known $20, and a once cost Deposit of $20 dated 2026-12-20, both cash only | The `firstGap` section lists the first cost under `No date yet` with `$20`, and `Deposit` under `Owed after the plan ends` with `$20 on Sun Dec 20, 2026`. Every table cell from Day 1 carries the line `does not include: ` followed by the first cost's label and `, no date` |
| S19 | `weekSheet` of Dana with `sections: ['balances', 'handwriting']` | The model's section ids are `plan`, `balances` and `handwriting`. Its plain text is the two lines of the `plan` section and does not hold `To continue on the website` |
| S20 | `weekSheet` of Dana with `applicationSummary` and the facts `cash` and `card` | The section holds `Facts for an official application`, `Money on hand, not income`, `Cash on hand` `$140`, `Card money` `$38; access: Available; counted Day 1, Tue Dec 1`, and the fixed line. It has no expected pay row |
| S21 | `weekSheet(emptySession, ...)`, `returnLines(emptySession)` and `checkLine(emptySession)` | null each |
| S22 | `weekSheet` of a session whose snapshot has the time `9:30 am` | `Counted on` and return line 3 both read `Day 1, Tue Dec 1 at 9:30 am` |
| S23 | The `firstGap` section for the plan of S9 | `End of plan, Day 14, Mon Dec 14` is a money cell with the figure `$80` and the line `payment method unresolved: Rent`. `Gap through Day 14, Mon Dec 14` is `$0 (payment method unresolved: Rent)`. `First short day` is `none shows yet, and these figures leave something out`. The list `Payment method unresolved` holds `Rent` |
| K1 | Load the Dana example, open `My week sheet` from the money picture, press Preview and print | The preview shows FICTIONAL in the strip, the plan line of S11, the S4 check line and lines 1 to 12 of the return block. A PDF is written |
| K2 | Type Dana through the entry screen with the helper from `enter-costs`, press Review, open `My week sheet`, press Preview and print | The preview shows the same plan line, cost lines and check line as K1, and the strip does not read FICTIONAL. The test ends on this filled preview. A PDF is written |
| K3 | On the K1 preview press Print, with the print call stubbed. Then open the entry screen | The stub was called once. The neutral after-print line shows. The entry screen shows `These dates are fixed because a sheet was printed with them.` and no Day 1 field |
| K4 | On My week sheet, untick `Return values, to continue on the website`, then Preview and print | The preview holds no `To continue on the website`. The copy-by-hand view still shows the return lines |
| K5 | Tick `Facts for an official application`, tick `Cash on hand`, then Preview and print | The preview holds `Money on hand, not income` and `Cash on hand` with `$140` |
| K6 | Untick every part and press Preview and print | The screen stays and shows `Choose at least one part to print.` |
| K7 | Type cash `100`, `No card`, and a cost Phone with `I don't know` on its amount, one day, Day 3, cash only. Open the sheet preview and the copy-by-hand view | The preview's check line and the plain text both hold `does not include: Phone, amount not known`. A PDF is written |
| K8 | On the K1 preview, a print stub that does nothing, then press Back | The session is kept: My week sheet still shows `−$37 short`, and its ticked parts are as they were |
| K9 | Load the Dana example and open a food assistance route screen. Then clear my work and open the same screen | With the example loaded, the line `Before I open this link: print or copy my work. This page can lose it while I am away.` and the button `Print or copy my work first` sit before each outside link, and the button opens My week sheet. After clearing, neither is on the page |
| K10 | With the Dana example loaded, make a screen throw the way ticket 10's test does, which breaks `Date.prototype.getFullYear`. Check the error screen before the getter is put back | The error screen shows `My return values` and the return lines with the S4 check line, above the way back to Start, although the clock is still broken. The session is kept |
| K11 | The preview under print media at letter size | The strip and the footer are present, the footer holds `Self-prepared and user-reported`, and the table rows and the return block carry the rule that keeps them whole. Nothing depends on colour |
| K12 | K1 done with the keyboard only, at 360px wide, and again at 1280px | Every control is reached and used with the keyboard, there is no sideways scroll, and the preview opens |

## Comments

- Done 2026-12-01: `vp run check` exit 0 on 994649e, rerun by the coordinator (646 unit tests in 39 files, 200 Chromium browser tests, 199 on WebKit with P9 skipped; first load 108,135 bytes gzip); matrix: W1 to W3 in `words.test.ts`, V1 to V4 in `return-values.test.ts`, S1 to S28 in `week-sheet.test.ts`, L1 to L3 in `print-sheet.test.ts`, K1 to K12 with K10b and K10c in `e2e/week-sheet.spec.ts`, all tested; review: code review by the reviewer agent on opus at b66c481, approve with follow-ups, no blocker; its own parser rebuilt the session from the printed return lines in 12 cases (Dana, Renee, both pre-withdrawal fixtures, unknown card access, unknown amounts, no card, an unknown fee, a 21-day plan) and each matched the Check line; follow-ups fixed in e001c98 and 994649e, and the coordinator read the Dana and partial PDFs after each. Pages on Letter: Dana example 4, Dana typed 4, partial 4, Renee 4, blank week sheet 10. Departures: `weekSheetFigures` and `toCopyText` added to the sheets package with `toPlainText` and `sheets/types.ts` unchanged; a fictional session's copy text and error-screen text start with `FICTIONAL` on its own line, and the printed copy screen repeats it on every page, so K10 expects that line for an example; the return block keeps whole on a filled sheet when it fits a page, and the day-by-day table breaks between rows with its header repeated, which is the coordinator's choice of fewer pages over a whole table; on paper a figure and its "does not include" line share one row when they fit; `printSheet` was extracted so the lock-before-print order is unit tested; the typing helpers moved from `enter-costs.spec.ts` to `e2e/support/typed-dana.ts`; the unit footer uses `site.invalid`; the string `The return values could not be shown here.` is the implementer's, for a path no test reaches. Open: the notes section alone makes the fourth page on the partial and Renee sheets; Dana's return block is one row longer than a page. Not deployed: the demonstration address still serves fec8c7e.
